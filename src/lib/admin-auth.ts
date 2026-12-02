import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_ADMIN_PASSWORD } from "@/lib/admin-demo";

/**
 * Admin gate: httpOnly cookie `chaquin_admin_session` (not sessionStorage).
 * Password comes from ADMIN_PASSWORD, or the labeled demo key if unset.
 */
export const ADMIN_SESSION_COOKIE = "chaquin_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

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

export function createAdminSessionToken() {
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const payload = String(expiresAt);
  const signature = createHmac("sha256", signingKey())
    .update(payload)
    .digest("hex");
  return `${payload}.${signature}`;
}

export function adminSessionTokenIsValid(token: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = createHmac("sha256", signingKey())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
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

export async function getAdminSession() {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return false;
  return adminSessionTokenIsValid(token);
}
