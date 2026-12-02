import type { CameraKind } from "@/lib/camera-types";
import { historyCutoffMs } from "@/lib/client-history";
import { getDb } from "@/lib/db";
import {
  isRecordingEventKind,
  type RecordingEvent,
  type RecordingEventKind,
} from "@/lib/recording-event-types";
import { ensureClientPortal } from "@/lib/client-portal";

type EventSeed = {
  hour: number;
  minute: number;
  kind: RecordingEventKind;
  duration_seconds: number;
};

const CAMERA_SEEDS: EventSeed[] = [
  { hour: 6, minute: 40, kind: "movimiento", duration_seconds: 24 },
  { hour: 9, minute: 15, kind: "vehiculo", duration_seconds: 36 },
  { hour: 12, minute: 48, kind: "persona", duration_seconds: 19 },
  { hour: 15, minute: 33, kind: "movimiento", duration_seconds: 48 },
  { hour: 18, minute: 2, kind: "alarma", duration_seconds: 27 },
  { hour: 22, minute: 11, kind: "movimiento", duration_seconds: 16 },
];

const DOORMAN_SEEDS: EventSeed[] = [
  { hour: 8, minute: 14, kind: "visita", duration_seconds: 42 },
  { hour: 11, minute: 3, kind: "visita", duration_seconds: 18 },
  { hour: 16, minute: 47, kind: "visita", duration_seconds: 55 },
  { hour: 19, minute: 22, kind: "movimiento", duration_seconds: 20 },
  { hour: 21, minute: 5, kind: "alarma", duration_seconds: 31 },
];

function mapEvent(row: RecordingEvent): RecordingEvent {
  const occurred =
    typeof row.occurred_at === "string"
      ? row.occurred_at
      : new Date(row.occurred_at).toISOString();
  return {
    ...row,
    occurred_at: occurred,
    kind: isRecordingEventKind(row.kind) ? row.kind : "movimiento",
    sample: Boolean(row.sample),
  };
}

async function ensureRecordingEventsTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS recording_events (
      id SERIAL PRIMARY KEY,
      camera_id INTEGER NOT NULL REFERENCES client_cameras(id) ON DELETE CASCADE,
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
    )
  `);
  await db.query(`
    CREATE INDEX IF NOT EXISTS recording_events_camera_occurred_idx
      ON recording_events (camera_id, occurred_at)
  `);
  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS recording_events_camera_occurred_kind_idx
      ON recording_events (camera_id, occurred_at, kind)
  `);
}

function seedsForKind(kind: CameraKind): EventSeed[] {
  return kind === "videoportero" ? DOORMAN_SEEDS : CAMERA_SEEDS;
}

async function insertDayEvents(
  cameraId: number,
  cameraKind: CameraKind,
  dayStart: Date,
) {
  const db = await getDb();
  const now = Date.now();
  const offset = (cameraId * 3) % 11;

  for (const seed of seedsForKind(cameraKind)) {
    const occurred = new Date(
      dayStart.getTime() +
        (seed.hour * 60 + Math.min(59, seed.minute + offset)) * 60 * 1000,
    );
    if (occurred.getTime() > now) continue;
    if (occurred.getTime() < historyCutoffMs()) continue;

    await db.query(
      `INSERT INTO recording_events
         (camera_id, occurred_at, kind, duration_seconds, clip_url, sample)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (camera_id, occurred_at, kind) DO NOTHING`,
      [cameraId, occurred.toISOString(), seed.kind, seed.duration_seconds, ""],
    );
  }
}

async function seedMissingEventDays() {
  const db = await getDb();
  const existing = await db.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM recording_events`,
  );
  if ((existing.rows[0]?.n ?? 0) > 0) return;

  const cameras = await db.query<{ id: number; kind: CameraKind }>(
    `SELECT id, kind FROM client_cameras`,
  );
  const offsets = [0, 1, 3, 10];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const camera of cameras.rows) {
    for (const daysAgo of offsets) {
      const day = new Date(today);
      day.setDate(today.getDate() - daysAgo);
      await insertDayEvents(camera.id, camera.kind, day);
    }
  }
}

export async function ensureRecordingEvents() {
  await ensureClientPortal();
  await ensureRecordingEventsTable();
  await seedMissingEventDays();
}

export async function listRecordingEventsForDay(options: {
  clientId: number;
  cameraId: number;
  from: Date;
  to: Date;
}): Promise<
  | { ok: true; events: RecordingEvent[]; sample: boolean }
  | { ok: false; error: "window" | "not_found" }
> {
  await ensureRecordingEvents();

  if (options.from.getTime() < historyCutoffMs()) {
    return { ok: false, error: "window" };
  }

  const db = await getDb();
  const camera = await db.query<{ id: number; kind: CameraKind }>(
    `SELECT id, kind FROM client_cameras WHERE id = $1 AND client_id = $2`,
    [options.cameraId, options.clientId],
  );
  const owned = camera.rows[0];
  if (!owned) return { ok: false, error: "not_found" };

  const cutoff = new Date(historyCutoffMs()).toISOString();
  const query = `
    SELECT id, camera_id, occurred_at, kind, duration_seconds, clip_url, sample
    FROM recording_events
    WHERE camera_id = $1
      AND occurred_at >= $2
      AND occurred_at < $3
      AND occurred_at >= $4
    ORDER BY occurred_at ASC
  `;
  const params = [
    options.cameraId,
    options.from.toISOString(),
    options.to.toISOString(),
    cutoff,
  ];

  let result = await db.query<RecordingEvent>(query, params);
  if (result.rows.length === 0 && options.from.getTime() <= Date.now()) {
    await insertDayEvents(owned.id, owned.kind, options.from);
    result = await db.query<RecordingEvent>(query, params);
  }

  const events = result.rows.map(mapEvent);
  return {
    ok: true,
    events,
    sample: events.length === 0 || events.every((event) => event.sample),
  };
}

export async function getRecordingEventForClient(
  clientId: number,
  eventId: number,
): Promise<
  | { ok: true; event: RecordingEvent }
  | { ok: false; error: "window" | "not_found" }
> {
  await ensureRecordingEvents();
  const db = await getDb();
  const result = await db.query<RecordingEvent>(
    `SELECT e.id, e.camera_id, e.occurred_at, e.kind, e.duration_seconds, e.clip_url, e.sample
     FROM recording_events e
     INNER JOIN client_cameras c ON c.id = e.camera_id
     WHERE e.id = $1 AND c.client_id = $2
     LIMIT 1`,
    [eventId, clientId],
  );
  const row = result.rows[0];
  if (!row) return { ok: false, error: "not_found" };

  const occurred = new Date(row.occurred_at);
  if (occurred.getTime() < historyCutoffMs()) {
    return { ok: false, error: "window" };
  }

  return { ok: true, event: mapEvent(row) };
}

export { sampleEventClip, sampleEventFilename } from "@/lib/recording-event-types";
