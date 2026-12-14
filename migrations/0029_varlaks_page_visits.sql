CREATE TABLE IF NOT EXISTS varlaks_page_visits (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  first_seen TEXT NOT NULL,
  narrow INTEGER NOT NULL,
  visible_ms INTEGER NOT NULL,
  active_ms INTEGER NOT NULL,
  depth INTEGER NOT NULL,
  sections INTEGER NOT NULL,
  played INTEGER NOT NULL,
  whatsapp INTEGER NOT NULL,
  signup_started INTEGER NOT NULL,
  new_signups INTEGER NOT NULL DEFAULT 0
);
