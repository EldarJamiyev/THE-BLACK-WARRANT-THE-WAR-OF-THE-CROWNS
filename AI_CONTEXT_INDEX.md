# AI Context Index — *The Black Warrant* (Godot 4.8-Only Edition)

Consult this map after `AGENTS.md` and `GEMINI.md` to jump directly to authoritative files without scanning the whole repo.

## Authoritative Engine & Launch
- **Sole Game Engine:** `black_warrant_godot/` (Godot 4.8 Vulkan Forward+, GDScript 2.0)
- **One-Click Windows Launcher:** `PLAY_BLACK_WARRANT_3D.bat`
- **Architecture & Error Memory:** `black_warrant_godot/ARCHITECTURE.md`, `black_warrant_godot/KNOWLEDGE_BASE.md`, `black_warrant_godot/VISUAL_STYLE.md`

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
