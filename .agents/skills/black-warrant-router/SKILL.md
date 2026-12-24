---
name: black-warrant-router
description: Autonomous Black Warrant skill router: selects 1-3 minimal skills per task under AGENTS.md invariants.
---

# Black Warrant Autonomous Skill Router

All skills under `.agents/skills/` are **strictly advisory and subordinate** to:
1. [AGENTS.md](../../../AGENTS.md) invariants (Hybrid 2D/3D Atlas + authorized WebGL2 surfaces, Free-First Sequential 8K Blender 5.3 Pipeline, Zero runtime npm dependencies, Canon truth, 240 Canonical artwork protection, Secrets safety).
2. Existing native ES6 vanilla JS architecture (`game/*.js`, `game/ui/*.js`, `server.mjs`).
3. Mandatory verification gates (`npm run lint`, `npm test`, `npm run build`).

## Two-Tier Autonomous Routing Protocol
Apply automatically on every task (CLI: `npm run route:skills -- --task "..." --files ...`):

### Tier 1 — Always-On Passive Protocols (Zero Active-Slot Cost)
- **`nano-banana-3-design-first` (HARD MANDATORY PRE-GATE):** **Without first designing with Nano Banana 3, DO NOT touch Blender and DO NOT touch UI/visual design.** Whenever `game-ui-ux`, `create-game-assets`, or `blender-studio` is routed (or a task modifies UI/HUD/CSS, 2D art, or 3D Blender assets), `skill-router.mjs` emits `mandatoryPreGate.required = true`. Generate and inspect a Nano Banana 3 reference plate under `assets/design-refs/` (`assets/design-refs/manifest.json`) first, then implement strictly to that plate without overwriting the 240 protected canonical JPGs.
- **`context-token-optimization`**: respect `.antigravityignore`, use line-range reads (`<= 150` lines), never dump `adventure-USN2mtkSgpdm-story-cards-548.json`, binary `.blend`/`.glb`/`.png`/`.webp`/`.docx` files, or bulk `manuscript/`, mask verbose logs, and use Caveman Lite terse output.
- **`repo-map`**: run `npm run repo:map -- --symbol <Name>` or `--filter <file>` before reading large modules.
- **Astra → Opus Governance**: honor `PLAN_ONLY` read-only halts when requested; otherwise audit data flow + failure modes (`Astra`) before full-context surgical edits (`Opus/Fable`) and mandatory zero-trust verification.
- **Blender 5.3 Astra + Opus Routing**: for any `.blend`, `bpy`, 8K bake, relief plate, architectural miniature, `game/scene3d/`, or `.glb` task, audit 5.3 APIs + 32 GB sequential RAM lock first, then run clean headless `bpy` + `stderr` audit + `npm run verify:3d` + visual QA.

### Tier 2 — Select Only the Minimal 1–3 Active Skills
| Task Domain / Signal | Primary Skill (`SKILL.md`) | Complementary Skill (If Needed) |
|---|---|---|
| Bug fix, regression, test, lint failure | `systematic-debugging-tdd` | Domain skill |
| Title screen, HUD, CSS, drawers, i18n, HTML | `game-ui-ux` | `architecture-code-quality` |
| Map pan, zoom, viewport clamping | `camera-systems` | `performance-optimization` |
| Canvas2D FPS, frame budget, chunk culling | `performance-optimization` | `architecture-code-quality` |
| Lore, Eldar canon, Story Cards, manuscript | `narrative-lore-consistency` | `game-docs` |
| NPC parley, cognitive AI, Vane, TTS, memory | `dialogue-systems` | `narrative-lore-consistency` |
| 13-polity Utility AI, BT/Blackboard, A* routes | `game-ai` (`references/utility-bt.md`) | `rpg` |
| Save/load, IndexedDB, schema v5, annals export | `save-systems` | `systematic-debugging-tdd` |
| Tactical war-table, combat math, treaties | `rpg` | `game-ai` |
| 2D sprites, portraits, WebP, Blender 5.3 | `create-game-assets` | `blender-studio` |
| Refactoring, server security, dependencies | `architecture-code-quality` | `systematic-debugging-tdd` |
| End-to-end delivery, git commit/push, release | `autonomous-execution-loop` | Domain skill(s) |

## CLI Commands
- Route a task: `npm run route:skills -- --task "fix zoom clamp" --files game/map-renderer.js`
- Map symbols: `npm run repo:map -- --symbol initTitleScreen`
- Validate registry: `node .agents/skills/black-warrant-router/skill-router.mjs --validate`
