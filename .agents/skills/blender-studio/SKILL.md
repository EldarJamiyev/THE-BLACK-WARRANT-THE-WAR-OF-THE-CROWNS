---
name: blender-studio
description: Mandatory Cloud-3D to sequential Blender 5.3 8K Cycles AgX sanitize, dual-UV bake, QA & Draco GLB/2D pipeline.
---

# Blender 5.3 Mandatory 8K Studio Pipeline (Hybrid 2D/3D)

Every 3D hero, ruin, character, fauna, or foliage asset MUST follow this exact sequential 3-step pipeline. Never build complex organic/hero models purely from raw `bpy` primitives, and **NEVER run parallel Blender 5.3 processes** on 32 GB RAM (process strictly one asset at a time).

## Non-Negotiable 3-Step Execution Order
1. **Cloud AI Base Mesh (`ALLOW_LAN=0`, `ALLOW_LOCAL_LLM=0`)**:
   - Prefer Blender MCP `generate_3d` (when live) OR `npm run gen:3d -- --image <ref.jpg> --out scratch/raw_3d/<id>.glb` (failover: `FAL_KEY` `fal-ai/trellis` / `fal-ai/hunyuan3d/v2` → `REPLICATE_API_TOKEN` → `HF_TOKEN`).
   - Procedural `bpy` is permitted ONLY for modular architecture massing/blockout before detailing, terrain heightfields, or rigid architectural trim.
2. **Sequential 8K Blender 5.3 Sanitize + Dual-UV Bake + Draco Export**:
   - Run **one asset at a time** via `npm run bake:8k -- --input scratch/raw_3d/<id>.glb --output assets/models_3d/<id>.glb --master-dir assets/studio_8k_master/<id> --type <architecture|hero|foliage|character|interior> --res 8192 --require-pass`.
   - Pipeline acquires `.blender-8k.lock`, clears scene/orphans before & after, grounds pivot to `Z = 0`, preserves named sub-parts (`--preserve-parts`), runs **Dual-UV non-destructive baking** (`UVMap_8K_Bake` target while Cycles samples incoming UV), bakes 5 8K maps (`albedo`, `roughness`, `metallic`, `normal`, `ao`) on `CPU` + OpenImageDenoise across ALL material slots, saves 8K master archive, and exports ORM-packed WebP (`4096px` hero / `2048px` prop) + Draco `.glb` (`<= 20 MB`).
3. **Numeric & Visual QA Sign-Off (Exit Code `3` on Failure)**:
   - Verify `qa_report.json` (`pass: true`, `verts > 0`, `uvLayers > 0`, `nanVertices === 0`, non-blank albedo variance, grounded `Z=0`) AND register in `assets/models_3d/manifest.json`.
   - Visually inspect the generated 4-angle + wireframe contact sheet via `read_file` or Blender MCP `look` before marking complete.

## Progressive-Disclosure References (Read Only What You Need)
- [Blender 5.3 Breaking API & Baking Guardrails](./references/blender-53-api.md)
- [Cloud AI 3D Provider Failover & Multi-View Prompts](./references/cloud-3d-providers.md)
- [Triangle Budgets, Real-World Scale & WebGL2 Tiers](./references/asset-budgets.md)
