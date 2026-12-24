# AI Context Index — *The Black Warrant* (Godot 4.8-Only Edition)

Consult this map after `AGENTS.md` and `GEMINI.md` to jump directly to authoritative files without scanning the whole repo.

## Authoritative Engine & Launch
- **Sole Game Engine:** `black_warrant_godot/` (Godot 4.8 Vulkan Forward+, GDScript 2.0)
- **One-Click Windows Launcher:** `PLAY_BLACK_WARRANT_3D.bat`
- **Architecture & Error Memory:** `black_warrant_godot/ARCHITECTURE.md`, `black_warrant_godot/KNOWLEDGE_BASE.md`, `black_warrant_godot/docs/MEGA_RULES_500.md`

## Task-to-File Navigation
| Domain | Primary Files |
|---|---|
| **3D Campaign Continent & Shaders** | `black_warrant_godot/scripts/world_3d.gd`, `shaders/world_terrain.gdshader`, `shaders/ocean_water.gdshader` |
| **Rigged 3D Tactical Bridge Combat** | `black_warrant_godot/scripts/battle_3d.gd`, `src/components/weapon_socket_rig.gd`, `src/entities/rigged_soldier.gd`, `src/components/vfx_pool.gd` |
| **Walkable 3D Blackthorne Keep** | `black_warrant_godot/src/scenes/keep_3d.tscn`, `src/entities/eldar_controller.gd`, `src/entities/court_npc.gd` |
| **HUD, Court, Codex & Settings** | `black_warrant_godot/scripts/main_ui.gd`, `src/ui/settings_menu.gd`, `src/ui/telemetry_overlay.gd`, `src/core/dev_console.gd` |
| **Standalone Canonical Data Vault** | `black_warrant_godot/data/{characters,locations,story_cards,songs}.json`, `black_warrant_godot/scripts/vault.gd`, `scripts/validate-godot-vault.mjs` |
| **Audio & 40 MP3 Soundtrack** | `black_warrant_godot/scripts/audio_manager.gd`, `assets/songs/`, `assets/audio/` |
| **Blender 5.3 Rigging & 8K Pipeline** | `scripts/blender_rig_auto.py`, `scripts/universal_8k_pipeline.py`, `scripts/prepare-godot-3d-assets.mjs`, `scripts/verify-3d-assets.mjs` |
| **OSS Mining & Licenses** | `scripts/oss_mine_helper.mjs`, `black_warrant_godot/THIRD_PARTY_LICENSES.md`, `black_warrant_godot/ADDONS.md` |
| **Canon & Protected Lore** | `ELDAR_GARAMOV_CANON.md`, `WORLD_ATLAS_SEVEN_EMPIRES.md`, `adventure-USN2mtkSgpdm-story-cards-548.json`, `manuscript/` |
| **GUT Tests & Release CI** | `black_warrant_godot/tests/`, `scripts/release-preflight.mjs`, `scripts/export-godot-release.mjs` |
