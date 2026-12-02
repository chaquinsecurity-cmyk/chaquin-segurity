import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { clearGmailSession } from "@/lib/gmail-oauth";
import { clearStoredSmtpPass } from "@/lib/smtp-store";

export async function POST() {
  await connection();
  if (!(await getAdminSession())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  await clearGmailSession();
  await clearStoredSmtpPass();
  return Response.json({ ok: true, configured: false });
}
