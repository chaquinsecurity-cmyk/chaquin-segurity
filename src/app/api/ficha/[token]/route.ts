import { connection } from "next/server";
import { getClientFile } from "@/lib/client-file";
import {
  getOnboardingByToken,
  markFormSubmitted,
  normalizeOnboardingInput,
  saveOnboarding,
} from "@/lib/onboarding";

type TokenParams = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: TokenParams) {
  await connection();
  const { token } = await params;
  const record = await getOnboardingByToken(token);
  if (!record) {
    return Response.json({ error: "token" }, { status: 404 });
  }
  const submitted = Boolean(record.submitted_at);
  const file = submitted
    ? await getClientFile(record.lead.id, { seed: false })
    : null;
  return Response.json({
    lead: {
      name: record.lead.name,
      phone: record.lead.phone,
      email: record.lead.email,
      site_type: record.lead.site_type,
    },
    profile: file?.profile ?? null,
    contacts: file?.contacts ?? [],
  });
}

export async function POST(request: Request, { params }: TokenParams) {
  await connection();
  const { token } = await params;
  const record = await getOnboardingByToken(token);
  if (!record) {
    return Response.json({ error: "token" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const input = normalizeOnboardingInput(body);
  if (!input) {
    return Response.json({ error: "fields" }, { status: 400 });
  }

  try {
    await saveOnboarding(record.lead.id, input);
    await markFormSubmitted(token);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
