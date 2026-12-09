---
name: black-warrant-router
description: >
  Project skill router for The Black Warrant: The War of the Crowns (Pure-2D Canvas2D + Node.js).
  Selects the minimal relevant engine-agnostic gamedev skills and enforces AGENTS.md subordination.
---

# Black Warrant Skill Router

All installed skills under `.agents/skills/` are **strictly advisory and subordinate** to:
1. [AGENTS.md](../../../AGENTS.md) invariants (Strictly Pure-2D Canvas2D/SVG runtime, Zero runtime npm dependencies, Canon truth, Canonical artwork protection, Secrets safety).
2. Existing native ES6 vanilla JS architecture (`game/*.js`, `game/ui/*.js`, `server.mjs`).
3. Mandatory verification gates (`npm run lint`, `npm test`, `npm run build`).

Adapt generic examples cleanly to our custom Canvas2D / HTML5 / Node.js stack. Never introduce Godot/Unity/Unreal/Three.js/WebGL frameworks or extra packages.

## Initial Core Skills (Read On Demand by Domain)
- **Universal Router**: `.agents/skills/router/SKILL.md` — general dispatch patterns.
- **Map Camera & Zoom**: `.agents/skills/camera-systems/SKILL.md` — smooth exponential damping (`1 - exp(-rate * dt)`), cursor-anchored zoom, viewport clamping.
- **Canvas2D & Simulation Perf**: `.agents/skills/performance-optimization/SKILL.md` — < 4 ms frame budget, Path2D/OffscreenCanvas caching, spatial chunk culling.
- **HUD, Drawers & Layout**: `.agents/skills/game-ui-ux/SKILL.md` — responsive anchoring, event-driven updates, zero clipping on desktop/mobile.
- **2D Visual & Banner Assets**: `.agents/skills/create-game-assets/SKILL.md` & `.agents/skills/blender-studio/SKILL.md` — cohesive Pure-2D styling and offline Blender 5.3 Cycles `AgX` PBR baking.
- **Strategic & Living AI**: `.agents/skills/game-ai/SKILL.md` — Utility AI scoring, A* pathfinding across 1,080 nodes / 2,110 corridors.
- **Persistence & Saves**: `.agents/skills/save-systems/SKILL.md` — IndexedDB / localStorage / JSON export schema v4 integrity.

## Conditional Opt-In Skills (Load Only When Task Specifically Touches That Domain)
- **Parley & Branching Conversations**: `.agents/skills/dialogue-systems/SKILL.md`
- **Utility AI / Behavior Trees Refactor**: `.agents/skills/ai-behavior-trees-utility-ai/SKILL.md`
- **RPG Stats & Tactical Combat Math**: `.agents/skills/rpg/SKILL.md`
- **Design Docs & Canon Specs**: `.agents/skills/game-docs/SKILL.md`
