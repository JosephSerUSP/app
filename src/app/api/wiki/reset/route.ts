import { NextResponse } from "next/server";
import { resetWiki } from "@/lib/ingest";
import { operationResponse } from "@/lib/opStream";

export const maxDuration = 60;

// Requires an explicit confirm flag even though the UI already gates this behind a typed
// confirmation modal — defense in depth against this destructive endpoint being hit directly.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== true) {
    return NextResponse.json({ error: "Missing confirmation" }, { status: 400 });
  }
  return operationResponse("reset", (onLog) => resetWiki(onLog));
}
