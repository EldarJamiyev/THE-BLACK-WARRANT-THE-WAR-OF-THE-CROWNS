# Phase 2.2 — Full-Campaign Causal Balance & Stress Validation Report

**Milestone:** Phase 2.2 — Full-Campaign Causal Balance & Stress Validation  
**Environment:** `Node.js v22.23.5` (Linux x86_64, 4 CPU cores, workspace snapshot without `.git` metadata — no Git commit SHA present in environment)  
**Test Harnesses:** `tests/full-campaign-causality.test.mjs`, `tests/full-campaign-multiyear-seed1.test.mjs`, `tests/full-campaign-multiyear-seed2.test.mjs`, `tests/campaign-causality-harness.mjs`  
**Verification Commands:** `npm run lint`, `npm test`, `npm run build`, `npm run verify:e2e`

---

## 1. Executive Summary & Deck Freeze Verification (Gate A)

All Phase 2.2 full-campaign causal balance, domain invariant, multi-year endurance, story-arc, recurrence, and save/load deterministic continuation gates passed against the live `GameSimulation` engine and authoritative command path (`RESOLVE_DILEMMA`).

- **Event Ecosystem Freeze:** `500` events total (`1,500` choices, `16` ordered 3-stage `AUTHORED_STORY_ARCS`, `0` content expansion).
- **Save Schema:** Preserved at `SAVE_SCHEMA_VERSION = 4` (no schema bump).
- **Eldar Garamov Canon:** `CANON_CHARACTERS` record for `eldar_garamov` verified at `attributes.honour = 100`, `personality.honour = 100`; campaign court honour `morality.honour` remained strictly bounded within `[-100, 100]` throughout every run.

---

## 2. Paired Decision-Branch Causal Contrasts (Gate B · 90 Days · Seed `8420914`)

All paired branches started from the exact same initial seed and snapshot and diverged exclusively via live options selected through `RESOLVE_DILEMMA`:

| Branch Pair | Policy A vs Policy B | Observed Causal Telemetry (Day 90) |
|---|---|---|
| **B1 Economic** | `relief_economic` vs `extraction_economic` | Relief: `treasurySM = 28,225`, `grainStoresT = 2,257.73`, `domainLegitimacy = 95` · Extraction: `treasurySM = 63,267`, `grainStoresT = 1,493.94`, `domainLegitimacy = 92` (`Δtreasury = 35,042 SM`, `Δgrain = 763.79 t`) |
| **B2 Political / Institutional** | `consultative_political` vs `coercive_political` | Consultative: `legality = 100`, `dread = 26`, `domainLegitimacy = 94` · Coercive: `legality = 83`, `dread = 100`, `domainLegitimacy = 93` |
| **B3 Military** | `restrained_military` vs `mobilization_military` | Full authoritative 64-bit state hash diverged (`finalFp.fullHash` distinct); both branches preserved `blackBannerMorale = 100`, `reservistsCalled = 0`, `operationalFatigue = 0` at Day 90 with zero invariant violations |
| **B4 NPC Ambition** | `evt_authored_political_004` (`isolde_valemont.dynastic_security`) | Supportive choice weight: `95` vs Frustrating choice weight: `88` (`Δ = +7`), persisted identically across 30 days + save/load; distant uninformed NPC `darius_varkhan` showed zero spurious simultaneous mutation |

---

## 3. Full-Year Deterministic Replay Parity (Gate C · 365 Days · Seed `8420914`)

Two independent `GameSimulation` executions under identical `consultative_political` transcript:

- **Runtime:** Run A `28,702 ms`, Run B `27,238 ms`
- **Resolved Dilemmas:** `205` total (`29` legacy, `131` authored, `45` recurring)
- **Parity Result:** Bit-for-bit identical 365-day transcript, final checksum `eb2d99c8`, and all six authoritative domain hashes:
  - `campaign`: `d33e4c1d43f66920`
  - `economy`: `cdad6dc117765210`
  - `military`: `66fba7eeaef6b69a`
  - `politics`: `fb1be9829ef30442`
  - `livingRealm`: `b00e1dd04e569daf`
  - `npcMemories`: `895c9590ec5f7735`

---

## 4. Multi-Year Campaigns (Gate D & F · 1,460 Days / 4 Years across 2 Seeds)

### 4.1 Primary Seed `8420914` (`policy: consultative_political`)

- **Runtime:** `165,224 ms` simulation loop (`192,540 ms` including all save/load 15-day continuation replays)
- **Resolved Dilemmas:** `679` total (`29` legacy, `472` authored, `178` recurring) — all 29 legacy and all 472 authored dilemmas exercised
- **Seasons Observed:** All 4 seasons (`Late Autumn`, `Deep Winter`, `Late Winter`, `High Summer`) verified in Years 1, 2, 3, and 4
- **Per-Day Invariant Violations:** `0` across all `1,460` days
- **Metric Trajectory (Start / Min / Max / Final):**
  - `treasurySM`: `38,500` / `204` / `62,841` / `7,083`
  - `debtSM`: `0` / `0` / `0` / `0`
  - `grainStoresT`: `1,900` / `0` / `2,328.68` / `140.67` (cap `2,600`)
  - `domainLegitimacy`: `84` / `74` / `98` / `80`
  - `domainWarExhaustion`: `6` / `0` / `6` / `0`
  - `blackBannerMorale`: `94` / `13` / `100` / `100`
  - `blackBannerStrength`: `200` / `109` / `221` / `221`
  - `blackthorneUnrest`: `6` / `0` / `72` / `51`
  - `avgRouteFlow`: `1.0000` / `0.6333` / `1.0000` / `0.9333`
  - `courtHonour`: `42` / `42` / `100` / `100`
- **Final Authoritative Fingerprint:** `901c3a2c` (`campaign: 2dddb57088fb024f`, `economy: 60bb682a25585abf`, `military: 235fc7868c15566d`, `politics: 43fab1589cee65c1`, `livingRealm: 6616de656b0acbe0`, `npcMemories: e2c8a92f079b2296`)

| Checkpoint Day | Immediate Restore Hash | +15d Continuation Parity Hash | Snapshot Size (bytes) | Status |
|---|---|---|---|---|
| `90` | `d869d642` | `535a0c24` | `4,360,460` | Exact match |
| `365` | `eb2d99c8` | `ae6d904b` | `6,003,909` | Exact match |
| `410` (mid-season) | `34d6ed22` | `39250362` | `6,141,612` | Exact match |
| `730` | `605834cc` | `5fb7f51c` | `6,939,406` | Exact match |
| `1095` | `8eb960bd` | `97aa4d61` | `7,575,238` | Exact match |
| `1460` | `901c3a2c` | — | `7,874,952` | Exact match |
| `post_event_d71` (`evt_authored_political_001`) | `bdd4d25c` | `88511810` | — | Exact match |

### 4.2 Independent Seed `19470321` (`policy: first_affordable`)

- **Runtime:** `167,051 ms` simulation loop (`181,276 ms` including save/load continuation replays)
- **Resolved Dilemmas:** `686` total (`29` legacy, `472` authored, `185` recurring)
- **Seasons Observed:** All 4 seasons (`Late Autumn`, `Deep Winter`, `Late Winter`, `High Summer`) verified in Years 1, 2, 3, and 4
- **Per-Day Invariant Violations:** `0` across all `1,460` days
- **Metric Trajectory (Start / Min / Max / Final):**
  - `treasurySM`: `38,500` / `229` / `49,815` / `6,886`
  - `debtSM`: `0` / `0` / `0` / `0`
  - `grainStoresT`: `1,900` / `0` / `2,368.76` / `160.64` (cap `2,600`)
  - `domainLegitimacy`: `84` / `73` / `96` / `79`
  - `domainWarExhaustion`: `6` / `0` / `6` / `0`
  - `blackBannerMorale`: `94` / `10` / `100` / `100`
  - `blackBannerStrength`: `200` / `40` / `221` / `174`
  - `reservistsCalled`: `0` / `0` / `3` / `3`
  - `blackthorneUnrest`: `6` / `0` / `73` / `49`
  - `avgRouteFlow`: `1.0000` / `0.6667` / `1.0000` / `0.9333`
  - `courtHonour`: `42` / `42` / `100` / `100`
- **Final Authoritative Fingerprint:** `fdf0e8c8` (`campaign: aa739289c3207a53`, `economy: fbbe0c4737f952f7`, `military: a8ceb2429276296d`, `politics: 81f4e11241a117f5`, `livingRealm: 2215b176f11e50a5`, `npcMemories: 2c8ef7f0597cd19f`)

| Checkpoint Day | Immediate Restore Hash | +15d Continuation Parity Hash | Snapshot Size (bytes) | Status |
|---|---|---|---|---|
| `365` | `f8b5330a` | `86ca6c27` | `6,004,898` | Exact match |
| `410` (mid-season) | `b338361d` | `b3b7fe5d` | `6,148,125` | Exact match |
| `1460` | `fdf0e8c8` | — | `7,904,591` | Exact match |
| `post_event_d72` (`evt_authored_political_001`) | `f65d385d` | `cb484233` | — | Exact match |

---

## 5. Story Arcs, Recurrence & Persistence Hardening (Gate E & F2)

- **All 16 Authored 3-Stage Arcs:** Verified stage prerequisites (`requiresFlag` blocks Stage 2 prior to Stage 1), Stage 1 vs Stage 2 branch divergence, duplicate-stage rejection, and persistence of `authoredEventOutcomes[chainId]["1"]` across save/load.
- **Recurring Campaign Engine (`campaign-event-engine.js`):** Verified `tickCampaignWorldEvents` same-day idempotency, exact `cooldownDays` blocking (`granary_pressure`, `cooldownDays = 90`), automatic re-eligibility once cooldown expires, bounded `eventEcosystem.history <= 240`, `worldEvents <= 240`, and bounded cooldown keys (`<= templates + 12`).
- **Save/Load & Fail-Closed Compatibility (Gate F2):** Legacy schema-v4 saves missing newer containers (`dispatchResponses`, `eventEcosystem`) hydrate cleanly via `migrateSaveStateToV4`; schema `v5` payloads and malformed JSON fail closed under `storage.js` `loadGameSlot` and `GameSimulation.importSnapshot`.

---

## 6. Source Retention & Performance Calibration Notes (`game/living-realm.js`)

Profiling multi-year (1,460-day) campaigns identified unbounded retention growth and redundant hash traversals in `game/living-realm.js`. Rather than clamping gameplay metrics, source-level retention and hashing calibrations were applied:

1. **DAG-Preserving Archival Pruning:** Bounded `livingRealm.archivedCausalEventIndex` to `360` keys when exceeding `420`, always preserving direct and transitive `causeEventId`/`rootCauses` ancestors referenced by active `causalEvents` so causal DAG invariants remain 100% intact.
2. **Bounded Historic Diplomatic Pacts:** Kept all active/pending/breached pacts plus the `24` most recent historic (`expired`/`rejected`/`cancelled`) pacts when total entries exceed `48`.
3. **Dispatch & Epistemic Caps:** Tightened `pendingDispatches` retention to `750` (protecting secret/targeted dispatches) and epistemic `knownFacts`/`knownRumors` buckets to `40` items per character.
4. **Single-Pass Domain Hashing:** Replaced dual-traversal `hashDomain64` with single-pass `hashAuthoritativePair`, accelerating 365-day full-simulation runtime by ~2.4x while preserving deterministic 64-bit domain fingerprints.
