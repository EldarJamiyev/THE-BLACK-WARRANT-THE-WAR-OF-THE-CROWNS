# Phase 2.2B — Full 5-Year (1,800-Day) Causal Balance, State Drift & Campaign Integrity Audit Report

**Phase:** 2.2B Closure (Full 5-Year / 1,800-Day Multi-Domain Causal Balance, State Drift & Campaign Integrity Audit)  
**Audit Date:** 2026-12-13  
**Repository Commit SHA:** `unavailable (workspace snapshot without .git metadata)`  
**Runtime:** Node.js `v22.23.5` (4-core `node:worker_threads` parallel 5-year audit + 3-core parallel long-horizon continuations; zero external runtime dependencies)  
**Test Commands Executed:**
- `npm run lint` (`node scripts/lint-game.mjs`)
- `node --test tests/phase-2-2b-causal-experiments.test.mjs` (`5/5` passed, `60.4 s`)
- `node --test tests/phase-2-2b-multiyear-audit.test.mjs` (`1/1` passed, `311.9 s` wall-clock across 4 parallel cores)
- `node --test tests/phase-2-2b-continuations.test.mjs` (`1/1` passed, `194.1 s` wall-clock across 3 parallel cores)
- Reproducible JSON evidence artifacts:
  - `${RUNNER_TEMP || os.tmpdir()}/phase-2-2b-causal-audit-results.json`
  - `${RUNNER_TEMP || os.tmpdir()}/phase-2-2b-experiments-results.json`

---

## 1. Frozen Canon, Calendar & Architecture Gate (Gate A)

All non-negotiable Phase 2.2B entry invariants passed on the live codebase before and after root-cause defect remediation. Crucially, the simulation engine models **4 × 90-day seasons = 360 days per campaign year**, so **5 complete campaign years = 1,800 days** (closing the earlier 1,460-day / 4.05-year acceptance discrepancy identified in Issue #50):

| Gate Check | Measured Value | Status |
|---|---:|---|
| Campaign audit horizon (`CAMPAIGN_YEARS` × `ENGINE_CAMPAIGN_YEAR_DAYS`) | `5 × 360 = 1,800 days` | PASS (5 complete 4-season years) |
| Required verification checkpoints | `Day 90, 360, 720, 1080, 1440, 1800` | PASS (all 6 verified) |
| Total event deck size (`DILEMMA_EVENTS.length`) | `500` (`28` legacy + `472` authored expansions) | PASS (frozen) |
| Total choice options across all events | `1,500` | PASS (frozen) |
| Total registered 3-stage story chains (`STORY_ARC_CHAINS.length`) | `20` (`16` authored arcs + `4` legacy chains) | PASS (reconciled) |
| Save schema version (`SAVE_SCHEMA_VERSION`) | `4` | PASS (frozen) |
| Eldar Garamov canonical honour (`attributes.honour` / `personality.honour`) | `100` / `100` | PASS (`ELDAR_GARAMOV_CANON.md`) |
| Runtime dependencies (`package.json`) | `0` | PASS (pure-2D, zero runtime npm deps) |

---

## 2. Root-Cause Defects Uncovered & Fixed in `game/engine-core.js`

Full remaining-campaign deterministic continuation verification across all 6 checkpoints uncovered **two genuine persistence defects** in `game/engine-core.js` (fixed at root cause without adding any synthetic balance clamps):

### Defect 1 — Dropped Player Alerts & Initial-State Schema Skew
- **Root Cause:** `importSnapshot()` omitted `this.state.alerts`, silently discarding pending and unread alerts across save/reload. Additionally, `createInitialState()` left `meta.migratedFromVersion`, `worldEvents`, `pendingBattleAftermath`, and `lastResolvedBattleAftermath` uninitialized (`undefined`) while `importSnapshot()` hydrated them (`null` / `[]`).
- **Fix:** Restored `this.state.alerts` (bounded to the 24-entry cap and shallow-cloned per alert) in `importSnapshot()`, and initialized the four fields explicitly in `createInitialState()`.

### Defect 2 — Mid-Day Daily Checksum Overwrite on Snapshot Restore
- **Root Cause:** `importSnapshot()` unconditionally recomputed and overwrote `this.state.meta.lastDailyChecksum` and `this.state.meta.lastDomainFingerprints` using the restored mid-day state (e.g., `hour: 6`), replacing the midnight (`hour: 0`) checksum that had been serialized in the snapshot. This caused immediate-restore terminal verification (`d1800 -> d1800`) to fail serialized snapshot SHA-256 parity even when authoritative 6-domain fingerprints matched.
- **Fix:** Preserved saved `meta.lastDailyChecksum` and `meta.lastDomainFingerprints` in `importSnapshot()`, only backfilling them when absent (such as legacy v3/pre-checksum saves).
- **Regression Coverage:** Verified by `tests/phase-2-2b-causal-experiments.test.mjs` (unread alert survival + 14-day bit-for-bit SHA-256 continuation) and by all 8 deterministic continuations below (`finalSnapshotSha256Match: true`, `firstDivergence: null`).

---

## 3. Controlled Player-Decision & Autonomous NPC Behavior Experiments

### 3.1 Four Paired Decision Experiments (`seed = 424242`, Day 5 baseline)
All 4 experiments began from an identical Day-5 snapshot (`startingFullHash = 164a4cc55a25c301`), resolved a single real live-deck dilemma through `RESOLVE_DILEMMA`, and advanced `30` and `90` days with zero synthetic state mutation:

| Experiment | Event ID & Title | Option A vs. Option B | Immediate & Day +90 Measured Divergence |
|---|---|---|---|
| **1. Economic** | `evt_goldmere_grain_convoy` (*Blocked Grain Barges Below Blackfen Bridge*) | `escort_vanguard` vs. `confiscate_toll` | **+90d:** SM `40,592` vs `43,442`, Grain `1,427.77 t` vs `1,449.11 t`, Legitimacy `80` vs `79`, Honour `48` vs `42`, Dread `18` vs `26` (5/6 domains diverged). |
| **2. Political / Institutional** | `evt_authored_political_001` (*The Fourth Seal Arrives Before the Quorum*) | `evt_authored_political_001_charter` vs. `evt_authored_political_001_force` | **+90d:** Legitimacy `80` vs `78`, Honour `46` vs `42`, Legality `62` vs `54`, Dread `18` vs `24` (5/6 domains diverged). |
| **3. Military / Logistical** | `evt_authored_political_017` (*The Frontier Council Disputes Its Own Minutes*) | `evt_authored_political_017_charter` vs. `evt_authored_political_017_balance` | **+90d:** SM `31,992` vs `31,842`, Legitimacy `80` vs `79`, Institution Health `80.94` vs `80.97`, Unrest Avg `15.03` vs `14.98` (5/6 domains diverged). |
| **4. NPC Ambition + Epistemic Isolation** | `evt_authored_political_004` (*The Regency Ledger Has Two Dates*) | `evt_authored_political_004_balance` vs. `evt_authored_political_004_charter` | `isolde_valemont` (`dynastic_security`): `95` vs `88`, preserved across reload; uninformed distant NPC `darius_varkhan` unchanged same-day (`true`); **+90d:** Legitimacy `79` vs `81`, SM `31,767` vs `31,992`. |

### 3.2 Paired Autonomous NPC Reasoning & Action Divergence Experiment (`darius_varkhan`, 45 Days)
Beyond goal-weight adjustments, Phase 2.2B tested whether changing NPC relationship and priority conditions causes genuinely different **autonomous action selection** in `runAutonomousNpcDecisionPass()` (`game/living-realm.js`):

- **Target NPC:** `darius_varkhan` (`horizonDays = 45`, identical seed `424242` starting state; Branch A cooperative trust/priority vs. Branch B hostile rivalry/ambition).
- **Cooperative Action Sequence:** `["PROPOSE_PACT", "PRESSURE_RIVAL_COURT", "RALLY_GARRISON", "PRESSURE_RIVAL_COURT", "PRESSURE_RIVAL_COURT"]`
- **Hostile Action Sequence:** `["PRESSURE_RIVAL_COURT", "RALLY_GARRISON", "PRESSURE_RIVAL_COURT", "TRADE_EMBARGO", "PRESSURE_RIVAL_COURT"]`
- **Result:** `actionSequencesDiverged: true`, `120` live causal events tracked in each branch, `5` domains diverged (`campaign`, `economy`, `politics`, `livingRealm`, `npcMemories`), provenance (`motivatingConditions`, `consequences`, `stateAffected`, `causalEventId`) verified on every entry, and `actionHistoryPreservedAcrossReload: true`.

---

## 4. Story-Arc & Recurrence Continuity Reconciliation (`20` Chains Total)

Reconciled the complete story-chain surface in `game/events-deck.js` (`STORY_ARC_CHAINS`) and `game/authored-event-expansions.js`:
- **Deck Totals:** `500` events (`28` legacy + `472` authored expansions), `1,500` choices.
- **Total 3-Stage Story Chains (`STORY_ARC_CHAINS.length = 20`):**
  - **16 Authored Story Arcs** (`AUTHORED_STORY_ARCS`): all `16/16` verified across Stages 1→2→3 with prerequisite enforcement pre/post reload, divergent Stage-1 outcome persistence across save/load, and duplicate stage-trigger rejection.
  - **4 Legacy Story Chains** (`crimson_letter_conclave`, `shadow_cipher`, `seven_seals_inquiry`, `blackfen_winter_granary`): all `4/4` verified across Stages 1→2→3 with prerequisite enforcement, reload continuity, and duplicate rejection.
- **Recurring Condition Templates (`23` registered):** `8` stress-triggered templates verified for deterministic cooldown suppression, post-cooldown re-eligibility, same-day idempotency, and bounded history (`240` cap; observed `162`, `worldEvents = 0`).
- **Save Compatibility:** Legacy v4 hydration passed, malformed JSON failed closed, future schema v5 failed closed, unread alerts preserved across reload.

---

## 5. Full 5-Year (1,800-Day) Multi-Domain Campaign Matrix (`2 Seeds × 2 Policies`)

All 4 runs executed `1,800` days (`43,200` hours; `5` complete 4-season years) through real `GameSimulation` with **`firstInvariantFailure: null`** and **`0` hard invariant violations**:

| Seed / Policy | Wall Clock | Dilemmas (Leg / Auth / Rec) | Domains (Econ / Pol / Mil / NPC) | Final Day 1,800 (`fp`, `SM`, `Grain`, `Leg`, `Elec`, `Mor`, `Inst`, `Reg`, `Unr`, `Flow`) | Net 5-Year Treasury & Grain Attribution |
|---|---:|---:|---:|---|---|
| `424242` / `compact_stewardship` | `217.0 s` | `723` (`29/472/222`) | `232 / 189 / 140 / 162` | `2a6d9382` · `863 SM` · `202.99 t` · `Leg 77` · `Elec 5` · `Mor 65` · `Inst 80.91` · `Reg 89.66` · `Unr 16.69` · `Flow 0.867` | Treasury `-37,637 SM` (dec `-30,705`, led `-6,932`); Grain `-1,697.01 t` (dec `-1,443.43 t`) |
| `424242` / `iron_sovereignty` | `218.6 s` | `729` (`29/472/228`) | `253 / 214 / 159 / 103` | `696ed13b` · `9,524 SM` · `0.00 t` · `Leg 74` · `Elec 2` · `Mor 56` · `Inst 79.33` · `Reg 84.01` · `Unr 19.22` · `Flow 0.675` | Treasury `-28,976 SM` (dec `-20,435`, led `-8,541`); Grain `-1,900.00 t` |
| `919191` / `compact_stewardship` | `218.8 s` | `724` (`29/472/223`) | `232 / 189 / 140 / 163` | `0370b428` · `9,139 SM` · `0.00 t` · `Leg 77` · `Elec 5` · `Mor 66` · `Inst 80.85` · `Reg 89.98` · `Unr 16.69` · `Flow 0.900` | Treasury `-29,361 SM` (dec `-31,795`, led `+2,434`); Grain `-1,900.00 t` (dec `-1,391.17 t`) |
| `919191` / `iron_sovereignty` | `215.4 s` | `731` (`29/472/230`) | `253 / 215 / 161 / 102` | `6c2a58f8` · `618 SM` · `178.01 t` · `Leg 75` · `Elec 2` · `Mor 55` · `Inst 79.22` · `Reg 84.11` · `Unr 19.02` · `Flow 0.675` | Treasury `-37,882 SM` (dec `-24,985`, led `-12,897`); Grain `-1,721.99 t` (dec `-746.51 t`) |

### 5.1 Five-Domain Checkpoint Progression (`424242 / compact_stewardship`)
| Checkpoint | Fingerprint | Economy (`SM` / `Grain`) | Politics (`Leg` / `Elec`) | Military (`Mor` / `Fat`) | Institutions (`Health`) | Regional Systems (`Stab` / `Unr` / `Flow`) | Autonomous NPCs (`Act` / `Causal`) |
|---:|---|---|---|---|---|---|---|
| Day `90` | `32fcdadd` | `67,737 SM` / `1,778.79 t` | `96` / `3` | `100` / `0` | `81.46` | `90.11` / `14.29` / `0.817` | `178` / `120` |
| Day `360` | `6335da3e` | `36,765 SM` / `1,464.15 t` | `96` / `4` | `100` / `0` | `86.28` | `90.28` / `10.93` / `0.967` | `180` / `120` |
| Day `720` | `520a37e3` | `5,123 SM` / `790.49 t` | `87` / `5` | `100` / `0` | `83.99` | `90.40` / `13.03` / `0.967` | `180` / `120` |
| Day `1,080` | `f61692b8` | `971 SM` / `81.60 t` | `81` / `4` | `97` / `0` | `81.28` | `89.94` / `16.44` / `0.900` | `180` / `120` |
| Day `1,440` | `fbcb995a` | `8,779 SM` / `0.11 t` | `77` / `4` | `100` / `0` | `81.41` | `89.80` / `16.24` / `0.933` | `180` / `120` |
| Day `1,800` | `2a6d9382` | `863 SM` / `202.99 t` | `77` / `5` | `65` / `0` | `80.91` | `89.66` / `16.69` / `0.867` | `180` / `120` |

### 5.2 Cross-Policy Divergence at Day 1,800 (`compact_stewardship` minus `iron_sovereignty`)
Both seeds diverged across **all 6 simulation domains** (`campaign`, `economy`, `military`, `politics`, `livingRealm`, `npcMemories`), proving sustained strategic differentiation across 5 full years:
- **Seed `424242`:** Treasury `-8,661 SM`, Grain `+202.99 t`, Legitimacy `+3`, Elector Support `+3` (`5` vs `2`), Black Banner Morale `+9`, Institution Health `+1.58`, Regional Stability `+5.65`, Unrest Avg `-2.53`.
- **Seed `919191`:** Treasury `+8,521 SM`, Grain `-178.01 t`, Legitimacy `+2`, Elector Support `+3` (`5` vs `2`), Black Banner Morale `+11`, Institution Health `+1.63`, Regional Stability `+5.87`, Unrest Avg `-2.33`.

### 5.3 Explicit Drift Classifications (All 4 Runs)
- `legitimate_campaign_consequence` (`treasurySM`): Multi-year fiscal expenditure tracked cleanly to player decision outlays plus economic ledger drift; temporary shortfalls recovered without NaN, overflow, or lockup.
- `legitimate_campaign_consequence` (`settlement_stability`): Seasonal unrest/scarcity cycles remained bounded and reactive (`unrestAvg` stayed within `[10.58, 42.92]` across all 4 runs).
- `long_term_balance_warning` (`military_readiness`): Late-campaign multi-winter grain exhaustion under sustained pressure dropped `blackBannerMorale` to `13` (`compact_stewardship`) / `10` (`iron_sovereignty`) before recovering to `55–66` by Day 1,800 (recorded honestly as a long-term balance observation, not suppressed by synthetic clamps).

---

## 6. Deterministic Save/Load Continuation Parity (All 6 Checkpoints + Mid-Season + Post-Event)

Every single checkpoint required by Issue #50 (`90`, `360`, `720`, `1080`, `1440`, `1800`) plus mid-season (`150`) and post-consequential-event mid-hour (`10`) passed with **`firstDivergence: null`**, **6/6 domain hash parity**, and **bit-for-bit serialized snapshot `SHA-256` equality** (`allSixCheckpointsVerified: true`):

| Continuation | Seed / Policy | Horizon | Decisions | Restore Parity (`alerts` / `npcAct` / `causal` / `cooldowns`) | Final 6-Domain Hash | Serialized Snapshot SHA-256 Match |
|---|---|---:|---:|---|---|---|
| Post-event mid-hour `d10 → d360` | `424242` / `iron_sovereignty` | `350 d` | `195` | `2` / `53` / `70` / `4` (`6/6` domains) | `244fa6837a823677` | **EXACT** (`9d4c2029e59ea0e1...`) |
| Checkpoint `d90 → d1800` | `424242` / `compact_stewardship` | `1,710 d` | `671` | `9` / `178` / `120` / `14` (`6/6` domains) | `2a6d9382bc236f26` | **EXACT** (`e26469f581009c82...`) |
| Mid-season `d150 → d360` | `919191` / `compact_stewardship` | `210 d` | `116` | `9` / `179` / `120` / `14` (`6/6` domains) | `8a1f21b82007fa3c` | **EXACT** (`73decb3ca2677c9b...`) |
| Checkpoint `d360 → d1800` | `424242` / `iron_sovereignty` | `1,440 d` | `527` | `9` / `180` / `120` / `15` (`6/6` domains) | `696ed13ba7602f77` | **EXACT** (`dbc562c6c1edd9d6...`) |
| Checkpoint `d720 → d1800` | `919191` / `compact_stewardship` | `1,080 d` | `321` | `9` / `180` / `120` / `16` (`6/6` domains) | `0370b42834d51a1c` | **EXACT** (`07a9f163abd42f3f...`) |
| Checkpoint `d1080 → d1800` | `919191` / `iron_sovereignty` | `720 d` | `124` | `9` / `180` / `120` / `18` (`6/6` domains) | `6c2a58f81f104c4c` | **EXACT** (`8c702ad76a6f1170...`) |
| Checkpoint `d1440 → d1800` | `424242` / `compact_stewardship` | `360 d` | `46` | `9` / `180` / `120` / `17` (`6/6` domains) | `2a6d9382bc236f26` | **EXACT** (`e26469f581009c82...`) |
| Terminal restore `d1800 → d1800` | `424242` / `iron_sovereignty` | `0 d` | `0` | `9` / `180` / `120` / `17` (`6/6` domains) | `696ed13ba7602f77` | **EXACT** (`dbc562c6c1edd9d6...`) |

---

## 7. Closure Verdict

**Phase 2.2B Status: CLOSED & VERIFIED (5 Complete 360-Day Years / 1,800 Days).**  
All Issue #50 acceptance criteria—5 complete campaign years across 2 fixed seeds and 2 contrasting policies, 5-domain causal accounting, genuine autonomous NPC action divergence, 20-chain (`16` authored + `4` legacy) reconciliation, bounded history/recurrence verification, and bit-for-bit deterministic save/load continuation across all 6 checkpoints (`90, 360, 720, 1080, 1440, 1800`) plus mid-season and post-event boundaries—are verified by reproducible automated tests and JSON evidence artifacts.
