# The Black Warrant: The War of the Crowns

**Native Godot 4.8 Vulkan Forward+ 3D Grand Strategy RPG & Literary Political Chronicle** set across the Seven Empires and the northern Garamov Domain.

## Quick Start (Windows)
1. Ensure **Godot 4.8** (`Godot_v4.8-stable_win64.exe`) is available in `%USERPROFILE%\Downloads\Godot_v4.8\` (or on `PATH`).
2. Double-click **`PLAY_BLACK_WARRANT_3D.bat`** from the repository root.

## Core Pillars
- **True Vulkan Forward+ 3D World Continent:** `384×192` sculpted alpine relief with Poly Haven 4K PBR textures, Nordic ocean shader, 8 Blender 5.3 8K architectural/prop models, sunlit mountain roads, 9,500 GPU-instanced pine trees, and instant Terrain / Political / Parchment / Winter map lenses.
- **Rigged 3D Real-Time Tactical Battles:** Skeletal medieval formations with `BoneAttachment3D` grip sockets (`< 0.05m` verified), directional melee & crossbow ballistics, flanking AI, `AttackTokenManager`, `PhysicalBone3D` ragdolls, pooled VFX, and hitstop.
- **Walkable 3D Blackthorne Keep Great Hall:** Third-person Eldar Garamov (`100/100` peak-human grounded canon), candlelit face-to-face court parley, live armory weapon/shield swapping, and war-table campaign command.
- **Canonical Literary Archive & Soundtrack:** `127` canonical characters, `120` settlements across `13` polities, `1,025` Story Cards, `240` protected canonical artworks, and `40` streaming orchestral MP3 tracks.

## Verification & Tooling (Node 20+, Zero Runtime Dependencies)
- `npm run lint` — Syntax & import check across active `.mjs` tooling scripts
- `npm run verify:3d` — 8K Blender Draco+AO asset QA gate
- `npm run verify:canon` — Standalone Godot JSON Vault & Eldar `100/100` canon verification
- `npm run release:check` — Gold Master Godot-only preflight & secret-hygiene gate
- `npm run prepare:godot` — Sequential Blender 5.3 export of Vulkan-native non-Draco GLBs
- `npm run export:godot` — Headless Godot 4.8 Windows release export helper

## Controls & Physics Layers
- **Campaign Map:** `WASD`/Drag Pan, Mouse Wheel Zoom, Middle-Drag / `Q`/`E` Orbit, Left-Click Inspect Settlement, Right-Click March Banner, `K` Enter Blackthorne Keep.
- **Walkable Keep (3rd-Person):** `WASD` Move, `Shift` Sprint, `Ctrl` Crouch, `Space` Jump, `E` Interact / Parley, `F` Inspect Weapon, `Esc` Pause/Return.
- **Tactical Battle:** `F1` Hold, `F2` Shieldwall, `F3` Charge, `F4` Crossbow Volley.
- **Debug Tools:** `F12` Free-Cam, `` ` `` Dev Console (`god`, `noclip`, `spawn`, `timescale`, `telemetry`).
- **3D Physics Layers:** `1:World`, `2:Player`, `3:Ally`, `4:Enemy`, `5:Hitbox`, `6:Interact`, `7:Projectile`, `8:Trigger`.
