import { NextResponse } from "next/server";
import { requestPasswordReset } from "@/lib/password-reset";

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
  const email = "email" in body ? String(body.email ?? "").trim() : "";
  if (!email.includes("@")) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const origin = new URL(request.url).origin;
  try {
    const result = await requestPasswordReset(email, origin);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("forgot-password", error);
    return NextResponse.json({ error: "send" }, { status: 500 });
  }
}
