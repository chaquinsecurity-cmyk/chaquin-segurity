import { randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { getLeadById, type Lead } from "@/lib/leads";
import { isMailConfigured, MAIL_FROM, sendClientFormEmail } from "@/lib/mail";
import {
  addClientPayment,
  ensureClientFileTables,
  isClientPlan,
  LEGAL_TYPES,
  type ClientPlan,
  type LegalType,
} from "@/lib/client-file";
import {
  isPaymentMethod,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from "@/lib/payment-methods";
import { planPrice } from "@/lib/plans";

const TOKEN_DAYS = 30;

export type OnboardingRecord = {
  token: string;
  lead: Lead;
  expires_at: string;
  submitted_at: string | null;
};

async function ensureTokenTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_form_tokens (
      token TEXT PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      submitted_at TIMESTAMPTZ
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS client_form_tokens_lead_id_idx ON client_form_tokens (lead_id)`,
  );
}

function isExpired(expiresAt: string | Date) {
  const date = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isNaN(date.getTime()) || date.getTime() < Date.now();
}

export async function issueFormToken(leadId: number): Promise<string> {
  await ensureTokenTable();
  const db = await getDb();
  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + TOKEN_DAYS * 24 * 60 * 60 * 1000);
  await db.query(
    `INSERT INTO client_form_tokens (token, lead_id, expires_at)
     VALUES ($1, $2, $3)`,
    [token, leadId, expires.toISOString()],
  );
  return token;
}

export async function getOnboardingByToken(
  token: string,
): Promise<OnboardingRecord | null> {
  if (!token || token.length < 16) return null;
  await ensureTokenTable();
  const db = await getDb();
  const result = await db.query<{
    token: string;
    lead_id: number;
    expires_at: string | Date;
    submitted_at: string | Date | null;
  }>(
    `SELECT token, lead_id, expires_at, submitted_at
     FROM client_form_tokens
     WHERE token = $1`,
    [token],
  );
  const row = result.rows[0];
  if (!row || isExpired(row.expires_at)) return null;
  const lead = await getLeadById(row.lead_id);
  if (!lead) return null;
  return {
    token: row.token,
    lead,
    expires_at:
      row.expires_at instanceof Date
        ? row.expires_at.toISOString()
        : String(row.expires_at),
    submitted_at: row.submitted_at
      ? row.submitted_at instanceof Date
        ? row.submitted_at.toISOString()
        : String(row.submitted_at)
      : null,
  };
}

export async function markFormSubmitted(token: string) {
  const db = await getDb();
  await db.query(
    `UPDATE client_form_tokens SET submitted_at = NOW() WHERE token = $1`,
    [token],
  );
}

export type OnboardingInput = {
  legal_type: LegalType;
  legal_name: string;
  document_id: string;
  address: string;
  city: string;
  plan: ClientPlan;
  payment_method: PaymentMethod | null;
  contacts: Array<{
    name: string;
    role: string;
    phone: string;
    email: string;
    is_primary: boolean;
  }>;
};

export function normalizeOnboardingInput(
  input: unknown,
): OnboardingInput | null {
  if (!input || typeof input !== "object") return null;
  const body = input as Record<string, unknown>;
  const legalType = String(body.legal_type ?? "");
  const legalName = String(body.legal_name ?? "").trim();
  const documentId = String(body.document_id ?? "").trim();
  const address = String(body.address ?? "").trim();
  const city = String(body.city ?? "").trim();
  const plan = String(body.plan ?? "");
  const paymentRaw = String(body.payment_method ?? "").trim();
  const payment_method = isPaymentMethod(paymentRaw) ? paymentRaw : null;
  if (!LEGAL_TYPES.includes(legalType as LegalType)) return null;
  if (!isClientPlan(plan)) return null;
  if (legalName.length < 2 || legalName.length > 160) return null;
  if (documentId.length < 5 || documentId.length > 40) return null;
  if (address.length < 8 || address.length > 240) return null;
  if (city.length < 2 || city.length > 80) return null;

  const rawContacts = Array.isArray(body.contacts) ? body.contacts : [];
  const contacts = rawContacts
    .slice(0, 6)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const name = String(row.name ?? "").trim();
      const phone = String(row.phone ?? "").trim();
      if (name.length < 2 || phone.length < 7) return null;
      return {
        name,
        role: String(row.role ?? "").trim(),
        phone,
        email: String(row.email ?? "").trim().toLowerCase(),
        is_primary: Boolean(row.is_primary),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (contacts.length < 1) return null;
  if (!contacts.some((item) => item.is_primary)) {
    contacts[0].is_primary = true;
  }

  return {
    legal_type: legalType as LegalType,
    legal_name: legalName,
    document_id: documentId,
    address,
    city,
    plan,
    payment_method,
    contacts,
  };
}

export async function saveOnboarding(
  leadId: number,
  input: OnboardingInput,
): Promise<void> {
  await ensureClientFileTables();
  const db = await getDb();
  await db.query(
    `INSERT INTO client_profiles
      (lead_id, legal_type, legal_name, document_id, address, city, plan, contract_start, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (lead_id) DO UPDATE SET
       legal_type = EXCLUDED.legal_type,
       legal_name = EXCLUDED.legal_name,
       document_id = EXCLUDED.document_id,
       address = EXCLUDED.address,
       city = EXCLUDED.city,
       plan = EXCLUDED.plan,
       contract_start = COALESCE(client_profiles.contract_start, EXCLUDED.contract_start)`,
    [
      leadId,
      input.legal_type,
      input.legal_name,
      input.document_id,
      input.address,
      input.city,
      input.plan,
      new Date().toISOString().slice(0, 10),
      null,
    ],
  );

  await db.query(`DELETE FROM client_contacts WHERE lead_id = $1`, [leadId]);
  let order = 1;
  for (const contact of input.contacts) {
    await db.query(
      `INSERT INTO client_contacts
        (lead_id, name, role, phone, email, is_primary, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        leadId,
        contact.name,
        contact.role || null,
        contact.phone,
        contact.email || null,
        contact.is_primary,
        order,
      ],
    );
    order += 1;
  }

  if (input.payment_method) {
    const existing = await db.query<{ id: number }>(
      `SELECT id FROM client_payments WHERE lead_id = $1 LIMIT 1`,
      [leadId],
    );
    if (!existing.rows[0]) {
      await addClientPayment({
        leadId,
        dueOn: new Date().toISOString().slice(0, 10),
        amount: planPrice(input.plan),
        status: "pendiente",
        method: PAYMENT_METHOD_LABELS[input.payment_method],
      });
    }
  }
}

export async function sendClosedClientForm(input: {
  lead: Lead;
  origin: string;
}): Promise<{
  emailed: boolean;
  to: string | null;
  from: string;
  formUrl: string;
  phone: string;
  error: "email" | "config" | "send" | null;
}> {
  const email = input.lead.email?.trim().toLowerCase() || null;
  const token = await issueFormToken(input.lead.id);
  const formUrl = `${input.origin}/clientes/ficha/${token}`;

  if (!email) {
    return {
      emailed: false,
      to: null,
      from: MAIL_FROM,
      formUrl,
      phone: input.lead.phone,
      error: "email",
    };
  }

  if (!(await isMailConfigured())) {
    return {
      emailed: false,
      to: email,
      from: MAIL_FROM,
      formUrl,
      phone: input.lead.phone,
      error: "config",
    };
  }

  const sent = await sendClientFormEmail({
    to: email,
    clientName: input.lead.name,
    formUrl,
  });

  return {
    emailed: sent.ok,
    to: email,
    from: MAIL_FROM,
    formUrl,
    phone: input.lead.phone,
    error: sent.ok ? null : sent.error,
  };
}

