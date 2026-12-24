# ARCHITECTURE.md — *The Black Warrant* (Godot 4.8 Vulkan Forward+)

## Single-Engine Runtime Overview
`black_warrant_godot/` is the sole game runtime (Godot 4.8, Vulkan Forward+, 1920×1080 `canvas_items` / `expand`, MSAA 2x, 4096px 4-split PSSM shadows).

## Autoloads (Strict Cap: 4)
1. `Vault` (`res://scripts/vault.gd`): Loads standalone canonical JSON (`data/characters.json`, `data/locations.json`, `data/story_cards.json`, `data/songs.json`) and runtime images from repo `../assets/`.
2. `AudioManager` (`res://scripts/audio_manager.gd`): Routes all 40 MP3 tracks (`Music` bus), combat/UI SFX (`SFX`/`UI` buses), and voice clips (`Voice` bus) through `AudioServer` with soft limiting and `AudioStreamRandomizer`.
3. `CampaignState` (`res://scripts/campaign_state.gd`): Day 1 Dawn Watch campaign kernel, 7 Electors, winter grain, 5-stratum Deep Reach, offline/optional-AI parley, and `save_version: 2` JSON persistence.
4. `Events` (`res://src/core/events.gd`): Global cross-system signal bus (`damage_dealt`, `unit_killed`, `weapon_equipped`, `location_entered`, `keep_mode_toggled`, `telemetry_toggled`).

## Named 3D Physics Layers
`1:World`, `2:Player`, `3:Ally`, `4:Enemy`, `5:Hitbox`, `6:Interact`, `7:Projectile`, `8:Trigger`

## Core Game Modes (Single Seamless Scene Tree)
- **Grand Strategy Continent (`World3D`):** `384×192` PBR terrain shader, Nordic ocean shader, 8 Blender 5.3 8K architectural/prop GLBs, 3D roads, 9,500 GPU-instanced pines, rigged Eldar retinue, CK3/Manor-Lords tilted orbit camera.
- **Real-Time Tactical Bridge Battle (`Battle3D`):** AABB-normalized Greybridge arena, rigged skeletal formations (`RiggedUnit` with `BoneAttachment3D -> GripOffset -> WeaponMount`), `AnimationTree` upper/lower masking, `AttackTokenManager`, `VfxPool`, `HitFlashComponent`/`DissolveComponent`, `PhysicalBone3D` ragdolls.
- **Walkable 3D Blackthorne Keep (`Keep3D`):** Third-person Eldar Garamov (`CharacterBody3D` + `SpringArm3D`), interactive candlelit court NPCs (`LookAtModifier3D` + `[E]` parley), interactive Armory Rack (`InventoryResource` socket weapon swap), and War Table return.
- **Minimalist Oak-Brass-Vellum HUD (`MainUI`):** Leaves 85%+ screen open to live 3D world; hosts Court/Parley, Codex (1,025 cards), Settings (`user://settings.cfg`), Telemetry HUD, and Dev Console (`` ` ``).
