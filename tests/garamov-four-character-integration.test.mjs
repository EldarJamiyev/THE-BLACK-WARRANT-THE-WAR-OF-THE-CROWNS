import test from 'node:test';
import assert from 'node:assert/strict';
import { CANON_CHARACTERS, CANON_SETTLEMENTS } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, buildIndividualCharacterSchedule, getFullCharacterProfile } from '../game/npc-dossiers.js';
import { AUTONOMOUS_AGENT_PROFILES, INITIAL_DIRECTED_EDGES } from '../game/living-realm.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';
import { DYNASTIES_AND_HOUSES } from '../game/political-registry.js';

const ids = ['aveline_dorr', 'halric_sorne', 'dorrik_vask', 'tavian_rusk'];

test('four approved Garamov characters are canonical, cognitive, scheduled and geographically present', () => {
  for (const id of ids) {
    const character = CANON_CHARACTERS.find(entry => entry.id === id);
    assert.ok(character, 'missing canonical character ' + id);
    assert.ok(ALL_COGNITIVE_NPCS.some(entry => entry.id === id), 'missing cognitive registration ' + id);
    assert.ok(AUTONOMOUS_AGENT_PROFILES.some(entry => entry.id === id), 'missing autonomous agent ' + id);
    const location = CANON_SETTLEMENTS.find(entry => entry.id === character.locationId);
    assert.ok(location, 'missing character location ' + character.locationId);
    assert.ok(location.presentCharacters.includes(id), 'character ' + id + ' is absent from ' + location.id);
    assert.equal(buildIndividualCharacterSchedule(character).length, 4, 'expected four daily blocks for ' + id);
    assert.ok(getFullCharacterProfile(character), 'missing dossier profile ' + id);
  }
});

test('Tavian is a senior noncommissioned specialist without a new command billet or troop addition', () => {
  const tavian = CANON_CHARACTERS.find(entry => entry.id === 'tavian_rusk');
  assert.equal(tavian.role, 'banner_sergeant_major');
  assert.match(tavian.title, /Sergeant-Major of the Black Banner/);
  assert.equal(tavian.ageAtCampaignStart, 33);
  assert.match(tavian.specialistDoctrine.name, /Returning Line/);
  assert.match(tavian.officeBoundaries, /Cedric remains operational second-in-command/);
  assert.match(tavian.officeBoundaries, /existing 1,000-person Black Banner/);
  assert.match(tavian.specialistDoctrine.limits, /does not create additional troops/);
  assert.match(tavian.siegeEngineeringSpecialism.title, /Four-load/);
  assert.equal(tavian.siegeEngineeringSpecialism.method.length, 4);
  assert.match(tavian.siegeEngineeringSpecialism.gameplayBoundary, /explicit paid assignment/);
  assert.match(tavian.siegeEngineeringSpecialism.gameplayBoundary, /does not initiate a siege/);
  const banner = DYNASTIES_AND_HOUSES.find(entry => entry.id === 'black_banner_brotherhood');
  assert.ok(banner.members.includes('tavian_rusk'));
  assert.match(banner.militaryStrength, /1,000 sworn veterans/);
});

test('four character arcs are wired into the authored event engine with three stages each', () => {
  const expected = new Set([
    'seven_hearths_petition_charter',
    'garamov_high_court_independence',
    'ironvein_safe_production_compact',
    'rusk_returning_line'
  ]);
  const arcs = AUTHORED_STORY_ARCS.filter(arc => expected.has(arc.id));
  assert.equal(arcs.length, 4);
  for (const arc of arcs) {
    assert.equal(arc.stages.length, 3, arc.id + ' must have three stages');
    const events = AUTHORED_EVENT_EXPANSION.filter(event => arc.stages.includes(event.id));
    assert.equal(events.length, 3, arc.id + ' must have three authored events');
    assert.deepEqual(events.map(event => event.stage).sort(), [1, 2, 3]);
  }
});

test('initial directed relationships preserve independent mandates and Banner command boundaries', () => {
  const edges = new Set(INITIAL_DIRECTED_EDGES.map(edge => edge.fromId + '->' + edge.toId));
  for (const id of ids) {
    assert.ok(edges.has(id + '->eldar_garamov'), 'missing ' + id + ' -> Eldar relationship');
    assert.ok(edges.has('eldar_garamov->' + id), 'missing Eldar -> ' + id + ' relationship');
  }
  assert.ok(edges.has('tavian_rusk->cedric_ravenshield'));
  assert.ok(edges.has('cedric_ravenshield->tavian_rusk'));
  assert.ok(edges.has('tavian_rusk->aldwin_crowe'));
  assert.ok(edges.has('aldwin_crowe->tavian_rusk'));
});
