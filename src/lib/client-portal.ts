import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { CameraFeedItem, CameraKind } from "@/lib/camera-types";
import { DEMO_CLIENT } from "@/lib/client-demo";
import { HISTORY_WINDOW_DAYS } from "@/lib/client-history";
import { getDb } from "@/lib/db";

export { HISTORY_WINDOW_DAYS, isHistoryWithinWindow } from "@/lib/client-history";

export type ClientAccount = {
  id: number;
  name: string;
  email: string;
  lead_id?: number | null;
};

export type ClientCamera = CameraFeedItem & {
  client_id: number;
  live_url: string | null;
  sort_order: number;
};

export type ClientRecording = {
  id: number;
  camera_id: number;
  recorded_at: string;
  clip_url: string | null;
  available_until: string;
};

type CameraSeed = {
  name: string;
  kind: CameraKind;
  sort_order: number;
};

const DEMO_CAMERAS: CameraSeed[] = [
  { name: "Entrada principal", kind: "camara", sort_order: 1 },
  { name: "Jardín", kind: "camara", sort_order: 2 },
  { name: "Cochera", kind: "camara", sort_order: 3 },
  { name: "Azotea", kind: "camara", sort_order: 4 },
  { name: "Videoportero entrada", kind: "videoportero", sort_order: 5 },
  { name: "Videoportero garaje", kind: "videoportero", sort_order: 6 },
];

const OTHER_CLIENT_CAMERAS: CameraSeed[] = [
  { name: "Bodega norte", kind: "camara", sort_order: 1 },
  { name: "Bodega sur", kind: "camara", sort_order: 2 },
  { name: "Muelle", kind: "camara", sort_order: 3 },
  { name: "Oficina", kind: "camara", sort_order: 4 },
  { name: "Videoportero bodega", kind: "videoportero", sort_order: 5 },
];

function hashDemoPassword(password: string) {
  return createHash("sha256")
    .update(`chaquin-client-demo:${password}`)
    .digest("hex");
}

function passwordsMatch(storedHex: string, input: string) {
  const stored = Buffer.from(storedHex);
  const incoming = Buffer.from(hashDemoPassword(input));
  if (stored.length !== incoming.length) return false;
  return timingSafeEqual(stored, incoming);
}

function isoHoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function isoDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function plusDays(iso: string, days: number) {
  return new Date(new Date(iso).getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

async function ensureClientPortalTables() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_demo TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(
    `ALTER TABLE clients ADD COLUMN IF NOT EXISTS lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL`,
  );
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_cameras (
      id SERIAL PRIMARY KEY,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('camara', 'videoportero')),
      live_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS client_cameras_client_id_idx ON client_cameras (client_id)`,
  );
  await db.query(`
    CREATE TABLE IF NOT EXISTS recordings (
      id SERIAL PRIMARY KEY,
      camera_id INTEGER NOT NULL REFERENCES client_cameras(id) ON DELETE CASCADE,
      recorded_at TIMESTAMPTZ NOT NULL,
      clip_url TEXT,
      available_until TIMESTAMPTZ NOT NULL
    )
  `);
  await db.query(`
    CREATE INDEX IF NOT EXISTS recordings_camera_recorded_idx
      ON recordings (camera_id, recorded_at DESC)
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS client_sessions (
      id SERIAL PRIMARY KEY,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `);
  await db.query(
    `CREATE INDEX IF NOT EXISTS client_sessions_token_idx ON client_sessions (token)`,
  );
}

async function insertClientCameras(clientId: number, cameras: CameraSeed[]) {
  const db = await getDb();
  const inserted: ClientCamera[] = [];

  for (const camera of cameras) {
    const result = await db.query<ClientCamera>(
      `INSERT INTO client_cameras (client_id, name, kind, live_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, client_id, name, kind, live_url, sort_order`,
      [clientId, camera.name, camera.kind, "", camera.sort_order],
    );
    const row = result.rows[0];
    if (row) inserted.push(row);
  }

  return inserted;
}

async function insertSampleRecordings(cameras: ClientCamera[]) {
  const db = await getDb();
  const clips: Array<{ hoursAgo: number } | { daysAgo: number }> = [
    { hoursAgo: 2 },
    { hoursAgo: 18 },
    { daysAgo: 6 },
    { daysAgo: 14 },
    { daysAgo: 45 },
  ];

  for (const camera of cameras) {
    for (const clip of clips) {
      const recordedAt =
        "hoursAgo" in clip ? isoHoursAgo(clip.hoursAgo) : isoDaysAgo(clip.daysAgo);
      await db.query(
        `INSERT INTO recordings (camera_id, recorded_at, clip_url, available_until)
         VALUES ($1, $2, $3, $4)`,
        [camera.id, recordedAt, "", plusDays(recordedAt, HISTORY_WINDOW_DAYS)],
      );
    }
  }
}

async function seedDemoClients() {
  const db = await getDb();
  const existing = await db.query<{ id: number }>(
    `SELECT id FROM clients WHERE email = $1`,
    [DEMO_CLIENT.email],
  );
  if (existing.rows[0]) return;

  const demo = await db.query<ClientAccount>(
    `INSERT INTO clients (name, email, password_demo)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    [DEMO_CLIENT.name, DEMO_CLIENT.email, hashDemoPassword(DEMO_CLIENT.password)],
  );
  const demoClient = demo.rows[0];
  if (demoClient) {
    const cameras = await insertClientCameras(demoClient.id, DEMO_CAMERAS);
    await insertSampleRecordings(cameras);
  }

  const other = await db.query<ClientAccount>(
    `INSERT INTO clients (name, email, password_demo)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    [
      "Bodegas del Norte",
      "otro@chaquin.test",
      hashDemoPassword("no-es-el-cliente-demo"),
    ],
  );
  const otherClient = other.rows[0];
  if (otherClient) {
    const cameras = await insertClientCameras(otherClient.id, OTHER_CLIENT_CAMERAS);
    await insertSampleRecordings(cameras);
  }
}

export async function ensureClientPortal() {
  await ensureClientPortalTables();
  await seedDemoClients();
}

export async function authenticateClient(
  email: string,
  password: string,
): Promise<ClientAccount | null> {
  await ensureClientPortal();
  const db = await getDb();
  const result = await db.query<ClientAccount & { password_demo: string }>(
    `SELECT id, name, email, password_demo
     FROM clients
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [email.trim()],
  );
  const row = result.rows[0];
  if (!row || !passwordsMatch(row.password_demo, password)) return null;
  return { id: row.id, name: row.name, email: row.email };
}

export async function createClientSessionToken(clientId: number) {
  await ensureClientPortal();
  const db = await getDb();
  const token = randomBytes(32).toString("hex");
  await db.query(
    `INSERT INTO client_sessions (client_id, token, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '8 hours')`,
    [clientId, token],
  );
  return token;
}

export async function getClientBySessionToken(token: string) {
  await ensureClientPortal();
  const db = await getDb();
  const result = await db.query<ClientAccount>(
    `SELECT c.id, c.name, c.email, c.lead_id
     FROM client_sessions s
     INNER JOIN clients c ON c.id = s.client_id
     WHERE s.token = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [token],
  );
  return result.rows[0] ?? null;
}

export async function deleteClientSession(token: string) {
  await ensureClientPortal();
  const db = await getDb();
  await db.query(`DELETE FROM client_sessions WHERE token = $1`, [token]);
}

export async function listPortalUsers() {
  await ensureClientPortal();
  const db = await getDb();
  const result = await db.query<ClientAccount>(
    `SELECT id, name, email, lead_id FROM clients ORDER BY name ASC`,
  );
  return result.rows;
}

export async function createPortalUser(input: {
  name: string;
  email: string;
  password: string;
  leadId: number;
}): Promise<ClientAccount | { error: "email" | "invalid" | "lead" }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || !email.includes("@") || input.password.length < 6) {
    return { error: "invalid" };
  }
  await ensureClientPortal();
  const db = await getDb();
  const lead = await db.query<{ id: number }>(
    `SELECT id FROM leads WHERE id = $1`,
    [input.leadId],
  );
  if (!lead.rows[0]) return { error: "lead" };

  try {
    const created = await db.query<ClientAccount>(
      `INSERT INTO clients (name, email, password_demo, lead_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, lead_id`,
      [name, email, hashDemoPassword(input.password), input.leadId],
    );
    const client = created.rows[0];
    if (!client) return { error: "invalid" };

    const cameras = await db.query<{
      name: string;
      kind: CameraKind;
      stream_url: string | null;
      sort_order: number;
    }>(
      `SELECT name, kind, stream_url, sort_order
       FROM site_cameras
       WHERE lead_id = $1
       ORDER BY sort_order ASC, id ASC`,
      [input.leadId],
    );
    for (const camera of cameras.rows) {
      await db.query(
        `INSERT INTO client_cameras (client_id, name, kind, live_url, sort_order)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          client.id,
          camera.name,
          camera.kind,
          camera.stream_url || "",
          camera.sort_order,
        ],
      );
    }
    return client;
  } catch {
    return { error: "email" };
  }
}

export async function listClientCameras(clientId: number): Promise<ClientCamera[]> {
  await ensureClientPortal();
  const db = await getDb();
  const account = await db.query<{ lead_id: number | null }>(
    `SELECT lead_id FROM clients WHERE id = $1`,
    [clientId],
  );
  const leadId = account.rows[0]?.lead_id;
  if (leadId) {
    const site = await db.query<{
      id: number;
      name: string;
      kind: CameraKind;
      stream_url: string | null;
      sort_order: number;
    }>(
      `SELECT id, name, kind, stream_url, sort_order
       FROM site_cameras
       WHERE lead_id = $1
       ORDER BY sort_order ASC, id ASC`,
      [leadId],
    );
    if (site.rows.length > 0) {
      return site.rows.map((row) => ({
        id: row.id,
        client_id: clientId,
        name: row.name,
        kind: row.kind,
        live_url: row.stream_url,
        stream_url: row.stream_url,
        sort_order: row.sort_order,
      }));
    }
  }
  const result = await db.query<ClientCamera>(
    `SELECT id, client_id, name, kind, live_url, sort_order
     FROM client_cameras
     WHERE client_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [clientId],
  );
  return result.rows.map((row) => ({
    ...row,
    stream_url: row.live_url,
  }));
}

export async function listClientRecordings(
  clientId: number,
): Promise<ClientRecording[]> {
  await ensureClientPortal();
  const db = await getDb();
  const result = await db.query<ClientRecording>(
    `SELECT r.id, r.camera_id, r.recorded_at, r.clip_url, r.available_until
     FROM recordings r
     INNER JOIN client_cameras c ON c.id = r.camera_id
     WHERE c.client_id = $1
       AND r.available_until > NOW()
       AND r.recorded_at >= NOW() - INTERVAL '30 days'
     ORDER BY r.recorded_at DESC`,
    [clientId],
  );
  return result.rows;
}

export function toCameraFeed(cameras: ClientCamera[]): CameraFeedItem[] {
  return cameras.map((camera) => ({
    id: camera.id,
    name: camera.name,
    kind: camera.kind,
    stream_url: camera.live_url,
  }));
}
