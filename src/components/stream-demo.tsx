"use client";

import { useState } from "react";
import { CameraWall } from "@/components/camera-wall";
import { DEMO_HLS_URL } from "@/lib/demo-stream";

export function StreamDemo() {
  const [url, setUrl] = useState(DEMO_HLS_URL);
  const [playing, setPlaying] = useState(DEMO_HLS_URL);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const next = url.trim();
          if (next) setPlaying(next);
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs tracking-wide text-muted uppercase">
          Señal HTTPS (HLS .m3u8 o MP4)
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            spellCheck={false}
            className="h-11 rounded-sm border border-border bg-surface px-3 text-sm font-normal tracking-normal text-foreground normal-case outline-none focus:border-accent"
          />
        </label>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-sm bg-accent px-5 text-xs font-semibold tracking-wide text-background uppercase"
        >
          Reproducir
        </button>
        <button
          type="button"
          onClick={() => {
            setUrl(DEMO_HLS_URL);
            setPlaying(DEMO_HLS_URL);
          }}
          className="inline-flex h-11 items-center justify-center rounded-sm border border-border px-5 text-xs font-semibold tracking-wide text-foreground uppercase"
        >
          Señal de prueba
        </button>
      </form>

      <div className="min-h-[22rem] flex-1">
        <CameraWall
          cameras={[
            {
              id: 1,
              name: "Sala · demo HLS",
              kind: "camara",
              stream_url: playing,
            },
          ]}
        />
      </div>
    </div>
  );
}
