---
name: blender-studio
description: Enforces AAA studio-grade offline Blender 5.3 (`bpy`) procedural PBR materials, 25+ sub-mesh beveled kitbashing, optional offline `.glb` hero baking, AgX 3-point lighting, Blender 5.3 node socket guards, and mandatory Render -> Inspect -> Fix gates for Pure-2D assets.
---

# Blender 5.3 Studio Art Director (`blender-studio`)

All Blender execution in `the-black-warrant-2d` is strictly **offline** (`"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python ...`) to bake static 2D WebP plates and transparent PNG sprites. Never ship `.glb`/`.gltf` or Three.js/WebGL in browser code.

Import helpers from `scripts/blender_studio_lib.py` instead of reinventing setup/materials.

## The 5 Mandatory Art-Direction & Engineering Rules

1. **Procedural PBR Node Shaders Only (Zero Flat Colors)**
   - Never assign a flat single-color `Principled BSDF`.
   - Masonry/stone: wire `Noise Texture` + `Voronoi Texture` (`DISTANCE_TO_EDGE`) into `ColorRamp` + `Ambient Occlusion` crevice darkening + `Bump`.
   - Forged metals: `Metallic` `0.85–1.0` with `Noise Texture`-driven `Roughness` (`0.25–0.55`).
   - Terrain relief: layer `Geometry.Normal.Z` slope masks (`0.74–0.94`) to expose craggy dark basalt cliffs on steep ridges, plus `Ambient Occlusion` valley darkening.

2. **25+ Sub-Mesh Beveled Kitbashing or Offline `.glb` Hero Import**
   - Construct every procedural miniature from 25–40 distinct architectural sub-meshes (stepped plinth, corner buttresses, machicolations, merlons, overhanging pitched roofs, arrow slits, timber hoardings, pennants).
   - Apply a `Bevel` modifier (`width = 0.016`, `segments = 2`) on hard architectural edges so edges catch crisp rim highlights.
   - Optional hero landmark `.glb` files (e.g., via `TRIPO_API_KEY` or CC0 libraries) must be cached strictly in the session `scratch/blender-cache/` directory (outside the repo), normalized/grounded cleanly via `normalize_and_ground_objects()`, and baked to static 256×256 PNGs.

3. **Blender 5.3 Node Pitfall Guards (CRITICAL)**
   - **`ShaderNodeMix` (`data_type='RGBA'`)**: NEVER index `inputs['A']` or `inputs['B']` by name (Blender 5.3 resolves those to Float sockets). Always use `mix_rgba(nt, fac, col_a, col_b)` which binds `inputs[0]` (Factor), `inputs[6]` (A Color), `inputs[7]` (B Color), and `outputs[2]` (Result Color).
   - **Data Images**: Always set `img.colorspace_settings.name = 'Non-Color'` on DEM heightmaps, moisture masks, and biome LUT images.

4. **AgX + 3-Point NW Studio Lighting + 40°/45° Isometric Camera**
   - Enable `Cycles` + `OpenImageDenoise` + adaptive sampling (`AgX`, look `AgX - Medium High Contrast` when available).
   - Terrain plates: low-angle NW key sun (`26°` elevation, `315°` azimuth) + cool SE sky fill.
   - Miniatures: 3-point lighting (warm NW key, cool SE fill, warm rim light) + `is_shadow_catcher = True` ground plane + tilted orthographic camera (`40°` pitch, `45°` yaw).

5. **Mandatory Render -> Inspect -> Fix Gate**
   - Always stitch 4×2 relief plates into `scratch/preview_world_relief.png` & `scratch/preview_world_shade.png` and stitch sprites into `scratch/_preview_sheet.png`.
   - Visually inspect every preview sheet via `read_file` before wiring assets into `game/` or committing. Fix flat colors, floating/clipping geometry, silhouette muddiness at 256×256, or blown-out shadows on the spot.
