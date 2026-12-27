# AGENTS_HARNESS.md — Deterministic 3D/UI Engineering Harness & Read-Only Critic Contract

> **Authority:** Complements `AGENTS.md` and `GEMINI.md`. Applies to **every** code, shader, UI, and 3D asset pass on `black_warrant_godot/` starting from Stage 0 onward. Zero exceptions, zero fabricated claims, zero self-grading shortcuts.

---

## 1. The 1-Slice Architectural Discipline Rule
- **One Subsystem Per Run:** Every execution pass targets **strictly ONE vertical slice** (e.g., *only* Road Encounter biome routing, OR *only* Mortuus horse model replacement, OR *only* gold CTA contrast). Never bundle 6 bugfixes + 5 new gameplay systems into one run.
- **Explicit File Allowlist & Diff Ceiling:** Every task must declare an explicit allowlist of `<= 5` modified source files and target **`<= 350` LOC net diff**. Touching files outside the allowlist is an automatic Critic `REJECT`.
- **Explicit NON-GOALS Block:** Every task must list what is forbidden (no new autoloads, no speculative abstractions, no unrequested refactors, no touching unrelated scenes).
- **Double-Entry Reset Invariant:** Every 3D scene (`World3D`, `Keep3D`, `Battle3D`, `Duel3D`) must expose a deterministic reset path tested by launching the scene **twice consecutively** and asserting identical initial HUD state, `0` leaked dispatch entries, and `OBJECT_ORPHAN_NODE_COUNT == 0`.

---

## 2. Hard Asset, Rigging & 3D Kinematics Policy
- **Zero Procedural Hero Art:** Strictly **FORBIDDEN** to sculpt organic characters, horses/fauna, castles, watchtowers, harbors, or foliage from Blender Python primitives (`primitive_cube_add`, `primitive_cylinder_add`, `BoxMesh`/`CapsuleMesh` anatomy). Every hero asset MUST originate from real artist-sculpted permissive CC0/CC-BY `.glb` geometry (Poly Haven, Quaternius, Sketchfab via Blender MCP, or cleaned cloud-generated meshes) validated by `tools/verify_glb_math.py`.
- **Zero Euler Combat Hacks:** Strictly **FORBIDDEN** to drive multi-joint melee swings, shield blocks, or corpses with raw GDScript Euler angle guesses.
  - Author/retarget real humanoid mocap clips (`Idle`, `Walk`, `Run`, `4-Dir Slash`, `Shield_Block`, `Crossbow_Aim`, `Death_Flat`) via Blender 5.3 + Godot `AnimationTree` (`StateMachine` + `BlendSpace2D` + upper-body `BoneMask`).
  - All programmatic orientation math MUST use `Quaternion` / `Basis.orthonormalized()` with `abs(basis.determinant() - 1.0) < 0.001`.
  - Never confuse `Skeleton3D.get_bone_global_pose()` (skeleton-local space) with world space (`skeleton.global_transform * pose`).
- **Pre-Godot Geometry Gate (`tools/verify_glb_math.py`):** Every new or modified `.glb` MUST pass `blender --background --python-exit-code 1 --python tools/verify_glb_math.py -- <path>` (manifold check, Gauss outward normal flux `> 0`, positive matrix determinants, true world-applied vertex bounds, zero unintended alpha-blend on opaque stonework/armor, valid packed textures) **before** entering Godot.

---

## 3. No Dual Code Paths (Real-UI End-to-End Verification)
- **Single Entry Path Only:** Strictly **FORBIDDEN** to test features by invoking private test-only helper shortcuts while leaving the live player UI button wired to an older code path.
- Automated smoke/E2E tests MUST trigger the exact same `Button.pressed.emit()`, `InputEventKey`, or `InputEventMouseButton` events a live human player triggers.
- **Pixel-Level Contrast Gate (`tools/verify_ui_contrast.py`):** Checking a theme constant in GDScript is insufficient. Actual rendered PNG button pixels MUST pass **WCAG 2.1 contrast ratio `>= 4.5:1`** (text vs. button surface).

---

## 4. Two-Agent Sign-Off Protocol (Scoped Builder vs. Read-Only Adversarial Critic)
No Builder turn may declare a slice complete on its own authority.

| Role | Access | Mandatory Responsibilities |
| --- | --- | --- |
| **Agent A — Scoped Builder** | Read/Write strictly inside the slice file allowlist | Implement the single vertical slice (`<= 350` LOC). Run `tools/verify_glb_math.py`, `tools/lint_hotpaths.py`, `tools/verify_ui_contrast.py`, and GUT before handoff. Cannot self-approve. |
| **Agent B — Read-Only Adversarial Critic** (`invoke_subagent`, read-only) | Read-Only + Terminal + Integrated Browser Runner | 1. Audit `git diff` for scope creep, unrequested complexity, dual code paths, or state leaks.<br>2. Open modified `.glb`s in `tools/browser_workbench/index.html` and visually inspect the **single 2×3 6-view turntable contact sheet** (Front, Back, Left, Right, Top, 45° Iso) for holes, floating stilts, or boxy silhouettes.<br>3. Verify hot-path lint (`0` errors), pixel WCAG contrast (`>= 4.5:1`), GUT tests, and real-UI E2E assertions.<br>4. Issue a blunt **`PASS`** or **`REJECT`** verdict with exact measured evidence. |

---

## 5. Deterministic Performance & Quota Discipline
- **Hot-Path Linter (`tools/lint_hotpaths.py`):** Must exit `0` — zero `.new()`, `.instantiate()`, `get_node()`, `load()`, or `add_child()` inside `_process()` or `_physics_process()`.
- **Draw-Call & Frame-Time Ceilings:** `World3D <= 350 DC`, `Keep3D <= 280 DC`, `Battle3D <= 500 DC`, `Duel3D <= 200 DC`, `OBJECT_ORPHAN_NODE_COUNT == 0`.
- **Vision Quota Discipline:** Run zero-token CLI gates (`verify_glb_math.py`, `lint_hotpaths.py`, `verify_ui_contrast.py`) FIRST. Inspect **1 composite 2×3 Browser Workbench turntable** per modified `.glb` instead of 13–16 full-scene Godot screenshots per iteration.
- **Honesty Standard:** Never claim a 100% guarantee, never mark a defect fixed without raw measured proof, and always report exact failing metrics verbatim when a gate rejects an asset or build.
