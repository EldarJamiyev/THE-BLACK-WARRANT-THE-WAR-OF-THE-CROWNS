---
name: oss-github-miner
description: Safe open-source GitHub and CC0 asset mining in ../_ref/ outside res:// with strict MIT/Apache-2.0/BSD/CC0 license gates, minimal extraction, attribution, and mandatory cleanup.
---
# Open-Source GitHub & CC0 Asset Miner (`oss-github-miner`)

## Strict Sandbox & License Gate
1. **Allowed Licenses ONLY:** `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `CC0-1.0`, `Unlicense` (and verified `CC-BY-4.0` art with full attribution). **HARD ABORT** on `GPL`, `LGPL`, `AGPL`, or missing/unclear licenses.
2. **Outside `res://` Isolation:** Clone strictly via `git clone --depth 1 <url> ../_ref/<slug>` (or repo-sibling `_ref/`, NEVER inside `black_warrant_godot/` so Godot never imports junk or demo bloat).
3. **Godot 4.x Verification:** Before extracting any Godot addon/script, inspect `project.godot` (`config/features=PackedStringArray("4.`) or `plugin.cfg` and upgrade any 4.0–4.2 syntax to clean Godot 4.8 strict typing.
4. **Minimal Extraction:** Copy ONLY `addons/<plugin>/` or specific needed `.glb`/`.gdshader`/audio files into `black_warrant_godot/`. Strip all demos, unused fonts, and test bloat.
5. **Normalization:** Hash-deduplicate textures/meshes, downscale external textures to `<= 2048px`, normalize SFX to `-14 LUFS`, and convert/re-rig `.glb` assets via `blender-rig-auto`.
6. **Mandatory Attribution & Purge:**
   - Record URL, author, commit/version, and license in `black_warrant_godot/THIRD_PARTY_LICENSES.md` and pin addons in `black_warrant_godot/ADDONS.md`.
   - **Delete `../_ref/` completely** immediately after extraction and verify `godot --headless --check-only` passes with 0 errors.
