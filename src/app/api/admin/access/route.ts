import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { grantAccess, listAccessGrants } from "@/lib/incidents";

async function requireStaff() {
  await connection();
  return getAdminSession();
}

export async function GET(request: Request) {
  if (!(await requireStaff())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const leadId = Number(new URL(request.url).searchParams.get("lead_id"));
  if (!Number.isInteger(leadId) || leadId < 1) {
    return Response.json({ error: "lead" }, { status: 400 });
  }
  const grants = await listAccessGrants(leadId);
  return Response.json({ grants });
}

export async function POST(request: Request) {
  const session = await requireStaff();
  if (!session) {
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
  const { lead_id, camera_id, note } = body as {
    lead_id?: unknown;
    camera_id?: unknown;
    note?: unknown;
  };
  const leadId = typeof lead_id === "number" ? lead_id : Number(lead_id);
  if (!Number.isInteger(leadId) || leadId < 1) {
    return Response.json({ error: "lead" }, { status: 400 });
  }
  const cameraId =
    camera_id === undefined || camera_id === null ? null : Number(camera_id);
  const grant = await grantAccess({
    leadId,
    cameraId: Number.isInteger(cameraId) ? cameraId : null,
    grantedBy: session.name,
    note: typeof note === "string" ? note : "Ingreso autorizado",
  });
  return Response.json({ ok: true, grant });
}
