// CLI: rebuild data/index.sqlite from pages/*.md. Run from app/: `npm run reindex`
// (add `-- --no-embed` to skip embeddings). See src/lib/reindex.ts.
import { reindexFromPages } from "../src/lib/reindex";

const embed = !process.argv.includes("--no-embed");
reindexFromPages({ embed, log: (s) => console.log(s) }).then((r) => {
  console.log(JSON.stringify({ ...r, removed: r.removed.length, unresolvedLinks: r.unresolvedLinks.length, ambiguousLinks: r.ambiguousLinks.length }, null, 0));
  for (const u of r.unresolvedLinks) console.log(`unresolved: ${u.page} -> ${u.target}`);
  for (const a of r.ambiguousLinks) console.log(`ambiguous: ${a.page} -> ${a.target} [${a.candidates.join(" | ")}]`);
  for (const e of r.errors) console.log(`error: ${e.file}: ${e.error}`);
  process.exit(r.errors.length ? 1 : 0);
});
