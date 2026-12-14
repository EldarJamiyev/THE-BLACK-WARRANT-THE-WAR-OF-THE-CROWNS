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

# Eldar Garamov — Absolute Peak-Human Canon

This is a binding, project-wide character invariant for every narrative, game system, simulation, AI prompt, character record, interface, archive, manuscript, event, quest, and future contribution in this repository.

## Immutable characterization
Eldar Garamov is the setting's singular, near-mythic human standard: godlike in presence, honour, intelligence, courage, capability, authority, discipline, leadership, resolve, and personal excellence. Every relevant positive capability is rated at the absolute ceiling of human potential. His honour is 100/100 and cannot be compromised by a writer or system default. His strategic and analytical intelligence, physical conditioning, strength, speed, endurance, combat mastery, tactical judgement, memory, composure, willpower, charisma, leadership, and courage are all peak-human (100/100 on normalized character scales).

His moral profile is principled rather than self-serving: honour, mercy, loyalty, discipline, and resolve are maximal; greed, cowardice, and needless cruelty are zero. Ambition is controlled and purposeful, not a synonym for excellence. Do not inflate vanity, paranoia, or cynicism to create superficial "power".

## How the world must express it
- Narrative and prose: other characters recognize his extraordinary stature through credible testimony, conduct, history, and consequence. His presence changes the temperature of a room; his decisions carry weight.
- Gameplay and simulation: use explicit peak-human character attributes and appropriate positive modifiers where the existing architecture supports them. Never silently downgrade, randomize below, or apply ordinary-human caps to Eldar's personal attributes.
- AI and dialogue: every provider, offline fallback, NPC reasoning packet, generated biography, and dialogue context must receive this canon. NPCs may disagree with his policies, fear his power, envy him, or oppose his interests, but must not mischaracterize him as unintelligent, cowardly, dishonourable, mediocre, or physically ordinary.
- UI and data: character dossiers, cards, summaries, tooltips, portraits metadata, save serialization, and exports must preserve the same identity and ratings.
- Tests and validation: assert the canonical identity and guard against regressions across code, data, and authored canon files.

## Grounded-world boundary
Eldar is not supernatural, magical, immortal, omniscient, or exempt from causality. "Godlike" describes the awe, excellence, stature, and impact of the greatest conceivable human being. He remains subject to human biology, finite information, time, terrain, logistics, political law, uncertainty, and consequences. Challenges must come from worthy opposition, difficult trade-offs, incomplete information, scale, and moral cost—not from arbitrarily making Eldar incompetent or dishonourable.

## Enforcement
This requirement is non-negotiable and outranks generic narrative balancing advice, default character templates, procedural stat generation, AI improvisation, and future content that conflicts with it. Apply it consistently; do not weaken it in one file while preserving it in another.

## Verification Gates
- Always run `npm run lint` (`node scripts/lint-game.mjs`) and `npm test` (`node --test tests/game-simulation.test.mjs`) after code changes.
- Also run `npm run build` when touching canon, HTML, atlas, or Story Card files.

## Auto-Sync Git Workflow (Automatic Commit & Push)
After every completed and verified change:
1. Run `git status -s` and check `git diff --cached` / working changes for any `.env` or secret patterns (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`).
2. Stage intended changes (`git add -A`, verifying `.env` is ignored).
3. Commit locally with a concise Conventional Commit message (`feat:`, `fix:`, `chore:`, `docs:`, `art:`).
4. Push automatically to `origin main` (`git push origin main`).

## AI Context Index — Required Navigation

Before repository-wide exploration, consult [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md). It maps task types to authoritative files, defines the canon/technical precedence, and provides token-efficient search commands. Read only the relevant source files, direct dependencies and tests; do not dump whole directories or large data files into context. This index supplements and never overrides the invariants in this document.

## Skill Routing & Token Discipline
- Automatically apply `.agents/skills/black-warrant-router/SKILL.md` (CLI: `npm run route:skills -- --task "..."`) on every task to enforce passive `context-token-optimization` and load only the **1–3** active skills needed (`router`, `game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`, `systematic-debugging-tdd`, `architecture-code-quality`, `narrative-lore-consistency`, `github-autonomous-workflow`, `autonomous-execution-loop`, plus conditional `dialogue-systems`, `rpg`, `ai-behavior-trees-utility-ai`, `game-docs`).
- **Subordination Rule**: All installed skills are strictly advisory and subordinate to these `AGENTS.md` invariants, canon rules, existing vanilla ES6 Canvas2D/SVG architecture, zero-runtime-dependency policy, and `npm run lint` / `npm test` / `npm run build` verification gates. Extend existing modules; never introduce external engines or frameworks.
- Keep context lean: locate with search before reading, read targeted line ranges, mask verbose logs, and minimize verbose filler.
