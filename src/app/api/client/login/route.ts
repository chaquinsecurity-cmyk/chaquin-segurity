import { NextResponse } from "next/server";
import { authenticateClient } from "@/lib/client-portal";
import {
  CLIENT_SESSION_COOKIE,
  clientSessionCookieOptions,
  startClientSession,
} from "@/lib/client-session";

async function readCredentials(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object") {
        return { email: "", password: "" };
      }
      return {
        email: "email" in body ? String(body.email ?? "") : "",
        password: "password" in body ? String(body.password ?? "") : "",
      };
    } catch {
      return { email: "", password: "" };
    }
  }
  const form = await request.formData();
  return {
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  };
}

function isFormPost(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  return !type.includes("application/json");
}

export async function POST(request: Request) {
  const { email, password } = await readCredentials(request);
  const form = isFormPost(request);

  if (!email.trim() || !password) {
    if (form) {
      return NextResponse.redirect(new URL("/clientes/login", request.url), 303);
    }
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const client = await authenticateClient(email, password);
    if (!client) {
      if (form) {
        return NextResponse.redirect(new URL("/clientes/login", request.url), 303);
      }
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const token = await startClientSession(client.id);
    const response = form
      ? NextResponse.redirect(new URL("/clientes/panel", request.url), 303)
      : NextResponse.json({ ok: true, name: client.name });
    response.cookies.set(
      CLIENT_SESSION_COOKIE,
      token,
      clientSessionCookieOptions(),
    );
    return response;
  } catch {
    if (form) {
      return NextResponse.redirect(new URL("/clientes/login", request.url), 303);
    }
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
