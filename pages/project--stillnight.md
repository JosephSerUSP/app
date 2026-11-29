---
id: 4492a6c0-beca-59ed-8e7d-dfe5c4cfc8e0
type: project
title: Stillnight
aliases: []
projects:
- Stillnight
tags:
- prototype
links: []
sources:
- G:/Meu Drive/SeraphCircle - RPG Maker/HTML/AutoBattle Dungeon/Documentation/DesignDoc.txt
- G:/Meu Drive/SeraphCircle - RPG Maker/HTML/AutoBattle Dungeon/Documentation/stillnight_cartridge_v2.1.json
- G:/Meu Drive/SeraphCircle - RPG Maker/HTML/AutoBattle Dungeon/Documentation/stillnight_cartridge_v2.json
- G:/Meu Drive/SeraphCircle - RPG Maker/Unity/Stillnight_URP/Assets/Data/Creatures/Goblin.asset
- G:/Meu Drive/SeraphCircle - RPG Maker/Unity/Stillnight_URP/Assets/Data/Creatures/Pixie.asset
- G:/Meu Drive/SeraphCircle - RPG Maker/Unity/Stillnight_URP/Assets/Data/Actions/PixieTap.asset
- G:/Meu Drive/SeraphCircle - RPG Maker/Unity/Stillnight_URP/Assets/Scripts/Runtime/BattleSandbox3D.cs
status: unverified
confidence: 70
canonicity: own-work
role: null
subtype: null
changelog:
- date: '2026-11-29'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/HTML/AutoBattle Dungeon/Documentation/DesignDoc.txt
  note: Documented the retained prototype.
createdAt: '2026-11-29'
updatedAt: '2026-11-29'
---

# Stillnight

Stillnight combines a procedural dungeon run with automated party combat. Players recruit creatures, arrange formations and define action cycles, then watch battles play out. The design positions encounters, traps, recovery, shrines and shops between stairs and story scenes (`Documentation/DesignDoc.txt#L5–20`).

## The underground railway in cartridge v2.1

The last train fails to arrive and the platform sinks. Below it, the Lost Wanderer tells the traveler they took a wrong transfer and can meet whoever runs the line if they keep descending. The floors pass from the Night Transfer Gate through the Service Ossuary, a foundry and the Disused Choir to the Null Throne. The Grave Scribe says the city archives people in layers. The Choirist warns that harmony means a role has already been decided for you. A Quiet Demon calls the bottom a waiting room. At the Null Throne, the last stairway opens onto a god-shaped vacancy waiting for an occupant. In the ending, the city resumes its schedule, but the traveler still feels the staircase handrail (`Documentation/stillnight_cartridge_v2.1.json`, `world.events` and `world.floors`).

## Per-project canon

The earlier v2 cartridge presents the descent as a heartbeat after the city disappears into night. Its first boss is a memory of the past. The fallen choirist describes the sanctum as an interrogation. The bottom is a throne, and someone must return above. The city recovers, and the ending says someone else may wake underground when the night falls wrong (`Documentation/stillnight_cartridge_v2.json`, `world.events`).

## Unity battle sandbox

The URP project tests a turn-by-turn fight with data-driven creature and action assets. Its retained definitions include Goblin, Pixie and Pixie Tap (`Assets/Scripts/Runtime/BattleSandbox3D.cs`, `Assets/Data`).
