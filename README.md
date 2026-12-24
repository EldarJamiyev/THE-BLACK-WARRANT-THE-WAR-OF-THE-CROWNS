# The Black Warrant: The War of the Crowns

**A grounded medieval grand-strategy RPG and political chronicle.** The active game is a native **Godot 4.8 3D project using the Forward+ renderer (Vulkan)**. The game project lives in `black_warrant_godot/`; its main scene is `black_warrant_godot/scenes/main.tscn`.

The setting, manuscript, character canon, world records, artwork and soundtrack are maintained alongside the game. This README describes the committed project structure and configuration; it does not claim that every documented system is finished, released or performance-certified.

## Current game engine

| Area | Current implementation |
|---|---|
| **Engine** | Godot Engine 4.8 |
| **Renderer** | Forward+ 3D renderer (Vulkan target) |
| **Game scripting** | GDScript 2.0 |
| **Entry project** | `black_warrant_godot/project.godot` |
| **Main scene** | `black_warrant_godot/scenes/main.tscn` |
| **Runtime architecture** | One native Godot game; four autoload services: `Vault`, `AudioManager`, `CampaignState`, and `Events` |
| **Physics** | 60 physics ticks per second with physics interpolation |
| **Configured viewport** | 1920 × 1080 |
| **Anti-aliasing** | 2× MSAA for 3D; screen-space AA is configured |
| **Directional shadows** | 4096 shadow-map size |
| **Node.js** | Used for repository tooling and asset/validation scripts, not as the game engine |
| **Node package dependencies** | No runtime npm dependencies are declared |

The previous browser/Canvas2D description is obsolete. The active campaign is not launched from an HTML page or a Node.js web server.

## The game scene

The main scene composes four top-level nodes:

| Scene node | Script | Purpose |
|---|---|---|
| `World3D` | [`world_3d.gd`](./black_warrant_godot/scripts/world_3d.gd) | 3D campaign continent, terrain and water shaders, map textures, settlements, routes, environment and campaign camera. |
| `Battle3D` | [`battle_3d.gd`](./black_warrant_godot/scripts/battle_3d.gd) | 3D tactical battlefield built around the Greybridge gorge environment, combat units, orders and battle effects. |
| `Keep3D` | [`keep_3d.gd`](./black_warrant_godot/scripts/keep_3d.gd) | Walkable Blackthorne Keep interior, player character and court NPC scene. |
| `MainUI` | [`main_ui.gd`](./black_warrant_godot/scripts/main_ui.gd) | Control-based game interface layered over the 3D scene. |

### Rendering and world assets

The campaign world uses a height map, political map and river map from `black_warrant_godot/world/`. Rendering is implemented with Godot 3D nodes, materials and shaders—not HTML Canvas or SVG.

Current shader sources:

- [World terrain](./black_warrant_godot/shaders/world_terrain.gdshader)
- [Ocean water](./black_warrant_godot/shaders/ocean_water.gdshader)
- [Gorge river](./black_warrant_godot/shaders/gorge_river.gdshader)

The Godot project contains glTF binary models (`.glb`) and their imported texture assets in [`black_warrant_godot/assets_3d/`](./black_warrant_godot/assets_3d/). Runtime scripts load the world, battle and keep content from the Godot project and the repository's shared asset/data directories.

### Runtime services

- **Vault** loads the committed character, location, Story Card and soundtrack JSON records and resolves shared repository assets.
- **AudioManager** selects soundtrack entries and plays configured sound effects through Godot audio players.
- **CampaignState** owns campaign time, player location, marching, treasury, winter stores, elector standings, dispatches and campaign persistence.
- **Events** provides cross-system signals and registers keyboard, mouse and gamepad input actions.

These services are registered in `black_warrant_godot/project.godot`. The project also defines eight named 3D physics layers: World, Player, Ally, Enemy, Hitbox, Interact, Projectile and Trigger.

## Quick start

### Windows

1. Install **Godot 4.8** with Forward+ renderer support.
2. From the repository root, run [`PLAY_BLACK_WARRANT_3D.bat`](./PLAY_BLACK_WARRANT_3D.bat).

The launcher looks for the Godot 4.8 Windows executable in the configured Downloads locations. If the required Blackthorne Keep GLB is absent, it first invokes the repository's Godot asset-preparation script.

### Any desktop platform supported by Godot

1. Install Godot 4.8.
2. Open [`black_warrant_godot/project.godot`](./black_warrant_godot/project.godot) in the Godot editor.
3. Run the project's main scene, [`scenes/main.tscn`](./black_warrant_godot/scenes/main.tscn).

The Windows batch launcher is Windows-specific. The editor workflow is the portable route when Godot is available for the platform.

## Committed data inventory

The following counts are read from the current JSON data files and artwork manifest in this repository. They describe stored records, not a claim that every record is represented by a unique 3D model or fully playable interaction.

| Data source | Current records |
|---|---:|
| [Characters](./black_warrant_godot/data/characters.json) | 127 |
| [Settlements](./black_warrant_godot/data/locations.json) | 120 |
| [Polities](./black_warrant_godot/data/locations.json) | 13 |
| [Routes](./black_warrant_godot/data/locations.json) | 190 |
| [Deep Reach strata](./black_warrant_godot/data/locations.json) | 5 |
| [Story Cards](./black_warrant_godot/data/story_cards.json) | 1,025 |
| [Soundtrack entries](./black_warrant_godot/data/songs.json) | 40 |
| [Original artwork records](./assets/art/manifest.json) | 240 |
| [Derived WebP artwork variants](./assets/art/manifest.json) | 77 |

The location data declares a **16,384 × 8,192** world-coordinate plane. The artwork manifest records dedicated location plates for **119 of the 120** canonical settlements; `saints_rest` is listed as the settlement without a dedicated plate.

## Development and validation

**Requirements for repository tooling:** Node.js 20 or later. These commands run from the repository root.

| Command | What it runs |
|---|---|
| `npm run lint` | `scripts/lint-game.mjs` |
| `npm run verify:3d` | `scripts/verify-3d-assets.mjs` |
| `npm run verify:canon` | `scripts/validate-godot-vault.mjs` |
| `npm run release:check` | `scripts/release-preflight.mjs` |
| `npm run build` | Runs the canon-vault validator, 3D asset verifier, lint and release preflight in sequence. |
| `npm run prepare:godot` | `scripts/prepare-godot-3d-assets.mjs` |
| `npm run export:godot` | `scripts/export-godot-release.mjs` |

Here, `npm run build` is the repository's validation pipeline; it is not a JavaScript bundler. The package manifest does not define `npm test` or a browser `verify:e2e` command, so neither is documented as an available command here. A command's presence is not evidence that its latest run passed; consult the repository's actual workflow runs for current results.

## Repository map

| Path | Contents |
|---|---|
| [`black_warrant_godot/`](./black_warrant_godot/) | The active Godot game project. |
| [`black_warrant_godot/scenes/`](./black_warrant_godot/scenes/) | Main Godot scene. |
| [`black_warrant_godot/scripts/`](./black_warrant_godot/scripts/) | World, battle, keep, UI, campaign, audio and data-vault scripts. |
| [`black_warrant_godot/src/`](./black_warrant_godot/src/) | Shared runtime components, entities, resources, UI and core events. |
| [`black_warrant_godot/shaders/`](./black_warrant_godot/shaders/) | Godot spatial shaders. |
| [`black_warrant_godot/data/`](./black_warrant_godot/data/) | Runtime JSON vault: characters, locations, Story Cards and soundtrack. |
| [`black_warrant_godot/assets_3d/`](./black_warrant_godot/assets_3d/) | 3D models and associated texture maps. |
| [`assets/`](./assets/) | Shared artwork, audio and other repository assets. |
| [`manuscript/`](./manuscript/) | Book I manuscript and character-development materials. |
| [`docs/`](./docs/) | Canon registers, world references, design documents and project audits. |
| [`scripts/`](./scripts/) | Node.js validation, asset-preparation and export tooling. |

## Canon and project references

- [`AGENTS.md`](./AGENTS.md) — project-wide engineering and canon constraints.
- [Godot architecture](./black_warrant_godot/ARCHITECTURE.md) — runtime architecture and scene responsibilities.
- [Godot changelog](./black_warrant_godot/CHANGELOG.md) — engine migration and implementation notes.
- [Eldar Garamov canon](./ELDAR_GARAMOV_CANON.md) — binding character and House Garamov canon.
- [Seven Empires world atlas](./WORLD_ATLAS_SEVEN_EMPIRES.md) — political and geographic reference.
- [Manuscript index](./manuscript/README.md) — manuscript organization and continuity references.
- [Blackthorne Academy canon](./docs/BLACKTHORNE_ACADEMY_CANON.md) — Academy canon.
- [Deep Reach expansion](./docs/DEEP_REACH_EXPANSION.md) — Deep Reach history, structure and constraints.
- [Shared artwork manifest](./assets/art/manifest.json) — committed artwork inventory.

## Canon boundary

The setting is grounded medieval political fiction. Preserve established character identities, chronology, relationships, jurisdictions and material constraints. No supernatural event, magic, literal ghost or magical explanation is an objective fact in the world. Campaign outcomes and the succession remain open to player action; do not present an unresolved outcome as established canon.

---

*The Black Warrant: The War of the Crowns · Native Godot 4.8 project*
