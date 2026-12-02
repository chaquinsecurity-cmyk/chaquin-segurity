import { getDb } from "@/lib/db";
import { type LeadListItem, type LeadStatus } from "@/lib/lead-status";

export { LEAD_STATUSES, isLeadStatus } from "@/lib/lead-status";
export type { LeadListItem, LeadStatus } from "@/lib/lead-status";

export const SITE_TYPES = ["hogar", "negocio"] as const;
export const SERVICES = [
  "movil",
  "camaras",
  "portero",
  "diagnostico",
] as const;
export type SiteType = (typeof SITE_TYPES)[number];
export type Service = (typeof SERVICES)[number];

export type LeadInput = {
  name: string;
  phone: string;
  email: string | null;
  site_type: SiteType | null;
  service: Service | null;
  details: string;
};

export type Lead = LeadInput & {
  id: number;
  status: LeadStatus | string;
  created_at: string | Date;
};


export type NormalizeResult =
  | { ok: true; value: LeadInput }
  | { ok: false; error: string };

const SITE_TYPE_SET = new Set<string>(SITE_TYPES);
const SERVICE_SET = new Set<string>(SERVICES);

export function toLeadListItem(lead: Lead): LeadListItem {
  return {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    service: lead.service,
    status: lead.status,
    created_at:
      lead.created_at instanceof Date
        ? lead.created_at.toISOString()
        : String(lead.created_at),
  };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeLeadInput(input: unknown): NormalizeResult {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "invalid" };
  }

  const body = input as Record<string, unknown>;
  const name = asString(body.name);
  const phone = asString(body.phone);
  const email = asString(body.email).toLowerCase();
  const siteType = asString(body.site_type);
  const service = asString(body.service);
  const details = asString(body.details);

  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: "name" };
  }
  if (phone.length < 7 || phone.length > 40) {
    return { ok: false, error: "phone" };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "email" };
  }
  if (siteType && !SITE_TYPE_SET.has(siteType)) {
    return { ok: false, error: "site_type" };
  }
  if (service && !SERVICE_SET.has(service)) {
    return { ok: false, error: "service" };
  }
  if (details.length < 4 || details.length > 4000) {
    return { ok: false, error: "details" };
  }

  return {
    ok: true,
    value: {
      name,
      phone,
      email: email || null,
      site_type: siteType ? (siteType as SiteType) : null,
      service: service ? (service as Service) : null,
      details,
    },
  };
}

export async function createLead(input: LeadInput): Promise<Lead> {
  const db = await getDb();
  const result = await db.query<Lead>(
    `INSERT INTO leads (name, phone, email, site_type, service, details)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, phone, email, site_type, service, details, status, created_at`,
    [
      input.name,
      input.phone,
      input.email,
      input.site_type,
      input.service,
      input.details,
    ],
  );

  const lead = result.rows[0];
  if (!lead) {
    throw new Error("Lead insert returned no row");
  }
  return lead;
}

export async function getLeadById(id: number): Promise<Lead | null> {
  const db = await getDb();
  const result = await db.query<Lead>(
    `SELECT id, name, phone, email, site_type, service, details, status, created_at
     FROM leads
     WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function listLeads(): Promise<Lead[]> {
  const db = await getDb();
  const result = await db.query<Lead>(
    `SELECT id, name, phone, email, site_type, service, details, status, created_at
     FROM leads
     ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
}

export async function deleteLead(id: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.query<{ id: number }>(
    `DELETE FROM leads WHERE id = $1 RETURNING id`,
    [id],
  );
  return Boolean(result.rows[0]);
}

export async function updateLeadStatus(
  id: number,
  status: LeadStatus,
): Promise<Lead | null> {
  const db = await getDb();
  const result = await db.query<Lead>(
    `UPDATE leads
     SET status = $1
     WHERE id = $2
     RETURNING id, name, phone, email, site_type, service, details, status, created_at`,
    [status, id],
  );
  return result.rows[0] ?? null;
}
