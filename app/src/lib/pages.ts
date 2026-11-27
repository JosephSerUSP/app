import { assertWritable } from "./readonly";
import fs from "fs";
import path from "path";
import matter from "gray-matter";

const PAGES_DIR = path.resolve(process.cwd(), "..", "pages");

if (!fs.existsSync(PAGES_DIR)) fs.mkdirSync(PAGES_DIR, { recursive: true });

export type ChangelogEntry = { date: string; source: string; note: string };

export type PageFrontmatter = {
  id: string;
  type: string;
  title: string;
  aliases: string[];
  projects: string[];
  tags: string[];
  links: { target: string; relation: string }[];
  sources: string[];
  status: "unverified" | "flagged" | "confirmed";
  confidence: number;
  canonicity: "own-work" | "inspiration" | "non-canon-reference";
  role: "protagonist" | "major" | "minor" | "npc" | null;
  subtype: string | null;
  changelog: ChangelogEntry[];
  createdAt: string;
  updatedAt: string;
};

export function appendChangelog(existing: ChangelogEntry[] | undefined, source: string, note: string): ChangelogEntry[] {
  return [...(existing ?? []), { date: new Date().toISOString(), source, note }];
}

export function pagesDir() {
  return PAGES_DIR;
}

function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function pageFilePath(type: string, title: string) {
  return path.join(PAGES_DIR, `${slugify(type)}--${slugify(title)}.md`);
}

export function readPage(filePath: string): { data: PageFrontmatter; content: string } | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = matter(raw);
  return { data: parsed.data as PageFrontmatter, content: parsed.content };
}

export function writePage(filePath: string, data: PageFrontmatter, content: string) {
  assertWritable("page write");
  const out = matter.stringify(content, data);
  fs.writeFileSync(filePath, out, "utf-8");
}

export function listPageFiles(): string[] {
  return fs
    .readdirSync(PAGES_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => path.join(PAGES_DIR, f));
}
