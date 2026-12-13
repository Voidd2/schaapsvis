CREATE TABLE IF NOT EXISTS campaign_engagement (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  active_ms INTEGER NOT NULL,
  depth INTEGER NOT NULL,
  played INTEGER NOT NULL,
  finished INTEGER NOT NULL,
  locations INTEGER NOT NULL,
  directions INTEGER NOT NULL,
  whatsapp INTEGER NOT NULL,
  phone INTEGER NOT NULL,
  signup_started INTEGER NOT NULL,
  new_signups INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS campaign_receipts (
  receipt_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);
