CREATE TABLE IF NOT EXISTS client_profiles (
  lead_id INTEGER PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE,
  legal_type TEXT NOT NULL CHECK (legal_type IN ('empresa', 'persona')),
  legal_name TEXT NOT NULL,
  document_id TEXT,
  address TEXT,
  city TEXT,
  plan TEXT,
  contract_start DATE,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS client_contacts (
  id SERIAL PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT,
  phone TEXT,
  email TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS client_contacts_lead_id_idx ON client_contacts (lead_id);

CREATE TABLE IF NOT EXISTS client_payments (
  id SERIAL PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  due_on DATE NOT NULL,
  paid_on DATE,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pagado', 'pendiente', 'vencido')),
  method TEXT
);

CREATE INDEX IF NOT EXISTS client_payments_lead_id_idx ON client_payments (lead_id);
