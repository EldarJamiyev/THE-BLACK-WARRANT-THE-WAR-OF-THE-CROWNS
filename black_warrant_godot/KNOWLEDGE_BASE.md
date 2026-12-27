# KNOWLEDGE_BASE.md — Godot 4.8 & Blender 5.3 Error-Memory Log

> Append every confirmed Godot 4.8 or Blender 5.3 root cause + 1-sentence fix here so past bugs never recur.

## Blender 5.3 & glTF 2.0 Asset Pipeline
1. **Godot 4.8 Rejects Draco-Compressed GLBs (`KHR_draco_mesh_compression is not supported`):** Always export Godot runtime `.glb` files with `export_draco_mesh_compression_enable=False` (uncompressed `+Y Up`) via `scripts/prepare-godot-3d-assets.mjs` or `scripts/blender_rig_auto.py`.
2. **Ban Runtime `GLTFDocument.new()` on Large Assets:** Never load large runtime `.glb` files via `GLTFDocument.new().append_from_file()` (causes multi-GB uncompressed VRAM thrashing). Import uncompressed `+Y Up` `.glb`s under `res://assets/models/` and load them as native VRAM-compressed `PackedScene`s via `ResourceLoader.load()`.
3. **Non-Deforming Socket Bones Disappearing on glTF Export:** Set `export_def_bones=False` in `bpy.ops.export_scene.gltf()` so `weapon_socket_r`, `weapon_socket_l`, `back_socket`, and `hip_socket` (`use_deform = False`) are preserved inside Godot's `Skeleton3D`.
4. **Blender 5.3 Removed `bpy.ops.armature.calculate_rolls`:** Use `edit_bone.align_roll(Vector((0.0, 0.0, 1.0)))` directly in Edit Mode for deterministic `GLOBAL_POS_Z` rolls without operator context failures.
5. **Blender `img.scale()` + glTF `AUTO` Image Format Causes Godot `ERR_PARSE_ERROR`:** Pass explicit `export_image_format="JPEG"` (or `"PNG"`) in `bpy.ops.export_scene.gltf()` and load imported GLBs as native `PackedScene`s via `ResourceLoader.load()` to avoid decode errors and detached template leaks.
6. **Blender `export_image_format="WEBP"` Fails Godot 4.8 glTF Import (`!texture_dict.has("source")`):** Use `export_image_format="JPEG"` in `bpy.ops.export_scene.gltf()` so every texture emits standard core glTF 2.0 `source` indices (not `EXT_texture_webp`).

## Godot 4.8 Rendering, Geometry & Shaders
7. **`look_at()` Error (`Node not inside tree`):** Always `add_child(camera)` BEFORE calling `camera.look_at_from_position(...)`.
8. **Flipped Procedural Ribbon Winding Casts Pitch-Black Road Shadows:** Wind terrain road triangles CCW upward (`p0-s, p1+s, p0+s`), set `Vector3.UP` normals, and set `cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF`.
9. **Hard Square Near-Plane Snow Billboards:** Assign a radial alpha `GradientTexture2D` (`FILL_RADIAL`) to snow `QuadMesh` particle materials so close snowflakes stay soft circles.
10. **Stretched BoxMesh Riverbank UVs:** Enable `uv1_triplanar = true` with uniform `uv1_scale` on long riverbank `StandardMaterial3D` surfaces.

## Godot 4.8 ThorVG SVG, UI & Lifecycle Hygiene
11. **Godot 4.8 ThorVG SVG Import & Runtime Rasterization Pitfalls:** Keep sovereign SVG icons minimal (`viewBox`, clean `<path>`/`<circle>`/`<rect>` primitives—no unsupported CSS filters, `<foreignObject>`, or external `<image>` links), load packaged icons through `ResourceLoader.load()` with an `Image.load_svg_from_string(..., 2.0)` fallback in `UITokens.icon()`, and skip `.svg` in `Vault.load_art_texture()` so ThorVG never stalls or emits invalid texture warnings.
12. **Node Lifecycle & `is_inside_tree()` Guards During Rebuild/Teardown:** Always guard `create_tween()`, `get_viewport()`, and `look_at()` with `is_inside_tree()`, use `queue_free()` on replaced modal/page children instead of detaching without freeing, and clear cached template scenes (`WeaponSocketRig.clear_template_cache()`) plus `autofree()`/`free()` test nodes in GUT so `OBJECT_ORPHAN_NODE_COUNT` stays strictly `0`.
13. **3D World Labels Bleeding Into Keep or Tactical Battle:** Gate `labels_layer.visible` strictly in `MainUI._sync_world_labels_visibility()` whenever transitioning to `Keep3D`, `Battle3D`, or full-screen modals.

## GDScript 2.0 Typing, Class Cache & Data Contracts
14. **Variant `:=` Type Inference Warnings in GDScript 2.0:** Never use `:=` with `Dictionary.get()`, untyped `Array` indexing, `JSON.parse_string()`, or `.instantiate()`; annotate explicit types (`var node: Node3D = scene.instantiate() as Node3D`).
15. **Godot 4.8 New `class_name` Parse Errors on Fresh CLI Runs:** Always run `godot --headless --path black_warrant_godot --import` after creating new `class_name` `.gd` scripts so `.godot/global_script_class_cache.cfg` refreshes cleanly.
16. **Polity ID vs Settlement ID Distinction (`valedorn` vs `valedorn_city`):** In `data/locations.json`, `"valedorn"` is the Crownlands polity ID whose capital settlement ID is `"valedorn_city"`, whereas `"ashen"` is the Ashen Empire polity ID whose capital settlement ID is `"aurevannis"` (never `"Ashenspire"`).
17. **Plastic-Looking Armor & Flat Terrain in Vulkan Forward+:** Always bind real Poly Haven CC0 normal + roughness textures (`assets/pbr/`) and clamp steel `metallic <= 0.78`, `roughness >= 0.36`, paired with `PanoramaSkyMaterial` (`nordic_dawn.hdr`), ACES Filmic `tonemap_white = 6.0`, and SSAO/SSIL.
18. **Raw `Label3D` Collision With Wall Sconce Flames in Interiors:** Replace interior NPC `Label3D`s with 2D `Control` badges projected via `Camera3D.unproject_position()`, clamped to viewport bounds, collision-separated, and distance-faded beyond `18m`.
19. **Godot 4.8 Native Jolt Physics:** Enable `3d/physics_engine="Jolt Physics"` directly in `project.godot` — no external GDExtension DLLs are needed in Godot 4.8.
20. **Milestone 1 Rigging, Skinning & Bridge Parity Rules:** Never detach GPU skinning (`.skin = null`) to fake FPS—use `WeaponSocketRig.set_anim_tick_hz()` (`60 Hz` near / `15–18 Hz` far) with Mixamo `idle_calm`; calibrate dark metallic armor & disable stray GLB emissives at runtime via `calibrate_medieval_materials()` without replacing character `.glb` skins; never apply `-88°` root flips on top of Mixamo `death_flat` and always detach/drop weapons flat via `drop_weapons_on_death()`; match Greybridge collision slabs 1:1 to smoothed roadway median samples so soldier air-gap stays `< 0.04m`.
