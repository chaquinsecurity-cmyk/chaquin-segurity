import { createHash, timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db";
import type { StaffRole } from "@/lib/admin-auth";

export type StaffUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Exclude<StaffRole, "owner">;
};

async function ensureStaffTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'supervisor')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(`ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS phone TEXT`);
}

function hashStaffPassword(email: string, password: string) {
  return createHash("sha256")
    .update(`chaquin-staff:${email.trim().toLowerCase()}:${password}`)
    .digest("hex");
}

function passwordsMatch(storedHex: string, email: string, password: string) {
  const stored = Buffer.from(storedHex);
  const incoming = Buffer.from(hashStaffPassword(email, password));
  if (stored.length !== incoming.length) return false;
  return timingSafeEqual(stored, incoming);
}

export async function authenticateStaff(
  email: string,
  password: string,
): Promise<StaffUser | null> {
  await ensureStaffTable();
  const db = await getDb();
  const result = await db.query<StaffUser & { password_hash: string }>(
    `SELECT id, name, email, phone, role, password_hash
     FROM staff_users
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [email.trim()],
  );
  const row = result.rows[0];
  if (!row || !passwordsMatch(row.password_hash, email, password)) return null;
  if (row.role !== "admin" && row.role !== "supervisor") return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
  };
}

export async function countStaff() {
  await ensureStaffTable();
  const db = await getDb();
  const result = await db.query<{ n: number | string }>(
    `SELECT COUNT(*) AS n FROM staff_users`,
  );
  return Number(result.rows[0]?.n ?? 0);
}

export async function getStaffByEmail(email: string): Promise<StaffUser | null> {
  await ensureStaffTable();
  const db = await getDb();
  const result = await db.query<StaffUser>(
    `SELECT id, name, email, phone, role FROM staff_users
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [email.trim()],
  );
  const row = result.rows[0];
  if (!row || (row.role !== "admin" && row.role !== "supervisor")) return null;
  return row;
}

export async function updateStaffPassword(
  staffId: number,
  email: string,
  password: string,
) {
  if (password.length < 6) return { error: "invalid" as const };
  await ensureStaffTable();
  const db = await getDb();
  await db.query(
    `UPDATE staff_users SET password_hash = $1 WHERE id = $2`,
    [hashStaffPassword(email, password), staffId],
  );
  return { ok: true as const };
}

export async function getStaffById(id: number): Promise<StaffUser | null> {
  await ensureStaffTable();
  const db = await getDb();
  const result = await db.query<StaffUser>(
    `SELECT id, name, email, phone, role FROM staff_users WHERE id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row || (row.role !== "admin" && row.role !== "supervisor")) return null;
  return row;
}

export async function listStaff(): Promise<StaffUser[]> {
  await ensureStaffTable();
  const db = await getDb();
  const result = await db.query<StaffUser>(
    `SELECT id, name, email, phone, role FROM staff_users ORDER BY role ASC, name ASC`,
  );
  return result.rows.filter(
    (row): row is StaffUser => row.role === "admin" || row.role === "supervisor",
  );
}

export async function createStaff(input: {
  name: string;
  email: string;
  password: string;
  role: "admin" | "supervisor";
  phone?: string | null;
}): Promise<StaffUser | { error: "email" | "invalid" }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const phone = input.phone?.replace(/\D/g, "") || null;
  if (name.length < 2 || !email.includes("@") || password.length < 6) {
    return { error: "invalid" };
  }
  if (input.role !== "admin" && input.role !== "supervisor") {
    return { error: "invalid" };
  }

  await ensureStaffTable();
  const db = await getDb();
  try {
    const result = await db.query<StaffUser>(
      `INSERT INTO staff_users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, phone, role`,
      [name, email, hashStaffPassword(email, password), input.role, phone],
    );
    const row = result.rows[0];
    if (!row) return { error: "invalid" };
    return row;
  } catch {
    return { error: "email" };
  }
}

export async function deleteStaff(id: number) {
  await ensureStaffTable();
  const db = await getDb();
  await db.query(`DELETE FROM staff_users WHERE id = $1`, [id]);
}
