# GEMINI.md — Antigravity Project Guide

Read and obey [AGENTS.md](./AGENTS.md) on every task.

## Token-Efficient Context Loading
Read [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) after AGENTS.md. Use its task-to-file map and targeted search workflow; do not scan or load the entire repository by default. AGENTS.md remains the binding authority.

## Automatic Skill Routing
On every non-trivial task, automatically route via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) to apply passive `context-token-optimization` + `repo-map` (`npm run repo:map`) and select only the smallest **1–3** matching skills in `.agents/skills/`.
All skills are **strictly advisory and subordinate** to `AGENTS.md` invariants, canon rules, Hybrid 2D/3D + Mandatory 8K Blender 5.3 Studio rules, zero-npm-dependency architecture, and `npm run lint` / `npm run verify:3d` / `npm run release:check` / `npm test` / `npm run build` gates:
- **Always-On Passive Rules**: `context-token-optimization` (progressive disclosure, observation masking, Caveman Lite brevity), `repo-map` (zero-dependency JS/MJS symbol map)
- **Core Domain Skills**: `game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`
- **Engineering, Narrative & Autonomous Skills**: `systematic-debugging-tdd`, `architecture-code-quality`, `narrative-lore-consistency`, `autonomous-execution-loop`
- **Conditional Opt-In Skills**: `dialogue-systems`, `rpg`, `game-docs`

## Commands
- Dev server: `npm run dev` (`http://localhost:3000`, also provides `POST /api/cognitive-dialogue` failover proxy when `.env` keys are present)
- Syntax lint: `npm run lint`
- Simulation tests: `npm test`
- Full canon + test build: `npm run build`
- Bake 2D textures/sprites: `node scripts/bake-2d-assets.mjs`
- Generate free-first local/CC0/Sketchfab 3D base mesh: `npm run gen:3d` (never invoke legacy paid cloud script by default)
- Fetch Poly Haven CC0 8K models & PBR textures: `npm run fetch:cc0-assets` / `npm run fetch:pbr`
- Run sequential 8K Blender 5.3 bake + QA: `npm run bake:8k -- --input <raw.glb> --output <out.glb> --type hero`
- Verify 3D asset QA manifests: `npm run verify:3d`
- Bake voices/SFX/ambience: `node scripts/bake-audio.mjs`


## ELDAR GARAMOV — ABSOLUTE PEAK-HUMAN CANON

Read and obey [`ELDAR_GARAMOV_CANON.md`](./ELDAR_GARAMOV_CANON.md) on every task. This is a non-negotiable global invariant across manuscript, story cards, character data, AI/NPC behavior, simulation, UI, save data, and all generated content. Eldar's relevant personal attributes are at 100/100 peak human; honour, mercy, loyalty, discipline, and resolve are maximal. He is godlike in human stature, never supernatural or consequence-free. Never contradict or weaken this canon.
