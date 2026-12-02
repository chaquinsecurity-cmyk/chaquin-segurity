import { NextResponse } from "next/server";
import { authenticateClient } from "@/lib/client-portal";
import {
  CLIENT_SESSION_COOKIE,
  clientSessionCookieOptions,
  startClientSession,
} from "@/lib/client-session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const email = "email" in body ? String(body.email ?? "") : "";
  const password = "password" in body ? String(body.password ?? "") : "";

  if (!email.trim() || !password) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const client = await authenticateClient(email, password);
    if (!client) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const token = await startClientSession(client.id);
    const response = NextResponse.json({ ok: true, name: client.name });
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      token,
      clientSessionCookieOptions(),
    );
    return response;
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
