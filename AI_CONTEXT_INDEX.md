# AI Context Index — *The Black Warrant* (Godot 4.8-Only Edition)


## Volume LXXII — The Ledger of Borrowed Voices
- Authoritative retrospective manuscript: manuscript/character-development/expanded-journeys/72-the-ledger-of-borrowed-voices.md
- Player-facing Royal Archive abstract: black_warrant_godot/data/story_cards.json (ext_1099)
- Existing dossier links: black_warrant_godot/data/characters.json — aveline_dorr, halric_sorne, kerran_vale, mira_solen, edwyn_marr, gideon_marches via archiveRecordIds; each primaryArchiveRecordId remains unchanged.
- Presentation: existing black_warrant_godot/ui/screens/character_dossier_book.gd and sovereign_archive.gd; no new screen or rendering system.
- Authorial references: docs/CHARACTER_ARC_BIBLE.md, docs/CHARACTER_RELATIONSHIP_MATRIX.md, docs/CHARACTER_VOICE_GUIDE.md.
- Regression: black_warrant_godot/tests/test_volume_lxxii_borrowed_voices.gd and test_dossier_archive_integrity.gd; cumulative Archive count is 1,100.

Six biographies and four past-history cycles examine representation/consent, judicial delay, custody/source independence, registration/endorsement and communication/mandate. The links are institutional and causal, not a master conspiracy or universal shared knowledge. The public abstract does not expose Kerran's private working copy, Mira–Gideon private correspondence or author-only motives. No CampaignState field, dispatch, choice, Chronicle event, relationship delta, NPC memory, player outcome, new NPC, scene, quest, mission, location, route, office, resource, legal finding or save migration is added; save version remains 6.

## Volume LXIX — The Histories Beneath the Seal
- **Authoritative retrospective biography:** `manuscript/character-development/expanded-journeys/69-the-histories-beneath-the-seal.md`
- **Royal Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1093`)
- **Existing dossier links:** `black_warrant_godot/data/characters.json` (`archiveRecordIds` on sixteen existing characters)
- **Regression coverage:** `black_warrant_godot/tests/test_dossier_archive_integrity.gd`

Four past-history cycles cover the Ledger of the Missing; Odran, Severic and Cassian's different relationships to information and leverage; a limited pre-campaign Isolde–Maerwynn archival comparison concerning a register unrelated to the elder-branch charter; and the independent betrayals by Soren Halvek, Othren Malrec and Dacien Rhyve. A comparative coda covers Darius, Roderic, Veyra, Haldor and Ilyan. This is read-only historical biography, not a campaign chain: no CampaignState field, dispatch, choice, Chronicle event, relationship delta, player outcome, or save migration is added. Keep Cassian's protected inquiry, Vane's two-lesson limit, all family chronology, offices, forces, legal boundaries and player agency intact. Roderan, Elira, Vane, Soren, Othren and Dacien do not become new active NPCs.

Consult this map after `AGENTS.md` and `GEMINI.md` to jump directly to authoritative files without scanning the whole repo.

## Authoritative Engine & Launch
- **Sole Game Engine:** `black_warrant_godot/` (Godot 4.8 Vulkan Forward+, GDScript 2.0)
- **One-Click Windows Launcher:** `PLAY_BLACK_WARRANT_3D.bat`
- **Architecture & Error Memory:** `black_warrant_godot/ARCHITECTURE.md`, `black_warrant_godot/KNOWLEDGE_BASE.md`, `black_warrant_godot/VISUAL_STYLE.md`

## Halvar / The Ice-and-Blood Reckoning
- **Authoritative story:** `manuscript/character-development/expanded-journeys/47-the-ice-and-blood-reckoning.md`
- **Campaign state, seven dispatches and save migration:** `black_warrant_godot/scripts/campaign_state.gd`
- **In-game dossier and dispatch choices:** `black_warrant_godot/scripts/main_ui.gd`, `black_warrant_godot/ui/hud/campaign_hud.gd`
- **Single 15-person actor and legacy migration:** `black_warrant_godot/src/strategy/campaign_party_manager.gd`, `black_warrant_godot/src/overworld/world_party_sim.gd`
- **Regression suite:** `black_warrant_godot/tests/test_halvar_reckoning.gd`

The chain starts no earlier than Day 15, after the existing Day 14 Counter-Watch dispatch; it leaves Harrow alive and the Warden unnamed at the end of the initial seven stages. Keep Halvar's existing injuries and private Domain-border oath, exactly fifteen Unpardoned places, zero Black Banner enlistment, and Rovan III's non-involvement in Arveth-era crimes. Do not add a parallel quest, relationship or secret-memory engine.

## Isolde–Maerwynn / The Lion and the Ledger War
- **Authoritative conditional story cycle:** `manuscript/character-development/expanded-journeys/50-the-lion-and-the-ledger-war.md`
- **Campaign dispatches, choice costs, obligation ledger and save-compatible state:** `black_warrant_godot/scripts/campaign_state.gd` (`valedorn_rivalry`)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1060`)
- **Regression coverage:** `black_warrant_godot/tests/test_valedorn_rivalry.gd`
- **Existing generic presentation:** `black_warrant_godot/scripts/main_ui.gd`, `black_warrant_godot/ui/hud/campaign_hud.gd`

Five stages are first eligible on Days 36, 306, 576, 846 and 1,116, and wait until the seven-stage Halvar Reckoning is resolved. The obligation ledger records only selected, bounded commitments. Do not add a parallel quest or relationship system, infer a vote from support or expenditure, deploy the full 1,600 Solmere sworn household, or treat the three archival records as independent witnesses. Charter provenance, legal effect and High Throne Recognition remain unresolved; four of seven Electors are still required.

## Mahir–Lucien / The War of the Black Stair
- **Authoritative conditional story:** manuscript/character-development/expanded-journeys/52-the-war-of-the-black-stair.md
- **Six-stage CampaignState dispatches, physical stock costs, obligation ledger and save-compatible state:** black_warrant_godot/scripts/campaign_state.gd (black_stair_rivalry)
- **In-game Archive record:** black_warrant_godot/data/story_cards.json (ext_1071)
- **Regression coverage:** black_warrant_godot/tests/test_black_stair_rivalry.gd

The chain first becomes eligible on Day 60 after the seven-stage Halvar Reckoning; each subsequent stage waits at least nine campaign days after the player's previous choice and does not stack over open Halvar, Valedorn or Four Ledgers decisions. The dispatches cover Greybridge engineering, civilian manifests, live grain accounting, Lucien's private Vane Garamov mentorship, the human costs of Mahir's operational model and Eldar's final sovereign gate decision. Keep the opening 1,900-tonne/sixteen-week figure as historical planning context, subtract only explicitly selected physical grain issues, preserve private mentorship knowledge until the player asks, and do not alter relationship scores, troops, command, Elector votes, treaties or automatic passage rights. A final civilian writ is named, time-limited, excludes armed units and cannot override physical closure or unsafe weather. The war's outcome remains open.

## Aliya–Serella / The Eighth Measure
- **Authoritative conditional story architecture:** `manuscript/character-development/expanded-journeys/53-the-eighth-measure.md`
- **Campaign state, two-stage dispatch, shared-grain debit, save migration and parley:** `black_warrant_godot/scripts/campaign_state.gd` (`eighth_measure`)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1072`)
- **Regression coverage:** `black_warrant_godot/tests/test_eighth_measure.gd`
- **CI:** `.github/workflows/validate-world-canon.yml`

The chain is first eligible on Day 33 after the seven-stage Halvar Reckoning; its follow-up is no earlier than two days after the first decision. It gates the later Valedorn, Four Ledgers and Black Stair dispatches so the open choice is not overwritten. Aliya remains the named First Civil Regent under the Standing Regency Writ, but its incapacity/imprisonment or fourteen-day absence-and-unreachability trigger is not presumed active in this story. The player makes any sovereign reserve decision; Aliya sets civil terms, Serella preserves the record, existing store officers retain physical custody and Ysabet retains treasury spending authority. They are genuine friends, not rivals. Only a selected 8-tonne release debits the existing shared reserve; a dispatch is not a delivery, and an acknowledgement never replenishes stock. Save version stays 6; saves already at or beyond Day 33 migrate without retroactive interruption. Do not add a second grain pool, route, unit, treaty, vote, relationship score or accusation.

## Aurelian IX–Halric Sorne / The Question Beneath the Sanctuary
- **Authoritative conditional story architecture:** `manuscript/character-development/expanded-journeys/54-the-question-beneath-the-sanctuary.md`
- **Three-stage CampaignState dispatch, obligation/choice memory, v6 save migration and offline parley:** `black_warrant_godot/scripts/campaign_state.gd` (`sanctuary_cold_war`)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1073`)
- **Character dossier links:** `black_warrant_godot/data/characters.json` (`aurelian_ix`, `halric_sorne`); `CHARACTER_GUIDE.md`
- **Relationship and voice guidance:** `docs/CHARACTER_ARC_BIBLE.md`, `docs/CHARACTER_RELATIONSHIP_MATRIX.md`, `docs/CHARACTER_VOICE_BIBLE.md`, `docs/CHARACTER_VOICE_GUIDE.md`
- **Regression coverage:** `black_warrant_godot/tests/test_sanctuary_cold_war.gd`

The chain tests ecclesiastical sanctuary against the independent High Court through the existing Frostgate Outer Hall, a non-self-authenticating Field Names fragment and a private courier exchange. Halric's question about where God was during Garamov's suffering genuinely angers Aurelian, but their cold war remains personal. The claimant's guilt, sanctuary charter, document provenance and Court jurisdiction remain separate and unresolved. Do not add a Domain-scale war, Church–Domain bloc, Elector vote, automatic relationship delta, forced verdict or reconciliation, new NPC, location, route, office or save schema.

## Yseld–Ysra / The High Pass and the Deep Keel
- Authoritative historical and campaign-story architecture: manuscript/character-development/expanded-journeys/51-the-four-ledgers-and-the-closed-water.md
- Existing in-game Archive record: black_warrant_godot/data/story_cards.json (ext_1061), linked to Yseld Avarenne and Ysra Hald
- Existing Day 82/88/95 dispatches and route-flow consequences: black_warrant_godot/scripts/campaign_state.gd (four_ledgers_state)
- Regression coverage: black_warrant_godot/tests/test_four_ledgers.gd

The formal Avarra–Skeld war lasted five years and seven months during King Aldric III's reign. Hundreds of Avarrans and hundreds of Skelders were killed; Aldric's armistice, commonly called Aldric's Peace, ended the general armed contest several months before his death on Campaign Day 1. The later Hakon Strom–Elsbeth of Goldmere cold conflict is its commercial aftershock, not the same declared war. Keep Avarran pass tariffs tied to road services actually used and Skeld inspection limited by jurisdiction. The playable aftermath is the existing four-ledger sequence: Day 82 manifest, Day 88 Kraken's Reach inspection and Day 95 Frostgate settlement. Preserve all four source records, the 640-tonne cargo, the existing convoy, location gates, physical receipt, save version 6 and branch choices. Do not add a fifth ledger, new route, separate quest/state, automatic relationship delta, military deployment or posthumous Aldric action.

## Talia Ordel–Arslan Temur / The Weir and the Ford
- **Authoritative campaign story:** manuscript/character-development/expanded-journeys/55-the-weir-and-the-ford.md
- **Three-stage CampaignState dispatch, evidence-quality state, bounded costs, Chronicle, save/load and migration:** black_warrant_godot/scripts/campaign_state.gd (weir_ford_state)
- **In-game Archive record:** black_warrant_godot/data/story_cards.json (ext_1074)
- **Existing character dossier links:** black_warrant_godot/data/characters.json (talia_ordel, jorin_vass, cassander_ordel, arslan_temur, saran_temur, tumar_bek)
- **Regression coverage:** black_warrant_godot/tests/test_weir_and_ford.gd

The sequence begins after the Day 107 Northern Pastures demand: Tiravel (Day 108), Ordu-Tengir (at least four days after the first decision), then Blackthorne Keep (at least four days after the second). It treats the Ordel River and Steppe wells/fords as separate watersheds. Branches record paired gauge evidence, observed trough turns, partial testimony or a hold; the final decision transmits non-binding records, requests a future seasonal hearing or files a jurisdictional reservation. Evidence quality is derived from the player's first two choices and is not a water-volume simulation. Keep the Day 107 war cause and Day 114/121 battle sequence under the existing war engine. Do not add a water pool, allocation, route, location, NPC, office, treaty, troop, territorial transfer, battle result, relationship delta or save-schema bump. Legacy saves beyond Day 108 migrate without a retroactive dispatch.

## Task-to-File Navigation
| Domain | Primary Files |
|---|---|
| **3D Campaign Continent & Shaders** | `black_warrant_godot/scripts/world_3d.gd`, `shaders/world_terrain.gdshader`, `shaders/ocean_water.gdshader` |
| **Rigged 3D Tactical Bridge Combat** | `black_warrant_godot/scripts/battle_3d.gd`, `src/components/weapon_socket_rig.gd`, `src/entities/rigged_soldier.gd`, `src/components/vfx_pool.gd` |
| **1v1 Courtyard Honor Duel** | `black_warrant_godot/scripts/duel_3d.gd`, `src/combat/directional_combat_state.gd`, `src/combat/fps_viewmodel_rig.gd`, `src/ui/combat_reticle_hud.gd` |
| **Walkable 3D Blackthorne Keep** | `black_warrant_godot/scripts/keep_3d.gd`, `src/entities/eldar_controller.gd`, `src/entities/court_npc.gd`, `src/entities/keep_interactable.gd` |
| **Mounted Warfare & Math Oracle** | `black_warrant_godot/src/combat/mount_controller_3d.gd`, `src/combat/ranged_weapon_controller.gd`, `src/math/transform_oracle.gd` |
| **HUD, Court, Codex & Settings** | `black_warrant_godot/scripts/main_ui.gd`, `ui/hud/{campaign_hud,keep_hud,battle_hud}.gd`, `ui/screens/`, `src/ui/telemetry_overlay.gd` |
| **Standalone Canonical Data Vault** | `black_warrant_godot/data/{characters,locations,story_cards,songs}.json`, `black_warrant_godot/scripts/vault.gd`, `scripts/validate-godot-vault.mjs` |
| **Audio & 40 MP3 Soundtrack** | `black_warrant_godot/scripts/audio_manager.gd`, `assets/songs/`, `assets/audio/` |
| **Verification Gates & Hooks** | `.agents/hooks.json`, `tools/verify_mesh_and_rig_audit.py`, `tools/lint_hotpaths.py`, `tools/verify_ui_contrast.py`, `tools/verify_kinematics.gd`, `black_warrant_godot/tools/tests/kinematic_and_state_suite.gd` |
| **GUT Tests & Release CI** | `black_warrant_godot/tests/`, `scripts/release-preflight.mjs`, `scripts/export-godot-release.mjs` |

## Kerran–Odran–Serella / The Unobserved Handover
- **Authoritative pre-death story:** `manuscript/eldar-garamov/companion-scenes/kerran-odran-the-unobserved-handover.md`
- **Existing in-game interaction:** `black_warrant_godot/scripts/campaign_state.gd` (`custody_rivalry` / `unobserved_handover` character-parley topic)
- **Regression coverage:** `black_warrant_godot/tests/test_custody_rivalry_parley.gd`

The multi-year Kerran Vale–Odran Voss dispute, and Serella Garamov's open support for Odran, take place entirely before King Aldric III's death. Day-1 parley only discusses this established history; it does not create a post-death hearing, new dispatch, save field, resource debit, relationship score, trust change, Elector vote or succession outcome. The three document groups are Elira's fragmentary Field Names Ledger, erased Compact clauses and dormant contingency writs prepared while Aldric is alive. Kerran's private working copy remains known only to Kerran until a credible disclosure. A custody gap is not proof of forgery; a complete chain does not prove the contents true. Serella helps through her existing register and House Adviser remit, without taking guard command, intelligence authority or treasury control.


## Thornwald–Veyrmark–Lumenhold / The Three-Seal Crisis (Volume LVI)
- Authoritative conditional story: `manuscript/character-development/expanded-journeys/56-the-three-seal-crisis.md`
- CampaignState dispatches, bounded choice/obligation memory, v6 save migration and parley: `black_warrant_godot/scripts/campaign_state.gd` (`three_seal_crisis`)
- In-game Archive record: `black_warrant_godot/data/story_cards.json` (`ext_1075`)
- Character dossier links: `black_warrant_godot/data/characters.json` (`maelin_thornhart`, `othmar_veyrmark`, `aurelian_ix`)
- Regression coverage: `black_warrant_godot/tests/test_three_seal_crisis.gd`
- CI: `.github/workflows/validate-world-canon.yml`

The three-stage chain first becomes eligible on Day 161, after the Aurelian IX–Halric Sorne sanctuary chain, and waits behind any pending dispatch, including the location-gated Weir and Ford chain. The modern packet combines three separate instruments: Thornwald Guest Right, Veyrmark safe-conduct and Lumenhold ecclesiastical sanctuary. Their issuing registers do not establish a common counter-instrument; the cover sheet's author and one custody interval remain unknown. Keep Maelin, Othmar and Aurelian within their own jurisdictions. Do not confuse this packet with the First Garamov Compact's historical seals (House Garamov, the Seven Hearths and the Crown of Garam), extend Guest Right to an armed escort, treat a Veyrmark pass as extraterritorial command, or turn sanctuary into political endorsement. No new route, office, polity, treaty, troop, resource, Elector vote, relationship score or save schema is created.
## Cassian Garamov — Four-Note Surety and Sealed Inquiry
- Authoritative pre-campaign viewpoint: manuscript/character-development/chapters/04-cassian-the-price-of-a-secret.md (with the continuing relationship reckoning in Chapter 05).
- Binding arc and role distinctions: docs/CHARACTER_ARC_BIBLE.md — Cassian's verified stages and creditor/factor continuity.
- Live inquiry, evidence gate and parley: black_warrant_godot/scripts/campaign_state.gd (cassian_inquiry and its existing private inquiry/summary/parley path).
- Sealed in-game Archive record: black_warrant_godot/data/story_cards.json (ext_1057); visibility remains confidential until two independent evidence kinds are verified.
- Regression coverage: black_warrant_godot/tests/test_dossier_archive_integrity.gd.

The four instruments total 4,200 SM; the first two total 2,100 SM and reach scheduled presentation within thirty days of Nhal's pre-campaign notice unless extended. Factor Hollen's Rimegate wool channel failed to produce hard silver against forty-two bales. Factor Merrin's Blackfen liquidity crisis is separate: Cassian's July warning saved 12,000 SM and helped protect the existing 1,900-tonne reserve; Merrin is not established as Nhal's agent or as one of the surety creditors. Keep the two-source gate, private Chronicle boundary and existing save version 6. No rumour, single source, parley shortcut, automatic confession, treason bar, High Court finding or guaranteed forgiveness is implied.

## Darian–Eveline–Eldar / The Silver Thaw (Volume LVII)
- **Authoritative family history and conditional story cycle:** `manuscript/character-development/expanded-journeys/57-the-silver-thaw.md`; historical relationship details remain grounded in `manuscript/eldar-garamov/the-silver-envoy-and-the-quick-measure.md`.
- **Relationship invariant:** Eldar (19) and Eveline (18) developed a mutual adult relationship through repeated Silvercross encounters, correspondence and visits; intimacy was freely chosen, not transactional. They loved each other, ended the romance respectfully as their desired lives diverged, and retained affection and co-parenting. No exact conception night, current affair or marriage is established.
- **Godot dispatch state, location gates, branch history, obligation ledger and v6 migration:** `black_warrant_godot/scripts/campaign_state.gd` (`silver_thaw_state`).
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1076`); linked from Darian and Eveline dossiers in `black_warrant_godot/data/characters.json`.
- **Regression coverage:** `black_warrant_godot/tests/test_silver_thaw.gd).
- **Relationship boundaries:** `docs/CHARACTER_RELATIONSHIP_MATRIX.md`.

The three-stage sequence first becomes eligible on Day 18 at Blackthorne Keep, then requires the existing Frostgate Outer Hall on or after Day 25 and Blackthorne Keep on or after Day 32. The Outer Hall is an external diplomatic threshold. The missing enclosure is unproved; Othric Pell and Mirena Vaust communicate from Valedorn by courier and are not relocated. Eveline remains an independent, bounded House Envoy and co-parent, not Eldar's wife, Regent or a Veyrmark Elector. Darian remains thirteen, acknowledged but without automatic succession; Serella remains the House heir. Edric's Valedorn claim, Corvin's Garamov collateral place and Darian's status are distinct. Choices write only campaign branch history and bounded procedural obligations: no currency, grain, troop, Elector, treaty, office, relationship-score or succession change. Save version stays 6; older saves past Day 18 migrate without a retroactive interruption.


## Seraphine, Amara, Zarek, Corvin, Torren and Sela / The Winter Ledger
- **Authoritative six-arc manuscript:** `manuscript/character-development/expanded-journeys/58-the-winter-ledger.md`
- **Campaign dispatches, saved player choices, obligation ledger and name-gated witness state:** `black_warrant_godot/scripts/campaign_state.gd` (`six_character_cycle`)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1077`)
- **Character registry:** `black_warrant_godot/data/characters.json` (`corvin_garamov`, hidden `zarek_shivergaol`)
- **Regression suite:** `black_warrant_godot/tests/test_six_character_winter_ledger.gd`

The sequence starts no earlier than Day 36 after the existing seven-stage Halvar Reckoning and advances in five-day intervals. It uses the existing generic dispatch/Chronicle/parley/v6 save systems. Seraphine remains within Roderic Vale's cavalry-arm command and Aldwin Crowe's field-deployment authority; the 360–420 mounted pool and 3–4 tonnes/day fodder figure are planning assumptions, not new troops or a human-grain debit. Amara's ledgers do not create or deliver grain. Zarek's name remains hidden from player-facing dossiers and dialogue until two existing evidence fragments are matched to a separately held Rimegard duty return and the player chooses that check; the name match is not proof of murder. Corvin's private crisis, parentage, debt amount and residence remain unrecorded. Torren gains no new route or scouts; buckles do not prove a patrol's fate. Sela creates no medical stock and guarantees no patient outcome. No new treaty, jurisdiction, troop, resource pool, trust delta or predetermined outcome is added.


## Eight-character winter restitution saga — The Winter of Broken Measures
- **Authoritative manuscript:** `manuscript/character-development/expanded-journeys/59-the-winter-of-broken-measures.md`
- **Runtime chain and saved player branches:** `black_warrant_godot/scripts/campaign_state.gd` (`winter_broken_measures`)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1078`)
- **Character registry:** `black_warrant_godot/data/characters.json` (`bastian_harrow`, `evelyne_marcell`, `gareth_blackthorn`, `halric_voss`, `brenna_wolfwalker`, `aldous_barrowman`, `roland_ashcombe`, `tristan_valehart`)
- **Existing location presence:** `black_warrant_godot/data/locations.json` (`blackthorne_keep`, `rimegard`, `wolfcross`, `frostgate_outer_hall`, `whitebarrow`)
- **Regression suite:** `black_warrant_godot/tests/test_winter_broken_measures.gd`

The five-stage chain starts no earlier than Day 66 after the six-stage Winter Ledger and advances at least five days between choices. The exact location order is Blackthorne Keep, Wolfcross, Frostgate Outer Hall, Whitebarrow and Blackthorne Keep. Existing shared resources are debited only for funded options: 16 SM, 12 SM, 14 SM and a capped 8-tonne dispatch from existing winter grain. Dispatch is not delivery; a discounted offer is not treasury revenue. The forage check concerns one opened bale until further evidence exists. Tristan's private stables remain distinct from Harlan Wycliffe's Banner transport; Brenna's tally records non-return, not death; Harrow remains in Rimegard, stripped of command; Evelyne has no proxy or romantic obligation; Roland does not acquire Garran's Keep-access authority. No new resource pool, unit, route, office, treaty, trust score, Elector vote, verdict, Warden identity or predetermined outcome is created. Save version remains 6 and older saves beyond Day 66 do not receive a retroactive dispatch.


## Ten-character campaign story — Volume LXI: The Ten Witnesses
- **Authoritative manuscript:** `manuscript/character-development/expanded-journeys/61-the-ten-witnesses.md`
- **Runtime state and branches:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state`)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1080`)
- **Character registry:** `black_warrant_godot/data/characters.json` (ten existing character records)
- **Regression suite:** `black_warrant_godot/tests/test_ten_character_stories.gd`

Ten existing characters receive three location-gated decisions each. Khasar follows the existing Weir and Ford chain; Dain and Haakon follow the existing Four Ledgers chain. Optional silver costs are bounded at 12 SM for Alistair, 20 SM for Hugh and 24 SM for Edric. No new grain, force, horse, ship, route, office, treaty, Elector pledge, relationship score or adjudicated outcome is created. The state is additive to save version 6; older saves missing it are not interrupted retroactively.


## Ilyan Serat — full-length viewpoint chapter
- **Manuscript:** `manuscript/character-development/chapters/27-ilyan-serat-the-price-of-a-final-word.md`
- **Register:** `manuscript/character-development/chapters/README.md` (11,305 words; above the 10,001-word threshold)
- **Character foundation:** `manuscript/character-development/peak-six/character-bibles-and-journeys.md`
- **Companion vignette:** `manuscript/character-development/peak-six/authored-viewpoint-scenes.md`

The chapter is pre-campaign, third-person-limited, and does not decide the later player-contingent Ilyan Serat campaign arc or create a court ruling, treaty, new office or language mastery.


## Black Stair follow-through — Volume LX

- **Story architecture:** `manuscript/character-development/expanded-journeys/60-the-weight-of-one-more-cart.md`
- **Rhela viewpoint:** `manuscript/character-development/chapters/26-rhela-taryn-the-boundary-under-snow.md` (13,346 words; registered chapter 26)
- **Runtime state and dispatch:** `black_warrant_godot/scripts/campaign_state.gd` (`black_stair_rivalry`, 12 stages; original six unchanged; follow-through Day 112–147)
- **Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1079`)
- **Dossier references:** `black_warrant_godot/data/characters.json` (12 existing characters linked to ext_1079)
- **Regression:** `black_warrant_godot/tests/test_black_stair_rivalry.gd`

The six original stage days remain Day 60, 69, 78, 87, 96 and 105. The six location-gated follow-through stages begin no earlier than Day 112 and proceed every seven days through Blackthorne Keep, Troutmarket, Falcrest, Thornhall, Aurevannis and Frostgate Outer Hall. Existing v6 saves that had completed the original six stages receive a seven-day follow-up interval; the save schema stays at version 6. The new stages use zero additional SM and grain and do not create troops, routes, rights, treaties, medical capacity, trust changes or a predetermined campaign outcome. Corvin's private age-22 crisis remains undisclosed; all household, military, medical, legal and regional authority boundaries remain explicit.


## Ten-character follow-on — Volume LXII

- **Story architecture:** `manuscript/character-development/expanded-journeys/62-the-lines-they-refuse-to-cross.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state` appends Severan Korr, Garran Veld, Malcolm Greymark, Gareth Blackthorn, Roderic Vale, Benedict Crownhall, Oswin Fletcher, Brynn Calder, Hadran Keld and Haldor Skarn after the original Ten Witnesses)
- **Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1081`; Ten Witnesses remains `ext_1080`)
- **Dossiers:** `black_warrant_godot/data/characters.json` (ten existing character IDs linked to ext_1081; Haldor biography completed)
- **Regression:** `black_warrant_godot/tests/test_ten_character_stories.gd` (20 total arcs; 60 stages; 180 options across the combined controller)
- **Haldor viewpoint:** `manuscript/character-development/chapters/28-haldor-skarn-the-harbour-that-remains-open.md` (14,390 words; registered Chapter 28)

The ten follow-on arcs are gated Day 238–346 and use existing settlements and save-version-6 state. Severan's Day 41 Frostgate / Day 48 Greybridge milestones remain historical anchors. All 90 new choices have zero SM cost and no resource, unit, route, relationship, treaty, office, legal or battle-result side effects. Existing 700 Domain security, 1,000 Banner, conventional imperial army, treasury and institutional authority boundaries remain unchanged. Legacy saves do not receive retroactive dispatches.

## Volume LXIV — The Price of the Causeway (ten-officer Black Banner ensemble)

- **Manuscript / seven-axis character development:** `manuscript/character-development/expanded-journeys/64-the-price-of-the-causeway.md`
- **Runtime controller:** `black_warrant_godot/scripts/campaign_state.gd`, existing `ten_character_story_state`, arc `causeway_price`; first eligible Day 358; stages at `grimwater`, `greybridge`, `blackthorne_keep`; at least four campaign days between resolutions.
- **Dossiers and relationship UI:** `black_warrant_godot/data/characters.json` — ten existing biographies gain conditional Volume LXIV direction, individual dialogue lines, reciprocal professional relationship links and `ext_1083` in `archiveRecordIds`. Primary Archive IDs and source-backed identity anchors remain unchanged.
- **Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1083`, linked to exactly the ten existing officer IDs; 1,083 total cards.
- **Regression:** `black_warrant_godot/tests/test_ten_character_stories.gd` (21 arcs / 63 stages / 189 options across the shared controller) and `test_dossier_archive_integrity.gd` (ext_1083 and dossier-link checks).
- **Hard boundaries:** Grimwater and Greybridge are separate existing assessment sites; no continuous route is presumed. All nine choices cost zero SM and change no troop, stock, route, relationship score, office, treaty, court finding or battle result. The 1,000 Banner / 700 Domain security distinction, Ysabet treasury authority, Halric High Court authority, Hadrik forge role, Edran Academy role, Aldwin field deployment, Roderic cavalry-arm command, Seraphine company remit, Torren reconnaissance and Brynn's standard-bearer office remain unchanged. Save version remains 6; old saves beyond Day 358 migrate without a retroactive dispatch.



## Aliya Garamov–Eldar / The Ledger Beneath the Salt

- **Authoritative story architecture:** `manuscript/character-development/expanded-journeys/63-the-ledger-beneath-the-salt.md`
- **Campaign state, three location-gated choices, six-week intervals, v6 migration and parley:** `black_warrant_godot/scripts/campaign_state.gd` (`aliya_salt_mire`)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1082`)
- **Character dossier:** `black_warrant_godot/data/characters.json` (`aliya_jamiyeva`, present House style Aliya Garamov, born Jamiyeva)
- **Regression coverage:** `black_warrant_godot/tests/test_aliya_salt_mire.gd`

The chain begins no earlier than Day 183 at Blackthorne Keep, compares an independent existing Redmill Market tally after at least 42 days, and returns to Blackthorne Keep for a final disposition after a further 42 days. It reuses Mara Venn's existing market-record expertise and the current CampaignState dispatch, Chronicle, parley, Archive and save-version-6 systems. Limited correspondence never proves a transfer, prisoner identity, guilt or exoneration. Aliya and Eldar's established marriage is genuinely loving; Eldar supports her agency without taking over the inquiry. The story adds no character, settlement, route, office, treaty, relationship score, grain, troop, vote or automatic verdict. Older v6 saves already beyond Day 183 migrate without retroactive interruption.


## Volume LXV — The Things a Title Cannot Decide

- **Authoritative story architecture:** `manuscript/character-development/expanded-journeys/65-the-things-a-title-cannot-decide.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd`, existing `ten_character_story_state` controller; nine additional arc IDs, three stages each.
- **Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1084`.
- **Dossiers:** `black_warrant_godot/data/characters.json` — Torsten Frostmane, Hakon Strom, Verena Bargewell, Brennan Oakhart, Rowena Briar, Edwyn Marr, Helena of Veyrmark, Mira Solen and Gideon of the River Ford.
- **Regression:** `black_warrant_godot/tests/test_nine_lives_stories.gd`, called by `.github/workflows/validate-world-canon.yml`.

First eligible days are 370–466 at 12-day intervals; every later stage is location-gated and waits at least four additional campaign days. The nine existing seats are reused: Frostspire Bastion, Kraken's Reach, Five-Mouths Port, Stag's Leap Keep, Thornhall, Valedorn, Silvercross, Falcrest and Thornwall Keep. All 27 choices cost zero SM and persist only the selected branch, attributed counterparty and obligation through the existing Chronicle, Archive and v6 save paths. The exact prior choice is shown in the next stage. Existing v6 saves that passed a new arc's first day without its state migrate to `legacy_migrated_not_retroactive`; no backdated dispatch appears. No new NPC, family history, route, settlement, stock, unit, office, jurisdiction, law, treaty, relationship score, legal finding, diagnosis, flood loss or predetermined outcome is introduced.


## Volume LXVI — The Unpaid Price of Power
- **Authoritative conditional story:** `manuscript/character-development/expanded-journeys/66-the-unpaid-price-of-power.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state`; ten appended arc IDs including the separate `hakon_beacon` key)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1085`)
- **Regression:** `black_warrant_godot/tests/test_nine_lives_stories.gd` (nineteen character arcs in the extended suite) and `black_warrant_godot/tests/test_ten_character_stories.gd` (legacy v6 migration coverage)

Ten existing characters receive three location-gated decisions each at their existing seats, first eligible Days 478–586. The shared controller preserves four-day spacing, pending-choice validation, prior-branch carry-forward, Chronicle entries, obligation ledgers and save version 6. All 90 choices cost zero SM and do not create resource, relationship, troop, route, jurisdiction, legal or campaign-result side effects. Hakon's beacon chain is separate from and does not overwrite his earlier sounding arc. Old saves do not receive retroactive dispatches.
- **Dossier links:** `black_warrant_godot/data/characters.json` — the ten existing character records expose `ext_1085` through `archiveRecordIds`; regression verifies each back-link and all six existing location links.


## Six Ledgers Beneath the Crown — Volume LXVII

- **Authoritative pre-campaign history:** manuscript/character-development/expanded-journeys/67-the-six-ledgers-beneath-the-crown.md
- **Runtime biographies:** black_warrant_godot/data/characters.json (mirelle_ashcombe, corin_avarenne, cassander_ordel, arslan_temur, edran_sarven, tavren_sarven)
- **Player-facing Archive:** black_warrant_godot/data/story_cards.json (ext_1086–ext_1091), linked through each character's archiveRecordIds
- **Regression coverage:** black_warrant_godot/tests/test_six_ledgers_beneath_the_crown.gd and test_dossier_archive_integrity.gd

The six histories connect independent records by their evidentiary limits, not by a master conspiracy. Preserve the existing Corin gallery review (unbuilt), Cassander–Talia low-water receipt dispute, Arslan–Saran–Khasar cistern histories, Veyra's completed Blackfen chapter and Peak Six Sarven scenes. Corin's earlier route wording caused delay but no cargo damage or disaster. Cassander's paperwork does not establish theft or actual double payment. Arslan and Tumar's seasonal understanding creates no permanent compact or border. Edran remains lawfully fostered; Tavren's work does not settle inheritance. Their private motives are authorial-only, not starting NPC memory or public Archive facts. Runtime integration adds no dispatch, quest, route, resource, relationship delta or save-schema change; SAVE_VERSION remains 6.


## Ten historical biographies — Volume LXVIII

- **Authoritative historical collection:** `manuscript/character-development/expanded-journeys/68-the-unsettled-accounts.md`
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1092`, `recordKind: historical-biography`)
- **Dossier links:** `black_warrant_godot/data/characters.json` — Eldar Garamov, Cassian Garamov, Serella Garamov, Aliya Garamov, Isolde Valemont, Maerwynn Solmere, Severic Nhal, Ysabet Marlowe, Rhela Taryn and Harlan Wycliffe.
- **Regression:** `black_warrant_godot/tests/test_dossier_archive_integrity.gd` verifies the public Archive record, all ten dossier back-links, the five history cycles, protected Cassian-evidence exclusion and Rhela's source-backed biography.

Volume LXVIII is retrospective biography and interconnected past-history only. It does not add scenes, present-day encounters, quests, missions, campaign dispatches, locations, campaign-state fields or Chronicle mutations. The dossier book already renders linked Archive records through `archiveRecordIds`; no parallel UI or story controller is introduced. Cassian's specific protected inquiry remains under its existing confidential evidence gate. Save version remains 6.

## Volume LXX — The Things the Ledger Could Not Carry

- **Authoritative retrospective collection:** `manuscript/character-development/expanded-journeys/70-the-things-the-ledger-could-not-carry.md`
- **Existing runtime biographies:** `black_warrant_godot/data/characters.json` — Berric Kest, Deren Kaust, Albrecht Silvermint, Zahra al-Khalid, Freya Skarsdottir and Arven Talm.
- **Player-facing Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1094` through `ext_1097`, linked through existing `archiveRecordIds`.
- **Regression:** `black_warrant_godot/tests/test_volume_lxx_historical_biographies.gd`, plus dossier, canon and cumulative Archive-count tests.

Volume LXX is retrospective biography and past-history analysis only. The four public-safe Archive cards use the existing dossier-book renderer. No present-day scene, dispatch, quest, mission, campaign event, Chronicle mutation, relationship delta, NPC-memory injection, resource, character, location or save field is added. Berric retains Grey Pennon's final contract authority; Deren remains verifier and recommender. Edran and Tavren's completed Volume LXVII histories and Volume LXIX remain authoritative and are not duplicated. Save version remains 6.


 
## Volume LXXI — The Sea Does Not Read the Register

- **Authoritative retrospective collection:** `manuscript/character-development/expanded-journeys/71-the-sea-does-not-read-the-register.md`
- **Existing runtime dossiers:** `black_warrant_godot/data/characters.json` — `ysra_hald`, `hakon_strom`, `eira_hald`, `freya_skarsdottir`, and `haldor_skarn`.
- **Player-facing Royal Archive record:** `black_warrant_godot/data/story_cards.json` — `ext_1098`.
- **Dossier integration:** `archiveRecordIds` on the five existing characters; the existing character dossier book and Royal Archive renderer are reused.
- **Regression:** `black_warrant_godot/tests/test_volume_lxxi_maritime_history.gd`, included in `validate-world-canon.yml`; cumulative Archive counts are updated in the dossier and Volume LXX tests.

Volume LXXI is retrospective biography and interconnected pre-campaign history only. Astrid Kelp-Eye and Torbjorn Saltbeard remain historical supporting figures from Volume XXIII and are not added to the active roster. The volume preserves the separate Eira and Astrid chart histories, Torbjorn's provisional-manifest error, Freya's existing shipwright history, Hakon's independent Volume LXV/LXVI campaign arcs, and Haldor's Chapter 28 authority and health boundaries. No campaign state, event, dispatch, Chronicle, relationship score, NPC memory, location, route, resource, office or save field is added. Save version remains 6.


## Volume LXXIII — The Left Hand and the Second Signature

- **Authoritative retrospective biographies:** `manuscript/character-development/expanded-journeys/73-the-left-hand-and-the-second-signature.md`
- **Player-facing Royal Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1100`.
- **Existing dossier links:** `black_warrant_godot/data/characters.json` — Eldar Garamov, Serella Garamov and Toğrul Garamov through `archiveRecordIds`.
- **Regression:** `black_warrant_godot/tests/test_volume_lxxiii_garamov_reckoning.gd`, plus dossier, canon and cumulative Archive-count tests.

Volume LXXIII is retrospective biography and pre-campaign past-history only. It fixes Serad Veyl's execution method as severing his left hand at the wrist followed by beheading, carried out by Eldar under the reopened High Court's sentence. It records Toğrul's non-fatal assault on the Bitterglass Custody Warden's signing hand after Elira's death; the Warden survives and remains alive in Rimegard at Day 1. The player's two-source identity gate remains unchanged: public Archive text must never reveal the author-known name Zarek Shivergaol. The volume adds no present-day scene, encounter, dispatch, quest, mission, campaign event, Chronicle mutation, NPC memory, relationship delta, resource, character, location, force or save field. The existing dossier-book and Archive renderers are reused; 134 characters remain registered, the Archive totals 1,101 records, and save version remains 6.
