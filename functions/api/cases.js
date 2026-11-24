import { error, json } from '../_lib/http.js';
import { validateCase } from '../../src/jury/modules/schema.js';
import { getAllCases } from '../../src/jury/cases.js';

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({ cases: getAllCases() }, 200);
  }
  try {
    const { results } = await env.DB.prepare(
      'SELECT data FROM cases ORDER BY publish_date DESC'
    ).all();
    if (results && results.length > 0) {
      return json({ cases: results.map((r) => JSON.parse(r.data)) }, 200);
    }
    return json({ cases: getAllCases() }, 200);
  } catch {
    return json({ cases: getAllCases() }, 200);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return error('DB_NOT_CONFIGURED', 503);

  const adminSecret = env.ADMIN_SECRET;
  if (adminSecret) {
    const authHeader =
      request.headers.get('Authorization') || request.headers.get('x-admin-key');
    if (authHeader !== adminSecret && authHeader !== `Bearer ${adminSecret}`) {
      return error('UNAUTHORIZED', 401);
    }
  }

  try {
    const payload = await request.json();
    const validation = validateCase(payload);
    if (!validation.valid) {
      return json({ error: 'INVALID_CASE_SCHEMA', details: validation.errors }, 400);
    }

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(`
      INSERT INTO cases (id, case_number, category, publish_date, time, data, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        case_number = excluded.case_number,
        category = excluded.category,
        publish_date = excluded.publish_date,
        time = excluded.time,
        data = excluded.data,
        created_at = excluded.created_at
    `)
      .bind(
        payload.id,
        payload.caseNumber,
        payload.category,
        payload.date,
        payload.time,
        JSON.stringify(payload),
        now
      )
      .run();

    return json({ success: true, caseId: payload.id }, 200);
  } catch (err) {
    return error('FAILED_TO_SAVE_CASE', 500);
  }
}
