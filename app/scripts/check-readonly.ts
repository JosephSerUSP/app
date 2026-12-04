// Verify the app refuses page writes unless SECONDBRAIN_ALLOW_APP_WRITES=1 (src/lib/readonly.ts).
// Run from app/: npx tsx scripts/check-readonly.ts   (exit 0 = guard works; writes nothing)
import { writePage, readPage, listPageFiles } from "../src/lib/pages";
const f = listPageFiles()[0];
const p = readPage(f)!;
try {
  writePage(f, p.data, p.content);
  console.log("FAIL: page write was allowed");
  process.exit(1);
} catch (e) {
  console.log("ok: " + (e instanceof Error ? e.message : String(e)));
}
