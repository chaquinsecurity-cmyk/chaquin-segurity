import { listSiteCameras } from "@/lib/cameras";
import { getDb } from "@/lib/db";
import { getLeadById, type Lead } from "@/lib/leads";

export const LEGAL_TYPES = ["empresa", "persona"] as const;
export type LegalType = (typeof LEGAL_TYPES)[number];

export const CLIENT_PLANS = [
  "camaras",
  "residencial",
  "pyme",
  "empresarial",
  "integral",
] as const;
export type ClientPlan = (typeof CLIENT_PLANS)[number];

export const PAYMENT_STATUSES = ["pagado", "pendiente", "vencido"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type ClientContact = {
  id: number;
  name: string;
  role: string | null;
  phone: string | null;
  email: string | null;
  is_primary: boolean;
};

export type ClientPayment = {
  id: number;
  due_on: string;
  paid_on: string | null;
  amount: number;
  status: PaymentStatus | string;
  method: string | null;
};

export type ClientProfile = {
  legal_type: LegalType | string;
  legal_name: string;
  document_id: string | null;
  address: string | null;
  city: string | null;
  plan: ClientPlan | string | null;
  contract_start: string | null;
  notes: string | null;
};

export type ClientFile = {
  lead: Lead;
  profile: ClientProfile;
  cameras: { cameras: number; doormen: number };
  contacts: ClientContact[];
  payments: ClientPayment[];
  formSubmitted: boolean;
};

export async function ensureClientFileTables() {
  const db = await getDb();
  await db.query(`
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
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_contacts (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      role TEXT,
      phone TEXT,
      email TEXT,
      is_primary BOOLEAN NOT NULL DEFAULT FALSE,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS client_contacts_lead_id_idx ON client_contacts (lead_id)`,
  );
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_payments (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      due_on DATE NOT NULL,
      paid_on DATE,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pagado', 'pendiente', 'vencido')),
      method TEXT
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS client_payments_lead_id_idx ON client_payments (lead_id)`,
  );
}

function isoDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function emptyProfile(plan: string | null): ClientProfile {
  return {
    legal_type: "",
    legal_name: "",
    document_id: null,
    address: null,
    city: null,
    plan,
    contract_start: null,
    notes: null,
  };
}

async function hasFormSubmitted(leadId: number) {
  const db = await getDb();
  try {
    const result = await db.query(
      `SELECT 1 FROM client_form_tokens
       WHERE lead_id = $1 AND submitted_at IS NOT NULL
       LIMIT 1`,
      [leadId],
    );
    return Boolean(result.rows[0]);
  } catch {
    return false;
  }
}

async function clearUnsubmittedIdentity(leadId: number) {
  const db = await getDb();
  await db.query(`DELETE FROM client_contacts WHERE lead_id = $1`, [leadId]);
  await db.query(`DELETE FROM client_payments WHERE lead_id = $1`, [leadId]);
  await db.query(
    `UPDATE client_profiles
     SET legal_name = '',
         document_id = NULL,
         address = NULL,
         city = NULL,
         plan = NULL,
         notes = NULL,
         contract_start = NULL
     WHERE lead_id = $1`,
    [leadId],
  );
}

async function countDevices(leadId: number) {
  const cameras = await listSiteCameras(leadId, { seed: false });
  return {
    cameras: cameras.filter((item) => item.kind === "camara").length,
    doormen: cameras.filter((item) => item.kind === "videoportero").length,
  };
}

export async function getClientFile(
  leadId: number,
  _options?: { seed?: boolean },
): Promise<ClientFile | null> {
  const lead = await getLeadById(leadId);
  if (!lead) return null;

  await ensureClientFileTables();
  const db = await getDb();
  const formSubmitted = await hasFormSubmitted(leadId);

  if (!formSubmitted) {
    await clearUnsubmittedIdentity(leadId);
  }

  const profile = await db.query<ClientProfile>(
    `SELECT legal_type, legal_name, document_id, address, city, plan, contract_start, notes
     FROM client_profiles
     WHERE lead_id = $1`,
    [leadId],
  );

  const stored = profile.rows[0];
  const row = formSubmitted ? (stored ?? emptyProfile(null)) : emptyProfile(null);

  const contacts = formSubmitted
    ? await db.query<ClientContact>(
        `SELECT id, name, role, phone, email, is_primary
         FROM client_contacts
         WHERE lead_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [leadId],
      )
    : { rows: [] as ClientContact[] };
  const payments = formSubmitted
    ? await db.query<ClientPayment>(
        `SELECT id, due_on, paid_on, amount, status, method
         FROM client_payments
         WHERE lead_id = $1
         ORDER BY due_on DESC, id DESC`,
        [leadId],
      )
    : { rows: [] as ClientPayment[] };

  return {
    lead,
    profile: {
      ...row,
      contract_start: isoDate(row.contract_start),
    },
    cameras: formSubmitted
      ? await countDevices(leadId)
      : { cameras: 0, doormen: 0 },
    contacts: contacts.rows.map((item) => ({
      ...item,
      is_primary: Boolean(item.is_primary),
    })),
    payments: payments.rows.map((item) => ({
      ...item,
      due_on: isoDate(item.due_on) ?? String(item.due_on),
      paid_on: isoDate(item.paid_on),
      amount: Number(item.amount),
    })),
    formSubmitted,
  };
}

export function isClientPlan(value: string): value is ClientPlan {
  return CLIENT_PLANS.includes(value as ClientPlan);
}

export function isPaymentStatus(value: string): value is PaymentStatus {
  return PAYMENT_STATUSES.includes(value as PaymentStatus);
}

export async function updateClientPlan(
  leadId: number,
  plan: ClientPlan,
): Promise<ClientFile | null> {
  const lead = await getLeadById(leadId);
  if (!lead) return null;

  await ensureClientFileTables();
  const db = await getDb();
  await db.query(
    `INSERT INTO client_profiles (lead_id, legal_type, legal_name, plan)
     VALUES ($1, 'persona', '', $2)
     ON CONFLICT (lead_id) DO UPDATE SET plan = EXCLUDED.plan`,
    [leadId, plan],
  );

  return getClientFile(leadId);
}

export async function addClientPayment(input: {
  leadId: number;
  dueOn: string;
  amount: number;
  status: PaymentStatus;
  method: string | null;
}): Promise<ClientPayment | null> {
  const lead = await getLeadById(input.leadId);
  if (!lead) return null;

  await ensureClientFileTables();
  const db = await getDb();
  const paidOn = input.status === "pagado" ? input.dueOn : null;
  const result = await db.query<ClientPayment>(
    `INSERT INTO client_payments (lead_id, due_on, paid_on, amount, status, method)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, due_on, paid_on, amount, status, method`,
    [
      input.leadId,
      input.dueOn,
      paidOn,
      input.amount,
      input.status,
      input.method,
    ],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    ...row,
    due_on: isoDate(row.due_on) ?? String(row.due_on),
    paid_on: isoDate(row.paid_on),
    amount: Number(row.amount),
  };
}

export type PaymentOverview = ClientPayment & {
  lead_id: number;
  client_name: string;
  plan: string | null;
};

export async function listPaymentOverview(): Promise<PaymentOverview[]> {
  await ensureClientFileTables();
  const db = await getDb();
  const result = await db.query<PaymentOverview>(
    `SELECT p.id, p.lead_id, p.due_on, p.paid_on, p.amount, p.status, p.method,
            l.name AS client_name, pr.plan
     FROM client_payments p
     INNER JOIN leads l ON l.id = p.lead_id
     LEFT JOIN client_profiles pr ON pr.lead_id = l.id
     ORDER BY
       CASE p.status WHEN 'vencido' THEN 0 WHEN 'pendiente' THEN 1 ELSE 2 END,
       p.due_on ASC`,
  );
  return result.rows.map((item) => ({
    ...item,
    due_on: isoDate(item.due_on) ?? String(item.due_on),
    paid_on: isoDate(item.paid_on),
    amount: Number(item.amount),
  }));
}

export async function markPaymentPaid(
  paymentId: number,
): Promise<ClientPayment | null> {
  await ensureClientFileTables();
  const db = await getDb();
  const today = new Date().toISOString().slice(0, 10);
  const result = await db.query<ClientPayment>(
    `UPDATE client_payments
     SET status = 'pagado', paid_on = COALESCE(paid_on, $2)
     WHERE id = $1
     RETURNING id, due_on, paid_on, amount, status, method`,
    [paymentId, today],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    ...row,
    due_on: isoDate(row.due_on) ?? String(row.due_on),
    paid_on: isoDate(row.paid_on),
    amount: Number(row.amount),
  };
}
