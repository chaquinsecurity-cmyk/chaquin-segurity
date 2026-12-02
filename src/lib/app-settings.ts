import { getDb } from "@/lib/db";

const KEYS = [
  "smtp_pass",
  "twilio_sid",
  "twilio_token",
  "twilio_from",
  "gmail_oauth",
] as const;

export type SettingKey = (typeof KEYS)[number];

async function ensureSettingsTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export async function getSetting(key: SettingKey): Promise<string> {
  const map = await getSettings([key]);
  return map[key] ?? "";
}

export async function getSettings(
  keys: SettingKey[],
): Promise<Partial<Record<SettingKey, string>>> {
  await ensureSettingsTable();
  const db = await getDb();
  const result = await db.query<{ key: SettingKey; value: string }>(
    `SELECT key, value FROM app_settings WHERE key = ANY($1)`,
    [keys],
  );
  const map: Partial<Record<SettingKey, string>> = {};
  for (const row of result.rows) {
    map[row.key] = row.value.trim();
  }
  return map;
}

export async function setSetting(key: SettingKey, value: string) {
  await ensureSettingsTable();
  const db = await getDb();
  const trimmed = value.trim();
  if (!trimmed) {
    await db.query(`DELETE FROM app_settings WHERE key = $1`, [key]);
    return;
  }
  await db.query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [key, trimmed],
  );
}

export async function deleteSetting(key: SettingKey) {
  await setSetting(key, "");
}
