# GEMINI.md — Antigravity Project Guide

Read and obey [AGENTS.md](./AGENTS.md) on every task.

## Token-Efficient Context Loading
Read [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) after AGENTS.md. Use its task-to-file map and targeted search workflow; do not scan or load the entire repository by default. AGENTS.md remains the binding authority.

## Automatic Skill Routing
Before starting any non-trivial task, consult `.agents/skills/black-warrant-router/SKILL.md` to route to the smallest matching set of installed skills in `.agents/skills/`.
All skills are **strictly advisory and subordinate** to `AGENTS.md` invariants, canon rules, pure-2D Canvas2D/SVG zero-build architecture, and `npm run lint` / `npm test` / `npm run build` gates:
- **Core Skills**: `router`, `game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`
- **Conditional Opt-In Skills**: `ai-behavior-trees-utility-ai`, `dialogue-systems`, `rpg`, `game-docs`

## Commands
- Dev server: `npm run dev` (`http://localhost:3000`, also provides `POST /api/cognitive-dialogue` failover proxy when `.env` keys are present)
- Syntax lint: `npm run lint`
- Simulation tests: `npm test`
- Full canon + test build: `npm run build`
- Bake 2D textures/sprites: `node scripts/bake-2d-assets.mjs`
- Bake voices/SFX/ambience: `node scripts/bake-audio.mjs`


## ELDAR GARAMOV — ABSOLUTE PEAK-HUMAN CANON

Read and obey [`ELDAR_GARAMOV_CANON.md`](./ELDAR_GARAMOV_CANON.md) on every task. This is a non-negotiable global invariant across manuscript, story cards, character data, AI/NPC behavior, simulation, UI, save data, and all generated content. Eldar's relevant personal attributes are at 100/100 peak human; honour, mercy, loyalty, discipline, and resolve are maximal. He is godlike in human stature, never supernatural or consequence-free. Never contradict or weaken this canon.
