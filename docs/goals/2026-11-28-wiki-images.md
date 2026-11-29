# Goal brief: images for the SecondBrain wiki

_doc: Written 2026-11-28 by Claude (Opus 5.5) for Jo. Splits the image work into **build** tasks for a strong model (Sonnet/Opus/Codex: done once) and **run** tasks that Haiku 5.5 (or any cheap tier) can work through from a queue. Every run task has a scriptable acceptance check. Jo keeps acceptance. Read the repo `CLAUDE.md` first. Status of each phase is tracked in the table at the end._

## Goal
Every page that depicts something visual shows it:
- characters: faces, battlers, portraits, sprites;
- locations: a render of the map;
- projects: title screen plus a few representative views;
- key scenes the wiki cites: a real in-game screenshot.

Every image is traceable to its source file or capture command.

## Decisions (made here; Jo may overturn)
- **No binaries in git.** Images live in `V:/Projects/tools/SecondBrain/media/` (gitignored; V: is covered by the nightly restic backup). Existing art is **referenced in place** from its source (game folders, the asset catalog), never copied, unless a crop or render is needed.
- **One manifest:** `lore/media.jsonl` (committed). One row per image:
  - `id`: sha1 of the path, first 10 characters;
  - `page`: the wiki filename, for example `character--seraphine`;
  - `kind`: `art` | `map-render` | `title` | `ui` | `screenshot`;
  - `src`: absolute source path, or the `media/...` path;
  - `origin`: the catalog link file, a render command, or a capture command;
  - `caption`, plus `project` and `status` (`linked` | `rejected` | `needs-review`).
- **Page format:** the page schema doesn't change. Images go in a `## Gallery` section at the end of the page (and the first image may also sit under the lead). Each line looks like `![caption](/api/media/<id>)`, followed by `*source: <short path>*`. Only images listed in the manifest may appear.
- **Privacy:** no `real-person--*` page gets images. No photos of real people. Nothing goes to any outside service.
- **Ownership:** third-party art (RTP, plugins, other people's games, Ocean's and Craze's work) can illustrate *their* entry only, with the credit in the caption. It never illustrates Jo's characters as if it were Jo's.

## Phase 0 (BUILD, strong model): serving and checking
1. `app/src/app/api/media/[id]/route.ts`: look up `id` in `lore/media.jsonl`, and serve the file **only** if its `src` sits under an allowed root:
   - `media/`;
   - `G:/Meu Drive/SeraphCircle - RPG Maker`;
   - `G:/Meu Drive/Catalog`;
   - `V:/Projects/games`, `V:/Projects/testbeds`, `V:/Projects/assets`;
   - `D:/Antigravity`.

   Anything else, including `..` path tricks, gets a 404. Use the right content type, and convert BMP and XYZ (RM2k3) to PNG on the fly or at render time.
2. `lore/media.py add|check|stats`:
   - `check` verifies every manifest row's `src` exists, the referenced `page` exists, and every `/api/media/<id>` on a page is in the manifest with status `linked`;
   - it also checks that no `real-person--*` page has images and no binary is staged in git.

   Exit 1 on any failure.
3. The app renders `## Gallery` as a grid (optional; plain Markdown images are acceptable). The app stays read-only.

**Acceptance:** `python -X utf8 -B lore/media.py check` passes on an empty manifest and on one hand-added row; `npm run build` passes; one image shows on Seraphine's page in the running app; a request for a path outside the allowed roots returns 404.

## Phase 1 (RUN, Haiku): link existing catalog art
- **Input:** the J13 canon links in `G:/Meu Drive/Catalog/assets/canon/links/*.json` (nine batches today; each link has `asset.path`, `depicts` (page filenames), `works` and an `evidence` line written by a reviewer who looked at the image).
- **Per link:** if every `depicts` page exists, add a manifest row (`kind: art`, caption from `portrayal` and the evidence, shortened to 15 words or fewer) and a gallery line on that page. If a page is missing, log it in `lore/media-missing.md`; don't create pages. Pick at most **6 images per page**, preferring faces and portraits, then battlers, then charsets. Put the rest in the manifest as `status: needs-review`, not on the page.
- Also use `catalog.py find <name>` and `candidates` to propose art for characters with no J13 link. Those are **proposals only** (`needs-review`). A name match is never enough to link.
- **Acceptance:** `media.py check` passes; every linked row's `depicts` matches its page; there are no more than 6 gallery images per page; reindex runs; it is committed per batch file.

## Phase 2 (BUILD, strong model): map renderer
`lore/render_map.py <game> <map id> [--out media/maps/...]` writes a PNG of the map's tile layers, with events drawn as their first-page graphic if one is set:
- **MZ/MV:** `data/MapNNN.json` + `Tilesets.json` + `img/tilesets/`, including A1–A5 autotiles, the shadow layer and region-free output;
- **RM2000/2003:** via `lcf2xml` output + `ChipSet/` (lower and upper layers, autotiles, animated tiles shown at frame 0);
- **VX/Ace (and XP if feasible):** via `lore/rmarshal.py` + `Graphics/Tilesets/`.

Missing RTP graphics resolve through the installed RTP; if one can't be found, draw a magenta placeholder and log it. The output is deterministic: the same input gives byte-identical PNGs.

**Acceptance:** golden renders for 3 maps per engine, compared by eye against an in-editor screenshot by the builder and Jo (store the comparisons in `docs/media-proof/`), plus a test that re-renders them byte-identical.

## Phase 3 (RUN, Haiku): render every location
- **Queue:** `queue.py` rows of kind `media-map`, one per map in each game that is `reconciled` and owned by Jo. Skip maps named like tests or fixtures (the brief's skip list), and maps already dismissed as fixtures in the lore queue.
- **Per map:** render it, add the manifest row, and attach it to the matching `location--*` page. Match the map name to the page title or aliases, plus the project. If no page matches, attach it to the project page's gallery under "Maps"; don't create location pages. Large games get a project "Maps" gallery of at most 12 representative maps (the ones with the most dialog lines in the extract); the rest stay in the manifest only.
- **Acceptance:** `media.py check`; every `media-map` row is done or skipped with a reason; no location page has more than 4 map renders; it is committed per game.

## Phase 4 (RUN, Haiku): title screens and presentation
For each reconciled own game, the files in `Title/` (2k3), `img/titles1/` (MZ/MV) and `Graphics/Titles*/` (VX/Ace) that are **not** RTP defaults (compare by hash with the installed RTP) become the project page's lead image. Also gather non-RTP `System/` and `Picture/` art as `kind: ui` on the project gallery (at most 6). This covers the custom presentation in projects like *thing* (the early Records in Blue draft).

**Acceptance:** `media.py check`; no RTP-default hash is ever linked; every project page with a non-RTP title image shows it.

## Phase 5 (BUILD, strong model): screenshot capture
`lore/capture.py <game> --map N --x X --y Y [--event E --page P] --out media/shots/...` starts the game at a map position, optionally runs an event page, waits for the message window, and saves a PNG.
- **MZ/MV:** serve the game folder locally and drive it in a headless browser (Playwright). Inject a boot script that skips the title, transfers the player and calls the event.
- **2000/2003:** EasyRPG Player (it needs Jo's OK to download) with its test-play arguments for map and position, plus a window capture.
- **VX/Ace:** `Game.exe` test mode with an injected script, or skip it and fall back to the Phase 2 map render.

**Acceptance:** working captures of 3 known scenes per supported engine (Will's Memo in Provolone, the SILENCIO intro and one MZ cutscene), reproducible from the stored command.

## Phase 6 (RUN, Haiku): key-scene screenshots
- **Queue:** one `media-shot` row per scene that the wiki already cites with a `scene` claim and a map or event locator (from `lore/claims/*.jsonl`). Cap it at **5 per project**, choosing the scenes that the most pages link to.
- **Per row:** run `capture.py` with the locator, check the image isn't blank or just a title screen (`media.py` heuristics: non-uniform pixels, a message window present), and attach it to the scene's main page.
- **Acceptance:** `media.py check`; every shot row is done or skipped with a reason; at most 5 shots per project.

## Rules for any model running this
- Work from the queue. One game or one catalog batch per commit. Update `lore/PROGRESS.md`.
- Never edit source games, the catalog or authored masters. Read only. Renders and captures go to `media/` only.
- Don't invent captions. A caption comes from catalog evidence, the map name, or a claim's text. If unsure, set `needs-review` rather than guessing.
- Questions for Jo go to `lore/questions-for-jo.md` with the full path and evidence, as for lore.
- Stop and ask before downloading anything (EasyRPG Player, Playwright browsers) or installing packages.

## Status
| Phase | Kind | Owner | State |
|---|---|---|---|
| 0 Serving and checks | build | strong model | **done 2026-11-28**: `lore/media.py`, `app/src/app/api/media/[id]/route.ts`, Seraphine seed row. The route was tested: 200 for a manifest id, 404 for unknown, malformed and outside-root ids. The Gallery hadn't yet been seen rendered in the page view. |
| 1 Catalog art | run | Haiku | **partly done 2026-11-29**: Seraphine gallery has 6 linked images (5 new) and 13 needs-review rows; the other J13 batches point at pages that don't exist yet (logged in `lore/media-missing.md`), and the g3-b1 links are Drive URLs only. Seen rendering in the running app. Batch commits were combined (g2-b1 + seraphine-sources in one commit). `candidates` proposals not run. |
| 2 Map renderer | build | strong model | not started |
| 3 Render locations | run | Haiku | waiting on 2 |
| 4 Titles and UI | run | Haiku | **title part done 2026-11-29**: `lore/media_titles.py`; 13 project pages have a lead title, checked against the Steam RPG Maker RTP folders. 8 candidates are needs-review (third-party Luna/VX Ace titles, joint works, MZ `Town.png` which is identical in two games, overrides of RTP names). UI art (`System/`, `Picture/`) not done. |
| 5 Capture tool | build | strong model | not started |
| 6 Key-scene shots | run | Haiku | waiting on 5 |
