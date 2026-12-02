import { connection } from "next/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  GMAIL_OAUTH_COOKIE,
  exchangeGmailCode,
  oauthStateIsValid,
} from "@/lib/gmail-oauth";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(request.url).origin;
  const admin = new URL("/admin", origin);

  if (!(await getAdminSession())) {
    return NextResponse.redirect(new URL("/admin/login", origin));
  }

  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") ?? "";
  const store = await cookies();
  const expected = store.get(GMAIL_OAUTH_COOKIE)?.value ?? "";

  const done = (status: string) => {
    const response = NextResponse.redirect(`${admin}?gmail=${status}`);
    response.cookies.set(GMAIL_OAUTH_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  };

  if (error === "access_denied") return done("denied");
  if (!code || !expected || expected !== state || !oauthStateIsValid(state)) {
    return done("error");
  }

  try {
    await exchangeGmailCode({ code, origin });
    return done("connected");
  } catch {
    return done("error");
  }
}
