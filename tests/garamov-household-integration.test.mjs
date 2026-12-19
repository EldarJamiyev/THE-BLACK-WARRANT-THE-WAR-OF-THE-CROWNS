import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
import {
  HOUSEHOLD_OFFICE_ASSIGNMENTS,
  HOUSEHOLD_STAFFING_POLICY,
  createInitialHouseholdAdministrationState,
  ensureHouseholdAdministrationState,
  getHouseholdOfficeAssignments,
  getHouseholdOfficeById
} from '../game/household-office-registry.js';

test('House Garamov consolidates domestic occupations into existing named officers', () => {
  const mathias = getHouseholdOfficeById('seneschal');
  const garran = getHouseholdOfficeById('castellan');
  const tristan = getHouseholdOfficeById('stablemaster');
  const alistair = getHouseholdOfficeById('chancellor');
  const malcolm = getHouseholdOfficeById('house_marshal');

  assert.equal(mathias.holderId, null);
  assert.equal(mathias.holderCardTitle, 'Lord Mathias Wrenford — The Steady Hand');
  assert.match(mathias.additionalDuties.join(' '), /cellar and pantry staff/);
  assert.match(mathias.additionalDuties.join(' '), /chamberlain work/);
  assert.equal(garran.holderId, 'garran_holt');
  assert.match(garran.additionalDuties.join(' '), /masons, carpenters/);
  assert.equal(tristan.holderId, null);
  assert.equal(tristan.holderCardTitle, 'Ser Tristan Valehart — Keeper of the Stables');
  assert.match(tristan.additionalDuties.join(' '), /farriers/);
  assert.equal(alistair.holderId, null);
  assert.equal(alistair.holderCardTitle, 'Lord Alistair Penrose — Keeper of the Seal');
  assert.equal(malcolm.holderId, null);
  assert.equal(malcolm.holderCardTitle, 'Ser Malcolm Greymark — The House Marshal');

  assert.equal(HOUSEHOLD_STAFFING_POLICY.namedCharacterCreation, 'prohibited_for_ordinary_household_occupations');
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('cellarers_and_pantry_workers'));
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('masons_carpenters_roofers_and_general_repair_crews'));
  assert.ok(HOUSEHOLD_STAFFING_POLICY.unnamedServiceGroups.includes('farriers_grooms_and_tack_repairers'));
  assert.equal(HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => office.holderId === 'new_household_character'), false);
});

test('sovereign family, regency and military command boundaries remain intact', () => {
  assert.equal(getHouseholdOfficeById('sovereign').holderId, 'eldar_garamov');
  assert.equal(getHouseholdOfficeById('civil_regent').holderId, 'aliya_jamiyeva');
  assert.equal(getHouseholdOfficeById('dynastic_register').holderId, 'serella_garamov');

  const aliya = getHouseholdOfficeById('civil_regent');
  const serella = getHouseholdOfficeById('dynastic_register');
  const malcolm = getHouseholdOfficeById('house_marshal');
  assert.match(aliya.boundaries.join(' '), /does not transfer command of the Black Banner/);
  assert.match(serella.boundaries.join(' '), /established heir/);
  assert.match(malcolm.boundaries.join(' '), /Does not command the Black Banner/);

  const excludedIds = new Set([
    'mara_venn',
    'aldric_bell',
    'maren_coldwell',
    'mira_solen',
    'deren_kaust'
  ]);
  assert.equal(
    HOUSEHOLD_OFFICE_ASSIGNMENTS.some(office => office.holderId && excludedIds.has(office.holderId)),
    false,
    'officers belonging to Redmill, Frostgate Outer Hall, Avarra and Grey Pennon must not be reassigned to Blackthorne'
  );
});

test('household appointments are attached to dynasty state and migrate older saves safely', () => {
  const initial = createInitialHouseholdAdministrationState();
  assert.deepEqual(initial.appointments.seneschal, { source:'story_card', key:'Lord Mathias Wrenford — The Steady Hand' });
  assert.deepEqual(initial.appointments.civil_regent, { source:'runtime_character', key:'aliya_jamiyeva' });
  assert.equal(initial.appointments.forest_estates, null);

  const oldDynasty = { regencyWritActive: true, regency: { inEffect: true, regentId: 'aliya_jamiyeva' } };
  const migrated = ensureHouseholdAdministrationState(oldDynasty);
  assert.deepEqual(migrated.appointments.castellan, { source:'runtime_character', key:'garran_holt' });
  assert.deepEqual(oldDynasty.regency, { inEffect: true, regentId: 'aliya_jamiyeva' });
  migrated.reviewHistory.push({ day: 12, note: 'existing record' });
  assert.equal(ensureHouseholdAdministrationState(oldDynasty).reviewHistory.length, 1);
});

test('household appointment state survives the normal campaign save compactor', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const state = ensureHouseholdAdministrationState(sim.state.dynasty);
  state.reviewHistory.push({ day: 1, note: 'Household ledger opened' });

  const restored = expandSnapshotObject(compactSnapshotObject(sim.state));
  assert.deepEqual(
    ensureHouseholdAdministrationState(restored.dynasty),
    state
  );
});

test('Royal Court Council view displays named existing household officers and consolidated services', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'council' });
  assert.match(html, /garamov-household-organization/);
  assert.match(html, /Lord Mathias Wrenford/);
  assert.match(html, /Master Garran Holt/);
  assert.match(html, /Ser Tristan Valehart/);
  assert.match(html, /Lord Alistair Penrose/);
  assert.match(html, /Ser Malcolm Greymark/);
  assert.match(html, /farriers, grooms, forge assistants/);
  assert.match(html, /Aliya Jamiyeva retains independent identity/);
  assert.doesNotMatch(html, /New Household Character/);
});
