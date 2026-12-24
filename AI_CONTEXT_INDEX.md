# AI Context Index — The Black Warrant

> **Purpose:** Give coding agents and writing assistants the smallest reliable context set for each task. This is a navigation map, not a replacement for source code or canon. Read the relevant source files, verify current implementations, and never assume a feature exists because it is described here.

## 1. Start here — minimum context protocol

For every task:

1. Read [AGENTS.md](./AGENTS.md). It contains binding project invariants, safety rules and verification gates.
2. Read only the relevant row(s) in **Task → files** below. Do not recursively read the repository.
3. Search for the exact symbol, identifier, UI label or data key before opening large files. Use targeted ranges and follow imports/callers only as needed.
4. Treat implementation as authoritative for what currently works; treat canon sources as authoritative for fictional facts. If they disagree, stop and report the conflict before silently choosing.
5. Make the smallest additive change that preserves existing architecture and working behavior.
6. Run the applicable verification commands in §7. Report commands actually run and their real results. Never claim an unrun test passed.

**Default context budget:** AGENTS.md + this index + one primary source + directly required dependencies/tests. Expand only when a concrete dependency or unresolved conflict requires it.

## 2. Authority and precedence

### Project / technical rules
1. [AGENTS.md](./AGENTS.md) — binding repository-wide invariants, workflow and tests.
2. [GEMINI.md](./GEMINI.md) — agent entry point and skill-routing instructions; subordinate to AGENTS.md.
3. Existing source, tests and package scripts — actual runtime behavior and supported interfaces.
4. [Black Warrant skill router](./.agents/skills/black-warrant-router/SKILL.md) — select the smallest relevant skill set; skills are advisory only.

### Fiction / continuity
- [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md) — binding Eldar and peak-presence canon.
- [King Aldric III — The Last Lion](./manuscript/king-aldric-iii/README.md) and [game/aldric-iii-canon.js](./game/aldric-iii-canon.js) — the thirty-year, age-25–55 historical reign, relationship and legacy register, Seven Seals boundaries, Crimson Letter constraints and memory-only gameplay integration.
- [game/canon-data.js](./game/canon-data.js) — core structured canon, character records, cards and canonical data bridge.
- [game/character-literary-canon.js](./game/character-literary-canon.js) and [game/character-journey-weave.js](./game/character-journey-weave.js) — compact literary profiles and canon-bounded individual journey guidance.
- [game/togrul-kael-brotherhood.js](./game/togrul-kael-brotherhood.js) and [docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md](./docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md) — canonical first meeting, shared battles, named opponents and six sacrifices.
- [docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md](./docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md) and [game/halvar-garamov-canon.js](./game/halvar-garamov-canon.js) — Halvar’s Prime ages 33–37 to Day-1 age-54 transformation, injury/stat progression, Ashen Hearth, twelve-entry operational ledger, fifteen-person external party, relationship and boundary invariants.
- [docs/KAEL_DRAVEN_CANON_EXPANSION.md](./docs/KAEL_DRAVEN_CANON_EXPANSION.md) and [Chapter 25 — The Measure Before the Charge](./manuscript/character-development/chapters/25-kael-draven-the-measure-before-the-charge.md) — Kael's pre-Banner history, Three-Day Authorization, Founding Oath, private command ethics and conditional campaign hooks.
- [manuscript/character-development/expanded-journeys/README.md](./manuscript/character-development/expanded-journeys/README.md) — current 139-character cognitive cast, 141 literary/journey entries, expanded story cycles through Volume XL and the remaining full-length viewpoint gaps.
- [docs/CHARACTER_REALISM_AND_ENSEMBLE_CONSEQUENCE_CONTRACT.md](./docs/CHARACTER_REALISM_AND_ENSEMBLE_CONSEQUENCE_CONTRACT.md) — authoring/gameplay acceptance guidance for agency, material scarcity, causality, knowledge boundaries, seven-axis relationships and prose quality.
- [Corvin Garamov — The Measure of Access](./manuscript/character-development/expanded-journeys/39-the-measure-of-access.md) — supplemental pre-campaign viewpoint; preserves the unresolved private crisis and Corvin's external status.
- [adventure-USN2mtkSgpdm-story-cards-548.json](./adventure-USN2mtkSgpdm-story-cards-548.json) — extended Story Card source; inspect relevant records, not the entire JSON.
- [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) — political geography, realms, capitals, institutions and world reference.
- [game/world-gazetteer.js](./game/world-gazetteer.js) — structured canonical location records.
- [game/political-registry.js](./game/political-registry.js) — dynasties, houses, institutions, relationships and polity records.
- [manuscript/README.md](./manuscript/README.md) — manuscript structure, word allocations, narrative endpoint and writing rules.
- [manuscript/](./manuscript/) — expanded manuscript installments; read the chapter index and only the relevant adjacent installments.

**Conflict handling:** do not merge contradictory facts by intuition. Identify the conflicting records, explain which authority applies, and update all dependent representations deliberately. Do not change a canon anchor merely to make a new scene, feature or test easier.

## 3. Task → files (targeted retrieval map)

| Task | Read first | Expand only if needed |
|---|---|---|
| Any code change | [AGENTS.md](./AGENTS.md), [package.json](./package.json) | Exact module, its imports/callers and related tests |
| Any lore / continuity change | [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md), [README.md](./README.md) | Relevant Story Card, Atlas entry, canon-data record or manuscript chapter |
| King Aldric III / Valedorn historical reign | [King Aldric III — The Last Lion](./manuscript/king-aldric-iii/README.md), [game/aldric-iii-canon.js](./game/aldric-iii-canon.js) | [game/canon-data.js](./game/canon-data.js), [game/npc-dossiers.js](./game/npc-dossiers.js), [archive-experience.js](./archive-experience.js), [scripts/validate-world-canon.mjs](./scripts/validate-world-canon.mjs) | Preserve the 30-year reign (ages 25–55), four-of-seven recognition, deceased memory-only status, Day 1 courier boundary, unrevealed Crimson-Sealed Letter, unresolved death evidence and existing novel endpoint. |
| Eldar Garamov / House Garamov / Black Banner | [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md), [docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md](./docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md) | [game/eldar-sovereign-canon.js](./game/eldar-sovereign-canon.js), [game/canon-data.js](./game/canon-data.js), relevant Story Card and chapter |
| Eldar age-25 Red Thaw / War of the Broken Compact | [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md), [manuscript/eldar-garamov/red-thaw-of-frostgate.md](./manuscript/eldar-garamov/red-thaw-of-frostgate.md) | [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md), [game/war-campaigns.js](./game/war-campaigns.js), [game/chronicle-book.js](./game/chronicle-book.js), [game/political-registry.js](./game/political-registry.js), [scripts/validate-world-canon.mjs](./scripts/validate-world-canon.mjs) | The antagonist is deposed King Arveth II, named in the binding Second Founding canon; Rovan III was already reigning by Eldar’s age 20. Arveth’s exact deposition date and mechanism remain unestablished. Keep Korvin’s external Frost-Ledger Closure bounded; preserve the established force and casualty accounting, including 650 Bannermen and 400 existing Domain defenders. |
| Peak-presence profiles / named Domain locations | [ELDAR_GARAMOV_CANON.md](./ELDAR_GARAMOV_CANON.md) | [game/eldar-sovereign-canon.js](./game/eldar-sovereign-canon.js), [game/world-gazetteer.js](./game/world-gazetteer.js), [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) |
| Seven Empires / capitals / Electors / political order | [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) | [game/political-registry.js](./game/political-registry.js), [game/canon-data.js](./game/canon-data.js), relevant cards |
| World map / geography / scale / routes / terrain | [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md) | [game/world-scale-manifest.js](./game/world-scale-manifest.js), [game/world-gazetteer.js](./game/world-gazetteer.js), [game/canon-data.js](./game/canon-data.js), [world-map.js](./world-map.js), relevant tests |
| Character, dynasty, house or faction data | [game/canon-data.js](./game/canon-data.js) | [game/political-registry.js](./game/political-registry.js), [game/character-literary-canon.js](./game/character-literary-canon.js), [game/character-journey-weave.js](./game/character-journey-weave.js), [game/story-card-bridge.js](./game/story-card-bridge.js), relevant card records |
| House Garamov household offices / domestic service | [docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md](./docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md), [game/household-office-registry.js](./game/household-office-registry.js) | [game/dynasty-romance.js](./game/dynasty-romance.js), [game/ui/household-administration-panel.js](./game/ui/household-administration-panel.js), relevant existing Story Cards; preserve named officers and unnamed service groups |
| Garamov Domain character ranking / underrated cast / story and location priorities | [docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md](./docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md) | [docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md](./docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md), [docs/BLACKTHORNE_ACADEMY_CANON.md](./docs/BLACKTHORNE_ACADEMY_CANON.md), [docs/DEEP_REACH_EXPANSION.md](./docs/DEEP_REACH_EXPANSION.md), [manuscript/character-development/chapters/README.md](./manuscript/character-development/chapters/README.md); keep editorial ranking separate from office authority and unresolved campaign outcomes |
| Story Cards / lore search / archive bridge | [game/story-card-bridge.js](./game/story-card-bridge.js) | [game/canon-data.js](./game/canon-data.js), extended JSON, [black_warrant_fandom_ultimate.html](./black_warrant_fandom_ultimate.html), [archive-experience.js](./archive-experience.js) |
| Manuscript continuation / chapter expansion | [manuscript/README.md](./manuscript/README.md) | The target chapter's installment index and immediately adjacent installments; relevant canon records |
| NPC reasoning / dialogue / AI providers | [AGENTS.md](./AGENTS.md), [game/eldar-sovereign-canon.js](./game/eldar-sovereign-canon.js) | Search the codebase for provider names, prompt builders, context packers and dialogue entry points; inspect only the call chain and tests. For Vane's intended identity, knowledge boundaries, memory and acceptance criteria, consult [Vane's Persistent NPC Specification](./docs/VANE_GARAMOV_PERSISTENT_NPC_SPEC.md) |
| Kael Draven biography / pre-Banner history / assault-command voice | [docs/KAEL_DRAVEN_CANON_EXPANSION.md](./docs/KAEL_DRAVEN_CANON_EXPANSION.md), [Chapter 25](./manuscript/character-development/chapters/25-kael-draven-the-measure-before-the-charge.md), [Chapter 14](./manuscript/character-development/chapters/14-kael-draven-the-distance-between-charge-and-duty.md) | [game/character-literary-canon.js](./game/character-literary-canon.js), [game/npc-dossiers.js](./game/npc-dossiers.js), [docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md](./docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md), [tests/character-literary-canon.test.mjs](./tests/character-literary-canon.test.mjs) | Separate authorial history from runtime memory; preserve the Three-Day Authorization's unknowns, Widow's Notch first meeting and all established accounting; keep Vael/Mahir scenarios conditional. |
| Garamov Domain institutional story cycles / playable decisions | [manuscript/character-development/expanded-journeys/37-the-records-that-remain.md](./manuscript/character-development/expanded-journeys/37-the-records-that-remain.md), [manuscript/character-development/expanded-journeys/38-the-accounts-that-survive.md](./manuscript/character-development/expanded-journeys/38-the-accounts-that-survive.md), [game/authored-events/garamov-domain-integration.js](./game/authored-events/garamov-domain-integration.js), [game/authored-events/garamov-domain-completion.js](./game/authored-events/garamov-domain-completion.js), [docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md](./docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md) | [game/authored-event-expansion.js](./game/authored-event-expansion.js), [game/garamov-domain-operations.js](./game/garamov-domain-operations.js), [game/ui/court-dashboard.js](./game/ui/court-dashboard.js), [game/character-journey-weave.js](./game/character-journey-weave.js), [tests/authored-event-expansion.test.mjs](./tests/authored-event-expansion.test.mjs), [tests/garamov-domain-operations.test.mjs](./tests/garamov-domain-operations.test.mjs), [tests/character-literary-canon.test.mjs](./tests/character-literary-canon.test.mjs); preserve source provenance, secret gates, force counts, evidence boundaries and separate authority scopes
| Character literary arcs / relationships / voice work | [manuscript/character-development/expanded-journeys/README.md](./manuscript/character-development/expanded-journeys/README.md), [game/character-journey-weave.js](./game/character-journey-weave.js), [docs/CHARACTER_LITERARY_AUDIT.md](./docs/CHARACTER_LITERARY_AUDIT.md), [docs/CHARACTER_ARC_BIBLE.md](./docs/CHARACTER_ARC_BIBLE.md), [docs/CHARACTER_RELATIONSHIP_MATRIX.md](./docs/CHARACTER_RELATIONSHIP_MATRIX.md), [docs/CHARACTER_VOICE_GUIDE.md](./docs/CHARACTER_VOICE_GUIDE.md), [game/character-literary-canon.js](./game/character-literary-canon.js), [game/togrul-kael-brotherhood.js](./game/togrul-kael-brotherhood.js), [docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md](./docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md) | Keep established facts separate from development targets; inspect the dialogue packet, dossier integration and offline fallback tests. |
| Deep Reach / Korvin Varga / subsurface survey, orders, economy and logistics | [docs/DEEP_REACH_EXPANSION.md](./docs/DEEP_REACH_EXPANSION.md), [game/deep-reach.js](./game/deep-reach.js) | [game/npc-dossiers.js](./game/npc-dossiers.js), [game/npc-brain.js](./game/npc-brain.js), [game/political-registry.js](./game/political-registry.js), [game/engine-core.js](./game/engine-core.js), [game/ui/deep-reach-drawer.js](./game/ui/deep-reach-drawer.js), [game/tactical-battle.js](./game/tactical-battle.js), [tests/deep-reach.test.mjs](./tests/deep-reach.test.mjs) | The Deep Reach is a lawful subsurface engineering and logistics service, not a criminal syndicate. Preserve five strata, incomplete survey, zero Domain entrances and the save migration. |
| Pre-Aldric rivalries, frontier crises and historical pre-game cycle | [manuscript/character-development/expanded-journeys/35-the-years-of-the-fractured-crown.md](./manuscript/character-development/expanded-journeys/35-the-years-of-the-fractured-crown.md), [game/chronicle-book.js](./game/chronicle-book.js), [docs/ELDAR_GARAMOV_COMBAT_AND_DUEL_DOSSIER.md](./docs/ELDAR_GARAMOV_COMBAT_AND_DUEL_DOSSIER.md) | Preserve the Aldric Day 1 · 06:00 endpoint, undated chronology, fixed Widow's Notch/Greybridge facts, decentralised People's Rising, existing Seven Captains record and later playable war triggers. |
| Eldar combat history / duel evidence / martial reputation | [docs/ELDAR_GARAMOV_COMBAT_AND_DUEL_DOSSIER.md](./docs/ELDAR_GARAMOV_COMBAT_AND_DUEL_DOSSIER.md), [docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md](./docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md) | Preserve the undated Duel of the Seven Captains; do not invent opponent identities, weapons, sequence, cost or extra duels. |
| Official martial register / Valedorn publication / courier news | [docs/THE_GREATEST_11_DUELISTS_IN_THE_WORLD.md](./docs/THE_GREATEST_11_DUELISTS_IN_THE_WORLD.md), [game/martial-register.js](./game/martial-register.js) | [game/ai-director.js](./game/ai-director.js), [game/engine-core.js](./game/engine-core.js), [game/selectors/world-intelligence.js](./game/selectors/world-intelligence.js), [game/ui/atlas-overlays.js](./game/ui/atlas-overlays.js), [game/ui/world-chronicle.js](./game/ui/world-chronicle.js), [tests/martial-register.test.mjs](./tests/martial-register.test.mjs) | Preserve the evidentiary distinction between verified feats and comparative assessment; Kerran authenticates custody, Edwyn confirms lawful registration, and foreign couriers stop at Frostgate Outer Hall before local Domain relay. |
| Simulation / economy / logistics / parties / politics | [AGENTS.md](./AGENTS.md), [package.json](./package.json) | Search for the affected system's exported symbols and callers; inspect the smallest dependency chain and simulation tests |
| Civic occupations / village offices / crafts / medicine / long-distance trade | [docs/CIVIC_OCCUPATIONS_AND_LOCAL_SERVICES.md](./docs/CIVIC_OCCUPATIONS_AND_LOCAL_SERVICES.md), [game/civic-occupations.js](./game/civic-occupations.js) | [game/economy.js](./game/economy.js), [game/political-registry.js](./game/political-registry.js), [game/npc-dossiers.js](./game/npc-dossiers.js), [WORLD_ATLAS_SEVEN_EMPIRES.md](./WORLD_ATLAS_SEVEN_EMPIRES.md), [tests/civic-occupations.test.mjs](./tests/civic-occupations.test.mjs) |
| Full-campaign event causality / Phase 2.2A–2.2B stress & causal balance validation | [Phase 2.2 validation contract](./docs/PHASE_2_2_FULL_CAMPAIGN_CAUSAL_BALANCE_VALIDATION.md), [Phase 2.2B causal balance audit report](./docs/PHASE_2_2B_CAUSAL_BALANCE_AUDIT_REPORT.md), [package.json](./package.json) | [game/authored-event-consequences.js](./game/authored-event-consequences.js), [game/campaign-event-engine.js](./game/campaign-event-engine.js), [tests/full-campaign-harness.test.mjs](./tests/full-campaign-harness.test.mjs), [tests/phase-2-2b-causal-experiments.test.mjs](./tests/phase-2-2b-causal-experiments.test.mjs), [tests/phase-2-2b-multiyear-audit.test.mjs](./tests/phase-2-2b-multiyear-audit.test.mjs), [tests/authored-event-expansion.test.mjs](./tests/authored-event-expansion.test.mjs), [tests/campaign-event-engine.test.mjs](./tests/campaign-event-engine.test.mjs), [tests/game-simulation.test.mjs](./tests/game-simulation.test.mjs) |
| Save / load / persistence / migrations | [AGENTS.md](./AGENTS.md), [package.json](./package.json) | Search for IndexedDB, localStorage, save schema/version, import/export and migration symbols; inspect relevant tests |
| Game UI / Canvas2D / input / camera | [AGENTS.md](./AGENTS.md) | Search for the visible UI label, event handler or renderer; inspect owning module, styles/assets and callers |
| Reader archive / History & Chronicle / dossier pages | [black_warrant_fandom_ultimate.html](./black_warrant_fandom_ultimate.html) | [archive-experience.js](./archive-experience.js), [chronicle-tools.js](./chronicle-tools.js), [chronicle-tools.css](./chronicle-tools.css), relevant source records |
| World map reader interface | [world-map.js](./world-map.js) | [world-map.css](./world-map.css), Atlas, gazetteer and relevant archive integration |
| Artwork / asset references | [assets/art/manifest.json](./assets/art/manifest.json) | The exact referenced asset and its consuming module; preserve all protected original artwork |
| Server / local API / configuration | [server.mjs](./server.mjs), [.env.example](./.env.example) | Exact route and caller; never read or commit real secret files |
| CI / validation / tests | [package.json](./package.json), [scripts/validate-world-canon.mjs](./scripts/validate-world-canon.mjs) | [scripts/lint-game.mjs](./scripts/lint-game.mjs), [tests/](./tests/), relevant workflow under [.github/workflows/](./.github/workflows/) |

If a listed path has moved, locate it with repository search and update this index only after verifying the replacement. Do not fabricate paths or symbols.

## 4. Eldar and world invariants — quick reminder

- Eldar Garamov is the setting's singular absolute peak-human: every relevant positive attribute is at the human ceiling; honour, mercy, loyalty, discipline and resolve are maximal. His presence should feel godlike through credible action, reputation and consequence.
- "Godlike", "unbreakable", "impregnable" and related peak descriptors are metaphorical/reputational, never supernatural or literal invulnerability. Eldar is not magical, immortal, omniscient or consequence-free.
- The world is strictly non-supernatural. Faith, folklore, rumour and propaganda may exist as attributed beliefs, not objective magic.
- The Black Banner is the foremost human combat brotherhood, but finite, mortal and subject to readiness, command, casualties, terrain, supply and mission constraints.
- Preserve established chronology, relationships, force totals, surveyed geography, political law and campaign start state. Consult AGENTS.md and the canon files for exact values; do not rely on memory or this abbreviated reminder.
- Never insert Eldar into events before his lifetime or move the manuscript beyond King Aldric III's final breath.

## 5. Token-efficient repository search

Use narrow searches before opening files. Examples:

```bash
# Find the definition and all uses of a symbol
rg -n "SymbolName" game scripts tests

# Find prompt construction / provider integration
rg -n -i "system prompt|prompt|provider|cognitive-dialogue|dialogue context" game server.mjs

# Find persistence and schema/migration code
rg -n -i "indexeddb|localstorage|saveVersion|schemaVersion|migration|exportSave|importSave" game tests

# Find a UI entry point
rg -n -i "Visible Button Label|data-action|addEventListener" game *.html

# Read a narrow range after locating line numbers
sed -n '240,330p' path/to/file.js

# Find the tests that cover a symbol or behavior
rg -n "SymbolName|behavior phrase" tests
```

Do not dump entire directories, large JSON files, generated bundles, or artwork binaries into the prompt. For JSON, use a targeted parser/query or search exact IDs/titles and retrieve only matching records. For manuscript work, read the manuscript README, the target chapter index and adjacent installments—not every chapter.

## 6. Skill routing

Automatically apply [the router skill](./.agents/skills/black-warrant-router/SKILL.md) (or `npm run route:skills -- --task "..."`) with passive [context-token-optimization](./.agents/skills/context-token-optimization/SKILL.md) and [repo-map](./.agents/skills/repo-map/SKILL.md) (`npm run repo:map -- --symbol <Name>`), then load only the 1–3 skills needed for the current task. Examples:
- strategic NPC AI / Utility BT → `.agents/skills/game-ai/SKILL.md`
- persistence → `.agents/skills/save-systems/SKILL.md`
- interface / HUD → `.agents/skills/game-ui-ux/SKILL.md`
- camera / zoom → `.agents/skills/camera-systems/SKILL.md`
- bug fix / TDD / verification → `.agents/skills/systematic-debugging-tdd/SKILL.md`
- architecture / security / refactor → `.agents/skills/architecture-code-quality/SKILL.md`
- lore / Eldar canon / manuscript → `.agents/skills/narrative-lore-consistency/SKILL.md`
- end-to-end autonomous execution & GitHub sync → `.agents/skills/autonomous-execution-loop/SKILL.md`
- dialogue / parley → `.agents/skills/dialogue-systems/SKILL.md` (conditional)
- RPG / combat math → `.agents/skills/rpg/SKILL.md` (conditional)
- docs / canon specs → `.agents/skills/game-docs/SKILL.md` (conditional)

Do not load unrelated skills or treat skill examples as permission to redesign the architecture.

## 7. Verification and delivery

Commands defined by the repository's package scripts:

```bash
npm run lint       # JavaScript syntax checks
npm test           # simulation tests
npm run build      # canon validation + simulation tests
npm run verify:e2e # browser end-to-end verification (when applicable)
npm run test:gemini-smoke # provider smoke test (requires valid configured credentials)
```

- For code changes, run `npm run lint` and `npm test`.
- For canon, HTML, Atlas or Story Card changes, also run `npm run build`.
- For relevant browser/gameplay changes, run the applicable E2E check where the environment supports it.
- A credential-dependent smoke test must not be represented as passed if credentials are absent.
- If commands cannot be run in the current environment, state that explicitly and provide the exact commands still required.

## 8. Copy/paste task shortcuts

Use one of these as the opening instruction for a coding or writing agent. Replace only the bracketed task detail.

### Locate and explain
> Read AGENTS.md and AI_CONTEXT_INDEX.md. For **[topic / symbol / UI feature]**, locate the authoritative definition, every relevant caller, data source and test. Search first, then read only the required ranges. Do not modify files. Return exact paths and symbols, explain the real execution flow, and identify any conflicts or missing coverage.

### Implement a defect or feature
> Read AGENTS.md and AI_CONTEXT_INDEX.md. Implement **[specific outcome]** in the existing architecture. Trace the owning implementation, direct dependencies and tests before editing. Preserve unrelated behavior and existing data. Do not add mock, placeholder or simulated functionality. Add or update real tests, run the required verification gates, and report exact files and actual results.

### Canon and continuity change
> Read AGENTS.md, ELDAR_GARAMOV_CANON.md and the task-specific canon source identified by AI_CONTEXT_INDEX.md. Apply **[specific canon change]** consistently to the authoritative record and all dependent representations. Check for contradictions across Story Cards, manuscript, Atlas and game data. Do not invent facts or silently rewrite established chronology. Run canon validation and relevant tests.

### Manuscript continuation
> Read AGENTS.md, ELDAR_GARAMOV_CANON.md, manuscript/README.md, the target installment and its immediately adjacent installments. Continue **[chapter / scene / installment]** without retelling prior material. Preserve the manuscript's established voice, chronology, character relationships and chapter endpoint. Do not scan every manuscript file. Check word count and continuity before delivery.

### Audit and diagnosis
> Read AGENTS.md and AI_CONTEXT_INDEX.md. Audit **[system / feature / domain]** against its actual implementation, tests and authoritative canon. Trace definitions and callers, reproduce or prove each finding, and classify it by severity. Do not change code during the audit unless explicitly asked. Separate verified defects from risks and recommendations.

## 9. Definitions — where truth lives

| Information needed | Authoritative definition |
|---|---|
| Repository constraints and mandatory workflow | AGENTS.md |
| Eldar's immutable identity and peak-human ratings | ELDAR_GARAMOV_CANON.md; game/eldar-sovereign-canon.js |
| Core structured game canon and canonical IDs | game/canon-data.js |
| Extended Story Card source and lookup behavior | adventure-USN2mtkSgpdm-story-cards-548.json; game/story-card-bridge.js |
| Location IDs, coordinates, settlements and canonical place descriptions | game/world-gazetteer.js |
| World dimensions, terrain classes, chunking and deterministic map generation | game/world-scale-manifest.js |
| Houses, dynasties, institutions and political relationships | game/political-registry.js |
| Seven empires and political geography | WORLD_ATLAS_SEVEN_EMPIRES.md |
| Chapter order, manuscript rules and narrative continuity | manuscript/README.md and adjacent manuscript installments |
| Runtime entry point and server routes | server.mjs |
| Available developer commands | package.json |
| Canon validation and integrity checks | scripts/validate-world-canon.mjs |
| Syntax lint rules | scripts/lint-game.mjs |
| Behavioral regression coverage | tests/game-simulation.test.mjs |

A definition can have multiple representations. The table identifies the starting authority, not permission to ignore dependent copies. Trace the data flow and update the necessary representations together.

## 10. Completion report format

Keep the report short and evidence-based:
1. **Changed:** exact files and behavior/content changed.
2. **Preserved:** important architecture and canon constraints respected.
3. **Verified:** exact commands run and their actual exit status/results.
4. **Not verified / blocked:** any operation or test not performed, with the reason.

Do not claim commits, pushes, merges, deployments, live API calls or successful gameplay unless they were actually performed and verified.


## Eldar Garamov biographical chronicle

- [Historical Biography](./docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md) — 22-part source-aware life chronicle, from childhood and education through the campaign opening.
- [Biography Canon Ledger](./docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md) — explicit unresolved fact and contradiction register.
- [First Generations of House Garamov](./docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md) — founding-to-early-dynasty succession, Compact disputes, and institutional formation; does not fill the Maelor-to-Eldar genealogy.
- [Vane Garamov — Canonical Historical Biography](./docs/VANE_GARAMOV_EVIDENCE_LEDGER.md) — binding paternal lineage, living campaign status, House-elder role and two documented mentorship lessons; exact age and full ancestry remain open.
- [Vane Garamov — Persistent NPC Specification](./docs/VANE_GARAMOV_PERSISTENT_NPC_SPEC.md) — documentation-only target for distinct dialogue, knowledge boundaries, relationship context, persistent memory, save/load compatibility and real implementation acceptance criteria; not evidence that runtime behavior is implemented.
- Runtime chronology: ELDAR_BIOGRAPHICAL_CHRONOLOGY in game/eldar-sovereign-canon.js, exposed on the canonical Eldar character record in game/canon-data.js.
- The companion biography does not replace the six-part, eighteen-chapter manuscript or extend its endpoint beyond King Aldric III's death.

## Campaign event consequence validation

- [Phase 2.2 — Full-Campaign Causal Balance & Stress Validation](./docs/PHASE_2_2_FULL_CAMPAIGN_CAUSAL_BALANCE_VALIDATION.md) — evidence-led acceptance contract for multi-year full-simulation runs, paired decision branches, causal balance, NPC ambition, story-arc recurrence, bounded state, and save/load replay.
- [Phase 2.2B — Full Multi-Year Causal Balance, State Drift & Campaign Integrity Audit Report](./docs/PHASE_2_2B_CAUSAL_BALANCE_AUDIT_REPORT.md) — measured 4-year (`1,460`-day) multi-domain telemetry, controlled decision experiments, 16-arc & recurring-template audit, 6 full remaining-campaign deterministic save/load continuations, and root-cause persistence remediation (`game/engine-core.js`).

## Evolutionary Peak-State Architecture (Phases 3.0 – 4.0)

- **Governance, i18n, Telemetry & Semantic Automation (Phase 3.0):** [game/i18n.js](./game/i18n.js), [game/locales/en.js](./game/locales/en.js), [game/locales/pseudo.js](./game/locales/pseudo.js), [game/telemetry.js](./game/telemetry.js), [game/automation-bridge.js](./game/automation-bridge.js), [docs/VISUAL_QUALITY_RUBRIC.md](./docs/VISUAL_QUALITY_RUBRIC.md), [scripts/capture-visual-rubric.mjs](./scripts/capture-visual-rubric.mjs).
- **Deep Simulation Coupling & 7-Elector Transparency (Phase 3.1):** Per-stratum reservist labour coupling & `computeSupplyWarningTier()` in [game/economy.js](./game/economy.js), `computeAllElectorBreakdowns()` in [game/political-registry.js](./game/political-registry.js), `23/23` recurring templates verified in [tests/phase-3-1-simulation-coupling.test.mjs](./tests/phase-3-1-simulation-coupling.test.mjs).
- **Persistent Epistemic NPC Architecture — Vane Garamov Live (Phase 3.2):** [game/persistent-npc-memory.js](./game/persistent-npc-memory.js), [tests/vane-persistent-npc.test.mjs](./tests/vane-persistent-npc.test.mjs) (10/10 criteria verified), plus tiered cognitive AI routing (`simulation_fast` vs `parley_deep`) in [server.mjs](./server.mjs).
- **Tactical War Table & Offline Blender 5.3 Asset Factory (Phases 3.3–3.4):** 7 Blender 5.3 2K battlefields (`assets/battlefields/manifest.json`), `40×25` elevation/cover masks in [game/tactical-battle.js](./game/tactical-battle.js), 6 grounded 6-state unit sprite sheets (`assets/sprites/units/manifest.json`), 13 bespoke Blender seat miniatures (`assets/sprites/seats/manifest.json`), and `120/120` illustrated canonical settlements (`assets/art/extended-manifest.json`, preserving all `>= 240` canonical JPGs).
- **Tiered Media Pipeline, Onboarding, Graphics Profiles & Release Gate (Phases 3.5–4.0):** [game/media-pipeline.js](./game/media-pipeline.js) (24 MB LRU TTS cache + `ELEVENLABS_BACKUP_KEY` failover), [game/onboarding.js](./game/onboarding.js) (5-beat Dawn Watch funnel), `GRAPHICS_PROFILES` (`low`/`balanced`/`ultra`/`auto` frame governor) in [game/map-renderer.js](./game/map-renderer.js), [docs/VISUAL_OPTIMIZATION_REVIEW_LOG.md](./docs/VISUAL_OPTIMIZATION_REVIEW_LOG.md), loopback simulation bridge (`/api/health`, `/api/sim/*`) in [server.mjs](./server.mjs), [docs/SIMULATION_BRIDGE_API.md](./docs/SIMULATION_BRIDGE_API.md), [docs/RELEASE_AND_ROLLBACK_RUNBOOK.md](./docs/RELEASE_AND_ROLLBACK_RUNBOOK.md), and `npm run release:check` ([scripts/release-preflight.mjs](./scripts/release-preflight.mjs)).

## Living Chronicle & Grand-Strategy Apex (Phases 4.1 – 5.0 Gold Master)

- **Deep Surface Activation (Phase 4.1):** Live 6-state animated tactical unit sprite sheets & live elevation/cover combat math in [game/tactical-battle.js](./game/tactical-battle.js) + [game/terrain-baker.js](./game/terrain-baker.js); interactive 5-beat Dawn Watch HUD in [game/main.js](./game/main.js); institutional 7-Elector breakdown cards & `14d/5d/0d` Supply Warning + causal Emergency Winter Grain procurement in [game/ui-drawers.js](./game/ui-drawers.js), [game/ui-chrome.js](./game/ui-chrome.js), [game/economy.js](./game/economy.js).
- **12-Principal Provenance Memory Network (Phase 4.2):** Generalized 3-Layer Provenance Memory, explicit `shareMemoryBetweenNpcs` handoff, Commitment/Breach Ledger, and Dossier Provenance Ledger in [game/persistent-npc-memory.js](./game/persistent-npc-memory.js) & [game/ui/character-dossier.js](./game/ui/character-dossier.js).
- **Multi-Round War Council & Great Gathering Summit (Phase 4.3):** Round 1–3 War Council cross-rebuttals, Sovereign Arbitration, and 7-Elector Roll-Call Summit in [game/war-council-engine.js](./game/war-council-engine.js) & [game/ui-modals.js](./game/ui-modals.js).
- **Multi-Clause Treaty Drafter & Domain Engineering (Phase 4.4):** 7-clause bilateral treaty engine with transparent `+`/`-` acceptance math in [game/treaty-engine.js](./game/treaty-engine.js), `REPAIR_GREYBRIDGE` / `FORTIFY_WATCH_STATION` / `RUN_CIPHER_SWEEP` in [game/engine-core.js](./game/engine-core.js), and causal winter logistics tuning in [game/economy.js](./game/economy.js) & [game/logistics.js](./game/logistics.js).
- **Cartographic & Studio Art Leap (Phase 4.5):** Clamped Parchment Atlas Bezier roads (`<= 0.14 × chord`) in [game/province-graph.js](./game/province-graph.js), 4-season snowline wash in [game/map-renderer.js](./game/map-renderer.js), `13` 512×512 WebP Blender 5.3 seats + `5` winter snow-cap seats (`assets/sprites/seats/manifest.json`), `106/106` portrait WebP thumbs (`assets/art/thumbs-extended/` & `assets/art/extended-manifest.json`), and spatialized battle/world foley in [game/audio.js](./game/audio.js).
- **Complete i18n v2, Timelapse, Annals & Offline PWA (Phases 4.6–5.0):** Turkish locale pack [game/locales/tr.js](./game/locales/tr.js) + declarative `hydrateDocumentI18n` in [game/i18n.js](./game/i18n.js); bounded Pure-2D Timelapse Replay [game/timelapse.js](./game/timelapse.js); Sovereign Annals HTML/Markdown Exporter & shareable campaign seeds [game/annals-exporter.js](./game/annals-exporter.js); Offline-First PWA shell ([manifest.webmanifest](./manifest.webmanifest), [sw.js](./sw.js)) certified by `npm run release:check`.

## Visual Artisan Transformation — The Illuminated Sovereign Edition (Phases 6.0 – 6.8)

- **Artisan Design System & Hand-Inked Sprite Factory (Phases 6.0–6.1):** [game/artisan-theme.css](./game/artisan-theme.css) (dark oak, hammered brass, illuminated vellum parchment, embossed crimson wax seals, carved-oak crown banner, precached in [sw.js](./sw.js) `bw-artisan-v6.0.0`); [scripts/extract-artisan-sprites.py](./scripts/extract-artisan-sprites.py) extracting all `17` `ARCH_SPRITE_PATHS` PNGs + `13` unified capital seats & `5` winter snow-dusted WebP variants verified by [tests/phase-6-1-artisan-sprites.test.mjs](./tests/phase-6-1-artisan-sprites.test.mjs).
- **World Map Cartography & Labeled Statecraft Sidebar (Phases 6.2–6.3):** Engraved windrose rhumb lines, decorative sailing caravels, northern sea-serpent vignettes, and dark-oak nameplates in [game/map-renderer.js](./game/map-renderer.js); `222px` labeled oak-and-brass desktop rail with active crimson wax seal in [game/ui-chrome.js](./game/ui-chrome.js) (auto-collapsing cleanly on `< 1360px` & Mobile).
- **Settlement Hub, Open Book Dossier, Candlelit Parley, Tabletop War-Map & 3-Column Audio Mixer (Phases 6.4–6.8):** 3-column Blackthorne Keep Settlement Hub, Candlelit Parley Stage (7-axis brass bars + wax-sealed vellum Evidence Cards), and 3-column Sovereign Audio Mixer (vellum Now Playing & 40-track library + metallic brass sliders + 3 illustrated biome ambience cards) in [game/ui-modals.js](./game/ui-modals.js); Two-Page Open Archival Book Character Dossier in [game/ui/character-dossier.js](./game/ui/character-dossier.js); Oak-and-Iron Tabletop Tactical War-Map with unified vellum terrain callout plaques in [game.html](./game.html) & [game/tactical-battle.js](./game/tactical-battle.js); certified by [tests/phase-6-8-artisan-visual-certification.test.mjs](./tests/phase-6-8-artisan-visual-certification.test.mjs) and 11-state visual rubric (`S1–S11`) in [scripts/capture-visual-rubric.mjs](./scripts/capture-visual-rubric.mjs).



## Complete Campaign Experience integration

- **Crown Crisis Ledger:** the live Royal Court campaign tab projects seven parallel situation tracks from existing inquiry, dispatch, Elector, civic, military and ending state. It does not create quest flags or presume an ending.
- **Autonomous House & Command Actions:** the ledger surfaces only the action and history fields actually emitted by existing autonomous agents for Aliya, Serella and Cedric.
- **Dramatic cost / Tell-vs-Show audit:** see [DRAMATIC_COST_LEDGER.md](./docs/DRAMATIC_COST_LEDGER.md). Confirmed losses and unresolved details remain separate.
- **Principal voice reference:** see [CHARACTER_VOICE_BIBLE.md](./docs/CHARACTER_VOICE_BIBLE.md); fuller literary profiles and arc work remain in the character development documents.


**Red Thaw of Frostgate — binding age-25 routing:** The antagonist is the existing former King Arveth II, who with Lord Marshal Bastian Harrow betrayed safe conduct and ordered Roderan’s public execution under a truce flag when Eldar was fifteen, was deposed before Eldar’s age-twenty meeting with Rovan III, and returned at age twenty-five as the Red Thaw claimant. Rovan III was already reigning by Eldar’s age-twenty meeting and remained King at Campaign Day 1; he did not order Roderan’s execution or lead the invasion. The exact deposition date and mechanism remain unestablished. Preserve the established 14,000-person coalition, 650 mobilized Bannermen, 400 existing Domain defenders and casualty returns; add no new force or casualty totals. Korvin Varga’s Frost-Ledger Closure remains external to the surveyed Domain, with zero registered internal surface entrances.

**Second Founding implementation map:** [Binding canon](./docs/GARAMOV_SECOND_FOUNDING_CANON.md), [supporting episodes and character chronology](./docs/GARAMOV_SECOND_FOUNDING_SUPPORTING_EPISODES.md), [five elevated locations and the Atlas](./WORLD_ATLAS_SEVEN_EMPIRES.md), [named perpetrators and the 3/2 Rimegard reckoning](./docs/ELDAR_GARAMOV_NAMED_ADVERSARIES.md). Maelor commissioned the original Great Garamov Survey (18,240 km²; 121 principal pillars; 387 subsidiary cairns); surviving records and markers were reauthenticated during Eldar’s restoration after Crown occupation had broken practical self-government. The present 565 km frontier condition, 31,600 residents and 31 watch stations are restored-domain/current baselines, not evidence of uninterrupted sovereignty. The five live location dilemmas are implemented in `game/campaign-event-engine.js`; the exact 17/23 Day-1 roster is stored in `game/garamov-second-founding-canon.js` and validated against the Keep presence registry.

**Maelor Garamov founding legacy:** [Historical companion scenes](./manuscript/maelor-garamov/the-chain-and-the-measure.md), [story/gameplay integration contract](./docs/MAELOR_GARAMOV_STORY_GAMEPLAY_INTEGRATION.md), and [runtime archive + Compact dilemmas](./game/maelor-garamov-legacy.js). Maelor remains a historical figure, never a living Campaign Day 1 NPC. Preserve the First Compact’s three independent institutional assents (Maelor/House Garamov, Ysara Venn/Seven Hearths, Odran Vaust/Crown of Garam); the original 18,240 km² survey, 121 principal pillars and 387 cairns; the occupation as breach rather than lawful repeal; and the unresolved Maelor-to-Vane genealogy and all undated chronology. Three one-shot present-day dilemmas are registered in `game/campaign-event-engine.js`: measured requisition, open public hearing and pass repair. See the integration contract for trigger predicates, costs, delayed delivery, finite project duration and save-safe one-shot flags.

**Name disambiguation is mandatory:** Master Odran Voss (Blackthorne intelligence/archive officer) is not Lord Chancellor Odran Vaust (First Compact); Halric Sorne (First Justiciar) is not Commander Halric Voss (senior Banner officer); Korvin Varga (Deep Reach) is not Master Corvin Steelwright (Banner armoury). Never rename existing character or Story Card IDs.
**Lord Corvin Garamov runtime integration:** `corvin_garamov` remains a supplemental external collateral noble based in Rimegard, outside the fixed forty-person Blackthorne Keep roster. His exact parentage, branch, age, spouse, children, and household remain unresolved; the age-twenty-two private crisis remains unspecified. The integrated literary route is [Volume XXXIX — The Measure of Access](./manuscript/character-development/expanded-journeys/39-the-measure-of-access.md); the three-stage Rimegard encounter is `corvin_measure_of_access` in `game/events-deck.js`. Transit permissions, surveys, costs, and construction are never implied by a petition or verbal assurance. Binding boundaries: [Lord Corvin Garamov Runtime Canon](./docs/LORD_CORVIN_GARAMOV_CANON.md).
