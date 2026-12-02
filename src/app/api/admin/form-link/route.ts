import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getLeadById } from "@/lib/leads";
import { issueFormToken } from "@/lib/onboarding";

export async function POST(request: Request) {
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

  const id = body && typeof body === "object" && "id" in body ? Number(body.id) : NaN;
  if (!Number.isInteger(id) || id < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }

  const lead = await getLeadById(id);
  if (!lead) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const token = await issueFormToken(lead.id);

  return Response.json({
    formUrl: `${origin}/clientes/ficha/${token}`,
    name: lead.name,
    phone: lead.phone,
  });
}
