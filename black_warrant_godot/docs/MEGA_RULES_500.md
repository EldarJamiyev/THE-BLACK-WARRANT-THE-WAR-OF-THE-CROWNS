# MEGA_RULES_500.md — Indexed 500-Rule Engineering Reference Map

Maps all 500 Godot 4.8, Blender 5.3 Rigging, Socket-Grip, OSS Mining, Combat/Physics, Optimization, and Antigravity Workflow rules (Categories 1–11) to their authoritative skill, script, or automated check so zero rules are lost and active turn context stays lean.

| Category | Rule IDs | Authoritative Skill / Governance File | Automated Enforcement / Artifact |
|---|---|---|---|
| **1. Core `.agents/skills/` Architecture** | 1–25 | `godot-4-strict`, `blender-rig-auto`, `godot-socket-grip`, `oss-github-miner`, `godot-qa-memory`, `skill-router.mjs` | `< 100`-line skills, `project.godot` layers/InputMap/buses, `KNOWLEDGE_BASE.md` |
| **2. Astra Upfront Planning** | 26–50 | `GEMINI.md`, `godot-qa-memory` | `ARCHITECTURE.md`, `SCENE_MAP.md`, `SIGNAL_GRAPH.md`, `save_version: 2`, acceptance criteria |
| **3. Opus Surgical Execution** | 51–75 | `godot-4-strict`, `systematic-debugging-tdd` | `godot --headless --check-only` (0 errors/warnings), `%UniqueNames`/`@export`, `_physics_process` purity |
| **4. Blender Python (`bpy`) Rigging** | 76–100 | `blender-rig-auto` | `scripts/blender_rig_auto.py` + `qa_rig_report.json` (`metric 1.0`, `-Y` forward, `(0,0,0)` soles, `weapon_socket_r/l`, `<= 4` weights, uncompressed `+Y Up` `.glb`) |
| **5. Godot Skeleton & Weapon Sockets** | 101–125 | `godot-socket-grip` | `src/components/weapon_socket_rig.gd` (`Skeleton3D -> BoneAttachment3D -> GripOffset -> WeaponMount`), `test_socket_grip.gd` (`< 0.05m` gate) |
| **6. 3D Character Controller & Physics** | 126–150 | `godot-combat-controller` | `src/entities/eldar_controller.gd` (accel/friction, 0.12s coyote, 0.15s buffer, stair-step, crouch `ShapeCast3D`, `SpringArm3D`, `[E]` interact) |
| **7. OSS GitHub & CC0 Mining** | 151–175 | `oss-github-miner` | `scripts/oss_mine_helper.mjs` (`../_ref/` sandbox, MIT/Apache-2.0/BSD/CC0 gate, `THIRD_PARTY_LICENSES.md`, `ADDONS.md`, post-mine delete) |
| **8. Performance & Rendering** | 176–200 | `godot-4-strict`, `performance-optimization` | `MultiMeshInstance3D`, `GPUParticles3D`, `VfxPool`, `instance uniform`, `StringName`, typed `Array[T]`, `< 1500` draw calls, `0` orphans |
| **9. AI, Combat & Gameplay** | 201–225 | `godot-combat-controller`, `game-ai` | `AttackTokenManager`, FOV+raycast perception, `StatusEffectData`, `InventoryResource`, `SettingsMenu`, `DevConsole`, `--smoke-test` |
| **10. Multi-Agent & Workflow Mastery** | 226–250 | `AGENTS.md`, `godot-qa-memory` | Max 4 autoloads, `AudioStreamRandomizer`, `NOTIFICATION_WM_CLOSE_REQUEST`, `CHANGELOG.md`, `sync-completed-work.mjs` |
| **11. 250 Rapid-Fire Micro-Tricks** | 251–500 | Distributed across `godot-4-strict` (251–300, 351–430), `blender-rig-auto` (301–350), `godot-qa-memory` (431–500) | `is_zero_approx()`, exp-decay `lerpf`, `HitFlashComponent`, `DissolveComponent`, `DamageNumber3D` pool, Plan→Type→OSS→Diagnose→Playtest→KB→Commit loop |
