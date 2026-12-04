"use client";

import { useCallback, useState } from "react";
import { CameraWall } from "@/components/camera-wall";
import { ClientHistoryPlayer } from "@/components/client-history-player";
import { useI18n } from "@/components/locale-provider";
import type { CameraFeedItem, CameraKind } from "@/lib/camera-types";
import { DEMO_HLS_URL } from "@/lib/demo-stream";

type AdminCamerasViewProps = {
  cameras: CameraFeedItem[];
  leadId: number;
};

type Tab = "live" | "history";

const fieldClass =
  "h-10 rounded-sm border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-accent";

export function AdminCamerasView({
  cameras: initialCameras,
  leadId,
}: AdminCamerasViewProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("live");
  const [cameras, setCameras] = useState(initialCameras);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<CameraKind>("camara");
  const [streamUrl, setStreamUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);

  const eventsUrl = useCallback(
    ({
      cameraId,
      from,
      to,
    }: {
      cameraId: number;
      from: string;
      to: string;
    }) =>
      `/api/admin/events?lead_id=${leadId}&camera_id=${cameraId}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    [leadId],
  );
  const downloadUrl = useCallback(
    (eventId: number) => `/api/admin/events/${eventId}/download`,
    [],
  );

  async function registerDevice(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/cameras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_id: leadId,
          name,
          kind,
          stream_url: streamUrl,
        }),
      });
      const payload = (await response.json()) as {
        camera?: CameraFeedItem;
        error?: string;
      };
      if (!response.ok || !payload.camera) {
        setError(
          payload.error === "name" ? t.admin.nameError : t.admin.registerError,
        );
        return;
      }
      setCameras((current) => [...current, payload.camera as CameraFeedItem]);
      setName("");
      setStreamUrl("");
      setRegisterOpen(false);
    } catch {
      setError(t.admin.registerError);
    } finally {
      setBusy(false);
    }
  }

  async function deleteDevice(id: number) {
    setPendingId(id);
    setError(null);
    try {
      const response = await fetch("/api/admin/cameras", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: leadId, id }),
      });
      if (!response.ok) {
        setError(t.admin.deleteDeviceError);
        return;
      }
      setCameras((current) => current.filter((camera) => camera.id !== id));
      setConfirmingId(null);
    } catch {
      setError(t.admin.deleteDeviceError);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("live")}
            className={`inline-flex h-11 items-center rounded-sm px-4 text-xs font-semibold tracking-wide uppercase sm:h-10 ${
              tab === "live"
                ? "bg-accent text-background"
                : "border border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {t.admin.live}
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`inline-flex h-11 items-center rounded-sm px-4 text-xs font-semibold tracking-wide uppercase sm:h-10 ${
              tab === "history"
                ? "bg-accent text-background"
                : "border border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {t.admin.recordings}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setRegisterOpen((open) => !open);
            setError(null);
          }}
          className={`inline-flex h-10 items-center rounded-sm px-4 text-xs font-semibold tracking-wide uppercase ${
            registerOpen
              ? "bg-accent text-background"
              : "border border-border bg-surface text-muted hover:text-foreground"
          }`}
        >
          {t.admin.register}
        </button>
      </div>

      {registerOpen ? (
        <form
          onSubmit={registerDevice}
          className="shrink-0 rounded-sm border border-border bg-surface/70 p-4"
        >
          <p className="text-xs font-medium tracking-[0.28em] text-accent uppercase">
            {t.admin.newDevice}
          </p>
          <p className="mt-1 text-sm text-muted">{t.admin.newDeviceBody}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-xs tracking-wide text-muted uppercase">
              {t.admin.deviceName}
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={80}
                placeholder={t.admin.namePlaceholder}
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs tracking-wide text-muted uppercase">
              {t.admin.deviceType}
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as CameraKind)}
                className={fieldClass}
              >
                <option value="camara">{t.common.camera}</option>
                <option value="videoportero">{t.common.doorman}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs tracking-wide text-muted uppercase sm:col-span-2 lg:col-span-1">
              {t.admin.signalOptional}
              <input
                value={streamUrl}
                onChange={(event) => setStreamUrl(event.target.value)}
                placeholder="https://…m3u8"
                className={fieldClass}
              />
              <button
                type="button"
                onClick={() => {
                  setStreamUrl(DEMO_HLS_URL);
                  if (name.trim().length < 2) setName("Sala demo HLS");
                }}
                className="self-start text-[0.65rem] font-semibold tracking-wide text-accent uppercase"
              >
                Usar señal de prueba HLS
              </button>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 w-full items-center justify-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase disabled:opacity-60"
              >
                {busy ? t.admin.saving : t.admin.add}
              </button>
            </div>
          </div>
          {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-xs font-medium tracking-[0.28em] text-muted uppercase">
              {t.admin.registered}
            </p>
            {cameras.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t.admin.noneYet}</p>
            ) : (
              <ul className="mt-3 flex max-h-44 flex-col gap-2 overflow-auto">
                {cameras.map((camera) => (
                  <li
                    key={camera.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-background/40 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm text-foreground">{camera.name}</p>
                      <p className="text-[0.65rem] tracking-[0.18em] text-muted uppercase">
                        {camera.kind === "videoportero"
                          ? t.common.doorman
                          : t.common.camera}
                      </p>
                    </div>
                    {confirmingId === camera.id ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={pendingId === camera.id}
                          onClick={() => deleteDevice(camera.id)}
                          className="inline-flex h-9 items-center rounded-sm bg-red-400/90 px-3 text-xs font-semibold tracking-wide text-background uppercase hover:bg-red-300 disabled:opacity-60"
                        >
                          {pendingId === camera.id
                            ? t.common.deleting
                            : t.common.confirm}
                        </button>
                        <button
                          type="button"
                          disabled={pendingId === camera.id}
                          onClick={() => setConfirmingId(null)}
                          className="inline-flex h-9 items-center rounded-sm border border-border bg-surface px-3 text-xs font-semibold tracking-wide text-muted uppercase hover:text-foreground"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={pendingId !== null}
                        onClick={() => setConfirmingId(camera.id)}
                        className="inline-flex h-9 items-center rounded-sm border border-border bg-surface px-3 text-xs font-semibold tracking-wide text-red-300 uppercase hover:border-red-300"
                      >
                        {t.common.delete}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      ) : null}

      {tab === "live" ? (
        <CameraWall cameras={cameras} />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <ClientHistoryPlayer
            cameras={cameras}
            unauthorizedHref="/admin"
            windowMessage={t.admin.historyWindow}
            eventsUrl={eventsUrl}
            downloadUrl={downloadUrl}
          />
        </div>
      )}
    </div>
  );
}
