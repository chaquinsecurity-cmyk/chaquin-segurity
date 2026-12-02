import { getDb } from "@/lib/db";
import { getLeadById } from "@/lib/leads";

export type CallContact = {
  name: string;
  phone: string;
  role: string | null;
  primary: boolean;
};

export async function listCallContacts(leadId: number): Promise<CallContact[]> {
  const lead = await getLeadById(leadId);
  if (!lead) return [];

  const contacts: CallContact[] = [];
  const seen = new Set<string>();

  function add(contact: CallContact) {
    const phone = contact.phone.replace(/\s+/g, "");
    if (!phone || seen.has(phone)) return;
    seen.add(phone);
    contacts.push({ ...contact, phone: contact.phone.trim() });
  }

  const db = await getDb();
  try {
    const result = await db.query<{
      name: string;
      phone: string | null;
      role: string | null;
      is_primary: boolean;
    }>(
      `SELECT name, phone, role, is_primary
       FROM client_contacts
       WHERE lead_id = $1 AND phone IS NOT NULL AND trim(phone) <> ''
       ORDER BY is_primary DESC, sort_order ASC, id ASC`,
      [leadId],
    );
    for (const row of result.rows) {
      if (!row.phone) continue;
      add({
        name: row.name,
        phone: row.phone,
        role: row.role,
        primary: Boolean(row.is_primary),
      });
    }
  } catch {
    // table may not exist yet
  }

  add({
    name: lead.name,
    phone: lead.phone,
    role: "Titular",
    primary: contacts.every((item) => !item.primary),
  });

  return contacts;
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
