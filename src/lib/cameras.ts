import { getDb } from "@/lib/db";
import type { CameraKind, SiteCamera } from "@/lib/camera-types";

export type { CameraKind, SiteCamera } from "@/lib/camera-types";

const SAMPLE_CAMERAS: Array<{
  name: string;
  kind: CameraKind;
  sort_order: number;
}> = [
  { name: "Entrada principal", kind: "camara", sort_order: 1 },
  { name: "Patio", kind: "camara", sort_order: 2 },
  { name: "Garaje", kind: "camara", sort_order: 3 },
  { name: "Pasillo", kind: "camara", sort_order: 4 },
  { name: "Terraza", kind: "camara", sort_order: 5 },
  { name: "Videoportero entrada", kind: "videoportero", sort_order: 6 },
  { name: "Videoportero garaje", kind: "videoportero", sort_order: 7 },
];

async function ensureSiteCamerasTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS site_cameras (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('camara', 'videoportero')),
      stream_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS site_cameras_lead_id_idx ON site_cameras (lead_id)`,
  );
}

export function isSampleCamera(camera: SiteCamera): boolean {
  return !camera.stream_url;
}

async function seedSampleCameras(leadId: number): Promise<SiteCamera[]> {
  const db = await getDb();
  const inserted: SiteCamera[] = [];

  for (const camera of SAMPLE_CAMERAS) {
    const result = await db.query<SiteCamera>(
      `INSERT INTO site_cameras (lead_id, name, kind, stream_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, lead_id, name, kind, stream_url, sort_order`,
      [leadId, camera.name, camera.kind, "", camera.sort_order],
    );
    if (result.rows[0]) inserted.push(result.rows[0]);
  }

  return inserted;
}

export async function createSiteCamera(input: {
  leadId: number;
  name: string;
  kind: CameraKind;
  streamUrl?: string | null;
}): Promise<SiteCamera | null> {
  const name = input.name.trim();
  if (!name || name.length > 80) return null;
  if (input.kind !== "camara" && input.kind !== "videoportero") return null;

  await ensureSiteCamerasTable();
  const db = await getDb();
  const max = await db.query<{ max_order: number | string | null }>(
    `SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM site_cameras WHERE lead_id = $1`,
    [input.leadId],
  );
  const sortOrder = Number(max.rows[0]?.max_order ?? 0) + 1;
  const streamUrl = input.streamUrl?.trim() || "";

  const result = await db.query<SiteCamera>(
    `INSERT INTO site_cameras (lead_id, name, kind, stream_url, sort_order)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, lead_id, name, kind, stream_url, sort_order`,
    [input.leadId, name, input.kind, streamUrl, sortOrder],
  );

  return result.rows[0] ?? null;
}

export async function deleteSiteCamera(
  leadId: number,
  cameraId: number,
): Promise<boolean> {
  await ensureSiteCamerasTable();
  const db = await getDb();
  const result = await db.query<{ id: number }>(
    `DELETE FROM site_cameras
     WHERE id = $1 AND lead_id = $2
     RETURNING id`,
    [cameraId, leadId],
  );
  return Boolean(result.rows[0]);
}

export async function listSiteCameras(
  leadId: number,
  options?: { seed?: boolean },
): Promise<SiteCamera[]> {
  await ensureSiteCamerasTable();
  const db = await getDb();
  const result = await db.query<SiteCamera>(
    `SELECT id, lead_id, name, kind, stream_url, sort_order
     FROM site_cameras
     WHERE lead_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [leadId],
  );

  if (result.rows.length > 0) return result.rows;
  if (options?.seed === false) return [];
  return seedSampleCameras(leadId);
}
