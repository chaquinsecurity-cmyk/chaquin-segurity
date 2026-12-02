import { connection } from "next/server";
import { isLeadStatus } from "@/lib/lead-status";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { sendClosedClientForm } from "@/lib/onboarding";
import {
  deleteLead,
  listLeads,
  toLeadListItem,
  updateLeadStatus,
} from "@/lib/leads";

async function requireAdmin() {
  await connection();
  return getAdminSession();
}

export async function GET() {
  if (!(await requireAdmin())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const leads = await listLeads();
    return Response.json({ leads: leads.map(toLeadListItem) });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await requireAdmin();
  if (!canManageOps(session)) {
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

  const { id, status } = body as { id?: unknown; status?: unknown };
  const leadId = typeof id === "number" ? id : Number(id);

  if (!Number.isInteger(leadId) || leadId < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }
  if (typeof status !== "string" || !isLeadStatus(status)) {
    return Response.json({ error: "status" }, { status: 400 });
  }

  try {
    const lead = await updateLeadStatus(leadId, status);
    if (!lead) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    if (status !== "cerrado") {
      return Response.json({ ok: true, lead: toLeadListItem(lead) });
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const mailed = await sendClosedClientForm({ lead, origin });
    return Response.json({
      ok: true,
      lead: toLeadListItem(lead),
      form: mailed,
    });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await requireAdmin();
  if (!canManageOps(session)) {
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

  const id = "id" in body ? Number(body.id) : NaN;
  if (!Number.isInteger(id) || id < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }

  try {
    const deleted = await deleteLead(id);
    if (!deleted) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    return Response.json({ ok: true, id });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
