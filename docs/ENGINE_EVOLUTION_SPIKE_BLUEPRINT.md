# Engine-Evolution R&D Spike Blueprint — The Black Warrant: The War of the Crowns

> **Status:** Isolated R&D Blueprint (Track B) · **Zero Mutations to `main`**  
> **Authoritative Runtime:** Zero-dependency Hybrid 2D/3D Web Stack (`Canvas2D` Strategic Atlas + self-hosted `Three.js` WebGL2 Showcase/Dioramas + Pure-2D fallback)  
> **Simulation Kernel:** 100% DOM-free Node.js 20+ ES6 modules (`game/engine-core.js`, `game/living-realm.js`, `game/territorial-engine.js`, `game/sim-protocol.js`)

---

## 1. Strategic Objective

Evaluate whether a native-engine frontend (**Godot 4.x** primary candidate; **Unity** and **Unreal Engine 5** secondary comparisons) improves long-term strategic map presentation, real-time 3D tactical battles, or desktop performance **without rewriting or drifting the authoritative canon simulation kernel** (`1,025` Story Cards, `139` cognitive NPCs, `120` canonical settlements, `24,000` world cells, physical courier horizon, and Eldar Garamov's `100/100` peak-human grounded canon).

**Non-Negotiable Rule:** Never perform an unverified in-place engine rewrite of `main`. Any native engine prototype MUST live in an isolated external spike directory or separate R&D branch and prove strict parity against the live `game/sim-protocol.js` JSON-RPC 2.0 contract first.

---

## 2. Simulation-First Decoupled Architecture

Because `game/engine-core.js`, `game/living-realm.js`, `game/territorial-engine.js`, `game/ai-director.js`, and `game/blackthorne-academy.js` contain **zero browser DOM dependencies**, any external renderer connects to the exact authoritative simulation via `game/sim-protocol.js` (`SIM_PROTOCOL_VERSION = "1.0.0"`):

| Transport | Endpoint / Framing | Security Boundary | Primary Use |
|---|---|---|---|
| **Loopback HTTP JSON-RPC 2.0** | `POST http://127.0.0.1:3000/api/sim/rpc` | Loopback-only (`ALLOW_LAN=0`), `X-BW-Token` header, sliding-window rate limit | Local desktop spikes (Godot 4 `HTTPRequest`, Unity `UnityWebRequest`, Python/Playwright harnesses) |
| **NDJSON Line Protocol** | `createSimProtocolDispatcher().dispatchNdjsonLine(line)` over child-process `stdin`/`stdout` | Local process pipe, zero network sockets | Packaged standalone native-shell prototype spawning bundled Node 20+ simulation kernel |

### Versioned RPC Methods (`v1.0.0`)
- `ping` — liveness, `domFree: true`, `zeroRuntimeDeps: true`, `protocolVersion`
- `getProtocolMeta` — supported methods, `storyCardsTotal: 1025`, `canonicalSettlements: 120`, step bounds
- `getStateSummary` — authoritative day, clock, weather, treasury, grain, Black Banner, Academy, Deep Reach, Electors, `checksum8`
- `selectMapState` — renderer-agnostic map frame (`120` settlements with `ownerPolityId`, `controllerPolityId`, `isOccupied`, `underSiege`, `garrison`, `activeWars`, `activeSieges`, `playerParty`, `checksum8`)
- `enqueueCommand` — executes canonical engine commands (`MARCH_TO`, `MUSTER_BANNER`, `ENROLL_ACADEMY_CANDIDATE`, etc.)
- `stepHour` / `stepDay` — deterministic bounded stepping (`1..720` hours, `1..90` days)
- `exportSnapshot` / `importSnapshot` — bit-identical Schema v5 JSON persistence round-trip

---

## 3. Comparative Engine Evaluation Matrix

| Criterion | Hybrid Web Stack (Current `main`) | Godot 4.3+ (Recommended R&D Spike) | Unity 6 LTS | Unreal Engine 5.4+ |
|---|---|---|---|---|
| **License & Cost** | MIT / Zero runtime deps | MIT (100% open-source, zero royalties) | Runtime fee/licensing tiers | 5% royalty above $1M gross |
| **8K Blender 5.3 `.glb` Support** | Native via self-hosted `Three.js` + `DRACOLoader` | First-class native glTF 2.0 / `.glb` + Vulkan Forward+/Compatibility | Requires glTFast plugin | Native glTF import + Nanite/Lumen |
| **32 GB Shared/Integrated GPU Fit** | Excellent (`<4 ms` Canvas2D + lightweight WebGL2) | Excellent (low VRAM footprint, ~150 MB binary) | Good (medium editor overhead) | Heavy (Lumen/Nanite strains integrated GPUs) |
| **Web / GitHub Pages Delivery** | Instant zero-install static Pages + PWA offline | Possible via WASM export (~30 MB, SharedArrayBuffer caveats) | Heavy WebGL builds | Not viable for lightweight web delivery |
| **Canonical Node Kernel Reuse** | Direct ES6 import (0 ms IPC latency) | Clean child-process NDJSON or loopback `/api/sim/rpc` | Loopback `/api/sim/rpc` or C# sidecar | Loopback `/api/sim/rpc` or C++ sidecar |
| **Recommended Role** | **Primary production & web-first flagship** | **Primary Desktop / 3D Diorama R&D Spike** | Not recommended unless mobile store required | Only if dedicated discrete-GPU AAA desktop SKU is funded |

---

## 4. Isolated Godot 4.x Spike Scope (3-Week Time-Boxed Proof of Concept)

1. **Week 1 — Kernel Bridge & Political Atlas Parity:**
   - Spawn `node` child process running `game/sim-protocol.js` NDJSON loop (or connect to `127.0.0.1:3000/api/sim/rpc`).
   - Consume `selectMapState` and render all `120` canonical settlements on the 8K Cycles relief texture (`assets/art/map/relief-color-*.webp`), visibly distinguishing `ownerPolityId` vs `controllerPolityId` (temporary occupation hatching vs permanent treaty cession).
2. **Week 2 — 8K Blender `.glb` Diorama & Deep Reach Cutaway:**
   - Load all `6` sequentially verified `8192px` master-baked `.glb` assets (`blackthorne-keep.glb`, `widows-notch.glb`, `basalt-pillar.glb`, `frontier-cairn.glb`, `black-pine.glb`, `watch-brazier-heather.glb`) directly into Godot 4.x scenes with live `watchBeaconsLit` and `weather.isWinter` bindings.
3. **Week 3 — Benchmark & Go/No-Go Gate:**
   - Run the **Day-90 Deterministic Reload Parity** check (`exportSnapshot` → `importSnapshot` → compare `checksum8` against the web build).
   - Measure frame pacing at `1440p` on integrated GPU (`>= 60 FPS` sustained, `< 1.2 GB` RAM, `< 3s` cold launch).

---

## 5. Measurable Go / No-Go Criteria

| Gate | Threshold | Failure Action |
|---|---|---|
| **Canon & Checksum Parity** | `100%` identical `checksum8` at Day 1, Day 30, and Day 90 vs `GameSimulation` | **NO-GO** — never allow forked simulation logic |
| **Integrated GPU Frame Budget** | `>= 60 FPS` (`< 16.6 ms` frame time) at `1440p` on 32 GB shared RAM | **NO-GO** — keep optimizing WebGL2 + Canvas2D hybrid |
| **Zero Canon Drift** | All `1,025` Story Cards, `139` NPCs, `240` artworks, Blackthorne Academy & lawful Deep Reach unchanged | **NO-GO** — preserve single source of truth |
| **Maintenance Overhead** | Single renderer shell over shared `game/sim-protocol.js` (no duplicated gameplay rules) | Stay on Hybrid Web Stack as flagship |
