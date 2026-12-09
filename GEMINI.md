# GEMINI.md — Antigravity Project Guide

Read and obey [AGENTS.md](./AGENTS.md) on every task.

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
