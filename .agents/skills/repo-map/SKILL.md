---
name: repo-map
description: Zero-dependency JS/MJS symbol and line-number map (read the map first, open only matching line ranges).
---

# Repo Map — Symbol-First Codebase Navigation

Adapted from `Tomatio13/repo-map-skill` and Aider's repomap pattern for The Black Warrant's zero-dependency ES6 + Node.js codebase.

## Protocol: Read the Map First, Open Only What Matches
1. **Locate Symbols Without Opening Large Files:**
   - Find any symbol/method/export: `npm run repo:map -- --symbol <Name>`
   - Inspect a large module's outline (`game/main.js`, `server.mjs`, `game/ui-modals.js`, `game/ui-drawers.js`): `npm run repo:map -- --filter main.js`
   - Overview of all modules & line counts: `npm run repo:map`
2. **Read Narrow Line Ranges:** Use the exact line numbers returned by `repo-map` to read only `<= 150` lines around the target symbol instead of reading multi-thousand-line files.
3. **Zero External Dependencies:** Powered by `.agents/skills/repo-map/repo-map.mjs` using pure Node.js built-ins.
