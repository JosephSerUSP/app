import { allChunks, getEntityById } from "./db";
import { cosineSimilarity, embedText } from "./embeddings";

export type RelatedEntry = { id: string; title: string; type: string; summary: string };

// Finds the entities most semantically similar to a given entity, using embeddings we've
// already computed for retrieval — no LLM call, just vector math. Used to give write-path
// prompts (rewrite/interview/focused-chat) a grounded, cheap view of what else exists in the
// wiki, instead of either total blindness or an expensive full-wiki dump.
// Calibrated against real similarity-score distributions across this wiki (see conversation
// history): genuine neighbors cluster well above ~0.5, with a sharp drop-off into noise below
// that for narrower/isolated entries, while well-connected "hub" entries stay dense past it.
const DEFAULT_THRESHOLD = 0.5;
const DEFAULT_MAX_RESULTS = 15;

export function findRelatedEntities(
  entityId: string,
  opts: { threshold?: number; maxResults?: number } = {}
): RelatedEntry[] {
  const threshold = opts.threshold ?? DEFAULT_THRESHOLD;
  const maxResults = opts.maxResults ?? DEFAULT_MAX_RESULTS;

  const all = allChunks();
  const mine = all.filter((c) => c.entity_id === entityId);
  if (mine.length === 0) return [];

  const dim = mine[0].embedding.length;
  const avg = new Array(dim).fill(0);
  for (const c of mine) {
    for (let i = 0; i < dim; i++) avg[i] += c.embedding[i];
  }
  for (let i = 0; i < dim; i++) avg[i] /= mine.length;
  const norm = Math.sqrt(avg.reduce((s, v) => s + v * v, 0)) || 1;
  for (let i = 0; i < dim; i++) avg[i] /= norm;

  const bestPerEntity = new Map<string, number>();
  for (const c of all) {
    if (!c.entity_id || c.entity_id === entityId) continue;
    const score = cosineSimilarity(avg, c.embedding);
    if (score > (bestPerEntity.get(c.entity_id) ?? -Infinity)) bestPerEntity.set(c.entity_id, score);
  }

  return Array.from(bestPerEntity.entries())
    .filter(([, score]) => score >= threshold)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxResults)
    .map(([id]) => {
      const e = getEntityById(id);
      return e ? { id: e.id, title: e.title, type: e.type, summary: e.summary } : null;
    })
    .filter((x): x is RelatedEntry => x !== null && x.summary.trim().length > 0);
}

// Same idea as findRelatedEntities, but for arbitrary text rather than an existing entity's own
// chunks — used to figure out which wiki entry a general (not pre-linked) review question is
// actually about, by embedding the question+answer and finding the nearest entities. A lower
// default threshold than findRelatedEntities: this is a candidate shortlist for an LLM to pick
// from (or reject), not a direct "these are related" claim, so it can afford to be looser.
export async function findRelatedEntitiesForText(
  text: string,
  opts: { threshold?: number; maxResults?: number } = {}
): Promise<RelatedEntry[]> {
  const threshold = opts.threshold ?? 0.35;
  const maxResults = opts.maxResults ?? 8;

  const queryEmbedding = await embedText(text);
  const all = allChunks();

  const bestPerEntity = new Map<string, number>();
  for (const c of all) {
    if (!c.entity_id) continue;
    const score = cosineSimilarity(queryEmbedding, c.embedding);
    if (score > (bestPerEntity.get(c.entity_id) ?? -Infinity)) bestPerEntity.set(c.entity_id, score);
  }

  return Array.from(bestPerEntity.entries())
    .filter(([, score]) => score >= threshold)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxResults)
    .map(([id]) => {
      const e = getEntityById(id);
      return e ? { id: e.id, title: e.title, type: e.type, summary: e.summary } : null;
    })
    .filter((x): x is RelatedEntry => x !== null);
}
