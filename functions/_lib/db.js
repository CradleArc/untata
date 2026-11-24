const BUCKETS = [
  'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8', 'o9', 'o10',
  'o11', 'o12', 'o13', 'o14', 'o15', 'o16', 'o17', 'o18', 'o19', 'o20',
  'o21', 'o22', 'custom',
];

export async function hashVoter(voterId, salt) {
  const value = new TextEncoder().encode(`${voterId}:${salt || 'untata-local-salt'}`);
  const digest = await crypto.subtle.digest('SHA-256', value);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function getTally(env, day, caseId, locale = 'en') {
  const { results } = await env.DB.prepare(
    `SELECT bucket_id, COUNT(*) AS count
       FROM votes
      WHERE case_id = ? AND locale = ?
      GROUP BY bucket_id`
  )
    .bind(caseId, locale)
    .all();

  const counts = Object.fromEntries(BUCKETS.map((bucket) => [bucket, 0]));
  for (const row of results || []) {
    if (row.bucket_id in counts) counts[row.bucket_id] = Number(row.count) || 0;
  }

  return {
    counts,
    total: Object.values(counts).reduce((sum, value) => sum + value, 0),
  };
}

export async function upsertVote(env, { day, caseId, locale = 'en', bucketId, labelId, voterHash }) {
  await env.DB.prepare(
    `INSERT INTO votes (day, case_id, locale, bucket_id, label_id, voter_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(case_id, locale, voter_hash)
     DO UPDATE SET
       day = excluded.day,
       bucket_id = excluded.bucket_id,
       label_id = excluded.label_id,
       created_at = excluded.created_at`
  )
    .bind(day, caseId, locale || 'en', bucketId, labelId, voterHash, Math.floor(Date.now() / 1000))
    .run();
}

export async function recordCustomLine(env, { caseId, locale = 'en', category, normalizedText, sampleText }) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `INSERT INTO custom_lines (case_id, locale, category, normalized_text, sample_text, hits, nominated, status, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, 0, 'pending', ?)
     ON CONFLICT(case_id, locale, normalized_text)
     DO UPDATE SET
       hits = custom_lines.hits + 1,
       updated_at = excluded.updated_at`
  )
    .bind(caseId, locale || 'en', category, normalizedText, sampleText, now)
    .run();
}

export async function nominateCustomLine(env, { caseId, locale = 'en', category, normalizedText, sampleText }) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `INSERT INTO custom_lines (case_id, locale, category, normalized_text, sample_text, hits, nominated, status, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, 1, 'pending', ?)
     ON CONFLICT(case_id, locale, normalized_text)
     DO UPDATE SET
       nominated = custom_lines.nominated + 1,
       updated_at = excluded.updated_at`
  )
    .bind(caseId, locale || 'en', category, normalizedText, sampleText, now)
    .run();
}
