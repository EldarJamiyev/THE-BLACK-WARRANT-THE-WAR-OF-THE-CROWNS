import test from 'node:test';
import { readFileSync } from 'node:fs';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { REGIONAL_LEADERS_12 } from '../game/npc-dossiers.js';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { buildCognitivePromptPacket, synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile, formatCharacterLiteraryGuidance } from '../game/character-literary-canon.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';

test('literary profiles cover the named principal and major cast with explicit canon boundaries', () => {
  assert.ok(CHARACTER_LITERARY_PROFILE_IDS.length >= 15);
  for (const id of CHARACTER_LITERARY_PROFILE_IDS) {
    const p = getCharacterLiteraryProfile(id);
    assert.equal(p.characterId, id);
    assert.ok(p.narrativeFunction.length > 20);
    assert.ok(p.establishedAnchors.length >= 2);
    assert.ok(p.centralTensions.length >= 2);
    assert.ok(p.independentAims.length >= 1);
    assert.ok(p.dramaticQuestions.length >= 2);
    assert.ok(p.privateVoiceLines.length >= 1);
    assert.ok(p.dialogueRules.length >= 1);
    assert.ok(p.canonBoundaries.length >= 1);
    assert.ok(formatCharacterLiteraryGuidance(p).length > 30);
  }
  assert.equal(getCharacterLiteraryProfile('not_registered'), null);
  const copy = getCharacterLiteraryProfile('aliya_jamiyeva');
  copy.centralTensions.push('mutation');
  assert.ok(!getCharacterLiteraryProfile('aliya_jamiyeva').centralTensions.includes('mutation'));
});

test('literary guidance reaches the actual cognitive packet and deterministic offline personal dialogue', () => {
  const sim = new GameSimulation({ seed: 20261214 });
  const brain = new CognitiveNPCBrain(sim.state);
  const cedric = brain.getCharacter('cedric_ravenshield');
  assert.equal(cedric.literaryProfile.characterId, 'cedric_ravenshield');

  const packet = buildCognitivePromptPacket({
    character: cedric,
    simState: sim.state,
    record: brain.getRecord('cedric_ravenshield'),
    stanceId: 'private_candor',
    playerPrompt: 'I want to know what loyalty costs you.'
  });
  assert.equal(packet.speaker.literaryProfile.characterId, 'cedric_ravenshield');
  assert.ok(packet.speaker.literaryProfile.journeyGuidance.length > 40);
  assert.ok(formatCharacterLiteraryGuidance(packet.speaker.literaryProfile).includes(packet.speaker.literaryProfile.journeyGuidance));
  const reply = synthesizeOfflineDialogue(packet);
  assert.equal(reply.isOfflineDeterministic, true);
  assert.ok(packet.speaker.literaryProfile.privateVoiceLines.some(line => reply.reply_text.includes(line)));
});

test('Cassian literary guidance does not leak protected operational facts', () => {
  const sim = new GameSimulation({ seed: 20261215 });
  const brain = new CognitiveNPCBrain(sim.state);
  const cassian = brain.getCharacter('cassian_garamov');
  const packet = buildCognitivePromptPacket({
    character: cassian,
    simState: sim.state,
    record: brain.getRecord('cassian_garamov'),
    stanceId: 'private_candor',
    playerPrompt: 'Speak honestly about your family.'
  });
  assert.ok(packet.speaker.literaryProfile);
  assert.match(packet.speaker.coreSecret, /REDACTED/);
  const dialogueLiteraryProfile = JSON.stringify(packet.speaker.literaryProfile);
  assert.doesNotMatch(dialogueLiteraryProfile, /establishedAnchors|Veiled Court|surety|Severic Nhal/i);
  assert.ok(Array.isArray(packet.speaker.literaryProfile.privateVoiceLines));
  assert.ok(packet.speaker.literaryProfile.journeyGuidance.length > 40);
  assert.doesNotMatch(JSON.stringify(packet.speaker.literaryProfile), /establishedAnchors|Veiled Court|surety|Severic Nhal/i);
  assert.ok(!('canonBoundaries' in packet.speaker.literaryProfile));
});

test('character dossier renders the selected character literary tensions and independent aims', () => {
  const sim = new GameSimulation({ seed: 20261216 });
  const html = renderCharacterDossierModalHTML(sim, 'aliya_jamiyeva');
  const profile = getCharacterLiteraryProfile('aliya_jamiyeva');
  assert.match(html, /data-testid="dossier-literary-profile"/);
  assert.ok(html.includes(profile.centralTensions[0]));
  assert.ok(html.includes(profile.independentAims[0]));
  assert.ok(html.includes(profile.expandedJourney.dossierSummary));
  const cassianProfile = getCharacterLiteraryProfile('cassian_garamov');
  assert.ok(!html.includes(cassianProfile.narrativeFunction), 'The dossier must render only the selected character’s literary profile');
});

test('Vane literary profile respects the two established lessons and non-office role', () => {
  const vane = getCharacterLiteraryProfile('vane_garamov');
  assert.equal(vane.characterId, 'vane_garamov');
  assert.ok(vane.establishedAnchors.some(line => /ninth-year lesson/.test(line)));
  assert.ok(vane.establishedAnchors.some(line => /fourteenth-year lesson/.test(line)));
  assert.ok(vane.canonBoundaries.some(line => /former sovereign, commander, judge/.test(line)));
  assert.ok(vane.canonBoundaries.some(line => /third teaching episode/.test(line)));

  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  const liveVane = brain.getCharacter('vane_garamov');
  assert.equal(liveVane.literaryProfile.characterId, 'vane_garamov');
});


test('all 106 canonical and regional cognitive characters have individual literary journeys', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const ids = registry.map((character) => character.id);
  assert.equal(ids.length, 106);
  assert.equal(new Set(ids).size, 106);
  for (const character of registry) {
    const profile = getCharacterLiteraryProfile(character.id);
    const journey = getExpandedCharacterJourney(character.id);
    assert.ok(profile, `missing literary profile for ${character.id}`);
    assert.ok(journey, `missing expanded journey for ${character.id}`);
    assert.ok(journey.document.endsWith('.md'));
    assert.ok(journey.dossierSummary.length > 35);
    assert.ok(journey.runtimeGuidance.length > 60);
    assert.equal(profile.expandedJourney.document, journey.document);
    assert.ok(profile.narrativeFunction.length > 20);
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
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 107);
  assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes('vane_garamov'), 'Vane retains his separate persistent-NPC profile');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 107);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 107);
  const vaneJourney = getExpandedCharacterJourney('vane_garamov');
  assert.ok(vaneJourney);
  assert.match(vaneJourney.runtimeGuidance, /age-nine and age-fourteen/);
  assert.equal(getExpandedCharacterJourney('not_registered'), null);
});


test('expanded journey registry routes every cast group to its scene-ready story supplement', () => {
  const routes = [
    ['eldar_garamov', '08-household-and-banner-dramatic-arcs.md'],
    ['maerwynn_solmere', '09-valedorn-crown-crisis-dramatic-arcs.md'],
    ['rovan_iii', '10-sovereigns-and-imperial-houses-dramatic-arcs.md'],
    ['dragomir_vukovic', '11-regional-workers-and-civic-networks-dramatic-arcs.md'],
    ['garrick_vane', '12-champions-and-historical-legacies-dramatic-arcs.md']
  ];
  for (const [id, filename] of routes) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, `missing journey for ${id}`);
    assert.ok(journey.document.endsWith(filename), `${id} must route to ${filename}`);
    assert.ok(journey.foundationDocument.endsWith('.md'));
    assert.ok(journey.campaignDocument.endsWith('13-winter-ledger-and-war-of-crowns-campaign-arcs.md'));
    assert.ok(journey.relationshipDocument.endsWith('14-relational-crucibles-and-memory-arcs.md'));
  }
});


test('the six-volume authored story cycle covers every cognitive character and Vane exactly once', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const cycleFiles = [
    'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md',
    'manuscript/character-development/expanded-journeys/16-valedorn-and-the-seven-seals-story-cycle.md',
    'manuscript/character-development/expanded-journeys/17-seven-realms-winter-exchange-story-cycle.md',
    'manuscript/character-development/expanded-journeys/18-regional-people-and-civic-networks-story-cycle.md',
    'manuscript/character-development/expanded-journeys/19-champions-and-unconfirmed-legacies-story-cycle.md'
  ];
  const cycleContents = new Map(cycleFiles.map(file => [
    file,
    readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  ]));
  const allIds = [];
  const tick = String.fromCharCode(96);
  for (const character of registry) {
    const journey = getExpandedCharacterJourney(character.id);
    assert.ok(journey, 'missing journey: ' + character.id);
    assert.ok(cycleContents.has(journey.storyCycleDocument), 'missing story-cycle route: ' + character.id);
    assert.ok(journey.mainStoryCycleDocument.endsWith('20-the-winter-ledger-and-war-of-crowns-story-cycle.md'));
    const marker = '**Character ID:** ' + tick + character.id + tick;
    assert.ok(cycleContents.get(journey.storyCycleDocument).includes(marker), 'missing authored scene: ' + character.id);
    assert.equal([...cycleContents.values()].filter(content => content.includes(marker)).length, 1, 'duplicate authored scene: ' + character.id);
    allIds.push(character.id);
  }

  const vane = getExpandedCharacterJourney('vane_garamov');
  assert.ok(vane);
  assert.equal(vane.storyCycleDocument, cycleFiles[0]);
  assert.ok(cycleContents.get(vane.storyCycleDocument).includes('**Character ID:** ' + tick + 'vane_garamov' + tick));
  allIds.push('vane_garamov');

  assert.equal(new Set(allIds).size, 107);
  assert.deepEqual([...allIds].sort(), [...CHARACTER_LITERARY_PROFILE_IDS].sort());
  const mainCycle = readFileSync(new URL('../manuscript/character-development/expanded-journeys/20-the-winter-ledger-and-war-of-crowns-story-cycle.md', import.meta.url), 'utf8');
  assert.match(mainCycle, /The Winter Ledger and the War of the Crowns/);
  assert.match(mainCycle, /The aftermath contract/i);
  assert.match(mainCycle, /multiple defensible outcomes/i);
  assert.match(mainCycle, /A death that has not reached the world/i);
});

test('Volume XXIII adds nine canon-bounded supporting histories without leaking private prose into dialogue guidance', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/23-the-hands-that-keep-the-realms.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 9);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 9);
  assert.match(history, /completed, mutually acknowledged relationship/);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /The seven existing relationship dimensions remain authoritative/);

  const ids = [
    'sister_celeste_morn',
    'arch_prelate_solon',
    'aga_baysal',
    'freya_skarsdottir',
    'astrid_kelp_eye',
    'torbjorn_saltbeard',
    'hesper_vane',
    'maren_coldwell',
    'brenna_moss'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey, 'missing existing character journey: ' + id);
    assert.ok(profile, 'missing existing literary profile: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.doesNotMatch(guidance, /Rurik Fen|Meret Vane|Mara Morn|Darya|Rinna/);
  }

  assert.equal(
    getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument,
    null,
    'the new supplementary document must not alter unrelated character routes'
  );
});
