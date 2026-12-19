import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { GameSimulation } from '../game/engine-core.js';
import { CANON_CHARACTERS, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, getFullCharacterProfile } from '../game/npc-dossiers.js';
import { AUTONOMOUS_AGENT_PROFILES, INITIAL_DIRECTED_EDGES } from '../game/living-realm.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';
import { getSiegeEngineeringSupport, autoResolveFieldBattle } from '../game/territorial-war-engine.js';
import { queryCommandPalette } from '../game/ui/command-palette.js';
import { POLITICAL_ARCHIVE_CARDS } from '../game/political-registry.js';

const NEW_CHARACTERS = Object.freeze([
  { id: 'tavian_rusk', name: 'Tavian Rusk', role: 'banner_sergeant_major', portrait: 'assets/art/characters/TAVIAN RUSK — “THE IRON THREAD”.jpg', secondarySpecialism: 'independent_siege_engineering_adviser', arc: 'tavian_rusk_counter_siege' },
  { id: 'arven_talm', name: 'Arven Talm', role: 'lay_preacher', portrait: 'assets/art/characters/ARVEN TALM — “THE HEARTH VOICE”.jpg', arc: 'arven_talm_hearth_voice' },
  { id: 'kerran_vale', name: 'Kerran Vale', role: 'crown_custody_examiner', portrait: 'assets/art/characters/KERRAN VALE — “THE IRON WRIT”.jpg', arc: 'kerran_vale_custody_record' }
]);

test('the siege-engineering specialist and two independent archetypes remain canonical, profiled, scheduled and discoverable', () => {
  assert.equal(CANON_CHARACTERS.length, 126);
  assert.equal(ALL_COGNITIVE_NPCS.length, 138);
  assert.equal(new Set(ALL_COGNITIVE_NPCS.map(character => character.id)).size, 138);
  assert.equal(AUTONOMOUS_AGENT_PROFILES.length, 65);
  assert.equal(new Set(AUTONOMOUS_AGENT_PROFILES.map(profile => profile.id)).size, 46);

  for (const expected of NEW_CHARACTERS) {
    const character = CANON_CHARACTERS.find(item => item.id === expected.id);
    assert.ok(character, 'missing canonical character ' + expected.id);
    assert.equal(character.name, expected.name);
    assert.equal(character.role, expected.role);
    if (expected.secondarySpecialism) assert.equal(character.secondarySpecialism, expected.secondarySpecialism);
    assert.equal(character.art, expected.portrait);
    assert.equal(resolveCharacterIllustratedArt(character), expected.portrait);
    assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes(expected.id));
    assert.ok(EXPANDED_CHARACTER_JOURNEY_IDS.includes(expected.id));

    const literary = getCharacterLiteraryProfile(expected.id);
    const journey = getExpandedCharacterJourney(expected.id);
    const dossier = getFullCharacterProfile(character);
    assert.equal(literary.characterId, expected.id);
    assert.ok(journey.supplementalHistoryDocuments.includes('manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md'));
    assert.ok(literary.centralTensions.length >= 2);
    assert.ok(literary.relationshipLenses.length >= 2);
    assert.ok(literary.arcStages.length >= 4);
    assert.ok(dossier.voice);
    assert.equal(dossier.id, expected.id);
    assert.equal(dossier.dailySchedule.length, 4);
  }

  const expectedEdges = [
    ['tavian_rusk', 'renna_vale'],
    ['tavian_rusk', 'hadrik_stonehand'],
    ['arven_talm', 'sister_celeste_morn'],
    ['arven_talm', 'arch_prelate_solon'],
    ['arven_talm', 'veyra_sorn'],
    ['kerran_vale', 'edwyn_marr'],
    ['kerran_vale', 'maeron_dusk'],
    ['kerran_vale', 'mirena_vaust'],
    ['kerran_vale', 'savin_merrow']
  ];
  for (const [fromId, toId] of expectedEdges) {
    assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === fromId && edge.toId === toId), `missing directed relationship ${fromId} -> ${toId}`);
    assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === toId && edge.toId === fromId), `missing reciprocal relationship ${toId} -> ${fromId}`);
  }
});

test('Tavian, Arven, Kerran and Elenora have three-stage player-contingent authored journeys', () => {
  const ids = [
    'tavian_rusk_counter_siege',
    'arven_talm_hearth_voice',
    'kerran_vale_custody_record',
    'elenora_valemont_maternal_power'
  ];
  for (const id of ids) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing story arc ' + id);
    assert.equal(chain.stages.length, 3);
    const stages = chain.stages.map(eventId => AUTHORED_EVENT_EXPANSION.find(event => event.id === eventId));
    assert.ok(stages.every(Boolean));
    assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
    for (const event of stages) {
      assert.ok(event.minDay >= 29);
      assert.equal(event.choices.length, 3);
      assert.ok(event.choices.every(choice => choice.effects.personalConsequence));
      assert.ok(event.choices.every(choice => choice.effects.chronicle));
    }
  }
});

test('Tavian assignment is explicit, paid, siege-bound and ready only on the next campaign day', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  const absent = sim.enqueueCommand({
    type: 'ASSIGN_SIEGE_ENGINEER',
    settlementId: 'blackfen',
    engineerId: 'tavian_rusk',
    side: 'attacker'
  });
  assert.equal(absent.ok, false, 'engineer assignment must reject a missing active siege');

  const wrongEngineer = sim.enqueueCommand({
    type: 'ASSIGN_SIEGE_ENGINEER',
    settlementId: 'blackfen',
    engineerId: 'hadrik_stonehand',
    side: 'attacker'
  });
  assert.equal(wrongEngineer.ok, false, 'only the registered engineer can use this assignment');
  assert.match(queryCommandPalette(sim, '>assign tavian').map(item => item.label).join(' '), /Tavian Rusk/i);

  const war = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: ['blackfen']
  });
  assert.equal(war.ok, true);
  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.state.logistics.playerParty.currentNodeId = 'blackfen';
  const siege = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  assert.equal(siege.ok, true);
  assert.equal(getSiegeEngineeringSupport(sim.state, 'blackfen', 1).applied, false, 'no specialist bonus is automatic');
  const enemySideAssignment = sim.enqueueCommand({ type: 'ASSIGN_SIEGE_ENGINEER', settlementId: 'blackfen', engineerId: 'tavian_rusk', side: 'defender' });
  assert.equal(enemySideAssignment.ok, false, 'player-funded engineering cannot assist the opposing side');

  const treasuryBefore = sim.state.economy.treasurySM;
  const assignment = sim.enqueueCommand({
    type: 'ASSIGN_SIEGE_ENGINEER',
    settlementId: 'blackfen',
    engineerId: 'tavian_rusk',
    side: 'attacker'
  });
  assert.equal(assignment.ok, true);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore - 240);
  const activeSiege = sim.state.logistics.activeSieges.blackfen;
  assert.equal(activeSiege.engineerId, 'tavian_rusk');
  assert.equal(activeSiege.engineeringSide, 'attacker');
  assert.equal(activeSiege.engineerReadyDay, activeSiege.engineerAssignedDay + 1);
  assert.equal(getSiegeEngineeringSupport(sim.state, 'blackfen', activeSiege.engineerAssignedDay).applied, false);

  // The specialist is ready after the assigned campaign day; no new troops are created.
  sim.state.meta.totalDaysElapsed = activeSiege.engineerReadyDay - 1;
  const support = getSiegeEngineeringSupport(sim.state, 'blackfen');
  assert.equal(support.applied, true);
  assert.equal(support.engineerId, 'tavian_rusk');
  assert.equal(support.side, 'attacker');
  assert.equal(support.bonusPct, 6);

  const battle = autoResolveFieldBattle(sim.state, {
    settlementId: 'blackfen',
    attackerPolityId: 'garamov_domain',
    defenderPolityId: 'valedorn',
    attackerStrength: 500,
    defenderStrength: 500,
    terrain: 'fortress',
    mode: 'tavian_four_load_test'
  });
  assert.equal(battle.ok, true);
  assert.equal(battle.battle.siegeEngineerId, 'tavian_rusk');
  assert.equal(battle.battle.siegeEngineerSide, 'attacker');
  assert.equal(battle.battle.siegeEngineeringBonusPct, 6);
  assert.equal(battle.battle.attackerStrength, 500, 'engineering must not inflate displayed troop strength');
  assert.equal(battle.battle.defenderStrength, 500);
});

test('Elenora deepening preserves her hereditary boundary and Edric relationship', () => {
  const elenora = getCharacterLiteraryProfile('elenora_valemont');
  assert.ok(elenora.centralTensions.some(line => /gatekeeping instinct|restriction protection|loss of control/i.test(line)));
  assert.ok(elenora.canonBoundaries.some(line => /never betray.*Edric|hereditary claim/i.test(line)));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'elenora_valemont' && edge.toId === 'edric_aldricson' && edge.bondType === 'mother_and_heir'));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'edric_aldricson' && edge.toId === 'elenora_valemont' && edge.bondType === 'mother_and_heir'));
});


test('Kerran Vale private-copy fact is absent from public archive and Story Cards until his later disclosure arc', () => {
  const archive = POLITICAL_ARCHIVE_CARDS.find(card => card.id === 'independent_kerran_vale');
  assert.ok(archive);
  const publicCards = JSON.parse(readFileSync(new URL('../adventure-USN2mtkSgpdm-story-cards-548.json', import.meta.url), 'utf8'))
    .filter(card => String(card.title || '').startsWith('Kerran Vale —'));
  assert.equal(publicCards.length, 2);
  const publicText = [archive.entry, archive.summary, ...publicCards.map(card => card.description)].join(' ');
  assert.doesNotMatch(publicText, /private working copy|unregistered copy/i);
  const chain = AUTHORED_STORY_ARCS.find(item => item.id === 'kerran_vale_custody_record');
  const finalStage = AUTHORED_EVENT_EXPANSION.find(event => event.id === chain.stages[2]);
  assert.match(finalStage.title + ' ' + finalStage.description, /unentered mark|private copy/i);
});
