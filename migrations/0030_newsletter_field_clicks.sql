CREATE TABLE IF NOT EXISTS newsletter_field_clicks (
  session_hash TEXT PRIMARY KEY REFERENCES visitor_journeys(session_hash) ON DELETE CASCADE,
  on_varlaks INTEGER NOT NULL
);
