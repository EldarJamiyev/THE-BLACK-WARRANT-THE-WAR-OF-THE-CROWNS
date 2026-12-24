---
name: godot-4-strict
description: Strict Godot 4.8 GDScript 2.0 static typing, scene/layer/input/audio hygiene, .tres Resources, and <1500 draw-call performance budgets.
---
# Godot 4.8 Strict Engineering (`godot-4-strict`)

## Hard Rules (Zero Exceptions)
1. **GDScript 2.0 Static Typing Only:** Explicit types on vars, params, returns (`var speed: float = 5.0`). Ban Godot 3 APIs (`export var`, `onready var`, `instance()`, `KinematicBody3D`, `get_editor_interface()`). Never use `:=` when RHS returns `Variant` (`Dictionary.get()`, `.instantiate()`).
2. **Safe Node References:** Use `%UniqueNames` or `@export var node: Type`; ban fragile `$../../Path` chains and recursive `find_child(..., true)`.
3. **Physics Purity & Frame Independence:** All movement/raycasts inside `_physics_process(delta)`. Multiply integrations by `delta` (except `move_and_slide()` velocity). Smooth damping via `lerpf(a, b, 1.0 - exp(-decay * delta))`; rotations via `Quaternion`/`Basis.slerp()`; compare floats with `is_zero_approx()`.
4. **Guards & Lifecycle:** Check `is_instance_valid()` before dereferencing and `is_inside_tree()` after every `await`. Exclude `[self.get_rid()]` in raycasts. Call `.duplicate()` before mutating shared `.tres` materials/shapes. Pair every `.instantiate()` with pooling or `queue_free()`.
5. **Project Hygiene:** Merge (never clobber) `project.godot` named physics layers (`1:World, 2:Player, 3:Ally, 4:Enemy, 5:Hitbox, 6:Interact, 7:Projectile, 8:Trigger`), programmatic `InputMap`, `AudioServer` buses (`Master -> Music/SFX/UI/Voice` with limiter), and max 4 autoloads (`Vault`, `AudioManager`, `CampaignState`, `Events`).
6. **Data-Driven & Performant:** Move stats/weapons/loot/effects into `class_name` `.tres` `Resource` scripts. Cache `StringName` (`&"move_forward"`), use typed `Array[T]`, `MultiMeshInstance3D`, `GPUParticles3D`, `instance uniform` for hit-flash/dissolve, ring-buffer object pooling, and `AudioStreamRandomizer`.
7. **Verification Gate:** Every edit batch must pass `godot --headless --check-only` / `godot_project_diagnose` with **0 errors, 0 warnings**, `OBJECT_ORPHAN_NODE_COUNT == 0`, and `VIEWPORT_DRAW_CALLS_IN_FRAME < 1500`.
