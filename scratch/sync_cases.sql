-- Create cases table if not exists
CREATE TABLE IF NOT EXISTS cases (
  id           TEXT PRIMARY KEY,
  case_number  INTEGER NOT NULL,
  category     TEXT NOT NULL,
  publish_date TEXT NOT NULL,
  time         TEXT,
  data         TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS cases_date_idx
  ON cases (publish_date);

-- Upsert the 4 culturally-adapted cases into remote D1
INSERT INTO cases (id, case_number, category, publish_date, time, data, created_at)
VALUES 
(
  'case-2026-11-24',
  24,
  'conflict',
  '2026-11-24',
  '12:00',
  '{"id":"case-2026-11-24","caseNumber":"024","date":"2026-11-24","time":"12:00","locales":{"zh":{"category":"conflict","question":"关系里，哪一句话一出来，你就决定退回到“安全距离”了？"},"zh-TW":{"category":"conflict","question":"關係裡，哪一句話一出來，你就決定退回到「安全距離」了？"},"en":{"category":"crush","question":"What’s the most classic excuse you heard to avoid defining the relationship?"},"ja":{"category":"ex","question":"関係が自然消滅・フェードアウトする前、最後に送られてきたずるい一言は？"}}}',
  1795474200
),
(
  'ex-018',
  18,
  'ex',
  '2026-05-18',
  '12:00',
  '{"id":"ex-018","caseNumber":"018","date":"2026-05-18","time":"12:00","locales":{"zh":{"category":"ex","question":"断联后，对方用来试探你的第一句话，通常是哪一句？"},"zh-TW":{"category":"ex","question":"斷聯後，對方用來試探你的第一句話，通常是哪一句？"},"en":{"category":"ex","question":"When an ex reaches back out after no-contact, which opening line felt the most calculated?"},"ja":{"category":"ex","question":"連絡が途絶えた後、元恋人が様子見で送ってきた「ずるい最初の一言」は？"}}}',
  1795474200
),
(
  'crush-042',
  42,
  'crush',
  '2026-05-19',
  '12:00',
  '{"id":"crush-042","caseNumber":"042","date":"2026-05-19","time":"12:00","locales":{"zh":{"category":"crush","question":"暧昧期，哪一句话最让人失眠？"},"zh-TW":{"category":"crush","question":"曖昧期，哪一句話最讓人失眠？"},"en":{"category":"crush","question":"During a talking stage, which line kept you up all night wondering what it meant?"},"ja":{"category":"crush","question":"曖昧な関係のとき、期待させて眠れなくさせた相手の一言は？"}}}',
  1795474200
),
(
  'conflict-041',
  41,
  'conflict',
  '2026-05-20',
  '12:00',
  '{"id":"conflict-041","caseNumber":"041","date":"2026-05-20","time":"12:00","locales":{"zh":{"category":"conflict","question":"哪一句话，让你在关系里第一次感到孤立无援？"},"zh-TW":{"category":"conflict","question":"哪一句話，讓你在關係裡第一次感到孤立無援？"},"en":{"category":"conflict","question":"During the silent treatment, which line made you feel completely isolated?"},"ja":{"category":"conflict","question":"すれ違いの中で、関係の終わりを予感させた決定的な一言は？"}}}',
  1795474200
)
ON CONFLICT(id) DO UPDATE SET
  case_number = excluded.case_number,
  category = excluded.category,
  publish_date = excluded.publish_date,
  time = excluded.time,
  data = excluded.data,
  created_at = excluded.created_at;
