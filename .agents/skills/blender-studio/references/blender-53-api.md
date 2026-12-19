# Blender 5.3 Breaking API & Baking Guardrails

Distilled from verified Blender 5.3.0 (`C:/Program Files/Blender Foundation/Blender 5.3/blender.exe`) runtime tests and `el4cteo/blender-skills` Blender 5.x compatibility rules:

## 1. Blender 5.x API Shifts (Avoid Legacy 3.x/4.x Crashes)
- **Bevel Clamp Overlap**: ALWAYS use `bev.use_clamp_overlap = True` (NOT `bev.clamp_overlap`). Keep `width <= 0.012` and `limit_method = 'ANGLE'`.
- **Material Nodes**: `mat.use_nodes` is deprecated in Blender 5.x; check `mat.node_tree` directly (create if `None`).
- **ShaderNodeMix RGBA Sockets**: ALWAYS use `mix_rgba()` (`inputs[0]` Factor, `inputs[6]` A, `inputs[7]` B, `outputs[2]` Result). Never index `inputs['A']` by name (hits Float sockets and collapses colors).
- **Non-Color Maps**: Every normal, roughness, metallic, AO, height, or mask image MUST set `img.colorspace_settings.name = 'Non-Color'`.
- **Compositor / Eevee / Rigging**: Use `scene.compositing_node_group` (not `scene.node_tree`), `BLENDER_EEVEE` (not `BLENDER_EEVEE_NEXT`), `channelbags` (not legacy `action.fcurves`), and `bone collections` (not legacy bone layers).
- **glTF Export & Fast Pixel Inspection**: `export_image_format` only accepts `('AUTO', 'JPEG', 'WEBP', 'NONE')` (never `'PNG'`); ALWAYS read/write `image.pixels` via `numpy` `foreach_get`/`foreach_set` (never iterate `image.pixels[i]` in Python on 8K images!).
- **Edit-Mode RNA Safety**: Capture `uv_name = str(uv.name)` BEFORE `bpy.ops.object.mode_set(mode='EDIT')` because Edit Mode reallocates mesh UV buffers.

## 2. Dual-UV Non-Destructive Baking (Critical!)
Never overwrite `uv_layers[0]` before baking a textured AI `.glb`!
1. Ensure incoming `uv_layers[0]` has `active_render = True`.
2. Create `uv_bake = mesh.uv_layers.new(name='UVMap_8K_Bake')` and set `mesh.uv_layers.active = uv_bake`.
3. Run `bpy.ops.uv.smart_project(angle_limit=1.1519, island_margin=0.003, correct_aspect=True)` (angle in radians in Blender 5.3: `66° ≈ 1.1519 rad`).
4. Insert active bake `ShaderNodeTexImage` into **every** material slot on the object before `bpy.ops.object.bake(...)` so multi-material meshes never bake black.
5. After baking `DIFFUSE` (color only), `ROUGHNESS`, `METALLIC` (via Emission socket routing if Principled Metallic is textured/non-zero), `NORMAL`, and `AO`, remove old UV layers and promote `UVMap_8K_Bake` to `active_render = True`.

## 3. Memory & Stability on 31.4 GB Intel Arc Workstations
- Always run **strictly one** Blender 5.3 process at a time (`.blender-8k.lock`).
- Always run `bpy.ops.wm.read_factory_settings(use_empty=True)` + `bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)` at start and end.
- Always set `scene.cycles.device = 'CPU'`, `scene.cycles.use_denoising = True`, `scene.view_settings.view_transform = 'AgX'`.
