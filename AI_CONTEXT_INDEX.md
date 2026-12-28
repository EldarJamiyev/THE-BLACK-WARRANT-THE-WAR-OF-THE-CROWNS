# AI Context Index — *The Black Warrant* (Godot 4.8-Only Edition)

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
