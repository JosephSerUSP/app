# Images waiting on a page

_doc: Written 2026-11-29 by the Phase 1 image run (docs/goals/2026-11-28-wiki-images.md). Each line is a catalog art link whose `depicts` page does not exist in `pages/`, or a link with no local file. Pages are never created by the image run: create the page (Jo's call), then re-run the link through `lore/media.py add` and place the gallery line. Non-image links (.blend, .py, .json, .md) are not servable images and are listed under "Not images" rather than here._

## catalog link g2-b1 (2026-11-21)

- `location--sephine-s-house`: `Panorama/Sephine's House PC ON.png`, `Panorama/Sephine's House.png` (Provolone, RM2k3 panoramas; the batch notes say Jo approved linking them here)

## catalog link g3-b1

- No local path. All five links point to Google Drive URLs (`asset.url`) for Seraphine concept art (Provolone and Ruins of Provolone). Download or local paths are needed before these can be linked; the run did not download anything.

## catalog link g4-b1

- `character--renee`: no page. Links are `.blend` files only (not images).

## catalog link g5-b1

- `creature--orbophore`: no page. PNG battlers: `71_Orbophore_A`–`H` (2D, front and side; works empty, so no project), `ElderOrbophore.png`, `Orbophore.png` (Provolone PSX, 3D renders).

## catalog link g5-b2

- `creature--inoru`, `creature--sheepish`, `creature--regis-drake`, `creature--gustavo`, `creature--fight`: no pages. PNG battlers: `Inoru.png`, `Sheepish.png`, `RegisDrake.png`, `Gustavo.png`, `Fight.png` (Provolone PSX).

## catalog link g5-b3

- `creature--anjumin`: no page. PNG battlers: `76_anjumin_A`–`E2` (2D, front and side; works empty) and `Anjumin.png` (Provolone PSX, 3D).

## catalog link g6-b1

- `location--atrium`, `location--canal-quay`, `location--the-drowned-lantern`, `location--old-chapel`, `location--the-cresset-march`, `location--reedbank`, `location--bellroot-wood`, `location--prism-mine`, `location--greywake-keep`: no pages. PNG: `World_A1.png`, `World_A2.png` (MZ world-map tilesets, linked to `location--the-cresset-march`). Other entries are scene-map `.json` and generator `.py` files, not images.

## catalog link g6-b2

- `location--the-sunken-cistern`, `location--the-copper-kettle`, `location--the-ochre-reach`, `location--orris-wells`: no pages. No PNG links; the entries are scene-map `.json` and generator `.py` files.

## Not images (skipped by design)

- `g4-b1`: `Renee-rigged.blend`, `renee-animated.blend`, `renee-rigged.blend`, `renee-source.blend`; `knife-authoring.blend` (Knife's page exists but has only a blend link, so nothing is added). Also the Seraphine `.blend` files in `seraphine-sources`.
