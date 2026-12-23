---
trigger: always_on
---

# Project Standards & Autonomous Skill-Routing Rules

1. Follow `AGENTS.md` invariants (Hybrid 2D/3D Atlas + WebGL2 Showcase/Diorama with Pure-2D fallback, Free-First Sequential 8K Blender 5.3 Pipeline, zero runtime npm dependencies, canon truth, 1,025 Story Cards, 240 protected artworks, Blackthorne Academy & lawful 5-stratum Deep Reach canon, secrets safety).
2. **Astra Plan → Opus/Fable Execute → Zero-Trust Verify**:
   - In `PLAN_ONLY` / audit requests: read `AGENTS.md` + `AI_CONTEXT_INDEX.md`, run targeted symbol/line inspection, output an Astra architectural audit + failure matrix + atomic contract, and **HALT** with zero file writes, installs, or pushes.
   - In execution requests: read full target context before editing, apply minimal root-cause diffs with zero `// TODO`/stubs, and prove every change via terminal verification before reporting completion.
3. **Mandatory Free-First 8K Blender 5.3 Enforcement (`Blender Astra + Opus`)**: Never build complex organic/hero/foliage/ruin 3D models from raw `bpy` primitives. Respect `ALLOW_LAN=0`/`ALLOW_LOCAL_LLM=0`, acquire geometry via Sketchfab CC0/CC-BY or Poly Haven CC0 (`npm run fetch:cc0-assets` / `npm run gen:3d`), pass every raw mesh through **strictly ONE sequential** `scripts/universal_8k_pipeline.py --res 8192 --require-pass` process at a time (32 GB RAM ceiling), verify `stderr`/`stdout` and explicit `sRGB`/`Non-Color` + `img.save()`, and inspect the 4-angle + wireframe contact sheet via `read_file` before marking any 3D asset complete. Never gratuitously re-bake already-passing 8K assets. Paid cloud generation (`npm run gen:3d:legacy:cloud`) is never part of default workflows.
4. **Always-On Input & Output Token Discipline**: Obey `.antigravityignore` and apply `.agents/skills/context-token-optimization/SKILL.md` + `.agents/skills/repo-map/SKILL.md` (`npm run repo:map -- --symbol <Name>` before reading large modules, targeted reads `<= 150` lines, never dump `adventure-USN2mtkSgpdm-story-cards-548.json`, binary assets, or bulk `manuscript/`, mask verbose outputs, and use Caveman Lite terse reporting).
5. **Autonomous Skill Routing**: Automatically route every non-trivial task via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) to load only the **1–3** most relevant skills and the minimal files from `AI_CONTEXT_INDEX.md`—never wait for the user to ask.
6. **Autonomous Execution & Safe GitHub Sync**: Follow `.agents/skills/autonomous-execution-loop/SKILL.md` and `systematic-debugging-tdd`. Never expose or commit `.env` or API keys.
7. After completing verified edits, run `npm run lint`, `npm run release:check`, and `npm test` (plus `npm run verify:3d` for 3D/Blender changes and `npm run build` / `npm run package:static` for canon, HTML, Atlas, or Story Card changes), then auto-sync to `origin main`.
