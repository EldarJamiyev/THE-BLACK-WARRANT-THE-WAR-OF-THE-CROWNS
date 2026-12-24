---
name: create-game-assets
description: Hybrid 2D/3D game art, WebP/PNG sprite manifests, and protection of 240 original artworks.
---

# Create Game Assets — The Black Warrant Hybrid 2D/3D Studio

Governs all 2D portraits, sprites, settlement miniatures, battlefields, banners, and visual concept plates across `assets/` under `AGENTS.md` invariants.

## Mandatory Stage-0 Pre-Gate: Nano Banana 3 Design-First
**NEVER create, edit, or bake 2D/3D art assets without FIRST generating a Nano Banana 3 design reference plate:**
1. Generate a cohesive design/turnaround/style plate with Nano Banana 3 (built-in `image-generator` subagent primary; quota-aware Gemini image API optional) and save it under `assets/design-refs/<domain>/<slug>.png`.
2. Record provenance (model, prompt summary, target asset IDs, date) in `assets/design-refs/manifest.json`.
3. Inspect the generated plate via `read_file` for grounded northern medieval realism (wool, dark steel, slate, oak, hammered brass, mud, frost, firelight—zero fantasy glow or supernatural motifs) and Eldar Garamov's canonical 100/100 peak-human presence before authoring final sprites or 3D meshes.

## Non-Negotiable Canonical Artwork Protection
- **NEVER overwrite, move, or delete** any of the **240 canonical original JPG/JPEG artworks** tracked in `assets/art/manifest.json` (`characters`, `locations`, `factions`, including 52 primary `ART_ASSETS` plates and 77 derived WebP variants).
- All Nano Banana 3 plates and new additive art must go to new paths (`assets/design-refs/`, `assets/art/extended/`, `assets/sprites/`, `assets/showcase/`).

## Authoritative Asset Manifests & Budgets
- `assets/art/manifest.json` — `>= 240` protected canonical artworks.
- `assets/art/extended-manifest.json` — `120/120` canonical settlement illustrations & `106/106` portrait WebP thumbs (`assets/art/thumbs-extended/`).
- `assets/sprites/seats/manifest.json` — `13` 512×512 WebP Blender 5.3 named seat miniatures + `5` northern winter snow-cap variants.
- `assets/sprites/units/manifest.json` — `6` grounded 6-state 2D tactical unit sprite sheets.
- `assets/battlefields/manifest.json` — `7` Blender 5.3 2K tactical battlefields.
- `assets/models_3d/manifest.json` — sequentially 8K-baked Draco+AO `.glb` runtime assets (`<= 8 MB` hero/architecture, `<= 5 MB` foliage/props, `8192px` master bake, `<= 0.05 m` grounding).
- Tier-0 boot SFX budget (`assets/audio/sfx/*.mp3`): strictly `< 350 KB` total.

## Normalization & QA Gates
1. Verify alpha cleanliness (no baked fake checkerboards or dark fringe halos), crisp silhouette legibility at native display scale, and WebP/PNG byte budgets.
2. Synchronize `sw.js` `PRECACHE_URLS` when adding critical boot assets; keep `assets/studio_8k_master/` excluded from `dist/` (`scripts/package-static-dist.mjs`).
3. Run `npm run lint`, `npm run verify:3d` (for 3D), `npm run release:check`, and `npm run build`.
