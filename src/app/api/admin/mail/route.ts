import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { connectedGmailEmail, getGoogleOAuthApp } from "@/lib/gmail-oauth";
import {
  MAIL_FROM,
  connectGmail,
  isMailConfigured,
  sendClientFormEmail,
} from "@/lib/mail";

async function requireAdmin() {
  await connection();
  return getAdminSession();
}

export async function GET() {
  if (!(await requireAdmin())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const email = (await connectedGmailEmail()) || MAIL_FROM;
  return Response.json({
    configured: await isMailConfigured(),
    ready: Boolean(await getGoogleOAuthApp()),
    from: email,
    email,
  });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const payload = body as {
    password?: unknown;
    send?: {
      to?: unknown;
      clientName?: unknown;
      formUrl?: unknown;
    };
  };

  if (typeof payload.password === "string") {
    const connected = await connectGmail(payload.password);
    if (!connected.ok) {
      return Response.json({ error: connected.error }, { status: 400 });
    }
  }

  if (!payload.send) {
    return Response.json({
      ok: true,
      configured: await isMailConfigured(),
      from: MAIL_FROM,
      email: MAIL_FROM,
    });
  }

  const to = String(payload.send.to ?? "").trim().toLowerCase();
  const clientName = String(payload.send.clientName ?? "").trim();
  const formUrl = String(payload.send.formUrl ?? "").trim();
  if (!to || !clientName || !formUrl.startsWith("http")) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const sent = await sendClientFormEmail({ to, clientName, formUrl });
  const from = (await connectedGmailEmail()) || MAIL_FROM;
  if (!sent.ok) {
    return Response.json({ error: sent.error, from }, { status: 400 });
  }
  return Response.json({
    ok: true,
    configured: true,
    from,
    emailed: true,
    to,
  });
}
