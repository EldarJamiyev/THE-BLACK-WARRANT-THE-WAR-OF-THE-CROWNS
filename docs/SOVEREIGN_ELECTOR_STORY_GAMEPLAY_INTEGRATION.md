# Sovereign & Elector Story/Gameplay Integration

> **Campaign Day 1 boundary:** This file's conditional post-opening campaign scenarios are preserved verbatim as non-canonical authorial archive/design reference only. King Aldric III's death at Campaign Day 1 ends the authored historical story and begins the game. None of these draft branches is treated as pre-Day-1 history, delivered as a post-opening authored scene, or dispatched by the live game. No content or possible branch is deleted; outcomes remain unresolved.


**Status:** Preserved legacy integration reference; its authored post-opening story arcs are retired from live dispatch. Existing biographies, political boundaries and Archive material remain intact.  
**Scope:** Seven constituent imperial rulers, Valedorn's incumbent Queen, and all seven Electors.  
**Canonical story source:** [Volume XL — The Sovereign Debts and Seven Electoral Vows](../manuscript/character-development/expanded-journeys/40-the-sovereign-debts-and-seven-electoral-vows.md).

## Roster and campaign arcs

| Political office | Character | Three-stage campaign arc |
|---|---|---|
| King of Garam | Rovan III | Three Stores for One Northern Winter |
| Emperor of Ashen | Darius Varkhan | The Province That Returned the Form |
| Great Khan of the Eastern Steppe | Arslan Temur | The Cistern Share After the Dry Week |
| Empress of Avarra | Yseld Avarenne | The Gallery and the Toll Seal |
| Empress of Ordel | Talia Ordel | The Gauge at Two Doors |
| Sea-Empress of Skeld | Ysra Hald | The Warning at the Edge of the Chart |
| Empress of Thornwald | Maelin Thornhart | The Wayhouse With Two Doors |
| Incumbent Queen of Valedorn | Isolde Valemont | The Audience Without a Seal |
| Church of First Light Elector | Aurelian IX | The Sanctuary Is Not a Crown |
| Lord Paramount of Western Houses | Cedric Ashbourne | The Houses He Can Actually Speak For |
| Marquess of Northern Marches | Valric Thornwall | The Petition from the Three Northern Roads |
| Countess of Goldmere | Elsbeth Goldmere | Grain Is Not a Vote |
| Grand Duke of Veyrmark | Othmar | A Guarantee Must Have an Enforcer |
| Lord of Ironvale | Oswin Ironholt | The Furnace Cannot Temper a Promise |
| Chartered Cities Elector | Lysa Quill | The Mark Beside the Number |

Each arc has stages at Days 29, 45 and 61, with three meaningful player choices per stage. Follow-up stages require the selected previous branch using the existing authored-event story flags. The character remains the existing canonical NPC and retains the existing role, polity, title, knowledge boundaries and personality profile.

## Runtime integration

- game/authored-events/sovereign-elector.js owns the 45 authored dilemma seeds.
- game/sovereign-elector-ledger.js defines the 15 office tracks, 45 stage counters, validation, save-state initialization and bounded attributed history.
- game/authored-event-expansion.js converts each stage into the existing authored-event format and attaches one stage counter to each choice.
- game/engine-core.js applies the selected delta during the existing RESOLVE_DILEMMA path. The existing NPC delta, personal consequence, chronicle and decision-record pathways continue to operate.
- game/character-journey-weave.js routes Volume XL to all 15 character dossiers without copying private prose into live dialogue or shared memory.
- game/ui/court-dashboard.js exposes the ledger in Royal Court → Realm Intel, divided into sovereign and Elector groups, with dossier links and the latest attributed choices.
- tests/sovereign-elector-integration.test.mjs checks the 15 arcs, 45 stages, counter attribution, save/load persistence, unchanged Elector votes and force totals, dashboard visibility and dossier routes.

## Persistent state

The ledger lives under state.politics.sovereignElectorLedger:

- version: ledger version.
- streams.sovereigns: counters for the seven imperial rulers and Isolde.
- streams.electors: counters for the seven Electoral offices.
- history: up to 80 recent player decisions, with day, character, stream, event, location, selected option and a concise consequence statement.

The counters are institutional activity records, not personal attributes, relationship scores, automatic political support, approval ratings or completed outcomes. A stage counter means that the player selected and resolved that branch; it does not certify that the stated physical or legal objective succeeded.

## Canon and simulation invariants

1. The Seven Electors remain distinct from the seven imperial crowns. Attendance, consultation or a scene does not create an Elector vote.
2. Four of seven formal recognitions remain necessary for the High Throne. No arc automatically increases support, flips a leaning, authenticates a claimant or resolves succession.
3. The incumbent Queen Isolde remains an incumbent claimant, not a recognized High Sovereign merely by controlling the capital.
4. Eldar remains sovereign of the self-governing Garamov Domain within Garam; he does not become ruler of all Garam or commander of its Imperial Army.
5. No story choice changes territorial boundaries, law, access rights, offices, force totals, fleet readiness, resource stock, grain availability, deliveries or treaties without the existing authoritative game system and its own validation.
6. A promise, forecast, authorization, dispatch, arrival, receipt, inspection and accepted delivery remain distinct states.
7. A technical survey is not construction approval; a maintenance plan is not a completed road; a hull on a register is not a seaworthy vessel; a muster total is not spare strength.
8. The world remains strictly non-supernatural. No ghost, magic, divine proof, omniscient NPC or immortal ruler is introduced.
9. Existing seven-axis directed relationships remain authoritative. Authorial scenes add context only; relationship changes require a real in-world event, credible knowledge, participant-specific interpretation, memory and follow-through.
10. The new history is authorial material. It is not injected into public knowledge, private NPC memory, source compartments or a character's live beliefs.

## Verification expectations

The authored-event expansion baseline changes from 586 authored expansions / 54 arcs / 162 stages to 631 expansions / 69 arcs / 207 stages. The full dilemma deck changes from 617 events / 1,851 options to 662 events / 1,986 options. The 45 new choices add exactly 15 arcs × 3 stages × 3 choices. Existing legacy chains remain unchanged.

CI must confirm event deck counts, stage prerequisites, engine command resolution, save/load parity and all prior canon tests before this branch is treated as fully validated. Structural tests establish integration and continuity assertions, not literary superiority; scene-level editorial review and campaign play remain necessary.



## Current Godot runtime — canonical seven-office council

The historical chapter and its fifteen character/office stories remain pre-Campaign Day 1 reference material. Their former post-opening day schedules are retired; this contract does not reactivate those authored dispatches or alter the Day-1 boundary.

The live succession system is owned by `black_warrant_godot/src/core/campaign_modules/electoral_council.gd` and exposes exactly these seven offices and existing holders:

| Electoral office | Holder | Public question carried into play |
|---|---|---|
| Church of First Light | Pontiff-King Aurelian IX | Lawful succession, the Coronation Charter, sanctuary and the evidentiary status of the Last Testament |
| Western Houses | Lord Paramount Cedric Ashbourne | Enforceable security guarantees and the limits of the houses he can speak for |
| Northern Marches | Marquess Valric Thornwall | Frontier defence, regional autonomy and respect for the Garamov Compact |
| Goldmere | Countess Elsbeth of Goldmere | Grain routes, stores, credit and verifiable delivery obligations |
| Veyrmark | Grand Duke Othmar | Neutrality and guarantees with a credible scope and enforcer |
| Ironvale | Lord Oswin Ironholt | Foundry fuel, labour, contracts and military supply commitments |
| Chartered Cities | Magister Lysa Quill | Charter rights, municipal courts, civic autonomy and predictable trade |

The office registry, not the seven-empire list, defines the electoral denominator. Valedorn's incumbent Queen Isolde, King Rovan III, the seven imperial rulers, the Garamov Domain and the Marcher League do not occupy a substitute Elector seat.

The Day-1 runtime opens at **0/7 formal recognitions**. Sending a sealed petition costs 800 SM and improves diplomatic standing by 14; subsequent envoys cost the same. Petition delivery and standing are recorded independently from the vote. At 75/100 standing, the player may request a formal decision; only the explicit recognition action increments the seven-office tally. Four formal recognitions—not a private assurance, a petition, a relationship score or a standing threshold—trigger the acclamation dispatch.

The existing Domain & Crowns screen presents the correct office holder, distinct public consideration, standing, petition status, formal-recognition status and dossier link. The Story & Evidence docket includes guarded Locate actions for verified existing map nodes; the Northern Archipelago action focuses the Monolith frontier reference without creating an island or route. The acclamation choice records player-directed acceptance, deferral or refusal of personal investiture. Refusal preserves the four office records and does not crown Eldar, choose a successor, teleport him, change jurisdiction or settle Valedorn's separate Lion Crown. The status persists through the existing SAVE_VERSION 7 codec without a migration or version bump. The additional `high_throne_status` and canonical office records are additive to SAVE_VERSION 7. Legacy saves discard the former pseudo-Elector entry for House Garamov and do not inherit its invalid vote; only identity-matched Elsbeth and Othmar standing is retained.

Regression coverage is in `black_warrant_godot/tests/test_seven_elector_council.gd`, run by the existing Godot 4.8 canonical validation workflow.
