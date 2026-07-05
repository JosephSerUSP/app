import { NextResponse } from "next/server";
import { getEntityById, updateEntityFidelity, EntityStatus } from "@/lib/db";
import { readPage, writePage } from "@/lib/pages";

export async function POST(req: Request) {
  const { id, status } = (await req.json()) as { id: string; status: EntityStatus };
  if (!id || !status) return NextResponse.json({ error: "Missing id or status" }, { status: 400 });

  const entity = getEntityById(id);
  if (!entity) return NextResponse.json({ error: "Entity not found" }, { status: 404 });

  const confidence = status === "confirmed" ? 100 : status === "flagged" ? Math.min(entity.confidence, 50) : 50;
  const now = new Date().toISOString();
  updateEntityFidelity(id, status, confidence);

  const page = readPage(entity.file_path);
  if (page) {
    writePage(entity.file_path, { ...page.data, status, confidence, updatedAt: now }, page.content);
  }

  return NextResponse.json({ ok: true });
}
