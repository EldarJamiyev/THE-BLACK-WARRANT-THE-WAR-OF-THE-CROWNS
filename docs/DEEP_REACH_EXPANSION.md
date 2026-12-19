# The Deep Reach — Implementation and Canon Register

## Canonical identity
The Deep Reach is an underground criminal, industrial and intelligence network administered by **Korvin Varga — The Frost-Ledger** under the ultimate sovereign authority of **Eldar Garamov**. It is not a polity, eighth empire, surface province, civilian settlement or replacement for the Domain’s existing institutions.

## Scale and geography
The 91,200 km² figure is a cumulative five-stratum network-equivalent: five overlapping strata of 18,240 km² each. It must never be represented as a flat cavern of five times the Domain’s footprint. Approximately 3,400 km of arterial galleries are mapped; the total network remains unknown. The underground graph is kept separate from `ProvinceGraph`, `world-gazetteer.js` and the 16,384 × 8,192 surface manifest.

The five strata are The Broken Crown, The Black Flumes, The Sunken Veins, The Iron Veins and The Crownless Deep. Some passages are confirmed, some unverified, some restricted and some sealed. A discovered node does not imply that its adjacent corridors are known.

No access point is registered inside the surveyed Garamov Domain. Two external approaches are recorded only as compartmentalized labels, without map coordinates or new surface route edges. Widow’s Notch remains sealed. The Domain’s area, 565 km frontier, settlement count, 31,600 census, 121 pillars, 387 cairns and 31 watch stations remain unchanged.

## Origin and history
The oldest infrastructure is attributed to the Forgotten First Empire’s Elyrathi Office of Deep Works. Original functions included drainage, water management, protected mineral transfer, selected emergency storage and limited military logistics. Following Elyrath’s collapse, successor authorities sealed, flooded or divided access. The Seven Seals remain historical and legal safeguards, never supernatural mechanisms. No unsupported exact founding year, full map, complete genealogy or universal Severed Legions tunnel operation is created.

Korvin is a former Ironvale Chief Sub-Surface Cartographer. Over seventeen years he reclaimed viable fragments, rebuilt selected infrastructure and organized rival criminal operators. His best modern survey is not complete. His authority is operational, not constitutional or military.

## People, command and accountability
Command chain: Eldar Garamov → Korvin Varga → Five Measures → Sector Wardens → work organizations and contractors. The Five Measures cover administration, extraction/industry, transport/waterworks, intelligence validation and internal security.

Organizations represented in the archive include the Ledgerhouse, Hooded Pilots, Canary Companies, Black Flume Crews, Deepwrights, Quiet Knives, Iron Hands and Debt Crews. Assassins and contract violence exist as restricted criminal activity; they are not lawful sovereign warrants or Black Banner service. The underworld workforce is not added to the Domain’s census.

Eldar’s sovereign conditions prohibit trafficking, exploitation of children, attacks on innocent Domain civilians, unlawful seizure of lawful Domain property and destruction of essential civilian water, grain or medical infrastructure. Debt claims and coercive labor can be investigated and reformed; Korvin is accountable for abuses under his administration. This does not rewrite Eldar’s honour or moral canon.

## Economy and simulation
Gemstones are finite: rubies and sapphires from corundum; emeralds and other beryl; amethyst-bearing quartz; selected industrial minerals. Skeld pearls are imported cargo, not local deposits. Output is reserve-bound and sales occur only through an internal market model. Internal cash and asset valuations never transfer automatically to the public Garamov treasury. Maintenance, repair materials, emergency grain and waterworks capacity are finite.

Daily simulation processes underground maintenance, extraction and internal sales. Sovereign orders commission ledger audits, survey a further stratum, repair waterworks, suspend/resume extraction under physical safety thresholds, commission an unverified intelligence lead or authorize a limited ration transfer to a field party confirmed out of supply. The emergency ration channel is finite and cooldown-limited.

## Warfare and tactical limits
The Deep Reach can support limited emergency provisions, protected storage, selected information movement and specialist operations through confirmed underground routes. It cannot create troops, automatically liberate occupied provinces, change surface ownership, bypass surface law or win sieges by itself. An explicit support helper exposes readiness and limitations. The tactical bridge describes small infantry detachments, restricted visibility, finite supplies and physical air/water/structural hazards. Cavalry, artillery, shieldwall, square and standard heavy formations are unavailable in the underground theatre.

## Gameplay and evidence
The Underworld drawer exposes the five strata, survey progress, known/restricted nodes, Korvin, the command hierarchy, institutions, workforce estimate, finite commodity stocks, reports, events and sovereign orders. Orders flow through the immutable simulation command queue and are recorded in the Chronicle. Rumors, unverified reports, incomplete maps and restricted archives are not promoted to confirmed facts without play-driven evidence.

## Repository integration and validation
- `game/deep-reach.js`: data, bounded simulation, commands, routes and invariant checks.
- `game/npc-dossiers.js`, `game/npc-brain.js`, `game/character-literary-canon.js`: supplemental Korvin profile and persistent memory, without changing the canonical roster.
- `game/political-registry.js`: supplemental archive entries, without modifying the 1,015 extended Story Card JSON or 10 core cards.
- `game/ui/deep-reach-drawer.js`, `game/ui-drawers.js`, `game/ui-chrome.js`, `game/main.js`: campaign UI and delegated sovereign actions.
- `game/engine-core.js`: opening state, daily pulse, command dispatch and invariants.
- `game/tactical-battle.js`: explicit underground tactical descriptor; no underground node is mapped as a surface settlement.
- `scripts/validate-world-canon.mjs`, `tests/deep-reach.test.mjs`: protected-world and behavior checks.

The implementation remains pure 2D, dependency-free and strictly non-supernatural. Tests must report actual outcomes; no unrun command may be described as passed.

## Literary history and character accountability — Volume XXXIII

[**XXXIII — The Account Beneath the Mountain**](../manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md) adds four authorial, third-person-limited pre-campaign scenes for Korvin Varga. It deepens the already-established Ironvale cartographic career, gives him a bounded family background, dramatizes the existing Five Measures as competing institutional remits, and develops his respect-based loyalty to Eldar.

The Five Measures remain the existing five portfolios—administration, extraction/industry, transport/waterworks, intelligence validation and internal security. They are not promoted into five new named NPCs. Korvin's relatives are authorial supporting figures only. Neither the family scenes nor the institutional history add runtime memories, relationship-score changes, active workforce members or campaign outcomes.

The new journey route is deliberately separate from the cognitive cast's canonical roster: Korvin remains a supplemental Deep Reach character with his existing literary profile and persistent memory. His dossier can discover the authorial-history pointer; the private scenes are not copied into dialogue prompts or shared NPC knowledge. The available mineral-ledger, labor-audit, underground-war and fate-of-the-Deep-Reach arcs remain unresolved. The five strata, surface-access restrictions, finite resources and sovereign chain of command are unchanged.
