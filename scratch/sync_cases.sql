-- Create cases table if not exists
CREATE TABLE IF NOT EXISTS cases (
  id           TEXT PRIMARY KEY,
  category     TEXT NOT NULL,
  publish_date TEXT NOT NULL,
  data         TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS cases_date_idx
  ON cases (publish_date);

-- Upsert the 4 culturally-adapted cases into remote D1
INSERT INTO cases (id, category, publish_date, data, created_at)
VALUES 
(
  'case-2026-11-24',
  'conflict',
  '2026-11-24',
  '{"id":"case-2026-11-24","date":"2026-11-24","locales":{"zh":{"category":"conflict","question":"关系里，哪一句话一出来，你就决定退回到“安全距离”了？"},"zh-TW":{"category":"conflict","question":"關係裡，哪一句話一出來，你就決定退回到「安全距離」了？"},"en":{"category":"crush","question":"What’s the most classic excuse you heard to avoid defining the relationship?"},"ja":{"category":"ex","question":"関係が自然消滅・フェードアウトする前、最後に送られてきたずるい一言は？"}}}',
  1795474200
),
(
  'ex-018',
  'ex',
  '2026-05-18',
  '{"id":"ex-018","date":"2026-05-18","locales":{"zh":{"category":"ex","question":"断联后，对方用来试探你的第一句话，通常是哪一句？"},"zh-TW":{"category":"ex","question":"斷聯後，對方用來試探你的第一句話，通常是哪一句？"},"en":{"category":"ex","question":"When an ex reaches back out after no-contact, which opening line felt the most calculated?"},"ja":{"category":"ex","question":"連絡が途絶えた後、元恋人が様子見で送ってきた「ずるい最初の一言」は？"}}}',
  1795474200
),
(
  'crush-042',
  'crush',
  '2026-05-19',
  '{"id":"crush-042","date":"2026-05-19","locales":{"zh":{"category":"crush","question":"暧昧期，哪一句话最让人失眠？"},"zh-TW":{"category":"crush","question":"曖昧期，哪一句話最讓人失眠？"},"en":{"category":"crush","question":"During a talking stage, which line kept you up all night wondering what it meant?"},"ja":{"category":"crush","question":"曖昧な関係のとき、期待させて眠れなくさせた相手の一言は？"}}}',
  1795474200
),
(
  'conflict-041',
  'conflict',
  '2026-05-20',
  '{"id":"conflict-041","date":"2026-05-20","locales":{"zh":{"category":"conflict","question":"哪一句话，让你在关系里第一次感到孤立无援？"},"zh-TW":{"category":"conflict","question":"哪一句話，讓你在關係裡第一次感到孤立無援？"},"en":{"category":"conflict","question":"During the silent treatment, which line made you feel completely isolated?"},"ja":{"category":"conflict","question":"すれ違いの中で、関係の終わりを予感させた決定的な一言は？"}}}',
  1795474200
)
ON CONFLICT(id) DO UPDATE SET
  category = excluded.category,
  publish_date = excluded.publish_date,
  data = excluded.data,
  created_at = excluded.created_at;
