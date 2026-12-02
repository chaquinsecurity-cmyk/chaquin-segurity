import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  GMAIL_OAUTH_COOKIE,
  createOAuthState,
  getGoogleOAuthApp,
  googleAuthUrl,
} from "@/lib/gmail-oauth";

export async function GET(request: Request) {
  await connection();
  if (!(await getAdminSession())) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const app = await getGoogleOAuthApp();
  if (!app) {
    return NextResponse.redirect(new URL("/admin?gmail=setup", request.url));
  }

  const origin = new URL(request.url).origin;
  const state = createOAuthState();
  const response = NextResponse.redirect(
    googleAuthUrl({ origin, state, clientId: app.clientId }),
  );
  response.cookies.set(GMAIL_OAUTH_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
