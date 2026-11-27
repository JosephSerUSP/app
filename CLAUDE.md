# SecondBrain

SecondBrain is the private wiki for Jo’s game writing and creative research. It keeps source notes, structured pages and a derived search index.

- [Raw](Raw/) holds original lore, scripts and design notes. AI-reorganized copies can help locate passages. Cite Jo’s original writing when making a claim.
- [pages](pages/) holds the editable wiki. Preserve page IDs, filenames, source citations and changelogs. [The Hichaukitoden source index](pages/project--hichaukitoden.md) is a scoped example whose wider canon remains open.
- [app](app/) contains the Next.js UI and the [page parser](app/src/lib/pages.ts). [data](data/) holds the derived SQLite index. [README.md](README.md) covers the app, dependencies and privacy boundaries.

## Run and verify

From `app/`, use `npm run dev` to open the wiki and `npm run build` to verify app changes. Install dependencies as described in the README if needed. For page edits, parse the YAML with the app’s gray-matter dependency and check citations against the named sources. Remote viewing (July 2026 experiment): `next.config.ts` allows `*.lhr.life`/`*.loca.lt` dev origins so `npm run dev -- -p 3001` can be reached through an `ssh -R 80:localhost:3001 nokey@localhost.run` tunnel. `app/stop_tunnel.ps1` / `app/tunnel_ttl.sh` kill the tunnel and server after 24 h. The tunnel URL is public and unauthenticated, and the wiki is private, so open one only when Jo asks. Gemini ingestion is a separate workflow that sends source material to a configured service.

## Lore queue (lore/)

`lore/queue.py` tracks every source about the lore (Raw/, the ideas folder `G:/Meu Drive/DOCUMENTS/idea`, Drive-root bibles, RPG Maker idea folders, game repo docs, Hichaukitoden). Its roots are in `lore/roots.json`. The `lore-reconcile` skill (`C:/Users/josep/.codex/skills/lore-reconcile/SKILL.md`) runs the harvest-then-reconcile loop. Claims go to `lore/claims/`, and open questions to `lore/questions-for-jo.md`. Verify with `python -X utf8 -B lore/queue.py stats`.

**After editing pages:** run `python -X utf8 -B lore/lint.py` (it must report 0 errors; warnings are known ontology debt), then `cd app; npm run reindex`. That rebuilds `data/index.sqlite` from `pages/` without an LLM (`--no-embed` skips embeddings) and is idempotent. The app's search, chat and links only see edits made outside the app after a reindex. The app also exposes it as `POST /api/wiki/reindex`.

## Decisions and next work

- Canon (Jo, 2026-11-27): there is one universe, scoped by project. Facts that conflict across projects are each canon in their own project (page section `## Per-project canon`). Within a project, Jo's own writing beats project docs, which beat derived text. At equal authority the newest source wins by default, and the loser stays as "superseded" with a line in `lore/questions-for-jo.md`.
- Audit 2026-11-27 (`docs/audit/2026-11-27-architecture-ontology.md`): the index is never rebuilt from pages, links key on titles, and the project and relation vocabularies are uncontrolled. Its proposed steps (lint, pages→index rebuild, normalisation) wait on Jo's answers there.
- Next: work through the queue (`queue.py next`) with lore-reconcile, starting with the Drive-root bibles, which need the Google Drive connector.

The wiki is private. Canon and chronology questions stay open until Jo resolves them. Catalog decision J13 keeps asset links in `G:/Meu Drive/Catalog/assets/canon/links/`, keyed by wiki filename. Keep those filenames stable and record merge renames. The [wiki rebuild brief](docs/goals/2026-11-19-sol-wiki-rebuild.md) describes the citation audit, duplicate review and owner questions.
