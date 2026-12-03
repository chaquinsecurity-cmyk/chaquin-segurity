"use client";

import { useEffect, useRef } from "react";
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

const codes: Record<Locale, string> = {
  es: "ES",
  en: "EN",
  pt: "PT",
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
  const rootRef = useRef<HTMLDetailsElement>(null);
  const CurrentFlag = flags[current];

  async function selectLocale(locale: Locale) {
    rootRef.current?.removeAttribute("open");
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

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const root = rootRef.current;
      if (!root?.open) return;
      if (root.contains(event.target as Node)) return;
      root.removeAttribute("open");
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <details ref={rootRef} className="group relative">
      <summary
        aria-label={label}
        className="inline-flex h-9 list-none cursor-pointer items-center gap-2 rounded-full border border-zinc-300 bg-white px-2.5 text-zinc-800 shadow-sm transition-colors hover:border-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden"
      >
        <span className="inline-flex h-4 w-6 overflow-hidden rounded-[3px] ring-1 ring-zinc-200">
          <CurrentFlag className="h-full w-full" />
        </span>
        <span className="text-[0.7rem] font-semibold tracking-[0.14em]">
          {codes[current]}
        </span>
        <ChevronIcon />
      </summary>

      <div
        role="menu"
        aria-label={label}
        className="absolute right-0 z-[80] mt-2 min-w-[11.5rem] overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
      >
        {locales.map((locale) => {
          const Flag = flags[locale];
          const active = locale === current;

          return (
            <button
              key={locale}
              type="button"
              role="menuitem"
              onClick={() => void selectLocale(locale)}
              aria-current={active ? "true" : undefined}
              className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors ${
                active
                  ? "bg-zinc-100 font-medium text-zinc-900"
                  : "text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <span className="inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-zinc-200">
                <Flag className="h-full w-full" />
              </span>
              <span className="text-[0.7rem] font-semibold tracking-[0.14em] text-zinc-500">
                {codes[locale]}
              </span>
              <span>{labels[locale]}</span>
            </button>
          );
        })}
      </div>
    </details>
  );
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 12 12"
      className="size-3 shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2.4 4.2 6 7.8l3.6-3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
