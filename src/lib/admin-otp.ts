import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import {
  adminSessionCookieOptions,
  createAdminSessionToken,
  signPayload,
} from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { sendAuthCodeEmail } from "@/lib/mail";
import { sendAuthCodeSms } from "@/lib/sms";
import { getStaffById, type StaffUser } from "@/lib/staff";

export const OTP_COOKIE = "chaquin_admin_otp";
const OTP_MAX_AGE = 10 * 60;
const OTP_TTL_MS = OTP_MAX_AGE * 1000;
const MAX_ATTEMPTS = 5;

export type OtpChannel = "email" | "phone";

function hashCode(code: string) {
  return createHash("sha256").update(`chaquin-otp:${code}`).digest("hex");
}

function codesMatch(storedHex: string, code: string) {
  const stored = Buffer.from(storedHex);
  const incoming = Buffer.from(hashCode(code.replace(/\s/g, "")));
  if (stored.length !== incoming.length) return false;
  return timingSafeEqual(stored, incoming);
}

async function ensureOtpTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_otp_challenges (
      id SERIAL PRIMARY KEY,
      staff_id INTEGER NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'phone')),
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function createOtpCookie(staffId: number, challengeId: number) {
  const expiresAt = Date.now() + OTP_TTL_MS;
  const payload = `${expiresAt}:${staffId}:${challengeId}`;
  return `${payload}.${signPayload(payload)}`;
}

export function readOtpCookie(token: string): {
  staffId: number;
  challengeId: number;
} | null {
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return null;
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  const expected = signPayload(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [expiresRaw, staffRaw, challengeRaw] = payload.split(":");
  const expiresAt = Number(expiresRaw);
  const staffId = Number(staffRaw);
  const challengeId = Number(challengeRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  if (!Number.isInteger(staffId) || staffId < 1) return null;
  if (!Number.isInteger(challengeId) || challengeId < 1) return null;
  return { staffId, challengeId };
}

export async function startOtpChallenge(
  staff: StaffUser,
  channel: OtpChannel,
): Promise<{ ok: true; channel: OtpChannel } | { ok: false; error: string }> {
  await ensureOtpTable();
  const db = await getDb();
  const recent = await db.query<{
    id: number;
    channel: string;
    created_at: string;
    expires_at: string;
    attempts: number;
  }>(
    `SELECT id, channel, created_at, expires_at, attempts
     FROM admin_otp_challenges
     WHERE staff_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [staff.id],
  );
  const last = recent.rows[0];
  if (last && Date.now() - new Date(last.created_at).getTime() < 45_000) {
    if (
      new Date(last.expires_at).getTime() > Date.now() &&
      last.attempts < MAX_ATTEMPTS
    ) {
      const store = await cookies();
      store.set(OTP_COOKIE, createOtpCookie(staff.id, last.id), {
        ...adminSessionCookieOptions(OTP_MAX_AGE),
      });
      return {
        ok: true,
        channel: last.channel === "phone" ? "phone" : "email",
      };
    }
    return { ok: false, error: "rate" };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
  const inserted = await db.query<{ id: number }>(
    `INSERT INTO admin_otp_challenges (staff_id, code_hash, channel, expires_at)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [staff.id, hashCode(code), channel, expiresAt],
  );
  const challengeId = inserted.rows[0]?.id;
  if (!challengeId) return { ok: false, error: "send" };

  if (channel === "phone") {
    if (!staff.phone) return { ok: false, error: "nophone" };
    const sent = await sendAuthCodeSms(staff.phone, code);
    if (!sent.ok) return { ok: false, error: sent.error };
  } else {
    const sent = await sendAuthCodeEmail(staff.email, code);
    if (!sent.ok) return { ok: false, error: sent.error };
  }

  const store = await cookies();
  store.set(OTP_COOKIE, createOtpCookie(staff.id, challengeId), {
    ...adminSessionCookieOptions(OTP_MAX_AGE),
  });
  return { ok: true, channel };
}

export async function verifyOtpChallenge(code: string): Promise<StaffUser | null> {
  await ensureOtpTable();
  const store = await cookies();
  const token = store.get(OTP_COOKIE)?.value;
  if (!token) return null;
  const pending = readOtpCookie(token);
  if (!pending) return null;

  const db = await getDb();
  const result = await db.query<{
    id: number;
    code_hash: string;
    attempts: number;
    expires_at: string;
  }>(
    `SELECT id, code_hash, attempts, expires_at
     FROM admin_otp_challenges
     WHERE id = $1 AND staff_id = $2
     LIMIT 1`,
    [pending.challengeId, pending.staffId],
  );
  const row = result.rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  if (row.attempts >= MAX_ATTEMPTS) return null;

  if (!codesMatch(row.code_hash, code)) {
    await db.query(
      `UPDATE admin_otp_challenges SET attempts = attempts + 1 WHERE id = $1`,
      [row.id],
    );
    return null;
  }

  await db.query(`DELETE FROM admin_otp_challenges WHERE staff_id = $1`, [
    pending.staffId,
  ]);
  store.delete(OTP_COOKIE);
  return getStaffById(pending.staffId);
}

export function sessionCookieFromStaff(staff: StaffUser) {
  return createAdminSessionToken({
    role: staff.role,
    staffId: staff.id,
    name: staff.name,
  });
}
