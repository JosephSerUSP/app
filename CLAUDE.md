# SecondBrain

SecondBrain is the private wiki for Jo’s game writing and creative research. It keeps source notes, structured pages and a derived search index.

- [Raw](Raw/) holds original lore, scripts and design notes. AI-reorganized copies can help locate passages. Cite Jo’s original writing when making a claim.
- [pages](pages/) holds the editable wiki. Preserve page IDs, filenames, source citations and changelogs. [The Hichaukitoden source index](pages/project--hichaukitoden.md) is a scoped example whose wider canon remains open.
- [app](app/) contains the Next.js UI and the [page parser](app/src/lib/pages.ts). [data](data/) holds the derived SQLite index. [README.md](README.md) covers the app, dependencies and privacy boundaries.

## Run and verify

From `app/`, use `npm run dev` (webpack; **don't** use Turbopack's `npm run dev:turbo`) to open the wiki and `npm run build` to verify app changes. `npm run lint` is at 0 errors (1 known warning, 2026-12-04): keep it there, use `errMsg(err)` from `app/src/lib/errmsg.ts` in `catch` blocks instead of `any`. Install dependencies as described in the README if needed. For page edits, parse the YAML with the app’s gray-matter dependency and check citations against the named sources. Remote viewing (July 2026 experiment): `next.config.ts` allows `*.lhr.life`/`*.loca.lt` dev origins so `npm run dev -- -p 3001` can be reached through an `ssh -R 80:localhost:3001 nokey@localhost.run` tunnel. `app/stop_tunnel.ps1` / `app/tunnel_ttl.sh` kill the tunnel and server after 24 h. The tunnel URL is public and unauthenticated, and the wiki is private, so open one only when Jo asks. The Gemini pipeline (`app/src/lib/llm.ts`, gemini-3.1/2.5-flash-lite) that built the wiki in July 2026 is retired: agents of any tier edit pages directly (see the lore-reconcile skill). Only read-only wiki chat still calls Gemini.

**Dev-server incident (2026-11-28):** under Turbopack, `next dev` spawned more than 2,300 `node .next/dev/build/<hash>.js` PostCSS worker processes (66 GB of commit) and force-froze Windows twice. The worker came from a stale July `.next` cache. Fix: `.next` was deleted and `dev` now runs `next dev --webpack`, which peaked at 9 node processes under a watchdog test. If Turbopack is ever retried, delete `.next` first and watch the `node.exe` count.

## Lore queue (lore/)

`lore/queue.py` tracks every source about the lore (Raw/, the ideas folder `G:/Meu Drive/DOCUMENTS/idea`, Drive-root bibles, RPG Maker idea folders, game repo docs, Hichaukitoden). Its roots are in `lore/roots.json`. The `lore-reconcile` skill (`C:/Users/josep/.codex/skills/lore-reconcile/SKILL.md`) runs the harvest-then-reconcile loop. Claims go to `lore/claims/`, and open questions to `lore/questions-for-jo.md`. Verify with `python -X utf8 -B lore/queue.py stats`. Game tools: `lore/triage_games.py` (ownership evidence), `lore/extract_game.py` (MZ/MV JSON, 2000/2003 via lcf2xml, VX/Ace/XP via `lore/rmarshal.py`) and `lore/coverage.py` (uncited dialog scenes).

**After editing pages:** run `python -X utf8 -B lore/lint.py` (it must report 0 errors; warnings are known ontology debt), then `cd app; npm run reindex`. That rebuilds `data/index.sqlite` from `pages/` without an LLM (`--no-embed` skips embeddings) and is idempotent. The app's search, chat and links only see edits made outside the app after a reindex. The app also exposes it as `POST /api/wiki/reindex`.

## Decisions and next work

- Canon (Jo, 2026-11-27): there is one universe, scoped by project. Facts that conflict across projects are each canon in their own project (page section `## Per-project canon`). Within a project, Jo's own writing beats project docs, which beat derived text. At equal authority the newest source wins by default, and the loser stays as "superseded" with a line in `lore/questions-for-jo.md`.
- App is a read-only viewer (Jo, 2026-11-27): `app/src/lib/readonly.ts` blocks page writes, ingest, reclassify, merge, capture, reset, the continuity scan and interview edit planning. It still browses, searches, chats, runs the continuity scan and records interview answers for an agent to apply. `SECONDBRAIN_ALLOW_APP_WRITES=1` overrides this for a deliberate one-off. Check with `npx tsx scripts/check-readonly.ts`.
- Identity (Jo, 2026-11-27): Jo is the author page `real-person--josephseraph` (the merged `character--josephseraph` and `real-person--jo`). Self-insert personas (Seraphine, Victor) link `FACET_OF` to it and do not take Jo's names as aliases. `character--jo` (Please Don't Cry) is a fictional character. Filenames are stable ids: merges and renames are logged in `lore/renames.md`.
- External works (Jo, 2026-11-27): inspirations are type `work` (canonicity `inspiration`), not projects. Don't create character or location pages for other people's works unless Jo's writing discusses them at length; the existing Rinoa, Sephiroth, Yuna and Tristram pages are kept for now.
- For design facts that changed, describe the live design first. Keep each earlier version under **Design history**, with the date and source.
- Facts stay prose with `## Per-project canon` sections; the structured record is `lore/claims/*.jsonl`. Promote individual attributes into frontmatter only if Jo wants to query them.
- The [corrected lore audit](docs/wiki-audit/RECONCILE-RESULT.md) records the expanded source inventory, dialogue coverage and full local index rebuild. The older [architecture audit](docs/audit/2026-11-27-architecture-ontology.md) describes the prior indexing and ontology debt.
- Images (2026-11-28): the plan is `docs/goals/2026-11-28-wiki-images.md`. Build phases (serving, map renderer, capture) go to a strong model, and run phases (catalog art, renders, titles, shots) to Haiku. Images are kept out of git (`media/`, plus `lore/media.jsonl` as the manifest).
- Next: apply new answers in [jo-answers.md](lore/jo-answers.md), then scan the queue for changes. [PROGRESS.md](lore/PROGRESS.md) records the latest verified state.

**Refer to Jo by name, not by pronoun.** Jo hasn't stated pronouns, so pages and docs say "Jo" or "Jo's" and never he/she. Seraphine is described in the sources as a gender-reaffirmed self-insert, so a guess here can easily be wrong.

The wiki is private. Canon and chronology questions stay open until Jo resolves them. Catalog decision J13 keeps asset links in `G:/Meu Drive/Catalog/assets/canon/links/`, keyed by wiki filename. Keep those filenames stable and record merge renames. The [wiki rebuild brief](docs/goals/2026-11-19-sol-wiki-rebuild.md) describes the citation audit, duplicate review and owner questions.
