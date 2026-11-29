// Serve a wiki image by manifest id (docs/goals/2026-11-28-wiki-images.md, Phase 0).
// Only rows in lore/media.jsonl are servable, and only if their src resolves under one of
// ALLOWED_ROOTS (keep this list identical to lore/media.py). Anything else is a 404, so a
// crafted id or a ".." path can't read arbitrary files. Read-only; no writes.
import fs from "fs";
import path from "path";

const REPO = path.resolve(process.cwd(), "..");
const MANIFEST = path.join(REPO, "lore", "media.jsonl");
const ALLOWED_ROOTS = [
  path.join(REPO, "media"),
  "G:/Meu Drive/SeraphCircle - RPG Maker",
  "G:/Meu Drive/Catalog",
  "V:/Projects/games",
  "V:/Projects/testbeds",
  "V:/Projects/assets",
  "D:/Antigravity",
].map((r) => path.resolve(r).toLowerCase());

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
};

function lookup(id: string): string | null {
  if (!/^[0-9a-f]{10}$/.test(id) || !fs.existsSync(MANIFEST)) return null;
  for (const line of fs.readFileSync(MANIFEST, "utf-8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      if (row.id === id && row.status === "linked") return row.src as string;
    } catch {
      /* skip malformed line; media.py check reports it */
    }
  }
  return null;
}

function allowed(src: string): boolean {
  let real: string;
  try {
    real = fs.realpathSync(path.resolve(src)).toLowerCase();
  } catch {
    return false;
  }
  return ALLOWED_ROOTS.some((r) => real === r || real.startsWith(r + path.sep));
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const src = lookup(id);
  const type = src ? TYPES[path.extname(src).toLowerCase()] : undefined;
  if (!src || !type || !allowed(src) || !fs.statSync(src, { throwIfNoEntry: false })?.isFile()) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(fs.readFileSync(src)), {
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" },
  });
}
