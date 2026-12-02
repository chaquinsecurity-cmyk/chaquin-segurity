CREATE TABLE IF NOT EXISTS site_recording_events (
  id SERIAL PRIMARY KEY,
  camera_id INTEGER NOT NULL REFERENCES site_cameras(id) ON DELETE CASCADE,
  occurred_at TIMESTAMPTZ NOT NULL,
  kind TEXT NOT NULL CHECK (
    kind IN ('movimiento', 'visita', 'alarma', 'vehiculo', 'persona')
  ),
  duration_seconds INTEGER NOT NULL CHECK (
    duration_seconds >= 15 AND duration_seconds <= 60
  ),
  clip_url TEXT,
  sample BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (camera_id, occurred_at, kind)
);

CREATE INDEX IF NOT EXISTS site_recording_events_camera_occurred_idx
  ON site_recording_events (camera_id, occurred_at);
