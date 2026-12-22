import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { GARAMOV_RECKONING_LEDGER, GARAMOV_SECOND_FOUNDING_TIMELINE, GARAMOV_SECOND_FOUNDING_AI_CONTEXT } from '../game/garamov-second-founding-canon.js';
import {
  createInitialDynastyState,
  COURTSHIP_CANDIDATES,
  DYNASTIC_GUARDRAILS,
  validateCourtshipEligibility,
  draftMarriageContract,
  recordTwoHearthsStateNecessity,
  recordTwoHearthsConsent,
  registerTwoHearthsArticles,
  ratifyTwoHearthsMarriageContract,
  recordTwoHearthsChurchRecognition,
  solemnizeTwoHearthsMarriage
} from '../game/dynasty-romance.js';
import { DARIAN_GARAMOV_TRAINING_PROFILE, recordDarianTrainingSession } from '../game/blackthorne-academy.js';
import { INITIAL_DIRECTED_EDGES } from '../game/living-realm.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
import { renderDrawerContent } from '../game/ui-drawers.js';
import {
  HOUSEHOLD_OFFICE_ASSIGNMENTS,
  HOUSEHOLD_SERVICE_GROUPS,
  HOUSEHOLD_STAFFING_POLICY,
  createInitialHouseholdAdministrationState,
  ensureHouseholdAdministrationState,
  getHouseholdOfficeAssignments,
  getHouseholdOfficeById
} from '../game/household-office-registry.js';

const characterIds = new Set(CANON_CHARACTERS.map(character => character.id));

test('every named household office is held by an existing registered character', () => {
  assert.ok(HOUSEHOLD_OFFICE_ASSIGNMENTS.length >= 10);
  assert.equal(HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => office.holderId === 'halric_sorne'), false, 'the First Justiciar remains independent of the household');
  for (const office of HOUSEHOLD_OFFICE_ASSIGNMENTS) {
    assert.ok(office.holderId, office.id + ' must have an existing holder');
    assert.ok(characterIds.has(office.holderId), office.holderId + ' must already exist in CANON_CHARACTERS');
    assert.equal(office.holderName, CANON_CHARACTERS.find(character => character.id === office.holderId).name);
    assert.equal(Object.hasOwn(office, 'holderCardTitle'), false, 'no Story-Card-only placeholder may be used to introduce a new named officer');
  }
  for (const group of HOUSEHOLD_SERVICE_GROUPS) {
    for (const id of group.coordinatorIds) {
      assert.ok(characterIds.has(id), group.id + ' coordinator ' + id + ' must already exist');
    }
  }
  const authoredMap = JSON.stringify({ offices: HOUSEHOLD_OFFICE_ASSIGNMENTS, groups: HOUSEHOLD_SERVICE_GROUPS });
  for (const inventedName of [
    'Mathias Wrenford',
    'Malcolm Greymark',
    'Alistair Penrose',
    'Hugh Fenmere',
    'Isolde Fenwick',
    'Roland Ashcombe'
  ]) {
    assert.equal(authoredMap.includes(inventedName), false, inventedName + ' must not be introduced by this change');
  }
});

test('domestic occupations are grouped under existing officers instead of becoming new named NPCs', () => {
  const garran = getHouseholdOfficeById('chief_steward');
  const togrul = getHouseholdOfficeById('household_champion');
  const elowen = getHouseholdOfficeById('chief_physician');
  assert.equal(garran.holderId, 'garran_holt');
  assert.match(garran.additionalDuties.join(' '), /chamberlain duties/);
  assert.match(garran.additionalDuties.join(' '), /kitchen workers, cellarers, pantry staff/);
  assert.equal(togrul.holderId, 'togrul_garamov');
  assert.equal(elowen.holderId, 'mistress_elowen');

  assert.equal(HOUSEHOLD_STAFFING_POLICY.namedCharacterCreation, 'prohibited_for_ordinary_household_occupations');
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('kitchen_cellar_and_pantry_workers'));
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('grooms_farriers_saddlers_and_stable_hands'));
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('masons_carpenters_roofers_glaziers_and_repair_crews'));
  assert.equal(HOUSEHOLD_SERVICE_GROUPS.length, 8);
});

test('Vane is identified in the live family tree as Roderan’s father and Eldar’s paternal grandfather', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  const model = buildFamilyTreeModel(sim);
  const nodes = model.lineages.garamov.nodes;
  const serella = nodes.find(node => node.id === 'serella_garamov');
  assert.equal(serella?.ageLabel, 'Age 36', 'Serella is four years older than Eldar on Day 1 (36 vs 32)');
  const vane = nodes.find(node => node.id === 'vane_garamov');
  assert.ok(vane);
  assert.match(vane.title, /Eldar’s Paternal Grandfather/);
  assert.match(vane.claimFactors.find(item => item.label === 'Paternal Kinship')?.value || '', /Father of Roderan; grandfather of Eldar/);
  assert.match(vane.claimFactors.find(item => item.label === 'Earlier Genealogy')?.value || '', /Maelor remains unproven/);
  assert.ok(model.lineages.garamov.edges.some(edge => edge.from === 'vane_garamov' && edge.to === 'roderan_garamov' && edge.label === 'Father'));
  const togrul = nodes.find(node => node.id === 'togrul_garamov');
  assert.match(togrul.guardrail, /Outside Banner and Domain Force Totals/);
  assert.match(togrul.claimFactors.find(item => item.label === 'Field Role')?.value || '', /Not a sworn Bannerman/);
  assert.match(togrul.notes, /adds no Banner or Domain headcount/);
});

test('existing family, marriage, succession and military accounting remain unchanged', () => {
  const dynasty = createInitialDynastyState();
  assert.equal(dynasty.spouseId, 'aliya_jamiyeva');
  assert.deepEqual(dynasty.spouseIds, ['aliya_jamiyeva']);
  assert.equal(dynasty.successionOrder[1], 'Serella Garamov (Chairs 60-Day Regency Council)');
  assert.deepEqual(dynasty.children, ['darian_garamov']);
  assert.deepEqual(dynasty.completedWeddings, []);
  assert.deepEqual(dynasty.scheduledWeddings, []);
  assert.equal(dynasty.articlesOfTwoHearths.status, 'proposed');
  assert.equal(dynasty.articlesOfTwoHearths.consent.aliya_jamiyeva.status, 'pending');
  assert.equal(dynasty.articlesOfTwoHearths.consent.mirelle_ashcombe.status, 'pending');
  assert.equal(HOUSEHOLD_STAFFING_POLICY.familyCanon.directChildrenAtCampaignOpening, 1);
  assert.equal(HOUSEHOLD_STAFFING_POLICY.familyCanon.acknowledgedNaturalChildId, 'darian_garamov');
  assert.equal(getHouseholdOfficeById('civil_regent').holderId, 'aliya_jamiyeva');
  assert.equal(getHouseholdOfficeById('dynastic_register').holderId, 'serella_garamov');

  const togrul = getHouseholdOfficeById('household_champion');
  assert.match(togrul.boundaries.join(' '), /outside the 1,000 sworn Black Banner/);
  assert.match(togrul.boundaries.join(' '), /700 permanent Domain security/);
  const watch = HOUSEHOLD_SERVICE_GROUPS.find(group => group.id === 'inner_household_watch');
  assert.match(watch.boundaries.join(' '), /existing Domain security/);
  assert.match(watch.boundaries.join(' '), /never added on top/);

  const excludedIds = new Set(['mara_venn', 'aldric_bell', 'maren_coldwell', 'mira_solen', 'deren_kaust']);
  assert.equal(
    HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => excludedIds.has(office.holderId)),
    false,
    'Mara, Aldric, Maren, Mira and Deren must retain their established jurisdictions'
  );
});

test('household appointments initialize and migrate older dynasty saves safely', () => {
  const initial = createInitialHouseholdAdministrationState();
  assert.deepEqual(initial.appointments.chief_steward, { source: 'runtime_character', key: 'garran_holt' });
  assert.deepEqual(initial.appointments.civil_regent, { source: 'runtime_character', key: 'aliya_jamiyeva' });

  const oldDynasty = {
    regencyWritActive: true,
    regency: { inEffect: true, regentId: 'aliya_jamiyeva' },
    householdAdministration: {
      version: 1,
      appointments: {
        civil_regent: { source: 'runtime_character', key: 'aliya_jamiyeva' },
        seneschal: { source: 'story_card', key: 'Lord Mathias Wrenford — The Steady Hand' }
      },
      reviewHistory: [{ day: 12, note: 'pre-release draft appointment' }]
    }
  };
  const migrated = ensureHouseholdAdministrationState(oldDynasty);
  assert.deepEqual(migrated.appointments.chief_steward, { source: 'runtime_character', key: 'garran_holt' });
  assert.equal(Object.hasOwn(migrated.appointments, 'seneschal'), false);
  assert.deepEqual(oldDynasty.regency, { inEffect: true, regentId: 'aliya_jamiyeva' });
  assert.deepEqual(migrated.reviewHistory, [{ day: 12, note: 'pre-release draft appointment' }]);
});

test('household appointment state survives the normal campaign save compactor', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const state = ensureHouseholdAdministrationState(sim.state.dynasty);
  state.reviewHistory.push({ day: 1, note: 'Household ledger opened' });
  const restored = expandSnapshotObject(compactSnapshotObject(sim.state));
  assert.deepEqual(ensureHouseholdAdministrationState(restored.dynasty), state);
});

test('Royal Court Council view displays existing officers and consolidated unnamed services', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'council' });
  assert.match(html, /garamov-household-organization/);
  assert.match(html, /Master Garran Holt/);
  assert.match(html, /Mistress Ysabet Marlowe/);
  assert.match(html, /Toğrul Garamov/);
  assert.match(html, /Darian Garamov, age thirteen at Campaign Day 1, is his acknowledged natural son by Lady Eveline Rosenthal/);
  assert.match(html, /Serella as the established House heir/);
  assert.match(html, /Mistress Elowen/);
  assert.match(html, /Private and Domestic Retinue/);
  assert.match(html, /Inner Household Watch/);
  assert.match(html, /kitchen workers, cellarers, pantry staff/);
  assert.match(html, /no one-character-per-occupation rule/i);
  assert.doesNotMatch(html, /Mathias Wrenford|Malcolm Greymark|Alistair Penrose|Hugh Fenmere|Isolde Fenwick|Roland Ashcombe/);
});


test('Darian family canon, supervised training and marriage guardrails remain coherent', () => {
  const darian = CANON_CHARACTERS.find(character => character.id === 'darian_garamov');
  const eveline = CANON_CHARACTERS.find(character => character.id === 'eveline_rosenthal');
  assert.ok(darian);
  assert.equal(darian.age, 13);
  assert.equal(eveline.age, 31);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.personalInstructorId, 'edran_thalen');
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.blackBannerCandidate, false);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.blackBannerMember, false);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.commandAuthority, false);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.familyDisposition.loyaltyToEldar, 100);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.familyDisposition.obedienceToDirectParentalInstruction, 100);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.currentAbility.rogueryKnowledge, 86);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.currentAbility.practicalRoguery, 24);
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.sparringRecord.opponentId, 'garrick_vane');
  assert.equal(DARIAN_GARAMOV_TRAINING_PROFILE.sparringRecord.score, '3–2');

  assert.ok(DYNASTIC_GUARDRAILS.kinLockedIds.includes('darian_garamov'));
  assert.ok(DYNASTIC_GUARDRAILS.nonRomanticMinorIds.includes('darian_garamov'));
  assert.equal(validateCourtshipEligibility('darian_garamov').allowed, false);
  assert.equal(validateCourtshipEligibility('evelia_rosethorne').allowed, false);
  assert.equal(validateCourtshipEligibility('eveline_rosenthal').allowed, false, 'Eveline remains an adult former companion, not a new marriage candidate');

  const mirelle = COURTSHIP_CANDIDATES.find(candidate => candidate.id === 'mirelle_ashcombe');
  const affectionEdges = INITIAL_DIRECTED_EDGES.filter(edge =>
    (edge.fromId === 'eldar_garamov' && edge.toId === 'mirelle_ashcombe') ||
    (edge.fromId === 'mirelle_ashcombe' && edge.toId === 'eldar_garamov')
  );
  assert.equal(mirelle.age, 29);
  assert.equal(mirelle.eligibleForNewMarriageContract, true);
  assert.equal(affectionEdges.length, 2);
  assert.ok(affectionEdges.every(edge => edge.affection === 100 && edge.respect === 100));
  const evelineEdges = INITIAL_DIRECTED_EDGES.filter(edge =>
    (edge.fromId === 'eldar_garamov' && edge.toId === 'eveline_rosenthal') ||
    (edge.fromId === 'eveline_rosenthal' && edge.toId === 'eldar_garamov')
  );
  assert.equal(evelineEdges.length, 2);
  assert.ok(evelineEdges.every(edge => edge.affection === 100 && edge.respect === 100));

  const state = {
    dynasty: createInitialDynastyState(),
    meta: { totalDaysElapsed: 0 },
    economy: { treasurySM: 20000, grainStoresT: 500, grainCapacityT: 1000 },
    morality: { legality: 50 },
    politics: { highCourtCases: [] }
  };
  assert.equal(draftMarriageContract(state, 'mirelle_ashcombe').ok, false, 'Mirelle cannot be contracted before the Articles are ratified');
  assert.equal(recordTwoHearthsStateNecessity(state, 'A documented public-security and grain-corridor necessity for a negotiated Blackfen settlement.').ok, true);
  assert.equal(state.dynasty.articlesOfTwoHearths.stateNecessity.submitted, true);
  assert.equal(state.dynasty.articlesOfTwoHearths.stateNecessity.established, false, 'a petition exhibit is not a judicial finding');
  assert.equal(recordTwoHearthsConsent(state, 'aliya_jamiyeva', true, 'I have reviewed the proposed settlement and its safeguards.').ok, false, 'a player cannot manufacture another person’s consent');
  assert.equal(recordTwoHearthsConsent(state, 'aliya_jamiyeva', true, 'I freely consent to the proposed Articles.', {
    type: 'private_parley', authority: 'roleplay_engine', participantId: 'aliya_jamiyeva', decision: 'GRANTED'
  }).ok, true);
  assert.equal(recordTwoHearthsConsent(state, 'mirelle_ashcombe', true, 'I freely consent to continue negotiations.', {
    type: 'private_parley', authority: 'roleplay_engine', participantId: 'mirelle_ashcombe', decision: 'GRANTED'
  }).ok, true);
  assert.equal(state.dynasty.articlesOfTwoHearths.consent.aliya_jamiyeva.source.type, 'private_parley');
  assert.equal(state.dynasty.articlesOfTwoHearths.consent.aliya_jamiyeva.source.participantId, 'aliya_jamiyeva');
  assert.equal(state.dynasty.articlesOfTwoHearths.consent.mirelle_ashcombe.source.participantId, 'mirelle_ashcombe');
  assert.equal(state.dynasty.articlesOfTwoHearths.status, 'awaiting_high_court');
  assert.equal(registerTwoHearthsArticles(state, { docketId: 'HC-GAR-0001' }).ok, true);
  assert.equal(state.dynasty.articlesOfTwoHearths.status, 'awaiting_high_court', 'filing a petition must not equal a judicial ratification');
  assert.equal(state.dynasty.articlesOfTwoHearths.highCourt.status, 'submitted');
  const docketCase = state.politics.highCourtCases.find(kase => kase.id === 'case_two_hearths_articles');
  assert.ok(docketCase);
  assert.equal(docketCase.resolved, false);
  assert.equal(draftMarriageContract(state, 'mirelle_ashcombe').ok, false, 'a pending petition cannot authorize a contract');

  const courtSim = new GameSimulation();
  courtSim.state.dynasty = state.dynasty;
  courtSim.state.politics.highCourtCases = state.politics.highCourtCases;
  courtSim.state.economy = { ...courtSim.state.economy, treasurySM: state.economy.treasurySM, grainStoresT: state.economy.grainStoresT, grainCapacityT: state.economy.grainCapacityT };
  courtSim.enqueueCommand({ type: 'RESOLVE_COURT_CASE', caseId: docketCase.id, choiceId: 'ratify_two_hearths_articles' });
  courtSim.flushCommandQueue();
  assert.equal(courtSim.state.dynasty.articlesOfTwoHearths.status, 'ratified', 'only the High Court ruling can ratify the Articles');
  assert.equal(courtSim.state.dynasty.articlesOfTwoHearths.stateNecessity.established, true, 'the Court finding is recorded only after ratification');
  const marriageState = courtSim.state;
  const drafted = draftMarriageContract(marriageState, 'mirelle_ashcombe');
  assert.equal(drafted.ok, true);
  assert.equal(drafted.contract.status, 'drafted');
  assert.equal(drafted.contract.dowrySM, 0);
  assert.equal(drafted.contract.grainCharterT, 0);
  assert.equal(marriageState.economy.treasurySM, 20000, 'a draft cannot create or transfer a dowry');
  assert.equal(marriageState.economy.grainStoresT, 500, 'a draft cannot transfer grain');
  assert.equal(solemnizeTwoHearthsMarriage(marriageState).ok, false, 'a draft cannot be treated as a completed contract');
  assert.equal(ratifyTwoHearthsMarriageContract(marriageState, {
    contractId: drafted.contract.id,
    signatures: { eldar_garamov: true, aliya_jamiyeva: true, mirelle_ashcombe: true }
  }).ok, true);
  const prematureWedding = solemnizeTwoHearthsMarriage(marriageState);
  assert.equal(prematureWedding.ok, false, 'High Court ratification and contract signatures do not decide Church recognition');
  assert.match(prematureWedding.message, /Church of the First Light recognition question remains unresolved/);
  assert.deepEqual(marriageState.dynasty.spouseIds, ['aliya_jamiyeva'], 'Aliya remains the only recorded spouse until the separate recognition issue is resolved');
  assert.equal(marriageState.dynasty.spouseId, 'aliya_jamiyeva', 'Aliya remains the established primary wife');
  assert.equal(marriageState.dynasty.articlesOfTwoHearths.status, 'ratified');

  const trainingState = { dynasty: createInitialDynastyState() };
  const lesson = recordDarianTrainingSession(trainingState, 'roguery_knowledge', 3);
  assert.equal(lesson.ok, true);
  assert.equal(lesson.training.rogueryKnowledge, 86.5);
  assert.equal(lesson.training.blackBannerCandidate, false);
  assert.equal(lesson.training.blackBannerMember, false);
  assert.equal(recordDarianTrainingSession(trainingState, 'horsemanship', 3).ok, false, 'Darian may not stack multiple lessons on one campaign day');
  assert.equal(recordDarianTrainingSession(trainingState, 'operative_infiltration', 4).ok, false);
});

test('Dynasty drawer renders live Two Hearths and Darian gameplay controls through each legal stage', () => {
  const sim = new GameSimulation();
  let html = renderDrawerContent('dynasty', sim);

  assert.match(html, /data-testid="two-hearths-articles-panel"/);
  assert.match(html, /Articles of the Two Hearths/);
  assert.match(html, /data-action="record-two-hearths-necessity"/);
  assert.match(html, /Draft Mirelle Contract · No Transfer/);
  assert.match(html, /data-testid="darian-training-panel"/);
  assert.match(html, /data-action="train-darian"/);
  assert.match(html, /Master Edran Thalen/);
  assert.match(html, /Roguery Knowledge \/ Practical Roguery/);
  assert.doesNotMatch(html, /\\?\$\{(?:articles|darian)/, 'Template expressions must be evaluated before markup is returned');

  assert.equal(recordTwoHearthsStateNecessity(sim, 'A documented public-security and grain-corridor necessity for a negotiated Blackfen settlement.').ok, true);
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /data-action="ask-two-hearths-consent"/);
  assert.doesNotMatch(html, /data-action="record-two-hearths-consent"/, 'the player cannot record consent on another person’s behalf');
  assert.match(html, /Submitted for High Court Review/);

  assert.equal(recordTwoHearthsConsent(sim, 'aliya_jamiyeva', true, 'I freely consent to the proposed Articles.', {
    type: 'private_parley', authority: 'roleplay_engine', participantId: 'aliya_jamiyeva', decision: 'GRANTED'
  }).ok, true);
  assert.equal(recordTwoHearthsConsent(sim, 'mirelle_ashcombe', true, 'I freely consent to continue negotiations.', {
    type: 'private_parley', authority: 'roleplay_engine', participantId: 'mirelle_ashcombe', decision: 'GRANTED'
  }).ok, true);
  html = renderDrawerContent('dynasty', sim);
  assert.doesNotMatch(html, /data-action="ask-two-hearths-consent"/, 'both women have already given their separate responses');
  assert.doesNotMatch(html, /data-action="record-two-hearths-consent"/, 'the player cannot record consent on another person’s behalf');
  assert.match(html, /data-action="register-two-hearths-articles"/);

  assert.equal(registerTwoHearthsArticles(sim, { docketId: 'HC-GAR-0002' }).ok, true);
  assert.equal(sim.state.dynasty.articlesOfTwoHearths.status, 'awaiting_high_court');
  assert.equal(draftMarriageContract(sim, 'mirelle_ashcombe').ok, false, 'a filed petition is not a court ruling');
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /HC-GAR-0002/);
  assert.match(html, /Await the Court’s recorded ruling/);

  sim.enqueueCommand({ type: 'RESOLVE_COURT_CASE', caseId: 'case_two_hearths_articles', choiceId: 'ratify_two_hearths_articles' });
  sim.flushCommandQueue();
  assert.equal(sim.state.dynasty.articlesOfTwoHearths.status, 'ratified');
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /Draft Mirelle Contract · No Transfer/);

  const draft = draftMarriageContract(sim, 'mirelle_ashcombe');
  assert.equal(draft.ok, true);
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /Mirelle Marriage Contract · DRAFTED/);
  assert.match(html, /twoHearthsSignEldar/);
  assert.match(html, /twoHearthsSignAliya/);
  assert.match(html, /twoHearthsSignMirelle/);
  assert.match(html, /data-action="ratify-two-hearths-contract"/);

  assert.equal(ratifyTwoHearthsMarriageContract(sim, {
    contractId: draft.contract.id,
    signatures: { eldar_garamov: true, aliya_jamiyeva: true, mirelle_ashcombe: true }
  }).ok, true);
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /Church recognition remains unresolved/);
  assert.match(html, /data-action="ask-two-hearths-church-recognition"/, 'Aurelian IX must issue an explicit Church ruling through Parley');
  assert.doesNotMatch(html, /data-action="solemnize-two-hearths-marriage"/, 'the wedding action remains locked pending an authoritative Church decision');
  assert.equal(recordTwoHearthsChurchRecognition(sim, { decision: 'recognized', note: 'An unsupported player-entered claim.' }).ok, false, 'Church recognition cannot be player-entered without Aurelian’s Parley source');
  assert.equal(recordTwoHearthsChurchRecognition(sim, {
    decision: 'recognized',
    note: 'The Church of the First Light recognizes the Articles of the Two Hearths.',
    source: { type: 'private_parley', authority: 'roleplay_engine', participantId: 'aurelian_ix', decision: 'RECOGNIZED' }
  }).ok, true);
  html = renderDrawerContent('dynasty', sim);
  assert.match(html, /Church ruling recorded: recognized/);
  assert.match(html, /data-action="solemnize-two-hearths-marriage"/);
  assert.equal(solemnizeTwoHearthsMarriage(sim).ok, true, 'the separate wedding becomes available only after a sourced ecclesiastical outcome');
  assert.deepEqual(sim.state.dynasty.spouseIds, ['aliya_jamiyeva', 'mirelle_ashcombe']);
  assert.equal(sim.state.dynasty.spouseId, 'aliya_jamiyeva', 'Aliya remains the established primary wife');
});


test('Bitterglass Custody Warden remains subordinate and concealed in Harrow’s retinue, with Elira-transfer involvement unresolved', () => {
  const warden = GARAMOV_RECKONING_LEDGER.aliveAtRimegardOnCampaignDay1.find(item => item.name === 'Kellen Draust');
  assert.ok(warden, 'the Day-1 Bitterglass Custody Warden must remain in the two-person Rimegard ledger');
  assert.match(warden.status, /concealed within Bastian Harrow’s Rimegard retinue/);
  assert.match(warden.status, /subordinate former warden/);
  assert.match(warden.status, /additional acts, knowledge, involvement in Elira’s transfer, and testimony remain unestablished/);
  assert.doesNotMatch(warden.status, /direct link|witness|target/i, 'Kellen’s involvement and testimony remain unestablished');
  
  assert.doesNotMatch(warden.status, /commander|command authority/i, 'Harrow remains the command figure');
});

test('Elira’s Bitterglass custody geography remains historical and does not create a new settlement or entrance', () => {
  const elira = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'elira_field_names_captivity');
  const corpus = [...(elira?.facts || []), GARAMOV_SECOND_FOUNDING_AI_CONTEXT].join(' ');
  assert.match(corpus, /Bitterglass House of Custody/);
  assert.match(corpus, /walled-off upper stone gallery/);
  assert.match(corpus, /Bitterglass Mine/);
  assert.match(corpus, /copies of erased Compact clauses/);
  assert.match(corpus, /not a separate settlement, map pin/);
});
