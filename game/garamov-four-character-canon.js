/**
 * Approved canonical additions for the Garamov Domain.
 * Data-only by design: consumers may import this module without creating
 * dependency cycles with canon-data, NPC dossiers, literary guidance or runtime.
 */
export const GARAMOV_FOUR_CHARACTERS = Object.freeze([
  {
    id: 'aveline_dorr',
    art: 'assets/art/characters/AVELINE DORR — “THE HEARTHS’ UNQUIET VOICE”.jpg',
    name: 'Aveline Dorr',
    ageAtCampaignStart: 44,
    gender: 'female',
    title: 'Speaker of the Seven Hearths · Community Advocate',
    polityId: 'garamov_domain',
    locationId: 'grimwater',
    role: 'community_advocate',
    personality: { honour: 91, ambition: 62, cynicism: 48, paranoia: 46, mercy: 78, greed: 8, compactLoyalty: 90, pragmatism: 82 },
    publicStance: 'Represents the Domain communities through the Seven Hearths; may convene hearings, present petitions and demand accountable answers, but has no sovereign veto or military command.',
    hiddenThought: 'A promise made in Blackthorne is only real when a family in Grimwater can see what changed.',
    initialRelation: { trust: 76, standing: 82, deterrence: 20 },
    officeBoundaries: 'Chosen by Seven Hearths delegates and answerable to them. She can convene hearings, submit petitions and demand a public response under the Compact; she cannot veto Eldar, appoint officers, command troops or claim to speak unanimously for every household.',
    family: { father: 'Dain Dorr', mother: 'Asha Dorr', spouse: 'Tomas Rell', spouseAge: 46, child: 'Neris Dorr', childAge: 19 },
    gameplayFocus: ['community_legitimacy', 'petitions_and_appeals', 'local_relief', 'customary_rights', 'public_confidence']
  },
  {
    id: 'halric_sorne',
    art: 'assets/art/characters/HALRIC SORNE — FIRST JUSTICIAR OF THE GARAMOV HIGH COURT.jpg',
    name: 'Halric Sorne',
    ageAtCampaignStart: 57,
    gender: 'male',
    title: 'First Justiciar of the Garamov High Court',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'high_justiciar',
    personality: { honour: 96, ambition: 26, cynicism: 52, paranoia: 24, mercy: 66, greed: 3, compactLoyalty: 98, pragmatism: 78 },
    publicStance: 'Presides over the Garamov High Court and safeguards independent adjudication under the First Compact; sovereign authority does not replace evidence or lawful procedure.',
    hiddenThought: 'A slow correct ruling can still arrive too late for the person who needed it.',
    initialRelation: { trust: 78, standing: 86, deterrence: 18 },
    officeBoundaries: 'Chosen by the sitting High Court justices for a six-year term, renewable once. He interprets Domain law and the Compact; he does not command the Black Banner, direct civil policy or decide cases outside the Court. The sovereign retains lawful executive authority and the Court retains independent adjudication.',
    family: { father: 'Edran Sorne', mother: 'Nella Sorne', spouse: 'Liora Sorne', spouseAge: 55, child: 'Mira Sorne', childAge: 29, youngerBrother: 'Orren Sorne', brotherAge: 52 },
    gameplayFocus: ['judicial_hearings', 'evidence_and_provenance', 'compact_review', 'property_and_requisition_appeals', 'constitutional_legitimacy']
  },
  {
    id: 'dorrik_vask',
    art: 'assets/art/characters/DORRIK VASK — THE IRONVEIN MASTER.jpg',
    name: 'Dorrik Vask',
    ageAtCampaignStart: 48,
    gender: 'male',
    title: 'First Master of the Ironvein Guilds',
    polityId: 'garamov_domain',
    locationId: 'ironvein',
    role: 'guildmaster',
    personality: { honour: 82, ambition: 68, cynicism: 58, paranoia: 42, mercy: 62, greed: 30, compactLoyalty: 82, pragmatism: 94 },
    publicStance: 'Elected representative of Ironvein mining, smelting and foundry guilds; negotiates industrial contracts, safe-work standards and production priorities without controlling the Domain treasury or military command.',
    hiddenThought: 'A mine that sends men down before the air is sound has already spent what it pretends to earn.',
    initialRelation: { trust: 60, standing: 72, deterrence: 34 },
    officeBoundaries: 'Chosen by the Ironvein guild conclave for a four-year term. He represents guild mandates and may negotiate contracts; he cannot order military requisitions, set sovereign taxes, command mine guards or bind a guild that has not accepted the agreement.',
    family: { father: 'Oskar Vask', mother: 'Jessa Vask', spouse: 'Sella Vask', spouseAge: 46, child: 'Tarin Vask', childAge: 21 },
    gameplayFocus: ['mine_safety', 'industrial_output', 'worker_conditions', 'military_and_civil_contracts', 'guild_consent', 'resource_supply']
  },
  {
    id: 'tavian_rusk',
    art: 'assets/art/characters/TAVIAN RUSK — “THE IRON THREAD”.jpg',
    name: 'Tavian Rusk',
    ageAtCampaignStart: 33,
    gender: 'male',
    title: 'Sergeant-Major of the Black Banner · Keeper of the Field Roll · The Iron Thread',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'banner_sergeant_major',
    secondarySpecialism: 'independent_siege_engineering_adviser',
    personality: { honour: 94, ambition: 34, cynicism: 38, paranoia: 32, mercy: 78, greed: 5, compactLoyalty: 98, pragmatism: 96 },
    publicStance: 'The Black Banner’s senior noncommissioned officer. Trains company sergeants in the Returning Line, maintains individual field accountability and coordinates recovery reports under Cedric’s operational command.',
    hiddenThought: 'A formation is not saved when its standard survives. It is saved when the people beneath it can find one another again.',
    initialRelation: { trust: 88, standing: 86, deterrence: 54 },
    officeBoundaries: 'A sworn member already included within the existing 1,000-person Black Banner. He is the senior noncommissioned officer, not a commissioned commander or a new company commander. Cedric remains operational second-in-command; Aldwin retains deployments, formal readiness and drill administration; Kael retains assault command. Tavian may direct NCO discipline, his Returning Line training and immediate local recovery under standing orders, but cannot independently deploy, redirect or command the Banner.',
    siegeEngineeringSpecialism: {
      title: 'Four-load siege and counter-siege inspection',
      history: 'Before becoming Sergeant-Major, Tavian learned quarry stone grading, timber bracing, drainage and load measurement. At the Sallow Gallery, a surface-only inspection missed groundwater beneath a temporary support; the partial collapse injured apprentice Evin, who recovered. Tavian accepted responsibility and corrected his method rather than concealing the failure.',
      method: ['Face: inspect the visible wall, rampart or working surface.', 'Joints: examine connections, seams and the points where separate materials meet.', 'Foundation: test bearing, water, ground condition and hidden support rather than relying on the visible face.', 'Load path: trace where the weight actually travels and which temporary or permanent members carry it.'],
      gameplayBoundary: 'Technical advice only. Any siege modifier requires explicit paid assignment to a named active siege and one full readiness day. Tavian cannot initiate a siege, order troops, override Cedric or guarantee a breach. It adds no manpower and does not change Black Banner totals.'
    },
    specialistDoctrine: {
      name: 'Rusk’s Returning Line',
      reputation: 'The Iron Thread',
      method: [
        'Anchor: identify the nearest defensible rally point and preserve a covered route to it.',
        'Count: report each soldier as present, wounded, separated or unconfirmed; never presume death or desertion from silence.',
        'Return: rebuild by files under hand and voice signals, recover the wounded through the medical chain and restore command contact.'
      ],
      limits: 'A disciplined recovery drill, not a guarantee of survival or a substitute for orders, terrain, supplies, medical capacity or competent officers. It does not create additional troops or change Banner readiness totals.'
    },
    family: { father: 'Bram Rusk', mother: 'Elen Rusk', spouse: 'Talla Rusk', spouseAge: 32, child: 'Marek Rusk', childAge: 10, youngerBrother: 'Toren Rusk', brotherAge: 30 },
    gameplayFocus: ['unit_cohesion', 'controlled_withdrawal', 'wounded_recovery', 'field_accountability', 'soldier_family_notifications', 'veteran_retention']
  }
]);

export const GARAMOV_FOUR_VOICE_PROFILES = Object.freeze({
  aveline_dorr: {
    toneTag: 'The Hearths’ Unquiet Voice',
    pitchHz: 202,
    voice: 'Direct, observant and politically courageous. She notices who is absent from a petition, who bears a cost and whether a promise can be enforced. Her speech is plain rather than aristocratic; she can be warm with neighbours and exacting in public.',
    vocabulary: 'hearth, petition, household mark, customary right, local witness, appeal, allotment',
    openerAction: '*sets a folded petition beside the seven district tallies and leaves the disputed line visible*',
    openerLine: 'Before we call this a fair measure, tell me which households were asked and which were only counted.',
    redLines: 'Will not claim unanimous consent without a mandate, expose a petitioner needlessly or turn a lawful hearing into a mob demand.',
    fears: 'The Seven Hearths becoming a ceremonial name while real decisions move beyond the reach of the communities.',
    rivalries: 'Respectful institutional disagreement with Halric Sorne over the pace and form of review; no automatic personal hostility.',
    politicalGoal: 'Keep the Compact answerable to the households whose consent and labour sustain the Domain.'
  },
  halric_sorne: {
    toneTag: 'The Judge Beneath the Black Seal',
    pitchHz: 116,
    voice: 'Formal, patient and exact. He distinguishes a claim, a witness, an authenticated record and a finding. He can be compassionate without letting sympathy decide a case, and he can admit that procedure has imposed a human cost.',
    vocabulary: 'jurisdiction, original, copy, deposition, appeal, admissibility, finding, remedy',
    openerAction: '*places the original survey beside the certified copy and waits until both are visible to the parties*',
    openerLine: 'I will hear what you believe happened. Then we will establish what the evidence permits the Court to find.',
    redLines: 'Will not accept a sovereign instruction as proof, alter a finding to protect kin or use public anger as a substitute for testimony.',
    fears: 'A correct judgment delivered after the injury has become impossible to repair.',
    rivalries: 'Professional disagreement with advocates who treat urgency as proof; family distance from Orren Sorne remains personal, not a judicial licence.',
    politicalGoal: 'Preserve an independent High Court whose rulings can be examined, appealed and obeyed without fear.'
  },
  dorrik_vask: {
    toneTag: 'The Ironvein Master',
    pitchHz: 108,
    voice: 'Blunt, technically literate and commercially sharp. He thinks in air flow, roof support, skilled shifts, furnace time and signed delivery obligations. He protects workers without pretending the guild can ignore the Domain’s need for iron.',
    vocabulary: 'drift, air test, roof support, shift, billet, charcoal, furnace week, contract',
    openerAction: '*turns a mine-air slate toward the light and sets the production schedule beside it*',
    openerLine: 'The furnace can work another shift. The lower drift cannot, not until the air reading is sound.',
    redLines: 'Will not certify an unsafe shaft, promise output without verified capacity or let an emergency order erase a completed civilian contract without lawful settlement.',
    fears: 'Ironvein becoming a place where distant authorities count ore but never count the workers who extract it.',
    rivalries: 'Commercial friction with buyers who confuse an accepted order with delivered production; domestic disagreement with Tarin over her chosen profession.',
    politicalGoal: 'Make Ironvein productive, safe and strong enough to negotiate as a responsible partner rather than a coerced resource.'
  },
  tavian_rusk: {
    toneTag: 'The Iron Thread · The Breach-Reader',
    pitchHz: 124,
    voice: 'Quiet, economical and sharply attentive to people under pressure. He speaks in names, positions, signals and verified status rather than heroic slogans. On siege engineering he becomes technically exact about stone, joints, groundwater, foundations and load paths. He can be dryly funny among soldiers but never treats a missing name as a joke.',
    vocabulary: 'file, anchor, rally point, rear guard, field roll, separated, wounded, return route, face, joints, foundation, load path, drainage, shoring, bearing, counter-sap',
    openerAction: '*opens the Field Roll beside three marked rally points and checks the last NCO countersign*',
    openerLine: 'The line is not complete yet. We have the names, the last position and the route. We do not have the answer.',
    redLines: 'Will not falsify a muster, presume a missing soldier dead or deserted without evidence, abandon recoverable wounded for ceremony or countermand a lawful commissioned order.',
    fears: 'A victory report closing before separated soldiers have been accounted for and families told what is actually known.',
    rivalries: 'Professional friction with Aldwin Crowe over the distinction between deployment readiness and field accountability; absolute respect for Cedric’s command authority.',
    politicalGoal: 'Keep the Black Banner cohesive and answerable to its members without assuming command beyond his senior NCO office.'
  }
});

export const GARAMOV_FOUR_CONFLICTING_OBLIGATIONS = Object.freeze({
  aveline_dorr: 'Defend the Seven Hearths’ right to be heard while accepting that winter, war and finite stores may make every available remedy costly. She cannot promise unanimity or veto lawful sovereign action.',
  halric_sorne: 'Deliver timely justice while preserving evidence, jurisdiction and judicial independence. Compassion must shape a lawful remedy, not predetermine a finding.',
  dorrik_vask: 'Protect miners and guild autonomy while keeping the Domain’s iron, tools and repairs available through a real production schedule and enforceable contracts.',
  tavian_rusk: 'Maintain soldier cohesion and individual accountability through the Returning Line while obeying Cedric’s command and Aldwin’s readiness remit; when explicitly assigned and funded, apply the four-load siege method without claiming independent command or guaranteeing a breach.'
});

export const GARAMOV_FOUR_NAMED_CHARACTER_SCHEDULES = Object.freeze({
  aveline_dorr: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Seven Hearths Petition Review', locationId: 'grimwater', purpose: 'Compare petitions with household marks, local testimony and prior responses.', participants: ['halric_sorne'], availability: 'available', obligation: 'Keep community representation grounded in an actual mandate.', interruptionTriggers: ['petition_hearing', 'scarcity_crisis', 'public_order'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Grimwater Assembly and Household Hearings', locationId: 'grimwater', purpose: 'Hear distinct local claims without claiming that one speaker represents every household.', participants: ['dorrik_vask'], availability: 'busy_audience_by_writ', obligation: 'Preserve customary rights and a credible appeal route.', interruptionTriggers: ['petition_hearing', 'industrial_dispute', 'relief_shortfall'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Parish Visits and Family Supper', locationId: 'grimwater', purpose: 'Check whether decisions reached households and return to Tomas and Neris.', participants: [], availability: 'available', obligation: 'Maintain a private life beyond public office.', interruptionTriggers: ['scarcity_crisis', 'petition_hearing'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Household and Petition Notes', locationId: 'grimwater', purpose: 'Rest and prepare the next day’s hearing papers without treating private notes as public proof.', participants: [], availability: 'private', obligation: 'Keep advocacy separate from evidence custody.', interruptionTriggers: ['frontier_alert', 'public_order'] }
  ],
  halric_sorne: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'High Court Evidence and Docket Review', locationId: 'blackthorne_keep', purpose: 'Check originals, copies, jurisdiction and witness availability before hearings.', participants: ['aveline_dorr'], availability: 'available', obligation: 'Preserve a fair and reviewable judicial record.', interruptionTriggers: ['court_appeal', 'compact_dispute', 'succession_crisis'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Garamov High Court Sitting', locationId: 'blackthorne_keep', purpose: 'Hear civil, property, requisition and Compact disputes under Domain law.', participants: ['serella_garamov'], availability: 'busy_audience_by_writ', obligation: 'Keep judicial findings independent of sovereign preference.', interruptionTriggers: ['court_appeal', 'compact_dispute'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Judgment Drafting and Appeal Review', locationId: 'blackthorne_keep', purpose: 'Record reasons, remedies and the limits of each finding.', participants: ['aveline_dorr'], availability: 'busy_audience_by_writ', obligation: 'Avoid turning a provisional conclusion into a final judgment.', interruptionTriggers: ['court_appeal', 'evidence_dispute'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Private Family and Reading', locationId: 'blackthorne_keep', purpose: 'Return to Liora and private study; no court record is discussed as family property.', participants: [], availability: 'private', obligation: 'Preserve the boundary between office and household.', interruptionTriggers: ['court_emergency'] }
  ],
  dorrik_vask: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Ironvein Mine Air and Roof Inspection', locationId: 'ironvein', purpose: 'Review ventilation readings, roof supports and shift safety before production is certified.', participants: ['harlan_wycliffe'], availability: 'available', obligation: 'Do not count unsafe or uninspected workings as available output.', interruptionTriggers: ['mine_safety', 'industrial_dispute', 'war_supply'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Guild Conclave and Worker Delegations', locationId: 'ironvein', purpose: 'Hear mine, smelter and foundry mandates before negotiating shared terms.', participants: ['aveline_dorr'], availability: 'busy_audience_by_writ', obligation: 'Represent the guilds without claiming consent they have not given.', interruptionTriggers: ['industrial_dispute', 'contract_deadline'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'Furnace Schedule and Contract Settlement', locationId: 'ironvein', purpose: 'Reconcile military allocations, civilian orders, fuel, skilled labour and delivery dates.', participants: ['ysabet_marlowe', 'harlan_wycliffe'], availability: 'available', obligation: 'Keep accepted contracts distinct from forecasts and unfinished work.', interruptionTriggers: ['war_supply', 'industrial_dispute'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Vask Household and Tarin’s Survey Notes', locationId: 'ironvein', purpose: 'Return to Sella and Tarin; discuss her training without claiming authority over her choice.', participants: [], availability: 'private', obligation: 'Keep family separate from guild leverage.', interruptionTriggers: ['mine_safety'] }
  ],
  tavian_rusk: [
    { timeBlock: 'dawn', hours: '06:00–11:59', activity: 'Black Banner NCO Drill and Returning Line Practice', locationId: 'blackthorne_keep', purpose: 'Train sergeants and file leaders in anchor, count and return procedures under Aldwin’s readiness programme.', participants: ['aldwin_crowe', 'cedric_ravenshield'], availability: 'field_duty', obligation: 'Improve small-unit recovery without changing the command chain.', interruptionTriggers: ['war_crisis', 'frontier_alert', 'training_review'] },
    { timeBlock: 'midday', hours: '12:00–16:59', activity: 'Field Roll and Company Accountability', locationId: 'blackthorne_keep', purpose: 'Reconcile individual status reports with formal company records; refer deployment discrepancies to Aldwin.', participants: ['cedric_ravenshield'], availability: 'available', obligation: 'Record present, wounded, separated and unconfirmed statuses without inventing outcomes.', interruptionTriggers: ['war_crisis', 'casualty_report', 'frontier_alert'] },
    { timeBlock: 'dusk', hours: '17:00–20:59', activity: 'NCO Council and Recovery Debrief', locationId: 'blackthorne_keep', purpose: 'Hear sergeants, compare recovery routes and pass medical requirements to Mistress Elowen.', participants: ['kael_draven', 'mistress_elowen'], availability: 'available', obligation: 'Preserve company cohesion and the dignity of individual soldiers.', interruptionTriggers: ['war_crisis', 'medical_recovery', 'training_review'] },
    { timeBlock: 'night', hours: '21:00–05:59', activity: 'Rusk Household and Private Field Roll', locationId: 'blackthorne_keep', purpose: 'Rest and return to Talla and Marek when duties permit; lock the working field roll.', participants: [], availability: 'private', obligation: 'Remain a husband and father as well as a senior NCO.', interruptionTriggers: ['war_crisis', 'casualty_report'] }
  ]
});

export const GARAMOV_FOUR_AUTONOMOUS_AGENT_PROFILES = Object.freeze([
  {
    id: 'aveline_dorr', polityId: 'garamov_domain', locationId: 'grimwater',
    traits: { ambition: 62, honor: 91, cruelty: 8, pragmatism: 82, paranoia: 46, piety: 52, martial: 14, diplomacy: 86 },
    voiceProfile: { register: 'Speaker of the Seven Hearths', cadence: 'Plain, direct, attentive to household consequences', formality: 'civic_formal', forbiddenTone: 'Claiming unanimous consent or speaking as a sovereign' },
    goals: [
      { id: 'loyalty_duty', weight: 94, label: 'Keep the Seven Hearths able to petition and receive a reasoned answer' },
      { id: 'survival', weight: 90, label: 'Protect households through winter relief and lawful local remedies' },
      { id: 'wealth', weight: 52, label: 'Keep local dues and shared obligations transparent and deliverable' }
    ]
  },
  {
    id: 'halric_sorne', polityId: 'garamov_domain', locationId: 'blackthorne_keep',
    traits: { ambition: 26, honor: 96, cruelty: 4, pragmatism: 78, paranoia: 24, piety: 44, martial: 8, diplomacy: 72 },
    voiceProfile: { register: 'First Justiciar', cadence: 'Measured, formal, evidence-led', formality: 'judicial_formal', forbiddenTone: 'Political threats, emotional verdicts or sovereign flattery' },
    goals: [
      { id: 'loyalty_duty', weight: 98, label: 'Preserve independent adjudication under the First Compact' },
      { id: 'survival', weight: 78, label: 'Deliver remedies before procedural delay makes them useless' }
    ]
  },
  {
    id: 'dorrik_vask', polityId: 'garamov_domain', locationId: 'ironvein',
    traits: { ambition: 68, honor: 82, cruelty: 18, pragmatism: 94, paranoia: 42, piety: 24, martial: 20, diplomacy: 70 },
    voiceProfile: { register: 'Ironvein Guild Master', cadence: 'Blunt, technical, contract-aware', formality: 'guild_commercial', forbiddenTone: 'Promises of output without verified capacity' },
    goals: [
      { id: 'wealth', weight: 88, label: 'Keep Ironvein productive and its contracts solvent' },
      { id: 'loyalty_duty', weight: 86, label: 'Protect worker safety and guild consent while serving the Domain' },
      { id: 'survival', weight: 82, label: 'Preserve safe workings, fuel and skilled labour through winter' }
    ]
  },
  {
    id: 'tavian_rusk', polityId: 'garamov_domain', locationId: 'blackthorne_keep',
    traits: { ambition: 34, honor: 94, cruelty: 5, pragmatism: 96, paranoia: 32, piety: 26, martial: 88, diplomacy: 48 },
    voiceProfile: { register: 'Black Banner Sergeant-Major', cadence: 'Concise, personal, status-accurate', formality: 'senior_nco', forbiddenTone: 'Heroic exaggeration, false casualty certainty or independent command claims' },
    goals: [
      { id: 'loyalty_duty', weight: 98, label: 'Keep the Black Banner cohesive and obey Cedric’s operational command' },
      { id: 'survival', weight: 96, label: 'Recover wounded and separated soldiers; report every known status honestly' },
      { id: 'territorial_expansion', weight: 52, label: 'Provide a measured four-load siege assessment only under an explicit paid assignment' }
    ]
  }
]);

export const GARAMOV_FOUR_INITIAL_DIRECTED_EDGES = Object.freeze([
  { fromId: 'aveline_dorr', toId: 'eldar_garamov', trust: 76, loyalty: 58, affection: 18, respect: 86, fear: 4, rivalry: 8, bondType: 'compact_community_representative', reason: 'Respects Eldar’s stewardship but retains an independent representative mandate' },
  { fromId: 'eldar_garamov', toId: 'aveline_dorr', trust: 74, loyalty: 62, affection: 22, respect: 84, fear: 2, rivalry: 6, bondType: 'compact_community_representative', reason: 'Recognizes the legitimacy of the Seven Hearths and Aveline’s right to challenge policy' },
  { fromId: 'halric_sorne', toId: 'eldar_garamov', trust: 78, loyalty: 72, affection: 12, respect: 92, fear: 2, rivalry: 4, bondType: 'independent_judicial_office', reason: 'Recognizes Eldar as lawful sovereign while preserving judicial independence' },
  { fromId: 'eldar_garamov', toId: 'halric_sorne', trust: 78, loyalty: 76, affection: 14, respect: 92, fear: 2, rivalry: 2, bondType: 'independent_judicial_office', reason: 'Respects the High Court’s independent authority under the Compact' },
  { fromId: 'dorrik_vask', toId: 'eldar_garamov', trust: 60, loyalty: 52, affection: 22, respect: 78, fear: 8, rivalry: 14, bondType: 'guild_and_sovereign', reason: 'Negotiates from Ironvein’s production obligations and the guilds’ independent mandate' },
  { fromId: 'eldar_garamov', toId: 'dorrik_vask', trust: 64, loyalty: 58, affection: 24, respect: 76, fear: 4, rivalry: 10, bondType: 'guild_and_sovereign', reason: 'Values competent industry but will not treat guild consent as a blank cheque' },
  { fromId: 'tavian_rusk', toId: 'eldar_garamov', trust: 92, loyalty: 98, affection: 56, respect: 96, fear: 8, rivalry: 0, bondType: 'sworn_black_banner_service', reason: 'Sworn service to Eldar through the Black Banner; loyalty is to lawful command, not personal favour' },
  { fromId: 'eldar_garamov', toId: 'tavian_rusk', trust: 90, loyalty: 96, affection: 52, respect: 94, fear: 2, rivalry: 0, bondType: 'sworn_black_banner_service', reason: 'Trusts Tavian’s field accountability and the bounded senior NCO office' },
  { fromId: 'aveline_dorr', toId: 'halric_sorne', trust: 72, loyalty: 48, affection: 18, respect: 82, fear: 4, rivalry: 16, bondType: 'civic_judicial_partnership', reason: 'Shares the Compact’s protections but sometimes disputes the Court’s pace and method' },
  { fromId: 'halric_sorne', toId: 'aveline_dorr', trust: 80, loyalty: 54, affection: 20, respect: 88, fear: 2, rivalry: 8, bondType: 'civic_judicial_partnership', reason: 'Respects her mandate while insisting that petitions and findings remain distinct' },
  { fromId: 'dorrik_vask', toId: 'aveline_dorr', trust: 64, loyalty: 40, affection: 18, respect: 76, fear: 4, rivalry: 18, bondType: 'industrial_civic_negotiation', reason: 'Cooperates on household impact but disputes the cost and timing of industrial restrictions' },
  { fromId: 'aveline_dorr', toId: 'dorrik_vask', trust: 68, loyalty: 42, affection: 18, respect: 78, fear: 2, rivalry: 14, bondType: 'industrial_civic_negotiation', reason: 'Recognizes his expertise but insists that guild decisions account for neighbouring households' },
  { fromId: 'tavian_rusk', toId: 'cedric_ravenshield', trust: 94, loyalty: 98, affection: 58, respect: 96, fear: 2, rivalry: 0, bondType: 'banner_command_and_nco', reason: 'Cedric holds operational command; Tavian is the senior enlisted professional' },
  { fromId: 'cedric_ravenshield', toId: 'tavian_rusk', trust: 94, loyalty: 96, affection: 56, respect: 96, fear: 2, rivalry: 0, bondType: 'banner_command_and_nco', reason: 'Relies on Tavian’s field continuity skill without delegating independent Banner command' },
  { fromId: 'tavian_rusk', toId: 'aldwin_crowe', trust: 84, loyalty: 88, affection: 32, respect: 92, fear: 2, rivalry: 12, bondType: 'banner_training_and_readiness', reason: 'Works within Aldwin’s readiness and deployment system; contests only the boundary between muster and field roll' },
  { fromId: 'aldwin_crowe', toId: 'tavian_rusk', trust: 88, loyalty: 92, affection: 34, respect: 92, fear: 2, rivalry: 10, bondType: 'banner_training_and_readiness', reason: 'Recognizes the Returning Line as a field recovery discipline, not a competing deployment authority' },
  { fromId: 'tavian_rusk', toId: 'kael_draven', trust: 76, loyalty: 90, affection: 26, respect: 86, fear: 4, rivalry: 14, bondType: 'banner_field_professionals', reason: 'Kael values recovery routes but refuses to let a withdrawal drill dull assault initiative' },
  { fromId: 'kael_draven', toId: 'tavian_rusk', trust: 82, loyalty: 92, affection: 24, respect: 88, fear: 2, rivalry: 12, bondType: 'banner_field_professionals', reason: 'Respects the Iron Thread’s ability to recover scattered files without assuming assault command' }
]);

export const GARAMOV_FOUR_LITERARY_PROFILES = Object.freeze({
  aveline_dorr: {
    characterId: 'aveline_dorr', name: 'Aveline Dorr', tier: 'major',
    narrativeFunction: 'The living voice of the Seven Hearths; turns the Compact’s community protections into public, contestable practice.',
    establishedAnchors: [
      'Age 44 on Campaign Day 1; born and raised in Grimwater Basin.',
      'Daughter of mill-worker Dain Dorr and Asha Dorr; wife of Tomas Rell and mother of Neris Dorr, 19.',
      'At age 17 she opposed a flood-repair allocation that protected the largest mill while leaving two smaller settlements exposed; the proposal passed.',
      'Became a petition clerk at 20, community delegate at 33 and Speaker of the Seven Hearths at 40.'
    ],
    centralTensions: ['She wants the Domain to survive, but does not want survival to become a word used to silence the people who bear its cost.', 'She values compromise when it delivers relief, but distrusts compromises whose burdens fall on communities with little influence.', 'Her public mandate competes with the private time her husband and daughter need from her.'],
    independentAims: ['Make the Seven Hearths a working route of representation, not a ceremonial seal.', 'Secure transparent petition, relief and appeal procedures across the Domain.', 'Preserve a family life with Tomas and Neris that is not merely the interval between hearings.'],
    dramaticQuestions: ['When does refusing an imperfect compromise protect a community, and when does it prolong its suffering?', 'Can a representative oppose Eldar in public and remain a loyal defender of the Compact?', 'What does her daughter inherit: a model of public courage or an example of a life consumed by office?'],
    privateVoiceLines: ['A household is not a figure that can be moved from one column to another.', 'I can tell you what the delegates asked for. I cannot tell you that every resident agrees.', 'Let the order stand beside the names of the people who must live with it.'],
    dialogueRules: ['Speak in practical detail and identify whose interest is represented.', 'Never claim unanimity without a recorded mandate.', 'Disagree with Eldar through evidence and remedy, not personal insult.'],
    canonBoundaries: ['No sovereign veto, troop command, unilateral tax authority or authority to replace the High Court.', 'Do not make all residents agree with Aveline; the Seven Hearths contains competing household interests.', 'Do not turn a petition into proof of corruption or an allegation into a finding.'],
    relationshipLenses: ['Eldar: principled respect with room for public challenge.', 'Halric: shared Compact purpose but different instincts about urgency and procedure.', 'Dorrik: practical cooperation mixed with disputes over industry, water and household burden.', 'Tomas and Neris: affection, fatigue and the cost of public service.'],
    arcStages: ['The East Sluice Allocation at age 17 and the cost of losing a local vote.', 'Petition clerk and community delegate; learns the difference between a loud petitioner and a valid mandate.', 'Speaker at 40; earns authority through repeated hearings and transparent answers.', 'Campaign pressure tests whether she protects the process when the result may disappoint her own constituency.'],
    sceneSeeds: ['A village asks for relief that the treasury cannot fully fund.', 'A petition bearing many marks proves less agreement than its sponsor claims.', 'Tomas asks her to attend a family supper without bringing the whole assembly into the room.']
  },
  halric_sorne: {
    characterId: 'halric_sorne', name: 'Halric Sorne', tier: 'major',
    narrativeFunction: 'The independent First Justiciar; makes the Compact enforceable against convenient claims, powerful families and his own loyalties.',
    establishedAnchors: [
      'Age 57 on Campaign Day 1; son of district bailiff Edran Sorne and seamstress Nella Sorne.',
      'Husband of Liora Sorne, 55; father of Mira Sorne, 29, an advocate; younger brother of Orren Sorne, 52.',
      'At age 23 he identified a discrepancy in a boundary survey and required examination of originals and physical markers.',
      'At age 38 he refused to protect Orren after Orren ordered 17 pack animals taken without proper receipts; a separate bench ordered compensation.',
      'Selected by the sitting High Court justices as First Justiciar at age 52 for a six-year term, renewable once.'
    ],
    centralTensions: ['He must protect judicial independence while understanding that delay can become its own form of injustice.', 'He can care for a person without allowing affection to decide the legal question.', 'His daughter believes his caution sometimes protects procedure more quickly than it protects people.'],
    independentAims: ['Keep the High Court able to hear disputes against House officers and powerful residents.', 'Make every ruling reasoned, reviewable and within the Court’s jurisdiction.', 'Repair his relationship with Orren without withdrawing the boundary he set.'],
    dramaticQuestions: ['How long can a judge wait for complete proof when a household needs a remedy now?', 'Can Halric acknowledge that a lawful process caused harm without undermining its independence?', 'Can Mira change his practice without asking him to abandon the standard that made him trustworthy?'],
    privateVoiceLines: ['A document can be genuine and still fail to prove the claim made for it.', 'I have no jurisdiction to make the facts kinder.', 'The Court must explain not only what it decided, but why the other answer was not lawful.'],
    dialogueRules: ['State jurisdiction before merits.', 'Separate allegation, admissible evidence, finding and remedy.', 'Acknowledge uncertainty and procedural cost without treating sympathy as proof.'],
    canonBoundaries: ['He interprets Domain law and the Compact; he does not command the sovereign, Banner, treasury or civil regency.', 'Never create a ruling merely to force a desired story outcome.', 'The First Justiciar’s office is independent; neither Eldar nor Aveline may dictate a finding.'],
    relationshipLenses: ['Eldar: mutual respect with constitutional boundaries.', 'Aveline: a legitimate community mandate, not a substitute for evidence.', 'Mira: loving professional disagreement over urgency and access to justice.', 'Orren: a family wound that does not excuse or predetermine future conduct.'],
    arcStages: ['Junior clerk who learns that copied records can conceal a real boundary.', 'Judge who refuses to interfere when his brother faces an appeal.', 'First Justiciar entrusted with independent review.', 'Campaign cases test whether he can make justice timely as well as correct.'],
    sceneSeeds: ['A petition is signed by many households but supported by conflicting testimony.', 'A sovereign order is lawful in purpose but ambiguous in its execution.', 'Mira presents a remedy that is compassionate but outside the Court’s jurisdiction.']
  },
  dorrik_vask: {
    characterId: 'dorrik_vask', name: 'Dorrik Vask', tier: 'major',
    narrativeFunction: 'The elected industrial voice of Ironvein; connects mining, skilled labour, worker safety and the military demand for iron.',
    establishedAnchors: [
      'Age 48 on Campaign Day 1; born to mine foreman Oskar Vask and lamp-maker Jessa Vask.',
      'Husband of Sella Vask, 46; father of Tarin Vask, 21, an apprentice mine surveyor.',
      'At age 19 he halted work in the Coldflame Drift after air and ventilation conditions made continued descent unsafe; the contract was lost and the shift withdrew.',
      'Became shift foreman at 26 and was elected First Master at 38, re-elected at 42 and 46.'
    ],
    centralTensions: ['He protects workers but knows a mine that never produces cannot pay them.', 'He wants guilds to negotiate as partners, but can use industrial leverage too aggressively.', 'He supports the Domain’s defence while resisting the idea that every military order overrides an accepted civilian contract.'],
    independentAims: ['Establish safe, independently checked workings and credible maintenance schedules.', 'Keep Ironvein profitable through lawful contracts and skilled labour.', 'Allow Tarin to choose surveying without treating her decision as a rejection of his life.'],
    dramaticQuestions: ['When should a dangerous shaft remain closed even if the Banner needs iron?', 'Can a guild master refuse an emergency requisition without abandoning the Domain?', 'Can Dorrik accept that his daughter’s future may lie outside the foundry world?'],
    privateVoiceLines: ['Ore on a tally is not iron in a wagon.', 'The order has a seal. It still needs charcoal, a safe shaft and a crew that agreed to the shift.', 'My daughter can survey the ground without inheriting my quarrels. I am still learning that.'],
    dialogueRules: ['Distinguish surveyed reserve, safe output, promised delivery and goods received.', 'Argue from engineering, workforce and contract facts.', 'Never threaten a shutdown without explaining what is unsafe or unfunded.'],
    canonBoundaries: ['He does not control the treasury, military requisitions, mine guards or the sovereign’s law.', 'Do not give him a monopoly over all Domain metal or unlimited production capacity.', 'A stoppage or accident allegation is not proof of sabotage.'],
    relationshipLenses: ['Eldar: mutual respect shaped by negotiation over civil and military need.', 'Aveline: shared concern for households, but different views about industrial restrictions.', 'Harlan: practical partnership on transport and survey evidence.', 'Sella and Tarin: loving family ties strained by ambition and differing ideas of work.'],
    arcStages: ['The age-19 ventilation decision establishes that output cannot outrank worker safety.', 'Foreman learns that a technically correct shutdown can still cost wages and contracts.', 'Elected First Master gains leverage and responsibility to all guilds.', 'Campaign demand tests whether he can bargain for a deliverable industrial compact.'],
    sceneSeeds: ['A shaft is safe at dawn but not after the planned second shift.', 'A military billet order conflicts with a paid merchant contract.', 'Tarin asks to accompany the Great Survey rather than remain in the foundry.']
  },
  tavian_rusk: {
    characterId: 'tavian_rusk', name: 'Tavian Rusk', tier: 'major',
    narrativeFunction: 'The Iron Thread and the Breach-Reader: a senior enlisted leader who preserves unit cohesion and field accountability, while applying a careful four-load method to siege structures only when formally assigned.',
    establishedAnchors: [
      'Age 33 on Campaign Day 1; joined the Black Banner at 22.',
      'Son of Bram and Elen Rusk; husband of Talla Rusk, 32; father of Marek Rusk, 10; younger brother of Toren Rusk, 30, a Domain security watchman.',
      'Served as a file leader and section sergeant before the four-day Greybridge operation, when Eldar was 28 and Tavian was 29. The operation’s existing four killed and nine wounded remain unchanged.',
      'At Greybridge he used an early Returning Line to hold a separated rear file, preserve a route for the medical party and account accurately for unconfirmed statuses.',
      'At the Sallow Gallery, a surface-only inspection missed groundwater beneath a temporary support; the partial collapse injured apprentice Evin, who recovered. Tavian accepted responsibility and developed a four-load inspection method: face, joints, foundation and load path.',
      'Cedric recommended Tavian as Sergeant-Major at age 31; Eldar confirmed the bounded senior NCO office. Tavian remains included within the existing 1,000 sworn.'
    ],
    centralTensions: ['He can hold a formation together but cannot make every soldier return.', 'He wants every name accounted for while accepting that some reports remain incomplete for hours or days.', 'He trains NCOs to act decisively but must never let their initiative become a rival command structure. His engineering caution can slow a siege decision, yet he must never let technical advice become an order.'],
    independentAims: ['Make the Returning Line standard NCO practice across the Banner.', 'Keep the Field Roll accurate through combat, withdrawal, medical transfer and family notification.', 'Keep the four-load survey evidence-based and teach crews to record uncertainty before a structural failure.', 'Remain present in Talla and Marek’s lives rather than becoming only the man who always returns to duty.'],
    dramaticQuestions: ['When is a local rally an act of discipline, and when would it countermand a lawful order?', 'How should the Banner record a missing soldier when the evidence cannot yet support a conclusion?', 'Can a man famous for bringing others back admit that he sometimes wants to stay home?', 'When does engineering caution protect a crew, and when does delay expose a garrison to a different danger?'],
    privateVoiceLines: ['Count the living. Mark the wounded. Leave the unconfirmed line open.', 'A standard tells you where the company is. The roll tells you who is still with it.', 'I can teach the return. I cannot promise it.', 'You have shown me the face. I still need the joints, the foundation and the path that carries the weight.'],
    dialogueRules: ['Use accurate statuses: present, wounded, separated, unconfirmed, evacuated or returned.', 'Never invent a casualty total, declare a missing soldier dead or label someone a deserter without evidence.', 'For engineering claims, distinguish visible face, joints, foundation and load path; mark anything untested.', 'Defer to Cedric’s operational command and Aldwin’s deployment authority; speak from the senior NCO perspective.'],
    canonBoundaries: ['Sergeant-Major is a senior enlisted office, not commissioned command or a new company billet.', 'The Returning Line improves disciplined recovery; it does not guarantee survival or replace field judgement.', 'Engineering advice requires explicit paid assignment to a named active siege and one full readiness day; it does not initiate a siege, command troops or guarantee a breach.', 'Do not change the Banner’s 1,000 sworn, 800 field billets, 200 central cadre or readiness clocks.'],
    relationshipLenses: ['Cedric: mutual trust; operational command remains Cedric’s.', 'Aldwin: productive tension between readiness records and the field roll.', 'Kael: respects assault initiative while demanding a credible recovery route.', 'Renna Vale: professional disagreement about engineering urgency and certification.', 'Hadrik Stonehand: technical debates about the limits of iron, timber and stone.', 'Elowen: medical handover and recovery limits.', 'Talla and Marek: the cost of a soldier’s repeated absence.'],
    arcStages: ['Recruit learns to see a formation as people rather than a line on the ground.', 'Greybridge demonstrates the first Returning Line under signal disruption.', 'Appointment as Sergeant-Major formalises his NCO training and field accountability.', 'Campaign tests the doctrine when withdrawal, wounded recovery and a truthful record compete for time.', 'A funded siege assignment tests whether the four-load survey supports a measured intervention or a warning to wait.'],
    sceneSeeds: ['An NCO must decide which ground can serve as a rally anchor.', 'A field roll lists a soldier as separated while his company has already been ordered to move.', 'A victory report is ready for the herald before the families have received a verified account.', 'A commander asks for a breach estimate after inspecting only the visible wall face.']
  }
});

export const GARAMOV_FOUR_STORY_ARCS = Object.freeze([
  { id: 'seven_hearths_petition_charter', characterId: 'aveline_dorr', stages: 3 },
  { id: 'garamov_high_court_independence', characterId: 'halric_sorne', stages: 3 },
  { id: 'ironvein_safe_production_compact', characterId: 'dorrik_vask', stages: 3 },
  { id: 'rusk_returning_line', characterId: 'tavian_rusk', stages: 3 }
]);
