---
id: 1fea7277-2df3-43d5-b448-2f42aed2c905
type: other
title: Experiments and testbeds
aliases: []
projects: []
tags:
- development-history
links: []
sources:
- lore/jo-answers.md
- G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/HallwaySim
- G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/Parasite Ribbon Turn Based Game
status: confirmed
confidence: 90
canonicity: own-work
changelog:
- date: '2026-11-29'
  source: lore/jo-answers.md
  note: Added three owner-identified engine tests.
- date: '2026-11-29'
  source: lore/jo-answers.md
  note: Started a log of experiments and testbeds Jo identified.
- date: '2026-11-29'
  source: G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/HallwaySim
  note: Reconciled the surviving project extract.
createdAt: '2026-11-29'
updatedAt: '2026-11-29'
---

# Experiments and testbeds

This log records what each prototype or fixture was used to try.

- **Saraba** (Thestra Studio, `25603a3d62`). test project confirmed by Jo. LoRezCBS 2k3 is connected to it.
- **LoRezCBS 2k3** (RPG Maker MZ/MV, retained 2025, `95926560ed`). the MAP001 event names Saraba and exposes a battle menu with Fight, Magic, Defend, Item, Shpiel and Cloaka.
- **GBCGB** (RPG Maker 2003, retained 2023, `92a41563b6`). Game Boy Color presentation trial with a draft battle UI. Draw BattleUI and BT_ATB_Increment comments describe an experimental ATB mode.
- **Parasite Eve Day 4 Testbed** (RPG Maker MZ, 2026, `77834d00cc`). St. Francis Hospital prototype; the lobby, power room and elevator coverage hits are generated test dialogue. Jo identified it as non-canon.

- **HallwaySim** (RPG Maker 2003, `0b3d8b2975`). A short experiment inspired by [[RUINA: Fairy Tale of the Forgotten Ruins]]. Its hallway describes the player’s unkempt house, and its event comments cover battle and formation setup (`Map0002.lmu#ev0050`, `RPG_RT.ldb#CE0010–0014,CE0052`).
- **Parasite Ribbon Turn Based Game** (RPG Maker 2003, `35145f2863`). A fan project with an ATB and movement test in the Battle_Main common event (`RPG_RT.ldb#CE0011`).

## Previously triaged builds

- **Sem título3** (GB Studio, `9b2fd1448f`). The GB Studio resource tree contains a single Scene 1 and the only text command match is in user settings.
- **puro--dungeon-under-mind** (Godot, retained 2025, `f8f516368c`). The local Godot project contains settings and the stock icon. It declares no main scene and has no source scene or script files.
- **LavosBattle** (HTML/JavaScript, `4f7e5ac16b`). Read index.html and script.js. The only player-facing strings are combat controls, hit and healing logs, and win or loss messages.
- **2024maniacs** (RPG Maker 2000/2003, retained 2024, `d793538138`). One-map Maniacs text-rendering test. The message calls out “Yasuragi Thundaga, Thundaga!” and asks “I think I'll test this out. Doth it vvorketh?” (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/2024maniacs/Map0001.lmu#ev0001-p0001`).
- **4HOL - DBS** (RPG Maker 2000/2003, retained 2021, `c99a755f54`). 4HOL - DBS / Custom Battle UI fixture; only four variable-display message lines.
- **4HOL TRUE DBS** (RPG Maker 2000/2003, retained 2024, `9548bf4169`). One-map 4HOL TRUE DBS fixture; LCF database and map contain no dialogue or choices.
- **_Scroll Platformer Template** (RPG Maker 2000/2003, retained 2010, `22f1345b8e`). Scroll Platformer Template; only message gives platformer controls.
- **Another CBS Again** (RPG Maker 2000/2003, retained 2026, `2afb51134a`). One-map Another CBS Again fixture; LCF database and map contain no dialogue or choices.
- **BR Animation II** (RPG Maker 2000/2003, retained 2023, `f59c84bfa4`). One-map fixture. The complete extract and converted map/database show no authored dialogue or event commands. The five checked graphics folders contain no files.
- **cbs again** (RPG Maker 2000/2003, retained 2026, `66869ba3ff`). One-map cbs again fixture; no dialogue or choices.
- **CHTW** (RPG Maker 2000/2003, retained 2024, `2e587cb03f`). One-map seed. The full dump and converted map and database contain no authored text or custom event commands. No files in Picture, CharSet, FaceSet, System or Panorama.
- **Custom Battle UI** (RPG Maker 2000/2003, retained 2023, `77e1301c96`). One-map Custom Battle UI fixture; only four variable-display message lines.
- **DrawCards** (RPG Maker 2000/2003, retained 2021, `0d3b989d1d`). One-map DrawCards / Custom Battle UI fixture; only four variable-display message lines.
- **heal** (RPG Maker 2000/2003, retained 2018, `b6074fbd61`). The full extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.
- **maniacs javascript** (RPG Maker 2000/2003, retained 2024, `79d38c3254`). Two-map Maniacs JavaScript fixture; no dialogue or choices.
- **maniacs oct 2024** (RPG Maker 2000/2003, retained 2024, `21408f6a47`). One-map Maniacs version fixture; no dialogue or choices.
- **Project1** (RPG Maker 2000/2003, retained 2021, `298aa01bab`). One-map Untitled RM2K seed. The full extract and converted map/database show no authored text or event commands. Picture, CharSet, FaceSet, System and Panorama contain no files.
- **Project1 (LV1)** (RPG Maker 2000/2003, retained 2024, `51cba82278`). One-map seed. The full dump and converted map and database contain no authored text or custom event commands. No files in Picture, CharSet, FaceSet, System or Panorama.
- **Project1 (RM2K shelf)** (RPG Maker 2000/2003, retained 2021, `be7e1d7dae`). One-map Untitled RM2K seed. The full extract and converted map/database show no authored text or event commands. Picture, CharSet, FaceSet, System and Panorama contain no files.
- **Project2** (RPG Maker 2000/2003, retained 2026, `3723b9afb4`). One-map Untitled RM2K seed. Full map, common-event and troop inspection found no authored text or evented systems. Picture, CharSet, FaceSet, System and Panorama have no files.
- **Project2 (LV4)** (RPG Maker 2000/2003, retained 2026, `deb0443f0e`). The Grassland 1 troop page pairs an HP change with a condition change. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/Project2 (LV4)/RPG_RT.ldb#Troop0001-p0001`).
- **rm2003-clean-project-master** (RPG Maker 2000/2003, retained 2023, `510f4eb9a0`). Rm2003-clean-project-master / Clean Project; one map and no dialogue or choices.
- **SCEdit - Scroll Platformer Template** (RPG Maker 2000/2003, retained 2010, `a92604e018`). Identical game data to G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/_Scroll Platformer Template.
- **SIMPLE CBS** (RPG Maker 2000/2003, retained 2019, `93f1453eb0`). Two-map SIMPLE CBS fixture; LCF database and maps contain no dialogue or choices.
- **STOCK RUNE CBS** (RPG Maker 2000/2003, retained 2019, `f50c970c51`). Two-map STOCK RUNE CBS fixture; only four party slot debug messages.
- **The RTP Cave** (RPG Maker 2000/2003, retained 2019, `1ba88b369b`). Two-map RTP combat fixture. Converted text consists of turn markers and stat increase choices.
- **TheFrozenWorldBattleSystem** (RPG Maker 2000/2003, retained 2026, `1734ac3cc2`). Jo’s separately named Frozen World battle system. The two maps display engine variables.
- **Theo Sample** (RPG Maker 2000/2003, retained 2019, `46c53c64e1`). Theo Sample. The Japanese town dialogue explicitly calls itself a sample with no combat.
- **ttaaaaaa** (RPG Maker 2000/2003, retained 2021, `b0f28f9796`). One-map executable fixture. Converted Japanese dialogue gives launch instructions for a bundled executable.
- **ttaaaaaa2** (RPG Maker 2000/2003, retained 2021, `a8177accad`). Two-map variant of same executable fixture with the same launch instructions.
- **Tutorial - MapAsBattleback** (RPG Maker 2000/2003, retained 2021, `ce073edb4e`). MapAsBattleback tutorial; one map and no dialogue or choices.
- **vanilla 2k3** (RPG Maker 2000/2003, retained 2019, `cd8c641020`). Vanilla 2k3 base; one map and no dialogue or choices.
- **vanilla salt** (RPG Maker 2000/2003, retained 2025, `6180d7299b`). One-map vanilla salt fixture; no dialogue or choices.
- **Walkin Movin** (RPG Maker 2000/2003, retained 2025, `c85bfb64a0`). The CharSet directory preserves Image4.gal, a native GraphicsGale source file. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/Walkin Movin/CharSet/Image4.gal`).
- **yet another new project** (RPG Maker 2000/2003, retained 2020, `ed57f8e1f6`). The complete extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.
- **All HUD** (RPG Maker MV/MZ, retained 2019, `ea4d031b14`). Plugin HUD fixture, one map, zero dialogue or comments.
- **ASP - Projectile Erase Timing** (RPG Maker MV/MZ, retained 2023, `2655d1b88f`). Projectile Erase Timing bug reproduction, template title, one map, zero dialogue or comments.
- **Bara Dunque** (RPG Maker MV/MZ, retained 2019, `7ea36dfd2b`). The Daredevil Suit offers 4 DEF and 4 INT, with increased damage at low HP. A map event prompts the player to equip it. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Bara Dunque/data/Map001.json#ev1`). A map event presents a battle menu and illustrates an exchange of damage through event text. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Bara Dunque/data/Map001.json#ev2`).
- **BC - Battleback Scaling is ignored** (RPG Maker MV/MZ, retained 2023, `1dd5403a7a`). Battleback Scaling bug reproduction; one map and only three plugin-condition commands.
- **ChronoEngine** (RPG Maker MV/MZ, retained 2023, `fab6b1c0b1`). MOG Chrono Engine sample with bundled credits and terms.
- **Crystal Portraiture** (RPG Maker MV/MZ, retained 2023, `b769459eb8`). One-map portrait test with three lorem ipsum lines.
- **DUNGEONQUEST** (RPG Maker MV/MZ, retained 2019, `fb035e8e2e`). Two maps, default MV cast, no dialogue or comments.
- **E&MC - Page Conditions are Weird** (RPG Maker MV/MZ, retained 2023, `64ae6ac361`). Page Conditions bug reproduction; one map and only three plugin-condition commands.
- **EMTY TEMPLATE** (RPG Maker MV/MZ, retained 2025, `767f5d3156`). EMTY TEMPLATE path, AnimationsShowdownTemplate title, one map, zero dialogue or comments.
- **Forgotten Sunrise** (RPG Maker MV/MZ, retained 2019, `c1bca05fef`). MV build has two maps, default MV cast, no dialogue or comments; legacy project reviewed separately.
- **HUMBLE BUNDLE 3** (RPG Maker MV/MZ, retained 2025, `1e7600fe0c`). Stock Project1 title and MZ cast, two maps, zero dialogue/comments.
- **jos-fighter** (RPG Maker MV/MZ, retained 2026, `a27ef11740`). Jo_Fighter Test; its only two dialogue commands prompt actor-versus-actor or actor-versus-enemy sparring.
- **JS_LoRezVisu** (RPG Maker MV/MZ, retained 2020, `f996990d47`). LoRez VisuStella fixture repeats the baseline sample’s Hudell and Battle Arena events.
- **LeTBS_0772B** (RPG Maker MV/MZ, retained 2019, `303a56134d`). Versioned LeTBS plugin sample, with mission-board tutorial and plugin mini-labels.
- **LeTBS_0772B 3D** (RPG Maker MV/MZ, retained 2020, `da08c6d29f`). Versioned LeTBS sample with 3D setup and same opening tutorial as baseline.
- **LMBS_v0_32** (RPG Maker MV/MZ, retained 2023, `9ee7e89cf7`). MOG Final MV LMBS 0.32 Beta demo with credits and terms, three maps and zero dialogue.
- **metroidvania-25d** (RPG Maker MV/MZ, retained 2026, `3f7c1087d0`). The Gallery chest grants Feather Boots for an extra midair jump. (`V:/Projects/testbeds/scenarios/metroidvania-25d/data/Map004.json#ev1`). The Armory chest grants Slide Greaves and explains the slide input. (`V:/Projects/testbeds/scenarios/metroidvania-25d/data/Map007.json#ev2`). The Throne Room event marks the Warden’s defeat. (`V:/Projects/testbeds/scenarios/metroidvania-25d/data/Map009.json#ev4`).
- **MOG_Master_MV** (RPG Maker MV/MZ, retained 2023, `0a047d219d`). MOG_Master_MV, versioned Master Demo title and bundled credits.
- **MV3D-master** (RPG Maker MV/MZ, retained 2019, `f34909c7ff`). MV3D-master sample with default heroes and tutorial fairy explaining the demo.
- **mv3d-project 8** (RPG Maker MV/MZ, retained 2022, `9f26455cf7`). MZ3D-style collision and perspective test. Its Crawler Dungeon sign also appears in the baseline camera sample (f34909c7ff).
- **MZ 1** (RPG Maker MV/MZ, retained 2020, `d43c254ea0`). Version label, stock MZ cast, one map, no dialogue/comments.
- **mz3d-rewrite preview-build-2** (RPG Maker MV/MZ, retained 2025, `5a47e7f358`). The Perspective Fairy menu lets the player switch among normal, first-person, isometric and 2D views. (`G:/Meu Drive/SeraphCircle - RPG Maker/MZ/mz3d-rewrite preview-build-2/data/CommonEvents.json#1`). The large map tests door collider and interaction boxes, including tile-preset and explicit box dimensions. (`G:/Meu Drive/SeraphCircle - RPG Maker/MZ/mz3d-rewrite preview-build-2/data/Map004.json#ev7-9`).
- **OctoPack Sample Project** (RPG Maker MV/MZ, retained 2019, `dd2d4e6934`). OctoPack Battler Sample Project title and stock MV party with job examples.
- **Olá Tio Zé Luis** (RPG Maker MV/MZ, retained 2020, `f7fbd598db`). A slime introduces itself as a test and tells the editor where to change the text. A second event challenges the player to fight, and a third experiments with meowing. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Olá Tio Zé Luis/data/Map001.json#ev1`). A character directs the player to a wealthy man for money, then asks the player to spend it with her. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Olá Tio Zé Luis/data/Map001.json#ev4`). The wealthy man’s branching conversation grants gold and includes a joke about a wig bought at Proplastik. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Olá Tio Zé Luis/data/Map001.json#ev5`). A dog barks and asks the player’s name. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Olá Tio Zé Luis/data/Map001.json#ev6`).
- **PreB** (RPG Maker MV/MZ, retained 2023, `271d07eb59`). Variable-debug messages and Page Conditions plugin testing.
- **Project1** (RPG Maker MV/MZ, retained 2019, `3a69c76c33`). The Scene StateMachine event prototypes combat actions through separate event pages and branches, including Attack, Healing and Detox. Comments also label Haste, Preraise, Windblade, Explode, Energy Net, Meteor Rain, Delay, Curse, Weaken and Drain. (`G:/Meu Drive/SeraphCircle - RPG Maker/MV/_Dormant/Project1/data/Map003.json#ev5`).
- **Project1 (DEV 2023)** (RPG Maker MV/MZ, retained 2023, `73ad8ffff7`). Stock MZ development seed, one map, no dialogue/comments.
- **Project2** (RPG Maker MV/MZ, retained 2020, `e03a3ea451`). Stock Project2 title and cast, one map, no dialogue/comments.
- **RPG Maker Gacha** (RPG Maker MV/MZ, retained 2019, `c0fb96fb61`). Battle difficulty debug prototype. The native event text displays the selected difficulty.
- **SERAPH CIRCLE ANIMATION** (RPG Maker MV/MZ, retained 2025, `69444beebb`). Animation fixture with stock title and cast, two maps, zero dialogue/comments.
- **SRPG** (RPG Maker MV/MZ, retained 2019, `602fcdfb15`). SRPG Engine MV sample with a Japanese test battle and plugin setup comments.
- **SRPG Engine MV and DynamicAction 1.32Q + BONUS** (RPG Maker MV/MZ, retained 2020, `0aecc2ae63`). SRPG Engine MV and DynamicAction plugin demo, same Japanese test battle as baseline.
- **SRPGgearMZ-EN** (RPG Maker MV/MZ, retained 2024, `3660cb7551`). SRPGgearMZ Sample Game; inspected comments explicitly describe sample traps and demo plugin setup.
- **support-trailer** (RPG Maker MV/MZ, retained 2026, `e2cdd9cf99`). MEMORIA trailer stage with a single map and no event text.
- **The Frozen World** (RPG Maker MV/MZ, retained 2026, `87cb1a4bd3`). Frozen World battle fixture. The full extract has no dialogue and the event text comments cover battle controls.
- **VBE - Subfolders Don't Work** (RPG Maker MV/MZ, retained 2025, `1c79829f74`). Subfolders bug reproduction, template title, one map, zero dialogue or comments.
- **VisuMZ_Sample_Game_Project** (RPG Maker MV/MZ, retained 2024, `357ac21022`). VisuMZ_Sample_Game_Project with VisuStella title, default lead and sample Hub/Battle Arena events.
- **VisuMZ_Sample_Game_Project** (RPG Maker MV/MZ, retained 2020, `a537d5bcc0`). VisuMZ_1.07_MZ3d sample setup; same opening events as the VisuStella sample.
- **WP - Element Bonus displays as enemy Weakness** (RPG Maker MV/MZ, retained 2023, `0fd1af1c53`). Element Bonus bug reproduction, template title, one map, zero dialogue or comments.
- **I don't really know** (RPG Maker VX, retained 2025, `305df73887`). Matching VX cache contains one default map and an empty event-text section.
- **Project1** (RPG Maker VX, retained 2024, `e82685fe08`). The cache header names this VX copy and shows one default map with no event text.
- **Project1 (RESTORE 2018)** (RPG Maker VX, retained 2018, `60e7981f17`). Matching VX cache contains one default map and an empty event-text section.
- **TDS Lufia II - Rise of the Sinistrals CMS ver 1.0** (RPG Maker VX, retained 2019, `a7bbdec165`). Game.ini identifies the TDS custom menu system demo. The matching dump has one Shrine of Vengeance map and no event text.
- **[VXA]FPLE_Ace_1_5** (RPG Maker VX Ace, retained 2019, `c43f1ce7c6`). FPLE Ace geometry example; Map001 test comments and no dialogue.
- **Basic** (RPG Maker VX Ace, retained 2025, `439d701b0e`). The matching cache has one default map and an empty event-text section.
- **corridorrrr** (RPG Maker VX Ace, retained 2022, `de129f8f6d`). Cached extraction contains one default map and an empty event-text section.
- **Falcao Pearl ABS Liquid Espanol** (RPG Maker VX Ace, retained 2012, `e0f096f4c3`). Map002 Demo credits Falcao and directs players to study how the Pearl ABS sample was built. Its dialogue is demo instructions and example interactions.
- **GTBSv2_4_Release1** (RPG Maker VX Ace, retained 2014, `8c505331c7`). GTBS 2.4 tactical-versus-normal battle sample. TradeCity credits MGC for its renderer.
- **Imperial Action System II Demo** (RPG Maker VX Ace, retained 2012, `6a53538174`). Map001 introduces itself as the Imperial Action System II demo and lists the control bindings. The other maps demonstrate the event commands.
- **Master_11_3** (RPG Maker VX Ace, retained 2015, `cf7bd5310f`). Game.ini titles it Master Demo 11.3 and Resources.txt credits Moghunter for RGSS and menu graphics.
- **Menus_1_0** (RPG Maker VX Ace, retained 2014, `665daf499c`). Menus Demo; Map001 credits demonstration prompt only.
- **Playground** (RPG Maker VX Ace, retained 2026, `904e883a49`). The only four event lines are dialogue test prompts and dummy strings.
- **Project1** (RPG Maker VX Ace, retained 2019, `85f89efd59`). Queue-ID dump confirms one default map and no event text.
- **Project2 (DEV 2023)** (RPG Maker VX Ace, retained 2023, `1df2b76bdb`). The matching cache has one default map and an empty event-text section.
- **rigna** (RPG Maker VX Ace, retained 2019, `ddc5c09ae8`). The two maps are MAP001 and [M7]Battle and the event-text section is empty.
- **Schala_2_0** (RPG Maker VX Ace, retained 2019, `221b134fa6`). Schala Battle System demo. Map019 dummy boss dialogue and stage/tool prompts only.
- **U_Hud_Classic** (RPG Maker VX Ace, retained 2013, `4245889b5a`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_FMA** (RPG Maker VX Ace, retained 2013, `9ad17bbcbe`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_Madoka** (RPG Maker VX Ace, retained 2013, `852a2683c7`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_Mio** (RPG Maker VX Ace, retained 2013, `1cc7f0c6e9`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_Rorona** (RPG Maker VX Ace, retained 2013, `28a2a77ee2`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_Touhou** (RPG Maker VX Ace, retained 2013, `312d5c5527`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **U_Hud_Zelda** (RPG Maker VX Ace, retained 2013, `f0fbef6bf3`). Game.ini titles it MOG - Ultima Hud. Map001 Sample contains dummy interpreter dialogue and the Disable Hud / Enable Hud choice.
- **XAS ACE** (RPG Maker VX Ace, retained 2019, `84aa750adf`). Game.ini names the XAS Hero Edition ACE beta. Map002 offers tool or battle demonstrations, followed by control and equipment tutorial maps.
- **orktest** (Unity, retained 2021, `6f46360463`). Unity product orktest contains only a SampleScene and ORK Framework and Gizmos assets.
- **ORKTest2** (Unity, retained 2021, `4084002cbf`). Unity product ORKTest2 has SampleScene and ORK tutorial scenes and resources.
- **MyProject** (Unreal Engine, `874c6fa088`). Content uses the stock ThirdPersonBP, Mannequin, Geometry and StarterContent folders, including ThirdPersonExampleMap.
- **MyProject2** (Unreal Engine, `a49549c1b9`). Content is the ThirdPersonCPP template with Mannequin, Geometry and StarterContent folders.
- **WRPGE English 2.24Z Full Package** (WOLF RPG Editor, `66c999dcfb`). Packaged WOLF RPG Editor sample, identified in its included manual.

## Owner-identified engine tests

- **RPG Architect** (32b4d87123). Jo identified this as an engine test on 2026-11-29 (lore/jo-answers.md). Project marker: `G:/Meu Drive/SeraphCircle - RPG Maker/RPGArchitect/RPG.project`.
- **Pixel Game Maker MV Project1** (4e4410a97a). Jo identified this as an engine test on 2026-11-29 (lore/jo-answers.md). Project marker: `G:/Meu Drive/SeraphCircle - RPG Maker/PGMMV/_Dormant/Project1/Game.pgmproject`.
- **RPG Paper Maker Goggogg** (28ef25cd4e). Jo identified this as an packaged engine test on 2026-11-29 (lore/jo-answers.md). Project marker: `G:/Meu Drive/SeraphCircle - RPG Maker/RPGPaperMaker/Goggogg/game.rpm`.

- **CRTV** (Unity, `3c3355cbac`). The only non-metadata asset is `G:/Meu Drive/SeraphCircle - RPG Maker/Unity/CRTV/Assets/Scenes/SampleScene.unity`. The scene has the default object labels “Directional Light” and “Main Camera”.

- **Sem título** and **1st Project** (GB Studio, `618faa185d` and `5d77039127`). Their event text contains the same 126 distinct lines, including the welcome to GBStudio and the sage’s documentation link. Sources: `G:/Meu Drive/SeraphCircle - RPG Maker/GBStudio/Sem título/project/scenes/path/parallax_example/actors/sign_post.gbsres` and `G:/Meu Drive/SeraphCircle - RPG Maker/GBStudio/_Dormant/1st Project/1st Project.gbsproj`.

- **Sem títuloo** (GB Studio, `beb0585188`). The project has the same 126 distinct event text lines as Sem título and 1st Project. The Dream scene, including “Huh?” and “I guess it was a dream…”, also appears in the sample (`G:/Meu Drive/SeraphCircle - RPG Maker/GBStudio/Sem títuloo/project/scenes/dream/scene.gbsres`).

- **SSSS** (Unity RPG Maker Unite, `9cb2b084d5`). Chapter, section, battle-event and common-event indexes are empty. The only map event contains a terminator and no text commands (`G:/Meu Drive/SeraphCircle - RPG Maker/Unity/SSSS/Assets/RPGMaker/Storage/Event/JSON/Event/8fe6beea-a67d-42b1-a648-f0d508f7bb69-0.json`).

- **4HOL** (RPG Maker 2003, `b3d50d8d3c`). The native map and database inspection found no authored text, event commands or files in the five checked graphics folders (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/4HOL`).

- **Brave Change** (RPG Maker 2003, `8f31f56d1f`). The evented class panel previews Cleric and Adventurer stats and loads custom job and UI pictures. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/Brave Change/Map0002.lmu#ev0001`). A separate event uses successive string-picture commands and waits to animate an examination of the floor. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/Brave Change/Map0002.lmu#ev0002`).
- **SDEZVA** (RPG Maker 2003, `6fdd23b7f6`). Five map events named MON call into a monster movement setup. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/SDEZVA/Map0002.lmu#ev0001-0005`). The MonCEV common event combines variable control, event movement and a wait. The database also names individual monster ID and step variables. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/SDEZVA/RPG_RT.ldb#CE0011`).

- **Tormenta** (RPG Maker 2003, `0e4479b46a`). The full extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.

- **gay duel** (RPG Maker 2003, `efd690b811`). The full extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.

- **newpa** (RPG Maker 2003, `2ad150d7ca`). The full extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.

- **the gay cavern** (RPG Maker 2003, `c32c81ac91`). The complete extract and converted native map/database contain no authored dialogue or event commands. No files in Picture, CharSet, FaceSet, System or Panorama.

- **platformer** (RPG Maker 2003, `dc06c2aafb`). The platformer implements jumping through conditional common-event commands and coordinate variables. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/platformer/RPG_RT.ldb#CE0003`). Separate common events read tiles below, above, right and left. Other events handle movement, stances and picture frame timing. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/platformer/RPG_RT.ldb#CE0005-CE0008`). The project preserves a Water character sheet and numbered picture frames. (`G:/Meu Drive/SeraphCircle - RPG Maker/2003/_Dormant/platformer/CharSet/Water.png`).
