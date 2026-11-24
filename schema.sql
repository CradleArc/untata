-- Untata · one active consensus vote per device per case per locale (guarantees cultural consensus isolation)
CREATE TABLE IF NOT EXISTS votes (
  day         TEXT NOT NULL,
  case_id     TEXT NOT NULL,
  locale      TEXT NOT NULL DEFAULT 'zh',
  bucket_id   TEXT NOT NULL,
  label_id    TEXT,
  voter_hash  TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (case_id, locale, voter_hash)
);

CREATE INDEX IF NOT EXISTS votes_tally_idx
  ON votes (case_id, locale, bucket_id);

CREATE INDEX IF NOT EXISTS votes_label_idx
  ON votes (case_id, locale, label_id);

-- Untata · dynamic cases table for API uploads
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

-- Untata · anonymized custom line frequency pool for semi-automatic consensus curation
CREATE TABLE IF NOT EXISTS custom_lines (
  case_id         TEXT NOT NULL,
  locale          TEXT NOT NULL DEFAULT 'en',
  category        TEXT NOT NULL,
  normalized_text TEXT NOT NULL,
  sample_text     TEXT NOT NULL,
  hits            INTEGER NOT NULL DEFAULT 1,
  nominated       INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'pending',
  updated_at      INTEGER NOT NULL,
  PRIMARY KEY (case_id, locale, normalized_text)
);

CREATE INDEX IF NOT EXISTS custom_lines_rank_idx
  ON custom_lines (locale, status, hits DESC, nominated DESC);
