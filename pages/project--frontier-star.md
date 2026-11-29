---
id: 765241d2-15e9-485d-b158-7c5832ac9c83
type: project
title: Frontier Star
aliases: []
projects:
- Frontier Star
tags:
- prototype
links: []
sources:
- G:/Meu Drive/SeraphCircle - RPG Maker/2003/Frontier Star
- G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project/data
- G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project/languages/eng/main.json
- G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project/languages/jpn/main.json
status: unverified
confidence: 60
canonicity: own-work
role: null
subtype: null
changelog:
- date: '2026-11-29'
  source: lore/jo-answers.md
  note: Explained the two mayor names in the HD remaster conceit.
- date: '2026-11-29'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project
  note: Reconciled the old mayor event and Characters map.
- date: '2026-11-27'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/2003/Frontier Star
  note: Documented the Japanese-language game scenes and actor names.
- date: '2026-11-28'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project/data
  note: Added the MZ roster, localized scenes, and mayor datalog.
- date: '2026-11-28'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/MZ/One Frame World/VisuMZ_Sample_Game_Project/languages/jpn/main.json
  note: Cited the Japanese opening draft.
createdAt: '2026-11-27'
updatedAt: '2026-11-28'
---

# Frontier Star

## Opening

The intro speaker labeled 金宝石男 concludes that humanity’s time has ended. In the next intro map, a white-winged girl spots a fireball. Ｐ０８e reports that the current location cannot be matched against the database and that the planet is habitable, with abundant life (`Map0003.lmu#ev0002`, `Map0005.lmu#ev0002`, `Map0006.lmu#ev0002`).

The MZ opening adds these details.

- Phau remembers pursuing a cargo ship before a bright flash (`Map012.json#ev2-p0`, `languages/eng/main.json#Story.intro.dialogue.006`).
- P0-8E cannot match the planet to known records (`Map012.json#ev2-p0`, `languages/eng/main.json#Story.intro.dialogue.008`).
- P0-8E measures the local air at 127% on the Yamani scale (`Map012.json#ev2-p0`, `languages/eng/main.json#Story.intro.dialogue.012`).
- P0-8E later finds a match for the star, whose records indicate it should have no planets (`Map012.json#ev3-p0`, `languages/eng/main.json#npc.p08e.001`).

The Japanese MZ draft opens with a poem about worlds hidden by dazzling light and the search for truth. It shares the speaker label 金宝石男 with the RM2003 opening. As he sees a star, he says humanity’s time has ended (`languages/jpn/main.json#Story.introCrawl`, `#Story.intro.name.001`, `#Story.intro.dialogue.001`).

## Exploration

In Dungeon1 and Dungeon2, Ｐ０８e warns that acting alone greatly reduces the chance of survival. On the world map, ファウ spots what appears to be a town, tells Ｐ０８e to head back, and promises to make contact. The reply mentions estimating what further maintenance is needed (`Map0007.lmu#ev0001`, `Map0011.lmu#ev0001`, `Map0014.lmu#ev0003`). The map tree includes Meera (`RPG_RT.lmt#MapInfo16`).

## Meera

- The mayor welcomes the stranded visitor to Meera and introduces Eir, a friend and scholar (`Map009.json#ev4-p0`, `languages/eng/main.json#Story.meetEir.dialogue.005`).
- Phau can suggest the comet was a ship or an omen (`Map009.json#ev4-p0`, `languages/eng/main.json#Story.meetEir.dialogue.015.a`).
- Eir asks Phau to investigate the impact site with him (`Map009.json#ev4-p0`, `languages/eng/main.json#Story.meetEir.dialogue.016.a.7`).
- The mayor offers to reserve a room before the group leaves at first light (`Map009.json#ev4-p0`, `languages/eng/main.json#Story.meetEir.dialogue.021`).
- Meera serves seasonal Sea Plums as a local delicacy (`Map009.json#ev4-p0`, `languages/eng/main.json#Story.meetEir.dialogue.023`).
- The game's fictional HD remaster presents **Roushi** as the original Japanese name and **Rohden** as the localized name (Jo, 2026-11-29). The English localization names the mayor of Meera Mayor Rohden (`Map009.json#ev2-p0`, `Map009.json#ev4-p0`, `languages/eng/main.json#Lore.place.meera.mayor`).
- A woman in Meera says her sister works for the Patrol and needs time off despite the threat of monsters (`Map003.json#ev11-p0`, `languages/eng/main.json#Place.meera.npc.004.001`).
- The datalog calls the mayor Roushi, says he has known Eir since childhood, and says he took office after his predecessor died in an accident (`CommonEvents.json#411`).
- The editor labels Map003 St. Myriam, and its NPC events use Meera localization keys (`MapInfos.json#3`).

An older cutscene on the same map calls the town St. Myriam and says that nature reclaimed its altar. The visitor can ask about the fallen object, the town’s name or ice cream. It ends with an invitation to go to the impact site together (`Map009.json#ev5-p0`).

## Roster

The Characters map includes background notes for the Marion’s service unit, Phau, a scholar from Griselda, and Aie von Verseburg. The unit processes data and later becomes corrupted. Investigating the comet motivates Phau and the scholar, who is following a prophecy. Aie comes from a wealthy noble family, practices several arts, and investigates out of duty to Brasail (`Map042.json#ev1–4`).

The first four actor records list ファウ, Ｐ０８e, エール, and ニーノ (`RPG_RT.ldb#Actor0001–0004`).

The MZ actor biographies expand the roster.

- Phau is an Esper stranded on an unknown planet who relishes breaking away from her mission (`Actors.json#1`).
- P0-8E is the Marion’s robotic assistant (`Actors.json#2`).
- Eir is a Hume scholar drawn to prophecies about humanity’s end (`Actors.json#3`).
- Neeno is a dutiful, winged Skyne from a wealthy noble family whose life of luxury has grown fragile (`Actors.json#4`).
