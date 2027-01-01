# AI Context Index — *The Black Warrant* (Godot 4.8-Only Edition)

## Northern Archipelago — playable frontier integration (2027-01-01)
- **Runtime supplement:** `black_warrant_godot/data/northern_archipelago.json` — four unmapped ecological zones, the human Aeskar confederacy, Aeskar Speech, five clan groupings, the Great Moot, oral law, the Korr communities, Whiteback mammoths, Whitehorn woolly rhinoceroses, a grounded cold-coast food web, five new dossiers and six public Archive records.
- **Campaign implementation:** `black_warrant_godot/src/core/campaign_modules/story_northern_frontier.gd`, `scripts/campaign_state.gd`, `sandbox_daily_tick.gd`, `story_dispatch_router.gd` and `save_codec_v7.gd`. Five live dispatches begin on Campaign Day 24; outcomes affect existing grain, treasury and watch readiness plus saved contact, herd protection, evidence, iron-accountability, Moot and war-pressure state.
- **In-game presentation:** `black_warrant_godot/ui/screens/domain_crowns_panel.gd` adds the people/ecology/region dossier and live campaign summary to the Architecture & Landmarks folio; `black_warrant_godot/ui/screens/character_dossier_book.gd` correctly presents unmapped Aeskar location labels and the dynamic 139-character runtime roster.
- **Geographic and constitutional boundary:** the Archipelago remains unsurveyed and has no map pins, settlement nodes or route edges. It is distinct from Skeld's 35-island Western Archipelago. The Aeskar are not an eighth empire or an extra polity; the Korr are human communities. The Monolith retains its existing 300-mile line and 1,000-foot principal solid-ice escarpment.
- **Day-1 boundary:** the historical record remains unchanged. First authenticated contact is a post-opening event; named Aeskar figures are not present in the Day-1 Blackthorne court. The five supplemental dossiers and six Archive cards join the runtime Vault (139 characters / 1,144 Archive records) while the canonical base JSON registries remain 134 / 1,138.
- **Save and validation:** the new `northern_frontier` field is optional in existing v7 saves; `SAVE_VERSION` stays 7. Run `npm run verify:canon` and `black_warrant_godot/tests/test_northern_frontier_campaign.gd`; the canonical GitHub Actions workflow includes the new GUT suite.

## Official game naming
- **Primary official name:** *The Black Warrant* (`config/name` and dominant title-screen heading).
- **Full title:** *The Black Warrant: The War of the Crowns* (the expanded game/story title, with the subtitle retained on the title screen).
- **Official shortcut:** **B.W.**, an abbreviation of *The Black Warrant* used as a compact title-screen and campaign-HUD brand mark; it is not a replacement title, faction or separate product.

## Valedorn court, evidence and northern-sea integration
- **Narrative authority:** `manuscript/eldar-garamov/continental-court-character-arcs.md` — adaptation guide for the existing five Valedorn claimants, Aldric III's unresolved final-watch evidence, the compartmentalized Veiled Court, Hollow Crown's unconfirmed status, Garran Holt's household role, and the distinction between Skeld's known Western Archipelago and the unverified Northern Archipelago.
- **Aldric's testamentary instrument:** `manuscript/king-aldric-iii/the-last-testament-and-four-schedules.md` — four schedules, no automatic successor, and separate custody for the general papers and the private crimson letter.
- **In-game presentation:** `black_warrant_godot/ui/screens/domain_crowns_panel.gd` — the existing Domain & Crowns Story & Evidence docket; dossier links and guarded Locate actions target verified map nodes only. The Northern Archipelago action focuses the Monolith frontier reference, never an invented island pin.
- **Political mechanism:** the existing five-claimant docket and seven Electoral offices remain distinct. Four of seven formal recognitions trigger the High Throne acclamation; the player may accept, defer or refuse personal investiture. Refusal preserves the recorded office decisions and leaves the next lawful disposition unresolved.
- **Regression:** `black_warrant_godot/tests/test_dossier_archive_integrity.gd` and `test_seven_elector_council.gd` cover evidence links, the Testament/High Throne distinction, the unresolved cause of Aldric's death, the separate archipelagos, refusal persistence and the read-only evidence view.
- **Boundary:** this Valedorn claimant docket does not alter the five existing candidates, seven Electoral offices, evidence limits or their pre-Day-1 histories. The separately scoped Northern Archipelago campaign is documented above; it adds no settlement, route or polity.

## Volume LXXXIV — The Measure of Rule
- **Authoritative retrospective manuscript:** `manuscript/character-development/expanded-journeys/84-the-measure-of-rule.md`
- **In-game governance register:** `black_warrant_godot/data/civilization_atlas.json` (`governanceAndSocialControl`: 13 existing polity heads, two bounded local authorities, four existing Valedorn claimants and eight qualitative dimensions).
- **Player presentation:** existing `black_warrant_godot/ui/screens/domain_crowns_panel.gd` Realm Almanac view; existing ruler dossiers and Royal Archive.
- **Public Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1130`), linked through `archiveRecordIds` on the 13 registered polity heads, two bounded local authorities and four existing Valedorn claimants.
- **Validation:** `scripts/validate-godot-vault.mjs`; `black_warrant_godot/tests/test_volume_lxxxiv_governance_and_rule.gd`.

Thirteen polity profiles distinguish lawful authority, consent, coercive capacity, administration, elite cohesion, fiscal/logistical resilience, information integrity and social grievance. They are qualitative, source-linked constituency lenses, not numeric fear or popularity values. The volume synthesizes Volumes LXXI–LXXXIII rather than duplicating their events. It preserves the seven living empires, Valedorn's kingdom status, the protected Garamov Domain, four-of-seven High Throne recognition, separate Garam military establishments, Haldor's bounded harbour jurisdiction, Dragomir's regional mandate, the four Valedorn claimants and Vhalzareth's unconfirmed identity. The existing Realm Almanac presents the framework alongside existing banking, intelligence, treaty, resource, route, law and public-health systems. No CampaignState field, save migration, relationship delta, NPC memory, scene, encounter, quest, mission, dispatch, choice, Chronicle event, new character, polity, office, force, location, route, treaty or resource pool is added. Roster remains 134; Archive becomes 1,131; `SAVE_VERSION` remains 7. All historical material remains before Campaign Day 1.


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

## Absolute narrative boundary — Campaign Day 1
King Aldric III's death at Campaign Day 1 · Late Autumn · 06:00 ends the historical story and starts the game. No authored chapter, companion scene or scripted story dispatch continues after that opening. Retire later-day story triggers; move dates into the pre-opening chronology only where the event fits established history without invented facts. Preserve scenarios whose premises require the vacancy or post-opening campaign as non-canonical authorial archive/design references, not as pre-Day-1 history and not as live post-opening narrative. Keep the complete content and unresolved branches. The live player-directed campaign simulation and general gameplay continue; authored story-chain dispatches and stale story choices are closed from Day 1 onward.


## Authoritative Engine & Launch
- **Sole Game Engine:** `black_warrant_godot/` (Godot 4.8 Vulkan Forward+, GDScript 2.0)
- **One-Click Windows Launcher:** `PLAY_BLACK_WARRANT_3D.bat`
- **Architecture & Error Memory:** `black_warrant_godot/ARCHITECTURE.md`, `black_warrant_godot/KNOWLEDGE_BASE.md`, `black_warrant_godot/VISUAL_STYLE.md`

## Halvar / The Ice-and-Blood Reckoning
- **Authoritative story:** `manuscript/character-development/expanded-journeys/47-the-ice-and-blood-reckoning.md`
- **Legacy CampaignState stages and save compatibility:** `black_warrant_godot/scripts/campaign_state.gd` (the seven-stage sequence is not dispatched after Campaign Day 1)
- **In-game pre-opening story archive/dossier:** `black_warrant_godot/scripts/main_ui.gd`, `black_warrant_godot/ui/hud/campaign_hud.gd` (no post-opening story choices)
- **Single 15-person actor and legacy migration:** `black_warrant_godot/src/strategy/campaign_party_manager.gd`, `black_warrant_godot/src/overworld/world_party_sim.gd`
- **Regression suite:** `black_warrant_godot/tests/test_halvar_reckoning.gd`

The seven movements are retained as pre-opening historical story architecture; the former Day-14/15 unlock is retired. Harrow's and the Warden's established opening positions remain unchanged, and the unresolved outcomes stay unresolved. Keep Halvar's existing injuries and private Domain-border oath, exactly fifteen Unpardoned places, zero Black Banner enlistment, and Rovan III's non-involvement in Arveth-era crimes. Do not add a parallel quest, relationship or secret-memory engine.

## Isolde–Maerwynn / The Lion and the Ledger War
- **Authoritative conditional story cycle:** `manuscript/character-development/expanded-journeys/50-the-lion-and-the-ledger-war.md`
- **Legacy campaign-state branch definitions:** `black_warrant_godot/scripts/campaign_state.gd` (`valedorn_rivalry`; retained for compatibility, not dispatched after Campaign Day 1)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1060`)
- **Regression coverage:** `black_warrant_godot/tests/test_valedorn_rivalry.gd`
- **Existing generic presentation:** `black_warrant_godot/scripts/main_ui.gd`, `black_warrant_godot/ui/hud/campaign_hud.gd`

Five ordered stages remain in the pre-opening story; the former Days 36, 306, 576, 846 and 1,116 unlocks are retired. The obligation branches and unresolved charter remain intact. The former obligation ledger records bounded branch alternatives only; no post-opening player commitment is recorded. Do not add a parallel quest or relationship system, infer a vote from support or expenditure, deploy the full 1,600 Solmere sworn household, or treat the three archival records as independent witnesses. Charter provenance, legal effect and High Throne Recognition remain unresolved; four of seven Electors are still required.

## Mahir–Lucien / The War of the Black Stair
- **Authoritative conditional story:** manuscript/character-development/expanded-journeys/52-the-war-of-the-black-stair.md
- **Former six-stage branch/state definitions and save compatibility:** `black_warrant_godot/scripts/campaign_state.gd` (`black_stair_rivalry`; no authored dispatch after Campaign Day 1)
- **In-game Archive record:** black_warrant_godot/data/story_cards.json (ext_1071)
- **Regression coverage:** black_warrant_godot/tests/test_black_stair_rivalry.gd

The six-stage Mahir–Lucien story remains a conditional pre-opening design sequence; its former Day-60 and nine-day runtime gates are retired. It no longer waits for or stacks behind other campaign dispatches. The archived alternatives cover Greybridge engineering, civilian manifests, grain accounting, Lucien's private Vane Garamov mentorship, Mahir's operational model and Eldar's sovereign gate decision. They are not live post-opening authored dispatches. Keep the opening 1,900-tonne/sixteen-week figure as historical planning context, subtract only explicitly selected physical grain issues, preserve private mentorship knowledge until the player asks, and do not alter relationship scores, troops, command, Elector votes, treaties or automatic passage rights. A final civilian writ is named, time-limited, excludes armed units and cannot override physical closure or unsafe weather. The war's outcome remains open.

## Aliya–Serella / The Eighth Measure
- **Authoritative conditional story architecture:** `manuscript/character-development/expanded-journeys/53-the-eighth-measure.md`
- **Legacy branch, shared-grain constraints, save compatibility and parley:** `black_warrant_godot/scripts/campaign_state.gd` (`eighth_measure`; its former post-opening dispatch is retired)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1072`)
- **Regression coverage:** `black_warrant_godot/tests/test_eighth_measure.gd`
- **CI:** `.github/workflows/validate-world-canon.yml`

The two-stage Aliya–Serella story remains pre-opening material; its former Day-33 and two-day runtime gates are retired. It no longer gates or unlocks any post-opening story dispatch. Aliya remains the named First Civil Regent under the Standing Regency Writ, but its incapacity/imprisonment or fourteen-day absence-and-unreachability trigger is not presumed active in this story. The former alternatives preserve sovereign reserve authority: Aliya sets civil terms, Serella preserves the record, existing store officers retain physical custody and Ysabet retains treasury spending authority; none is offered as a post-opening story choice. They are genuine friends, not rivals. Only a selected 8-tonne release debits the existing shared reserve; a dispatch is not a delivery, and an acknowledgement never replenishes stock. Save version stays 6; saves already at or beyond Day 33 migrate without retroactive interruption. Do not add a second grain pool, route, unit, treaty, vote, relationship score or accusation.

## Aurelian IX–Halric Sorne / The Question Beneath the Sanctuary
- **Authoritative conditional story architecture:** `manuscript/character-development/expanded-journeys/54-the-question-beneath-the-sanctuary.md`
- **Former three-stage branch/state definitions, v6 compatibility and offline parley:** `black_warrant_godot/scripts/campaign_state.gd` (`sanctuary_cold_war`; no post-opening story dispatch)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1073`)
- **Character dossier links:** `black_warrant_godot/data/characters.json` (`aurelian_ix`, `halric_sorne`); `CHARACTER_GUIDE.md`
- **Relationship and voice guidance:** `docs/CHARACTER_ARC_BIBLE.md`, `docs/CHARACTER_RELATIONSHIP_MATRIX.md`, `docs/CHARACTER_VOICE_BIBLE.md`, `docs/CHARACTER_VOICE_GUIDE.md`
- **Regression coverage:** `black_warrant_godot/tests/test_sanctuary_cold_war.gd`

The preserved scenario tests ecclesiastical sanctuary against the independent High Court through the existing Frostgate Outer Hall, a non-self-authenticating Field Names fragment and a private courier exchange. It remains archive/design material, not a post-opening story. Halric's question about where God was during Garamov's suffering genuinely angers Aurelian, but their cold war remains personal. The claimant's guilt, sanctuary charter, document provenance and Court jurisdiction remain separate and unresolved. Do not add a Domain-scale war, Church–Domain bloc, Elector vote, automatic relationship delta, forced verdict or reconciliation, new NPC, location, route, office or save schema.

## Yseld–Ysra / The High Pass and the Deep Keel
- Authoritative historical and campaign-story architecture: manuscript/character-development/expanded-journeys/51-the-four-ledgers-and-the-closed-water.md
- Existing in-game Archive record: black_warrant_godot/data/story_cards.json (ext_1061), linked to Yseld Avarenne and Ysra Hald
- Former Day-82/88/95 stage design and route-flow alternatives: `black_warrant_godot/scripts/campaign_state.gd` (`four_ledgers_state`; retained only for compatibility, not dispatched)
- Regression coverage: black_warrant_godot/tests/test_four_ledgers.gd

The formal Avarra–Skeld war lasted five years and seven months during King Aldric III's reign. Hundreds of Avarrans and hundreds of Skelders were killed; Aldric's armistice, commonly called Aldric's Peace, ended the general armed contest several months before his death on Campaign Day 1. The later Hakon Strom–Elsbeth of Goldmere cold conflict is its commercial aftershock, not the same declared war. Keep Avarran pass tariffs tied to road services actually used and Skeld inspection limited by jurisdiction. The former four-ledger Day-82/88/95 aftermath remains non-canonical scenario/archive reference because it is posthumous; it is not moved into pre-death history and is never dispatched after the opening. Preserve all four source records, the 640-tonne cargo, existing convoy, physical-receipt rules and unresolved branch alternatives. Do not add a fifth ledger, new route, separate quest/state, automatic relationship delta, military deployment or posthumous Aldric action.

## Talia Ordel–Arslan Temur / The Weir and the Ford
- **Authoritative campaign story:** manuscript/character-development/expanded-journeys/55-the-weir-and-the-ford.md
- **Former three-stage branch/state definitions, evidence-quality constraints and save compatibility:** `black_warrant_godot/scripts/campaign_state.gd` (`weir_ford_state`; not dispatched after Day 1)
- **In-game Archive record:** black_warrant_godot/data/story_cards.json (ext_1074)
- **Existing character dossier links:** black_warrant_godot/data/characters.json (talia_ordel, jorin_vass, cassander_ordel, arslan_temur, saran_temur, tumar_bek)
- **Regression coverage:** black_warrant_godot/tests/test_weir_and_ford.gd

The Tiravel → Ordu-Tengir → Blackthorne Keep sequence remains pre-opening story material; former Day-107/108 and four-day runtime gates are retired. It treats the Ordel River and Steppe wells/fords as separate watersheds. The conditional alternatives preserve paired gauge evidence, observed trough turns, partial testimony or a hold, and the possible final dispositions: non-binding evidence, a seasonal hearing request or a jurisdictional reservation. None is a post-opening dispatch. Evidence quality is derived from the player's first two choices and is not a water-volume simulation. Retire the former Day-107 and Day-114/121 story triggers; retain the cause, military context and conditional battle material as pre-opening history. No authored battle sequence or story dispatch follows Campaign Day 1. Do not add a water pool, allocation, route, location, NPC, office, treaty, troop, territorial transfer, battle result, relationship delta or save-schema bump. Legacy saves beyond Day 108 migrate without a retroactive dispatch.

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

The three-stage crisis remains conditional pre-opening design material. Its former Day-161 unlock and pending-dispatch dependencies are retired; no post-opening story dispatch is offered. The modern packet combines three separate instruments: Thornwald Guest Right, Veyrmark safe-conduct and Lumenhold ecclesiastical sanctuary. Their issuing registers do not establish a common counter-instrument; the cover sheet's author and one custody interval remain unknown. Keep Maelin, Othmar and Aurelian within their own jurisdictions. Do not confuse this packet with the First Garamov Compact's historical seals (House Garamov, the Seven Hearths and the Crown of Garam), extend Guest Right to an armed escort, treat a Veyrmark pass as extraterritorial command, or turn sanctuary into political endorsement. No new route, office, polity, treaty, troop, resource, Elector vote, relationship score or save schema is created.
## Cassian Garamov — Four-Note Surety and Sealed Inquiry
- Authoritative pre-campaign viewpoint: manuscript/character-development/chapters/04-cassian-the-price-of-a-secret.md (with the continuing relationship reckoning in Chapter 05).
- Binding arc and role distinctions: docs/CHARACTER_ARC_BIBLE.md — Cassian's verified stages and creditor/factor continuity.
- Historical evidence gate and parley: `cassian_inquiry` state and confidential parley path remain for authenticated records and legacy-save compatibility; the former Day-5/8/11 story dispatches are retired.
- Sealed in-game Archive record: black_warrant_godot/data/story_cards.json (ext_1057); visibility remains confidential until two independent evidence kinds are verified.
- Regression coverage: black_warrant_godot/tests/test_dossier_archive_integrity.gd.

The four instruments total 4,200 SM; the first two total 2,100 SM and reach scheduled presentation within thirty days of Nhal's pre-campaign notice unless extended. Factor Hollen's Rimegate wool channel failed to produce hard silver against forty-two bales. Factor Merrin's Blackfen liquidity crisis is separate: Cassian's July warning saved 12,000 SM and helped protect the existing 1,900-tonne reserve; Merrin is not established as Nhal's agent or as one of the surety creditors. Keep the two-source gate, private Chronicle boundary and existing save version 6. No rumour, single source, parley shortcut, automatic confession, treason bar, High Court finding or guaranteed forgiveness is implied.

## Darian–Eveline–Eldar / The Silver Thaw (Volume LVII)
- **Authoritative family history and conditional story cycle:** `manuscript/character-development/expanded-journeys/57-the-silver-thaw.md`; historical relationship details remain grounded in `manuscript/eldar-garamov/the-silver-envoy-and-the-quick-measure.md`.
- **Relationship invariant:** Eldar (19) and Eveline (18) developed a mutual adult relationship through repeated Silvercross encounters, correspondence and visits; intimacy was freely chosen, not transactional. They loved each other, ended the romance respectfully as their desired lives diverged, and retained affection and co-parenting. No exact conception night, current affair or marriage is established.
- **Former Godot branch state, location gates, obligation ledger and v6 compatibility:** `black_warrant_godot/scripts/campaign_state.gd` (`silver_thaw_state`; not dispatched after Campaign Day 1).
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1076`); linked from Darian and Eveline dossiers in `black_warrant_godot/data/characters.json`.
- **Regression coverage:** `black_warrant_godot/tests/test_silver_thaw.gd).
- **Relationship boundaries:** `docs/CHARACTER_RELATIONSHIP_MATRIX.md`.

The three scenes retain their Blackthorne Keep → Frostgate Outer Hall → Blackthorne Keep order as pre-opening family history; the former Day-18/25/32 triggers are retired. The Outer Hall is an external diplomatic threshold. The missing enclosure is unproved; Othric Pell and Mirena Vaust communicate from Valedorn by courier and are not relocated. Eveline remains an independent, bounded House Envoy and co-parent, not Eldar's wife, Regent or a Veyrmark Elector. Darian remains thirteen, acknowledged but without automatic succession; Serella remains the House heir. Edric's Valedorn claim, Corvin's Garamov collateral place and Darian's status are distinct. The archived branch alternatives describe only bounded procedural obligations; no post-opening player choice is recorded and no currency, grain, troop, Elector, treaty, office, relationship-score or succession change is made. Save version stays 6; older saves past Day 18 migrate without a retroactive interruption.


## Seraphine, Amara, Zarek, Corvin, Torren and Sela / The Winter Ledger
- **Authoritative six-arc manuscript:** `manuscript/character-development/expanded-journeys/58-the-winter-ledger.md`
- **Former branch definitions, saved legacy choices and name-gated witness-state compatibility:** `black_warrant_godot/scripts/campaign_state.gd` (`six_character_cycle`; no post-opening dispatch)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1077`)
- **Character registry:** `black_warrant_godot/data/characters.json` (`corvin_garamov`, hidden `zarek_shivergaol`)
- **Regression suite:** `black_warrant_godot/tests/test_six_character_winter_ledger.gd`

The six-character sequence is retained as conditional pre-opening narrative design; former Day-36 and five-day runtime intervals are retired. Its generic dispatch/Chronicle/parley state remains for save compatibility only. Seraphine remains within Roderic Vale's cavalry-arm command and Aldwin Crowe's field-deployment authority; the 360–420 mounted pool and 3–4 tonnes/day fodder figure are planning assumptions, not new troops or a human-grain debit. Amara's ledgers do not create or deliver grain. Zarek's name remains hidden from player-facing dossiers and dialogue until two existing evidence fragments are matched to a separately held Rimegard duty return and the player chooses that check; the name match is not proof of murder. Corvin's private crisis, parentage, debt amount and residence remain unrecorded. Torren gains no new route or scouts; buckles do not prove a patrol's fate. Sela creates no medical stock and guarantees no patient outcome. No new treaty, jurisdiction, troop, resource pool, trust delta or predetermined outcome is added.


## Eight-character winter restitution saga — The Winter of Broken Measures
- **Authoritative manuscript:** `manuscript/character-development/expanded-journeys/59-the-winter-of-broken-measures.md`
- **Former branch and save-compatibility definitions:** `black_warrant_godot/scripts/campaign_state.gd` (`winter_broken_measures`; not dispatched after Campaign Day 1)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1078`)
- **Character registry:** `black_warrant_godot/data/characters.json` (`bastian_harrow`, `evelyne_marcell`, `gareth_blackthorn`, `halric_voss`, `brenna_wolfwalker`, `aldous_barrowman`, `roland_ashcombe`, `tristan_valehart`)
- **Existing location presence:** `black_warrant_godot/data/locations.json` (`blackthorne_keep`, `rimegard`, `wolfcross`, `frostgate_outer_hall`, `whitebarrow`)
- **Regression suite:** `black_warrant_godot/tests/test_winter_broken_measures.gd`

The five-stage restitution story remains pre-opening material in its established location order; former Day-66 and five-day runtime gates are retired. Its cost and delivery alternatives remain conditional authoring material, not post-opening player choices. The exact location order is Blackthorne Keep, Wolfcross, Frostgate Outer Hall, Whitebarrow and Blackthorne Keep. The former funded-option branches retain their historical cost constraints (16 SM, 12 SM, 14 SM and a capped 8-tonne reserve issue); no post-opening story debit is made. Dispatch is not delivery; a discounted offer is not treasury revenue. The forage check concerns one opened bale until further evidence exists. Tristan's private stables remain distinct from Harlan Wycliffe's Banner transport; Brenna's tally records non-return, not death; Harrow remains in Rimegard, stripped of command; Evelyne has no proxy or romantic obligation; Roland does not acquire Garran's Keep-access authority. No new resource pool, unit, route, office, treaty, trust score, Elector vote, verdict, Warden identity or predetermined outcome is created. Save version remains 6 and older saves beyond Day 66 do not receive a retroactive dispatch.


## Ten-character campaign story — Volume LXI: The Ten Witnesses
- **Authoritative manuscript:** `manuscript/character-development/expanded-journeys/61-the-ten-witnesses.md`
- **Runtime state and branches:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state`)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1080`)
- **Character registry:** `black_warrant_godot/data/characters.json` (ten existing character records)
- **Regression suite:** `black_warrant_godot/tests/test_ten_character_stories.gd`

The archive preserves three location-gated decision alternatives for each of ten existing characters. Khasar's and Dain/Haakon's former predecessor dependencies are retired with their post-opening story dispatches. Optional silver costs are bounded at 12 SM for Alistair, 20 SM for Hugh and 24 SM for Edric. No new grain, force, horse, ship, route, office, treaty, Elector pledge, relationship score or adjudicated outcome is created. The state is additive to save version 6; older saves missing it are not interrupted retroactively.


## Ilyan Serat — full-length viewpoint chapter
- **Manuscript:** `manuscript/character-development/chapters/27-ilyan-serat-the-price-of-a-final-word.md`
- **Register:** `manuscript/character-development/chapters/README.md` (11,305 words; above the 10,001-word threshold)
- **Character foundation:** `manuscript/character-development/peak-six/character-bibles-and-journeys.md`
- **Companion vignette:** `manuscript/character-development/peak-six/authored-viewpoint-scenes.md`

The chapter is pre-campaign and third-person-limited. Ilyan's later conditional campaign arc remains non-canonical design/archive material only; no post-opening authored choice, court ruling, treaty, office or language mastery is created.


## Black Stair follow-through — Volume LX

- **Story architecture:** `manuscript/character-development/expanded-journeys/60-the-weight-of-one-more-cart.md`
- **Rhela viewpoint:** `manuscript/character-development/chapters/26-rhela-taryn-the-boundary-under-snow.md` (13,408 words; registered chapter 26)
- **Runtime state and dispatch:** `black_warrant_godot/scripts/campaign_state.gd` (`black_stair_rivalry`, 12 stages; original six unchanged; pre-opening follow-through sequence (former Day-112–147 runtime labels retired))
- **Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1079`)
- **Dossier references:** `black_warrant_godot/data/characters.json` (12 existing characters linked to ext_1079)
- **Regression:** `black_warrant_godot/tests/test_black_stair_rivalry.gd`

The original six stages and six follow-through stages remain in their established order as pre-opening story material; all former Day-60–147 triggers and seven-day runtime intervals are retired through Blackthorne Keep, Troutmarket, Falcrest, Thornhall, Aurevannis and Frostgate Outer Hall. Existing v6 story-state fields remain readable, but no seven-day follow-up interval is scheduled after the Day-1 boundary; the save schema stays at version 6. The new stages use zero additional SM and grain and do not create troops, routes, rights, treaties, medical capacity, trust changes or a predetermined campaign outcome. Corvin's private age-22 crisis remains undisclosed; all household, military, medical, legal and regional authority boundaries remain explicit.


## Ten-character follow-on — Volume LXII

- **Story architecture:** `manuscript/character-development/expanded-journeys/62-the-lines-they-refuse-to-cross.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state` appends Severan Korr, Garran Veld, Malcolm Greymark, Gareth Blackthorn, Roderic Vale, Benedict Crownhall, Oswin Fletcher, Brynn Calder, Hadran Keld and Haldor Skarn after the original Ten Witnesses)
- **Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1081`; Ten Witnesses remains `ext_1080`)
- **Dossiers:** `black_warrant_godot/data/characters.json` (ten existing character IDs linked to ext_1081; Haldor biography completed)
- **Regression:** `black_warrant_godot/tests/test_ten_character_stories.gd` (20 total arcs; 60 stages; 180 options across the combined controller)
- **Haldor viewpoint:** `manuscript/character-development/chapters/28-haldor-skarn-the-harbour-that-remains-open.md` (14,390 words; registered Chapter 28)

The ten follow-on arcs remain conditional authorial story designs in their authored order; the former Day-238–346 runtime gates are retired. Severan's former Day 41 Frostgate / Day 48 Greybridge labels are retained only as historical staging references, not later campaign events. All 90 former choices remain zero-cost story alternatives with no resource, unit, route, relationship, treaty, office, legal or battle-result side effects; no post-opening choice is offered. Existing 700 Domain security, 1,000 Banner, conventional imperial army, treasury and institutional authority boundaries remain unchanged. Legacy saves do not receive retroactive dispatches.

## Volume LXIV — The Price of the Causeway (ten-officer Black Banner ensemble)

- **Manuscript / seven-axis character development:** `manuscript/character-development/expanded-journeys/64-the-price-of-the-causeway.md`
- **Former runtime controller:** `black_warrant_godot/scripts/campaign_state.gd`, `ten_character_story_state`, arc `causeway_price`; Day-358/four-day gates retired, with the `grimwater` → `greybridge` → `blackthorne_keep` order retained as story architecture.
- **Dossiers and relationship UI:** `black_warrant_godot/data/characters.json` — ten existing biographies gain conditional Volume LXIV direction, individual dialogue lines, reciprocal professional relationship links and `ext_1083` in `archiveRecordIds`. Primary Archive IDs and source-backed identity anchors remain unchanged.
- **Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1083`, linked to exactly the ten existing officer IDs; 1,083 total cards.
- **Regression:** `black_warrant_godot/tests/test_ten_character_stories.gd` (21 arcs / 63 stages / 189 options across the shared controller) and `test_dossier_archive_integrity.gd` (ext_1083 and dossier-link checks).
- **Hard boundaries:** Grimwater and Greybridge are separate existing assessment sites; no continuous route is presumed. All nine preserved story alternatives cost zero SM and change no troop, stock, route, relationship score, office, treaty, court finding or battle result; none is dispatched after Day 1. The 1,000 Banner / 700 Domain security distinction, Ysabet treasury authority, Halric High Court authority, Hadrik forge role, Edran Academy role, Aldwin field deployment, Roderic cavalry-arm command, Seraphine company remit, Torren reconnaissance and Brynn's standard-bearer office remain unchanged. Save version remains 6; old saves beyond Day 358 migrate without a retroactive dispatch.



## Aliya Garamov–Eldar / The Ledger Beneath the Salt

- **Authoritative story architecture:** `manuscript/character-development/expanded-journeys/63-the-ledger-beneath-the-salt.md`
- **Legacy branch/state constraints, save compatibility and parley:** `black_warrant_godot/scripts/campaign_state.gd` (`aliya_salt_mire`; no post-opening dispatch)
- **In-game Archive record:** `black_warrant_godot/data/story_cards.json` (`ext_1082`)
- **Character dossier:** `black_warrant_godot/data/characters.json` (`aliya_jamiyeva`, present House style Aliya Garamov, born Jamiyeva)
- **Regression coverage:** `black_warrant_godot/tests/test_aliya_salt_mire.gd`

The Blackthorne Keep → Redmill Market → Blackthorne Keep inquiry remains a conditional story design; former Day-183 and 42-day runtime gates are retired. It references Mara Venn's existing market-record expertise and legacy CampaignState/Chronicle/parley state for compatibility, not a post-opening dispatch. Limited correspondence never proves a transfer, prisoner identity, guilt or exoneration. Aliya and Eldar's established marriage is genuinely loving; Eldar supports her agency without taking over the inquiry. The story adds no character, settlement, route, office, treaty, relationship score, grain, troop, vote or automatic verdict. Legacy v6 story-state fields remain readable; no post-opening Salt-Mire dispatch is offered.


## Volume LXV — The Things a Title Cannot Decide

- **Authoritative story architecture:** `manuscript/character-development/expanded-journeys/65-the-things-a-title-cannot-decide.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd`, existing `ten_character_story_state` controller; nine additional arc IDs, three stages each.
- **Archive:** `black_warrant_godot/data/story_cards.json` — `ext_1084`.
- **Dossiers:** `black_warrant_godot/data/characters.json` — Torsten Frostmane, Hakon Strom, Verena Bargewell, Brennan Oakhart, Rowena Briar, Edwyn Marr, Helena of Veyrmark, Mira Solen and Gideon of the River Ford.
- **Regression:** `black_warrant_godot/tests/test_nine_lives_stories.gd`, called by `.github/workflows/validate-world-canon.yml`.

The nine character stories remain conditional authorial designs in their authored order; former Days 370–466 and their 12-/4-day runtime intervals are retired. The nine existing seats are reused: Frostspire Bastion, Kraken's Reach, Five-Mouths Port, Stag's Leap Keep, Thornhall, Valedorn, Silvercross, Falcrest and Thornwall Keep. All 27 former choices remain zero-cost alternatives with their attributed counterparty/obligation design preserved in the Archive; no new post-opening branch is persisted. The exact prior choice is shown in the next stage. Existing v6 story-state fields remain readable; no new dispatch is offered after Campaign Day 1; no backdated dispatch appears. No new NPC, family history, route, settlement, stock, unit, office, jurisdiction, law, treaty, relationship score, legal finding, diagnosis, flood loss or predetermined outcome is introduced.


## Volume LXVI — The Unpaid Price of Power
- **Authoritative conditional story:** `manuscript/character-development/expanded-journeys/66-the-unpaid-price-of-power.md`
- **Runtime:** `black_warrant_godot/scripts/campaign_state.gd` (`ten_character_story_state`; ten appended arc IDs including the separate `hakon_beacon` key)
- **In-game Archive:** `black_warrant_godot/data/story_cards.json` (`ext_1085`)
- **Regression:** `black_warrant_godot/tests/test_nine_lives_stories.gd` (nineteen character arcs in the extended suite) and `black_warrant_godot/tests/test_ten_character_stories.gd` (legacy v6 migration coverage)

Ten existing characters retain three-stage conditional story designs at their established seats; former Days 478–586 runtime gates are retired. The legacy shared controller's four-day spacing, pending-choice validation, prior-branch carry-forward, Chronicle and obligation-ledger state remains available for save compatibility; none is dispatched after Campaign Day 1. All 90 choices cost zero SM and do not create resource, relationship, troop, route, jurisdiction, legal or campaign-result side effects. Hakon's beacon chain is separate from and does not overwrite his earlier sounding arc. Old save fields are retained for compatibility; the authored story chain is closed from Campaign Day 1.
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



## Volumes LXXIV–LXXIX — Interconnected Relationship Histories

- **LXXIV — The Weight That Six Men Measured:** Korvin Varga, Edric Stoneward, Hadrik Stonehand, Harlan Wycliffe, Benedict Crownhall and Ysabet Marlowe. Engineering qualification, material condition, transport, payment and audit.
- **LXXV — The Names Beneath the Linen:** Nella Reed, Mathias Wrenford, Serella Garamov, Ysabet Marlowe and Isolde Fenwick. Household work, caregiving, recordkeeping, dignity and separate domestic, dynastic, financial and clinical authority.
- **LXXVI — The Flag That Was Read Sideways:** Oswin Fletcher, Torren Reed, Brynn Calder, Tavian Rusk, Cedric Ravenshield and Roderic Vale. Signal visibility, reconnaissance, ranged assessment, formation acknowledgement and command responsibility; no added battle.
- **LXXVII — The Letters That Never Became an Alliance:** Amara Garam, Nadir Varkhan, Corin Avarenne, Saran Temur, Eira Hald and Orren Thornhart. Separate pre-campaign correspondence, envy and inherited expectations; no alliance or future succession outcome.
- **LXXVIII — The Seven Refusals:** Elsbeth Goldmere, Othmar Veyrmark, Oswin Ironholt, Cedric Ashbourne, Valric Thornwall, Aurelian IX and Lysa Quill. Seven independent objections to a misleading institutional summary; no electoral result.
- **LXXIX — The Price of an Honest Invoice:** Rellan Quist, Albrecht Silvermint, Mina Pell, Verena Bargewell and Dorrik Vask. Financial instruments, brokerage, production, transport, receipt, inspection and settlement; no fraud finding or invented debt.

**Godot integration:** Public-safe, read-only Royal Archive records ext_1101–ext_1106 are linked from 35 existing dossiers through `archiveRecordIds`; 37 existing-dossier relationship edges are exposed through the existing navigable Relationships panel. These are descriptive histories only: no relationship score, NPC memory, private knowledge, CampaignState field, dispatch, scene, quest, mission, authored campaign event, choice, Chronicle mutation, new NPC/location/office/resource/route or save migration is added. The 134-character registry remains unchanged; the Archive totals 1,107 records; save version remains 6.



## Volumes LXXX–LXXXIII — The Relationship Web, continued

- **LXXX — The Man Who Counted the Doors:** Captain Maeron Dusk, Lord Chamberlain Othric Pell, Lady Beatrice Fenwick, Master Garran Holt and Lord Lucien Veyne. Admission, schedule, precedence, household access and strategic interpretation remain separate acts; no audience or conspiracy is invented.
- **LXXXI — The Faith That Had No Answer:** Abbess Celeste Morn, Arch-Prelate Solon Vane, Pontiff-King Aurelian IX, Arven Talm and Sela Fen. Charity capacity, doctrinal limits, constitutional authority, lay speech and clinical care remain distinct. No miracle, diagnosis, patient outcome, Church bloc or Elector vote is created.
- **LXXXII — The Steward’s Winter:** Lord Brennan Oakhart, Mistress Rowena Briar, Mara Venn, Rellan Quist, Guildmistress Verena Bargewell and Dorrik Vask. Winter labour and the human burden omitted from seasonal totals; earlier bank, kiln, grain-discrepancy and invoice histories are not repeated or overwritten.
- **LXXXIII — The Unsent Assurance:** Duchess-Consort Helena of Veyrmark, Grand Duke Othmar, Ilyan Serat, Master Banker Albrecht Silvermint and Empress Dowager Vaelora Varkhan. An unapproved draft never enters dispatch; prepared text is not an authorised message, receipt or assurance. Ilyan Serat is not Ilyan Sorell.

**Godot integration:** Read-only public Archive records ext_1107–ext_1110 connect 21 existing dossiers through `archiveRecordIds`; 32 directed descriptive relationship links use the existing dossier Relationships panel. Celeste Morn and Solon Vane receive restrained public-safe dossier biographies from their established offices, without invented age or family history. The records create no CampaignState field, relationship-axis delta, NPC memory, scene, quest, mission, dispatch, event, choice, Chronicle mutation, new character, location, office, resource, route or save migration. The roster remains 134; the cumulative runtime Archive is 1,130; current SAVE_VERSION is 7. All history ends before Campaign Day 1 · Late Autumn · 06:00.


## Runtime integration — Directed Relationships & Realm Almanac

- **Relationship engine:** `black_warrant_godot/src/core/grand_strategy_engine.gd` owns the seven directed axes (trust, standing, deterrence, respect, loyalty, affection, resentment). Missing axes remain unrated; the first runtime-only change uses an explicitly neutral 50 baseline. Values are source → target, never mirrored automatically.
- **Campaign persistence:** `black_warrant_godot/scripts/campaign_state.gd` stores `directed_relationships` additively in the current `SAVE_VERSION = 7` save. Legacy trust remains readable as Eldar → character trust; the later v7 increment belongs to the character aptitude profile integration.
- **Canon seeds:** Halvar → Eldar uses the seven exact initial values from `docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md` §8; Toğrul → Eldar loyalty is immutable at 100. Eldar and Aliya's exceptionally loving marriage is descriptive canon, but no numeric affection baseline is invented; both directions remain unrated until a numeric source or player-led event exists.
- **Dossier presentation:** `black_warrant_godot/ui/screens/character_dossier_book.gd` displays both directions; `UNRATED` means there is no sourced baseline or recorded event, not a hidden default score.
- **Realm almanac:** `black_warrant_godot/data/realm_almanac.json` contains 13 source-linked political entries and distinguishes the seven living empires, Valedorn kingdom, Garamov Domain, Veyrmark, Lumenhold, Marcher League and Hollow Crown. `Vault.realm_almanac` loads it; `domain_crowns_panel.gd` exposes it under Cultures & Faiths. Unknown realm-wide religious practice is explicitly marked unspecified.
- **Diplomacy:** The Crown screen exposes the existing four treaty instruments with catalogue costs and eligibility; it does not invent new treaties or votes.
- **Regression:** `black_warrant_godot/tests/test_relationship_axes_and_realm_almanac.gd`; included in `.github/workflows/validate-world-canon.yml`. `scripts/validate-godot-vault.mjs` validates almanac schema, identity and provenance.


## Seven Electoral Offices — canonical runtime contract

- The Seven Electors are offices, not the seven living imperial rulers, Valedorn's incumbent claimant, the Garamov Domain or the Marcher League. The exact office/holder pairs are: Church of First Light — Pontiff-King Aurelian IX; Western Houses — Lord Paramount Cedric Ashbourne; Northern Marches — Marquess Valric Thornwall; Goldmere — Countess Elsbeth of Goldmere; Veyrmark — Grand Duke Othmar; Ironvale — Lord Oswin Ironholt; Chartered Cities — Magister Lysa Quill.
- Runtime ownership: `black_warrant_godot/src/core/campaign_modules/electoral_council.gd` owns the canonical office registry, opening records, save sanitization, petition delivery, formal recognition and four-of-seven threshold. `CampaignState` exposes the action API; `save_codec_v7.gd` migrates legacy v7 elector records without treating the former Garamov Domain entry as an Electoral office.
- The opening state records **0 of 7** formal recognitions. The former `garamov_domain` pseudo-Elector is discarded. Only directly identity-matched legacy standing for Countess Elsbeth and Grand Duke Othmar is retained; unsupported identity/office pairings return to the neutral 50 baseline. Legacy vote counts are never carried forward.
- Sending a sealed petition costs 800 SM and increases diplomatic standing by 14; follow-up envoys have the same cost. Neither action grants a vote. At 75 standing the player may request a formal decision; only the explicit formal-recognition action records an Electoral seal. The office holder and each office's public concern remain visible in the existing Domain & Crowns screen and link to the existing character dossier.
- Four formal recognitions trigger the existing acclamation dispatch. Its accept/defer/refuse choice is persisted as `high_throne_status` without teleporting Eldar, changing jurisdiction, commanding another polity or pretending that a coronation has already occurred. Refusal preserves the recorded office decisions and leaves the next lawful disposition unresolved. The office records and status are additive to SAVE_VERSION 7.
- Regression: `black_warrant_godot/tests/test_seven_elector_council.gd`; included in `.github/workflows/validate-world-canon.yml`.

## Living Civilization Atlas — Campaign Reckoning, Culture and Family Companions
- Runtime supplement: `black_warrant_godot/data/civilization_atlas.json` (13 realm profiles, Campaign Reckoning display calendar, 18 named river-system references and six coastal/island entries, languages, religious traditions, institutions, legal customs, minor heraldry, maritime doctrine, smallfolk pressures, ballads and a non-canonical northern displacement scenario seed).
- Animal register: `black_warrant_godot/data/family_companions.json`; loaded by `black_warrant_godot/scripts/vault.gd` and surfaced in `black_warrant_godot/ui/screens/character_dossier_book.gd`. Vargan and Mortuus remain Eldar's established companions; Cinder, Brann and Rowan are selected family companions with care/behaviour boundaries, not combat buffs.
- Campaign date display: `black_warrant_godot/scripts/campaign_state.gd:get_campaign_calendar_date()` and `black_warrant_godot/ui/hud/campaign_hud.gd`. Campaign Day remains primary; the 365-day CR label follows four 91-day seasons plus Crownrest, assigns no absolute historical date or birthday, and does not change SAVE_VERSION 7.
- In-game presentation: `black_warrant_godot/ui/screens/domain_crowns_panel.gd` extends the existing Cultures & Faiths view with atlas, customs, geography, institutions and scenario records. `black_warrant_godot/data/story_cards.json` adds ext_1111–ext_1129 as reference-only Archive entries, not dispatches.
- Canon correction: `black_warrant_godot/src/world_sim/settlement_activities_sim.gd` and `black_warrant_godot/src/ui/settlement_hub_modals.gd` block organized alley-syndicate takeover inside every Garamov Domain settlement; the existing outside-settlement activity remains.
- The river/shoreline gazetteer deliberately adds names without claiming unverified coordinates, polygons, route edges or new settlement nodes. Map geometry must be reconciled against the existing river raster and authoritative geography before labels are pinned to the rendered world.



## Volumes LXXXV–XC — Six retrospective histories

- **LXXXV — The Crown's Last Ordinary Winter:** King Aldric III, Queen Marielle Valemont, Queen Dowager Elenora, Queen Isolde Valemont, Lord Chamberlain Othric Pell and High Justiciar Edwyn Marr. Household accounting, distinct family identities, palace protocol and judicial independence.
- **LXXXVI — The Muster That Arrived on Paper:** King Rovan III, Hadran Keld, Torsten Frostmane, Severan Korr, Halric Voss and Oswin Ironholt. Muster readiness, local obligations, industrial supply and separate military command.
- **LXXXVII — The Well Was Shared, the Herds Were Not:** Arslan Temur, Khasar Tegin, Tumar Bek, Edran Sarven and Saran Temur. Seasonal water and pasture, remount fitness, safe conduct and lawful fosterage.
- **LXXXVIII — Power and the Price of Being Obeyed:** Darius Varkhan, Seraphine Varkhan, Vaelora Varkhan, Severic Nhal, Mira Solen and Veyra Sorn. Centralization, household influence, human intermediary limits, Avarran chancery and Valedorn grievance; no shared conspiracy.
- **LXXXIX — The Pass That Could Not Be Owned:** Yseld Avarenne, Caelia Varden and Corin Avarenne. Grey Pass, a defended crossing, engineering qualification and the limits of sovereign and technical authority.
- **XC — The Name Before the Claim:** Edric Aldricson, Tomas Veyr, Roderic Vael, Maerwynn Solmere, Edrin Vale and Kerran Vale. Genealogy, legal recognition, custody, endorsement and competing sources of legitimacy; no succession outcome.

**Godot integration:** Public, read-only Royal Archive records ext_1131–ext_1136 link to 32 existing dossiers through archiveRecordIds. Thirty-two existing biographies receive targeted retrospective addenda, including new source-bounded biographies for Aldric III and Marielle Valemont. Eleven directed descriptive relationship links use the existing dossier Relationships panel. No new character, location, route, office, force, resource, CampaignState field, relationship score, NPC memory, present-day scene, quest, mission, authored campaign event, dispatch, choice, Chronicle mutation or save migration is created. The roster remains 134; the combined Archive contains 1,138 records including Volume LXXXIV's governance record ext_1130; SAVE_VERSION remains 7. All six histories end before Campaign Day 1 · Late Autumn · 06:00.


## Volume XCI — The Architecture of Obligation

- **Retrospective manuscript:** `manuscript/character-development/expanded-journeys/91-the-architecture-of-obligation.md`
- **Architectural/strategic profiles:** `black_warrant_godot/data/civilization_atlas.json` → `architecturalAtlas.entries` (27 profiles; 22 ten-axis landmark design charters, existing-settlement links, design decisions, live gameplay hooks and canon guardrails).
- **Existing settlement cross-links:** `black_warrant_godot/data/locations.json` → `architecturalProfileId` (25 existing settlement records; the 120 settlements and 190 route edges are unchanged).
- **Public retrospective character summaries:** `black_warrant_godot/data/historical_biographies.json` (44 existing dossier characters across 11 past-history collections).
- **Public read-only Royal Archive record:** `black_warrant_godot/data/story_cards.json` → `ext_1137`; linked through existing `archiveRecordIds`.
- **In-game location folios:** `black_warrant_godot/ui/screens/domain_crowns_panel.gd` → Architecture & Landmarks tab with location-art previews, ten-axis landmark charters, ADD/DEEPEN/ADAPT/REJECT decisions, existing gameplay hooks and settlement Locate actions connected in `black_warrant_godot/scripts/main_ui.gd`.
- **Live landmark context:** the same folio reads existing route edges, polity standing/stances/treaties, active march destination and progress, the five-stratum Deep Reach survey and Monolith watch readiness without state mutation, a new story engine or save fields.
- **Native strategic-map landmark silhouettes:** `black_warrant_godot/src/overworld/landmark_silhouette_builder.gd`, mounted by `black_warrant_godot/scripts/world_3d.gd`; 37 existing settlement IDs receive grouped MultiMesh visual signatures, covered by `black_warrant_godot/tests/test_architectural_historical_atlas.gd`. These are map-scale visual identifiers, not new settlements or full walkable city scenes.

- **Landmark programme:** `docs/SOVEREIGN_LANDMARK_DEVELOPMENT_CHARTER.md` records the GoT benchmark comparisons and the original B.W. architecture decisions. Proposed features are read-only design blueprints, not completed construction.
- **Monolith frontier boundary:** its Northern Archipelago, possible non-contact communities and prehistoric-fauna inspirations remain unverified research questions. No new location, species, expedition, battle, NPC memory or save state is created.
- **Dossier display:** `black_warrant_godot/scripts/vault.gd` loads the biography index; `black_warrant_godot/ui/screens/character_dossier_book.gd` exposes only public-safe retrospective summaries.
- **Validation:** `scripts/validate-godot-vault.mjs` and `black_warrant_godot/tests/test_architectural_historical_atlas.gd` cover all 27 profiles, 25 existing-settlement links, ten-axis programme fields, ADD/DEEPEN/ADAPT/REJECT decisions, Monolith material/height and frontier evidence gates, Archive linkage and save-version stability.

The 1,000-foot Monolith specification applies to the principal central escarpment of the existing 300-mile defence line. The engineered wall body is solid glacial ice without a masonry core; height varies at natural glacier, ridge and bedrock transitions. Ice creep, fracture, heat, meltwater and maintenance remain physical constraints. Existing garrison and population figures remain unchanged. Bitterglass remains an unmapped historical subsite within the existing flooded mine. No new character, location, route, polity, office, force, resource, relationship score, NPC memory, present-day scene, mission, quest, campaign event, dispatch, choice, CampaignState field or save migration is introduced. All history ends before Campaign Day 1 · Late Autumn · 06:00.

