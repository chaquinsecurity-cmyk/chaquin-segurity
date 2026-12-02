import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  OTP_COOKIE,
  readOtpCookie,
  startOtpChallenge,
  type OtpChannel,
} from "@/lib/admin-otp";
import { getStaffById } from "@/lib/staff";

export async function POST(request: Request) {
  let channel: OtpChannel = "email";
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && "channel" in body && body.channel === "phone") {
      channel = "phone";
    }
  } catch {
    // keep email
  }

  const store = await cookies();
  const token = store.get(OTP_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ error: "expired" }, { status: 401 });
  }
  const pending = readOtpCookie(token);
  if (!pending) {
    return NextResponse.json({ error: "expired" }, { status: 401 });
  }
  const staff = await getStaffById(pending.staffId);
  if (!staff) {
    return NextResponse.json({ error: "expired" }, { status: 401 });
  }
  const otp = await startOtpChallenge(staff, channel);
  if (!otp.ok) {
    return NextResponse.json({ error: otp.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, channel: otp.channel });
}
