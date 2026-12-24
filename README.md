<<<<<<< HEAD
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
=======
<p align="center">
  <img src="./assets/art/locations/blackthorne-keep.webp" alt="Blackthorne Keep, ancestral seat of House Garamov" width="100%">
</p>

<h1 align="center">♜ THE BLACK WARRANT</h1>
<h2 align="center">THE WAR OF THE CROWNS</h2>
<p align="center">
  <strong>THE VALEDORN CHRONICLE · BOOK I</strong><br>
  A grounded medieval political epic · A living 2D strategy RPG · A searchable world archive
</p>
<p align="center"><em>Honour without vanity. Strength without arrogance. Loyalty without blindness. Victory without forgetting its cost.</em></p>

<p align="center">
  <a href="./game.html"><strong>⚔ ENTER THE CAMPAIGN</strong></a>
  &nbsp;·&nbsp;
  <a href="./black_warrant_fandom_ultimate.html"><strong>✦ OPEN THE WORLD ARCHIVE</strong></a>
  &nbsp;·&nbsp;
  <a href="./black_warrant_fandom_ultimate.html#worldmap"><strong>⌖ EXPLORE THE ATLAS</strong></a>
</p>

<p align="center">
  <a href="https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS/actions/workflows/validate-world-canon.yml"><img src="https://img.shields.io/github/actions/workflow/status/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS/validate-world-canon.yml?branch=main&style=for-the-badge&label=Canon%20%2F%20Simulation%20%2F%20E2E" alt="Canon, simulation and end-to-end workflow status"></a>
  <a href="https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS/actions/workflows/deploy-pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS/deploy-pages.yml?branch=main&style=for-the-badge&label=Pages%20deployment" alt="GitHub Pages deployment workflow status"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/ENGINE-Node.js%2020%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20 or later">
  <img src="https://img.shields.io/badge/RENDERER-Canvas2D%20%2B%20SVG-536b88?style=flat-square" alt="Canvas 2D and SVG renderer">
  <img src="https://img.shields.io/badge/RUNTIME%20DEPENDENCIES-0-238636?style=flat-square" alt="Zero runtime dependencies">
  <img src="https://img.shields.io/badge/WORLD-7%20EMPIRES%20%2F%2013%20POLITIES-8f7552?style=flat-square" alt="Seven empires and thirteen polities">
  <img src="https://img.shields.io/badge/CANON-1%2C025%20STORY%20CARDS-c4a76d?style=flat-square" alt="One thousand and twenty-five Story Cards">
  <a href="https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS"><img src="https://img.shields.io/github/stars/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS?style=flat-square&logo=github" alt="GitHub stars"></a>
  <img src="https://img.shields.io/github/last-commit/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS?style=flat-square" alt="Latest commit">
</p>

<p align="center">
  <a href="./The_Black_Warrant_The_War_of_the_Crowns.docx">Pre-Game Novel · DOCX</a>
  &nbsp;·&nbsp;
  <a href="./docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.md">Pre-Game Novel · Markdown</a>
  &nbsp;·&nbsp;
  <a href="./manuscript/README.md">Expanded Manuscript</a>
  &nbsp;·&nbsp;
  <a href="./ELDAR_GARAMOV_CANON.md">Binding Eldar Canon</a>
  &nbsp;·&nbsp;
  <a href="./adventure-USN2mtkSgpdm-story-cards-548.json">1,015 Extended Story Cards</a>
  &nbsp;·&nbsp;
  <a href="./WORLD_ATLAS_SEVEN_EMPIRES.md">World Atlas Reference</a>
</p>

> **Export note:** The Markdown novel is the current source for the Severed Legions name. The prebuilt DOCX export has not yet been regenerated and may still contain the former faction name.

---

## Project at a glance

| Pillar | Verified project baseline |
|---|---|
| **The world** | 7 empires · 13 polities · 7 Electors · 4 votes required to recognize a High Sovereign |
| **The opening crisis** | Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch) · Blackthorne Keep |
| **Garamov Domain** | 18,240 km² · 565.0 km surveyed frontier · 31,600 residents |
| **The Black Banner** | 1,000 sworn members · 200 active central cadre at campaign opening |
| **World manifest** | 24,000 location records · 16,384 × 8,192 world field · 512 chunks (32 × 16) |
| **Structured canon** | 10 constitutional core cards + 1,015 extended cards = **1,025 Story Cards** |
| **Character simulation** | 139 registered cognitive profiles · 65 autonomous Living Realm agents |
| **Visual library** | 240 original artwork records · 77 derived WebP variants · 119 of 120 canonical settlements with dedicated plates |
| **The chronicle** | 18 pre-game chapters across six parts; the novel ends at the campaign's opening crisis |

These are repository-backed baselines, not promises of future scope. The campaign is not a fixed coronation narrative: political recognition, military outcomes, alliances, legitimacy and the fate of the High Throne remain consequences of play.

## Explore the world

<table>
  <tr>
    <td align="center" width="33%">
      <a href="./game.html"><img src="./assets/art/locations/blackthorne-keep.webp" alt="Blackthorne Keep" width="100%"></a>
      <strong>THE CAMPAIGN</strong><br>
      Command, govern, travel, negotiate and fight across a living 2D world.
    </td>
    <td align="center" width="33%">
      <a href="./black_warrant_fandom_ultimate.html"><img src="./assets/art/factions/the-great-gathering-of-crowns.webp" alt="The Great Gathering of Crowns" width="100%"></a>
      <strong>THE WORLD ARCHIVE</strong><br>
      Search people, places, houses, institutions, events and structured lore.
    </td>
    <td align="center" width="33%">
      <a href="./black_warrant_fandom_ultimate.html#worldmap"><img src="./assets/art/locations/valedorn.webp" alt="Valedorn, the High Capital" width="100%"></a>
      <strong>THE ATLAS</strong><br>
      Explore continental geography, political boundaries and strategic locations.
    </td>
  </tr>
</table>

## Technology and architecture

The project deliberately uses a lean, inspectable stack: browser-native ES modules, HTML5 Canvas 2D, SVG, native browser APIs and Node.js built-ins. There is no Three.js, WebGL scene graph, runtime framework or package dependency required to launch the campaign.

~~~mermaid
flowchart TD
    UI["game.html · Browser interface"]
    CORE["EngineCore · Discrete simulation ticks + immutable command queue"]
    REALM["Living Realm · Seven-pass daily world simulation"]
    MAP["Map renderer · Canvas2D cartography"]
    GEO["World manifest + ProvinceGraph"]
    CANON["canon-data.js · Canonical world and character data"]
    CARDS["Story Card bridge · 1,025 indexed cards"]
    SYSTEMS["Economy · Logistics · Politics · Treaties · Autonomous parties"]
    NPC["NPC dossiers · Directed relationships · Episodic memory · Utility AI"]
    SERVER["server.mjs · Native Node.js HTTP server"]
    ADVISER["Optional external language-model adviser"]
    GUARD["AI Action Validator · Actor authority · Command whitelist · Preconditions"]

    UI --> CORE
    SERVER --> CORE
    CORE --> REALM
    CORE --> CANON
    REALM --> SYSTEMS
    REALM --> NPC
    MAP --> GEO
    GEO --> CANON
    CARDS --> CANON
    ADVISER -. "proposed structured actions only" .-> GUARD
    GUARD --> CORE
~~~

### Engineering principles

- **Rendering and simulation are decoupled.** The visual loop can render independently while the simulation advances through defined hourly, daily, weekly, monthly and yearly pulses.
- **The world has a structured spatial model.** A 16,384 × 8,192 world field is divided into 512 spatial chunks; terrain, location classes, political regions and weighted travel corridors are represented in dedicated modules.
- **World interaction is data-driven.** The map renderer consumes canonical geography, terrain sampling and route geometry rather than treating the map as a decorative background.
- **NPCs act within knowledge boundaries.** Directed relationships, individual memory, goals and physical courier propagation prevent every character from automatically knowing every event.
- **AI is not an authority bypass.** External model output can propose structured actions; the action validator checks actor identity, authority, allowed commands and live preconditions before the engine may execute a command.
- **Offline play remains available.** Live AI and cloud voice are optional integrations; the core campaign does not require a hosted language model to operate.

## Quick start

**Requirements:** Node.js 20 or later and a modern browser. The game has no runtime package installation step.

~~~bash
git clone https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS.git
cd THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS
npm start
~~~

Open **[http://127.0.0.1:3000/game.html](http://127.0.0.1:3000/game.html)** after the server starts. On Windows, the repository also includes [PLAY_THE_GAME.bat](./PLAY_THE_GAME.bat); on Linux and macOS, use [play-the-game.sh](./play-the-game.sh).

### Verification commands

~~~bash
npm run lint
npm test
npm run build
npm run verify:e2e
~~~

**npm run build** is the repository's canon-and-test validation command; it is not a bundler build. The dedicated GitHub Actions workflow also runs release preflight, multi-year campaign tests and browser end-to-end verification. The status badges above link to the actual workflows.

## Technical constraints

| Area | Implementation |
|---|---|
| **Browser runtime** | Vanilla JavaScript ES modules and native browser APIs |
| **Rendering** | HTML5 Canvas 2D, SVG and locally hosted 2D artwork |
| **Local server** | Node.js built-ins; server.mjs |
| **Package dependencies** | Zero runtime dependencies |
| **World field** | 16,384 × 8,192 · 512 chunks · 24,000 manifest records |
| **Spatial interaction** | 24-bit RGB location-ID picking |
| **Simulation** | Discrete time pulses, deterministic world systems and persistent campaign state |
| **AI integration** | Optional provider bridge with validated action proposals and offline fallbacks |
| **Verification** | Native Node test suite, lint, canon validators, release preflight and browser E2E |

## Primary project documents

- [AI Context Index](./AI_CONTEXT_INDEX.md) — token-efficient source map, canon precedence, skills and verification workflow.
- [AGENTS.md](./AGENTS.md) — binding engineering invariants, canon requirements and delivery gates.
- [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md) — authoritative Eldar, House Garamov and Black Banner canon.
- [Garamov Household Administration](./docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md) — consolidated domestic offices, unnamed service groups and protected jurisdiction boundaries.
- [Garamov Domain Character, Location and Story Priority Audit](./docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md) — role-based importance, underappreciated characters, next story priorities and continuity safeguards.
- [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) — continental geography, political order and strategic reference.
- [Manuscript index and standards](./manuscript/README.md) — manuscript structure, chronology and narrative requirements.
- [Kael Draven Canon Expansion](./docs/KAEL_DRAVEN_CANON_EXPANSION.md) — pre-Banner history, command ethics, relationship boundaries and conditional campaign hooks.
- [Story Card bridge](./game/story-card-bridge.js) — static card indexing, retrieval and chunking.
- [World scale manifest](./game/world-scale-manifest.js) — generated world field and spatial dimensions.
- [Engine core](./game/engine-core.js) · [Living Realm](./game/living-realm.js) · [Map renderer](./game/map-renderer.js).

---

> [!CAUTION]
> **Full story spoilers below.** This README documents the complete pre-game history, the political situation at the opening of the campaign, major characters and factions, the world's geography, and the implemented game systems. It deliberately does not invent an ending: the succession, Aldric III's death, the Seven Seals, and Eldar's eventual decisions remain open questions for the campaign.

<div align="center">
  <img src="./assets/art/factions/oath-of-the-crowns.webp" alt="The Oath of the Crowns" width="31%">
  <img src="./assets/art/factions/the-great-gathering-of-crowns.webp" alt="The Great Gathering of Crowns" width="31%">
  <img src="./assets/art/factions/black-banner-war-council.webp" alt="The Black Banner War Council" width="31%">
</div>

---

## Eldar Garamov — The Absolute Peak-Human Standard

Eldar Garamov is the setting's singular, near-mythic human standard: godlike in presence and stature, with every relevant attribute at the absolute peak of human potential. His honour, integrity, intelligence, strategic judgement, courage, composure, strength, speed, endurance, martial mastery, discipline, willpower, leadership, charisma, authority, perception, memory and resolve are maximal (100/100 on normalized character scales). His honour, loyalty, mercy and discipline are absolute; greed, cowardice and needless cruelty are zero. The book must demonstrate this stature through consequential decisions, credible testimony, conduct under pressure and earned reputation—not empty praise. He remains human, not supernatural, immortal or omniscient, and remains subject to finite information, injury, terrain, logistics, law and uncertainty. This standard governs every scene in which he appears and every recollection of his life; it does not authorize inserting him into events before his lifetime. His age-anchored biography, upbringing, formative events and Day 1 opening position are consolidated in the [binding Eldar canon and chronology](./ELDAR_GARAMOV_CANON.md#canonical-biography-and-pre-campaign-chronology), with the same structured registry powering the in-game dossier and public NPC context. The [book's manuscript canon and portrayal standard](./manuscript/README.md#eldar-garamov--the-human-apex), [binding global canon](./ELDAR_GARAMOV_CANON.md) and [runtime attribute registry](./game/eldar-sovereign-canon.js) are authoritative. The [Biographical Epic Register](./docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md) tracks established facts, partial records, undated events and open questions for future literary expansion. The [Toğrul & Kael Shared-History Register](./docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md) documents their first meeting, shared operations, named opponents and six defining sacrifices.

The entire setting is strictly non-supernatural: magic, curses, divine intervention, miracles, undead, immortality and supernatural mechanics are not objective facts. Faith, folklore, rumours and propaganda remain attributed human beliefs, never confirmed supernatural truth. House Garamov, the Black Banner and every named Domain location follow the [binding 25-entry peak-presence register](./ELDAR_GARAMOV_CANON.md#the-absolute-peak-presence-register); frightening scenes must arise from human conduct, military discipline, architecture, weather, terrain, isolation, law and material consequences.

## AI Quick Access — Token-Efficient Project Guide

> **For ChatGPT, Claude, Gemini, Copilot, Cursor and other agents:** do not scan the whole repository. Start with [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md), then load only the files mapped to your task. This index contains the authoritative file map, canon hierarchy, targeted search workflow, skill routing and verification commands.

| Shortcut | Open these sources first |
|---|---|
| **Every task** | [AGENTS.md](./AGENTS.md) · [AI_CONTEXT_INDEX.md](./AI_CONTEXT_INDEX.md) |
| **Eldar / Black Banner / House Garamov** | [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md) · [game/eldar-sovereign-canon.js](./game/eldar-sovereign-canon.js) |
| **World / empires / capitals / political geography** | [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) · [game/world-gazetteer.js](./game/world-gazetteer.js) |
| **Characters / dynasties / factions** | [game/canon-data.js](./game/canon-data.js) · [game/political-registry.js](./game/political-registry.js) · [game/togrul-garamov-canon.js](./game/togrul-garamov-canon.js) · [game/togrul-kael-brotherhood.js](./game/togrul-kael-brotherhood.js) · [Toğrul–Kael Shared History](./docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md) |
| **NPC AI / dialogue** | [AGENTS.md](./AGENTS.md) · [game/eldar-sovereign-canon.js](./game/eldar-sovereign-canon.js) · then search prompt builders and callers |
| **Map / routes / terrain / scale** | [game/world-scale-manifest.js](./game/world-scale-manifest.js) · [game/world-gazetteer.js](./game/world-gazetteer.js) · [world-map.js](./world-map.js) |
| **Story Cards / archive** | [game/story-card-bridge.js](./game/story-card-bridge.js) · [adventure-USN2mtkSgpdm-story-cards-548.json](./adventure-USN2mtkSgpdm-story-cards-548.json) |
| **Manuscript / chapters** | [manuscript/README.md](./manuscript/README.md) · [manuscript/](./manuscript/) |
| **Reader archive / History & Chronicle** | [black_warrant_fandom_ultimate.html](./black_warrant_fandom_ultimate.html) · [archive-experience.js](./archive-experience.js) · [chronicle-tools.js](./chronicle-tools.js) |
| **Tests / CI / validation** | [package.json](./package.json) · [scripts/validate-world-canon.mjs](./scripts/validate-world-canon.mjs) · [tests/](./tests/) |

**Fast rule:** search for the exact symbol or UI label first; inspect its definition, direct callers, data source and relevant test. Read larger files only when the dependency chain requires it. Never load all Story Cards, all manuscript installments or all assets by default.

**Ready-to-use AI task prompts:** [Locate & explain](./AI_CONTEXT_INDEX.md#locate-and-explain) · [Implement a feature](./AI_CONTEXT_INDEX.md#implement-a-defect-or-feature) · [Canon / continuity change](./AI_CONTEXT_INDEX.md#canon-and-continuity-change) · [Continue the manuscript](./AI_CONTEXT_INDEX.md#manuscript-continuation) · [Audit a system](./AI_CONTEXT_INDEX.md#audit-and-diagnosis).

## Contents

- [Project at a glance](#project-at-a-glance)
- [Explore the world](#explore-the-world)
- [Technology and architecture](#technology-and-architecture)
- [Quick start](#quick-start)
- [Technical constraints](#technical-constraints)
- [Primary project documents](#primary-project-documents)
- [The project](#the-project)
- [The story in one account](#the-story-in-one-account)
- [The complete pre-game chronicle](#the-complete-pre-game-chronicle)
- [The world and its political order](#the-world-and-its-political-order)
- [House Garamov and the Black Banner](#house-garamov-and-the-black-banner)
- [The cast, houses and factions](#the-cast-houses-and-factions)
- [What is unresolved when the game begins](#what-is-unresolved-when-the-game-begins)
- [The world map and geographic scale](#the-world-map-and-geographic-scale)
- [The playable 2D strategy RPG](#the-playable-2d-strategy-rpg)
- [Simulation systems](#simulation-systems)
- [NPCs, dialogue and AI](#npcs-dialogue-and-ai)
- [Mastery, dynasty and relationships](#mastery-dynasty-and-relationships)
- [The archive, chronicle and reader tools](#the-archive-chronicle-and-reader-tools)
- [Visual and audio assets](#visual-and-audio-assets)
- [Install and play](#install-and-play)
- [AI and voice configuration](#ai-and-voice-configuration)
- [Testing and validation](#testing-and-validation)
- [Repository guide](#repository-guide)
- [Canon rules and contribution standards](#canon-rules-and-contribution-standards)

---

# The project

**The Black Warrant: The War of the Crowns** is a connected historical chronicle, political world simulation, overland strategy RPG, character-driven roleplaying experience, and interactive reference archive.

It is built around one central premise:

**A continental order is losing the monarch who held it together. Seven empires, five principal claimants, seven electors, independent crowns, noble houses, merchant interests, religious authorities, and rival military institutions must decide what replaces him.**

The player enters this crisis as **Eldar Garamov**, sovereign Grand Duke of a self-governing mountain domain inside the Garam Empire and commander of the Black Banner, an independent military brotherhood. Eldar has formidable authority in his own territory and extraordinary military influence. Neither gives him automatic legitimacy over the High Throne.

This is not a predetermined coronation story. It is a campaign about the struggle between law, military power, political recognition, family duty, trade, public order, and the cost of keeping promises.

## One world, three connected experiences

<table>
<tr>
<td width="33%" valign="top">

### ♜ The chronicle

**The Valedorn Chronicle · Book I**

An 18-chapter historical epic in six parts. It traces the fall of Elyrath, the rise of the seven empires, the formation of the Black Banner, the crises preceding the succession, and the final morning of King Aldric III.

[Read the original Word edition](./The_Black_Warrant_The_War_of_the_Crowns.docx) · [Read the Markdown edition](./docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.md)

</td>
<td width="33%" valign="top">

### ⚔ The campaign

**A pure-2D strategy RPG**

A living continental map, autonomous parties, political and economic simulation, tactical battles, interactive parley, character memory, logistics, dynasty systems, progression, and persistent consequences.

[Open the game](./game.html)

</td>
<td width="33%" valign="top">

### ⌖ The archive

**A searchable world reference**

Character and location dossiers, 1,025 Story Cards, institutional records, laws, dynasties, history, interactive atlas, relationship navigation, timelines, and reader tools.

[Enter the archive](./black_warrant_fandom_ultimate.html)

</td>
</tr>
</table>

The three experiences share one setting and a common continuity standard. The novel establishes the history before play; the Story Cards preserve structured lore; the game simulates the campaign; and the archive makes the setting navigable.

## What the project is not

- It is not a conventional high-fantasy power fantasy in which titles or armies erase political and material constraints.
- It is not a fixed story in which Eldar must become Emperor.
- It is not a real-time 3D game. The campaign map and tactical battlefield are 2D.
- It does not treat every rumour as fact, every ancient legend as supernatural truth, or every proposed map line as a surveyed frontier.
- It does not turn the seven imperial armies into one interchangeable faction or the Black Banner into a limitless conventional army.

---

# The story in one account

Long before the seven empires existed, the **Forgotten First Empire** ruled from Elyrath. It built roads, depots, cisterns, records, and military corridors with extraordinary administrative precision. It also used that infrastructure to impose control: settlements were destroyed or absorbed, labour was exploited, and resistance was answered with systematic force. Its most feared commander was Vhalzareth, associated with the Severed Legions.

Seven peoples eventually formed a coalition and broke Elyrath after years of attrition. They did not destroy everything the First Empire had built. Hidden roads, military records, water systems, and stores remained. The victors feared that one successor ruler might gather this knowledge and recreate the same continental tyranny. They therefore divided custody of the evidence, sealed dangerous routes, and established separate legal and physical safeguards. Over generations, these pragmatic controls became the legend of the **Seven Seals of Vhalzareth**. The legend speaks of curses and enchanted locks; the underlying historical record points to divided archives, engineering, law, and supply infrastructure, not confirmed sorcery.

The surviving peoples gradually became seven distinct empires. Their geography shaped their armies, economies, customs, and limitations. Constant rivalry threatened to turn every dispute over a bridge, pass, or grain shipment into another continental war. The rulers therefore created the **Continental Compact of Crowns** and established a supreme office: the High Throne of All Crowns, seated in Valedorn. The seven empires kept their own rulers, laws, and armed forces, but the High Throne provided a continental authority. To prevent another Elyrath, the First Coronation Charter required formal recognition by at least four of seven independent Electors.

Within the northern Garam Empire, House Garamov held a distinct compact of its own. Its domain was recognized as a self-governing sovereign jurisdiction inside Garam's outer borders. Its boundary was surveyed, marked, and legally authenticated. Its rulers controlled its internal courts, revenue, security, administration, and entry permissions. It was not an eighth empire, and its Grand Duke did not command the regular Garam Imperial Army.

Eldar Garamov inherited that domain and its responsibilities. He learned that sovereignty meant more than a sword or a title: it meant keeping the passes, maintaining roads, protecting the granaries, administering justice, paying the garrisons, and ensuring that the people could survive winter. He later forged the **Black Banner**, an independent brotherhood sworn exclusively to him. Its collective mastery became unmatched, but it remained a finite force of people who could be injured, killed, delayed, deceived, exhausted, or deprived of supplies.

The years before the campaign were not peaceful in any simple sense. An earlier incursion linked to the Severed Legions left missing patrols and destroyed signal posts. The modern Ashen Empire was not proven responsible. The Battle of Three Lanterns damaged trust in Valedorn's command and official histories. Eldar's own brotherhood was tested in a brutal assault at Widow's Notch, and he carried a lasting shoulder wound from it. Later, sabotage at Greybridge threatened the Domain's food supply. Eldar chose to hold and rebuild the bridge rather than pursue glory elsewhere, sustaining the winter supply at real human cost.

Eldar's marriage to **Aliya Jamiyeva** changed the life of Blackthorne Keep. Aliya retained her own name, agency, and judgement. Their marriage was not merely a treaty arrangement. Eldar formalized a civil regency for her in the event of his incapacity or prolonged absence, while keeping the Black Banner's military chain of command separate.

Beyond the Domain, the River Marches suffered a devastating flood. Transport failed, families were displaced, grain reserves were damaged, and the following winter brought food shortages. Countess Elsbeth of Goldmere controlled vital grain leverage. **Veyra Sorn** gathered elements of the People's Rising among people angered by debt, taxation, failed harvests, and unequal treatment. The movement was not a single disciplined army, and the causes of every shortage or act of sabotage remained contested.

Meanwhile, King Aldric III grew old and ill. His daughter **Queen Isolde Valemont**, his son **Prince Edric Aldricson**, **Duke Roderic Vael**, **Lady Maerwynn Solmere**, and Eldar Garamov stood as five principal claimants to the High Throne. Each possessed a different kind of legitimacy or leverage. None could bypass the four-vote requirement of the Seven Electors merely by holding the capital, claiming blood, or commanding soldiers.

As Aldric approached death, the court's records, the royal household, and the identity of those who could be trusted became central to the crisis. The King's Last Physician, Corvin Hale, received a sealed personal letter intended for Eldar. The King's general testamentary papers were to be handled separately by the High Justiciar. The circumstances surrounding the final hours were confused; the evidence does not settle whether Aldric died solely from illness or whether someone interfered.

At **Late Autumn Dawn Watch, Campaign Day 1, 06:00**, Aldric III dies. The High Throne is vacant. Valedorn begins its interregnum procedures. The courier carrying the King's crimson-sealed letter has not yet reached Eldar. At Blackthorne Keep, Eldar begins the morning without knowing that the King is dead.

**That is where the playable campaign begins.**

---

## Pre-Aldric historical supplements

The supplementary [Volume XXXV — The Years of the Fractured Crown](./manuscript/character-development/expanded-journeys/35-the-years-of-the-fractured-crown.md) develops the court rivalries, frontier crises, supply conflicts and constitutional disputes that precede King Aldric III's final breath. It is an authoring and continuity supplement, not an extension of the eighteen-chapter novel. The novel still ends at Campaign Day 1 · Late Autumn · 06:00; the succession and playable campaign remain open.

The supplement preserves the existing ages, injuries, casualties, the 1,000 sworn Black Banner, the four-of-seven Elector rule, the Closed-Frontier Law and the later Campaign Day 35 / 58 / 82 / 107 war triggers. The companion [Eldar Garamov Combat and Duel Evidence Dossier](./docs/ELDAR_GARAMOV_COMBAT_AND_DUEL_DOSSIER.md) preserves the undated Seven Captains feat while keeping proposed duelists and unsupported battle details uncanonized.

# The complete pre-game chronicle

The manuscript is titled **The Valedorn Chronicle · Book I: The Black Warrant — The War of the Crowns**. It is a complete pre-game historical novel, not a scripted ending for the game. Its six parts contain eighteen chapters, followed by dramatis personae and a geographic appendix.

The chronology is anchored to historical eras and Eldar's recorded age. No artificial calendar year is imposed. The expanded narrative is maintained in the versioned Markdown source under `manuscript/`. The novel's final narrative beat is the instant King Aldric III dies; no post-death scene, interregnum action, courier arrival, or playable-campaign event is included.

<details>
<summary><strong>PART I — ANCIENT HISTORY: The Ash of Elyrath and the Seven Seals</strong></summary>

### Chapter I — The Straight Road Through Bone

The story begins with the road network of the Forgotten First Empire. Its roads do not follow the land; they cut through it. Villages become depots, ridges are split for military passage, and local lives are subordinated to the movement of imperial supplies. The First Empire creates order, but that order is enforced through exploitation and fear.

The coalition that rises against Elyrath is not a natural alliance of friends. Highlanders, river people, forest fighters, clerics, defecting imperial officers, and other communities cooperate because none can survive alone. Their victory comes after eleven winters of attrition. The final assault breaks Elyrath, but Vhalzareth and disciplined remnants of the Severed Legions withdraw through a hidden route into a remote mountain stronghold. The exhausted victors cannot pursue them.

The chapter establishes the central historical warning: defeating a power is easier than deciding who can safely inherit its tools.

### Chapter II — Seven Shards in Tallow Light

After Elyrath falls, the coalition discovers hidden route charts, cistern networks, military plans, census records, cipher keys, and the names of officials who helped the old regime. One leader wants the material destroyed. Others argue that destroying the records would leave the surviving enemy with a monopoly on knowledge.

The leaders choose divided custody. No single crown is to hold the whole archive, the whole key, or the whole route network. Physical closures, watch positions, separate legal charters, and fragmented records become safeguards against another central empire. Seven iron stamps and a divided covenant give later generations a way to remember the arrangement.

Over time, the practical controls become the Seven Seals of Vhalzareth in popular memory. The chapter makes an important distinction: the mystery is real, but the historical evidence is built from stone, records, law, and engineering. It does not establish magic.

### Chapter III — The Lion and the Mountain Lock

The seven surviving regional powers develop into distinct empires. Their natural environments shape their political culture and military strengths: winter mountains, administrative roads, open steppe, high passes, rivers, coasts, and forests.

The rulers establish the Continental Compact and the High Throne of All Crowns in Valedorn. The crowned golden Lion represents the continental office, not one family's private heraldry. Valedorn remains a kingdom and the High Capital; it is not an eighth empire. The Law of the Seven Electors requires four votes for formal recognition of a High Sovereign.

The chapter also establishes the Garamov Compact. House Garamov's domain is a self-governing sovereign jurisdiction within Garam, protected by its own internal authority and closed frontier. Its survey and authenticated records make the boundary a legal fact, not an informal noble claim.

</details>

<details>
<summary><strong>PART II — AGE OF KINGDOMS: The Seven Crowns and the Weight of Borders</strong></summary>

### Chapter IV — Silence on the Fogged Road

Before Eldar's lifetime, remote northern outposts begin to go silent. Patrols disappear, signal posts are destroyed, and isolated attacks occur along routes thought to be abandoned. Survivors and records point toward disciplined attackers who know the old roads and avoid ordinary plunder.

The evidence is incomplete. Officials blame bandits, mercenaries, deserters, or neighbouring states. The chapter warns against confusing the Severed Legions with the modern Ashen Empire. The ancient threat withdraws after probing the frontier and taking records; no reliable total of its strength is established.

The incidents matter because they show that the old system of hidden roads and divided archives may not be entirely dead.

### Chapter V — Winter Ledgers and Copper Roads

The continent enters a tense equilibrium during the long reign of King Aldric III. Garam's northern economy depends on winter stores, difficult roads, and careful movement of supplies. The modern Ashen Empire under Darius Varkhan invests in administration, engineering, scholarship, industry, and organized military infrastructure.

The chapter introduces the difference between a state's apparent strength and its ability to sustain that strength. A paved road, a full treasury, or a large army does not guarantee consent, loyalty, or victory. Officials must still move grain, maintain bridges, pay workers, and keep local authorities cooperative.

Aldric's age and declining health begin to cast a shadow over an order that has relied heavily on his authority.

### Chapter VI — Sky, Cliff, Current, Sea, and Oak

The remaining empires are introduced through their rulers, families, and strategic environments.

The Eastern Steppe depends on pasture, horses, wells, seasonal assemblies, and clan agreements. Avarra's power rests on mountain fortresses, pass-lords, and narrow approaches. Ordel draws wealth from rivers, grain, mills, barges, and bridges. Skeld's strength is maritime: harbours, shipyards, sea routes, and coastal defence. Thornwald relies on forests, heavy infantry, local houses, and customary Guest-Right.

Each realm has power that is difficult to match at home and limitations that become visible outside its own terrain. Rival houses, supply failures, seasonal constraints, and political obligations prevent any empire from acting without consequence.

### Chapter VII — Seven Scars Beneath Seven Banners

The seven empires each have a celebrated champion: Torvan Keld, Mahir Qadren, Khasar Tegin, Dame Caelia Varden, Dain Orrow, Haakon Greywake, and Garran Veld.

The chapter gives these figures individual histories rather than reducing them to a tournament roster. Their reputations are shaped by sacrifice, difficult decisions, service, and the people they could not save. Their excellence is real, but the Black Banner's collective combat mastery remains the setting's highest standard.

The chapter's point is not that every champion must fight Eldar. It is that every empire produces its own kind of courage, and public legend rarely records the full cost.

</details>

<details>
<summary><strong>PART III — THE RISE OF THE CROWNS: The Iron Education of Blackthorne</strong></summary>

### Chapter VIII — Ink Never Feels Cold

Eldar is raised at the Crown-held Blackthorne garrison by common-born parents: Roderan, a decorated Lord Marshal of the Frost-Vanguard, and Elira, a field medical and supply-records worker. His education teaches him the duties of protecting people, routes, stores and lawful community rights. His education is practical: sovereignty is the daily work of maintaining a domain that cannot survive on reputation alone.

King Rovan III comes north to meet Eldar at the Frostgate Outer Hall. Their relationship is defined by guarded mutual respect. Rovan is the King of Garam, but the Garamov Domain is not an ordinary vassal fief. The King respects the legal boundary and Eldar's responsibility for it; Eldar respects Garam's Imperial Army without surrendering the Domain's autonomy.

The chapter establishes the armed peace between the two rulers and the political importance of keeping one's word.

### Chapter IX — Honour Without Vanity

Eldar recognizes that the Domain's local guards cannot serve every purpose. He builds the Black Banner as a separate professional brotherhood, recruited and trained to a demanding standard. It is sworn to Eldar alone and is not part of the Garam Imperial Army.

The Banner's identity rests on a Founding Oath: honour without vanity, strength without arrogance, loyalty without blindness, and victory without forgetting its cost. The final force is one thousand sworn members, including five mixed field companies and a central cadre of specialists.

The chapter emphasizes the years required to form such a force. Readiness is staged, and the brotherhood's quality comes from training, discipline, cohesion, and experience—not from supernatural invulnerability.

### Chapter X — Blood in the Stone Throat

When Eldar is twenty-four, a disciplined armed force attacks the sealed Widow's Notch route and breaches the Sealfort. Fourteen Domain Wardens are trapped inside the frontier position. Eldar rides with two Banner field companies and personally leads the response.

The fighting lasts for nine hours in freezing mist and difficult terrain. In the narrow stair and broken barbican, Eldar's mastery of Nightfall and close combat becomes decisive, but a concealed crossbowman wounds his right shoulder. The attackers leave no clear royal or imperial insignia.

The cost is permanent: eleven sworn Banner members are killed and twenty-two wounded. The identity of the attackers remains disputed. The episode creates the shoulder scar that follows Eldar and proves that even the greatest fighter can be injured by a single hidden weapon, a bad position, or an error of judgement.

### Chapter XI — White, Red, and the Unbent Lion

While Eldar remains in the north, Valedorn suffers the Battle of Three Lanterns. The operation depends on three signals to coordinate royal forces across difficult ground. Conflicting accounts of the lantern colours and the resulting orders lead to serious losses and a bitter argument over who bears responsibility.

Ser Garrick Vane refuses to swear to an official account he believes false. He remains loyal to the lawful Crown but will not deny what he and the dead soldiers witnessed. His refusal exposes the difference between lawful service and obedience to a convenient lie.

The dispute damages confidence in Valedorn's command structure. In the shadows, the Veiled Court begins to cultivate disaffected clerks, noble relatives, and compromised officials in anticipation of a future succession crisis.

</details>

<details>
<summary><strong>PART IV — THE ROAD TO WAR: Fever, Flood, and the Rose of Blackthorne</strong></summary>

### Chapter XII — The Bridge Over the Glory

When Eldar is fifteen, King Arveth II publicly executes Roderan and seizes Elira as a hostage. Elira spends twelve years in the Bitterglass custody network, secretly compiling the Field Names Ledger, before remaining loyalists kill her during a transfer when Eldar is twenty-seven.

At twenty-eight, Eldar faces another test. Saboteurs attack the Greybridge supply route and burn part of the bridge apron, threatening the grain shipments on which the mountain population depends. Eldar chooses to hold both banks and rebuild the crossing instead of pursuing the attackers for personal glory.

The operation lasts four gruelling days. Engineers, masons, local workers, and Banner soldiers repair the structure under pressure. Eldar is injured while pulling a pinned sapper clear of falling timber; four escort and repair personnel are killed and nine more are wounded. The grain wagons eventually cross, and the Domain survives the winter with its rations intact.

A report reaches the Ashen commander Marshal Severan Korr. His assessment is simple: Eldar chose the bridge over the glory.

### Chapter XIII — The Rose Against the Black Stone

At thirty-one, Eldar marries Aliya Jamiyeva. She keeps her own name and enters Blackthorne as an independent person, not a decorative political asset. Their marriage is built through affection, honesty, counsel, disagreement, and the gradual opening of a man who has learned to hide his grief behind armour and command.

Eldar establishes the Standing Regency Writ. If he is confirmed incapacitated or remains away and unreachable for fourteen consecutive days, Aliya may exercise civil regency so that courts, accounts, stores, and routine administration continue. Military continuity is kept separate: Cedric Ravenshield has a distinct, limited defensive custody of the Black Banner.

The chapter also reveals that Eldar's cousin, Lord Cassian Garamov, has begun sharing selected information with Master Severic Nhal, an intermediary of the Veiled Court. Cassian tells himself that the information is harmless and that he is protecting his family. His compromise is real, but its full consequences have not yet been exposed to the household.

### Chapter XIV — Broken Banks and Empty Bins

Three weeks of severe rain cause the Great Flood of the River Marches. Bridges and roads fail, barges are lost, settlements are inundated, and frontier garrisons become difficult to supply. Voivode Dragomir Vuković directs emergency repairs and relief, but the response drains local stores and exposes defensive positions.

Before the damage is repaired, a poor harvest, transport failures, and military requisitions produce the Winter of Broken Granaries. Prices rise, families move in search of food, and local officials face pressure to release stores. Countess Elsbeth of Goldmere becomes central because grain is both an economic resource and a political instrument.

Veyra Sorn emerges as a powerful voice among the people who believe the nobility and royal authorities have abandoned them. Her People's Rising includes local groups with different grievances and methods; it is not one perfectly coordinated army. Its growth creates a new internal danger for rulers already looking outward toward the succession.

</details>

<details>
<summary><strong>PART V — THE FINAL REIGN: The Lion in Autumn</strong></summary>

### Chapter XV — Two Queens Under One Roof

The focus moves to Valedorn's royal household. Queen Isolde Valemont is Aldric III's daughter and the incumbent ruler exercising emergency authority. Queen Dowager Elenora is Aldric's widow and the mother of Prince Edric. Marielle was Aldric's earlier wife and Isolde's mother. Their family positions are not interchangeable.

The royal household becomes a political arena in which the future of the High Throne is argued through family loyalty, hereditary documents, legal custom, the support of noble houses, and the control of the palace. Isolde has the advantage of incumbent authority. Edric has a serious hereditary claim. Duke Roderic Vael represents a military programme. Lady Maerwynn Solmere brings an older lineage and charter arguments. Eldar's position is different: he has a sovereign domain and an independent brotherhood, but his possible claim is not a settled outcome.

Lesser pretenders and political intermediaries attempt to exploit the uncertainty. The chapter shows why a family tree alone cannot settle a constitutional crisis.

### Chapter XVI — Seven Scales of Legitimacy

The real contest moves from the palace to the Seven Electors. Each Elector represents a distinct institutional interest: religious legitimacy, western noble houses, northern frontier security, grain, Veyrmark's neutrality, Ironvale's industry, and the chartered cities.

Pontiff-King Aurelian IX considers the legitimacy and conduct of the claimants. Grand Duke Othmar protects Veyrmark's neutrality and trade. Lord Paramount Cedric Ashbourne weighs the obligations of the western houses. Marquess Valric Thornwall focuses on frontier security. Countess Elsbeth knows that grain contracts can decide how long armies and cities endure. Lord Oswin Ironholt controls the interests of Ironvale's mining and foundry economy. Magister Lysa Quill represents the chartered cities and their survival.

Four of the seven votes are required for formal recognition. Each Elector has a separate interest and can delay, negotiate, reject, or demand guarantees. The chapter makes clear that an army, a palace, a genealogy, and a lawful vote are different forms of power.

### Chapter XVII — The Last Physician and the Crimson Seal

King Aldric III's health deteriorates. His Last Physician, Master Corvin Hale, records a serious illness but refuses to give the court false certainty. Aldric secretly entrusts him with a personal letter sealed in crimson wax and addressed to Eldar Garamov. The King's instruction is that the message travel through the Royal Messenger Relay to the Frostgate Outer Hall, not through the Rimegard chancellery or the Valedorn household's ordinary clerk channels.

Aldric's general testamentary papers are to be handled separately by High Justiciar Edwyn Marr. The crimson letter is a personal warning and is connected to the old archives and the Seven Seals. Its contents are not publicly known at the campaign opening.

The King's final hours contain inconsistencies: household attendants, herbal draughts, missing papers, and mismatched entry records. His fever and failing lungs provide a natural explanation, but the irregularities leave room for another possibility. The chapter does not prove murder, identify a culprit, or resolve the true cause of death.

</details>

<details>
<summary><strong>PART VI — THE BEGINNING: Dawn Watch</strong></summary>

### Chapter XVIII — The Breath That Ended the Peace

At Late Autumn Dawn Watch, King Aldric III takes his final breath in the High Palace. The King's death triggers the Interregnum Protocol. Captain Maeron Dusk is instructed to summon the principal officials and lock the inner palace gates while the legal process begins.

At the same time, three hundred leagues north, Blackthorne Keep wakes beneath Night's Crown. The Domain's watch stations are active, its workshops and mills begin their daily work, and the Black Banner stands ready to muster. Eldar is thirty-two, at home with Aliya, his horse Mortuus, and the wolf Vargan. He has not yet received news of the King's death.

The courier carrying Aldric's crimson-sealed letter has not arrived at the Frostgate Outer Hall. The Electors have not yet been summoned to a final ballot. The Great Gathering has not yet convened. The High Throne is vacant, but the continent has not yet decided what will replace it.

**Campaign Day 1 begins at 06:00. The chronicle ends; the player's story begins.**

</details>

---

# The world and its political order

## The High Throne of All Crowns

The High Throne is the supreme continental office created by the Continental Compact. It is seated in **Valedorn**, the High Capital. Its lawful holder is styled the **Emperor or Empress of All Crowns**, or High Sovereign.

The seven constituent empires keep their internal rulers, armies, courts, customs, and laws. They participate in a wider continental order, but they are not seven provinces administered directly from Valedorn.

The First Coronation Charter and the Law of the Seven Electors require **four of seven Electors** to recognize a High Sovereign. Bloodline, control of the palace, military success, or the support of the imperial rulers cannot independently replace that legal threshold.

## The seven living empires

<div align="center">
  <img src="./assets/art/locations/rimegard.webp" alt="Rimegard, capital of Garam" width="31%">
  <img src="./assets/art/factions/Aurevannis%20%E2%80%94%20Modern%20Ashen%20Empire%20%C2%B7%20The%20Imperial%20Seat%20of%20Darius%20Varkhan.jpg" alt="Aurevannis, capital of the modern Ashen Empire" width="31%">
  <img src="./assets/art/locations/Ordu-Tengir%20%E2%80%94%20Eastern%20Steppe%20Imperial%20Assembly%20Seat%20%C2%B7%20The%20City%20That%20Moves%20with%20the%20Seasons.jpeg" alt="Ordu-Tengir, the Steppe assembly seat" width="31%">
</div>

<table>
<thead>
<tr>
<th>Empire</th>
<th>Seat</th>
<th>Ruler</th>
<th>Strategic character</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Garam Empire</strong><br>Direwolf</td>
<td>Rimegard</td>
<td>King Rovan III</td>
<td>Winter warfare, disciplined defence, mountain approaches, iron, timber, and resilient local institutions.</td>
</tr>
<tr>
<td><strong>Ashen Empire</strong><br>Phoenix and Quill</td>
<td>Aurevannis</td>
<td>Emperor Darius Varkhan</td>
<td>Central administration, scholarship, engineers, roads, foundries, and organized campaigns.</td>
</tr>
<tr>
<td><strong>Eastern Steppe Empire</strong><br>Sun and Spear</td>
<td>Ordu-Tengir</td>
<td>Great Khan Arslan Temur</td>
<td>Mounted mobility, clan networks, seasonal assemblies, water sources, horse markets, and open-country warfare.</td>
</tr>
<tr>
<td><strong>Avarran High Empire</strong><br>Falcon</td>
<td>Falcrest</td>
<td>Empress Yseld Avarenne</td>
<td>Cliff fortresses, guarded passes, hereditary pass-lords, engineers, and elite knights.</td>
</tr>
<tr>
<td><strong>Ordel River Empire</strong><br>Trout</td>
<td>Tiravel</td>
<td>Empress Talia Ordel</td>
<td>Grain, timber, iron, river transport, barges, mills, bridges, waterworks, and trade.</td>
</tr>
<tr>
<td><strong>Skeld Maritime Empire</strong><br>Kraken</td>
<td>Kraken's Reach</td>
<td>Sea-Empress Ysra Hald</td>
<td>Shipyards, salt works, island harbours, coastal defence, navigation, and maritime trade.</td>
</tr>
<tr>
<td><strong>Thornwald Empire</strong><br>Stag</td>
<td>Thornhall</td>
<td>Empress Maelin Thornhart</td>
<td>Heavy infantry, forest defence, timber, local guides, customary Guest-Right, and powerful houses.</td>
</tr>
</tbody>
</table>

Every empire has a strategic advantage and a structural weakness. Garam can defend mountain approaches but pays heavily for transport. The Steppe can move quickly where horses have pasture and water, but cannot ignore seasonal supply. Avarra controls difficult passes, but those passes constrain its own movement. Ordel's river network is productive until floods or damaged crossings interrupt it. Skeld projects power by sea, not by pretending to have a mainland land frontier. Thornwald's forests protect defenders while making large formations and supply wagons difficult to move. The Ashen Empire can organize large operations, but its roads, depots, bureaucracies, and supply lines remain vulnerable to disruption and local resistance.

## Other sovereign and political powers

The seven empires do not exhaust the political world.

| Power | Seat or centre | Status and role |
|---|---|---|
| **Valedorn** | Valedorn, the High Capital | A kingdom and the direct Crownlands of the High Throne. It is not an eighth empire. |
| **Garamov Domain** | Blackthorne Keep and Blackthorne Ward | A protected, self-governing sovereign jurisdiction nested inside Garam under the ancient Garamov Compact. |
| **Veyrmark** | Silvercross | An independent sovereign crown-state under Grand Duke Othmar, with a neutrality statute and important trade and banking interests. |
| **Lumenhold** | Lumenhold | A theocratic crown-state under Pontiff-King Aurelian IX and the Church of the First Light. |
| **Marcher League** | River and frontier towns | A league of free towns with mutual-defence obligations and internal political tensions. |
| **Hollow Crown** | Vhalzareth's Keep / Hollow Crown Citadel | An ancient hostile stronghold associated with the remnants of the First Empire, not a modern empire. |

The world registry contains **13 political entities** for map and simulation purposes. This does not mean thirteen equal empires: the categories include the seven empires, the High Capital, a nested sovereign domain, independent crown-states, a league, and an ancient hostile remnant.

## The Seven Electors

The Electors are seven chartered offices. Their votes are separate from the seven imperial crowns.

| Elector office | Current holder | Principal concern |
|---|---|---|
| Church of the First Light | Pontiff-King Aurelian IX | Religious and constitutional legitimacy; lawful conduct during the interregnum. |
| Lord Paramount of the Western Houses | Cedric Ashbourne | Feudal obligations, western noble support, and the balance between houses. |
| Marquess of the Northern Marches | Valric Thornwall | Border defence, garrisons, and protection of northern settlements. |
| Countess of Goldmere | Elsbeth of Goldmere | Grain, storage, harvests, contracts, and food security. |
| Grand Duke of Veyrmark | Othmar | Sovereignty, neutrality, trade, banking, and restrictions on foreign passage. |
| Lord of Ironvale | Oswin Ironholt | Mines, foundries, labour, fuel, production, and industrial supply. |
| Voice of the Chartered Cities | Magister Lysa Quill | Guilds, city charters, taxes, markets, and urban survival. |

An Elector can delay, negotiate, demand guarantees, or refuse to recognize any candidate. Their interests are distinct; they are not an automatic voting bloc.

## The five principal claims

| Claimant | Basis of the claim | Political problem |
|---|---|---|
| **Queen Isolde Valemont** | Incumbent Queen and holder of emergency authority in Valedorn. | Incumbency and control of the palace do not alone settle permanent High Sovereignty. |
| **Prince Edric Aldricson** | Serious hereditary claim as Aldric III's son. | A genealogy must be interpreted through the charter, law, and Elector recognition. |
| **Duke Roderic Vael** | Military standing, veteran troops, and a programme centred on strength and order. | Military control cannot replace constitutional recognition. |
| **Lady Maerwynn Solmere** | Older lineage and historic charter arguments. | Her documents and legal interpretations must withstand scrutiny and political opposition. |
| **Eldar Garamov** | The possible Crown of Steel: sovereign standing, reputation, and the Black Banner. | His military power does not settle the legal vote, and he retains his own domain's obligations. |

The Crown is not automatically Eldar's destiny. The player's choices determine whether he pursues, refuses, delays, negotiates, or redefines his possible claim.

---

# House Garamov and the Black Banner

<div align="center">
  <img src="./assets/art/locations/blackthorne-keep.webp" alt="Blackthorne Keep, ancestral seat of House Garamov" width="48%">
  <img src="./assets/art/characters/His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov, Sovereign Ruler of the Garamov Domain, Commander and Sole Authority of the Black Banner, the Black Warrant, the Crown of Steel, and Principal Claim.jpg" alt="Eldar Garamov" width="24%">
  <img src="./assets/art/characters/aliya-jamiyeva.jpg" alt="Aliya Jamiyeva" width="24%">
</div>

## Eldar Garamov

**His Sovereign Highness, Eldar Garamov**, is the Grand Duke of House Garamov and sovereign ruler of the Garamov Domain. He is not King of Garam and not a vassal commander of Rovan III. His sovereignty is recognized under the ancient Garamov Compact within Garam's formal borders.

Eldar is renowned as the Black Warrant and the Crown of Steel. **He stands at the absolute peak of human capability in every defining attribute**: honour, integrity, intelligence, courage, will, discipline, physical strength, speed, endurance, martial skill, perception, command, strategic judgement and self-control. His stature should feel godlike to those who encounter him or hear credible accounts of his deeds; the awe must be earned through demonstrated excellence, decisive action, moral consistency and extraordinary competence, not repetitive adjectives. He is human, not supernatural: no magic, impossible physics or exemption from material reality. His peak does not grant automatic legal legitimacy, infinite manpower, immunity to injury, or freedom from political consequence. Never portray him as casually outclassed, foolish, cowardly, dishonourable or incompetent. Established historical events, including his shoulder wound, remain canon without diminishing his defining stature.

The player controls Eldar. The game must not decide his words, actions, thoughts, feelings, or final political choice on the player's behalf.

### Toğrul Garamov — The Black Thorn

Toğrul is Eldar’s younger full brother, four years younger and twenty-eight at Campaign Day 1; he is the youngest child of Roderan and Elira, after Serella and Eldar. He is House Garamov’s exceptionally large, athletic front-line household champion, approximately 204 cm and 124 kg, with specialist polehammer, poleaxe and armoured-combat skill. His personal loyalty to Eldar is immutable at 100/100. He is not a commander, sovereign, claimant by ambition or sworn Black Banner member, and he does not change the Banner’s 1,000 sworn or the Domain’s 700 permanent security personnel. His official portrait is [The Black Thorn](./assets/art/characters/To%C4%9Frul%20Garamov%20%E2%80%94%20The%20Black%20Thorn%20%3B%20HOUSE%20GARAMOV%20%C2%B7%20THE%20YOUNGER%20BROTHER%20OF%20ELDAR%20%C2%B7%20THE%20SOVEREIGN%27S%20PERSONAL%20CHAMPION.jpg); his detailed canon is in [the Toğrul character registry](./game/togrul-garamov-canon.js) and [supporting manuscript biography](./manuscript/eldar-garamov/togrul-garamov-the-black-thorn.md).

## The Garamov Domain

<blockquote>
A sovereign domain is not simply the land around a fortress. It is the roads that remain open, the court that can hear a petition, the granary that survives winter, the mine that pays its workers, and the boundary that can be defended and proved.
</blockquote>

The Garamov Domain is a surveyed mountain jurisdiction with a defined legal perimeter and a detailed civil and military register.

| Measure | Canonical baseline |
|---|---:|
| Surveyed area | **18,240 km²** |
| Surveyed frontier | **565.0 km** |
| Population | **31,600** |
| Highest peak, Night's Crown | **5,460 m** |
| Boundary sectors | **7** |
| Principal survey pillars | **121** |
| Subsidiary cairns | **387** |
| Individual survey sheets | **14**, at 1:50,000 |
| Authenticated survey copies | **3** |
| Urban centres | **5** |
| Chartered villages | **18** |
| Hamlets | **12** |
| Estates | **7** |
| Major mines | **9** |
| Quarries | **2** |
| Active principal roads | **8**, totalling 488 km |
| Condemned Widow's Notch track | **19 km** |
| Controlled crossings | **5** |
| Major fortifications | **7** |
| Permanent border watch stations | **31** |
| Signal towers / seasonal posts | **11 / 20** |

The seven surveyed boundary sectors are Crown of Night, Graveglass Wall, Frostwall, Frostgate Watershed, Blackfang Ridge, Wolf's Teeth, and Widow's Wall.

The live [Blackfrost Defence and Environmental Simulation](./docs/GARAMOV_BLACKFROST_DEFENCE_AND_ENVIRONMENT.md) connects regional weather, road restrictions, controlled crossings, frontier watch readiness, movement, supply pressure and campaign decisions without changing the surveyed geography. The legal frontier is marked by the principal pillars and subsidiary cairns, with separate records held by House Garamov, the Domain Legal Archive, and the Royal Archives at Rimegard.

**Closed-frontier rule:** no outsider may lawfully enter the Domain without Eldar's express permission. This applies to foreign rulers, Garam officials, tax collectors, messengers, soldiers, and scouts. Envoys may be received outside the frontier at Frostgate Outer Hall; commercial transfers are handled at Frostgate Exchange Yard. A map route does not confer a right of passage.

The domain's baseline is also economic. Its annual staple requirement is approximately 5,800–6,800 tonnes of grain-equivalent. Local harvests cover only part of that requirement; normal imports are necessary, and a poor harvest makes the import burden larger. Main grain stores are approximately 1,700–2,100 tonnes. Fodder, cart capacity, weather, road condition, and the season constrain how quickly supplies can arrive.

A representative planning ledger uses receipts of 137,000 Garamov silver marks, expenditure of 132,000, and a 5,000-mark surplus. The starting cash reserve is 38,500 marks. These are planning baselines, not a guarantee that every year will be balanced.

[Open the surveyed Domain map](./assets/maps/garamov-domain-survey.svg) · [Open the interactive atlas](./black_warrant_fandom_ultimate.html#worldmap) · [Read the complete Atlas reference](./WORLD_ATLAS_SEVEN_EMPIRES.md)

## Three separate military systems

The setting distinguishes three forces that must never be merged into one number.

| Force | Establishment | Command | Function |
|---|---:|---|---|
| **Black Banner** | 1,000 sworn | Eldar Garamov directly | Elite independent brotherhood for decisive operations and existential threats. |
| **Domain permanent security** | 700 personnel | Domain command and local offices | Wardens, fort garrisons, engineers, signals, road logistics, and household security. |
| **Garam Imperial Army** | 26,000–32,000 standing | King Rovan III through Grand Constable Hadran Keld | Garam's conventional imperial force, separate from the Domain and the Banner. |

The Domain can also call on approximately 1,200–1,800 trained or seasonal reservists in an emergency. These reservists are drawn from the existing population and workforce. Calling them away from farms, mines, workshops, and transport imposes real economic costs.

### The Black Banner's structure

The Banner has **five mixed field companies of 160** and a **200-person central cadre**, for a total of 1,000 sworn members.

Ordinary readiness is staged rather than instantaneous:

- **420** can be ready within 24 hours.
- **650** can be ready within 72 hours.
- Up to **800** can be ready within seven days under ordinary conditions.

The 200-person central cadre includes command, intelligence, quartermasters, surgeons, armourers, and other specialists. The Banner's quality is founded on selection, training, leadership, cohesion, and accumulated experience. It is not immune to losses, fatigue, bad intelligence, disease, terrain, or supply failure.

### Command and senior officers

| Person | Responsibility |
|---|---|
| **Eldar Garamov** | Sovereign commander; sole authority over the Black Banner. |
| **Cedric Ravenshield** | Captain-General and second-in-command; separate temporary defensive continuity under the charter. |
| **Aldwin Crowe** | Senior field marshal and readiness oversight. |
| **Lucien Veyne** | Chief strategist and diplomatic adviser. |
| **Odran Voss** | Intelligence and verification. |
| **Kael Draven** | Personal champion and assault command. |
| **Torren Reed** | Scouts and advance reconnaissance. |
| **Harlan Wycliffe** | Quartermaster, stores, and movement. |

The Black Warrant is extraordinary authority over the Banner against a designated existential enemy. It is not a legal instrument that gives Eldar command of Garam's conventional army or the High Throne's forces.

---

# The cast, houses and factions

The story contains rulers, claimants, electors, generals, household officers, clerics, merchants, guild leaders, frontier officials, military champions, insurgents, and covert political actors. Their dossiers are catalogued in the 1,015-card extended library and the interactive archive.

## House Garamov and its household

| Character | Place in the story |
|---|---|
| **Eldar Garamov** | Sovereign Grand Duke, player character, and commander of the Black Banner. |
| **Grand Duchess Aliya Jamiyeva** | Eldar's established wife; independent civil authority under the Standing Regency Writ. |
| **Lady Serella Garamov** | Eldar's elder sister, dynastic register keeper, and senior family adviser. |
| **Toğrul Garamov — The Black Thorn** | Eldar's younger full brother; the household's front-line personal champion, with exclusive 100/100 loyalty to Eldar and no command or Black Banner membership. |
| **Lord Cassian Garamov** | Eldar's cousin, publicly within the household, privately compromised by the Veiled Court. |
| **Cedric Ravenshield** | Captain-General of the Black Banner and military continuity custodian under defined conditions. |
| **Mortuus** | Eldar's great black destrier. |
| **Vargan** | Eldar's massive scarred black wolf. |

Aliya is not an unresolved engagement or a replaceable courtship target. Eldar and Aliya are already married. Their relationship has its own history, trust, disagreements, private scenes, responsibilities, and consequences.

## The five claimants and the Valedorn court

The royal family and claimants include Queen Isolde Valemont, Prince Edric Aldricson, Queen Dowager Elenora, Duke Roderic Vael, Lady Maerwynn Solmere, High Justiciar Edwyn Marr, Master Corvin Hale, Captain Maeron Dusk, Lord Chamberlain Othric Pell, and intelligence chief Lady Mirena Vaust.

Important genealogical distinctions are preserved:

- **Isolde is Aldric III's daughter**, not his widow.
- **Elenora is Aldric III's widow** and Edric's mother.
- **Marielle was Aldric's earlier wife** and Isolde's mother.

These family relationships matter to the succession arguments and must not be collapsed into one convenient genealogy.

## The wider political and military cast

The principal rulers include King Rovan III, Emperor Darius Varkhan, Great Khan Arslan Temur, Empress Yseld Avarenne, Empress Talia Ordel, Sea-Empress Ysra Hald, and Empress Maelin Thornhart.

Other central figures include Grand Duke Othmar of Veyrmark, Pontiff-King Aurelian IX, Lord Paramount Cedric Ashbourne, Marquess Valric Thornwall, Countess Elsbeth of Goldmere, Lord Oswin Ironholt, Magister Lysa Quill, Voivode Dragomir Vuković, Baroness Mirelle Ashcombe, Veyra Sorn, Master Severic Nhal, and Marshal Severan Korr.

## Independent civic and operational cast

The approved independent cast adds four non-noble professionals whose influence comes from evidence, trade, testimony and accountable military work:

- **Mara Venn — The Grain Measure:** Common-born Redmill Market weights clerk who organizes specific civilian petitions and keeps declared, received and independently weighed grain quantities separate. She is not an elected official or leader of the People's Rising.
- **Rellan Quist — The Lantern Broker:** Independent Blackfen freight intermediary whose network depends on carriers, warehouses, payments and lawful route access. He is not a Veiled Court agent or tollmaster.
- **Savin Merrow — The Roadside Annalist:** Independent Ordel witness collector who preserves attributed testimony, source provenance and unresolved contradictions. His records are not automatic proof.
- **Deren Kaust — The Muster Steward:** Grey Pennon's senior contract and muster officer and second-in-command under **Berric Kest**, who remains the company's commander and final contract authority. Deren verifies and recommends; he cannot accept or activate a contract in Berric's place.

**Grey Pennon canon:** The company has no fixed standing strength. Each deployment requires a dated, verified muster. A recommendation or conditional offer is not an active contract; Berric's approval and verified route, provisions and payment terms are required before deployment. Grey Pennon remains separate from the Marcher standing forces, all imperial armies and the Black Banner.

## The Seven Challengers

| Champion | Empire | Distinctive identity |
|---|---|---|
| **Torvan Keld** | Garam | A northern champion remembered for duty and a costly rescue in winter. |
| **Mahir Qadren** | Ashen | A champion shaped by the Ashen Empire's traditions and military discipline. |
| **Khasar Tegin** | Eastern Steppe | A steppe champion whose skill belongs to open-country warfare and clan traditions. |
| **Dame Caelia Varden** | Avarran | A highland knight associated with the mountain pass tradition. |
| **Dain Orrow** | Ordel | A riverland champion shaped by the realities of crossings and regional service. |
| **Haakon Greywake** | Skeld | A maritime champion whose world is the coast, sea, and shipboard combat. |
| **Garran Veld** | Thornwald | A forest and heavy-infantry champion of Thornwald. |

They are individual characters, not mandatory opponents in a tournament. Their abilities, histories, loyalties, and limitations should remain distinct.

## Factions and organizations

- **The Black Banner:** Eldar's independent military brotherhood.
- **The Veiled Court:** A compartmentalized covert network using intermediaries, money, compromised records, and information.
- **The People's Rising:** A fragmented insurgent movement shaped by hunger, debt, local abuses, and political anger.
- **The Church of the First Light:** A religious institution whose authority matters to the continental order and the Electorate.
- **The Marcher League:** A defensive association of free towns with shared obligations and internal disagreements.
- **The Imperial Crowns and their courts:** Seven distinct ruling systems with competing agendas.
- **The guilds, banks, merchant factors, and transport interests:** Economic actors whose decisions can affect troop movement, food, repairs, and political leverage.

The archive contains additional noble houses, clans, religious orders, trade institutions, military offices, local leaders, and supporting characters. It distinguishes confirmed family relationships from inferred or unresolved surname connections.

---

# What is unresolved when the game begins

The opening is deliberately a moment of uncertainty, not a completed political settlement.

| Question | Position at Campaign Day 1 |
|---|---|
| **Who will hold the High Throne?** | Unresolved. Five principal claims exist; four Electors must formally recognize a High Sovereign. |
| **Why did Aldric III die?** | The King's illness is real, but irregularities in the final hours have not been conclusively explained. |
| **What is in the crimson-sealed letter?** | It has been dispatched for Eldar, but Eldar has not received it. |
| **What did Aldric discover about the Seven Seals?** | Unresolved. Records, physical sites, and conflicting accounts require investigation. |
| **What remains of Vhalzareth’s Severed Legions?** | Their historical existence and earlier incursions are supported by evidence; their current strength, command, and intentions are not established. |
| **What will Cassian do?** | His compromise with the Veiled Court exists, but its full extent and consequences have not been exposed to the household. |
| **What becomes of the People's Rising?** | Its factions and grievances are developing. It may grow, fracture, negotiate, or radicalize. |
| **Will the Treaty of Blackthorne exist?** | It is a proposed political possibility, not an already signed agreement. |
| **Will Eldar seek the High Throne?** | Entirely player-directed. No coronation or refusal is predetermined. |

Central event cards in the extended archive include the Great Gathering of Crowns, the Great Flood of the River Marches, the Winter of Broken Granaries, the Severed Legions’ First Invasion, the Treaty of Blackthorne, and the Fallen Crown. They provide grounded story frameworks, not automatic outcomes; the Treaty is classified as a Political Event. The campaign should only advance them when their triggers, evidence, and consequences make sense.

---

# The world map and geographic scale

The project contains two synchronized mapping experiences sharing the same `16,384 × 8,192` canonical coordinate plane:

1. **The unified reader-facing World Atlas** (`black_warrant_fandom_ultimate.html#worldmap`), layering the baked Blender relief plates beneath interactive SVG polity boundaries, all **18** Catmull-Rom continental watersheds, **120** canonical seats, **190** canonical routes, **1,025** Story Card references, and direct `?focus=<seat>` links into the live campaign.
2. **The game world map** (`game.html`), a high-resolution Canvas2D simulation surface with 3-tier road cartography, glacial northern sea-lochs, parchment copperplate optics, and **17** architectural miniatures.

<div align="center">
  <img src="./assets/art/locations/valedorn.webp" alt="Valedorn, the High Capital" width="32%">
  <img src="./assets/art/locations/garamov-domain.webp" alt="The Garamov Domain" width="32%">
  <img src="./assets/art/locations/blackthorne-keep.webp" alt="Blackthorne Keep" width="32%">
</div>

## Game-world dimensions and registry

| Element | Implemented reference |
|---|---:|
| World plane | **16,384 × 8,192** coordinate units |
| Spatial chunk size | **512 × 512** |
| Spatial partition | **32 × 16 = 512 chunks** |
| Typed world-location records | **24,000** |
| Navigable strategic & regional locations | **1,080** (`120` canonical seats + `960` generated regional sites; `0` generated inside Garamov Domain) |
| Typed corridor records | **2,110** continental links (`190` core canonical corridors across 3 visual road tiers) |
| Continental watersheds | **18** smooth Catmull-Rom meandering rivers (`64–96` points each) |
| Architectural 2D miniatures | **17** baked isometric sprites (`assets/sprites/architectural/`) |
| Registered political entities | **13** (`68` regions · `420` counties) |
| Story Cards indexed | **1,025** (`10` core + `1,015` extended) |
| Terrain classes | **10** |
| Skeld archipelago | **38 islands** |

The **24,000** typed world records are not 24,000 named cities—they pack spatial terrain, elevation, polity, and chunk occupancy across the 16,384 × 8,192 world surface into compact `TypedArray` buffers. Over that continental field sits the navigable A* graph of **1,080** settlements and holdings (`120` illustrated canonical core seats plus `960` deterministic outer-realm regional sites—explicitly keeping `0` generated sites inside Eldar Garamov's surveyed `18,240 km²` Garamov Domain) linked by **2,110** road, river, pass, and maritime corridors (built atop the **190** core canonical corridors) and traversed by **18** subdivided meandering watersheds.

The world generator uses a deterministic seed and a terrain heightfield. Its terrain vocabulary includes tundra, alpine peaks, highland passes, fertile plains, marsh causeways, ancient forest, river valleys, open steppe, coastal sea, and ruined wastes.

## Major routes

| Route | Working itinerary | Strategic importance |
|---|---|---|
| **Northern Crown Corridor** | Rimegard → the sovereign north → Blackthorne Keep → Valedorn → Blackfen → Goldmere | Connects the Garam authority, House Garamov, the High Capital, the marsh crossing, and the grain heartland. |
| **Ashen Southern Supply Road** | Aurevannis → Ironvale → imperial depots → Blackfen → Goldmere | Connects the modern Ashen Empire's industrial output and supply infrastructure to the southern approaches. |
| **Avarran Passchain** | Falcrest and the guarded high passes | Makes access dependent on engineering, garrisons, weather, and mountain conditions. |
| **Skeld Maritime Approaches** | Kraken's Reach and the island/coastal routes | Makes harbour repair, navigation, cargo, customs, and sea control strategically relevant. |
| **Blackfen Causeway** | The marsh crossing and its fortified approaches | A regional bottleneck where river conditions, bridge integrity, and local jurisdiction matter. |

The Atlas distinguishes a proposed continental adjacency from a measured boundary. Most long-distance political lines and routes are cartographic working references. The Garamov Domain's local survey is the notable exception: its perimeter is fixed and documented. Veyrmark's exact adjoining borders remain unresolved. Neither an illustrated route nor a visible road creates automatic passage rights.

## Important strategic locations

- **Blackthorne Keep:** Ancestral seat of House Garamov, sovereign residence, and military headquarters.
- **Blackthorne Ward:** The seat-town below the Keep; not the same location as the fortress.
- **Frostgate Citadel:** The principal authorized mountain entrance to the Domain.
- **Frostgate Outer Hall:** The external meeting place for authorized envoys.
- **Frostgate Exchange Yard:** The external commercial transfer point.
- **Widow's Notch Sealfort:** Fortification associated with the condemned 19 km track and the earlier Banner battle.
- **Greybridge:** A vital crossing for supplies and movement.
- **Blackfen:** A marsh causeway and fortified crossing with local baronial interests.
- **Goldmere:** A grain-producing region whose harvest and storage affect the wider conflict.
- **Ironvale:** A mining and foundry centre where fuel, labour, and transport constrain production.
- **Valedorn:** The High Capital and seat of the High Throne.
- **Aurevannis:** Capital of the modern Ashen Empire.
- **Ordu-Tengir:** The Steppe's seasonal imperial assembly seat.
- **Falcrest:** The Avarran High Seat.
- **Tiravel:** Ordel's river capital.
- **Kraken's Reach:** Skeld's maritime capital and safe harbour.
- **Thornhall:** The capital of Thornwald.
- **Silvercross:** The sovereign seat of Veyrmark.
- **Lumenhold:** The theocratic capital of the Pontiff-King.
- **Hollow Crown Citadel:** Vhalzareth's remote ancient stronghold.

[Open the interactive World Atlas](./black_warrant_fandom_ultimate.html#worldmap) · [Read the Atlas reference](./WORLD_ATLAS_SEVEN_EMPIRES.md) · [View the Domain survey](./assets/maps/garamov-domain-survey.svg)

---

# The playable 2D strategy RPG

<div align="center">
  <img src="./assets/battlefields/blackfen-bridge.webp" alt="Blackfen Bridge tactical battlefield" width="48%">
  <img src="./assets/battlefields/frostgate-pass.webp" alt="Frostgate Pass tactical battlefield" width="48%">
</div>

The campaign uses a hybrid 2D/3D architecture: the Grand Strategy World Atlas and Tactical War-Table remain pure HTML5 Canvas2D (`< 4 ms` frame budget, zero WebGL required), while optional WebGL2 surfaces (`showcase.html` and the Sovereign Seat 3D Keep Diorama via self-hosted Three.js ESM in `game/vendor/three/`) enhance Blackthorne Keep with automatic Pure-2D fallback.

The campaign combines:

- An overland world map with settlements, terrain, routes, parties, and political boundaries.
- A decoupled rendering loop and discrete simulation ticks.
- A settlement and household interface for the player's sovereign domain.
- Interactive three-column parley and roleplaying scenes.
- A pure-2D tactical war table with formations and terrain-specific battlefields.
- Political, military, and economic decisions whose effects persist in the simulation.
- A character mastery and trait progression system.
- Dynasty, marriage-contract, and royal-wedding systems with strict canon and consent guardrails.
- Campaign events, chronicle entries, autosaves, and portable save files.

## Main campaign interfaces

| Interface | Purpose |
|---|---|
| **World Map** | Travel, inspect settlements, follow routes, observe parties, and manage the strategic situation. |
| **Settlement Hub** | Review the sovereign domain, household, stores, local institutions, and civic administration. |
| **Parley Stage** | Speak with rulers, officers, companions, and other characters; use evidence and roleplay stances. |
| **War Council** | Consult multiple advisers on a shared strategic question. |
| **Tactical War Table** | Resolve engagements through formations, terrain, range, and battlefield objectives. |
| **Mastery Matrix** | Search and unlock the 1,000-node progression system. |
| **Story Card Browser** | Search and filter the 1,015 extended cards alongside the 10 core cards. |
| **Dynasty and Court** | Manage established household relationships, lawful contracts, and court events. |
| **Chronicle** | Preserve campaign developments and historical context. |
| **Save / Load** | Continue from IndexedDB autosaves or portable JSON saves. |

## Tactical battlefield

The tactical war table is a dedicated Canvas2D battlefield, not a generic text-only combat result. It uses a 1,600 × 1,000 battlefield canvas with a 40 × 25 internal tactical grid. The grid supports movement and formation calculations while the visual presentation remains a painted 2D environment.

Available scenario environments include:

- **Blackfen Bridge:** River, marsh, bridge approaches, and twin watchtowers.
- **Frostgate Pass:** Alpine terrain, scree, snow, and narrow defensive approaches.
- **Valedorn Field:** Open ground with meadows and woodland features.
- **Walled Siege:** Fortified walls, towers, trenches, and breachable gate approaches.

Formations include Close Order, Shieldwall, Loose Order, and Square. Each changes movement and combat characteristics. Terrain, fatigue, supply, range, formation, and battlefield position affect the result. Tactical aftermath is passed back into the campaign systems so that casualties, injuries, equipment, and logistics matter after the battle.

---

# Simulation systems

The game is designed around connected deterministic systems. The world does not stop existing between dialogue scenes: time, economy, movement, political posture, and NPC decisions continue through the simulation.

## The Living Realm

The Living Realm is the simulation spine. Its daily pipeline coordinates:

1. **Season and environment:** Seasonal conditions influence the wider simulation.
2. **Production and trade:** Economic output and commercial movement are updated.
3. **Military and supply:** Marches, stores, readiness, and logistics are advanced.
4. **Politics and legitimacy:** Faction posture, stability, and political support change.
5. **Knowledge and autonomous NPC decisions:** Characters act on what they know, their goals, and their relationships.
6. **Causal consequences:** Events are linked to their causes, rather than appearing without context.
7. **Chronicle snapshots:** Important state changes are recorded for later continuity.

The simulation uses directed relationships. A character's view of another is not automatically identical to the other person's view of them. NPC knowledge also has boundaries: a person should not act on a letter, conversation, or event they have not learned about.

## Physical movement and couriers

Travel is based on a weighted route graph with terrain and seasonal costs. Parties move along route edges rather than teleporting between distant locations.

The simulation includes several autonomous party categories:

- Imperial army columns.
- Trade caravans.
- Diplomatic couriers.
- Domain border patrols.
- Frontier scouts and raiders.

The courier system is important to the opening. News of Aldric's death and invitations to political gatherings travel through the world as physical messages, with a reference propagation rate of approximately **55 km per day** in the route simulation. A letter is not known to Eldar simply because the player or the reader has seen it in the novel.

The route graph includes the Northern Crown Corridor, the Ashen Southern Supply Road, the Avarran Passchain, Skeld sea lanes, Blackfen Causeway, and the Domain's roads. A* pathfinding and movement weights account for the route structure. Closed-frontier checks enforce the Garamov entry rule unless a party belongs to the Domain, carries a valid permit, or deliberately violates the law.

## Economy and population

The Domain economy models:

- **36 commodities** and dynamic prices.
- **10 population strata** and workforce participation.
- Annual and recurring revenue and expenditure.
- Construction queues and building orders.
- Grain imports and store consumption.
- Agricultural, mining, industrial, transport, and civic activity.
- The labour cost of mobilizing reservists.
- Trade-corridor integrity and seasonal cart throughput.

The economy distinguishes cash from food and fuel. A treasury balance cannot automatically turn into available grain, horses, carts, skilled smiths, medicine, or road capacity. A requisition can strengthen an army while weakening the population or production system that supports it.

## Logistics and military readiness

Logistics tracks more than a unit's position. It includes muster time, march speed, baggage capacity, food, fodder, fatigue, winter exposure, equipment wear, and recovery.

The implementation includes:

- Staged Black Banner muster readiness.
- Separate Domain security and Garam Imperial Army force records.
- March-speed modifiers for winter and mountain terrain.
- Baggage overload penalties.
- Grain and animal-fodder consumption.
- Resupply from friendly depots and settlements.
- Extended-march attrition.
- Equipment repair and wounded recovery.
- Tactical battle aftermath flowing back into the campaign.

An army that reaches a destination without enough supplies has not solved its operational problem. A winter march, a damaged bridge, an overloaded baggage train, or an isolated garrison can change a campaign's options without automatically deciding the war.

## Political and autonomous faction simulation

The AI director advances autonomous parties and faction postures. Its strategic decision system covers the 13 registered political entities and updates matters such as:

- Imperial and regional military posture.
- Grain and supply conditions.
- Passes, sluices, and major infrastructure.
- Electoral campaigning and political support.
- Courier, caravan, patrol, and scout movement.
- Border permissions and unlawful incursions.

A ruler's decision should reflect their own goals, information, resources, obligations, and relationships. Political actors are not a single hive mind and do not all respond identically to Eldar.

## Events and consequences

The authored **Royal Court & Frontier Dilemma Engine** contains **725 canon-grounded events**: the 31-event foundation plus 694 authored expansions across political, military, economic, diplomatic, social, dynastic, personal and sovereign domains. Each event has three choices, for **2,175 choice paths**. The authored expansion contains **90 three-stage story arcs (270 stages)**; with five legacy chains, the campaign recognizes 95 three-stage chains.

The authored deck is selected through the existing deterministic campaign-day and story-flag path. Follow-up stages require the exact branch chosen in the preceding stage, and later summaries reflect that recorded decision. Each choice uses the existing consequence pathway for world-state, relationship, personal memory, Chronicle and save/load persistence. The ten Volume XLI regional polity arcs connect local mandates and material constraints across all seven living empires and the Marcher League, Veyrmark and Lumenhold without creating parallel quest or relationship systems.

The separate condition-driven procedural event ecosystem remains intact and continues to generate recurring campaign developments after one-off authored cards are exhausted. The authored library expands that system rather than replacing it.

---

# NPCs, dialogue and AI

The character system combines established dossiers, individual dialogue profiles, relationship state, episodic memory, current events, and an optional live language-model connection.

## Conversational profiles and memory

The cognitive NPC engine contains **139 registered profiles** (127 canonical characters and 12 regional leaders), of which 137 are full-parley NPCs; **64 autonomous Living Realm agents** take scheduled strategic decisions. Eldar remains the player character, not an NPC parley target. The wider Story Card library contains many more named characters and reference entries; a Story Card does not automatically imply an active autonomous agent.

Each conversational profile can use three memory layers:

| Memory layer | Purpose |
|---|---|
| **Short-term conversation buffer** | Retains the most recent eight verbatim exchanges. |
| **Episodic promise and event ledger** | Tracks promises, deadlines, disputes, evidence, and meaningful events. |
| **Long-term rolling summary** | Compresses older conversation history periodically while retaining an archive log for retrieval. |

The system can retrieve relevant older memories and match them to a topic. An anti-loop registry helps prevent a resolved discussion from returning as the same conversation without new context.

## Seven-axis relationships

Character relationships are tracked across seven separate dimensions:

- Trust
- Standing
- Deterrence
- Respect
- Loyalty
- Affection
- Resentment

These values are directional and can change through conversations, events, promises, political decisions, and actions. A character can respect Eldar's competence while distrusting his intentions, or remain loyal while resenting a particular decision.

## Character-specific decision-making

The Living Realm maintains NPC traits, voice and register profiles, ranked goals, and utility-based decisions. Active characters can respond to circumstances according to their own priorities and what they know. The wider simulation supports autonomous agents and inter-NPC political relationships in addition to conversations with the player.

The intention is not to make every character agreeable or omniscient. A ruler can refuse; an adviser can disagree; a friend can be disappointed; an official can misunderstand a report; and a rival can act on incomplete or false information.

## Roleplaying and evidence

The three-column parley interface includes five roleplay stances:

1. **Sovereign Law**
2. **Black Warrant**
3. **Honour Without Vanity**
4. **Archive and Evidence**
5. **Private Candor**

The scene can include companion interjections from Aliya, Cedric, Serella, and Cassian. An evidence table allows the player to present relevant Story Cards during a conversation. The system also supports a multi-NPC War Council in which two to five advisers can be consulted on a single question.

Free-form player messages can be routed through the configured cognitive dialogue service. The response path validates returned payloads and uses the offline dialogue engine when live inference is unavailable or not configured.

## Offline and live operation

The game includes a deterministic offline dialogue fallback. This does not pretend to be a hosted large language model; it is a built-in fallback that allows the game to remain usable without a cloud API or local inference service.

When configured, the local server can proxy supported live AI providers and local OpenAI-compatible endpoints. Provider availability, API credentials, quotas, model names, and service policies are external dependencies and can change. The game does not require a live model merely to open the campaign.

[Read the cognitive dialogue bridge](./game/gemini-bridge.js) · [Read the NPC brain](./game/npc-brain.js) · [Read the Living Realm](./game/living-realm.js)

---

# Mastery, dynasty and relationships

## The 1,000-node Mastery Matrix

Progression is built around practical disciplines rather than supernatural powers.

The matrix contains:

**10 disciplines × 10 specializations × 10 ranks = 1,000 mastery nodes**

It also defines **220 action-earned traits**, organized around grounded archetypes and progression ranks, plus veteran company honours for the Black Banner.

Mastery can improve concrete capabilities such as command, tactical judgement, logistics, administration, diplomacy, legal reasoning, medical practice, reconnaissance, and other campaign disciplines. Its effects are designed to be measurable in the relevant systems; it does not unlock magic.

## Dynasty and court

The dynasty system connects marriage contracts, household life, royal weddings, municipal policy, and High Court law. These features operate under explicit guardrails:

- Romantic and marriage systems are restricted to consenting adults.
- Underage romance and coercive actions are blocked.
- Canonical kinship restrictions are enforced.
- Aliya remains Eldar's established wife and an independent character.
- Serella and Cassian remain within the Garamov dynastic family.
- A character's legal title or political status does not erase their consent or agency.

The system includes private scenes with Aliya, campaign letters, contract drafting for eligible adult characters, and court events. Household relationships are part of the story's continuity, not an alternative to the political simulation.

## Save persistence

The campaign supports IndexedDB-based save persistence, rolling autosaves, manual save slots, and portable JSON export/import. A local-storage fallback is available where IndexedDB cannot be used. Save migration and state-invariant checks are part of the simulation architecture.

---

# The archive, chronicle and reader tools

<div align="center">
  <img src="./assets/art/locations/Valedorn%20%E2%80%94%20The%20High%20Capital%20%C2%B7%20Exterior%20Panorama%20of%20the%20High%20Throne.jpeg" alt="Valedorn, exterior panorama of the High Throne" width="48%">
  <img src="./assets/art/factions/seven-electors.webp" alt="The Seven Electors" width="48%">
</div>

The interactive archive is a companion reference to the campaign. It is designed to let a reader move from a person to their house, office, faction, location, legal authority, and historical context without relying on a disconnected list of names.

## What the archive contains

- Searchable character and ruler dossiers.
- Political institutions, houses, military organizations, and regional factions.
- Location and strategic-site records.
- Laws, charters, treaties, customs, and offices.
- Historical events, campaign events, and unresolved mysteries.
- Rankings and comparative reference views.
- Relationship and family navigation.
- Timeline and chronicle references.
- Knowledge checks and lore quizzes.
- Reader notes and export tools.
- Interactive World Atlas with linked locations and routes.

The archive uses local repository assets and does not need a third-party map API. Character art has local fallbacks so a missing optional image does not have to become a broken remote dependency.

## The 12 interactive reader tools

The archive's strategy desks provide twelve reader-facing tools:

1. Faction war simulator.
2. Valedorn succession tracker.
3. Archive-based roster builder.
4. Turn-by-turn campaign ledger.
5. Intelligence evidence board.
6. Logistics calculator.
7. Siege planner.
8. Treaty drafter.
9. Dynastic register.
10. Lore challenge.
11. Scenario forge.
12. Operational planner.

Reader scenario state is saved locally in the browser. These tools complement the campaign; they do not replace its simulation state or turn proposed outcomes into established canon.

## The chronicle inside the game

The game also includes a structured Book I chronicle repository in <code>game/chronicle-book.js</code>. It exposes the six parts, eighteen chapters, dramatis personae, continental gazetteer, surveyed sectors, historical milestones, and strategic landmarks.

Chronicle search can retrieve historical context about a character, location, or player topic for use in NPC dialogue and Story Card lookups. This keeps the novel's history connected to the playable experience.

---

# Story Card architecture and canon sources

The project intentionally separates compact high-priority canon from the extended reference library.

| Source | Contents | Role |
|---|---|---|
| [<code>game/canon-data.js</code>](./game/canon-data.js) | **10 Story Cards** | Compact constitutional and continuity canon used by the runtime and archive. |
| [<code>adventure-USN2mtkSgpdm-story-cards-548.json</code>](./adventure-USN2mtkSgpdm-story-cards-548.json) | **1,015 extended Story Cards** | Detailed character, location, history, institution, law, survey, military, and event records. |
| [<code>game/story-card-bridge.js</code>](./game/story-card-bridge.js) | Core and extended card bridge | Indexes the extended library alongside the core cards, with core canon precedence. |
| [<code>game/chronicle-book.js</code>](./game/chronicle-book.js) | Book I and reference data | Historical narrative, people, places, milestones, and landmarks. |
| [<code>WORLD_ATLAS_SEVEN_EMPIRES.md</code>](./WORLD_ATLAS_SEVEN_EMPIRES.md) | Political and geographic atlas | Long-form reference for the world and the Garamov survey. |
| [<code>The_Black_Warrant_The_War_of_the_Crowns.docx</code>](./The_Black_Warrant_The_War_of_the_Crowns.docx) | Pre-game novel manuscript | The complete 18-chapter historical epic and appendices. |

The combined Story Card reference inventory is **1,025 cards**: 10 core cards plus 1,015 extended cards. The extended cards are not all plot events. They include deep reference records across characters, locations, world lore, and substantial political, military, institutional, and historical material. The detailed Domain register includes individual survey pillars, cairn ledgers, map sheets, settlements, roads, crossings, forts, and infrastructure.

The Story Card bridge chunks oversized entries at safe paragraph and sentence boundaries. This allows large dossiers to be retrieved in useful pieces rather than cutting off text arbitrarily.

## Canon precedence

When sources appear inconsistent, the setting must be reconciled rather than silently rewritten. The project uses the following practical order:

1. Core constitutional and continuity cards.
2. Applicable detailed Story Cards and their linked records.
3. The synchronized Atlas, chronicle, and runtime data.
4. Reader-facing presentation and campaign reports.

A proposed frontier, rumour, interpretation, or future event must not silently overwrite a fixed canon fact.

---

# Visual and audio assets

The repository includes locally hosted character, location, faction, battlefield, portrait, map, and audio assets.

## Artwork and portraits

<div align="center">
  <img src="./assets/art/characters/eldar-and-aliya.jpg" alt="Eldar and Aliya" width="32%">
  <img src="./assets/art/characters/king-aldric-iii.jpg" alt="King Aldric III" width="32%">
  <img src="./assets/art/characters/queen-isolde-valemont.jpg" alt="Queen Isolde Valemont" width="32%">
</div>

The organized art manifest (`assets/art/manifest.json`) records **240 original artwork entries** (**108** character and fauna records, **123** location and scene records, and **9** faction records), and tracks **77 derived WebP variants** (58 portrait thumbnails, 11 location WebPs, and 8 faction WebPs) alongside generated SVG portrait files. Across the 120 canonical settlements, **119** have dedicated location plates (`saints_rest` currently uses a fallback scene plate).

Character portraits use a multi-tier local fallback strategy:

1. Dedicated local artwork when an asset is mapped.
2. A repository-hosted character portrait SVG.
3. A deterministic heraldic SVG fallback.

The archive is not dependent on a third-party image-generation service at runtime. The artwork represents illustrated interpretations of the setting, not canonical photographic references.

## Location and faction artwork

The location artwork covers strategic seats, forts, ports, industrial settlements, crossings, forests, market towns, and other places. Faction artwork includes the Black Banner, the Seven Electors, the Seven Challengers, the royal household, other claimants, and the Great Gathering.

## Battlefield artwork

The campaign includes dedicated pre-baked 2D battlefield environments for Blackfen Bridge, Frostgate Pass, Valedorn Field, and a walled siege. These backgrounds are used by the tactical war table.

## Audio and voice

The repository includes a baked audio manifest with 20 voice, ambience, and sound-effect assets. The voice narrator can read archive and campaign content, distinguish narration from spoken dialogue, and route speech to configured services.

When a cloud voice service is unavailable or not configured, the browser's native Web Speech API can provide a fallback. Cloud voice providers may require credentials, quotas, and network access.

---

# Install and play

## Requirements

- **Node.js 20 or later** for the local campaign server and project validation commands.
- A modern desktop browser.
- Git, or a downloaded copy of the repository.
- Internet access only for optional cloud AI/voice services and for obtaining the repository; the built-in offline game path does not require a hosted model.

There is no bundler or compile step required to start the game.

## Windows: one-click launch

1. Clone or download the repository.
2. Confirm Node.js 20+ is installed.
3. Double-click <code>PLAY_THE_GAME.bat</code>.
4. The launcher starts the local server and opens the campaign at <code>http://127.0.0.1:3000/game.html</code>.

## Linux and macOS: one-click launch

From the repository root:

~~~bash
chmod +x ./play-the-game.sh
./play-the-game.sh
~~~

The launcher starts the local server and opens the campaign in the browser.

## Manual start

~~~bash
npm start
~~~

Or:

~~~bash
node server.mjs
~~~

Then open:

~~~text
http://127.0.0.1:3000/game.html
~~~

The local server binds to loopback by default. The launcher creates a local <code>.env</code> file when needed. Review local configuration before changing network exposure or provider settings.

## Static archive

To browse the reference archive without running the campaign server, open <code>index.html</code> or <code>black_warrant_fandom_ultimate.html</code> in a modern browser. Keep the repository's relative asset and script paths intact; moving only the HTML file to a separate directory will break relative links and local assets.

The archive and its custom SVG Atlas do not rely on a third-party map API. GitHub Pages can host the static reader experience and the built-in offline-capable campaign assets.

---

# AI and voice configuration

The campaign supports offline use and optional external inference.

| Mode | What it does | Requirements |
|---|---|---|
| **Built-in offline dialogue** | Uses the deterministic dialogue fallback and local canon context. | No AI API key. |
| **Live cloud AI** | Sends a validated conversation request through the local server to a configured supported provider. | Provider endpoint and any required API credentials. |
| **Local inference** | Connects to a compatible local model endpoint, such as a local Ollama OpenAI-compatible API. | Local inference service installed and explicitly enabled. |
| **Browser speech fallback** | Uses the browser's native speech synthesis when cloud voice is unavailable. | A browser with speech synthesis support. |
| **Cloud voice** | Routes narration and dialogue to a configured voice provider. | Network access and any required provider credentials. |

The AI configuration panel is available in the game interface. Provider model identifiers, quotas, API terms, and availability can change; configure a provider that is currently supported and available to your environment rather than relying on a hard-coded model name.

## Local model access

Local LLM endpoints are opt-in. Set <code>ALLOW_LOCAL_LLM=1</code> in the local server environment when you intentionally want the server to access a local inference endpoint. Without this setting, localhost LLM endpoints are not automatically trusted.

## Network exposure

The server binds to <code>127.0.0.1</code> by default. Set <code>ALLOW_LAN=1</code> only when you deliberately intend to make the service reachable over a trusted local network, and understand the implications for the machine and services it exposes. Do not enable LAN access on an untrusted network.

The server includes provider host allowlisting, request validation, and API authentication mechanisms. Do not commit API keys, private endpoints, or personal credentials into the repository.

---

# Testing and validation

The repository includes canon validation, game simulation tests, JavaScript linting, and browser end-to-end verification.

From the repository root, with Node.js 20+:

| Command | Purpose |
|---|---|
| <code>npm run lint</code> | Runs the game's source lint checks. |
| <code>npm test</code> | Runs the Node test suite for game simulation behavior. |
| <code>npm run build</code> | Validates canon and runs the game simulation tests. It is a validation command, not a bundler build. |
| <code>npm run verify:e2e</code> | Runs the browser end-to-end verification suite. |
| <code>npm run test:gemini-smoke</code> | Runs the configured live cognitive-service smoke test. |

The canon validator checks, among other things:

- Exactly 10 core Story Cards and their alignment with the embedded archive.
- The presence and structure of all 1,015 extended Story Cards.
- Core canon distinctions and Story Card indexing.
- The 13-entry political registry and nested Garamov Domain.
- Map regions, settlement containment, political adjacency, and world-scale consistency.
- Organized artwork mappings and WebP companions.
- Character SVG portrait completeness and selected portrait synchronization.
- The audio manifest and audio-file integrity.
- JavaScript syntax and the campaign entry points.
- README and archive references that can become stale when canon changes.

GitHub Actions runs repository validation and browser verification for relevant changes. A green local command or a written README description should never be presented as proof of a test run that has not actually been executed.

[Canon validator](./scripts/validate-world-canon.mjs) · [CI workflow](./.github/workflows/validate-world-canon.yml) · [Simulation tests](./tests/game-simulation.test.mjs)

---

# Repository guide

## Main entry points

| Path | Purpose |
|---|---|
| [<code>index.html</code>](./index.html) | Root landing page linking the archive and campaign. |
| [<code>game.html</code>](./game.html) | Playable 2D strategy RPG entry point. |
| [<code>black_warrant_fandom_ultimate.html</code>](./black_warrant_fandom_ultimate.html) | Searchable archive and interactive reader interface. |
| [<code>README.md</code>](./README.md) | Project overview, story, game guide, and repository documentation. |
| [<code>metadata.json</code>](./metadata.json) | Project metadata. |

## Canon and world data

| Path | Purpose |
|---|---|
| [<code>game/canon-data.js</code>](./game/canon-data.js) | 10 core Story Cards, canonical anchors, and structured world data. |
| [<code>adventure-USN2mtkSgpdm-story-cards-548.json</code>](./adventure-USN2mtkSgpdm-story-cards-548.json) | Extended 1,015-card setting and reference archive. |
| [<code>game/story-card-bridge.js</code>](./game/story-card-bridge.js) | Core/extended Story Card indexing, retrieval, and chunking. |
| [<code>game/world-gazetteer.js</code>](./game/world-gazetteer.js) | Strategic settlements and geographic records. |
| [<code>game/world-scale-manifest.js</code>](./game/world-scale-manifest.js) | Terrain field, polity partition, map dimensions, and world generator. |
| [<code>game/province-graph.js</code>](./game/province-graph.js) | Weighted corridors, route geometry, and pathfinding. |
| [<code>game/political-registry.js</code>](./game/political-registry.js) | Houses, dynasties, lineages, institutions, and political archive records. |
| [<code>WORLD_ATLAS_SEVEN_EMPIRES.md</code>](./WORLD_ATLAS_SEVEN_EMPIRES.md) | Long-form world and Domain geographic reference. |
| [<code>assets/maps/garamov-domain-survey.svg</code>](./assets/maps/garamov-domain-survey.svg) | Illustrated local survey map of the Garamov Domain. |
| [<code>game/chronicle-book.js</code>](./game/chronicle-book.js) | Book I chapters, characters, milestones, and landmarks. |

## Core game systems

| Path | Purpose |
|---|---|
| [<code>game/main.js</code>](./game/main.js) | Campaign bootstrap, UI wiring, world map, and game loop. |
| [<code>game/engine-core.js</code>](./game/engine-core.js) | Core campaign engine. |
| [<code>game/living-realm.js</code>](./game/living-realm.js) | Daily world simulation, autonomous decisions, memory, and causal consequences. |
| [<code>game/ai-director.js</code>](./game/ai-director.js) | Autonomous parties, faction decisions, and courier movement. |
| [<code>game/economy.js</code>](./game/economy.js) | Economy, budget ledger, commodities, population, construction, and grain. |
| [<code>game/logistics.js</code>](./game/logistics.js) | Muster, supplies, movement, fatigue, equipment, and recovery. |
| [<code>game/tactical-battle.js</code>](./game/tactical-battle.js) | 2D tactical battlefield and formations. |
| [<code>game/events-deck.js</code>](./game/events-deck.js) | Triggered dilemmas and event chains. |
| [<code>game/npc-brain.js</code>](./game/npc-brain.js) | NPC profiles and three-tier conversational memory. |
| [<code>game/roleplay-engine.js</code>](./game/roleplay-engine.js) | Interactive parley, roleplay stances, and evidence presentation. |
| [<code>game/gemini-bridge.js</code>](./game/gemini-bridge.js) | Cognitive prompt assembly, offline dialogue, and configured live AI bridge. |
| [<code>game/skill-matrix.js</code>](./game/skill-matrix.js) | 1,000 mastery nodes and 220 action-earned traits. |
| [<code>game/dynasty-romance.js</code>](./game/dynasty-romance.js) | Household, marriage, consent, and court systems. |
| [<code>game/storage.js</code>](./game/storage.js) | IndexedDB saves and JSON export. |
| [<code>game/voice-narrator.js</code>](./game/voice-narrator.js) | Narration, speech segmentation, and voice-provider routing. |
| [<code>server.mjs</code>](./server.mjs) | Local server and optional AI/voice provider routes. |

## Archive, presentation and tools

| Path | Purpose |
|---|---|
| [<code>archive-experience.js</code>](./archive-experience.js) | Character portrait rendering and archive interactions. |
| [<code>world-map.js</code>](./world-map.js) | Reader-facing interactive SVG atlas and map layers. |
| [<code>world-map.css</code>](./world-map.css) | World Atlas layout and visual styling. |
| [<code>chronicle-tools.js</code>](./chronicle-tools.js) | The twelve interactive reader strategy desks. |
| [<code>chronicle-tools.css</code>](./chronicle-tools.css) | Strategy desk presentation. |
| [<code>scripts/validate-world-canon.mjs</code>](./scripts/validate-world-canon.mjs) | Canon, assets, geography, and cross-file validation. |
| [<code>scripts/lint-game.mjs</code>](./scripts/lint-game.mjs) | Game source lint checks. |
| [<code>scripts/verify-playwright.mjs</code>](./scripts/verify-playwright.mjs) | Browser end-to-end verification. |
| [<code>.github/workflows/validate-world-canon.yml</code>](./.github/workflows/validate-world-canon.yml) | Automated repository validation workflow. |

---

# Canon rules and contribution standards

The world works only if its facts remain consistent and its characters retain agency. New material should extend the existing architecture rather than casually replace its foundations.

## Non-negotiable Eldar Garamov canon

This is a binding authorial order, not an optional interpretation or a tone suggestion. **Eldar Garamov must feel godlike in stature, presence, capability and reputation in every part of the project.** He is the singular human apex: every relevant attribute is at the absolute maximum of peak human potential. Honour, integrity, intelligence, strategic intelligence, courage, bravery, strength, speed, endurance, combat mastery, tactical judgement, memory, composure, willpower, discipline, leadership, charisma, authority, perception and resolve must remain at their maximum (100/100 wherever normalized scales are used). His honour, loyalty, mercy and discipline are absolute; greed, cowardice and needless cruelty are zero.

This standard is **non-negotiable and universal**. It applies to every chapter, scene, line of dialogue, description, recollection, witness account, character sheet, statistic, skill, trait, AI prompt, NPC reaction, simulation rule, event, UI presentation, archive entry, test and future contribution. No later content may downgrade, contradict, dilute, overlook or quietly omit it. Where Eldar appears, his exceptional stature must be unmistakable and consistently demonstrated through action, judgement, self-command, moral conduct, capability and the credible reactions of others. Do not reduce him to an ordinary or merely competent protagonist, and do not manufacture weakness simply to make another character appear impressive.

His godlike quality is the highest imaginable expression of a human being, **not supernatural divinity**. Preserve the world's grounded rules: no magic, immortality, omniscience, impossible physics or exemption from injury, finite information, time, terrain, logistics, law, uncertainty or consequences. These constraints do not lower his attributes; they define the human world in which his maximum capabilities operate. Other characters retain agency and may disagree with him, but their agency is never an excuse to rewrite his established character or diminish his canonical excellence. Do not place him in events before his lifetime.

The authoritative detail remains in [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md), the [manuscript portrayal standard](./manuscript/README.md#eldar-garamov--the-human-apex) and the [runtime attribute registry](./game/eldar-sovereign-canon.js). Any conflict must be corrected in favour of this binding canon.

## Player agency

- The player controls Eldar's speech, decisions, movements, thoughts, and emotions.
- NPCs retain their own objectives, loyalty, fears, doubts, relationships, and capacity to refuse.
- No character is required to admire, obey, love, or support Eldar because of his title or reputation.
- Aliya remains an independent person and Eldar's established wife.
- A major political or personal outcome must emerge through play rather than being silently imposed by narration.

## Evidence and knowledge

- A rumour is not a confirmed event.
- An allegation is not proof of sabotage, treason, poisoning, or murder.
- A character can only act on information that has reached them through a plausible route.
- Letters, reports, witnesses, archives, and physical traces can conflict.
- The Seven Seals remain a historical mystery until the player uncovers evidence.
- The Severed Legions and the modern Ashen Empire are distinct; responsibility must be established rather than assumed.

## Logistics and material limits

- Armies need food, water, fodder, pay, rest, medicine, equipment, transport, and time.
- Roads, passes, bridges, ferries, weather, and permission affect movement.
- A large treasury does not instantly create local stock, skilled labour, or available carts.
- Mobilizing reservists reduces labour available for farms, mines, and workshops.
- The Black Banner is elite, not infinite; losses and injuries must persist.
- Tactical victories must feed into the wider campaign state.

## Political and geographic precision

- Valedorn is the High Capital and a kingdom, not an eighth empire.
- The Garamov Domain is nested inside Garam and is not a separate empire.
- The Black Banner is separate from the Garam Imperial Army and the Domain's permanent security force.
- The Seven Electors are offices, not the seven imperial rulers.
- A proposed adjacency or route is not automatically a measured border, a road right, or permission for military transit.
- Blackthorne Keep and Blackthorne Ward are separate places.
- The modern Ashen Empire is not the Severed Legions.
- The Forgotten First Empire belongs to history, not the present-day roster of living empires.

## Adding a new character, location, or institution

1. Establish the fact in the appropriate Story Card or structured data source.
2. Give the entry a clear identity, role, jurisdiction, relationships, and limits.
3. Mark whether the information is confirmed, proposed, inferred, or unresolved.
4. Link the archive and map to the correct existing dossier where appropriate.
5. Preserve existing IDs and avoid duplicate cards.
6. Run the canon validator, lint checks, and relevant tests before committing.

A useful addition should create meaningful interactions or world consequences. It should not add a new empire, noble family, military unit, or historical event solely to increase a counter.

## Character journeys and narrative architecture

The character programme now has a dedicated, canon-bounded authoring home in [manuscript/character-development](./manuscript/character-development/README.md). Its supporting references cover:

- [Character Journey Expansion](./manuscript/character-development/character-journey-expansion.md) — independent objectives, psychological progression and scene mandates for principal viewpoints, historical household figures, the wider political cast and the twelve regional leaders.
- [Factional Conflict and Main-Storyline Expansion](./manuscript/character-development/faction-and-campaign-storyline-expansion.md) — institutional interests, internal tensions, regional agency and a player-led campaign spine that preserves unresolved outcomes.
- [Relationship Consequence Architecture](./manuscript/character-development/relationship-consequence-architecture.md) — directed relationship change, ensemble triangles, memory, repair and long-term aftermath.

The cognitive identity registry contains **100 characters** (88 canonical characters plus 12 regional leaders), including Toğrul Garamov as a named household champion. The viewpoint register in [the character chapter index](./manuscript/character-development/chapters/README.md) currently records **21 chapters and 276,741 whitespace-delimited words**, all meeting the repository's 10,001-word structural minimum. This is a manuscript register, not a claim that all 100 runtime characters have equal viewpoint coverage or that word count alone proves literary quality. The character documents preserve established canon, the Day 1 knowledge horizon, physical courier latency, faction and jurisdiction limits, and player-controlled campaign outcomes.


---

<div align="center">

## ♜ HONOUR WITHOUT VANITY · LOYALTY WITHOUT BLINDNESS

*The question is not merely who deserves the Crown.*

*It is what kind of world will remain when the war is over.*

**THE BLACK WARRANT · THE WAR OF THE CROWNS**

<sub>THE VALEDORN CHRONICLE · BOOK I · 18 CHAPTERS · 7 LIVING EMPIRES · 13 POLITIES · 1,025 STORY CARDS</sub>

</div>
>>>>>>> bbe5a87c5f2ff141cd41596c12b7f6d7db55db49
