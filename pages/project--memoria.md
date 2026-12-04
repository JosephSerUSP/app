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
- date: '2026-12-04'
  source: V:/Projects/games/MEMORIA/data
  note: Re-harvested after game changes. Added Haven townsfolk lines, the warp sigil network, rewards, character unique and limit skills, gear and bestiary.
- date: '2026-12-04'
  source: 'V:/Projects/games/MEMORIA/CLAUDE.md'
  note: Re-harvested the project guide. Added premise, inspirations, related products, procedural dungeon design, six-role ontology and Pixel Animation showcase.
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
updatedAt: '2026-12-04'
---

# MEMORIA

MEMORIA is a character-led dungeon RPG in RPG Maker MZ (480x270, 24px tiles) built for MEMORIA's named cast, a Pixel Animation showcase and multi-floor 2D dungeon expeditions. The project guide names *Finardry*, *Wizardry*, *Dungeon Antiqua* and *Craze*'s games as inspirations. The game is the showcase for two products: the MEMORIA character pack and the SC Pixel Animation packs (`MEMORIA/CLAUDE.md`).

In the current RPG Maker MZ game build, four explorers set out from Haven Refuge to retrieve the Vault Relic from the three-floor First Vault.

## Haven Refuge

- The Gate Warden points south to First Vault and directs explorers to the Sovereign or Sanctuary before departure. (`Map002.json#ev10`).
- The Sovereign commissions the recovery of the Vault Relic and later records the party’s triumph in the Haven Chronicle. (`Map005.json#ev3`).
- The Quartermaster provides expedition funds, then offers arms and tonics for the lower vaults. (`Map006.json#ev3`).
- The Sanctuary Novice promises to bring fallen explorers back to the sanctuary rested and whole. (`Map007.json#ev4`).
- The Vault Scout explains that attuning a Return Sigil on B1F or B3F links it to the Depths Warp Sigil beside him. He adds that every floor mapped stays charted when the party returns to rest; only charting a fresh expedition at the Guildhall shifts the corridors. (`Map002.json#ev8`).
- The Depths Warp Sigil stays unattuned until its twin is attuned in the Vault. Once attuned it warps to B1F Outer Wards or, through the Sanctum Sigils, to B3F Inner Sanctum (`Map002.json#ev7`). Attuning a sigil links Haven Refuge's Waypoint Grove to that floor (`Map008.json#ev12`, `#ev23`).
- The Market Peddler sells quick draughts and salts on the plaza and points west to the Outfitters for arms (`Map002.json#ev9`). The Veteran Ranger advises checking cracked masonry in the Bone Ossuary, where masons sealed relics (`Map002.json#ev11`).
- The Quartermaster gives 50G for supplies (`Map006.json#ev3`). The Armory Clerk says Garrick hits hardest in the Brigandine and that the Silver Buckler boosts any Sentinel's guard (`Map006.json#ev4`). The Shrine Sister blesses the party: may the ember mend strength and seal the chronicle (`Map007.json#ev3`).
- After the Vault Warden falls and the Relic is recovered, the Sovereign pays 200G in commendation (`Map005.json#ev3`).

## First Vault

Haven’s expedition board directs explorers to the Sovereign to chart a fresh layout (`Map002.json#ev6`). The Vault Prefabs editor map supplies events for the following encounters and mechanisms.

- The cistern lever opens an iron portcullis. (`Map008.json#ev11`).
- A hidden ossuary chest yields the Astral Scepter. (`Map008.json#ev15`).
- The Archive Coven guards the Sanctum Brass Key. Its Hollow Magus yields the key and the Astral Circlet. (`Map008.json#ev19`).
- A sanctum brazier restores HP, MP and ailments, and the ancient stone Vault Warden awakens on the sanctum dais, shatters and leaves the Vault Relic on the altar (`Map008.json#ev22`, `#ev24`).
- The Inner Sanctum reliquary yields the Vault Relic. (`Map008.json#ev25`).

## Dungeon design

B1F to B3F are persistent seeded procedural floors (mixed, crypt and grand profiles) spliced with prefab vaults from the Vault Prefabs map (Map008), with room-based fog of war and an automap. The Sovereign offers optional expedition re-rolls (`MEMORIA/CLAUDE.md`, Current state and map layout).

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

Each explorer has a Unique and a Limit skill in the game data: Valerie's Witchfire and Starfall, Garrick's Coin Toss and Iron Vault, Cedric's Tea Service and Royal Accord, and Vane's Mug (pilfers 15G) and Execution (`Skills.json#120–127`). The project guide's longer skill lists (for example Valerie's Ember and Hex, Garrick's Shield Wall) do not match the current skill data, which wins as higher authority.

The project guide assigns Valerie to Ravager, Garrick to Sentinel, Cedric to Synergist and Vane to Commando. The broader role vocabulary also includes Saboteur and Medic, from an FF13-inspired six-role ontology. (`MEMORIA/CLAUDE.md`, Current state and map layout.)

## Gear, enemies and combat

- Weapons: Witch's Rod, Merchant's Halberd, Steward's Baton, Cutthroat Dirk and Sanctum Blade, plus Astral Scepter, Pilgrim's Staff and Hunter's Bow. Key items are the Vault Relic and the Sanctum Brass Key (`Weapons.json#1–8`, `Items.json#6–7`).
- Enemies: Practice Target, Vault Ooze, Bone Sentry, Cinder Wisp, Vault Warden, Tomb Stalker, Hollow Magus, Vault Rat and Crypt Spider. Cinder Wisp and Hollow Magus hover (`Enemies.json#1–9`).
- Combat uses seven elements (Physical, Fire, Ice, Thunder, Wind, Light, Darkness) and ten-stage persistent buffs and debuffs (`MEMORIA/CLAUDE.md`).
- The game doubles as the Pixel Animation showcase: 225 SC Pixel Animation effects are installed, and a capture tool records trailer shots in the real battle flow (`MEMORIA/CLAUDE.md`, 2026-12-02).

## Gallery

![Title screen, MEMORIA](/api/media/b7450f9bca)
*source: games/MEMORIA/img/titles1/MEMORIA_Foundation.png*
