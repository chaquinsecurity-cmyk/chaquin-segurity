import { connection } from "next/server";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { isCameraKind } from "@/lib/camera-types";
import { createSiteCamera, deleteSiteCamera } from "@/lib/cameras";
import { getLeadById } from "@/lib/leads";

async function requireAdmin() {
  await connection();
  return getAdminSession();
}

export async function POST(request: Request) {
  if (!canManageOps(await requireAdmin())) {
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

  const { lead_id, name, kind, stream_url } = body as {
    lead_id?: unknown;
    name?: unknown;
    kind?: unknown;
    stream_url?: unknown;
  };

  const leadId = typeof lead_id === "number" ? lead_id : Number(lead_id);
  if (!Number.isInteger(leadId) || leadId < 1) {
    return Response.json({ error: "lead" }, { status: 400 });
  }
  if (typeof name !== "string" || name.trim().length < 2) {
    return Response.json({ error: "name" }, { status: 400 });
  }
  if (typeof kind !== "string" || !isCameraKind(kind)) {
    return Response.json({ error: "kind" }, { status: 400 });
  }
  if (
    stream_url !== undefined &&
    stream_url !== null &&
    typeof stream_url !== "string"
  ) {
    return Response.json({ error: "stream" }, { status: 400 });
  }

  try {
    const lead = await getLeadById(leadId);
    if (!lead) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    const camera = await createSiteCamera({
      leadId,
      name,
      kind,
      streamUrl: typeof stream_url === "string" ? stream_url : "",
    });
    if (!camera) {
      return Response.json({ error: "invalid" }, { status: 400 });
    }

    return Response.json({ ok: true, camera });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!canManageOps(await requireAdmin())) {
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

  const { lead_id, id } = body as { lead_id?: unknown; id?: unknown };
  const leadId = typeof lead_id === "number" ? lead_id : Number(lead_id);
  const cameraId = typeof id === "number" ? id : Number(id);

  if (!Number.isInteger(leadId) || leadId < 1) {
    return Response.json({ error: "lead" }, { status: 400 });
  }
  if (!Number.isInteger(cameraId) || cameraId < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }

  try {
    const deleted = await deleteSiteCamera(leadId, cameraId);
    if (!deleted) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    return Response.json({ ok: true, id: cameraId });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
