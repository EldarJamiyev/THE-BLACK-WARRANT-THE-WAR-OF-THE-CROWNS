/**
 * Track D: Illustrated CK3-Style Royal Court & Frontier Dilemma Engine (game/events-deck.js)
 *
 * Provides 16 canon-grounded campaign dilemmas triggered by days elapsed, winter/autumn shifts,
 * frontier security, elector diplomacy, and espionage hooks. Every dilemma presents 3 clear
 * strategic choices (Compact Law, Martial Deterrence, Subtle Intrigue) with transparent previews.
 */
import { ART_ASSETS, EXTENDED_ART_ASSETS } from './canon-data.js';

export const DILEMMA_EVENTS = Object.freeze([
  {
    id: 'evt_rovan_winter_ultimatum',
    title: 'King Rovan III’s Sealed Winter Dispatch',
    category: 'Northern Compact & Sovereignty',
    art: ART_ASSETS.locations.rimegard,
    minDay: 2,
    summary: 'Two Direwolf outriders wait beyond Frostgate Outer Hall bearing Rovan III’s crimson scroll: Garam offers 220 tonnes of salt-beef if Eldar opens the 565 km perimeter to two northern royal legions "for winter exercise."',
    choices: [
      { id: 'cite_compact', label: 'Cite the Ancient Garamov Compact (Refuse Passage)', preview: '+8 Legality · +4 Honour · Closed Frontier Intact', effects: { legality: 8, honour: 4, npcDelta: { id: 'rovan_iii', trust: -6, standing: 6, deterrence: 8 }, chronicle: 'Eldar refused Rovan III’s request under Clause IV of the Compact.' } },
      { id: 'exchange_levy', label: 'Purchase Provisions at Double Toll Without Passage', preview: '-1,400 SM · +160 t Grain · +4 Honour', effects: { treasurySM: -1400, grainStoresT: 160, honour: 4, legality: 3, chronicle: 'Bought Garam provisions strictly at Frostgate Exchange Yard.' } },
      { id: 'secret_counter', label: 'Delay Envoys & Disperse Counter-Ciphers in Rimegard', preview: '+6 Dread · +12 Spy Network · +2 Skill Pts', effects: { dread: 6, legality: -2, spyBoost: { targetId: 'valedorn_city', amount: 12 }, skillPoints: 1, chronicle: 'Turned Rovan’s courier halt into an intelligence harvest.' } }
    ]
  },
  {
    id: 'evt_veiled_court_cipher',
    title: 'Intercepted Seal in the Blackthorne Archives',
    category: 'Household Intrigue',
    art: ART_ASSETS.factions.householdKeep,
    minDay: 3,
    summary: 'Lady Ysabet Marlowe and Lucien Veyne bring a scorched ledger leaf pulled from the hearth flue: unsigned ciphers routing southern silver through Ironvale toward the Veiled Court.',
    choices: [
      { id: 'quiet_audit', label: 'Audit the Smelters Quietly & Question Cassian Alone', preview: '+6 Legality · +500 SM Seized · Expose Lead', effects: { legality: 6, treasurySM: 500, exposeVeiledLead: true, npcDelta: { id: 'cassian_garamov', trust: -10, standing: 4, deterrence: 6 }, chronicle: 'Audited Ironvale ciphers privately, cornering the Veiled Court ring.' } },
      { id: 'public_purge', label: 'Seize Suspects Before the Morning Assembly', preview: '+10 Dread · -4 Mercy · +1,100 SM Confiscated', effects: { dread: 10, mercy: -4, treasurySM: 1100, bannerMorale: 3, chronicle: 'Publicly purged suspect factors before Blackthorne’s assembled banner.' } },
      { id: 'feed_disinfo', label: 'Let Master Lucien Feed False Routes Southward', preview: '-300 SM · +18 Spy Network · +1 Mastery Pt', effects: { treasurySM: -300, spyBoost: { targetId: 'valedorn_city', amount: 18 }, skillPoints: 1, chronicle: 'Seeded fabricated muster numbers into southern cipher channels.' } }
    ]
  },
  {
    id: 'evt_goldmere_grain_convoy',
    title: 'Blocked Grain Barges Below Blackfen Bridge',
    category: 'Logistics & Winter Stores',
    art: ART_ASSETS.locations.goldmere,
    minDay: 4,
    summary: 'Countess Elsbeth’s grain barges from Goldmere stalled outside the Twin Basalt Watchtowers under rising Ordel marsh mist while mercenary toll-collectors demand Crown tribute.',
    choices: [
      { id: 'escort_vanguard', label: 'Send Black Banner Riders to Clear the Flagstone Span', preview: '+220 t Grain · +6 Honour · -400 SM Upkeep', effects: { grainStoresT: 220, treasurySM: -400, honour: 6, npcDelta: { id: 'elsbeth_goldmere', trust: 10, standing: 8, deterrence: 4 }, chronicle: 'Escorted Goldmere’s grain barges safely over Blackfen Bridge.' } },
      { id: 'buy_charter', label: 'Pay Out the River Toll & Secure Priority Barge Writs', preview: '-1,800 SM · +280 t Grain · +5 Legality', effects: { treasurySM: -1800, grainStoresT: 280, legality: 5, chronicle: 'Secured uninterrupted winter grain charters at Goldmere.' } },
      { id: 'confiscate_toll', label: 'Arrest Toll Collectors & Levied Wagons for Blackthorne', preview: '+180 t Grain · +650 SM · +8 Dread', effects: { grainStoresT: 180, treasurySM: 650, dread: 8, mercy: -5, chronicle: 'Cleared Blackfen toll gangs with iron confiscation.' } }
    ]
  },
  {
    id: 'evt_elector_harlan_missive',
    title: 'High Jurist Harlan Wycliffe’s Constitutional Query',
    category: 'High Throne & Electors',
    art: ART_ASSETS.factions.sevenElectors,
    minDay: 5,
    summary: 'A cold parchment bears First Elector Harlan Wycliffe’s seal: will House Garamov recognize Queen Isolde’s temporary regency lock on Valedorn’s Lion Gates, or demand an open Conclave vote?',
    choices: [
      { id: 'demand_conclave', label: 'Demand Full Seven-Elector Verification Under Law', preview: '+10 Legality · +1 Elector Leaning Closer', effects: { legality: 10, honour: 4, npcDelta: { id: 'harlan_wycliffe', trust: 8, standing: 10, deterrence: 4 }, boostElectorId: 'harlan_wycliffe', chronicle: 'Demanded strict Seven-Elector quorum at Valedorn under Compact Law.' } },
      { id: 'caution_isolde', label: 'Issue Neutrality Until Four Claims Are Examined', preview: '+6 Honour · +4 Mercy · Avoid Early War', effects: { honour: 6, mercy: 4, npcDelta: { id: 'isolde_valemont', trust: 6, standing: 4, deterrence: 0 }, chronicle: 'Held neutral sovereign arbitration while Valedorn’s succession stalled.' } },
      { id: 'intimidate_valedorn', label: 'Publish the 1,000-Men Black Banner Muster Ledger', preview: '+8 Dread · +8 Deterrence · -4 Trust', effects: { dread: 8, npcDelta: { id: 'isolde_valemont', trust: -6, standing: 2, deterrence: 10 }, bannerMorale: 5, chronicle: 'Reminded Valedorn’s Regency Council that 1,000 veterans guard Night’s Crown.' } }
    ]
  },
  {
    id: 'evt_nights_crown_avalanche',
    title: 'Rockslide Above Pillar P-048 on Night’s Crown',
    category: 'Domain Frontier',
    art: ART_ASSETS.locations.garamovDomain,
    minDay: 6,
    summary: 'Chief Engineer Hadrik Stonehand reports frost-heave cracked the upper retaining buttresses near Pillar P-048 above the Western Timber Sledge-Ramp.',
    choices: [
      { id: 'full_corvee', label: 'Dispatch Mason Crews & Reserve Silver Immediately', preview: '-950 SM · +6 Mercy · +1 Skill Pt', effects: { treasurySM: -950, mercy: 6, honour: 4, skillPoints: 1, chronicle: 'Repaired Pillar P-048 alpine retaining wall before blizzard lock.' } },
      { id: 'cadre_labor', label: 'Order Black Banner Cadre & Garrison Pioneers Up Slope', preview: '+5 Banner Morale · -200 SM · No Civilian Levy Loss', effects: { treasurySM: -200, bannerMorale: 5, honour: 5, chronicle: 'Eldar’s central cadre cleared Pillar P-048 beside Domain engineers.' } },
      { id: 'seal_sledge', label: 'Divert Timber Train & Harden Seasonal Watch Post', preview: '+400 SM Saved · +4 Legality · -40 t Timber Yield', effects: { legality: 4, treasurySM: 400, mercy: -2, chronicle: 'Rerouted high-pass traffic to preserve winter timber stores.' } }
    ]
  },
  {
    id: 'evt_black_banner_vet_dispute',
    title: 'Oath Challenge at the Black Banner Muster Grounds',
    category: 'Black Banner Discipline',
    art: ART_ASSETS.factions.blackBanner,
    minDay: 7,
    summary: 'Two squad leaders from Captain Kael Draven’s Vanguard nearly drew steel over double-ration billets during freezing dawn drill in Blackthorne Ward.',
    choices: [
      { id: 'eldar_spar', label: 'Step Into the Ring Yourself With Wooden Practice Blades', preview: '+10 Banner Morale · +8 Honour · +1 Skill Pt', effects: { bannerMorale: 10, honour: 8, skillPoints: 1, chronicle: 'Settled the Vanguard billet dispute personally on Blackthorne’s frost yard.' } },
      { id: 'quartermaster_audit', label: 'Order Quartermaster Odran’s Scale Check on Every Crumb', preview: '+8 Legality · +120 t Grain Audited · +4 Morale', effects: { legality: 8, grainStoresT: 120, bannerMorale: 4, chronicle: 'Audited Blackthorne winter granary scales, ending billet grievances.' } },
      { id: 'double_watch', label: 'Assign Both Companies Extra Signal-Tower Watches', preview: '+6 Dread · +6 Legality · Frontier Vigilance Up', effects: { dread: 6, legality: 6, chronicle: 'Turned barracks rivalry into doubled alpine frontier patrols.' } }
    ]
  },
  {
    id: 'evt_aliya_seal_council',
    title: 'Aliya’s Winter Mint & Tax Assize Proposal',
    category: 'Domaine Governance',
    art: ART_ASSETS.characters.eldarAliya,
    minDay: 8,
    summary: 'Grand Duchess Aliya lays three inked parchment schedules across the oak table: mountain mining levies at Ironvale vs Frostgate merchant tariffs.',
    choices: [
      { id: 'tax_merchants', label: 'Raise Foreign Merchant Tariffs at Frostgate Yard (8%)', preview: '+2,400 SM · +6 Legality · Foreign Envoy Cool', effects: { treasurySM: 2400, legality: 6, chronicle: 'Enacted an 8% winter customs tariff on external caravans at Frostgate.' } },
      { id: 'tax_relief', label: 'Cut Peasant Hearth Hearth-Tax for Mountain Hamlets', preview: '-900 SM · +12 Mercy · +6 Honour', effects: { treasurySM: -900, mercy: 12, honour: 6, aliyaBond: 5, chronicle: 'Granted winter hearth-tax relief across the 18 chartered villages.' } },
      { id: 'smelter_share', label: 'Jointly Charter Ironvale Steel & Armour Billets', preview: '-600 SM · +8 Banner Morale · +1 Mastery Pt', effects: { treasurySM: -600, bannerMorale: 8, skillPoints: 1, aliyaBond: 4, chronicle: 'Co-signed Aliya’s Ironvale Steel Charter for the Black Banner.' } }
    ]
  },
  {
    id: 'evt_hollow_crown_omen',
    title: 'Ashen-Skinned Scouts Past the Monolith',
    category: 'Ancient Threat (Card #9)',
    art: ART_ASSETS.locations.hollowCrown,
    minDay: 10,
    summary: 'Riders returning from the eastern marches report blackened obsidian cairns rebuilt overnight—silent patrols loyal neither to Aurevannis nor Valedorn, bearing Vhalzareth’s broken-crown sigil.',
    choices: [
      { id: 'dispatch_outriders', label: 'Dispatch Fast Outriders to Map Every Ruined Spur', preview: '-500 SM · +15 Spy Network · +5 Honour', effects: { treasurySM: -500, spyBoost: { targetId: 'hollow_crown_citadel', amount: 15 }, honour: 5, chronicle: 'Mapped Hollow Crown Citadel approaches without committing main banners.' } },
      { id: 'warn_darius', label: 'Transmit Sealed Survey Warning to Aurevannis', preview: '+8 Honour · +8 Darius Varkhan Standing', effects: { honour: 8, legality: 4, npcDelta: { id: 'darius_varkhan', trust: 8, standing: 8, deterrence: 4 }, chronicle: 'Warned Emperor Darius Varkhan of Vhalzareth’s distinct movements east.' } },
      { id: 'harden_eastern_gate', label: 'Reinforce Ashen Stair Fort With Iron Caldera Beacons', preview: '-1,100 SM · +8 Deterrence · +4 Banner Morale', effects: { treasurySM: -1100, bannerMorale: 4, dread: 6, chronicle: 'Double-garrisoned Ashen Stair Fort against eastern encroachments.' } }
    ]
  },
  {
    id: 'evt_lumenhold_relic_loan',
    title: 'Lumenhold Pontiff-King’s Coronation Loan Request',
    category: 'Ecclesiastical Politics',
    art: EXTENDED_ART_ASSETS.aurelianIX,
    minDay: 11,
    summary: 'Emissaries of Pontiff-King Aurelian IX quietly ask whether House Garamov would underwrite sacred cathedral lamp-oil & silver vestments prior to the Valedorn Conclave.',
    choices: [
      { id: 'fund_lantern', label: 'Commit 2,200 SM With Signed Recognition Pledge', preview: '-2,200 SM · +1 Elector Shift · +8 Standing', effects: { treasurySM: -2200, npcDelta: { id: 'aurelian_ix', trust: 10, standing: 12, deterrence: 0 }, boostElectorId: 'aurelian_ix', chronicle: 'Underwrote Lumenhold cathedral stores in exchange for Elector goodwill.' } },
      { id: 'polite_refusal', label: 'Respond That Alpine Granaries Claim Every Crown Piece', preview: '+5 Legality · +4 Honour · Zero Cost', effects: { legality: 5, honour: 4, chronicle: 'Declined Lumenhold’s loan cleanly citing winter grain obligations.' } },
      { id: 'request_scriptorium', label: 'Trade Archive Authentication Instead of Gold', preview: '+1 Mastery Pt · +6 Standing · Zero Silver Loss', effects: { skillPoints: 1, npcDelta: { id: 'aurelian_ix', trust: 5, standing: 6, deterrence: 2 }, chronicle: 'Exchanged Three-Survey legal seals with Lumenhold’s scriptorium.' } }
    ]
  },
  {
    id: 'evt_ironvale_forge_breakthrough',
    title: 'Crossbow Torsion-Lathe Discovery at Ironvale',
    category: 'Military Foundry',
    art: ART_ASSETS.factions.warCouncil,
    minDay: 12,
    summary: 'Master Hadrik presents an improved winter-greased steel stirrup prod that resists cold snap fracture even below -20°C at Night’s Crown.',
    choices: [
      { id: 'rearm_rangers', label: 'Refit 4th Frostbow Archers & Frontier Stations', preview: '-1,200 SM · +10 Banner Morale · +1 Mastery Pt', effects: { treasurySM: -1200, bannerMorale: 10, skillPoints: 1, chronicle: 'Issued cold-forged torsion crossbows across Blackthorne’s 4th Company.' } },
      { id: 'sell_surplus', label: 'Auction Non-Military Smelting Ingots at Frostgate', preview: '+1,900 SM · +4 Legality', effects: { treasurySM: 1900, legality: 4, chronicle: 'Sold surplus Ironvale steel billets to chartered guildsmiths.' } },
      { id: 'hold_monopoly', label: 'Seal Foundry Specifications Inside the Keep Vault', preview: '+6 Legality · +4 Dread · Tech Protected', effects: { legality: 6, dread: 4, chronicle: 'Restricted cold-tempered prod tooling strictly under Black Banner lock.' } }
    ]
  },
  {
    id: 'evt_skeld_sea_contraband',
    title: 'Skeld Longship Anchored Below Greybridge Fjord',
    category: 'Western Frontier',
    art: ART_ASSETS.locations.seaWallKrakensReach,
    minDay: 14,
    summary: 'Captain Greywake’s ice-prowed galley dropped anchor in western coastal waters carrying salted herring, ambergris, and a veiled demand for safe fjord timber.',
    choices: [
      { id: 'barter_salt_fish', label: 'Barter Timber Offcuts for Salted Herring Stocks', preview: '-300 SM · +240 t Winter Provisions · +6 Trust', effects: { treasurySM: -300, grainStoresT: 240, npcDelta: { id: 'ysra_hald', trust: 8, standing: 6, deterrence: 2 }, chronicle: 'Bartered deadfall timber for 240 tonnes of Skeld salted fish.' } },
      { id: 'fire_warning_ballista', label: 'Signal Warning Shots Under Coastal Perimeter Clause', preview: '+8 Deterrence · +6 Dread · Zero Foreign Landing', effects: { dread: 8, legality: 5, npcDelta: { id: 'ysra_hald', trust: -5, standing: 2, deterrence: 10 }, chronicle: 'Held western coastal cliffs shut against unchartered Skeld landings.' } },
      { id: 'parley_captain', label: 'Invite Skeld Helmsman to Frostgate Neutral Hall', preview: '+4 Honour · +140 t Grain · +1 Spy Lead', effects: { honour: 4, grainStoresT: 140, spyBoost: { targetId: 'valedorn_city', amount: 8 }, chronicle: 'Learned southern fleet movements from Skeld winter sailors.' } }
    ]
  },
  {
    id: 'evt_edric_forged_seal_rumor',
    title: 'Pamphlets Alleging a Forged Royal Testament',
    category: 'Succession Crisis',
    art: ART_ASSETS.factions.otherClaimants,
    minDay: 16,
    summary: 'Broadsheets circulating at Lion Square accuse Prince Edric’s retinue of fabricating King Aldric III’s codicil—while Duke Roderic Vael’s pikemen march closer to the gates.',
    choices: [
      { id: 'publish_seal_check', label: 'Dispatch Blackthorne Archivist Roll to Authenticate Ink', preview: '+8 Legality · +6 Honour · -400 SM', effects: { legality: 8, honour: 6, treasurySM: -400, chronicle: 'Sent Blackthorne wax-impression benchmarks to Valedorn’s Conclave.' } },
      { id: 'back_edric_quietly', label: 'Send Secret Assurance to Prince Edric’s Camp', preview: '+12 Edric Trust · +4 Standing', effects: { npcDelta: { id: 'edric_aldricson', trust: 12, standing: 6, deterrence: 2 }, chronicle: 'Signaled conditional House Garamov legal backing to Prince Edric.' } },
      { id: 'watch_vael', label: 'Keep Valedorn Claims Divided & Muster Gold Reserves', preview: '+1,500 SM Tariff Bonus · +6 Dread', effects: { treasurySM: 1500, dread: 6, chronicle: 'Profited from southern trade instability while holding northern neutrality.' } }
    ]
  },
  {
    id: 'evt_steppe_pony_remounts',
    title: 'Khazarian Remount Train at Ordu-Tengir Pass',
    category: 'Cavalry Remounts',
    art: ART_ASSETS.locations.sunDialCitadel,
    minDay: 18,
    summary: 'Steppe horse-breeders drive 180 hardy steppe ponies near the eastern exchange valley—unmatched for carrying lancers through freezing alpine slush.',
    choices: [
      { id: 'buy_chargers', label: 'Purchase Full Remount Herd for 3rd Lancers', preview: '-1,600 SM · +12 Banner Morale · +1 Mastery Pt', effects: { treasurySM: -1600, bannerMorale: 12, skillPoints: 1, chronicle: 'Mounted Ravenshield Lancers on winter-hardy steppe remounts.' } },
      { id: 'trade_iron_ingots', label: 'Barter Ironvale Ingots for Saddle-Stock & Wool', preview: '-400 SM · +6 Banner Morale · +6 Arslan Standing', effects: { treasurySM: -400, bannerMorale: 6, npcDelta: { id: 'arslan_temur', trust: 6, standing: 8, deterrence: 2 }, chronicle: 'Completed silver-free iron barter with Khazarian drovers.' } },
      { id: 'inspect_and_tax', label: 'Levy Exchange Quarantine Fee Only', preview: '+900 SM · +4 Legality', effects: { treasurySM: 900, legality: 4, chronicle: 'Collected customs levy on eastern horse-traders cleanly.' } }
    ]
  },
  {
    id: 'evt_elowen_herb_blight',
    title: 'Mistress Elowen’s Winter Fever Triage',
    category: 'Infirmary & Domain POPs',
    art: ART_ASSETS.characters.elowen,
    minDay: 20,
    summary: 'Frostbite and barracks lung-cough strike twelve timber-haulers in Thornwell Valley; Mistress Elowen needs boiled elderberry wine and wool blankets from keep stores.',
    choices: [
      { id: 'open_keep_cellars', label: 'Open Sovereign Cellars & Double Infirmary Ration', preview: '-600 SM · -80 t Grain · +14 Mercy · +8 Honour', effects: { treasurySM: -600, grainStoresT: -80, mercy: 14, honour: 8, chronicle: 'Opened Blackthorne’s royal stores to cure winter cough across Thornwell.' } },
      { id: 'requisition_taverns', label: 'Requisition Merchant Brandy Casks at Cost', preview: '-200 SM · +6 Mercy · +4 Legality', effects: { treasurySM: -200, mercy: 6, legality: 4, chronicle: 'Requisitioned medicinal spirits fairly for Elowen’s infirmary.' } },
      { id: 'strict_quarantine', label: 'Enforce Strict Snow-Line Quarantine Between Wards', preview: '+6 Legality · +4 Dread · Stores Unchanged', effects: { legality: 6, dread: 4, mercy: -6, chronicle: 'Prevented ward contagion via iron cordon around Thornwell.' } }
    ]
  },
  {
    id: 'evt_broken_arch_ambassadors',
    title: 'Thalassocracy Toll Treaty at Tiravel',
    category: 'River Trade',
    art: ART_ASSETS.locations.brokenArchTiravel,
    minDay: 22,
    summary: 'Archon-Queen Talia Ordel’s guild clerks offer mutual duty immunity for Blackthorne furs and Ironvale iron down the Ordel Estuary.',
    choices: [
      { id: 'sign_river_accord', label: 'Ratify Balanced River-Mountain Tariff Accord', preview: '+1,800 SM · +8 Standing · +4 Honour', effects: { treasurySM: 1800, honour: 4, npcDelta: { id: 'talia_ordel', trust: 8, standing: 10, deterrence: 0 }, chronicle: 'Ratified northern fur-and-iron trade schedules with Tiravel.' } },
      { id: 'demand_grain_quote', label: 'Insist Half Payment Arrive as Barged Wheat', preview: '+260 t Grain · +800 SM · +4 Legality', effects: { grainStoresT: 260, treasurySM: 800, legality: 4, chronicle: 'Secured 260 tonnes of Ordel wheat via river tariff barter.' } },
      { id: 'retain_sovereign_duties', label: 'Keep Full Frostgate Tolls & Decline Reciprocity', preview: '+8 Legality · +600 SM', effects: { legality: 8, treasurySM: 600, chronicle: 'Preserved unilateral Blackthorne customs supremacy at Frostgate.' } }
    ]
  },
  {
    id: 'evt_seven_challengers_echo',
    title: 'Echoes of the Seven Champions of the Empires',
    category: 'Martial Legend (Card #6)',
    art: ART_ASSETS.factions.sevenChallengers,
    minDay: 25,
    summary: 'Rumours arrive from Rimegard and Aurevannis: champions of all seven realms—Mahir Qadren, Khasar Tegin, Dame Caelia, Haakon Greywake—measure House Garamov’s northern drills.',
    choices: [
      { id: 'invite_tourney_drill', label: 'Hold Formal Martial Exhibition Before Foreign Observers', preview: '-700 SM · +10 Banner Morale · +8 Deterrence', effects: { treasurySM: -700, bannerMorale: 10, honour: 6, npcDelta: { id: 'mahir_qadren', trust: 6, standing: 8, deterrence: 10 }, chronicle: 'Displayed Black Banner pike-and-blade discipline before foreign observers.' } },
      { id: 'nightfall_meditation', label: 'Keep Nightfall Sheathed & Inspect Passes Quietly', preview: '+8 Legality · +1 Mastery Pt', effects: { legality: 8, skillPoints: 1, chronicle: 'Chose quiet readiness over pageantry beneath Night’s Crown.' } },
      { id: 'issue_challenge_writ', label: 'Send Sealed Duelling Gauntlet Pledge for High Compact', preview: '+8 Honour · +8 Dread · +6 Morale', effects: { honour: 8, dread: 8, bannerMorale: 6, chronicle: 'Let every rival champion know House Garamov answers challenges in steel.' } }
    ]
  }
]);

export function pickNextTriggeredDilemma(simState) {
  const days = (simState?.meta?.totalDaysElapsed || 0) + 1;
  const seen = new Set(simState?.politics?.resolvedEventIds || []);
  const lastDay = simState?.politics?.lastEventDay || 0;
  // Never spam player: space organic events by >= 2 days, unless triggered cleanly
  if (days - lastDay < 2 && lastDay > 0) return null;
  for (const ev of DILEMMA_EVENTS) {
    if (!seen.has(ev.id) && days >= ev.minDay) {
      return ev;
    }
  }
  return null;
}
