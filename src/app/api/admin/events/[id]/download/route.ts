import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getSiteRecordingEvent,
  sampleEventClip,
  sampleEventFilename,
} from "@/lib/site-recordings";

function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) return null;
  return id;
}

async function requireAdmin() {
  await connection();
  return getAdminSession();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const eventId = parseId(id);
  if (!eventId) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const result = await getSiteRecordingEvent(eventId);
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
