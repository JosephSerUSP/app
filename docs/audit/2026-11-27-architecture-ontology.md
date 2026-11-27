# SecondBrain audit: architecture and ontology (2026-11-27)

_doc: Read-only audit by Claude (Opus 5.5) at Jo's request. The repo was designed by a weaker model in July 2026. Numbers were measured on 2026-11-27 over 184 pages; the measurement script is `docs/audit/measure.py`. Nothing in `pages/` or `app/` was changed. Recommendations are proposals until Jo accepts them._

## Verdict

The **storage choice is right**: one Markdown page per entity, YAML frontmatter, files in git and a derived SQLite index. Keep it.

What is weak is everything that gives the files meaning:
- the index can't be rebuilt from the files;
- the vocabularies are free text;
- identity rests on titles;
- "project" is overloaded;
- the one model that judges canon is the same one that writes it (Gemini, inside the app).

Fix the ontology first, then make the app a viewer over the files instead of their only writer.

## Architecture

| # | Finding | Evidence | Severity |
|---|---|---|---|
| A1 | **No pages → index rebuild.** The app indexes a page only when *it* writes the page (ingest, merge, focused chat). Nothing reads `pages/` back in. Any edit made outside the app (Jo, lore-reconcile, the ChatGPT run) is invisible to search, chat and links until the app rewrites that page. "Pages are the source of truth" is false in practice. | `listPageFiles` is used only by `resetWiki` | **High** |
| A2 | **Links point at titles, the index at ids.** Frontmatter `links[].target` is a title string, while `links` in SQLite holds ids. Renaming a page or adding an alias silently breaks or retargets links. 4 of 217 targets resolve to nothing today, and 19 names resolve to more than one page. | `pages.ts` type; `db.ts` links table | High |
| A3 | **One LLM does extraction, deduplication, merging, consistency and writing**, all in one 1,055-line `llm.ts` plus a 782-line `ingest.ts`, with no stored claims in between. Its output can't be audited, and reruns are not reproducible. That is why every page sits at `confidence: 60`. | 179/184 pages at 60 | High |
| A4 | **Filenames are not stable ids.** They are made from type and title, so retyping or renaming changes the filename, and asset links (Catalog J13) key on filenames. 10 files already don't match their own title slug. | `pageFilePath`; fname mismatch list | Med |
| A5 | **`resetWiki` archives every page and clears the index.** It is guarded, but one click undoes all curation. Since July, curation (citations, Jo's answers) is worth more than the extraction. | `ingest.ts:753` | Med |
| A6 | **Sources are bare filenames.** They have no path, location or quote, so a claim can't be checked. `Capture - …` files mix chat answers into `Raw/` as if they were Jo's writing. | `sources` top values | Med |
| A7 | **Schema lives in TypeScript only.** There is no validator outside the app, so other agents can't check a page before committing it. | — | Med |
| A8 | Minor: the app hard-codes `../pages`, `../Raw` and `../data` relative to `cwd`; DB migrations are ad-hoc `ALTER`s; there are no tests. | `db.ts`, `pages.ts` | Low |

## Ontology

| # | Finding | Evidence |
|---|---|---|
| O1 | **"Project" is overloaded and uncontrolled.** There are 28 free-text values, with spelling variants: Resonate ×4 (`~`, `∼`, spacing), Provolone vs Provolone Series vs Provolone 3. It mixes games, a diary, "Love", and inspirations (Chrono Cross, Last Scenario have project pages). | project counts |
| O2 | **Real people and characters share names and namespaces.** Jo appears as 4 pages (`character--jo`, `character--josephseraph`, `real-person--jo`, `real-person--josephseraph`). Marco, Flavio and Wilson/Will each have a character and a real-person page. The "self-insert" and "inspired by" relations between them aren't modelled, so the model merged or split them by guesswork. | alias collisions |
| O3 | **Role words used as aliases.** "the protagonist", "the player", "the vessel" and "protagonist" are aliases on 2–3 pages each, and `character--protagonist` and `character--the-protagonist` both exist. A role in one project is not a name. | alias collisions |
| O4 | **The relation vocabulary has exploded.** There are 104 relation types for 217 links, with near-duplicates such as FRIEND/FRIEND_OF, MOTHER/MOTHER_OF, PARTNER/PARTNER_OF and FEATURES/FEATURES_CHARACTER/FEATURED_IN. Inverses are not defined, and 66 links are one-directional. | relation counts |
| O5 | **Tags carry no signal.** There are 500 distinct tags and 382 are used once (`sacred-selfhood`, `central-narrative-node`). `status`, `confidence` and mostly `canonicity` are constant, so the fields exist but say nothing. | tag, status, confidence counts |
| O6 | **Canon has no context.** `canonicity` is one value per page (own-work / inspiration / reference). There's no way to say "true in Provolone 3, different in Strangely You", which is the rule Jo set. Character pages do get one section per project from ingest, but the facts themselves aren't scoped. | `canonicity` |
| O7 | **Type set gaps.** There's no faction/organisation, item/artifact, event, or idea (an unattached concept from the ideas folder). These end up in `other`, `mechanic` or `theme`, and the Empire and Resistance from the Knife note have nowhere to go. The `design-philosophy` (3 pages) and `theme` types overlap. | types |
| O8 | **There is no time axis.** Chronology (in-world and the order Jo wrote things) is a stated open question, but no field holds either. | — |

## Proposed target model

Each item is a change to adopt only if Jo agrees with it.

1. **Identity.** Make the `id` (UUID) the reference. `links[].target` becomes an id, or a stable `slug` that is never regenerated. The filename stays as it is today and stops tracking the title. Renames add an alias and keep the file.
2. **Projects become entities.** Add `projects: [slug]` pointing at `project--*` pages, with a project `kind`: game, series, story, diary, inspiration. Variants become aliases. Inspirations (Chrono Cross, SaGa, Dawn of the Dead) move to a `work` (external work) type with `INSPIRED_BY` links. This fixes O1 and most of O6.
3. **Context-scoped facts.** Keep the prose, and add a `## Per-project canon` section with one subsection per project. A lint rule checks that each project heading is a known project. The cheap version of this is already in the lore-reconcile skill. Later it could become structured `facts: [{attr, value, project, source, quote, status: canon|superseded}]` if Jo wants query power.
4. **People vs personas.** Use `real-person` only for real people, keep it private, and give it no prose beyond what Jo writes. Characters based on a real person get a `BASED_ON → real-person` link. Jo's own self-inserts (Seraphine, Jo, JosephSeraph, Victor…) are separate characters linked `FACET_OF` to one persona page. That's a **question for Jo**: which of the four Jo pages are the same person?
5. **Controlled relations.** About 15 relations, each with a defined inverse, and the inverse stored or derived automatically: PARENT_OF/CHILD_OF, PARTNER_OF, SIBLING_OF, FRIEND_OF, ENEMY_OF, MEMBER_OF/HAS_MEMBER, LOCATED_IN/CONTAINS, APPEARS_IN/FEATURES, BASED_ON, INSPIRED_BY, FACET_OF, ALIAS_OF (for merges), RELATED_TO (fallback with a note). Map all 104 current values onto these.
6. **Types.** character, real-person, location, faction, item, event, mechanic, theme (absorbs design-philosophy), project, work (external), idea.
7. **Roles are per project**, not names. "protagonist" is a role in a project, so it moves out of aliases.
8. **Drop or derive the dead fields.** `confidence` becomes derived (for example, the share of claims with a citation). `status` becomes "has open question in questions-for-jo". Tags are cut to a short list of about 30, or dropped.
9. **Sources become citations**, of the form `path#locator` plus a quote of 25 words or fewer, as lore-reconcile already writes.

## Proposed architecture

```
sources (Raw/, ideas, bibles, game docs)
   │  lore/queue.py  (what to read; change detection)
   ▼
lore/claims/*.jsonl      ← extraction (cheap model), auditable, re-runnable
   │  reconcile (strong model + rules: authority, newest wins, per-project canon)
   ▼
pages/*.md               ← source of truth, validated by lore/lint.py
   │  lore/index.py (NEW: full rebuild from pages, deterministic, no LLM)
   ▼
data/index.sqlite        ← derived only; app reads it; safe to delete
   ▼
app/ (viewer + chat + review UI)
```

**Steps, in order (each one a single commit, each checked by a script):**
1. `lore/lint.py`: validate frontmatter against the schema, check that link targets resolve, flag alias collisions and filename/title drift. This is read-only and gives ChatGPT and other agents a gate before committing. *(S)*
2. **Pages → index rebuild** (fixes A1). It's a node script in `app/` that reuses `db.ts`, or Python writing the same tables. Run it on app start or on demand. *(M)*
3. Jo answers the identity questions (O2, O3, the Jo pages), then the merges are applied. *(Jo + S)*
4. Normalise projects and relations with a mapping table (O1, O4), applied by a script whose diff can be reviewed. *(M)*
5. Retire the in-app Gemini ingest, or move it behind claims: the app proposes claims, it doesn't write pages. Turn Reset into "re-index" only. *(M)*
6. Embeddings and chat stay as they are. They are fine once the index is derived from pages.

## Questions for Jo
- Should SecondBrain's app stay the editing UI, or become a read-only viewer while agents edit files? (I recommend the viewer.)
- Are `character--jo`, `character--josephseraph`, `real-person--jo`, `real-person--josephseraph` one person, two, or a persona plus characters?
- Inspirations (Chrono Cross, Last Scenario, SaGa) as `work` pages: keep them in the wiki or drop them?
- Is a structured `facts:` list worth it, or is prose with per-project sections enough?

## Decisions (Jo, 2026-11-27): all four recommendations applied

- **The app is a read-only viewer**: `app/src/lib/readonly.ts`.
- **The Jo pages**: `Raw/PROJECT - Records in Blue.txt` shows "JO" answering the translator with the Innkeeper/Waitress/Cook concepts, so it is Jo. Three pages are merged into `real-person--josephseraph`. Victor and Seraphine are `FACET_OF` it, and `character--jo` stays fictional.
- **Inspirations**: Chrono Cross, Last Scenario, Sunset over Imdahl, Diablo, Parasite Eve and Silent Hill 2 are now type `work`.
- **Prose plus per-project canon**: the claims files are the structured record.

Lint after these changes: 0 errors, 55 warnings (it was 75 at commit d31c1d1; this count no longer includes filename drift, which is now expected).
