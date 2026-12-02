import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { deleteSetting, getSetting, setSetting } from "@/lib/app-settings";

const SMTP_FILE = path.join(process.cwd(), "data", "smtp.json");

function envSmtpPass() {
  return (
    process.env.SMTP_PASS?.trim() ||
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    ""
  );
}

export async function getStoredSmtpPass(): Promise<string> {
  try {
    const raw = await readFile(SMTP_FILE, "utf8");
    const parsed = JSON.parse(raw) as { pass?: unknown };
    return typeof parsed.pass === "string" ? parsed.pass.trim() : "";
  } catch {
    return "";
  }
}

export async function saveStoredSmtpPass(pass: string) {
  await setSetting("smtp_pass", pass);
  await mkdir(path.dirname(SMTP_FILE), { recursive: true });
  await writeFile(SMTP_FILE, `${JSON.stringify({ pass }, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function smtpPassword(): Promise<string> {
  return (
    envSmtpPass() ||
    (await getSetting("smtp_pass")) ||
    (await getStoredSmtpPass())
  );
}

export async function isSmtpConfigured() {
  return Boolean(await smtpPassword());
}

export async function clearStoredSmtpPass() {
  await deleteSetting("smtp_pass");
  try {
    await unlink(SMTP_FILE);
  } catch {
    // nothing stored
  }
}
