---
name: blender-studio
description: >
  Offline Blender 5.3 studio baking rules for The Black Warrant Pure-2D assets:
  procedural PBR node shaders, architectural beveling, AgX + OpenImageDenoise,
  tilted isometric camera, and mandatory visual inspection gates.
---

# Blender 5.3 Offline Studio Asset Baker Rules

Blender 5.3 (`C:/Program Files/Blender Foundation/Blender 5.3/blender.exe --background --python ...`) is strictly an **offline asset generator** producing static 2D `.webp` / `.png` assets. Never ship `.glb`/`.gltf` or WebGL to runtime.

## Mandatory Engineering Guardrails (Learned & Verified on Blender 5.3)
1. **ShaderNodeMix RGBA Socket Binding**: Always use `mix_rgba()` from `scripts/blender_studio_lib.py` (`inputs[0]` Factor, `inputs[6]` A, `inputs[7]` B, `outputs[2]` Result). Never index `inputs['A']` by name (hits Float sockets and collapses colors).
2. **Non-Color Data Textures**: Any DEM, heightmap, mask, normal, or roughness texture MUST have `img.colorspace_settings.name = 'Non-Color'`.
3. **Safe Beveling**: Keep `Bevel` modifier `use_clamp_overlap = True`, `width <= 0.0075`, cone apex `r_top >= 0.028`, and iterate `ret['verts']` from `bmesh.ops.create_*` to avoid exploded miter spikes.
4. **AgX + Studio Lighting**: `scene.view_settings.view_transform = 'AgX'`, `look = 'AgX - Medium High Contrast'`, Cycles + OpenImageDenoise, low-angle NW key sun (`26°` elevation, `315°` azimuth) + cool sky fill + shadow-catcher ground plane for props/miniatures.
5. **No Solid Plastic Colors**: Every stone, roof, metal, wood, earth, and canopy material must layer procedural `Noise`/`Voronoi`/`Ambient Occlusion` or CC0 PBR texture maps + `Bump` + varied `Roughness`.
6. **Visual Inspection Gate**: Always generate contact sheets (`scratch/preview_*.png`) and inspect them with `read_file` before integrating into the game.
