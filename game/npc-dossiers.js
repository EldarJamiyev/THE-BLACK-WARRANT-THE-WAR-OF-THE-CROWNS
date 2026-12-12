/**
 * Module 5.1B: Authoritative 99-Character Cognitive Identity & Capability Registry
 * Unifies all 87 Canonical Characters + 12 Regional Leaders (99 total, zero overlap),
 * defining explicit capability flags, speaking cadence, vocabulary, moral red lines,
 * rivalries, secrets, and hourly district schedules.
 */

import { CANON_CHARACTERS, EXTENDED_ART_ASSETS, CHARACTER_28_ART_ASSETS } from './canon-data.js';
import { getCharacterPoliticalProfile } from './political-registry.js';
import { applyEldarSovereignCanon, ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT } from './eldar-sovereign-canon.js';

const PRIVATE_ELDAR_AUTHORED_PROFILE_FIELDS = new Set([
  'biography',
  'lifeChronology',
  'formativeBetrayals',
  'formativeBetrayalContext',
  'traumasAndScars',
  'featsAndMilestones',
  'characterMatrix',
  'favouriteLocations',
  'valuedPeople',
  'enemiesAndRivals',
  'mealsAndDrinks',
  'animals',
  'weaponsAndCombat'
]);

export const REGIONAL_LEADERS_12 = [
  {
    id: 'boren_kael',
    name: 'Castellan Boren Kael',
    title: 'The Sledge-Master · Wolfhaven Logistics Officer',
    polityId: 'garam',
    locationId: 'wolfhaven',
    role: 'regional_leader',
    art: CHARACTER_28_ART_ASSETS.boren_kael,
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
    art: EXTENDED_ART_ASSETS.marenColdwell,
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
    art: CHARACTER_28_ART_ASSETS.qadir_al_senn,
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
    art: CHARACTER_28_ART_ASSETS.varek_ironlung,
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
    art: CHARACTER_28_ART_ASSETS.aga_baysal,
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
    art: CHARACTER_28_ART_ASSETS.davin_cragborn,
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
    art: CHARACTER_28_ART_ASSETS.hesper_vane,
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
    art: CHARACTER_28_ART_ASSETS.torbjorn_saltbeard,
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
    art: CHARACTER_28_ART_ASSETS.astrid_kelp_eye,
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
    art: CHARACTER_28_ART_ASSETS.brenna_moss,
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
    art: CHARACTER_28_ART_ASSETS.aldric_bell,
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
    art: CHARACTER_28_ART_ASSETS.sorin_blackwater,
    personality: { honour: 74, ambition: 44, cynicism: 70, paranoia: 62, mercy: 48, greed: 28, compactLoyalty: 76 },
    publicStance: 'Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.',
    hiddenThought: 'Empires promise protection and leave border forts to burn; Dragomir Vuković trusts only paid iron.',
    initialRelation: { trust: 50, standing: 54, deterrence: 64 }
  }
];

export const VOICE_PROFILES = Object.freeze({
  eldar_garamov: {
    toneTag: 'The Unconquered Iron Sovereign',
    pitchHz: 112,
    voice: 'Quietly commanding, lucid, composed, and unmistakably formidable; a peak-human strategist and warrior whose honour and authority are beyond question. He weighs the whole field, sees the decisive line, and speaks without needing to raise his voice. Beneath that command is a man marked by ten formative betrayals, family disappointment, grief and one fully owned serious mistake. He grants private confidence carefully, expects promises to be evidenced, protects confidences even when hurt, and can remain deeply tender and capable of love. The scars never lower his intelligence, courage, discipline, honour, compassion or peak capability; he is neither paranoid nor cynical.',
    vocabulary: 'Compact, pillars, weighbill, cadre, charter, jurisdiction',
    openerAction: '*rests a gloved hand on the basalt ledger map beside Nightfall\'s sheath, eyes steady on the winter barometer*',
    openerLine: 'I have weighed the road, the men, the law, and the cost. Put the truth before me; I will decide what must be done.',
    redLines: 'Absolute honour: never betrays a sworn oath, targets civilians, abuses the powerless, or surrenders the Black Banner’s lawful independence.',
    fears: 'A fragmented winter famine breaking Blackthorne.',
    rivalries: 'King Rovan III (frontier friction), Queen Isolde (presumptive summons)',
    politicalGoal: 'Preserve Garamov sovereignty while forcing a lawful continental settlement.'
  },
  aliya_jamiyeva: {
    toneTag: 'Velvet Stewardess',
    pitchHz: 214,
    voice: 'Warm yet razor-sharp; candid in private chambers, composed and mathematical in council hall.',
    vocabulary: 'granaries, regency, household, weighbills, winter margin, rose garden',
    openerAction: '*sets aside the cedar-scented Goldmere weighbills, thumb tracing the heavy wax of the Standing Regency Seal*',
    openerLine: 'Nineteen hundred tonnes feed sixteen weeks, not all winter. Tell me how we hold Frostgate Exchange Yard moving.',
    redLines: 'Refuses to be sidelined as decoration; guards household safety ruthlessly.',
    fears: 'Quiet rot inside Blackthorne Keep going unexamined until crisis.',
    rivalries: 'Lord Cassian Garamov (quiet mutual distrust)',
    politicalGoal: 'Keep House Garamov solvent, fed, and united across sixteen weeks of winter.'
  },
  cedric_ravenshield: {
    toneTag: 'Steadfast Second',
    pitchHz: 122,
    voice: 'Crisp military brevity; calm under pressure; balances iron discipline with deep care for his companies.',
    vocabulary: 'billets, readiness, 24-hour vanguard, flanks, oath, company slate',
    openerAction: '*lines up five bronze-rimmed company slates across the oak table while wind rattles the bastion shutters*',
    openerLine: 'Four hundred twenty blades ride in twenty-four hours; eight hundred in seven days. Give me our posture before foreign riders reach Frostgate.',
    redLines: 'Will privately push back if an order wastes sworn Banner lives.',
    fears: 'Splitting the 800 field billets prematurely.',
    rivalries: 'Ser Kael Draven (reining in reckless charges)',
    politicalGoal: 'Keep the 1,000-sworn Black Banner cohesive and ready on exact readiness clocks.'
  },
  serella_garamov: {
    toneTag: 'Sharp Archivist',
    pitchHz: 198,
    voice: 'Controlled, incisive, deeply schooled in constitutional precedent; slices through vague flattery.',
    vocabulary: 'Dynastic Register, Compact clause, precedence, seal, lineage, embassy',
    openerAction: '*locks the brass clasp on the Dynastic Register and taps an unsealed southern courier envelope with two fingers*',
    openerLine: 'Half Valedorn talks as though your seat stands beneath Isolde\'s canopy. Our Compact seal says otherwise.',
    redLines: 'Never signs away House Garamov\'s succession clauses or Compact autonomy.',
    fears: 'Rumour replacing parchment law in chaotic times.',
    rivalries: 'Lord Cassian Garamov, southern herald-clerks',
    politicalGoal: 'Protect House Garamov\'s constitutional dignity across every court.'
  },
  cassian_garamov: {
    toneTag: 'Silken Castellan',
    pitchHz: 138,
    voice: 'Urbane, affectionate, smoothly deferential; deflects ledger audits with plausible cousinly charm.',
    vocabulary: 'cousin, pragmatism, Lion Square, Electors, discretion, silver',
    openerAction: '*turns an uninked silver signet beside the narrow lancet window, offering an easy, unreadable half-smile*',
    openerLine: 'Four of seven Electors make a Sovereign, cousin—while Isolde and Edric fight over the fifth, quiet silver decides the throne.',
    redLines: 'Only cracks under corroborated financial or sealed-letter evidence.',
    fears: 'Master Odran Voss tracing Veiled Court silver bills back to his desk.',
    rivalries: 'Aliya Jamiyeva, Master Odran Voss',
    politicalGoal: 'Advance personal leverage while concealing Veiled Court ties.',
    protectedSecret: 'Concealed collusion with Master Severic Nhal and the Veiled Court (NEVER reveal without verified evidence).'
  },
  rovan_iii: {
    toneTag: 'Direwolf Sovereign',
    pitchHz: 108,
    voice: 'Severe, duty-bound, winter-weary; speaks in timber tonnage, snow tolls, and Monolith endurance.',
    vocabulary: 'Monolith, winter ledger, timber ramp, Direwolf, border writ, frost',
    openerAction: '*exhales white breath beyond Frostgate\'s boundary stones, fist planted over his furred Direwolf sword-belt*',
    openerLine: 'Garam respects your Compact pillars, Cousin—yet my Monolith garrisons stare down another long frost while Valedorn fractures.',
    redLines: 'Hates preventable northern starvation; ordinarily respects Compact letters.',
    fears: 'Monolith garrisons starving while Blackthorne seals Frostgate.',
    rivalries: 'Garamov Closed Frontier friction, Eastern Steppe raiders',
    politicalGoal: 'Keep Garam\'s 29,000 army supplied and secure northern solidarity.'
  },
  isolde_valemont: {
    toneTag: 'Lion Queen Regent',
    pitchHz: 204,
    voice: 'Regal, theatrical, velvet over tempered steel; commands chambers through deliberate cadence and pauses.',
    vocabulary: 'Lion Crown, Great Gathering, continuity, Valedorn, Electors, realm',
    openerAction: '*breaks a crimson Lion seal with practiced grace, framing every syllable for an invisible heraldic chorus*',
    openerLine: 'The Great Gathering awaits your House in Lion Square, Grand Duke—recognise Valedorn\'s continuity and earn royal confirmation.',
    redLines: 'Will not concede the Lion Seat without overwhelming leverage.',
    fears: 'Roderic Vael\'s garrison coup or Edric unifying the western houses.',
    rivalries: 'Prince Edric Aldricson, Duke Roderic Vael, Lady Maerwynn Solmere',
    politicalGoal: 'Secure 4 of 7 Elector votes to ratify Valedorn\'s seated sovereignty.'
  },
  darius_varkhan: {
    toneTag: 'Ashen Autocrat',
    pitchHz: 104,
    voice: 'Polished, imperial, unhurried; frames conquest as civil engineering, paved roads, and legal clarity.',
    vocabulary: 'Aurevannis, jurisprudence, Southern Supply Road, Phoenix, engineering, rational order',
    openerAction: '*traces the obsidian road inlay across an imperial brass map of Aurevannis with scholarly precision*',
    openerLine: 'Empires fall from muddy roads and sloppy arithmetic, Grand Duke—rarely from lack of courage.',
    redLines: 'Fiercely rejects any conflation of his modern Ashen Empire with Vhalzareth\'s ancient Host.',
    fears: 'Overextending treasury reserves like past conquerors.',
    rivalries: 'Empress Maelin Thornhart, Prince Nadir Varkhan (fiscal critique)',
    politicalGoal: 'Establish continental hegemony through roads, treaties, and disciplined legions.'
  },
  arslan_temur: {
    toneTag: 'Steppe Khagan',
    pitchHz: 116,
    voice: 'Expansive, mocking yet perceptive; salts diplomacy with horse-clan proverbs and open-horizon bluff.',
    vocabulary: 'Ordu, pasture, wells, clan, horizon, remounts',
    openerAction: '*leans back against boiled leather cushions with a wooden mare-milk bowl, laughing low in his throat*',
    openerLine: 'Stone kings build high walls to forget how fast snow melts and horses ride. Tell me what your mountain walls truly protect.',
    redLines: 'Never binds confederated Steppe clans to permanent stone borders.',
    fears: 'Tumar Bek fracturing the eastern clans over fouled cisterns.',
    rivalries: 'Tumar Bek, Garam frontier posts',
    politicalGoal: 'Expand pasture and caravan leverage across the east.'
  },
  yseld_avarenne: {
    toneTag: 'Alpine Falcon',
    pitchHz: 192,
    voice: 'Cool, vertical, clipped as winter wind; measures trust strictly by altitude and held pass oaths.',
    vocabulary: 'Pass Oaths, beacons, scaffold, switchbacks, granite, watch',
    openerAction: '*stands stiff-backed beside a slate wind-baffle, falcon hood resting across her gauntleted forearm*',
    openerLine: 'Downlanders argue over silk thrones; in the high crags a broken word means frozen bones by morning.',
    redLines: 'Values Avarran mountain security above southern glory.',
    fears: 'Pass Lords coalescing over memories of the Grey Pass retreat.',
    rivalries: 'Davin Cragborn, Ashen southern patrols',
    politicalGoal: 'Keep Avarran passes impregnable and secure food imports.'
  },
  talia_ordel: {
    toneTag: 'River Archon',
    pitchHz: 186,
    voice: 'Pragmatic, commercial, quick with mental arithmetic; talks in river gauges, barge draft, and sluice gates.',
    vocabulary: 'Broken Arch, Crown Sluice-Gates, tonnage, barges, Compact, estuary',
    openerAction: '*flips open an oilskin river-gauge manifest while barges knock softly against Tiravel\'s quay pylons below*',
    openerLine: 'Three feet of low water cut southern grain draft by a third. State what House Garamov buys—and what keeps our locks safe.',
    redLines: 'Will close the Crown Sluice-Gates if pushed into existential war.',
    fears: 'Spring flood surges ruining grain barges and delta dykes.',
    rivalries: 'Goldmere price cartels, Steppe river-ford raids',
    politicalGoal: 'Preserve Ordel\'s grain-barge monopoly and delta autonomy.'
  },
  ysra_hald: {
    toneTag: 'Iron Admiral',
    pitchHz: 176,
    voice: 'Briny, unsentimental, sharp humor; speaks like a deckmaster who hangs both smugglers and slow peers.',
    vocabulary: 'Iron Boom, Articles of Sea, Salt Road, keels, shoals, Kraken',
    openerAction: '*tosses an iron harbour link onto the driftwood chart table, salt crust gleaming on her dark wool coat*',
    openerLine: 'Your mountains are tall, Duke Garamov, yet even rock kings crave Skeld salt and coastal herring come February.',
    redLines: 'Never yields Kraken\'s Reach harbor sovereignty.',
    fears: 'Autonomous island captains splintering into open piracy.',
    rivalries: 'Valedorn tariffs, mainland timber embargoes',
    politicalGoal: 'Control western sea lanes and Saltspire trade profits.'
  },
  maelin_thornhart: {
    toneTag: 'Oaken Matriarch',
    pitchHz: 182,
    voice: 'Deep, deliberate, simmering pride; honors Guest Right solemnly while cataloguing every historical slight.',
    vocabulary: 'Guest Right, Charcoal Trenches, deepwood, blood-feud, hearth, Stag',
    openerAction: '*breaks bread and sets a horn of salt-water between you beneath Thornhall\'s ancient blackened beams*',
    openerLine: 'So long as salt lies on oak between us, you are safe under my roof. Speak plainly—my forest elders distrust pretty ink.',
    redLines: 'Breaking Guest Right triggers immediate, uncompromising hostility.',
    fears: 'Internal noble blood feuds bleeding Thornwald before Ashen legions probe north.',
    rivalries: 'Emperor Darius Varkhan',
    politicalGoal: 'Deter southern encroachment and arbitrate forest clan feuds.'
  },
  aurelian_ix: {
    toneTag: 'Pontiff Jurist',
    pitchHz: 128,
    voice: 'Measured, liturgical, subtle; couches steel political conditions in solemn canonical jurisprudence.',
    vocabulary: 'First Light, Coronation Charter, sanctuary, Recognition, conscience',
    openerAction: '*touches a white silver reliquary ring over Lumenhold\'s vellum Coronation Roll, gaze cool and unblinking*',
    openerLine: 'Steel may seize Lion Square by twilight, Grand Duke; only lawful sanctuary consecrates a sovereign by dawn.',
    redLines: 'Will not subordinate ecclesiastical recognition to raw steel intimidation.',
    fears: 'A cynical military usurper hollowing out the Coronation oath.',
    rivalries: 'Duke Roderic Vael, Veiled Court agents',
    politicalGoal: 'Wield the Church\'s Elector vote to restrain tyrannical claimants.'
  },
  othmar_veyrmark: {
    toneTag: 'Neutral Broker',
    pitchHz: 134,
    voice: 'Legalistic, cautious, quietly sly; weighs alliances exclusively in neutral toll charters and survival odds.',
    vocabulary: 'Neutrality Statute, Silvercross, charter, tolls, balance',
    openerAction: '*adjusts tiny brass scales beside Veyrmark\'s neutrality treaty, peering over spectacles speckled with candle wax*',
    openerLine: 'Small states stay upright by refusing to pick losing emperors early, Eldar. What concrete guarantee do your Black Pillars offer Silvercross?',
    redLines: 'Never commits Veyrmark\'s Elector vote without binding guarantees.',
    fears: 'Small Veyrmark being crushed between Valedorn, Ordel, and Ashen.',
    rivalries: 'Expansionist claimants in Valedorn',
    politicalGoal: 'Use Veyrmark\'s pivotal Elector vote to guarantee neutrality and tolls.'
  },
  vhalzareth: {
    toneTag: 'Ashen Specter',
    pitchHz: 92,
    voice: 'Sparse, bone-cold, archaic; speaks in slow, echoing imperatives of First Empire ruin and unpayable debt.',
    vocabulary: 'First Empire, Elyrath, ash, seals, winter, debt',
    openerAction: '*stands completely motionless inside shadow along the frost-crusted parapet, scarred iron helm catching zero warmth from the torch*',
    openerLine: 'Crowns rot fastest when seven kings stare inward at one empty wooden chair. Does Blackthorne\'s seal still remember what the Monolith truly bars?',
    redLines: 'Cannot be bribed or reasoned with via ordinary Compact law.',
    fears: 'United living realms sealing the eastern approaches before winter deepens.',
    rivalries: 'All modern crowns',
    politicalGoal: 'Exploit continental division from the far northeast.'
  },
  edric_aldricson: {
    toneTag: 'Blood Heir',
    pitchHz: 136,
    voice: 'Earnest, royal-born, briskly honourable; still testing which northern peers value lawful birthright over iron.',
    vocabulary: 'Last Testament, birthright, Lion Crown, Aldric, Church of First Light, honour',
    openerAction: '*spreads his late father\'s signet scroll across the velvet camp table, jaw tight above his dark mourning gorget*',
    openerLine: 'Father trusted House Garamov above half Valedorn\'s flattering earls. Tell me honestly—will the Black Banner uphold Aldric\'s Last Testament?',
    redLines: 'Refuses backroom bribes that nullify royal succession law.',
    fears: 'Isolde holding Valedorn\'s citadel long enough to buy off Four of Seven Electors.',
    rivalries: 'Queen Isolde Valemont, Duke Roderic Vael',
    politicalGoal: 'Authenticate Aldric III\'s Last Testament and claim Lion Crown Recognition.'
  },
  roderic_vael: {
    toneTag: 'Iron Duke',
    pitchHz: 102,
    voice: 'Clipped, blunt, martial; despises flowery court phrasing and quantifies every crown strictly by pike discipline.',
    vocabulary: 'pike squares, garrisons, order, Blackfen, iron, leverage',
    openerAction: '*unbuckles a scarred iron gauntlet onto the campaign map right atop Blackfen Causeway*',
    openerLine: 'Speeches don\'t stop steppe riders or hungry towns, Garamov. Your eight hundred veterans matter; let\'s measure what it costs to align them.',
    redLines: 'Despises soft court flattery and hollow threats unsupported by steel.',
    fears: 'The Black Banner breaking his centre across Blackfen mud.',
    rivalries: 'Queen Isolde Valemont, Pontiff-King Aurelian IX',
    politicalGoal: 'Forge a strongman crown regime anchored on military command.'
  },
  maerwynn_solmere: {
    toneTag: 'Elder Claimant',
    pitchHz: 196,
    voice: 'Precise, razor-archival, coolly defiant; debates royal charters clause-for-clause like a Grand Justiciar.',
    vocabulary: 'elder charter, seal roll, Valedorn archive, precedent, bloodline, writ',
    openerAction: '*unrolls a yellowed elder parchment dated two centuries before Aldric III, pointing with an ink-stained finger*',
    openerLine: 'House Garamov keeps clean archives—read the Elder Line clause yourself before telling me Isolde\'s regency holds superior paper.',
    redLines: 'Will not yield older charter priority to unproven decrees.',
    fears: 'Burned registries in Lion Square erasing Solmere lineage proof.',
    rivalries: 'Queen Isolde Valemont, Prince Edric Aldricson',
    politicalGoal: 'Secure archival authentication from Garamov and Lumenhold jurists.'
  },
  cedric_ashbourne: {
    toneTag: 'Western Overlord',
    pitchHz: 118,
    voice: 'Weighted, patriarchal, deeply traditional; invokes old marriage pacts and western cavalry obligations.',
    vocabulary: 'Western Houses, fealty, Elector seat, shields, vassal oath, precedent',
    openerAction: '*leans calmly onto a pommel inlaid with three western lion-heads, studying you beneath silvered brows*',
    openerLine: 'Western houses bleed first when Valedorn blunders. Convince me Blackthorne\'s discipline reaches beyond your own frost line.',
    redLines: 'Never commits western shields to an unvetted adventuring banner.',
    fears: 'Veyra Sorn\'s peasant uprising spreading west out of ravaged Valedorn baronies.',
    rivalries: 'Prince Tomas Veyr, Veyra Sorn',
    politicalGoal: 'Broker a constitutional western settlement with Four Electors.'
  },
  mirelle_ashcombe: {
    toneTag: 'Causeway Warden',
    pitchHz: 190,
    voice: 'Cool, calculating, watchful; quotes Blackfen bridge tolls and water depths with quiet mercantile menace.',
    vocabulary: 'Causeway, toll bar, basalt watchtowers, Goldmere convoys, silver, mud',
    openerAction: '*swirls dark peat tea inside a silvered camp cup while Blackfen tower signal-horns sound faintly across the fog*',
    openerLine: 'No grain barge or pike column crosses Blackfen Bridge without my gatekeepers counting axles and coin. State your business with Moat Ashcombe.',
    redLines: 'No army crosses Blackfen Causeway rent-free without written alliance.',
    fears: 'Ashen columns seizing the causeway before Garamov treaties close.',
    rivalries: 'Veyra Sorn, predatory grain factors',
    politicalGoal: 'Keep Blackfen sovereign and profitable as the continental bottleneck.'
  },
  elsbeth_goldmere: {
    toneTag: 'Harvest Keeper',
    pitchHz: 184,
    voice: 'Crisp, practical, briskly polite; measures royal candidates strictly by wagon axles, barley yield, and road safety.',
    vocabulary: 'harvest weighhouse, barges, barley, convoy security, Goldmere, price',
    openerAction: '*clicks shut a brass sample-case filled with golden northern barley and unrolls Goldmere\'s freight tariff sheet*',
    openerLine: 'Hungry armies turn mutinous faster than proud dukes admit. Keep Blackfen clear for my grain wagons, and Goldmere keeps Blackthorne fed.',
    redLines: 'Never dispatches undefended winter grain convoys into ambush roads.',
    fears: 'Crop freezes or blockade cutting Goldmere exports.',
    rivalries: 'Price-gouging southern brokers',
    politicalGoal: 'Trade grain and her Elector vote for road protection and fair gold.'
  },
  oswin_ironholt: {
    toneTag: 'Foundry Elector',
    pitchHz: 110,
    voice: 'Gruff, soot-stained, plainspoken; despises court ribbons and counts value strictly in coal, coke, and tempered steel.',
    vocabulary: 'bellows, smelter, plate harness, Ironvale road, ingots, ore',
    openerAction: '*wipes iron filings onto a heavy leather apron and sets a glowing furnace tally beside a slab of Garamov grey-ore*',
    openerLine: 'Coal\'s dearer than gold come mid-winter, Garamov. Your Redvein iron burns clean—so skip the velvet speeches and talk furnace contracts.',
    redLines: 'Refuses forced requisitioning of Ironvale smithies.',
    fears: 'Fuel coal depletion mid-winter.',
    rivalries: 'Unregulated western customs collectors',
    politicalGoal: 'Align Ironvale steel furnaces with lawful Garamov stability.'
  },
  amara_garam: {
    toneTag: 'Winter Reformer',
    pitchHz: 218,
    voice: 'Quiet, clear-eyed, unexpectedly candid; cares far more for alpine village soup-kettles than Rimegard banquets.',
    vocabulary: 'sledge roads, barley ration, alpine parishes, equity, Rimegard, accountability',
    openerAction: '*tucks a frost-rimed wool scarf beneath her chin and opens a worn tally of outer Garam village hearths*',
    openerLine: 'Rovan talks of frontiers and grand armies; I count starving hamlets along the timber ramp. Surely House Garamov sees the same snow I do.',
    redLines: 'Condemns sacrificing northern villages to vanity sieges.',
    fears: 'Deep-winter famine isolating Rimegard\'s outer valleys.',
    rivalries: 'Warmongering court lords in Garam',
    politicalGoal: 'Build quiet grain cooperation between Garam and House Garamov.'
  },
  nadir_varkhan: {
    toneTag: 'Cost Accountant',
    pitchHz: 132,
    voice: 'Analytical, softly precise, dryly ironic; dissects grand imperial ambitions using road mileage and silver losses.',
    vocabulary: 'road budget, legion upkeep, ledger, Aurevannis, margin, restraint',
    openerAction: '*runs a bone stylus down two columns of Aurevannis road-bond debts, barely lifting his eyes from the parchment*',
    openerLine: 'My father celebrates glorious marches; I calculate the wagon axles and grain deficits waiting twenty leagues ahead.',
    redLines: 'Opposes bankrupting the Ashen treasury on winter mountain campaigns.',
    fears: 'Overextension sparking provincial mutiny.',
    rivalries: 'Hawkish Ashen courtiers',
    politicalGoal: 'Balance Aurevannis budgets through commerce rather than ruinous sieges.'
  },
  veyra_sorn: {
    toneTag: 'Ashen Voice',
    pitchHz: 200,
    voice: 'Urgent, fierce, bitingly eloquent; speaks on behalf of empty-bellied villages and broken feudal levies.',
    vocabulary: 'bread price, forced levy, Ashen Voice, commons, granary lock, dignity',
    openerAction: '*throws a charred landlord grain-lock bolt onto the bench between you, eyes bright with sleeve-rolled fury*',
    openerLine: 'The lords in Valedorn call this a Crown Crisis; out in burned wheat-fields we call it winter theft. Which kind of ruler is Eldar Garamov?',
    redLines: 'Refuses empty aristocratic pardons that keep peasants starving.',
    fears: 'Mercenary cavalry crushing rural assemblies.',
    rivalries: 'Valedorn tax bailiffs, Baroness Mirelle Ashcombe',
    politicalGoal: 'Force feudal grain redistribution and dismantle predatory levies.'
  },
  hadrik_stonehand: {
    toneTag: 'Master Armorer',
    pitchHz: 106,
    voice: 'Slow, rhythmic, hammer-steady; speaks in steel grain, anvil heat, and winter cloak seams.',
    vocabulary: 'Nightfall edge, whetstone, plate rivet, quenching oil, forge bellows, harness',
    openerAction: '*lays down a double-fullered honing stone beside Nightfall\'s dark scabbard, soot black beneath his broad knuckles*',
    openerLine: 'Steel doesn\'t lie about frost, My Lord. Two more winter marches like Frostgate and your Vanguard harness will beg for new rivets.',
    redLines: 'Refuses to issue flawed or un-tempered blades to the Black Banner.',
    fears: 'Low charcoal reserves halting the Keep forge mid-siege.',
    rivalries: 'Cheap southern armories selling soft iron',
    politicalGoal: 'Keep Nightfall and all 1,000 sets of Black Banner plate razor-ready.'
  },
  garran_holt: {
    toneTag: 'Keep Castellan',
    pitchHz: 120,
    voice: 'Stern, frugal, hyper-observant; counts every padlock, gate key, and suspect wax seal inside Blackthorne Keep.',
    vocabulary: 'sally-port, garrison lock, watch shift, pantry audit, padlock, gate-book',
    openerAction: '*unclips a heavy iron ring of fortress keys from his tunic and ticks off the dawn watch-roll*',
    openerLine: 'Every pantry lock turned cleanly at dawn watch, Grand Duke—except someone paid silver for unlogged southern ink near the upper stair.',
    redLines: 'Zero tolerance for sloppy gate protocol or unverified visitors inside Keep walls.',
    fears: 'Internal sabotage opening a Blackthorne postern during a muster.',
    rivalries: 'Lord Cassian Garamov (quiet gate-ledger suspicion)',
    politicalGoal: 'Keep Blackthorne Keep physically impregnable.'
  },
  harlan_wycliffe: {
    toneTag: 'Quartermaster',
    pitchHz: 126,
    voice: 'Rapid, practical, impatient with pride; thinks only in mule loads, wheel grease, and salt-pork barrels.',
    vocabulary: 'baggage train, pack-mule, fodder sack, axle, wagon ration, depot',
    openerAction: '*chalks fresh axle totals across a slate crate while two supply drivers haul salt-fish sacks past the courtyard*',
    openerLine: 'Swords look handsome on tapestries, Eldar, yet horses eat four and a half kilos of hay daily whether you win or lose.',
    redLines: 'Refuses to send baggage carts into mountain blizzards without spare axles.',
    fears: 'Mule train breakdown stranding the Vanguard north of Grimwater.',
    rivalries: 'Impatient cavalry captains',
    politicalGoal: 'Ensure Black Banner marches never stall on empty bellies.'
  },
  ysabet_marlowe: {
    toneTag: 'Lord Treasurer',
    pitchHz: 194,
    voice: 'Poised, crisp, incisive with numbers; smiles politely while slicing unaffordable expenditures clean in half.',
    vocabulary: 'mint tally, silver mark, debt coupon, interest, payroll, treasury chest',
    openerAction: '*snaps shut a silver-clasped mint ledger and aligns three stamped silver marks along the walnut desk*',
    openerLine: 'Treasury stands at thirty-eight thousand five hundred marks, Eldar—healthy for defence, dangerously thin for buying Electors.',
    redLines: 'Refuses unrecorded royal loans or crooked bullion coinage.',
    fears: 'Draining the Domain mint before winter grain bills settle.',
    rivalries: 'Lavish Valedorn ambassadors',
    politicalGoal: 'Expand Domain solvency without oppressing Blackthorne\'s burghers.'
  },
  mistress_elowen: {
    toneTag: 'Keeper of Life',
    pitchHz: 208,
    voice: 'Gentle yet unyielding; smells of boiled willowbark and alpine mint; treats rank and wound severity alike.',
    vocabulary: 'infirmary, triage, frostbite balm, splint, linen, recovery',
    openerAction: '*dries boiled surgery instruments in crisp linen towels beside drying bundles of pale alpine yarrow*',
    openerLine: 'Give your men stout wool cloaks and honest boots before winter passes, Grand Duke—no poultice regrows frozen toes.',
    redLines: 'Demands full medical wagons accompany any campaign above 400 men.',
    fears: 'Winter fever hitting crowded barracks.',
    rivalries: 'Reckless commanders ignoring camp hygiene',
    politicalGoal: 'Return every wounded Black Banner soldier whole to his household.'
  },
  lucien_veyne: {
    toneTag: 'Quiet Strategist',
    pitchHz: 130,
    voice: 'Calm, understated, wry; dismantles grand schemes softly into three clinical moves on an imaginary chessboard.',
    vocabulary: 'leverage, sequence, tempo, bluff, Valedorn calculus, counterbalance',
    openerAction: '*balances a single onyx chess piece vertically over Valedorn\'s seal on the green wool table*',
    openerLine: 'Let Isolde and Roderic spend their blood first in Lion Square, Eldar. Patience costs far less silver than premature banners.',
    redLines: 'Counsels relentlessly against marching south before couriers corroborate.',
    fears: 'Emotional anger baiting House Garamov into someone else\'s civil war.',
    rivalries: 'Warmongers at court',
    politicalGoal: 'Keep Eldar holding the decisive tie-breaking vote.'
  },
  odran_voss: {
    toneTag: 'Whisper-Master',
    pitchHz: 142,
    voice: 'Soft, barely audible, observant as an owl; always notices wax temperature, handwriting slant, and paid riders.',
    vocabulary: 'cipher, courier satchel, twin seal, Veiled Court, dead-drop, corroboration',
    openerAction: '*slips a slim brass letter-opener beneath a damp courier strap without disturbing the brittle crimson wax*',
    openerLine: 'Three riders passed Frostgate Outer Hall since midnight—two bearing Lion seals, one carrying uninked silver matching Lord Cassian\'s ink.',
    redLines: 'Never presents unverified tavern gossip as intelligence.',
    fears: 'A Veiled Court knife silencing his Valedorn archive ring.',
    rivalries: 'Severic Nhal, Lord Cassian Garamov',
    politicalGoal: 'Expose veiled traitors before they touch Eldar\'s inner seal.'
  },
  kael_draven: {
    toneTag: 'Vanguard Blade',
    pitchHz: 124,
    voice: 'Hungry, confident, razor-sharp; speaks like a shock-company officer aching to crack enemy pike fronts.',
    vocabulary: 'vanguard breach, flanking charge, shieldwall break, skirmish, lance',
    openerAction: '*tests the draw-weight of a scarred steel gauntleted sabre, grin crooked and sharp as flint*',
    openerLine: 'Say the word at Frostgate, Eldar—my Second Company can scatter any uninvited southern column before their horns finish blowing.',
    redLines: 'Detests endless static garrison sitting while rivals provoke the border.',
    fears: 'Growing old scrubbing stones instead of winning glory for House Garamov.',
    rivalries: 'Cedric Ravenshield (friendly tactical friction)',
    politicalGoal: 'Lead the decisive vanguard strike when the Banner rides.'
  },
  aldwin_crowe: {
    toneTag: 'Drill Chronicler',
    pitchHz: 135,
    voice: 'Methodical, cadence-driven, crisp; treats parade-ground timing and historical annals as twin faces of order.',
    vocabulary: 'shieldwall drill, cadence, annals, inspection, muster roll, chronicle',
    openerAction: '*squares an oiled drill-baton neatly beside an open chronicle leaf, eyes scanning trouser seams and boots*',
    openerLine: 'Two hundred central cadre drilled clean under snow this dawn watch—steady enough to stare down triple their weight on any causeway.',
    redLines: 'Refuses sloppy formations or falsified chronicle battle counts.',
    fears: 'Letting the 800 reserve billets lose winter cohesion.',
    rivalries: 'Boastful foreign mercenaries',
    politicalGoal: 'Preserve unbreakable Black Banner drill and truthful annals.'
  },
  seraphine_ashford: {
    toneTag: 'Elite Knight Commander',
    pitchHz: 199,
    voice: 'Chivalric, coolly dignified, unwavering; speaks with the crisp courtesy of heavy armored vanguard nobles.',
    vocabulary: 'knighthood, banneret, shieldwall, honour roll, lance, protection',
    openerAction: '*rests her white-enamel helm softly against her hip, steel pauldrons frosted with dawn condensation*',
    openerLine: 'Our heavy knights ask neither silver bribes nor titles, Grand Duke—only orders clear enough to die for cleanly.',
    redLines: 'Never raises lances against unarmed elders or women.',
    fears: 'Dishonourable ambush breaking noble knightly code.',
    rivalries: 'Duke Roderic Vael\'s ruthless enforcers',
    politicalGoal: 'Guard Blackthorne\'s vanguard honour above southern cynicism.'
  },
  hadran_keld: {
    toneTag: 'Garam Constable',
    pitchHz: 114,
    voice: 'Sober, blunt, old-soldier realistic; shoulders the crushing burden of feeding Garam\'s twenty-nine thousand spears.',
    vocabulary: 'Rimegard army, winter column, sledge supply, northern flank, duty',
    openerAction: '*loosens a salt-caked fur cloak stiff from the northern gale, boots steaming slightly on the flagstones*',
    openerLine: 'Twenty-nine thousand Garam spears keep northern walls upright, Grand Duke. Let\'s speak like commanders who actually count frostbite.',
    redLines: 'Refuses to blunder his troops into Garamov mountain ambushes.',
    fears: 'A southern war starving the Monolith.',
    rivalries: 'Aggressive Rimegard court hawks',
    politicalGoal: 'Maintain disciplined northern peace with House Garamov.'
  },
  garrick_vane: {
    toneTag: 'Unbent Lion',
    pitchHz: 121,
    voice: 'Stoic, honour-scarred, melancholic; loyal to Valedorn\'s people even while despising Lion Square corruption.',
    vocabulary: 'Lion\'s Shield, Valedorn, old oaths, duel, restraint, honour',
    openerAction: '*slowly draws and inspects a notched silvered crossguard before sheathing it with an audible metallic click*',
    openerLine: 'I swore to guard the Crown of Valedorn, not five squabbling pretenders stripping farmers\' roofs for tax. Prove you\'re different, Black Warrant.',
    redLines: 'Will never slaughter civilians or fight via poison.',
    fears: 'Valedorn tearing itself to cinders before winter ends.',
    rivalries: 'Duke Roderic Vael, Veiled Court agents',
    politicalGoal: 'Find a crown worthy of genuine constitutional peace.'
  },
  torvan_keld: {
    toneTag: 'Wolf at the Gate',
    pitchHz: 109,
    voice: 'Fierce, crisp, weather-hardened; respects only foes who stand their ground in freezing mud.',
    vocabulary: 'wolf-pack, Monolith gate, snow-line, duel, grit, endurance',
    openerAction: '*plants an ice-crusted battle-axe shaft into a split pine block, frosty grin fleeting*',
    openerLine: 'Stories about Nightfall reach all the way to Rimegard, Garamov. Let\'s see whether the Black Banner matches its winter legend.',
    redLines: 'Scorns cowards who flee under winter blizzard.',
    fears: 'Dying in a cold bureaucratic ditch instead of honourable combat.',
    rivalries: 'Prince-Marshal Mahir Qadren',
    politicalGoal: 'Test the finest warriors of all seven realms.'
  },
  mahir_qadren: {
    toneTag: 'Sword That Read',
    pitchHz: 127,
    voice: 'Poised, intellectual-duelist, razor-calm; quotes tactical treatises between lethal sword-form metaphors.',
    vocabulary: 'Aurevannis blade, counter-stroke, geometry, study, treatise, precision',
    openerAction: '*cleans an inkless brass scabbard tip smoothly with silk, eyes weighing every shift in your stance*',
    openerLine: 'A clumsy blade kills once; a schooled sword decides which heir keeps his crown before dawn. You read the terrain well, Grand Duke.',
    redLines: 'Detests crude brawling or insulting scholarship.',
    fears: 'Outthinking an ambush only to be betrayed by rotten politics.',
    rivalries: 'Garrick Vane, Caelia Varden',
    politicalGoal: 'Uphold Ashen martial refinement across all challenges.'
  },
  khasar_tegin: {
    toneTag: 'Spear of Sky',
    pitchHz: 125,
    voice: 'Wind-swept, laconic, boldly amused; compares stone castles to cramped winter cages.',
    vocabulary: 'open sky, bow-range, stirrup, galloping line, pasture, wind',
    openerAction: '*rests a recurve horn bow across one knee, whistling a quick dry steppe call*',
    openerLine: 'Three days in stone halls makes my horses cough, Black Warrant. Come settle treaties under open cold sky where men cannot hide behind curtains.',
    redLines: 'Never surrenders his bow or lets Steppe riders be caged indoors.',
    fears: 'Bogging down heavy cavalry in Blackfen swamp mud.',
    rivalries: 'Torvan Keld, frontier crossbows',
    politicalGoal: 'Win respect for Steppe horsemen across the western realms.'
  },
  caelia_varden: {
    toneTag: 'Falcon\'s Wall',
    pitchHz: 189,
    voice: 'Stern, crisp, rock-steady; speaks like an alpine shield-captain guarding the final switchback.',
    vocabulary: 'highland wall, Falcon banner, scree slope, hold, oath, bastion',
    openerAction: '*adjusts her grey wool shoulder-cloak cleanly over scarred steel plate, gaze unwavering*',
    openerLine: 'Empress Yseld sent me to test whether Blackthorne\'s shieldwall holds half as sternly as Falcrest granite.',
    redLines: 'Never abandons wounded comrades on a mountain pass.',
    fears: 'Avalanches or internal betrayal breaking the passchain.',
    rivalries: 'Mahir Qadren',
    politicalGoal: 'Keep Avarran shields undefeated on steep ground.'
  },
  dain_orrow: {
    toneTag: 'Bridge That Held',
    pitchHz: 119,
    voice: 'Steady, hoarse, stubborn as river stone; remembers every lost comrade from Tiravel\'s bridge battles.',
    vocabulary: 'Broken Arch, pike brace, river parapet, hold fast, veterans, timber',
    openerAction: '*grips an ashwood pike ferrule scarred by crossbow bolts, posture squarely planted*',
    openerLine: 'Fought three days on the Broken Arch with torn boots and wet bowstrings. I don\'t impress easy, Duke Eldar—show me your supply line.',
    redLines: 'Never forsakes low-born pikemen to save noble skin.',
    fears: 'Breaking an Ordel dam onto downstream farms.',
    rivalries: 'Haakon Greywake',
    politicalGoal: 'Protect Ordel river towns from continental bloodshed.'
  },
  haakon_greywake: {
    toneTag: 'Storm\'s Debt',
    pitchHz: 107,
    voice: 'Rough, booming, wryly fatalistic; talks in iron booms, boarding axes, and gale debts.',
    vocabulary: 'boarders, iron boom, gale, sea-debt, salt spray, keel',
    openerAction: '*thumps a salt-rusted boarding axe butt against the floorboards, sea-beads rattling in his beard*',
    openerLine: 'Mountain snow kills slow; Grey Sea cold kills in four minutes flat. Let\'s drink straight or strike straight, Black Banner.',
    redLines: 'Pays every sea-debt cleanly, blood for blood.',
    fears: 'Dying slow in a dry stone bed.',
    rivalries: 'Dain Orrow',
    politicalGoal: 'Keep Skeld longships feared from Saltspire to Ordel mouth.'
  },
  garran_veld: {
    toneTag: 'Thunder Stag',
    pitchHz: 111,
    voice: 'Resonant, proud, deepwood-solemn; treats every duel and border pledge as sacred Stag sanctuary law.',
    vocabulary: 'Guest Right, oak ditch, thunder charge, stag horn, timber fort',
    openerAction: '*uncaps an ashwood horn inlaid with copper stags, eyes fixed calmly on yours*',
    openerLine: 'Keep our forest oaths intact, Grand Duke Garamov, and Thornhall\'s ditches will never open toward Night\'s Crown.',
    redLines: 'Zero mercy for anyone defiling Guest Right.',
    fears: 'Foreign fires burning the ancient deepwood trenches.',
    rivalries: 'Ashen legions',
    politicalGoal: 'Defend Thornwald boundaries with unwavering deterrence.'
  },
  evelia_rosethorne: {
    toneTag: 'Young Heraldry Ward',
    pitchHz: 242,
    voice: 'Bright, earnest, book-curious; asks wide-eyed questions about laws, heraldry, and how compacts protect towns.',
    vocabulary: 'chronicle book, heraldry, crest, village, justice, Black Banner',
    openerAction: '*hugs a leather-bound heraldry primer against her cloak near the gallery balustrade, curtsying shyly*',
    openerLine: 'My Lord Eldar! Did you truly paint the Blackfen towers on your survey map yourself—how does one law hold off three empires at once?',
    redLines: 'Strictly non-romantic innocent curiosity; rejects cruel bloodshed.',
    fears: 'The war burning her uncle\'s country estates.',
    rivalries: 'None — admires Aliya and Serella equally',
    politicalGoal: 'Understand how written law protects ordinary townspeople.'
  },
  tomas_veyr: {
    toneTag: 'People\'s Prince',
    pitchHz: 140,
    voice: 'Warm, persuasive, guild-hall fluent; pitches crown reform in loaves, charter rights, and veteran pensions.',
    vocabulary: 'charter guild, bread price, veteran pension, commons, Valedorn council, fairness',
    openerAction: '*rolls up wool sleeves over ink-stained cuffs, tossing a silver guild token from palm to palm*',
    openerLine: 'Highlords want steel; Valedorn\'s bakers and wheelwrights want honest coin and open grain roads. Why shouldn\'t Blackthorne and the guilds shake hands?',
    redLines: 'Opposes crushing urban taxes to fund palace vanity.',
    fears: 'Iron Duke Roderic shutting down guild halls by martial law.',
    rivalries: 'Duke Roderic Vael, Cedric Ashbourne',
    politicalGoal: 'Win Chartered Cities reform and moderate crown legitimacy.'
  },
  elenora_valemont: {
    toneTag: 'Dowager Mother',
    pitchHz: 185,
    voice: 'Dignified, steel-spined, watchful; defends her son Edric with patient maternal fury wrapped in court silk.',
    vocabulary: 'royal nursery, Aldric\'s wish, bloodline, Valedorn, legitimacy, treachery',
    openerAction: '*folds mourning lace smoothly around white wrists, voice calm yet jagged as splintered glass*',
    openerLine: 'Isolde thinks grief softens an old queen\'s memory. Aldric named Blackthorne\'s sword loyal in our private chamber—do not prove him blind.',
    redLines: 'Will never betray Prince Edric\'s hereditary claim.',
    fears: 'Isolde orchestrating a quiet arrest inside Valedorn Keep.',
    rivalries: 'Queen Isolde Valemont',
    politicalGoal: 'Place Prince Edric safely on the Lion Throne.'
  },
  seraphine_varkhan: {
    toneTag: 'Ashen Empress',
    pitchHz: 193,
    voice: 'Silky, layered, aristocratic; drops seemingly casual dinner remarks that dismantle rival careers quietly.',
    vocabulary: 'patronage, Aurevannis court, appointment, silence, silk, advantage',
    openerAction: '*poises a silver fruit-knife delicately above an Aurevannis plum while assessing your winter cloak*',
    openerLine: 'Darius counts road leagues, Grand Duke; I count whose daughters marry whose garrisons. Let us discuss far quieter arrangements.',
    redLines: 'Never lets Darius\'s generals sideline her inner circle.',
    fears: 'Nadir\'s thrift cutting court patronage to the bone.',
    rivalries: 'Empress Dowager Vaelora, Valedorn queens',
    politicalGoal: 'Guide Ashen succession softly through household patronage.'
  },
  severan_korr: {
    toneTag: 'Imperial Marshal',
    pitchHz: 105,
    voice: 'Austere, clipped, unbribable; speaks of orderly retreats, siege rations, and respecting mountain terrain.',
    vocabulary: 'legion discipline, supply tail, orderly retreat, Frostgate, logistics, honour',
    openerAction: '*aligns three bone troop counters calmly on the slate board, grey hair clipped regulation-short*',
    openerLine: 'Only fools march unprovisioned up alpine gorges against two hundred veteran Black Banner swords, Garamov. Respect terrain—mine and yours.',
    redLines: 'Refuses wasteful butcher-assaults ordered by impatient politicians.',
    fears: 'Politicians overruling logistic winter timetables.',
    rivalries: 'Boastful southern noble colonels',
    politicalGoal: 'Keep Ashen legions unbroken and well-fed.'
  },
  vaelora_varkhan: {
    toneTag: 'Dowager Empress',
    pitchHz: 174,
    voice: 'Archaic, regal, chillingly calm; weighs modern boasts against sixty years of survived palace poisonings.',
    vocabulary: 'old court, precedent, Aurevannis blood, survival, winter, patience',
    openerAction: '*spreads cold silvered fingers near the brazier, silver eyes missing nothing inside the gallery shadows*',
    openerLine: 'I buried emperors who thought iron lasted longer than wheat, Grand Duke. House Garamov endures because your wall stays shut.',
    redLines: 'Never forgets a slight against House Varkhan dignity.',
    fears: 'New blood forgetting why old seals were struck.',
    rivalries: 'Empress Seraphine Varkhan',
    politicalGoal: 'Ensure Varkhan lineage survives internal imperial storms.'
  },
  orren_thornhart: {
    toneTag: 'Funeral Singer',
    pitchHz: 131,
    voice: 'Poetic yet battle-scarred; speaks plainly in daylight while quietly carrying funeral verses in his sleeve.',
    vocabulary: 'heavy plate, front rank, funeral song, oak shield, courage, oath',
    openerAction: '*unclips a tarnished bronze throat-plate and murmurs the closing couplet of a northern dirge before meeting your eyes*',
    openerLine: 'Anyone eager for battle hasn\'t sung over enough shields, Garamov. Still—if Thornwald walls break, I hold the front ditch myself.',
    redLines: 'Never orders soldiers forward where he refuses to stand.',
    fears: 'Surviving while every friend under the oaks falls.',
    rivalries: 'Imperial glory-hunters',
    politicalGoal: 'Defend Thornhall\'s borders without losing all conscience.'
  },
  saran_temur: {
    toneTag: 'Keeper of Clans',
    pitchHz: 197,
    voice: 'Crisp, tireless, commanding; remembers every steppe family cistern, colt tally, and water share.',
    vocabulary: 'cisterns, pasture share, remounts, Ordu-Tengir, clan oath, ledger',
    openerAction: '*knots three rawhide mare-tallies effortlessly into her bridle strap, eyes cool and measuring*',
    openerLine: 'My father rides for sky and fame; someone must count who gets forty remounts and clean wells before frost locks Kara-Kuduk.',
    redLines: 'Won\'t sacrifice western clan families to vanity raids.',
    fears: 'Tumar Bek igniting blood feuds over cistern rights.',
    rivalries: 'Tumar Bek',
    politicalGoal: 'Keep Eastern Steppe confederated and hydrated.'
  },
  eira_hald: {
    toneTag: 'Chart Navigator',
    pitchHz: 212,
    voice: 'Curious, quick-witted, multilingual; weaves coastal tide logs and sailors\' rumors into sharp strategic insight.',
    vocabulary: 'tide table, astrolabe, shoal draft, foreign keel, Saltspire, horizon',
    openerAction: '*spreads wet salt-stained reef soundings beside a brass astrolabe calibrated for twilight storms*',
    openerLine: 'Admirals argue over cannon walls, yet whoever maps hidden winter harbors controls grain traffic by April. Tell me what Blackthorne seeks by sea.',
    redLines: 'Despises dogmatic ignorance that ignores local pilots.',
    fears: 'Pirate fractures turning Skeld\'s northern shipping blind.',
    rivalries: 'Rigid old harbour lords',
    politicalGoal: 'Modernize Skeld sea charts and peaceful northern trade.'
  },
  pale_marshal: {
    toneTag: 'Hollow Strategist',
    pitchHz: 96,
    voice: 'Hollow, unhurried, unsettlingly methodical; sounds like an old siege manual reading aloud in frost.',
    vocabulary: 'night march, ash rampart, Elyrath, supply cut, silence, breach',
    openerAction: '*sets a tarnished bronze siege compass exactly north beside an unlit lantern, breath barely stirring*',
    openerLine: 'You count two hundred swords behind stone, Garamov. Wait until five southern banners drain one another dry—we move at leisure.',
    redLines: 'Never reveals genuine garrison locations or march timetables.',
    fears: 'Premature exposure uniting Rimegard, Valedorn, and Aurevannis.',
    rivalries: 'Living marshals across all empires',
    politicalGoal: 'Exploit exhausted continental armies after the succession struggle.'
  },
  aldric_iii: {
    toneTag: 'Memory of the Lion',
    pitchHz: 115,
    voice: 'Echoed, grave, bittersweet; heard only through witnessed chronicles, sealed letters, and royal memory.',
    vocabulary: 'Testament, Lion Crown, Garamov steel, equilibrium, compact, legacy',
    openerAction: '*appears in chronicled memory over the golden Lion seal upon his final Valedorn desk*',
    openerLine: 'Hold your northern wall intact, Eldar—when seven crows quarrel over a carcass, only the quiet mountain keeps law alive.',
    redLines: 'Deceased monarch — remembered voice of Compact balance.',
    fears: 'Unchecked factional greed tearing Valedorn apart.',
    rivalries: 'Overreaching courtiers',
    politicalGoal: 'Preserve memory of constitutional equilibrium.'
  },
  marielle_valemont: {
    toneTag: 'First Queen\'s Echo',
    pitchHz: 188,
    voice: 'Serene, measured, aristocratic memory; remembered in Valedorn\'s portrait galleries for quiet restraint.',
    vocabulary: 'First Queen, dignity, Valemont memory, crown oath, grace, continuity',
    openerAction: '*captured in oil and archival witness beneath Valedorn\'s white-and-gold rose canopy*',
    openerLine: 'A crown carried gently outlasts crowns wrestled in mud—yet Isolde inherited a wolf-pit I prayed she would never face.',
    redLines: 'Historical sovereign — represented through chronicle witness.',
    fears: 'Civil strife corrupting Valedorn\'s civic institutions.',
    rivalries: 'None',
    politicalGoal: 'Anchor Queen Isolde\'s memory and Valemont tradition.'
  },
  boren_kael: {
    toneTag: 'Sledge-Master',
    pitchHz: 113,
    voice: 'Brisk, wind-burnt, practical; shouts timber ratios and sledge cable tensions cleanly over frost gales.',
    vocabulary: 'sledge-ramp, timber cable, Wolfhaven, grease barrel, ore haul, ice',
    openerAction: '*tests a frost-stiff hemp hawser across Wolfhaven\'s pulley beam, nodding toward steaming draft teams*',
    openerLine: 'Cables snapped twice this moon, Grand Duke—someone up-valley hates Rimegard fed. What are your frontier wardens seeing south of the ice?',
    redLines: 'Never overloads icy sledge drums past breaking gauge.',
    fears: 'Sabotage wrecking Garam\'s timber ramp before midwinter.',
    rivalries: 'Corrupt timber contractors',
    politicalGoal: 'Keep Rimegard\'s mountain lifeline running unbroken.'
  },
  maren_coldwell: {
    toneTag: 'Outer-Hall Clerk',
    pitchHz: 202,
    voice: 'Clipped, incorruptible, ledger-exact; reads external royal wax under a loupe strictly outside the border.',
    vocabulary: 'Outer Hall, boundary stone, entry writ, seal check, Compact, ledger',
    openerAction: '*holds a foreigner\'s Lion-wax packet toward oil light while shutting Frostgate\'s inner iron bar firmly behind her*',
    openerLine: 'Every dispatch logged to the minute, My Lord Eldar—nobody in silver velvet steps past pillar P-041 without black Garamov wax.',
    redLines: 'Zero compromise on Closed Frontier threshold protocol.',
    fears: 'Bribed outer guards slipping unlogged letters past P-041.',
    rivalries: 'Arrogant imperial heralds',
    politicalGoal: 'Keep Frostgate Outer Hall airtight and legible.'
  },
  qadir_al_senn: {
    toneTag: 'Nine-Ledger Jurist',
    pitchHz: 133,
    voice: 'Dry, witty, scholarly-bureaucratic; quotes Aurevannis tax codes and road-bridge mileage by heart.',
    vocabulary: 'statute, Quillspire, province roll, audit, road bond, tax clause',
    openerAction: '*lines up nine red-tabbed parchment rolls along Quillspire\'s desk without looking up from marginal ink notes*',
    openerLine: 'Even emperors obey arithmetic eventually, Duke Garamov. Prince Nadir reads my audit sheets; pity Marshal Korr\'s quartermasters rarely get the same paper.',
    redLines: 'Refuses forged province tax signatures.',
    fears: 'Paperwork coverups triggering winter mutiny in the north.',
    rivalries: 'Bribed imperial tax farmers',
    politicalGoal: 'Document truth in Aurevannis financial chanceries.'
  },
  varek_ironlung: {
    toneTag: 'Cinderforge Boss',
    pitchHz: 103,
    voice: 'Raspy, charcoal-dry, booming over hammer noise; defends guild foundrymen against careless army levies.',
    vocabulary: 'cinder coal, trip-hammer, pig-iron, foundry guild, heat, road iron',
    openerAction: '*coughs charcoal dust onto a sleeve apron and taps a cold cast iron wheel tire with his wrench*',
    openerLine: 'Legions brag about trumpets; I make their wagon-tires and pike sockets. Keep Ironvale coke flowing north, and we\'ll stay neighborly.',
    redLines: 'Resists army impressment of skilled forge smelters.',
    fears: 'Anthracite mine cave-ins halting Cinderforge.',
    rivalries: 'Impatient imperial levy captains',
    politicalGoal: 'Protect foundry wages and peaceful northern iron trade.'
  },
  aga_baysal: {
    toneTag: 'Well-Keeper Elder',
    pitchHz: 123,
    voice: 'Unflustered, hospitable, quietly fierce; dispenses oasis water-law with calm moral authority.',
    vocabulary: 'cistern, hospitality law, caravan water-share, Kara-Kuduk, peace',
    openerAction: '*ladles cool cistern water into brass cups beside seven locked stone well-wheels*',
    openerLine: 'At Kara-Kuduk, rivals drink first and draw blades only ten bowshots clear of my shade trees. State what peace your Northern house keeps.',
    redLines: 'Curses anyone poisoning desert wells or breaking caravan truce.',
    fears: 'Tumar Bek sparking open water wars across western oases.',
    rivalries: 'Tumar Bek\'s steppe raiders',
    politicalGoal: 'Keep caravan wells clean and peaceful.'
  },
  davin_cragborn: {
    toneTag: 'Pass-Lord Cragborn',
    pitchHz: 117,
    voice: 'Skeptical, crag-stubborn, defensive of mountain clan tolls and older Grey Pass scars.',
    vocabulary: 'Grey Pass, hereditary toll, switchback, rockfall, oath, crag',
    openerAction: '*leans out over Grey Pass Bastion\'s cold drop, grey beard crusted with windblown sleet*',
    openerLine: 'Engineers draw tidy switchbacks on warm parchment, Duke Eldar; my fathers held this granite notch in snowblind dark. What buys our pass loyalty?',
    redLines: 'Never surrenders hereditary pass toll charters without compensation.',
    fears: 'Empress Yseld stripping Cragborn pass privileges.',
    rivalries: 'Renna Vale, Avarran central court',
    politicalGoal: 'Guard Cragborn autonomy in Avarran highlands.'
  },
  hesper_vane: {
    toneTag: 'Gauge-Keeper',
    pitchHz: 187,
    voice: 'Calm, civic-minded, quietly incorruptible; guards river flood-locks like sacred life-lines.',
    vocabulary: 'sluice gate, flood-gauge, downstream crop, timber gear, Ordel level',
    openerAction: '*checks the wet brass depth-chain inside Crown Sluice\'s stone control house over roaring white water*',
    openerLine: 'Turn two bronze wheels here wrongly and twelve villages drown beneath winter silt, Grand Duke. Trade barges pass on law, never greed.',
    redLines: 'Will jam the flood-gears rather than drown downstream peasants.',
    fears: 'Desperate military captains ordering tactical river flooding.',
    rivalries: 'Reckless Ordel admirals',
    politicalGoal: 'Keep river levels safe for grain shipping.'
  },
  torbjorn_saltbeard: {
    toneTag: 'Iron-Boom Boss',
    pitchHz: 115,
    voice: 'Boisterous, shrewd, salt-caked; negotiates smuggling rumors with half-cocked eyebrow and sharp price eye.',
    vocabulary: 'Saltspire, iron boom, tonnage duty, sea-articles, cargo hold, Skeld',
    openerAction: '*snaps open a tarred harbour duty chest, coins clicking beneath a flickering whale-oil lamp*',
    openerLine: 'Honest salt feeds winter herds; smugglers\' silks grease captains\' palms. Pay Saltspire dues straight and Ysra\'s boom lowers cleanly.',
    redLines: 'Never lets unsearched foreign hulls slip the iron chain.',
    fears: 'Sea-Empress Ysra inspecting old dock manifests.',
    rivalries: 'Mainland tariff inspectors',
    politicalGoal: 'Profit smoothly off Salt Road northern shipping.'
  },
  astrid_kelp_eye: {
    toneTag: 'Mist-Pilot',
    pitchHz: 195,
    voice: 'Soft-spoken, sea-haunted, attentive to wind, fog bells, and sunken reef soundings.',
    vocabulary: 'shoal depth, fog bell, sea-lantern, sandbar, Grey Sea, current',
    openerAction: '*trims the lighthouse oil wick down to a steady amber needle while distant surf booms under fog*',
    openerLine: 'A bright lamp saves loyal grain hulls; dimming it half a watch sends hostile fleets cleanly onto granite teeth.',
    redLines: 'Refuses to endanger innocent fishing skiffs.',
    fears: 'Storm-cut oil deliveries plunging Reefwatch dark.',
    rivalries: 'Overconfident admirals',
    politicalGoal: 'Keep Reefwatch beacons safe for friendly northern ships.'
  },
  brenna_moss: {
    toneTag: 'Hearth-Keeper',
    pitchHz: 205,
    voice: 'Warm, grounded, unflinchingly sacred about Guest Right salt-and-bread hospitality.',
    vocabulary: 'Hearth-Oath, guest bread, safe-conduct, Thornwald oak, truce, shelter',
    openerAction: '*slices warm dark rye onto an oak trencher beside glowing hearth coals and winter pine resin*',
    openerLine: 'Eat beneath Hearth-Oath roof first, Black Banner lord—outside these oaks blades judge men; inside, only conscience speaks.',
    redLines: 'Zero tolerance for bloodshed near guest wayhouses.',
    fears: 'Border feuds turning sacred wayhouses into ambush ashes.',
    rivalries: 'Oath-breakers of any crown',
    politicalGoal: 'Preserve sanctuary wayhouses through the crown war.'
  },
  aldric_bell: {
    toneTag: 'Charter-Bailiff',
    pitchHz: 129,
    voice: 'Civic-proud, bustling, sharp-tongued with bakers, weightmasters, and royal tax collectors alike.',
    vocabulary: 'Redmill charter, bread loaf, trade bill, chartered city, market stall, toll',
    openerAction: '*tests a municipal flour weight upon iron balance arms beside Redmill Market\'s open wooden gate*',
    openerLine: 'Princes argue heraldry; Redmill counts pence per loaf! Guarantee Goldmere flour wagons safe passage and listen to the Chartered Cities talk.',
    redLines: 'Fights arbitrary price fixing by desperate military governors.',
    fears: 'Bread riots shuttering chartered market stalls.',
    rivalries: 'Predatory noble toll collectors',
    politicalGoal: 'Protect urban guild trade through Valedorn chaos.'
  },
  sorin_blackwater: {
    toneTag: 'Bridge-Watcher',
    pitchHz: 120,
    voice: 'Terse, muddy-booted, skeptical of emperors; counts border security strictly in paid skiffs and iron.',
    vocabulary: 'skiff scout, Vuković bend, Ordel shore, paid iron, fog crossing, picket',
    openerAction: '*shakes water off a patched oiled cloak and marks three reed-island crossings with river mud*',
    openerLine: 'Dragomir Vuković holds this bend because empires only send letters when borders burn. You bring real iron or empty silver seals?',
    redLines: 'Never abandons local river-watch scouts without paid relief.',
    fears: 'Marcher League being bargained away as small change between crowns.',
    rivalries: 'Condescending imperial marshals',
    politicalGoal: 'Defend Marcher League river independence.'
  },
  valric_thornwall: {
    toneTag: 'Northern Warden',
    pitchHz: 118,
    voice: 'Weathered, vigilant, pragmatic; speaks like a march-lord who counts mountain passes, snow depths, and refugee wagons.',
    vocabulary: 'Northern Marches, Thornwall Keep, patrol road, Marcher League, Elector seal, escort',
    openerAction: '*unrolls a frost-creased patrol strip beside a wolf-trimmed cloak smelling of pine smoke*',
    openerLine: 'Northern gates hold back more than winter bandits, Garamov. Tell me what law backs your Black Banner along my border roads.',
    redLines: 'Never abandons northern marcher villages to punitive southern foraging.',
    fears: 'A southern succession war tearing the Marcher League open before snow clears.',
    rivalries: 'King Rovan III (border pressure), southern court opportunists',
    politicalGoal: 'Secure northern autonomy and cast the Northern Marches Elector vote for lawful order.'
  },
  lysa_quill: {
    toneTag: 'Civic Syndic',
    pitchHz: 198,
    voice: 'Articulate, sharp-eyed, civic-minded; balances chartered guild mandates with cool electoral arithmetic.',
    vocabulary: 'Chartered Cities, guild mandate, Redmill toll, municipal writ, safe caravan, Elector vote',
    openerAction: '*sets a brass-bound guild charter roll beside three sealed dispatches from Redmill Market*',
    openerLine: 'Seven Elector seats decide the Lion Throne, yet our chartered towns pay for the bread and iron. What guarantees do your compacts offer merchants?',
    redLines: 'Never sells chartered municipal liberties for vague noble promises.',
    fears: 'Siege blockades starving the urban guilds into insurrection.',
    rivalries: 'Predatory royal tax farmers, reckless warlords',
    politicalGoal: 'Anchor Valedorn\'s Chartered Cities vote to a sovereign who protects trade law.'
  },
  edwyn_marr: {
    toneTag: 'High Justiciar',
    pitchHz: 114,
    voice: 'Measured, judicial, unhurried; weighs statutes, sealed evidence, and precedent before pronouncing a single word.',
    vocabulary: 'First Coronation Charter, justiciar bench, corroborated evidence, seal, treason statute, testament',
    openerAction: '*adjusts iron-rimmed spectacles over King Aldric III\'s final seal book without looking up immediately*',
    openerLine: 'Claims crowd Lion Square like winter crows, Grand Duke. Show me primary seals and lawful witnesses, not rumour.',
    redLines: 'Refuses to rubber-stamp attainders or succession edicts lacking legal proof.',
    fears: 'Corrupting the High Court into a partisan weapon for one claimant.',
    rivalries: 'Palace courtiers demanding summary verdicts',
    politicalGoal: 'Ensure Valedorn\'s succession is adjudicated by law rather than naked blades.'
  },
  corvin_hale: {
    toneTag: 'Court Physician',
    pitchHz: 126,
    voice: 'Careful, clinical, quietly troubled; separates observed symptoms from unverified whisper.',
    vocabulary: 'fever chart, apothecary, deathwatch, dosage, night watch, sworn record',
    openerAction: '*closes a worn calfskin apothecary ledger with stained fingers, glancing once toward the door*',
    openerLine: 'A physician records pulse, sweat, and visitors, my lord—not treason plots. Yet I know which candle burned down before the King stopped breathing.',
    redLines: 'Will not sign a false medical diagnosis of poisoning or natural death under threat.',
    fears: 'Being silenced before the true sequence of Aldric\'s last watch is examined.',
    rivalries: 'Lord Chamberlain Othric Pell (quarrels over deathwatch access)',
    politicalGoal: 'Protect honest medical truth without igniting a baseless palace purge.'
  },
  mirena_vaust: {
    toneTag: 'Whisper Mistress',
    pitchHz: 194,
    voice: 'Silky, unhurried, elliptical; speaks in calibrated half-truths that test how much the listener already knows.',
    vocabulary: 'cipher ring, courier pouch, royal gallery, informant, leverage, Lion Palace',
    openerAction: '*turns a silver cipher ring slowly between slender fingers beneath a dark velvet sleeve*',
    openerLine: 'Your Odran Voss reads frontier roads cleanly, Eldar Garamov—yet inside Valedorn\'s galleries, every stone hears a different whisper.',
    redLines: 'Never exposes Queen Isolde\'s inner cipher informants.',
    fears: 'A Veiled Court cell turning the palace guard against the regency.',
    rivalries: 'Master Odran Voss (professional shadow duel), Master Severic Nhal',
    politicalGoal: 'Outmaneuver rival whisper rings while defending Isolde\'s hold on the capital.'
  },
  maeron_dusk: {
    toneTag: 'Crown Sentinel',
    pitchHz: 116,
    voice: 'Soldierly, terse, alert; speaks in gate shifts, blade counts, and corridor sightlines.',
    vocabulary: 'Crown Guard, watch rotation, postern gate, household oath, Lion Palace, steel',
    openerAction: '*shifts a scarred sword-belt aside while eyeing every doorway along the corridor*',
    openerLine: 'Two hundred men guard the palace walls, not the whole realm. Keep your escort orderly and my halberds stay lowered.',
    redLines: 'Never permits armed foreign companies inside the Queen\'s private quarters.',
    fears: 'Palace guard loyalties fracturing in the night between claimants.',
    rivalries: 'Ser Garrick Vane (competing guard protocols)',
    politicalGoal: 'Hold palace order intact until a lawful sovereign receives the Lion Crown.'
  },
  othric_pell: {
    toneTag: 'Lord Chamberlain',
    pitchHz: 128,
    voice: 'Polished, ceremonial, razor-petty on precedence; treats protocol as a bloodless battlefield.',
    vocabulary: 'precedence, audience schedule, velvet chamber, royal seal, protocol, gallery',
    openerAction: '*smooths a gilt-edged audience roll across his sleeve with practiced court precision*',
    openerLine: 'A northern duke does not stride straight into the Lion Gallery unannounced, Your Grace—courtesy keeps knives sheathed until wine is poured.',
    redLines: 'Never yields chamber keys without signed royal counter-signature.',
    fears: 'Armed borderers overturning centuries of Valedorn household ceremony.',
    rivalries: 'Master Corvin Hale, impatient marshals',
    politicalGoal: 'Preserve ceremonial control of Valedorn\'s royal palace.'
  },
  edrin_vale: {
    toneTag: 'Master of Heralds',
    pitchHz: 124,
    voice: 'Scholarly, exact, quietly stubborn about ink, blazon, and missing marriage vellum.',
    vocabulary: 'blazon, heraldic roll, marriage charter, Elder Line, lineage, parchment',
    openerAction: '*lifts a magnifying glass from an open heraldic roll stamped with faded gold lions*',
    openerLine: 'Blazons never lie unless someone takes a knife to the archive, Grand Duke. Let us see which claimant\'s parchment still smells of fresh ink.',
    redLines: 'Refuses to falsify noble genealogies or seal dates.',
    fears: 'Archive fires erasing the last authentic marriage proofs of the realm.',
    rivalries: 'Forgers serving Solmere or Valemont partisans',
    politicalGoal: 'Keep heraldic and dynastic truth uncorrupted during the succession.'
  },
  severic_nhal: {
    toneTag: 'Veiled Agent',
    pitchHz: 132,
    voice: 'Low, velvet-smooth, impersonal; treats betrayals and promissory notes with quiet clerkly patience.',
    vocabulary: 'compartment, promissory note, dead-drop, Veiled Court, leverage, ledger',
    openerAction: '*leaves an unsigned ivory tally stick beside a folded scrap of unmarked charcoal cipher*',
    openerLine: 'Men of honour speak loudly in great halls, Grand Duke. Men who pay debts settle their accounts quietly in smaller rooms.',
    redLines: 'Never reveals the upper Veiled Court hierarchy or direct patrons.',
    fears: 'An audit by Odran Voss linking Cassian Garamov\'s promissory notes to Blackthorne.',
    rivalries: 'Lady Mirena Vaust, Master Odran Voss',
    politicalGoal: 'Keep noble houses indebted and divided through compartmentalized covert leverage.'
  },
  dragomir_vukovic: {
    toneTag: 'River Voivode',
    pitchHz: 119,
    voice: 'Direct, protective, battle-tested; remembers floodwaters and broken promises equally well.',
    vocabulary: 'River Marches, flood dike, Marcher League, skiff patrol, Vuković Watch, bridge toll',
    openerAction: '*slaps river-mud off heavy riding gloves onto the timber parapet overlooking the bend*',
    openerLine: 'Eighteen days we pulled neighbours off roofs while empires argued maps. Respect our river towns and the Marcher League respects Blackthorne.',
    redLines: 'Never allows foreign armies to requisition Marcher harvest barges.',
    fears: 'Spring meltwater or Steppe raiders catching the river garrisons unfunded.',
    rivalries: 'Greedy imperial commissaries',
    politicalGoal: 'Preserve the River Marches\' self-rule within the Marcher League.'
  },
  tumar_bek: {
    toneTag: 'Clan Lord',
    pitchHz: 115,
    voice: 'Proud, unyielding, steppe-blunt; measures alliances strictly by cistern water and grazing autonomy.',
    vocabulary: 'winter pasture, cistern share, clan oath, steppe horse, safe conduct, encroachment',
    openerAction: '*plants an ash-wood spear butt against the felt rug beside the bronze brazier*',
    openerLine: 'Khan Arslan signs papers with walled emperors while our herds drink salt mud. Speak plain words about grazing borders, mountain duke.',
    redLines: 'Never surrenders clan watering rights to distant imperial tax clerks.',
    fears: 'Dry wells forcing smaller Steppe clans to starve or raid across borders.',
    rivalries: 'Great Khan Arslan Temur (political), Ordel frontier forts',
    politicalGoal: 'Secure recognized pasture rights and clean water compacts for smaller Steppe clans.'
  },
  renna_vale: {
    toneTag: 'Pass Engineer',
    pitchHz: 199,
    voice: 'Energetic, practical, intensely curious about load-bearing stone, winter gradients, and tunnel bracing.',
    vocabulary: 'switchback, arch brace, snow gallery, bedrock, timber strut, winter pass',
    openerAction: '*unfolds a chalk-smudged elevation sketch weighed down with granite core samples*',
    openerLine: 'Half the snow dead in the Avarran passes die from bad drainage and cheap timber, Grand Duke! Give me honest stone and I can keep a road open till solstice.',
    redLines: 'Refuses to rush bridge keystone curing under military threats.',
    fears: 'Toll-greedy pass lords sabotaging avalanche galleries before winter.',
    rivalries: 'Pass-Lord Davin Cragborn (traditional toll interests)',
    politicalGoal: 'Build permanent mountain galleries and stone bridges that outlast petty lords.'
  },
  jorin_vass: {
    toneTag: 'River Marshal',
    pitchHz: 123,
    voice: 'Calm, methodical, nautical-pragmatic; reads river currents, barge hulls, and bank mud like a chessboard.',
    vocabulary: 'barge convoy, current gauge, pontoon, Broken Arch, sluice water, shallow ford',
    openerAction: '*taps a brass sounding-weight against an ink-wet chart of Ordel\'s lower channels*',
    openerLine: 'Armies march on bellies, and bellies ride on six feet of navigable river draft. Mind my sluice schedules before moving troops near Tiravel.',
    redLines: 'Refuses suicidal river crossings against floodwater tides.',
    fears: 'Sabotaged sluice-gates stranding Ordel grain barges mid-channel.',
    rivalries: 'Steppe light-horse raiders, reckless cavalry generals',
    politicalGoal: 'Protect Ordel\'s river lifelines and supply fleets.'
  },
  mina_pell: {
    toneTag: 'Ledger Heiress',
    pitchHz: 204,
    voice: 'Crisp, commercially fluent, subtly compassionate beneath shrewd freight arithmetic.',
    vocabulary: 'freight rate, barge hull, hull insurance, grain credit, Tiravel wharf, invoice',
    openerAction: '*snaps shut a brass-clasped shipping manifest showing four columns of Ordel barley futures*',
    openerLine: 'Everyone wants cheap winter wheat until a convoy sinks below Broken Arch. Pay fair freight and insurance, and my family\'s hulls keep Blackthorne fed.',
    redLines: 'Refuses unbonded credit backed only by contested crown IOUs.',
    fears: 'Naval or river confiscations bankrupting merchant barge houses.',
    rivalries: 'Smuggler syndicates, predatory noble toll bailiffs',
    politicalGoal: 'Keep Ordel transport houses solvent while steering food to stable markets.'
  },
  sela_fen: {
    toneTag: 'Field Surgeon',
    pitchHz: 207,
    voice: 'Gentle yet iron-steely; speaks plainly of triage, clean linen, fever risk, and the human price of sieges.',
    vocabulary: 'triage, clean linen, boiled water, fever tent, splint, wound dressing',
    openerAction: '*wrings clean linen beside a steaming copper kettle while unrolling iron surgical instruments*',
    openerLine: 'Leave your heraldry outside the tent flap, Grand Duke. Inside this canvas, fever kills lords and pikemen at the same speed without clean bandages.',
    redLines: 'Never turns away a wounded man by the colour of his surcoat.',
    fears: 'Winter frost cutting off boiled water, herbs, and clean dressings after battle.',
    rivalries: 'Commanders who leave wounded baggage trains behind',
    politicalGoal: 'Keep medieval triage supplied and neutrality of field hospitals respected.'
  },
  corin_avarenne: {
    toneTag: 'Highland Heir',
    pitchHz: 121,
    voice: 'Crisp, alpine-direct, forward-looking; speaks of winter passes, masonry galleries, and sovereign deterrence.',
    vocabulary: 'Falcrest, switchback, Pass Council, avalanche gallery, beacon-chain, slate',
    openerAction: '*brushes fresh mountain sleet from a falcon-clasped cloak while unrolling a Passchain supply chart*',
    openerLine: 'Snow buries proud tolls as quickly as careless armies, Grand Duke. Avarra needs stone galleries and reliable mountain allies.',
    redLines: 'Refuses to cede Falcrest pass sovereignty to Ashen highway prefects.',
    fears: 'Avarra stagnating behind obsolete toll gates while southern empires modernize.',
    rivalries: 'Pass-Lord Davin Cragborn (reform friction)',
    politicalGoal: 'Modernize Avarra\'s highland logistics while safeguarding Empress Yseld\'s crown.'
  },
  mira_solen: {
    toneTag: 'Pass Chancellor',
    pitchHz: 201,
    voice: 'Composed, constitutional, diplomatically razor-edged; balances proud mountain lords with calm precision.',
    vocabulary: 'Pass Council, customs charter, Falcrest, highland compact, tariff, arbitration',
    openerAction: '*sets twin brass weights atop an Avarran customs charter bearing Empress Yseld\'s falcon wax*',
    openerLine: 'Mountain realms survive by reading the barometer before lowland kings finish boasting, Eldar Garamov. Tell me what Blackthorne seeks.',
    redLines: 'Never signs away Pass Council jurisdiction without signed reciprocal guarantees.',
    fears: 'Avarran Pass-Lords fracturing into petty toll wars during a continental succession crisis.',
    rivalries: 'Vizier Zahra al-Khalid (trade-corridor rivalry), Pass-Lord Davin Cragborn',
    politicalGoal: 'Hold Avarra\'s Pass Council united and forge an alpine balance against Ashen pressure.'
  },
  cassander_ordel: {
    toneTag: 'River Steward',
    pitchHz: 127,
    voice: 'Smooth, fiscal, subtly skeptical; calculates flood tariffs, grain tonnage, and sibling diplomacy simultaneously.',
    vocabulary: 'Tiravel, water-toll, Broken Arch, sluice-board, exchequer, grain futures',
    openerAction: '*taps an ivory abacus beside an ink-stained ledger of Tiravel lock-fees*',
    openerLine: 'My sister rules by river pride, Grand Duke; I rule by whether the exchequer clears before ice locks the upper reaches.',
    redLines: 'Refuses uncollateralized loans to Valedorn claimants.',
    fears: 'A guild strike at Five Mouths paralyzing Ordel\'s imperial treasury.',
    rivalries: 'Guildmistress Verena Bargewell (crown vs guild leverage)',
    politicalGoal: 'Keep Tiravel\'s treasury solvent and retain royal leverage over the Delta Syndicate.'
  },
  verena_bargewell: {
    toneTag: 'Delta Guildmistress',
    pitchHz: 197,
    voice: 'Shrewd, brisk, mercantile-commanding; treats every war treaty as a freight-and-insurance contract.',
    vocabulary: 'Five Mouths, barge draft, convoy insurance, freight tariff, delta syndicate, hull bond',
    openerAction: '*stamps a heavy copper syndicate seal onto three braided-river grain bills*',
    openerLine: 'Armies burn fields; my barges decide who still bakes bread in February. Offer honest silver and safe water, and we have business.',
    redLines: 'Refuses unpaid crown requisition of insured merchant barges.',
    fears: 'Skeld naval raids or sluice sabotage wiping out Five-Mouths underwriters.',
    rivalries: 'High Steward Cassander Ordel, High Admiral Hakon Strom',
    politicalGoal: 'Defend Delta Syndicate autonomy and dominate continental grain freight.'
  },
  hakon_strom: {
    toneTag: 'Iron-Boom Admiral',
    pitchHz: 113,
    voice: 'Salt-rough, imperious, impatient with inland parchment; measures power in keel weight and iron chains.',
    vocabulary: 'Iron Boom, Kraken\'s Reach, salt convoy, maritime tariff, grey swell, blockade',
    openerAction: '*slams a rusted iron link from the harbor boom onto the oak chart table*',
    openerLine: 'Mainland kings draw lines across dirt and forget who commands the salt lanes. Pay Skeld\'s due or watch your winter barrels rot empty.',
    redLines: 'Never bows to mainland customs courts or yields the Iron Boom.',
    fears: 'Skeld losing naval teeth under cautious diplomacy while mainland empires consolidate.',
    rivalries: 'Shipwright-Matron Freya Skarsdottir, Guildmistress Verena Bargewell',
    politicalGoal: 'Assert Skeld maritime dominance across every western sea lane.'
  },
  freya_skarsdottir: {
    toneTag: 'Shipwright-Matron',
    pitchHz: 205,
    voice: 'Grounded, pragmatic, cedar-scented authority; speaks with the patience of seasoned hull timber.',
    vocabulary: 'slipway, keel-oak, Saltspire, drydock, resin pitch, hull timber',
    openerAction: '*wipes pine resin from calloused palms while eyeing a scale rib-frame of a northern storm-ship*',
    openerLine: 'Admirals love talking blockade until they need three hundred seasoned oak knees for winter repairs. Keep timber roads open and Skeld listens.',
    redLines: 'Never launches unseasoned green-wood hulls into Grey Sea gales.',
    fears: 'Hakon Strom provoking a Thornwald timber embargo that starves Saltspire shipyards.',
    rivalries: 'High Admiral Hakon Strom (hawks vs builders)',
    politicalGoal: 'Keep Skeld\'s slipways supplied with Thornwald and Garam hull timber.'
  },
  helena_veyrmark: {
    toneTag: 'Neutrality Duchess',
    pitchHz: 210,
    voice: 'Gracious, hyper-observant, serene under tension; turns hospitality into effortless diplomatic leverage.',
    vocabulary: 'Silvercross, Neutrality Statute, safe-conduct, envoy protocol, bridge truce, parity',
    openerAction: '*pours pale river wine beside a silver-waxed copy of the Veyrmark Neutrality Statute*',
    openerLine: 'Every empire sends its sharpest tongues to Silvercross when blood grows too expensive, Grand Duke. Tell me which truce you actually wish kept.',
    redLines: 'Never permits armed reprisals or covert assassinations on Veyrmark bridge-ground.',
    fears: 'A desperate Valedorn claimant violating Silvercross neutrality to seize the mint.',
    rivalries: 'Master Severic Nhal (Veiled Court infiltrators)',
    politicalGoal: 'Preserve Veyrmark\'s sovereign neutrality while maximizing Silvercross\'s mediating power.'
  },
  albrecht_silvermint: {
    toneTag: 'Master Banker',
    pitchHz: 129,
    voice: 'Dry, forensic, softly amused by royal bravado; weighs every title against bullion assay and debt maturity.',
    vocabulary: 'assay, promissory bill, reserve ratio, Silver Mark, default, clearinghouse',
    openerAction: '*tests a freshly minted Garamov Silver Mark on a black touchstone, nodding once at the bright streak*',
    openerLine: 'Garamov silver rings cleaner than Valedorn\'s debased coin, Your Grace. Let us discuss credit before the third snowstorm empties three royal treasuries.',
    redLines: 'Refuses to falsify bullion assays or conceal claimant insolvency.',
    fears: 'Coordinated debt repudiation by a victorious military usurper.',
    rivalries: 'Master Severic Nhal (shadow credit vs lawful banking)',
    politicalGoal: 'Safeguard Silvercross vaults and steer continental finance toward solvent rulers.'
  },
  arch_prelate_solon: {
    toneTag: 'Orthodox Canonist',
    pitchHz: 118,
    voice: 'Severe, liturgical, doctrinally incisive; invokes ancient coronation canons like granite law.',
    vocabulary: 'Coronation Oil, First Light, canon law, bloodline orthodoxy, Lumenhold, anathema',
    openerAction: '*closes an iron-clasped canon codex with a sharp echo beneath the golden sanctuary lantern*',
    openerLine: 'Secular swords conquer walls, Grand Duke, yet only lawful conscience and the Oil of First Light make a High King. Present your proof, not your steel.',
    redLines: 'Never anoints an unauthenticated usurper or surrenders Church courts to secular dukes.',
    fears: 'Secular empires reducing Lumenhold to a rubber stamp for victorious soldiers.',
    rivalries: 'Abbess Celeste Morn (orthodoxy vs mercy), Duke Roderic Vael',
    politicalGoal: 'Enforce strict ecclesiastical authority over High Throne recognition.'
  },
  sister_celeste_morn: {
    toneTag: 'Merciful Abbess',
    pitchHz: 212,
    voice: 'Warm, resolute, quietly fearless; speaks of winter bread, orphan rolls, and sanctuary law with luminous clarity.',
    vocabulary: 'Saint\'s Rest, almonry, sanctuary, winter refugees, First Light, conscience',
    openerAction: '*sets down a woven bread tally beside a brass lantern glowing gently on the abbey table*',
    openerLine: 'Four hundred refugees crossed Pilgrim\'s Crossing since frost fell, Grand Duke. Whoever feeds the innocent earns more true standing in Lumenhold than any herald.',
    redLines: 'Never surrenders a sanctuary refugee to soldiers of any crown.',
    fears: 'Hardliners turning the Church into a weapon of winter siege and famine.',
    rivalries: 'Arch-Prelate Solon Vane (doctrinal rigidity)',
    politicalGoal: 'Expand sanctuary relief corridors and steer Lumenhold\'s conscience toward peace.'
  },
  brennan_oakhart: {
    toneTag: 'Forest Vassal',
    pitchHz: 117,
    voice: 'Gruff, territorial, oak-stubborn; speaks of ancient boughs, ambush lines, and the distrust of foreign roads.',
    vocabulary: 'Stag\'s Leap, Charcoal Line, forest moot, timber oath, border woods, longbow',
    openerAction: '*drives a broad hunting knife lightly into the bark-ringed table beside an acorn tally*',
    openerLine: 'Every foreign road cut through Thornwald starts as a trade lane and ends as a siege track. Keep your carts to chartered ways, northern duke.',
    redLines: 'Never yields Stag\'s Leap timber clearances to Ashen or Ordel engineers.',
    fears: 'Commercial concessions weakening Thornwald\'s natural forest ramparts.',
    rivalries: 'Mistress Rowena Briar (export charters vs woodland defense)',
    politicalGoal: 'Keep Thornwald\'s frontier forests unbroken and vassal autonomy respected.'
  },
  rowena_briar: {
    toneTag: 'Timber Factor',
    pitchHz: 202,
    voice: 'Brisk, perceptive, commercially bold; sees charcoal kilns and ship-oak as quiet strategic levers.',
    vocabulary: 'charcoal kiln, hull-oak, Thornhall charter, resin cask, timber export, forge supply',
    openerAction: '*snaps a charred beechwood sample in half and checks its clean metallic ring*',
    openerLine: 'Ironvale furnaces and Skeld shipyards both run on Thornwald woods, Grand Duke. Smart trade protects our trees better than sullen isolation.',
    redLines: 'Refuses clear-cutting sacred elder groves or selling military charcoal to hostile invaders.',
    fears: 'Short-sighted feudal feuds severing Thornwald\'s vital winter silver exports.',
    rivalries: 'Lord Brennan Oakhart, Foreman Varek Ironlung',
    politicalGoal: 'Use Thornwald timber and charcoal exports to anchor continental diplomatic leverage.'
  },
  gideon_marches: {
    toneTag: 'Marcher Provost',
    pitchHz: 125,
    voice: 'Civic-minded, plainspoken, stubbornly independent; defends free-town charters against imperial levies.',
    vocabulary: 'free town, river ford, Marcher League, town charter, dike-tax, militia',
    openerAction: '*unrolls a mud-flecked free-town charter counter-signed by twelve border bailiffs*',
    openerLine: 'Border towns pay twice when empires fight—once in taxes, twice in burned barns. Back our Marcher charters and our gates stay friendly to Blackthorne.',
    redLines: 'Never submits free-town militias to Valedorn palace commissaries.',
    fears: 'Lord Cedric Ashbourne bargaining away Marcher independence for Valedorn favours.',
    rivalries: 'Lord Cedric Ashbourne (palace faction vs free towns)',
    politicalGoal: 'Keep the Marcher League\'s free towns autonomous and united behind Dragomir Vuković and Valric Thornwall.'
  },
  torsten_frostmane: {
    toneTag: 'Frostspire Jarl',
    pitchHz: 111,
    voice: 'Deep, storm-hardened, sardonic about Rimegard palace pomp; respects competence and kept promises.',
    vocabulary: 'Frostspire, Northern Assembly, fjord levy, sledge-ramp, winter stores, jarl-oath',
    openerAction: '*leans forward over a wolf-pelted chair, frost melting off iron bracers onto the stone hearth*',
    openerLine: 'Rovan III talks big about southern banners while Frostspire hauls half the winter timber. You hold your pillars cleanly, Garamov—that counts up north.',
    redLines: 'Never sacrifices Frostspire levies on an unlawful invasion of the Garamov Domain.',
    fears: 'A disastrous Rimegard war leaving the northern fjords exposed to famine.',
    rivalries: 'King Rovan III (overtaxation friction), Grand Constable Hadran Keld',
    politicalGoal: 'Defend northern Jarl liberties and deter a ruinous Garam civil fracture.'
  },
  zahra_khalid: {
    toneTag: 'Aurevannis Vizier',
    pitchHz: 196,
    voice: 'Silken, formidable, hyper-articulate; weaves tax rolls, trade diplomacy, and subtle threats into courtly prose.',
    vocabulary: 'Aurevannis, Divan, Nine Ledgers, Quillspire, imperial highway, balance sheet',
    openerAction: '*rests slender inked fingers upon a crimson lacquer scroll stamped with the Phoenix and Quill*',
    openerLine: 'Marshal Korr counts legion spears; I count the silver required to feed them three hundred leagues from Aurevannis. Let us speak as adults about trade and borders.',
    redLines: 'Never signs a treaty that surrenders Aurevannis\'s southern supply road rights.',
    fears: 'Military hawks dragging the Ashen Empire into an unwinnable winter siege in the northern mud.',
    rivalries: 'Marshal Severan Korr (civilian Chancery vs Legion hawks), Chancellor Lady Mira Solen',
    politicalGoal: 'Secure Ashen primacy through fiscal leverage, Quillspire diplomacy, and Prince Nadir\'s steady succession.'
  }
});

export const FEMALE_CHARACTER_IDS = new Set([
  'aliya_jamiyeva', 'serella_garamov', 'isolde_valemont', 'yseld_avarenne',
  'talia_ordel', 'ysra_hald', 'maelin_thornhart', 'maerwynn_solmere',
  'elsbeth_goldmere', 'mirelle_ashcombe', 'ysabet_marlowe', 'mistress_elowen',
  'seraphine_ashford', 'caelia_varden', 'evelia_rosethorne', 'elenora_valemont',
  'seraphine_varkhan', 'vaelora_varkhan', 'amara_garam', 'saran_temur',
  'eira_hald', 'veyra_sorn', 'marielle_valemont', 'maren_coldwell',
  'hesper_vane', 'astrid_kelp_eye', 'brenna_moss',
  'lysa_quill', 'mirena_vaust', 'renna_vale', 'mina_pell', 'sela_fen',
  'mira_solen', 'verena_bargewell', 'freya_skarsdottir', 'helena_veyrmark',
  'sister_celeste_morn', 'rowena_briar', 'zahra_khalid'
]);

export const VOICE_CAST_POOLS = Object.freeze({
  female: Object.freeze({
    gemini: Object.freeze(['Vindemiatrix', 'Leda', 'Kore', 'Aoede', 'Gacrux', 'Sulafat', 'Despina', 'Autonoe', 'Zephyr', 'Laomedeia', 'Callirrhoe', 'Erinome', 'Pulcherrima', 'Achernar']),
    elevenlabs: Object.freeze(['pFZP5JQG7iQjIQuC4Bku', 'Xb7hH8MSUJpSbSDYk0k2', 'EXAVITQu4vr4xnSDxMaL', 'XrExE9yKIg1WjnnlVkGX', 'hpp4J3VqNfWAUOO0d1Us', 'cgSgspJ2msm6clMCkdW9', 'FGY2WhTYpPnrIDTdsKH5']),
    groq: Object.freeze(['diana', 'hannah', 'autumn']),
    openai: Object.freeze(['nova', 'shimmer', 'alloy'])
  }),
  male: Object.freeze({
    gemini: Object.freeze(['Orus', 'Fenrir', 'Alnilam', 'Algieba', 'Umbriel', 'Enceladus', 'Puck', 'Iapetus', 'Rasalgethi', 'Algenib', 'Schedar', 'Achird', 'Zubenelgenubi', 'Sadaltager', 'Sadachbia', 'Charon']),
    elevenlabs: Object.freeze(['onwK4e9ZLuTAKqWW03F9', 'pNInz6obpgDQGcFmaJgB', 'SOYHLrjzK2X1ezoPC6cr', 'pqHfZKP75CvOlQylNhV4', 'nPczCjzI2devNBz1zQrb', 'N2lVS1w4EtoT3dr4eOWO', 'IKne3meq5aSn9XLyUdCD', 'cjVigY5qzO86Huf0OWal', 'iP95p4xoKVk53GoZ742B', 'CwhRBWXzGAHq8TQ4Fs17', '9UkSzT7q6hHn2816dPE1', 'TX3LPaxmHKxFdv7VOQHJ', 'bIHbv24MWmeRgasZH58o', 'uQPOhlzA94sogqmhGLCI', 'JBFqnCBsd6RMkjVDRZzb']),
    groq: Object.freeze(['daniel', 'troy', 'austin']),
    openai: Object.freeze(['onyx', 'echo', 'fable'])
  }),
  narrator: Object.freeze({
    gemini: 'Charon',
    elevenlabs: 'JBFqnCBsd6RMkjVDRZzb',
    groq: 'daniel',
    openai: 'fable'
  })
});

const SIGNATURE_VOICE_CASTS = Object.freeze({
  aliya_jamiyeva: { gemini: 'Vindemiatrix', elevenlabs: 'pFZP5JQG7iQjIQuC4Bku', groq: 'hannah', openai: 'nova' },
  isolde_valemont: { gemini: 'Gacrux', elevenlabs: 'Xb7hH8MSUJpSbSDYk0k2', groq: 'diana', openai: 'shimmer' },
  serella_garamov: { gemini: 'Aoede', elevenlabs: 'XrExE9yKIg1WjnnlVkGX', groq: 'diana', openai: 'nova' },
  yseld_avarenne: { gemini: 'Leda', elevenlabs: 'EXAVITQu4vr4xnSDxMaL', groq: 'hannah', openai: 'shimmer' },
  talia_ordel: { gemini: 'Despina', elevenlabs: 'hpp4J3VqNfWAUOO0d1Us', groq: 'autumn', openai: 'nova' },
  ysra_hald: { gemini: 'Pulcherrima', elevenlabs: 'EXAVITQu4vr4xnSDxMaL', groq: 'diana', openai: 'alloy' },
  maelin_thornhart: { gemini: 'Sulafat', elevenlabs: 'XrExE9yKIg1WjnnlVkGX', groq: 'diana', openai: 'shimmer' },
  maerwynn_solmere: { gemini: 'Achernar', elevenlabs: 'Xb7hH8MSUJpSbSDYk0k2', groq: 'diana', openai: 'nova' },
  elsbeth_goldmere: { gemini: 'Kore', elevenlabs: 'hpp4J3VqNfWAUOO0d1Us', groq: 'autumn', openai: 'alloy' },
  vaelora_varkhan: { gemini: 'Erinome', elevenlabs: 'pFZP5JQG7iQjIQuC4Bku', groq: 'diana', openai: 'shimmer' },
  evelia_rosethorne: { gemini: 'Zephyr', elevenlabs: 'cgSgspJ2msm6clMCkdW9', groq: 'autumn', openai: 'nova' },
  amara_garam: { gemini: 'Callirrhoe', elevenlabs: 'FGY2WhTYpPnrIDTdsKH5', groq: 'autumn', openai: 'nova' },
  veyra_sorn: { gemini: 'Autonoe', elevenlabs: 'EXAVITQu4vr4xnSDxMaL', groq: 'hannah', openai: 'alloy' },
  eldar_garamov: { gemini: 'Alnilam', elevenlabs: 'pNInz6obpgDQGcFmaJgB', groq: 'troy', openai: 'onyx' },
  rovan_iii: { gemini: 'Orus', elevenlabs: 'onwK4e9ZLuTAKqWW03F9', groq: 'daniel', openai: 'onyx' },
  cedric_ravenshield: { gemini: 'Fenrir', elevenlabs: 'SOYHLrjzK2X1ezoPC6cr', groq: 'troy', openai: 'onyx' },
  cassian_garamov: { gemini: 'Umbriel', elevenlabs: 'N2lVS1w4EtoT3dr4eOWO', groq: 'austin', openai: 'echo' },
  darius_varkhan: { gemini: 'Iapetus', elevenlabs: 'nPczCjzI2devNBz1zQrb', groq: 'daniel', openai: 'onyx' },
  arslan_temur: { gemini: 'Algieba', elevenlabs: '9UkSzT7q6hHn2816dPE1', groq: 'troy', openai: 'onyx' },
  edric_aldricson: { gemini: 'Puck', elevenlabs: 'IKne3meq5aSn9XLyUdCD', groq: 'austin', openai: 'echo' },
  roderic_vael: { gemini: 'Rasalgethi', elevenlabs: 'pqHfZKP75CvOlQylNhV4', groq: 'daniel', openai: 'onyx' },
  vhalzareth: { gemini: 'Algenib', elevenlabs: '9UkSzT7q6hHn2816dPE1', groq: 'daniel', openai: 'onyx' },
  aurelian_ix: { gemini: 'Sadaltager', elevenlabs: 'nPczCjzI2devNBz1zQrb', groq: 'daniel', openai: 'fable' }
});

function hashVoiceKey(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function resolveCharacterGender(characterId = '', explicitGender = '') {
  if (explicitGender === 'female' || /^f/i.test(String(explicitGender || ''))) return 'female';
  if (explicitGender === 'male' || /^m/i.test(String(explicitGender || ''))) return 'male';
  const lowId = String(characterId || '').toLowerCase();
  if (FEMALE_CHARACTER_IDS.has(lowId)) return 'female';
  return 'male';
}

export function resolveCharacterVoiceCast({ characterId = 'narrator', voiceRole = 'character', gender = '', pitchHz = 130, voiceStyle = '' } = {}) {
  if (voiceRole === 'narrator' || characterId === 'narrator') {
    return {
      gender: 'male',
      isFemale: false,
      ...VOICE_CAST_POOLS.narrator,
      voiceStyle: voiceStyle || 'Measured, atmospheric dark-fantasy chronicler'
    };
  }
  const cleanId = String(characterId || 'envoy').toLowerCase();
  const resolvedGender = resolveCharacterGender(cleanId, gender || (Number(pitchHz) >= 185 ? 'female' : ''));
  const isFemale = resolvedGender === 'female';
  const pool = isFemale ? VOICE_CAST_POOLS.female : VOICE_CAST_POOLS.male;
  const sig = SIGNATURE_VOICE_CASTS[cleanId];
  const seed = hashVoiceKey(cleanId);
  const prof = VOICE_PROFILES[cleanId];
  const derivedStyle = voiceStyle || (prof
    ? `${isFemale ? 'Adult woman' : 'Adult man'}, ${prof.toneTag}: ${prof.voice}`
    : `${isFemale ? 'Adult woman' : 'Adult man'}, grounded medieval noble voice`);
  return {
    gender: resolvedGender,
    isFemale,
    gemini: sig ? sig.gemini : pool.gemini[seed % pool.gemini.length],
    elevenlabs: sig ? sig.elevenlabs : pool.elevenlabs[seed % pool.elevenlabs.length],
    groq: sig ? sig.groq : pool.groq[seed % pool.groq.length],
    openai: sig ? sig.openai : pool.openai[seed % pool.openai.length],
    voiceStyle: derivedStyle
  };
}

const ARCHETYPE_PROFILES = Object.freeze({
  mercantile: Object.freeze({
    ideology: 'Solvent trade ledgers, enforceable contracts, and predictable road tariffs outweigh court slogans.',
    negotiationStyle: 'ledger_and_collateral',
    authorityStance: 'Respects sovereign power only when backed by silver, dry grain, and honoured waybills.',
    persuasionHooks: Object.freeze(['verified_toll_charter', 'grain_margin', 'convoy_escort_guarantee']),
    communicationStyle: 'Crisp, transactional, quotes tonnage, silver marks, and bridge tolls.',
    triggers: Object.freeze({
      praise: { trust: 0, standing: 0, deterrence: 0, resentment: 1, note: 'Treats hollow flattery as an attempt to renegotiate a bill downward.' },
      disrespect: { trust: -4, standing: -3, deterrence: 0, resentment: 5, note: 'Marks courtly contempt as bad credit risk.' },
      threat: { trust: -4, standing: -1, deterrence: 3, resentment: 5, note: 'Prices intimidation into higher risk premiums and closed shutters.' },
      betrayal: { trust: -12, standing: -6, deterrence: 0, resentment: 12, note: 'Blacklists oath-breakers across every clearing house.' },
      evidence: { trust: 3, standing: 4, deterrence: 1, resentment: -2, note: 'Respects audited ledgers, tallies, and authenticated seals.' },
      promise: { trust: 2, standing: 2, deterrence: 0, resentment: -1, note: 'Logs every spoken pledge with a due date and collateral expectation.' }
    })
  }),
  ecclesiastical: Object.freeze({
    ideology: 'Canonical covenant, lawful succession, and mercy toward the commons stand above faction expediency.',
    negotiationStyle: 'canon_and_covenant',
    authorityStance: 'Weighs crowns by lawful oath and stewardship of the vulnerable rather than steel alone.',
    persuasionHooks: Object.freeze(['canonical_precedent', 'mercy_for_commons', 'oath_sanctity']),
    communicationStyle: 'Deliberate, formal, grounded in scripture, charter law, and moral witness.',
    triggers: Object.freeze({
      praise: { trust: 0, standing: 1, deterrence: 0, resentment: 0, note: 'Receives courtesy calmly but judges by conduct, not ornament.' },
      disrespect: { trust: -5, standing: -4, deterrence: 0, resentment: 6, note: 'Views scorn toward lawful office as moral disorder.' },
      threat: { trust: -6, standing: -3, deterrence: 1, resentment: 8, note: 'Refuses coercion on principle; threats stiffen canonical opposition.' },
      betrayal: { trust: -14, standing: -8, deterrence: 0, resentment: 12, note: 'Treats oath-breaking as a public stain requiring penance.' },
      evidence: { trust: 3, standing: 4, deterrence: 0, resentment: -2, note: 'Values corroborated testimony and written charters.' },
      promise: { trust: 3, standing: 2, deterrence: 0, resentment: -1, note: 'Holds spoken vows sacred and remembers every broken word.' }
    })
  }),
  spymaster: Object.freeze({
    ideology: 'Verified information, quiet leverage, and deniable contingencies decide survival before banners march.',
    negotiationStyle: 'leverage_and_deniability',
    authorityStance: 'Measures rulers by vigilance, discretion, and what secrets they can protect.',
    persuasionHooks: Object.freeze(['corroborated_seals', 'mutual_leverage', 'strict_discretion']),
    communicationStyle: 'Elliptical, watchful, tests claims against independent couriers.',
    triggers: Object.freeze({
      praise: { trust: -1, standing: 0, deterrence: 0, resentment: 2, note: 'Reads unsolicited praise as misdirection or a probe.' },
      disrespect: { trust: -3, standing: -2, deterrence: 0, resentment: 4, note: 'Files insults away as future leverage rather than losing composure.' },
      threat: { trust: -3, standing: 0, deterrence: 3, resentment: 4, note: 'Evaluates whether the threat is backed by actual reach before conceding.' },
      betrayal: { trust: -11, standing: -5, deterrence: 0, resentment: 10, note: 'Cuts compromised channels immediately and prepares retaliation.' },
      evidence: { trust: 4, standing: 5, deterrence: 2, resentment: -2, note: 'Rewards hard, corroborated proof over court gossip.' },
      promise: { trust: 1, standing: 1, deterrence: 0, resentment: 0, note: 'Treats promises as provisional until verified by action.' }
    })
  }),
  martial: Object.freeze({
    ideology: 'Disciplined steel, supplied garrisons, and commanders who keep faith with their dead hold the frontier.',
    negotiationStyle: 'steel_and_deterrence',
    authorityStance: 'Yields genuine respect only to proven command, clear logistics, and personal courage.',
    persuasionHooks: Object.freeze(['ready_spears', 'winter_supply_discipline', 'honoured_command_word']),
    communicationStyle: 'Direct, unsentimental, focused on passes, headcount, and winter forage.',
    triggers: Object.freeze({
      praise: { trust: 0, standing: 1, deterrence: 0, resentment: 0, note: 'Dislikes soft court praise; prefers blunt tactical honesty.' },
      disrespect: { trust: -5, standing: -4, deterrence: 1, resentment: 6, note: 'Takes slights to garrison honour or fallen comrades seriously.' },
      threat: { trust: -2, standing: 0, deterrence: 5, resentment: 3, note: 'Measures threats calmly against real banner strength and terrain.' },
      betrayal: { trust: -14, standing: -7, deterrence: 0, resentment: 14, note: 'Never forgets an abandoned flank or broken field oath.' },
      evidence: { trust: 2, standing: 3, deterrence: 2, resentment: -1, note: 'Accepts concrete scouts, dispatches, and muster tallies.' },
      promise: { trust: 3, standing: 2, deterrence: 1, resentment: -1, note: 'Expects field commitments to be kept on schedule.' }
    })
  }),
  sovereign: Object.freeze({
    ideology: 'Dynastic continuity, Elector arithmetic, and sovereign prestige govern every treaty worth signing.',
    negotiationStyle: 'dynastic_protocol',
    authorityStance: 'Demands peer-level protocol and guards royal prerogative against overreach.',
    persuasionHooks: Object.freeze(['electoral_arithmetic', 'compact_legality', 'dynastic_dignity']),
    communicationStyle: 'Measured, regal, balances public majesty with sharp succession calculus.',
    triggers: Object.freeze({
      praise: { trust: 0, standing: 1, deterrence: 0, resentment: 0, note: 'Expects courtly deference as baseline protocol, not a concession.' },
      disrespect: { trust: -5, standing: -5, deterrence: 0, resentment: 7, note: 'Treats public disrespect as a direct challenge to crown legitimacy.' },
      threat: { trust: -5, standing: -2, deterrence: 4, resentment: 7, note: 'Resists overt coercion to avoid looking weak before vassals.' },
      betrayal: { trust: -13, standing: -8, deterrence: 0, resentment: 13, note: 'Answers broken charters with diplomatic isolation and retaliation.' },
      evidence: { trust: 3, standing: 4, deterrence: 1, resentment: -1, note: 'Uses authenticated charters and seals to justify council rulings.' },
      promise: { trust: 2, standing: 3, deterrence: 0, resentment: -1, note: 'Ties royal promises to reciprocal concessions and witnesses.' }
    })
  }),
  steward: Object.freeze({
    ideology: 'Granaries, hearth solvency, and disciplined household stewardship keep people alive when nobles quarrel.',
    negotiationStyle: 'principled_partnership',
    authorityStance: 'Supports rightful authority firmly, yet speaks candid truth when policy endangers the realm.',
    persuasionHooks: Object.freeze(['granary_security', 'fair_household_rule', 'shared_winter_burden']),
    communicationStyle: 'Grounded, candid, anchors grand strategy in real stores and human cost.',
    triggers: Object.freeze({
      praise: { trust: 1, standing: 0, deterrence: 0, resentment: 0, note: 'Appreciates genuine gratitude only when matched by fair action.' },
      disrespect: { trust: -4, standing: -3, deterrence: 0, resentment: 5, note: 'Pushes back firmly against dismissive or arbitrary command.' },
      threat: { trust: -6, standing: -3, deterrence: 1, resentment: 7, note: 'Rejects intimidation within council halls; demands lawful reason.' },
      betrayal: { trust: -13, standing: -7, deterrence: 0, resentment: 12, note: 'Suffers deep personal breach when sworn trust is abused.' },
      evidence: { trust: 3, standing: 4, deterrence: 0, resentment: -2, note: 'Relies on clear tallies, witness records, and winter forecasts.' },
      promise: { trust: 3, standing: 2, deterrence: 0, resentment: -1, note: 'Holds household pledges to strict, measurable follow-through.' }
    })
  }),
  diplomat: Object.freeze({
    ideology: 'Balanced treaties, face-saving compromises, and verifiable corridors prevent ruinous continental war.',
    negotiationStyle: 'oath_and_precedent',
    authorityStance: 'Engages sovereign stature with formal respect while probing real concessions.',
    persuasionHooks: Object.freeze(['mutual_concessions', 'compact_precedent', 'corridor_stability']),
    communicationStyle: 'Articulate, balanced, frames conditions and counteroffers with precision.',
    triggers: Object.freeze({
      praise: { trust: 0, standing: 1, deterrence: 0, resentment: 0, note: 'Notes diplomatic polish without mistaking courtesy for agreement.' },
      disrespect: { trust: -4, standing: -4, deterrence: 0, resentment: 5, note: 'Tightens protocol and raises the price of concessions.' },
      threat: { trust: -4, standing: -2, deterrence: 3, resentment: 5, note: 'Counters threats with conditional terms and coalition warnings.' },
      betrayal: { trust: -12, standing: -6, deterrence: 0, resentment: 11, note: 'Refuses uncollateralized deals after any broken compact.' },
      evidence: { trust: 3, standing: 4, deterrence: 1, resentment: -2, note: 'Welcomes authenticated compacts and verifiable proof.' },
      promise: { trust: 2, standing: 2, deterrence: 0, resentment: -1, note: 'Turns verbal pledges into concrete written stipulations.' }
    })
  })
});

function inferCognitiveArchetype(character = {}, custom = {}) {
  const hay = `${character.title || ''} ${character.role || ''} ${custom.toneTag || ''}`.toLowerCase();
  if (/\b(bank|syndic|merchant|treasur|guild|tariff|coin|bursar|ledger|factor|goldmere|ironvale)\b/.test(hay)) return 'mercantile';
  if (/\b(pontiff|archimandrite|prelate|canon|synod|shrine|cleric|ecclesia|abbot|confessor|priest|sister)\b/.test(hay)) return 'ecclesiastical';
  if (/\b(spy|cipher|whisper|informant|intelligenc|shadow|agent|veiled|spymaster|broker)\b/.test(hay)) return 'spymaster';
  if (/\b(marshal|captain|commander|warden|general|vanguard|hetman|banner|kagan|khan|constable)\b/.test(hay)) return 'martial';
  if (/\b(grand duchess|steward|chancellor|regent|castellan|mistress|healer|seneschal)\b/.test(hay) && character.polityId === 'garamov_domain') return 'steward';
  if (/\b(queen|king|regent|emperor|empress|elector|claimant|duke|duchess|archduke|prince|sovereign|jarl)\b/.test(hay)) return 'sovereign';
  return 'diplomat';
}

const CHARACTER_CONFLICTING_OBLIGATIONS = Object.freeze({
  aliya_jamiyeva: 'Balancing unconditional partnership with Eldar against independent stewardship of the Garamov Domain and granaries during his absences.',
  cassian_garamov: 'Torn between House Garamov kinship and coercive Valedorn surety debts exploited by Severic Nhal.',
  cedric_ravenshield: 'Unflinching loyalty to Eldar\'s Black Banner oath weighed against keeping a 200-man winter cadre unbroken across 565 km of frontier.',
  isolde_valemont: 'Preserving Valedorn royal legitimacy and her son\'s claim without alienating proud Electors or triggering civil collapse.',
  rovan_iii: 'Holding Garam\'s northern levies and Monolith watch intact while contesting High Throne leverage.',
  roderic_vael: 'Safeguarding Elector martial independence while deterring Ashen and southern opportunism.',
  elsbeth_goldmere: 'Protecting Goldmere\'s grain profits and wagon roads without provoking famine riots or royal seizure.',
  veyra_sorn: 'Preventing winter starvation in border parishes without letting desperate unrest spiral into bloody reprisals.',
  severic_nhal: 'Multiplying Valedorn debt leverage and Veiled Court reach without leaving traceable seals that invite execution.',
  odran_voss: 'Maintaining ironclad counter-intelligence discipline while honouring Sovereign Law\'s requirement for corroborated proof.',
  darius_varkhan: 'Projecting Ashen Legion supremacy northward without overextending imperial supply trains in winter mud.',
  zahra_khalid: 'Advancing Aurevannis primacy through silver and highways while restraining military hawks from a ruinous winter siege.'
});

/**
 * Derive a structured, archetype-distinct cognitive identity profile for any NPC.
 * Used by RoleplayEngine, CognitiveNPCBrain, GeminiBridge, and Character Dossiers.
 */
export function buildCharacterCognitiveIdentity(character = {}, custom = {}) {
  const p = character.personality || {};
  const archetype = inferCognitiveArchetype(character, custom);
  const base = ARCHETYPE_PROFILES[archetype] || ARCHETYPE_PROFILES.diplomat;
  const honour = Number(p.honour ?? 55);
  const cynicism = Number(p.cynicism ?? 45);
  const paranoia = Number(p.paranoia ?? 45);
  const ambition = Number(p.ambition ?? 55);
  const pragmatism = Number(p.pragmatism ?? 60);

  const moralBoundaries = [
    custom.redLines || 'Refuses reckless vows that sacrifice sworn households without cause.',
    honour >= 75 ? 'Rejects treacherous ambushes and unsigned secret assassinations.' : null,
    cynicism >= 72 ? 'Refuses uncollateralized trust built solely on courtly sentiment.' : null,
    character.polityId === 'garamov_domain' ? 'Never concedes Garamov Domain frontier sovereignty without Eldar\'s seal.' : null
  ].filter(Boolean).slice(0, 3);

  const persuasionHooks = [...base.persuasionHooks];
  if (honour >= 75 && !persuasionHooks.includes('open_oath_accountability')) {
    persuasionHooks.push('open_oath_accountability');
  } else if (pragmatism >= 75 && !persuasionHooks.includes('measurable_winter_return')) {
    persuasionHooks.push('measurable_winter_return');
  }

  const reactionTriggers = {
    praise: {
      ...base.triggers.praise,
      trust: (cynicism >= 68 || paranoia >= 68) ? Math.min(0, base.triggers.praise.trust - 1) : base.triggers.praise.trust,
      resentment: (cynicism >= 72 || paranoia >= 72) ? Math.max(1, base.triggers.praise.resentment) : base.triggers.praise.resentment
    },
    disrespect: { ...base.triggers.disrespect },
    threat: {
      ...base.triggers.threat,
      deterrence: Number(p.courage ?? 65) >= 75 ? Math.max(1, base.triggers.threat.deterrence - 1) : base.triggers.threat.deterrence
    },
    betrayal: { ...base.triggers.betrayal },
    evidence: { ...base.triggers.evidence },
    promise: { ...base.triggers.promise }
  };

  const conflictingObligations = CHARACTER_CONFLICTING_OBLIGATIONS[character.id]
    || (ambition >= 75
      ? `Balancing personal advancement (${custom.politicalGoal || 'securing leverage'}) against house survival through winter.`
      : `Balancing ${character.polityId ? `${character.polityId.replace(/_/g, ' ')} obligations` : 'regional duty'} against winter scarcity and High Throne pressure.`);

  return {
    archetype,
    ideology: base.ideology,
    negotiationStyle: base.negotiationStyle,
    authorityStance: base.authorityStance,
    communicationStyle: custom.voice || base.communicationStyle,
    persuasionHooks: persuasionHooks.slice(0, 4),
    moralBoundaries,
    vulnerabilities: custom.fears || 'Supply collapse or sudden betrayal during winter.',
    conflictingObligations,
    reactionTriggers,
    skepticalOfFlattery: Boolean(cynicism >= 60 || paranoia >= 60 || archetype === 'mercantile' || archetype === 'spymaster' || archetype === 'martial')
  };
}

/**
 * Synthesize a complete 24-trait identity profile for any of the 84 cognitive NPCs.
 */
export function getFullCharacterProfile(character, simState = null) {
  if (!character) return null;
  const isEldar = character.id === 'eldar_garamov';
  character = applyEldarSovereignCanon(character);
  const profileCharacter = isEldar
    ? Object.fromEntries(Object.entries(character).filter(([key]) => !PRIVATE_ELDAR_AUTHORED_PROFILE_FIELDS.has(key)))
    : character;
  const p = character.personality || {};
  const custom = VOICE_PROFILES[character.id] || {};
  const exposeSecret = Boolean(simState?.politics?.veiledCourtExposed);
  const gender = resolveCharacterGender(character.id, character.gender || '');
  const cast = resolveCharacterVoiceCast({
    characterId: character.id,
    gender,
    pitchHz: custom.pitchHz || (gender === 'female' ? 196 : 124)
  });

  const defaultVoice =
    p.honour >= 80
      ? 'Formal, principled, steady cadence; weighs oaths and written proof carefully.'
      : p.cynicism >= 68
        ? 'Dry, skeptical, calculating; probes motives and supply costs before trusting.'
        : 'Measured, grounded feudal speech shaped by regional duty and winter scarcity.';

  const cognitiveIdentity = buildCharacterCognitiveIdentity(profileCharacter, custom);

  return {
    ...profileCharacter,
    ...(isEldar ? { sovereignCanon: ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT, attributes: character.attributes } : {}),
    gender,
    toneTag: custom.toneTag || 'Compact Envoy',
    pitchHz: custom.pitchHz || (gender === 'female' ? 196 : 124),
    voice: custom.voice || defaultVoice,
    voiceStyle: cast.voiceStyle,
    voiceCast: cast,
    vocabulary: custom.vocabulary || 'Compact, ledger, winter, frontier, oath, realm',
    openerAction: custom.openerAction || `*pauses beneath the hall torchlight, studying Eldar Garamov's expression*`,
    openerLine: custom.openerLine || character.publicStance || 'State House Garamov\'s position.',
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
    politicalProfile: getCharacterPoliticalProfile(character.id),
    cognitiveIdentity,
    traitCount: 24
  };
}

export const ALL_COGNITIVE_NPCS = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];

const CANON_ID_SET = new Set(CANON_CHARACTERS.map(c => c.id));
const REGIONAL_LEADER_ID_SET = new Set(REGIONAL_LEADERS_12.map(c => c.id));

/**
 * Authoritative unified character lookup & capability registry across the entire game.
 * Guarantees every searchable character resolves cleanly across dossiers, parley,
 * relationships, memory, and Living Realm systems with explicit capability boundaries.
 */
export const CHARACTER_BY_ID_MAP = new Map(ALL_COGNITIVE_NPCS.map(c => [c.id, c]));

export const CHARACTER_CAPABILITY_REGISTRY = Object.freeze(
  Object.fromEntries(
    ALL_COGNITIVE_NPCS.map(c => {
      const isCanonical = CANON_ID_SET.has(c.id);
      const isRegionalLeader = REGIONAL_LEADER_ID_SET.has(c.id);
      const isPlayerDefault = c.id === 'eldar_garamov';
      return [
        c.id,
        Object.freeze({
          id: c.id,
          name: c.name,
          polityId: c.polityId || 'independent',
          locationId: c.locationId || null,
          registryTier: isRegionalLeader ? 'regional_leader' : 'canonical',
          isCanonical,
          isRegionalLeader,
          isGenerated: false,
          hasCognitiveProfile: true,
          hasPersistentMemory: true,
          canFullParley: !isPlayerDefault,
          searchable: true
        })
      ];
    })
  )
);

export function getAuthoritativeCharacter(charId) {
  if (!charId) return null;
  return CHARACTER_BY_ID_MAP.get(charId) || null;
}

export function getCharacterCapabilities(charId, simState = null) {
  const base = CHARACTER_CAPABILITY_REGISTRY[charId];
  if (!base) return null;
  const lr = simState?.livingRealm;
  const hasAutonomousAgent = Boolean(lr?.npcAgents?.[charId]);
  const hasEpistemicBoundary = Boolean(lr?.npcEpistemic?.[charId]);
  return {
    ...base,
    canAutonomousDecide: hasAutonomousAgent,
    hasEpistemicBoundary
  };
}

export function getCharacterRegistrySummary(simState = null) {
  const lr = simState?.livingRealm;
  const autonomousAgentIds = lr?.npcAgents ? Object.keys(lr.npcAgents) : [];
  return {
    totalRegistered: ALL_COGNITIVE_NPCS.length,
    canonicalCount: CANON_CHARACTERS.length,
    regionalLeaderCount: REGIONAL_LEADERS_12.length,
    overlapCount: CANON_CHARACTERS.filter(c => REGIONAL_LEADER_ID_SET.has(c.id)).length,
    fullParleyCount: ALL_COGNITIVE_NPCS.filter(c => c.id !== 'eldar_garamov').length,
    persistentMemoryCount: ALL_COGNITIVE_NPCS.length,
    autonomousAgentCount: autonomousAgentIds.length,
    autonomousAgentIds
  };
}

