---
name: architecture-code-quality
description: >
  Modular ES6 Canvas2D/Node.js architecture, security hygiene, and zero-dependency engineering guardrails
  adapted from obra/superpowers and anthropics/skills.
---

# Architecture & Code Quality

## Project Architecture Boundaries
1. **Strictly Pure-2D:** Canvas2D (`game/map-renderer.js`, `game/tactical-battle.js`), SVG, and static 2D assets only. Zero Three.js/WebGL/3D loaders.
2. **Zero Runtime Dependencies:** `package.json` must have zero `dependencies` (only native Node.js built-ins and ES6 browser modules).
3. **Single Source of Truth:** Reuse existing registries (`game/canon-data.js`, `game/political-registry.js`, `game/world-gazetteer.js`, `game/artisan-theme.css`) instead of duplicating tables or constants.
4. **Small Single-Purpose Functions:** Extract shared helpers rather than duplicating blocks; use early returns and data-driven mappings instead of long `if/else` chains.
5. **Security & Offline Safety:**
   - Local server (`server.mjs`) stays bound to `127.0.0.1` with origin/traversal guards.
   - Zero unsafe HTML sinks (`innerHTML` with untrusted input; `scripts/lint-game.mjs` enforces clean sinks).
   - Keep `sw.js` precache manifest synchronized when adding core CSS/JS assets.
