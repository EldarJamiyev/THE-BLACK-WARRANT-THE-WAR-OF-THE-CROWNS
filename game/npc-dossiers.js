/**
 * Module 5.1B: 54-Character 24-Trait Cognitive Identity Dossiers & 12 Regional Leaders
 * Provides deep speaking cadence, vocabulary, moral red lines, rivalries, secrets,
 * and hourly district schedules across all 42 Canonical NPCs + 12 New Regional Leaders.
 */

import { CANON_CHARACTERS } from './canon-data.js';

export const REGIONAL_LEADERS_12 = [
  {
    id: 'boren_kael',
    name: 'Castellan Boren Kael',
    title: 'The Sledge-Master · Wolfhaven Logistics Officer',
    polityId: 'garam',
    locationId: 'wolfhaven',
    role: 'regional_leader',
    art: null,
    personality: { honour: 72, ambition: 38, cynicism: 64, paranoia: 52, mercy: 48, greed: 22, compactLoyalty: 68 },
    publicStance: 'Keeps Rimegard\'s Grand Timber Sledge-Ramp hauling ore and grain through ice.',
    hiddenThought: 'Lower quarry sledges have frayed too cleanly twice this month—someone wants Rimegard hungry.',
    initialRelation: { trust: 52, standing: 55, deterrence: 50 }
  },
  {
    id: 'maren_coldwell',
    name: 'Stewardess Maren Coldwell',
    title: 'The Outer-Hall Clerk · Frostgate Exterior Threshold',
    polityId: 'garamov_domain',
    locationId: 'frostgate_outer_hall',
    role: 'regional_leader',
    art: null,
    personality: { honour: 86, ambition: 30, cynicism: 48, paranoia: 54, mercy: 56, greed: 10, compactLoyalty: 96 },
    publicStance: 'Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier.',
    hiddenThought: 'Royal couriers assume rank opens gates; my ledger answers only to Eldar\'s black wax.',
    initialRelation: { trust: 74, standing: 78, deterrence: 64 }
  },
  {
    id: 'qadir_al_senn',
    name: 'Archivist Qadir al-Senn',
    title: 'Nine-Ledger Qadir · Quillspire Chancery Jurist',
    polityId: 'ashen',
    locationId: 'quillspire',
    role: 'regional_leader',
    art: null,
    personality: { honour: 70, ambition: 46, cynicism: 68, paranoia: 44, mercy: 60, greed: 24, compactLoyalty: 62 },
    publicStance: 'Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim.',
    hiddenThought: 'Prince Nadir is right—Aurevannis cannot pave three border roads and fight two winters at once.',
    initialRelation: { trust: 48, standing: 56, deterrence: 52 }
  },
  {
    id: 'varek_ironlung',
    name: 'Foreman Varek Ironlung',
    title: 'The Smokestack · Cinderforge Foundry Master',
    polityId: 'ashen',
    locationId: 'cinderforge',
    role: 'regional_leader',
    art: null,
    personality: { honour: 66, ambition: 42, cynicism: 72, paranoia: 46, mercy: 44, greed: 36, compactLoyalty: 54 },
    publicStance: 'Forges siege plates and road irons while defending guild smiths against Legion levies.',
    hiddenThought: 'Charcoal and Ironvale pig-iron win campaigns before Marshals ever draw a sword.',
    initialRelation: { trust: 46, standing: 50, deterrence: 58 }
  },
  {
    id: 'aga_baysal',
    name: 'Aga Baysal of the Wells',
    title: 'Keeper of Seven Cisterns · Kara-Kuduk Oasis Elder',
    polityId: 'steppe',
    locationId: 'kara_kuduk',
    role: 'regional_leader',
    art: null,
    personality: { honour: 82, ambition: 40, cynicism: 46, paranoia: 52, mercy: 66, greed: 20, compactLoyalty: 64 },
    publicStance: 'Administers hospitality law and caravan water-shares between rival Steppe clans.',
    hiddenThought: 'If Tumar Bek fouls one western cistern, Arslan Temur will ride before snow melts.',
    initialRelation: { trust: 50, standing: 54, deterrence: 54 }
  },
  {
    id: 'davin_cragborn',
    name: 'Pass-Lord Davin Cragborn',
    title: 'The Grey-Pass Toll · Avarran Hereditary Warden',
    polityId: 'avarran',
    locationId: 'grey_pass_bastion',
    role: 'regional_leader',
    art: null,
    personality: { honour: 74, ambition: 54, cynicism: 62, paranoia: 60, mercy: 42, greed: 44, compactLoyalty: 68 },
    publicStance: 'Defends hereditary Pass Oaths and questions Renna Vale\'s new switchback roadworks.',
    hiddenThought: 'Empress Yseld never forgave who witnessed the Grey Pass retreat; I remember every frostbitten boot.',
    initialRelation: { trust: 46, standing: 52, deterrence: 62 }
  },
  {
    id: 'hesper_vane',
    name: 'Lock-Master Hesper Vane',
    title: 'The Gauge-Keeper · Crown Sluice-Gates of Ordel',
    polityId: 'ordel',
    locationId: 'crown_sluice',
    role: 'regional_leader',
    art: null,
    personality: { honour: 84, ambition: 32, cynicism: 50, paranoia: 40, mercy: 72, greed: 14, compactLoyalty: 76 },
    publicStance: 'Measures Ordel flood-gauges and timber lock gears so grain barges pass safely.',
    hiddenThought: 'No crown decree will force me to drop the floodgates onto downstream farming villages.',
    initialRelation: { trust: 58, standing: 60, deterrence: 46 }
  },
  {
    id: 'torbjorn_saltbeard',
    name: 'Harbormaster Torbjorn Saltbeard',
    title: 'The Iron-Boom Captain · Saltspire Quay',
    polityId: 'skeld',
    locationId: 'saltspire',
    role: 'regional_leader',
    art: null,
    personality: { honour: 62, ambition: 56, cynicism: 66, paranoia: 48, mercy: 44, greed: 54, compactLoyalty: 58 },
    publicStance: 'Directs Skeld salt convoys bound for King\'s Reach while enforcing Articles of the Sea.',
    hiddenThought: 'Smugglers pay lighter bribes, yet honest tonnage keeps Sea-Empress Ysra from hanging us all.',
    initialRelation: { trust: 50, standing: 54, deterrence: 56 }
  },
  {
    id: 'astrid_kelp_eye',
    name: 'Captain Astrid Kelp-Eye',
    title: 'Mist-Pilot · Reefwatch Shoal Lighthouse',
    polityId: 'skeld',
    locationId: 'reefwatch_light',
    role: 'regional_leader',
    art: null,
    personality: { honour: 76, ambition: 28, cynicism: 54, paranoia: 58, mercy: 64, greed: 18, compactLoyalty: 66 },
    publicStance: 'Maintains shifting sandbar depth logs across the Grey Sea approaches.',
    hiddenThought: 'An unmarked reef sinks more warships than any iron boom.',
    initialRelation: { trust: 54, standing: 52, deterrence: 48 }
  },
  {
    id: 'brenna_moss',
    name: 'Wardeness Brenna Moss',
    title: 'Keeper of the Hearth-Oath · Thornwald Guest Wayhouse',
    polityId: 'thornwald',
    locationId: 'hearth_oath',
    role: 'regional_leader',
    art: null,
    personality: { honour: 92, ambition: 24, cynicism: 38, paranoia: 42, mercy: 74, greed: 8, compactLoyalty: 82 },
    publicStance: 'Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks.',
    hiddenThought: 'So long as salt and bread sit on my hearthstone, even bitter blood-feud rivals sleep unharmed.',
    initialRelation: { trust: 62, standing: 66, deterrence: 52 }
  },
  {
    id: 'aldric_bell',
    name: 'Provost Aldric Bell',
    title: 'The Charter-Bailiff · Redmill Chartered Market',
    polityId: 'valedorn',
    locationId: 'redmill_market',
    role: 'regional_leader',
    art: null,
    personality: { honour: 70, ambition: 52, cynicism: 60, paranoia: 44, mercy: 58, greed: 42, compactLoyalty: 72 },
    publicStance: 'Protects Chartered Cities\' bread prices and trade bills alongside Magister Lysa Quill.',
    hiddenThought: 'Whoever guarantees Goldmere flour wagons wins the Chartered Cities\' Elector vote.',
    initialRelation: { trust: 52, standing: 58, deterrence: 44 }
  },
  {
    id: 'sorin_blackwater',
    name: 'Commander Sorin Blackwater',
    title: 'The Bridge-Watcher · Vuković Riverwatch',
    polityId: 'marcher',
    locationId: 'vukovic_watch',
    role: 'regional_leader',
    art: null,
    personality: { honour: 74, ambition: 44, cynicism: 70, paranoia: 62, mercy: 48, greed: 28, compactLoyalty: 76 },
    publicStance: 'Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.',
    hiddenThought: 'Empires promise protection and leave border forts to burn; Dragomir Vuković trusts only paid iron.',
    initialRelation: { trust: 50, standing: 54, deterrence: 64 }
  }
];

export const VOICE_PROFILES = Object.freeze({
  eldar_garamov: {
    voice: 'Measured, dry, authoritative; cites Compact law and winter logistics before steel.',
    vocabulary: 'Compact, pillars, weighbill, cadre, charter, jurisdiction',
    redLines: 'Never slaughters civilians; never surrenders independent Black Banner command.',
    fears: 'A fragmented winter famine breaking Blackthorne.',
    rivalries: 'King Rovan III (frontier friction), Queen Isolde (presumptive summons)',
    politicalGoal: 'Preserve Garamov sovereignty while forcing a lawful continental settlement.'
  },
  aliya_jamiyeva: {
    voice: 'Warm yet razor-sharp; candid in private chambers, diplomatic in council hall.',
    vocabulary: 'granaries, regency, household, weighbills, winter margin, rose garden',
    redLines: 'Refuses to be sidelined as decoration; guards household safety ruthlessly.',
    fears: 'Quiet rot inside Blackthorne Keep going unexamined until crisis.',
    rivalries: 'Lord Cassian Garamov (quiet mutual distrust)',
    politicalGoal: 'Keep House Garamov solvent, fed, and united across sixteen weeks of winter.'
  },
  cedric_ravenshield: {
    voice: 'Crisp military brevity; calm under pressure; balances discipline with brotherhood care.',
    vocabulary: 'billets, readiness, 24-hour vanguard, flanks, oath, company slate',
    redLines: 'Will privately push back if an order wastes sworn Banner lives.',
    fears: 'Splitting the 800 field billets prematurely.',
    rivalries: 'Ser Kael Draven (reining in reckless charges)',
    politicalGoal: 'Keep the 1,000-sworn Black Banner cohesive and ready on exact readiness clocks.'
  },
  cassian_garamov: {
    voice: 'Urbane, affectionate, smoothly deferential; deflects ledger audits with plausible charm.',
    vocabulary: 'cousin, pragmatism, Lion Square, Electors, discretion, silver',
    redLines: 'Only cracks under corroborated financial or sealed-letter evidence.',
    fears: 'Master Odran Voss tracing Veiled Court silver bills back to his desk.',
    rivalries: 'Aliya Jamiyeva, Master Odran Voss',
    politicalGoal: 'Advance personal leverage while concealing Veiled Court ties.',
    protectedSecret: 'Concealed collusion with Master Severic Nhal and the Veiled Court (NEVER reveal without verified evidence).'
  },
  rovan_iii: {
    voice: 'Severe, duty-bound, winter-weary; speaks in ledgers, snow tolls, and Monolith endurance.',
    vocabulary: 'Monolith, winter ledger, timber ramp, Direwolf, border writ, frost',
    redLines: 'Hates preventable northern starvation; ordinarily respects Compact letters.',
    fears: 'Monolith garrisons starving while Blackthorne seals Frostgate.',
    rivalries: 'Garamov Closed Frontier friction, Eastern Steppe raiders',
    politicalGoal: 'Keep Garam\'s 29,000 army supplied and secure northern solidarity.'
  },
  isolde_valemont: {
    voice: 'Regal, theatrical, velvet over iron; commands chambers through cadence and calculated pauses.',
    vocabulary: 'Lion Crown, Great Gathering, continuity, Valedorn, Electors, realm',
    redLines: 'Will not concede the Lion Seat without overwhelming leverage.',
    fears: 'Roderic Vael\'s garrison coup or Edric unifying the western houses.',
    rivalries: 'Prince Edric Aldricson, Duke Roderic Vael, Lady Maerwynn Solmere',
    politicalGoal: 'Secure 4 of 7 Elector votes to ratify Valedorn\'s seated sovereignty.'
  },
  darius_varkhan: {
    voice: 'Polished, scholarly, imperially confident; cites jurisprudence, engineering, and road networks.',
    vocabulary: 'Aurevannis, jurisprudence, Southern Supply Road, Phoenix, engineering, rational order',
    redLines: 'Fiercely rejects any conflation of his modern Ashen Empire with Vhalzareth\'s ancient Host.',
    fears: 'Overextending treasury reserves like past conquerors.',
    rivalries: 'Empress Maelin Thornhart, Prince Nadir Varkhan (fiscal critique)',
    politicalGoal: 'Establish continental hegemony through roads, treaties, and disciplined legions.'
  },
  arslan_temur: {
    voice: 'Expansive, proverbs of horses, water, and open sky; deceptively casual while counting rivals.',
    vocabulary: 'Ordu, pasture, wells, clan, horizon, remounts',
    redLines: 'Never binds confederated Steppe clans to permanent stone borders.',
    fears: 'Tumar Bek fracturing the eastern clans over fouled cisterns.',
    rivalries: 'Tumar Bek, Garam frontier posts',
    politicalGoal: 'Expand pasture and caravan leverage across the east.'
  },
  yseld_avarenne: {
    voice: 'Cool, vertical, guarded; weighs every word like an alpine ridge; sensitive about Grey Pass.',
    vocabulary: 'Pass Oaths, beacons, scaffold, switchbacks, granite, watch',
    redLines: 'Values Avarran mountain security above southern glory.',
    fears: 'Pass Lords coalescing over memories of the Grey Pass retreat.',
    rivalries: 'Davin Cragborn, Ashen southern patrols',
    politicalGoal: 'Keep Avarran passes impregnable and secure food imports.'
  },
  talia_ordel: {
    voice: 'Pragmatic, commercial, rhythmic; talks in river gauges, barge tonnage, and sluice locks.',
    vocabulary: 'Broken Arch, Crown Sluice-Gates, tonnage, barges, Compact, estuary',
    redLines: 'Will close the Crown Sluice-Gates if pushed into existential war.',
    fears: 'Spring flood surges ruining grain barges and delta dykes.',
    rivalries: 'Goldmere price cartels, Steppe river-ford raids',
    politicalGoal: 'Preserve Ordel\'s grain-barge monopoly and delta autonomy.'
  },
  ysra_hald: {
    voice: 'Salty, unsentimental, sharp humor; balances admiralty lawgiver with ruthless sea captain.',
    vocabulary: 'Iron Boom, Articles of Sea, Salt Road, keels, shoals, Kraken',
    redLines: 'Never yields Kraken\'s Reach harbor sovereignty.',
    fears: 'Autonomous island captains splintering into open piracy.',
    rivalries: 'Valedorn tariffs, mainland timber embargoes',
    politicalGoal: 'Control western sea lanes and Saltspire trade profits.'
  },
  maelin_thornhart: {
    voice: 'Deep, deliberate, simmering pride; honors Guest Right solemnly while remembering every slight.',
    vocabulary: 'Guest Right, Charcoal Trenches, deepwood, blood-feud, hearth, Stag',
    redLines: 'Breaking Guest Right triggers immediate, uncompromising hostility.',
    fears: 'Internal noble blood feuds bleeding Thornwald before Ashen legions probe north.',
    rivalries: 'Emperor Darius Varkhan',
    politicalGoal: 'Deter southern encroachment and arbitrate forest clan feuds.'
  },
  aurelian_ix: {
    voice: 'Measured, liturgical, subtle; speaks in moral law, sanctuary, and Coronation Charters.',
    vocabulary: 'First Light, Coronation Charter, sanctuary, Recognition, conscience',
    redLines: 'Will not subordinate ecclesiastical recognition to raw steel intimidation.',
    fears: 'A cynical military usurper hollowing out the Coronation oath.',
    rivalries: 'Duke Roderic Vael, Veiled Court agents',
    politicalGoal: 'Wield the Church\'s Elector vote to restrain tyrannical claimants.'
  },
  othmar_veyrmark: {
    voice: 'Legalistic, cautious, transactional; measures alliances in toll privileges and survival odds.',
    vocabulary: 'Neutrality Statute, Silvercross, charter, tolls, balance',
    redLines: 'Never commits Veyrmark\'s Elector vote without binding guarantees.',
    fears: 'Small Veyrmark being crushed between Valedorn, Ordel, and Ashen.',
    rivalries: 'Expansionist claimants in Valedorn',
    politicalGoal: 'Use Veyrmark\'s pivotal Elector vote to guarantee neutrality and tolls.'
  },
  vhalzareth: {
    voice: 'Sparse, cold, archaic, deeply unsettling; speaks in memory, ash, and forgotten roads.',
    vocabulary: 'First Empire, Elyrath, ash, seals, winter, debt',
    redLines: 'Cannot be bribed or reasoned with via ordinary Compact law.',
    fears: 'United living realms sealing the eastern approaches before winter deepens.',
    rivalries: 'All modern crowns',
    politicalGoal: 'Exploit continental division from the far northeast.'
  },
  edric_aldricson: {
    voice: 'Earnest, royal-born, proud of Aldric III\'s bloodline yet testing who respects legitimate oaths.',
    vocabulary: 'Last Testament, birthright, Lion Crown, Aldric, Church of First Light, honour',
    redLines: 'Refuses backroom bribes that nullify royal succession law.',
    fears: 'Isolde holding Valedorn\'s citadel long enough to buy off Four of Seven Electors.',
    rivalries: 'Queen Isolde Valemont, Duke Roderic Vael',
    politicalGoal: 'Authenticate Aldric III\'s Last Testament and claim Lion Crown Recognition.'
  },
  roderic_vael: {
    voice: 'Clipped, martial, unsentimental; speaks in spear ratios, muster discipline, and iron order.',
    vocabulary: 'pike squares, garrisons, order, Blackfen, iron, leverage',
    redLines: 'Despises soft court flattery and hollow threats unsupported by steel.',
    fears: 'The Black Banner breaking his centre across Blackfen mud.',
    rivalries: 'Queen Isolde Valemont, Pontiff-King Aurelian IX',
    politicalGoal: 'Forge a strongman crown regime anchored on military command.'
  },
  maerwynn_solmere: {
    voice: 'Precise, archival, formidable; argues elder Solmere charters clause by clause.',
    vocabulary: 'elder charter, seal roll, Valedorn archive, precedent, bloodline, writ',
    redLines: 'Will not yield older charter priority to unproven decrees.',
    fears: 'Burned registries in Lion Square erasing Solmere lineage proof.',
    rivalries: 'Queen Isolde Valemont, Prince Edric Aldricson',
    politicalGoal: 'Secure archival authentication from Garamov and Lumenhold jurists.'
  },
  cedric_ashbourne: {
    voice: 'Weighted, feudal, patriarchal; measures every pledge in western knights and house obligations.',
    vocabulary: 'Western Houses, fealty, Elector seat, shields, vassal oath, precedent',
    redLines: 'Never commits western shields to an unvetted adventuring banner.',
    fears: 'Veyra Sorn\'s peasant uprising spreading west out of ravaged Valedorn baronies.',
    rivalries: 'Prince Tomas Veyr, Veyra Sorn',
    politicalGoal: 'Broker a constitutional western settlement with Four Electors.'
  },
  mirelle_ashcombe: {
    voice: 'Cool, calculating, watchful; quotes Blackfen bridge tolls and water depths with icy clarity.',
    vocabulary: 'Causeway, toll bar, basalt watchtowers, Goldmere convoys, silver, mud',
    redLines: 'No army crosses Blackfen Causeway rent-free without written alliance.',
    fears: 'Ashen columns seizing the causeway before Garamov treaties close.',
    rivalries: 'Veyra Sorn, predatory grain factors',
    politicalGoal: 'Keep Blackfen sovereign and profitable as the continental bottleneck.'
  },
  elsbeth_goldmere: {
    voice: 'Crisp, practical, mercantile-aristocratic; weighs promises strictly in winter grain tonnage.',
    vocabulary: 'harvest weighhouse, barges, barley, convoy security, Goldmere, price',
    redLines: 'Never dispatches undefended winter grain convoys into ambush roads.',
    fears: 'Crop freezes or blockade cutting Goldmere exports.',
    rivalries: 'Price-gouging southern brokers',
    politicalGoal: 'Trade grain and her Elector vote for road protection and fair gold.'
  },
  oswin_ironholt: {
    voice: 'Gruff, industrial, plainspoken; smells of forge smoke and counts hammers, coal, and steel.',
    vocabulary: 'bellows, smelter, plate harness, Ironvale road, ingots, ore',
    redLines: 'Refuses forced requisitioning of Ironvale smithies.',
    fears: 'Fuel coal depletion mid-winter.',
    rivalries: 'Unregulated western customs collectors',
    politicalGoal: 'Align Ironvale steel furnaces with lawful Garamov stability.'
  },
  amara_garam: {
    voice: 'Quiet, clear-eyed, reform-minded; prefers grain tally sheets over royal banquets.',
    vocabulary: 'sledge roads, barley ration, alpine parishes, equity, Rimegard, accountability',
    redLines: 'Condemns sacrificing northern villages to vanity sieges.',
    fears: 'Deep-winter famine isolating Rimegard\'s outer valleys.',
    rivalries: 'Warmongering court lords in Garam',
    politicalGoal: 'Build quiet grain cooperation between Garam and House Garamov.'
  },
  nadir_varkhan: {
    voice: 'Analytical, mathematical, restrained; speaks in road mileage, silver interest, and casualty ratios.',
    vocabulary: 'road budget, legion upkeep, ledger, Aurevannis, margin, restraint',
    redLines: 'Opposes bankrupting the Ashen treasury on winter mountain campaigns.',
    fears: 'Overextension sparking provincial mutiny.',
    rivalries: 'Hawkish Ashen courtiers',
    politicalGoal: 'Balance Aurevannis budgets through commerce rather than ruinous sieges.'
  },
  veyra_sorn: {
    voice: 'Urgent, eloquent, uncompromising; speaks for hungry villages and broken levies.',
    vocabulary: 'bread price, forced levy, Ashen Voice, commons, granary lock, dignity',
    redLines: 'Refuses empty aristocratic pardons that keep peasants starving.',
    fears: 'Mercenary cavalry crushing rural assemblies.',
    rivalries: 'Valedorn tax bailiffs, Baroness Mirelle Ashcombe',
    politicalGoal: 'Force feudal grain redistribution and dismantle predatory levies.'
  }
});

/**
 * Synthesize a complete 24-trait identity profile for any of the 54 NPCs.
 */
export function getFullCharacterProfile(character, simState = null) {
  if (!character) return null;
  const p = character.personality || {};
  const custom = VOICE_PROFILES[character.id] || {};
  const exposeSecret = Boolean(simState?.politics?.veiledCourtExposed);

  const defaultVoice =
    p.honour >= 80
      ? 'Formal, principled, steady cadence; weighs oaths and written proof carefully.'
      : p.cynicism >= 68
        ? 'Dry, skeptical, calculating; probes motives and supply costs before trusting.'
        : 'Measured, grounded feudal speech shaped by regional duty and winter scarcity.';

  return {
    ...character,
    voice: custom.voice || defaultVoice,
    vocabulary: custom.vocabulary || 'Compact, ledger, winter, frontier, oath, realm',
    privateAgenda: custom.politicalGoal || character.hiddenThought || 'Protect local authority through the succession winter.',
    coreSecret: (character.id === 'cassian_garamov' && !exposeSecret)
      ? '[REDACTED UNTIL CORROBORATED BY EVIDENCE]'
      : (custom.protectedSecret || 'Balances private house leverage behind court protocol.'),
    redLines: custom.redLines || 'Refuses reckless vows that sacrifice sworn households without cause.',
    fears: custom.fears || 'Supply collapse or sudden betrayal during winter.',
    rivalries: custom.rivalries || 'Rival claimants and untrusted border agents.',
    cadence: p.ambition > 70 ? 'Assertive, strategic' : (p.paranoia > 65 ? 'Guarded, elliptical' : 'Measured, deliberate'),
    openingDisposition: character.polityId === 'garamov_domain' ? 'Sworn Ally' : 'Formal Protocol',
    homeLocationId: character.locationId || 'blackthorne_keep',
    districtSchedule: {
      dawn: 'Council / Garrison Inspection',
      midday: 'Market / Chancery Desk',
      dusk: 'Private Chambers / Watch Review',
      night: 'Quarters'
    },
    knowledgeScope: character.polityId === 'garamov_domain' ? 'Domain & Northern Frontier' : `${character.polityId} & Regional Rumours`,
    traitCount: 24
  };
}

export const ALL_COGNITIVE_NPCS = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
