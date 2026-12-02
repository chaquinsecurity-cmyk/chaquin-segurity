import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type SiteHeaderProps = {
  lang: Locale;
  t: Dictionary;
};

export function SiteHeader({ lang, t }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:h-[4.25rem] sm:px-8">
        <Link
          href={`/${lang}`}
          className="rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
          aria-label={t.nav.homeAria}
        >
          <Logo />
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher current={lang} label={t.nav.languages} />

          <nav aria-label={t.nav.main} className="flex items-center gap-1 sm:gap-2">
            <Link
              href={`/${lang}#servicios`}
              className="hidden rounded-sm px-3 py-2 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent sm:inline"
            >
              {t.nav.services}
            </Link>
            <Link
              href="/clientes/login"
              prefetch={false}
              className="rounded-sm border border-border px-2.5 py-2 text-xs font-medium whitespace-nowrap text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-4 sm:text-sm"
            >
              {t.nav.clientAccess}
            </Link>
            <Link
              href={`/${lang}#contacto`}
              className="rounded-sm bg-accent px-2.5 py-2 text-xs font-medium whitespace-nowrap text-background transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-4 sm:text-sm"
            >
              {t.nav.contactCta}
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
