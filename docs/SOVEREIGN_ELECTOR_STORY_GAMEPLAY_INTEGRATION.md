# Sovereign & Elector Story/Gameplay Integration

**Status:** Implemented on the sovereign-elector-character-integration branch; CI validation pending.  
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

The historical sovereign/Elector integration originally added 45 authored events across 15 arcs, producing a 631-expansion / 69-arc / 207-stage snapshot at that point in the repository's history. That figure is a historical integration baseline, not the current repository-wide count.

The repository-wide acceptance baseline is maintained by `tests/authored-event-expansion.test.mjs` and `tests/full-campaign-harness.test.mjs`: **760 authored expansions, 791 total dilemma events, 2,373 choices, 112 authored arcs and 336 authored stages** (with 117 total registered arc chains including five legacy chains). The Crown and the Measure supplement is intentionally count-neutral: it revises six existing Rovan/Darius stage descriptions and choice labels, adds one author-only manuscript file and two existing-character dossier routes, and introduces no new event, choice, arc, stage, counter or runtime subsystem.

CI must confirm current event-deck counts, stage prerequisites, engine command resolution, save/load parity, sovereign/Elector record integrity and all prior canon tests. Structural tests establish integration and continuity assertions, not literary superiority; scene-level editorial review and campaign play remain necessary.


## Supplementary material-pressure integration — Volume XLIII

Volume XLIII, [The Crown and the Measure](../manuscript/character-development/expanded-journeys/43-the-crown-and-the-measure.md), deepens the two existing ruler arcs without adding chains or changing their schedule:

| Existing arc | Existing stage | Integrated material evidence | Existing decision record |
|---|---:|---|---|
| Rovan — Three Stores for One Northern Winter | Day 29 | Inner hemp wear beneath a tarred ferry cable; reported route availability is not unrestricted load capacity. | `rovan_watch_evidence_decisions` |
| Rovan — Three Stores for One Northern Winter | Day 45 | One matched ox team and handler appear under two household entries; shared use is not proof of levy fraud. | `rovan_levy_burden_decisions` |
| Rovan — Three Stores for One Northern Winter | Day 61 | Gross sack weight is not net usable salt; an itinerant merchant's bronze weight and claimed Ashen mark remain unverified. | `rovan_northern_cost_decisions` |
| Darius — The Province That Returned the Form | Day 29 | A warning bell cracks on its first test; casting inputs and inspection records do not identify a cause by themselves. | `darius_provincial_capacity_decisions` |
| Darius — The Province That Returned the Form | Day 45 | Registered hearths do not prove current resident labour; seasonal absence, departure and evasion remain distinct. | `darius_local_schedule_decisions` |
| Darius — The Province That Returned the Form | Day 61 | Bridge lime is still curing; a separate frontier assay docket lacks the current weight and its custody chain. | `darius_decree_audit_decisions` |

The borrowed-seal matter is deliberately split. Rovan receives a merchant's copy and the disputed weight in Garam. Darius receives the frontier office's earlier assay entry in the Ashen administrative channel. Neither record transmits the other ruler's deliberation, and neither decision automatically changes trade rights, jurisdiction, the Compact, a treaty or a diplomatic relationship. The player still chooses independently within each existing stage.

These are six revised stage descriptions and choice sets inside the same fifteen existing arcs. The 631-expansion / 69-arc / 207-stage baseline and the full dilemma-deck counts remain unchanged. The existing sovereign/elector counters, attributed decision history, personal consequences and save/load behavior are reused; no new tracker or event stage is introduced.


## Supplementary material-pressure integration — Volume XLIV

[Volume XLIV — The Prices Without a Master](../manuscript/character-development/expanded-journeys/44-the-prices-without-a-master.md) adds seventeen player-contingent three-stage chains for the five remaining underwritten rulers, all seven Electors and five senior power figures. It does not duplicate Rovan III and Darius Varkhan, whose current arcs were deepened in Volume XLIII. Stages become available at Campaign Days 77, 93 and 109 and each later stage requires the exact preceding branch choice.

- Twelve chains reuse the current `SOVEREIGN_ELECTOR_TRACKS`; three stage counters are appended to each existing track. The owner map uses an explicit counter offset so the new counters cannot collide with existing chains.
- Five chains for Edric, Hadran, Seraphine, Nadir and Zahra stay outside the Electoral ledger and use the existing participant-specific NPC, personal-consequence, Chronicle and save/load path.
- All new choice effects are record-only at the world-state layer. The player's chosen branch, participant memory, Chronicle entry and attributed decision record persist, but a chosen inspection does not certify a repair, delivery, survey, safe route, training result, legal settlement or treaty.
- Aldric III's relay scene is historical and dossier-only. Aldric remains deceased at Campaign Day 1; no posthumous agency or new player chain is added.

The updated event registry is **760 authored expansions, 791 total events, 2,373 choices, 112 authored three-stage arcs / 336 stages, and 117 total chains including five legacy chains**. Updated domain counts: political 121, military 118, economic 121, diplomatic 84, social 90, dynastic 62, personal 83 and sovereign 81.

Acceptance invariants: no Elector leaning or support change; no automatic recognition; no force, readiness or movement change; no treasury, grain, route, territory, jurisdiction, toll, treaty, office, ownership or delivery change. Authorial prose is not NPC memory, and the behavioural seven, relationship seven and unspoken-debt ledger remain separate.

## Volume XLV — Eldar relationship consequences

The seven new relationship chains are additive and do not change any sovereign/Elector counter, vote, treaty, force, jurisdiction or office. Rovan III and Darius Varkhan retain their existing Volume XLIII stories and gameplay chains. The claimant hearing is locked behind the existing Crimson-Sealed Letter courier decision; it does not preselect a claimant or Elector result.
