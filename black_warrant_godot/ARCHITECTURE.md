# ARCHITECTURE.md — *The Black Warrant: The War of the Crowns* (Godot 4.8 Vulkan Forward+)

## Single-Engine Runtime Overview
`black_warrant_godot/` is the sole game runtime (Godot 4.8 Vulkan Forward+, built-in **Jolt Physics** 3D engine, GDScript 2.0 strict static typing, 1920×1080 `canvas_items`/`expand`, MSAA 2x, 4096px 4-split PSSM shadows, ACES Filmic `tonemap_white=6.0`, SSAO+SSIL, Poly Haven CC0 2K PBR normal/roughness suites & Nordic HDRI, zero runtime npm dependencies). Launched via `PLAY_BLACK_WARRANT_3D.bat`. Visual lock enforced in `VISUAL_STYLE.md`.

## Autoloads (Strict Cap: 4)
1. `Vault` (`res://scripts/vault.gd`): Standalone canonical JSON vault (`134` characters with Eldar Garamov `99/100` peak-human canon, `120` settlements, `13` polities with Aurevannis as Ashen Empire capital, `190` corridors, `1,094` Story Cards, `40` MP3 tracks, `31` frontier watch stations, `5` Deep Reach strata), runtime texture loader (`../assets/`), and CC0 Poly Haven PBR/HDRI helpers (`load_pbr_tex`, `load_hdri_tex`, `make_pbr_material`).
2. `AudioManager` (`res://scripts/audio_manager.gd`): Routes all `40` MP3 tracks (`Music` bus) with smooth crossfades, dual-layer contextual ambient soundscapes (`Ambient` bus: wind/hearth/battle), combat/UI SFX (`SFX`/`UI` buses) via `AudioStreamRandomizer`, and voice clips (`Voice` bus) through `AudioServer` with soft limiting.
3. `CampaignState` (`res://scripts/campaign_state.gd`): Day 1 Dawn Watch (`06:00`, Late Autumn) grand strategy kernel (`blackthorne_keep`, `200/1,000` Black Banner, `7` Electors requiring `4`, winter grain, 5-stratum Deep Reach, offline/optional-AI parley, treaties, Blackthorne Academy & 31 Watch Stations readiness, Epistemic Separation ledger, and `SAVE_VERSION = 6` backward-compatible migration from v1–v5). Delegates A* routing and 13-polity daily Utility AI ticks to `GrandStrategyEngine` (`res://src/core/grand_strategy_engine.gd`).
4. `Events` (`res://src/core/events.gd`): Global cross-system signal bus (`damage_dealt`, `unit_killed`, `weapon_equipped`, `location_entered`, `keep_mode_requested`, `parley_requested`, `interact_prompt_changed`, `battle_requested`, `telemetry_toggled`, `dev_console_toggled`).

## Canon-Bounded Social & Realm Data

- `Vault` also loads `data/realm_almanac.json` (13 source-linked political records) for the Crown screen's Cultures & Faiths almanac. It does not create a new polity or infer undocumented religious practice.
- `GrandStrategyEngine` maintains the seven directed personal relationship axes. `CampaignState.directed_relationships` persists those values additively in SAVE_VERSION 6; unknown axes remain unrated, and documented fixed values are protected.
- The Dossier Book shows relationship direction separately; treaty choices are catalogue-driven, including the existing Elector Pact and canonical costs.
## Named 3D Physics Layers
`1:World`, `2:Player`, `3:Ally`, `4:Enemy`, `5:Hitbox`, `6:Interact`, `7:Projectile`, `8:Trigger`

## Core Game Modes (Single Seamless Scene Tree)
- **Grand Strategy Continent (`World3D` — `scripts/world_3d.gd`):** `512×256` PBR alpine-granite terrain (`world_terrain.gdshader` with cloud shadows & winter snow blend), Nordic ocean (`ocean_water.gdshader`), Blender 5.3 8K architectural/prop GLBs, CCW stone highways, live 3D march trail (`ImmediateMesh`), 9,500 GPU-instanced pines, circling ravens (`MultiMeshInstance3D`), drifting valley mist, frontier raiders, rigged Eldar retinue, camera bookmarks, and sovereign tilted orbit camera.
- **Grand Strategy Simulation (`GrandStrategyEngine` — `src/core/grand_strategy_engine.gd`):** A* shortest-path corridor solver (`find_route`, `compute_route_distance_km`) over the 120-settlement / 190-route network, deterministic 13-Polity daily Utility AI (`step_polities_daily`) with bounded `-100..100` standings, treaty negotiation (`negotiate_treaty`), Blackthorne Academy / 31 Watch Stations readiness, and Epistemic Separation (`facts`, `beliefs`, `rumors`).
- **Real-Time Tactical Bridge Battle (`Battle3D` — `scripts/battle_3d.gd`):** Sculpted Greybridge alpine gorge (`gorge_river.gdshader`), instanced Nordic conifers, banners, grass/snow, rigged skeletal warriors (`RiggedSoldier` via `WeaponSocketRig`: `Skeleton3D -> BoneAttachment3D -> GripOffset -> WeaponMount`, verified `< 0.05m` grip), forged armor PBR (`medieval_armor.gdshader`) with fluted pauldrons and flowing tapered capes (`cape_cloth.gdshader`), `[V]` Direct Command of Eldar Garamov (`DirectionalCombatState`), Commander Rally Horn `[Q]`, `AttackTokenManager`, `VfxPool`, hitstop, and weapon/shield death drops.
- **1v1 Courtyard Honor Duel (`Duel3D` — `scripts/duel_3d.gd`):** Enclosed circular Blackthorne courtyard with 4-directional melee combat (`DirectionalCombatState`), shield parry/bash, animated spectator gallery, and grounded death weapon drops.
- **Walkable 3D Blackthorne Keep (`Keep3D` — `scripts/keep_3d.gd`):** Gothic vaulted Great Hall with Damascus crimson-gold woven runner (`royal_carpet.gdshader`), sculpted Oak War Table, roaring hearth (`GPUParticles3D`), real 3D Armory Rack (`InventoryResource` socket weapon swap), interactive Great Survey Archive Lectern (`1,094` records; opens the live Archive), seated highland wolf companion **Vargan** beside the hearth, third-person `EldarController` (`CharacterBody3D` + `SpringArm3D`), and eye-to-eye facing Court Councilors (`CourtNPC` + `[E]` parley).
- **Northern Sovereign Interface (`MainUI` — `scripts/main_ui.gd` + `res://ui/`):** Modular `.tscn` HUDs and screens driven by `UITokens` (`65/20/10/5` oak/vellum/brass/crimson palette, SIL OFL fonts, antique-brass SVG icons, smooth fade veil). Hosts Campaign HUD, Settlement Inspector, Royal Court with Quick-Parley, **Collector's Edition 2-Page Illuminated Dossier Book** (`CharacterDossierBook` with source-linked expandable biographies, role-specialism chips, interactive relationships, known-age labels, evidence-aware milestones, provisional aptitude estimates and individually attributed Epistemic Separation), Domain & Deep Reach 5-stratum cutaway, Sovereign Archive (1,094 records with semantic collections, per-record provenance and selectable Chronicle entries), Settings (`user://settings.cfg`), Telemetry HUD, and Dev Console (`` ` ``).

## Shaders Inventory (`res://shaders/`)
- `world_terrain.gdshader` — Triplanar alpine granite, Poly Haven 2K normal maps, snowline winter blend, drifting cloud shadows, polity tinting.
- `battle_terrain.gdshader` — 4-layer Greybridge PBR splatmap (meadow grass, wet shoreline mud, cobble road, granite cliffs, snow) with real normal/roughness maps.
- `ocean_water.gdshader` — Cold northern sea waves, fresnel reflection, shoreline foam.
- `gorge_river.gdshader` — `DEPTH_TEXTURE` animated shoreline & bridge-pier foam, riverbed translucency, Fresnel sky reflection, dual scrolling normal maps.
- `medieval_armor.gdshader` — Forged northern steel PBR (`forged_steel` normal/roughness maps, `metallic <= 0.78`, `roughness >= 0.36`, zero plastic shine) with per-instance `flash_amount`.
- `cape_cloth.gdshader` — Shoulder-pinned double-sided northern wool cloak (`wool_fabric` normal/roughness maps) with crimson lining and gold hem.
- `royal_carpet.gdshader` — Damascus diamond-weave crimson wool runner (`wool_fabric` normal/roughness maps) with hammered-gold borders.

## Verification & Quality Gates
- **Static & Canon:** `godot --headless --check-only` (`0` errors/warnings), `npm run lint`, `npm run verify:canon`, `npm run verify:3d`, `npm run release:check`.
- **Automated GUT Suite (`res://tests/`):** `test_eldar_canon.gd`, `test_dossier_archive_integrity.gd`, `test_combat_math.gd`, `test_socket_grip.gd` (`< 0.05m`), `test_save_migration.gd` (`v1/v2 -> v3`), `test_ui_system.gd`, `test_grand_strategy_ai.gd`.
- **Live Playtest Budgets:** `OBJECT_ORPHAN_NODE_COUNT == 0`, `VIEWPORT_DRAW_CALLS_IN_FRAME < 1500`, multi-resolution `--capture-qa` plates inspected side-by-side against `assets/design-refs/`.
