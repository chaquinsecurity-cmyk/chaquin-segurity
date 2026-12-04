import { connection } from "next/server";
import type { Metadata } from "next";
import { LocaleProvider } from "@/components/locale-provider";
import { Logo } from "@/components/logo";
import { StreamDemo } from "@/components/stream-demo";
import { DocumentLang } from "@/components/document-lang";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Demo de cámara",
  robots: { index: false, follow: false },
};

export default async function CameraDemoPage() {
  await connection();
  const locale = await getRequestLocale();
  const t = getDictionary(locale);

  return (
    <LocaleProvider locale={locale} t={t}>
      <DocumentLang lang={locale} />
      <main className="flex min-h-dvh flex-1 flex-col bg-[#0c2318] px-4 py-6 text-[#eef6f0] sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Logo />
            <div className="flex items-center gap-4">
              <a
                href="/demo/camara-celular"
                className="text-sm text-accent hover:text-accent-strong"
              >
                Probar cámara del celular
              </a>
              <a
                href={`/${locale}`}
                className="text-sm text-muted hover:text-accent"
              >
                Volver al inicio
              </a>
            </div>
          </header>

          <div>
            <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
              Demostración
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">
              ¿Se puede ver una cámara en el muro?
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              El QR de Imou Life no es una URL de video. Esta página reproduce
              un HLS de prueba (el mismo formato que Imou Open Platform
              entrega). Si se ve, una cámara Imou podrá entrar al sistema
              pegando su enlace <code className="text-accent">.m3u8</code> en
              Señal.
            </p>
          </div>

          <StreamDemo />
        </div>
      </main>
    </LocaleProvider>
  );
}
