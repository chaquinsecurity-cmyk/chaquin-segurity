import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminPasswordsMatch,
  adminSessionCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-auth";

async function readPassword(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object" || !("password" in body)) {
        return "";
      }
      return String(body.password ?? "");
    } catch {
      return "";
    }
  }
  const form = await request.formData();
  return String(form.get("password") ?? "");
}

function isFormPost(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  return !type.includes("application/json");
}

export async function POST(request: Request) {
  const password = await readPassword(request);
  const form = isFormPost(request);

  if (!password) {
    if (form) {
      return NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);
    }
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (!adminPasswordsMatch(password)) {
    if (form) {
      return NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);
    }
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const response = form
    ? NextResponse.redirect(new URL("/admin", request.url), 303)
    : NextResponse.json({ ok: true });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    createAdminSessionToken(),
    adminSessionCookieOptions(),
  );
  return response;
}
