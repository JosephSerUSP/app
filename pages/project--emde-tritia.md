---
id: 1f521a3f-64ae-47f3-a342-5b63dfa6427b
type: project
title: Emde Tritia
aliases: []
projects:
- Emde Tritia
tags:
- prototype
links: []
sources:
- G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Emde Tritia/data
- G:/Meu Drive/DOCUMENTS/idea/txt/EMDE.txt
status: unverified
confidence: 60
canonicity: own-work
role: null
subtype: null
changelog:
- date: '2026-11-27'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/Emde Tritia/data
  note: Documented the two maps and their separate event sequences.
- date: '2026-11-28'
  source: G:/Meu Drive/DOCUMENTS/idea/txt/EMDE.txt
  note: Added the Ocean’s Repose walkthrough draft.
createdAt: '2026-11-27'
updatedAt: '2026-11-28'
---

# Emde Tritia

The RPG Maker MZ build contains two maps that each present a route toward a confrontation with Evilgod.

## Opening map

### Epic Monster Dungeon Explore 2 (VX)

The VX game follows Leon and Mara, who choose classes in town and head to Northvine to defeat Evilgod. Evilgod says he will make a world without warmth and compassion. Defeating him ends the game (`Data/Map001.rvdata#ev5,ev19`, `Data/Troops.rvdata#Troop41`).

On the way, Gracyanne calls herself the Paragon Archangel. Gambit bars the way, Seth guards his tower and calls himself a demigod of suffering, and Demonprince challenges the party as they approach his domain. Kaidi tries to tempt Leon until Mara calls it a trap. Czarina threatens to punch them into oblivion, while Celebrina accuses them of killing her mother and prompts a reference to *Versus Xerza 01: Ultimate Showdown* (`Data/Troops.rvdata#Troop32–40`). General Leo blocks their path, Aera directs them to *Arcane Mist*, Sweetums calls herself cute and says she loves dragons, and Leon calls Bartho a necromancer (`#Troop62–65`).


- The opening asks the player to name themselves and their best friend, then points them south for supplies and healing and north to face Evilgod (`Map001.json#ev1`).
- The town menu offers Sani Lodge, Jon the Apothecary, Lucia the Blacksmith, Renée the Dressmaker, and the Plaza (`Map001.json#ev2`).
- Evilgod’s defeat ends the opening map’s route (`Map001.json#ev16`).

## World of Continent

### Battle encounters

Gennefer pretends to let the party through and later admits he nearly fooled the boy. Gracia invokes the cleansing spear Longinus, which the others cannot see. The encounter named Seven has a speaker labeled Gracia in its dialogue. Someone in that exchange says the tower belongs to a man who inherited it and three apartments (`data/Troops.json#Troop25–27`).

Giancarlo offers the party wine. The encounter can turn into drunken flirtation and end by establishing a bond with him. At the final battle, Lezaurus and Evilgod are treated as former lovers. They still profess love, and Lezaurus offers a parting kiss. Brownie startles the party and threatens to fry them after they insult Brownie's appearance (`data/Troops.json#Troop28`, `#Troop32`, `#Troop42`).


- The village of Beginnings says a mad god fractured the world into realms. South Town supplies travelers, and the path north leads to the tower (`Map002.json#ev1`).
- Legend says the Tower of Trials reaches the heavens (`Map002.json#ev5`).
- The Goblin King challenges the party and warns them against climbing further after defeat (`Map002.json#ev7`).
- The Golem refuses persuasion because of its duty to protect. After defeat it tells the party to ascend (`Map002.json#ev10`).
- Aerial Ace claims the sky, then warns that the true challenge lies beyond the summit (`Map002.json#ev13`).
- Evil God claims the fractured world. After his defeat, the event says peace returns and thanks the player for playing The Final Realm Legend (`Map002.json#ev15`).
- The Cave Worm threatens to eat the intruders. Once defeated, it hints at something deeper inside (`Map002.json#ev21`).
- Oakhaven offers a shop and an inn (`Map002.json#ev26`).
- The defeated Mountain Yeti warns that the Frozen Wasteland lies beyond the peak (`Map002.json#ev33`).
- The defeated Ice Dragon says the route to the Evil God is clear (`Map002.json#ev37`).
- The approach to the Evil God’s Citadel warns that proceeding is a point of no return (`Map002.json#ev38`).

## Ocean’s Repose walkthrough draft

- **Questionnaire.** An opening questionnaire determines the initial party’s stats (line 3).
- **Opening.** The draft starts near Ocean’s Repose and sends the party north to defeat the Evil God (line 4).
- **Cara.** Cara is an apprentice knight who knows a few cantrips (line 9).
- **Kind.** Kind is a brusque berserker with a softer side (line 10).
- **Village services.** Ocean’s Repose offers an inn, smithy, magic shop, apothecary, and a pub that posts requests (line 20).
- **Cottage.** The road cottage may yield a rare shop or a Werewolf encounter (line 25).
- **Ice Shrine.** The Ice Shrine honors a forgotten deity, sometimes offers a magic vendor, and has an optional boss unlocked by a pub request (line 28).
- **North Temple.** The North Temple is the site of the Evil God’s resurrection and final battle (line 32).
- **Map structure.** Towns offer action menus, roads may trigger random events, and dungeons clear after a sequence of battles (line 37).
