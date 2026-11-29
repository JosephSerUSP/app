# Lore reconciliation result

The corrected November 29 audit covers the expanded source tree defined in [Correction 3](../goals/2026-11-27-lore-reconcile-indefinite.md#correction-3-2026-11-28-claude-audit-of-the-queue-complete-closeout) and the later [owner decisions](../../lore/jo-answers.md). It supersedes the November 28 closeout, which used a narrower set of engine markers and an index that skipped embeddings.

## Source status

The fresh `python -X utf8 -B lore/queue.py scan` returned **610 sources, 0 added, 0 reopened and 0 missing**. It detected 238 game-marker projects. The manual folder rows cover engines and exports without those markers.

| Status | Sources |
| --- | ---: |
| Reconciled | 290 |
| Skipped | 283 |
| Blocked | 37 |
| Pending | 0 |
| Harvested awaiting reconciliation | 0 |

All 37 blocked rows have an unblock note and a matching open question. The [private questions file](../../lore/questions-for-jo.md) has 42 open lines, including canon or identity decisions that do not block a queue row. The [development log](../../pages/other--experiments-and-testbeds.md) identifies 110 logged testbeds and demo copies by queue ID.

## Engine directory verification

Enumerated the immediate directories of `G:/Meu Drive/SeraphCircle - RPG Maker` and matched each against game or manual-folder queue rows. All 19 directories are represented.

| Directory | Game or manual folder rows |
| --- | ---: |
| 2000 | 8 |
| 2003 | 83 |
| Ace | 40 |
| COLLABORATION | 1 |
| GBStudio | 5 |
| Godot | 1 |
| HTML | 3 |
| MV | 27 |
| MZ | 49 |
| PGMMV | 1 |
| RPGArchitect | 1 |
| RPGPaperMaker | 1 |
| SRPG95 | 2 |
| TS | 1 |
| Unity | 8 |
| Unreal | 2 |
| VX | 4 |
| WolfRPG | 1 |
| XP | 1 |

## Dialogue audit

All 17 rows reopened by [the November 28 coverage audit](../../lore/coverage-2026-11-28.txt) are reconciled. Of its 98 findings, 39 now have source claims, 56 have an explicit disposition in their queue notes, and three originally attributed to MZ CRAZEGAME were checked against the separate Ace project. The Ace troop and gauntlet have claims, and its stock menu scene has an explicit dismissal.

The final `lore/coverage.py` pass considered 95 reconciled game rows. It checked 91 source-matched excerpts and listed 76 uncited scenes at the 10-line threshold. Each of those 76 has a scene-specific disposition in its queue note. Examples include duplicate battle scans in the Provolone builds, unchanged story text already attributed to Ocean in Rubi, and menu placeholders. The three Unity games were reviewed in their native scenes and text assets. The Hichaukitoden marker alias is covered by the separately queued native data and has no RPG Maker dialogue extract.

The final pass also found a same-name cache collision for One Frame World. The corrected extract added citations for the older mayor scene, the localized Marion introduction and the character introductions. Its two remaining findings are explicitly dismissed as interface text.

## Pages and merges

Compared with the Correction 3 baseline (`af8efc1`), the wiki has 38 new and 46 updated active pages. Active page count grew from 248 to 285 after archiving the duplicate Pray to Provolone page. The surviving page links to the separately recorded cancelled plan. The earlier Jo identity merge and Hichaukitoden roster consolidations remain in the [rename log](../../lore/renames.md).

## Verification

| Check | Correction 3 baseline | Final |
| --- | ---: | ---: |
| Active pages | 248 | 285 |
| Lint errors | 0 | 0 |
| Lint warnings | 53 | 51 |

`npm run reindex` ran with local embeddings enabled. The tracked SQLite file passed `PRAGMA quick_check` after a full WAL checkpoint. The standalone database contains 285 entities and 592 nonempty embedding vectors, with at least one indexed chunk per entity. The reindex reported 210 links, zero indexing errors, three unresolved links and three ambiguous links.

The app viewer still uses its fallback badge for the new collaboration classification. The wiki files, lint and SQLite index preserve the requested collaboration value.
