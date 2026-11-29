# Jo's answers (apply these)

_doc: Answers Jo gave to Claude in chat, recorded verbatim in substance. Each one is an instruction to apply to pages and the queue. After applying one, strike through the matching line in `lore/questions-for-jo.md` with "Answered <date>: see jo-answers.md", and mark it applied here. Read this file at the start of every session._

## 2026-11-28

- [x] **Provolone ending: both are true, in different contexts.** Lisa destroying the world as the complete ending is canon **in Ruins of Provolone** (put it in that project's `## Per-project canon`). The "unreachable draft" is the **development fact about Provolone** (put it in Provolone's development history, not its in-world canon). This is not a supersession: remove the conflict flag and keep both, each scoped.
- [x] **Maria: separate characters.** The keeper of Wanedhu's Laboratory (chronology §2.8) and Silencio's librarian are different people. Give them separate pages (or entries), and don't merge them. Note on both: "Maria" is a name with personal significance to Jo (Jo's mother's name). Record this as a naming note on the characters only. It's a real-person fact, so it never goes outside the repo and isn't expanded beyond that one line.
- [x] **Gabriel: not the same.** Eir's scholar friend in FRONTIER is a different character from the Gabriel under Strangely You. Keep them separate pages, titled with a project qualifier if needed ("Gabriel (FRONTIER)").
- [x] **Knife / Prince Ghoulash: project not decided.** Possibly Provolone-related. Leave `projects` empty and add a line to both pages: "Project not yet settled (Jo, 2026-11-28); possibly Provolone-related. Knife appears as 'Outlaw Diva' in the provolone-psx build." Link the provolone-psx appearance as an appearance, not as canon.
- [x] **Provolone 3: merge the pages; the cancelled plan gets its own page** (Jo, 2026-11-28; this replaces the earlier "plan in history" note).
  - Merge `project--pray-to-provolone` into `project--provolone-3-pray-to-heart`, with "Pray to Provolone" and "Provolone3: ~Pray To Heart~" as aliases. Archive the merged file, log it in `lore/renames.md`, and retarget links and `projects` values.
  - Create a separate page, **"Pray to Provolone (scrapped)"** (type project, `subtype: cancelled`), for the cancelled standalone plan in chronology §2.10 (Fiel unaware he is Seraphine re-embodied, Seraphine praying her form into Fiel, Coeur's murder attempt, the Lily Palace). Link it ABSORBED_INTO → Strangely You and RELATED_TO → Provolone 3 ~Pray to Heart~. Mention it in one line in the merged page's development history.
- [x] **Test-project rule** (Jo, 2026-11-28): a project counts as a test only when **all** of these hold: stock cast, two maps or fewer, and no authored text. Verify all three from the extract before applying it.
- [x] **Document tests and copies anyway, briefly.** Non-lore projects (engine and battle tests, MZ3D camera-demo copies, system fixtures) are still worth recording for what they were testing. Don't make them lore pages. Keep one page, **`other--experiments-and-testbeds`**, with one line per project: name, engine, year if known, what it tested or explored (from comments, map names and plugins), and its queue id. Rows already skipped as tests or demos should be added there too. They stay `skipped`, with the note pointing to that page.
- [x] **Rubi / Rubi Type-S** (Jo, 2026-11-28): Rubi is **Ocean's game**, and Jo also worked on it. **Type-S means "Type-Seraph"**: Jo's attempt to polish it. Unblock both. Harvest Rubi as a collaboration (canonicity `collaboration`; credit Ocean as the original author; no real-person page beyond a name), and attribute to Jo only what differs in Type-S. Compare the two extracts and cite Type-S for Jo's changes.
- [x] **Var23 is not a discrepancy** (Jo): Var23 holds a string, and that's all. Close the Var23 question and remove any "unresolved/discrepancy" wording about it from the pages.

### Provolone 3: options put to Jo
The wiki has two overlapping project pages, `project--pray-to-provolone` and `project--provolone-3-pray-to-heart`. The MZ game folder "Pray to Provolone" is titled "Provolone3: ~Pray To Heart~" in its System.json, with Fiel and Coeur in its cast, so they are likely the same project. Separately, Strangely You chronology §2.10 describes a planned standalone Provolone 3 that was cancelled and absorbed into Strangely You:
- Fiel, 16, is unaware he is a re-embodiment of Seraphine;
- Seraphine prays her form into Fiel;
- Coeur, an R-Series figure, tries to murder Seraphine at the climax;
- the Lily Palace setting.

The question is where that cancelled plan lives.

- [x] **Craze's documents are not Jo's** (Jo, 2026-11-28): BLEEDING BLOOD (c89bcc53c8), Ghosted (b077d5bc14), Heroing (3dbbb53d4a), Twelfth House (e57fed3a3a), Wampyr Gam / Menschwerdung (9ad13e98fe) and Arcane Mist (fe75ca817f) were written by Craze and shared with Jo. Set each `skipped --note "third-party: Craze's work shared with Jo (Jo, 2026-11-28)"`. Remove any claims or page text taken from them, and close their questions.
- [x] **Heat Gate is Jo's idea, written by an AI** (6602dadf70): the premise is Jo's (prompted), but the prose is an AI chat reply. Harvest only the premise-level ideas (title, setting Aethel and Furnace Town, cast concept, core loop) with authority 3 (derived), on an `idea` or project page marked "AI-drafted from Jo's prompt". Don't quote its prose as Jo's writing.
- [x] **Mana / Royal Thief Pratima are Jo's work on the EasyRPG RTP** (game 53ea3eba49, outline 0d60465326): Jo was working on the EasyRPG RTP (the open-source replacement RTP), and these use its default characters Mana and Jack. Unblock both. Record them as Jo's contribution to the EasyRPG RTP: one project page "EasyRPG RTP (Jo's work)" with canonicity `collaboration`, holding the Royal Thief Pratima / Mana's Story material. The RTP characters themselves belong to the EasyRPG project, so don't treat them as Jo's original characters.

### Game answers (Jo, 2026-11-28)
- [x] **Correction to the test rule: a stock cast is not evidence.** Jo's games often bypass the default cast with common events and evented systems. A project is a test only when the **full** extract (maps, common events and troops) has no authored text *and* no custom evented systems. Read the whole extract, not a sample. Example: triage called Crawling Quest "only a lock prompt", but its Intro map has a class-selection opening ("You have selected the brave knight! … go forth and save our princess!").
- [x] **FINAL FANTASY 1** (97dae4032d): a custom spiritual retelling of FF1 with fully original graphics and setting. **Jo's own work**: harvest it.
- [x] **ProjectTABUA** (907e5430f6), **RM2k3MVFF** (c3e2fb3030): Jo's own text. EVILGOD is RPG Maker canon (a nod), and "Mystic Town Mysidia" is a nod too. Harvest.
- [x] **Full Frontal SaGa / RPG Maker Mystic Quest** (256ee7ec40): fully original Jo project; the name is a cheeky nod, and it is *not* a fan game. Harvest.
- [x] **SaGa1** (2724f63824): Jo leans yes (reinterpreted that game several times). Harvest the authored layer, marked "reinterpretation".
- [x] **MV3D-master** (b0cc391d2f): a Jo Breath of Fire fan game. Harvest as a fan game.
- [x] **Parasite Ribbon Turn Based Game** (35145f2863): both a fan project and a mechanics test. Harvest briefly, and log it on the testbeds page.
- [x] **pe-day4** (77834d00cc): all Jo's, but the dialogue is AI-generated, non-canon and story-irrelevant; it's a tech demo. Log it on the testbeds page only, with no lore claims.
- [x] **Apocalyptica** (c15883ca5a) + **Gaypocaliptica** (cd21201bcd): one project. Harvest Apocalyptica, and diff Gaypocaliptica as a branch of the same project.
- [x] **Mystic Sunrise** (7edb0520dd): **Ocean's work**, which Jo worked on; not related to Forgotten Sunrise. Treat it like Rubi: a collaboration, credit Ocean, attribute only Jo's identifiable changes.
- [x] **Dungeon Quest** (77fcfdee99): **the third-party RM2k game that Crawling Quest reimagines** (Jo, 2026-11-28). Skip it as third-party. Record it as Crawling Quest's source (a `work` page if a title or credit is found in it), and link Crawling Quest INSPIRED_BY it.
- [x] **Donjon Fantastic 1.0** (1ecc1de36b): **Jo's own work** (confirmed). Unblock and harvest.
- [x] **Project1 (LV4)** (5991b17da3): Jo's own; possibly an early iteration of Antiqua 2003. Harvest, linked to Antiqua.
- [x] **Antiqua2003** (dc274c2099): a full game, not a system test. Harvest fully.
- [x] **GBCGB** (92a41563b6): a test of GBC presentation on 2k3 that didn't go far. Testbeds page.
- [x] **Another Card** (be30177b9f) / **DUNGEON CRAWL** (e573393314): likely two versions of one design. One entry, with both cited.
- [x] **Bullet** (da0ab729a7), **Silent Gun** (ca8cb4bb4c): likely systems only. Testbeds page, after a full-extract check.
- [x] **HallwaySim** (0b3d8b2975): inspired by *RUINA: Fairy Tale of the Forgotten Ruins*; never got far. Testbeds page, noting the inspiration (RUINA is a `work`).
- [x] **thing** (e6b014ab61): a **very early draft of Records in Blue** (Jo). Philia's custom battle and menu system, with lots of custom graphics and a custom presentation style. Harvest it into Records in Blue's development history (an early prototype). Note the custom art and presentation as a design fact, even though the event text is mostly UI.
- [x] **Crawling Quest** (620e615987): a Jo fan game / reimagining of an RM2k game whose name Jo has forgotten. The cast (Albert, Vance, Craise, Zack, Arthur, Ardis, Fey-Lin, Alyssa, Mia) is the **RM2k3 default cast**, so it is not evidence of a link to *thing*. Harvest briefly as a fan reimagining (class-select opening, princess rescue). Add a question to `questions-for-jo.md` only if the source game can be identified from in-game text.
- [x] **Lessons for triage:**
  - Learn the RM2000/2003 default actor names (Albert, Vance, Craise, Zack, Arthur, Ardis, Fey-Lin, Alyssa, Mia, and others in RPG_RT's stock database), so a shared stock cast is never read as a link between projects.
  - Event text misses visual work. Check `Picture/`, `CharSet/`, `FaceSet/`, `System/` and `Panorama/` for non-RTP files. Custom graphics and presentation are evidence of an authored project, and a design fact worth recording.
- [x] **Saraba** (25603a3d62): a **Thestra Studio test project** (Jo). It's not RPG Maker: `TS/` is the Thestra Studio engine folder. Log it on the testbeds page (engine Thestra Studio), along with LoRezCBS 2k3's link to it. No lore harvest.
- [x] **LoRezCBS 2k3** (95926560ed): a test connected to Saraba. Testbeds page.
- [x] **Fabula Dracula** (685347ba0e), **halberd** (e375f594a6): fully Jo's, a jam game. Harvest.
- [x] **DUNGEON EXPLORE** (ee477d1ed4): likely fully Jo's. Harvest, marked "attribution likely".
- [x] **MZ3D 1.0** (e09cd3265a), **NIS Ameraph Circle** (c2f28447a0), **Bara Odyssey** (48b6fda1ea), **HIKARI TO YAMI NA SENSHI** (4f05845ed3), **music video** (f804f5b5fc): various original Jo things on the MZ3D base. Harvest what's original; document briefly at least.
- [x] **Odd Roguelike** (1807f9934b), **RPG MAKER GACHA** (1bbd769744), **Mothersea** (49aade5740), **craze 2025** (585d6de570): various original Jo things. "Craze games" is Jo's own label for many projects (Craze is a big inspiration), so the name does **not** mean Craze authored it. Harvest.
- [x] **For future questions:** always link the folder (full path) and quote a few lines of evidence. Jo shouldn't have to scroll up to answer.

### Answers 2026-11-29
- [x] **Gabrie** is unrelated to either Gabriel. Keep three separate entries; no merge.
- [x] **Strangely You raising-sim opening:** neither is canon. The game was never settled, so both are possible openings; Jo leans towards hatching. Keep both under design notes as alternatives, with hatching noted as Jo's preference. Close the conflict.
- [x] **Frontier Star mayor:** both names are right. **Roushi** is the "original Japanese name" and **Rohden** the "localized name", part of the game's meta "HD remaster" concept. Record both, explaining that conceit. Also fix this question's queue link: it pointed to `MZ/One Frame World/VisuMZ_Sample_Game_Project`; find the real Frontier Star source row.
- [x] **Judgement Bolt is Thunder.** Fire is superseded; no separate build.
- [x] **Hichaukitoden Summoner Mana:** the entry's description follows the **live** design (free travel, expedition mana spent in battle). Add a **"Design history"** section that keeps every earlier version (per-step mana cost and so on), each dated and cited. **Make this the general rule for design facts that changed over time: live version as the description, history in its own section.**
- [x] **EMDEmake** (1a75cf6616): Jo's own. Harvest it.
- [x] **NES Game** (63be2e577f): Jo's own spell-combination prototype. Harvest it.
- [x] **Real Time Phantasia / LMBS_0_8B** (3c97341774): Jo's own scenes. Harvest them, crediting the LMBS engine base.
- [x] **Star Island** (5a684a400f): an early version of **Owl's Nest**. Harvest it into Owl's Nest's development history.
- [x] **Owl's Nest** (783cd74c47): a **major collaboration with equal ownership**. Jo was **co-director**, and the game is as much Jo's as Rafael Farinha's. Credit both as co-directors (canonicity `collaboration`). Treat it as a first-class Jo project: full harvest, its own project page with prominent credits, and Star Island as its development history. Rafael Farinha gets no real-person page beyond the name in credits.
- [x] **Recarol** (84b5d0ebf7): fully Jo's, including Carolyne. Harvest it.
- [x] **RTP First Person RPG** (430a308c02): fully Jo's work on top of RTP and third-party material. Harvest it, crediting the third-party bases. ("Solais" was the agent's label; check what it refers to before using it.)
- [x] **Swap In The Middle With You** (397192a6d6): Jo's work. Harvest it.
- [x] **RTP Ocean** (c27f5205cf): contains Jo's work. Harvest Jo's parts.
- [x] **Mystic Bell Saga: Drustan Geterix** (e3053c5a20): a *Swap In The Middle With You* game-jam entry made by someone else and **reworked by Jo**. Credit it as a collaboration and attribute only Jo's rework; link it to Swap In The Middle With You.
- [x] **Subterranean Starfield** (eea4b75563): **Archeia's game**. Skip it as third-party, with credit.
- [x] **Vagrant Crawler 01 / Luna Engine FPRPG** (5961f95552): Jo's. Harvest it.
- [x] **RPG Architect** (32b4d87123): Jo's engine test. Testbeds page only.
- [x] **PGMMV Project1** (4e4410a97a) and **RPG Paper Maker Goggogg** (28ef25cd4e): engine tests. Testbeds page only.
- [x] **SRPG95 [New Game]** (368ca1a9fd): Jo's work. Harvest it.
- [x] **Still to inspect yourself — Jo expects the system to read these, not ask:**
  - Unity 120 degrees, SSSS and CRTV ("worth a look");
  - Yodel and SRPG95 新規ゲーム (Jo is unsure);
  - all GB Studio projects (Sem título, Sem títuloo, 1st Project).

  Build or use a text reader per engine, as follows:
  - **GB Studio:** `project.gbsproj` plus `project/scenes/**/*.gbsres` and `*.gbsres` scripts are JSON. Pull every `text` / dialogue argument of event commands (EVENT_TEXT, EVENT_CHOICE and so on), the scene names and the actor names.
  - **Unity:** `Assets/**/*.unity` and `*.prefab` (YAML: TextMesh and TMP `m_text`, `m_Name`), `*.cs` string literals, and `*.txt`/`*.json` TextAssets. Skip the Library/ and Packages/ folders.
  - **SRPG95:** look for its data and script files; if they're binary, report what format they're in.
  - **Yodel:** list the folder and read any text, script, subtitle or design files.

  Add each reader to `lore/extract_game.py` (or as `lore/extract_<engine>.py`), with a docstring. Then decide from the evidence: harvest, log as a test, or ask Jo **with quoted lines and the path**.
- [x] **XP Project1** (2edaead279): **Jo's own, but silly** (Jo's word). Harvest it briefly as a lighthearted project, and don't build canon on it.

## Follow-up answers — 2026-11-29

- [x] [e3053c5a20] Mystic Bell Saga is a joint project. Jo does not recall which individual changes were Jo’s.
- [x] [fe62498eb3] Jo believes 120 degrees is a bundled sample and is unsure.
- [x] [62ed211312] Jo does not think Jo did audio on Yodel. Leave the audio uncredited in the wiki.
- [x] [ba090288e0] Jo thinks the Japanese SRPG95 Fort Abelessa build is a sample.
