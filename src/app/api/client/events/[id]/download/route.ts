import { NextResponse } from "next/server";
import { getClientSession } from "@/lib/client-session";
import {
  getRecordingEventForClient,
  sampleEventClip,
  sampleEventFilename,
} from "@/lib/recording-events";

function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) return null;
  return id;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getClientSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const eventId = parseId(id);
  if (!eventId) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const result = await getRecordingEventForClient(session.id, eventId);
    if (!result.ok) {
      const status = result.error === "window" ? 400 : 404;
      return NextResponse.json({ error: result.error }, { status });
    }

    const body = sampleEventClip(result.event);
    const filename = sampleEventFilename(result.event);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
