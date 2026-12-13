# Phase 2.2B — Full Multi-Year Causal Balance, State Drift & Campaign Integrity Audit Report

**Phase:** 2.2B (Full Multi-Year Causal Balance, State Drift & Campaign Integrity Audit)  
**Audit Date:** 2026-12-13  
**Repository Commit SHA:** `unavailable (workspace snapshot without .git metadata)`  
**Runtime:** Node.js `v22.23.5` (4-core `node:worker_threads` parallel multi-year audit, zero external runtime dependencies)  
**Test Commands Executed:**
- `npm run lint` (`node scripts/lint-game.mjs`)
- `node --test tests/phase-2-2b-causal-experiments.test.mjs` (`5/5` passed, `55.5 s`)
- `node --test tests/phase-2-2b-multiyear-audit.test.mjs` (`1/1` passed, `333.4 s` wall-clock across 4 parallel cores)
- JSON evidence artifacts:
  - `${RUNNER_TEMP || os.tmpdir()}/phase-2-2b-causal-audit-results.json`
  - `${RUNNER_TEMP || os.tmpdir()}/phase-2-2b-experiments-results.json`

---

## 1. Frozen Canon & Architecture Gate (Gate A)

All non-negotiable Phase 2.2B entry invariants passed on the live codebase before and after root-cause defect remediation:

| Gate Check | Measured Value | Status |
|---|---:|---|
| Total event deck size (`DILEMMA_EVENTS.length`) | `500` | PASS (frozen) |
| Total choice options across all events | `1,500` | PASS (frozen) |
| Ordered 3-stage authored story arcs (`AUTHORED_STORY_ARCS.length`) | `16` | PASS (frozen) |
| Save schema version (`SAVE_SCHEMA_VERSION`) | `4` | PASS (frozen) |
| Eldar Garamov canonical honour (`attributes.honour` / `personality.honour`) | `100` / `100` | PASS (`ELDAR_GARAMOV_CANON.md`) |
| Runtime dependencies (`package.json`) | `0` | PASS (pure-2D, zero runtime npm deps) |

---

## 2. Root-Cause Defect Uncovered & Fixed (Section 8)

During Section 7 full remaining-campaign deterministic continuation verification (`verifyRemainingCampaignContinuation`), Phase 2.2B detected a genuine persistence defect in `game/engine-core.js`:

### Root Cause
1. **`state.alerts` was omitted from `importSnapshot()`** (`game/engine-core.js`, lines 3068–3074): Saving and reloading a campaign silently dropped all pending and unread player alerts (such as `"Odran Voss: Cipher Anomaly"` and dynasty/living-realm notifications rendered by `game/ui-chrome.js`).
2. **Initial-state vs. migrated-snapshot top-level schema skew**: `createInitialState()` left `meta.migratedFromVersion`, `worldEvents`, `pendingBattleAftermath`, and `lastResolvedBattleAftermath` uninitialized (`undefined`), whereas `importSnapshot()` and `migrateSaveStateToV4()` explicitly hydrated them (`null` / `[]`), causing serialized snapshot SHA-256 mismatch between uninterrupted runs and restored continuations even when authoritative 6-domain fingerprints matched.

### Fix & Regression Coverage
- **Fixed in `game/engine-core.js`**:
  - Restored `this.state.alerts` in `importSnapshot()` (bounded to the existing 24-entry cap and shallow-cloned per alert object).
  - Initialized `meta.migratedFromVersion: null`, `worldEvents: []`, `pendingBattleAftermath: null`, and `lastResolvedBattleAftermath: null` in `createInitialState()`.
- **Regression test added in `tests/phase-2-2b-causal-experiments.test.mjs`** (Section 7B): injects an unread alert (`reg_unread_alert_p22b`), verifies survival across `exportSnapshot()` → `loadFromSnapshot()`, continues both instances for 14 days, and asserts bit-for-bit serialized snapshot SHA-256 equality (`hashB === hashA`).
- **No synthetic clamps were added** anywhere in the simulation or audit harness.

---

## 3. Controlled Player-Decision Experiments (Section 4)

All 4 experiments began from an identical seed (`424242`) Day-5 snapshot (`startingFullHash = 164a4cc55a25c301`), resolved a single real live-deck dilemma through `RESOLVE_DILEMMA` with full before/after causal attribution, and advanced `30` and `90` days with zero direct state mutation:

| Experiment | Event ID & Title | Option A vs. Option B | Immediate Direct Mutations | Day +30 & Day +90 Measured Divergence |
|---|---|---|---|---|
| **1. Economic** (`economic_relief_vs_extraction`) | `evt_goldmere_grain_convoy` (*Blocked Grain Barges Below Blackfen Bridge*) | `escort_vanguard` vs. `confiscate_toll` | **A:** `treasurySM -400` (`39580→39180`), `grainStoresT +220`, `honour +6`, Elsbeth trust `+24`. **B:** `treasurySM +650` (`39580→40230`), `grainStoresT +180`, `dread +8`, `mercy -5`. | **+30d:** SM `45529` vs `46579`, Grain `1808.21t` vs `1768.78t`, Legitimacy `81` vs `80`. **+90d:** SM `40592` vs `43442`, Legitimacy `80` vs `79`, Honour `48` vs `42`, Dread `18` vs `26`. |
| **2. Political / Institutional** (`political_consultative_vs_coercive`) | `evt_authored_political_001` (*The Fourth Seal Arrives Before the Quorum*) | `evt_authored_political_001_charter` vs. `evt_authored_political_001_force` | **A:** `honour +4`, `legality +6`, Valedorn unrest `-1`, guild health `+1`, Harlan trust `+32`. **B:** `legality -2`, `dread +6`, `mercy -2`, Valedorn unrest `+3`, tradeIntegrity `-6`, guild health `-2`, route flow `-0.01`, compliance `-2`, legitimacy `-2`. | **+30d:** Legitimacy `81` vs `79`, Legality `62` vs `54`, Dread `18` vs `24`. **+90d:** Legitimacy `80` vs `78`, 5 of 6 domains diverged (`campaign`, `economy`, `politics`, `livingRealm`, `npcMemories`). |
| **3. Military / Logistical** (`military_restrained_vs_mobilization`) | `evt_authored_political_017` (*The Frontier Council Disputes Its Own Minutes*) | `evt_authored_political_017_charter` vs. `evt_authored_political_017_balance` | **A:** `honour +4`, `legality +6`, Black Banner morale `+1`, Rimegard readiness `+2`, watchworks `+1`, Roderic trust `+6`. **B:** `treasurySM -150`, morale `+2`, Rimegard readiness `+6`, manpower `+14`, watchworks `+6`, walls `+3`, Garam warExhaustion `-2`. | **+30d:** SM `45929` vs `45779`, Legitimacy `81` vs `80`, Unrest avg `11.55` vs `11.43`. **+90d:** SM `31992` vs `31842`, Legitimacy `80` vs `79`, Institution health avg `80.94` vs `80.97`. |
| **4. NPC Ambition + Epistemic Isolation + Save/Load** (`npc_ambition_support_vs_frustrate`) | `evt_authored_political_004` (*The Regency Ledger Has Two Dates*) | `evt_authored_political_004_balance` vs. `evt_authored_political_004_charter` | Target NPC `isolde_valemont` (`dynastic_security` goal): **A:** `94→95 (+1)`, trust `+13`, treasury `-225`. **B:** `94→88 (-6)`, trust `+19`, `honour +6`, `legality +9`. | **Epistemic isolation:** Uninformed distant NPC `darius_varkhan` showed `sameDayGoalUnchangedA = true` and `sameDayGoalUnchangedB = true`. **Save/Load:** Isolde goal weights (`95` vs `88`) preserved identically across reload. **+90d:** Legitimacy `79` vs `81`, SM `31767` vs `31992`. |

---

## 4. Multi-Year Full-Campaign Audit (4 Campaigns × 1,460 Days)

All 4 campaigns completed `1,460` continuous days (4 full 360-day years + 20-day Year-5 tail), observing all 4 seasons (`Late Autumn`, `Deep Winter`, `Late Winter`, `High Summer`) in each of Years 1–4, with **zero invariant violations** (`firstInvariantFailure: null`) across every daily tick.

### 4.1 Campaign Resolution & Accounting Totals

| Seed | Policy | Wall Time | Resolved Dilemmas | Source Breakdown (Legacy / Authored / Recurring / Unknown) | Domain Breakdown (Econ / Pol / Mil / NPC) | Treasury Net (Decision / Ledger) | Grain Net (Decision) |
|---:|---|---:|---:|---|---|---|---|
| `424242` | `compact_stewardship` | `169.3 s` | `679` | `29 / 472 / 178 / 0` | `216 / 175 / 137 / 151` | `-33,301 SM` (`-29,285` / `-4,016`) | `-1,800.72 t` (`-1,184.94 t`) |
| `424242` | `iron_sovereignty` | `173.5 s` | `685` | `29 / 472 / 184 / 0` | `239 / 199 / 154 / 93` | `-29,698 SM` (`-16,045` / `-13,653`) | `-1,900.00 t` (`-917.37 t`) |
| `919191` | `compact_stewardship` | `173.4 s` | `678` | `29 / 472 / 177 / 0` | `216 / 174 / 136 / 152` | `-34,166 SM` (`-29,135` / `-5,031`) | `-1,813.09 t` (`-1,121.17 t`) |
| `919191` | `iron_sovereignty` | `173.3 s` | `687` | `29 / 472 / 186 / 0` | `239 / 199 / 157 / 92` | `-27,947 SM` (`-21,015` / `-6,932`) | `-1,900.00 t` (`-638.72 t`) |

### 4.2 Checkpoint Trajectories (Days 90, 365, 730, 1095, 1460)

| Seed / Policy | Day | Season | Treasury (SM) | Debt | Grain (t) | Legitimacy | Electors | Morale | Mobilized | Unrest Avg | Route Flow | Inst. Health | History / Cooldowns | Checksum8 |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| `424242` / `compact_stewardship` | 90 | Deep Winter | 67,737 | 0 | 1,778.79 | 96 | 3 | 100 | 221 | 14.29 | 0.817 | 81.46 | 49 / 14 | `32fcdadd` |
| `424242` / `compact_stewardship` | 365 | Late Autumn | 37,645 | 0 | 1,427.85 | 96 | 4 | 100 | 221 | 10.83 | 0.967 | 86.32 | 197 / 15 | `c9dd1145` |
| `424242` / `compact_stewardship` | 730 | Late Autumn | 6,643 | 0 | 720.66 | 89 | 5 | 100 | 221 | 12.85 | 0.967 | 84.21 | 240 / 16 | `339d75c1` |
| `424242` / `compact_stewardship` | 1095 | Late Autumn | 3,931 | 0 | 192.95 | 84 | 4 | 100 | 221 | 15.70 | 0.933 | 81.53 | 240 / 17 | `cbdc0503` |
| `424242` / `compact_stewardship` | 1460 | Late Autumn | 5,199 | 0 | 99.28 | 80 | 4 | 100 | 178 | 15.55 | 0.933 | 81.59 | 240 / 17 | `ad33213b` |
| `424242` / `iron_sovereignty` | 90 | Deep Winter | 44,877 | 0 | 1,559.34 | 92 | 2 | 100 | 221 | 14.51 | 0.817 | 81.40 | 49 / 13 | `d9edb8f2` |
| `424242` / `iron_sovereignty` | 365 | Late Autumn | 7,481 | 0 | 1,527.26 | 73 | 2 | 100 | 221 | 11.88 | 0.899 | 85.72 | 206 / 15 | `477d2452` |
| `424242` / `iron_sovereignty` | 730 | Late Autumn | 9,662 | 0 | 30.00 | 58 | 2 | 80 | 221 | 20.29 | 0.675 | 79.20 | 240 / 16 | `db41ca83` |
| `424242` / `iron_sovereignty` | 1095 | Late Autumn | 3,314 | 0 | 91.75 | 76 | 2 | 84 | 179 | 18.95 | 0.675 | 79.37 | 240 / 17 | `906afff7` |
| `424242` / `iron_sovereignty` | 1460 | Late Autumn | 8,802 | 0 | 0.00 | 75 | 2 | 58 | 190 | 19.31 | 0.675 | 79.25 | 240 / 17 | `b6afd46c` |
| `919191` / `compact_stewardship` | 90 | Deep Winter | 68,102 | 0 | 1,645.89 | 96 | 3 | 100 | 221 | 14.34 | 0.883 | 81.49 | 50 / 14 | `99a7df62` |
| `919191` / `compact_stewardship` | 365 | Late Autumn | 30,080 | 0 | 1,597.17 | 96 | 4 | 100 | 221 | 10.88 | 0.967 | 86.30 | 197 / 15 | `88e43f75` |
| `919191` / `compact_stewardship` | 730 | Late Autumn | 6,118 | 0 | 600.88 | 87 | 5 | 100 | 221 | 13.41 | 0.967 | 83.27 | 240 / 16 | `a0763f6a` |
| `919191` / `compact_stewardship` | 1095 | Late Autumn | 8,544 | 0 | 156.59 | 85 | 5 | 100 | 221 | 15.17 | 0.967 | 82.21 | 240 / 17 | `b8386032` |
| `919191` / `compact_stewardship` | 1460 | Late Autumn | 4,334 | 0 | 86.91 | 79 | 4 | 83 | 148 | 16.19 | 0.933 | 80.91 | 240 / 17 | `3c35c417` |
| `919191` / `iron_sovereignty` | 90 | Deep Winter | 45,242 | 0 | 1,425.42 | 92 | 2 | 100 | 221 | 14.72 | 0.883 | 81.30 | 49 / 13 | `b2305874` |
| `919191` / `iron_sovereignty` | 365 | Late Autumn | 3,880 | 0 | 1,110.72 | 70 | 2 | 100 | 221 | 12.72 | 0.933 | 85.43 | 206 / 16 | `e66be599` |
| `919191` / `iron_sovereignty` | 730 | Late Autumn | 3,797 | 0 | 57.51 | 60 | 2 | 84 | 221 | 19.78 | 0.675 | 79.35 | 240 / 18 | `a92d36dc` |
| `919191` / `iron_sovereignty` | 1095 | Late Autumn | 5,388 | 0 | 25.82 | 78 | 2 | 99 | 173 | 19.22 | 0.675 | 79.30 | 240 / 18 | `46f528ef` |
| `919191` / `iron_sovereignty` | 1460 | Late Autumn | 10,553 | 0 | 0.00 | 75 | 2 | 48 | 199 | 19.35 | 0.675 | 79.25 | 240 / 18 | `b48dfa5d` |

### 4.3 Paired Policy Causal Divergence (Day 1,460)

Across both seeds, all 6 authoritative state domains (`campaign`, `economy`, `military`, `politics`, `livingRealm`, `npcMemories`) diverged cleanly in causally explainable directions (`compact_stewardship` minus `iron_sovereignty`):

| Seed | Diverged Domains | Treasury Delta | Grain Delta | Legitimacy Delta | Electors Delta | Banner Morale Delta | Unrest Avg Delta |
|---:|---|---:|---:|---:|---:|---:|---:|
| `424242` | `6 / 6` | `-3,603 SM` | `+99.28 t` | `+5` (`80` vs `75`) | `+2` (`4` vs `2`) | `+42` (`100` vs `58`) | `-3.76` (`15.55` vs `19.31`) |
| `919191` | `6 / 6` | `-6,219 SM` | `+86.91 t` | `+4` (`79` vs `75`) | `+2` (`4` vs `2`) | `+35` (`83` vs `48`) | `-3.16` (`16.19` vs `19.35`) |

---

## 5. Drift, Collapse & Feedback-Loop Classification (Objective C)

Every campaign's multi-year trajectory was classified strictly using the 6 mandatory Phase 2.2B taxonomy buckets:

| Classification Category | Observed Count Across 4 Campaigns | Finding & Root-Cause Notes |
|---|---:|---|
| `confirmed_invariant_violation` | `0` | Zero invariant violations across `5,840` total simulated campaign-days (`4 × 1,460`). |
| `confirmed_accounting_or_causal_inconsistency` | `0` | All treasury and grain net flows reconcile cleanly between decision deltas and daily economic ledger ticks. |
| `demonstrated_runaway_feedback_loop` | `0` | Unrest avg bounded in `[10.60, 42.92]`, history strictly capped at `240`, cooldown keys stable at `17–18`. |
| `long_term_balance_warning` | `4` (`military_readiness`) | Observed transient late-campaign Black Banner morale troughs (`min = 10–13`) during severe winter grain depletion (`grainStoresT → 0` under `iron_sovereignty` and late Year 4 under `compact_stewardship`), with partial or full recovery (`48–100` by Day 1,460). Flagged honestly as a balance tuning observation rather than masked with artificial clamps. |
| `legitimate_campaign_consequence` | `8` (`treasurySM`, `settlement_stability`) | Sustained fiscal drawdowns under heavy relief (`compact_stewardship`) vs. higher reserves and unrest/morale strain under extraction (`iron_sovereignty`) reflect authentic strategic trade-offs. |
| `unresolved_evidence_gap` | `0` | All 6 domains, 16 arcs, 23 recurring templates, and 6 save/load continuations were directly instrumented. |

---

## 6. Story Arcs & Recurring Templates Audit (Section 6)

- **All `16 / 16` ordered 3-stage `AUTHORED_STORY_ARCS` passed**:
  - Stage-2 prerequisite rejection verified both before and after `exportSnapshot()` → `loadFromSnapshot()`.
  - Paired Stage-1 divergent choices produced distinct persisted `authoredEventOutcomes` records.
  - Observed Stage-1 outcomes survived save/load between Stage 1 and Stage 2.
  - Stage 1 and Stage 3 duplicate resolutions were rejected (`status: 'duplicate'`).
- **All `23` `CAMPAIGN_EVENT_TEMPLATES` audited**:
  - `8` templates (`granary_pressure`, `treasury_liquidity`, `settlement_unrest`, `trade_route_disruption`, `elector_alignment`, `npc_ambition_petition`, `frontier_settlement_scarcity`, `administrative_debt`) triggered under the generic stress fixture, verified stable `dilemma:<key>` cooldown storage, mid-cooldown suppression, post-cooldown re-eligibility, and zero cooldown-key proliferation across repeated resolutions.
  - The remaining `15` templates require specific runtime predicates (e.g., active frontier siege, polity war exhaustion, curfew/rationing aftermath flags, or harvest surplus) and stayed cleanly dormant when those predicates were absent.
  - Same-day idempotency (`tickCampaignWorldEvents` called twice daily over 320 consecutive days) emitted `0` duplicate incidents, with history bounded at `162 / 240` (`CAMPAIGN_EVENT_HISTORY_LIMIT = 240`).

---

## 7. Full Remaining-Campaign Save/Load Continuation & Compatibility (Section 7)

All **6** full remaining-campaign continuations matched their uninterrupted parent campaigns with **exact authoritative 6-domain fingerprint parity, exact decision transcript parity, exact RNG call count parity, and bit-for-bit serialized snapshot SHA-256 parity** (`firstDivergence: null`):

| Seed / Policy | Resume → Target | Days Continued | Post-Event Mid-Hour? | Decisions Matched | Final Full Hash | Final Serialized Snapshot SHA-256 | Parity |
|---|---|---:|---|---:|---|---|---|
| `424242` / `compact_stewardship` | `d90 → d1460` | `1,370` | No (`hour 6`) | `627` | `ad33213bccd864c7` | `a44ab66d8b23ee36dec086ba0b48a10e...` | EXACT |
| `424242` / `iron_sovereignty` | `d365 → d1460` | `1,095` | No (`hour 6`) | `480` | `b6afd46cb33241b0` | `9d33d2dad1f522a479b81c871583a1e9...` | EXACT |
| `919191` / `compact_stewardship` | `d730 → d1460` | `730` | No (`hour 6`) | `270` | `3c35c417e957bedb` | `7c146a84658761a6bdb4f6861a8d6dd9...` | EXACT |
| `919191` / `compact_stewardship` | `d150 → d365` (mid-season) | `215` | No (`hour 6`) | `119` | `88e43f7575168459` | `835fd895955b6ca3b3a63fea7153389b...` | EXACT |
| `919191` / `iron_sovereignty` | `d1095 → d1460` | `365` | No (`hour 6`) | `71` | `b48dfa5d19dc3a21` | `3ff3d0b60666c9a24c1d49e87cab4d58...` | EXACT |
| `424242` / `iron_sovereignty` | `d10 → d365` (post-event) | `355` | Yes (`hour 0`) | `198` | `477d245248d21cfe` | `d8ebe24eb47691c1b3e2571d9d1b84c4...` | EXACT |

### Legacy & Fail-Closed Compatibility
- Legacy schema-v4 snapshots missing optional newer keys (`eventEcosystem`, `politics.authoredEventOutcomes`) hydrated cleanly to valid schema v4 (`validateInvariants().ok === true`).
- Malformed JSON snapshots threw fail-closed parse errors.
- Unsupported future schema v5 snapshots failed closed (`futureSchemaV5FailClosed: true`).
- Unread alerts survived `exportSnapshot()` → `loadFromSnapshot()` (`unreadAlertsPreservedAcrossReload: true`).
