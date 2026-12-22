import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HALVAR_GARAMOV_CANON,
  HALVAR_GARAMOV_CHARACTER
} from '../game/halvar-garamov-canon.js';
import { CANON_CHARACTERS, CANON_SETTLEMENTS } from '../game/canon-data.js';
import { CHARACTER_LINEAGE_MAP, DYNASTIES_AND_HOUSES } from '../game/political-registry.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import { createInitialAutonomousParties } from '../game/ai-director.js';
import { AUTONOMOUS_AGENT_PROFILES, INITIAL_DIRECTED_EDGES } from '../game/living-realm.js';

test('Halvar is a registered external Garamov family character without Domain residence', () => {
  assert.equal(HALVAR_GARAMOV_CHARACTER.id, 'halvar_garamov');
  assert.equal(HALVAR_GARAMOV_CHARACTER.ageAtCampaignStart, 54);
  assert.equal(HALVAR_GARAMOV_CHARACTER.polityId, 'garam');
  assert.equal(HALVAR_GARAMOV_CHARACTER.locationId, 'frostgate_outer_hall');
  assert.equal(HALVAR_GARAMOV_CHARACTER.role, 'independent_outlaw_leader');
  assert.ok(CANON_CHARACTERS.some(character => character.id === 'halvar_garamov'));
  assert.ok(CANON_SETTLEMENTS.some(location => location.id === 'frostgate_outer_hall'));
  assert.equal(CANON_SETTLEMENTS.some(location => location.id === 'halvar_garamov'), false);
});

test('Halvar genealogy is explicit and excludes succession or Domain command', () => {
  const lineage = CHARACTER_LINEAGE_MAP.halvar_garamov;
  assert.deepEqual(lineage.parents, ['vane_garamov']);
  assert.deepEqual(lineage.siblings, ['roderan_garamov']);
  assert.equal(lineage.successionEligible, false);
  assert.equal(lineage.domainOffice, false);
  const house = DYNASTIES_AND_HOUSES.find(item => item.id === 'house_garamov');
  assert.ok(house.members.includes('halvar_garamov'));
  assert.ok(house.successionExclusions.includes('halvar_garamov'));
});

test('the family tree displays Halvar as an external paternal kinsman with no claim', () => {
  const model = buildFamilyTreeModel({ dynasty: {}, politics: {}, morality: {} });
  const node = model.genealogies?.garamov?.nodes?.find(item => item.id === 'halvar_garamov')
    || model.garamov?.nodes?.find(item => item.id === 'halvar_garamov');
  assert.ok(node, 'Halvar family-tree node must be present');
  assert.equal(node.successionRank, 'No Succession Claim');
  assert.equal(node.polityId, 'garam');
});

test('the Unpardoned is one independent fifteen-member party on existing exterior nodes', () => {
  const graph = {
    getNode(id) { return { id, x: 0, y: 0, isDomainInterior: false }; },
    findPath(from, to, options) {
      assert.equal(options.hasDomainPermit, false);
      assert.notEqual(options.polityId, 'garamov_domain');
      return { path: [from, to], totalKm: 220, effectiveCost: 220, estimatedHours: 160, violatesClosedFrontier: false };
    }
  };
  const parties = createInitialAutonomousParties(graph);
  const band = parties.find(party => party.id === 'unpardoned_outer_garam');
  assert.ok(band, 'The Unpardoned autonomous party must be created');
  assert.equal(band.strength, 15);
  assert.equal(band.commanderId, 'halvar_garamov');
  assert.equal(band.factionId, 'the_unpardoned');
  assert.equal(band.supplyModel, 'independent-forage');
  assert.equal(band.hasDomainPermit, false);
  assert.equal(band.forceViolation, false);
  assert.ok(band.loopTargets.every(id => ['frostgate_outer_hall', 'rimegard'].includes(id)));
});

test('Halvar receives an autonomous agent and directed family relationship', () => {
  assert.ok(AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === 'halvar_garamov'));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'halvar_garamov' && edge.toId === 'eldar_garamov'));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'eldar_garamov' && edge.toId === 'halvar_garamov'));
});

test('Halvar’s day-one state, confrontations and accounting preserve all campaign invariants', () => {
  assert.equal(HALVAR_GARAMOV_CANON.warband.dayOneStrength, 15);
  assert.equal(HALVAR_GARAMOV_CANON.warband.strengthIncludesCommander, true);
  assert.equal(HALVAR_GARAMOV_CANON.warband.confirmedDeaths, 9);
  assert.equal(HALVAR_GARAMOV_CANON.warband.replacementRecruitment, 9);
  assert.equal(HALVAR_GARAMOV_CANON.dayOneDisposition.sobriety.startsWith('Sober'), true);
  assert.equal(HALVAR_GARAMOV_CANON.confrontations.harrow.fear, 92);
  assert.equal(HALVAR_GARAMOV_CANON.confrontations.warden.identity, 'Remains unnamed.');
  assert.equal(HALVAR_GARAMOV_CANON.confrontations.rovan.fear, 30);
  assert.equal(HALVAR_GARAMOV_CANON.confrontations.rovan.injury.startsWith('No injury'), true);
  assert.equal(HALVAR_GARAMOV_CANON.guardrails.some(rule => rule.includes('1,000 Black Banner')), true);
});
