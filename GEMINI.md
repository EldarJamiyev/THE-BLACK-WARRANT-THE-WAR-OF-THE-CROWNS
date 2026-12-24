# GEMINI.md — Antigravity Project Guide (Godot 4.8-Only Edition)

Read and obey [AGENTS.md](./AGENTS.md) and [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md) on every task. Do **not** create a competing `.antigravityrules` file; `AGENTS.md` + `GEMINI.md` + `.agents/` + `black_warrant_godot/docs/MEGA_RULES_500.md` are the single authoritative governance stack.

## Token-Efficient Context Loading
Read [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) and `black_warrant_godot/ARCHITECTURE.md` + `KNOWLEDGE_BASE.md` first. Respect `.antigravityignore` (never bulk-read `assets/art/`, `assets/audio/`, `assets/songs/`, `assets/studio_8k_master/`, `.docx`, `.blend`, `.glb`, or full `adventure-USN2mtkSgpdm-story-cards-548.json` dumps).

## Two-Stage Engineering Governance (Astra Plan → Opus Execute → Zero-Trust Verify)
- **Phase 1 (`ASTRA-MODE`):** Trace exact node trees, `%UniqueNames`, `@export` contracts, physics layers, signals, save schema (`save_version`), and failure modes before writing code.
- **Phase 2 (`OPUS-MODE`):** Read target lines first; apply minimal, strictly typed GDScript 2.0 / Blender `bpy` diffs with zero `# TODO` stubs, zero Godot 3 syntax, zero `_process()` weapon hacks, and zero unverified third-party dumps inside `res://`.
- **Phase 3 (`ZERO-TRUST VERIFY`):**
  1. `godot --headless --check-only` & `godot_project_diagnose` → `0` errors, `0` warnings.
  2. GUT unit tests (`res://tests/`) & live `--smoke-test` → `< 0.05m` hand-to-weapon grip distance, `0` orphan nodes, `< 1500` draw calls, Eldar `100/100` canon verified.
  3. Live `--capture-qa` screenshots visually inspected via `read_file` side-by-side with Nano Banana 3 design plates.
  4. `npm run lint`, `npm run verify:3d`, `npm run verify:canon`, and `npm run release:check` exit `0`.

## Blender 5.3, OSS Mining & Nano Banana 3 Pre-Gates
- **Stage-0 Nano Banana 3 Gate:** Generate and inspect `assets/design-refs/<domain>/<slug>.png` (registered in `assets/design-refs/manifest.json`) BEFORE touching Blender rigs/bakes or Godot UI/interiors.
- **Blender 5.3 Automation:** Use `scripts/blender_rig_auto.py` (characters/weapons) and `scripts/universal_8k_pipeline.py` (architecture/props) strictly ONE sequential Blender process at a time, automatically falling back to headless CLI if MCP times out. Never sculpt organic meshes from scratch.
- **OSS Sandbox:** Clone external GitHub/CC0 repos strictly with `--depth 1` into `../_ref/` outside `res://`, enforce MIT/Apache-2.0/BSD/CC0 (zero GPL), log `THIRD_PARTY_LICENSES.md` + `ADDONS.md`, and purge `../_ref/` immediately after extraction.

## Authoritative Commands
- Launch Game (Windows): `PLAY_BLACK_WARRANT_3D.bat`
- Lint Tooling: `npm run lint`
- Verify 3D Assets: `npm run verify:3d`
- Verify Standalone Canon Vault: `npm run verify:canon`
- Release Preflight Gate: `npm run release:check`
- Prepare Vulkan GLBs: `npm run prepare:godot`
- Headless Release Export: `npm run export:godot`
- Skill Router: `npm run route:skills -- --task "..."`
