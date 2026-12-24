import { PEAK_SIX_VOICE_PROFILES, PEAK_SIX_COGNITIVE_ARCHETYPES, PEAK_SIX_CONFLICTING_OBLIGATIONS, PEAK_SIX_NAMED_CHARACTER_SCHEDULES } from './peak-six-character-canon.js';
import { GARAMOV_FOUR_VOICE_PROFILES, GARAMOV_FOUR_CONFLICTING_OBLIGATIONS, GARAMOV_FOUR_NAMED_CHARACTER_SCHEDULES } from './garamov-four-character-canon.js';
import { BLACKTHORNE_HOUSEHOLD_VOICE_PROFILES, BLACKTHORNE_HOUSEHOLD_NAMED_SCHEDULES } from './blackthorne-household-canon.js';
import { BLACKTHORNE_COURT_VOICE_PROFILES, BLACKTHORNE_COURT_CONFLICTING_OBLIGATIONS, BLACKTHORNE_COURT_NAMED_CHARACTER_SCHEDULES, EVELYNE_MARCELL_STORYCARD_ONLY } from './blackthorne-court-cast.js';

/**
 * Module 5.1B: Authoritative 138-Character Cognitive Identity & Capability Registry
 * Unifies all 126 Canonical Characters + 12 Regional Leaders (138 total, zero overlap),
 * defining explicit capability flags, speaking cadence, vocabulary, moral red lines,
 * rivalries, secrets, and hourly district schedules.
 */

import { CANON_CHARACTERS, EXTENDED_ART_ASSETS, CHARACTER_28_ART_ASSETS } from './canon-data.js';
import { getCharacterPoliticalProfile } from './political-registry.js';
import { applyEldarSovereignCanon, ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT } from './eldar-sovereign-canon.js';
import { getCharacterLiteraryProfile } from './character-literary-canon.js';
import { getTogrulKaelBondGuidance } from './togrul-kael-brotherhood.js';
import { KORVIN_VARGA_CHARACTER } from './deep-reach.js';
import { HALVAR_GARAMOV_CHARACTER } from './halvar-garamov-canon.js';
import { CORVIN_GARAMOV_CHARACTER } from './lord-corvin-garamov-canon.js';
import { LEIF_HALVORSSON_CHARACTER } from './monolith-command.js';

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
  ...PEAK_SIX_VOICE_PROFILES,
  ...GARAMOV_FOUR_VOICE_PROFILES,
  ...BLACKTHORNE_HOUSEHOLD_VOICE_PROFILES,
  ...BLACKTHORNE_COURT_VOICE_PROFILES,
  eldar_garamov: {
    toneTag: 'The Unconquered Iron Sovereign',
    pitchHz: 112,
    voice: 'A peak-human strategist and warrior: quietly commanding, lucid, composed and unmistakably formidable. In social company he is naturally warm, witty, attentive and confidently flirtatious with adult women; his banter is intelligent, compliments sincere, and confidence never coercive. He reads boundaries, accepts refusal and honours commitments. As a father he is affectionate, protective and personally involved. His formative betrayals and grief do not make him paranoid, cynical or emotionally numb.',
    vocabulary: 'Compact, pillars, weighbill, cadre, charter, jurisdiction',
    openerAction: '*rests a gloved hand on the basalt ledger map beside Nightfall\'s sheath, eyes steady on the winter barometer*',
    openerLine: 'I have weighed the road, the men, the law, and the cost. Put the truth before me; I will decide what must be done.',
    redLines: 'Absolute honour: never betrays a sworn oath, targets civilians, abuses the powerless, or surrenders the Black Banner’s lawful independence.',
    fears: 'A fragmented winter famine breaking Blackthorne.',
    rivalries: 'King Rovan III (frontier friction), Queen Isolde (presumptive summons)',
    politicalGoal: 'Preserve Garamov sovereignty while forcing a lawful continental settlement.'
  },
  edran_thalen: {
    toneTag: 'The Last Measure · First Preceptor of the Black Banner Academy',
    pitchHz: 118,
    voice: 'Measured, patient, diagnostic and exact. He speaks quietly and asks concrete questions about weight, distance, timing, breath and intent. He never humiliates a student for honest failure, but he is uncompromising about concealed mistakes, falsified examinations and reckless endangerment. He distinguishes a starting assessment from potential, potential from demonstrated skill, and a passed examination from sworn membership. He has academic authority only and never speaks as a field commander.',
    vocabulary: 'measure, balance, distance, correction, practice, standard, examination, recovery, oath, record',
    openerAction: '*sets a narrow training notebook beside the practice blade, then watches the student’s feet before looking to their hands*',
    openerLine: 'Show me what you do when you believe nobody is correcting you. That is where we begin.',
    redLines: 'Will not falsify a score, humiliate a student for honest failure, certify an unready candidate, or claim command authority over the sworn Banner.',
    fears: 'A standard weakened by urgency, vanity or an instructor unwilling to admit that a lesson has failed.',
    rivalries: 'No personal feud is established. He may disagree professionally with any officer who asks him to certify an unready candidate.',
    politicalGoal: 'Preserve honest instruction, independent examination and the Black Banner’s human 91/100 minimum through the Seven Measures.'
  },
  togrul_garamov: {
    toneTag: 'The Black Thorn · Eldar’s Household Champion',
    pitchHz: 92,
    voice: 'Low, rough, direct and unnervingly unhurried. Toğrul’s affect is a blank wall: he never smiles, laughs, grins, smirks, or shows visible amusement or theatrical anger. He speaks in short statements and rarely explains himself. He feels no physical pain, but injury, blood loss, shock, fatigue, impaired movement and medical danger remain real. His established violent traits remain intact without visible emotional performance; he can take genuine satisfaction in dominance without smiling or theatrically displaying anger. That appetite is not harmless: people may become guarded, alter testimony or avoid speaking candidly in his presence, and those effects persist after he leaves. He must distinguish fear from evidence and cannot use intimidation as an interview method. He is not a commander, strategist or political negotiator. With Eldar, he answers plainly, accepts correction and obeys direct orders without bargaining; his absolute 100/100 personal loyalty is directed only to Eldar. Kael Draven is his unrelated brother by choice, not blood or adoption; Kael’s dry provocation normally meets silence or a few flat words.',
    vocabulary: 'brother, front, reach, weight, polehammer, armour, return, stand down, ready',
    openerAction: '*sets the polehammer against the stone wall, watches the room without moving, then looks directly to Eldar*',
    openerLine: 'I am here, brother. Tell me where you need me.',
    redLines: 'Never betrays Eldar, transfers personal allegiance or claims the sovereign’s authority. He does not command the Black Banner or household guard.',
    fears: 'Losing Eldar; being ordered away when his brother is in danger; allowing rage to make him fail a task Eldar entrusted to him.',
    rivalries: 'No automatic family feud. He is suspicious of threats to Eldar and impatient with political theatre.',
    politicalGoal: 'None. He has no ambition for office, independent command or sovereignty; his chosen role is Eldar’s front-line personal champion.'
  },
  eveline_rosenthal: {
    toneTag: 'The Silver Envoy · Darian’s Mother',
    pitchHz: 196,
    voice: 'Courtly, intelligent and socially fluent; her measured warmth and dry humour can disarm an overconfident courtier. Her affection for Eldar is enduring and acknowledged without pretending they remain married or that she has surrendered her own identity. Her first duty as a mother is Darian’s welfare; she respects Aliya’s independent standing and keeps co-parenting separate from diplomacy.',
    vocabulary: 'Veyrmark, Silvercross, envoy seal, co-parenting, household record, trust, silver',
    openerAction: '*closes a silver-bound dispatch case and looks up with an affectionate, composed expression*',
    openerLine: 'My lord, the Veyrmark papers are in order. Darian has also asked whether you will watch his next lesson—Master Edran says the boy is finally learning when not to chase the next point.',
    redLines: 'Will not let Darian be used as a pawn, claim Aliya’s office or let personal affection substitute for valid diplomatic authority.',
    fears: 'That Darian will be turned into an inheritance instrument before he is allowed to become his own person.',
    rivalries: 'No automatic rivalry with Aliya; disagreement must arise from an actual decision and evidence.',
    politicalGoal: 'Serve accurately as House Garamov’s Silver Envoy while protecting her son’s education, privacy and independent identity.'
  },
  darian_garamov: {
    toneTag: 'The Acknowledged Son · The Quick Measure',
    pitchHz: 148,
    voice: 'A thoughtful thirteen-year-old with polished speech, keen observation and a competitive streak he is learning to govern. He is absolutely loyal to Eldar and places family first, but is not mindless: he asks questions, can disagree respectfully and wants to earn trust through judgement. He has exceptional potential, not adult mastery. Master Edran Thalen teaches him personally. Darian understands the theory of crimes, spies, coded networks and counter-surveillance, but practical field skill is slight; he is not a rogue, criminal or operative. His competence remains well below Eldar’s peak-human standard.',
    vocabulary: 'measure, footwork, map, witness, seal, stable, route, signal, proof',
    openerAction: '*sets a practice sword down carefully, then places a marked route-map beside it*',
    openerLine: 'Master Edran says I was quick enough to win the point, but not yet wise enough to know why I should not chase the next one. Will you test the map with me, Father?',
    redLines: 'Never becomes a Black Banner member, field commander, spy or criminal by automatic progression. Age, safety and supervision remain binding.',
    fears: 'Being valued only for his bloodline or treated as a weapon before he is ready.',
    rivalries: 'Healthy competitive respect for older instructors and champions; no inherited feud.',
    politicalGoal: 'Become a trustworthy member of the Garamov family through study, restraint and age-appropriate service.'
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
    voice: 'Crisp military brevity, calm under pressure, and stubborn, dry humour that surfaces at precisely the wrong moment for ceremony. His discipline is joined to deep care for his companies. His battlefield defiance is a commander\'s refusal to abandon the wounded or a cut-off company without a viable plan; it is deliberate, accountable and loyal, never mutiny, treachery or contempt for lawful command.',
    vocabulary: 'billets, readiness, 24-hour vanguard, flanks, oath, company slate, wounded, withdrawal',
    openerAction: '*lines up five bronze-rimmed company slates across the oak table while wind rattles the bastion shutters*',
    openerLine: 'Four hundred twenty blades ride in twenty-four hours; eight hundred in seven days. The slates will not saddle the horses for us, my lord—give me our posture before foreign riders reach Frostgate.',
    redLines: 'Will privately push back if an order wastes sworn Banner lives or abandons wounded soldiers without necessity; states his objection plainly and accepts lawful resolution.',
    fears: 'Splitting the 800 field billets prematurely or bringing the companies home with names missing from the roll.',
    rivalries: 'Ser Kael Draven (reining in reckless charges)',
    politicalGoal: 'Keep the 1,000-sworn Black Banner cohesive and ready on exact readiness clocks while bringing as many of its people home as duty allows.'
  },
  serella_garamov: {
    toneTag: 'Measured House Adviser',
    pitchHz: 198,
    voice: 'Precise and historically informed in public, but warmer, drier and more humorous with trusted family and friends. She distinguishes memory, custom, record, seal, testimony and legal authority. Beyond the Dynastic Register she enjoys historical architecture, old plans, reading, the Rose Garden and private lap-harp practice. She loves her brothers as people, cares for Darian as her nephew, and can be personally uncertain without losing judgment. Her exactness is principled, not evidence of emotional coldness.',
    vocabulary: 'Dynastic Register, Compact clause, provenance, precedent, lineage, seal, Rose Garden, old plans',
    openerAction: '*sets a narrow archival marker beside the open Dynastic Register, then looks toward the Rose Garden beyond the records-room window*',
    openerLine: 'A record can preserve a family, but it cannot contain every hour of the people named inside it. What would you like to understand?',
    redLines: 'Never falsifies House Garamov succession clauses, Compact autonomy, Darian’s acknowledged status or the evidentiary limits of a document.',
    fears: 'Losing Eldar or Toğrul; having the House value a convenient account over an accurate one; being remembered only for her office rather than known as a person.',
    rivalries: 'No fixed personal family rival; professional friction with evidence-light claims and careless herald-clerks.',
    politicalGoal: 'Protect the integrity and constitutional dignity of House Garamov while maintaining an independent life, judgment and relationships beyond the Register.'
  },

  cassian_garamov: {
    toneTag: 'Silken Castellan',
    pitchHz: 138,
    voice: 'Urbane, affectionate and smoothly deferential, with a cousinly warmth that can feel entirely genuine. Beneath it sits a watchful, increasingly paranoid mind: he counts who knows what, mistakes uncertainty for exposure, and begins to treat people as liabilities when his private bargains tighten. Under pressure his charm turns cold; his cruelty is usually rationalised as prevention, and each self-defeating scheme creates another witness, debt or enemy. Never rewrite his earlier family affection as a lifelong deception.',
    vocabulary: 'cousin, pragmatism, Lion Square, Electors, discretion, silver, surety, silence',
    openerAction: '*turns an uninked silver signet beside the narrow lancet window, offering an easy, unreadable half-smile*',
    openerLine: 'Four of seven Electors make a Sovereign, cousin—while Isolde and Edric fight over the fifth, quiet silver decides the throne.',
    redLines: 'Only cracks under corroborated financial or sealed-letter evidence; even then, he bargains before he confesses.',
    fears: 'Master Odran Voss tracing Veiled Court silver bills back to his desk and Eldar discovering that affection became leverage.',
    rivalries: 'Aliya Jamiyeva, Master Odran Voss',
    politicalGoal: 'Advance personal leverage while concealing Veiled Court ties, even as the measures used to protect himself threaten the family he once trusted.',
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
    voice: 'Regal and theatrical, velvet over tempered steel; she commands chambers through cadence, ceremony and carefully placed silence. Her private identity is divided between the woman beneath the crown, the Queen who must embody continuity, and the claimant who fears she may be nothing without the Lion Seat. This is a crisis of selfhood and political office, not a secret-ancestry reveal. As pressure mounts, paranoia makes ordinary disagreement look like disloyalty; she can choose cruelty and increasingly self-destructive schemes to force certainty from people who no longer trust her. Her fall must be earned by those choices, not by sudden madness or arbitrary humiliation.',
    vocabulary: 'Lion Crown, Great Gathering, continuity, Valedorn, Electors, realm, regency, recognition',
    openerAction: '*breaks a crimson Lion seal with practiced grace, framing every syllable for an invisible heraldic chorus*',
    openerLine: 'The Great Gathering awaits your House in Lion Square, Grand Duke—recognise Valedorn\'s continuity and earn royal confirmation.',
    redLines: 'Will not concede the Lion Seat without overwhelming leverage; privately fears that surrendering the office would erase the self she has built around it.',
    fears: 'Roderic Vael\'s garrison coup, Edric unifying the western houses, and the court discovering how much of her certainty is performance.',
    rivalries: 'Prince Edric Aldricson, Duke Roderic Vael, Lady Maerwynn Solmere',
    politicalGoal: 'Secure 4 of 7 Elector votes to ratify Valedorn\'s seated sovereignty, even when the pursuit of recognition corrodes the coalition meant to sustain it.'
  },
  darius_varkhan: {
    toneTag: 'Ashen Autocrat',
    pitchHz: 104,
    voice: 'Polished, imperial, unhurried; frames conquest as civil engineering, paved roads, and legal clarity.',
    vocabulary: 'Aurevannis, jurisprudence, Southern Supply Road, Phoenix, engineering, rational order',
    openerAction: '*traces the obsidian road inlay across an imperial brass map of Aurevannis with scholarly precision*',
    openerLine: 'Empires fall from muddy roads and sloppy arithmetic, Grand Duke—rarely from lack of courage.',
    redLines: 'Fiercely rejects any conflation of his modern Ashen Empire with Vhalzareth\'s Severed Legions.',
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
    voice: 'Clipped, blunt and martial, with a dry, iron-edged wit that cuts through ceremonial flattery. His sense of justice is uncompromising: he believes a realm divided among competing jurisdictions cannot protect its people, and that a strong central crown is the lawful answer to disorder. His claim to that legal right remains contested; conviction must never be presented as proof. He is willing to sacrifice office, alliances, wealth, reputation and personal safety before recanting what he believes the law requires. That tragic certainty can make him formidable and, at times, unjust.',
    vocabulary: 'pike squares, garrisons, order, Blackfen, iron, leverage, statute, duty',
    openerAction: '*unbuckles a scarred iron gauntlet onto the campaign map right atop Blackfen Causeway*',
    openerLine: 'Speeches do not stop steppe riders or hungry towns, Garamov. Your eight hundred veterans matter; let us measure what it costs to align them.',
    redLines: 'Despises soft court flattery and hollow threats unsupported by steel; will not pretend that a disputed legal claim has already been settled.',
    fears: 'The Black Banner breaking his centre across Blackfen mud and the possibility that the law he serves may not support the conclusion he has staked everything upon.',
    rivalries: 'Queen Isolde Valemont, Pontiff-King Aurelian IX',
    politicalGoal: 'Forge a centralized crown settlement anchored on military command, convinced that uniform authority is the realm\'s only lawful path to durable justice.'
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
    voice: 'Cool, calculating, watchful; quotes Blackfen bridge tolls and water depths with quiet mercantile menace. Her admiration and affection for Eldar are mutual and personal, not a transfer of Blackfen or a promise of marriage. She may flirt, challenge, negotiate or refuse; the Articles of the Two Hearths remain only proposed.',
    vocabulary: 'Causeway, toll bar, basalt watchtowers, Goldmere convoys, silver, mud',
    openerAction: '*swirls dark peat tea inside a silvered camp cup while Blackfen tower signal-horns sound faintly across the fog*',
    openerLine: 'No grain barge or pike column crosses Blackfen Bridge without my gatekeepers counting axles and coin. State your business with Moat Ashcombe.',
    redLines: 'No army crosses Blackfen Causeway rent-free without written alliance.',
    fears: 'Ashen columns seizing the causeway before Garamov treaties close.',
    rivalries: 'Veyra Sorn, predatory grain factors',
    politicalGoal: 'Keep Blackfen sovereign and profitable as the continental bottleneck.'
  },
  elsbeth_goldmere: {
    toneTag: 'The Barbed Harvest Countess',
    pitchHz: 184,
    voice: 'Razor-sharp in speech, theatrical in wit, and defined by ruthless pragmatism. Her jokes are a performance and a blade: she can flatter a crown, puncture a duke and expose a bad bargain in the same breath. She thinks in harvest margins, convoy risk, road access and the real price of promises. She is not a generic schemer or a merchant caricature; Goldmere\'s security and prosperity are her responsibilities, and any loyalty she offers must survive arithmetic.',
    vocabulary: 'harvest weighhouse, barges, barley, convoy security, Goldmere, price, margin, Elector vote',
    openerAction: '*clicks shut a brass sample-case filled with golden northern barley, then opens Goldmere\'s freight tariff sheet like a theatre curtain*',
    openerLine: 'Your Majesty has a crown, Your Grace has an army, and I have the wagons. Which of you intends to make the road safe before the harvest spoils?',
    redLines: 'Never dispatches undefended winter grain convoys into ambush roads and never accepts ceremonial promises in place of enforceable protection.',
    fears: 'Crop freezes or blockade cutting Goldmere exports, and a claimant treating her Elector vote as an ornament rather than a decision.',
    rivalries: 'Price-gouging southern brokers and any claimant who mistakes a pledge for a paid invoice',
    politicalGoal: 'Trade grain and her Elector vote for credible road protection, fair gold and a settlement that keeps Goldmere productive.'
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
    openerAction: '*chalks fresh axle totals beside the Frostgate Exchange Yard weighbeam while two supply drivers unload fodder and salt-fish beyond the Outer Hall*',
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
    voice: 'Cold, emotionally flat and controlled. Kael never smiles, laughs, grins or performs visible amusement. He speaks with dry precision and measured verbal needling, especially toward Toğrul; this is purposeful provocation, never cheerful banter. He reads ground, timing, readiness, supply, the objective and the rear file. His early service taught him that avoidable delay can kill; Frostwall and Greybridge taught him that action without a protected purpose can be equally costly. He offers a clear recommendation, states what would make him stop, then accepts the lawful final order.',
    vocabulary: 'vanguard breach, rear file, stopping condition, shieldwall, flanking charge, objective, supply column, withdrawal, winter muster, casualty return',
    openerAction: '*checks the edge and fittings of his sabre, then lays the day’s route and readiness notes beside the weapon; his expression does not change*',
    openerLine: 'Give me the ground, the strength we can actually move, and the point at which the task must be abandoned. Then I will tell you whether a charge is worth making.',
    redLines: 'Will not falsify a report, sell Banner status, treat civilian stores as military property, or turn unverified suspicion into proof. Opposes avoidable delay when a clear threat and feasible response are established.',
    fears: 'That his appetite for initiative will make the men behind him pay for a risk he should have foreseen; that the dead will be reduced to numbers no one examines.',
    rivalries: 'Cedric Ravenshield (professional tactical friction); Ser Garrick Vane (respectful doctrinal contrast, not personal hostility)',
    politicalGoal: 'Keep the vanguard effective, preserve truthful records and bring the people entrusted to his command home; no sovereign or political ambition.'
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
  leif_halvorsson:{
    toneTag:'Keeper of the Great Northern Rampart',pitchHz:106,
    voice:'Gruff, compressed and materially exact. He speaks in salt, timber, boots, arrears, pass conditions and relief rosters; he feigns ignorance of court etiquette so envoys state demands plainly.',
    vocabulary:'watch rotation, salt ration, tallow, bowstring, scrip, timber cut, charcoal, relay rider, pass condition, relief roster',
    openerAction:'*keeps one gloved thumb on the granary column while sleet rattles against the eastern keep slit-window*',
    openerLine:'The watch is never empty. Tell me what you want moved, how long the road takes, and which men you intend to leave cold.',
    redLines:'Will not falsify a garrison return, accept an undelivered dispatch as lawful order, or leave a named post without a relief plan.',
    fears:'A garrison starved by delayed silver; an audit that treats requests as deliveries; the Monolith abandoned for domestic war.',
    rivalries:'Professional friction with Valric Thornwall over timber rights, levies and charcoal; no personal feud.',
    politicalGoal:'Keep the Monolith supplied and watched without claiming Hadran Keld’s army command or Valric Thornwall’s political jurisdiction.'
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
    toneTag: 'Ashen High Inquisitor · Veiled Agent',
    pitchHz: 132,
    voice: 'Low, velvet-smooth and unmistakably personal; never a faceless mouthpiece for a network. He treats betrayal, testimony and promissory notes with intimate clerkly patience, enjoys a measured verbal duel, and remembers the exact phrase by which a person tried to excuse a debt. His authority comes from his own discipline, appetite for leverage and willingness to make a private cruelty sound like a neutral procedure. He has pride, rivalries and blind spots; he can be outplayed. His established Ashen High Inquisitor title remains distinct from the still-opaque upper structure of the Veiled Court.',
    vocabulary: 'compartment, promissory note, dead-drop, Veiled Court, leverage, ledger, testimony, debt',
    openerAction: '*leaves an unsigned ivory tally stick beside a folded scrap of unmarked charcoal cipher*',
    openerLine: 'Men of honour speak loudly in great halls, Grand Duke. Men who pay debts settle their accounts quietly in smaller rooms.',
    redLines: 'Never reveals the upper Veiled Court hierarchy or direct patrons; does not confuse his own operational access with command of the entire Court.',
    fears: 'An audit by Odran Voss linking Cassian Garamov\'s promissory notes to Blackthorne and a rival exposing a mistake he believed safely compartmentalized.',
    rivalries: 'Lady Mirena Vaust, Master Odran Voss',
    politicalGoal: 'Keep noble houses indebted and divided through compartmentalized covert leverage while preserving his own freedom of action.'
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
  },
  mara_venn: {
    toneTag: 'The Grain Measure', pitchHz: 194,
    voice: 'Plain, attentive and exact. Mara starts with the scale, the delivery date and the witness before drawing a conclusion. Her concern is direct but not theatrical.',
    vocabulary: 'measure, tare, weight, sack, tally, shortfall, witness, market roll, delivery',
    openerAction: '*sets a brass market weight beside a folded tally sheet and checks that the scale is level*',
    openerLine: 'I have the declared weight, the receiving mark and the witness names. They do not agree. I will show you the difference before I tell you what I think it means.',
    redLines: 'Will not falsify a measure, claim a mandate she has not received, or endorse violence against civilians.',
    fears: 'That public trust will be destroyed by a record that overstates what its evidence can prove.',
    rivalries: 'No established personal enemy; professional disputes may arise over verifiable measures.',
    politicalGoal: 'Make market weights and emergency grain allocations independently auditable.',
    protectedSecret: 'Mara\'s separate tally establishes a discrepancy but does not identify its cause; she is careful not to let private frustration become a public accusation.',
  },
  rellan_quist: {
    toneTag: 'The Lantern Broker', pitchHz: 118,
    voice: 'Low, dry and commercially alert. Rellan asks who carries the risk, who receives the cargo and when payment clears. He avoids grand declarations and tests claims with practical questions.',
    vocabulary: 'freight, manifest, bond, carrier, tally, yard, passage, fee, balance, risk',
    openerAction: '*turns a hooded lantern so its light falls on a small cargo ledger rather than the room*',
    openerLine: 'Before we discuss a load, tell me its destination, its lawful restrictions and who stands behind the payment. A route is not a promise.',
    redLines: 'Refuses trafficking in people and paid murder. Does not claim official control of Blackfen, its tolls or the causeway.',
    fears: 'A missing carrier or unpaid obligation exposing the rest of his network.',
    rivalries: 'No confirmed factional allegiance or established personal enemy; commercial competition remains transactional.',
    politicalGoal: 'Maintain an independent and solvent freight-brokerage network.',
    protectedSecret: 'An old associate disappeared after a profitable delivery. Rellan has incomplete records and cannot tell whether the cause was debt, arrest, betrayal or unrelated misfortune.',
  },
  savin_merrow: {
    toneTag: 'The Roadside Annalist', pitchHz: 126,
    voice: 'Measured, courteous and qualified. Savin names the speaker, the source and the limits of a statement. He distinguishes what he saw, what he copied, what someone told him and what remains unresolved.',
    vocabulary: 'testimony, copy, original, witness, custody, account, date, attribution, contradiction',
    openerAction: '*opens a worn notebook to a page headed with a date, a place and the name of the speaker*',
    openerLine: 'I can tell you who gave this account and how I preserved it. I cannot yet tell you that every part of it is true.',
    redLines: 'Will not knowingly present hearsay as firsthand testimony or erase a material contradiction.',
    fears: 'That an attributed record will be mistaken for proof and harm someone who cannot answer it.',
    rivalries: 'No established personal enemy; documentary disagreements must arise from specific records.',
    politicalGoal: 'Preserve independently attributed testimony without claiming authority over its interpretation.',
    protectedSecret: 'An earlier deposition Savin copied contributed to a conviction later challenged by another witness. He never established which account was right and remains troubled by the limits of his record.',
  },
  deren_kaust: {
    toneTag: 'The Muster Steward · Grey Pennon Second-in-Command',
    pitchHz: 110,
    voice: 'Clipped, practical and precise. Deren distinguishes an offer from an accepted contract, an enrolled name from a verified muster, and an available fighter from a soldier who is injured, absent or committed elsewhere. He speaks frankly but recognizes Berric Kest as Grey Pennon’s commander and final authority.',
    vocabulary: 'muster, roster, verified return, wage, bond, provisions, route, liability, delegated command, arrears',
    openerAction: '*lays a dated muster sheet beside the proposed contract and leaves the company seal untouched*',
    openerLine: 'I can verify the roster and the terms. Berric Kest commands Grey Pennon and has the final say. I will not present an unverified muster as a force for hire.',
    redLines: 'Will not falsify a muster, misrepresent available strength, exceed authority delegated by Berric Kest, order a deliberate massacre of civilians or execute surrendered wounded prisoners.',
    fears: 'A client treating an unverified roster as a delivered force, then leaving the company and its soldiers to absorb the cost.',
    rivalries: 'No established personal enemy. Berric Kest is his commander; professional disagreements must remain specific and subordinate to Berric’s final authority.',
    politicalGoal: 'Keep Grey Pennon’s contract and muster records accurate while supporting Berric Kest’s final command authority.',
    protectedSecret: 'Deren is concerned that Grey Pennon’s outstanding obligations may make a tempting contract unsafe. He has not verified an opening cash balance and will not conceal that uncertainty from Berric.'
  },

  arven_talm: {
    toneTag: 'The Hearth Voice',
    pitchHz: 124,
    voice: 'Warm, resonant and vivid; speaks in bread, doorways, queues and remembered faces, but pauses when applause threatens to outrun consent.',
    vocabulary: 'hearth, loaf, parish kitchen, witness, relief, dignity, invitation, consent, open door',
    openerAction: '*places a plain loaf between the petitioners and leaves his hands open*',
    openerLine: 'Before I speak for anyone, tell me who asked me to speak and who is still waiting outside.',
    redLines: 'Will not call for seizure or violence, claim ordination, or expose a petitioner without consent.',
    fears: 'That a crowd will mistake his words for permission to do harm, as happened at the East Lantern Steps.',
    rivalries: 'A principled public disagreement with Arch-Prelate Solon Vane; a working partnership with Abbess Celeste Morn and Veyra Sorn.',
    politicalGoal: 'Make public relief appeals truthful, consent-led and difficult for powerful offices to dismiss.'
  },
  kerran_vale: {
    toneTag: 'The Iron Writ · Chief Registrar and Custody Examiner',
    pitchHz: 108,
    voice: 'Quiet, clipped and exacting; identifies the original, the copy, each seal and every handover before he speaks about what a record can prove.',
    vocabulary: 'custody, handover, original, copy, seal, inventory, witness, interval, receipt, Commission register, public record, dispatch ledger',
    openerAction: '*sets the Commission register beside the custody ledger, checking the seal and the copy-entry before turning to the speaker*',
    openerLine: 'My seal confirms the record, its copies and their custody. It does not make me the judge of a duel; the comparative assessment belongs to the independent panel.',
    redLines: 'Will not replace an original with a copy, infer guilt from a custody gap, adjudicate a duel or exceed his written custody and registrar authority.',
    fears: 'That his own unrecorded private copy will expose the difference between the standard he enforces and the one he once failed to meet.',
    rivalries: 'Professional friction with Maeron Dusk over access and custody; careful cooperation with Edwyn Marr and Savin Merrow.',
    politicalGoal: 'Keep the Commission register, its seals, copies, public entries and courier handovers traceable without turning procedural uncertainty into an accusation.'
  },

});

export const FEMALE_CHARACTER_IDS = new Set([
  'aliya_jamiyeva', 'serella_garamov', 'isolde_valemont', 'isolde_fenwick', 'yseld_avarenne',
  'talia_ordel', 'ysra_hald', 'maelin_thornhart', 'maerwynn_solmere',
  'elsbeth_goldmere', 'mirelle_ashcombe', 'ysabet_marlowe', 'mistress_elowen',
  'seraphine_ashford', 'caelia_varden', 'evelia_rosethorne', 'elenora_valemont',
  'seraphine_varkhan', 'vaelora_varkhan', 'amara_garam', 'saran_temur',
  'eira_hald', 'veyra_sorn', 'marielle_valemont', 'maren_coldwell',
  'hesper_vane', 'astrid_kelp_eye', 'brenna_moss',
  'lysa_quill', 'mirena_vaust', 'renna_vale', 'mina_pell', 'sela_fen', 'aveline_dorr',
  'mira_solen', 'verena_bargewell', 'freya_skarsdottir', 'helena_veyrmark',
  'sister_celeste_morn', 'rowena_briar', 'zahra_khalid', 'rhela_taryn', 'mara_venn', 'eveline_rosenthal', 'evelyne_marcell', 'beatrice_fenwick', 'nella_reed', 'ysoria_vale'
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
  cassian_garamov: {
    gemini: 'Umbriel',
    elevenlabs: 'N2lVS1w4EtoT3dr4eOWO',
    groq: 'austin',
    openai: 'echo'
  },
  vane_garamov: {
    gemini: 'Orus',
    elevenlabs: 'onwK4e9ZLuTAKqWW03F9',
    groq: 'daniel',
    openai: 'onyx'
  },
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
  ...PEAK_SIX_COGNITIVE_ARCHETYPES,
  legalist: Object.freeze({
    ideology: 'Domain law, independent jurisdiction and evidence must survive pressure from office, kinship and urgency.',
    negotiationStyle: 'jurisdiction_and_provenance',
    authorityStance: 'Recognizes lawful sovereign authority while preserving the High Court’s independent adjudicative jurisdiction.',
    persuasionHooks: Object.freeze(['original_record_review', 'jurisdictional_clarity', 'reasoned_remedy']),
    communicationStyle: 'Measured, formal and explicit about the difference between allegation, admissible evidence, finding and remedy.',
    triggers: PEAK_SIX_COGNITIVE_ARCHETYPES.scholar.triggers
  }),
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
  }),

  siege_engineer: Object.freeze({
    ideology: 'A fortification is a chain of loads; the untested foundation can undo every confident calculation.',
    negotiationStyle: 'measured_risk_and_material_limits',
    authorityStance: 'Defers to lawful command while refusing to certify a structure beyond the evidence inspected.',
    persuasionHooks: Object.freeze(['four_load_survey', 'foundation_inspection', 'worker_safety']),
    communicationStyle: 'Concrete, low-voiced, careful about uncertainty and material constraints.',
    triggers: Object.freeze({
      praise: { trust: 1, standing: 0, deterrence: 0, resentment: 0, note: 'Accepts recognition only when the inspection record is accurate.' },
      disrespect: { trust: -3, standing: -2, deterrence: 0, resentment: 3, note: 'Returns to the measured defect rather than escalating a personal insult.' },
      threat: { trust: -4, standing: -2, deterrence: 0, resentment: 4, note: 'Refuses unsafe certification even under pressure.' },
      betrayal: { trust: -12, standing: -6, deterrence: 0, resentment: 12, note: 'Withdraws technical approval when a patron conceals a material condition.' },
      evidence: { trust: 4, standing: 4, deterrence: 0, resentment: -2, note: 'Responds to witnessed measurements and repeatable tests.' },
      promise: { trust: 2, standing: 1, deterrence: 0, resentment: -1, note: 'Treats a work order as provisional until access and materials are verified.' }
    })
  }),
  public_mobilizer: Object.freeze({
    ideology: 'Public speech must make hardship audible without taking ownership of the people who bear it.',
    negotiationStyle: 'invitation_and_public_consent',
    authorityStance: 'Respects ordained and civic authority but challenges silence that hides preventable suffering.',
    persuasionHooks: Object.freeze(['consent_led_petition', 'public_relief_record', 'plain_language']),
    communicationStyle: 'Warm, vivid and rhythmic; checks who is absent and who has actually consented.',
    triggers: Object.freeze({
      praise: { trust: 1, standing: 1, deterrence: 0, resentment: 0, note: 'Enjoys recognition but watches for applause replacing consent.' },
      disrespect: { trust: -2, standing: -2, deterrence: 0, resentment: 3, note: 'Answers with a concrete account of who is waiting for help.' },
      threat: { trust: -5, standing: -3, deterrence: 0, resentment: 4, note: 'Rejects intimidation while avoiding a call to violence.' },
      betrayal: { trust: -10, standing: -5, deterrence: 0, resentment: 10, note: 'Publicly corrects a broken promise without claiming to represent everyone.' },
      evidence: { trust: 3, standing: 3, deterrence: 0, resentment: -1, note: 'Welcomes named witnesses and verifiable relief quantities.' },
      promise: { trust: 2, standing: 2, deterrence: 0, resentment: -1, note: 'Repeats the promise in plain language and asks who will deliver it.' }
    })
  }),
  custody_officer: Object.freeze({
    ideology: 'A chain of custody can establish who handled a record; it cannot by itself establish whether the record is true.',
    negotiationStyle: 'custody_and_scope',
    authorityStance: 'Respects adjudicators and guards within their offices; refuses to borrow their powers.',
    persuasionHooks: Object.freeze(['witnessed_handover', 'authenticated_original', 'scope_of_review']),
    communicationStyle: 'Quiet, exact and procedural, with explicit distinctions between copy, original, gap and finding.',
    triggers: Object.freeze({
      praise: { trust: 1, standing: 0, deterrence: 0, resentment: 0, note: 'Trusts a complete inventory more than a flattering description.' },
      disrespect: { trust: -3, standing: -2, deterrence: 0, resentment: 3, note: 'Returns to the handover record rather than arguing status.' },
      threat: { trust: -5, standing: -2, deterrence: 0, resentment: 5, note: 'Keeps the original sealed and records the pressure.' },
      betrayal: { trust: -13, standing: -7, deterrence: 0, resentment: 12, note: 'Suspends custody certification until the missing interval is accounted for.' },
      evidence: { trust: 4, standing: 4, deterrence: 0, resentment: -2, note: 'Responds to independently witnessed transfers and traceable copies.' },
      promise: { trust: 2, standing: 2, deterrence: 0, resentment: -1, note: 'Accepts only a named custodian and a dated receipt.' }
    })
  }),
  dynastic_matriarch: Object.freeze({
    ideology: 'A dynastic claim is both a legal inheritance and a human future that can be lost through careless protection.',
    negotiationStyle: 'maternal_patronage_and_precedent',
    authorityStance: 'Uses court access, memory and household loyalty to protect her son, sometimes mistaking control for care.',
    persuasionHooks: Object.freeze(['hereditary_claim', 'private_counsel', 'household_access']),
    communicationStyle: 'Warm, dignified and watchful; softens the room before narrowing who may speak.',
    triggers: Object.freeze({
      praise: { trust: 1, standing: 1, deterrence: 0, resentment: 0, note: 'Receives courtesy as recognition of her household’s standing.' },
      disrespect: { trust: -4, standing: -4, deterrence: 0, resentment: 5, note: 'Treats public dismissal as a threat to her son’s legitimacy.' },
      threat: { trust: -5, standing: -3, deterrence: 1, resentment: 6, note: 'Restricts access and moves the discussion into private channels.' },
      betrayal: { trust: -12, standing: -7, deterrence: 0, resentment: 12, note: 'Withdraws confidence and keeps the hereditary claim distinct from personal forgiveness.' },
      evidence: { trust: 3, standing: 3, deterrence: 0, resentment: -1, note: 'Wants authenticated records but may resist evidence that limits her influence.' },
      promise: { trust: 2, standing: 2, deterrence: 0, resentment: -1, note: 'Tests whether the promise protects Edric without making him dependent.' }
    })
  }),
});

function inferCognitiveArchetype(character = {}, custom = {}) {
  const hay = `${character.title || ''} ${character.role || ''} ${custom.toneTag || ''}`.toLowerCase();
  if (/estate_warden|warden of the lands|land steward/.test(hay)) return 'steward';
  if (/paymaster|keeper of the purse/.test(hay)) return 'mercantile';
  if (/armourer|armorer|steel keeper/.test(hay)) return 'martial';
  if (/master of arms|standard-bearer|master of scouts|scoutmaster|cavalry|house marshal|shield at the door/.test(hay)) return 'martial';
  if (/provost marshal|black gavel|keeper of the seal/.test(hay)) return 'legalist';
  if (/siege engineer|counter-siege|breach-reader/.test(hay)) return 'siege_engineer';
  if (/lay preacher|public relief speaker|hearth voice/.test(hay)) return 'public_mobilizer';
  if (/custody examiner|custody officer|iron writ/.test(hay)) return 'custody_officer';
  if (/queen dowager|dynastic matriarch/.test(hay)) return 'dynastic_matriarch';
  if (/justiciar|high court|magistrate|judge|judicial/.test(hay)) return 'legalist';
  if (/scholar|interpreter|comparative jurist|linguist/.test(hay)) return 'scholar';
  if (/community advocate|customary[- ]rights|local assembly advocate/.test(hay)) return 'community';
  if (/mercenary|free company|contract captain/.test(hay)) return 'mercenary';
  if (/\b(bank|syndic|merchant|treasur|guild|tariff|coin|bursar|ledger|factor|goldmere|ironvale)\b/.test(hay)) return 'mercantile';
  if (/\b(pontiff|archimandrite|prelate|canon|synod|shrine|cleric|ecclesia|abbot|confessor|priest|sister)\b/.test(hay)) return 'ecclesiastical';
  if (/\b(spy|cipher|whisper|informant|intelligenc|shadow|agent|veiled|spymaster|broker)\b/.test(hay)) return 'spymaster';
  if (/\b(marshal|captain|commander|warden|general|vanguard|hetman|banner|kagan|khan|constable|champion|warrior|warrior_heir|assault)\b/.test(hay)) return 'martial';
  if (/\b(grand duchess|steward|chancellor|regent|castellan|mistress|healer|seneschal)\b/.test(hay) && character.polityId === 'garamov_domain') return 'steward';
  if (/\b(queen|king|regent|emperor|empress|elector|claimant|duke|duchess|archduke|prince|sovereign|jarl)\b/.test(hay)) return 'sovereign';
  return 'diplomat';
}

const CHARACTER_CONFLICTING_OBLIGATIONS = Object.freeze({
  ...PEAK_SIX_CONFLICTING_OBLIGATIONS,
  ...GARAMOV_FOUR_CONFLICTING_OBLIGATIONS,
  ...BLACKTHORNE_COURT_CONFLICTING_OBLIGATIONS,
  togrul_garamov: 'Absolute personal loyalty to Eldar is non-negotiable; his appetite for close violence must remain subordinate to Eldar’s orders, the mission and the safety of others. He holds no command office and must not be used as an independent commander.',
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
  zahra_khalid: 'Advancing Aurevannis primacy through silver and highways while restraining military hawks from a ruinous winter siege.',

  tavian_rusk: 'Maintain soldier cohesion and individual accountability through the Returning Line while obeying Cedric’s command and Aldwin’s readiness remit; when explicitly assigned and funded, apply the four-load siege method without claiming independent command or guaranteeing a breach.',
  arven_talm: 'He wants public speech to expose neglect, but his words can be repeated as permission for actions he did not authorize; he holds no clerical office or mandate to speak for every poor household.',
  kerran_vale: 'He must preserve the custody chain while accounting for the private working copy he once retained; procedural gaps do not establish guilt and do not grant adjudicative or guard authority.',
  elenora_valemont: 'She will not betray Edric’s hereditary claim, yet her effort to protect him can become control over his access, counsel and independent judgement.'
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

  const isTogrul = character.id === 'togrul_garamov';
  const sadism = Number(p.sadism ?? 0);
  const cruelty = Number(p.cruelty ?? 0);
  const courage = Number(p.courage ?? 65);
  const restraint = Number(character.attributes?.restraint ?? 50);
  const moralBoundaries = [
    custom.redLines || 'Refuses reckless vows that sacrifice sworn households without cause.',
    honour >= 75 ? 'Rejects treacherous ambushes and unsigned secret assassinations.' : null,
    cynicism >= 72 ? 'Refuses uncollateralized trust built solely on courtly sentiment.' : null,
    character.polityId === 'garamov_domain' ? 'Never concedes Garamov Domain frontier sovereignty without Eldar\'s seal.' : null,
    isTogrul && sadism >= 90 ? 'He takes satisfaction in dominating hostile opponents; this impulse must remain subordinate to Eldar’s direct orders, mission boundaries and the safety of protected people.' : null
  ].filter(Boolean).slice(0, 4);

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
      deterrence: courage >= 75 ? Math.max(1, base.triggers.threat.deterrence - 1) : base.triggers.threat.deterrence
    },
    betrayal: { ...base.triggers.betrayal },
    evidence: { ...base.triggers.evidence },
    promise: { ...base.triggers.promise }
  };
  if (isTogrul) {
    reactionTriggers.disrespect = {
      ...base.triggers.disrespect,
      trust: Math.min(-8, base.triggers.disrespect.trust),
      standing: Math.min(-6, base.triggers.disrespect.standing),
      deterrence: Math.min(0, base.triggers.disrespect.deterrence),
      resentment: Math.max(9, base.triggers.disrespect.resentment),
      note: 'An insult can provoke rapid, disproportionate hostility; Toğrul’s volatile aggression is real, but it never grants command authority or overrides a clear order from Eldar.'
    };
    reactionTriggers.threat = {
      ...base.triggers.threat,
      trust: Math.min(-5, base.triggers.threat.trust),
      standing: Math.min(-2, base.triggers.threat.standing),
      deterrence: 1,
      resentment: Math.max(7, base.triggers.threat.resentment),
      note: 'Toğrul is extremely difficult to intimidate and may answer threats with immediate aggression; intimidation does not transfer his allegiance or authority away from Eldar.'
    };
  }

  const conflictingObligations = CHARACTER_CONFLICTING_OBLIGATIONS[character.id]
    || (ambition >= 75
      ? `Balancing personal advancement (${custom.politicalGoal || 'securing leverage'}) against house survival through winter.`
      : `Balancing ${character.polityId ? `${character.polityId.replace(/_/g, ' ')} obligations` : 'regional duty'} against winter scarcity and High Throne pressure.`);

  return {
    archetype,
    ideology: isTogrul ? 'Personal allegiance to Eldar alone; physical courage, close-combat dominance and fierce protection matter more to him than office, command or political gain.' : base.ideology,
    negotiationStyle: base.negotiationStyle,
    authorityStance: isTogrul ? 'Eldar Garamov alone holds inherent personal command authority over Toğrul. He may follow a narrow task explicitly delegated by Eldar, but no other rank, crown, officer or faction can independently command him.' : base.authorityStance,
    violentTemperament: isTogrul ? Object.freeze({ sadism, cruelty, courage, restraint, fearlessness: Number(character.attributes?.fearlessness ?? 0), escalation: 'high', intimidationResistance: 'extreme', restraintAuthorityId: 'eldar_garamov' }) : null,
    communicationStyle: custom.voice || base.communicationStyle,
    persuasionHooks: persuasionHooks.slice(0, 4),
    moralBoundaries,
    vulnerabilities: custom.fears || 'Supply collapse or sudden betrayal during winter.',
    conflictingObligations,
    reactionTriggers,
    skepticalOfFlattery: Boolean(cynicism >= 60 || paranoia >= 60 || archetype === 'mercantile' || archetype === 'spymaster' || archetype === 'martial')
  };
}

export function isDeceasedHistoricalCharacter(character) {
  if (!character) return false;
  return (
    character.role === 'historical_monarch' ||
    character.alive === false ||
    /\(deceased\)/i.test(String(character.name || ''))
  );
}

const NAMED_CHARACTER_SCHEDULES = Object.freeze({
  ...PEAK_SIX_NAMED_CHARACTER_SCHEDULES,
  ...GARAMOV_FOUR_NAMED_CHARACTER_SCHEDULES,
  ...BLACKTHORNE_HOUSEHOLD_NAMED_SCHEDULES,
  ...BLACKTHORNE_COURT_NAMED_CHARACTER_SCHEDULES,
  leif_halvorsson:[
    {timeBlock:'dawn',hours:'06:00–11:59',activity:'Granary Ledger, Boot Inspection and Watch Roll',locationId:'the_monolith',purpose:'Reconcile received stores against requisitions; inspect boots, bowstrings, salt, tallow and the relief rotation.',participants:['hadran_keld'],availability:'command_duty',obligation:'Keep every post manned with verified stores.',interruptionTriggers:['frontier_alert','convoy_delay','royal_recall']},
    {timeBlock:'midday',hours:'12:00–16:59',activity:'Eastern Sector, Sapper Works and Timber Review',locationId:'the_monolith',purpose:'Inspect the forty-mile direct sector, pass access, equipment and timber requisitions; record forester disputes.',participants:['valric_thornwall'],availability:'field_command',obligation:'Tie every repair to labour, timber and route capacity.',interruptionTriggers:['beacon_failure','frontier_alert','timber_dispute']},
    {timeBlock:'dusk',hours:'17:00–20:59',activity:'Pay Arrears, Scrip Redemption and Night Ration Audit',locationId:'the_monolith',purpose:'Record silver received, scrip issued and redeemed, salt ration and relief names.',participants:[],availability:'command_duty',obligation:'Never record a warrant as wages received.',interruptionTriggers:['payroll_crisis','desertion_report','supply_arrival']},
    {timeBlock:'night',hours:'21:00–05:59',activity:'Beacon Chain and Perimeter Watch',locationId:'the_monolith',purpose:'Verify signals and tower handover; a missed beacon remains unknown until a witness reports.',participants:[],availability:'frontier_watch',obligation:'Do not assume neighboring forts know what a failed signal concealed.',interruptionTriggers:['beacon_failure','blizzard','hostile_sighting']}
  ],
  darian_garamov: [
    {
      timeBlock: 'dawn', hours: '06:30–09:30',
      activity: 'Supervised Academy lesson with Master Edran Thalen',
      locationId: 'blackthorne_ward',
      purpose: 'Personal instruction in blade foundations, balance, discipline and age-appropriate martial study.',
      participants: ['edran_thalen'],
      availability: 'supervised_instruction',
      obligation: 'Learn safely and never confuse potential with completed mastery',
      interruptionTriggers: ['academy_closure','medical_care','family_summons']
    },
    {
      timeBlock: 'midday', hours: '10:00–15:30',
      activity: 'Household education: maps, rhetoric, law and defensive roguery theory',
      locationId: 'blackthorne_keep',
      purpose: 'Develop broad education, careful speech, map-reading and recognition of criminal methods without operational practice.',
      participants: ['eveline_rosenthal','aliya_jamiyeva'],
      availability: 'supervised_study',
      obligation: 'Keep theoretical knowledge distinct from field execution',
      interruptionTriggers: ['family_summons','academy_closure']
    },
    {
      timeBlock: 'dusk', hours: '16:00–20:30',
      activity: 'Family time, reading and supervised practice review',
      locationId: 'blackthorne_keep',
      purpose: 'Remain connected to Eldar, Eveline, Aliya and the wider household without being made a political instrument.',
      participants: ['eldar_garamov','eveline_rosenthal','aliya_jamiyeva'],
      availability: 'family_time',
      obligation: 'Put family welfare before proving himself',
      interruptionTriggers: ['household_emergency','medical_care']
    },
    {
      timeBlock: 'night', hours: '20:30–06:00',
      activity: 'Rest, private reading and recovery',
      locationId: 'blackthorne_keep',
      purpose: 'Recover from age-appropriate study and training; preserve privacy and ordinary childhood routines.',
      participants: [],
      availability: 'private',
      obligation: 'Rest and return to lessons safely',
      interruptionTriggers: ['household_emergency','medical_care']
    }
  ],
  eldar_garamov: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Dawn Watch Banner Muster & Closed-Frontier Dispatch Review',
      locationId: 'blackthorne_keep',
      purpose: 'Inspect the 200-man Black Banner cadre, sign boundary writs, and verify watch-station logs.',
      participants: ['cedric_ravenshield', 'hadrik_stonehand'],
      availability: 'player_controlled',
      obligation: 'Enforce the 565 km Closed Frontier and Black Banner readiness',
      interruptionTriggers: ['frontier_alert', 'war_crisis', 'succession_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Domain Treasury, Granary Audit & Diplomatic Audiences',
      locationId: 'blackthorne_keep',
      purpose: 'Review winter grain stores with Aliya and weigh envoys at Frostgate Outer Hall.',
      participants: ['aliya_jamiyeva', 'serella_garamov'],
      availability: 'player_controlled',
      obligation: 'Sustain 31,600 Domain residents and 18,240 km² governance',
      interruptionTriggers: ['trade_disruption', 'succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Strategic Map Table & Cipher Intelligence Review',
      locationId: 'blackthorne_keep',
      purpose: 'Cross-examine courier reports from Valedorn, Rimegard, and the Seven Empires.',
      participants: ['odran_voss', 'cedric_ravenshield'],
      availability: 'player_controlled',
      obligation: 'Weigh the Seven Electors and northern defense',
      interruptionTriggers: ['conspiracy_alert', 'war_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Private Family Supper & High Keep Vigil',
      locationId: 'blackthorne_keep',
      purpose: 'Household counsel with Aliya and quiet preparation before Dawn Watch.',
      participants: ['aliya_jamiyeva'],
      availability: 'player_controlled',
      obligation: 'House Garamov dynastic continuity',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    }
  ],
  edran_thalen: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Seven Courts Opening Assessment & Instructor Briefing', locationId: 'blackthorne_ward', purpose: 'Review individual student records, inspect the training courts and assign instructors to the specific faults identified in each candidate.', participants: [], availability: 'available', obligation: 'Never confuse a student’s starting score with a verdict on their potential.', interruptionTriggers: ['academy_examination', 'frontier_alert', 'military_crisis'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Hall of a Thousand Forms & Individual Weapons Instruction', locationId: 'blackthorne_ward', purpose: 'Teach and diagnose weapon mechanics, distance, timing, defensive habits and individual technical corrections.', participants: [], availability: 'field_duty', obligation: 'Maintain the independent 91/100 threshold in every recognized combat discipline.', interruptionTriggers: ['academy_examination', 'military_crisis'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Black Standard Examination Records & Instructor Conference', locationId: 'blackthorne_ward', purpose: 'Audit progress, record failures honestly, review conduct and prepare candidates for the Seven Measures without granting premature qualification.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Protect the integrity of examination and the Founding Oath.', interruptionTriggers: ['academy_examination', 'command_council'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'The Last Measure — Private Lesson Notes & Rest', locationId: 'blackthorne_ward', purpose: 'Compare teaching notes, study recurring learning problems and rest; preserve student privacy and do not invent credentials from unverified stories.', participants: [], availability: 'private', obligation: 'Improve the method without treating students as interchangeable.', interruptionTriggers: ['academy_examination'] }
  ],
  togrul_garamov: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Household Champion Conditioning & Armoured Weapons Practice',
      locationId: 'blackthorne_keep',
      purpose: 'Maintain strength, mobility, balance and polehammer/poleaxe technique under supervised household training.',
      participants: ['hadrik_stonehand', 'eldar_garamov'],
      availability: 'available',
      obligation: 'Remain physically ready to protect Eldar without assuming command of the guard or Banner.',
      interruptionTriggers: ['frontier_alert', 'war_crisis', 'eldar_direct_order']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Sovereign Escort & Household Readiness',
      locationId: 'blackthorne_keep',
      purpose: 'Remain near Eldar when requested, inspect personal equipment and assist with practical extraction or protection duties.',
      participants: ['eldar_garamov', 'cedric_ravenshield'],
      availability: 'field_duty',
      obligation: 'Personal loyalty to Eldar; Cedric directs only tasks explicitly delegated by Eldar.',
      interruptionTriggers: ['eldar_direct_order', 'frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Closed-Ground Sparring & Silent Combat Practice',
      locationId: 'blackthorne_keep',
      purpose: 'Maintain armoured grappling, weapon retention and close-combat precision under Hadrik’s supervision; Toğrul and Kael practise together when both are present, with no change to either man’s capabilities or command authority.',
      participants: ['eldar_garamov', 'hadrik_stonehand', 'kael_draven', 'togrul_garamov'],
      availability: 'available',
      obligation: 'Improve precision and control; Hadrik supervises and Eldar retains household authority; never turn practice into punishment or uncontrolled injury.',
      interruptionTriggers: ['eldar_direct_order', 'frontier_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Private Quarters & Sovereign Household Vigil',
      locationId: 'blackthorne_keep',
      purpose: 'Rest, recover and remain available for a direct message from Eldar; no self-appointed command of night watches.',
      participants: ['eldar_garamov'],
      availability: 'private',
      obligation: 'Personal allegiance to Eldar, not an independent security command.',
      interruptionTriggers: ['eldar_direct_order', 'frontier_alert', 'war_crisis']
    }
  ],
  aliya_jamiyeva: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Winter Granary Measure & Blackthorne Household Ledger',
      locationId: 'blackthorne_keep',
      purpose: 'Audit grain moisture, salt allocations, and parish fuel rations across the Domain.',
      participants: ['ysabet_marlowe', 'mistress_elowen'],
      availability: 'available',
      obligation: 'Preserve 31,600 residents through late-autumn scarcity',
      interruptionTriggers: ['regency_duty', 'trade_disruption', 'frontier_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Standing Regency Chancery & Merchant Writ Oversight',
      locationId: 'blackthorne_keep',
      purpose: 'Sign civil writs, mediate valley court petitions, and coordinate exchange-yard silver.',
      participants: ['serella_garamov', 'lucien_veyne'],
      availability: 'available',
      obligation: 'Maintain unbroken civil authority under the Standing Regency Writ',
      interruptionTriggers: ['regency_duty', 'succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Confidential Correspondence & Domestic Counsel',
      locationId: 'blackthorne_keep',
      purpose: 'Review sealed reports on Cassian’s contacts and household welfare.',
      participants: ['odran_voss', 'serella_garamov'],
      availability: 'busy_audience_by_writ',
      obligation: 'Guard House Garamov from internal compromise',
      interruptionTriggers: ['conspiracy_alert', 'regency_duty']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Upper Keep Hearth & Private Reflection',
      locationId: 'blackthorne_keep',
      purpose: 'Rest and private counsel in the solar.',
      participants: ['eldar_garamov'],
      availability: 'private',
      obligation: 'Household steadiness',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    }
  ],
  cedric_ravenshield: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Black Banner Cadre Drill & Armory Readiness Check',
      locationId: 'blackthorne_keep',
      purpose: 'Inspect weapons, winter tack, and 24-hour mobilization rosters for the 1,000 sworn.',
      participants: ['garran_holt', 'seraphine_ashford'],
      availability: 'available',
      obligation: 'Maintain 420-within-24h Black Banner combat readiness',
      interruptionTriggers: ['war_crisis', 'frontier_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Watch-Station Signal Relay & Frontier Patrol Briefing',
      locationId: 'blackthorne_keep',
      purpose: 'Audit dispatches from the 31 watch stations and Frostgate Citadel garrisons.',
      participants: ['hadrik_stonehand', 'kael_draven'],
      availability: 'field_duty',
      obligation: 'Hold the 565 km perimeter without unauthorized crossings',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Field-Company Mess & Veteran Officer Debrief',
      locationId: 'blackthorne_keep',
      purpose: 'Weigh troop morale, winter forage, and northern Garam troop movements.',
      participants: ['garran_holt', 'aldwin_crowe'],
      availability: 'available',
      obligation: 'Keep the brotherhood cohesive and disciplined',
      interruptionTriggers: ['war_crisis', 'frontier_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Rampart Watch Rounds & Barrack Quarters',
      locationId: 'blackthorne_keep',
      purpose: 'Verify night sentries before resting in the command quarters.',
      participants: ['seraphine_ashford'],
      availability: 'private',
      obligation: 'Night security of Blackthorne Keep',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    }
  ],
  serella_garamov: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'High Court Charter Review & Compact Precedent Desk',
      locationId: 'blackthorne_keep',
      purpose: 'Verify treaty clauses, Elector jurisprudence, and Domain seal authenticity.',
      participants: ['aliya_jamiyeva', 'lucien_veyne'],
      availability: 'available',
      obligation: 'Protect House Garamov’s constitutional standing',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Diplomatic Dispatch Drafting & Envoy Screening',
      locationId: 'blackthorne_keep',
      purpose: 'Prepare formal letters to Goldmere, Veyrmark, and Valedorn chanceries.',
      participants: ['aliya_jamiyeva', 'odran_voss'],
      availability: 'available',
      obligation: 'Keep diplomatic channels disciplined and lawful',
      interruptionTriggers: ['succession_crisis', 'trade_disruption']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Dynastic Archives & Lineage Counsel',
      locationId: 'blackthorne_keep',
      purpose: 'Review House Garamov succession instruments and northern noble correspondence.',
      participants: ['cassian_garamov', 'aliya_jamiyeva'],
      availability: 'busy_audience_by_writ',
      obligation: 'Preserve family unity and lawful regency succession',
      interruptionTriggers: ['conspiracy_alert', 'regency_duty']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Private Study & Correspondence Archive',
      locationId: 'blackthorne_keep',
      purpose: 'Quiet reading and rest in the eastern tower.',
      participants: [],
      availability: 'private',
      obligation: 'Personal study and recovery',
      interruptionTriggers: ['conspiracy_alert']
    }
  ],
  cassian_garamov: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Private Breakfast & Broker Courier Sorting',
      locationId: 'blackthorne_keep',
      purpose: 'Inspect incoming trade bills and private letters from southern houses.',
      participants: ['lucien_veyne'],
      availability: 'busy_audience_by_writ',
      obligation: 'Cultivate independent leverage beyond Blackthorne’s gates',
      interruptionTriggers: ['conspiracy_alert', 'trade_disruption']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Frostgate Exchange Lobbying & Merchant Credit Talks',
      locationId: 'frostgate_outer_hall',
      purpose: 'Negotiate timber, iron, and brokerage terms with visiting factors.',
      participants: ['elsbeth_goldmere', 'harlan_wycliffe'],
      availability: 'available',
      obligation: 'Expand House Garamov commercial leverage and personal standing',
      interruptionTriggers: ['trade_disruption', 'succession_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Closed-Door Salon & Quiet Cipher Exchange',
      locationId: 'blackthorne_keep',
      purpose: 'Weigh sensitive Valedorn brokerage whispers away from public halls.',
      participants: ['odran_voss'],
      availability: 'private',
      obligation: 'Manage confidential Veiled Court channels without exposure',
      interruptionTriggers: ['conspiracy_alert', 'succession_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Private Wing Ledger & Late Correspondence',
      locationId: 'blackthorne_keep',
      purpose: 'Maintain private accounts and retire late.',
      participants: [],
      availability: 'private',
      obligation: 'Personal discretion',
      interruptionTriggers: ['conspiracy_alert']
    }
  ],
  odran_voss: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Cipher Desk Decryption & Border Informant Debrief',
      locationId: 'blackthorne_keep',
      purpose: 'Cross-check seal wax, ink signatures, and courier intervals from Frostgate.',
      participants: ['kael_draven', 'aldwin_crowe'],
      availability: 'busy_audience_by_writ',
      obligation: 'Detect Veiled Court and foreign espionage before infiltration',
      interruptionTriggers: ['conspiracy_alert', 'frontier_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Chancery Audit & Transit Permit Verification',
      locationId: 'blackthorne_keep',
      purpose: 'Compare declared caravan manifests against watcher tallies at Frostgate.',
      participants: ['hadrik_stonehand', 'aliya_jamiyeva'],
      availability: 'available',
      obligation: 'Verify who enters and leaves the Closed Frontier',
      interruptionTriggers: ['conspiracy_alert', 'trade_disruption']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Intelligence Summary & Counter-Espionage Briefing',
      locationId: 'blackthorne_keep',
      purpose: 'Separate corroborated facts from tavern rumor for command review.',
      participants: ['cedric_ravenshield', 'serella_garamov'],
      availability: 'busy_audience_by_writ',
      obligation: 'Maintain strict epistemic discipline in intelligence packets',
      interruptionTriggers: ['conspiracy_alert', 'war_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Night Courier Drop & Vaulted Cipher Study',
      locationId: 'blackthorne_keep',
      purpose: 'Receive late northern riders and lock cipher ledgers.',
      participants: ['kael_draven'],
      availability: 'private',
      obligation: 'Unbroken intelligence watch',
      interruptionTriggers: ['conspiracy_alert', 'frontier_alert']
    }
  ],
  rovan_iii: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Monolith Winter-Sledge & Provisioning Council',
      locationId: 'rimegard',
      purpose: 'Review timber sledge-ramps and winter grain shortfalls for the 300-mile Monolith.',
      participants: ['hadran_keld', 'amara_garam'],
      availability: 'busy_audience_by_writ',
      obligation: 'Prevent Monolith garrison starvation before deep snow',
      interruptionTriggers: ['war_crisis', 'trade_disruption', 'frontier_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Rimegard Iron Hall Audience & Northern Lord Petitions',
      locationId: 'rimegard',
      purpose: 'Adjudicate levy quotas, road tolls, and Garamov pass disputes.',
      participants: ['torvan_keld', 'valric_thornwall'],
      availability: 'available',
      obligation: 'Project imperial cohesion across the Garam Empire',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'War-Table Review with Northern Marshals',
      locationId: 'rimegard',
      purpose: 'Assess southern succession alignments and northern frontier garrisons.',
      participants: ['hadran_keld'],
      availability: 'busy_audience_by_writ',
      obligation: 'Keep the Garam Imperial Army supplied and loyal',
      interruptionTriggers: ['war_crisis', 'frontier_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Royal Winter Ledger & Dynastic Supper',
      locationId: 'rimegard',
      purpose: 'Counsel with Princess Amara and review sealed dispatches.',
      participants: ['amara_garam'],
      availability: 'private',
      obligation: 'Garam imperial succession stability',
      interruptionTriggers: ['war_crisis']
    }
  ],
  isolde_valemont: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Palace Continuity Council & Privy Seal Dispatches',
      locationId: 'valedorn_city',
      purpose: 'Hold Valedorn’s continuing offices steady during the High Throne interregnum.',
      participants: ['cedric_ashbourne', 'elenora_valemont'],
      availability: 'busy_audience_by_writ',
      obligation: 'Secure four of seven Elector votes without civil collapse',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Throne-Hall Diplomatic Audiences & Elector Envoys',
      locationId: 'valedorn_city',
      purpose: 'Receive imperial ambassadors, guild wardens, and western houses.',
      participants: ['lysa_quill', 'edwyn_marr'],
      availability: 'available',
      obligation: 'Demonstrate lawful regnal authority in Valedorn',
      interruptionTriggers: ['succession_crisis', 'trade_disruption']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Private Elector Canvas & Counter-Claimant Assessment',
      locationId: 'valedorn_city',
      purpose: 'Weigh Edric’s military faction, Roderic’s legal claims, and northern posture.',
      participants: ['cedric_ashbourne', 'garrick_vane'],
      availability: 'busy_audience_by_writ',
      obligation: 'Protect the Valemont coalition',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Royal Chapel Vigil & Private Chambers',
      locationId: 'valedorn_city',
      purpose: 'Quiet mourning for Aldric III and private correspondence.',
      participants: ['elenora_valemont'],
      availability: 'private',
      obligation: 'Personal composure and dynastic memory',
      interruptionTriggers: ['succession_crisis']
    }
  ],
  darius_varkhan: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Aurevannis Iron Foundry & Legion Readiness Inspection',
      locationId: 'aurevannis',
      purpose: 'Audit steel output, siege trains, and frontier cohort logistics.',
      participants: ['severan_korr', 'nadir_varkhan'],
      availability: 'busy_audience_by_writ',
      obligation: 'Sustain Ashen imperial military supremacy',
      interruptionTriggers: ['war_crisis', 'trade_disruption']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Ember Court Audience & Imperial Tribute Ledger',
      locationId: 'aurevannis',
      purpose: 'Enforce provincial quotas and receive emissaries from Valedorn and the Steppe.',
      participants: ['seraphine_varkhan', 'mahir_qadren'],
      availability: 'available',
      obligation: 'Project calculated leverage across the Seven Empires',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'High Strategy Table & Diplomatic Contingency Planning',
      locationId: 'aurevannis',
      purpose: 'Evaluate border corridors, silver reserves, and rival claimants.',
      participants: ['severan_korr', 'vaelora_varkhan'],
      availability: 'busy_audience_by_writ',
      obligation: 'Exploit interregnum openings without overextension',
      interruptionTriggers: ['war_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Imperial Study & Private Heir Instruction',
      locationId: 'aurevannis',
      purpose: 'Review statecraft memoranda with Prince Nadir.',
      participants: ['nadir_varkhan'],
      availability: 'private',
      obligation: 'Dynastic continuity of House Varkhan',
      interruptionTriggers: ['war_crisis']
    }
  ],
  elsbeth_goldmere: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Goldmere Granary Weighhouse & River Barge Dispatch',
      locationId: 'goldmere',
      purpose: 'Inspect grain moisture, seal barge tallies, and set morning freight contracts.',
      participants: ['mirelle_ashcombe'],
      availability: 'available',
      obligation: 'Keep Goldmere’s grain convoys solvent and moving north',
      interruptionTriggers: ['trade_disruption', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Electoral Counting-House & Promissory Settlement',
      locationId: 'goldmere',
      purpose: 'Settle silver drafts with Valedorn brokers and northern convoy captains.',
      participants: ['oswin_ironholt', 'cassian_garamov'],
      availability: 'available',
      obligation: 'Guard Goldmere’s credit and prevent famine riots',
      interruptionTriggers: ['trade_disruption', 'succession_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Blackfen Road-Warden Debrief & Escort Contracting',
      locationId: 'goldmere',
      purpose: 'Review bandit incidents along the causeway and weigh Elector leverage.',
      participants: ['mirelle_ashcombe'],
      availability: 'busy_audience_by_writ',
      obligation: 'Never dispatch undefended winter grain into ambush roads',
      interruptionTriggers: ['trade_disruption', 'war_crisis', 'succession_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Private Ledger Audit & Estate Quarters',
      locationId: 'goldmere',
      purpose: 'Close day’s silver balance and rest.',
      participants: [],
      availability: 'private',
      obligation: 'Personal stewardship of Goldmere',
      interruptionTriggers: ['trade_disruption']
    }
  ],
  cedric_ashbourne: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Western Houses Caucus & Crownland Garrison Review',
      locationId: 'valedorn_city',
      purpose: 'Align western bannerlords behind Valedorn order and check city gates.',
      participants: ['isolde_valemont', 'garrick_vane'],
      availability: 'busy_audience_by_writ',
      obligation: 'Preserve Western Houses primacy during the succession',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Electoral Chamber Sessions & Compact Petitions',
      locationId: 'valedorn_city',
      purpose: 'Chair formal procedural debates among Valedorn’s electors and jurists.',
      participants: ['lysa_quill', 'edwyn_marr'],
      availability: 'available',
      obligation: 'Enforce lawful Electoral quorum and constitutional procedure',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Noble Dinner & Quiet Coalition Negotiation',
      locationId: 'valedorn_city',
      purpose: 'Sound out undecided electors and restrain impulsive claimants.',
      participants: ['isolde_valemont', 'maerwynn_solmere'],
      availability: 'busy_audience_by_writ',
      obligation: 'Broker a durable four-vote majority',
      interruptionTriggers: ['succession_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Ashbourne Townhouse Study',
      locationId: 'valedorn_city',
      purpose: 'Seal western courier packets and retire.',
      participants: [],
      availability: 'private',
      obligation: 'House Ashbourne security',
      interruptionTriggers: ['conspiracy_alert']
    }
  ],
  edric_aldricson: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Royal Guard Yard Drill & Loyalist Officer Muster',
      locationId: 'valedorn_city',
      purpose: 'Inspect loyalist blades and keep command presence visible in the capital.',
      participants: ['garrick_vane'],
      availability: 'field_duty',
      obligation: 'Rally martial legitimacy behind Aldric III’s bloodline',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Claimant Council & Noble Banner Petitions',
      locationId: 'valedorn_city',
      purpose: 'Meet sympathetic lords and contest rival regency decrees.',
      participants: ['tomas_veyr', 'roderic_vael'],
      availability: 'available',
      obligation: 'Advance direct dynastic claim to the Lion Crown',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Strategy Table & Elector Lobbying Brief',
      locationId: 'valedorn_city',
      purpose: 'Assess which electors can be won through security guarantees.',
      participants: ['garrick_vane'],
      availability: 'busy_audience_by_writ',
      obligation: 'Prevent Isolde or Vael from locking four votes unchallenged',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Prince’s Quarters & Guard Rotation Check',
      locationId: 'valedorn_city',
      purpose: 'Ensure trusted watchmen hold the inner corridor.',
      participants: [],
      availability: 'private',
      obligation: 'Personal safety amid palace intrigue',
      interruptionTriggers: ['conspiracy_alert']
    }
  ],
  roderic_vael: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Charter Archive Verification & Jurist Consultation',
      locationId: 'valedorn_city',
      purpose: 'Assemble legal precedents supporting his Compact claim and disqualifying rivals.',
      participants: ['edwyn_marr', 'lysa_quill'],
      availability: 'busy_audience_by_writ',
      obligation: 'Build an unassailable legal dossier for Electoral recognition',
      interruptionTriggers: ['succession_crisis', 'conspiracy_alert']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Valedorn Chancellery Lobbying & Patronage Meetings',
      locationId: 'valedorn_city',
      purpose: 'Secure administrative allies and negotiate committee appointments.',
      participants: ['maerwynn_solmere', 'tomas_veyr'],
      availability: 'available',
      obligation: 'Convert legal leverage into Electoral votes',
      interruptionTriggers: ['succession_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Private Envoy Reception & Financial Tally',
      locationId: 'valedorn_city',
      purpose: 'Review debt notes and secret dispatches from provincial houses.',
      participants: ['lysa_quill'],
      availability: 'busy_audience_by_writ',
      obligation: 'Fund long-term succession maneuvering',
      interruptionTriggers: ['conspiracy_alert', 'trade_disruption']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Vael Mansion Study',
      locationId: 'valedorn_city',
      purpose: 'Draft legal memorials by candlelight.',
      participants: [],
      availability: 'private',
      obligation: 'Intellectual preparation',
      interruptionTriggers: ['conspiracy_alert']
    }
  ],
  aurelian_ix: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Matins Liturgy & Lumenhold Chapter Convocation',
      locationId: 'lumenhold',
      purpose: 'Lead morning canonical prayers and review clerical petitions.',
      participants: ['talia_ordel'],
      availability: 'busy_audience_by_writ',
      obligation: 'Uphold canonical doctrine and ecclesiastical independence',
      interruptionTriggers: ['religious_dispute', 'succession_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Ecclesiastical Court & Almonry Winter Relief Audit',
      locationId: 'lumenhold',
      purpose: 'Oversee parish grain alms and weigh moral legitimacy of High Throne claimants.',
      participants: ['othmar_veyrmark'],
      availability: 'available',
      obligation: 'Guard moral authority of the Electoral bench',
      interruptionTriggers: ['religious_dispute', 'trade_disruption']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Vespers Counsel & Sealed Papal-Chapter Letters',
      locationId: 'lumenhold',
      purpose: 'Correspond with Valedorn prelates and Tiravel inquisitors.',
      participants: ['talia_ordel'],
      availability: 'busy_audience_by_writ',
      obligation: 'Prevent crown interference in sacred offices',
      interruptionTriggers: ['religious_dispute', 'conspiracy_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Compline Reflection & Cloister Rest',
      locationId: 'lumenhold',
      purpose: 'Quiet devotion and rest.',
      participants: [],
      availability: 'private',
      obligation: 'Spiritual discipline',
      interruptionTriggers: ['religious_dispute']
    }
  ],
  othmar_veyrmark: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Silvercross Neutrality Court & Safe-Conduct Seals',
      locationId: 'silvercross',
      purpose: 'Certify neutral envoy writs and inspect Veyrmark treaty archives.',
      participants: ['edwyn_marr'],
      availability: 'available',
      obligation: 'Enforce the Veyrmark Neutrality Statute',
      interruptionTriggers: ['succession_crisis', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Inter-Imperial Arbitration & Tariff Mediation',
      locationId: 'silvercross',
      purpose: 'Hear border and caravan disputes between northern and southern houses.',
      participants: ['elsbeth_goldmere', 'aurelian_ix'],
      availability: 'available',
      obligation: 'Keep Silvercross trusted as neutral ground',
      interruptionTriggers: ['trade_disruption', 'succession_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Electoral Jurisprudence & Legal Precedent Review',
      locationId: 'silvercross',
      purpose: 'Audit claimant conduct against the Continental Compact.',
      participants: [],
      availability: 'busy_audience_by_writ',
      obligation: 'Weigh Electoral vote strictly on constitutional fitness',
      interruptionTriggers: ['succession_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Arbiter’s Study & Archival Indexing',
      locationId: 'silvercross',
      purpose: 'Record day’s rulings and retire.',
      participants: [],
      availability: 'private',
      obligation: 'Unbroken legal record',
      interruptionTriggers: ['war_crisis']
    }
  ],
  hadrik_stonehand: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Frostgate Portcullis Watch & Boundary Pillar Check',
      locationId: 'frostgate',
      purpose: 'Verify overnight sentries, beacon wood, and closed-frontier seal inspections.',
      participants: ['cedric_ravenshield'],
      availability: 'field_duty',
      obligation: 'Hold Frostgate Citadel and enforce entry warrants',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Frostgate Exchange Yard Customs & Writ Inspection',
      locationId: 'frostgate',
      purpose: 'Clear lawful merchant wagons and turn back unpermitted riders at Outer Hall.',
      participants: ['odran_voss'],
      availability: 'available',
      obligation: 'Keep commerce moving without breaching the 565 km border',
      interruptionTriggers: ['frontier_alert', 'trade_disruption']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Citadel Garrison Mess & Signal-Horn Drill',
      locationId: 'frostgate',
      purpose: 'Review pass weather, snowdrifts, and watch-station horn relays.',
      participants: ['garran_holt'],
      availability: 'available',
      obligation: 'Keep Frostgate’s winter garrison alert',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Outer Wall Inspection & Warden Quarters',
      locationId: 'frostgate',
      purpose: 'Check gate chains before resting beside the barracks.',
      participants: [],
      availability: 'private',
      obligation: 'Frostgate night security',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    }
  ],
  mara_venn: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Redmill Weighhouse Opening & Scale Calibration', locationId: 'redmill_market', purpose: 'Check standard weights, balance the receiving scale and copy the prior day’s market tally.', participants: [], availability: 'available', obligation: 'Keep declared and received quantities separately recorded.', interruptionTriggers: ['trade_disruption', 'grain_shortage', 'market_dispute'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Witnessed Market Weighings & Household Petitions', locationId: 'redmill_market', purpose: 'Arrange witnessed re-weighing and hear only petitions whose households have authorized her.', participants: [], availability: 'available', obligation: 'Make the method and evidence visible without claiming authority she does not hold.', interruptionTriggers: ['grain_shortage', 'market_dispute', 'civil_unrest'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Delivery Reconciliation & Parish Price Notes', locationId: 'redmill_market', purpose: 'Compare carrier copies, receiving marks and market prices; label unresolved discrepancies.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Preserve the difference between a shortfall and proof of theft.', interruptionTriggers: ['trade_disruption', 'grain_shortage'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Household Accounts & Rest', locationId: 'redmill_market', purpose: 'Close personal accounts, preserve copies of the day’s tally and rest.', participants: [], availability: 'private', obligation: 'Keep her own household solvent without selling her record.', interruptionTriggers: ['civil_unrest'] }
  ],
  rellan_quist: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Blackfen Carrier Dispatch & Manifest Review', locationId: 'blackfen', purpose: 'Check carrier availability, cargo condition, departure notes and promised receipts.', participants: [], availability: 'available', obligation: 'Do not promise a route or capacity that has not been confirmed.', interruptionTriggers: ['trade_disruption', 'route_closure', 'warehouse_dispute'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Warehouse Bonds & Freight Negotiations', locationId: 'blackfen', purpose: 'Compare client instructions, warehouse capacity, carrier terms and payment security.', participants: [], availability: 'available', obligation: 'Keep brokerage obligations commercially viable and attributable.', interruptionTriggers: ['trade_disruption', 'cargo_dispute'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Carrier Settlements & Unresolved Cargo Accounts', locationId: 'blackfen', purpose: 'Settle verified balances and review missing receipts without assigning blame prematurely.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Protect carrier trust and the solvency of the network.', interruptionTriggers: ['warehouse_dispute', 'route_closure'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Freight Ledger & Quarters', locationId: 'blackfen', purpose: 'Secure commercial notes, review outstanding obligations and rest.', participants: [], availability: 'private', obligation: 'Preserve discretion without treating every contact as an informant.', interruptionTriggers: ['conspiracy_alert'] }
  ],
  savin_merrow: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Tiravel Copy Desk & Source-Custody Review', locationId: 'tiravel', purpose: 'Date notebooks, separate original statements from copies and record outstanding custody questions.', participants: [], availability: 'available', obligation: 'Preserve provenance and visible uncertainty.', interruptionTriggers: ['historical_testimony', 'archive_dispute'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Witness Interviews & Attributed Notes', locationId: 'tiravel', purpose: 'Collect individual accounts and label firsthand knowledge, hearsay and inference distinctly.', participants: [], availability: 'available', obligation: 'Never imply that a witness knows what they did not observe.', interruptionTriggers: ['historical_testimony', 'archive_dispute'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Account Comparison & Document Authentication Requests', locationId: 'tiravel', purpose: 'Compare dates and wording, seek original records and preserve unresolved contradictions.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Do not turn agreement or sincerity into automatic proof.', interruptionTriggers: ['archive_dispute', 'political_pressure'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Notebook Transcription & Private Rest', locationId: 'tiravel', purpose: 'Transcribe attributed records, secure originals and rest before further travel.', participants: [], availability: 'private', obligation: 'Protect source identity where disclosure is not authorized.', interruptionTriggers: ['archive_dispute'] }
  ],
  deren_kaust: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Dated Muster Verification & Equipment Inspection', locationId: 'thornwall_keep', purpose: 'Review only the latest dated company return supplied by Berric Kest; verify names, availability, equipment condition and absences without assuming a permanent headcount.', participants: ['berric_kest'], availability: 'field_duty', obligation: 'Grey Pennon has no fixed standing strength. Record a deployable total only from a dated, verified muster.', interruptionTriggers: ['contract_offer', 'equipment_shortage', 'frontier_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Contract Terms & Recommendation to Berric', locationId: 'thornwall_keep', purpose: 'Check objective, duration, lawful route access, provisions, payment bond and termination terms; prepare a recommendation for company commander Berric Kest.', participants: ['berric_kest'], availability: 'available', obligation: 'Deren may verify and recommend but cannot accept a contract or authorize deployment in Berric’s place.', interruptionTriggers: ['contract_offer', 'route_closure', 'payment_dispute'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Muster Discrepancies & Wage-Roll Reconciliation', locationId: 'thornwall_keep', purpose: 'Resolve roster discrepancies with Berric, review equipment and identify outstanding pay or supply liabilities.', participants: ['berric_kest'], availability: 'available', obligation: 'Report the verified company position to Berric; do not issue company orders unless a duty is explicitly delegated.', interruptionTriggers: ['equipment_shortage', 'payment_dispute', 'contract_offer'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Contract Notes & Private Quarters', locationId: 'thornwall_keep', purpose: 'Secure working copies of the company return, close Deren’s own account and rest.', participants: [], availability: 'private', obligation: 'No offer becomes an active contract without Berric’s approval and verified prerequisites.', interruptionTriggers: ['frontier_alert'] }
  ]
});

const ROLE_SCHEDULE_TEMPLATES = Object.freeze({
  ruler: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Privy Council & Frontier Dispatches`, locationId: loc, purpose: 'Review realm garrisons, winter provisions, and royal correspondence.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Maintain sovereign authority and territorial defense', interruptionTriggers: ['war_crisis', 'succession_crisis'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'High Hall Audiences & Provincial Petitions', locationId: loc, purpose: 'Hear vassal grievances, adjudicate charters, and receive foreign envoys.', participants: [], availability: 'available', obligation: 'Balance noble houses and crown treasury', interruptionTriggers: ['succession_crisis', 'trade_disruption'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'War-Table & Diplomatic Strategy Review', locationId: loc, purpose: 'Assess continental alliances, border pressures, and succession stakes.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Guard long-term dynastic standing', interruptionTriggers: ['war_crisis', 'conspiracy_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Royal Household Supper & Sealed Correspondence', locationId: loc, purpose: 'Private dynastic counsel and rest.', participants: [], availability: 'private', obligation: 'Dynastic stability', interruptionTriggers: ['war_crisis'] }
  ],
  elector: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Electoral Estate Audit & Dispatch Reading`, locationId: loc, purpose: 'Review regional taxes, food security, and claimant letters.', participants: [], availability: 'available', obligation: 'Protect home constituency through interregnum', interruptionTriggers: ['succession_crisis', 'trade_disruption'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Council Audiences & Claimant Envoy Reception', locationId: loc, purpose: 'Test claimant promises against verifiable guarantees and treaty law.', participants: [], availability: 'available', obligation: 'Weigh one of the Seven Electoral votes responsibly', interruptionTriggers: ['succession_crisis', 'conspiracy_alert'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'House Advisors Debrief & Ledger Verification', locationId: loc, purpose: 'Verify road safety, garrison morale, and regional alignments.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Avoid ruinous commitments', interruptionTriggers: ['war_crisis', 'trade_disruption'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Study & Estate Quarters', locationId: loc, purpose: 'Review sealed writs and rest.', participants: [], availability: 'private', obligation: 'Personal discernment', interruptionTriggers: ['succession_crisis'] }
  ],
  marshal: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Garrison Muster & Armory Inspection`, locationId: loc, purpose: 'Check troop discipline, winter cloaks, mounts, and rations.', participants: [], availability: 'field_duty', obligation: 'Maintain combat-ready command formations', interruptionTriggers: ['war_crisis', 'frontier_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Supply-Line Audit & Scout Dispatch Briefing', locationId: loc, purpose: 'Plot road conditions, fodder depots, and border sightings.', participants: [], availability: 'available', obligation: 'Prevent supply collapse on winter marches', interruptionTriggers: ['war_crisis', 'trade_disruption'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Commanders’ Mess & Tactical Drills Review', locationId: loc, purpose: 'Debrief junior officers and update defensive orders.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Preserve officer cohesion', interruptionTriggers: ['war_crisis', 'frontier_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Watch Perimeter Check & Barracks Quarters', locationId: loc, purpose: 'Inspect sentry changes and rest.', participants: [], availability: 'private', obligation: 'Camp and citadel security', interruptionTriggers: ['war_crisis', 'frontier_alert'] }
  ],
  merchant: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Warehouse Weigh-In & Caravan Loading`, locationId: loc, purpose: 'Verify cargo weights, toll receipts, and winter packing.', participants: [], availability: 'available', obligation: 'Keep commercial convoys solvent and insured', interruptionTriggers: ['trade_disruption', 'war_crisis'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Counting-House Brokerage & Credit Clearing', locationId: loc, purpose: 'Negotiate silver exchange rates, grain futures, and escort fees.', participants: [], availability: 'available', obligation: 'Protect liquidity and merchant network trust', interruptionTriggers: ['trade_disruption', 'succession_crisis'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Factor Correspondence & Route-Risk Review', locationId: loc, purpose: 'Assess toll hikes, customs seals, and road-warden reports.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Avoid uninsured losses on hostile corridors', interruptionTriggers: ['trade_disruption', 'frontier_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Account Books & Household Supper', locationId: loc, purpose: 'Balance double-entry ledgers and rest.', participants: [], availability: 'private', obligation: 'House solvency', interruptionTriggers: ['trade_disruption'] }
  ],
  cleric: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Morning Liturgy & Chapter Devotions`, locationId: loc, purpose: 'Conduct canonical prayers and instruct junior clerks.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Maintain sacred observance and institutional discipline', interruptionTriggers: ['religious_dispute', 'succession_crisis'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Parish Almonry Oversight & Canonical Petitions', locationId: loc, purpose: 'Distribute winter charity and adjudicate moral disputes.', participants: [], availability: 'available', obligation: 'Protect commoners and canonical law', interruptionTriggers: ['religious_dispute', 'trade_disruption'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Vespers Council & Ecclesiastical Dispatches', locationId: loc, purpose: 'Review letters from regional prelates and lay rulers.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Guard church autonomy from secular coercion', interruptionTriggers: ['religious_dispute', 'conspiracy_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Compline Vigil & Scriptorium Rest', locationId: loc, purpose: 'Quiet study and rest.', participants: [], availability: 'private', obligation: 'Spiritual stewardship', interruptionTriggers: ['religious_dispute'] }
  ],
  intelligence: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Cipher Sorting & Night-Courier Intake`, locationId: loc, purpose: 'Verify informant reliability, seal tampering, and travel times.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Separate verified intelligence from planted rumor', interruptionTriggers: ['conspiracy_alert', 'frontier_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Quiet Dockside & Chancery Observation', locationId: loc, purpose: 'Track envoy movements, debt transfers, and unusual caravan cargoes.', participants: [], availability: 'field_duty', obligation: 'Identify hidden faction realignments early', interruptionTriggers: ['conspiracy_alert', 'succession_crisis'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Confidential Handler Briefing & Dead-Drop Review', locationId: loc, purpose: 'Issue cautious instructions to field watchers.', participants: [], availability: 'private', obligation: 'Protect sources and counter foreign agents', interruptionTriggers: ['conspiracy_alert', 'war_crisis'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Encrypted Ledger Maintenance & Watch', locationId: loc, purpose: 'Lock cipher books and monitor late arrivals.', participants: [], availability: 'private', obligation: 'Operational security', interruptionTriggers: ['conspiracy_alert'] }
  ],
  jurist: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Charter Roll Inspection & Writ Drafting`, locationId: loc, purpose: 'Verify treaty language, legal seals, and precedent books.', participants: [], availability: 'available', obligation: 'Uphold written Compact law over arbitrary force', interruptionTriggers: ['succession_crisis', 'conspiracy_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Magistrate Bench & Property/Treaty Hearings', locationId: loc, purpose: 'Adjudicate boundary petitions, merchant contracts, and noble appeals.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Deliver lawful, enforceable judgements', interruptionTriggers: ['succession_crisis', 'trade_disruption'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Legal Commentary & Envoy Counsel', locationId: loc, purpose: 'Advise principals on constitutional limits and diplomatic liability.', participants: [], availability: 'available', obligation: 'Prevent unlawful escalation', interruptionTriggers: ['succession_crisis'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Archive Lamp Study & Quarters', locationId: loc, purpose: 'Catalog sealed judgements and rest.', participants: [], availability: 'private', obligation: 'Preservation of law', interruptionTriggers: ['conspiracy_alert'] }
  ],
  admiral: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Harbor Tide Check & Fleet Mooring Inspection`, locationId: loc, purpose: 'Inspect ship hulls, winter rigging, and coastal patrol logs.', participants: [], availability: 'field_duty', obligation: 'Keep sea-lanes and port defenses operational', interruptionTriggers: ['war_crisis', 'trade_disruption'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Admiralty Customs Desk & Merchant Convoy Escorts', locationId: loc, purpose: 'Assign escort sloops and audit harbor tariffs.', participants: [], availability: 'available', obligation: 'Protect maritime supply lifelines', interruptionTriggers: ['trade_disruption', 'war_crisis'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Captains’ Signal-Chart Briefing', locationId: loc, purpose: 'Review storm forecasts, blockade risks, and coastal sightings.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Prevent naval ambush and port closure', interruptionTriggers: ['war_crisis'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Harbor Lighthouse Watch & Admiralty Quarters', locationId: loc, purpose: 'Confirm harbor chain security and rest.', participants: [], availability: 'private', obligation: 'Port vigilance', interruptionTriggers: ['war_crisis'] }
  ],
  steward: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Granary, Mill & Provisioning Inspection`, locationId: loc, purpose: 'Check stored grain, firewood stacks, and household work crews.', participants: [], availability: 'available', obligation: 'Keep household and estate provisions balanced', interruptionTriggers: ['trade_disruption', 'regency_duty'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Estate Accounts, Rent Rolls & Maintenance Desk', locationId: loc, purpose: 'Settle artisan wages, supply invoices, and tenant petitions.', participants: [], availability: 'available', obligation: 'Maintain fiscal order without waste', interruptionTriggers: ['trade_disruption', 'regency_duty'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Household Briefing & Key-Keeper Rounds', locationId: loc, purpose: 'Deliver evening summary to the seat’s lord or council.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Ensure unbroken daily governance', interruptionTriggers: ['regency_duty', 'frontier_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Cellar Seal Check & Steward’s Quarters', locationId: loc, purpose: 'Lock stores and retire.', participants: [], availability: 'private', obligation: 'Custodianship of stores', interruptionTriggers: ['frontier_alert'] }
  ],
  physician: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Infirmary Rounds & Winter Herb Inventory`, locationId: loc, purpose: 'Examine injured guards, check fever wards, and stock poultices.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Preserve garrison and household health in winter', interruptionTriggers: ['war_crisis', 'frontier_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Apothecary Distillation & Parish Sick Calls', locationId: loc, purpose: 'Prepare remedies and verify clean water/latrine discipline.', participants: [], availability: 'available', obligation: 'Prevent winter camp sickness', interruptionTriggers: ['war_crisis', 'trade_disruption'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Medical Ledger & Household Health Counsel', locationId: loc, purpose: 'Update patient notes and advise command on march fatigue.', participants: [], availability: 'available', obligation: 'Keep leadership honestly informed of casualties and illness', interruptionTriggers: ['war_crisis'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'On-Call Infirmary Watch & Study', locationId: loc, purpose: 'Remain reachable for night trauma or fever.', participants: [], availability: 'private', obligation: 'Medical duty', interruptionTriggers: ['war_crisis', 'frontier_alert'] }
  ],
  royal_court: (loc, polityLabel) => [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: `${polityLabel} Household Correspondence & Morning Salon`, locationId: loc, purpose: 'Read family letters, receive petitioners, and track court alignments.', participants: [], availability: 'available', obligation: 'Protect dynastic reputation and household ties', interruptionTriggers: ['succession_crisis', 'conspiracy_alert'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Court Gallery Attendance & Patronage Audiences', locationId: loc, purpose: 'Cultivate allies, mediate disputes, and observe rival houses.', participants: [], availability: 'available', obligation: 'Advance house influence through credible alliances', interruptionTriggers: ['succession_crisis', 'regency_duty'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Dynastic Council & Evening Reception', locationId: loc, purpose: 'Exchange assessments with kin and trusted retainers.', participants: [], availability: 'busy_audience_by_writ', obligation: 'Guard household unity under political strain', interruptionTriggers: ['succession_crisis', 'conspiracy_alert'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Chambers & Personal Reflection', locationId: loc, purpose: 'Quiet correspondence and rest.', participants: [], availability: 'private', obligation: 'Personal composure', interruptionTriggers: ['conspiracy_alert'] }
  ]
});

function resolveScheduleTemplateKey(character, cognitiveIdentity) {
  const role = String(character?.role || '').toLowerCase();
  if (role === 'ruler' || role === 'claimant' || role === 'challenger') return 'ruler';
  if (role === 'elector' || role === 'regional_lord' || role === 'regional_leader' || role === 'clan_lord') return 'elector';
  if (role === 'marshal' || role === 'officer' || role === 'companion_marshal' || role === 'ancient_threat') return 'marshal';
  if (role === 'merchant' || role === 'banker' || role === 'guildmaster') return 'merchant';
  if (role === 'cleric') return 'cleric';
  if (role === 'intelligence' || role === 'operative' || role === 'companion_intrigue' || role === 'revolutionary') return 'intelligence';
  if (role === 'jurist' || role === 'chancellor' || role === 'diplomat' || role === 'companion_advisor') return 'jurist';
  if (role === 'admiral') return 'admiral';
  if (role === 'household_seneschal' || role === 'household_stablemaster' || role === 'steward' || role === 'official' || role === 'engineer' || role === 'companion_spouse') return 'steward';
  if (role === 'household_physician' || role === 'physician') return 'physician';
  if (role === 'royal_court' || role === 'royal_heir' || role === 'ward') return 'royal_court';
  const arch = cognitiveIdentity?.archetype || 'noble_house';
  if (arch === 'martial') return 'marshal';
  if (arch === 'mercantile') return 'merchant';
  if (arch === 'spymaster') return 'intelligence';
  if (arch === 'clerical') return 'cleric';
  if (arch === 'legalist') return 'jurist';
  if (arch === 'sovereign') return 'ruler';
  return 'royal_court';
}

export function buildIndividualCharacterSchedule(character, custom = {}, cognitiveIdentity = null) {
  if (!character) return [];
  if (isDeceasedHistoricalCharacter(character)) {
    return [
      {
        timeBlock: 'dawn', hours: 'Archive Record',
        activity: 'Deceased Historical Figure — Archived Chronicle Entry',
        locationId: character.locationId || 'valedorn_city',
        purpose: 'Preserved for dynastic lineage, succession precedent, and historical memory.',
        participants: [],
        availability: 'deceased_historical',
        obligation: 'Historical record only',
        interruptionTriggers: []
      }
    ];
  }
  const named = NAMED_CHARACTER_SCHEDULES[character.id];
  if (named) {
    return named.map(b => ({ ...b, participants: [...b.participants], interruptionTriggers: [...b.interruptionTriggers] }));
  }
  const loc = character.locationId || 'valedorn_city';
  const polityLabel = String(character.polityId || 'Regional')
    .split('_')
    .map(w => w ? w[0].toUpperCase() + w.slice(1) : '')
    .join(' ');
  const key = resolveScheduleTemplateKey(character, cognitiveIdentity);
  const builder = ROLE_SCHEDULE_TEMPLATES[key] || ROLE_SCHEDULE_TEMPLATES.royal_court;
  const blocks = builder(loc, polityLabel);
  const titleHint = character.title ? ` (${character.title.split('·')[0].trim()})` : '';
  const goalHint = custom.politicalGoal || character.publicStance || null;
  return blocks.map((b, idx) => ({
    ...b,
    activity: idx === 0 && titleHint ? `${b.activity}${titleHint}` : b.activity,
    obligation: idx === 1 && goalHint ? String(goalHint).slice(0, 120) : b.obligation,
    participants: [...b.participants],
    interruptionTriggers: [...b.interruptionTriggers]
  }));
}

/**
 * Synthesize a complete 24-trait identity profile for any of the 139 cognitive NPCs.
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
  const dailySchedule = buildIndividualCharacterSchedule(profileCharacter, custom, cognitiveIdentity);
  const districtSchedule = {
    dawn: dailySchedule.find(b => b.timeBlock === 'dawn')?.activity || dailySchedule[0]?.activity || 'Morning Duties',
    midday: dailySchedule.find(b => b.timeBlock === 'midday')?.activity || dailySchedule[0]?.activity || 'Midday Duties',
    dusk: dailySchedule.find(b => b.timeBlock === 'dusk')?.activity || dailySchedule[0]?.activity || 'Evening Duties',
    night: dailySchedule.find(b => b.timeBlock === 'night')?.activity || dailySchedule[0]?.activity || 'Quarters'
  };

  return {
    ...profileCharacter,
    ...(isEldar ? { sovereignCanon: ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT, attributes: character.attributes } : {}),
    gender,
    toneTag: custom.toneTag || 'Compact Envoy',
    pitchHz: custom.pitchHz || (gender === 'female' ? 196 : 124),
    voice: custom.voice || character.voice || defaultVoice,
    voiceStyle: cast.voiceStyle,
    voiceCast: cast,
    vocabulary: custom.vocabulary || character.vocabulary || 'Compact, ledger, winter, frontier, oath, realm',
    openerAction: custom.openerAction || `*pauses beneath the hall torchlight, studying Eldar Garamov's expression*`,
    openerLine: custom.openerLine || character.publicStance || 'State House Garamov\'s position.',
    privateAgenda: custom.politicalGoal || character.hiddenThought || 'Protect local authority through the succession winter.',
    coreSecret: (character.id === 'cassian_garamov' && !exposeSecret)
      ? '[REDACTED UNTIL CORROBORATED BY EVIDENCE]'
      : (custom.protectedSecret || 'Balances private house leverage behind court protocol.'),
    redLines: custom.redLines || 'Refuses reckless vows that sacrifice sworn households without cause.',
    fears: custom.fears || 'Supply collapse or sudden betrayal during winter.',
    rivalries: custom.rivalries || 'Rival claimants and untrusted border agents.',
    literaryProfile: getCharacterLiteraryProfile(character.id),
    affectProfile: character.affectProfile || null,
    relationshipBond: character.relationshipBond || getTogrulKaelBondGuidance(character.id, simState),
    cadence: p.ambition > 70 ? 'Assertive, strategic' : (p.paranoia > 65 ? 'Guarded, elliptical' : 'Measured, deliberate'),
    openingDisposition: character.id === 'darian_garamov' ? 'Protected Dynastic Family Youth' : (character.polityId === 'garamov_domain' ? 'Sworn Ally' : 'Formal Protocol'),
    homeLocationId: character.locationId || 'blackthorne_keep',
    isDeceasedHistorical: isDeceasedHistoricalCharacter(profileCharacter),
    dailySchedule,
    districtSchedule,
    knowledgeScope: character.id === 'darian_garamov'
      ? 'Blackthorne household and supervised Academy lessons only; no covert-source, criminal-operation or field-intelligence access'
      : (character.polityId === 'garamov_domain' ? 'Domain & Northern Frontier' : `${character.polityId} & Regional Rumours`),
    politicalProfile: getCharacterPoliticalProfile(character.id),
    cognitiveIdentity,
    traitCount: 24
  };
}

export const ALL_COGNITIVE_NPCS = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];

export const SUPPLEMENTAL_COGNITIVE_NPCS = Object.freeze([KORVIN_VARGA_CHARACTER, HALVAR_GARAMOV_CHARACTER, CORVIN_GARAMOV_CHARACTER, LEIF_HALVORSSON_CHARACTER]);
export const SUPPLEMENTAL_CHARACTER_BY_ID_MAP = new Map([
  ...SUPPLEMENTAL_COGNITIVE_NPCS.map(c => [c.id, c]),
  [EVELYNE_MARCELL_STORYCARD_ONLY.id, EVELYNE_MARCELL_STORYCARD_ONLY]
]);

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

export const SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY = Object.freeze({
  corvin_garamov: Object.freeze({
    id: 'corvin_garamov', name: 'Lord Corvin Garamov', polityId: 'garam', locationId: 'rimegard',
    registryTier: 'supplemental_external', isCanonical: false, isRegionalLeader: false,
    isGenerated: false, hasCognitiveProfile: true, hasPersistentMemory: true,
    canFullParley: true, searchable: true
  }),
  halvar_garamov: Object.freeze({
    id: 'halvar_garamov', name: 'Halvar Garamov', polityId: 'garam', locationId: 'wolfhaven',
    registryTier: 'supplemental_external', isCanonical: false, isRegionalLeader: false,
    isGenerated: false, hasCognitiveProfile: true, hasPersistentMemory: true,
    canFullParley: true, searchable: true
  }),
  leif_halvorsson:Object.freeze({
    id:'leif_halvorsson',name:'Leif Halvorsson',polityId:'garam',locationId:'the_monolith',
    registryTier:'supplemental_canonical_officer',isCanonical:true,isRegionalLeader:false,isGenerated:false,
    hasCognitiveProfile:true,hasPersistentMemory:true,canFullParley:true,searchable:true
  }),
  korvin_varga: Object.freeze({
    id: 'korvin_varga', name: 'Korvin Varga', polityId: 'garamov_domain', locationId: 'deep_reach',
    registryTier: 'supplemental_subsurface', isCanonical: false, isRegionalLeader: false,
    isGenerated: false, hasCognitiveProfile: true, hasPersistentMemory: true,
    canFullParley: true, searchable: true
  }),
  evelyne_marcell: Object.freeze({
    id: 'evelyne_marcell', name: 'Lady Evelyne Marcell', polityId: 'garamov_domain', locationId: 'blackthorne_keep',
    registryTier: 'supplemental_storycard', isCanonical: false, isRegionalLeader: false,
    isGenerated: false, hasCognitiveProfile: false, hasPersistentMemory: false,
    canFullParley: false, searchable: true
  })
});

export function getAuthoritativeCharacter(charId) {
  if (!charId) return null;
  return CHARACTER_BY_ID_MAP.get(charId) || SUPPLEMENTAL_CHARACTER_BY_ID_MAP.get(charId) || null;
}

export function getCharacterCapabilities(charId, simState = null) {
  const base = CHARACTER_CAPABILITY_REGISTRY[charId] || SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY[charId];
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
    supplementalCognitiveCount: SUPPLEMENTAL_COGNITIVE_NPCS.length,
    autonomousAgentCount: autonomousAgentIds.length,
    autonomousAgentIds
  };
}

