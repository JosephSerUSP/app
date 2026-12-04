import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { getEntityById, updateEntitySummary } from "@/lib/db";
import { readPage, writePage, appendChangelog } from "@/lib/pages";
import { reembedEntityPage } from "@/lib/ingest";
import { rewriteArticle } from "@/lib/llm";
import { findRelatedEntities } from "@/lib/related";

export async function POST(req: Request) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const entity = getEntityById(id);
  if (!entity) return NextResponse.json({ error: "Entity not found" }, { status: 404 });

  const page = readPage(entity.file_path);
  if (!page) return NextResponse.json({ error: "Page file missing" }, { status: 404 });

  try {
    const related = findRelatedEntities(entity.id);
    const rewrite = await rewriteArticle(entity.title, page.content, "", "manual cleanup", entity.type, related);
    const now = new Date().toISOString();
    const changelog = appendChangelog(page.data.changelog, "Tidy", rewrite.changelog_note || "Tidied up article structure.");
    writePage(entity.file_path, { ...page.data, changelog, updatedAt: now }, rewrite.updated_content);
    updateEntitySummary(entity.id, rewrite.updated_summary);
    await reembedEntityPage(entity.id, entity.file_path, rewrite.updated_content);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
