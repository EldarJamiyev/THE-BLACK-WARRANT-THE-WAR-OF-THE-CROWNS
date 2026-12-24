---
name: godot-combat-controller
description: Grounded 3rd-person CharacterBody3D controller, SpringArm3D camera, medieval melee/crossbow ballistics, FOV+raycast AI perception, AttackTokenManager, and pooled VFX.
---
# Godot 4.8 Combat, Character Controller & AI (`godot-combat-controller`)

## Third-Person Grounded Controller (`eldar_controller.gd`)
1. **Responsive Movement:** Source/Quake-style ground acceleration/friction curves, `0.2x` air strafe, `0.12s` coyote time, `0.15s` jump/attack input buffer, `floor_snap_length = 0.3`, `floor_max_angle = deg_to_rad(46)`.
2. **Traversal & Feel:** `0.45m` stair-step ray climber, smooth crouch with overhead `ShapeCast3D` stand-check, landing camera dip, sprint FOV kick (`+6°`), surface-raycast footsteps (`AudioStreamRandomizer`), and `2.5m` `[E]` interaction raycast.
3. **Camera Rig:** Nested `YawPivot -> PitchPivot -> SpringArm3D (margin=0.2)` with instant wall zoom-in and smooth lerp distance recovery.

## Tactical Combat & AI (`battle_3d.gd` & `src/components/`)
1. **Grounded Medieval Combat:** Directional melee slash/thrust hitboxes, shieldwall mitigation, ballistic crossbow bolts (`continuous_cd`), damage matrix (`Physical/ArmorPiercing/Fire` vs `Flesh/Plate/Shield`), modular `StatusEffectData` (`Bleed/Stagger/Frostbite/Rally`), and `0.04s` hitstop.
2. **Readable Tactical AI:** FOV dot-product pre-filter (`dot > 0.5`) before visibility raycasts, `NavigationAgent3D` with RVO2 avoidance, flanking sightline penalties, and `AttackTokenManager` capping simultaneous melee attackers.
3. **Zero-Allocation Feedback:** `HitFlashComponent` & `DissolveComponent` via `instance uniform` (zero material duplication), `VfxPool` ring buffers (`GPUParticles3D` sparks/blood + `DamageNumber3D` pool), directional damage HUD arc, and crisp hitmarkers.
