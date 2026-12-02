import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { isClientPlan, updateClientPlan } from "@/lib/client-file";

export async function PATCH(request: Request) {
  await connection();
  if (!(await getAdminSession())) {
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

  const { leadId, plan } = body as { leadId?: unknown; plan?: unknown };
  const id = typeof leadId === "number" ? leadId : Number(leadId);
  if (!Number.isInteger(id) || id < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }
  if (typeof plan !== "string" || !isClientPlan(plan)) {
    return Response.json({ error: "plan" }, { status: 400 });
  }

  const file = await updateClientPlan(id, plan);
  if (!file) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ ok: true, plan: file.profile.plan });
}
