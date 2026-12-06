---
name: black-warrant-router
description: Master automatic router for The Black Warrant 2D strategy RPG. Classifies the request, selects only the 1-3 minimal required skills (including token-saver skills), and enforces project invariants before editing.
---

# Black Warrant Auto-Router

Classify every user request into the narrowest track(s) and read ONLY those `SKILL.md` files (progressive disclosure — never load unused skills).

## Step 1: Always Apply Token-Saver Track
- Broad file search / cold orientation -> read `caveman-explore`
- Small bugfix -> read `surgical-patch` + `systematic-debugging`
- New feature / slice -> read `lean-build`
- Verification only -> read `verify-and-stop`
- Git commit / PR review -> read `caveman-commit` / `caveman-review` + `git-auto-sync`

## Step 2: Domain Track Routing
| Task Domain | Route To Skills | Key Project Files |
|---|---|---|
| **2D Map / Canvas / Camera / Terrain / Battle** | `camera-systems`, `performance-optimization`, `game-feel` | `game/map-renderer.js`, `game/terrain-baker.js`, `game/tactical-battle.js` |
| **HUD / Archive UI / Menus / Styling** | `game-ui-ux`, `frontend-design`, `design-taste-frontend` | `game/ui-hud.js`, `game/game.css`, `black_warrant_fandom_ultimate.html`, `chronicle-tools.*` |
| **NPC AI / Pathfinding / Simulation / Economy / RPG** | `game-ai`, `ai-behavior-trees-utility-ai`, `rpg`, `save-systems` | `game/ai-director.js`, `game/npc-brain.js`, `game/province-graph.js`, `game/economy.js`, `game/logistics.js`, `game/skill-matrix.js`, `game/storage.js` |
| **Dialogue / Canon / Lore / Story Cards / Dynasty** | `canon-guardian`, `dialogue-systems` | `game/roleplay-engine.js`, `game/gemini-bridge.js`, `game/story-card-bridge.js`, `game/canon-data.js`, `game/dynasty-romance.js` |
| **2D Assets / Sprites / Textures / Audio / Voices** | `asset-audio-pipeline`, `blender-studio`, `create-game-assets`, `audio-design` | `scripts/bake-2d-assets.mjs`, `scripts/blender-bake-world.py`, `scripts/bake-audio.mjs`, `game/audio.js`, `assets/` |
| **Browser QA / Playwright / Console Check** | `webapp-testing`, `verification-before-completion` | `game.html`, `index.html`, `server.mjs` |
| **Tests / Bugs / Refactors** | `test-driven-development`, `systematic-debugging`, `code-simplification` | `tests/game-simulation.test.mjs`, `scripts/lint-game.mjs` |

## Step 3: Guardrails
- Strictly Zero-3D: reject any 3D engine/mesh/WebGL3D additions.
- Never load all skills at once; max 3 domain skills per turn.
- Always run `npm run lint` + `npm test`, then `git-auto-sync` on completion.
