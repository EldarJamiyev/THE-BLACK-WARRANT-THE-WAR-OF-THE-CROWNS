/**
 * Dedicated ES6 Module: 1,000-Node Grounded Mastery Matrix & 220 Action-Earned Traits
 * Architecture:
 *   - 10 Disciplines × 10 Specializations (Branches) × 10 Ranks = 1,000 Concrete Grounded Nodes
 *   - Strictly zero magic / zero supernatural powers — every node grants measurable
 *     military, logistical, fiscal, legal, diplomatic, archival, or medical modifiers.
 *   - Milestone Capstones at Rank V (Veteran) and Rank X (Sovereign Master).
 *   - 220 Action-Earned Dynamic Traits (Ranks I–V) + 5 Black Banner Veteran Company Honours.
 */

export const DISCIPLINE_BLUEPRINTS = Object.freeze([
  {
    id: 'black_banner',
    name: 'Black Banner Doctrine',
    statKey: 'bannerMoralePct',
    unit: '% Banner Morale',
    perRank: 0.4,
    branches: [
      { id: 'oath_cohesion', name: 'Founding Oath Cohesion', cap5: 'Unbroken Cadre', cap10: 'Honour Without Vanity' },
      { id: 'shieldwall_drill', name: 'Ironwatch Shieldwall Drill', cap5: 'Locked Rim Shields', cap10: 'Blackfen Bastion Wall' },
      { id: 'breach_assault', name: 'Nightfall Breach Tactics', cap5: 'Wedge Spearhead', cap10: 'Storm of the Curtain' },
      { id: 'outrider_screen', name: 'Ravenshield Outrider Screen', cap5: 'Counter-Flank Spur', cap10: 'Mounted Deterrence' },
      { id: 'frostbow_volley', name: 'Frostbow Volley Discipline', cap5: 'Measured Draw', cap10: 'Snow-Wind Marksmanship' },
      { id: 'sapper_works', name: 'Sapper & Field Earthworks', cap5: 'Palisade Trench', cap10: 'Master of Stone & Timber' },
      { id: 'rapid_muster', name: '24h / 72h / 7d Muster Speed', cap5: 'Signal Horn Relay', cap10: 'Midnight Mobilization' },
      { id: 'company_command', name: 'Five-Company Coordination', cap5: 'Cross-Company Drill', cap10: 'Command Continuity' },
      { id: 'winter_fighting', name: 'Alpine & Snow Combat', cap5: 'Ice-Cleat Footing', cap10: 'Night\'s Crown Vanguard' },
      { id: 'veteran_cadre', name: '200-Man Cadre Instruction', cap5: '18-Month Standard', cap10: 'Black Warrant Exemplar' }
    ]
  },
  {
    id: 'tactical_cmd',
    name: 'Tactical Command & Formations',
    statKey: 'tacticalDefensePct',
    unit: '% Formation Defence',
    perRank: 0.35,
    branches: [
      { id: 'chokepoints', name: 'Bridge & Pass Chokepoints', cap5: 'Blackfen Toll Hold', cap10: 'Thermopylae of the North' },
      { id: 'encirclement', name: 'Supply-Line Encirclement', cap5: 'Cut Baggage Road', cap10: 'Pocket Starvation Doctrine' },
      { id: 'anti_cavalry', name: 'Anti-Cavalry Square Timing', cap5: 'Braced Halberd Rim', cap10: 'Steppe Charge Breaker' },
      { id: 'flank_security', name: 'Flank & Rear Guard', cap5: 'Oblique Pivot', cap10: 'Zero-Gap Line' },
      { id: 'siege_breach', name: 'Fortress Siege Engineering', cap5: 'Timber Sap Gallery', cap10: 'Citadel Breaker' },
      { id: 'mud_marsh', name: 'Marsh & Flood Footing', cap5: 'Causeway Discipline', cap10: 'Blackfen Master' },
      { id: 'volley_timing', name: 'Crossbow & Bow Volley Timing', cap5: 'Rolling Rank Fire', cap10: 'Ammo Economy' },
      { id: 'morale_rally', name: 'Battlefield Rally & Horns', cap5: 'Steady the Flank', cap10: 'Unroutable Standard' },
      { id: 'night_scouting', name: 'Pre-Battle Reconnaissance', cap5: 'Contour Reading', cap10: 'Terrain Foresight' },
      { id: 'ransom_order', name: 'Post-Battle Discipline & Ransom', cap5: 'Parole Ledger', cap10: 'Chivalric Victor' }
    ]
  },
  {
    id: 'logistics',
    name: 'Logistics & Quartermastery',
    statKey: 'marchSpeedPct',
    unit: '% March Efficiency',
    perRank: 0.3,
    branches: [
      { id: 'cart_trains', name: '0.8t Baggage Cart Packing', cap5: 'Balanced Axles', cap10: '150-Cart Open Flow' },
      { id: 'grain_rationing', name: '1.0 kg/Day Grain Rationing', cap5: 'Dry-Barrel Storage', cap10: 'Zero-Spoilage Granary' },
      { id: 'fodder_trains', name: '4.5 kg/Day Mount Fodder', cap5: 'Winter Hay Bales', cap10: 'Enduring Warhorses' },
      { id: 'snow_clearing', name: 'Rimegate Snow-Crew Protocol', cap5: 'Timber Sledge-Ramp', cap10: 'Winter Pass Keeper' },
      { id: 'river_barges', name: 'River Barge & Toll Waybills', cap5: 'Ordel Charter Rates', cap10: 'Continental Supply Master' },
      { id: 'depot_chaining', name: 'Forward Depot Chaining', cap5: 'Relay Granaries', cap10: 'Deep Campaign Reach' },
      { id: 'ironvale_repairs', name: 'Field Forge & Harness Repair', cap5: 'Portable Anvil', cap10: 'Zero Gear Attrition' },
      { id: 'courier_relays', name: '55 km/Day Courier Relays', cap5: 'Fresh Remount Posts', cap10: 'Unbroken Intelligence Line' },
      { id: 'winter_cloaks', name: 'Alpine Cold-Weather Kit', cap5: 'Layered Wool & Fur', cap10: 'Night\'s Crown Forced March' },
      { id: 'camp_fortify', name: 'Fortified Night Encampment', cap5: 'Ditch & Lantern Ring', cap10: 'Impenetrable Camp' }
    ]
  },
  {
    id: 'stewardship',
    name: 'Stewardship & Domain Minting',
    statKey: 'taxEfficiencyPct',
    unit: '% Treasury Yield',
    perRank: 0.3,
    branches: [
      { id: 'silver_mint', name: 'Garamov Silver Mark Minting', cap5: 'Assay Stamp Control', cap10: 'Trusted Continental Coin' },
      { id: 'mine_audit', name: 'Nine-Mine Output Auditing', cap5: 'Moonless Vault Ledger', cap10: 'Zero Leakage Mining' },
      { id: 'quarry_works', name: 'Slate & Graveglass Quarrying', cap5: 'Winter Mason Crews', cap10: 'Fortress Masonry Standard' },
      { id: 'granary_trade', name: 'Goldmere Grain Contracting', cap5: 'Forward Price Lock', cap10: 'Famine-Proof Reserve' },
      { id: 'exchange_yard', name: 'Frostgate Exchange Yard Customs', cap5: 'Weighbridge Precision', cap10: 'Prosperous Frontier Hub' },
      { id: 'hearth_tax', name: 'Fair Hearth & Land Assessment', cap5: 'Compact 10% Standard', cap10: 'Zero Tax Revolt' },
      { id: 'road_upkeep', name: '488 km Road Maintenance', cap5: 'Stone Culverts', cap10: 'All-Weather Arteries' },
      { id: 'pop_welfare', name: '31,600 Census Welfare & Relief', cap5: 'Winter Coal Rations', cap10: 'Contented Freeholders' },
      { id: 'reservist_rot', name: '30-Day Reservist Rotation', cap5: 'Harvest Deferment', cap10: 'Zero Economic Disruption' },
      { id: 'estate_charters', name: 'Chartered Villages & Estates', cap5: 'Mill & Tannery Guilds', cap10: 'Thrifty Mountain Realm' }
    ]
  },
  {
    id: 'compact_law',
    name: 'Continental Compact & Sovereign Law',
    statKey: 'legalStandingBonus',
    unit: ' Legal Standing',
    perRank: 0.4,
    branches: [
      { id: 'closed_frontier', name: '565 km Closed-Frontier Writ', cap5: 'Frostgate Protocol', cap10: 'Inviolable Border Law' },
      { id: 'pillar_cadastral', name: '121-Pillar Survey Jurisprudence', cap5: 'Authenticated Copy', cap10: 'Unimpeachable Boundary' },
      { id: 'elector_statute', name: 'Law of the Seven Electors', cap5: '4-of-7 Quorum Mastery', cap10: 'Constitutional Recognition' },
      { id: 'high_court', name: 'Domain High Court Bench', cap5: 'Appellate Precision', cap10: 'Sovereign Lawgiver' },
      { id: 'safe_conduct', name: 'Oath of Safe Conduct', cap5: 'Envoy Immunity', cap10: 'Trusted Mediator of Crowns' },
      { id: 'coronation_law', name: 'First Coronation Charter', cap5: 'Interregnum Clause', cap10: 'High Throne Jurist' },
      { id: 'regency_writs', name: 'Standing Regency & Succession', cap5: '14-Day Absence Protocol', cap10: 'Dynastic Continuity Lock' },
      { id: 'veyrmark_statute', name: 'Neutrality & Transit Statutes', cap5: 'Silvercross Precedent', cap10: 'Continental Treaty Drafter' },
      { id: 'municipal_law', name: 'Urban Charters & Ordinances', cap5: 'Regulated Guild Peace', cap10: 'Orderly Boroughs' },
      { id: 'occupation_law', name: 'Law of Occupation & Paroles', cap5: 'Requisition Receipts', cap10: 'Lawful Campaigner' }
    ]
  },
  {
    id: 'diplomacy',
    name: 'High Throne Diplomacy & Rhetoric',
    statKey: 'electorPersuasionPct',
    unit: '% Elector Persuasion',
    perRank: 0.35,
    branches: [
      { id: 'elector_court', name: 'Seven Electors Persuasion', cap5: 'Quiet Coalition', cap10: 'Four-Vote Architect' },
      { id: 'garam_accord', name: 'Rimegard & Direwolf Accord', cap5: 'Equal Sovereign Tone', cap10: 'Northern Shield Pact' },
      { id: 'valedorn_parley', name: 'Valedorn Claimants Navigation', cap5: 'Isolde-Edric Balance', cap10: 'Kingmaker of Lion Square' },
      { id: 'ashen_treaty', name: 'Aurevannis Engineering Accords', cap5: 'Darius Correspondence', cap10: 'Southern Detente' },
      { id: 'ordel_tolls', name: 'Ordel & Goldmere Grain Treaties', cap5: 'Sluice-Gate Priority', cap10: 'River-to-Mountain Trade' },
      { id: 'skeld_maritime', name: 'Skeld Sea-Lane Negotiation', cap5: 'Harbour Safe-Pass', cap10: 'Kraken\'s Reach Charter' },
      { id: 'thornwald_guest', name: 'Thornwald Guest Right', cap5: 'Stag Court Protocol', cap10: 'Woodland Alliance' },
      { id: 'steppe_envoys', name: 'Eastern Steppe Horse Treaties', cap5: 'Ordu-Tengir Remounts', cap10: 'Horizon Compact' },
      { id: 'court_regalia', name: 'Court Etiquette & Regalia', cap5: 'Ceremonial Poise', cap10: 'Sovereign Presence' },
      { id: 'coalition_ease', name: 'Threat & Coalition De-escalation', cap5: 'Measured Restraint', cap10: 'Peacemaker of Crowns' }
    ]
  },
  {
    id: 'espionage',
    name: 'Espionage, Couriers & Ciphers',
    statKey: 'spyNetworkPct',
    unit: '% Cipher Strength',
    perRank: 0.4,
    branches: [
      { id: 'wax_ciphers', name: 'Wax Seal & Ink Ciphers', cap5: 'Double-Blind Seal', cap10: 'Unbreakable Dispatch' },
      { id: 'courier_interdict', name: 'Courier Interception & Screening', cap5: 'Frostgate Letter Check', cap10: 'Total Information Control' },
      { id: 'veiled_counter', name: 'Countering the Veiled Court', cap5: 'Mole Detection', cap10: 'Shadow Shield' },
      { id: 'secret_hooks', name: 'Noble Secrets & Leverage Hooks', cap5: 'Corroborated Dossier', cap10: 'Master of Leverage' },
      { id: 'blackfen_watch', name: 'Blackfen Causeway Informants', cap5: 'Toll-Clerk Eyes', cap10: 'Southern Early Warning' },
      { id: 'valedorn_eyes', name: 'Valedorn Archive Listeners', cap5: 'Chancery Whispers', cap10: 'Crownlands Omniscience' },
      { id: 'eastern_scouts', name: 'Hollow Crown & Wastes Scouting', cap5: 'Patrol Trace Reading', cap10: 'Vhalzareth Watch' },
      { id: 'signal_towers', name: '11 Signal Towers & Lantern Codes', cap5: 'Night Shutter Cipher', cap10: 'Instant 565 km Alert' },
      { id: 'wedding_sec', name: '200-Cadre Banquet Security', cap5: 'Cup & Guest Vetting', cap10: 'Zero-Poison Court' },
      { id: 'smuggler_traps', name: 'Condemned Track Ambushes', cap5: 'Widow\'s Notch Net', cap10: 'Airtight Frontier' }
    ]
  },
  {
    id: 'archive',
    name: 'Archive & Seven Seals Scholarship',
    statKey: 'evidenceWeightPct',
    unit: '% Evidence Weight',
    perRank: 0.4,
    branches: [
      { id: 'survey_sheets', name: '14 District Sheets (G-01–G-14)', cap5: 'Datum Cross-Check', cap10: 'Living Atlas' },
      { id: 'seven_seals', name: 'Seven Seals Forensic Audit', cap5: 'Elyrath Chronology', cap10: 'Truth Behind the Seals' },
      { id: 'seal_forgery', name: 'Charter Authentication & Forgery', cap5: 'Ink & Vellum Assay', cap10: 'Infallible Archivist' },
      { id: 'genealogy', name: 'Dynastic Registers & Bloodlines', cap5: 'Elder Line Audit', cap10: 'Arbitrator of Claims' },
      { id: 'first_empire', name: 'Forgotten First Empire Lore', cap5: 'Severed Legions Separation', cap10: 'Historian of Elyrath' },
      { id: 'parley_proof', name: 'Evidence Table Presentation', cap5: 'Decisive Folio', cap10: 'Unanswerable Record' },
      { id: 'cairn_ledgers', name: '387 Cairn Ledger Recall', cap5: 'Sector Boundary Recall', cap10: 'Surveyor General' },
      { id: 'read_intent', name: 'Reading Hidden Motives', cap5: 'Court Subtext', cap10: 'Clear Sight of Hearts' },
      { id: 'chronicle_craft', name: 'Sovereign Chronicle Authorship', cap5: 'Fair Record', cap10: 'Immortal History' },
      { id: 'treaty_library', name: 'Continental Treaty Precedents', cap5: 'Old Compact Clauses', cap10: 'Keeper of All Charters' }
    ]
  },
  {
    id: 'medicine',
    name: 'Field Medicine & Camp Sanitation',
    statKey: 'woundedRecoveryPct',
    unit: '% Wounded Recovery',
    perRank: 0.45,
    branches: [
      { id: 'field_triage', name: 'Battlefield Triage & Splints', cap5: 'Killed-to-Wounded', cap10: 'Sela Fen\'s Oath' },
      { id: 'frostbite_care', name: 'Frostbite & Hypothermia Care', cap5: 'Warming Tents', cap10: 'Zero Alpine Cold Deaths' },
      { id: 'camp_latrines', name: 'Camp Water & Sanitation', cap5: 'Boiled Kettle Rule', cap10: 'Disease-Free Siege Camp' },
      { id: 'herbal_poultice', name: 'Mountain Herb Poultices', cap5: 'Clean Bandage Chests', cap10: 'Rapid Recovery' },
      { id: 'horse_vet', name: 'Warhorse Veterinary Care', cap5: 'Hoof & Mud Packing', cap10: 'Iron-Shod Cavalry' },
      { id: 'siege_scurvy', name: 'Winter Nutrition & Scurvy Relief', cap5: 'Root-Cellar Rations', cap10: 'Enduring Garrison' },
      { id: 'poison_screen', name: 'Court Apothecary & Antidotes', cap5: 'Taster Protocol', cap10: 'Safe Sovereign Table' },
      { id: 'bone_setting', name: 'Trauma Surgery & Recovery', cap5: 'Steady Hands', cap10: 'Veteran Retention' },
      { id: 'stress_rest', name: 'Campaign Stress & Hearth Rest', cap5: 'Rose Garden Calm', cap10: 'Unshakeable Mind' },
      { id: 'civil_hospice', name: 'Domain Valley Hospices', cap5: 'Winter Shelter', cap10: 'Growing Population' }
    ]
  },
  {
    id: 'personal_arms',
    name: 'Personal Arms, Riding & Endurance',
    statKey: 'personalProwess',
    unit: ' Personal Prowess',
    perRank: 0.5,
    branches: [
      { id: 'nightfall_blade', name: 'Nightfall Greatsword Mastery', cap5: 'Half-Sword Bind', cap10: 'Crown of Steel' },
      { id: 'plate_harness', name: 'Black Warrant Plate Stamina', cap5: 'Balanced Pauldrons', cap10: 'Tireless in Harness' },
      { id: 'mountain_riding', name: 'Alpine Riding & Sure-Footed Mounts', cap5: 'Ice-Ridge Gallop', cap10: 'Rider of Night\'s Crown' },
      { id: 'duel_reading', name: 'Reading Imperial Champions', cap5: 'Guard Disruption', cap10: 'Peer of the Seven' },
      { id: 'winter_endure', name: 'Sub-Zero Watch Endurance', cap5: 'Long-Night Vigil', cap10: 'Winter-Forged Sovereign' },
      { id: 'shield_parry', name: 'Polearm & Shield Deflection', cap5: 'Turn the Halberd', cap10: 'Unbroken Guard' },
      { id: 'bow_crossbow', name: 'Heavy Crossbow & Hunting Bow', cap5: 'Windage Eye', cap10: 'Dead-Eye Warden' },
      { id: 'grappling', name: 'Armoured Close Grappling', cap5: 'Dagger Counter', cap10: 'Last Man Standing' },
      { id: 'voice_command', name: 'Battlefield Voice & Presence', cap5: 'Carry Over Gale', cap10: 'The Black Warrant Rides' },
      { id: 'forced_march', name: 'Personal Forced-March Stamina', cap5: 'Double Watch', cap10: 'Relentless Pace' }
    ]
  }
]);

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/**
 * Deterministically generate all 1,000 Mastery Matrix nodes (10 × 10 × 10).
 */
export function buildMasteryMatrix1000() {
  const nodes = [];
  let seq = 1;
  for (let dIdx = 0; dIdx < DISCIPLINE_BLUEPRINTS.length; dIdx++) {
    const disc = DISCIPLINE_BLUEPRINTS[dIdx];
    for (let bIdx = 0; bIdx < disc.branches.length; bIdx++) {
      const br = disc.branches[bIdx];
      for (let rank = 1; rank <= 10; rank++) {
        const isCapstone5 = rank === 5;
        const isCapstone10 = rank === 10;
        const value = Math.round((disc.perRank * rank * (isCapstone10 ? 1.5 : isCapstone5 ? 1.25 : 1)) * 100) / 100;
        const title = isCapstone10
          ? `${br.cap10} (Rank X Capstone)`
          : isCapstone5
            ? `${br.cap5} (Rank V Milestone)`
            : `${br.name} ${ROMAN[rank - 1]}`;
        nodes.push({
          seq: seq++,
          id: `${disc.id}__${br.id}__r${rank}`,
          disciplineId: disc.id,
          disciplineName: disc.name,
          branchId: br.id,
          branchName: br.name,
          rank,
          isCapstone: isCapstone10,
          isMilestone: isCapstone5 || isCapstone10,
          title,
          statKey: disc.statKey,
          bonusValue: value,
          effectLabel: `+${value}${disc.unit}`,
          costXp: rank * 10,
          requiredDisciplineRank: Math.max(0, (rank - 1) * 10)
        });
      }
    }
  }
  return nodes;
}

export const MASTERY_MATRIX_1000 = Object.freeze(buildMasteryMatrix1000());

/**
 * 220 Action-Earned Dynamic Traits (44 core grounded archetypes × 5 progression ranks I–V = 220).
 */
const TRAIT_ARCHETYPES = [
  ['Keeper of the Compact', 'Compact Law', '+Legal Standing & Elector trust'],
  ['Winter-Hardened Sovereign', 'Alpine Logistics', '-Mountain cold attrition'],
  ['Honour Without Vanity', 'Black Banner', '+Banner morale & negotiation trust'],
  ['Blackfen Bridge-Holder', 'Tactical', '+Chokepoint shieldwall defence'],
  ['Granary Steward', 'Economy', '-Winter grain spoilage & lower Goldmere spot price'],
  ['Surveyor of 121 Pillars', 'Archive', '+Closed-Frontier enforcement & court legitimacy'],
  ['Ironvale Negotiator', 'Trade', '-Equipment repair cost & faster steel delivery'],
  ['Shadow-Cipher Reader', 'Espionage', '+Courier interception & spy ring strength'],
  ['Field Triage Patron', 'Medicine', '+Wounded recovery after tactical battles'],
  ['Nightfall Blade-Master', 'Personal Arms', '+Personal prowess in duels & vanguard'],
  ['Direwolf Equal', 'Diplomacy', '+Standing with King Rovan III & Garam lords'],
  ['Lion Square Jurist', 'High Throne', '+Standing with Valedorn Electors'],
  ['Aurevannis Correspondent', 'Diplomacy', '+Standing with Emperor Darius Varkhan'],
  ['Goldmere Benefactor', 'Trade', '+Priority grain convoys through Frostgate Yard'],
  ['Veyrmark Arbitrator', 'Compact Law', '+Neutral transit mediation with Grand Duke Othmar'],
  ['Watcher of the 31 Stations', 'Frontier', '+Early sighting radius along 565 km border'],
  ['Sapper Commander', 'Siege', '+Fortification defence & siege progress'],
  ['Outrider Tactician', 'Cavalry', '+Flanking speed & scouting reach'],
  ['Frostbow Captain', 'Archery', '+Ranged volley accuracy in wind/snow'],
  ['Merciful Magistrate', 'Morality', '+POP satisfaction & lower Domain militancy'],
  ['Iron-Willed Warden', 'Morality', '+Deterrence & enemy morale shock'],
  ['Rose Garden Confidant', 'Dynasty', '-Campaign stress decay & Aliya regency synergy'],
  ['Keeper of the Seven Seals', 'Archive', '+Forensic clue discovery at Elyrath & Hollow Crown'],
  ['Fair Assessor', 'Stewardship', '+Hearth tax yield without unrest'],
  ['Mine-Ledger Auditor', 'Stewardship', '+Silver minting & iron ore output'],
  ['Snow-Road Engineer', 'Logistics', '+Winter march speed across mountain passes'],
  ['Convoy Escort Veteran', 'Logistics', '+Road safety against marsh bandits'],
  ['Baggage-Train Master', 'Logistics', '+Cart carrying capacity without slowdown'],
  ['Oath-Bound Brother', 'Black Banner', '+Zero desertion under winter scarcity'],
  ['Quick-Horn Mobilizer', 'Black Banner', '-Hours required for 24h/72h/7d muster'],
  ['Parole Keeper', 'Honour', '+Prisoner ransom yield & noble goodwill'],
  ['Encirclement Architect', 'Tactical', '+Bonus combat damage against supply-cut foes'],
  ['Counter-Charge Wall', 'Tactical', '+Halberd square bonus vs heavy lancers'],
  ['Archival Inquisitor', 'Archive', '+Evidence Table impact during parleys'],
  ['Veiled Court Foil', 'Espionage', '+Defence against court plots & poison'],
  ['Charter Authenticator', 'Law', '+Detect forged noble claims & seals'],
  ['Thornwald Guest-Friend', 'Diplomacy', '+Safe passage & timber pricing from Thornhall'],
  ['Ordel River-Factor', 'Trade', '+Lower sluice-gate tariffs along Ordel'],
  ['Skeld Harbour-Speaker', 'Diplomacy', '+Maritime charter access from Kraken\'s Reach'],
  ['Steppe Remount Broker', 'Logistics', '-Campaign warhorse purchase cost'],
  ['Avarran Pass-Walker', 'Logistics', '+Highland ridge mobility near Falcrest'],
  ['Lumenhold Scholar', 'Diplomacy', '+Standing with Church of First Light'],
  ['Hollow Crown Sentinel', 'Intelligence', '+Early warning against eastern wastes incursions'],
  ['Sovereign Chronicler', 'Legacy', '+Dynastic prestige across generations']
];

export const EARNED_TRAITS_220 = Object.freeze(
  TRAIT_ARCHETYPES.flatMap(([name, domain, effect], idx) =>
    [1, 2, 3, 4, 5].map(r => ({
      id: `trait_${idx + 1}_r${r}`,
      archetypeIndex: idx + 1,
      name: `${name} ${ROMAN[r - 1]}`,
      domain,
      rank: ROMAN[r - 1],
      numericRank: r,
      effect: `${effect} (Tier ${ROMAN[r - 1]})`
    }))
  )
);

export const COMPANY_VETERAN_HONOURS = Object.freeze([
  { companyId: 'c1', honourTitle: '1st "Night\'s Crown" Ironwatch', bonus: '+8% Shieldwall cohesion' },
  { companyId: 'c2', honourTitle: '2nd "Blackfen" Nightfall Breach', bonus: '+10% Shock attack at crossings' },
  { companyId: 'c3', honourTitle: '3rd "Frostgate" Ravenshield Outriders', bonus: '+12% Recon & flank speed' },
  { companyId: 'c4', honourTitle: '4th "Crowglass" Frostbows', bonus: '+10% Volley range & snow accuracy' },
  { companyId: 'c5', honourTitle: '5th "Pillar-Guard" Sappers & Cadre', bonus: '+15% Fortification & banquet security' }
]);

/**
 * Fast search across all 1,000 Mastery Matrix nodes by keyword, discipline, or capstone flag.
 * Accepts either an options object ({ query, disciplineId, onlyCapstones, limit }) or positional parameters.
 */
export function searchMasteryNodes(queryOrOpts = '', disciplineIdArg = 'all', onlyCapstonesArg = false, limitArg = 1000) {
  let query = '';
  let disciplineId = 'all';
  let onlyCapstones = false;
  let limit = 1000;

  if (queryOrOpts && typeof queryOrOpts === 'object' && !Array.isArray(queryOrOpts)) {
    query = queryOrOpts.query || '';
    disciplineId = queryOrOpts.disciplineId || 'all';
    onlyCapstones = Boolean(queryOrOpts.onlyCapstones);
    limit = Number.isFinite(queryOrOpts.limit) ? queryOrOpts.limit : 1000;
  } else {
    query = queryOrOpts || '';
    disciplineId = disciplineIdArg || 'all';
    onlyCapstones = Boolean(onlyCapstonesArg);
    limit = Number.isFinite(limitArg) ? limitArg : 1000;
  }

  const q = String(query || '').trim().toLowerCase();
  const results = [];
  for (let i = 0; i < MASTERY_MATRIX_1000.length; i++) {
    const n = MASTERY_MATRIX_1000[i];
    if (disciplineId !== 'all' && n.disciplineId !== disciplineId) continue;
    if (onlyCapstones && !n.isCapstone) continue;
    if (q) {
      const hay = `${n.title} ${n.disciplineName} ${n.branchName} ${n.effectLabel}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    results.push(n);
    if (results.length >= limit) break;
  }
  return results;
}

/**
 * Compute aggregate grounded stat modifiers from unlocked Mastery Matrix nodes + discipline ranks.
 * Accepts a Set of node IDs, an Array of node IDs, or the full `sim.state.skills` object.
 */
export function computeActiveSkillModifiers(skillsStateOrNodes) {
  const totals = {
    bannerMoralePct: 0,
    tacticalDefensePct: 0,
    marchSpeedPct: 0,
    taxEfficiencyPct: 0,
    legalStandingBonus: 0,
    electorPersuasionPct: 0,
    spyNetworkPct: 0,
    evidenceWeightPct: 0,
    woundedRecoveryPct: 0,
    personalProwess: 0,
    unlockedNodeCount: 0
  };
  if (!skillsStateOrNodes) return totals;

  let unlockedSet;
  const discRankMap = {};

  if (skillsStateOrNodes instanceof Set) {
    unlockedSet = skillsStateOrNodes;
  } else if (Array.isArray(skillsStateOrNodes)) {
    unlockedSet = new Set(skillsStateOrNodes);
  } else {
    unlockedSet = new Set(skillsStateOrNodes.unlockedNodes || []);
    for (const d of (skillsStateOrNodes.disciplines || [])) {
      discRankMap[d.id] = d.rank || 0;
    }
  }

  for (let i = 0; i < MASTERY_MATRIX_1000.length; i++) {
    const node = MASTERY_MATRIX_1000[i];
    const autoEarned = (discRankMap[node.disciplineId] || 0) >= node.rank * 10;
    if (unlockedSet.has(node.id) || autoEarned) {
      totals[node.statKey] = Math.round((totals[node.statKey] + node.bonusValue) * 100) / 100;
      totals.unlockedNodeCount++;
    }
  }
  return totals;
}
