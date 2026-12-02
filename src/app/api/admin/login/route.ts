import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminPasswordsMatch,
  adminSessionCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-auth";
import { authenticateStaff } from "@/lib/staff";

async function readCredentials(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object") {
        return { email: "", password: "" };
      }
      const email =
        "email" in body ? String(body.email ?? "").trim() : "";
      const password =
        "password" in body ? String(body.password ?? "") : "";
      return { email, password };
    } catch {
      return { email: "", password: "" };
    }
  }
  const form = await request.formData();
  return {
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  };
}

function isFormPost(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  return !type.includes("application/json");
}

export async function POST(request: Request) {
  const { email, password } = await readCredentials(request);
  const form = isFormPost(request);

  if (!password) {
    if (form) {
      return NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);
    }
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  let token = "";
  if (email) {
    const staff = await authenticateStaff(email, password);
    if (staff) {
      token = createAdminSessionToken({
        role: staff.role,
        staffId: staff.id,
        name: staff.name,
      });
    }
  }
  if (!token && adminPasswordsMatch(password)) {
    token = createAdminSessionToken();
  }

  if (!token) {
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
    token,
    adminSessionCookieOptions(),
  );
  return response;
}
