import { NextResponse } from "next/server";
import {
  CLIENT_SESSION_COOKIE,
  clientSessionCookieOptions,
  endClientSession,
} from "@/lib/client-session";

export async function POST(request: Request) {
  await endClientSession();
  const response = NextResponse.redirect(new URL("/clientes/login", request.url), 303);
  response.cookies.set(
    CLIENT_SESSION_COOKIE,
    "",
    clientSessionCookieOptions(0),
  );
  return response;
}
