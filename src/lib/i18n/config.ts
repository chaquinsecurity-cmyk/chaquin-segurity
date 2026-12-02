export const locales = ["es", "en", "pt"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "es";

export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_MAX_AGE = 60 * 60 * 24 * 365;

export const localeDateTag: Record<Locale, string> = {
  es: "es-CO",
  en: "en-US",
  pt: "pt-BR",
};

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function parseLocale(value: string | null | undefined): Locale | null {
  if (value && isLocale(value)) return value;
  return null;
}
