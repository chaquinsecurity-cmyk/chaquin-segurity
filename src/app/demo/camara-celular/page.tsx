"use client";

import { Logo } from "@/components/logo";
import { PhoneCameraDemo } from "@/components/phone-camera-demo";

export default function PhoneCameraPage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-[#0c2318] px-4 py-6 text-[#eef6f0] sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <a
            href="/demo/camara"
            className="text-sm text-muted hover:text-accent"
          >
            Demo HLS
          </a>
        </header>

        <div>
          <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
            Prueba en vivo
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">
            Cámara del celular en el muro
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            En el teléfono abre el enlace HTTPS, acepta el aviso del
            certificado y pulsa <strong>Transmitir cámara</strong>. En esta Mac,
            en esta misma página, pulsa <strong>Ver en el muro</strong>. Los dos
            tienen que estar en la misma Wi‑Fi.
          </p>
        </div>

        <PhoneCameraDemo />
      </div>
    </main>
  );
}
