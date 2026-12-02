CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_demo TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_cameras (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('camara', 'videoportero')),
  live_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS client_cameras_client_id_idx ON client_cameras (client_id);

CREATE TABLE IF NOT EXISTS recordings (
  id SERIAL PRIMARY KEY,
  camera_id INTEGER NOT NULL REFERENCES client_cameras(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL,
  clip_url TEXT,
  available_until TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS recordings_camera_recorded_idx
  ON recordings (camera_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS client_sessions (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS client_sessions_token_idx ON client_sessions (token);
