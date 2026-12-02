import Image from "next/image";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type HeroProps = {
  t: Dictionary;
};

export function Hero({ t }: HeroProps) {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem-env(safe-area-inset-top,0px))] overflow-hidden sm:min-h-[calc(100svh-4.25rem-env(safe-area-inset-top,0px))]">
      <Image
        src="/hero-edificio.jpg"
        alt={t.hero.imageAlt}
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_28%] sm:object-[70%_center]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(12,35,24,0.88)_0%,rgba(12,35,24,0.62)_32%,rgba(12,35,24,0.22)_58%,rgba(12,35,24,0.08)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_top,rgba(12,35,24,0.4)_0%,transparent_45%,rgba(12,35,24,0.22)_100%)]"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-20 sm:px-8 sm:py-24 lg:py-28">
        <p className="font-display text-[clamp(2.35rem,14vw,6.25rem)] leading-[0.88] font-semibold tracking-[-0.04em] text-foreground">
          <span className="block">Chaquín</span>
          <span className="mt-1 block text-[0.42em] font-medium tracking-[0.34em] text-accent uppercase">
            Security
          </span>
        </p>

        <h1 className="mt-8 max-w-xl font-display text-3xl leading-tight font-medium text-balance sm:text-5xl sm:leading-[1.12]">
          {t.hero.headline}
        </h1>

        <p className="mt-5 max-w-md text-base leading-7 text-muted sm:text-lg sm:leading-8">
          {t.hero.body}
        </p>

        <a
          href="#contacto"
          className="mt-8 inline-flex h-12 w-full max-w-xs items-center justify-center rounded-sm bg-accent px-7 text-sm font-semibold tracking-wide text-background uppercase transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-fit"
        >
          {t.hero.cta}
        </a>
      </div>
    </section>
  );
}
