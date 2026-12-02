import { getDb } from "@/lib/db";

export type ClientIncident = {
  id: number;
  lead_id: number;
  note: string;
  author: string;
  created_at: string;
};

export type AccessGrant = {
  id: number;
  lead_id: number;
  camera_id: number | null;
  granted_by: string;
  note: string | null;
  created_at: string;
};

async function ensureOpsTables() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_incidents (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      note TEXT NOT NULL,
      author TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS access_grants (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      camera_id INTEGER,
      granted_by TEXT NOT NULL,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export async function listIncidents(leadId: number): Promise<ClientIncident[]> {
  await ensureOpsTables();
  const db = await getDb();
  const result = await db.query<ClientIncident>(
    `SELECT id, lead_id, note, author, created_at
     FROM client_incidents
     WHERE lead_id = $1
     ORDER BY created_at DESC
     LIMIT 40`,
    [leadId],
  );
  return result.rows;
}

export async function addIncident(input: {
  leadId: number;
  note: string;
  author: string;
}): Promise<ClientIncident | null> {
  const note = input.note.trim();
  if (note.length < 2) return null;
  await ensureOpsTables();
  const db = await getDb();
  const result = await db.query<ClientIncident>(
    `INSERT INTO client_incidents (lead_id, note, author)
     VALUES ($1, $2, $3)
     RETURNING id, lead_id, note, author, created_at`,
    [input.leadId, note, input.author.trim() || "Equipo"],
  );
  return result.rows[0] ?? null;
}

export async function listAccessGrants(leadId: number): Promise<AccessGrant[]> {
  await ensureOpsTables();
  const db = await getDb();
  const result = await db.query<AccessGrant>(
    `SELECT id, lead_id, camera_id, granted_by, note, created_at
     FROM access_grants
     WHERE lead_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [leadId],
  );
  return result.rows;
}

export async function grantAccess(input: {
  leadId: number;
  cameraId?: number | null;
  grantedBy: string;
  note?: string | null;
}): Promise<AccessGrant | null> {
  await ensureOpsTables();
  const db = await getDb();
  const result = await db.query<AccessGrant>(
    `INSERT INTO access_grants (lead_id, camera_id, granted_by, note)
     VALUES ($1, $2, $3, $4)
     RETURNING id, lead_id, camera_id, granted_by, note, created_at`,
    [
      input.leadId,
      input.cameraId ?? null,
      input.grantedBy.trim() || "Equipo",
      input.note?.trim() || "Ingreso autorizado",
    ],
  );
  return result.rows[0] ?? null;
}
