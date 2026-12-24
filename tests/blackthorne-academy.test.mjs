import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  ACADEMY_COMBAT_SKILLS,
  ACADEMY_MEASURES,
  BLACK_BANNER_QUALIFICATION_FLOOR,
  BLACKTHORNE_ACADEMY,
  ACADEMY_HEADMASTER,
  createInitialAcademyState,
  enrollAcademyCandidate,
  tickAcademyWeekly,
  reviewAcademyConduct,
  examineAcademyCandidate,
  swearAcademyOath,
  inductAcademyGraduate,
  getAcademyQualification
} from '../game/blackthorne-academy.js';
import { createInitialLogisticsState, reconcileBlackBannerCompanies } from '../game/logistics.js';
import { createInitialEconomyState, recalculateBudgetProjection, compute30DayForecast, tickEconomyMonthly, applyTreasuryDelta } from '../game/economy.js';
import { tickGovernedContinentDaily } from '../game/governed-continent.js';
import { appendCausalEvent } from '../game/living-realm.js';
import { CANON_CHARACTERS, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, getFullCharacterProfile, VOICE_PROFILES } from '../game/npc-dossiers.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { renderDrawerContent } from '../game/ui-drawers.js';
import { LEFT_DRAWERS } from '../game/ui-chrome.js';

test('Blackthorne Academy, Edran Thalen and the 91+ standard are canonical and discoverable', () => {
  assert.equal(BLACKTHORNE_ACADEMY.locationId, 'blackthorne_ward');
  assert.equal(BLACKTHORNE_ACADEMY.headmasterId, 'edran_thalen');
  assert.equal(BLACKTHORNE_ACADEMY.openingCertifiedSworn, 1000);
  assert.equal(ACADEMY_HEADMASTER.ageAtCampaignStart, 56);
  assert.equal(ACADEMY_MEASURES.length, 7);
  assert.equal(ACADEMY_COMBAT_SKILLS.length, 12);
  assert.equal(BLACK_BANNER_QUALIFICATION_FLOOR, 91);

  const character = CANON_CHARACTERS.find(entry => entry.id === 'edran_thalen');
  const npc = ALL_COGNITIVE_NPCS.find(entry => entry.id === 'edran_thalen');
  assert.ok(character, 'Edran must be in the canonical character registry');
  assert.ok(npc, 'Edran must be in the cognitive NPC registry');
  assert.equal(character.name, 'Master Edran Thalen');
  assert.equal(character.role, 'academy_headmaster');
  assert.equal(character.locationId, 'blackthorne_ward');
  assert.equal(resolveCharacterIllustratedArt(character), 'assets/art/extended/edran-thalen.webp');

  assert.match(VOICE_PROFILES.edran_thalen.voice, /patient/i);
  assert.match(VOICE_PROFILES.edran_thalen.redLines, /falsify a score/i);
  const literary = getCharacterLiteraryProfile('edran_thalen');
  assert.ok(literary);
  assert.match(literary.narrativeFunction, /teacher/i);
  assert.ok(literary.canonBoundaries.some(line => /91\/100/.test(line)));
  const dossier = getFullCharacterProfile(character);
  assert.equal(dossier.dailySchedule.length, 4);
  assert.equal(dossier.dailySchedule[0].locationId, 'blackthorne_ward');
  assert.match(dossier.dailySchedule[0].activity, /Seven Courts/);

  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'academy'));
  const sim = new GameSimulation({ seed: 9101 });
  const html = renderDrawerContent('academy', sim);
  assert.match(html, /Blackthorne Academy of Arms and Service/i);
  assert.match(html, /Master Edran Thalen/);
  assert.match(html, /Measure VII/);
  assert.match(html, /91\/100/);
  assert.match(html, /Hall of the Black Standard/);
});

test('a weak recruit can reach the full standard through the Seven Measures, examination and oath', () => {
  const academy = createInitialAcademyState();
  const enrollment = enrollAcademyCandidate(academy, {
    name: 'Aven Rook',
    day: 1,
    rng: () => 0
  });
  assert.equal(enrollment.ok, true);
  const candidate = enrollment.candidate;
  assert.ok(ACADEMY_COMBAT_SKILLS.every(skill => candidate.skills[skill.id] === 5));
  assert.equal(candidate.measureIndex, 1);
  assert.equal(candidate.status, 'training');

  let weeks = 0;
  while (weeks < 420 && candidate.status === 'training') {
    const pulse = tickAcademyWeekly(academy, 100000, (weeks + 1) * 7);
    assert.equal(pulse.ok, true);
    assert.ok(pulse.costSM > 0);
    weeks++;
  }
  assert.equal(candidate.status, 'ready_for_exam', 'the lowest valid starting score must be trainable to completion');
  assert.ok(candidate.trainingWeeks >= 180 && candidate.trainingWeeks <= 190);
  assert.ok(ACADEMY_COMBAT_SKILLS.every(skill => candidate.skills[skill.id] >= BLACK_BANNER_QUALIFICATION_FLOOR));
  assert.equal(getAcademyQualification(candidate).qualified, true);
  assert.equal(candidate.integratedWeeks, 8);

  const conductReview = reviewAcademyConduct(academy, candidate.id, 3999);
  assert.equal(conductReview.ok, true);
  assert.equal(candidate.conductRecord.reviewed, true);
  assert.equal(candidate.conductRecord.reviewStatus, 'passed');
  assert.deepEqual(candidate.conductRecord.reviewers, ['Master Edran Thalen · First Preceptor', 'Independent Academy Standards Examiner']);

  const firstSkill = ACADEMY_COMBAT_SKILLS[0].id;
  candidate.skills[firstSkill] = 90.99;
  const rejected = examineAcademyCandidate(academy, candidate.id, 4000);
  assert.equal(rejected.ok, false, 'a single sub-threshold discipline must fail even if all other skills exceed 91');
  assert.equal(rejected.deficits.length, 1);
  assert.equal(candidate.status, 'ready_for_exam');

  candidate.skills[firstSkill] = 91;
  const passed = examineAcademyCandidate(academy, candidate.id, 4001);
  assert.equal(passed.ok, true);
  assert.equal(candidate.status, 'qualified');
  assert.equal(candidate.examination.passed, true);

  const oath = swearAcademyOath(academy, candidate.id, 4002);
  assert.equal(oath.ok, true);
  assert.equal(candidate.status, 'oath_sworn');
  assert.equal(candidate.oathAccepted, true);
});

test('the independent conduct review is a mandatory, separately recorded gate', () => {
  const academy = createInitialAcademyState();
  const enrolled = enrollAcademyCandidate(academy, { name: 'Maren Holt', rng: () => 0 });
  const candidate = enrolled.candidate;
  candidate.status = 'ready_for_exam';
  candidate.measureIndex = ACADEMY_MEASURES.length;
  for (const skill of ACADEMY_COMBAT_SKILLS) candidate.skills[skill.id] = 96;
  candidate.conductRecord.warnings.push('Deliberately falsified a training record.');
  const review = reviewAcademyConduct(academy, candidate.id, 41);
  assert.equal(review.ok, true, 'the review action itself is recorded even when the candidate fails');
  assert.equal(review.passed, false);
  assert.equal(candidate.conductRecord.reviewed, true);
  assert.equal(candidate.conductRecord.reviewStatus, 'failed');
  const exam = examineAcademyCandidate(academy, candidate.id, 42);
  assert.equal(exam.ok, false);
  assert.match(exam.message, /conduct/i);
  assert.equal(swearAcademyOath(academy, candidate.id, 43).ok, false);
});

test('the Academy has a credible Domain-scale cohort capacity with role-based faculty', () => {
  const academy = createInitialAcademyState();
  assert.equal(academy.recruitment.maxConcurrentCandidates, 80);
  assert.equal(academy.recruitment.weeklyCostPerCandidateSM, 2);
  assert.equal(academy.institution.faculty.seniorCourtInstructorPosts, 10);
  assert.equal(academy.institution.faculty.assistantArmsInstructorPosts, 20);
  assert.equal(academy.institution.faculty.specialistInstructorPosts, 4);
  for (let i = 0; i < 80; i++) {
    const result = enrollAcademyCandidate(academy, { name: `Candidate ${i + 1}`, rng: () => 0 });
    assert.equal(result.ok, true);
  }
  assert.equal(academy.candidates.length, 80);
  const overflow = enrollAcademyCandidate(academy, { name: 'Candidate 81', rng: () => 0 });
  assert.equal(overflow.ok, false);
  assert.match(overflow.message, /80-candidate/);
});

test('the Academy remains operational during empty training weeks without double-charging campus upkeep', () => {
  const academy = createInitialAcademyState();
  const pulse = tickAcademyWeekly(academy, 0, 7);
  assert.equal(pulse.ok, true);
  assert.equal(pulse.costSM, 0, 'fixed campus upkeep is already inside the standing Banner budget');
  assert.equal(pulse.operatingCostSM, 45);
  assert.deepEqual(pulse.trainedCandidateIds, []);
  assert.equal(academy.weeksOperated, 1);
  assert.equal(academy.totalTrainingExpenditureSM, 0);
  assert.equal(academy.totalOperatingExpenditureSM, 45);
  assert.equal(academy.lastWeeklyOperatingCostSM, 45);
});

test('candidate instruction is incremental treasury expenditure and is included in the annual projection', () => {
  const academy = createInitialAcademyState();
  const economy = createInitialEconomyState();
  const logistics = createInitialLogisticsState();
  const baseline = recalculateBudgetProjection(economy, logistics, academy);
  assert.equal(baseline.annualAcademyTrainingSM, 0);
  const enrolled = enrollAcademyCandidate(academy, { name: 'Alden Reed', rng: () => 0.5 });
  assert.equal(enrolled.ok, true);
  const active = recalculateBudgetProjection(economy, logistics, academy);
  assert.equal(active.academyTrainingPlaces, 1);
  assert.equal(active.academyTrainingWeeklySM, 2);
  assert.equal(active.annualAcademyTrainingSM, 104);
  assert.equal(active.annualSpending, baseline.annualSpending + 104);
  const baseForecast = compute30DayForecast(economy, logistics, false, null, createInitialAcademyState());
  const activeForecast = compute30DayForecast(economy, logistics, false, null, academy);
  assert.ok(activeForecast.dailyCashDeltaSM < baseForecast.dailyCashDeltaSM,
    'the 30-day treasury forecast must account for incremental Academy instruction');
  const pause = tickAcademyWeekly(academy, 0, 7);
  assert.equal(pause.ok, false);
  assert.equal(pause.requiredSM, 2);
  assert.equal(pause.operatingCostSM, 45);
  assert.equal(academy.totalTrainingExpenditureSM, 0);
  const funded = tickAcademyWeekly(academy, 2, 14);
  assert.equal(funded.ok, true);
  assert.equal(funded.costSM, 2);
  assert.equal(funded.operatingCostSM, 47);
  assert.equal(academy.totalTrainingExpenditureSM, 2);
  assert.equal(academy.totalOperatingExpenditureSM, 92, 'one 45-SM baseline upkeep week plus one 47-SM operating week');

  // Weekly instruction is already deducted from cash. Month-end reconciliation
  // must reverse the entire annualized forecast share so it is not charged again.
  applyTreasuryDelta(economy, -funded.costSM);
  const cashAfterFirstWeeklyDebit = economy.treasurySM;

  // Candidate count may change during the month. Two more funded pulses with two
  // active candidates debit 8 SM; the month-end projection now reflects 208 SM/year.
  const second = enrollAcademyCandidate(academy, { name: 'Brenna Holt', rng: () => 0.5 });
  assert.equal(second.ok, true);
  const secondPulse = tickAcademyWeekly(academy, 4, 21);
  assert.equal(secondPulse.ok, true);
  assert.equal(secondPulse.costSM, 4);
  applyTreasuryDelta(economy, -secondPulse.costSM);
  const thirdPulse = tickAcademyWeekly(academy, 4, 28);
  assert.equal(thirdPulse.ok, true);
  assert.equal(thirdPulse.costSM, 4);
  applyTreasuryDelta(economy, -thirdPulse.costSM);

  const cashAfterWeeklyDebits = economy.treasurySM;
  const changedForecast = recalculateBudgetProjection(economy, logistics, academy);
  assert.equal(changedForecast.academyTrainingPlaces, 2);
  assert.equal(changedForecast.annualAcademyTrainingSM, 208);
  const changedForecastMonthlyNet = Math.round(
    (changedForecast.annualReceipts - changedForecast.annualSpending) / 12
  );
  const academyForecastOffset = Math.round(changedForecast.annualAcademyTrainingSM / 12);
  tickEconomyMonthly(economy, logistics, academy);
  const expectedMonthEndNet = changedForecastMonthlyNet + academyForecastOffset;
  const baselineMonthlyNet = Math.round((baseline.annualReceipts - baseline.annualSpending) / 12);
  assert.equal(economy.lastMonthlyReconciliation.academyTrainingDirectDebitOffsetSM, academyForecastOffset);
  assert.equal(economy.lastMonthlyReconciliation.appliedNet, expectedMonthEndNet);
  assert.ok(Math.abs(expectedMonthEndNet - baselineMonthlyNet) <= 1,
    'month-end must cancel the projected Academy expense irrespective of the changed candidate count');
  assert.equal(economy.treasurySM, cashAfterWeeklyDebits + expectedMonthEndNet,
    'the only Academy cash expense in the month should be the actual funded weekly pulses');
  assert.equal(
    cashAfterWeeklyDebits,
    cashAfterFirstWeeklyDebit - secondPulse.costSM - thirdPulse.costSM
  );
});

test('Academy training pauses without funding and never manufactures sworn strength', () => {
  const academy = createInitialAcademyState();
  const enrolled = enrollAcademyCandidate(academy, { name: 'Beren Vale', rng: () => 0.25 });
  assert.equal(enrolled.ok, true);
  const candidate = enrolled.candidate;
  const before = { ...candidate.skills };
  const pulse = tickAcademyWeekly(academy, 0, 7);
  assert.equal(pulse.ok, false);
  assert.equal(pulse.costSM, 0);
  assert.deepEqual(candidate.skills, before);
  assert.equal(candidate.trainingWeeks, 0);
  assert.equal(academy.totalTrainingExpenditureSM, 0);

  const logistics = createInitialLogisticsState();
  const bb = logistics.blackBanner;
  bb.permanentDeaths = 1;
  reconcileBlackBannerCompanies(bb);
  assert.equal(bb.totalSworn, 999);
  assert.equal(candidate.status, 'training');
  assert.equal(bb.totalSworn, 999, 'enrolment and training never change the sworn establishment');
});

test('only an oath-sworn graduate can fill one authenticated vacancy; the 1,000 cap is absolute', () => {
  const academy = createInitialAcademyState();
  const enrolled = enrollAcademyCandidate(academy, { name: 'Cadan Merrow', rng: () => 0 });
  assert.equal(enrolled.ok, true);
  const candidate = enrolled.candidate;
  candidate.status = 'ready_for_exam';
  candidate.measureIndex = ACADEMY_MEASURES.length;
  for (const skill of ACADEMY_COMBAT_SKILLS) candidate.skills[skill.id] = 91;
  assert.equal(reviewAcademyConduct(academy, candidate.id, 29).ok, true);
  assert.equal(examineAcademyCandidate(academy, candidate.id, 30).ok, true);
  assert.equal(swearAcademyOath(academy, candidate.id, 31).ok, true);

  const fullLogistics = createInitialLogisticsState();
  const full = fullLogistics.blackBanner;
  const noVacancy = inductAcademyGraduate(academy, candidate.id, full, 32);
  assert.equal(noVacancy.ok, false);
  assert.equal(full.totalSworn, 1000);

  full.permanentDeaths = 1;
  reconcileBlackBannerCompanies(full);
  assert.equal(full.totalSworn, 999);
  candidate.skills[ACADEMY_COMBAT_SKILLS[0].id] = 90;
  const staleQualification = inductAcademyGraduate(academy, candidate.id, full, 33);
  assert.equal(staleQualification.ok, false, 'a score that falls below 91 after oath must block induction');
  assert.equal(full.totalSworn, 999, 'failed induction must not change any sworn billet');
  candidate.skills[ACADEMY_COMBAT_SKILLS[0].id] = 91;

  const inducted = inductAcademyGraduate(academy, candidate.id, full, 33);
  assert.equal(inducted.ok, true);
  reconcileBlackBannerCompanies(full);
  assert.equal(full.totalSworn, 1000);
  assert.equal(full.permanentDeaths, 0);
  assert.equal(full.fieldBillets, 800);
  assert.equal(full.centralCadre, 200);
  assert.equal(full.companies.reduce((sum, company) => sum + company.sworn, 0), 800);
  assert.equal(candidate.status, 'sworn');
  assert.equal(academy.graduates.length, 1);

  const second = enrollAcademyCandidate(academy, { name: 'Darin Holt', rng: () => 0 });
  assert.equal(second.ok, true);
  const blocked = inductAcademyGraduate(academy, second.candidate.id, full, 34);
  assert.equal(blocked.ok, false, 'an unqualified, un-oathed candidate cannot enter the Brotherhood');
  assert.equal(full.totalSworn, 1000);
});

test('causal archive pruning protects every active direct reference without unbounded ancestry traversal', () => {
  const sim = new GameSimulation({ seed: 9104 });
  const lr = sim.state.livingRealm;
  const archived = {};
  for (let i = 0; i < 700; i++) {
    const id = `archived_root_${String(i).padStart(4, '0')}`;
    archived[id] = {
      id,
      type: 'ARCHIVED_TEST',
      day: i + 1,
      tick: 0,
      causeEventId: null,
      rootCauses: []
    };
  }
  const active = [];
  for (let i = 0; i < 120; i++) {
    active.push({
      id: `active_test_${String(i).padStart(3, '0')}`,
      type: 'ACTIVE_TEST',
      day: 800,
      tick: i,
      causeEventId: null,
      rootCauses: Array.from({ length: 4 }, (_unused, j) =>
        `archived_root_${String(i * 4 + j).padStart(4, '0')}`),
      consequenceIds: []
    });
  }
  lr.archivedCausalEventIndex = archived;
  lr.causalEvents = active;
  lr.eventCooldowns = {};
  lr.eventSequence = 100000;
  const activeDirectReferences = new Set(active.slice(0, 119).flatMap(event => event.rootCauses));

  const event = appendCausalEvent(sim.state, sim.graph, {
    type: 'ACADEMY_ARCHIVE_PROTECTION_TEST',
    title: 'Direct Reference Retention',
    summary: 'Every active event reference must survive archive compaction.',
    cooldownKey: 'academy_archive_protection_test'
  });
  assert.ok(event);
  for (const activeEvent of lr.causalEvents) {
    for (const referenceId of [activeEvent.causeEventId, ...(activeEvent.rootCauses || [])].filter(Boolean)) {
      assert.ok(lr.archivedCausalEventIndex[referenceId],
        `active event ${activeEvent.id} must retain directly referenced archived record ${referenceId}`);
    }
  }
  assert.equal(Object.keys(lr.archivedCausalEventIndex).length, 476,
    'archive size stays proportional to the 476 direct references rather than traversing all historical ancestry');
  assert.equal(activeDirectReferences.size, 476);
});

test('settlement-local institution mirrors stay deterministic after a JSON save/load breaks shared references', () => {
  const source = new GameSimulation({ seed: 9103 });
  const settlement = source.state.livingRealm.settlementStates.frostgate;
  const governance = source.state.livingRealm.governedContinent.settlementGovernance.frostgate;
  const governedRoads = governance.institutions.find(item => item.type === 'roads');
  assert.ok(governedRoads);
  settlement.institutions = { roads: governedRoads };
  assert.equal(settlement.institutions.roads, governedRoads, 'fixture reproduces the old live-session alias');

  const snapshot = source.exportSnapshot();
  const restored = new GameSimulation({ seed: 9103 });
  assert.ok(restored.loadFromSnapshot(snapshot));
  const restoredSettlement = restored.state.livingRealm.settlementStates.frostgate;
  const restoredGovernedRoads = restored.state.livingRealm.governedContinent.settlementGovernance.frostgate.institutions.find(item => item.type === 'roads');
  assert.notEqual(restoredSettlement.institutions.roads, restoredGovernedRoads, 'JSON load must not preserve JavaScript object identity');
  assert.equal(restoredSettlement.institutions.roads.healthPct, restoredGovernedRoads.healthPct);

  tickGovernedContinentDaily(source.state, source.graph);
  tickGovernedContinentDaily(restored.state, restored.graph);

  const sourceRoads = source.state.livingRealm.governedContinent.settlementGovernance.frostgate.institutions.find(item => item.type === 'roads');
  const restoredRoads = restored.state.livingRealm.governedContinent.settlementGovernance.frostgate.institutions.find(item => item.type === 'roads');
  assert.equal(source.state.livingRealm.settlementStates.frostgate.institutions.roads.healthPct, sourceRoads.healthPct);
  assert.equal(restored.state.livingRealm.settlementStates.frostgate.institutions.roads.healthPct, restoredRoads.healthPct);
  assert.equal(
    restored.state.livingRealm.settlementStates.frostgate.institutions.roads.healthPct,
    source.state.livingRealm.settlementStates.frostgate.institutions.roads.healthPct,
    'restored and uninterrupted campaigns must retain the same institution health'
  );
});

test('campaign commands, weekly cost, drawer and save restoration preserve Academy state', () => {
  const sim = new GameSimulation({ seed: 9102 });
  assert.equal(sim.state.academy.openingRegister.certifiedSwornAtCampaignStart, 1000);
  assert.equal(sim.state.logistics.blackBanner.totalSworn, 1000);

  const applied = sim.executeCommand({ type: 'ENROLL_ACADEMY_CANDIDATE', name: 'Edrin Moss' });
  assert.equal(applied, true);
  const candidate = sim.state.academy.candidates.find(entry => entry.name === 'Edrin Moss');
  assert.ok(candidate);
  assert.equal(sim.state.economy.annualAcademyTrainingSM, 104);
  assert.equal(sim.executeCommand({ type: 'SET_TAX_RATE', rate: 12 }), true);
  assert.equal(sim.state.economy.annualAcademyTrainingSM, 104,
    'unrelated treasury and tax recalculation must not erase Academy instruction from the budget');
  const budgetDrawer = renderDrawerContent('budget', sim);
  assert.match(budgetDrawer, /Blackthorne Academy candidate instruction/);
  assert.match(budgetDrawer, /104 SM \/ yr/,
    'the player-facing annual expenditure ledger must display the candidate-instruction allocation');

  const initialSpent = sim.state.academy.totalTrainingExpenditureSM;
  for (let hour = 0; hour < 168; hour++) sim.stepHour();
  assert.equal(candidate.trainingWeeks, 1);
  assert.equal(sim.state.academy.weeksOperated, 1);
  assert.ok(sim.state.academy.totalTrainingExpenditureSM > initialSpent);
  assert.equal(sim.state.logistics.blackBanner.totalSworn, 1000);

  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 9102 });
  assert.ok(restored.loadFromSnapshot(snapshot));
  assert.deepEqual(restored.state.academy.candidates, sim.state.academy.candidates);
  assert.equal(restored.state.academy.totalTrainingExpenditureSM, sim.state.academy.totalTrainingExpenditureSM);
  assert.equal(restored.state.economy.annualAcademyTrainingSM, 104,
    'save restoration must rebuild the Academy instruction budget projection');

  const legacy = JSON.parse(JSON.stringify(sim.toJSON()));
  delete legacy.academy;
  const legacyRestored = new GameSimulation({ seed: 9102 });
  assert.ok(legacyRestored.loadFromSnapshot(legacy));
  assert.equal(legacyRestored.state.academy.openingRegister.certifiedSwornAtCampaignStart, 1000);
  assert.equal(legacyRestored.state.academy.candidates.length, 0);
  assert.equal(legacyRestored.state.logistics.blackBanner.totalSworn, 1000);
});
