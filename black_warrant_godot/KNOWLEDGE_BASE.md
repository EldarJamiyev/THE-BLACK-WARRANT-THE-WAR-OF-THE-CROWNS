# KNOWLEDGE_BASE.md — Godot 4.8 & Blender 5.3 Error-Memory Log

> Append every confirmed Godot 4.8 or Blender 5.3 root cause + 1-sentence fix here so past bugs never recur.

1. **Godot 4.8 Rejects Draco-Compressed GLBs (`KHR_draco_mesh_compression is not supported`):** Always export Godot runtime `.glb` files with `export_draco_mesh_compression_enable=False` (uncompressed `+Y Up`) via `scripts/prepare-godot-3d-assets.mjs` or `scripts/blender_rig_auto.py`.
2. **Headless `--import` Sidecar Flakiness:** Use `GLTFDocument.new().append_from_file()` + `generate_scene()` for dynamic runtime `.glb` loading or ensure non-Draco `.glb`s sit cleanly under `res://assets/models/` before headless `--import`.
3. **Non-Deforming Socket Bones Disappearing on glTF Export:** Set `export_def_bones=False` in `bpy.ops.export_scene.gltf()` so `weapon_socket_r`, `weapon_socket_l`, `back_socket`, and `hip_socket` (`use_deform = False`) are preserved inside Godot's `Skeleton3D`.
4. **`look_at()` Error (`Node not inside tree`):** Always `add_child(camera)` BEFORE calling `camera.look_at_from_position(...)`.
5. **Flipped Procedural Ribbon Winding Casts Pitch-Black Road Shadows:** Wind terrain road triangles CCW upward (`p0-s, p1+s, p0+s`), set `Vector3.UP` normals, and set `cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF`.
6. **Hard Square Near-Plane Snow Billboards:** Assign a radial alpha `GradientTexture2D` (`FILL_RADIAL`) to snow `QuadMesh` particle materials so close snowflakes stay soft circles.
7. **Stretched BoxMesh Riverbank UVs:** Enable `uv1_triplanar = true` with uniform `uv1_scale` on long riverbank `StandardMaterial3D` surfaces.
8. **Variant `:=` Type Inference Warnings in GDScript 2.0:** Never use `:=` with `Dictionary.get()`, `Array` untyped indexing, or `.instantiate()`; annotate explicit types (`var node: Node3D = scene.instantiate() as Node3D`).
9. **Blender 5.3 Removed `bpy.ops.armature.calculate_rolls`:** Use `edit_bone.align_roll(Vector((0.0, 0.0, 1.0)))` directly in Edit Mode for deterministic `GLOBAL_POS_Z` rolls without operator context failures.
10. **Godot 4.8 New `class_name` Parse Errors on Fresh CLI Runs:** Always run `godot --headless --path black_warrant_godot --import` after creating new `class_name` `.gd` scripts so `.godot/global_script_class_cache.cfg` refreshes cleanly.
11. **Blender `img.scale()` + glTF `AUTO` Image Format Causes Godot `ERR_PARSE_ERROR`:** Always pass `export_image_format="PNG"` in `bpy.ops.export_scene.gltf()` and load imported GLBs as native `PackedScene`s via `ResourceLoader.load()` to prevent both decode errors and detached template leaks.
12. **Blender `export_image_format="WEBP"` Fails Godot 4.8 glTF Import (`!texture_dict.has("source")`):** Use `export_image_format="JPEG"` in `bpy.ops.export_scene.gltf()` so every texture emits standard core glTF 2.0 `source` indices (not `EXT_texture_webp`).
