import { connection } from "next/server";
import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE, LOCALE_MAX_AGE } from "@/lib/i18n/config";

export async function POST(request: Request) {
  await connection();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const locale =
    body && typeof body === "object" && "locale" in body
      ? String((body as { locale?: unknown }).locale)
      : "";

  if (!isLocale(locale)) {
    return Response.json({ error: "locale" }, { status: 400 });
  }

  const jar = await cookies();
  jar.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_MAX_AGE,
  });

  return Response.json({ ok: true, locale });
}
