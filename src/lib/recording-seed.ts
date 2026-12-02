import { historyCutoffMs } from "@/lib/client-history";
import type { CameraKind } from "@/lib/camera-types";
import type { RecordingEventKind } from "@/lib/recording-event-types";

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

export type SeededEventMoment = {
  occurred: Date;
  kind: RecordingEventKind;
  duration_seconds: number;
};

export function seededEventsForDay(
  cameraId: number,
  cameraKind: CameraKind,
  dayStart: Date,
): SeededEventMoment[] {
  const now = Date.now();
  const offset = (cameraId * 3) % 11;
  const seeds = cameraKind === "videoportero" ? DOORMAN_SEEDS : CAMERA_SEEDS;
  const moments: SeededEventMoment[] = [];

  for (const seed of seeds) {
    const occurred = new Date(
      dayStart.getTime() +
        (seed.hour * 60 + Math.min(59, seed.minute + offset)) * 60 * 1000,
    );
    if (occurred.getTime() > now) continue;
    if (occurred.getTime() < historyCutoffMs()) continue;
    moments.push({
      occurred,
      kind: seed.kind,
      duration_seconds: seed.duration_seconds,
    });
  }

  return moments;
}

export function recentSeedDays() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return [0, 1, 3, 10].map((daysAgo) => {
    const day = new Date(today);
    day.setDate(today.getDate() - daysAgo);
    return day;
  });
}
