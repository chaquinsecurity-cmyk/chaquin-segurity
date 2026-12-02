import { cookies } from "next/headers";
import {
  defaultLocale,
  parseLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/lib/i18n/config";

export { LOCALE_COOKIE, LOCALE_MAX_AGE } from "@/lib/i18n/config";

export async function getRequestLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return parseLocale(value) ?? defaultLocale;
}
