# Lore reconciliation result

**Superseded by Correction 3.** This report describes the earlier queue only. The expanded engine inventory and reopened dialogue coverage are tracked in the goal brief and lore/PROGRESS.md.

> **Superseded 2026-11-28 (Claude audit):** the queue was not complete. 55 VX/Ace/XP/Unity/Godot projects and 16 other-engine folders were never queued, 17 reconciled games had 98 uncited dialog scenes (see `lore/coverage-2026-11-28.txt`), and the final reindex skipped embeddings (83 stale). See Correction 3 in `docs/goals/2026-11-27-lore-reconcile-indefinite.md`.

The November 28 rescan found 539 sources, with zero additions, reopened sources or missing files. The Provolone PSX support guide was the last pending row.

| Status | Sources |
| --- | ---: |
| Reconciled | 241 |
| Skipped | 238 |
| Blocked | 60 |
| Pending | 0 |
| Harvested awaiting reconciliation | 0 |

All 60 blocked sources have an unblock note and a matching queue ID in [Questions for Jo](../../lore/questions-for-jo.md). That file also holds the open canon and identity questions.

## Pages and merges

Compared with the tree immediately before the first lore queue commit (`677837c`), the wiki has 68 new active pages and 86 updated active pages. Active page count went from 182 to 248. The [merge and rename log](../../lore/renames.md) records the Jo identity merge and the 38 Hichaukitoden roster consolidations. The unit originals were archived byte-for-byte.

## Verification

Immediately before roster consolidation, lint reported 286 active pages, 0 errors and 53 warnings. After consolidation, lint reported 248 active pages, 0 errors and 53 warnings. These are measured closeout checks. The pre-queue tree predates the queue lint workflow.

The final page reindex upserted 248 pages, removed 38 archived pages, and reported zero indexing errors and zero embeddings. Three unresolved and three ambiguous links remained. The source queue, pages, claims, index and merge log are committed locally.
