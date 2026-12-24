import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { ART_ASSETS, CANON_CHARACTERS } from '../game/canon-data.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import { selectCharacterDossier } from '../game/selectors/world-intelligence.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import {
  RODERAN_GARAMOV_LEGACY,
  ELIRA_GARAMOV_LEGACY,
  UNVERIFIED_RODERAN_EXPANSION_SEEDS
} from '../game/garamov-parental-legacy.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';

test('Roderan and Elira open as read-only historical Family Tree dossiers', () => {
  const sim = new GameSimulation();
  const model = buildFamilyTreeModel(sim);
  const parents = [
    { id: 'roderan_garamov', legacy: RODERAN_GARAMOV_LEGACY, deathMarker: 'Eldar age 15' },
    { id: 'elira_garamov', legacy: ELIRA_GARAMOV_LEGACY, deathMarker: 'Eldar age 27' }
  ];

  for (const parent of parents) {
    const node = model.lineages.garamov.nodes.find((entry) => entry.id === parent.id);
    assert.ok(node, parent.id + ' must remain in the Garamov genealogy');
    assert.equal(node.alive, false);
    assert.equal(node.historicalOnly, true);
    assert.equal(node.dossierAvailable, true);
    assert.equal(node.parleyAvailable, false);
    assert.equal(node.claim.code, 'barred');
    const expectedPortrait = parent.id === 'roderan_garamov' ? ART_ASSETS.characters.roderan : ART_ASSETS.characters.elira;
    assert.equal(node.art, expectedPortrait, parent.id + ' family-tree thumbnail must use its uploaded portrait');

    const dossier = selectCharacterDossier(sim, parent.id);
    assert.equal(dossier.available, true);
    assert.equal(dossier.historicalOnly, true);
    assert.equal(dossier.id, parent.id);
    assert.equal(dossier.legacyProfile.id, parent.id);
    assert.equal(dossier.portrait, expectedPortrait, parent.id + ' dossier must use its uploaded portrait');
    assert.equal(dossier.characterLife, undefined, 'historical parents must not receive a live schedule');
    assert.equal(dossier.ambitions, undefined, 'historical parents must not receive live autonomous ambitions');

    const html = renderCharacterDossierModalHTML(sim, parent.id, { canGoBack: true });
    assert.ok(html.includes('data-historical-only="true"'));
    assert.ok(html.includes(encodeURI(expectedPortrait)), 'historical dossier must display its official portrait');
    assert.ok(html.includes('READ-ONLY') || html.includes('Read-only record'));
    assert.ok(html.includes('data-action="read-dossier-manuscript"'));
    assert.ok(html.includes('roderan-and-elira-the-two-educations.md'));
    assert.ok(!html.includes('data-action="open-parley"'));
    assert.ok(!html.includes('data-action="open-writ-drafter"'));
    assert.ok(!html.includes('data-action="open-drawer"'));
    assert.ok(html.includes(parent.deathMarker), 'the chronology must identify whose age the anchor refers to');
  }
});

test('Parental literary profiles distinguish their disciplines and preserve canon boundaries', () => {
  const roderan = getCharacterLiteraryProfile('roderan_garamov');
  const elira = getCharacterLiteraryProfile('elira_garamov');
  assert.ok(roderan?.centralTensions?.length);
  assert.ok(elira?.centralTensions?.length);
  assert.ok(roderan.corePrinciples.some((line) => /frontier|logistics|fortification/i.test(line)));
  assert.ok(elira.corePrinciples.some((line) => /record|name|account|medical/i.test(line)));
  assert.ok(roderan.canonBoundaries.some((line) => /Grand Duke|sovereign/i.test(line)));
  assert.ok(elira.canonBoundaries.some((line) => /Duchess|Bitterglass|Ledger/i.test(line)));
  assert.ok(roderan.privateVoiceLines.every((line) => /Illustrative, non-canonical dialogue/i.test(line)));
  assert.ok(elira.privateVoiceLines.every((line) => /Illustrative, non-canonical dialogue/i.test(line)));
});

test('Historical parental dossiers do not add parents to living character or campaign rosters', () => {
  const sim = new GameSimulation();
  const parentIds = ['roderan_garamov', 'elira_garamov'];
  for (const id of parentIds) {
    assert.equal(CANON_CHARACTERS.some((character) => character.id === id), false,
      id + ' must remain outside the living canonical NPC array');
    assert.equal(Object.hasOwn(sim.state.livingRealm?.npcAgents || {}, id), false,
      id + ' must not receive an autonomous NPC agent');
    assert.equal(Object.hasOwn(sim.state.npcMemories || {}, id), false,
      id + ' must not receive persistent active-NPC memories');
    selectCharacterDossier(sim, id);
  }
});

test('Unverified continental campaign proposals remain explicitly segregated from established canon', () => {
  assert.deepEqual(
    UNVERIFIED_RODERAN_EXPANSION_SEEDS.map((entry) => entry.theatre),
    ['Eastern Steppe', 'Avarran High Empire', 'Ashen Empire', 'Skeld', 'Royal Court']
  );
  assert.ok(UNVERIFIED_RODERAN_EXPANSION_SEEDS.every((entry) => entry.status === 'unverified_authorial_seed'));
  const manuscript = fs.readFileSync(new URL('../manuscript/eldar-garamov/companion-scenes/roderan-and-elira-the-two-educations.md', import.meta.url), 'utf8');
  assert.ok(manuscript.includes('does not add a named campaign'));
  assert.ok(manuscript.includes('killing during a Bitterglass transfer'));
  assert.ok(manuscript.includes('Field Names Ledger'));
});
