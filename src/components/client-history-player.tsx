"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HistoryTimeline } from "@/components/history-timeline";
import { useI18n } from "@/components/locale-provider";
import type { CameraFeedItem } from "@/lib/camera-types";
import {
  applyMinutesToDay,
  endOfLocalDay,
  isHistoryDayWithinWindow,
  minutesFromMidnight,
  startOfLocalDay,
  toDateTimeLocalValue,
} from "@/lib/client-history";
import type { ClientSupport } from "@/lib/client-support";
import {
  formatEventClock,
  formatEventDuration,
  type RecordingEvent,
} from "@/lib/recording-event-types";

type ClientHistoryPlayerProps = {
  cameras: CameraFeedItem[];
  support?: ClientSupport;
  eventsUrl?: (input: {
    cameraId: number;
    from: string;
    to: string;
  }) => string;
  downloadUrl?: (eventId: number) => string;
  unauthorizedHref?: string;
  windowMessage?: string;
};

function defaultEventsUrl({
  cameraId,
  from,
  to,
}: {
  cameraId: number;
  from: string;
  to: string;
}) {
  return `/api/client/events?camera_id=${cameraId}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
}

function defaultDownloadUrl(eventId: number) {
  return `/api/client/events/${eventId}/download`;
}

type LoadState = "idle" | "loading" | "ready" | "empty" | "error";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

function historyBounds() {
  const max = new Date();
  return {
    max: toDateTimeLocalValue(max),
    defaultValue: toDateTimeLocalValue(max),
  };
}

function SupportLinks({ support }: { support: ClientSupport }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={support.whatsappHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-10 items-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase hover:bg-accent-strong"
      >
        {t.history.whatsapp}
      </a>
      <a
        href={support.emailHref}
        className="inline-flex h-10 items-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold tracking-wide text-foreground uppercase hover:border-accent"
      >
        {t.history.email}
      </a>
    </div>
  );
}

function HistoryFeed({
  camera,
  when,
  event,
}: {
  camera: CameraFeedItem;
  when: string;
  event: RecordingEvent | null;
}) {
  const { t } = useI18n();
  const isDoorman = camera.kind === "videoportero";
  const eventKind = event?.kind;
  const clock = new Date(when);

  return (
    <div className="relative overflow-hidden rounded-sm border border-border bg-[#07150f] aspect-video min-h-[16rem]">
      {camera.stream_url ? (
        <video
          className="h-full w-full object-cover"
          src={camera.stream_url}
          muted
          loop
          playsInline
          autoPlay
        />
      ) : (
        <div
          className={`cctv-feed absolute inset-0 ${
            isDoorman || eventKind === "visita" ? "cctv-feed-doorman" : ""
          } ${eventKind === "alarma" ? "cctv-feed-alarm" : ""}`}
          style={{
            filter: `hue-rotate(${(minutesFromMidnight(when) % 60) * 3}deg)`,
          }}
          aria-hidden="true"
        >
          <span className="cctv-scan" />
          <span className="cctv-noise" />
          {isDoorman || eventKind === "visita" || eventKind === "persona" ? (
            <span className="cctv-visitor" />
          ) : null}
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <span className="rounded-sm bg-background/80 px-2 py-1 text-[0.65rem] tracking-[0.14em] text-accent uppercase">
          {camera.name}
        </span>
        <span className="rounded-sm bg-background/80 px-2 py-1 text-[0.65rem] text-accent">
          {event
            ? t.history.sampleEvent.replace(
                "{duration}",
                formatEventDuration(event.duration_seconds),
              )
            : t.history.sampleRecording}
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
        <span className="font-mono text-sm text-accent">
          {Number.isNaN(clock.getTime())
            ? "--:--"
            : clock.toLocaleTimeString("es", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
        </span>
        {event ? (
          <span className="max-w-[60%] text-right text-[0.65rem] leading-4 text-foreground">
            {t.events[event.kind]}
          </span>
        ) : null}
      </div>
      {event ? (
        <span className="pointer-events-none absolute inset-x-3 bottom-10 h-1 overflow-hidden rounded-full bg-border">
          <span className="history-clip-progress block h-full bg-accent" />
        </span>
      ) : null}
    </div>
  );
}

export function ClientHistoryPlayer({
  cameras,
  support,
  eventsUrl = defaultEventsUrl,
  downloadUrl = defaultDownloadUrl,
  unauthorizedHref = "/clientes/login",
  windowMessage,
}: ClientHistoryPlayerProps) {
  const { t } = useI18n();
  const bounds = useMemo(historyBounds, []);
  const [cameraId, setCameraId] = useState(String(cameras[0]?.id ?? ""));
  const [when, setWhen] = useState(bounds.defaultValue);
  const [active, setActive] = useState(false);
  const [outOfWindow, setOutOfWindow] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [events, setEvents] = useState<RecordingEvent[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const camera = cameras.find((item) => String(item.id) === cameraId) ?? cameras[0];
  const selectedEvent = events.find((item) => item.id === selectedId) ?? null;
  const minutes = minutesFromMidnight(when);

  const dayKey = when.slice(0, 10);
  const fromIso = useMemo(
    () => startOfLocalDay(`${dayKey}T12:00`).toISOString(),
    [dayKey],
  );
  const toIso = useMemo(
    () => endOfLocalDay(`${dayKey}T12:00`).toISOString(),
    [dayKey],
  );

  const loadEvents = useCallback(
    async (signal?: AbortSignal) => {
      if (!camera) return;
      setLoadState("loading");
      setDownloadError(false);
      try {
        const response = await fetch(
          eventsUrl({ cameraId: camera.id, from: fromIso, to: toIso }),
          { signal },
        );
        if (response.status === 401) {
          window.location.href = unauthorizedHref;
          return;
        }
        if (response.status === 400) {
          const body = (await response.json()) as { error?: string };
          if (body.error === "window") {
            setOutOfWindow(true);
            setActive(false);
            setEvents([]);
            setLoadState("idle");
            return;
          }
        }
        if (!response.ok) {
          setLoadState("error");
          return;
        }
        const body = (await response.json()) as {
          events: RecordingEvent[];
        };
        setEvents(body.events);
        setLoadState(body.events.length === 0 ? "empty" : "ready");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadState("error");
      }
    },
    [camera, eventsUrl, fromIso, toIso, unauthorizedHref],
  );

  useEffect(() => {
    if (!active || outOfWindow) return;
    const controller = new AbortController();
    void loadEvents(controller.signal);
    return () => controller.abort();
  }, [active, outOfWindow, loadEvents]);

  function applyWhen(next: Date, clearEvent = false) {
    const start = startOfLocalDay(when);
    const end = endOfLocalDay(when);
    const clamped = new Date(
      Math.min(end.getTime() - 60 * 1000, Math.max(start.getTime(), next.getTime())),
    );
    setWhen(toDateTimeLocalValue(clamped));
    if (clearEvent) setSelectedId(null);
  }

  function onPlay() {
    if (!isHistoryDayWithinWindow(when)) {
      setOutOfWindow(true);
      setActive(false);
      setSelectedId(null);
      setEvents([]);
      return;
    }
    setOutOfWindow(false);
    setActive(true);
    setSelectedId(null);
  }

  function onScrub(nextMinutes: number) {
    applyWhen(applyMinutesToDay(when, nextMinutes), true);
  }

  function nudge(delta: number) {
    applyWhen(applyMinutesToDay(when, minutes + delta), true);
  }

  function selectEvent(event: RecordingEvent) {
    setSelectedId(event.id);
    setWhen(toDateTimeLocalValue(new Date(event.occurred_at)));
    setDownloadError(false);
  }

  async function downloadSelected() {
    if (!selectedEvent) return;
    setDownloading(true);
    setDownloadError(false);
    try {
      const response = await fetch(downloadUrl(selectedEvent.id));
      if (!response.ok) {
        setDownloadError(true);
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `novedad-${selectedEvent.kind}-muestra.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }

  const canDownload = Boolean(selectedEvent) && !outOfWindow && active;

  return (
    <section className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.history.camera}
          <select
            value={cameraId}
            onChange={(event) => {
              setCameraId(event.target.value);
              setSelectedId(null);
            }}
            className={fieldClass}
          >
            {cameras.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.history.dateTime}
          <input
            type="datetime-local"
            value={when}
            max={bounds.max}
            onChange={(event) => {
              const next = event.target.value;
              setWhen(next);
              setSelectedId(null);
              if (!isHistoryDayWithinWindow(next)) {
                setOutOfWindow(true);
                setActive(false);
                setEvents([]);
                setLoadState("idle");
              } else {
                setOutOfWindow(false);
              }
            }}
            className={fieldClass}
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onPlay}
        className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background hover:bg-accent-strong sm:w-fit"
      >
        {t.history.play}
      </button>

      {outOfWindow ? (
        <div className="flex flex-col gap-4 rounded-sm border border-accent/40 bg-surface px-4 py-5">
          <p className="text-sm leading-6 text-foreground" role="alert">
            {windowMessage ?? t.history.clientWindow}
          </p>
          {support ? <SupportLinks support={support} /> : null}
        </div>
      ) : null}

      {active && camera && !outOfWindow ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.85fr)]">
          <div className="flex flex-col gap-3">
            <HistoryFeed
              camera={camera}
              when={when}
              event={selectedEvent}
            />
            <div className="flex flex-wrap gap-2">
              {[
                { label: "−5 min", delta: -5 },
                { label: "−1 min", delta: -1 },
                { label: "+1 min", delta: 1 },
                { label: "+5 min", delta: 5 },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => nudge(item.delta)}
                  className="inline-flex h-10 items-center rounded-sm border border-border bg-surface px-3 text-xs font-semibold tracking-wide text-foreground uppercase hover:border-accent"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <aside className="flex flex-col gap-5">
            <div>
              <p className="text-xs font-medium tracking-[0.28em] text-accent uppercase">
                {t.history.timeline}
              </p>
              <p className="mt-1 text-xs text-muted">
                {t.history.timelineHint}
              </p>
            </div>

            <div className="lg:hidden">
              <HistoryTimeline
                orientation="horizontal"
                minutes={minutes}
                events={events}
                selectedId={selectedId}
                onScrub={onScrub}
                onSelectEvent={selectEvent}
              />
            </div>
            <div className="hidden lg:block">
              <HistoryTimeline
                orientation="vertical"
                minutes={minutes}
                events={events}
                selectedId={selectedId}
                onScrub={onScrub}
                onSelectEvent={selectEvent}
              />
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium tracking-[0.28em] text-accent uppercase">
                  {t.history.events}
                </p>
              </div>

              {loadState === "loading" ? (
                <p className="rounded-sm border border-border bg-surface px-4 py-5 text-sm text-muted">
                  {t.history.loadingEvents}
                </p>
              ) : null}

              {loadState === "error" ? (
                <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface px-4 py-5">
                  <p className="text-sm text-red-300" role="alert">
                    {t.history.eventsError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadEvents()}
                    className="inline-flex h-10 w-fit items-center rounded-sm border border-border px-4 text-xs font-semibold tracking-wide uppercase hover:border-accent"
                  >
                    {t.history.retry}
                  </button>
                </div>
              ) : null}

              {loadState === "empty" ? (
                <p className="rounded-sm border border-border bg-surface px-4 py-5 text-sm text-muted">
                  {t.history.eventsEmpty}
                </p>
              ) : null}

              {loadState === "ready" ? (
                <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  {events.map((item) => {
                    const selected = item.id === selectedId;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => selectEvent(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-sm border px-3 py-2 text-left ${
                            selected
                              ? "border-accent bg-surface"
                              : "border-border bg-[#07150f] hover:border-accent"
                          }`}
                        >
                          <span className="flex flex-col">
                            <span className="text-sm text-foreground">
                              {t.events[item.kind]}
                            </span>
                            <span className="text-xs text-muted">
                              {formatEventClock(item.occurred_at)}
                            </span>
                          </span>
                          <span className="text-xs text-accent">
                            {formatEventDuration(item.duration_seconds)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={!canDownload || downloading}
                onClick={() => void downloadSelected()}
                className="inline-flex h-11 items-center justify-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-45"
              >
                {downloading ? t.history.downloading : t.history.download}
              </button>
              {!selectedEvent ? (
                <p className="text-xs leading-5 text-muted">
                  {t.history.downloadHint}
                </p>
              ) : (
                <p className="text-xs leading-5 text-muted">
                  {t.history.downloadClip
                    .replace("{kind}", t.events[selectedEvent.kind].toLowerCase())
                    .replace(
                      "{duration}",
                      formatEventDuration(selectedEvent.duration_seconds),
                    )}
                </p>
              )}
              {downloadError ? (
                <p className="text-xs text-red-300" role="alert">
                  {t.history.downloadError}
                </p>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
