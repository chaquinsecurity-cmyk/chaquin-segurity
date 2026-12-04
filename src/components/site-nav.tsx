
"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type SiteNavProps = {
  lang: Locale;
  t: Dictionary;
};

export function SiteNav({ lang, t }: SiteNavProps) {
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <LanguageSwitcher current={lang} label={t.nav.languages} />

      <nav aria-label={t.nav.main} className="hidden items-center gap-2 lg:flex">
        <Link
          href={`/${lang}#servicios`}
          className="rounded-sm px-3 py-2 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
          {t.nav.services}
        </Link>

        <Link
          href={`/${lang}#productos`}
          className="rounded-sm px-3 py-2 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
          {t.nav.products}
        </Link>

        <Link
          href="/clientes/login"
          prefetch={false}
          className="rounded-sm border border-border px-4 py-2 text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.nav.clientAccess}
        </Link>

        <Link
          href={`/${lang}#contacto`}
          className="rounded-sm bg-accent px-4 py-2 text-sm font-medium whitespace-nowrap text-background transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t.nav.contactCta}
        </Link>
      </nav>

      <details
        className="relative lg:hidden"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("a")
          ) {
            event.currentTarget.open = false;
          }
        }}
      >
        <summary
          className="inline-flex size-11 list-none items-center justify-center rounded-sm border border-border text-foreground [&::-webkit-details-marker]:hidden"
          aria-label={t.nav.menu}
        >
          <MenuIcon />
        </summary>

        <div className="absolute right-0 z-[80] mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-sm border border-border bg-background p-3 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
          <nav aria-label={t.nav.main} className="flex flex-col gap-2">
            <Link
              href={`/${lang}#servicios`}
              className="inline-flex min-h-12 items-center rounded-sm px-3 text-base text-foreground"
            >
              {t.nav.services}
            </Link>

            <Link
              href={`/${lang}#productos`}
              className="inline-flex min-h-12 items-center rounded-sm px-3 text-base text-foreground"
            >
              {t.nav.products}
            </Link>

            <Link
              href="/clientes/login"
              prefetch={false}
              className="inline-flex min-h-12 items-center justify-center rounded-sm border border-border px-4 text-base font-medium text-foreground"
            >
              {t.nav.clientAccess}
            </Link>

            <Link
              href={`/${lang}#contacto`}
              className="inline-flex min-h-12 items-center justify-center rounded-sm bg-accent px-4 text-base font-medium text-background"
            >
              {t.nav.contactCta}
            </Link>
          </nav>
        </div>
      </details>
    </div>
  );
}

function MenuIcon() {
  return (
    <span
      className="relative inline-flex size-5 flex-col justify-center gap-[5px]"
      aria-hidden="true"
    >
      <span className="h-px w-5 bg-current" />
      <span className="h-px w-5 bg-current" />
      <span className="h-px w-5 bg-current" />
    </span>
  );
}
