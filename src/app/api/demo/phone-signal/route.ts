import { connection } from "next/server";
import {
  pushDemoIce,
  readDemoSignal,
  resetDemoSignal,
  writeDemoAnswer,
  writeDemoOffer,
} from "@/lib/demo-phone-signal";

export async function GET() {
  await connection();
  return Response.json(readDemoSignal());
}

export async function POST(request: Request) {
  await connection();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const payload = body as {
    reset?: unknown;
    offer?: RTCSessionDescriptionInit;
    answer?: RTCSessionDescriptionInit;
    ice?: RTCIceCandidateInit;
    from?: "phone" | "viewer";
  };

  if (payload.reset) {
    return Response.json(resetDemoSignal());
  }
  if (payload.offer) writeDemoOffer(payload.offer);
  if (payload.answer) writeDemoAnswer(payload.answer);
  if (payload.ice && (payload.from === "phone" || payload.from === "viewer")) {
    pushDemoIce(payload.from, payload.ice);
  }

  return Response.json(readDemoSignal());
}
