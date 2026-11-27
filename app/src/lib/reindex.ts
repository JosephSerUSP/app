// Rebuild the derived SQLite index from pages/*.md, the source of truth.
//
// Deterministic and LLM-free. Pages edited outside the app (by Jo, lore-reconcile or
// other agents) become visible to search, chat and the link graph. Safe to re-run:
// - entities: upserted from frontmatter; entities with no page are removed (with their chunks);
// - links: rebuilt entirely from frontmatter `links`, resolving targets by title or alias
//   (case-insensitive). Unresolved or ambiguous targets are reported, not guessed;
// - chunks: re-embedded only for pages whose chunked text changed (local model, no API);
// - the questions and raw_files tables are left alone.
// Entry points: `npm run reindex` (scripts/reindex.ts) and POST /api/wiki/reindex.
import path from "path";
import { listPageFiles, readPage } from "./pages";
import { getDb, upsertEntity, listEntities, insertChunk, deleteChunksForEntity } from "./db";
import { chunkText } from "./chunking";
import { embedText } from "./embeddings";

export type ReindexReport = {
  pages: number;
  upserted: number;
  removed: string[];
  links: number;
  unresolvedLinks: { page: string; target: string }[];
  ambiguousLinks: { page: string; target: string; candidates: string[] }[];
  reembedded: number;
  errors: { file: string; error: string }[];
};

function firstParagraph(content: string): string {
  const para = content
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith("#"));
  return (para ?? "").slice(0, 600);
}

export async function reindexFromPages(opts: { embed?: boolean; log?: (s: string) => void } = {}): Promise<ReindexReport> {
  const log = opts.log ?? (() => {});
  const embed = opts.embed ?? true;
  const db = getDb();
  const report: ReindexReport = { pages: 0, upserted: 0, removed: [], links: 0, unresolvedLinks: [], ambiguousLinks: [], reembedded: 0, errors: [] };

  const existing = new Map(listEntities().map((e) => [e.id, e]));
  const pages: { id: string; title: string; aliases: string[]; filePath: string; links: { target: string; relation: string }[]; content: string }[] = [];

  for (const filePath of listPageFiles()) {
    const file = path.basename(filePath);
    try {
      const page = readPage(filePath);
      if (!page) continue;
      const d = page.data;
      if (!d?.id || !d?.type || !d?.title) throw new Error("frontmatter missing id/type/title");
      const prior = existing.get(d.id);
      upsertEntity({
        id: d.id,
        type: d.type,
        title: d.title,
        aliases: d.aliases ?? [],
        projects: d.projects ?? [],
        tags: d.tags ?? [],
        summary: prior?.summary || firstParagraph(page.content),
        file_path: filePath,
        status: d.status ?? "unverified",
        confidence: typeof d.confidence === "number" ? d.confidence : 50,
        canonicity: d.canonicity ?? "own-work",
        role: d.role ?? null,
        subtype: d.subtype ?? null,
        updated_at: d.updatedAt ?? new Date().toISOString(),
      } as any);
      report.upserted++;
      pages.push({ id: d.id, title: d.title, aliases: d.aliases ?? [], filePath, links: d.links ?? [], content: page.content });
    } catch (err: any) {
      report.errors.push({ file, error: err?.message ?? String(err) });
    }
  }
  report.pages = pages.length;

  // Remove index entities that no longer have a page.
  const live = new Set(pages.map((p) => p.id));
  for (const id of existing.keys()) {
    if (live.has(id)) continue;
    deleteChunksForEntity(id);
    db.prepare(`DELETE FROM entities WHERE id = ?`).run(id);
    report.removed.push(existing.get(id)!.title);
  }

  // Rebuild the link table from frontmatter.
  const byName = new Map<string, Set<string>>();
  for (const p of pages) {
    for (const n of [p.title, ...p.aliases]) {
      const k = String(n).toLowerCase().trim();
      if (!byName.has(k)) byName.set(k, new Set());
      byName.get(k)!.add(p.id);
    }
  }
  const titleOf = new Map(pages.map((p) => [p.id, p.title]));
  db.transaction(() => {
    db.prepare(`DELETE FROM links`).run();
    const ins = db.prepare(`INSERT OR IGNORE INTO links (source_id, target_id, relation) VALUES (?, ?, ?)`);
    for (const p of pages) {
      for (const l of p.links) {
        const hits = byName.get(String(l.target).toLowerCase().trim());
        if (!hits || hits.size === 0) {
          report.unresolvedLinks.push({ page: p.title, target: l.target });
          continue;
        }
        // Prefer an exact title match when an alias is shared.
        const exact = [...hits].filter((id) => titleOf.get(id)!.toLowerCase() === String(l.target).toLowerCase());
        const chosen = exact.length === 1 ? exact : [...hits];
        if (chosen.length > 1) {
          report.ambiguousLinks.push({ page: p.title, target: l.target, candidates: chosen.map((id) => titleOf.get(id)!) });
          continue;
        }
        if (chosen[0] === p.id) continue;
        ins.run(p.id, chosen[0], l.relation);
        report.links++;
      }
    }
  })();

  // Re-embed pages whose chunked text changed.
  if (embed) {
    const chunkStmt = db.prepare(`SELECT text FROM chunks WHERE entity_id = ? ORDER BY id`);
    for (const [i, p] of pages.entries()) {
      const want = chunkText(p.content);
      const have = (chunkStmt.all(p.id) as { text: string }[]).map((r) => r.text);
      const same = have.length === want.length && [...have].sort().join("\u0000") === [...want].sort().join("\u0000");
      if (same) continue;
      try {
        deleteChunksForEntity(p.id);
        for (let c = 0; c < want.length; c++) insertChunk(`${p.filePath}::${c}`, p.filePath, p.id, want[c], await embedText(want[c]));
        report.reembedded++;
        log(`embedded ${p.title} (${i + 1}/${pages.length})`);
      } catch (err: any) {
        report.errors.push({ file: path.basename(p.filePath), error: `embed: ${err?.message ?? err}` });
      }
    }
  }
  return report;
}
