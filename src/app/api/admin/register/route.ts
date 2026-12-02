import { NextResponse } from "next/server";
import { startOtpChallenge, type OtpChannel } from "@/lib/admin-otp";
import { countStaff, createStaff, deleteStaff } from "@/lib/staff";

export async function POST(request: Request) {
  if ((await countStaff()) > 0) {
    return NextResponse.json({ error: "closed" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const { name, email, password, phone, channel } = body as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    phone?: unknown;
    channel?: unknown;
  };
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const created = await createStaff({
    name,
    email,
    password,
    phone: typeof phone === "string" ? phone : null,
    role: "admin",
  });
  if ("error" in created) {
    return NextResponse.json({ error: created.error }, { status: 400 });
  }

  const otpChannel: OtpChannel = channel === "phone" ? "phone" : "email";
  const otp = await startOtpChallenge(created, otpChannel);
  if (!otp.ok) {
    await deleteStaff(created.id);
    return NextResponse.json(
      { error: otp.error, needsOtp: true },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, needsOtp: true, channel: otp.channel });
}
