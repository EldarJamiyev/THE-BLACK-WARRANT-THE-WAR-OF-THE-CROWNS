# AGENTS.md — The Black Warrant: The War of the Crowns (`the-black-warrant-2d`)

## Non-Negotiable Project Invariants
1. **Hybrid 2D/3D Architecture & Mandatory 8K Blender 5.3 Pipeline**:
   - **Grand Strategy World Atlas Core (`game/map-renderer.js`, `game/terrain-baker.js`, `game/engine-core.js`)**: Remains pure HTML5 2D Canvas (`< 4 ms` frame budget), upgraded with 8K Cycles AgX relief plates and 8K-derived sprites.
   - **Real-Time 3D Surfaces (`showcase.html`, `game/scene3d/`, Sovereign Seat 3D Diorama)**: Authorized to use WebGL2 + local self-hosted Three.js ESM (`game/vendor/three/`, zero npm runtime dependencies) loading Draco-compressed `.glb` assets with automatic Pure-2D fallback.
   - **Mandatory Nano Banana 3 Design-First Gate ("Nano Banana 3 Era")**:
     - **Hard Gate**: Do NOT touch Blender (`bpy`, `.blend`, `.glb`, 8K bakes), 2D/3D visual assets, or UI/HUD/CSS/layout design without FIRST generating and visually inspecting a **Nano Banana 3** design reference image (primary: Antigravity built-in `image-generator` subagent powered by Nano Banana; secondary: optional quota-aware `GEMINI_API_KEY` image API).
     - Save every Nano Banana 3 design plate under `assets/design-refs/<domain>/<slug>.png` and register its provenance in `assets/design-refs/manifest.json`. Visually inspect the reference plate via `read_file`, then implement UI/CSS/Canvas2D or Blender 5.3 geometry/materials strictly according to that reference plate.
     - Enforce grounded northern medieval realism (dark oak, hammered brass, iron, slate, wool, vellum, firelight, snow; zero supernatural glow) and **NEVER** overwrite or delete any of the 240 protected canonical JPG artworks in `assets/art/`.
   - **Free Blender 5.3 Studio Rule**:
     - Respect `ALLOW_LAN=0` and `ALLOW_LOCAL_LLM=0` strictly. Never call localhost/LAN LLMs.
     - NEVER build complex organic, character, fauna, foliage, ruin, weapon, or hero models purely from raw `bpy` primitives. Procedural `bpy` is permitted ONLY for modular architecture blockouts, heightfields, or rigid trim.
     - **Step 0 (Mandatory Nano Banana 3 Reference)**: Generate and visually inspect a Nano Banana 3 orthographic / 3/4 reference plate (`assets/design-refs/3d/<id>.png`) before starting any Blender geometry, material, or bake task.
     - **Step 1 (Base Mesh)**: Prefer legally downloadable Sketchfab geometry with verified permission and retained attribution, then Poly Haven CC0 geometry, then improve the local Blender builders. Paid cloud generation is never part of the default workflow.
     - **Step 2 (Sequential 8K Blender Server)**: Pass every raw `.glb` **sequentially (strictly ONE Blender 5.3 process at a time — never parallel Blender instances on 32 GB RAM)** through `blender.exe --background --python scripts/universal_8k_pipeline.py -- --input <raw.glb> --output <runtime.glb> --master-dir <8k_dir> --type <architecture|hero|foliage|character|interior> --res 8192 --require-pass`.
     - **Step 3 (Automated Numeric & Visual QA)**: Require `qa_report.json` (`pass: true`, `0` NaN vertices, valid UVs, grounded `Z=0`, non-blank baked maps) AND visually inspect the 4-angle + wireframe contact sheet before marking any 3D asset complete.
     - Use `npm run gen:3d` for local generation. The paid cloud script is an isolated, explicitly optional legacy utility and must not be invoked by default generation, build, skill-routing, or release tasks.
2. **Zero Runtime Dependencies**: `package.json` must remain dependency-free (`node server.mjs` and browser ES6 modules run with pure Node built-ins, native browser APIs, and self-hosted vendor ESM in `game/vendor/`).
3. **Canon Truth**:
   - Core Story Cards (`10` cards) and Extended Story Cards (`adventure-USN2mtkSgpdm-story-cards-548.json`, `1,015` cards; `1,025` total) are canon truth.
   - Aurevannis is the Ashen Empire capital (never `Ashenspire`).
   - Campaign opens on neutral `Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)` (never `842 AC` or `Frostveil`), at `blackthorne_keep` with `200` active Black Banner central cadre (`1,000` sworn total).
   - Garamov Domain: `18,240 km²`, `565 km` frontier, `31,600` residents across 10 POP strata, `121` pillars, `387` cairns, `31` watch stations.
   - `4` of `7` Electors required for High Throne recognition; Eldar is NOT automatically at Valedorn.
   - The Deep Reach is a lawful subsurface engineering, survey, waterworks, industrial and logistics service under Eldar's sovereign authority and Korvin Varga's operational administration; it is not a criminal syndicate. Preserve its five strata, 91,200 km² cumulative network-equivalent, approximately 3,400 mapped arterial kilometres, zero registered entrances inside the surveyed Domain, two unlocated external approaches, and sealed Widow's Notch.
4. **Canonical Artwork Protection**: Never overwrite or delete any of the 240 original JPG/JPEG artworks in `assets/art/` (`assets/art/manifest.json`, including the 52 primary `ART_ASSETS` plates and 77 derived WebP variants).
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
- Always run `npm run lint` (`node scripts/lint-game.mjs`), `npm run release:check`, and `npm test` after code changes.
- Also run `npm run verify:3d` when touching `.glb` models, `assets/models_3d/`, or Blender pipeline scripts, and `npm run build` when touching canon, HTML, atlas, or Story Card files.

## Auto-Sync Git Workflow (Automatic Commit & Push)

For each completed and verified Codex task, automatically run `node scripts/sync-completed-work.mjs "type: summary" <intended-file>...` from the repository root. Supply only files belonging to the task. The command commits and pushes to `origin/main` without force. If it fails, report the blocker and preserve unrelated work. No separate confirmation is needed for this requested workflow.
After every completed and verified change:
1. Run `git status -s` and check `git diff --cached` / working changes for any `.env` or secret patterns (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`).
2. Stage only the intended task files through the sync command.
3. Commit locally with a concise Conventional Commit message (`feat:`, `fix:`, `chore:`, `docs:`, `art:`).
4. Push automatically to `origin main` (`git push origin main`).

## AI Context Index — Required Navigation

Before repository-wide exploration, consult [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md). It maps task types to authoritative files, defines the canon/technical precedence, and provides token-efficient search commands. Read only the relevant source files, direct dependencies and tests; do not dump whole directories or large data files into context. This index supplements and never overrides the invariants in this document.

## Skill Routing & Token Discipline
- Automatically apply `.agents/skills/black-warrant-router/SKILL.md` (CLI: `npm run route:skills -- --task "..."`) on every task to enforce passive `context-token-optimization` + `repo-map` (`npm run repo:map -- --symbol <Name>`) and load only the **1–3** active skills needed (`game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`, `systematic-debugging-tdd`, `architecture-code-quality`, `narrative-lore-consistency`, `autonomous-execution-loop`, plus conditional `dialogue-systems`, `rpg`, `game-docs`).
- **Subordination Rule**: All installed skills are strictly advisory and subordinate to these `AGENTS.md` invariants, canon rules, existing vanilla ES6 Canvas2D/SVG architecture, zero-runtime-dependency policy, and `npm run lint` / `npm test` / `npm run build` verification gates. Extend existing modules; never introduce external engines or frameworks.
- Keep context lean: map symbols first, read targeted line ranges, mask verbose logs, and keep responses terse and evidence-based.
