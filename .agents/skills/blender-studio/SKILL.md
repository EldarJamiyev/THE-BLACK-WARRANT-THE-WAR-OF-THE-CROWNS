---
name: blender-studio
description: Free-source, sequential Blender 5.3 asset acquisition, 8K bake, QA, and Draco GLB export.
---

# Blender 5.3 Local 8K Studio Pipeline

**MANDATORY STAGE-0 NANO BANANA 3 DESIGN-FIRST GATE:** Never touch Blender (`bpy`, `.blend`, raw geometry, PBR bakes, or `.glb` exports) without FIRST generating and visually inspecting a **Nano Banana 3** orthographic + 3/4 design reference plate saved under `assets/design-refs/3d/<id>.png` and registered in `assets/design-refs/manifest.json`. Build/select geometry, silhouettes, and lighting strictly according to that inspected plate.

Use one Blender process at a time for generation and baking. Never invoke paid cloud 3D generation by default. Keep `ALLOW_LAN=0` and `ALLOW_LOCAL_LLM=0`.

## Source priority
1. Authenticated Sketchfab models only when the model is downloadable, the specific license permits use, geometry and textures pass inspection, and provenance/attribution are recorded.
2. Poly Haven CC0 materials and downloadable geometry where it fits the asset.
3. The detailed local Blender builders in `scripts/generate_studio_hero_raws.py`, improved and used as a controlled fallback.

No API key alone establishes download permission. Prefer CC0; accept CC-BY only when attribution is retained in `CREDITS.md` and the relevant in-app credits. Never accept NC, ND, unknown, or non-downloadable assets.

## Acquisition
- Run `npm run fetch:pbr` to acquire the five approved Poly Haven PBR sets. The cache defaults to `scratch/pbr-cache` and can be overridden with `BW_PBR_CACHE`.
- Run `npm run fetch:cc0-assets` for optional Poly Haven geometry.
- Run `npm run fetch:sketchfab -- --search "medieval castle fortress"` to inspect candidates; download only an explicitly selected UID with `--download <uid>`.
- Keep archives and unbaked source files in ignored `scratch/` paths. Store source IDs, URLs, license, author, attribution, channels, maps, and resolution in manifests.

## Generation and bake
1. `npm run gen:3d` runs the local Blender procedural builders and writes raw GLBs under `scratch/raw_3d/`. It does not call cloud providers.
2. Bake assets sequentially through `npm run bake:8k -- --input <raw.glb> --output assets/models_3d/<id>.glb --master-dir assets/studio_8k_master/<id> --type architecture --res 8192 --web-res 4096 --require-pass --register-id <id> --source-provider <provenance>`.
3. Preserve the incoming UVs and material slots, use the dedicated `UVMap_8K_Bake`, CPU Cycles and AgX, and retain the sequential lock and Blender 5.3 API guards.
4. Use actual geometric displacement selectively for scanned cliff/terrain surfaces. A normal-map bump alone is not geometric displacement.

## Acceptance
- Required hero/prop masters: 8192×8192; runtime textures: 4096 (hero/architecture) or 2048 (props/foliage); runtime Draco GLB `<= 8 MB` hero/architecture (hard cap `20 MB`), `<= 5 MB` foliage/props.
- Require non-empty geometry, valid UVs, zero NaN vertices, albedo standard deviation >0.008, grounding within 0.05 m, KHR_draco_mesh_compression, glTF occlusionTexture, and accurate source provenance.
- Generate and inspect fresh four-angle and wireframe QA sheets side-by-side with the Nano Banana 3 reference plate (`assets/design-refs/3d/<id>.png`). Reject blank backgrounds, floating pieces, clipping, broken silhouettes, visible texture repetition, bad scale, and primitive-looking fallback castles.
- Do not replace a valid manifest model until the replacement passes every numeric and visual check.
- Run `npm run verify:3d`; it must fail when required manifests or runtime assets are missing.

## Default commands
- Raw generation: `npm run gen:3d`
- 8K bake: `npm run bake:8k -- --help`
- Runtime verification: `npm run verify:3d`

The paid cloud script is isolated as the explicitly optional legacy command `npm run gen:3d:legacy:cloud`; it is not part of the default route, skill workflow, build, or release process.
