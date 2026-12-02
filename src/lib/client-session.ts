import { cookies } from "next/headers";
import {
  createClientSessionToken,
  deleteClientSession,
  getClientBySessionToken,
  type ClientAccount,
} from "@/lib/client-portal";

/**
 * Demo client auth uses an httpOnly cookie (`chaquin_client_session`),
 * not sessionStorage. The cookie stores a random token mapped to
 * `client_sessions.client_id` in the database.
 */
export const CLIENT_SESSION_COOKIE = "chaquin_client_session";
export const CLIENT_SESSION_MAX_AGE = 60 * 60 * 8;

export function clientSessionCookieOptions(maxAge = CLIENT_SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export async function getClientSession(): Promise<ClientAccount | null> {
  const store = await cookies();
  const token = store.get(CLIENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  return getClientBySessionToken(token);
}

export async function startClientSession(clientId: number): Promise<string> {
  return createClientSessionToken(clientId);
}

export async function endClientSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(CLIENT_SESSION_COOKIE)?.value;
  if (token) await deleteClientSession(token);
}
