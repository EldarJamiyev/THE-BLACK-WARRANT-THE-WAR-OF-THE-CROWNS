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
