import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminSessionCookieOptions,
} from "@/lib/admin-auth";
import { sessionCookieFromStaff, verifyOtpChallenge } from "@/lib/admin-otp";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const code =
    body && typeof body === "object" && "code" in body
      ? String(body.code ?? "")
      : "";
  const staff = await verifyOtpChallenge(code);
  if (!staff) {
    return NextResponse.json({ error: "invalid" }, { status: 401 });
  }

  const store = await cookies();
  store.set(
    ADMIN_SESSION_COOKIE,
    sessionCookieFromStaff(staff),
    adminSessionCookieOptions(),
  );
  return NextResponse.json({ ok: true });
}
