---
id: cd4b3415-b164-42d7-b6d9-c5c45fe9fade
type: project
title: MEMORIA
aliases: []
projects:
- MEMORIA
tags:
- dungeon-crawler
links: []
sources:
- 'V:/Projects/games/MEMORIA/CLAUDE.md'
- 'V:/Projects/games/MEMORIA/hud-cast-evidence.json'
- V:/Projects/games/MEMORIA/data
status: unverified
confidence: 60
canonicity: own-work
role: null
subtype: null
changelog:
- date: '2026-11-28'
  source: 'V:/Projects/games/MEMORIA/CLAUDE.md'
  note: Added the documented party role assignments.
- date: '2026-11-28'
  source: 'V:/Projects/games/MEMORIA/hud-cast-evidence.json'
  note: Corroborated the vertical-slice cast labels.
- date: '2026-11-27'
  source: V:/Projects/games/MEMORIA/data
  note: Documented the current game build and the First Vault expedition.
- date: '2026-11-29'
  source: lore/media.jsonl
  note: Added title screen and gallery line from the Phase 4 title pass (lore/media_titles.py).
createdAt: '2026-11-27'
updatedAt: '2026-11-27'
---

# MEMORIA

In the current RPG Maker MZ game build, four explorers set out from Haven Refuge to retrieve the Vault Relic from the three-floor First Vault.

## Haven Refuge

- The Gate Warden points south to First Vault and directs explorers to the Sovereign or Sanctuary before departure. (`Map002.json#ev10`).
- The Sovereign commissions the recovery of the Vault Relic and later records the party’s triumph in the Haven Chronicle. (`Map005.json#ev3`).
- The Quartermaster provides expedition funds, then offers arms and tonics for the lower vaults. (`Map006.json#ev3`).
- The Sanctuary Novice promises to bring fallen explorers back to the sanctuary rested and whole. (`Map007.json#ev4`).
- The Vault Scout explains that attuning a Return Sigil on B1F or B3F links it to the Depths Warp Sigil beside him. (`Map002.json#ev8`).

## First Vault

Haven’s expedition board directs explorers to the Sovereign to chart a fresh layout (`Map002.json#ev6`). The Vault Prefabs editor map supplies events for the following encounters and mechanisms.

- The cistern lever opens an iron portcullis. (`Map008.json#ev11`).
- A hidden ossuary chest yields the Astral Scepter. (`Map008.json#ev15`).
- The Archive Coven guards the Sanctum Brass Key. (`Map008.json#ev19`).
- The Inner Sanctum reliquary yields the Vault Relic. (`Map008.json#ev25`).

## Design history

### 2026-11-25 — earlier fixed-map First Vault extract

- In the Outer Wards, a carved tablet explains that the lever beyond the northeast cistern opens the southwest armory. It also identifies cracked brickwork concealing an arcane armory. (archived extract, `Map001.json#ev10`).
- A Skeleton Guardian blocks the Spiral Descent. (archived extract, `Map001.json#ev20`).
- The Catacomb inscription places the Eastern Scriptorium beyond the Miasma Crossing and says the Archive Coven holds the key to the Inner Sanctum. (archived extract, `Map003.json#ev2`).
- The Hollow Magus challenges those who would claim the Inner Sanctum’s Brass Seal. (archived extract, `Map003.json#ev7`).
- The Sanctum Brass Key opens the sealed door. (archived extract, `Map003.json#ev9`).
- The Vault Warden rises from a gilded dais and bars the way. (archived extract, `Map004.json#ev6`).
- The Sanctum Reliquary yields the Vault Relic. (archived extract, `Map004.json#ev7`).
- The Triumphal Sigil returns the party to Haven Refuge. (archived extract, `Map004.json#ev8`).

## Roster

The Board and Gacha builds give Esebel a recruitment scene in which they offer a solitary traveler help for ten percent of their money after each battle. Both builds also preserve a Tibursi job about goods that keep disappearing after arrests and tighter security. The investigators suspect a rat (`data/CommonEvents.json#CE101`, `#CE90`, both builds).

In the Board build's PALETTE encounters, a self-proclaimed hero follows a fairy's tip and asks for help saving the world. If turned down, he runs off to ask someone else. Other prospective recruits notice a citrus scent and glowing eyes, value a coin as a piece of history, or ask for pay because their circumstances leave them short on money or time (`data/Map032.json#ev1–ev10`).


- **Valerie** · Witch (`Actors.json#1`, `hud-cast-evidence.json#/actors/0`).
- **Garrick** · Warring Merchant (`Actors.json#2`, `hud-cast-evidence.json#/actors/1`).
- **Cedric** · Arcane Butler (`Actors.json#3`, `hud-cast-evidence.json#/actors/2`).
- **Vane** · Cutthroat (`Actors.json#4`, `hud-cast-evidence.json#/actors/3`).

The Guild Chronicler names four tactical roles: Ravager, Sentinel, Synergist, and Commando. Personal techniques include Vane’s Mug and Cedric’s Tea Service. (`Map005.json#ev4`).

The project guide assigns Valerie to Ravager, Garrick to Sentinel, Cedric to Synergist and Vane to Commando. The broader role vocabulary also includes Saboteur and Medic. (`MEMORIA/CLAUDE.md`, Current state and map layout.)

## Gallery

![Title screen, MEMORIA](/api/media/b7450f9bca)
*source: games/MEMORIA/img/titles1/MEMORIA_Foundation.png*
