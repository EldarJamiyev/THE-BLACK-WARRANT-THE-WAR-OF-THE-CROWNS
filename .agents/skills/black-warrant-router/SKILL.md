---
name: black-warrant-router
description: >
  Autonomous project skill router for The Black Warrant: The War of the Crowns (Pure-2D Canvas2D + Node.js).
  Automatically selects the minimal 1-3 relevant skills per task while enforcing passive token optimization and AGENTS.md invariants.
---

# Black Warrant Autonomous Skill Router

All skills under `.agents/skills/` are **strictly advisory and subordinate** to:
1. [AGENTS.md](../../../AGENTS.md) invariants (Strictly Pure-2D Canvas2D/SVG, Zero runtime npm dependencies, Canon truth, Canonical artwork protection, Secrets safety).
2. Existing native ES6 vanilla JS architecture (`game/*.js`, `game/ui/*.js`, `server.mjs`).
3. Mandatory verification gates (`npm run lint`, `npm test`, `npm run build`).

## Two-Tier Autonomous Routing Protocol
Run this protocol automatically on every task without waiting for user prompting (or invoke `npm run route:skills -- --task "..." --files ...`):

### Tier 1 — Always-On Passive Rule (Zero Slot Cost)
- **Token & Context Budget**: `.agents/skills/context-token-optimization/SKILL.md` — search before reading, read targeted ranges (`<= 150` lines), never dump `adventure-USN2mtkSgpdm-story-cards-548.json` or bulk `manuscript/`, mask verbose tool outputs, and batch parallel reads.

### Tier 2 — Select Only the Minimal 1–3 Active Skills
| Task Domain / Signal | Primary Skill (`SKILL.md`) | Complementary Skill (If Needed) |
|---|---|---|
| Bug fix, regression, test, lint failure | `systematic-debugging-tdd` | Domain skill (`game-ui-ux`, `game-ai`, etc.) |
| Title screen, HUD, CSS, drawers, i18n, HTML | `game-ui-ux` | `architecture-code-quality` |
| Map pan, zoom, viewport clamping | `camera-systems` | `performance-optimization` |
| Canvas2D FPS, frame budget, chunk culling | `performance-optimization` | `architecture-code-quality` |
| Lore, Eldar canon, Story Cards, manuscript | `narrative-lore-consistency` | `game-docs` |
| NPC parley, cognitive AI, Vane, TTS, memory | `dialogue-systems` | `narrative-lore-consistency` |
| 13-polity AI, A* routes, economy, logistics | `game-ai` | `ai-behavior-trees-utility-ai` |
| Save/load, IndexedDB, schema v4, annals export | `save-systems` | `systematic-debugging-tdd` |
| Tactical war-table, combat math, treaties | `rpg` | `game-ai` |
| 2D sprites, portraits, WebP, Blender 5.3 | `create-game-assets` | `blender-studio` |
| Refactoring, server security, dependencies | `architecture-code-quality` | `systematic-debugging-tdd` |
| Git commit/push, PR, CI, release preflight | `github-autonomous-workflow` | `autonomous-execution-loop` |
| End-to-end multi-step feature delivery | `autonomous-execution-loop` | Domain skill(s) |

## Programmatic Router CLI
- Route a task: `npm run route:skills -- --task "fix zoom clamp" --files game/map-renderer.js`
- Validate registry: `node .agents/skills/black-warrant-router/skill-router.mjs --validate`
