import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { getEntityById, updateEntityFidelity, updateEntitySummary } from "@/lib/db";
import { readPage, writePage, appendChangelog } from "@/lib/pages";
import { reembedEntityPage } from "@/lib/ingest";
import { focusedEntityChatTurn } from "@/lib/llm";
import { findRelatedEntities } from "@/lib/related";

export async function POST(req: Request) {
  const { entityId, message, history } = await req.json();
  if (!entityId || !message) return NextResponse.json({ error: "Missing entityId or message" }, { status: 400 });

  const entity = getEntityById(entityId);
  if (!entity) return NextResponse.json({ error: "Entity not found" }, { status: 404 });

  try {
    const page = readPage(entity.file_path);
    const related = findRelatedEntities(entity.id);

    const turn = await focusedEntityChatTurn(
      entity.title,
      page?.content ?? "",
      history ?? [],
      message,
      entity.confidence,
      page?.data.changelog ?? [],
      entity.type,
      related
    );

    let updatedEntity: { title: string; status: string; confidence: number } | null = null;

    if (turn.applies_to_entity && page) {
      const now = new Date().toISOString();
      const newContent = turn.updated_content || page.content;
      const changelog = appendChangelog(page.data.changelog, "Conversation", turn.changelog_note || "Updated via focused chat.");
      writePage(entity.file_path, { ...page.data, status: turn.resulting_status, confidence: turn.confidence, changelog, updatedAt: now }, newContent);
      updateEntityFidelity(entity.id, turn.resulting_status, turn.confidence);
      updateEntitySummary(entity.id, turn.updated_summary);
      await reembedEntityPage(entity.id, entity.file_path, newContent);
      updatedEntity = { title: entity.title, status: turn.resulting_status, confidence: turn.confidence };
    }

    return NextResponse.json({ reply: turn.reply, updatedEntity });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
