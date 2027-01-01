# GEMINI.md — *The Black Warrant: The War of the Crowns* Engineering Contract

Obey [AGENTS.md](./AGENTS.md) and [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md). Single governance stack: `AGENTS.md` + `GEMINI.md` + `.agents/` (never create `.antigravityrules`).

## 1. Character GLB Preservation & Original Design Laws
- **Character GLB Preservation Lock:** ALL existing character `.glb` skins, mesh identities, and textures are canonical and CORRECT. Never replace, swap, regenerate, or alter any character `.glb` skin unless explicitly instructed by the user. Fix characters exclusively via rigging, skinning, procedural animation/pose calibration, pedestal-island stripping, runtime shader/lighting calibration, and consistent cross-scene loading via `Vault.get_character_glb(char_id)`.
- **Original Design Only:** Never reference, cite, or imitate external commercial game titles in code, comments, UI, or docs.
- **Canon Vault (`SAVE_VERSION = 7`):** `143` base characters / `148` runtime dossiers (including five post-opening Aeskar records; Eldar `99/100`), `120` settlements, `13` polities (`Aurevannis` capital of Ashen Empire), `190` corridors, `1,148` base Story Cards / `1,154` runtime Archive records, `40` MP3 songs.

## 2. Coordinate, Rigging & Performance Laws (Zero Guessing)
- Godot 4 is Right-Handed Y-Up (`-Z` forward, `+Y` up, `+X` right); Blender is Z-Up (`-Y` forward). Use `TransformOracle` (`res://src/math/transform_oracle.gd`) for orthonormal Basis/Quaternion math (`absf(basis.determinant() - 1.0) < 0.002`).
- **No Fake FPS Skinning Detach:** Never set `.skin = null` or pause `AnimationTree` on visible characters. Use distance-based animation tick throttling (`60 Hz <= 8m`, `16 Hz > 8m`).
- **Ban Runtime `GLTFDocument.new()` on Large Models:** Always load imported `.glb` assets via `ResourceLoader.load()` so VRAM compression stays intact (`>= 60 FPS` avg, `p95 <= 16.67 ms` on Intel Arc iGPU @ `2880x1800`).

## 3. Single-Source-of-Truth State & Engineering Discipline
- `CampaignState` is the sole owner of treasury, food, party troops, garrison troops, and active encounters. UI panels are read-only observers. Every `BattleResult` MUST satisfy `killed == deployed - remaining` and `killed <= deployed`.
- **Optional Design Plates:** Generate `assets/design-refs/` plates only for brand-new visual domains — never block code, shader, rigging, or bugfix tasks.
- **2-Attempt Hard Circuit Breaker:** If a bug fails 2 consecutive edit attempts, STOP editing, isolate it in a minimal headless test, inspect raw telemetry, and fix the root cause before retrying.
- **Token Hygiene:** Read [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) and `black_warrant_godot/ARCHITECTURE.md` + `KNOWLEDGE_BASE.md` first; never bulk-read `assets/art/`, `assets/songs/`, `story_cards.json`, or `manuscript/`.

## 4. Zero-Trust Verification Gates (`.agents/hooks.json`)
- `python tools/verify_mesh_and_rig_audit.py` (30/30 GLBs), `python tools/lint_hotpaths.py` (0 violations), `python tools/verify_ui_contrast.py` (`>= 4.5:1`), `kinematic_and_state_suite.gd` (0 violations), `tools/verify_kinematics.gd` (0 violations), GUT (`res://tests/`), `npm run build`, live Vulkan `--smoke-test` (`0` orphans, `< 1500` DC), and visual QA inspection via `tools/qa_dashboard/index.html` (`1280x720` contact sheet).
