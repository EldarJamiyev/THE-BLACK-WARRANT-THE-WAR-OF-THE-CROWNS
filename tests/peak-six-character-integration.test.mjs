import test from 'node:test';
import assert from 'node:assert/strict';
import { CANON_CHARACTERS, CANON_SETTLEMENTS, POLITIES, SEVEN_ELECTORS } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, getFullCharacterProfile, getCharacterRegistrySummary } from '../game/npc-dossiers.js';
import { getCharacterKinLinks, getCharacterPoliticalProfile } from '../game/political-registry.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';

const PEAK_SIX = [
  'ilyan_serat',
  'haldor_skarn',
  'rhela_taryn',
  'berric_kest',
  'tavren_sarven',
  'edran_sarven'
];

test('Peak Six are unique additions to canon, cognitive, literary and journey registries', () => {
  const ids = CANON_CHARACTERS.map(character => character.id);
  assert.equal(ids.length, 94);
  assert.equal(new Set(ids).size, 94);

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
    assert.ok(journey.foundationDocument.endsWith('peak-six/README.md'));
    assert.ok(journey.storyCycleDocument.endsWith('interlocking-story-architecture.md'));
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

  assert.equal(ALL_COGNITIVE_NPCS.length, 106);
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 107);
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 107);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 107);
  assert.equal(getCharacterRegistrySummary().canonicalCount, 94);
  assert.equal(getCharacterRegistrySummary().regionalLeaderCount, 12);
  assert.equal(getCharacterRegistrySummary().autonomousAgentCount, 0);
});

test('Peak Six use existing settlements and polities without changing the imperial structure', () => {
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
    const settlement = CANON_SETTLEMENTS.find(place => place.id === locationId);
    assert.ok(settlement, `existing settlement missing: ${locationId}`);
    assert.ok(settlement.presentCharacters.includes(id), `${id} not listed at ${locationId}`);
  }

  assert.equal(POLITIES.length, 13);
  assert.equal(SEVEN_ELECTORS.length, 7);
  assert.equal(SEVEN_ELECTORS.filter(elector => PEAK_SIX.includes(elector.id) || PEAK_SIX.includes(elector.characterId)).length, 0);
});

test('House Sarven, Skarn harbour and Grey Pennon are registered with bounded authority', () => {
  const edranLinks = getCharacterKinLinks('edran_sarven');
  const tavrenLinks = getCharacterKinLinks('tavren_sarven');
  assert.ok(edranLinks.some(link => link.relation === 'Sibling' && link.targetId === 'tavren_sarven'));
  assert.ok(tavrenLinks.some(link => link.relation === 'Sibling' && link.targetId === 'edran_sarven'));

  assert.equal(getCharacterPoliticalProfile('edran_sarven').house.id, 'house_sarven');
  assert.equal(getCharacterPoliticalProfile('tavren_sarven').house.id, 'house_sarven');
  assert.equal(getCharacterPoliticalProfile('haldor_skarn').house.id, 'clan_skarn_harbour');
  assert.equal(getCharacterPoliticalProfile('berric_kest').house.id, 'grey_pennon_company');
  assert.equal(getCharacterPoliticalProfile('ilyan_serat').house, null);
  assert.equal(getCharacterPoliticalProfile('rhela_taryn').house, null);

  const sarven = getCharacterPoliticalProfile('edran_sarven').house;
  assert.equal(sarven.polityId, 'steppe');
  assert.deepEqual(sarven.members, ['edran_sarven', 'tavren_sarven']);
  assert.equal(sarven.heirId, null);
  assert.equal(getCharacterPoliticalProfile('haldor_skarn').house.polityId, 'skeld');
  assert.equal(getCharacterPoliticalProfile('berric_kest').house.polityId, 'marcher');
});

test('Peak Six receive individual cognitive archetypes, voices and daily schedules', () => {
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
    const profile = getFullCharacterProfile(character);
    assert.equal(profile.cognitiveIdentity.archetype, expectedArchetypes[id]);
    assert.equal(profile.dailySchedule.length, 4);
    assert.deepEqual(profile.dailySchedule.map(block => block.timeBlock), ['dawn', 'midday', 'dusk', 'night']);
    assert.ok(profile.voice.length > 30);
    assert.ok(profile.literaryProfile);
    assert.equal(profile.homeLocationId, character.locationId);
  }
});

test('Peak Six leave Toğrul and House Garamov kinship untouched', () => {
  const garamovHouse = getCharacterPoliticalProfile('togrul_garamov').house;
  assert.ok(!garamovHouse.members.includes('edran_sarven'));
  assert.ok(!garamovHouse.members.includes('tavren_sarven'));
  assert.ok(!getCharacterKinLinks('togrul_garamov').some(link => PEAK_SIX.includes(link.targetId)));
});
