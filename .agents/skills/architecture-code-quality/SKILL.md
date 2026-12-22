---
name: architecture-code-quality
description: Zero-dependency ES6 Canvas2D/Node.js architecture, modularity, and 127.0.0.1 security guardrails.
---

# Architecture & Code Quality

## Project Architecture Boundaries
1. **Hybrid 2D/3D Boundaries:** World Atlas (`game/map-renderer.js`, `game/terrain-baker.js`, `game/engine-core.js`) and Tactical War-Table (`game/tactical-battle.js`) remain pure HTML5 2D Canvas (`< 4 ms` frame budget). Real-time WebGL2 via self-hosted Three.js ESM (`game/vendor/three/`) is authorized only on `showcase.html` and `game/scene3d/` (Sovereign Seat 3D Diorama) with automatic Pure-2D fallback.
2. **Zero Runtime Dependencies:** `package.json` must have zero `dependencies` (only native Node.js built-ins and ES6 browser modules).
3. **Single Source of Truth:** Reuse existing registries (`game/canon-data.js`, `game/political-registry.js`, `game/world-gazetteer.js`, `game/artisan-theme.css`) instead of duplicating tables or constants.
4. **Small Single-Purpose Functions:** Extract shared helpers rather than duplicating blocks; use early returns and data-driven mappings instead of long `if/else` chains.
5. **Security & Offline Safety:**
   - Local server (`server.mjs`) stays bound to `127.0.0.1` with origin/traversal guards.
   - Zero unsafe HTML sinks (`innerHTML` with untrusted input; `scripts/lint-game.mjs` enforces clean sinks).
   - Keep `sw.js` precache manifest synchronized when adding core CSS/JS assets.
