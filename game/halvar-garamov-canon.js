/**
 * Binding character and independent-warband data for Halvar Garamov — The Ash-Reaver.
 * He is Vane Garamov's younger son and Roderan's younger brother. He is independent of
 * the Garamov Domain, has no succession claim, and commands no Domain or Black Banner troops.
 */
export const HALVAR_GARAMOV_ID = 'halvar_garamov';

export const HALVAR_GARAMOV_CANON = Object.freeze({
  id: HALVAR_GARAMOV_ID,
  name: 'Halvar Garamov',
  epithet: 'The Ash-Reaver',
  title: 'The Ash-Reaver · Former Frost-Vanguard Scout-Captain · Founder of the Unpardoned',
  ageAtCampaignStart: 54,
  relationToEldar: 'Paternal uncle; younger brother of Roderan Garamov',
  parentage: Object.freeze({ fatherId: 'vane_garamov', mother: 'Unrecorded' }),
  birthOrder: 'Younger son of Vane Garamov; younger brother of Roderan Garamov.',
  heightCm: 186,
  massKg: 88,
  build: 'Lean, thick-shouldered, wiry and weathered; conditioned by years of winter reconnaissance rather than show-muscle.',
  appearance: 'Swept-back iron-grey hair, a forked slate-grey beard with rust-brown tones, pale grey eyes, windburned skin and a jagged scar crossing the left brow and cheek. His left hand is missing the ring and little fingers.',
  attire: 'Weather-beaten black wolf-pelt mantle over salt-stained boiled leather, discreet mail and layered dark wool; tarnished iron fastenings, no court insignia.',
  injuries: Object.freeze({
    face: 'Jagged left brow-to-cheek scar from a halberd hook during the Frostgate Outer Hall escape at Eldar age fifteen.',
    leftHand: 'Missing ring and little fingers after frostbite during the Bitterglass Outer Sluice retreat at Eldar age eighteen.',
    lungs: 'Chronic cold-weather cough and reduced exertion tolerance after smoke exposure while searching the ruins of his burned homestead.',
    leftCalf: 'Old crossbow wound from the Bitterglass retreat; healed, but stiffens in severe cold.'
  }),
  combatDoctrine: 'Asymmetric winter fieldcraft: tracking, concealment, short-range bows, controlled ambushes, misdirection and timely withdrawal. He avoids pitched battles, fortified assaults and prolonged armoured melee.',
  weapons: Object.freeze(['Northern horn-and-yew hunting bow', 'Bearded field axe', 'Broad northern seax']),
  traits: Object.freeze({
    combatMastery: 84,
    fieldcraftAndTracking: 94,
    tacticalAmbush: 90,
    tacticalJudgement: 82,
    endurance: 78,
    survival: 93,
    intelligence: 82,
    strategicIntelligence: 72,
    discipline: 94,
    leadership: 78,
    command: 68,
    diplomacy: 12,
    strength: 82,
    speed: 68,
    restraint: 32
  }),
  personality: Object.freeze({
    honour: 18,
    mercy: 5,
    cruelty: 88,
    cynicism: 95,
    greed: 10,
    ambition: 0,
    paranoia: 76,
    pragmatism: 92,
    courage: 96,
    sadism: 42,
    compactLoyalty: 12
  }),
  dayOneDisposition: Object.freeze({
    sobriety: 'Sober; no alcohol dependency or drunken opening state.',
    temperament: 'Cold, watchful, clipped, patient and hyper-disciplined. His mind remains sharp; vengeance narrows what he chooses to use it for.',
    flaw: 'Obsessive tunnel vision toward Bastian Harrow and the unresolved Bitterglass record. He is poor at reconciliation and long-term institution-building.',
    mentality: 'He behaves as though threats of death cannot deter him. This is not literal fearlessness: he still protects his surviving companions and Roderan’s children.'
  }),
  familyTragedy: Object.freeze({
    event: 'The Ashen Hearth',
    timing: 'Weeks after Roderan’s execution, when Eldar was fifteen and Halvar was thirty-seven.',
    perpetrators: 'An Arveth II occupation-era punitive detachment acting under Bastian Harrow’s authority.',
    outcome: 'Halvar’s wife and two children were killed when their isolated Outer Garam homestead was destroyed while he was away scouting. Their names, ages and individual biographies remain unrecorded pending a separate canon decision.',
    consequence: 'Halvar returned too late. Smoke exposure and the failed search through the burned home contributed to his chronic respiratory damage.',
    boundary: 'The massacre is attributed to Arveth-era authorities, not King Rovan III or the post-Compact Garam administration.'
  }),
  warband: Object.freeze({
    id: 'the_unpardoned',
    name: 'The Unpardoned',
    nickname: 'The Frost-Hounds',
    commanderId: HALVAR_GARAMOV_ID,
    dayOneStrength: 15,
    strengthIncludesCommander: true,
    foundingStrength: 15,
    confirmedDeaths: 9,
    replacementRecruitment: 9,
    historicalDistinctMembers: 24,
    description: 'A compact, independent brotherhood of veteran scouts, escaped prisoners and frontier survivors. Its cohesion is personal and earned, not a formal army, House regiment or Domain institution.',
    dayOneLocation: 'Outer Garam, Northern Crown Corridor; the registered Frostgate Outer Hall is only a regional map anchor, not their fixed camp.',
    accounting: 'Fifteen active members including Halvar on Campaign Day 1. The group lost five members at Bitterglass and four at Rime-Hollow, later replacing each loss through recruitment. It adds zero personnel to all Garamov Domain and Black Banner totals.',
    authority: 'Halvar alone commands the band. The band has no authority over Domain citizens, troops, settlements or institutions.'
  }),
  chronology: Object.freeze([
    Object.freeze({ id: 'sunken_ridge_whiteout', eldarAge: 11, halvarAge: 33, type: 'win', title: 'White-Out Reconnaissance of Sunken Ridge', outcome: 'Guided a Frost-Vanguard supply column through a four-day whiteout without losing a pack animal or member of the column.' }),
    Object.freeze({ id: 'pine_gorge_outriders', eldarAge: 13, halvarAge: 35, type: 'win', title: 'Pine-Gorge Outrider Ambush', outcome: 'Led twenty Frost-Vanguard scouts against raiders threatening timber camps, killed their vanguard leader and recovered stolen winter salt.' }),
    Object.freeze({ id: 'frostgate_escape', eldarAge: 15, halvarAge: 37, type: 'failure', title: 'Frostgate Outer Hall Escape', outcome: 'Could not save Roderan or prevent Elira’s seizure. Escaped after a close fight with royal pikemen, earning his facial scar.' }),
    Object.freeze({ id: 'ashen_hearth', eldarAge: 15, halvarAge: 37, type: 'catastrophic_failure', title: 'The Ashen Hearth', outcome: 'Returned too late to save his wife and two children from Harrow’s occupation-era punitive detachment.' }),
    Object.freeze({ id: 'dead_pine_truce_py re'.replace(/ /g, ''), eldarAge: 16, halvarAge: 38, type: 'tactical_win_strategic_failure', title: 'Truce-Banner Pyre at Dead-Pine Cut', outcome: 'Destroyed an Arveth-era parley and payroll column and seized its pay-chests. His violation of truce protections made later surrender negotiations more dangerous for the resistance.' }),
    Object.freeze({ id: 'red_snow_harrow', eldarAge: 17, halvarAge: 39, type: 'tactical_win_strategic_failure', title: 'Red-Snow Escort Ambush', outcome: 'Struck Harrow’s inspection escort in a gorge, killed two household guards and wounded Harrow’s left forearm and ribs before withdrawing. Harrow survived.' }),
    Object.freeze({ id: 'bitterglass_magistrates', eldarAge: 17, halvarAge: 39, type: 'partial_win', title: 'Bitterglass Magistrate Purge', outcome: 'Disrupted four confiscation and custody officials’ local network. Destruction of winter provisions harmed households beyond the intended targets and cost Halvar local support.' }),
    Object.freeze({ id: 'bitterglass_outer_sluice', eldarAge: 18, halvarAge: 40, type: 'defeat', title: 'Failed Rescue at Bitterglass Outer Sluice', outcome: 'Attempted to reach Elira, confronted the unnamed Custody Warden and wounded him. Five members were killed; Halvar escaped with a calf wound and later lost two fingers to frostbite. The encounter does not prove the Warden ordered Elira’s later killing.' }),
    Object.freeze({ id: 'black_rill_frost_march', eldarAge: 19, halvarAge: 41, type: 'tactical_win_moral_failure', title: 'Frost-March Column Break at Black-Rill Ford', outcome: 'Broke a forty-person Arveth-era supply column: twelve armed outriders were killed, twenty-two conscripts surrendered and six escaped. Halvar abandoned the surrendered men without adequate winter clothing; the act damaged his support among frontier communities.' }),
    Object.freeze({ id: 'northern_diversion', eldarAge: 20, halvarAge: 42, type: 'operational_success', title: 'The Northern Diversion', outcome: 'Three decoy raids diverted occupation patrol attention during Eldar’s recovery of Blackthorne Keep. Halvar neither commanded nor replaced the established recovery party.' }),
    Object.freeze({ id: 'sewn_manifest', eldarAge: 26, halvarAge: 48, type: 'strategic_failure', title: 'The Sewn-Manifest Courier', outcome: 'Sent a badly injured captured courier toward Rimegard carrying a Bitterglass manifest. Harrow became more guarded. The incident may have complicated later intelligence work but is not established as the cause of Elira’s death.' }),
    Object.freeze({ id: 'rime_hollow', eldarAge: 29, halvarAge: 51, type: 'defeat', title: 'Rime-Hollow Gulch Engagement', outcome: 'Escaped a sixty-rider Garam lancer detachment after a close encounter with King Rovan III, who was present with the column. Four Unpardoned members were killed; the lance-captain was unhorsed but survived. An arrow struck the King’s warhorse’s chest armour, not the King or animal. Halvar and Rovan did not duel.' }),
    Object.freeze({ id: 'rimegard_shadow_watch', eldarAge: 27, halvarAge: 54, type: 'ongoing_partial_achievement', title: 'The Rimegard Shadow-Watch', outcome: 'Maintained an intermittent, costly watch on Harrow’s public movements for roughly five years. Halvar has no omniscient access to Harrow’s private quarters or the Warden’s current identity and whereabouts.' })
  ]),
  confrontations: Object.freeze({
    harrow: Object.freeze({
      eventId: 'red_snow_harrow',
      injury: 'Nonfatal cuts to Harrow’s left forearm and ribs.',
      dayOneEffect: 'Harrow takes credible northern reports seriously, avoids unnecessary northern field inspections and treats unexplained courier delays as possible exposure.',
      fear: 92
    }),
    warden: Object.freeze({
      eventId: 'bitterglass_outer_sluice',
      identity: 'Remains unnamed.',
      injury: 'Nonfatal collarbone and jaw injuries during the failed rescue attempt.',
      dayOneEffect: 'The Warden remembers Halvar as a dangerous, unresolved adversary. His present location and identity are not automatically known to Halvar.',
      fear: 88
    }),
    rovan: Object.freeze({
      eventId: 'rime_hollow',
      injury: 'No injury to Rovan III; the arrow struck his warhorse’s chest armour.',
      dayOneEffect: 'Rovan regards Halvar as a serious border-security and diplomatic risk, not a superior warrior or personal terror. He remains stoic and honourable.',
      fear: 30,
      strategicCaution: 76
    }),
    direwolfLancers: Object.freeze({
      eventId: 'rime_hollow',
      injury: 'A lance-captain was unhorsed but survived; four Unpardoned members were killed.',
      dayOneEffect: 'Veteran patrols show heightened caution in the Northern Crown Corridor because Halvar chooses timing, terrain and withdrawal unpredictably.',
      fear: 82
    })
  }),
  relationshipToEldar: Object.freeze({
    trust: 64,
    standing: 15,
    deterrence: 95,
    respect: 92,
    loyalty: 78,
    affection: 74,
    resentment: 58,
    summary: 'Loves Roderan’s surviving children, respects Eldar’s restoration and honours his sovereignty, but will not subordinate his personal vendetta to Eldar’s orders.'
  }),
  dayOneKnowledge: Object.freeze({
    knows: ['His own history and losses', 'Harrow survived the Red Thaw and remains in Rimegard under old-regime protection', 'The Red-Snow Escort and Bitterglass encounters he personally survived', 'Rime-Hollow and the presence of Rovan III with the lancers'],
    doesNotKnow: ['The Warden’s current identity, lodging or exact movements', 'Aldric III’s death before a credible courier or witness reaches him', 'Any unobserved decision made privately by Harrow, Rovan or the Warden']
  }),
  guardrails: Object.freeze([
    'No magic, supernatural resilience, literal ghosts or immunity to injury.',
    'Never make Halvar a drunk, mindless berserker, general or court strategist.',
    'Never make him stronger than Eldar’s 100/100 peak-human standard or a replacement for Toğrul’s close-assault role.',
    'Never allow his party to enter the Garamov Domain without explicit lawful permission; he has no Domain office, command or succession claim.',
    'Never change Eldar’s established victories, injuries, campaign chronology or the 1,000 Black Banner / 700 Domain-security / 40-person Keep baselines.',
    'Keep Bastian Harrow and the unnamed Bitterglass Custody Warden alive in Rimegard on Campaign Day 1.',
    'Rovan III is not responsible for Arveth-era crimes and is not portrayed as cowardly or defeated.',
    'The wife and two children remain unnamed until separately established; no new map settlement is created for the destroyed homestead.',
    'Fear is evidence-based vigilance and uncertainty, not mind control or universal panic.'
  ])
});

export const HALVAR_GARAMOV_CHARACTER = {
  id: HALVAR_GARAMOV_ID,
  name: 'Halvar Garamov',
  title: HALVAR_GARAMOV_CANON.title,
  gender: 'male',
  age: 54,
  ageAtCampaignStart: 54,
  polityId: 'garam',
  locationId: 'frostgate_outer_hall',
  role: 'independent_outlaw_leader',
  art: null,
  portraitStatus: 'Portrait source image is not yet present in the repository asset tree; keep the profile functional with the standard monogram fallback until the approved image is added.',
  familyStatus: 'External paternal kin of House Garamov; no Domain residence or office.',
  personality: { ...HALVAR_GARAMOV_CANON.personality },
  attributes: { ...HALVAR_GARAMOV_CANON.traits },
  physicalProfile: {
    heightCm: 186,
    massKg: 88,
    build: HALVAR_GARAMOV_CANON.build,
    appearance: HALVAR_GARAMOV_CANON.appearance,
    limitations: 'Chronic respiratory damage, frostbite-maimed left hand and an old calf wound limit prolonged armoured combat and exertion.'
  },
  initialRelation: { ...HALVAR_GARAMOV_CANON.relationshipToEldar, fear: 0 },
  publicStance: 'Former Frost-Vanguard scout-captain and independent leader of the Unpardoned, operating outside the Garamov Domain in Outer Garam. He does not hold a Domain office, military commission, land grant or succession claim.',
  hiddenThought: 'Roderan’s children still draw breath. That is not a promise I can afford to break. Harrow remains in Rimegard; I have not yet found a way to reach him without spending the men who still follow me.',
  officeBoundaries: 'Halvar commands only the fifteen-member Unpardoned, including himself. The band is independent of King Rovan III, the Garam Imperial Army, House Garamov’s Domain institutions and the Black Banner. Halvar cannot issue orders to Domain citizens, troops, wardens or officials. He cannot enter the surveyed Domain without lawful permission.',
  militaryAffiliation: 'The Unpardoned (independent outlaw brotherhood; also called the Frost-Hounds).',
  reputation: {
    fearedByOthers: true,
    firstContactFear: 78,
    deterrence: 88,
    cause: 'Documented, separate encounters with Harrow, the unnamed Bitterglass Custody Warden and a Rovan-led lancer column; opponents fear his discipline, misdirection and willingness to accept personal risk, not superhuman strength.',
    boundary: 'Fear varies by evidence and direct experience. Harrow and the Warden remember personal injuries; Rovan remains strategically wary rather than personally terrified; the lancers are cautious on northern patrols.'
  },
  independentAims: [
    'Locate and confront Bastian Harrow without sacrificing the Unpardoned needlessly.',
    'Protect Roderan’s surviving children without claiming authority over them.',
    'Preserve the names and evidence connected to the Ashen Hearth and Bitterglass.',
    'Remain outside the Domain unless Eldar grants lawful permission.'
  ],
  canonLedger: HALVAR_GARAMOV_CANON
};
