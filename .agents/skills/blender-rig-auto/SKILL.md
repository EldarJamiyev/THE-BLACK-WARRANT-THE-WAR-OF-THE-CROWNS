---
name: blender-rig-auto
description: Headless Blender 5.3 Python (bpy) metric auto-rigging, non-deforming weapon_socket_r/l palm bones, 4-weight cap, NLA bake, and uncompressed +Y Up GLB export.
---
# Blender 5.3 Auto-Rigging & Socket Pipeline (`blender-rig-auto`)

## Execution Mode
- Run `bpy` automation via Blender MCP or automatically fall back to **strictly ONE sequential** headless CLI process: `blender.exe --background --python scripts/blender_rig_auto.py -- <args>`.
- **Never** sculpt organic character/weapon meshes or weights from scratch — source verified CC0/MIT base geometry first (via `oss-github-miner`). Never ask the user for manual Blender steps.

## Mandatory Character Rigging Contract (`char_*.glb`)
1. **Clean Reset & Metric Lock:** `bpy.ops.wm.read_factory_settings(use_empty=True)`, `unit_settings.system = 'METRIC'`, `scale_length = 1.0`. Delete stray cameras/lights.
2. **Transforms, Origin & Facing:** Apply all transforms (`location=True, rotation=True, scale=True`), place origin at `(0, 0, 0)` directly between foot soles, orient character facing **`-Y`** (exports `-Z` forward in Godot).
3. **Mesh Hygiene:** Manifold/loose-vert cleanup, `remove_doubles(threshold=0.0001)`, `normals_make_consistent(inside=False)`, polycount `<= 25k` hero / `<= 12k` NPC.
4. **Single Clean Humanoid Armature (`<= 64` bones):** Single root `Armature -> root -> pelvis -> spine -> chest -> neck -> head`, `.L`/`.R` limbs, `GLOBAL_POS_Z` bone rolls, elbow/knee pole targets.
5. **Non-Deforming Socket Bones (`use_deform = False`):**
   - `weapon_socket_r` parented to `hand.R` at exact palm center (`+Y` barrel/blade, `+Z` up).
   - `weapon_socket_l` parented to `hand.L` at palm center; `back_socket` & `hip_socket` for stowed gear.
6. **Weights & Animation:** `ARMATURE_AUTO` (or `Data Transfer` fallback), `vertex_group_normalize_all`, `vertex_group_limit_total(limit=4)`, `vertex_group_clean(limit=0.001)`. Bake constraints (`visual_keying=True, clear_constraints=True`), push `Rest_Pose`, `Grip_Pose`, and `-loop` actions to NLA tracks.
7. **Uncompressed `+Y Up` Export & Re-Import QA:** Pack Principled BSDF textures, export `.glb` with `export_draco_mesh_compression_enable=False, export_yup=True, export_def_bones=False` (preserves socket bones!). Re-import into empty Blender scene via Python and emit `qa_rig_report.json`.

## Grip-Centered Weapon Contract (`wpn_*.glb`)
- Never bake weapons into character `.glb`. Place grip pivot at `(0, 0, 0)`, blade/barrel along `-Y`, apply transforms `(1,1,1)`, weighted normals, `<= 8k` tris, export uncompressed `+Y Up` `.glb`.
