import type { CameraKind } from "@/lib/camera-types";
import { historyCutoffMs } from "@/lib/client-history";
import { listSiteCameras } from "@/lib/cameras";
import { getDb } from "@/lib/db";
import { recentSeedDays, seededEventsForDay } from "@/lib/recording-seed";
import {
  isRecordingEventKind,
  sampleEventClip,
  sampleEventFilename,
  type RecordingEvent,
} from "@/lib/recording-event-types";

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

async function ensureSiteRecordingEventsTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS site_recording_events (
      id SERIAL PRIMARY KEY,
      camera_id INTEGER NOT NULL REFERENCES site_cameras(id) ON DELETE CASCADE,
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
    CREATE INDEX IF NOT EXISTS site_recording_events_camera_occurred_idx
      ON site_recording_events (camera_id, occurred_at)
  `);
  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS site_recording_events_camera_occurred_kind_idx
      ON site_recording_events (camera_id, occurred_at, kind)
  `);
}

async function insertDayEvents(
  cameraId: number,
  cameraKind: CameraKind,
  dayStart: Date,
) {
  const db = await getDb();
  for (const moment of seededEventsForDay(cameraId, cameraKind, dayStart)) {
    await db.query(
      `INSERT INTO site_recording_events
         (camera_id, occurred_at, kind, duration_seconds, clip_url, sample)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (camera_id, occurred_at, kind) DO NOTHING`,
      [
        cameraId,
        moment.occurred.toISOString(),
        moment.kind,
        moment.duration_seconds,
        "",
      ],
    );
  }
}

async function seedLeadCameraDays(leadId: number) {
  const cameras = await listSiteCameras(leadId);
  for (const camera of cameras) {
    for (const day of recentSeedDays()) {
      await insertDayEvents(camera.id, camera.kind, day);
    }
  }
}

export async function ensureSiteRecordings(leadId: number) {
  await ensureSiteRecordingEventsTable();
  await seedLeadCameraDays(leadId);
}

export async function listSiteRecordingEventsForDay(options: {
  leadId: number;
  cameraId: number;
  from: Date;
  to: Date;
}): Promise<
  | { ok: true; events: RecordingEvent[]; sample: boolean }
  | { ok: false; error: "window" | "not_found" }
> {
  await ensureSiteRecordings(options.leadId);

  if (options.from.getTime() < historyCutoffMs()) {
    return { ok: false, error: "window" };
  }

  const db = await getDb();
  const camera = await db.query<{ id: number; kind: CameraKind }>(
    `SELECT id, kind FROM site_cameras WHERE id = $1 AND lead_id = $2`,
    [options.cameraId, options.leadId],
  );
  const owned = camera.rows[0];
  if (!owned) return { ok: false, error: "not_found" };

  const cutoff = new Date(historyCutoffMs()).toISOString();
  const query = `
    SELECT id, camera_id, occurred_at, kind, duration_seconds, clip_url, sample
    FROM site_recording_events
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

export async function getSiteRecordingEvent(eventId: number): Promise<
  | { ok: true; event: RecordingEvent }
  | { ok: false; error: "window" | "not_found" }
> {
  await ensureSiteRecordingEventsTable();
  const db = await getDb();
  const result = await db.query<RecordingEvent>(
    `SELECT e.id, e.camera_id, e.occurred_at, e.kind, e.duration_seconds, e.clip_url, e.sample
     FROM site_recording_events e
     INNER JOIN site_cameras c ON c.id = e.camera_id
     WHERE e.id = $1
     LIMIT 1`,
    [eventId],
  );
  const row = result.rows[0];
  if (!row) return { ok: false, error: "not_found" };

  const occurred = new Date(row.occurred_at);
  if (occurred.getTime() < historyCutoffMs()) {
    return { ok: false, error: "window" };
  }

  return { ok: true, event: mapEvent(row) };
}

export { sampleEventClip, sampleEventFilename };
