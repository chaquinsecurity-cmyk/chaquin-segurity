import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { addIncident, listIncidents } from "@/lib/incidents";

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
  const incidents = await listIncidents(leadId);
  return Response.json({ incidents });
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
  const { lead_id, note } = body as { lead_id?: unknown; note?: unknown };
  const leadId = typeof lead_id === "number" ? lead_id : Number(lead_id);
  if (!Number.isInteger(leadId) || leadId < 1 || typeof note !== "string") {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const incident = await addIncident({
    leadId,
    note,
    author: session.name,
  });
  if (!incident) {
    return Response.json({ error: "note" }, { status: 400 });
  }
  return Response.json({ ok: true, incident });
}
