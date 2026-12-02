import { NextResponse } from "next/server";
import { completePasswordReset } from "@/lib/password-reset";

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
  const token = "token" in body ? String(body.token ?? "").trim() : "";
  const password = "password" in body ? String(body.password ?? "") : "";
  const confirm = "confirm" in body ? String(body.confirm ?? "") : "";
  if (!token || password.length < 6 || password !== confirm) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const result = await completePasswordReset(token, password);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
