"use client";

import { useEffect, useRef, useState } from "react";

const ICE: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

type Signal = {
  offer: RTCSessionDescriptionInit | null;
  answer: RTCSessionDescriptionInit | null;
  phoneIce: RTCIceCandidateInit[];
  viewerIce: RTCIceCandidateInit[];
};

type Mode = "idle" | "phone" | "viewer";

async function readSignal(): Promise<Signal> {
  const response = await fetch("/api/demo/phone-signal", { cache: "no-store" });
  return (await response.json()) as Signal;
}

async function postSignal(body: Record<string, unknown>) {
  await fetch("/api/demo/phone-signal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function PhoneCameraDemo() {
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const appliedIce = useRef(new Set<string>());
  const [mode, setMode] = useState<Mode>("idle");
  const [status, setStatus] = useState("Elige un rol para la prueba.");
  const [error, setError] = useState<string | null>(null);
  const [httpsUrls, setHttpsUrls] = useState<string[]>([]);
  const [httpUrls, setHttpUrls] = useState<string[]>([]);
  const [secure, setSecure] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setSecure(window.isSecureContext);
    const port = window.location.port || "3000";
    const path = "/demo/camara-celular";
    void fetch("/api/demo/lan")
      .then((response) => response.json())
      .then((payload: { ips?: string[]; httpsPort?: number | null }) => {
        const ips = payload.ips ?? [];
        const httpsPort = payload.httpsPort;
        setHttpsUrls(
          httpsPort
            ? ips.map((ip) => `https://${ip}:${httpsPort}${path}`)
            : [],
        );
        setHttpUrls(ips.map((ip) => `http://${ip}:${port}${path}`));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode === "idle") return;
    let cancelled = false;

    async function tick() {
      if (cancelled) return;
      const pc = pcRef.current;
      if (!pc) return;
      try {
        const signal = await readSignal();
        if (mode === "phone" && signal.answer && !pc.currentRemoteDescription) {
          await pc.setRemoteDescription(signal.answer);
          setStatus("Celular conectado al muro.");
        }
        const incoming = mode === "phone" ? signal.viewerIce : signal.phoneIce;
        for (const candidate of incoming) {
          const key = JSON.stringify(candidate);
          if (appliedIce.current.has(key)) continue;
          appliedIce.current.add(key);
          try {
            await pc.addIceCandidate(candidate);
          } catch {
            // Candidate arrived before remote description; retry later.
            appliedIce.current.delete(key);
          }
        }
      } catch {
        // Keep polling while the demo is running.
      }
    }

    const id = window.setInterval(() => void tick(), 700);
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [mode]);

  async function startPhone() {
    setError(null);
    if (!window.isSecureContext) {
      setError(
        "El navegador del celular bloquea la cámara en HTTP. Abre la URL HTTPS de esta Mac, o prueba primero en esta misma página del teléfono si estás en localhost.",
      );
      return;
    }
    stop();
    setMode("phone");
    setStatus("Pidiendo permiso de la cámara…");
    try {
      await postSignal({ reset: true });
      appliedIce.current.clear();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
      });
      streamRef.current = stream;
      if (localRef.current) {
        localRef.current.srcObject = stream;
        void localRef.current.play().catch(() => {});
      }

      const pc = new RTCPeerConnection(ICE);
      pcRef.current = pc;
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void postSignal({
            ice: event.candidate.toJSON(),
            from: "phone",
          });
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await postSignal({ offer: pc.localDescription });
      setStatus("Cámara del celular en el aire. En el computador pulsa Ver en el muro.");
    } catch (cause) {
      setMode("idle");
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo abrir la cámara del celular.",
      );
    }
  }

  async function startViewer() {
    setError(null);
    stop();
    setMode("viewer");
    setStatus("Esperando la señal del celular…");
    appliedIce.current.clear();

    const pc = new RTCPeerConnection(ICE);
    pcRef.current = pc;
    pc.ontrack = (event) => {
      const [stream] = event.streams;
      if (remoteRef.current && stream) {
        remoteRef.current.srcObject = stream;
        void remoteRef.current.play().catch(() => {});
      }
      setStatus("EN VIVO · cámara del celular");
    };
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        void postSignal({ ice: event.candidate.toJSON(), from: "viewer" });
      }
    };

    const waitForOffer = async () => {
      for (let i = 0; i < 40; i += 1) {
        const signal = await readSignal();
        if (signal.offer) return signal.offer;
        await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      throw new Error("No llegó oferta del celular. Pulsa Transmitir en el teléfono primero.");
    };

    try {
      const offer = await waitForOffer();
      await pc.setRemoteDescription(offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await postSignal({ answer: pc.localDescription });
      setStatus("Respondimos al celular. Si no se ve, espera un segundo.");
    } catch (cause) {
      setMode("idle");
      setError(cause instanceof Error ? cause.message : "No se pudo ver la cámara.");
    }
  }

  function stop() {
    pcRef.current?.close();
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (localRef.current) localRef.current.srcObject = null;
    if (remoteRef.current) remoteRef.current.srcObject = null;
    setMode("idle");
    setStatus("Elige un rol para la prueba.");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {!secure ? (
        <p className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
          Esta pestaña no es un origen seguro. En el celular usa el enlace
          HTTPS de abajo; si Chrome o Safari avisan el certificado, entra
          igual (Avanzado → continuar).
        </p>
      ) : null}

      {httpsUrls.length > 0 || httpUrls.length > 0 ? (
        <div className="rounded-sm border border-border bg-surface/60 px-3 py-3 text-sm">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">
            En el celular, misma Wi‑Fi
          </p>
          <ul className="mt-2 space-y-2">
            {(httpsUrls.length > 0 ? httpsUrls : httpUrls).map((url) => (
              <li key={url} className="flex flex-wrap items-center gap-2">
                <a href={url} className="break-all text-accent">
                  {url}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(url).then(() => {
                      setCopied(url);
                      window.setTimeout(() => setCopied(null), 1600);
                    });
                  }}
                  className="text-[0.65rem] tracking-wide text-muted uppercase hover:text-accent"
                >
                  {copied === url ? "Copiada" : "Copiar"}
                </button>
              </li>
            ))}
          </ul>
          {httpsUrls.length > 0 ? (
            <p className="mt-2 text-xs leading-5 text-muted">
              Usa HTTPS en el teléfono para que el navegador deje usar la
              cámara. En esta Mac puedes quedarte en localhost y pulsar Ver en
              el muro.
            </p>
          ) : (
            <p className="mt-2 text-xs leading-5 text-muted">
              Si el celular bloquea la cámara, en la Mac corre{" "}
              <code className="text-accent">npm run dev:phone</code> y recarga
              esta página.
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">
          En el celular abre esta misma ruta usando la IP de la Mac. Si pide
          cámara y falla, en la Mac corre{" "}
          <code className="text-accent">npm run dev:phone</code>.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void startPhone()}
          className="inline-flex h-11 items-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase"
        >
          1. Transmitir cámara
        </button>
        <button
          type="button"
          onClick={() => void startViewer()}
          className="inline-flex h-11 items-center rounded-sm border border-border px-4 text-xs font-semibold tracking-wide text-foreground uppercase"
        >
          2. Ver en el muro
        </button>
        <button
          type="button"
          onClick={stop}
          className="inline-flex h-11 items-center rounded-sm px-4 text-xs font-semibold tracking-wide text-muted uppercase"
        >
          Detener
        </button>
      </div>

      <p className="text-sm text-muted">{status}</p>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      <div className="grid min-h-[18rem] flex-1 gap-3 lg:grid-cols-2">
        <div className="relative min-h-[16rem] overflow-hidden rounded-sm border border-border bg-[#07150f]">
          <video
            ref={localRef}
            className="h-full w-full object-cover"
            muted
            playsInline
            autoPlay
          />
          <span className="absolute top-2 left-2 rounded-sm bg-background/80 px-2 py-1 text-[0.65rem] tracking-[0.14em] text-accent uppercase">
            Celular · transmite
          </span>
        </div>
        <div className="relative min-h-[16rem] overflow-hidden rounded-sm border border-border bg-[#07150f]">
          <video
            ref={remoteRef}
            className="h-full w-full object-cover"
            muted
            playsInline
            autoPlay
          />
          <span className="absolute top-2 left-2 rounded-sm bg-background/80 px-2 py-1 text-[0.65rem] tracking-[0.14em] text-accent uppercase">
            Muro CHAQUÍN
          </span>
          <span className="absolute top-2 right-2 flex items-center gap-1.5 text-[0.65rem] text-accent">
            <span className="size-1.5 animate-pulse rounded-full bg-accent" />
            EN VIVO
          </span>
        </div>
      </div>
    </div>
  );
}
