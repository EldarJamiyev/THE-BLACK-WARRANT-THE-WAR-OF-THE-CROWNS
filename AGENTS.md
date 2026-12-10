# AGENTS.md — The Black Warrant: The War of the Crowns (`the-black-warrant-2d`)

## Non-Negotiable Project Invariants
1. **Strictly Pure-2D**: Never introduce Three.js, WebGL 3D meshes, `.glb`/`.gltf` loaders, or 3D scene graphs. All rendering uses HTML5 2D Canvas, SVG, and static 2D assets.
2. **Zero Runtime Dependencies**: `package.json` must remain dependency-free (`node server.mjs` and browser ES6 modules run with pure Node built-ins and native browser APIs).
3. **Canon Truth**:
   - Core Story Cards (`10` cards) and Extended Story Cards (`adventure-USN2mtkSgpdm-story-cards-548.json`, `1,000` cards; `1,010` total) are canon truth.
   - Aurevannis is the Ashen Empire capital (never `Ashenspire`).
   - Campaign opens on neutral `Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)` (never `842 AC` or `Frostveil`), at `blackthorne_keep` with `200` active Black Banner central cadre (`1,000` sworn total).
   - Garamov Domain: `18,240 km²`, `565 km` frontier, `31,600` residents across 10 POP strata, `121` pillars, `387` cairns, `31` watch stations.
   - `4` of `7` Electors required for High Throne recognition; Eldar is NOT automatically at Valedorn.
4. **Canonical Artwork Protection**: Never overwrite or delete any of the 238 original JPG/JPEG artworks in `assets/art/` (`assets/art/manifest.json`, including the 52 primary `ART_ASSETS` plates and 77 derived WebP variants).
5. **Secrets Safety**: Never commit `.env`, `.env.*`, `.env.local`, or hardcoded API keys. Only `.env.example` with blank values may be committed.

## Verification Gates
- Always run `npm run lint` (`node scripts/lint-game.mjs`) and `npm test` (`node --test tests/game-simulation.test.mjs`) after code changes.
- Also run `npm run build` when touching canon, HTML, atlas, or Story Card files.

## Auto-Sync Git Workflow (Automatic Commit & Push)
After every completed and verified change:
1. Run `git status -s` and check `git diff --cached` / working changes for any `.env` or secret patterns (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`).
2. Stage intended changes (`git add -A`, verifying `.env` is ignored).
3. Commit locally with a concise Conventional Commit message (`feat:`, `fix:`, `chore:`, `docs:`, `art:`).
4. Push automatically to `origin main` (`git push origin main`).

## Skill Routing & Token Discipline
- Follow `.agents/skills/black-warrant-router/SKILL.md` to load only the 1–3 skills needed for the active task (`router`, `game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`, plus conditional `dialogue-systems`, `rpg`, `ai-behavior-trees-utility-ai`, `game-docs`).
- **Subordination Rule**: All installed skills are strictly advisory and subordinate to these `AGENTS.md` invariants, canon rules, existing vanilla ES6 Canvas2D/SVG architecture, zero-runtime-dependency policy, and `npm run lint` / `npm test` / `npm run build` verification gates. Extend existing modules; never introduce external engines or frameworks.
- Keep context lean: locate with search before reading, read targeted line ranges, and minimize verbose filler.
