import { createLead, normalizeLeadInput } from "@/lib/leads";
import { sendLeadNotification } from "@/lib/mail";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const parsed = normalizeLeadInput(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const lead = await createLead(parsed.value);
    await sendLeadNotification(lead);
    return Response.json({ ok: true, id: lead.id }, { status: 201 });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
