# SecondBrain

SecondBrain is the private wiki for Jo’s game writing and creative research. It keeps source notes, structured pages and a derived search index.

- [Raw](Raw/) holds original lore, scripts and design notes. AI-reorganized copies can help locate passages. Cite Jo’s original writing when making a claim.
- [pages](pages/) holds the editable wiki. Preserve page IDs, filenames, source citations and changelogs. [The Hichaukitoden source index](pages/project--hichaukitoden.md) is a scoped example whose wider canon remains open.
- [app](app/) contains the Next.js UI and the [page parser](app/src/lib/pages.ts). [data](data/) holds the derived SQLite index. [README.md](README.md) covers the app, dependencies and privacy boundaries.

## Run and verify

From `app/`, use `npm run dev` to open the wiki and `npm run build` to verify app changes. Install dependencies as described in the README if needed. For page edits, parse the YAML with the app’s gray-matter dependency and check citations against the named sources. Gemini ingestion is a separate workflow that sends source material to a configured service.

## Decisions and next work

The wiki is private. Canon and chronology questions stay open until Jo resolves them. Catalog decision J13 keeps asset links in `G:/Meu Drive/Catalog/assets/canon/links/`, keyed by wiki filename. Keep those filenames stable and record merge renames. The [wiki rebuild brief](docs/goals/2026-11-19-sol-wiki-rebuild.md) describes the citation audit, duplicate review and owner questions.
