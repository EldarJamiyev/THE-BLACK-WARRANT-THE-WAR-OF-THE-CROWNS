/**
 * King Aldric III — lifetime and reign canon.
 * Additive historical record; never creates a posthumous living agent,
 * resolves the sealed letter, proves murder, or decides the succession.
 */
const deepFreeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
};

export const ALDRIC_III_CANON = deepFreeze({
  id: 'aldric_iii',
  epithet: 'The Last Lion',
  status: 'deceased_historical_monarch',
  editorialStatus: 'user_authorized_creative_lifetime_expansion',
  chronology: {
    calendarBirthDate: null,
    calendarAccessionDate: null,
    calendarDeathDate: null,
    ageAtAccession: 25,
    ageAtDeath: 55,
    reignDurationYears: 30,
    campaignEndpoint: 'Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)',
    deathLocation: 'Valedorn',
    openingBoundary: 'Eldar Garamov remains at Blackthorne Keep and has not received physical confirmation of Aldric III’s death.'
  },
  biography: {
    summary: 'King Aldric III ruled Valedorn and occupied the High Throne for thirty years, from age 25 to age 55. He sought to preserve the Continental Compact through law, material administration and institutional continuity. His reign included fiscal strain, administrative reform, the Battle of Three Lanterns, a sustained Seven Seals inquiry, family division and an unresolved final illness. He died at Dawn Watch on Campaign Day 1.',
    formativePrinciple: 'Distinguish what is claimed, what is recorded, what is physically present and what people can actually use.',
    definingContradiction: 'He defended constitutional continuity for thirty years yet left a succession that no surviving institution could settle by itself.',
    childhoodBoundary: 'Parents, named ancestors, birth date and detailed childhood genealogy remain unassigned.',
    crownPrinceHistory: 'As a young Crown Prince, he spent an entire winter studying surviving records of the Seven Seals and the First Incursion in Valedorn’s Royal Archives.',
    finalBoundary: 'The existing pre-game novel ends at his final breath. No posthumous viewpoint or agency is permitted.'
  },
  reign: {
    durationYears: 30,
    ageBoundaryConvention: 'Reign phases use half-open age intervals [ageStart, ageEnd): the birthday ending one phase begins the next; the final interval ends at the 55th birthday.',
    accessionAge: 25,
    deathAge: 55,
    recognitionThreshold: 4,
    electorCount: 7,
    accessionNote: 'The chronology adopts a thirty-year reign. Four-of-seven constitutional recognition is required; this record does not assign individual historical votes to named Electors.',
    phases: [
      { id: 'early_reign', label: 'Four Voices and the Broken Treasury', ageStart: 25, ageEnd: 30, regnalYearStart: 1, regnalYearEnd: 5, focus: 'Accession and early fiscal repair: distinguish assessed revenue from available coin, contracted grain from stored grain, and authorized work from completed work.', consequence: 'The King gains lawful authority but relief and institutional correction arrive slowly; administrative delay creates political debt.' },
      { id: 'crown_machinery', label: 'The Machinery of the Crown', ageStart: 30, ageEnd: 40, regnalYearStart: 6, regnalYearEnd: 15, focus: 'Strengthen the Royal Messenger Relay, document authentication and accountable execution of royal instructions.', consequence: 'Institutional capacity improves while bureaucracy, copying risk and procedural friction grow.' },
      { id: 'equilibrium', label: 'The Price of Equilibrium', ageStart: 40, ageEnd: 47, regnalYearStart: 16, regnalYearEnd: 22, focus: 'Balance military coordination, separate sovereignties, local capacity and the political lessons of the Battle of Three Lanterns.', consequence: 'Conflicting field evidence weakens trust; centralization becomes more attractive but remains constitutionally contested.' },
      { id: 'archives', label: 'The Archives of the Last Lion', ageStart: 47, ageEnd: 54, regnalYearStart: 23, regnalYearEnd: 29, focus: 'Revisit the Seven Seals, preserve archival custody and manage growing family and court pressures.', consequence: 'The inquiry remains incomplete; documentary preservation becomes a central concern.' },
      { id: 'final_year', label: 'The Last Morning', ageStart: 54, ageEnd: 55, regnalYearStart: 30, regnalYearEnd: 30, focus: 'Illness, final household uncertainty, the Crimson-Sealed Letter and death at Dawn Watch.', consequence: 'The High Throne becomes vacant; the letter travels north while Eldar remains uninformed at the opening.' }
    ]
  },
  relationships: [
    { id: 'marielle_valemont', person: 'Queen Marielle Valemont', type: 'first_wife_and_intellectual_companion', status: 'deceased', dynamic: 'A marriage shaped by shared royal responsibility, political intelligence, affection and disagreement. Her death is established; its date and cause are not assigned here.' },
    { id: 'elenora_valemont', person: 'Queen Dowager Elenora', type: 'second_wife_and_edrics_mother', status: 'surviving_at_campaign_opening', dynamic: 'The marriage began as an alliance binding western and court interests. Elenora retains independent political judgement and concern for Edric.' },
    { id: 'isolde_valemont', person: 'Queen Isolde Valemont', type: 'eldest_legitimate_daughter', status: 'living', dynamic: 'Aldric trusts her with routine council duties as his health worsens, respects her discipline and worries about her increasing reliance on guards and access controls.' },
    { id: 'edric_aldricson', person: 'Prince Edric Aldricson', type: 'legitimate_son_and_hereditary_claimant', status: 'living', dynamic: 'Aldric loves Edric and recognizes his education, while worrying that his limited field experience and advisers may expose him to political exploitation.' },
    { id: 'edwyn_marr', person: 'High Justiciar Edwyn Marr', type: 'trusted_jurist_and_professional_friend', status: 'living_at_final_watch', dynamic: 'A relationship built on lawful disagreement. Marr can refuse a royal preference when the evidence or Charter does not support it.' },
    { id: 'corvin_hale', person: 'Master Corvin Hale', type: 'last_physician_and_final_confidant', status: 'living_at_final_watch', dynamic: 'Aldric values Hale’s refusal to convert symptoms into a conclusion unsupported by medical evidence. The Crimson-Sealed Letter creates a separate custody duty.' },
    { id: 'roderic_vael', person: 'Duke Roderic Vael', type: 'military_colleague_and_political_rival', status: 'living', dynamic: 'Aldric relies on Roderic’s military experience while resisting the conversion of temporary central command into unrestricted constitutional power.' },
    { id: 'darius_varkhan', person: 'Emperor Darius Varkhan', type: 'external_strategic_rival', status: 'living', dynamic: 'Their statecraft models differ: continental constitutional equilibrium versus stronger centralized imperial control. No personal feud or direct war is added.' },
    { id: 'rovan_iii', person: 'King Rovan III', type: 'sovereign_counterpart', status: 'living', dynamic: 'The relationship remains diplomatic and institutional. No new private friendship, treaty, troop transfer or joint command is asserted.' },
    { id: 'eldar_garamov', person: 'Eldar Garamov', type: 'distant_northern_recipient', status: 'living', dynamic: 'Aldric knows of Eldar through reports, records and reputation. No personal meeting is established; the final letter is a consequential choice, not evidence of an established personal friendship.' },
    { id: 'othric_pell', person: 'Lord Chamberlain Othric Pell', type: 'palace_official_with_access_friction', status: 'unresolved_at_final_watch', dynamic: 'Aldric routes the private letter away from Pell’s clerk-desk. This restriction is not proof of Pell’s complicity in any crime.' }
  ],
  psychology: [
    { axis: 'fear', tendency: 'Fears continental fragmentation and renewed conquest.', stress: 'Can overvalue institutional caution.', cost: 'May confuse delay with preservation.' },
    { axis: 'desire', tendency: 'Wants an order that survives its founder.', stress: 'Protects procedure and archives.', cost: 'May prioritize continuity over immediate repair.' },
    { axis: 'conviction', tendency: 'Believes law must bind the Crown as well as its subjects.', stress: 'Resists expedient exceptions.', cost: 'A lawful remedy can arrive too late.' },
    { axis: 'pride', tendency: 'Believes he understands government’s machinery.', stress: 'Adds review rather than relinquishing control.', cost: 'Institutions can become dependent on his judgement.' },
    { axis: 'attachment', tendency: 'Loves family and trusted colleagues.', stress: 'Avoids some succession conversations.', cost: 'Affection complicates clarity.' },
    { axis: 'moral_boundary', tendency: 'Refuses to knowingly destroy an innocent household to protect his reputation.', stress: 'Demands corroborated evidence.', cost: 'Evidence takes time.' },
    { axis: 'self_deception', tendency: 'Believes careful process will outlast his presence.', stress: 'Delays difficult succession decisions.', cost: 'His death exposes institutional dependencies.' }
  ],
  materialConstraints: [
    { system: 'food', invariant: 'Contracted grain is not stored grain; stored grain is not necessarily dry, accessible or distributable.', ripple: 'Requisitions and transport delays alter household security, garrison readiness and public trust.' },
    { system: 'money', invariant: 'Revenue assessed is not cash received; an authorized payment is not a paid wage.', ripple: 'Credit, wages, tolls and procurement constrain the Crown’s freedom of action.' },
    { system: 'time_and_distance', invariant: 'Royal messages move by physical couriers and passable roads.', ripple: 'Valedorn cannot act on information that has not credibly arrived elsewhere.' },
    { system: 'information', invariant: 'A seal authenticates custody or origin, not the truth of every assertion; suspicion is not a finding.', ripple: 'Investigations can be lawful and still costly in time.' },
    { system: 'military', invariant: 'Command authority does not create food, remounts, paid wages, safe roads or reliable intelligence.', ripple: 'Central orders can resolve one conflict while imposing costs on local populations.' }
  ],
  unspokenDebtLedger: [
    { person: 'Marielle Valemont', debt: 'The political and domestic work she carried beside him.', sceneUse: 'He resists turning her memory into a flawless public emblem.' },
    { person: 'Elenora', debt: 'Sacrifices involved in a marriage begun for political reasons.', sceneUse: 'He owes clarity he never fully supplies.' },
    { person: 'Isolde', debt: 'Responsibilities delegated before her future was settled.', sceneUse: 'Their conversations contain unfinished instructions.' },
    { person: 'Edric', debt: 'Preparation and honest expectations a father owes a son.', sceneUse: 'Aldric avoids a false guarantee of succession.' },
    { person: 'Edwyn Marr', debt: 'The independence of law he repeatedly relies upon.', sceneUse: 'He accepts answers he does not prefer.' },
    { person: 'Corvin Hale', debt: 'The trust and risk imposed by the final dispatch.', sceneUse: 'Medical truth and courier custody remain separate.' },
    { person: 'Roderic Vael', debt: 'Military reliance without full political trust.', sceneUse: 'Their agreements remain bounded.' },
    { person: 'The Seven Electors', debt: 'Constitutional assent.', sceneUse: 'The King must preserve the institution that can constrain him.' },
    { person: 'The people of Valedorn', debt: 'Patience consumed by reforms whose benefits arrive slowly.', sceneUse: 'Improved accounts do not erase household costs.' },
    { person: 'Eldar Garamov', debt: 'The burden of receiving a warning he did not request.', sceneUse: 'The letter creates a reason to examine evidence, not an obligation to obey.' }
  ],
  documentaryMysteries: [
    { id: 'seven_seals', question: 'What do the surviving records establish about the Seven Seals and the First Incursion?', status: 'unresolved', boundary: 'Aldric studied the material but did not solve it.' },
    { id: 'missing_papers', question: 'Which papers disappeared during the final household confusion, and can their prior existence be independently established?', status: 'unresolved', boundary: 'Missing records do not identify the person responsible.' },
    { id: 'private_caller', question: 'Who was admitted to the royal antechamber, under whose authority, and what can the surviving logs prove?', status: 'unresolved', boundary: 'No culprit is assigned.' },
    { id: 'crimson_letter', question: 'What did Aldric intend Eldar to examine, and why did he choose the northern route?', status: 'sealed_unrevealed', boundary: 'Do not write or paraphrase the letter’s undisclosed contents.' }
  ],
  campaignIntegration: {
    historicalMemoryOnly: true,
    activeCampaignNpc: false,
    dayOneDeath: 'Campaign Day 1 · Late Autumn · 06:00',
    eldarsKnowledgeAtOpening: 'No physical confirmation has reached Blackthorne Keep.',
    existingEventChain: [
      { day: 3, id: 'evt_chain_crimson_1_courier', role: 'Royal Herald arrives at Frostgate Outer Hall with the Crimson-Sealed Letter and duplicate Continuity Charter.' },
      { day: 5, chainId: 'seven_seals_inquiry', role: 'Corvin Hale’s medical and archive anomaly is investigated without turning residue into proof of murder.' },
      { day: 6, id: 'evt_chain_crimson_2_challenge', role: 'Valedorn legitimacy challenge; player choices determine the response.' },
      { day: 10, id: 'evt_chain_crimson_3_caucus', role: 'Preliminary Elector caucus; no vote is preselected.' }
    ],
    invariants: [
      'Four of seven Electors remain necessary for lawful recognition.',
      'The Crimson-Sealed Letter contents remain unrevealed.',
      'Aldric remains deceased and never becomes a living autonomous campaign agent.',
      'No personal Aldric–Eldar meeting is invented.',
      'The cause of death remains unresolved unless valid evidence establishes it.',
      'No succession, alliance, vote, battle or player action is predetermined.'
    ]
  },
  chapterArchitecture: [
    'The Room of Weights',
    'The Child Who Learned to Wait',
    'The Lesson Beneath the Seal',
    'The Winter in the Lower Vault',
    'The Crown Before the Crown',
    'Four Voices and Three Silences',
    'The Unpaid Road',
    'Bread under Seal',
    'Three Ledgers on One Table',
    'The First Daughter’s Key',
    'The Road That Carried No Promise',
    'A King Who Cannot See',
    'The Price of Three Lanterns',
    'The General Who Was Useful',
    'The Emperor Across the Long Road',
    'Two Queens Under One Roof',
    'The Son at the Threshold',
    'Seven Tables, Seven Interests',
    'The Record That Would Not Agree',
    'The Northern Duke',
    'The Fever Ledger',
    'The Night with Two Keys',
    'The Caller at the Antechamber',
    'The Letter North',
    'The Breath That Ended the Peace'
  ]
});

export const ALDRIC_III_BIOGRAPHY = ALDRIC_III_CANON.biography;
export const ALDRIC_III_REIGN = ALDRIC_III_CANON.reign;
export const ALDRIC_III_RELATIONSHIPS = ALDRIC_III_CANON.relationships;
export const ALDRIC_III_LEGACY_THREADS = ALDRIC_III_CANON.documentaryMysteries;
