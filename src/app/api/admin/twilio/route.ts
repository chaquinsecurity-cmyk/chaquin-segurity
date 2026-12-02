import { connection } from "next/server";
import {
  clearStoredTwilio,
  getTwilioConfig,
  isSmsConfigured,
  saveTwilioConfig,
} from "@/lib/twilio-store";

export async function GET() {
  await connection();
  const config = await getTwilioConfig();
  return Response.json({
    configured: await isSmsConfigured(),
    from: config.from,
  });
}

export async function POST(request: Request) {
  await connection();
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
    disconnect?: unknown;
    accountSid?: unknown;
    authToken?: unknown;
    fromNumber?: unknown;
  };

  if (payload.disconnect === true) {
    await clearStoredTwilio();
    return Response.json({ ok: true, configured: await isSmsConfigured() });
  }

  const sid = String(payload.accountSid ?? "").trim();
  const token = String(payload.authToken ?? "").trim();
  const from = String(payload.fromNumber ?? "").trim();
  if (!sid || !token || !from) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  await saveTwilioConfig({ sid, token, from });
  return Response.json({ ok: true, configured: true, from });
}
