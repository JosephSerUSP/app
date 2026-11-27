import { NextResponse } from "next/server";
import { APP_WRITES_ALLOWED } from "@/lib/readonly";
import fs from "fs";
import path from "path";
import { runIngestion } from "@/lib/ingest";
import { operationResponse } from "@/lib/opStream";

export const maxDuration = 300;

const RAW_DIR = path.resolve(process.cwd(), "..", "Raw");

function slugify(s: string): string {
  return (
    s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "note"
  );
}

// Lets a note be written straight into the app instead of saved as a file first — it's still
// saved as a real file in Raw/ (so the file-based flow, ingestion history, and hash-cache all
// keep working exactly as they do for anything else dropped into that folder), just without
// having to leave the app to do it.
export async function POST(req: Request) {
  if (!APP_WRITES_ALLOWED) return NextResponse.json({ error: "SecondBrain app is read-only: capture would write Raw/." }, { status: 403 });
  let body: { text?: string; title?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Malformed request body" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  const text = body.text ?? "";
  if (!text.trim()) {
    return new Response(JSON.stringify({ error: "Nothing to capture — the note is empty." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = body.title?.trim() ? slugify(body.title) : "note";
  const filename = `Capture - ${base} - ${stamp}.txt`;

  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_DIR, filename), text, "utf-8");

  return operationResponse("capture", (onLog) => runIngestion(onLog));
}
