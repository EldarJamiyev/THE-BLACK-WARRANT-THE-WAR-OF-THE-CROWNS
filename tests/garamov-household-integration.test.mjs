import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { createInitialDynastyState } from '../game/dynasty-romance.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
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


test('Nella Reed, Tristan Valehart and Isolde Fenwick hold distinct, canon-registered household responsibilities', () => {
  const nella = getHouseholdOfficeById('senior_household_attendant');
  const tristan = getHouseholdOfficeById('stablemaster');
  const isolde = getHouseholdOfficeById('resident_physician');
  assert.equal(nella.holderId, 'nella_reed');
  assert.equal(nella.holderName, 'Mistress Nella Reed');
  assert.match(nella.scope, /daily household routines/i);
  assert.match(nella.boundaries.join(' '), /Garran retains overall household administration/i);
  assert.match(nella.boundaries.join(' '), /private chambers/i);
  assert.equal(tristan.holderId, 'tristan_valehart');
  assert.equal(isolde.holderId, 'isolde_fenwick');
  assert.equal(getHouseholdOfficeById('chief_steward').holderId, 'garran_holt');
  assert.equal(getHouseholdOfficeById('armorer').holderId, 'hadrik_stonehand');
  assert.equal(getHouseholdOfficeById('chief_physician').holderId, 'mistress_elowen');
  assert.match(getHouseholdOfficeById('chief_physician').boundaries.join(' '), /Mistress Isolde Fenwick/i);
  assert.deepEqual(HOUSEHOLD_SERVICE_GROUPS.find(group => group.id === 'stables_and_mounts').coordinatorIds, ['tristan_valehart', 'garran_holt', 'harlan_wycliffe']);
  assert.deepEqual(HOUSEHOLD_SERVICE_GROUPS.find(group => group.id === 'medical_service').coordinatorIds, ['isolde_fenwick', 'mistress_elowen']);
  assert.ok(HOUSEHOLD_SERVICE_GROUPS.find(group => group.id === 'domestic_retinue').coordinatorIds.includes('nella_reed'));
});

test('male personal-retainer remains an explicit unfilled gap with no surrogate holder', () => {
  const gap = HOUSEHOLD_STAFFING_POLICY.unfilledRoles.male_personal_retainer;
  assert.equal(gap.status, 'unfilled');
  assert.equal(gap.assignedHolderId, null);
  assert.equal(HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => office.id === 'male_personal_retainer'), false);
  assert.equal(HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => office.holderId === 'togrul_garamov' && /personal retainer/i.test(office.office)), false);
});

test('existing family, marriage, succession and military accounting remain unchanged', () => {
  const dynasty = createInitialDynastyState();
  assert.equal(dynasty.spouseId, 'aliya_jamiyeva');
  assert.equal(dynasty.successionOrder[1], 'Serella Garamov (Chairs 60-Day Regency Council)');
  assert.deepEqual(dynasty.completedWeddings, []);
  assert.deepEqual(dynasty.scheduledWeddings, []);
  assert.equal(Object.hasOwn(dynasty, 'children'), false);
  assert.equal(Object.hasOwn(dynasty, 'descendants'), false);
  assert.equal(HOUSEHOLD_STAFFING_POLICY.familyCanon.directChildrenAtCampaignOpening, 0);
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
  assert.match(html, /Mistress Nella Reed/);
  assert.match(html, /Ser Tristan Valehart/);
  assert.match(html, /Mistress Isolde Fenwick/);
  assert.match(html, /Mistress Ysabet Marlowe/);
  assert.match(html, /Toğrul Garamov/);
  assert.match(html, /Mistress Elowen/);
  assert.match(html, /Private and Domestic Retinue/);
  assert.match(html, /Inner Household Watch/);
  assert.match(html, /kitchen workers, cellarers, pantry staff/);
  assert.match(html, /no one-character-per-occupation rule/i);
  assert.match(html, /Male Personal Retainer/);
  assert.match(html, /Unfilled/);
  assert.match(html, /No assigned holder/);
  assert.doesNotMatch(html, /Mathias Wrenford|Malcolm Greymark|Alistair Penrose|Hugh Fenmere|Isolde Fenwick|Roland Ashcombe/);
});
