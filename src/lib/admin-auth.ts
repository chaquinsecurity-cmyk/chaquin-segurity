import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_ADMIN_PASSWORD } from "@/lib/admin-demo";

/**
 * Admin gate: httpOnly cookie `chaquin_admin_session` (not sessionStorage).
 * Owner uses ADMIN_PASSWORD. Staff (admin/supervisor) use email + password.
 */
export const ADMIN_SESSION_COOKIE = "chaquin_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

export type StaffRole = "owner" | "admin" | "supervisor";

export type AdminSession = {
  role: StaffRole;
  staffId: number | null;
  name: string;
};

export function isDemoAdminAuth() {
  return !process.env.ADMIN_PASSWORD;
}

function adminPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEMO_ADMIN_PASSWORD;
}

function signingKey() {
  return createHash("sha256")
    .update(`chaquin-admin-session:${adminPassword()}`)
    .digest();
}

function digestPassword(password: string) {
  return createHash("sha256")
    .update(`chaquin-admin:${password}`)
    .digest();
}

export function adminPasswordsMatch(input: string) {
  const expected = digestPassword(adminPassword());
  const incoming = digestPassword(input);
  if (expected.length !== incoming.length) return false;
  return timingSafeEqual(expected, incoming);
}

export function signPayload(payload: string) {
  return createHmac("sha256", signingKey()).update(payload).digest("hex");
}

export function createAdminSessionToken(
  session: AdminSession = { role: "owner", staffId: null, name: "Admin" },
) {
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const payload = `${expiresAt}:${session.role}:${session.staffId ?? 0}:${encodeURIComponent(session.name)}`;
  return `${payload}.${signPayload(payload)}`;
}

export function readAdminSessionToken(token: string): AdminSession | null {
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return null;
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  if (!payload || !signature) return null;

  const expected = signPayload(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  if (!payload.includes(":")) {
    const expiresAt = Number(payload);
    if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
    return { role: "owner", staffId: null, name: "Admin" };
  }

  const [expiresRaw, role, staffRaw, ...nameParts] = payload.split(":");
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  if (role !== "owner" && role !== "admin" && role !== "supervisor") return null;
  const staffId = Number(staffRaw);
  return {
    role,
    staffId: Number.isInteger(staffId) && staffId > 0 ? staffId : null,
    name: decodeURIComponent(nameParts.join(":") || "Admin"),
  };
}

export function adminSessionTokenIsValid(token: string) {
  return Boolean(readAdminSessionToken(token));
}

export function adminSessionCookieOptions(maxAge = ADMIN_SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export function canManageOps(session: AdminSession | null | false) {
  return Boolean(session && (session.role === "owner" || session.role === "admin"));
}

export function isPlatformAdmin(session: AdminSession | null | false) {
  return canManageOps(session);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  return readAdminSessionToken(token);
}
