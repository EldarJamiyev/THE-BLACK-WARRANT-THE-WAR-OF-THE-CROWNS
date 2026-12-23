/**
 * House Garamov parental legacy archive.
 *
 * Roderan and Elira are deceased historical figures, not Campaign Day 1 NPCs.
 * This registry feeds read-only Family Tree dossiers and literary guidance.
 * It must never be added to live NPC, settlement-presence, military or save rosters.
 */

const freezeRecord = (record) => Object.freeze({
  ...record,
  establishedAnchors: Object.freeze([...record.establishedAnchors]),
  corePrinciples: Object.freeze([...record.corePrinciples]),
  familyTeachings: Object.freeze([...record.familyTeachings]),
  householdPractices: Object.freeze([...record.householdPractices]),
  centralTensions: Object.freeze([...record.centralTensions]),
  independentAims: Object.freeze([...record.independentAims]),
  dramaticQuestions: Object.freeze([...record.dramaticQuestions]),
  privateVoiceLines: Object.freeze([...record.privateVoiceLines]),
  dialogueRules: Object.freeze([...record.dialogueRules]),
  relationshipLenses: Object.freeze([...record.relationshipLenses]),
  arcStages: Object.freeze([...record.arcStages]),
  sceneSeeds: Object.freeze([...record.sceneSeeds]),
  canonBoundaries: Object.freeze([...record.canonBoundaries]),
  familyLegacy: Object.freeze([...record.familyLegacy]),
  chronology: Object.freeze(record.chronology.map((item) => Object.freeze({ ...item })))
});

export const RODERAN_GARAMOV_LEGACY = freezeRecord({
  id: 'roderan_garamov',
  name: 'Roderan Garamov',
  title: 'The Frost Marshal · Late Lord Marshal of the Frost-Vanguard',
  roleLabel: 'Common-born career soldier · Deceased historical figure',
  historicalOnly: true,
  statusLabel: 'Deceased · Historical Archive',
  polityId: 'garamov_domain',
  summary: 'A common-born soldier who rose through service to become Lord Marshal of the Frost-Vanguard. Roderan’s authority was earned through frontier duty and command. He defended unpaid veterans, opposed uncompensated requisition from mountain households, and refused punitive orders against communities whose obligations had been met. King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered his public execution at Frostgate Outer Hall when Eldar was fifteen.',
  archiveNotice: 'Historical record only. Roderan is deceased before the campaign opens. This dossier does not create a living character, active commander, military unit, parley target or present-day world-map actor.',
  profileNotice: 'The principles, scene seeds, household practices and dialogue examples below are literary interpretations for future writing. They are not verbatim quotations or claims that each suggested ritual is already a separately recorded historical event.',
  chronology: [
    { age: null, title: 'Service and earned command', record: 'Entered Garam’s military through service and rose to Lord Marshal of the Frost-Vanguard. No exact appointment date, age or campaign chronology is established.' },
    { age: null, ageLabel: 'Eldar age 15', title: 'Execution at Frostgate Outer Hall', record: 'King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution. Eldar witnessed it. This is the fixed end of Roderan’s life.' }
  ],
  establishedAnchors: [
    'Common-born; his military rank was earned through service, not inherited.',
    'Vane Garamov’s elder son, Halvar Garamov’s older brother, husband of Elira, and father of Serella, Eldar and Toğrul.',
    'Rose to Lord Marshal of the Frost-Vanguard, an elite imperial field formation.',
    'Defended unpaid veterans, opposed uncompensated requisition from mountain households, and refused punitive orders against communities whose obligations had been met.',
    'Publicly executed at Frostgate Outer Hall under a violated truce flag by joint order of King Arveth II and Lord Marshal Bastian Harrow when Eldar was fifteen.',
    'Never Grand Duke, Warden-Lord, sovereign, hereditary duke or holder of an inherited Domain office.'
  ],
  corePrinciples: [
    'Frontier security is maintenance as much as combat: inspect routes, gates, fortifications, stores, winter access and the condition of the people expected to hold them.',
    'A military report should account for the condition of horses, equipment, roads, provisions and personnel—not merely claim a victory.',
    'A commander must understand the labour behind readiness: smiths, teamsters, timber workers, cooks, scouts, healers and ordinary sentries.',
    'Supply discipline includes honest counts, repair, reuse and accountability; logistical self-sufficiency is a doctrine, not an excuse to shift costs onto villages.',
    'A truce, safe-conduct promise or recorded obligation must be treated as a serious duty. His execution under violated safe conduct is the defining betrayal of that principle.'
  ],
  familyTeachings: [
    'Serella: respect for the practical foundations beneath records and law; a boundary or account matters because real households live under it.',
    'Eldar: read terrain, weather, route condition, fortification readiness and supply capacity; command carries responsibility for what happens after an order is given.',
    'Toğrul: strength is useful only when controlled; restraint protects people and equipment from the force meant to defend them.',
    'The children are not raised as heirs to a military title. Roderan’s rank does not pass to them, and none inherits his command.'
  ],
  householdPractices: [
    'A proposed recurring family practice: inspect the lower perimeter and nearby trail shelters after the first serious snowfall, checking cairn markers, shelter condition and stored tinder without turning the walk into a parade.',
    'A proposed table custom: rank and weapons are set aside for the meal; each child contributes one observation or lesson from the day.',
    'A proposed winter routine: mend clothing, oil boots, repair ordinary tools and discuss why small maintenance prevents larger failures.',
    'Campaign stories should end by recognising the people and practical work that made survival possible, not by glorifying bloodshed.'
  ],
  familyLegacy: [
    'Serella inherits the lesson that the law and record must remain connected to the people they govern.',
    'Eldar inherits a field commander’s habit of connecting terrain, logistics, law and human consequence; his later authority still comes from his own public mandate and the Second Garamov Compact, never from Roderan’s office.',
    'Toğrul inherits the distinction between physical strength and the judgement to restrain it; his established role as household champion remains unchanged.',
    'Elira is a partner with her own expertise and judgement, not a subordinate or an accessory to Roderan’s military career.'
  ],
  centralTensions: [
    'He serves an imperial military institution while refusing orders that punish people who have met their obligations.',
    'His preference for practical work over court display leaves political narratives vulnerable to being shaped by others; the extent of any deliberate credit-taking by Harrow is not established.',
    'He is an oath-bound commander whose final safe-conduct was betrayed by the Crown he served.',
    'Military readiness requires resources, but extracting those resources unfairly destroys the communities the frontier is meant to protect.'
  ],
  independentAims: [
    'Keep the northern frontier defensible through readiness, sound logistics and disciplined patrol work.',
    'Protect veterans and households from arbitrary or uncompensated demands.',
    'Raise his children to understand duty as a practical obligation rather than a title or performance.',
    'Preserve the distinction between lawful command and obedience to an unjust order.'
  ],
  dramaticQuestions: [
    'How far can a professional soldier remain loyal to an institution that violates the obligations on which his service rests?',
    'Can a commander protect a frontier without making the villages behind it pay an unjust price?',
    'What does a child retain from a parent whose public example is later destroyed by betrayal?',
    'How does a family preserve a parent’s principles without turning memory into a perfect, unchallengeable legend?'
  ],
  privateVoiceLines: [
    'Illustrative, non-canonical dialogue—not a recorded quotation: “Show the road, the stores and the condition of the horses. Then tell me what you call the victory.”',
    'Illustrative, non-canonical dialogue—not a recorded quotation: “A village that has met its obligation is not a second granary for a careless officer.”',
    'Illustrative, non-canonical dialogue—not a recorded quotation: “Do not praise the watch for standing in the snow until you have asked whether the shelter was stocked.”'
  ],
  dialogueRules: [
    'Use a measured, plainspoken register with dry understatement; humour should be occasional and practical, never a stream of clever speeches.',
    'Praise by naming the work done well. Correct an officer by identifying the failure and the people who would bear its cost.',
    'Show respect for labour through attention and conduct, not declarations that he loves the common people.',
    'Do not make him a court strategist, secret revolutionary, supernatural hero or flawless commander.'
  ],
  relationshipLenses: [
    'Elira: a marriage of mutual competence, candid disagreement and affection expressed through shared work and familiar rituals; neither spouse owns the other’s judgement.',
    'Serella: eldest child; his lessons should respect her intelligence and archival discipline without turning her into a miniature version of either parent.',
    'Eldar: middle child; he receives Roderan’s fieldcraft and command ethics alongside Elira’s civic accounting and attention to ordinary people.',
    'Toğrul: youngest child, four years younger than Eldar; lessons emphasise restraint and responsibility without assigning him a military office or Banner membership.',
    'Vane: father and House elder; Roderan remains Vane’s elder son. Halvar is Roderan’s younger brother.'
  ],
  arcStages: [
    'Establish earned military standing and the everyday work behind a defensible frontier.',
    'Show his refusal to make veterans and compliant mountain households absorb the cost of Crown policy.',
    'Show the marriage and parenting practices that make his principles lived habits rather than public slogans.',
    'End his life only at the already-established execution at Frostgate Outer Hall when Eldar is fifteen; do not add a second death scene or revise the cause.'
  ],
  sceneSeeds: [
    'A first-snow inspection reveals the difference between a wall that looks sound and a trail shelter that is actually usable.',
    'A supply return is examined by asking who repaired the sledge, who carried the stores and which household will be short if the count is wrong.',
    'A family meal lets Serella, Eldar and Toğrul reveal different observations while their parents disagree over a practical route or resource decision.',
    'A private conversation with Elira shows how an operationally sound plan can still be unfair to the people required to sustain it.'
  ],
  canonBoundaries: [
    'Do not invent Roderan’s age, birth date, exact appointment date, named campaigns, battle outcomes, casualty totals, decorations or exact campaign record.',
    'Do not state that he defeated or repelled particular Steppe, Avarran, Ashen or Skeld forces unless new authoritative evidence is added.',
    'Do not present Harrow’s alleged appropriation of Roderan’s victories, a “Frost Marshal’s word” slogan or a specific uniform/portrait design as established fact.',
    'Do not invent the exact execution time, final words, witnesses, weapon, movements or a new sequence at Frostgate Outer Hall.',
    'Never give Roderan a ducal title, sovereign office, inherited command or posthumous gameplay authority.'
  ],
  manuscriptPath: 'manuscript/eldar-garamov/companion-scenes/roderan-and-elira-the-two-educations.md',
  manuscriptTitle: 'The Work That Outlasts Winter — Roderan and Elira Garamov'
});

export const ELIRA_GARAMOV_LEGACY = freezeRecord({
  id: 'elira_garamov',
  name: 'Elira Garamov',
  title: 'The Keeper of the Field Names · Late Mother of House Garamov',
  roleLabel: 'Common-born field medical and records worker · Deceased historical figure',
  historicalOnly: true,
  statusLabel: 'Deceased · Historical Archive',
  polityId: 'garamov_domain',
  summary: 'A common-born field medical support worker whose responsibilities included supply accounting and casualty records. Elira treated names, kinship, obligations and missing payments as human matters, not disposable administrative figures. Seized as a hostage at the time of Roderan’s execution, she was held in the Bitterglass custody network and secretly preserved records. Remaining Arveth loyalists killed her during a transfer ordered by Bastian Harrow when Eldar was twenty-seven.',
  archiveNotice: 'Historical record only. Elira is deceased before the campaign opens. The surviving Field Names Ledger material is fragmentary and must be corroborated; this dossier does not turn every entry into proven evidence.',
  profileNotice: 'The principles, scene seeds, household practices and dialogue examples below are literary interpretations for future writing. They are not verbatim quotations or claims that each suggested ritual is already a separately recorded historical event.',
  chronology: [
    { age: null, title: 'Field medical and records work', record: 'Worked in field medical support, supply accounting and casualty records. No exact appointment, training chronology or medical qualification is established.' },
    { age: null, ageLabel: 'Eldar age 15', title: 'Seized at Frostgate', record: 'Arveth’s custody command seized Elira as a hostage at the same time Roderan was publicly executed. She was held in the Bitterglass custody network.' },
    { age: null, ageLabel: 'Eldar age 27', title: 'Killed during a Bitterglass transfer', record: 'Remaining Arveth loyalists killed Elira during a custody transfer ordered by Bastian Harrow, two years after the Red Thaw. Eldar’s attempt to reach her failed. The exact day, transfer site, witness list and body-recovery details remain unknown.' }
  ],
  establishedAnchors: [
    'Common-born; she held no ducal title and was never a Duchess.',
    'Roderan’s wife and the mother of Serella, Eldar and Toğrul.',
    'Worked in field medical support, supply accounting and casualty records.',
    'Seized as a hostage at the same time Roderan was executed when Eldar was fifteen.',
    'Held at Bitterglass House of Custody, including a walled-off upper stone gallery within the existing, flooded Bitterglass Mine; Bitterglass is a custody network, not a separate mapped settlement or Deep Reach entrance.',
    'Secretly preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and orders attached to them; copied Compact clauses and garrison-payroll material reached Master Odran Voss through a bribed or sympathetic salt-and-provision wagoner whose identity and route remain unresolved.',
    'Remaining Arveth loyalists killed her during a Bitterglass transfer ordered by Bastian Harrow when Eldar was twenty-seven.',
    'The surviving Field Names Ledger material is fragmentary, incomplete and not self-authenticating.'
  ],
  corePrinciples: [
    'A casualty entry refers to a person with a home, kin and obligations—not an anonymous total.',
    'An account must distinguish what was issued, what was received, what is owed and what cannot yet be verified.',
    'Medical and supply work are connected: clean material, reliable stores, accurate records and honest handovers protect lives.',
    'A discrepancy is a question to be traced, not automatic proof of fraud; an absence in a ledger is not proof that a person is dead.',
    'Memory becomes useful evidence only when names, dates, custody paths and sources are preserved with their limits intact.'
  ],
  familyTeachings: [
    'Serella: archival order, household law, petitions and diplomatic poise grounded in a reliable record.',
    'Eldar: read petitions and supply accounts from the household’s side; ask who bears the cost of a rule and whether the person affected has been heard.',
    'Toğrul: patience, care and restraint are forms of strength; the person receiving help retains dignity and agency.',
    'All three children learn that a family name does not make an unpaid obligation disappear and that an official total does not tell the whole human story.'
  ],
  householdPractices: [
    'A proposed evening practice: compare a route map with grain, medical and transport records to notice shortages before they become emergencies.',
    'A proposed mending-night custom: repair ordinary clothing and tools during bad weather while the children learn village names, road distances and practical measures.',
    'A proposed table rule: each child speaks about something observed or learned that day; titles do not excuse anyone from listening.',
    'A proposed private ritual between spouses: Roderan brings useful field notes or clean writing material; Elira prepares a place for the next day’s accounts. Affection is shown through attention, not grand declarations.'
  ],
  familyLegacy: [
    'Serella inherits the discipline of keeping records clear and preserving the difference between memory, testimony and verified law.',
    'Eldar inherits the habit of weighing policy by its effect on ordinary households; his later restitution and evidentiary restraint remain his own decisions, not automatic maternal programming.',
    'Toğrul inherits a practical ethic of patient protection and strength restrained by respect.',
    'Roderan and Elira remain partners with separate expertise: field command and logistics on his side; medical support, supply records and civilian accounting on hers.'
  ],
  centralTensions: [
    'She works inside systems that reduce people to totals while insisting that each name and obligation be preserved.',
    'Accurate records can protect the vulnerable, but incomplete records can also expose them if handled carelessly.',
    'Her captivity turns ordinary record-keeping into dangerous preservation, but it does not make her omniscient or able to authenticate every claim.',
    'Her family needs her, while her work repeatedly places her among wounded people, shortages and unresolved accounts.'
  ],
  independentAims: [
    'Keep field medical supplies and casualty records reliable enough to support real care.',
    'Preserve the identity and obligations of soldiers, workers and households affected by military decisions.',
    'Challenge discrepancies through evidence and patient questioning rather than accusation or intimidation.',
    'Maintain a family culture where children learn law and duty through the treatment of ordinary people.'
  ],
  dramaticQuestions: [
    'How can a record preserve a person without pretending to know more than its source can prove?',
    'When does keeping a name become an act of resistance, and what risks does that create for others?',
    'How does a mother teach her children to remember honestly without making grief the only inheritance?',
    'Can an archive restore accountability when its surviving pages are incomplete and the witnesses are scattered?'
  ],
  privateVoiceLines: [
    'Illustrative, non-canonical dialogue—not a recorded quotation: “A number tells me how much is missing. A name tells me who is waiting for it.”',
    'Illustrative, non-canonical dialogue—not a recorded quotation: “Put the source beside the figure. We can be certain of the shortage without being certain who caused it.”',
    'Illustrative, non-canonical dialogue—not a recorded quotation: “A blank line is not a death certificate.”'
  ],
  dialogueRules: [
    'Quiet, direct and exact. She can stop a room by putting two records side by side and asking one plain question.',
    'Her authority comes from preparation, practical skill and the ability to distinguish a discrepancy from a proven offence.',
    'Show medical knowledge through credible care and supply discipline; do not assign unrecorded specialist credentials or miracle treatments.',
    'Do not turn her into an all-seeing spymaster, courtroom judge or flawless moral symbol.'
  ],
  relationshipLenses: [
    'Roderan: equal partner; she can challenge his operational judgement with supply, household and human-cost evidence, and he can challenge her overwork without dismissing her competence.',
    'Serella: eldest daughter; their shared language of orderly records must still leave room for disagreement and independent identity.',
    'Eldar: middle child; Elira teaches him how policy reaches people, without predetermining his later sovereign decisions.',
    'Toğrul: youngest child, four years younger than Eldar; care and restraint matter as much as strength.',
    'The people in the records: soldiers, workers, households and petitioners retain their own agency; they must not become props whose only function is to validate Elira.'
  ],
  arcStages: [
    'Establish her field medical and records work as a competent daily profession before captivity.',
    'Show how she applies accurate accounting and respectful questioning to real supply and household problems.',
    'Keep her family life distinct from Roderan’s military authority and show mutual partnership.',
    'At Eldar’s age fifteen, preserve the established seizure into Crown custody; during captivity, preserve the established fragmentary record and information path.',
    'End her life only with the established killing during a Bitterglass transfer at Eldar’s age twenty-seven; do not invent the exact site, witnesses, final words or recovery details.'
  ],
  sceneSeeds: [
    'An ordinary field return makes Elira trace a supply discrepancy without prematurely accusing the quartermaster.',
    'A family evening shows her teaching Serella to preserve source and date while Eldar asks who bears the cost and Toğrul learns patience.',
    'A quiet exchange with Roderan reveals how a sound route plan still needs enough food, transport and medical support to be humane.',
    'A later archive scene compares a recovered Field Names Ledger fragment with a second source and leaves an unresolved entry unresolved.'
  ],
  canonBoundaries: [
    'Do not invent Elira’s age, birth date, spouse-marriage date, medical training institution, exact rank, final words or a diagnosis.',
    'Do not invent the identity or exact route of the salt-and-provision wagoner, the transfer site, day, witness list or body-recovery detail.',
    'Do not call Bitterglass a separate settlement, map pin, Deep Reach entrance or a new geography beyond the established custody locations.',
    'Do not make the Field Names Ledger complete, self-authenticating or proof of every allegation; require corroboration and provenance.',
    'Do not make Elira a Duchess, sovereign, military commander, active Campaign Day 1 NPC or a source of omniscient player knowledge.'
  ],
  manuscriptPath: 'manuscript/eldar-garamov/companion-scenes/roderan-and-elira-the-two-educations.md',
  manuscriptTitle: 'The Work That Outlasts Winter — Roderan and Elira Garamov'
});

export const GARAMOV_PARENTAL_LEGACY = Object.freeze({
  roderan_garamov: RODERAN_GARAMOV_LEGACY,
  elira_garamov: ELIRA_GARAMOV_LEGACY
});

export const GARAMOV_PARENTAL_LEGACY_IDS = Object.freeze(Object.keys(GARAMOV_PARENTAL_LEGACY));

export function getGaramovParentalLegacy(characterId) {
  return GARAMOV_PARENTAL_LEGACY[String(characterId || '')] || null;
}

/**
 * Authorial expansion seeds only. These are NOT canon, campaign events,
 * historic victories or player-visible records until separately verified
 * and approved against the manuscript, world atlas and campaign chronology.
 */
export const UNVERIFIED_RODERAN_EXPANSION_SEEDS = Object.freeze([
  Object.freeze({ theatre: 'Eastern Steppe', idea: 'A logistics episode involving seasonal pasture, remount condition and water access.', status: 'unverified_authorial_seed' }),
  Object.freeze({ theatre: 'Avarran High Empire', idea: 'A mountain-pass reconnaissance and winter-patrol episode.', status: 'unverified_authorial_seed' }),
  Object.freeze({ theatre: 'Ashen Empire', idea: 'A customs, road-inspection and mineral/timber survey dispute.', status: 'unverified_authorial_seed' }),
  Object.freeze({ theatre: 'Skeld', idea: 'A winter coastal watch and beacon-readiness episode.', status: 'unverified_authorial_seed' }),
  Object.freeze({ theatre: 'Royal Court', idea: 'A political-credit dispute involving Harrow and the public presentation of Roderan’s dispatches.', status: 'unverified_authorial_seed' })
]);
