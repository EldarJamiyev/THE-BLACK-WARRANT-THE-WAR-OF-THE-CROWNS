/**
 * Blackthorne Academy of Arms and Service
 *
 * The Academy is the Garamov Domain's official military school and the exclusive
 * qualification route into the Black Banner. Training is human, finite, costly,
 * measurable and persisted in campaign saves.
 */

export const BLACKTHORNE_ACADEMY = Object.freeze({
  id: 'blackthorne_academy',
  name: 'Blackthorne Academy of Arms and Service',
  commonName: 'The Black Banner Academy',
  locationId: 'blackthorne_ward',
  polityId: 'garamov_domain',
  headmasterId: 'edran_thalen',
  motto: 'No one is born a Black Banner. Every Black Banner is made.',
  title: 'The Last Measure',
  foundedBy: 'eldar_garamov',
  exclusiveBannerQualification: true,
  openingCertifiedSworn: 1000
});

export const ACADEMY_HEADMASTER = Object.freeze({
  id: 'edran_thalen',
  name: 'Master Edran Thalen',
  ageAtCampaignStart: 56,
  title: 'The Last Measure · First Preceptor · Keeper of the Seven Courts',
  role: 'Headmaster and Principal Martial Instructor of the Blackthorne Academy',
  origin: 'Garamov Domain',
  locationId: 'blackthorne_ward',
  polityId: 'garamov_domain',
  allegiance: 'House Garamov and Eldar Garamov',
  commandAuthority: 'Academic instruction, martial assessment, examination and certification only. No field command, sovereign authority, or independent command over sworn Bannermen.',
  definingTalent: 'A rare diagnostic teacher who identifies the precise technical, physical or decision-making fault holding an individual back, then builds a personal training method around that student. He can develop exceptional skill from a very weak starting point; he does not promise impossible outcomes or overcome every human limitation.',
  philosophy: 'A weak beginning is a fact. Remaining weak because nobody taught you properly is a failure of instruction.',
  challenge: 'Give me the weakest recruit in this Domain. Do not tell me what he cannot do. Give me the time, the equipment and the opportunity to teach him. Then judge what he becomes.',
  personality: ['Composed', 'Observant', 'Patient', 'Demanding', 'Quietly authoritative', 'Never humiliates students for honest failure'],
  biography: 'Born in Blackthorne Ward to a family without noble rank or a celebrated martial tradition, Edran began as an ungifted and frequently unsuccessful student. Poor coordination, modest endurance and awkward weapon handling made him easy to overlook. He became obsessed with understanding why instruction worked for one student and failed another. He studied balance, timing, distance, defensive habits, conditioning, weapon mechanics, mounted movement and the effects of pressure; he recorded mistakes and compared teaching methods instead of treating one drill as universal. His own abilities became exceptional through deliberate correction, but his defining achievement was the method he developed for teaching others. When Eldar formed the Black Banner, Edran helped establish the Academy as the institution capable of producing and preserving the Brotherhood’s required standard. His exact appointment date and the Academy’s founding year remain unassigned until reconciled with the documented Banner formation chronology.',
  canonBoundaries: [
    'No supernatural ability, magic, impossible biology, immortality or guaranteed transformation.',
    'Weak recruits receive a genuine opportunity to train; injuries, age, ability, time, choice, funding and human limits remain real.',
    'Edran is not a commander, captain-general, field marshal, sovereign or independent faction leader.',
    'Eldar remains the sole sovereign authority over the Black Banner; Cedric Ravenshield retains his established command-continuity role and Kael Draven retains assault command.',
    'The Black Banner remains 1,000 sworn: five 160-person field companies and a 200-person central cadre. Domain security remains a separate 700.',
    'Toğrul Garamov is not a Black Banner member and must never be included in its rolls.'
  ]
});


export const DARIAN_GARAMOV_TRAINING_PROFILE = Object.freeze({
  id: 'darian_garamov', ageAtCampaignStart: 13, personalInstructorId: 'edran_thalen',
  supervision: 'required', academyRecruit: false, blackBannerCandidate: false, blackBannerMember: false, commandAuthority: false,
  currentAbility: Object.freeze({ bladeTechnique: 67, footwork: 79, horsemanship: 73, tacticalReading: 84, rhetoric: 88, rogueryKnowledge: 86, practicalRoguery: 24 }),
  potential: Object.freeze({ overall: 99, martial: 97, intelligence: 96, horsemanship: 94, rogueryKnowledge: 92 }),
  familyDisposition: Object.freeze({ loyaltyToEldar: 100, obedienceToDirectParentalInstruction: 100, familyFirst: true, protective: true }),
  rogueryBoundary: 'Understands crimes, spy methods, coded networks and counter-surveillance as subjects of study. Knowledge is not field competence: practical infiltration, criminal activity, intelligence operations and source handling are neither authorized nor claimed.',
  comparativeBoundary: 'Exceptional potential is not adult mastery. Darian is thirteen and remains far below Eldar’s completed peak-human capability.',
  sparringRecord: Object.freeze({
    opponentId: 'garrick_vane', result: 'win', score: '3–2',
    format: 'supervised points exhibition with blunted practice weapons and padded protection',
    dateStatus: 'pre-campaign; exact calendar date unassigned', instructorId: 'edran_thalen',
    interpretation: 'A narrow technical win earned through footwork and a feint. Garrick remains the more experienced senior champion and superior real-combatant; no injury, rank change or authority transfer resulted.'
  })
});
export const ACADEMY_FACILITIES = Object.freeze([
  { id: 'seven_courts', name: 'The Seven Courts', purpose: 'Seven dedicated training courts for foundations, balance, weapons, defence, movement, formation work and judgment.' },
  { id: 'hall_of_a_thousand_forms', name: 'The Hall of a Thousand Forms', purpose: 'A central weapons hall for swords, spears, polearms, axes, hammers, shields, daggers, bows and other documented combat disciplines.' },
  { id: 'iron_horse_grounds', name: 'The Iron Horse Grounds', purpose: 'Horsemanship, mounted combat, weapon control from horseback and cavalry coordination.' },
  { id: 'mountain_of_trials', name: 'The Mountain of Trials', purpose: 'Grounded training terrain for steep slopes, narrow passages, unstable footing, weather exposure and difficult visibility.' },
  { id: 'armourers_gallery', name: "The Armourers' Gallery", purpose: 'Weapon maintenance, armour fitting, balance, equipment familiarity and practical failure recognition.' },
  { id: 'house_of_recovery', name: 'The House of Recovery', purpose: 'Medical care, rehabilitation, conditioning, injury prevention and supervised return to training.' },
  { id: 'hall_of_the_black_standard', name: 'The Hall of the Black Standard', purpose: 'Ceremonial and archival hall preserving verified examinations, instructor records, graduate names and the Brotherhood’s institutional history.' }
]);

export const ACADEMY_COMBAT_SKILLS = Object.freeze([
  { id: 'sword_mastery', name: 'Sword Mastery' },
  { id: 'polearm_spear_mastery', name: 'Polearm and Spear Mastery' },
  { id: 'axe_hammer_mastery', name: 'Axe and Hammer Mastery' },
  { id: 'shield_defence', name: 'Shield and Defensive Combat' },
  { id: 'dagger_close_quarters', name: 'Dagger and Close-Quarters Combat' },
  { id: 'unarmed_grappling', name: 'Unarmed Combat and Grappling' },
  { id: 'ranged_weapons', name: 'Ranged Weapons' },
  { id: 'mounted_combat', name: 'Mounted Combat' },
  { id: 'footwork_balance', name: 'Footwork, Balance and Positioning' },
  { id: 'combat_endurance', name: 'Combat Endurance and Sustained Performance' },
  { id: 'weapon_retention', name: 'Weapon Retention and Defensive Recovery' },
  { id: 'battlefield_formation', name: 'Battlefield and Formation Fighting' }
]);

export const BLACK_BANNER_QUALIFICATION_FLOOR = 91;

const ALL_SKILL_IDS = Object.freeze(ACADEMY_COMBAT_SKILLS.map(skill => skill.id));

export const ACADEMY_MEASURES = Object.freeze([
  {
    id: 'truth_of_the_beginning',
    name: 'Measure I — The Truth of the Beginning',
    purpose: 'An honest individual assessment. Edran records the recruit’s real starting position without ridicule or inflated scores.',
    skillIds: [],
    assessmentOnly: true
  },
  {
    id: 'reconstruction',
    name: 'Measure II — The Reconstruction',
    purpose: 'Rebuild bodily control, balance, coordination, movement, strength, breathing, flexibility and sustainable endurance.',
    skillIds: ['footwork_balance', 'combat_endurance']
  },
  {
    id: 'language_of_weapons',
    name: 'Measure III — The Language of Weapons',
    purpose: 'Teach weapon mechanics, timing, distance, attack recognition, defensive responses and technically sound use of principal weapons.',
    skillIds: ['sword_mastery', 'polearm_spear_mastery', 'axe_hammer_mastery']
  },
  {
    id: 'breaking_of_habits',
    name: 'Measure IV — The Breaking of Habits',
    purpose: 'Correct ingrained faults under pressure, including unreliable defence, poor close-quarters judgment and uncontrolled reactions.',
    skillIds: ['shield_defence', 'dagger_close_quarters', 'unarmed_grappling']
  },
  {
    id: 'unfamiliar_battlefield',
    name: 'Measure V — The Unfamiliar Battlefield',
    purpose: 'Apply skill across distance, mounted movement, difficult terrain, poor visibility, weather and changing formations.',
    skillIds: ['ranged_weapons', 'mounted_combat']
  },
  {
    id: 'complete_recovery_and_formation',
    name: 'Measure VI — Retention, Recovery and Formation',
    purpose: 'Preserve control after contact, recover from disruption, retain equipment and operate as a disciplined member of a formation.',
    skillIds: ['weapon_retention', 'battlefield_formation']
  },
  {
    id: 'complete_warrior',
    name: 'Measure VII — The Complete Warrior',
    purpose: 'Integrate all twelve combat disciplines. The recruit must demonstrate that separate skills function together under pressure, not merely as isolated scores.',
    skillIds: ALL_SKILL_IDS,
    integratedWeeksRequired: 8
  }
]);

export function createInitialAcademyState() {
  return {
    schemaVersion: 1,
    institution: {
      ...BLACKTHORNE_ACADEMY,
      facilityConditionPct: 100,
      facilities: ACADEMY_FACILITIES.map(item => ({ ...item, conditionPct: 100, operational: true })),
      staff: [
        { characterId: 'edran_thalen', office: 'First Preceptor', authority: 'instruction_and_certification' }
      ],
      faculty: {
        seniorCourtInstructorPosts: 10,
        assistantArmsInstructorPosts: 20,
        specialistInstructorPosts: 4,
        candidateCapacity: 80,
        seniorMentorRatio: '1 senior court instructor per 8 candidates',
        assistantMentorRatio: '1 assistant arms instructor per 4 candidates',
        specialistDisciplines: ['Mounted and ranged arms', 'Formation and tactical movement', 'Physical conditioning', 'Recovery and safe return']
      }
    },
    headmaster: { ...ACADEMY_HEADMASTER, personality: [...ACADEMY_HEADMASTER.personality], canonBoundaries: [...ACADEMY_HEADMASTER.canonBoundaries] },
    openingRegister: {
      certifiedSwornAtCampaignStart: 1000,
      individualNamesReconstructed: false,
      note: 'The 1,000 sworn members present at Campaign Day 1 are established graduates of the Academy. Their historical individual rolls are not fabricated or backfilled by this addition.'
    },
    recruitment: { maxConcurrentCandidates: 80, weeklyMaintenanceSM: 45, weeklyCostPerCandidateSM: 2, trainingGainPerWeek: 2.5 },
    candidates: [],
    graduates: [],
    history: [{
      id: 'academy_opening_register',
      day: 0,
      category: 'Founding Register',
      text: 'The Academy’s opening register recognizes the existing 1,000 sworn Black Banner members as previously qualified graduates; no new troop numbers are created.'
    }],
    nextCandidateSequence: 1,
    weeksOperated: 0,
    lastTrainingDay: 0,
    totalTrainingExpenditureSM: 0,
    totalOperatingExpenditureSM: 0,
    lastWeeklyCostSM: 0,
    lastWeeklyOperatingCostSM: 0
  };
}

export function ensureAcademyState(state) {
  if (!state || typeof state !== 'object') return createInitialAcademyState();
  if (!state.academy || typeof state.academy !== 'object') state.academy = createInitialAcademyState();
  const base = createInitialAcademyState();
  const academy = state.academy;
  academy.schemaVersion = 1;
  academy.institution = { ...base.institution, ...(academy.institution || {}) };
  academy.institution.facilities = Array.isArray(academy.institution.facilities) && academy.institution.facilities.length
    ? academy.institution.facilities
    : base.institution.facilities;
  academy.institution.staff = Array.isArray(academy.institution.staff) ? academy.institution.staff : base.institution.staff;
  academy.institution.faculty = { ...base.institution.faculty, ...(academy.institution.faculty || {}) };
  academy.headmaster = { ...base.headmaster, ...(academy.headmaster || {}) };
  academy.openingRegister = { ...base.openingRegister, ...(academy.openingRegister || {}) };
  academy.recruitment = { ...base.recruitment, ...(academy.recruitment || {}) };
  academy.candidates = Array.isArray(academy.candidates) ? academy.candidates : [];
  academy.graduates = Array.isArray(academy.graduates) ? academy.graduates : [];
  academy.history = Array.isArray(academy.history) ? academy.history : [];
  academy.nextCandidateSequence = Math.max(1, Math.floor(Number(academy.nextCandidateSequence) || 1));
  academy.weeksOperated = Math.max(0, Math.floor(Number(academy.weeksOperated) || 0));
  academy.totalTrainingExpenditureSM = Math.max(0, Math.floor(Number(academy.totalTrainingExpenditureSM) || 0));
  academy.totalOperatingExpenditureSM = Math.max(0, Math.floor(Number(academy.totalOperatingExpenditureSM) || 0));
  academy.lastWeeklyCostSM = Math.max(0, Math.floor(Number(academy.lastWeeklyCostSM) || 0));
  academy.lastWeeklyOperatingCostSM = Math.max(0, Math.floor(Number(academy.lastWeeklyOperatingCostSM) || 0));
  for (const candidate of academy.candidates) {
    if (!candidate || typeof candidate !== 'object') continue;
    candidate.skills = normalizeCandidateSkills(candidate.skills);
    candidate.conductRecord = candidate.conductRecord && typeof candidate.conductRecord === 'object'
      ? candidate.conductRecord
      : { warnings: [], integrity: 'clear', discipline: 'clear', judgment: 'satisfactory', reviewed: false, reviewStatus: 'pending', reviewDay: null, reviewers: [] };
    if (!Array.isArray(candidate.conductRecord.warnings)) candidate.conductRecord.warnings = [];
    if (typeof candidate.conductRecord.reviewed !== 'boolean') {
      const legacyPassedGate = ['qualified', 'oath_sworn', 'sworn'].includes(candidate.status)
        && candidate.examination?.passed === true
        && candidate.conductRecord.warnings.length === 0
        && candidate.conductRecord.integrity === 'clear'
        && candidate.conductRecord.discipline === 'clear'
        && candidate.conductRecord.judgment === 'satisfactory';
      candidate.conductRecord.reviewed = legacyPassedGate;
      candidate.conductRecord.reviewStatus = legacyPassedGate ? 'passed' : 'pending';
      candidate.conductRecord.reviewDay = null;
      candidate.conductRecord.reviewers = legacyPassedGate ? ['Legacy Black Standard conduct gate (pre-recorded)'] : [];
    }
    if (!['pending', 'passed', 'failed'].includes(candidate.conductRecord.reviewStatus)) {
      candidate.conductRecord.reviewStatus = candidate.conductRecord.reviewed ? 'passed' : 'pending';
    }
    if (!Array.isArray(candidate.conductRecord.reviewers)) candidate.conductRecord.reviewers = [];
    candidate.trainingWeeks = Math.max(0, Math.floor(Number(candidate.trainingWeeks) || 0));
    candidate.integratedWeeks = Math.max(0, Math.floor(Number(candidate.integratedWeeks) || 0));
    candidate.measureIndex = Math.max(1, Math.min(ACADEMY_MEASURES.length, Math.floor(Number(candidate.measureIndex) || 1)));
  }
  return academy;
}

function normalizeCandidateSkills(input = {}) {
  const skills = {};
  for (const id of ALL_SKILL_IDS) {
    const value = Number(input[id] ?? 5);
    skills[id] = Number.isFinite(value) ? Math.max(0, Math.min(100, Number(value.toFixed(2)))) : 5;
  }
  return skills;
}

export function findAcademyCandidate(academy, candidateId) {
  return ensureAcademyState({ academy }).candidates.find(candidate => candidate.id === candidateId) || null;
}

export function enrollAcademyCandidate(academyInput, { name, day = 0, rng = null } = {}) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidateName = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 64);
  if (!candidateName) return { ok: false, message: 'Enter the recruit’s full name before enrolment.' };
  const active = academy.candidates.filter(candidate => ['training', 'ready_for_exam'].includes(candidate.status)).length;
  if (active >= academy.recruitment.maxConcurrentCandidates) {
    return { ok: false, message: `The Academy has reached its ${academy.recruitment.maxConcurrentCandidates}-candidate supervised capacity. Wait for a place to open.` };
  }
  if (academy.candidates.some(candidate => candidate.name.toLowerCase() === candidateName.toLowerCase() && candidate.status !== 'withdrawn')) {
    return { ok: false, message: 'A candidate with that name is already recorded in the Academy register.' };
  }
  const random = typeof rng === 'function' ? rng : () => 0.5;
  const skills = {};
  for (const id of ALL_SKILL_IDS) {
    const roll = Number(random());
    skills[id] = 5 + Math.floor((Number.isFinite(roll) ? Math.max(0, Math.min(0.999999, roll)) : 0.5) * 24);
  }
  const sequence = academy.nextCandidateSequence++;
  const candidate = {
    id: `academy_recruit_${String(sequence).padStart(4, '0')}`,
    name: candidateName,
    origin: 'Garamov Domain volunteer',
    enrolledDay: Math.max(0, Math.floor(Number(day) || 0)),
    status: 'training',
    measureIndex: 1,
    trainingWeeks: 0,
    integratedWeeks: 0,
    skills,
    conductRecord: { warnings: [], integrity: 'clear', discipline: 'clear', judgment: 'satisfactory', reviewed: false, reviewStatus: 'pending', reviewDay: null, reviewers: [] },
    examination: null,
    oathAccepted: false,
    history: [{
      day: Math.max(0, Math.floor(Number(day) || 0)),
      measureId: ACADEMY_MEASURES[0].id,
      text: 'Edran completed the initial assessment and recorded the recruit’s true starting position without judgment or inflated scores.'
    }]
  };
  academy.candidates.push(candidate);
  academy.history.unshift({
    id: `academy_enrolment_${candidate.id}`,
    day: candidate.enrolledDay,
    category: 'Enrolment',
    text: `${candidate.name} entered the Academy as a Domain volunteer; individual Seven Measures instruction began from the recorded starting assessment.`
  });
  return { ok: true, candidate, message: `${candidate.name} enrolled under Master Edran Thalen. The initial assessment is recorded; Measure II begins at the recruit’s true starting level.` };
}

export function setAcademyCandidateTraining(academyInput, candidateId, active) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidate = academy.candidates.find(item => item.id === candidateId);
  if (!candidate) return { ok: false, message: 'Academy candidate not found.' };
  if (candidate.status === 'sworn' || candidate.status === 'withdrawn' || candidate.status === 'qualified' || candidate.status === 'oath_sworn') {
    return { ok: false, message: 'This candidate is no longer in active training.' };
  }
  if (candidate.status === 'ready_for_exam' && active) return { ok: true, message: `${candidate.name} is ready for the independent examination.` };
  if (active && candidate.status === 'suspended') {
    const activeCount = academy.candidates.filter(item => item.id !== candidateId
      && ['training', 'ready_for_exam'].includes(item.status)).length;
    if (activeCount >= academy.recruitment.maxConcurrentCandidates) {
      return { ok: false, message: `The Academy’s ${academy.recruitment.maxConcurrentCandidates} supervised places are occupied. A place must open before this candidate can resume instruction.` };
    }
  }
  candidate.status = active ? (candidate.status === 'suspended' ? 'training' : candidate.status) : 'suspended';
  return { ok: true, message: active ? `${candidate.name} resumed Academy instruction.` : `${candidate.name} was placed on supervised training pause; progress is preserved.` };
}

export function tickAcademyWeekly(academyInput, availableTreasurySM = 0, day = 0) {
  const academy = ensureAcademyState({ academy: academyInput });
  const trainees = academy.candidates.filter(candidate => candidate.status === 'training');
  const maintenance = Math.max(0, Math.round(Number(academy.recruitment.weeklyMaintenanceSM) || 0));
  const perCandidate = Math.max(0, Math.round(Number(academy.recruitment.weeklyCostPerCandidateSM) || 0));

  // Fixed campus upkeep is already contained within the existing Black Banner
  // operating allocation. Do not deduct it again from the treasury. Only funded
  // candidate instruction is an incremental expense in the campaign ledger.
  const costSM = perCandidate * trainees.length;
  const operatingCostSM = maintenance + costSM;
  if (Number(availableTreasurySM) < costSM) {
    academy.weeksOperated++;
    academy.lastTrainingDay = Math.max(0, Math.floor(Number(day) || 0));
    academy.lastWeeklyCostSM = 0;
    academy.lastWeeklyOperatingCostSM = maintenance;
    academy.totalOperatingExpenditureSM += maintenance;
    return {
      ok: false,
      costSM: 0,
      operatingCostSM: maintenance,
      requiredSM: costSM,
      events: ['The Academy’s candidate-instruction appropriation could not be met. Instruction is paused without losing progress; fixed campus upkeep remains covered by the standing Black Banner allocation.'],
      trainedCandidateIds: []
    };
  }

  if (!trainees.length) {
    academy.weeksOperated++;
    academy.lastTrainingDay = Math.max(0, Math.floor(Number(day) || 0));
    academy.lastWeeklyCostSM = 0;
    academy.lastWeeklyOperatingCostSM = maintenance;
    academy.totalOperatingExpenditureSM += maintenance;
    return { ok: true, costSM: 0, operatingCostSM: maintenance, events: [], trainedCandidateIds: [] };
  }

  const gain = Math.max(0.1, Math.min(2.5, Number(academy.recruitment.trainingGainPerWeek) || 1.1))
    * Math.max(0.5, Math.min(1, Number(academy.institution.facilityConditionPct || 100) / 100));
  const events = [];
  const trainedCandidateIds = [];
  for (const candidate of trainees) {
    const measure = ACADEMY_MEASURES[candidate.measureIndex];
    if (!measure) {
      candidate.status = 'ready_for_exam';
      continue;
    }
    if (measure.id === 'complete_warrior') {
      for (const skillId of ALL_SKILL_IDS) {
        candidate.skills[skillId] = Math.min(100, Number((candidate.skills[skillId] + gain * 0.2).toFixed(2)));
      }
      candidate.integratedWeeks++;
      if (candidate.integratedWeeks >= measure.integratedWeeksRequired && ALL_SKILL_IDS.every(id => candidate.skills[id] >= BLACK_BANNER_QUALIFICATION_FLOOR)) {
        candidate.measureIndex = ACADEMY_MEASURES.length;
        candidate.status = 'ready_for_exam';
        candidate.history.push({ day, measureId: measure.id, text: 'Completed the integration period: all twelve combat disciplines were demonstrated together, not merely as isolated scores.' });
        events.push(`${candidate.name} completed Measure VII and is eligible for the independent Black Standard examination.`);
      }
    } else {
      for (const skillId of measure.skillIds) {
        candidate.skills[skillId] = Math.min(100, Number((candidate.skills[skillId] + gain).toFixed(2)));
      }
      if (measure.skillIds.every(id => candidate.skills[id] >= BLACK_BANNER_QUALIFICATION_FLOOR)) {
        candidate.history.push({ day, measureId: measure.id, text: `${measure.name} completed at or above the ${BLACK_BANNER_QUALIFICATION_FLOOR}/100 discipline floor.` });
        candidate.measureIndex++;
        const next = ACADEMY_MEASURES[candidate.measureIndex];
        events.push(`${candidate.name} completed ${measure.name}; Edran advanced the recruit to ${next?.name || 'the Black Standard examination'}.`);
      }
    }
    candidate.trainingWeeks++;
    trainedCandidateIds.push(candidate.id);
  }
  academy.weeksOperated++;
  academy.lastTrainingDay = Math.max(0, Math.floor(Number(day) || 0));
  academy.lastWeeklyCostSM = costSM;
  academy.lastWeeklyOperatingCostSM = operatingCostSM;
  academy.totalTrainingExpenditureSM += costSM;
  academy.totalOperatingExpenditureSM += operatingCostSM;
  return { ok: true, costSM, operatingCostSM, events, trainedCandidateIds };
}

export function reviewAcademyConduct(academyInput, candidateId, day = 0) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidate = academy.candidates.find(item => item.id === candidateId);
  if (!candidate || candidate.status !== 'ready_for_exam') {
    return { ok: false, message: 'Conduct review is available only after the candidate has completed all seven measures and is ready for the Black Standard examination.' };
  }
  const qualification = getAcademyQualification(candidate);
  if (!qualification.qualified) {
    return { ok: false, message: 'Conduct review deferred: every combat discipline must independently reach 91/100 before the final review.' };
  }
  const record = candidate.conductRecord || {};
  const warnings = Array.isArray(record.warnings) ? record.warnings : [];
  const passed = warnings.length === 0
    && record.integrity === 'clear'
    && record.discipline === 'clear'
    && record.judgment === 'satisfactory';
  record.reviewed = true;
  record.reviewStatus = passed ? 'passed' : 'failed';
  record.reviewDay = Math.max(0, Math.floor(Number(day) || 0));
  record.reviewers = ['Master Edran Thalen · First Preceptor', 'Independent Academy Standards Examiner'];
  candidate.conductRecord = record;
  candidate.history.push({
    day: record.reviewDay,
    measureId: 'independent_conduct_review',
    text: passed
      ? 'Passed the separately recorded integrity, discipline and judgment review with no unresolved warnings.'
      : 'Did not pass the independent conduct review; the candidate is not eligible for the Founding Oath.'
  });
  academy.history.unshift({
    id: `academy_conduct_${candidate.id}_${record.reviewDay}`,
    day: record.reviewDay,
    category: 'Independent Conduct Review',
    text: passed
      ? `${candidate.name} passed the integrity, discipline and judgment review; examination eligibility remains subject to the separate Black Standard examination.`
      : `${candidate.name} did not pass the independent conduct review; no examination qualification or oath eligibility was granted.`
  });
  return {
    ok: true,
    passed,
    message: passed
      ? `${candidate.name} passed the separate conduct review. The independent Black Standard examination is now available.`
      : `${candidate.name} did not pass the conduct review. Unresolved warnings or conduct findings prevent qualification and the Founding Oath.`
  };
}

export function examineAcademyCandidate(academyInput, candidateId, day = 0) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidate = academy.candidates.find(item => item.id === candidateId);
  if (!candidate) return { ok: false, message: 'Academy candidate not found.' };
  const deficits = ACADEMY_COMBAT_SKILLS
    .filter(skill => Number(candidate.skills?.[skill.id] || 0) < BLACK_BANNER_QUALIFICATION_FLOOR)
    .map(skill => ({ id: skill.id, name: skill.name, score: Number(candidate.skills?.[skill.id] || 0) }));
  if (candidate.status !== 'ready_for_exam' || deficits.length > 0) {
    return {
      ok: false,
      deficits,
      message: deficits.length
        ? `Examination deferred: ${deficits.length} combat discipline(s) remain below ${BLACK_BANNER_QUALIFICATION_FLOOR}/100. No score is averaged or compensated.`
        : 'The candidate has not completed all seven measures and cannot yet sit the Black Standard examination.'
    };
  }
  const conduct = candidate.conductRecord || {};
  const warnings = Array.isArray(conduct.warnings) ? conduct.warnings : [];
  if (conduct.reviewed !== true || conduct.reviewStatus !== 'passed'
    || warnings.length || conduct.integrity !== 'clear'
    || conduct.discipline !== 'clear' || conduct.judgment !== 'satisfactory') {
    return { ok: false, deficits: [], message: 'The combat threshold is met, but the separately recorded independent conduct, integrity and judgment review must pass before the Black Standard examination can qualify membership.' };
  }
  candidate.status = 'qualified';
  candidate.examination = {
    day,
    passed: true,
    examinerId: 'edran_thalen',
    independentReview: 'Cleared',
    qualificationFloor: BLACK_BANNER_QUALIFICATION_FLOOR,
    skillScores: { ...candidate.skills },
    result: 'Qualified for the Black Standard oath; membership begins only after the oath and an authenticated vacancy induction.'
  };
  candidate.history.push({ day, measureId: 'black_standard_examination', text: 'Passed all twelve individual 91/100 combat-skill thresholds and the separate conduct review.' });
  academy.history.unshift({ id: `academy_exam_${candidate.id}_${day}`, day, category: 'Black Standard Examination', text: `${candidate.name} passed all twelve combat thresholds and the separate conduct review; sworn membership is not yet granted.` });
  return { ok: true, candidate, message: `${candidate.name} passed the Black Standard examination. All twelve combat disciplines are at least 91/100; the separate Founding Oath is now available.` };
}

export function swearAcademyOath(academyInput, candidateId, day = 0) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidate = academy.candidates.find(item => item.id === candidateId);
  if (!candidate || candidate.status !== 'qualified' || candidate.examination?.passed !== true) {
    return { ok: false, message: 'Only a candidate who has passed the Black Standard examination may swear the Founding Oath.' };
  }
  const oathQualification = getAcademyQualification(candidate);
  if (!oathQualification.qualified || (candidate.conductRecord?.warnings || []).length
    || candidate.conductRecord?.reviewed !== true || candidate.conductRecord?.reviewStatus !== 'passed'
    || candidate.conductRecord?.integrity !== 'clear' || candidate.conductRecord?.discipline !== 'clear'
    || candidate.conductRecord?.judgment !== 'satisfactory') {
    return { ok: false, message: 'The candidate no longer meets the independently verified combat and conduct requirements. Return to instruction or review before the oath.' };
  }
  candidate.oathAccepted = true;
  candidate.status = 'oath_sworn';
  candidate.oathDay = day;
  candidate.history.push({ day, measureId: 'founding_oath', text: 'Accepted the Black Banner Founding Oath: honour without vanity, strength without arrogance, loyalty without blindness, and victory without forgetting its cost.' });
  academy.history.unshift({ id: `academy_oath_${candidate.id}_${day}`, day, category: 'Founding Oath', text: `${candidate.name} freely swore the Black Banner Founding Oath and awaits a verified sworn vacancy for induction.` });
  return { ok: true, candidate, message: `${candidate.name} has sworn the Founding Oath. Induction remains subject to an authenticated vacancy.` };
}

export function inductAcademyGraduate(academyInput, candidateId, blackBanner, day = 0) {
  const academy = ensureAcademyState({ academy: academyInput });
  const candidate = academy.candidates.find(item => item.id === candidateId);
  if (!candidate || candidate.status !== 'oath_sworn' || candidate.oathAccepted !== true || candidate.examination?.passed !== true) {
    return { ok: false, message: 'Only an examined candidate who has freely sworn the Founding Oath may be inducted.' };
  }
  const inductionQualification = getAcademyQualification(candidate);
  if (!inductionQualification.qualified
    || (candidate.conductRecord?.warnings || []).length
    || candidate.conductRecord?.reviewed !== true || candidate.conductRecord?.reviewStatus !== 'passed'
    || candidate.conductRecord?.integrity !== 'clear'
    || candidate.conductRecord?.discipline !== 'clear'
    || candidate.conductRecord?.judgment !== 'satisfactory') {
    return { ok: false, message: 'Induction refused: current skill scores or conduct no longer satisfy the Black Standard examination. No sworn billet has changed.' };
  }
  const sworn = Math.max(0, Number(blackBanner?.totalSworn) || 0);
  const deaths = Math.max(0, Number(blackBanner?.permanentDeaths) || 0);
  if (sworn >= 1000 || deaths < 1 || sworn < 200) {
    return { ok: false, message: 'No authenticated Black Banner vacancy is available. A qualified oath-sworn graduate remains on the Academy reserve register; the 1,000-sworn ceiling cannot be exceeded.' };
  }
  blackBanner.permanentDeaths = Math.max(0, deaths - 1);
  blackBanner.totalSworn = Math.min(1000, sworn + 1);
  blackBanner.fieldBillets = Math.max(0, blackBanner.totalSworn - 200);
  blackBanner.replacementsInductedTotal = (Number(blackBanner.replacementsInductedTotal) || 0) + 1;
  candidate.status = 'sworn';
  candidate.inductedDay = day;
  candidate.blackBannerRegisterEntry = {
    candidateId: candidate.id,
    name: candidate.name,
    day,
    allCombatSkillsAtLeast: BLACK_BANNER_QUALIFICATION_FLOOR,
    examinationId: candidate.examination?.day ?? day,
    oathAccepted: true
  };
  academy.graduates.unshift(candidate.blackBannerRegisterEntry);
  academy.history.unshift({ id: `academy_induction_${candidate.id}_${day}`, day, category: 'Black Banner Induction', text: `${candidate.name} was entered into the sworn roll after passing every combat threshold, the conduct review and the Founding Oath. One authenticated vacancy was filled; the Brotherhood remains capped at 1,000.` });
  return { ok: true, candidate, message: `${candidate.name} was inducted into the Black Banner. The verified vacancy is filled; the sworn total is now ${blackBanner.totalSworn}/1,000.` };
}


/** Supervised family instruction; never inserts Darian into the Academy recruit roster. */
export function recordDarianTrainingSession(simOrState, drillId = 'blade_foundations', day = 0) {
  const state = simOrState?.state && typeof simOrState.state === 'object' ? simOrState.state : simOrState;
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  state.dynasty ||= {};
  const training = state.dynasty.darianTraining ||= { instructorId: 'edran_thalen', supervised: true, blackBannerCandidate: false, blackBannerMember: false, trainingSessions: [] };
  if (training.instructorId !== 'edran_thalen' || training.blackBannerCandidate || training.blackBannerMember) return { ok: false, message: 'Darian’s lessons must remain under Master Edran and outside Banner recruitment.' };
  const sessionDay = Math.max(0, Math.floor(Number(day) || 0));
  training.trainingSessions ||= [];
  const previousSessionDay = Number.isFinite(Number(training.lastSessionDay))
    ? Number(training.lastSessionDay)
    : training.trainingSessions[0]?.day;
  if (previousSessionDay === sessionDay) {
    return { ok: false, message: 'Darian has already completed his supervised lesson for this campaign day; further training requires a later day and proper recovery.' };
  }
  const lessons = {
    blade_foundations: { key: 'bladeTechnique', cap: 97, note: 'Measure, footwork, guard recovery and restraint.' },
    horsemanship: { key: 'horsemanship', cap: 94, note: 'Seat, rein control, animal welfare and safe dismounts.' },
    tactical_reading: { key: 'tacticalReading', cap: 96, note: 'Routes, terrain, reports and inference limits.' },
    rhetoric: { key: 'rhetoric', cap: 96, note: 'Precise speech, listening, argument and respectful disagreement.' },
    roguery_knowledge: { key: 'rogueryKnowledge', cap: 92, note: 'Crimes, spy methods, codes and defensive recognition; no operation.' }
  };
  const lesson = lessons[drillId];
  if (!lesson) return { ok: false, message: 'Unknown lesson. Criminal, infiltration or intelligence operations are unavailable to Darian.' };
  const baseline = Number(training[lesson.key] ?? DARIAN_GARAMOV_TRAINING_PROFILE.currentAbility[lesson.key] ?? 0);
  training[lesson.key] = Math.min(lesson.cap, baseline + 0.5);
  const record = { day: sessionDay, instructorId: 'edran_thalen', drillId, text: lesson.note, before: baseline, after: training[lesson.key] };
  training.lastSessionDay = sessionDay;
  training.trainingSessions.unshift(record);
  return { ok: true, record, training, message: `Master Edran Thalen recorded a supervised ${drillId.replace(/_/g, ' ')} lesson for Darian. No Banner or Domain force total changed.` };
}

export function getAcademyQualification(candidate) {
  if (!candidate) return { qualified: false, skills: [], deficits: ACADEMY_COMBAT_SKILLS.map(skill => skill.id) };
  const skills = ACADEMY_COMBAT_SKILLS.map(skill => ({
    ...skill,
    score: Number(candidate.skills?.[skill.id] || 0),
    passed: Number(candidate.skills?.[skill.id] || 0) >= BLACK_BANNER_QUALIFICATION_FLOOR
  }));
  const deficits = skills.filter(skill => !skill.passed);
  return { qualified: deficits.length === 0, skills, deficits };
}
