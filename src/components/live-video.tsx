"use client";

import { useEffect, useRef, useState } from "react";
import { isHlsUrl } from "@/lib/demo-stream";

type LiveVideoProps = {
  src: string;
  className?: string;
};

export function LiveVideo({ src, className = "" }: LiveVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    setFailed(false);
    let cancelled = false;
    let hls: { destroy: () => void } | undefined;

    async function attach() {
      if (!video) return;

      if (isHlsUrl(src) && video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        void video.play().catch(() => {});
        return;
      }

      if (isHlsUrl(src)) {
        const { default: Hls } = await import("hls.js");
        if (cancelled || !videoRef.current) return;
        if (!Hls.isSupported()) {
          setFailed(true);
          return;
        }
        const instance = new Hls({ enableWorker: true });
        hls = instance;
        instance.loadSource(src);
        instance.attachMedia(videoRef.current);
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          void videoRef.current?.play().catch(() => {});
        });
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) setFailed(true);
        });
        return;
      }

      video.src = src;
      void video.play().catch(() => {});
    }

    void attach();

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  return (
    <>
      <video
        ref={videoRef}
        className={className}
        muted
        playsInline
        autoPlay
        onError={() => setFailed(true)}
      />
      {failed ? (
        <p className="absolute inset-0 flex items-center justify-center bg-[#07150f]/85 px-4 text-center text-sm text-red-300">
          No se pudo reproducir esta señal. El navegador necesita un HLS o MP4
          en HTTPS.
        </p>
      ) : null}
    </>
  );
}
