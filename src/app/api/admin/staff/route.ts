import { connection } from "next/server";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { createStaff, deleteStaff, listStaff } from "@/lib/staff";

async function requireManager() {
  await connection();
  const session = await getAdminSession();
  return canManageOps(session) ? session : null;
}

export async function GET() {
  if (!(await requireManager())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const staff = await listStaff();
  return Response.json({ staff });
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

  const { name, email, password, role } = body as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    role?: unknown;
  };
  if (role !== "admin" && role !== "supervisor") {
    return Response.json({ error: "role" }, { status: 400 });
  }
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const created = await createStaff({ name, email, password, role });
  if ("error" in created) {
    return Response.json({ error: created.error }, { status: 400 });
  }
  return Response.json({ ok: true, staff: created });
}

export async function DELETE(request: Request) {
  if (!(await requireManager())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const id =
    body && typeof body === "object" && "id" in body ? Number(body.id) : NaN;
  if (!Number.isInteger(id) || id < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }
  await deleteStaff(id);
  return Response.json({ ok: true, id });
}
