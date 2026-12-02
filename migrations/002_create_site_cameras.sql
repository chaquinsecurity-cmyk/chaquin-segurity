CREATE TABLE IF NOT EXISTS site_cameras (
  id SERIAL PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('camara', 'videoportero')),
  stream_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS site_cameras_lead_id_idx ON site_cameras (lead_id);
