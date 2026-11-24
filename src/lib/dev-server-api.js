import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { getContext } from '../../functions/_lib/context.js';
import { classify } from './classify.js';
import { cleanSampleText, isSafeCandidateText, normalizeCustomText } from './custom-lines.js';
import { validateCase } from '../jury/modules/schema.js';
import { registerDynamicCases, getAllCases, CASES_SEED as casesSeed } from '../jury/cases.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../');
const dbDir = path.resolve(rootDir, '.wrangler');
const dbPath = path.resolve(dbDir, 'dev-d1.sqlite');
const schemaPath = path.resolve(rootDir, 'schema.sql');
const BUCKETS = [
  'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8', 'o9', 'o10',
  'o11', 'o12', 'o13', 'o14', 'o15', 'o16', 'o17', 'o18', 'o19', 'o20',
  'o21', 'o22', 'custom',
];

let dbInstance = null;

function getDb() {
  if (!dbInstance) {
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
    dbInstance = new DatabaseSync(dbPath);
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    dbInstance.exec(schema);
    loadCasesFromDb();
  }
  return dbInstance;
}

function loadCasesFromDb() {
  try {
    if (!dbInstance) return getAllCases();
    let rows = dbInstance.prepare('SELECT data FROM cases ORDER BY publish_date DESC').all();

    // 如果数据库表为空，自动从 seed 数据初始化入库
    if (!rows || rows.length === 0) {
      const now = Math.floor(Date.now() / 1000);
      const insertStmt = dbInstance.prepare(`
        INSERT INTO cases (id, case_number, category, publish_date, time, data, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const seed of casesSeed) {
        insertStmt.run(
          seed.id,
          Number(seed.caseNumber) || 0,
          seed.category,
          seed.date,
          seed.time || '12:00',
          JSON.stringify(seed),
          now
        );
      }
      rows = dbInstance.prepare('SELECT data FROM cases ORDER BY publish_date DESC').all();
    }

    if (rows && rows.length > 0) {
      const loaded = rows.map((r) => JSON.parse(r.data));
      registerDynamicCases(loaded);
      return loaded;
    }
  } catch (e) {
    console.warn('[d1DevPlugin] failed to load dynamic cases:', e);
  }
  return getAllCases();
}

function queryTally(day, caseId) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT bucket_id, COUNT(*) AS count
    FROM votes
    WHERE case_id = ?
    GROUP BY bucket_id
  `);
  const rows = stmt.all(caseId);
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  for (const row of rows || []) {
    if (row.bucket_id in counts) {
      counts[row.bucket_id] = Number(row.count) || 0;
    }
  }
  const total = Object.values(counts).reduce((sum, v) => sum + v, 0);
  return { counts, total };
}

function recordVote({ day, caseId, bucketId, labelId, voterHash }) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO votes (day, case_id, bucket_id, label_id, voter_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(case_id, voter_hash)
    DO UPDATE SET
      day = excluded.day,
      bucket_id = excluded.bucket_id,
      label_id = excluded.label_id,
      created_at = excluded.created_at
  `);
  const now = Math.floor(Date.now() / 1000);
  stmt.run(day, caseId, bucketId, labelId, voterHash, now);

  // Background sync to remote Cloudflare D1 if accessible
  const remoteSql = `INSERT INTO votes (day, case_id, bucket_id, label_id, voter_hash, created_at) VALUES ('${day}', '${caseId}', '${bucketId}', ${labelId ? `'${labelId}'` : 'NULL'}, '${voterHash}', ${now}) ON CONFLICT(case_id, voter_hash) DO UPDATE SET day = excluded.day, bucket_id = excluded.bucket_id, label_id = excluded.label_id, created_at = excluded.created_at;`;
  exec(`npx wrangler d1 execute untata --remote --command="${remoteSql.replace(/"/g, '\\"')}"`, { cwd: rootDir }, () => {});
}

function recordLocalCustomLine({ caseId, locale = 'en', category, normalizedText, sampleText, nominate = false }) {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const stmt = db.prepare(
    nominate
      ? `INSERT INTO custom_lines (case_id, locale, category, normalized_text, sample_text, hits, nominated, status, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 1, 'pending', ?)
         ON CONFLICT(case_id, locale, normalized_text)
         DO UPDATE SET nominated = custom_lines.nominated + 1, updated_at = excluded.updated_at`
      : `INSERT INTO custom_lines (case_id, locale, category, normalized_text, sample_text, hits, nominated, status, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, 'pending', ?)
         ON CONFLICT(case_id, locale, normalized_text)
         DO UPDATE SET hits = custom_lines.hits + 1, updated_at = excluded.updated_at`
  );
  stmt.run(caseId, locale || 'en', category, normalizedText, sampleText, now);
}

export function d1DevPlugin() {
  return {
    name: 'untata-d1-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');

        if (url.pathname === '/api/cases' && req.method === 'GET') {
          try {
            const list = loadCasesFromDb();
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ cases: list }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'FAILED_TO_FETCH_CASES' }));
          }
          return;
        }

        if (url.pathname === '/api/cases' && req.method === 'POST') {
          let body = '';
          req.on('data', (c) => { body += c; });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body || '{}');
              const validation = validateCase(payload);
              if (!validation.valid) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'INVALID_CASE_SCHEMA', details: validation.errors }));
                return;
              }

              const db = getDb();
              const stmt = db.prepare(`
                INSERT INTO cases (id, case_number, category, publish_date, time, data, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                  case_number = excluded.case_number,
                  category = excluded.category,
                  publish_date = excluded.publish_date,
                  time = excluded.time,
                  data = excluded.data,
                  created_at = excluded.created_at
              `);
              const now = Math.floor(Date.now() / 1000);
              stmt.run(
                payload.id,
                payload.caseNumber,
                payload.category,
                payload.date,
                payload.time,
                JSON.stringify(payload),
                now
              );

              loadCasesFromDb();

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, caseId: payload.id }));
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'FAILED_TO_SAVE_CASE', message: err.message }));
            }
          });
          return;
        }

        if (url.pathname === '/api/tally' && req.method === 'GET') {
          try {
            const customCaseId = url.searchParams.get('case') || url.searchParams.get('caseId');
            const { day, caseItem } = getContext(new Date(), customCaseId);
            const tally = queryTally(day, caseItem.id);

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ day, caseId: caseItem.id, ...tally }));
          } catch (err) {
            console.error('[d1DevPlugin] tally error:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'TALLY_UNAVAILABLE' }));
          }
          return;
        }

        if (url.pathname === '/api/vote' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; });
          req.on('end', () => {
            try {
              const data = JSON.parse(body || '{}');
              const { optionId, voterId, text, locale, caseId } = data;
              const { day, caseItem } = getContext(new Date(), caseId);
              const isCustom = optionId === 'custom';
              const option = caseItem.locales.en.options.find((entry) => entry.id === optionId);

              if (!isCustom && !option) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'INVALID_OPTION' }));
                return;
              }

              let bucketId = optionId;
              let labelId = null;
              let label = null;
              let confidence = isCustom ? 0 : 1;

              if (isCustom) {
                const match = classify((text || '').trim(), {
                  locale: locale || 'en',
                  caseId: caseItem.id,
                  category: caseItem.category,
                });
                if (match) {
                  labelId = match.labelId;
                  label = match.label;
                  confidence = match.confidence;
                  bucketId =
                    (match.caseId === caseItem.id || match.categoryId === caseItem.category) && match.optionId
                      ? match.optionId
                      : 'custom';
                } else {
                  bucketId = 'custom';
                }
              } else {
                labelId = `${caseItem.id}:${optionId}`;
                label = caseItem.locales[locale]?.options.find((entry) => entry.id === optionId)?.tag || option.tag;
              }

              const voterHash = crypto.createHash('sha256').update(`${voterId || 'anon'}:untata-local-salt`).digest('hex');
              recordVote({ day, caseId: caseItem.id, bucketId, labelId, voterHash });
              if (isCustom && bucketId === 'custom' && isSafeCandidateText(text)) {
                recordLocalCustomLine({
                  caseId: caseItem.id,
                  locale: locale || 'en',
                  category: caseItem.category,
                  normalizedText: normalizeCustomText(text),
                  sampleText: cleanSampleText(text),
                });
              }
              const tally = queryTally(day, caseItem.id);

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                day,
                caseId: caseItem.id,
                ...tally,
                bucketId,
                labelId,
                label,
                confidence,
              }));
            } catch (err) {
              console.error('[d1DevPlugin] vote error:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'VOTE_UNAVAILABLE' }));
            }
          });
          return;
        }

        if (url.pathname === '/api/nominate' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; });
          req.on('end', () => {
            try {
              const { caseId, locale, text } = JSON.parse(body || '{}');
              if (typeof text !== 'string' || !isSafeCandidateText(text)) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'INVALID_TEXT' }));
                return;
              }
              const { caseItem } = getContext(new Date(), caseId);
              recordLocalCustomLine({
                caseId: caseItem.id,
                locale: locale || 'en',
                category: caseItem.category,
                normalizedText: normalizeCustomText(text),
                sampleText: cleanSampleText(text),
                nominate: true,
              });
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'NOMINATE_UNAVAILABLE' }));
            }
          });
          return;
        }

        if (url.pathname === '/api/custom-lines' && req.method === 'GET') {
          try {
            const db = getDb();
            const locale = url.searchParams.get('locale');
            const minHits = Math.max(1, Number(url.searchParams.get('minHits')) || 1);
            const rows = locale
              ? db.prepare('SELECT * FROM custom_lines WHERE locale = ? AND hits >= ? ORDER BY hits DESC, nominated DESC, updated_at DESC LIMIT 100').all(locale, minHits)
              : db.prepare('SELECT * FROM custom_lines WHERE hits >= ? ORDER BY hits DESC, nominated DESC, updated_at DESC LIMIT 100').all(minHits);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ items: rows || [] }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'FAILED_TO_FETCH_CUSTOM_LINES' }));
          }
          return;
        }

        next();
      });
    },
  };
}
