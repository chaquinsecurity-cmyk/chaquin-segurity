"use client";

import { usePathname, useRouter } from "next/navigation";
import { FlagEn, FlagEs, FlagPt } from "@/components/flags";
import { locales, parseLocale, type Locale } from "@/lib/i18n/config";

const flags = {
  es: FlagEs,
  en: FlagEn,
  pt: FlagPt,
};

const labels: Record<Locale, string> = {
  es: "Español",
  en: "English",
  pt: "Português",
};

type LanguageSwitcherProps = {
  current: Locale;
  label: string;
};

function pathLocale(pathname: string): Locale | null {
  return parseLocale(pathname.split("/")[1]);
}

export function LanguageSwitcher({ current, label }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function selectLocale(locale: Locale) {
    if (locale === current) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale }),
    });

    const inPath = pathLocale(pathname);
    if (inPath) {
      const segments = pathname.split("/");
      segments[1] = locale;
      router.replace(segments.join("/") || `/${locale}`);
      router.refresh();
      return;
    }

    router.refresh();
  }

  return (
    <nav aria-label={label} className="flex items-center gap-1.5">
      {locales.map((locale) => {
        const Flag = flags[locale];
        const active = locale === current;

        return (
          <button
            key={locale}
            type="button"
            onClick={() => void selectLocale(locale)}
            aria-label={labels[locale]}
            aria-current={active ? "true" : undefined}
            title={labels[locale]}
            className={`inline-flex size-9 items-center justify-center overflow-hidden rounded-sm ring-1 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:size-8 ${
              active
                ? "ring-2 ring-accent ring-offset-1 ring-offset-background"
                : "ring-border hover:ring-muted"
            }`}
          >
            <Flag className="h-full w-full" />
          </button>
        );
      })}
    </nav>
  );
}
