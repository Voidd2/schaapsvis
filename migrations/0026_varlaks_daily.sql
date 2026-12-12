-- Aggregate engagement without visitor IDs, URL parameters or message contents.
CREATE TABLE IF NOT EXISTS varlaks_daily (
  day TEXT NOT NULL,
  audience TEXT NOT NULL CHECK (audience IN ('facebook','other')),
  metric TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count > 0),
  PRIMARY KEY (day, audience, metric)
);
