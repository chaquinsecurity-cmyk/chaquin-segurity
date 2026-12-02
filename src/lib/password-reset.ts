import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/mail";

const RESET_TTL_MS = 30 * 60 * 1000;
const RATE_MS = 45_000;

function hashToken(token: string) {
  return createHash("sha256").update(`chaquin-reset:${token}`).digest("hex");
}

function hashStaffPassword(email: string, password: string) {
  return createHash("sha256")
    .update(`chaquin-staff:${email.trim().toLowerCase()}:${password}`)
    .digest("hex");
}

async function ensureResetTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_password_resets (
      id SERIAL PRIMARY KEY,
      staff_id INTEGER NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export async function requestPasswordReset(
  email: string,
  origin: string,
): Promise<{ ok: true } | { ok: false; error: "config" | "send" | "rate" }> {
  const db = await getDb();
  const staffResult = await db.query<{ id: number; email: string }>(
    `SELECT id, email FROM staff_users
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [email.trim()],
  );
  const staff = staffResult.rows[0];
  if (!staff) return { ok: true };

  await ensureResetTable();
  const recent = await db.query<{ created_at: string }>(
    `SELECT created_at FROM staff_password_resets
     WHERE staff_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [staff.id],
  );
  const last = recent.rows[0]?.created_at;
  if (last && Date.now() - new Date(last).getTime() < RATE_MS) {
    return { ok: false, error: "rate" };
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();
  await db.query(
    `INSERT INTO staff_password_resets (staff_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [staff.id, hashToken(token), expiresAt],
  );

  const resetUrl = `${origin.replace(/\/$/, "")}/control/restablecer?token=${token}`;
  const sent = await sendPasswordResetEmail(staff.email, resetUrl);
  if (!sent.ok) return { ok: false, error: sent.error };
  return { ok: true };
}

export async function completePasswordReset(
  token: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: "invalid" }> {
  if (!token || password.length < 6) return { ok: false, error: "invalid" };
  await ensureResetTable();
  const db = await getDb();
  const result = await db.query<{
    id: number;
    staff_id: number;
    expires_at: string;
    used_at: string | null;
    email: string;
  }>(
    `SELECT r.id, r.staff_id, r.expires_at, r.used_at, s.email
     FROM staff_password_resets r
     JOIN staff_users s ON s.id = r.staff_id
     WHERE r.token_hash = $1
     LIMIT 1`,
    [hashToken(token)],
  );
  const row = result.rows[0];
  if (!row || row.used_at) return { ok: false, error: "invalid" };
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "invalid" };
  }

  await db.query(`UPDATE staff_users SET password_hash = $1 WHERE id = $2`, [
    hashStaffPassword(row.email, password),
    row.staff_id,
  ]);
  await db.query(
    `UPDATE staff_password_resets SET used_at = NOW()
     WHERE staff_id = $1 AND used_at IS NULL`,
    [row.staff_id],
  );
  return { ok: true };
}
