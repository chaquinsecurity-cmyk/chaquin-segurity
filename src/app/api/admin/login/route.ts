import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminPasswordsMatch,
  adminSessionCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-auth";
import { startOtpChallenge, type OtpChannel } from "@/lib/admin-otp";
import { authenticateStaff } from "@/lib/staff";

async function readBody(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object") {
        return {
          email: "",
          password: "",
          channel: "email" as OtpChannel,
          portal: "staff" as const,
        };
      }
      return {
        email: "email" in body ? String(body.email ?? "").trim() : "",
        password: "password" in body ? String(body.password ?? "") : "",
        channel:
          "channel" in body && body.channel === "phone"
            ? ("phone" as const)
            : ("email" as const),
        portal:
          "portal" in body && body.portal === "control" ? "control" : "staff",
      };
    } catch {
      return {
        email: "",
        password: "",
        channel: "email" as OtpChannel,
        portal: "staff" as const,
      };
    }
  }
  const form = await request.formData();
  return {
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
    channel:
      String(form.get("channel") ?? "") === "phone"
        ? ("phone" as const)
        : ("email" as const),
    portal:
      String(form.get("portal") ?? "") === "control"
        ? ("control" as const)
        : ("staff" as const),
  };
}

export async function POST(request: Request) {
  const { email, password, channel, portal } = await readBody(request);

  if (!password) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  if (email) {
    const staff = await authenticateStaff(email, password);
    if (!staff) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    if (portal === "control" && staff.role === "supervisor") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    const otp = await startOtpChallenge(staff, channel);
    if (!otp.ok) {
      return NextResponse.json({ error: otp.error, needsOtp: true }, { status: 400 });
    }
    return NextResponse.json({ ok: true, needsOtp: true, channel: otp.channel });
  }

  if (!adminPasswordsMatch(password)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, needsOtp: false });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    createAdminSessionToken(),
    adminSessionCookieOptions(),
  );
  return response;
}
