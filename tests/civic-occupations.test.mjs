import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIVIC_OCCUPATION_CATALOG,
  createInitialCivicOccupationState,
  ensureCivicOccupationState,
  getCivicOccupation,
  getCivicOccupationsAtSite,
  validateCivicOccupationState
} from '../game/civic-occupations.js';
import { createInitialEconomyState } from '../game/economy.js';
import { GameSimulation } from '../game/engine-core.js';

const byId = id => CIVIC_OCCUPATION_CATALOG.find(role => role.id === id);

test('the missing civilian occupations are registered against existing institutions and settlements', () => {
  for (const id of [
    'village_miller',
    'village_reeve',
    'estate_steward',
    'rural_sheriff',
    'weaponsmith',
    'carpenter_cartwright',
    'mason_master_builder',
    'fuller_dyer',
    'barber_surgeon',
    'independent_apothecary',
    'long_distance_merchant'
  ]) {
    assert.ok(byId(id), 'missing integrated occupation: ' + id);
  }

  assert.ok(getCivicOccupationsAtSite('Sablewick').some(role => role.id === 'weaver'));
  assert.ok(getCivicOccupationsAtSite('Sablewick').some(role => role.id === 'fuller_dyer'));
  assert.ok(getCivicOccupationsAtSite('Thornwell').some(role => role.id === 'village_miller'));
  assert.ok(getCivicOccupationsAtSite('Troutmarket').some(role => role.id === 'long_distance_merchant'));
  assert.equal(getCivicOccupation('independent_apothecary').title, 'Independent Apothecary');
  assert.deepEqual(getCivicOccupationsAtSite('unknown settlement'), []);
});

test('all established named offices keep their existing characters and authority boundaries', () => {
  const expected = {
    market_weights_clerk: 'mara_venn',
    charter_bailiff: 'aldric_bell',
    outer_hall_clerk: 'maren_coldwell',
    pass_chancellor: 'mira_solen',
    blacksmith_foundry_master: 'varek_ironlung',
    castellan: 'boren_kael',
    free_company_commander: 'berric_kest',
    free_company_muster_steward: 'deren_kaust',
    royal_physician: 'corvin_hale'
  };
  for (const [roleId, characterId] of Object.entries(expected)) {
    assert.ok(byId(roleId).existingCharacterIds.includes(characterId), roleId);
  }

  assert.ok(byId('long_distance_merchant').existingCharacterIds.includes('mina_pell'));
  assert.ok(byId('long_distance_merchant').existingCharacterIds.includes('verena_bargewell'));
  assert.ok(byId('long_distance_merchant').relatedCharacterIds.includes('rellan_quist'));
  assert.match(byId('long_distance_merchant').scope, /Rellan Quist remains an independent freight broker/);
  assert.match(byId('royal_physician').scope, /no automatic command over independent Domain apothecaries/);
  assert.match(byId('rural_sheriff').scope, /cannot override the Compact/);
});

test('civic occupation state does not add people, workers, headcounts or POP strata', () => {
  const economy = createInitialEconomyState();
  const originalPops = structuredClone(economy.pops);
  const state = economy.civicOccupations || ensureCivicOccupationState(economy);
  const validation = validateCivicOccupationState(state);

  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.equal(state.populationAccounting.totalResidents, 31600);
  assert.equal(state.populationAccounting.existingStrataCount, 10);
  assert.equal(state.populationAccounting.additionalResidents, 0);
  assert.equal(state.populationAccounting.additionalWorkers, 0);
  assert.equal(state.populationAccounting.headcountsEnumerated, false);
  assert.equal(economy.pops.length, 10);
  assert.equal(economy.pops.reduce((sum, pop) => sum + pop.count, 0), 31600);
  assert.deepEqual(economy.pops, originalPops);
  assert.ok(Object.values(state.roleAssignments).every(entry => entry.headcount === null));
});

test('legacy economy saves receive the civic register without altering population records', () => {
  const economy = createInitialEconomyState();
  const legacy = { treasurySM: economy.treasurySM, pops: structuredClone(economy.pops) };
  const state = ensureCivicOccupationState(legacy);

  assert.ok(state);
  assert.equal(validateCivicOccupationState(state).valid, true);
  assert.equal(legacy.pops.length, 10);
  assert.equal(legacy.pops.reduce((sum, pop) => sum + pop.count, 0), 31600);
});

test('the occupation register is persisted through the existing campaign save/load path', () => {
  const first = new GameSimulation({ seed: 20261220 });
  assert.ok(first.state.economy.civicOccupations);
  assert.equal(validateCivicOccupationState(first.state.economy.civicOccupations).valid, true);

  const snapshot = first.exportSnapshot();
  const second = new GameSimulation({ seed: 20261220 });
  assert.ok(second.loadFromSnapshot(snapshot));
  assert.deepEqual(
    second.state.economy.civicOccupations,
    first.state.economy.civicOccupations
  );

  // An older save without this optional field hydrates from the economy defaults.
  const legacySnapshot = JSON.parse(snapshot);
  delete legacySnapshot.economy.civicOccupations;
  const legacy = new GameSimulation({ seed: 20261220 });
  assert.ok(legacy.loadFromSnapshot(legacySnapshot));
  assert.ok(legacy.state.economy.civicOccupations);
  assert.equal(validateCivicOccupationState(legacy.state.economy.civicOccupations).valid, true);
});
