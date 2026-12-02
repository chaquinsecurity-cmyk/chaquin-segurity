import { connection } from "next/server";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { createPortalUser, listPortalUsers } from "@/lib/client-portal";

async function requireManager() {
  await connection();
  return canManageOps(await getAdminSession());
}

export async function GET() {
  if (!(await requireManager())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const users = await listPortalUsers();
  return Response.json({ users });
}

export async function POST(request: Request) {
  if (!(await requireManager())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const { name, email, password, lead_id } = body as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    lead_id?: unknown;
  };
  const leadId = typeof lead_id === "number" ? lead_id : Number(lead_id);
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !Number.isInteger(leadId)
  ) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const created = await createPortalUser({
    name,
    email,
    password,
    leadId,
  });
  if ("error" in created) {
    return Response.json({ error: created.error }, { status: 400 });
  }
  return Response.json({ ok: true, user: created });
}
