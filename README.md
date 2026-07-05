# SecondBrain

A personal, AI-assisted wiki that turns raw creative writing (game design docs, scripts,
lore dumps) into a structured, browsable, chat-queryable knowledge base.

This is a private tool for consolidating notes across my writing/game-dev projects — not
a general-purpose product. Docs below are mostly for future-me (and Claude Code sessions
working in this repo).

## What it does

1. Drop raw notes into `Raw/` (`.txt`, `.docx` — game scripts, design docs, lore, whatever).
2. Run **Ingest** from the app. It reads new/changed files, sends them through Gemini to
   extract structured entities (characters, locations, mechanics, themes, real people,
   projects), and deduplicates them against everything already known.
3. Each entity becomes a markdown page in `pages/` (e.g. `character--seraphine.md`) with
   YAML frontmatter (aliases, projects, tags, links, status, confidence, changelog) plus
   prose. This is the actual wiki — the source of truth.
4. A local SQLite index (`data/index.sqlite`) mirrors the pages for search and holds
   embeddings for semantic retrieval, plus a queue of clarifying questions the LLM raised
   while reading ("Interview Mode").
5. The app UI lets you: browse the wiki, chat with it (RAG over your own notes), do
   "focused chat" edits on a single entity, answer pending interview questions, merge
   duplicate entities, and re-run consistency/continuity checks.

## Repository layout

```
SecondBrain/
├── Raw/          raw source material — .txt/.docx notes, scripts, design docs
├── pages/        generated wiki — one markdown file per entity, source of truth
│   └── _archive/ snapshots kept whenever the wiki is reset (nothing is ever deleted)
├── data/         data/index.sqlite — search index + embeddings, derived from pages/
└── app/          the Next.js application
```

`app/` reads `Raw/`, `pages/`, and `data/` via relative paths one level up
(`path.resolve(process.cwd(), "..", "Raw")`, etc. — see `app/src/lib/*.ts`), so this repo
root (not `app/`) is the real project root.

## Tech stack

- **Next.js 16** (App Router) + React 19 + TypeScript + Tailwind 4
- **Gemini** (`@google/generative-ai`) for entity extraction, chat, and consolidation
- **`@xenova/transformers`** for local embeddings (no external embedding API/cost)
- **`better-sqlite3`** for the search index; **`gray-matter`** for page frontmatter;
  **`mammoth`** for `.docx` parsing

## Running it locally

```bash
cd app
npm install
# .env.local (gitignored) needs:
#   GEMINI_API_KEY=your-key-here
npm run dev
```

The app expects `../Raw`, `../pages`, and `../data` to exist relative to `app/` — they're
already present in this repo.

## Notes on scope

This repo is **private** and contains real personal creative writing and references to
real people (see `pages/real-person--*.md`). It's meant to stay private — treat it
accordingly if you ever fork or restructure it.
