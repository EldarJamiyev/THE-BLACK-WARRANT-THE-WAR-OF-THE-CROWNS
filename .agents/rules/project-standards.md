---
trigger: always_on
---

# Project Standards & Autonomous Skill-Routing Rules

1. Follow `AGENTS.md` invariants (Hybrid 2D/3D Atlas + WebGL2 Showcase/Diorama, Mandatory Cloud-3D + Sequential 8K Blender 5.3 Pipeline, zero runtime npm dependencies, canon truth, 240 protected artworks, secrets safety).
2. **Mandatory 8K Blender 5.3 Enforcement**: Never build organic/hero/foliage/ruin 3D models from raw `bpy` primitives. Always run `ALLOW_LAN=0`/`ALLOW_LOCAL_LLM=0` Cloud 3D (`generate_3d` MCP or `scripts/generate_cloud_3d.mjs` via `FAL_KEY` → `REPLICATE_API_TOKEN` → `HF_TOKEN`) → **sequential single-instance** `scripts/universal_8k_pipeline.py --res 8192 --require-pass` → visual QA inspection via `read_file` or MCP `look`.
3. **Always-On Input & Output Token Discipline**: Automatically apply `.agents/skills/context-token-optimization/SKILL.md` + `.agents/skills/repo-map/SKILL.md` (`npm run repo:map -- --symbol <Name>` before reading large modules, targeted reads `<= 150` lines, never dump `adventure-USN2mtkSgpdm-story-cards-548.json` or bulk `manuscript/`, mask verbose outputs, and use Caveman Lite terse reporting).
4. **Autonomous Skill Routing**: Automatically route every non-trivial task via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) to load only the **1–3** most relevant skills and the minimal files from `AI_CONTEXT_INDEX.md`—never wait for the user to ask.
5. **Autonomous Execution & Safe GitHub Sync**: Follow `.agents/skills/autonomous-execution-loop/SKILL.md` and `systematic-debugging-tdd`. Never expose or commit `.env` or API keys.
6. After completing verified edits, run `npm run lint`, `npm run release:check`, and `npm test` (plus `npm run verify:3d` for 3D/Blender changes and `npm run build` for canon, HTML, Atlas, or Story Card changes), then auto-sync to `origin main`.
