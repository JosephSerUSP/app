import { NextResponse } from "next/server";
import { getEntityById, upsertEntity, CharacterRole } from "@/lib/db";
import { readPage, writePage, appendChangelog } from "@/lib/pages";
import { reembedEntityPage } from "@/lib/ingest";

export async function POST(req: Request) {
  const body = await req.json();
  const { id, title, aliases, tags, projects, role, subtype, content } = body as {
    id: string;
    title: string;
    aliases: string[];
    tags: string[];
    projects: string[];
    role: CharacterRole | null;
    subtype: string | null;
    content: string;
  };
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const entity = getEntityById(id);
  if (!entity) return NextResponse.json({ error: "Entity not found" }, { status: 404 });

  const page = readPage(entity.file_path);
  if (!page) return NextResponse.json({ error: "Page file missing" }, { status: 404 });

  const now = new Date().toISOString();
  const frontmatter = {
    ...page.data,
    title,
    aliases,
    tags,
    projects,
    role: entity.type === "character" ? role ?? null : null,
    subtype: subtype ?? null,
    changelog: appendChangelog(page.data.changelog, "Manual edit", "Edited directly by the author."),
    updatedAt: now,
  };

  writePage(entity.file_path, frontmatter, content);

  upsertEntity({
    id: entity.id,
    type: entity.type,
    title,
    aliases,
    projects,
    tags,
    summary: entity.summary,
    file_path: entity.file_path,
    status: entity.status,
    confidence: entity.confidence,
    canonicity: entity.canonicity,
    role: frontmatter.role,
    subtype: frontmatter.subtype,
    updated_at: now,
  });

  await reembedEntityPage(entity.id, entity.file_path, content);

  return NextResponse.json({ ok: true });
}
