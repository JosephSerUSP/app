---
id: 846f9c5d-0d81-40ca-9f72-9ce26f5bfe28
type: project
title: Resonate 2
aliases:
  - Reverber
projects: []
tags: []
links: []
sources:
  - https://docs.google.com/document/d/1JHFw3HZ5XUven-rcYO4g9qqz2Ippw_iwlBx5Rrb8AJc
  - https://docs.google.com/document/d/1Hs_tWXrOsErPrhSMOVoTlUxSc31gCeaxmwiONoVuHS0
  - G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Reverber/Reverber/data
  - G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Reverber/Reverber DRPG/data
status: unverified
confidence: 60
canonicity: own-work
role: null
subtype: null
changelog:
  - date: '2026-11-27'
    source: https://docs.google.com/document/d/1JHFw3HZ5XUven-rcYO4g9qqz2Ippw_iwlBx5Rrb8AJc
    note: Added evidence from the Reverber design outline.
  - date: '2026-11-27'
    source: https://docs.google.com/document/d/1Hs_tWXrOsErPrhSMOVoTlUxSc31gCeaxmwiONoVuHS0
    note: Reconciled Provolone chronology evidence.
  - date: '2026-11-28'
    source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Reverber/Reverber/data
    note: Added cast, scenes and mechanics from the Reverber build.
  - date: '2026-11-28'
    source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Reverber/Reverber DRPG/data
    note: Added cast, scenes and mechanics from the Reverber build.
createdAt: '2026-11-27'
updatedAt: '2026-11-28'
---

# Resonate 2

## Provolone chronology evidence

- **Resonate 2**. An RPG Maker MZ follow-up attempt built for IGMC 2022 under the Rebirth theme. [Provolone chronology 2, ¶43593](https://docs.google.com/document/d/1Hs_tWXrOsErPrhSMOVoTlUxSc31gCeaxmwiONoVuHS0#document-index=43593-44004)

## Reverber design outline

- Reverber is a 3D dungeon-crawling RPG with two protagonists in a tower about to be destroyed. [Reverber outline](https://docs.google.com/document/d/1JHFw3HZ5XUven-rcYO4g9qqz2Ippw_iwlBx5Rrb8AJc#document-index=43-139)
- Rusty and the silver-haired man team up to look for an exit from the derelict building. [Reverber outline](https://docs.google.com/document/d/1JHFw3HZ5XUven-rcYO4g9qqz2Ippw_iwlBx5Rrb8AJc#document-index=569-641)

## Reverber game builds

The following file and event locators apply to both Reverber and Reverber DRPG.

- **Roster.** Rusty and South are the two actors listed in the database (`Actors.json#1`, `Actors.json#2`).
- **Opening.** Rusty has prepared for this day and still feels unready (`Map026.json#ev1-p0`).
- **Corridor.** Someone behind a corridor door tells the visitor to leave (`Map024.json#ev10-p0`).
- **Phoenix mural.** The Main Hall mural depicts the legendary Phoenix (`Map034.json#ev4-p0`).
- **Hidden door.** A burning feather reveals a hidden door behind the Phoenix mural (`Map034.json#ev4-p1`).
- **Main Hall encounter.** An unnamed speaker welcomes Rusty and South into their domain (`Map034.json#ev19-p0`).
- **Main Hall encounter.** When Rusty asks if this is the end, South calls every end a new beginning (`Map034.json#ev19-p0`).
- **Phoenix Room.** An unnamed speaker challenges the visitors to emerge from an ocean or drown in sorrow (`Map044.json#ev1-p0`).
- **Phoenix Room.** Rusty longs to feel the wind again and vows they will have their world back (`Map044.json#ev1-p0`).
- **Jam build.** Jo identifies themself as the author in a closing address that mentions the jam and a possible rework (`Map044.json#ev1-p0`).
- **Encounter Gauge.** The Encounter Gauge fills with steps. Resetting risks an ambush and adds an Encounter Point, increasing future difficulty and EXP rewards (`CommonEvents.json#101`).
- **Spellcards.** Equipped spellcards alter elemental affinities. Red beats green, green beats blue, blue beats red, and black and white counter each other (`CommonEvents.json#103`).
- **Creation.** Creation uses field and enemy materials to make consumables, weapons, accessories and spellcards (`CommonEvents.json#104`).
