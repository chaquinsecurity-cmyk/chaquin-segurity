import { NextResponse } from "next/server";
import { getClientSession } from "@/lib/client-session";
import { listRecordingEventsForDay } from "@/lib/recording-events";

function parseId(value: string | null) {
  if (!value) return null;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) return null;
  return id;
}

function parseIso(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export async function GET(request: Request) {
  const session = await getClientSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const cameraId = parseId(url.searchParams.get("camera_id"));
  const from = parseIso(url.searchParams.get("from"));
  const to = parseIso(url.searchParams.get("to"));

  if (!cameraId || !from || !to || to.getTime() <= from.getTime()) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const result = await listRecordingEventsForDay({
      clientId: session.id,
      cameraId,
      from,
      to,
    });

    if (!result.ok) {
      const status = result.error === "window" ? 400 : 404;
      return NextResponse.json({ error: result.error }, { status });
    }

    return NextResponse.json({
      ok: true,
      events: result.events,
      sample: result.sample,
    });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
