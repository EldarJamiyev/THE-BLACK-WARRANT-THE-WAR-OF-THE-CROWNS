import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';

test('Roderan and Elira have distinct historical profiles with binding canon boundaries', () => {
  const roderan = getCharacterLiteraryProfile('roderan_garamov');
  const elira = getCharacterLiteraryProfile('elira_garamov');
  assert.ok(roderan && elira);
  assert.match(roderan.narrativeFunction, /father/i);
  assert.match(roderan.establishedAnchors.join(' '), /common-born|common born/i);
  assert.match(roderan.establishedAnchors.join(' '), /Arveth II and Lord Marshal Bastian Harrow/i);
  assert.match(roderan.canonBoundaries.join(' '), /Never call him Duke/i);
  assert.match(elira.narrativeFunction, /mother/i);
  assert.match(elira.establishedAnchors.join(' '), /Field Names Ledger/i);
  assert.match(elira.establishedAnchors.join(' '), /twenty-seven/i);
  assert.match(elira.canonBoundaries.join(' '), /fragmentary and provenance-sensitive/i);
  assert.match(elira.canonBoundaries.join(' '), /Never call her Duchess/i);
  assert.equal(getExpandedCharacterJourney('roderan_garamov').characterId, 'roderan_garamov');
  assert.equal(getExpandedCharacterJourney('elira_garamov').characterId, 'elira_garamov');
});

test('family-tree historical entries expose service, family and evidence limits without adding succession claims', () => {
  const model = buildFamilyTreeModel(new GameSimulation({ seed: 20261224 }));
  const nodes = model.lineages.garamov.nodes;
  const roderan = nodes.find(node => node.id === 'roderan_garamov');
  const elira = nodes.find(node => node.id === 'elira_garamov');
  assert.ok(roderan && elira);
  assert.equal(roderan.successionRank, 'No Sovereign Office');
  assert.equal(elira.successionRank, 'No Sovereign Office');
  assert.equal(roderan.historicalOnly, true);
  assert.equal(elira.historicalOnly, true);
  assert.equal(roderan.parleyAvailable, false);
  assert.equal(elira.parleyAvailable, false);
  assert.match(roderan.claimFactors.map(item => item.value).join(' '), /unpaid veterans/);
  assert.match(roderan.claimFactors.map(item => item.value).join(' '), /Halvar/);
  assert.match(elira.claimFactors.map(item => item.value).join(' '), /provenance review/);
  assert.match(elira.notes, /fragmentary/i);
});

test('The Names at the Hearth is a three-stage branch-gated playable legacy arc', () => {
  const chain = AUTHORED_STORY_ARCS.find(item => item.id === 'garamov_family_legacy');
  assert.ok(chain);
  assert.equal(chain.stages.length, 3);
  const stages = chain.stages.map(id => AUTHORED_EVENT_EXPANSION.find(event => event.id === id));
  assert.ok(stages.every(Boolean));
  assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
  assert.deepEqual(stages.map(event => event.minDay), [180,184,188]);
  assert.ok(stages.every(event => event.choices.length === 3));
  assert.ok(stages.every(event => event.choices.every(choice => choice.effects.npcDelta.id === 'serella_garamov')));
  assert.ok(stages[1].requiresFlag?.length === 3);
  assert.ok(stages[2].requiresFlag?.length === 3);
  assert.match(stages[1].summary, /provenance-sensitive/i);
  assert.match(stages[2].summary, /without creating a hereditary entitlement/i);
});

test('active Quiet Winter Table manuscript no longer gives Roderan or Elira superseded noble titles', () => {
  const scene = readFileSync(new URL('../manuscript/eldar-garamov/companion-scenes/eldar-the-quiet-winter-table.md', import.meta.url), 'utf8');
  assert.doesNotMatch(scene, /\bDuke Roderan\b/);
  assert.doesNotMatch(scene, /\bDuchess Elira\b/);
});

test('active age-20 companion scene preserves captivity, public mandate and the pre-Compact boundary', () => {
  const scene = readFileSync(new URL('../manuscript/eldar-garamov/companion-scenes/eldar-the-brothers-who-walked-away.md', import.meta.url), 'utf8');
  assert.doesNotMatch(scene, /\\bDuke Roderan\\b/);
  assert.doesNotMatch(scene, /\\bDuchess Elira\\b/);
  assert.doesNotMatch(scene, /High Court has confirmed the succession/);
  assert.doesNotMatch(scene, /High Court confirmation seal/);
  assert.match(scene, /Provisional Warden and military protector/);
  assert.match(scene, /Serella looked up from the written mandate/);
  assert.doesNotMatch(scene, /Elira, standing near the hearth/);
  assert.match(scene, /Five years after Roderan's public execution/);
});

test('live timeline and lore atlas describe age-20 restoration rather than the superseded succession story', () => {
  const timeline = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const atlas = readFileSync(new URL('../black_warrant_fandom_ultimate.html', import.meta.url), 'utf8');
  for (const content of [timeline, atlas]) {
    assert.match(content, /Eldar’s Provisional Mandate & Formal Recognition of the Domain/);
    assert.doesNotMatch(content, /Grand Duke Roderan Garamov.s death from winter illness/);
  }
});

test('relationship and journey guidance do not invent Elira final words or a dying request', () => {
  const matrix = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const journey = readFileSync(new URL('../manuscript/character-development/character-journey-expansion.md', import.meta.url), 'utf8');
  assert.doesNotMatch(matrix, /Duchess Elira.s dying request/);
  assert.match(matrix, /Elira.s lessons in preserving the person behind each record/);
  assert.doesNotMatch(journey, /### Duchess Elira Garamov/);
  assert.doesNotMatch(journey, /Her illness and death remain within the fixed chronology/);
  assert.match(journey, /fragmentary Field Names Ledger/);
});
