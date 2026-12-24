# GEMINI.md — Antigravity Project Guide

Read and obey [AGENTS.md](./AGENTS.md) on every task. Do **not** create a competing `.antigravityrules` file; `AGENTS.md` + `GEMINI.md` + `.agents/` are the single authoritative Antigravity governance stack.

## Token-Efficient Context Loading
Read [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) after `AGENTS.md`. Use its task-to-file map and targeted search workflow; do not scan or load the entire repository by default. Respect `.antigravityignore` (never bulk-read `assets/art/`, `assets/audio/`, `assets/studio_8k_master/`, `.docx`, `.blend`, `.glb`, `.webp`, `.png`, `scratch/`, or full `adventure-USN2mtkSgpdm-story-cards-548.json` dumps—query by symbol/ID). `AGENTS.md` remains the binding authority.

## Two-Stage Engineering Governance (Astra Plan → Opus/Fable Execute → Zero-Trust Verify)

### `PLAN_ONLY` Gate (When Plan-Only / Audit Mode Is Requested)
1. Read `AGENTS.md` and `AI_CONTEXT_INDEX.md` first; select only **1–3** directly relevant skills.
2. Inspect targeted source files and direct dependencies using `npm run repo:map` and bounded line reads.
3. Produce evidence-backed findings, exact file paths, failure-mode matrix, atomic execution contract, and measurable verification criteria.
4. Prohibit file edits, installs, destructive/mutating terminal runs, commits, and pushes; **HALT** for explicit owner approval.

### Phase 1 — Strict Systems & Canon Architect (`ASTRA-MODE`)
- Trace exact data flow, state mutations, save serialization, and execution order across affected modules before editing.
- Verify invariants upfront: zero npm runtime dependencies, Node 20+, Pure Canvas2D atlas + authorized WebGL2 with Pure-2D fallback, DOM-free decoupled simulation kernel, physical courier horizon (`~55 km/day`), directed 7-axis relationships, `1,025` Story Cards (`10` Core + `1,015` Extended), `240` protected original JPG artworks, lawful 5-stratum Deep Reach (`0` Domain entrances), Blackthorne Academy (`Master Edran Thalen`, 7 Measures, `91/100` across 12 skills), and peak-human grounded non-supernatural Eldar canon.
- Enumerate at least 3 concrete failure/desync modes (canon validator drift, IndexedDB v5 migration/reload-hash drift, epistemic/command-validator bypasses) with explicit guards.
- Specify atomic file edits with zero `// TODO` or stubs.

### Phase 2 — Principal Software Engineer & Canon Steward (`OPUS / FABLE-MODE`)
- Read the full relevant context of each target file and its direct callers/imports before editing.
- Apply minimal, surgical, root-cause diffs matching repository Vanilla ES Module conventions and grounded literary tone.
- Never silently dilute canon, weaken Eldar's `100/100` peak-human standard, or introduce external runtime dependencies.

### Phase 3 — Zero-Trust Verification Loop
A task is complete only after exit code `0` across all applicable gates:
- `npm run lint` (`scripts/lint-game.mjs`)
- `npm run verify:3d` (when touching `.glb`, `assets/models_3d/`, `game/scene3d/`, or Blender scripts)
- `npm run release:check` & `npm run package:static` (release/PWA/UI changes)
- `npm test` & `npm run build` (`scripts/validate-world-canon.mjs` + full discovered test suite)
- `npm run test:multiyear` & live browser / `npm run verify:e2e` (for campaign, UI, map, or 3D runtime flows)

### Blender 5.3 & 2D/3D Asset Pipeline Routing (`BLENDER ASTRA + OPUS`)
- **Mandatory Stage-0 Nano Banana 3 Design-First Gate:** Before touching Blender (`.blend`, `bpy`, `.glb`, 8K bakes), 2D/3D asset creation, or UI/HUD/CSS design, ALWAYS generate and visually inspect a **Nano Banana 3** design reference plate (`assets/design-refs/<domain>/<slug>.png`, registered in `assets/design-refs/manifest.json`) via the built-in `image-generator` subagent (or optional quota-aware `.env` Gemini image API). Work strictly according to that inspected plate. Never overwrite any of the `240` canonical JPG artworks in `assets/art/`.
- **Trigger:** Any task involving `.blend`, `bpy`, Blender 5.3, PBR baking, relief plates, isometric miniatures (`assets/sprites/architectural/`), `game/scene3d/`, or `.glb` exports.
- **Blender Astra Audit:** Verify Blender 5.3 `bpy` / Principled BSDF sockets, enforce 32 GB shared/integrated RAM budget with **strictly ONE sequential Blender process at a time** (never parallel Blender instances), grounded medieval realism, UV/normal/bake margin guards, and unified Draco `.glb` size budgets (`<= 8 MB` hero/architecture with `20 MB` hard cap, `<= 5 MB` props, `8192px` master bake, grounding `<= 0.05 m`) + alpha-clean PNG/WebP limits. Do not gratuitously re-bake already-passing `8192px` `Draco=ON | AO=ON` assets.
- **Blender Opus Execution:** Factory-reset clean scenes (`read_factory_settings(use_empty=True)` + `orphans_purge`), explicit `'sRGB'` vs `'Non-Color'` color spaces, explicit `img.save()`, transparent RGBA film for 2D sprites, headless CLI `stderr`/`stdout` error inspection, visual contact-sheet QA via `read_file` side-by-side with the Nano Banana 3 design plate, and `npm run verify:3d && npm run build`.
- **Quota-Aware External Providers & Secrets Safety:** Respect `ALLOW_LAN=0` and `ALLOW_LOCAL_LLM=0` strictly; keep optional `.env` cloud keys blank in `.env.example`, respect `NANO_BANANA_DAILY_CAP` / `PROVIDER_COOLDOWNS`, and never overwrite the `240` canonical JPG artworks.

## Automatic Skill Routing
On every non-trivial task, automatically route via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) to apply passive `context-token-optimization` + `repo-map` (`npm run repo:map`) and select only the smallest **1–3** matching skills in `.agents/skills/`.
All skills are **strictly advisory and subordinate** to `AGENTS.md` invariants, canon rules, Hybrid 2D/3D + Mandatory 8K Blender 5.3 Studio rules, zero-npm-dependency architecture, and `npm run lint` / `npm run verify:3d` / `npm run release:check` / `npm test` / `npm run build` gates:
- **Always-On Passive Rules**: `context-token-optimization` (progressive disclosure, observation masking, Caveman Lite brevity), `repo-map` (zero-dependency JS/MJS symbol map)
- **Core Domain Skills**: `game-ai`, `save-systems`, `game-ui-ux`, `camera-systems`, `performance-optimization`, `create-game-assets`, `blender-studio`
- **Engineering, Narrative & Autonomous Skills**: `systematic-debugging-tdd`, `architecture-code-quality`, `narrative-lore-consistency`, `autonomous-execution-loop`
- **Conditional Opt-In Skills**: `dialogue-systems`, `rpg`, `game-docs`

## Commands
- Dev server: `npm run dev` (`http://localhost:3000`, also provides `POST /api/cognitive-dialogue` failover proxy and `POST /api/sim/rpc` headless simulation bridge)
- Syntax lint: `npm run lint`
- Simulation tests: `npm test`
- Full canon + test build: `npm run build`
- Multi-year determinism & campaign harness: `npm run test:multiyear`
- Release & static package checks: `npm run release:check` / `npm run package:static`
- Bake 2D textures/sprites: `node scripts/bake-2d-assets.mjs`
- Generate free-first local/CC0/Sketchfab 3D base mesh: `npm run gen:3d` (never invoke legacy paid cloud script by default)
- Fetch Poly Haven CC0 8K models & PBR textures: `npm run fetch:cc0-assets` / `npm run fetch:pbr`
- Run sequential 8K Blender 5.3 bake + QA: `npm run bake:8k -- --input <raw.glb> --output <out.glb> --type hero`
- Verify 3D asset QA manifests: `npm run verify:3d`
- Bake voices/SFX/ambience: `node scripts/bake-audio.mjs`


## ELDAR GARAMOV — ABSOLUTE PEAK-HUMAN CANON

Read and obey [`ELDAR_GARAMOV_CANON.md`](./ELDAR_GARAMOV_CANON.md) on every task. This is a non-negotiable global invariant across manuscript, story cards, character data, AI/NPC behavior, simulation, UI, save data, and all generated content. Eldar's relevant personal attributes are at 100/100 peak human; honour, mercy, loyalty, discipline, and resolve are maximal. He is godlike in human stature, never supernatural or consequence-free. Never contradict or weaken this canon.
