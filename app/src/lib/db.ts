import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const DB_PATH = path.join(DATA_DIR, "index.sqlite");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

export type EntityStatus = "unverified" | "flagged" | "confirmed";
export type Canonicity = "own-work" | "inspiration" | "non-canon-reference";
export type CharacterRole = "protagonist" | "major" | "minor" | "npc";

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS entities (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      aliases TEXT NOT NULL DEFAULT '[]',
      projects TEXT NOT NULL DEFAULT '[]',
      tags TEXT NOT NULL DEFAULT '[]',
      summary TEXT NOT NULL DEFAULT '',
      file_path TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unverified',
      confidence INTEGER NOT NULL DEFAULT 50,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS links (
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      PRIMARY KEY (source_id, target_id, relation)
    );

    CREATE TABLE IF NOT EXISTS chunks (
      id TEXT PRIMARY KEY,
      source_file TEXT NOT NULL,
      entity_id TEXT,
      text TEXT NOT NULL,
      embedding TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS raw_files (
      path TEXT PRIMARY KEY,
      hash TEXT NOT NULL,
      last_ingested TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      context TEXT NOT NULL DEFAULT '',
      related_entity_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      answered_at TEXT,
      answer TEXT
    );
  `);

  const existingCols = new Set((db.prepare(`PRAGMA table_info(entities)`).all() as { name: string }[]).map((c) => c.name));
  if (!existingCols.has("status")) db.exec(`ALTER TABLE entities ADD COLUMN status TEXT NOT NULL DEFAULT 'unverified'`);
  if (!existingCols.has("confidence")) db.exec(`ALTER TABLE entities ADD COLUMN confidence INTEGER NOT NULL DEFAULT 50`);
  if (!existingCols.has("canonicity")) db.exec(`ALTER TABLE entities ADD COLUMN canonicity TEXT NOT NULL DEFAULT 'own-work'`);
  if (!existingCols.has("role")) db.exec(`ALTER TABLE entities ADD COLUMN role TEXT`);
  if (!existingCols.has("subtype")) db.exec(`ALTER TABLE entities ADD COLUMN subtype TEXT`);

  _db = db;
  return db;
}

export type EntityRow = {
  id: string;
  type: string;
  title: string;
  aliases: string; // json
  projects: string; // json
  tags: string; // json
  summary: string;
  file_path: string;
  status: EntityStatus;
  confidence: number;
  canonicity: Canonicity;
  role: CharacterRole | null;
  subtype: string | null;
  updated_at: string;
};

export function upsertEntity(
  e: Omit<EntityRow, "aliases" | "projects" | "tags"> & {
    aliases: string[];
    projects: string[];
    tags: string[];
  }
) {
  const db = getDb();
  db.prepare(
    `INSERT INTO entities (id, type, title, aliases, projects, tags, summary, file_path, status, confidence, canonicity, role, subtype, updated_at)
     VALUES (@id, @type, @title, @aliases, @projects, @tags, @summary, @file_path, @status, @confidence, @canonicity, @role, @subtype, @updated_at)
     ON CONFLICT(id) DO UPDATE SET
       type=excluded.type, title=excluded.title, aliases=excluded.aliases,
       projects=excluded.projects, tags=excluded.tags, summary=excluded.summary,
       file_path=excluded.file_path, status=excluded.status, confidence=excluded.confidence,
       canonicity=excluded.canonicity, role=excluded.role, subtype=excluded.subtype,
       updated_at=excluded.updated_at`
  ).run({
    ...e,
    aliases: JSON.stringify(e.aliases),
    projects: JSON.stringify(e.projects),
    tags: JSON.stringify(e.tags),
    role: e.role ?? null,
    subtype: e.subtype ?? null,
  });
}

export function updateEntitySubtype(id: string, subtype: string | null) {
  getDb().prepare(`UPDATE entities SET subtype=? WHERE id=?`).run(subtype, id);
}

export function updateEntityClassification(id: string, canonicity: Canonicity, role: CharacterRole | null) {
  getDb().prepare(`UPDATE entities SET canonicity=?, role=? WHERE id=?`).run(canonicity, role, id);
}

export function updateEntityClassificationFull(id: string, type: string, canonicity: Canonicity, role: CharacterRole | null, subtype: string | null) {
  getDb().prepare(`UPDATE entities SET type=?, canonicity=?, role=?, subtype=? WHERE id=?`).run(type, canonicity, role, subtype, id);
}

export function updateEntityFidelity(id: string, status: EntityStatus, confidence: number) {
  getDb()
    .prepare(`UPDATE entities SET status=?, confidence=?, updated_at=? WHERE id=?`)
    .run(status, Math.max(0, Math.min(100, Math.round(confidence))), new Date().toISOString(), id);
}

export function updateEntitySummary(id: string, summary: string) {
  if (!summary.trim()) return;
  getDb().prepare(`UPDATE entities SET summary=? WHERE id=?`).run(summary, id);
}

export function upsertLink(source_id: string, target_id: string, relation: string) {
  const db = getDb();
  db.prepare(
    `INSERT OR IGNORE INTO links (source_id, target_id, relation) VALUES (?, ?, ?)`
  ).run(source_id, target_id, relation);
}

export function listEntities(): EntityRow[] {
  return getDb().prepare(`SELECT * FROM entities ORDER BY updated_at DESC`).all() as EntityRow[];
}

export function getEntityById(id: string): EntityRow | undefined {
  return getDb().prepare(`SELECT * FROM entities WHERE id = ?`).get(id) as EntityRow | undefined;
}

export function findEntityByTitleOrAlias(title: string): EntityRow[] {
  const rows = getDb().prepare(`SELECT * FROM entities`).all() as EntityRow[];
  const norm = title.trim().toLowerCase();
  return rows.filter((r) => {
    if (r.title.trim().toLowerCase() === norm) return true;
    const aliases: string[] = JSON.parse(r.aliases || "[]");
    return aliases.some((a) => a.trim().toLowerCase() === norm);
  });
}

export function insertChunk(id: string, source_file: string, entity_id: string | null, text: string, embedding: number[]) {
  getDb()
    .prepare(`INSERT OR REPLACE INTO chunks (id, source_file, entity_id, text, embedding) VALUES (?, ?, ?, ?, ?)`)
    .run(id, source_file, entity_id, text, JSON.stringify(embedding));
}

export function deleteChunksForEntity(entity_id: string) {
  getDb().prepare(`DELETE FROM chunks WHERE entity_id = ?`).run(entity_id);
}

export function deleteOrphanedChunks(): number {
  return getDb().prepare(`DELETE FROM chunks WHERE entity_id IS NULL`).run().changes;
}

export function allChunks(): { id: string; source_file: string; entity_id: string | null; text: string; embedding: number[] }[] {
  const rows = getDb().prepare(`SELECT * FROM chunks`).all() as { id: string; source_file: string; entity_id: string | null; text: string; embedding: string }[];
  return rows.map((r) => ({ ...r, embedding: JSON.parse(r.embedding) }));
}

export function getFileHash(filePath: string): string | undefined {
  const row = getDb().prepare(`SELECT hash FROM raw_files WHERE path = ?`).get(filePath) as { hash: string } | undefined;
  return row?.hash;
}

export function setFileHash(filePath: string, hash: string) {
  getDb()
    .prepare(
      `INSERT INTO raw_files (path, hash, last_ingested) VALUES (?, ?, ?)
       ON CONFLICT(path) DO UPDATE SET hash=excluded.hash, last_ingested=excluded.last_ingested`
    )
    .run(filePath, hash, new Date().toISOString());
}

// Clears the stored hash so the next ingestion run re-processes this file — used when a
// downstream write failed after the hash was already recorded, which would otherwise make
// the failure permanent (the file would be skipped as "unchanged" forever).
export function resetFileHash(filePath: string) {
  getDb().prepare(`DELETE FROM raw_files WHERE path = ?`).run(filePath);
}

export function addQuestion(question: string, context: string, related_entity_id: string | null) {
  const id = crypto.randomUUID();
  getDb()
    .prepare(
      `INSERT INTO questions (id, question, context, related_entity_id, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)`
    )
    .run(id, question, context, related_entity_id, new Date().toISOString());
  return id;
}

export function listPendingQuestions() {
  return getDb().prepare(`SELECT * FROM questions WHERE status = 'pending' ORDER BY created_at DESC`).all();
}

export type QuestionRow = {
  id: string;
  question: string;
  context: string;
  related_entity_id: string | null;
  status: string;
  created_at: string;
  answered_at: string | null;
  answer: string | null;
};

export function nextInterviewQuestion(): QuestionRow | undefined {
  // Prioritize questions tied to the least-confident (most in need of review) entities first.
  return getDb()
    .prepare(
      `SELECT q.* FROM questions q
       LEFT JOIN entities e ON e.id = q.related_entity_id
       WHERE q.status = 'pending'
       ORDER BY COALESCE(e.confidence, 50) ASC, q.created_at ASC
       LIMIT 1`
    )
    .get() as QuestionRow | undefined;
}

export function pendingQuestionCount(): number {
  return (getDb().prepare(`SELECT COUNT(*) c FROM questions WHERE status='pending'`).get() as { c: number }).c;
}

export function getQuestion(id: string): QuestionRow | undefined {
  return getDb().prepare(`SELECT * FROM questions WHERE id = ?`).get(id) as QuestionRow | undefined;
}

// Backfills the link once an unlinked question turns out to be about a specific entity (see
// resolveQuestionEntity in llm.ts) — so the Review queue can show which entry it concerns even
// though it wasn't known when the question was first raised during ingestion.
export function setQuestionRelatedEntity(id: string, entityId: string) {
  getDb().prepare(`UPDATE questions SET related_entity_id = ? WHERE id = ?`).run(entityId, id);
}

export function answerQuestion(id: string, answer: string) {
  getDb()
    .prepare(`UPDATE questions SET status='answered', answer=?, answered_at=? WHERE id=?`)
    .run(answer, new Date().toISOString(), id);
}

export function deleteEntity(id: string) {
  getDb().prepare(`DELETE FROM entities WHERE id = ?`).run(id);
}

export function remapLinksToEntity(oldId: string, newId: string) {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM links WHERE source_id = ? OR target_id = ?`).all(oldId, oldId) as { source_id: string; target_id: string; relation: string }[];
  for (const l of rows) {
    const source_id = l.source_id === oldId ? newId : l.source_id;
    const target_id = l.target_id === oldId ? newId : l.target_id;
    if (source_id === target_id) continue; // would become a self-link, drop it
    db.prepare(`INSERT OR IGNORE INTO links (source_id, target_id, relation) VALUES (?, ?, ?)`).run(source_id, target_id, l.relation);
  }
  db.prepare(`DELETE FROM links WHERE source_id = ? OR target_id = ?`).run(oldId, oldId);
}

export function remapQuestionsToEntity(oldId: string, newId: string) {
  getDb().prepare(`UPDATE questions SET related_entity_id = ? WHERE related_entity_id = ?`).run(newId, oldId);
}

// Wipes the entire index — entities, links, embeddings, the per-file ingestion hash cache, and
// pending questions — so the next ingestion run reprocesses every raw file from scratch. Needed
// because the hash cache only knows when a FILE changed, not when the extraction logic itself
// changed (e.g. a prompt/windowing fix); without this, an already-ingested file stays permanently
// "unchanged" and is skipped forever regardless of how ingestion has improved.
export function resetAllData() {
  const db = getDb();
  db.transaction(() => {
    db.prepare(`DELETE FROM entities`).run();
    db.prepare(`DELETE FROM links`).run();
    db.prepare(`DELETE FROM chunks`).run();
    db.prepare(`DELETE FROM raw_files`).run();
    db.prepare(`DELETE FROM questions`).run();
  })();
}

export function resolveQuestionsMentioning(text: string) {
  getDb()
    .prepare(`UPDATE questions SET status='answered', answer='(resolved via merge)', answered_at=? WHERE status='pending' AND question LIKE ?`)
    .run(new Date().toISOString(), `%${text}%`);
}
