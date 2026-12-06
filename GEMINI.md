# GEMINI.md — Antigravity Project Guide

Read and obey [AGENTS.md](./AGENTS.md) on every task.

## Automatic Skill Routing
Before starting any non-trivial task, consult `.agents/skills/black-warrant-router/SKILL.md` to route to the smallest matching set of installed skills in `.agents/skills/`:
- **Token-Saver & Scope**: `caveman`, `caveman-explore`, `caveman-commit`, `caveman-review`, `surgical-patch`, `lean-build`, `verify-and-stop`
- **2D Game Architecture & Systems**: `router`, `game-ui-ux`, `game-feel`, `camera-systems`, `game-ai`, `ai-behavior-trees-utility-ai`, `dialogue-systems`, `rpg`, `save-systems`, `performance-optimization`
- **Art, Audio & Visual Craft**: `create-game-assets`, `audio-design`, `frontend-design`, `design-taste-frontend`, `asset-audio-pipeline`
- **Canon, QA & Git**: `canon-guardian`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `webapp-testing`, `git-auto-sync`

## Commands
- Dev server: `npm run dev` (`http://localhost:3000`, also provides `POST /api/cognitive-dialogue` failover proxy when `.env` keys are present)
- Syntax lint: `npm run lint`
- Simulation tests: `npm test`
- Full canon + test build: `npm run build`
- Bake 2D textures/sprites: `node scripts/bake-2d-assets.mjs`
- Bake voices/SFX/ambience: `node scripts/bake-audio.mjs`
