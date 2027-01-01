# Roderan and Elira Garamov — Story & Gameplay Integration

**Status:** Integrated historical-character and archive expansion  
**Scope:** Companion narrative, literary profiles, Family Tree dossiers and read-only in-game archive access  
**Campaign boundary:** Campaign Day 1 · Eldar age 32  
**Implementation principle:** Expand the parents’ independent lives and the way their teaching is inherited without making either parent a living Campaign Day 1 actor.

## 1. Canon anchors retained

### Roderan Garamov — The Frost Marshal
- Common-born career soldier; rose through service to Lord Marshal of the Frost-Vanguard.
- Vane Garamov’s elder son; Halvar’s older brother; husband of Elira; father of twelve children: Serella, Eldar, Banu, Gunay, Damir, Toğrul, Zarifa, Rashad, Nargiz, Shabnam, Farid and Gamar.
- Defended unpaid veterans, opposed uncompensated requisition from mountain households and refused punitive orders against communities whose obligations had been met.
- King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution at Frostgate Outer Hall when Eldar was fifteen.
- No inherited ducal title, Grand Dukedom, Warden-Lordship, sovereign authority or automatic transfer of command.

### Elira Garamov — The Keeper of the Field Names
- Common-born field medical support worker with supply-accounting and casualty-record responsibilities.
- Wife of Roderan; mother of twelve children: Serella, Eldar, Banu, Gunay, Damir, Toğrul, Zarifa, Rashad, Nargiz, Shabnam, Farid and Gamar.
- Seized as a hostage at the same event as Roderan’s execution; held in the Bitterglass custody network.
- Preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and attached orders. Copied Compact clauses and garrison-payroll material reached Master Odran Voss through a bribed or sympathetic salt-and-provision wagoner; the wagoner’s identity and route remain unresolved.
- Remaining Arveth loyalists killed Elira during a Bitterglass transfer ordered by Bastian Harrow when Eldar was twenty-seven. The exact day, transfer site, witnesses and body-recovery details remain unestablished.
- The surviving Field Names Ledger is fragmentary and not self-authenticating. It supplies evidence leads, not automatic verdicts.
- No Duchess title, sovereignty, military command or active Campaign Day 1 presence.

## 2. Story integration

The new companion scene, `manuscript/eldar-garamov/companion-scenes/roderan-and-elira-the-two-educations.md`, adds a pre-age-fifteen family episode built around four connected movements:

1. **First snow and field maintenance:** Roderan teaches route inspection, shelter readiness, repair discipline and the difference between a temporary fix and a completed task.
2. **Names beside numbers:** Elira demonstrates field medical support, supply-record discipline, careful questioning and the difference between a discrepancy and a proven offence.
3. **The map and the account:** Their marriage is shown as equal practical partnership: Roderan’s operational plan is tested against Elira’s transport and supply records; they revise the plan without turning disagreement into rivalry.
4. **What the house kept:** The scene follows Serella, Eldar and Toğrul as its three viewpoint children; it does not limit the wider family to three siblings. The other nine children have distinct roles and memories recorded in the twelve-sibling register.

The scene is intentionally undated within the established childhood period. It does not add a battle, named campaign, international victory, named subordinate, casualty figure, new location or new office. It does not repeat the execution or captivity scenes already established elsewhere.

## 3. Independent character profiles

The new historical archive registry and literary profiles distinguish the parents:

| Character | Independent discipline | Distinct narrative pressure |
|---|---|---|
| Roderan | Frontier inspections, fortification readiness, winter logistics, stores, route discipline and obligations to soldiers and civilians | Military readiness versus unjust requisition; earned command versus Crown abuse |
| Elira | Field medical support, supply accounts, casualty records, household law, petitions and evidence provenance | Administrative totals versus individual lives; preservation versus the limits of incomplete evidence |

They are not one composite “ideal parent.” Roderan scenes should show how a physical system works and what fails when neglected. Elira scenes should show how a rule or account reaches a household, petitioner, worker or soldier.

## 4. Family and relationship integration

- **Roderan ↔ Elira:** mutual competence, candid disagreement, private warmth and separate expertise. Elira is not subordinate to Roderan’s command; Roderan does not replace her judgement.
- **Serella:** archival order, household law, source discipline and diplomatic poise are developed without reducing her to a copy of Elira.
- **Eldar:** receives both fieldcraft/logistics and civic/evidentiary education. His later sovereignty still derives from the public mandate at age twenty and the Second Garamov Compact at twenty-five, not inheritance from Roderan.
- **Toğrul:** develops strength under restraint, patience and practical care. His established age relation, household-champion role and non-membership in the Black Banner remain unchanged.
- **Vane and Halvar:** Roderan remains Vane’s elder son and Halvar’s elder brother; no new genealogy or succession claim is introduced.

The first-snow inspection, table observations, mending and evening map/account session are dramatized as household practices in the new companion scene. They do not become a new formal institution or a gameplay stat modifier.

## 5. In-game integration

The Family Tree already contains Roderan and Elira as deceased parent nodes. This integration makes both nodes open a read-only historical dossier:

**Family Tree → Roderan / Elira → Open Full Dossier → Companion Story / Chronicle Mentions**

Each dossier is marked **Deceased · Historical Archive** and presents:
- established identity and chronology;
- the character’s own discipline and principles;
- the distinct lessons passed to the children;
- household and relationship context;
- explicit continuity and knowledge boundaries;
- a link to the shared companion scene;
- a Chronicle Mentions route.

The dossier deliberately exposes no Parley, Draft Writ, Cipher Desk, current schedule, active ambition, live relationship score, military command or Atlas location action for either parent.

### State and roster boundaries
- Parents are not inserted into `CANON_CHARACTERS`, the live cognitive NPC roster, persistent NPC memory, settlement-presence lists, military rosters or save-state arrays.
- No new soldier, unit, casualty, population, settlement, map pin, route, treasury value, campaign event or war trigger is created.
- No relationship score or family-cohesion value is changed just because the archive is opened.
- The Family Tree continues to show both parents as deceased, with no sovereign succession claim.
- The new dossiers are archive navigation and historical reading, not present-day dialogue agents.

### Elira’s evidence boundary in gameplay
The dossier states that Field Names Ledger fragments are incomplete and require corroboration. The interface does not auto-authenticate a fragment, convict a named person, reveal the unknown wagoner, identify the unnamed Custody Warden, or resolve Elira’s final transfer details.

## 6. Proposed continental achievements — not promoted to canon

Earlier brainstorming proposed specific Roderan achievements involving the Eastern Steppe, Avarran High Empire, Ashen Empire and Skeld coast. The currently retrieved canon establishes Roderan’s frontier doctrine and service, but does not verify those specific victories or campaign records.

For that reason, these remain authorial expansion seeds only:

| Proposed theatre | Potential grounded subject | Current status |
|---|---|---|
| Eastern Steppe | Seasonal pasture, remount condition and water access | Unverified |
| Avarran High Empire | Mountain-pass reconnaissance and winter patrols | Unverified |
| Ashen Empire | Customs, route inspections and mineral/timber survey disputes | Unverified |
| Skeld | Winter coastal watch and beacon readiness | Unverified |
| Royal Court | Harrow’s presentation of Roderan’s dispatches and credit | Unverified |

Do not surface these as historical achievements, give them exact dates or casualty totals, place new campaign markers, or connect them to the existing Day 35, 58, 82 or 107 campaign calendar unless authoritative evidence and continuity review support the addition. The phrase “the Frost Marshal’s word” and any specific uniform/portrait description also remain proposed, not established.

## 7. Verification targets

- Both historical parents open successfully from the Family Tree.
- Both dossiers are explicitly read-only and labelled historical/deceased.
- Neither parent appears in living NPC, persistent memory or settlement-presence registries.
- Roderan’s age-15 execution and Elira’s age-15 seizure / age-27 custody death remain fixed.
- The dossier links to the new companion scene through the existing manuscript reader.
- No changes are made to the campaign’s forces, casualties, treasury, populations, world map or event calendar.
- The project’s lint, release preflight, tests and build checks must be run in a local checkout before merge. This environment cannot resolve GitHub for local checkout execution, so remote CI status must be checked separately and no unrun test is represented as passed.


## Volume LXIX retrospective biography link

[The Histories Beneath the Seal](../manuscript/character-development/expanded-journeys/69-the-histories-beneath-the-seal.md) deepens the distinct historical inheritance of Roderan, Elira, Vane and their twelve children and explains the bounded documentary connection between Elira's surviving fragments and Odran Voss. It adds no new parent-child branch beyond Roderan and Elira's twelve children, battle, office, casualty or active parent NPC. Vane's only two established Vane-led teaching episodes with Eldar remain the ninth-year source-of-account lesson and the fourteenth-year revisable-judgement lesson. Elira's ledger remains fragmentary; the wagoner and route remain unknown. The Godot Archive keeps this volume retrospective and read-only under `ext_1093`; its nine new child references are linked from the authoritative family register and the corresponding character dossiers.
