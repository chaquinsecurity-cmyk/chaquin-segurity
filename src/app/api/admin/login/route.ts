import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminPasswordsMatch,
  adminSessionCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const password = "password" in body ? String(body.password ?? "") : "";
  if (!password) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (!adminPasswordsMatch(password)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    createAdminSessionToken(),
    adminSessionCookieOptions(),
  );
  return response;
}
