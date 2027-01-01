# AGENTS.md — The Black Warrant: The War of the Crowns (`black_warrant_godot`)

## Non-Negotiable Project Invariants
1. **Single-Game Native Godot 4.8 Vulkan Forward+ Architecture**:
   - **One Game Only:** `black_warrant_godot/` (Godot 4.8 Vulkan Forward+, GDScript 2.0) is the sole game in this repository, launched via `PLAY_BLACK_WARRANT_3D.bat`. Do NOT reintroduce a browser/HTML/Canvas2D game.
   - **Strict GDScript 2.0 Typing & Hygiene:** Static types on vars/params/returns, `%UniqueNames` or `@export` references, `_physics_process(delta)` purity, `Quaternion`/`Basis.slerp()`, zero Godot 3 APIs (`export var`, `onready var`, `instance()`, `KinematicBody3D`), zero warnings, max 4 autoloads (`Vault`, `AudioManager`, `CampaignState`, `Events`), named 3D physics layers (`1:World..8:Trigger`), programmatic `InputMap`, `AudioServer` buses with soft limiter, `.tres` `Resource` data classes, `OBJECT_ORPHAN_NODE_COUNT == 0`, and `VIEWPORT_DRAW_CALLS_IN_FRAME < 1500`.
   - **Never Overwrite `project.godot` Blindly:** Always inspect and surgically merge existing layers, input actions, and autoloads.
2. **Design-First Reference Plates (Optional for Bugfixes/Code):**
   - Generate and inspect design plates under `assets/design-refs/<domain>/<slug>.png` (registered in `assets/design-refs/manifest.json`) only when authoring brand-new architectural or UI visual domains — NEVER block code, rigging, shader, or bugfix iterations on generating new plates.
   - Enforce grounded northern medieval realism (dark oak, hammered brass, iron, slate, wool, vellum, firelight, snow; zero supernatural glow, zero sci-fi firearms) designed natively for *The Black Warrant: The War of the Crowns* with zero references to external commercial titles.
3. **Blender 5.3 Auto-Rigging, Metric Sockets & Sequential 8K Studio Rule**:
   - Respect `ALLOW_LAN=0` and `ALLOW_LOCAL_LLM=0` strictly. Run strictly **ONE sequential Blender 5.3 process at a time** (32 GB RAM ceiling). Fall back automatically to headless `blender.exe --background --python` if Blender MCP times out. Never ask the user for manual Blender/import steps.
   - **NEVER** sculpt organic character/weapon/fauna/foliage meshes or weights from scratch. Source permissive CC0/MIT/CC-BY geometry first.
   - **Character Rigging Contract (`char_*.glb`):** Factory reset, `METRIC` `scale_length = 1.0`, apply all transforms `(1,1,1)`, origin at `(0,0,0)` between soles, `-Y` forward (`-Z` in Godot), manifold/normals cleanup, single humanoid armature (`<= 64` bones, `.L`/`.R`, `GLOBAL_POS_Z` rolls), non-deforming socket bones (`use_deform = False`: `weapon_socket_r`, `weapon_socket_l`, `back_socket`, `hip_socket`), max 4 normalized weights per vertex, `Rest_Pose`/`Grip_Pose` + NLA bake, uncompressed `+Y Up` `.glb`, and Python re-import QA report.
   - **Weapon & Godot Socket Contract (`wpn_*.glb`):** Never bake weapons into character `.glb`s. Center weapon origin at grip `(0,0,0)`, align blade/barrel along `-Y` (`-Z` in Godot), attach strictly via `Skeleton3D -> BoneAttachment3D -> GripOffset -> WeaponMount` at `(1,1,1)` scale (NEVER finger/wrist bones, NEVER `_process()`/`LookAt` hacks), and verify **hand-to-weapon distance `< 0.05m`** in automated GUT + live playtests.
4. **Open-Source GitHub & CC0 Mining Sandbox Rule**:
   - Clone ONLY into `../_ref/` completely outside `res://` (`git clone --depth 1`).
   - Accept **MIT, Apache-2.0, BSD-2/3, CC0, Unlicense** (and verified `CC-BY-4.0` art) ONLY. **HARD ABORT on GPL/LGPL/AGPL.**
   - Extract minimal Godot 4.x files, log attribution in `black_warrant_godot/THIRD_PARTY_LICENSES.md` and `ADDONS.md`, downscale external textures `<= 2048px`, normalize SFX to `-14 LUFS`, and **delete `../_ref/` immediately** after verification.
5. **Zero Runtime Dependencies & Secrets Safety**:
   - `package.json` stays dependency-free (Node 20+ tooling scripts only).
   - Never commit `.env`, `.env.*`, `.env.local`, or hardcoded API keys. Only `.env.example` with blank values may be committed.
6. **Canon Truth & Crown Jewels Protection**:
   - **Protected Assets:** Never overwrite or delete any of the `240` canonical JPG artworks in `assets/art/`, `40` MP3 tracks in `assets/songs/`, SFX/voices in `assets/audio/`, portraits in `assets/character-portraits/`, `manuscript/`, or `adventure-USN2mtkSgpdm-story-cards-548.json`.
   - **Godot runtime Vault:** `1,154` runtime Archive records and `148` character dossiers (the base `story_cards.json` / `characters.json` are `1,148` / `143`; `northern_archipelago.json` contributes six Archive records and five post-opening characters), `120` Settlements, `13` Polities, `190` Corridors, `40` MP3 Songs, `SAVE_VERSION = 7`. Campaign Reckoning follows DynastyManager's 365-day year, four 91-day seasons and one intercalary Crownrest day.
   - Aurevannis is the Ashen Empire capital (never `Ashenspire`). Campaign opens on `Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)` at `blackthorne_keep` (`200` active Black Banner central cadre, `1,000` sworn total; Garamov Domain `18,240 km²`, `565 km` frontier, `31,600` residents, `121` pillars, `387` cairns, `31` watch stations; `4` of `7` Electors for High Throne; lawful 5-stratum Deep Reach under Eldar & Korvin Varga with `0` Domain entrances; Blackthorne Academy under Master Edran Thalen).

## Absolute Narrative Boundary — Campaign Day 1
- The authored historical story ends at Campaign Day 1 · Late Autumn · 06:00, when King Aldric III dies; the playable game begins immediately afterward.
- The historical manuscript boundary remains fixed at Day 1; post-opening player-driven campaign arcs are permitted only as live gameplay modules with explicit choices, source-limited character knowledge and persisted state. They must not be presented as pre-Day-1 history or silently narrated as completed outcomes.
- Preserve every existing story, character, scene, branch, alternative and unresolved question. Do not delete content or force an unchosen branch into canon.
- Where a later Campaign Day is only a runtime staging label for material that can coherently fit the pre-opening chronology, retire that label and retain the material in its existing order without inventing exact dates.
- Where a scenario intrinsically depends on Aldric's death or the post-opening succession/game state, preserve it as non-canonical authorial design/archive reference only; do not pretend it happened before Day 1 and do not activate it as a post-opening authored story.
- Godot's ordinary player-directed campaign simulation and general gameplay dispatches continue. Only authored story-chain dispatches and stale saved story choices are closed from Campaign Day 1 onward.
- Keep legacy story-state fields readable for save compatibility; do not bump the save version solely for this boundary.


## Verification Gates & Auto-Sync Workflow
- Run `npm run lint`, `npm run verify:3d`, `npm run verify:canon`, `npm run release:check`, Godot headless `--check-only` + GUT tests + `--smoke-test` (`< 0.05m` grip, `0` orphans, `< 1500` draw calls), and visually inspect QA screenshots via `read_file`.
- After verified changes, check `git status -s` for zero secret leaks and sync via `node scripts/sync-completed-work.mjs "type: summary" <files>...`.

## Skill Routing & Token Discipline
- Route tasks via `npm run route:skills -- --task "..."` loading only **1–3** active `< 100`-line skills (`godot-4-strict`, `blender-rig-auto`, `godot-socket-grip`, `oss-github-miner`, `godot-combat-controller`, `godot-qa-memory`, `blender-studio`, `narrative-lore-consistency`, etc.) alongside passive `context-token-optimization`.
- Do NOT create a competing `.antigravityrules` file; `AGENTS.md` + `GEMINI.md` + `.agents/` + `black_warrant_godot/docs/MEGA_RULES_500.md` are the single authoritative governance stack.
