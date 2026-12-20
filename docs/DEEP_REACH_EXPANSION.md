# The Deep Reach — Subsurface Works, Survey and Logistics Register

## Canonical identity

The Deep Reach is a compartmentalized subsurface engineering, survey, industrial, waterworks and logistics service administered by **Korvin Varga — The Frost-Ledger** under the ultimate sovereign authority of **Eldar Garamov**. It is not an organised crime syndicate, independent polity, eighth empire, surface province, civilian settlement or replacement for the Domain's ordinary institutions.

Korvin's authority is operational and delegated. Eldar remains the sovereign decision-maker. Korvin may administer works, maintain records, direct the service's specialist teams and recommend an action; he cannot command the Black Banner, ordinary Domain forces or sovereign institutions.

## Scale and geography

- The 91,200 km² figure is a cumulative five-stratum network-equivalent: five overlapping strata of 18,240 km² each. It is not a flat cavern or new surface territory.
- Approximately 3,400 km of arterial galleries are mapped. The total network and its complete topology remain unknown.
- The five strata are **The Broken Crown**, **The Black Flumes**, **The Sunken Veins**, **The Iron Veins** and **The Crownless Deep**.
- Some passages are confirmed, some unverified, some restricted and some sealed. A discovered node does not prove that adjacent galleries are known or safe.
- No surface entrance is registered inside the surveyed Garamov Domain. Two external approaches are recorded only as compartmentalized labels, without surface coordinates or new surface route edges.
- Widow's Notch remains sealed. The Deep Reach does not reopen the condemned track or override the Closed-Frontier Law.
- The Domain's 18,240 km² area, 565 km frontier, 31,600 census, five towns, 18 villages, 12 hamlets, seven forts, 121 pillars, 387 cairns and 31 watch stations remain unchanged.

The underground graph remains separate from `ProvinceGraph`, `world-gazetteer.js` and the 16,384 × 8,192 surface manifest.

## Origin and history

The oldest infrastructure is attributed to the Forgotten First Empire's Elyrathi Office of Deep Works. Original functions included drainage, water management, protected mineral transfer, selected emergency storage and limited military logistics. Following Elyrath's collapse, successor authorities sealed, flooded or divided access. The Seven Seals are historical and legal safeguards, never supernatural mechanisms.

Korvin is a former Ironvale Chief Sub-Surface Cartographer. Over seventeen years he reclaimed viable fragments, rebuilt selected infrastructure and brought independent surveyors, miners, repair crews, waterway operators and specialist contractors under documented work agreements. His best modern survey is not complete. Exact founding years, complete maps, complete genealogies and unverified surface approaches remain unassigned.

## Command and accountability

**Command chain:** Eldar Garamov → Korvin Varga → Five Measures → Sector Wardens → engineering, survey, waterworks, industrial and contract crews.

The Five Measures retain their existing remits:

1. Administration, personnel rolls, sector accounts, work terms and internal adjudication.
2. Mining, finite mineral reserves, workshops, production quality and material accounting.
3. Navigation, freight schedules, waterways, drainage and infrastructure maintenance.
4. Intelligence validation, counterintelligence, source protection and information custody.
5. Site safety, lawful facility access, emergency response and reviewable security procedures.

The Five Measures are operational portfolios, not five new named characters or a council above Korvin. No Measure can override Eldar's sovereign authority.

All work is governed by recorded service terms, transparent compensation, age-appropriate labour protections, safe-work inspections and a documented grievance route. The Ledgerhouse preserves original terms, pay records, contracts and disputes. Contractors may challenge an entry or report an unsafe instruction. No debt bondage, trafficking, forced criminal service, assassination brokerage, illicit minting, organised smuggling or contract-violence service is part of the Deep Reach.

The Survey Wardens conduct route inspections, maintain access records and record safety closures. The Iron Hands remain a lawful facility-protection and internal safety service; their authority is limited to the facilities and orders lawfully delegated to them.

## Work organizations

- **The Ledgerhouse:** financial records, contracts, compensation, cargo accounts, work obligations and institutional archives.
- **The Hooded Pilots:** compartmentalized navigators who retain only the route knowledge needed for their assigned sectors.
- **The Canary Companies:** environmental monitors trained to identify dangerous changes in air, water and structural conditions.
- **The Black Flume Crews:** waterway maintenance, freight handling, drainage and controlled underground transport.
- **The Deepwrights:** engineers, miners, surveyors, repair crews and industrial specialists.
- **The Survey Wardens:** route inspectors, access custodians, safety auditors and closure-record keepers.
- **The Iron Hands:** lawful facility protection, emergency access control and reviewable internal safety enforcement.
- **The Contract Crews:** skilled and general work teams engaged under written terms, transparent compensation, training and safety requirements.

These are work organizations, not independent factions or sovereign houses. Their workforce remains separate from the Domain's 31,600-person census and from the Black Banner's 1,000 sworn members.

## Infrastructure and economy

The five strata retain their existing mapped layers and physical constraints. The Broken Crown contains surviving upper service galleries, drainage works, inspection chambers and partial archive rooms. The Black Flumes contain monitored waterways, transfer chambers, reservoirs and drainage corridors. The Sunken Veins contain finite surveyed mineral deposits. The Iron Veins house repair shops, managed metalworking, equipment stores and workshops. The Crownless Deep remains the least understood lower stratum, with flooded, collapsed, sealed and unverified installations.

The mineral economy remains limited by surveyed reserves, safe access, labour, tools, drainage, transport, imported inputs and buyers. The resource tables do not create unlimited wealth, arms, fuel or military supplies. Skeld pearls are imported merchandise, not local production. Internal Deep Reach funds and receipts remain separate from public Domain treasury and grain ledgers unless an explicitly recorded transfer occurs.

## Surface law, logistics and emergency support

The Deep Reach can provide limited reserve storage, selected emergency provisions, verified information handling, specialist maintenance parties and small-team movement through confirmed underground corridors. It can support an out-of-supply field party only through a finite ration transfer that respects existing carrying capacity and cooldown rules.

It cannot:

- add surface settlements, provinces, population or route edges;
- create troops, enlarge the Black Banner or command Domain forces;
- automatically liberate occupied provinces, change surface ownership or win a siege;
- bypass the Closed-Frontier Law or create an unregistered surface entrance;
- treat an inherited or unverified map as a currently safe route;
- use smoke, flooding or structural collapse as an automatic weapon or guaranteed victory.

Underground work is a specialist engineering and small-party problem. Resolve movement, visibility, fatigue, finite supplies, air quality, water level, structural stability, fire risk and route integrity. Cavalry, artillery, shieldwall, square and standard heavy formations remain unavailable in the underground theatre.

## Gameplay and evidence

The Deep Reach panel exposes the five strata, survey progress, known and restricted nodes, Korvin, the command hierarchy, work organizations, workforce estimate, finite commodity stocks, maintenance reports, safety events and sovereign orders. Orders flow through the immutable simulation command queue and are recorded in the Chronicle.

Rumours, unverified reports, incomplete maps and restricted archives are not promoted to confirmed facts without a credible evidence path. A technical warning is not proof of sabotage; a missing entry is not proof of theft; a disputed work term is not proof of trafficking. Investigations preserve source records and objections.

## Repository integration and validation

- `game/deep-reach.js`: map data, bounded simulation, commands, route search, legacy-save migration and invariant checks.
- `game/npc-dossiers.js`, `game/npc-brain.js`, `game/character-literary-canon.js`: supplemental Korvin profile and persistent memory, without changing the canonical cognitive roster.
- `game/political-registry.js`: subsurface work, place and organization archive entries.
- `game/ui/deep-reach-drawer.js`, `game/ui-drawers.js`, `game/ui-chrome.js`, `game/main.js`: campaign panel and delegated sovereign actions.
- `game/engine-core.js`: opening state, daily pulse, command dispatch and invariants.
- `game/tactical-battle.js`: explicit subterranean tactical descriptor; no underground node is mapped as a surface settlement.
- `scripts/validate-world-canon.mjs`, `tests/deep-reach.test.mjs`: protected-world and behaviour checks.

Legacy save labels are migrated to the lawful service names without changing existing quantities, map status, route permissions or Korvin's relationship values. The five strata, 91,200 km² cumulative network-equivalent, approximately 3,400 mapped arterial kilometres, incomplete survey, zero registered entrances inside the Domain, two unlocated external approaches, sealed Widow's Notch, workforce estimate and finite resource records remain intact.

The implementation remains dependency-free and strictly non-supernatural. Test results must be reported only after the commands have actually been executed.

## Literary history and character accountability — Volume XXXIII

[**XXXIII — The Account Beneath the Mountain**](../manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md) adds four authorial, third-person-limited pre-campaign scenes for Korvin Varga. It deepens the established Ironvale cartographic career, gives him a bounded family background, dramatizes the Five Measures as differentiated institutional remits and develops his respect-based loyalty to Eldar.

The Five Measures remain the existing five portfolios; they are not promoted into five new named NPCs. Korvin's relatives are authorial supporting figures only. Neither the family scenes nor the institutional history add runtime memories, relationship-score changes, active workforce members or campaign outcomes.

The new journey route is separate from the cognitive cast's canonical roster: Korvin remains a supplemental subsurface character with his established literary profile and persistent memory. The private scenes are not copied into NPC dialogue prompts or shared NPC knowledge. The mineral-ledger, labour-roll audit, lower-works survey and future fate of the Deep Reach remain open, player-contingent arcs.
