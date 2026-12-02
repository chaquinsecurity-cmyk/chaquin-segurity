import { headers } from "next/headers";

export type AppIdentity = {
  id: string;
  email?: string;
  name?: string;
  role?: "viewer" | "editor" | "owner" | "automation";
};

export class IdentityError extends Error {
  constructor(message = "unauthenticated") {
    super(message);
    this.name = "IdentityError";
  }
}

function parseRole(value: string | null | undefined): AppIdentity["role"] | undefined {
  if (
    value === "viewer" ||
    value === "editor" ||
    value === "owner" ||
    value === "automation"
  ) {
    return value;
  }
  return undefined;
}

function identityFromHeaders(h: Headers): AppIdentity | null {
  const id = h.get("x-cursor-user-id") ?? h.get("x-cursor-identity-id");
  if (id) {
    return {
      id,
      email: h.get("x-cursor-user-email") ?? undefined,
      name: h.get("x-cursor-user-name") ?? undefined,
      role: parseRole(h.get("x-cursor-user-role")),
    };
  }

  const raw = h.get("x-cursor-identity");
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<AppIdentity>;
      if (typeof parsed.id === "string" && parsed.id.length > 0) {
        return {
          id: parsed.id,
          email: parsed.email,
          name: parsed.name,
          role: parseRole(parsed.role),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function simulatedViewer(): AppIdentity {
  return {
    id: "local-viewer",
    email: "viewer@localhost",
    name: "Viewer simulado",
    role: "viewer",
  };
}

export async function getIdentity(): Promise<AppIdentity | null> {
  const identity = identityFromHeaders(await headers());
  if (identity) return identity;
  if (process.env.NODE_ENV !== "production") return simulatedViewer();
  return null;
}

export async function requireIdentity(): Promise<AppIdentity> {
  const identity = await getIdentity();
  if (!identity) throw new IdentityError();
  return identity;
}
