import { assertWritable } from "./readonly";
import fs from "fs";
import path from "path";
import {
  getEntityById,
  upsertEntity,
  deleteEntity,
  deleteChunksForEntity,
  remapLinksToEntity,
  remapQuestionsToEntity,
  resolveQuestionsMentioning,
} from "./db";
import { readPage, writePage, appendChangelog, PageFrontmatter } from "./pages";
import { reembedEntityPage } from "./ingest";
import { rewriteArticle } from "./llm";
import { findRelatedEntities } from "./related";

// A merge is split into plan (all the LLM work, no writes) and apply (all the writes, no LLM
// work) so the UI can show the author exactly what the merged article will look like — and let
// them cancel — before anything irreversible happens. Confirming a previewed plan costs no
// additional LLM calls.
export type MergePlan = {
  sourceId: string;
  targetId: string;
  sourceTitle: string;
  targetTitle: string;
  mergedContent: string;
  updatedSummary: string;
  mergedAliases: string[];
  mergedProjects: string[];
  mergedTags: string[];
  mergedSources: string[];
  mergedLinks: { target: string; relation: string }[];
  confidence: number;
};

export async function planMerge(sourceId: string, targetId: string): Promise<MergePlan> {
  if (sourceId === targetId) throw new Error("Cannot merge an entity into itself");

  const source = getEntityById(sourceId);
  const target = getEntityById(targetId);
  if (!source || !target) throw new Error("Source or target entity not found");

  const sourcePage = readPage(source.file_path);
  const targetPage = readPage(target.file_path);
  if (!targetPage) throw new Error("Target page file missing");

  const mergedAliases = Array.from(
    new Set([...(targetPage.data.aliases ?? []), ...(sourcePage?.data.aliases ?? []), source.title])
  );
  const mergedProjects = Array.from(new Set([...(targetPage.data.projects ?? []), ...(sourcePage?.data.projects ?? [])]));
  const mergedTags = Array.from(new Set([...(targetPage.data.tags ?? []), ...(sourcePage?.data.tags ?? [])]));
  const mergedSources = Array.from(new Set([...(targetPage.data.sources ?? []), ...(sourcePage?.data.sources ?? [])]));
  const mergedLinks = [...(targetPage.data.links ?? []), ...(sourcePage?.data.links ?? [])].filter(
    (l, i, arr) => arr.findIndex((x) => x.target === l.target && x.relation === l.relation) === i
  );

  const related = findRelatedEntities(target.id).filter((r) => r.id !== source.id);
  let mergedContent = targetPage.content;
  let updatedSummary = "";
  if (sourcePage?.content) {
    const isBiographical = target.type === "character" || target.type === "real-person";
    if (isBiographical && sourcePage.content.includes("## Appearances")) {
      // Pull each "### <Project>" block out of the source and fold it into the target's Appearances section.
      const blocks = sourcePage.content.split(/\n(?=### )/).filter((b) => b.trim().startsWith("### "));
      for (const block of blocks) {
        const heading = block.match(/^### (.+)$/m)?.[1]?.trim();
        const body = block.replace(/^### .+$/m, "").trim();
        if (!heading) continue;
        if (!mergedContent.includes("## Appearances")) mergedContent = mergedContent.trimEnd() + "\n\n## Appearances\n";
        if (mergedContent.includes(`### ${heading}`)) {
          const rewrite = await rewriteArticle(target.title, mergedContent, body, `merging in "${source.title}"'s "${heading}" appearance`, target.type, related);
          mergedContent = rewrite.updated_content || mergedContent;
          updatedSummary = rewrite.updated_summary || updatedSummary;
        } else {
          mergedContent = mergedContent.trimEnd() + `\n\n### ${heading}\n\n${body}\n`;
        }
      }
    } else {
      const rewrite = await rewriteArticle(target.title, mergedContent, sourcePage.content, `merging in the entry "${source.title}"`, target.type, related);
      mergedContent = rewrite.updated_content || mergedContent;
      updatedSummary = rewrite.updated_summary || updatedSummary;
    }
  }

  return {
    sourceId,
    targetId,
    sourceTitle: source.title,
    targetTitle: target.title,
    mergedContent,
    updatedSummary,
    mergedAliases,
    mergedProjects,
    mergedTags,
    mergedSources,
    mergedLinks,
    confidence: Math.max(target.confidence, source.confidence),
  };
}

export async function applyMerge(plan: MergePlan): Promise<string> {
  assertWritable("merge");
  const source = getEntityById(plan.sourceId);
  const target = getEntityById(plan.targetId);
  if (!source || !target) throw new Error("Source or target entity no longer exists — refresh and try again");

  const targetPage = readPage(target.file_path);
  if (!targetPage) throw new Error("Target page file missing");

  const now = new Date().toISOString();
  const frontmatter: PageFrontmatter = {
    ...targetPage.data,
    aliases: plan.mergedAliases,
    projects: plan.mergedProjects,
    tags: plan.mergedTags,
    sources: plan.mergedSources,
    links: plan.mergedLinks,
    confidence: plan.confidence,
    changelog: appendChangelog(targetPage.data.changelog, "Merge", `Merged "${source.title}" into this entry.`),
    updatedAt: now,
  };

  writePage(target.file_path, frontmatter, plan.mergedContent);

  upsertEntity({
    id: target.id,
    type: target.type,
    title: target.title,
    aliases: plan.mergedAliases,
    projects: plan.mergedProjects,
    tags: plan.mergedTags,
    summary: plan.updatedSummary || target.summary,
    file_path: target.file_path,
    status: target.status,
    confidence: plan.confidence,
    canonicity: target.canonicity,
    role: target.role,
    subtype: target.subtype,
    updated_at: now,
  });

  remapLinksToEntity(source.id, target.id);
  remapQuestionsToEntity(source.id, target.id);
  resolveQuestionsMentioning(`"${source.title}" looks like a duplicate`);

  deleteChunksForEntity(source.id);
  deleteEntity(source.id);
  archiveSourcePage(source.file_path);

  await reembedEntityPage(target.id, target.file_path, plan.mergedContent);

  return target.id;
}

// The source page file is moved into pages/_archive/ instead of deleted, so a bad merge can
// always be recovered by hand — the archived markdown keeps its full frontmatter and content.
function archiveSourcePage(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const archiveDir = path.join(path.dirname(filePath), "_archive");
  fs.mkdirSync(archiveDir, { recursive: true });
  const base = path.basename(filePath, ".md");
  fs.renameSync(filePath, path.join(archiveDir, `${base}.${Date.now()}.md`));
}

export async function mergeEntities(sourceId: string, targetId: string) {
  return applyMerge(await planMerge(sourceId, targetId));
}
