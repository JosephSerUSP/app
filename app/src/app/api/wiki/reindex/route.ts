import { NextResponse } from "next/server";
import { reindexFromPages } from "@/lib/reindex";
import { tryAcquireOperation } from "@/lib/ingest";

export const maxDuration = 300;

// Rebuild the index from pages/*.md (no LLM). Non-destructive to pages.
export async function POST() {
  const release = tryAcquireOperation("reindex");
  if (!release) return NextResponse.json({ error: "Another operation is running" }, { status: 409 });
  try {
    return NextResponse.json(await reindexFromPages());
  } finally {
    release();
  }
}
