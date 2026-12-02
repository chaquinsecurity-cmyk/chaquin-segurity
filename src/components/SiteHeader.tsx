import Link from "next/link";
import { Logo } from "@/components/logo";
import { SiteNav } from "@/components/site-nav";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type SiteHeaderProps = {
  lang: Locale;
  t: Dictionary;
};

export function SiteHeader({ lang, t }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-50 overflow-visible border-b border-border/70 bg-background/75 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-[4.25rem] sm:px-8">
        <Link
          href={`/${lang}`}
          className="min-w-0 rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
          aria-label={t.nav.homeAria}
        >
          <Logo />
        </Link>
        <SiteNav lang={lang} t={t} />
      </div>
    </header>
  );
}
