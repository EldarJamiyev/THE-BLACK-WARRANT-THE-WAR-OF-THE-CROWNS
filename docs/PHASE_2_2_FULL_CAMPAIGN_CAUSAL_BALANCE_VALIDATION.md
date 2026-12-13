# Phase 2.2 — Full-Campaign Causal Balance & Stress Validation

**Status:** Runtime validation complete — see `docs/PHASE_2_2_VALIDATION_REPORT.md` (Phase 2.2A baseline) and `docs/PHASE_2_2B_CAUSAL_BALANCE_AUDIT_REPORT.md` (Phase 2.2B multi-year causal balance, state drift, controlled experiments, and full remaining-campaign continuation audit).  
**Scope:** Existing 500-event ecosystem only.  
**Hard constraint:** Do not expand the event library during this phase.

## 1. Objective and completion standard

Phase 2.1 differentiated the consequences of authored event choices. Phase 2.2 must establish that those consequences remain coherent when the full simulation runs continuously across multiple seasons and years.

The target is not merely that individual event handlers return valid deltas. The target is a campaign in which:

- the same initial state, seed, and player decision transcript produce the same authoritative campaign state;
- materially different choices produce distinct, causally explainable long-term outcomes;
- economy, treasury, debt, food, settlement conditions, institutions, political legitimacy, military readiness, manpower, routes, and NPC goals remain within their actual domain invariants;
- story-arc eligibility, branch prerequisites, recurrence, cooldowns, and duplicate guards remain correct under sustained event pressure;
- saving and reloading at arbitrary campaign checkpoints does not alter subsequent outcomes.

**Phase 2.2 is complete only when the full simulation, not just the event subsystem, passes the multi-year validation matrix in this document.** A documentation merge or an isolated million-day event-engine test is not evidence that this milestone has passed.

## 2. Verified baseline and remaining gap

The following coverage exists on `main` and should be extended rather than replaced:

| Existing source | Verified coverage | What it does not establish by itself |
|---|---|---|
| `tests/authored-event-expansion.test.mjs` | Exactly 472 authored expansions; 500-event deck total; 1,500 choice options; 16 ordered three-stage arcs; branch prerequisites; observed prior outcomes after save/load; deterministic consequence application and duplicate rejection. | Multi-year interaction between player choices and the continuously running economy, politics, military, settlement, route, and NPC systems. |
| `tests/campaign-event-engine.test.mjs` | Conditional recurring templates; state-derived incidents; cooldown and bounded history; legacy state hydration; deterministic sequence checks; a one-million-day event-engine loop. | The million-day loop calls the campaign-event subsystem directly against a small fixture state. It is not a million-day `GameSimulation` campaign and does not exercise the complete economy, military, NPC, or settlement systems. |
| `tests/game-simulation.test.mjs` — test 13 | A full 365-day simulation using 8,760 hourly ticks, finite-value checks, population bounds, and snapshot round-trip. | Scripted resolution of the complete event ecosystem and multi-year decision-branch comparison. |
| `tests/game-simulation.test.mjs` — test 107 | A 90-day simulation, invariant validation, bounded causal history, and save/reload. | Multi-season decision-driven causal balance. |
| `tests/game-simulation.test.mjs` — test 111 | A 365-day seasonal cycle, simulation invariants, bounded histories, and save/reload. | Multiple-year continuation parity after restoring at intermediate checkpoints. |
| `tests/game-simulation.test.mjs` — test 178 | Identical-seed 40-day parity, 90-day bounded continuation, persistence round-trip, and living-world checks. | Long-horizon divergence between intentionally different player choices across all major campaign domains. |

The gap is therefore specific: combine real event resolution with the continuously advancing full campaign, run beyond one year, compare controlled decision branches, and prove deterministic continuation through intermediate save/load checkpoints.

## 3. Scope and non-goals

### In scope

- Existing legacy and authored events, including the existing 500-event deck and its 1,500 choices.
- Existing authored consequence profiles and their settlement, polity, institution, military, trade-route, and NPC-goal effects.
- Existing recurring campaign events, incident generation, recurrence keys, cooldowns, and history limits.
- Existing story-arc chains and their choice-specific prerequisites and observed-outcome context.
- Existing daily/hourly simulation orchestration, authoritative fingerprints, invariant validation, and save schema v4 behavior.
- Measurement, calibration, and regression tests for long-term causal behavior.

### Explicitly out of scope

- Adding events, choices, arc stages, or recurrence templates to increase content counts.
- Rewriting the event architecture or introducing a parallel simulation engine.
- Resetting or silently normalizing campaign values merely to make a stress test pass.
- Artificially forcing two different choices to produce unrelated state changes simply to satisfy a difference assertion.
- Changing canon, world geography, map assets, 2D rendering, or save schema without a demonstrated compatibility requirement.

## 4. Full-campaign test harness

Build the harness around the existing `GameSimulation`, real command path, and authoritative state. Do not mutate internal state directly to simulate a player decision.

### 4.1 Deterministic campaign setup

For every scenario:

1. Construct `GameSimulation` using an explicit fixed seed.
2. Capture the normalized initial snapshot and authoritative six-domain fingerprint.
3. Advance through the normal campaign orchestration path using the same day/hour semantics as gameplay.
4. When a real dilemma becomes active, select a valid option through `RESOLVE_DILEMMA` (or the existing authoritative command interface). Record the actual event ID, day, option ID, and result.
5. Let the normal simulation tick process all downstream consequences. Do not directly write treasury, settlement, NPC, polity, route, or military fields from the test harness.
6. Capture periodic checkpoints, metrics, invariant results, and fingerprints without changing simulation state.

The decision controller may be scripted for reproducibility, but it must choose from options actually produced by the live event system. It must never fabricate events or effect payloads.

### 4.2 Duration tiers

| Tier | Duration | Purpose | Required use |
|---|---:|---|---|
| Focused regression | 90 days | Fast diagnosis of a specific consequence or regression. | Local development and focused tests. |
| Full-year regression | 365 days | Preserve existing four-season coverage while exercising real decisions. | Pull-request gate. |
| Multi-year campaign | At least 1,460 days (four complete years) | Validate repeated seasons, compounding consequences, NPC ambition drift, recurrence, and sustained state boundaries. | Phase 2.2 completion gate. |
| Extended soak | Longer than four years when runtime permits | Detect slow accumulation, recurring-event pathologies, and persistence growth. | Extended/manual validation; report duration and actual runtime. |

A one-million-day event-engine-only test remains useful as a bounded subsystem stress test, but it cannot substitute for the multi-year campaign tier.

### 4.3 Scenario branches

Use paired branches that begin from the same seed and the same initial snapshot. Change only the selected player choices at documented decision points.

At minimum, include controlled choice contrasts in each of these areas:

| Branch family | Contrast to exercise | Expected causal surface |
|---|---|---|
| Economic | A reserve-preserving / relief-oriented choice versus a revenue- or extraction-oriented alternative, using real available options. | Treasury, debt, grain, scarcity, trade, settlement welfare, and downstream political pressure. |
| Political / institutional | A negotiated, consultative, or procedurally accountable choice versus a coercive or unilateral alternative, where those options genuinely exist. | Legitimacy, compliance, institution health, authority, faction posture, unrest, and NPC trust or ambition. |
| Military | A restrained/logistics-preserving choice versus a mobilization or coercive-security alternative, where supported by the event. | Readiness, fatigue, manpower, reserves, route supply, settlement strain, and war exhaustion. |
| NPC ambition | Choices that support, constrain, reward, or frustrate a named NPC's actual goal. | Goal-stack weights, agent priorities, commitments, relationships, later actions, and arc availability. |

Do not assume every event offers every contrast. Select eligible events by inspecting their real choice records. Record the chosen event and option IDs in the campaign transcript so the test remains tied to the actual content.

For each pair, the selected choice must create a measurable difference in its directly targeted state. Any later difference must be traceable through actual causal records, not merely correlated by timing. Unrelated domains are allowed to remain identical.

### 4.4 Repeated runs and seeds

Use multiple fixed seeds and the same scenario transcript per seed. Keep each seed/scenario pair reproducible and identify it in test output. At least two independent seeds must complete the multi-year tier before the milestone is declared stable.

The test report must print the seed, scenario, campaign duration, resolved event/choice count, checkpoint day, and final authoritative fingerprint. Do not replace actual results with hard-coded expected telemetry.

## 5. Causal balance and state-boundary validation

### 5.1 Validate actual domain invariants

Use the existing invariant validator and the authoritative mutation paths as the baseline. Build a field-level inventory from the real state schema and mutation code before adding any new thresholds.

At minimum, validate:

- **Economy:** treasury and debt remain finite; debt and non-negative resources remain non-negative; food stores respect the actual storage-capacity rules; recurring fiscal changes are explainable.
- **Politics and institutions:** legitimacy, compliance, institutional condition, and other normalized fields remain within their established ranges; faction and pact states remain internally consistent.
- **Military:** readiness, fatigue, morale, manpower, reservists, supply, and force totals remain finite and obey their existing bounds and deduction rules.
- **Settlements and routes:** unrest, scarcity, infrastructure condition, trade integrity, route flow, and local capacity remain within their established ranges and legal states.
- **NPCs:** ambition/goal weights, relationships, commitments, memories, and action state remain finite, bounded where specified, and internally consistent.
- **Persistence and history:** event history, causal records, chronicle, memory, cooldown, and recurring-event indexes respect their existing retention rules.

Do not introduce a universal upper cap for fields whose real domain has no such cap. In particular, do not conceal runaway treasury or population growth by clipping a value without a causal accounting rule.

### 5.2 Detect drift, runaway growth, and collapse

Capture each domain at regular checkpoints and compute:

- minimum and maximum observed values;
- change from campaign start;
- rolling-window change and direction;
- resource inflow/outflow where the existing ledger exposes it;
- first day at which a boundary or invariant is violated;
- causal event chain and last player decision preceding the divergence.

Flag at least these failure modes:

- unbounded resource accumulation without corresponding production, trade, tax, or event causes;
- debt or deficit that changes sign or grows contrary to its accounting rules;
- grain/stock levels that exceed capacity or become negative;
- legitimacy, unrest, military, institution, or route metrics escaping their valid ranges;
- repeated positive/negative feedback loops that amplify every season without a stabilizing counterforce;
- NPC goals saturating, collapsing, or reversing without corresponding decisions or observed outcomes;
- causal histories growing beyond configured retention limits.

A trend warning is not automatically a failure. It becomes a failure when it contradicts an authoritative invariant, has no valid causal explanation, or makes a subsystem permanently trivial or unusable. Record the trajectory and root cause before changing magnitudes.

### 5.3 Calibrate consequence magnitudes

Calibrate only after collecting baseline and branch trajectories.

- Preserve the direction of a meaningful player choice unless the current implementation is demonstrably wrong.
- Reduce excessive magnitudes at the responsible source rather than adding broad downstream clamps.
- Preserve the difference between options; balancing must not collapse distinct choices into identical outcomes.
- Avoid changing unrelated domain values to quiet a failing assertion.
- Add regression cases for every magnitude correction and demonstrate that the relevant choice still has a real effect.
- Re-run the same seed and transcript before/after calibration to make the change attributable.

## 6. NPC ambition and story-arc validation

### 6.1 NPC ambition evolution

For NPCs affected during the campaign:

- confirm that the intended goal ID is present and that its weight changes through the authoritative consequence path;
- verify that later utility/action selection responds to the changed goal where the current system permits it;
- confirm that ambition is not changed by events the NPC cannot know about;
- distinguish direct witnesses, delayed dispatch/news recipients, and uninformed characters;
- check that repeated identical stimuli do not cause unbounded ambition farming or oscillation;
- verify that a save/load checkpoint preserves both goal state and the decisions/memories that explain it.

Use real NPC records and actual event targets. Do not create synthetic agents solely to make a coverage count pass.

### 6.2 Arc branching, recurrence, and duplicate prevention

Exercise all existing authored arcs and recurring templates under continuous simulation pressure.

For each authored arc:

- validate stage order and stage prerequisites;
- select at least two genuinely different first-stage choices across paired runs;
- confirm that the correct branch is eligible and incompatible branches remain ineligible;
- validate follow-up context against the persisted observed world outcome, not only the prior option label;
- ensure an already-resolved stage cannot be applied twice;
- verify missing prerequisites do not get bypassed after reload.

For recurring campaign events:

- confirm recurrence is blocked during the configured cooldown;
- confirm recurrence becomes eligible again when the cooldown expires and the state condition still applies;
- confirm the same day cannot emit duplicate incidents or resolve the same dilemma twice;
- confirm stable recurrence keys do not create unbounded per-occurrence story flags or cooldown keys;
- verify bounded histories remain bounded while cumulative totals and serials remain coherent.

## 7. Save/load and deterministic replay protocol

Take checkpoints at 90, 365, 730, 1,095, and 1,460 elapsed days.

For each checkpoint:

1. Export the real campaign snapshot.
2. Import it into a fresh `GameSimulation` instance using the existing supported load path.
3. Compare authoritative state fingerprints immediately after restore.
4. Continue the original and restored simulations with the identical remaining seed state and identical future decision transcript.
5. Compare authoritative domain fingerprints and decision/event transcripts at each later checkpoint and at the final day.
6. Repeat from at least one mid-season checkpoint and one checkpoint immediately after a consequential event.

Required outcomes:

- exact equality after round-trip for all serialized authoritative fields;
- bit-for-bit deterministic continuation for the same seed, snapshot, and action transcript;
- identical event selection, recurrence, cooldown, NPC action, and branch sequence after restore;
- old schema-v4 saves continue to hydrate without loss of existing fields;
- malformed and unsupported future saves continue to fail closed under current storage rules.

Do not bump save schema v4 simply to support a test harness. A schema change requires a concrete new persisted runtime field, a documented migration, and backward-compatibility tests.

## 8. Evidence and report format

Every run must produce a compact, reproducible report with:

- repository commit SHA and test command;
- seed and scenario identifier;
- elapsed campaign days and seasons completed;
- resolved event and choice counts, broken down by legacy/authored/recurring source where available;
- arc stage outcomes, recurrence/cooldown behavior, and duplicate rejections;
- per-domain minimum, maximum, and start-to-final deltas for selected balance metrics;
- invariant violations and the first failing day, if any;
- NPC ambition/goal changes with source event and causal attribution;
- save/load checkpoint hashes and continuation-parity result;
- final authoritative fingerprints and any first-divergence path.

A passing report must include the measured values and the source commit. A test name, a manually inspected screenshot, or an event-engine-only counter is not sufficient evidence.

## 9. Acceptance gate

Phase 2.2 may be marked complete only when all items below are demonstrated by actual tests:

- [x] The event library remains exactly 500 events with the existing 1,500 choices; no content expansion is included.
- [x] At least two fixed seeds complete four continuous campaign years with all four seasons observed in each year.
- [x] Player dilemmas are resolved through the real command path using options produced by the live event system.
- [x] Same seed + same initial snapshot + same choice transcript yields identical event sequences and all authoritative domain fingerprints.
- [x] Paired choice branches produce distinct, measurable, causally explainable long-term outcomes in the domains they target.
- [x] Economy, politics, institutions, military, settlements, routes, and NPC goal state pass their real invariants throughout the run, not only at the final day.
- [x] All existing authored arcs preserve prerequisites, branch identity, observed-outcome follow-ups, and single-application behavior.
- [x] Recurring events preserve cooldown, eligibility, idempotency, stable keys, and bounded-history rules over repeated seasons.
- [x] Save/load at every required checkpoint preserves state and deterministic continuation.
- [x] Consequence-magnitude corrections retain meaningful option differences and do not hide defects behind arbitrary clamps.
- [x] The complete verification commands required by `AGENTS.md` are run, and actual results are attached to the implementation PR.

Any unchecked item means Phase 2.2 remains in progress. Do not begin Phase 3 event-library expansion until this gate passes.

## 10. Recommended implementation order

1. Trace the real consequence application path and inventory each affected field's authoritative range, ledger, and causal source.
2. Add the paired, deterministic multi-year campaign harness to the existing simulation/event test suite.
3. Add per-day invariant and checkpoint metric collection with first-divergence diagnostics.
4. Add branch-pair tests for economic, political/institutional, military, and NPC ambition outcomes.
5. Extend arc, recurrence, cooldown, duplicate, and save/load tests across continuous simulation.
6. Run the required multi-year seeds, diagnose genuine failures, and calibrate only the responsible consequence magnitudes.
7. Publish the evidence report and close the acceptance checklist only after the tests pass.

**Next milestone after Phase 2.2:** Phase 3 may assess event-library expansion only after the full-campaign stability gate is met. The 500-event ecosystem remains frozen until then.
