import { connection } from "next/server";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import {
  addClientPayment,
  isPaymentStatus,
  markPaymentPaid,
} from "@/lib/client-file";

function parseDate(value: unknown) {
  if (typeof value !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}

export async function POST(request: Request) {
  await connection();
  if (!canManageOps(await getAdminSession())) {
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

  const { leadId, dueOn, amount, status, method } = body as {
    leadId?: unknown;
    dueOn?: unknown;
    amount?: unknown;
    status?: unknown;
    method?: unknown;
  };

  const id = typeof leadId === "number" ? leadId : Number(leadId);
  const due = parseDate(dueOn);
  const value =
    typeof amount === "number" ? amount : Number(String(amount ?? "").replace(/\D/g, ""));
  const payStatus = typeof status === "string" && isPaymentStatus(status) ? status : "pendiente";
  const payMethod =
    typeof method === "string" && method.trim() ? method.trim().slice(0, 80) : null;

  if (!Number.isInteger(id) || id < 1) {
    return Response.json({ error: "id" }, { status: 400 });
  }
  if (!due) {
    return Response.json({ error: "due" }, { status: 400 });
  }
  if (!Number.isInteger(value) || value < 1) {
    return Response.json({ error: "amount" }, { status: 400 });
  }

  const payment = await addClientPayment({
    leadId: id,
    dueOn: due,
    amount: value,
    status: payStatus,
    method: payMethod,
  });
  if (!payment) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ ok: true, payment });
}

export async function PATCH(request: Request) {
  await connection();
  if (!canManageOps(await getAdminSession())) {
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

  const payment = await markPaymentPaid(id);
  if (!payment) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ ok: true, payment });
}
