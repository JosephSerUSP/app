# Goal brief: reconcile every lore source into SecondBrain (indefinite, resumable)

_doc: Paste-ready prompt for a long ChatGPT/Codex run (Goal mode), written 2026-11-27 by Claude for Jo. The run resumes after every quota reset until the queue is empty. All state lives in the repo, so any model or session can continue it. Jo keeps acceptance._

---

You are maintaining **SecondBrain**, Jo's private lore wiki at `V:/Projects/tools/SecondBrain`. Your goal is to work through **every** lore source Jo has (writing, ideas, bibles, and the games themselves: database, dialog, comments, cutscenes) and reconcile it into the wiki. Then keep going, session after session, until the queue is empty. Assume your quota will run out mid-task. Everything you need to resume is in the repo, so work in small, committed steps and never hold state only in the chat.

## Start of every session (including after a quota reset)
1. Read `CLAUDE.md` (repo root) and `C:/Users/josep/.codex/skills/lore-reconcile/SKILL.md`. Follow them; they override this brief where they are more specific.
2. Read `lore/jo-answers.md` and apply any unchecked answer before other work. Then read `lore/PROGRESS.md` (create it on first run). It holds your running notes: the current phase, the last source done, what's half-done, and your own lessons.
3. `git status`: commit or finish anything a previous session left half-done before taking new work.
4. `python -X utf8 -B lore/queue.py scan`, then `python -X utf8 -B lore/queue.py stats`.

## The loop
Repeat until no row is `pending`:
1. `python -X utf8 -B lore/queue.py next 5`. Order: authority 1 first (Jo's own writing and Jo's games), smallest first. You may filter with `--root` or `--project`.
2. **Harvest**, then **reconcile**, exactly as the skill says. Write claims to `lore/claims/<id>.jsonl` with a quote of 25 words or fewer and a precise locator. Merge into `pages/*.md` as files, then set the status.
3. After every source or two: `python -X utf8 -B lore/lint.py` (must be **0 errors**), `cd app && npm run reindex`. Commit pages, claims, queue and PROGRESS.md together. The commit message names the sources.
4. Update `lore/PROGRESS.md` before you run low on quota, not after.

## Games (`root: games`, `ext: game`): triage first, then extract
There are about 180 game projects. Some are **not Jo's**: third-party games Jo only edited, RTP samples, templates, tutorials and engine/battle-system tests. **Jo also makes fan games, Final Fantasy ones included, and those are Jo's own work.** A familiar franchise name is never evidence on its own.
1. **Triage pass (do it once, before any game extraction):** `python -X utf8 -B lore/triage_games.py` writes `lore/games-triage.md`. For each game the table gives the title, actor names, how many match existing wiki names, map/dialog/comment counts and path flags. Classify every game:
   - **own**: Jo's original game, a Jo project, or a Jo fan game. Evidence: actor or title matches wiki names, a known project name (Provolone, Records in Blue/White, Please Don't Cry, Love, Diary, Timeless City, Princess The King, Project ROSE, Heaven's Door, Ruins of Provolone, MAGE, Hichaukitoden, MEMORIA, Strangely You…), or original dialog. Keep it `pending`.
   - **clearly not lore**: skip only with clear evidence. Examples: an unmodified sample or template (folder or title says so, and there's no original dialog), or a pure engine/battle test with essentially no dialog. Set `skipped --note "no lore: <evidence>"`. Record any named Jo battle system in PROGRESS.md.
   - **clearly someone else's game**: only when the evidence says so explicitly (an author credit that isn't Jo, a known released third-party game). "JO VERSION" means Jo edited it: keep it pending and harvest only Jo's additions.
   - **uncertain, including any fan game or third-party candidate that isn't clear-cut**: do **not** skip it, and do **not** read it in full. Set `blocked --note "awaiting Jo: <evidence>"`, add one line to `lore/questions-for-jo.md`, and move on. Jo gives the green light; the decision is Jo's, not yours.
   Record the classification in `lore/games-triage.md` (add a `class` column) and commit.
2. **Extraction:** `python -X utf8 -B lore/extract_game.py "<game path>"` writes `lore/cache/games/<name>.txt` (gitignored). It contains the database (actor names, nicknames, profiles, notes, classes, skills, items, enemies, states), map names and **every** text command in maps, common events and troops, each with a locator such as `[Map012 "Inn" ev5 Name p0]`. Cite as `<game>/data/Map012.json#ev5`.
   - **Comments (`[comment]`) are lore too.** Jo often writes lore, plans and character notes in comment commands. Ignore only purely technical comments (frame timings, plugin parameters).
   - **Cutscenes are often undocumented anywhere else.** Read a map's dialog in event order as a scene. Record who is present, what happens and what is revealed as claims (attribute `scene`), with the map and event locator. Undocumented cutscenes are high-value: they are often the only source for a plot point.
   - **Shipped game text is Jo's own writing (authority 1)** and is canon *for that game's project*. If it conflicts with a bible, both are kept per project (`## Per-project canon`). Within the same project, the newest source wins and the older fact is kept as "superseded" with a question line.
   - Large games: harvest map by map; you may split one game across sessions. Record progress in PROGRESS.md ("Provolone 2: maps 1–40 done").
3. **RPG Maker 2000/2003** (`engine: rm2003`, binary `RPG_RT.ldb`/`.lmu`): the extractor uses EasyRPG `lcf2xml`, installed from MSYS2 at `C:/msys64/ucrt64/bin/lcf2xml.exe` (2026-11-27). It dumps the same database, dialog, choices and comments with locators. In triage, 2003 rows show map counts only. Judge them by title, folder and map count, and if still unsure, extract and look at the first ~100 lines before committing to a full read.

## Other sources
- `.gdoc` (the Drive-root bibles and chronologies): read with the Google Drive connector; the doc id is inside the `.gdoc` JSON. If you can't, set them blocked.
- `.docx`: convert with pandoc or mammoth into `lore/cache/` (gitignored).
- `external:` rows (Notion pages): read with the Notion connector.
- New places you discover: add them to `lore/roots.json` and to `D:/Operations/StorageAudit/map-config.json` (the workspace map). Read `G:/Meu Drive/Catalog/MAP.md` before searching any disk.

## Corrections after the first audit (2026-11-27, Claude)
- **Run the reindex and commit `data/index.sqlite`.** The first 30 commits never did, so the app showed none of the new pages. After every page batch: `cd app && npm run reindex`, and include `data/index.sqlite` in the commit.
- **Write articles, not evidence logs.** Several new pages stack one section per source ("Provolone chronology evidence", "GDD evidence", "Additional chronology evidence"). That grows with every source and reads badly. Merge facts into topic sections instead (Description, Appearances by project, Personality, Abilities & Mechanics, Design Notes, `## Per-project canon`), with inline citations. Keep a source-by-source list only in `sources` and the changelog. When you next touch an affected page, fold its source sections into topics.
- New entity types (faction and others) are allowed. Tell Claude or Jo when you add one so the app gets a label.

## Correction 2 (2026-11-27, Claude, after reviewing commits through 3bf8020)
- **Stop making one page per game unit or monster from stat data.** Around 48 Hichaukitoden unit pages are mostly stat dumps (level, tier, raw item ids, "Role: None") with one line of flavor. Game data is lore only where it carries story: names, flavor and profile text, dialog, scenes, relationships, and evolution *as a story fact*.
  - For rosters (monsters, units, items), write **one roster page per project** (for example `mechanic--hichaukitoden-roster` or a `## Roster` section on the project page) with one line each: name → flavor sentence, plus evolutions.
  - Give an individual unit its own page only when several sources discuss it or it appears in dialog or scenes.
  - Fold the existing unit pages into the roster when you next pass: archive them, log the change in `lore/renames.md`, keep the citations. Stats and ids stay in the game data; the wiki doesn't repeat them.
- **Re-prioritize:** Jo's own games with dialog (`root: games`, own, pending) and Jo's writing (`secondbrain-raw`, `ideas`) come before more engine data (`hichaukitoden-native` maps, tilesets, atlases, fixtures). Use `queue.py next 5 --root games` / `--root secondbrain-raw`. Batch technical files (tilesets, atlases, geometry fixtures) and skip them quickly, with a one-word reason and no per-file commit.

## Correction 3 (2026-11-28, Claude, audit of the "queue complete" closeout)
- **The queue was not complete.** Game discovery only knew MZ/MV (`data/System.json`) and 2000/2003 (`RPG_RT.ldb`), so 55 projects were never queued. They include core Jo projects: **Records in Blue - Ace**, **Resonate 0.9.1.1**, VX **EMDE2**, VX Ace CRAZEGAME and Etrian Abyssey, plus Unity (Parasite Ribbon, Stillnight), Godot and RPG Architect projects. They are queued now (engines `vxace`, `vx`, `xp`, `other:*`).
- `lore/extract_game.py` now reads VX Ace/VX/XP through `lore/rmarshal.py` (no dependencies). `other:*` engines (Unity, Godot, RPG Architect) have no extractor: read their docs, dialog/text assets and scene files by hand, or set them blocked with what's needed.
- Triage the new rows first, with the same rules: fan games are Jo's, and uncertain means blocked and asked. Many Ace `_Dormant` folders are third-party script demos (Falcao, Luna Engine, XAS, Yanfly HUDs, MOG); skip those only with credit or template evidence.
- **Missed dialog in reconciled games.** A coverage check found dialog-heavy scenes with no claim: Provolone2k3 CE0007 "Will's Memo" (27 lines, a letter to Joseph), MEMORIA_Board Map032 "PALETTE" and CE101 "Esebel Recruitment", and gaymak Map025 "7F". Reopen those games for those scenes, and run the same check (`lore/coverage.py`) before closing any game.
- A result report saying "complete" must include a fresh `queue.py scan` *and* a check that every engine folder in `G:/Meu Drive/SeraphCircle - RPG Maker` (Ace, VX, XP, WolfRPG, GBStudio, Godot, Unity, SRPG95, RPGPaperMaker, RPGArchitect, TS, HTML, COLLABORATION) is represented in the queue.

## Hard rules
- Refer to Jo by name, never by a gendered pronoun (Jo hasn't stated pronouns). Lint for it before committing.
- Edit pages directly as files. The app is a read-only viewer: never run its Gemini ingest, and never send lore to any outside API or model.
- Never delete pages. Merges archive the old file in `pages/_archive/` and log it in `lore/renames.md`. Filenames are stable ids.
- Never edit sources (Jo's documents, game projects, other repos). They are read-only.
- `real-person--*` pages: citations and merges only. Their content never goes to Notion, Slack or anywhere outside the repo.
- Only Jo merges two entities that might be different people, decides canon in the same context, or classifies an unsure game. Those become one line each in `lore/questions-for-jo.md`.
- Commit often, with the attribution your environment requires. Don't push or open PRs unless Jo asks.
- Don't re-harvest a source whose hash hasn't changed. The queue tracks this.

## Done
The run is finished when `queue.py stats` shows no `pending` rows and every `blocked` row has a note saying what unblocks it. Then:
- write `docs/wiki-audit/RECONCILE-RESULT.md`: sources by status, pages created and updated, merges, lint before/after, and the open questions;
- update the Notion Agent Hub row "Lore & characters" (Current state, Waiting on Jo) if you have Notion access;
- tell Jo, and keep a short `questions-for-jo.md` for Jo to answer in one sitting.

Until then, after each quota reset, start again at "Start of every session".
