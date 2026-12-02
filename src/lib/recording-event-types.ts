export const RECORDING_EVENT_KINDS = [
  "movimiento",
  "visita",
  "alarma",
  "vehiculo",
  "persona",
] as const;

export type RecordingEventKind = (typeof RECORDING_EVENT_KINDS)[number];

export type RecordingEvent = {
  id: number;
  camera_id: number;
  occurred_at: string;
  kind: RecordingEventKind;
  duration_seconds: number;
  clip_url: string | null;
  sample: boolean;
};

export const RECORDING_EVENT_LABELS: Record<RecordingEventKind, string> = {
  movimiento: "Detección de movimiento",
  visita: "Visita al videoportero",
  alarma: "Alarma",
  vehiculo: "Vehículo",
  persona: "Persona en zona",
};

export function isRecordingEventKind(value: string): value is RecordingEventKind {
  return (RECORDING_EVENT_KINDS as readonly string[]).includes(value);
}

export function formatEventClock(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatEventDuration(seconds: number) {
  return `${seconds} s`;
}

export function sampleEventFilename(event: RecordingEvent) {
  const stamp = new Date(event.occurred_at);
  const hh = String(stamp.getHours()).padStart(2, "0");
  const mm = String(stamp.getMinutes()).padStart(2, "0");
  const ss = String(stamp.getSeconds()).padStart(2, "0");
  return `novedad-${event.kind}-${hh}${mm}${ss}-muestra.json`;
}

export function sampleEventClip(event: RecordingEvent, windowDays = 30) {
  return `${JSON.stringify(
    {
      muestra: true,
      nota: "Clip de muestra de CHAQUÍN SECURITY. En un sitio real este archivo sería solo el video de esta novedad (15–60 s), no la hora ni el día.",
      novedad_id: event.id,
      tipo: event.kind,
      inicio: event.occurred_at,
      duracion_segundos: event.duration_seconds,
      ventana_historial_dias: windowDays,
    },
    null,
    2,
  )}\n`;
}
