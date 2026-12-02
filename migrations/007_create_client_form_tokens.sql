CREATE TABLE IF NOT EXISTS client_form_tokens (
  token TEXT PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS client_form_tokens_lead_id_idx ON client_form_tokens (lead_id);
