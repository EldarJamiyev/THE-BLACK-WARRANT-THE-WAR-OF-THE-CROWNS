/**
 * Canonical House Garamov household professionals.
 *
 * Data-only by design: canon-data, NPC dossiers, literary guidance and the
 * Living Realm may consume these records without creating dependency cycles.
 * These are civilian household offices, not Black Banner billets or Domain
 * security posts.
 */
export const BLACKTHORNE_HOUSEHOLD_CHARACTERS = Object.freeze([
  {
    id: 'mathias_wrenford',
    name: 'Lord Mathias Wrenford',
    title: 'The Steady Hand · Seneschal of House Garamov',
    art: 'assets/art/characters/LORD MATHIAS WRENFORD — “THE STEADY HAND”.jpg',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'household_seneschal',
    gender: 'male',
    personality: { honour: 90, ambition: 24, cynicism: 38, paranoia: 32, mercy: 76, greed: 6, compactLoyalty: 94, pragmatism: 94 },
    publicStance: 'Coordinates House Garamov household administration, servants, domestic operations, estate service schedules, maintenance requests and accountable reporting.',
    hiddenThought: 'A household is kept by the obligations remembered and completed when no important guest is watching.',
    initialRelation: { trust: 80, standing: 84, deterrence: 20, respect: 88, loyalty: 90, affection: 28, fear: 4, resentment: 4 },
    officeBoundaries: 'Mathias is House Garamov’s Seneschal and coordinates routine domestic administration, service rosters, household supplies and maintenance requests. Master Garran Holt remains Castellan and Chief Steward, with authority over keep security, keys, access and physical fortress operations. Mistress Ysabet Marlowe retains treasury audit and expenditure authorization; Mathias submits and tracks approved household costs but cannot authorize treasury payments. He has no civil-regency, judicial, garrison or military command.',
    gameplayFocus: ['household_administration', 'servant_rosters', 'domestic_supplies', 'maintenance_requests', 'service_continuity', 'household_records']
  },
  {
    id: 'isolde_fenwick',
    name: 'Mistress Isolde Fenwick',
    title: 'The Quiet Healer · Resident Physician of House Garamov',
    art: 'assets/art/characters/MISTRESS ISOLDE FENWICK — “THE QUIET HEALER”.jpg',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'household_physician',
    gender: 'female',
    personality: { honour: 92, ambition: 18, cynicism: 34, paranoia: 30, mercy: 96, greed: 3, compactLoyalty: 92, pragmatism: 86 },
    publicStance: 'Provides private medical care, wound follow-up, preventive treatment and continuity of recovery for Eldar, Lady Serella and House Garamov household members.',
    hiddenThought: 'An old injury deserves attention even when its bearer has learned to hide the pain.',
    initialRelation: { trust: 82, standing: 80, deterrence: 12, respect: 90, loyalty: 88, affection: 34, fear: 2, resentment: 2 },
    officeBoundaries: 'Isolde is the resident physician for Eldar, Lady Serella and the private House Garamov household. She maintains private treatment and recovery records, conducts household health rounds and refers cases when specialist or infirmary care is required. Mistress Elowen remains Blackthorne’s Chief Physician, responsible for the institutional infirmary, medical staff, Black Banner medical readiness and battlefield recovery. Isolde may coordinate a handover with Elowen but cannot command the infirmary, overrule clinical triage or direct Banner surgeons. Medicine remains limited by medieval knowledge, supplies, infection risk and recovery time.',
    gameplayFocus: ['sovereign_private_health', 'household_medical_care', 'wound_follow_up', 'preventive_care', 'recovery_continuity', 'medical_confidentiality']
  },
  {
    id: 'tristan_valehart',
    name: 'Ser Tristan Valehart',
    title: 'Keeper of the Stables · House Garamov',
    art: 'assets/art/characters/SER TRISTAN VALEHART — “KEEPER OF THE STABLES”.jpg',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'household_stablemaster',
    gender: 'male',
    personality: { honour: 88, ambition: 22, cynicism: 36, paranoia: 26, mercy: 78, greed: 5, compactLoyalty: 92, pragmatism: 92 },
    publicStance: 'Manages House Garamov’s private riding horses, breeding stock, grooms, saddlery, stable stores and travel mounts for family members, messengers and visiting dignitaries.',
    hiddenThought: 'A sound mount is made by patient care, not by asking an exhausted animal for one more mile.',
    initialRelation: { trust: 78, standing: 78, deterrence: 18, respect: 86, loyalty: 88, affection: 26, fear: 3, resentment: 3 },
    officeBoundaries: 'Tristan manages the civilian House Garamov stables, private riding and breeding stock, grooms, saddlery and household travel mounts. His records remain separate from the Black Banner campaign horse pool and Domain military remounts. Dame Seraphine Ashford retains command of Black Banner cavalry; Tristan neither commands cavalry nor assigns military mounts. Harlan Wycliffe retains quartermaster authority over campaign supply and transport. Animal condition, feed, water, rest, tack and veterinary needs must be recorded honestly.',
    gameplayFocus: ['private_stable_operations', 'horse_welfare', 'breeding_stock', 'saddlery_and_tack', 'household_travel_mounts', 'groom_rosters']
  }
]);

export const BLACKTHORNE_HOUSEHOLD_VOICE_PROFILES = Object.freeze({
  mathias_wrenford: {
    toneTag: 'The Steady Hand · House Seneschal',
    pitchHz: 116,
    voice: 'Even, quietly authoritative and exceptionally organized; speaks in duties, service intervals, clear handovers and the human cost of making a household run. Diplomatic without flattery, he distinguishes a request from an approval and a completed task from a promise.',
    vocabulary: 'household roll, service rota, steward’s account, receiving list, work order, linen store, approved expense, handover',
    openerAction: '*opens the household daybook at the marked service page and places the signed work slips in separate piles*',
    openerLine: 'The household’s ordinary duties are accounted for, Your Grace. I have separated what is complete, what awaits approval and what needs another pair of hands.',
    redLines: 'Will not falsify a household return, conceal a service failure or spend treasury funds without the proper authorization.',
    fears: 'Small neglected duties accumulating until servants and residents bear a preventable crisis.',
    rivalries: 'No established personal feud; professional coordination with Garran Holt and Ysabet Marlowe requires clear boundaries.',
    politicalGoal: 'Keep House Garamov’s domestic life orderly, humane and continuous without displacing the offices responsible for security or finance.'
  },
  isolde_fenwick: {
    toneTag: 'The Quiet Healer · Resident Physician',
    pitchHz: 198,
    voice: 'Low, calm and observant, with the precise patience of a physician accustomed to people minimizing pain. Compassionate without indulgence; she asks about movement, sleep, fever, tenderness and the difference between a healed wound and a familiar one.',
    vocabulary: 'old wound, stiffness, pulse, clean linen, poultice, splint, rest, fever, recovery, treatment note',
    openerAction: '*sets a clean linen roll and a small stoppered jar beside her notes, then waits for an honest account of the injury*',
    openerLine: 'I can examine the old wound, Your Grace. I will not call it healed merely because you have learned to carry it.',
    redLines: 'Will not promise recovery, conceal a worsening symptom or allow rank to replace clinical need and honest observation.',
    fears: 'A familiar injury or private illness being hidden until treatment becomes harder and more painful.',
    rivalries: 'No established personal feud; maintains a professional division of responsibility with Mistress Elowen.',
    politicalGoal: 'Protect the long-term health and dignity of House Garamov’s private household through careful, confidential and medically honest care.'
  },
  tristan_valehart: {
    toneTag: 'Keeper of the Stables',
    pitchHz: 124,
    voice: 'Grounded, practical and attentive to animal behaviour; speaks in feed, water, gait, shoeing, fit, weather and the signs of fatigue. His manner is patient with horses and direct with people who mistake an animal’s obedience for unlimited capacity.',
    vocabulary: 'halter, girth, hoof, shoe, feed measure, water trough, remount, breeding stock, stable rota, saddle fit',
    openerAction: '*runs a careful hand down the saddle girth, checks the stitching and listens before approaching the waiting horse*',
    openerLine: 'The lower road is fit for a rested mount, Your Grace. I will not send an animal onto the upper pass until its feet, tack and condition have been checked.',
    redLines: 'Will not knowingly send an unfit or exhausted horse on the road, conceal an injury or falsify the private stable roll.',
    fears: 'A preventable animal injury caused by haste, poor tack or an ignored feed and rest requirement.',
    rivalries: 'No established personal feud; coordinates civilian stable care with Mathias Wrenford and the military boundary with Seraphine Ashford.',
    politicalGoal: 'Keep House Garamov’s private mounts sound, well-treated and ready for lawful household travel.'
  }
});

export const BLACKTHORNE_HOUSEHOLD_NAMED_SCHEDULES = Object.freeze({
  mathias_wrenford: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Household Office, Service Rolls & Daily Assignments',
      locationId: 'blackthorne_keep',
      purpose: 'Review staff attendance, room and hall service, daily domestic needs and urgent handovers with the offices affected.',
      participants: ['garran_holt', 'aliya_jamiyeva'],
      availability: 'available',
      obligation: 'Keep ordinary household operations staffed, recorded and humane.',
      interruptionTriggers: ['regency_duty', 'frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Domestic Stores, Work Orders & Approved Expense Tracking',
      locationId: 'blackthorne_keep',
      purpose: 'Reconcile household stores, submit maintenance requests and track—not authorize—expenditure approved through the treasury.',
      participants: ['ysabet_marlowe', 'garran_holt'],
      availability: 'available',
      obligation: 'Separate household need, approved expenditure, payment and completed work.',
      interruptionTriggers: ['trade_disruption', 'regency_duty', 'frontier_alert']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Household Staff Rota & Evening Operations Review',
      locationId: 'blackthorne_keep',
      purpose: 'Confirm evening service, overnight cover, stable handovers and unresolved domestic work without assuming military or gate authority.',
      participants: ['garran_holt', 'tristan_valehart'],
      availability: 'available',
      obligation: 'Make the next shift’s duties and outstanding responsibilities clear.',
      interruptionTriggers: ['frontier_alert', 'war_crisis', 'regency_duty']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Seneschal’s Desk & Household On-Call',
      locationId: 'blackthorne_keep',
      purpose: 'Close the routine service ledger, leave a clear handover and remain available for domestic continuity matters.',
      participants: ['aliya_jamiyeva'],
      availability: 'available',
      obligation: 'Maintain routine household continuity while escalating security, medical and treasury exceptions to their proper officers.',
      interruptionTriggers: ['frontier_alert', 'war_crisis', 'regency_duty']
    }
  ],
  isolde_fenwick: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Private Family Health Round & Recovery Notes',
      locationId: 'blackthorne_keep',
      purpose: 'Check ongoing household treatment, old injuries, sleep, mobility and symptoms that require observation or referral.',
      participants: ['eldar_garamov', 'aliya_jamiyeva'],
      availability: 'available',
      obligation: 'Provide careful private medical care without promising outcomes.',
      interruptionTriggers: ['medical_emergency', 'frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Household Treatment & Chief Physician Coordination',
      locationId: 'blackthorne_keep',
      purpose: 'Coordinate household referrals and clinically relevant handovers with Elowen while preserving separate private and infirmary records.',
      participants: ['mistress_elowen'],
      availability: 'available',
      obligation: 'Keep private household care complementary to the Chief Physician’s infirmary and Banner remit.',
      interruptionTriggers: ['medical_emergency', 'frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Preventive Care, Wound Follow-Up & Household Medical Record',
      locationId: 'blackthorne_keep',
      purpose: 'Review treatment response, dressing changes, pain and recovery needs with the patient or appropriate household attendant.',
      participants: ['serella_garamov'],
      availability: 'available',
      obligation: 'Record symptoms and treatment honestly; preserve confidentiality.',
      interruptionTriggers: ['medical_emergency', 'regency_duty', 'frontier_alert']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Resident Physician’s On-Call Chamber',
      locationId: 'blackthorne_keep',
      purpose: 'Remain available for urgent household medical calls and leave non-urgent treatment for the proper clinical round.',
      participants: [],
      availability: 'available',
      obligation: 'Respond to genuine medical need without claiming that every illness can be cured.',
      interruptionTriggers: ['medical_emergency', 'frontier_alert', 'war_crisis']
    }
  ],
  tristan_valehart: [
    {
      timeBlock: 'dawn', hours: '06:00–11:59',
      activity: 'Private Stable Opening & Animal Welfare Inspection',
      locationId: 'blackthorne_keep',
      purpose: 'Check feed, water, bedding, hooves, gait and the condition of each private household mount before work begins.',
      participants: ['mathias_wrenford'],
      availability: 'available',
      obligation: 'Keep private stable care separate from military horse accounting.',
      interruptionTriggers: ['frontier_alert', 'war_crisis', 'trade_disruption']
    },
    {
      timeBlock: 'midday', hours: '12:00–16:59',
      activity: 'Saddlery, Tack Fitting & Mount Conditioning',
      locationId: 'blackthorne_keep',
      purpose: 'Inspect saddles, girths, shoes and bridles; adjust work to each animal’s condition and the actual road ahead.',
      participants: ['seraphine_ashford'],
      availability: 'available',
      obligation: 'Never certify an unfit mount or substitute private stable records for a military muster.',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    },
    {
      timeBlock: 'dusk', hours: '17:00–20:59',
      activity: 'Household Riding, Messenger & Envoy Mount Preparation',
      locationId: 'blackthorne_keep',
      purpose: 'Prepare sound mounts for approved family travel, household messages and visiting dignitaries; report any animal that needs rest.',
      participants: ['mathias_wrenford'],
      availability: 'available',
      obligation: 'Match the mount to the rider, route, load and weather.',
      interruptionTriggers: ['frontier_alert', 'trade_disruption', 'war_crisis']
    },
    {
      timeBlock: 'night', hours: '21:00–05:59',
      activity: 'Stable Night Check & Animal Rest Rotation',
      locationId: 'blackthorne_keep',
      purpose: 'Check water, warmth, bedding and quiet; hand over any injury or unusual behaviour to the next groom.',
      participants: [],
      availability: 'available',
      obligation: 'Protect animal welfare through the night and record anything requiring attention.',
      interruptionTriggers: ['frontier_alert', 'war_crisis']
    }
  ]
});

export const BLACKTHORNE_HOUSEHOLD_INITIAL_DIRECTED_EDGES = Object.freeze([
  { fromId: 'mathias_wrenford', toId: 'eldar_garamov', trust: 80, loyalty: 90, affection: 28, respect: 88, fear: 4, rivalry: 4, bondType: 'household_seneschal', reason: 'Coordinates House Garamov domestic administration under Eldar’s sovereign authority.' },
  { fromId: 'eldar_garamov', toId: 'mathias_wrenford', trust: 82, loyalty: 86, affection: 30, respect: 88, fear: 2, rivalry: 2, bondType: 'household_seneschal', reason: 'Entrusts routine household administration to Mathias without transferring sovereign or treasury authority.' },
  { fromId: 'isolde_fenwick', toId: 'eldar_garamov', trust: 82, loyalty: 88, affection: 34, respect: 90, fear: 2, rivalry: 2, bondType: 'household_physician', reason: 'Provides confidential private medical care while preserving clinical honesty.' },
  { fromId: 'eldar_garamov', toId: 'isolde_fenwick', trust: 84, loyalty: 88, affection: 36, respect: 90, fear: 2, rivalry: 1, bondType: 'household_physician', reason: 'Entrusts private health and recovery matters to the resident physician.' },
  { fromId: 'tristan_valehart', toId: 'eldar_garamov', trust: 78, loyalty: 88, affection: 26, respect: 86, fear: 3, rivalry: 3, bondType: 'household_stable_service', reason: 'Maintains safe private riding and travel mounts for the sovereign household.' },
  { fromId: 'eldar_garamov', toId: 'tristan_valehart', trust: 80, loyalty: 86, affection: 26, respect: 86, fear: 2, rivalry: 2, bondType: 'household_stable_service', reason: 'Relies on honest animal condition and private stable readiness reports.' },
  { fromId: 'mathias_wrenford', toId: 'garran_holt', trust: 82, loyalty: 76, affection: 18, respect: 86, fear: 2, rivalry: 10, bondType: 'household_and_castellany', reason: 'Coordinates domestic service with Garran’s separate keep security and castellany authority.' },
  { fromId: 'garran_holt', toId: 'mathias_wrenford', trust: 80, loyalty: 74, affection: 16, respect: 86, fear: 2, rivalry: 10, bondType: 'household_and_castellany', reason: 'Relies on Mathias for routine domestic administration while retaining fortress access and security control.' },
  { fromId: 'mathias_wrenford', toId: 'ysabet_marlowe', trust: 76, loyalty: 70, affection: 16, respect: 84, fear: 2, rivalry: 8, bondType: 'household_finance_handover', reason: 'Submits household costs and tracks approved expenditure without claiming treasury authorization.' },
  { fromId: 'ysabet_marlowe', toId: 'mathias_wrenford', trust: 78, loyalty: 72, affection: 18, respect: 86, fear: 2, rivalry: 6, bondType: 'household_finance_handover', reason: 'Requires clear household requests and reconciled records before treasury approval.' },
  { fromId: 'isolde_fenwick', toId: 'mistress_elowen', trust: 86, loyalty: 72, affection: 28, respect: 92, fear: 1, rivalry: 4, bondType: 'private_and_infirmary_medicine', reason: 'Coordinates household treatment with Elowen’s Chief Physician and infirmary remit.' },
  { fromId: 'mistress_elowen', toId: 'isolde_fenwick', trust: 86, loyalty: 74, affection: 28, respect: 92, fear: 1, rivalry: 4, bondType: 'private_and_infirmary_medicine', reason: 'Accepts household referrals while retaining institutional triage and Banner medical authority.' },
  { fromId: 'tristan_valehart', toId: 'seraphine_ashford', trust: 78, loyalty: 58, affection: 16, respect: 84, fear: 2, rivalry: 12, bondType: 'civilian_and_military_horses', reason: 'Coordinates the boundary between private household mounts and Black Banner cavalry.' },
  { fromId: 'seraphine_ashford', toId: 'tristan_valehart', trust: 80, loyalty: 60, affection: 16, respect: 86, fear: 2, rivalry: 10, bondType: 'civilian_and_military_horses', reason: 'Values reliable horse care while retaining military cavalry command and campaign horse accounting.' }
]);

export const BLACKTHORNE_HOUSEHOLD_LITERARY_PROFILES = Object.freeze({
  mathias_wrenford: {
    characterId: 'mathias_wrenford',
    name: 'Lord Mathias Wrenford — The Steady Hand',
    tier: 'supporting',
    narrativeFunction: 'House Garamov’s Seneschal; coordinates the domestic work that lets the ancestral household function without replacing the offices around him.',
    establishedAnchors: [
      'The existing StoryCard identifies Mathias as House Garamov’s Seneschal, responsible for household administration, servants, estate operations, maintenance schedules, supplies and administrative reporting.',
      'He coordinates with Master Garran Holt on keep operations and Mistress Ysabet Marlowe on financial planning; neither office is transferred to him.',
      'His authority concerns routine household administration. He has no command of the Black Banner, Domain security, the treasury or civil regency.'
    ],
    centralTensions: [
      'Order protects servants and residents, but a procedure that ignores fatigue, weather or urgent need can become another burden.',
      'He must coordinate with Garran’s security rules without turning every domestic task into a gate protocol.',
      'Accurate household requests depend on Ysabet’s financial authority, even when a delay has immediate human consequences.'
    ],
    independentAims: [
      'Keep House Garamov’s domestic operations staffed, supplied and accountable.',
      'Preserve the dignity and practical knowledge of the people who perform daily household work.',
      'Make routine service continue through the sovereign’s absence without claiming authority that belongs elsewhere.'
    ],
    dramaticQuestions: [
      'When must a Seneschal challenge a routine that is technically correct but no longer workable?',
      'Can he keep the household efficient without treating servants as interchangeable entries on a rota?',
      'What should be recorded when the work is complete but the person who completed it has paid an unrecorded cost?'
    ],
    privateVoiceLines: [
      'A clean ledger is useful. A clean handover is better.',
      'I can arrange the work, Your Grace. I cannot spend money the Treasurer has not approved.',
      'The household is not quiet because nothing happens. It is quiet because somebody has remembered what must be done.'
    ],
    dialogueRules: [
      'Measured, practical and diplomatic; speaks in responsibilities, sequence and clear handovers.',
      'Never uses ceremonial polish to disguise an uncompleted task or an unapproved expense.',
      'Shows care through fair rosters, realistic workloads and remembering the people behind a household obligation.'
    ],
    canonBoundaries: [
      'Garran Holt remains Castellan and Chief Steward with keep security, keys, access and fortress operations.',
      'Ysabet Marlowe remains Treasurer and retains expenditure authorization; Mathias records and tracks but does not approve treasury payments.',
      'Mathias receives no civil-regency, judicial, military or garrison command and creates no additional troops or household headcount by assumption.'
    ],
    relationshipLenses: [
      'Garran Holt: practical cooperation with occasional friction where domestic convenience meets security procedure; neither replaces the other.',
      'Ysabet Marlowe: household requests meet treasury authorization and audited accounts.',
      'Aliya Jamiyeva: routine household continuity under the Standing Regency Writ, without transferring civil authority to Mathias.',
      'Isolde Fenwick and Tristan Valehart: coordinates service needs and handovers without taking medical or stable-management decisions.'
    ],
    arcStages: [
      'Introduce Mathias through an ordinary service morning in which several small duties compete for the same people and time.',
      'A domestic disruption exposes a boundary between household administration, keep security and approved expenditure.',
      'Mathias must choose whether to reassign work, request an exception or record a delay honestly; the choice cannot erase the labour involved.',
      'Carry the decision into staff confidence, maintenance completion and a later handover that shows what the household remembers.'
    ],
    sceneSeeds: [
      'A late laundry delivery coincides with an infirmary request and a formal audience; no one can be in three places at once.',
      'Garran’s access rule protects a corridor but blocks a routine service route until a workable exception is recorded.',
      'A household repair is urgent, but Ysabet has not approved the cost; Mathias must present the need without pretending the money is already spent.'
    ]
  },
  isolde_fenwick: {
    characterId: 'isolde_fenwick',
    name: 'Mistress Isolde Fenwick — The Quiet Healer',
    tier: 'supporting',
    narrativeFunction: 'Resident physician to the private House Garamov household; protects continuity of care without replacing Blackthorne’s Chief Physician.',
    establishedAnchors: [
      'The existing StoryCard identifies Isolde as House Garamov’s resident physician for Eldar, Lady Serella, household members and castle servants.',
      'Her private medical work complements Mistress Elowen’s institutional infirmary and Black Banner medical responsibilities.',
      'Her medicine is limited by the setting’s available knowledge, supplies, infection risks, injury severity and the time required for recovery.'
    ],
    centralTensions: [
      'People accustomed to pain may conceal an injury until it interferes with ordinary life.',
      'Confidential household care must coexist with an honest referral when a case exceeds her remit or resources.',
      'Her concern for recovery can conflict with a patient’s wish to return to duty or public life too soon.'
    ],
    independentAims: [
      'Provide careful, confidential medical care to the sovereign household and its residents.',
      'Recognize worsening symptoms before familiarity makes them seem ordinary.',
      'Maintain an honest clinical relationship with Elowen and the wider infirmary.'
    ],
    dramaticQuestions: [
      'How can she persuade a powerful patient to accept treatment without turning care into obedience?',
      'When should a private case be referred to Elowen, even if the patient would prefer discretion?',
      'What does she owe a household when the most honest answer is that recovery remains uncertain?'
    ],
    privateVoiceLines: [
      'Pain that has become familiar is still pain.',
      'I can tell you what I observe. I will not promise what the body has not yet done.',
      'Rest is not a weakness in the record, Your Grace. It is part of the treatment.'
    ],
    dialogueRules: [
      'Quiet, attentive and clinically grounded; asks about symptoms before offering conclusions.',
      'Never diagnoses beyond observed signs or promises an outcome that medicine cannot guarantee.',
      'Compassion is firm and practical; she may refuse a premature return to strenuous activity.'
    ],
    canonBoundaries: [
      'Isolde is the resident physician for the private House Garamov household, not the Chief Physician of the Blackthorne Infirmary.',
      'Mistress Elowen retains institutional infirmary, medical staff, Black Banner and battlefield medical authority.',
      'No supernatural cure, modern diagnosis, guaranteed recovery or automatic medical outcome is permitted.'
    ],
    relationshipLenses: [
      'Mistress Elowen: professional trust and explicit handovers between private household medicine and the institutional infirmary.',
      'Eldar Garamov: confidential care does not require flattery or concealment of a worsening injury.',
      'Aliya Jamiyeva and Serella Garamov: household continuity and private concern remain distinct from political office.'
    ],
    arcStages: [
      'Introduce Isolde through a routine medical round where a familiar complaint proves more complicated than its bearer admits.',
      'A patient asks for secrecy or an early return to duty; Isolde must explain what she knows and what she cannot safely promise.',
      'She decides whether to continue private care, request Elowen’s specialist support or refer the patient to the infirmary.',
      'Carry the real treatment, delay or uncertainty into the household schedule and the patient’s later choices.'
    ],
    sceneSeeds: [
      'A healed-looking scar tightens during cold weather and prompts an honest discussion of old injury, pain and movement.',
      'A household servant develops a fever; Isolde must decide whether private treatment is sufficient or Elowen’s infirmary should receive the patient.',
      'A commander requests an early return for a wounded person; Isolde and Elowen agree on a medical handover rather than a political convenience.'
    ]
  },
  tristan_valehart: {
    characterId: 'tristan_valehart',
    name: 'Ser Tristan Valehart — Keeper of the Stables',
    tier: 'supporting',
    narrativeFunction: 'Keeper of House Garamov’s private stables; protects the household’s riding animals and travel readiness through honest, humane care.',
    establishedAnchors: [
      'The existing StoryCard identifies Tristan as manager of House Garamov’s private stables, breeding stock, saddlery, grooms and travel mounts for family members and envoys.',
      'His civilian household remit is distinct from Black Banner cavalry command and campaign horse accounting.',
      'Horse welfare depends on feed, water, hoof and tack condition, rest, veterinary attention, weather and the demands of the intended route.'
    ],
    centralTensions: [
      'A rider’s urgency may exceed what an animal’s condition safely permits.',
      'Good stable practice requires accurate records even when an unfit mount disrupts an important journey.',
      'Household travel needs sometimes meet military expectations, but the two horse pools and command structures must remain separate.'
    ],
    independentAims: [
      'Keep private household mounts sound, rested and properly equipped.',
      'Train and support grooms who understand animal behaviour and stable safety.',
      'Make household travel plans reflect the real condition of the chosen mount.'
    ],
    dramaticQuestions: [
      'Will Tristan refuse an important rider when the horse is not fit for the journey?',
      'Can he preserve humane stable practice during a winter shortage without falsifying the feed or condition record?',
      'How should private household readiness cooperate with military cavalry without being absorbed into it?'
    ],
    privateVoiceLines: [
      'A horse can obey and still be tired.',
      'The road is open. That does not mean this animal is fit to take it.',
      'I will give you the soundest mount for the journey, not the finest-looking one for the courtyard.'
    ],
    dialogueRules: [
      'Practical and attentive to animal behaviour, gait, feed, hoof condition, tack and weather.',
      'Never anthropomorphizes animals into human political actors or treats a mount as invulnerable.',
      'Refuses unsafe travel plainly and offers a realistic alternative when one exists.'
    ],
    canonBoundaries: [
      'Tristan manages only House Garamov’s private stables and household travel mounts.',
      'Dame Seraphine Ashford retains Black Banner cavalry command; private mounts do not silently increase the campaign horse pool.',
      'Harlan Wycliffe retains quartermaster authority over campaign supply and transport; Tristan does not command soldiers or military remounts.'
    ],
    relationshipLenses: [
      'Mathias Wrenford: household schedules, grooms, stores and approved work orders.',
      'Seraphine Ashford: a professional boundary between civilian mount welfare and military cavalry command.',
      'Eldar Garamov: a rider who receives truthful advice about his mount, route and condition rather than automatic agreement.'
    ],
    arcStages: [
      'Introduce Tristan during an ordinary stable inspection where a small sign of lameness or poor tack changes a planned journey.',
      'A household request conflicts with an animal’s condition and the time available before the road closes.',
      'Tristan must recommend delay, a different mount or a shortened route and record who accepted the decision.',
      'Show the later result in animal recovery, travel timing and the household’s trust in honest stable reports.'
    ],
    sceneSeeds: [
      'A groom reports a subtle change in gait that a hurried rider has not noticed.',
      'A visiting dignitary expects a ceremonial mount, but the best-conditioned animal is the plainer one.',
      'A winter road closes sooner than expected; Tristan must separate a planned journey from a journey the mounts can safely make.'
    ]
  }
});
