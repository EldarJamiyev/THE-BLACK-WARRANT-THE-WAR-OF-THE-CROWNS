---
name: godot-qa-memory
description: Astra PLAN/ARCHITECTURE/KNOWLEDGE_BASE docs, GUT automated tests, --smoke-test & --capture-qa playtest runner, and zero-error session handoffs.
---
# Godot 4.8 QA, Testing & Persistent Memory (`godot-qa-memory`)

## Living Architecture & Memory Docs (`black_warrant_godot/`)
- Keep `ARCHITECTURE.md` and `KNOWLEDGE_BASE.md` concise (`< 200` lines each). Append root cause + 1-sentence fix of every Godot 4.8 / Blender 5.3 quirk solved.
- Maintain `SCENE_MAP.md`, `SIGNAL_GRAPH.md`, `ADDONS.md`, `THIRD_PARTY_LICENSES.md`, and `CHANGELOG.md`.

## Automated Verification Loop (Zero-Trust Gate)
1. **Static Pre-Flight:** Run `godot --headless --check-only` (and `godot_project_diagnose` when Editor MCP is connected) → require **0 errors, 0 warnings**.
2. **GUT Unit Suite (`res://tests/`):** Verify:
   - `hand_palm_pos.distance_to(weapon_grip_pos) < 0.05` meters on every rigged character + weapon.
   - Eldar Garamov `99/100` peak-human canon, `128` characters, `120` settlements, `1,075` Story Cards, `40` songs.
   - Save/Load `SAVE_VERSION = 6` round-trip & v1–v5 migration compatibility.
3. **Automated Live Playtest (`-- --smoke-test` & `-- --capture-qa`):**
   - Boot Main Menu → Campaign 3D → Walkable Blackthorne Keep → Rigged Tactical Bridge Battle → assert `OBJECT_ORPHAN_NODE_COUNT == 0`, `VIEWPORT_DRAW_CALLS_IN_FRAME < 1500`, and `< 0.05m` live grip distance → exit `0`.
   - Visually inspect every rendered 1920×1080 QA screenshot via `read_file` (including close-up hand-to-weapon socket QA) before marking any visual task complete.
4. **Clean Shutdown & Export CI:** Handle `NOTIFICATION_WM_CLOSE_REQUEST` cleanly; validate headless release exports via `scripts/export-godot-release.mjs`.
