import test from 'node:test';
import assert from 'node:assert/strict';
import { ALDRIC_III_CANON } from '../game/aldric-iii-canon.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';

test('Aldric III has a thirty-year relative-age reign', () => {
  assert.equal(ALDRIC_III_CANON.chronology.ageAtAccession, 25);
  assert.equal(ALDRIC_III_CANON.chronology.ageAtDeath, 55);
  assert.equal(ALDRIC_III_CANON.reign.durationYears, 30);
  assert.equal(ALDRIC_III_CANON.reign.recognitionThreshold, 4);
  assert.equal(ALDRIC_III_CANON.reign.electorCount, 7);
  assert.equal(ALDRIC_III_CANON.chronology.calendarBirthDate, null);
  assert.equal(ALDRIC_III_CANON.chronology.calendarDeathDate, null);
});

test('Aldric reign phases cover regnal years 1–30 with consistent age boundaries', () => {
  const phases = ALDRIC_III_CANON.reign.phases;
  assert.equal(phases.length, 5);
  assert.equal(phases[0].ageStart, 25);
  assert.equal(phases[0].regnalYearStart, 1);
  assert.equal(phases.at(-1).ageEnd, 55);
  assert.equal(phases.at(-1).regnalYearEnd, 30);
  for (let i = 1; i < phases.length; i++) {
    assert.equal(phases[i].ageStart, phases[i - 1].ageEnd);
    assert.equal(phases[i].regnalYearStart, phases[i - 1].regnalYearEnd + 1);
  }
});

test('Aldric is attached to the canonical historical character record', () => {
  const record = CANON_CHARACTERS.find(character => character.id === 'aldric_iii');
  assert.ok(record);
  assert.equal(record.deceased, true);
  assert.equal(record.biography, ALDRIC_III_CANON.biography);
  assert.equal(record.reignRecord, ALDRIC_III_CANON.reign);
  assert.equal(record.historicalRelationships, ALDRIC_III_CANON.relationships);
  assert.equal(record.legacyThreads, ALDRIC_III_CANON.documentaryMysteries);
});

test('Aldric–Eldar distance and sealed-letter boundaries remain explicit', () => {
  const relation = ALDRIC_III_CANON.relationships.find(item => item.id === 'eldar_garamov');
  const letter = ALDRIC_III_CANON.documentaryMysteries.find(item => item.id === 'crimson_letter');
  assert.match(relation.dynamic, /No personal meeting/i);
  assert.equal(letter.status, 'sealed_unrevealed');
  assert.match(letter.boundary, /undisclosed contents/i);
  assert.equal(ALDRIC_III_CANON.campaignIntegration.historicalMemoryOnly, true);
  assert.equal(ALDRIC_III_CANON.campaignIntegration.activeCampaignNpc, false);
});

test('death, succession and Seven Seals mysteries remain unresolved at the opening', () => {
  assert.match(ALDRIC_III_CANON.chronology.openingBoundary, /has not received physical confirmation/i);
  for (const id of ['private_caller', 'seven_seals', 'missing_papers']) {
    assert.equal(ALDRIC_III_CANON.documentaryMysteries.find(item => item.id === id).status, 'unresolved');
  }
});


test('Aldric history and nested registries are immutable canonical data', () => {
  assert.ok(Object.isFrozen(ALDRIC_III_CANON));
  assert.ok(Object.isFrozen(ALDRIC_III_CANON.reign));
  assert.ok(Object.isFrozen(ALDRIC_III_CANON.reign.phases));
  assert.ok(Object.isFrozen(ALDRIC_III_CANON.relationships));
  assert.ok(Object.isFrozen(ALDRIC_III_CANON.documentaryMysteries));
});
