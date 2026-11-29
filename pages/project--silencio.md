---
id: 7b4db67a-94d4-4720-89cf-3021128fb172
type: project
title: Silencio
aliases: []
projects:
  - Silencio
tags:
  - mystery
  - narrative-driven
  - psychological
links: []
sources:
  - 'G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/DOCS/Plot.txt'
  - 'G:/Meu Drive/SeraphCircle - RPG Maker/MZ/VISAGE/DOCS/Plot.txt'
  - PROJECT - Silencio.txt
  - G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/data
  - G:/Meu Drive/SeraphCircle - RPG Maker/MZ/VISAGE/data
  - Raw/PROJECT - Silencio.txt
  - "G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/DOCS/bingo1.pdf"
status: unverified
confidence: 60
canonicity: own-work
role: null
subtype: null
changelog:
  - date: '2026-11-27'
    source: 'G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/DOCS/Plot.txt'
    note: Cited the tavern opening from the identical SILENCIO and VISAGE plot notes.
  - date: '2026-07-05T21:54:39.429Z'
    source: PROJECT - Silencio.txt
    note: Tidied up article structure.
  - date: '2026-11-28'
    source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/data
    note: Cited this build’s actor roster and shared map events.
  - date: '2026-11-28'
    source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/VISAGE/data
    note: Cited this build’s actor roster and shared map events.
  - date: '2026-11-28'
    source: Raw/PROJECT - Silencio.txt
    note: Verified Silencio details against the original writing.
  - date: '2026-11-28'
    source: "G:/Meu Drive/SeraphCircle - RPG Maker/MZ/SILENCIO/DOCS/bingo1.pdf"
    note: Cited the datalog design discussion.
createdAt: '2026-07-05T21:54:38.055Z'
updatedAt: '2026-11-28'
---
# Silencio

The draft follows a dancer, a guard, a scholar, a bard and a witch in an island town affected by a past disaster. It assigns each character Id, Ego or Superego in the notes. [Original Silencio notes, lines 16–34](../Raw/PROJECT%20-%20Silencio.txt#L16-L34)

## Narrative and Themes

In the opening cutscene, the group enters a damp ruin that they remember opening years earlier. One explorer recalls their mother calling that the worst time of her life. They hope this expedition will stave off the Mist and make plans to share a meal and watch the stars from Mt. Carlo if the sky clears. The first find is an unusual-looking rock (`data/CommonEvents.json#CE12` in both the SILENCIO and VISAGE builds).


The central plot revolves around a past disaster that is poised to repeat, forcing the ensemble cast to confront their pasts. The game explores deep thematic throughlines, specifically regarding human psychology through the lens of the Id, Ego, and Superego, as well as the overarching nature of mortality.

## Draft tavern opening

Maria is speaking to Eve in the tavern when Ayaka enters and catches Maria’s eye. Ayaka tells the party she is lost in town and asks for help. Marco introduces himself and offers the group’s help. Ayaka introduces herself as a wandering dancer. The SILENCIO and VISAGE copies of Plot.txt are identical (lines 1–10 in both). The original project notes also give this opening in lines 1–10.

## Roster

- **SILENCIO build.** Ayaka, Raphael, Maria, Marco and Eva (`Actors.json#1–5`).
- **VISAGE build.** Leona, Philio, Yara and Anti (`Actors.json#1–4`). The shared events give no basis for pairing these names with the SILENCIO cast.

## Town and temple

Both builds contain a town inn (`Map027.json#ev13-p0`) and an area labeled Another World with events marked as temple transfers (`MapInfos.json#40`, `Map040.json#ev3-p0`). In the Ruined Temple, an unnamed speaker insists that the group keep exploring until they find something (`Map054.json#ev6-p0`).

## Silencio datalog design

- Jo describes a small JRPG set in a cursed town on the verge of disaster (conversation PDF, page 6).
