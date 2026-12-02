import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { deleteSetting, getSetting, setSetting } from "@/lib/app-settings";
import { COMPANY_EMAIL, COMPANY_NAME } from "@/lib/company";

const DATA_DIR = path.join(process.cwd(), "data");
const APP_FILE = path.join(DATA_DIR, "google-oauth-app.json");
const TOKEN_FILE = path.join(DATA_DIR, "gmail-oauth.json");

export const GMAIL_OAUTH_COOKIE = "chaquin_gmail_oauth";
export const GMAIL_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.send",
].join(" ");

type OAuthApp = {
  clientId: string;
  clientSecret: string;
};

export type GmailSession = {
  access_token: string;
  refresh_token: string;
  expiry: number;
  email: string;
};

async function readJson<T>(file: string): Promise<T | null> {
  try {
    const raw = await readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeJson(file: string, value: unknown) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function getGoogleOAuthApp(): Promise<OAuthApp | null> {
  const clientId =
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    (await readJson<OAuthApp>(APP_FILE))?.clientId ||
    "";
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    (await readJson<OAuthApp>(APP_FILE))?.clientSecret ||
    "";
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export async function saveGoogleOAuthApp(app: OAuthApp) {
  await writeJson(APP_FILE, app);
}

export function gmailRedirectUri(origin: string) {
  return `${origin}/api/admin/gmail/callback`;
}

function signingKey() {
  return Buffer.from(
    process.env.ADMIN_PASSWORD?.trim() || "chaquin-gmail-oauth",
  );
}

export function createOAuthState() {
  const nonce = randomBytes(16).toString("hex");
  const signature = createHmac("sha256", signingKey())
    .update(nonce)
    .digest("hex");
  return `${nonce}.${signature}`;
}

export function oauthStateIsValid(state: string) {
  const [nonce, signature] = state.split(".");
  if (!nonce || !signature) return false;
  const expected = createHmac("sha256", signingKey())
    .update(nonce)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function googleAuthUrl(input: {
  origin: string;
  state: string;
  clientId: string;
}) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("redirect_uri", gmailRedirectUri(input.origin));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GMAIL_SCOPES);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("login_hint", COMPANY_EMAIL);
  url.searchParams.set("state", input.state);
  return url.toString();
}

async function tokenRequest(body: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const payload = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
  };
  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error || "token");
  }
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_in: payload.expires_in,
  };
}

async function fetchGoogleEmail(accessToken: string) {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v2/userinfo",
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const payload = (await response.json()) as { email?: string };
  return payload.email?.trim().toLowerCase() || "";
}

export async function exchangeGmailCode(input: {
  code: string;
  origin: string;
}) {
  const app = await getGoogleOAuthApp();
  if (!app) throw new Error("app");
  const tokens = await tokenRequest({
    code: input.code,
    client_id: app.clientId,
    client_secret: app.clientSecret,
    redirect_uri: gmailRedirectUri(input.origin),
    grant_type: "authorization_code",
  });
  const email = await fetchGoogleEmail(tokens.access_token);
  if (!email || !tokens.refresh_token) throw new Error("token");
  const session: GmailSession = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry: Date.now() + Math.max(60, Number(tokens.expires_in) || 3600) * 1000,
    email,
  };
  await writeJson(TOKEN_FILE, session);
  await setSetting("gmail_oauth", JSON.stringify(session));
  return session;
}

export async function getGmailSession(): Promise<GmailSession | null> {
  const stored = await getSetting("gmail_oauth");
  if (stored) {
    try {
      return JSON.parse(stored) as GmailSession;
    } catch {
      // fall through to file
    }
  }
  return readJson<GmailSession>(TOKEN_FILE);
}

export async function clearGmailSession() {
  await deleteSetting("gmail_oauth");
  try {
    await unlink(TOKEN_FILE);
  } catch {
    // already disconnected
  }
}

async function accessToken(): Promise<{ token: string; email: string } | null> {
  const session = await getGmailSession();
  if (!session?.refresh_token) return null;
  if (session.access_token && session.expiry > Date.now() + 30_000) {
    return { token: session.access_token, email: session.email };
  }

  const app = await getGoogleOAuthApp();
  if (!app) return null;
  try {
    const tokens = await tokenRequest({
      client_id: app.clientId,
      client_secret: app.clientSecret,
      refresh_token: session.refresh_token,
      grant_type: "refresh_token",
    });
    const next: GmailSession = {
      ...session,
      access_token: tokens.access_token,
      expiry: Date.now() + Math.max(60, Number(tokens.expires_in) || 3600) * 1000,
    };
    await writeJson(TOKEN_FILE, next);
    await setSetting("gmail_oauth", JSON.stringify(next));
    return { token: next.access_token, email: next.email };
  } catch {
    return null;
  }
}

export async function isGmailConnected() {
  return Boolean(await accessToken());
}

export async function connectedGmailEmail() {
  const live = await accessToken();
  return live?.email || (await getGmailSession())?.email || null;
}

function encodeSubject(subject: string) {
  return `=?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`;
}

function toBase64Url(value: string) {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/g, "");
}

function buildRawMessage(input: {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const boundary = "chaquin_alt";
  const from = `"${COMPANY_NAME}" <${input.from}>`;
  const mime = [
    `From: ${from}`,
    `To: ${input.to}`,
    `Reply-To: ${input.from}`,
    `Subject: ${encodeSubject(input.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    input.text,
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    input.html,
    `--${boundary}--`,
    "",
  ].join("\r\n");
  return toBase64Url(mime);
}

export async function sendViaGmailApi(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ ok: true; from: string } | { ok: false; error: "config" | "send" }> {
  const live = await accessToken();
  if (!live) return { ok: false, error: "config" };

  const raw = buildRawMessage({
    from: live.email,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });

  try {
    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${live.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      },
    );
    if (!response.ok) return { ok: false, error: "send" };
    return { ok: true, from: live.email };
  } catch {
    return { ok: false, error: "send" };
  }
}
