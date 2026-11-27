import { assertWritable } from "./readonly";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import mammoth from "mammoth";
import {
  getFileHash,
  setFileHash,
  insertChunk,
  deleteChunksForEntity,
  deleteOrphanedChunks,
  upsertEntity,
  upsertLink,
  findEntityByTitleOrAlias,
  resetFileHash,
  resetAllData,
  addQuestion,
  getEntityById,
  listEntities,
  updateEntityClassificationFull,
  EntityStatus,
} from "./db";
import { chunkText } from "./chunking";
import { embedText } from "./embeddings";
import { extractEntities, ExtractedEntity, reclassifyEntities, rewriteArticle, consolidateCandidates, runContinuityCheck, summarizeDocumentComposition } from "./llm";
import { pageFilePath, readPage, writePage, appendChangelog, PageFrontmatter, listPageFiles, pagesDir } from "./pages";
import { findRelatedEntities } from "./related";

const RAW_DIR = path.resolve(process.cwd(), "..", "Raw");

// Extraction previously truncated every file to its first 15000 characters (see extractEntities
// in llm.ts, now removed) — anything past that in a longer design doc was silently never seen.
// Instead, large files are split into overlapping windows and extracted section by section; the
// overlap means an entity introduced right at a boundary still appears whole in at least one
// window, and duplicate mentions across windows get merged by the existing cross-file
// consolidation phase below exactly like duplicates found across separate files.
const EXTRACTION_WINDOW_CHARS = 12000;
const EXTRACTION_WINDOW_OVERLAP = 1500;

const SENTINEL_VALUES = new Set(["null", "none", "n/a", "na", "undefined", ""]);
function isMeaningful(value: string | undefined | null): value is string {
  if (!value) return false;
  return !SENTINEL_VALUES.has(value.trim().toLowerCase());
}

function hashOf(content: Buffer) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

async function readFileText(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".docx") {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }
  return fs.readFileSync(filePath, "utf-8");
}

function deriveProjectFromFilename(rel: string): string {
  let name = path.basename(rel, path.extname(rel));
  name = name.replace(/^PROJECT\s*-\s*/i, "");
  if (name.includes(" — ")) name = name.split(" — ")[0];
  name = name.replace(/_/g, " ");
  name = name.replace(/\s*\([^)]*\)\s*$/, "");
  return name.trim();
}

// Characters (and real people) recurring across projects get a Cid/Gilgamesh-style page:
// a title, then an "## Appearances" section with one "### <Project>" subsection per project.
// Returns the new content plus a one-line changelog note (or null if no LLM rewrite was needed).
async function upsertCharacterContent(
  existingContent: string | null,
  title: string,
  project: string,
  summary: string,
  sourceFile: string,
  entityType: string,
  entityId: string | null
): Promise<{ content: string; changelogNote: string; updatedSummary: string }> {
  if (!existingContent) {
    // Even a brand-new entity gets one structuring pass — a raw dump of the extraction summary
    // has no Personality/Abilities/Design Notes structure, which is exactly the "stub" look we
    // want to avoid. Tidy mode (empty newInformation) restructures without inventing facts.
    const seed = `# ${title}\n\n## Appearances\n\n### ${project}\n\n${summary}\n`;
    const rewrite = await rewriteArticle(title, seed, "", sourceFile, entityType, []);
    return {
      content: rewrite.updated_content || seed,
      changelogNote: `Created from ${sourceFile}.`,
      updatedSummary: rewrite.updated_summary,
    };
  }
  let content = existingContent;
  if (!content.includes("## Appearances")) {
    content = content.trimEnd() + `\n\n## Appearances\n`;
  }
  if (!content.includes(`### ${project}`)) {
    return {
      content: content.trimEnd() + `\n\n### ${project}\n\n${summary}\n`,
      changelogNote: `Added appearance in "${project}" from ${sourceFile}.`,
      updatedSummary: "",
    };
  }
  const related = entityId ? findRelatedEntities(entityId) : [];
  const rewrite = await rewriteArticle(title, content, summary, `${sourceFile} (regarding their appearance in "${project}")`, entityType, related);
  return {
    content: rewrite.updated_content || content,
    changelogNote: rewrite.changelog_note || `Updated "${project}" appearance from ${sourceFile}.`,
    updatedSummary: rewrite.updated_summary,
  };
}

function walkRawDir(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkRawDir(full));
    else if ([".txt", ".md", ".docx"].includes(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

// phase/current/total let the UI render structured progress (a phase checklist with progress
// bars) instead of a raw scrolling log. Phases: scan, extract, consolidate, write, embed,
// reclassify, check, done.
export type IngestLogEntry = { file: string; status: string; detail?: string; phase?: string; current?: number; total?: number };

// Long-running operations share one SQLite connection and one wiki directory — running two at
// once risks conflicting writes. Routes acquire this before starting and 409 otherwise.
let activeOperation: string | null = null;

export function tryAcquireOperation(name: string): (() => void) | null {
  if (activeOperation) return null;
  activeOperation = name;
  return () => {
    activeOperation = null;
  };
}

export function getActiveOperation(): string | null {
  return activeOperation;
}

type Candidate = { tempId: string; sourceFile: string; entity: ExtractedEntity };

export async function runIngestion(onLog?: (e: IngestLogEntry) => void): Promise<IngestLogEntry[]> {
  assertWritable("runIngestion");
  const log: IngestLogEntry[] = [];
  const emit = (e: IngestLogEntry) => {
    log.push(e);
    console.log(`[ingest] ${e.status} — ${e.file}${e.detail ? " — " + e.detail : ""}`);
    onLog?.(e);
  };

  if (!fs.existsSync(RAW_DIR)) {
    emit({ file: RAW_DIR, status: "error", detail: "Raw directory not found" });
    return log;
  }

  const files = walkRawDir(RAW_DIR);
  emit({ file: RAW_DIR, status: "scanned", detail: `${files.length} files found`, phase: "scan" });

  // ---- Phase A: extract every changed file, stage candidates. No wiki writes yet. ----
  const allCandidates: Candidate[] = [];

  for (const [fileIdx, filePath] of files.entries()) {
    const rel = path.relative(RAW_DIR, filePath);
    const fileProgress = `file ${fileIdx + 1}/${files.length}`;
    try {
      const buf = fs.readFileSync(filePath);
      const hash = hashOf(buf);
      const prevHash = getFileHash(filePath);
      if (prevHash === hash) {
        emit({ file: rel, status: "skipped", detail: "unchanged", phase: "extract", current: fileIdx + 1, total: files.length });
        continue;
      }

      emit({ file: rel, status: "reading", detail: fileProgress, phase: "extract", current: fileIdx + 1, total: files.length });
      const text = await readFileText(filePath);
      if (!text.trim()) {
        emit({ file: rel, status: "skipped", detail: "empty", phase: "extract", current: fileIdx + 1, total: files.length });
        setFileHash(filePath, hash);
        continue;
      }

      const windows = chunkText(text, EXTRACTION_WINDOW_CHARS, EXTRACTION_WINDOW_OVERLAP);
      let fileEntityCount = 0;
      let fileQuestionCount = 0;
      // A hint, not an assumption: the model decides per-entity whether this document's own
      // apparent subject actually applies, and is expected to disregard it for a chronology or
      // retrospective that discusses many projects' history rather than being "about" one of them.
      const projectHint = deriveProjectFromFilename(rel);

      // Only worth the extra call when the file is actually split into multiple independent
      // extraction passes — a single-window file already sees its whole content at once.
      let documentNote: string | undefined;
      if (windows.length > 1) {
        emit({ file: rel, status: "skimming", detail: fileProgress, phase: "extract", current: fileIdx + 1, total: files.length });
        documentNote = await summarizeDocumentComposition(rel, text);
      }

      for (const [winIdx, windowText] of windows.entries()) {
        const windowLabel = windows.length > 1 ? `${winIdx + 1}/${windows.length}` : undefined;
        const detail = windowLabel ? `${fileProgress}, section ${windowLabel}` : fileProgress;
        emit({ file: rel, status: "extracting", detail, phase: "extract", current: fileIdx + 1, total: files.length });

        const extraction = await extractEntities(rel, windowText, windowLabel, projectHint, documentNote);

        // sourceFile stays the plain filename (never the window label) — the consolidation and
        // write phases dedup/attribute by this field, and per-window labels would otherwise
        // fragment one file's contribution into several near-duplicate "sources" entries.
        extraction.entities.forEach((entity, i) => {
          allCandidates.push({ tempId: `${rel}#w${winIdx}#${i}`, sourceFile: rel, entity });
        });
        fileEntityCount += extraction.entities.length;

        for (const q of extraction.clarifying_questions) {
          if (isMeaningful(q)) {
            addQuestion(q, windowLabel ? `Raised while ingesting ${rel} (section ${windowLabel})` : `Raised while ingesting ${rel}`, null);
            fileQuestionCount++;
          }
        }
      }

      setFileHash(filePath, hash);
      emit({
        file: rel,
        status: "extracted",
        detail: `${fileEntityCount} candidates, ${fileQuestionCount} questions${windows.length > 1 ? ` (${windows.length} sections)` : ""}`,
        phase: "extract",
        current: fileIdx + 1,
        total: files.length,
      });
    } catch (err: any) {
      emit({ file: rel, status: "error", detail: err?.message ?? String(err), phase: "extract", current: fileIdx + 1, total: files.length });
    }
  }

  if (allCandidates.length === 0) return log;

  // ---- Phase B: consolidate candidates against each other AND existing entities, per type, before any write. ----
  emit({ file: "consolidate", status: "scanned", detail: `${allCandidates.length} candidates across the batch`, phase: "consolidate" });

  const byType = new Map<string, Candidate[]>();
  for (const c of allCandidates) {
    if (!byType.has(c.entity.type)) byType.set(c.entity.type, []);
    byType.get(c.entity.type)!.push(c);
  }

  const existingMatch = new Map<string, string>(); // tempId -> existing entity id
  const parent = new Map<string, string>(); // union-find: tempId -> tempId
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x);
    if (parent.get(x) !== x) parent.set(x, find(parent.get(x)!));
    return parent.get(x)!;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  const normalizeTitle = (t: string) => t.trim().toLowerCase();

  for (const [type, candidates] of byType) {
    // Guaranteed, LLM-free pass first: candidates with the exact same normalized title within
    // this batch are unioned immediately. This matters because the LLM consolidation below runs
    // per-batch — without this, two identically-titled candidates split across different batches
    // (whenever a type has enough candidates to need >1 batch) would never see each other.
    const byExactTitle = new Map<string, string>(); // normalized title -> representative tempId
    for (const c of candidates) {
      const key = normalizeTitle(c.entity.title);
      const rep = byExactTitle.get(key);
      if (rep) union(c.tempId, rep);
      else byExactTitle.set(key, c.tempId);
    }

    // One representative per exact-title group goes to the LLM — plenty of headroom to keep
    // same-type candidates in a single batch for most realistic ingestion runs, so near-duplicate
    // (non-exact) matches like "Provolone" / "Provolone 1" still get seen together.
    const representatives = candidates.filter((c) => byExactTitle.get(normalizeTitle(c.entity.title)) === c.tempId);

    const existingOfType = listEntities()
      .filter((e) => e.type === type)
      .map((e) => ({ id: e.id, title: e.title, summary: e.summary }));

    const batches = chunkArray(representatives, 60);
    for (const [batchIdx, batch] of batches.entries()) {
      emit({
        file: `consolidate:${type}`,
        status: "consolidating",
        detail: `batch ${batchIdx + 1}/${batches.length} (${representatives.length} unique titles)`,
        phase: "consolidate",
        current: batchIdx + 1,
        total: batches.length,
      });
      try {
        const results = await consolidateCandidates(
          batch.map((c) => ({ tempId: c.tempId, title: c.entity.title, summary: c.entity.summary })),
          existingOfType
        );
        for (const r of results) {
          if (r.matchExistingId) existingMatch.set(r.tempId, r.matchExistingId);
          if (r.matchCandidateTempId) union(r.tempId, r.matchCandidateTempId);
        }
      } catch (err: any) {
        emit({ file: `consolidate:${type}`, status: "error", detail: err?.message ?? String(err), phase: "consolidate" });
      }
    }
  }

  // Group candidates by their union-find root.
  const groups = new Map<string, Candidate[]>();
  for (const c of allCandidates) {
    const root = find(c.tempId);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root)!.push(c);
  }

  // ---- Phase C: exactly one write per final group. ----
  let entitiesWritten = 0;
  let questionsRaised = 0;
  const groupList = Array.from(groups.values());
  for (const [groupIdx, group] of groupList.entries()) {
    let finalExistingId: string | null = null;
    for (const c of group) {
      const m = existingMatch.get(c.tempId);
      if (m) {
        finalExistingId = m;
        break;
      }
    }
    let writtenId: string | null = null;
    try {
      emit({ file: group[0].entity.title, status: "writing", phase: "write", current: groupIdx + 1, total: groupList.length });
      writtenId = await writeConsolidatedEntity(group, finalExistingId);
      entitiesWritten++;
    } catch (err: any) {
      emit({ file: group[0].entity.title, status: "error", detail: err?.message ?? String(err), phase: "write", current: groupIdx + 1, total: groupList.length });
      // The hash for these files was recorded during extraction — clear it so the next run
      // re-processes them instead of permanently skipping the entity this write failed for.
      for (const c of group) resetFileHash(path.join(RAW_DIR, c.sourceFile));
    }

    for (const c of group) {
      if (isMeaningful(c.entity.uncertain_match)) {
        addQuestion(
          `While ingesting ${c.sourceFile}, "${c.entity.title}" was extracted with an uncertain match: ${c.entity.uncertain_match}`,
          c.sourceFile,
          finalExistingId
        );
        questionsRaised++;
      }
    }

    // Own-work characters/real-people that never got a confident project from any contributing
    // mention are flagged for review rather than left invisibly unattributed — this is exactly
    // the gap that used to get silently (and often wrongly) papered over by guessing the current
    // file's project.
    const primaryEntity = group[0].entity;
    const isBiographicalOwnWork =
      (primaryEntity.type === "character" || primaryEntity.type === "real-person") && (primaryEntity.canonicity ?? "own-work") === "own-work";
    if (writtenId && isBiographicalOwnWork && group.every((c) => c.entity.projects.length === 0)) {
      addQuestion(`Which project does "${primaryEntity.title}" belong to? None of the source material stated it confidently.`, group[0].sourceFile, writtenId);
      questionsRaised++;
    }
  }

  emit({
    file: "ingest",
    status: "done",
    detail: `${allCandidates.length} candidates consolidated into ${groups.size} entities (${entitiesWritten} written), ${questionsRaised} questions raised`,
    phase: "done",
  });

  return log;
}

// Combines summaries from multiple candidates (e.g. the same entity extracted from several
// files in this batch) into one attributed block, so a single downstream LLM call can merge
// them coherently instead of paying for one rewrite call per contributing file.
function combineCandidateText(entries: { summary: string; sourceFile: string }[]): { text: string; sourcesLabel: string } {
  const sourcesLabel = Array.from(new Set(entries.map((e) => e.sourceFile))).join(", ");
  if (entries.length === 1) return { text: entries[0].summary, sourcesLabel };
  const text = entries.map((e) => `(from ${e.sourceFile}) ${e.summary}`).join(" ");
  return { text, sourcesLabel };
}

// Used only to group a biographical entity's "## Appearances" content when the model left
// projects empty for a given mention — never written into the entity's actual projects metadata
// (that stays whatever the model explicitly stated, or empty). Keeps the content from being
// silently dropped while still surfacing that it needs a human to assign the real project,
// instead of guessing and confidently mislabeling it.
const UNSPECIFIED_PROJECT = "(unspecified project — needs review)";

async function writeConsolidatedEntity(group: Candidate[], finalExistingId: string | null): Promise<string> {
  const primary = group[0].entity;
  const sourceFiles = Array.from(new Set(group.map((c) => c.sourceFile)));

  const existingRow = finalExistingId ? getEntityById(finalExistingId) : undefined;
  let id: string;
  let filePath: string;
  let existing: { data: PageFrontmatter; content: string } | null = null;

  if (existingRow) {
    id = existingRow.id;
    filePath = existingRow.file_path;
    existing = readPage(filePath);
  } else {
    id = crypto.randomUUID();
    filePath = pageFilePath(primary.type, primary.title);
  }

  const now = new Date().toISOString();
  const canonicity = primary.canonicity ?? "own-work";

  // Union everything contributed by every candidate in this group, across every source file.
  const allAliases = new Set(existing?.data.aliases ?? []);
  const allProjects = new Set(existing?.data.projects ?? []);
  const allTags = new Set(existing?.data.tags ?? []);
  const allLinks = [...(existing?.data.links ?? [])];
  for (const c of group) {
    c.entity.aliases.forEach((a) => allAliases.add(a));
    c.entity.tags.forEach((t) => allTags.add(t));
    allLinks.push(...c.entity.links);
    // Trust the LLM's own project attribution completely — an empty projects array is a
    // deliberate signal ("not confident which project this belongs to"), not an omission to be
    // patched over. A prior version of this code fell back to "whichever file this was extracted
    // from" whenever the array was empty, which silently overrode that signal and mass-attributed
    // every uncertain mention in a chronology/retrospective document to whatever project it
    // happened to be filed under (e.g. a character only mentioned as backstory getting filed
    // under the chronology's own project). Leaving it genuinely unattributed is the correct
    // outcome when the model isn't sure — Reclassify or a manual edit can fill it in later.
    c.entity.projects.forEach((p) => allProjects.add(p));
  }
  const mergedAliases = Array.from(allAliases);
  const mergedProjects = Array.from(allProjects);
  const mergedTags = Array.from(allTags);
  const mergedSources = Array.from(new Set([...(existing?.data.sources ?? []), ...sourceFiles]));
  const mergedLinks = allLinks.filter((l, i, arr) => arr.findIndex((x) => x.target === l.target && x.relation === l.relation) === i);

  const { status, confidence } = computeFidelity({
    isNew: !existing,
    isAmbiguous: false,
    flaggedForUncertainMatch: group.some((c) => isMeaningful(c.entity.uncertain_match)),
    priorStatus: existingRow?.status,
    priorConfidence: existingRow?.confidence,
  });

  const isBiographical = primary.type === "character" || primary.type === "real-person";
  let content = "";
  let changelogNote = "";
  let updatedSummary = "";

  if (isBiographical) {
    // Group this batch's contributions by project so each project gets exactly one write,
    // combining multiple files that touched the same (entity, project) pair. Use the LLM's own
    // per-mention project attribution — an empty array means "not confident," which is filed
    // under a visible placeholder rather than guessed at, so a character only discussed as
    // backstory/lineage in another project's document doesn't get silently mislabeled as
    // belonging to that document's project.
    const byProject = new Map<string, { summary: string; sourceFile: string }[]>();
    for (const c of group) {
      const projectsForThisMention = c.entity.projects.length > 0 ? c.entity.projects : [UNSPECIFIED_PROJECT];
      for (const project of projectsForThisMention) {
        if (!byProject.has(project)) byProject.set(project, []);
        byProject.get(project)!.push({ summary: c.entity.summary, sourceFile: c.sourceFile });
      }
    }
    content = existing?.content ?? "";
    let firstProject = !existing;
    for (const [project, entries] of byProject) {
      const { text, sourcesLabel } = combineCandidateText(entries);
      const result = await upsertCharacterContent(firstProject ? null : content, primary.title, project, text, sourcesLabel, primary.type, existingRow?.id ?? null);
      content = result.content;
      changelogNote = result.changelogNote;
      if (result.updatedSummary) updatedSummary = result.updatedSummary;
      firstProject = false;
    }
    if (!changelogNote) changelogNote = `Updated from ${sourceFiles.join(", ")}.`;
  } else if (existing) {
    const { text, sourcesLabel } = combineCandidateText(group.map((c) => ({ summary: c.entity.summary, sourceFile: c.sourceFile })));
    const related = existingRow ? findRelatedEntities(existingRow.id) : [];
    const rewrite = await rewriteArticle(primary.title, existing.content, text, sourcesLabel, primary.type, related);
    content = rewrite.updated_content || existing.content;
    changelogNote = rewrite.changelog_note || `Updated from ${sourcesLabel}.`;
    updatedSummary = rewrite.updated_summary;
  } else {
    // Brand new entity — always run one structuring pass so it gets real template structure
    // instead of a raw unformatted dump, even when there's only one contributing file (tidy
    // mode handles that case: empty newInformation just restructures the seed content).
    const [first, ...rest] = group;
    const seed = `# ${first.entity.title}\n\n${first.entity.summary}\n`;
    const { text, sourcesLabel } =
      rest.length > 0 ? combineCandidateText(rest.map((c) => ({ summary: c.entity.summary, sourceFile: c.sourceFile }))) : { text: "", sourcesLabel: "" };
    const rewrite = await rewriteArticle(primary.title, seed, text, sourcesLabel || sourceFiles.join(", "), primary.type, []);
    content = rewrite.updated_content || seed;
    changelogNote = rewrite.changelog_note || `Created from ${sourceFiles.join(", ")}.`;
    updatedSummary = rewrite.updated_summary;
  }

  const role = primary.type === "character" ? group.map((c) => c.entity.role).find((r) => r) ?? existing?.data.role ?? null : null;
  const subtype = group.map((c) => c.entity.subtype).find((s) => s) ?? existing?.data.subtype ?? null;

  const frontmatter: PageFrontmatter = {
    id,
    type: primary.type,
    title: primary.title,
    aliases: mergedAliases,
    projects: mergedProjects,
    tags: mergedTags,
    links: mergedLinks,
    sources: mergedSources,
    status,
    confidence,
    canonicity,
    role,
    subtype,
    changelog: appendChangelog(existing?.data.changelog, sourceFiles.join(", "), changelogNote!),
    createdAt: existing?.data.createdAt ?? now,
    updatedAt: now,
  };

  writePage(filePath, frontmatter, content!);

  upsertEntity({
    id,
    type: primary.type,
    title: primary.title,
    aliases: mergedAliases,
    projects: mergedProjects,
    tags: mergedTags,
    summary: updatedSummary || primary.summary,
    file_path: filePath,
    status,
    confidence,
    canonicity,
    role,
    subtype,
    updated_at: now,
  });

  for (const c of group) {
    for (const link of c.entity.links) {
      const targetMatches = findEntityByTitleOrAlias(link.target);
      if (targetMatches.length === 1) upsertLink(id, targetMatches[0].id, link.relation);
    }
  }

  await reembedEntityPage(id, filePath, content!);
  return id;
}

function computeFidelity(opts: {
  isNew: boolean;
  isAmbiguous: boolean;
  flaggedForUncertainMatch: boolean;
  priorStatus?: EntityStatus;
  priorConfidence?: number;
}): { status: EntityStatus; confidence: number } {
  if (opts.isAmbiguous) return { status: "flagged", confidence: 35 };
  if (opts.flaggedForUncertainMatch) return { status: "flagged", confidence: 40 };
  if (opts.isNew) return { status: "unverified", confidence: 60 };

  // Existing entity got new content merged in. A prior manual confirmation no longer
  // covers the new material, so it needs another look; unverified/flagged entities just
  // stay put rather than bouncing around on every re-ingest.
  if (opts.priorStatus === "confirmed") {
    return { status: "flagged", confidence: Math.max(30, (opts.priorConfidence ?? 60) - 15) };
  }
  return { status: opts.priorStatus ?? "unverified", confidence: opts.priorConfidence ?? 60 };
}

export async function reembedEntityPage(entityId: string, filePath: string, content: string) {
  deleteChunksForEntity(entityId);
  const chunks = chunkText(content);
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await embedText(chunks[i]);
    insertChunk(`${filePath}::${i}`, filePath, entityId, chunks[i], embedding);
  }
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// One-time (or re-runnable) maintenance pass: re-embeds every entity from its current wiki
// page content and purges orphaned chunks (e.g. leftovers from before the switch to indexing
// wiki pages instead of raw source files). No LLM cost — local embedding model only.
export async function backfillEmbeddings(onLog?: (e: IngestLogEntry) => void): Promise<IngestLogEntry[]> {
  const log: IngestLogEntry[] = [];
  const emit = (e: IngestLogEntry) => {
    log.push(e);
    console.log(`[backfill] ${e.status} — ${e.file}${e.detail ? " — " + e.detail : ""}`);
    onLog?.(e);
  };

  const purged = deleteOrphanedChunks();
  emit({ file: "backfill", status: "purged", detail: `${purged} orphaned chunks removed`, phase: "scan" });

  const all = listEntities();
  emit({ file: "backfill", status: "scanned", detail: `${all.length} entities to re-embed`, phase: "scan" });

  let done = 0;
  for (const [idx, entity] of all.entries()) {
    try {
      const page = readPage(entity.file_path);
      if (page) {
        await reembedEntityPage(entity.id, entity.file_path, page.content);
        done++;
        emit({ file: entity.title, status: "embedded", phase: "embed", current: idx + 1, total: all.length });
      } else {
        emit({ file: entity.title, status: "error", detail: "page file missing", phase: "embed", current: idx + 1, total: all.length });
      }
    } catch (err: any) {
      emit({ file: entity.title, status: "error", detail: err?.message ?? String(err), phase: "embed", current: idx + 1, total: all.length });
    }
  }

  emit({ file: "backfill", status: "done", detail: `${done}/${all.length} entities re-embedded`, phase: "done" });
  return log;
}

export async function runReclassification(onLog?: (e: IngestLogEntry) => void): Promise<IngestLogEntry[]> {
  assertWritable("runReclassification");
  const log: IngestLogEntry[] = [];
  const emit = (e: IngestLogEntry) => {
    log.push(e);
    console.log(`[reclassify] ${e.status} — ${e.file}${e.detail ? " — " + e.detail : ""}`);
    onLog?.(e);
  };

  const all = listEntities();
  const byType = new Map<string, typeof all>();
  for (const e of all) {
    if (!byType.has(e.type)) byType.set(e.type, [] as any);
    byType.get(e.type)!.push(e);
  }

  emit({ file: "reclassify", status: "scanned", detail: `${all.length} entities across ${byType.size} types`, phase: "scan" });

  let changed = 0;
  let flaggedDuplicates = 0;

  for (const [type, entitiesOfType] of byType) {
    const batches = chunkArray(entitiesOfType, 35);
    for (const [batchIdx, batch] of batches.entries()) {
      emit({
        file: type,
        status: "reclassifying",
        detail: `batch ${batchIdx + 1}/${batches.length} (${batch.length} entries)`,
        phase: "reclassify",
        current: batchIdx + 1,
        total: batches.length,
      });
      try {
        const results = await reclassifyEntities(
          batch.map((e) => ({
            id: e.id,
            title: e.title,
            summary: e.summary,
            tags: JSON.parse(e.tags || "[]"),
            projects: JSON.parse(e.projects || "[]"),
          }))
        );

        for (const r of results) {
          const entity = getEntityById(r.id);
          if (!entity) continue;

          if (entity.type !== r.type || entity.canonicity !== r.canonicity || entity.role !== r.role || entity.subtype !== r.subtype) {
            updateEntityClassificationFull(r.id, r.type, r.canonicity, r.role, r.subtype);
            const page = readPage(entity.file_path);
            if (page) {
              writePage(entity.file_path, { ...page.data, type: r.type, canonicity: r.canonicity, role: r.role, subtype: r.subtype }, page.content);
            }
            changed++;
          }

          if (r.duplicate_of_id && r.duplicate_of_id !== r.id) {
            const target = getEntityById(r.duplicate_of_id);
            if (target) {
              addQuestion(
                `"${entity.title}" looks like a duplicate of "${target.title}" — same entity?`,
                `Flagged during taxonomy reclassification (both typed as ${type}).`,
                target.id
              );
              flaggedDuplicates++;
            }
          }
        }
      } catch (err: any) {
        emit({ file: type, status: "error", detail: err?.message ?? String(err), phase: "reclassify" });
      }
    }
  }

  emit({
    file: "reclassify",
    status: "done",
    detail: `${changed} entities reclassified, ${flaggedDuplicates} duplicates flagged for review`,
    phase: "done",
  });
  return log;
}

// Cheap, high-volume sweep using a lighter model (Gemma) — flags problems for human review via
// the interview queue, never edits anything itself. Distinct from Reclassify (which corrects
// taxonomy on the main model) — this one just watches for contradictions/formatting/template drift.
export async function runContinuityScan(onLog?: (e: IngestLogEntry) => void): Promise<IngestLogEntry[]> {
  assertWritable("continuity scan (Gemini lore judgement)");
  const log: IngestLogEntry[] = [];
  const emit = (e: IngestLogEntry) => {
    log.push(e);
    console.log(`[continuity] ${e.status} — ${e.file}${e.detail ? " — " + e.detail : ""}`);
    onLog?.(e);
  };

  const all = listEntities();
  emit({ file: "continuity", status: "scanned", detail: `${all.length} entities to check`, phase: "scan" });

  const batches = chunkArray(all, 20);
  let issuesFound = 0;

  for (const [batchIdx, batch] of batches.entries()) {
    emit({ file: "continuity", status: "checking", detail: `batch ${batchIdx + 1}/${batches.length}`, phase: "check", current: batchIdx + 1, total: batches.length });
    try {
      const inputs = batch
        .map((e) => {
          const page = readPage(e.file_path);
          return page ? { id: e.id, title: e.title, type: e.type, content: page.content } : null;
        })
        .filter((x): x is { id: string; title: string; type: string; content: string } => x !== null);

      const issues = await runContinuityCheck(inputs);
      for (const issue of issues) {
        const entity = getEntityById(issue.id);
        addQuestion(`Continuity check on "${entity?.title ?? issue.id}": ${issue.issue}`, "Flagged by continuity scan", issue.id);
        issuesFound++;
      }
    } catch (err: any) {
      emit({ file: "continuity", status: "error", detail: err?.message ?? String(err), phase: "check" });
    }
  }

  emit({ file: "continuity", status: "done", detail: `${issuesFound} issues flagged for review`, phase: "done" });
  return log;
}

// Archives (never permanently deletes) every existing wiki page, then wipes the SQLite index —
// entities, links, embeddings, the per-file hash cache, and pending questions. Raw files on disk
// are untouched. Because the hash cache is what makes Run Ingestion skip "unchanged" files, this
// is the only way to force a full re-ingest after an extraction-quality fix: the cache has no way
// to know the CODE changed, only that the files didn't, so it would otherwise skip everything
// forever. Archived pages land in pages/_archive/, same convention as an archived merge source.
export async function resetWiki(onLog?: (e: IngestLogEntry) => void): Promise<IngestLogEntry[]> {
  assertWritable("wiki reset");
  const log: IngestLogEntry[] = [];
  const emit = (e: IngestLogEntry) => {
    log.push(e);
    console.log(`[reset] ${e.status} — ${e.file}${e.detail ? " — " + e.detail : ""}`);
    onLog?.(e);
  };

  const pageFiles = listPageFiles();
  if (pageFiles.length > 0) {
    const archiveDir = path.join(pagesDir(), "_archive");
    fs.mkdirSync(archiveDir, { recursive: true });
    const stamp = Date.now();
    for (const filePath of pageFiles) {
      const base = path.basename(filePath, ".md");
      fs.renameSync(filePath, path.join(archiveDir, `${base}.${stamp}.md`));
    }
  }
  emit({ file: "reset", status: "archived", detail: `${pageFiles.length} pages moved to pages/_archive/`, phase: "scan" });

  resetAllData();
  emit({
    file: "reset",
    status: "done",
    detail: "Index cleared — the next ingestion run will reprocess every raw file from scratch.",
    phase: "done",
  });

  return log;
}
