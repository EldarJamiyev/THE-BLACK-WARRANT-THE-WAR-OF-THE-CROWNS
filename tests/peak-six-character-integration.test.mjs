import test from 'node:test';
import assert from 'node:assert/strict';
import { CANON_CHARACTERS, POLITIES } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, getFullCharacterProfile } from '../game/npc-dossiers.js';
import { DYNASTIES_AND_HOUSES, CHARACTER_LINEAGE_MAP } from '../game/political-registry.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';
import { readFileSync } from 'node:fs';

const PEAK_SIX = [
  'ilyan_serat',
  'haldor_skarn',
  'rhela_taryn',
  'berric_kest',
  'tavren_sarven',
  'edran_sarven'
];

test('Peak Six are unique additions to canonical, cognitive, literary and journey registries', () => {
  const ids = CANON_CHARACTERS.map(character => character.id);
  assert.equal(ids.length, 127);
  assert.equal(new Set(ids).size, 127);

  for (const id of PEAK_SIX) {
    assert.ok(ids.includes(id), `canonical character missing: ${id}`);
    assert.ok(ALL_COGNITIVE_NPCS.some(character => character.id === id), `cognitive character missing: ${id}`);
    assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes(id), `literary profile missing: ${id}`);
    assert.ok(EXPANDED_CHARACTER_JOURNEY_IDS.includes(id), `journey missing: ${id}`);

    const profile = getCharacterLiteraryProfile(id);
    const journey = getExpandedCharacterJourney(id);
    assert.ok(profile);
    assert.ok(journey);
    assert.ok(journey.document.endsWith('character-bibles-and-journeys.md'));
    assert.ok(profile.establishedAnchors.length >= 2);
    assert.ok(profile.centralTensions.length >= 2);
    assert.ok(profile.independentAims.length >= 1);
    assert.ok(profile.dramaticQuestions.length >= 2);
    assert.ok(profile.privateVoiceLines.length >= 1);
    assert.ok(profile.dialogueRules.length >= 1);
    assert.ok(profile.canonBoundaries.length >= 1);
    assert.ok(profile.relationshipLenses.length >= 2);
    assert.ok(profile.arcStages.length >= 4);
    assert.ok(profile.sceneSeeds.length >= 3);
  }

  assert.equal(ALL_COGNITIVE_NPCS.length, 139);
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 141);
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 141);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 141);
});

test('Peak Six occupy existing polities and do not expand the polity count', () => {
  const characters = new Map(CANON_CHARACTERS.map(character => [character.id, character]));
  const expected = {
    ilyan_serat: ['veyrmark', 'silvercross'],
    haldor_skarn: ['skeld', 'seawolf_cove'],
    rhela_taryn: ['ordel', 'troutmarket'],
    berric_kest: ['marcher', 'thornwall_keep'],
    tavren_sarven: ['steppe', 'ordu_tengir'],
    edran_sarven: ['steppe', 'ordu_tengir']
  };

  for (const [id, [polityId, locationId]] of Object.entries(expected)) {
    assert.equal(characters.get(id).polityId, polityId);
    assert.equal(characters.get(id).locationId, locationId);
    assert.ok(POLITIES.some(polity => polity.id === polityId));
  }

  assert.equal(POLITIES.length, 13);
});

test('House Sarven, Skarn harbour and Grey Pennon have bounded political records', () => {
  const sarven = DYNASTIES_AND_HOUSES.find(house => house.id === 'house_sarven');
  const skarn = DYNASTIES_AND_HOUSES.find(house => house.id === 'clan_skarn_harbour');
  const greyPennon = DYNASTIES_AND_HOUSES.find(house => house.id === 'grey_pennon_company');

  assert.ok(sarven);
  assert.ok(skarn);
  assert.ok(greyPennon);
  assert.equal(sarven.polityId, 'steppe');
  assert.deepEqual(sarven.members, ['edran_sarven', 'tavren_sarven']);
  assert.equal(sarven.heirId, null);
  assert.equal(skarn.polityId, 'skeld');
  assert.equal(skarn.seatId, 'seawolf_cove');
  assert.equal(greyPennon.polityId, 'marcher');
  assert.equal(greyPennon.seatId, 'thornwall_keep');
  assert.match(greyPennon.militaryStrength, /No fixed standing strength/);

  assert.deepEqual(CHARACTER_LINEAGE_MAP.edran_sarven.siblings, ['tavren_sarven']);
  assert.deepEqual(CHARACTER_LINEAGE_MAP.tavren_sarven.siblings, ['edran_sarven']);
  assert.equal(CHARACTER_LINEAGE_MAP.ilyan_serat.houseId, null);
  assert.equal(CHARACTER_LINEAGE_MAP.rhela_taryn.houseId, null);
});

test('Peak Six receive their distinct cognitive archetypes, voices and daily schedules', () => {
  const expectedArchetypes = {
    ilyan_serat: 'scholar',
    haldor_skarn: 'sovereign',
    rhela_taryn: 'community',
    berric_kest: 'mercenary',
    tavren_sarven: 'diplomat',
    edran_sarven: 'martial'
  };

  for (const id of PEAK_SIX) {
    const character = ALL_COGNITIVE_NPCS.find(entry => entry.id === id);
    assert.ok(character);
    const profile = getFullCharacterProfile(character);
    assert.equal(profile.cognitiveIdentity.archetype, expectedArchetypes[id]);
    assert.equal(profile.dailySchedule.length, 4);
    assert.deepEqual(profile.dailySchedule.map(block => block.timeBlock), ['dawn', 'midday', 'dusk', 'night']);
    assert.ok(profile.voice.length > 30);
    assert.ok(profile.literaryProfile);
    assert.equal(profile.homeLocationId, character.locationId);
  }
});

test('Peak Six do not become House Garamov kin or alter Toğrul lineage', () => {
  assert.ok(!DYNASTIES_AND_HOUSES.find(house => house.id === 'house_garamov').members.includes('edran_sarven'));
  assert.ok(!DYNASTIES_AND_HOUSES.find(house => house.id === 'house_garamov').members.includes('tavren_sarven'));
  assert.ok(!CHARACTER_LINEAGE_MAP.togrul_garamov.siblings.includes('edran_sarven'));
  assert.ok(!CHARACTER_LINEAGE_MAP.togrul_garamov.siblings.includes('tavren_sarven'));
});

test('Peak Six supplementary life scenes route to all six dossiers without becoming full biographies', () => {
  const path = 'manuscript/character-development/expanded-journeys/40-the-lives-between-oaths.md';
  const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const headings = [
    'Ilyan Serat — The Table With Two Copies',
    'Jarl Haldor Skarn — The Morning He Kept for Himself',
    'Rhela Taryn — The Petition She Returned',
    'Berric Kest — The Meal Before the Muster',
    'Tavren Sarven — A Key for the Store Room',
    'Edran Sarven — The Name on the Ledger'
  ];
  for (let i=0;i<PEAK_SIX.length;i++) {
    const journey = getExpandedCharacterJourney(PEAK_SIX[i]);
    assert.ok(journey.supplementalHistoryDocuments.includes(path));
    assert.ok(journey.supplementalStoryCycleDocuments.includes(path));
    assert.ok(source.includes('**Character ID:** `' + PEAK_SIX[i] + '`'));
    assert.ok(source.includes(headings[i]));
  }
  assert.match(source, /not six completed 10,001-word viewpoint manuscripts/i);
});

test('Peak Six has six distinct three-stage campaign journeys in the live authored deck', () => {
  const expected = [
    'peak_six_ilyan_two_ledger_record',
    'peak_six_haldor_bounded_delegation',
    'peak_six_rhela_household_mandate',
    'peak_six_berric_contract_return',
    'peak_six_tavren_household_credit',
    'peak_six_edran_fosterage_and_mandate'
  ];
  for (const id of expected) {
    const chain = AUTHORED_STORY_ARCS.find(arc => arc.id === id);
    assert.ok(chain, 'missing Peak Six chain: ' + id);
    assert.equal(chain.stages.length, 3);
    const stages = chain.stages.map(eventId => AUTHORED_EVENT_EXPANSION.find(event => event.id === eventId));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
  }
  assert.equal(expected.reduce((sum,id) => sum + AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === id).length, 0), 18);
});
