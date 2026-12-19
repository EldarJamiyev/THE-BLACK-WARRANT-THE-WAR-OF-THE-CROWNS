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


test('all 116 canonical and regional cognitive characters have individual literary journeys', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const ids = registry.map((character) => character.id);
  assert.equal(ids.length, 116);
  assert.equal(new Set(ids).size, 116);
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
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 117);
  assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes('vane_garamov'), 'Vane retains his separate persistent-NPC profile');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 117);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 117);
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
    ['garrick_vane', '12-champions-and-historical-legacies-dramatic-arcs.md'],
    ['aveline_dorr', '29-the-four-pillars-of-the-domain.md'],
    ['halric_sorne', '29-the-four-pillars-of-the-domain.md'],
    ['dorrik_vask', '29-the-four-pillars-of-the-domain.md'],
    ['tavian_rusk', '29-the-wall-the-hearth-and-the-writ.md'],
    ['arven_talm', '29-the-wall-the-hearth-and-the-writ.md'],
    ['kerran_vale', '29-the-wall-the-hearth-and-the-writ.md']
  ];
  for (const [id, filename] of routes) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, `missing journey for ${id}`);
    assert.ok(journey.document.endsWith(filename), `${id} must route to ${filename}`);
    assert.ok(journey.foundationDocument.endsWith('.md'));
    assert.ok(journey.campaignDocument.endsWith('13-winter-ledger-and-war-of-crowns-campaign-arcs.md'));
    assert.ok(journey.relationshipDocument.endsWith('14-relational-crucibles-and-memory-arcs.md'));
  }
  const volumeXXXIIds = ['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale'];
  const volumeXXXIPath = 'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md';
  for (const id of volumeXXXIIds) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey.supplementalHistoryDocuments.includes(volumeXXXIPath), 'missing supplementary history route for ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(volumeXXXIPath), 'missing supplementary story-cycle route for ' + id);
    assert.equal(journey.supplementalHistoryDocument, volumeXXXIPath);
  }
});


test('the authored story cycles and Peak Six scenes cover every cognitive character and Vane exactly once', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const cycleFiles = [
    'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md',
    'manuscript/character-development/expanded-journeys/16-valedorn-and-the-seven-seals-story-cycle.md',
    'manuscript/character-development/expanded-journeys/17-seven-realms-winter-exchange-story-cycle.md',
    'manuscript/character-development/expanded-journeys/18-regional-people-and-civic-networks-story-cycle.md',
    'manuscript/character-development/expanded-journeys/19-champions-and-unconfirmed-legacies-story-cycle.md',
    'manuscript/character-development/peak-six/authored-viewpoint-scenes.md',
    'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
    'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain-story-cycle.md',
    'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md'
  ];
  const cycleContents = new Map(cycleFiles.map(file => [
    file,
    readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  ]));
  const allIds = [];
  const volumeXXXIIds = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale']);
  const tick = String.fromCharCode(96);
  for (const character of registry) {
    const journey = getExpandedCharacterJourney(character.id);
    assert.ok(journey, 'missing journey: ' + character.id);
    assert.ok(cycleContents.has(journey.storyCycleDocument), 'missing story-cycle route: ' + character.id);
    assert.ok(journey.mainStoryCycleDocument.endsWith('20-the-winter-ledger-and-war-of-crowns-story-cycle.md'));
    const marker = '**Character ID:** ' + tick + character.id + tick;
    assert.ok(cycleContents.get(journey.storyCycleDocument).includes(marker), 'missing authored scene: ' + character.id);
    const sceneDocuments = [journey.storyCycleDocument, ...(journey.supplementalStoryCycleDocuments || [])];
    for (const document of sceneDocuments) {
      assert.ok(cycleContents.has(document), 'missing supplemental story-cycle route: ' + character.id);
      assert.ok(cycleContents.get(document).includes(marker), 'missing supplemental authored scene: ' + character.id);
    }
    const expectedSceneCount = character.id === 'tavian_rusk' ? 3 : volumeXXXIIds.has(character.id) ? 2 : 1;
    assert.equal([...cycleContents.values()].filter(content => content.includes(marker)).length, expectedSceneCount, 'unexpected duplicate authored scene: ' + character.id);
    allIds.push(character.id);
  }

  const vane = getExpandedCharacterJourney('vane_garamov');
  assert.ok(vane);
  assert.equal(vane.storyCycleDocument, cycleFiles[0]);
  assert.ok(cycleContents.get(vane.storyCycleDocument).includes('**Character ID:** ' + tick + 'vane_garamov' + tick));
  allIds.push('vane_garamov');

  assert.equal(new Set(allIds).size, 117);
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
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath) || journey.supplementalHistoryDocument === historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath) || profile.expandedJourney.supplementalHistoryDocument === historyPath);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.doesNotMatch(guidance, /Rurik Fen|Meret Vane|Mara Morn|Darya|Rinna/);
  }

  assert.equal(
    getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument,
    null,
    'the new supplementary document must not alter unrelated character routes'
  );
});


test('Volume XXIV adds nine canon-bounded pre-campaign histories for established household and dynastic characters', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/24-the-roof-over-the-realms.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 9);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 9);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /Hadran and Torvan Keld remain brothers/);
  assert.match(history, /Rovan III remains sovereign of Rimegard and Amara his daughter and heir/);
  assert.match(history, /Seraphine Varkhan remains Darius and Vaelora's daughter and Nadir's sister/);
  const ids = [
    'hadran_keld','torvan_keld','amara_garam','rovan_iii','seraphine_varkhan',
    'garran_holt','harlan_wycliffe','mistress_elowen','seraphine_ashford'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing existing journey: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong supplementary history route: ' + id);
  }
  assert.equal(getExpandedCharacterJourney('ysabet_marlowe').supplementalHistoryDocument, historyPath);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (const scene of scenes) {
    const words = scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXIV scene below 350 words: ' + scene.split('\n')[0]);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }
});

test('Peak Six authored viewpoint scenes dramatize all six profiles without fixing their futures', () => {
  const historyPath = 'manuscript/character-development/peak-six/authored-viewpoint-scenes.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 6);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 6);
  assert.match(history, /not a claim that the six full-length viewpoint manuscripts are complete/);
  assert.match(history, /No character gains universal language knowledge/);
  const ids = ['ilyan_serat','haldor_skarn','rhela_taryn','berric_kest','tavren_sarven','edran_sarven'];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(profile && journey, 'missing Peak Six profile/journey: ' + id);
    assert.equal(journey.storyCycleDocument, historyPath);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Peak Six scene below 350 words: ' + id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }
  assert.match(history, /fosterage remains lawful upbringing, not captivity/);
  assert.match(history, /Grey Pennon remains an independent contract company/);
  assert.match(history, /predetermined reconciliation/);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
});

test('supplementary scene volumes are discoverable from the manuscript and Peak Six indexes', () => {
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const journeyIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  const peakIndex=readFileSync(new URL('../manuscript/character-development/peak-six/README.md',import.meta.url),'utf8');
  assert.ok(manuscriptIndex.includes('24-the-roof-over-the-realms.md'));
  assert.ok(manuscriptIndex.includes('authored-viewpoint-scenes.md'));
  assert.ok(journeyIndex.includes('Volume XXIV'));
  assert.ok(journeyIndex.includes('Peak Six authored pre-campaign scenes'));
  assert.ok(peakIndex.includes('authored-viewpoint-scenes.md'));
});

test('Maerwynn Solmere biography is registered as authoring context without becoming campaign knowledge', () => {
  const manuscriptPath = 'manuscript/character-development/chapters/21-maerwynn-solmere-the-silence-in-the-seal.md';
  const manuscript = readFileSync(new URL('../' + manuscriptPath, import.meta.url), 'utf8');
  const profile = getCharacterLiteraryProfile('maerwynn_solmere');
  const journey = getExpandedCharacterJourney('maerwynn_solmere');

  assert.ok(profile, 'Maerwynn must retain her existing literary profile');
  assert.equal(journey.biographicalManuscriptDocument, manuscriptPath);
  assert.match(journey.runtimeGuidance, /authorial history, not shared NPC knowledge/);
  assert.match(manuscript, /^### Third-person limited viewpoint: Maerwynn Solmere$/m);
  assert.match(manuscript, /^### Chronology: Pre-campaign/m);
  assert.match(manuscript, /exact genealogy/);
  assert.match(manuscript, /no newly attributed date, cause or culprit/);
  assert.match(manuscript, /four-of-seven Elector result/);
  assert.match(manuscript, /No Elector vote was promised/);
  assert.ok(profile.establishedAnchors.some((line) => /Pre-campaign biography establishes Maerwynn's upbringing/.test(line)));
  assert.ok(profile.centralTensions.some((line) => /victory could turn the House archive into an instrument/.test(line)));
  assert.ok(profile.relationshipLenses.some((line) => /does not pledge Elsbeth's Elector vote/.test(line)));
  assert.ok(manuscript.trim().split(/\s+/u).filter(Boolean).length >= 10001);

  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  const maerwynn = brain.getCharacter('maerwynn_solmere');
  assert.equal(maerwynn.literaryProfile.characterId, 'maerwynn_solmere');
  assert.equal(maerwynn.literaryProfile.expandedJourney.biographicalManuscriptDocument, manuscriptPath);
  assert.equal(maerwynn.literaryProfile.characterId, 'maerwynn_solmere');
});

test('Volume XXVI adds seven canon-bounded Valedorn court histories and routes them through the existing journey registry', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/26-the-docket-with-seven-doors.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 7);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 7);
  assert.match(history, /completed, mutually chosen adult romance/);
  assert.match(history, /does not explain or identify the three missing pages/);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /None of these histories changes a relationship score/);

  const ids = [
    'lysa_quill','edwyn_marr','corvin_hale','mirena_vaust',
    'maeron_dusk','othric_pell','edrin_vale'
  ];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: '+id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: '+id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXVI scene below 350 words: '+id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }

  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const matrix=readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md',import.meta.url),'utf8');
  assert.match(matrix,/Supplementary Valedorn court relationships — Volume XXVI/);
  const voiceGuide=readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md',import.meta.url),'utf8');
  for (const name of ['Lysa Quill','Edwyn Marr','Corvin Hale','Mirena Vaust','Maeron Dusk','Othric Pell','Edrin Vale']) {
    assert.ok(voiceGuide.includes(name), 'missing voice guide entry: '+name);
  }
});

test('Volume XXVI is discoverable in the manuscript and character-development indexes', () => {
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const journeyIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  assert.ok(manuscriptIndex.includes('26-the-docket-with-seven-doors.md'));
  assert.ok(journeyIndex.includes('Supplementary Valedorn court history — Volume XXVI'));
});



test('Volume XXVII adds eight canon-bounded histories and exposes only the existing supplemental-history route', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/27-the-routes-we-inherit.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 8);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 8);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /The four Grey Linen viewpoints are one shared historical shipment viewed from four limited perspectives/);
  assert.match(history, /does not establish kinship with Valedorn's Lord Chamberlain Othric Pell/);
  assert.match(history, /No value changes because a reader encounters this volume/);

  const ids = [
    'renna_vale','mira_solen','tumar_bek','dragomir_vukovic',
    'jorin_vass','mina_pell','verena_bargewell','sela_fen'
  ];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: '+id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: '+id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXVII scene below 350 words: '+id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }

  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const expandedIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const relationships=readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md',import.meta.url),'utf8');
  const arcBible=readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md',import.meta.url),'utf8');
  const voiceGuide=readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md',import.meta.url),'utf8');
  assert.match(expandedIndex,/Supplementary route, trade and medical histories — Volume XXVII/);
  assert.ok(manuscriptIndex.includes('27-the-routes-we-inherit.md'));
  assert.match(relationships,/Supplementary route and resource relationships — Volume XXVII/);
  assert.match(arcBible,/Supplementary route and resource histories — Volume XXVII/);
  for (const name of ['Renna Vale','Mira Solen','Tumar Bek','Dragomir Vuković','Jorin Vass','Mina Pell','Verena Bargewell','Sela Fen']) {
    assert.ok(voiceGuide.includes(name), 'missing voice guide entry: '+name);
  }
});


test('Harlan Wycliffe has a full-length, role-correct biography routed as authorial history only', () => {
  const profile = getCharacterLiteraryProfile('harlan_wycliffe');
  const journey = getExpandedCharacterJourney('harlan_wycliffe');
  const chapterPath = 'manuscript/character-development/chapters/22-harlan-wycliffe-the-weight-behind-the-load.md';
  const chapter = readFileSync(new URL('../' + chapterPath, import.meta.url), 'utf8');

  assert.ok(profile && journey);
  assert.equal(journey.biographicalManuscriptDocument, chapterPath);
  assert.equal(profile.expandedJourney.biographicalManuscriptDocument, chapterPath);
  assert.match(profile.narrativeFunction, /Lord Quartermaster and Great Survey Keeper/);
  assert.ok(profile.establishedAnchors.some((line) => /fourteen survey sheets and 121 principal pillar ledgers/.test(line)));
  assert.ok(profile.canonBoundaries.some((line) => /Ysabet Marlowe’s treasury office/.test(line)));
  assert.match(chapter, /^### Third-person limited viewpoint: Harlan Wycliffe$/m);
  assert.match(chapter, /^### Chronology: Pre-campaign/m);
  assert.match(chapter, /^### Continuity:/m);
  assert.match(chapter, /not the Lord Treasurer/);
  assert.ok(chapter.trim().split(/\s+/u).filter(Boolean).length >= 10001);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').biographicalManuscriptDocument, null);
});


test('Ysabet Marlowe has a full-length, role-correct biography routed as authorial history only', () => {
  const profile = getCharacterLiteraryProfile('ysabet_marlowe');
  const journey = getExpandedCharacterJourney('ysabet_marlowe');
  const chapterPath = 'manuscript/character-development/chapters/23-ysabet-marlowe-the-silver-before-winter.md';
  const chapter = readFileSync(new URL('../' + chapterPath, import.meta.url), 'utf8');

  assert.ok(profile && journey);
  assert.equal(journey.biographicalManuscriptDocument, chapterPath);
  assert.equal(profile.expandedJourney.biographicalManuscriptDocument, chapterPath);
  assert.match(profile.narrativeFunction, /Lord Treasurer of Blackthorne Keep/);
  assert.ok(profile.establishedAnchors.some((line) => /Audits treasury revenues, silver minting, payroll, and family compact accounts/.test(line)));
  assert.ok(profile.canonBoundaries.some((line) => /Refuses unrecorded royal loans or crooked bullion coinage/.test(line)));
  assert.match(chapter, /^### Third-person limited viewpoint: Ysabet Marlowe$/m);
  assert.match(chapter, /^### Chronology: Pre-campaign/m);
  assert.match(chapter, /^### Continuity:/m);
  assert.match(chapter, /the treasury did not declare the discrepancy resolved merely because the immediate human pressure had been relieved/i);
  assert.match(chapter, /No treasury balance/);
  assert.ok(chapter.trim().split(/\s+/u).filter(Boolean).length >= 10001);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').biographicalManuscriptDocument, null);
});


test('Volume XXVIII adds eight canon-bounded histories and exposes only compact, safe runtime journey guidance', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/28-the-weight-of-a-name.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = [
    'edric_aldricson','elenora_valemont','elsbeth_goldmere','oswin_ironholt',
    'aurelian_ix','tomas_veyr','garrick_vane','mirelle_ashcombe'
  ];
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 8);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 8);
  assert.match(history, /The setting remains strictly non-supernatural|no supernatural event or power is objective fact/i);
  assert.match(history, /Aldric III's Last Testament remains subject to authentication/);
  assert.match(history, /four of seven Electors/);
  assert.match(history, /No numeric relationship axis, NPC memory, secret-holder list/);
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id = ids[i];
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: ' + id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    assert.match(scenes[i], /^### Third-person limited viewpoint:/m);
    assert.match(scenes[i], /^### Chronology: Pre-campaign/m);
    assert.match(scenes[i], /^### Continuity:/m);
    assert.match(scenes[i], /^### Continuity note$/m);
    assert.ok(scenes[i].trim().split(/\s+/u).filter(Boolean).length >= 350, 'short scene: ' + id);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.ok(guidance.length > 30);
    assert.doesNotMatch(guidance, /The seal was not his|A mother could stand beside her son|The applause began before Tomas had finished/i,
      'author-only viewpoint prose must not be exposed as live NPC guidance: ' + id);
  }
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceBible = readFileSync(new URL('../docs/CHARACTER_VOICE_BIBLE.md', import.meta.url), 'utf8');
  assert.ok(expandedIndex.includes('28-the-weight-of-a-name.md'));
  assert.ok(manuscriptIndex.includes('28-the-weight-of-a-name.md'));
  assert.match(relationships, /Supplementary Valedorn and civic character relationships — Volume XXVIII/);
  assert.match(arcBible, /Supplementary Valedorn character journeys — Volume XXVIII/);
  assert.match(voiceBible, /Additional voices — Volume XXVIII/);
});


test('Volume XXIX routes the new specialist histories without exposing author-only details as NPC memory', () => {
  for (const id of ['tavian_rusk', 'arven_talm', 'kerran_vale']) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey);
    assert.equal(journey.supplementalHistoryDocument, 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md');
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(profile.relationshipLenses.length >= 2);
    assert.ok(profile.arcStages.length >= 4);
  }
  const history = readFileSync(new URL('../manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md', import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 4);
  assert.match(history, /private working copy is a protected personal fact, known only to him unless later revealed through a credible evidence or confession path/i);
});


test('Volume XXIX adds four Garamov Domain histories and preserves both Tavian journey routes', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = ['aveline_dorr', 'halric_sorne', 'dorrik_vask', 'tavian_rusk'];
  assert.equal([...history.matchAll(/^## [1-4]\./gm)].length, 4);
  assert.match(history, /No supernatural/);
  assert.match(history, /not completed 10,001-word viewpoint chapters/);
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing journey or literary profile: ' + id);
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath) || journey.supplementalHistoryDocument === historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath) || profile.expandedJourney.supplementalHistoryDocument === historyPath);
    assert.ok(history.includes('**Character ID:** ' + id));
    assert.ok(formatCharacterLiteraryGuidance(profile).length > 30);
  }
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceGuide = readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md', import.meta.url), 'utf8');
  assert.ok(expandedIndex.includes('29-the-four-pillars-of-the-domain.md'));
  assert.ok(manuscriptIndex.includes('29-the-four-pillars-of-the-domain.md'));
  assert.match(relationships, /Supplementary Garamov Domain relationship foundations — Volume XXIX/);
  assert.match(arcBible, /Supplementary Garamov Domain character journeys — Volume XXIX/);
  for (const name of ['Aveline Dorr', 'Halric Sorne', 'Dorrik Vask', 'Tavian Rusk']) {
    assert.ok(voiceGuide.includes(name), 'missing voice-guide entry: ' + name);
  }
});

test('Volume XXX deepens four existing independent-cast biographies and keeps author-only prose out of runtime guidance', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/30-the-accounts-behind-the-road.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = ['mara_venn', 'rellan_quist', 'savin_merrow', 'deren_kaust'];
  for (const n of [1, 2, 3, 4]) assert.ok(history.includes('## ' + n + '.'));
  assert.equal(history.split('### Third-person limited viewpoint:').length - 1, 4);
  assert.ok(history.includes('No numeric relationship state changes'));
  assert.ok(history.includes('strictly non-supernatural'));

  const starts = [1, 2, 3, 4].map(n => history.indexOf('## ' + n + '.'));
  const scenes = starts.map((start, i) =>
    history.slice(start, i === 3 ? history.indexOf('## Relationship bridges', start) : starts[i + 1])
  );

  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing independent-cast journey/profile: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath));
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath));
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    assert.ok(scenes[i].includes('### Third-person limited viewpoint:'));
    assert.ok(scenes[i].includes('### Chronology: Pre-campaign'));
    assert.ok(scenes[i].includes('### Continuity note'));
    assert.ok(scenes[i].length > 1500, 'short authored section: ' + id);
    assert.ok(profile.relationshipLenses.length >= 2);
    assert.ok(profile.arcStages.length >= 4);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.ok(guidance.length > 30);
    assert.doesNotMatch(guidance, /Tella Venn|Saren Quist|Maera Merrow|Kell Kaust/);
  }

  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceGuide = readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md', import.meta.url), 'utf8');
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  assert.ok(relationships.includes('Supplementary independent-cast relationship foundations — Volume XXX'));
  assert.ok(arcBible.includes('Supplementary independent-cast journeys — Volume XXX'));
  assert.ok(voiceGuide.includes('Independent-cast voices — Volume XXX'));
  assert.ok(expandedIndex.includes('30-the-accounts-behind-the-road.md'));
  assert.ok(manuscriptIndex.includes('30-the-accounts-behind-the-road.md'));
  for (const name of ['Mara Venn', 'Rellan Quist', 'Savin Merrow', 'Deren Kaust']) {
    assert.ok(voiceGuide.includes(name), 'missing voice entry: ' + name);
  }
});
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


test('all 116 canonical and regional cognitive characters have individual literary journeys', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const ids = registry.map((character) => character.id);
  assert.equal(ids.length, 116);
  assert.equal(new Set(ids).size, 116);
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
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 117);
  assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes('vane_garamov'), 'Vane retains his separate persistent-NPC profile');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 117);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 117);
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
    ['garrick_vane', '12-champions-and-historical-legacies-dramatic-arcs.md'],
    ['aveline_dorr', '29-the-four-pillars-of-the-domain.md'],
    ['halric_sorne', '29-the-four-pillars-of-the-domain.md'],
    ['dorrik_vask', '29-the-four-pillars-of-the-domain.md'],
    ['tavian_rusk', '29-the-wall-the-hearth-and-the-writ.md'],
    ['arven_talm', '29-the-wall-the-hearth-and-the-writ.md'],
    ['kerran_vale', '29-the-wall-the-hearth-and-the-writ.md']
  ];
  for (const [id, filename] of routes) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, `missing journey for ${id}`);
    assert.ok(journey.document.endsWith(filename), `${id} must route to ${filename}`);
    assert.ok(journey.foundationDocument.endsWith('.md'));
    assert.ok(journey.campaignDocument.endsWith('13-winter-ledger-and-war-of-crowns-campaign-arcs.md'));
    assert.ok(journey.relationshipDocument.endsWith('14-relational-crucibles-and-memory-arcs.md'));
  }
  const volumeXXXIIds = ['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale'];
  const volumeXXXIPath = 'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md';
  for (const id of volumeXXXIIds) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey.supplementalHistoryDocuments.includes(volumeXXXIPath), 'missing supplementary history route for ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(volumeXXXIPath), 'missing supplementary story-cycle route for ' + id);
    assert.equal(journey.supplementalHistoryDocument, volumeXXXIPath);
  }
});


test('the authored story cycles and Peak Six scenes cover every cognitive character and Vane exactly once', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const cycleFiles = [
    'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md',
    'manuscript/character-development/expanded-journeys/16-valedorn-and-the-seven-seals-story-cycle.md',
    'manuscript/character-development/expanded-journeys/17-seven-realms-winter-exchange-story-cycle.md',
    'manuscript/character-development/expanded-journeys/18-regional-people-and-civic-networks-story-cycle.md',
    'manuscript/character-development/expanded-journeys/19-champions-and-unconfirmed-legacies-story-cycle.md',
    'manuscript/character-development/peak-six/authored-viewpoint-scenes.md',
    'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
    'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain-story-cycle.md',
    'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md',
    'manuscript/character-development/expanded-journeys/32-the-space-between-two-queens.md'
  ];
  const cycleContents = new Map(cycleFiles.map(file => [
    file,
    readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  ]));
  const allIds = [];
  const volumeXXXIIds = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale']);
  const volumeXXXIIIds = new Set(['isolde_valemont','elenora_valemont','edric_aldricson','maerwynn_solmere','mirena_vaust','othric_pell']);
  const tick = String.fromCharCode(96);
  for (const character of registry) {
    const journey = getExpandedCharacterJourney(character.id);
    assert.ok(journey, 'missing journey: ' + character.id);
    assert.ok(cycleContents.has(journey.storyCycleDocument), 'missing story-cycle route: ' + character.id);
    assert.ok(journey.mainStoryCycleDocument.endsWith('20-the-winter-ledger-and-war-of-crowns-story-cycle.md'));
    const marker = '**Character ID:** ' + tick + character.id + tick;
    assert.ok(cycleContents.get(journey.storyCycleDocument).includes(marker), 'missing authored scene: ' + character.id);
    const sceneDocuments = [journey.storyCycleDocument, ...(journey.supplementalStoryCycleDocuments || [])];
    for (const document of sceneDocuments) {
      assert.ok(cycleContents.has(document), 'missing supplemental story-cycle route: ' + character.id);
      assert.ok(cycleContents.get(document).includes(marker), 'missing supplemental authored scene: ' + character.id);
    }
    const expectedSceneCount = (character.id === 'tavian_rusk' ? 3 : volumeXXXIIds.has(character.id) ? 2 : 1) + (volumeXXXIIIds.has(character.id) ? 1 : 0);
    assert.equal([...cycleContents.values()].filter(content => content.includes(marker)).length, expectedSceneCount, 'unexpected duplicate authored scene: ' + character.id);
    allIds.push(character.id);
  }

  const vane = getExpandedCharacterJourney('vane_garamov');
  assert.ok(vane);
  assert.equal(vane.storyCycleDocument, cycleFiles[0]);
  assert.ok(cycleContents.get(vane.storyCycleDocument).includes('**Character ID:** ' + tick + 'vane_garamov' + tick));
  allIds.push('vane_garamov');

  assert.equal(new Set(allIds).size, 117);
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
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath) || journey.supplementalHistoryDocument === historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath) || profile.expandedJourney.supplementalHistoryDocument === historyPath);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.doesNotMatch(guidance, /Rurik Fen|Meret Vane|Mara Morn|Darya|Rinna/);
  }

  assert.equal(
    getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument,
    null,
    'the new supplementary document must not alter unrelated character routes'
  );
});


test('Volume XXIV adds nine canon-bounded pre-campaign histories for established household and dynastic characters', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/24-the-roof-over-the-realms.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 9);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 9);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /Hadran and Torvan Keld remain brothers/);
  assert.match(history, /Rovan III remains sovereign of Rimegard and Amara his daughter and heir/);
  assert.match(history, /Seraphine Varkhan remains Darius and Vaelora's daughter and Nadir's sister/);
  const ids = [
    'hadran_keld','torvan_keld','amara_garam','rovan_iii','seraphine_varkhan',
    'garran_holt','harlan_wycliffe','mistress_elowen','seraphine_ashford'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing existing journey: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong supplementary history route: ' + id);
  }
  assert.equal(getExpandedCharacterJourney('ysabet_marlowe').supplementalHistoryDocument, historyPath);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (const scene of scenes) {
    const words = scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXIV scene below 350 words: ' + scene.split('\n')[0]);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }
});

test('Peak Six authored viewpoint scenes dramatize all six profiles without fixing their futures', () => {
  const historyPath = 'manuscript/character-development/peak-six/authored-viewpoint-scenes.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 6);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 6);
  assert.match(history, /not a claim that the six full-length viewpoint manuscripts are complete/);
  assert.match(history, /No character gains universal language knowledge/);
  const ids = ['ilyan_serat','haldor_skarn','rhela_taryn','berric_kest','tavren_sarven','edran_sarven'];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(profile && journey, 'missing Peak Six profile/journey: ' + id);
    assert.equal(journey.storyCycleDocument, historyPath);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Peak Six scene below 350 words: ' + id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }
  assert.match(history, /fosterage remains lawful upbringing, not captivity/);
  assert.match(history, /Grey Pennon remains an independent contract company/);
  assert.match(history, /predetermined reconciliation/);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
});

test('supplementary scene volumes are discoverable from the manuscript and Peak Six indexes', () => {
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const journeyIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  const peakIndex=readFileSync(new URL('../manuscript/character-development/peak-six/README.md',import.meta.url),'utf8');
  assert.ok(manuscriptIndex.includes('24-the-roof-over-the-realms.md'));
  assert.ok(manuscriptIndex.includes('authored-viewpoint-scenes.md'));
  assert.ok(journeyIndex.includes('Volume XXIV'));
  assert.ok(journeyIndex.includes('Peak Six authored pre-campaign scenes'));
  assert.ok(peakIndex.includes('authored-viewpoint-scenes.md'));
});

test('Maerwynn Solmere biography is registered as authoring context without becoming campaign knowledge', () => {
  const manuscriptPath = 'manuscript/character-development/chapters/21-maerwynn-solmere-the-silence-in-the-seal.md';
  const manuscript = readFileSync(new URL('../' + manuscriptPath, import.meta.url), 'utf8');
  const profile = getCharacterLiteraryProfile('maerwynn_solmere');
  const journey = getExpandedCharacterJourney('maerwynn_solmere');

  assert.ok(profile, 'Maerwynn must retain her existing literary profile');
  assert.equal(journey.biographicalManuscriptDocument, manuscriptPath);
  assert.match(journey.runtimeGuidance, /authorial history, not shared NPC knowledge/);
  assert.match(manuscript, /^### Third-person limited viewpoint: Maerwynn Solmere$/m);
  assert.match(manuscript, /^### Chronology: Pre-campaign/m);
  assert.match(manuscript, /exact genealogy/);
  assert.match(manuscript, /no newly attributed date, cause or culprit/);
  assert.match(manuscript, /four-of-seven Elector result/);
  assert.match(manuscript, /No Elector vote was promised/);
  assert.ok(profile.establishedAnchors.some((line) => /Pre-campaign biography establishes Maerwynn's upbringing/.test(line)));
  assert.ok(profile.centralTensions.some((line) => /victory could turn the House archive into an instrument/.test(line)));
  assert.ok(profile.relationshipLenses.some((line) => /does not pledge Elsbeth's Elector vote/.test(line)));
  assert.ok(manuscript.trim().split(/\s+/u).filter(Boolean).length >= 10001);

  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  const maerwynn = brain.getCharacter('maerwynn_solmere');
  assert.equal(maerwynn.literaryProfile.characterId, 'maerwynn_solmere');
  assert.equal(maerwynn.literaryProfile.expandedJourney.biographicalManuscriptDocument, manuscriptPath);
  assert.equal(maerwynn.literaryProfile.characterId, 'maerwynn_solmere');
});

test('Volume XXVI adds seven canon-bounded Valedorn court histories and routes them through the existing journey registry', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/26-the-docket-with-seven-doors.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 7);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 7);
  assert.match(history, /completed, mutually chosen adult romance/);
  assert.match(history, /does not explain or identify the three missing pages/);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /None of these histories changes a relationship score/);

  const ids = [
    'lysa_quill','edwyn_marr','corvin_hale','mirena_vaust',
    'maeron_dusk','othric_pell','edrin_vale'
  ];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: '+id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: '+id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXVI scene below 350 words: '+id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }

  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const matrix=readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md',import.meta.url),'utf8');
  assert.match(matrix,/Supplementary Valedorn court relationships — Volume XXVI/);
  const voiceGuide=readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md',import.meta.url),'utf8');
  for (const name of ['Lysa Quill','Edwyn Marr','Corvin Hale','Mirena Vaust','Maeron Dusk','Othric Pell','Edrin Vale']) {
    assert.ok(voiceGuide.includes(name), 'missing voice guide entry: '+name);
  }
});

test('Volume XXVI is discoverable in the manuscript and character-development indexes', () => {
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const journeyIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  assert.ok(manuscriptIndex.includes('26-the-docket-with-seven-doors.md'));
  assert.ok(journeyIndex.includes('Supplementary Valedorn court history — Volume XXVI'));
});



test('Volume XXVII adds eight canon-bounded histories and exposes only the existing supplemental-history route', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/27-the-routes-we-inherit.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 8);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 8);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /The four Grey Linen viewpoints are one shared historical shipment viewed from four limited perspectives/);
  assert.match(history, /does not establish kinship with Valedorn's Lord Chamberlain Othric Pell/);
  assert.match(history, /No value changes because a reader encounters this volume/);

  const ids = [
    'renna_vale','mira_solen','tumar_bek','dragomir_vukovic',
    'jorin_vass','mina_pell','verena_bargewell','sela_fen'
  ];
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id=ids[i];
    const journey=getExpandedCharacterJourney(id);
    const profile=getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: '+id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: '+id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    const scene=scenes[i];
    const words=scene.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 350, 'Volume XXVII scene below 350 words: '+id);
    assert.match(scene, /^### Third-person limited viewpoint:/m);
    assert.match(scene, /^### Chronology: Pre-campaign/m);
    assert.match(scene, /^### Continuity note$/m);
  }

  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const expandedIndex=readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md',import.meta.url),'utf8');
  const manuscriptIndex=readFileSync(new URL('../manuscript/INDEX.md',import.meta.url),'utf8');
  const relationships=readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md',import.meta.url),'utf8');
  const arcBible=readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md',import.meta.url),'utf8');
  const voiceGuide=readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md',import.meta.url),'utf8');
  assert.match(expandedIndex,/Supplementary route, trade and medical histories — Volume XXVII/);
  assert.ok(manuscriptIndex.includes('27-the-routes-we-inherit.md'));
  assert.match(relationships,/Supplementary route and resource relationships — Volume XXVII/);
  assert.match(arcBible,/Supplementary route and resource histories — Volume XXVII/);
  for (const name of ['Renna Vale','Mira Solen','Tumar Bek','Dragomir Vuković','Jorin Vass','Mina Pell','Verena Bargewell','Sela Fen']) {
    assert.ok(voiceGuide.includes(name), 'missing voice guide entry: '+name);
  }
});


test('Harlan Wycliffe has a full-length, role-correct biography routed as authorial history only', () => {
  const profile = getCharacterLiteraryProfile('harlan_wycliffe');
  const journey = getExpandedCharacterJourney('harlan_wycliffe');
  const chapterPath = 'manuscript/character-development/chapters/22-harlan-wycliffe-the-weight-behind-the-load.md';
  const chapter = readFileSync(new URL('../' + chapterPath, import.meta.url), 'utf8');

  assert.ok(profile && journey);
  assert.equal(journey.biographicalManuscriptDocument, chapterPath);
  assert.equal(profile.expandedJourney.biographicalManuscriptDocument, chapterPath);
  assert.match(profile.narrativeFunction, /Lord Quartermaster and Great Survey Keeper/);
  assert.ok(profile.establishedAnchors.some((line) => /fourteen survey sheets and 121 principal pillar ledgers/.test(line)));
  assert.ok(profile.canonBoundaries.some((line) => /Ysabet Marlowe’s treasury office/.test(line)));
  assert.match(chapter, /^### Third-person limited viewpoint: Harlan Wycliffe$/m);
  assert.match(chapter, /^### Chronology: Pre-campaign/m);
  assert.match(chapter, /^### Continuity:/m);
  assert.match(chapter, /not the Lord Treasurer/);
  assert.ok(chapter.trim().split(/\s+/u).filter(Boolean).length >= 10001);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').biographicalManuscriptDocument, null);
});


test('Ysabet Marlowe has a full-length, role-correct biography routed as authorial history only', () => {
  const profile = getCharacterLiteraryProfile('ysabet_marlowe');
  const journey = getExpandedCharacterJourney('ysabet_marlowe');
  const chapterPath = 'manuscript/character-development/chapters/23-ysabet-marlowe-the-silver-before-winter.md';
  const chapter = readFileSync(new URL('../' + chapterPath, import.meta.url), 'utf8');

  assert.ok(profile && journey);
  assert.equal(journey.biographicalManuscriptDocument, chapterPath);
  assert.equal(profile.expandedJourney.biographicalManuscriptDocument, chapterPath);
  assert.match(profile.narrativeFunction, /Lord Treasurer of Blackthorne Keep/);
  assert.ok(profile.establishedAnchors.some((line) => /Audits treasury revenues, silver minting, payroll, and family compact accounts/.test(line)));
  assert.ok(profile.canonBoundaries.some((line) => /Refuses unrecorded royal loans or crooked bullion coinage/.test(line)));
  assert.match(chapter, /^### Third-person limited viewpoint: Ysabet Marlowe$/m);
  assert.match(chapter, /^### Chronology: Pre-campaign/m);
  assert.match(chapter, /^### Continuity:/m);
  assert.match(chapter, /the treasury did not declare the discrepancy resolved merely because the immediate human pressure had been relieved/i);
  assert.match(chapter, /No treasury balance/);
  assert.ok(chapter.trim().split(/\s+/u).filter(Boolean).length >= 10001);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').biographicalManuscriptDocument, null);
});


test('Volume XXVIII adds eight canon-bounded histories and exposes only compact, safe runtime journey guidance', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/28-the-weight-of-a-name.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = [
    'edric_aldricson','elenora_valemont','elsbeth_goldmere','oswin_ironholt',
    'aurelian_ix','tomas_veyr','garrick_vane','mirelle_ashcombe'
  ];
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 8);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 8);
  assert.match(history, /The setting remains strictly non-supernatural|no supernatural event or power is objective fact/i);
  assert.match(history, /Aldric III's Last Testament remains subject to authentication/);
  assert.match(history, /four of seven Electors/);
  assert.match(history, /No numeric relationship axis, NPC memory, secret-holder list/);
  const scenes = [...history.matchAll(/^## \d+\./gm)].map((m,i,all) =>
    history.slice(m.index, all[i+1]?.index ?? history.length)
  );
  for (let i=0;i<ids.length;i++) {
    const id = ids[i];
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing character journey/profile: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath, 'wrong history route: ' + id);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    assert.match(scenes[i], /^### Third-person limited viewpoint:/m);
    assert.match(scenes[i], /^### Chronology: Pre-campaign/m);
    assert.match(scenes[i], /^### Continuity:/m);
    assert.match(scenes[i], /^### Continuity note$/m);
    assert.ok(scenes[i].trim().split(/\s+/u).filter(Boolean).length >= 350, 'short scene: ' + id);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.ok(guidance.length > 30);
    assert.doesNotMatch(guidance, /The seal was not his|A mother could stand beside her son|The applause began before Tomas had finished/i,
      'author-only viewpoint prose must not be exposed as live NPC guidance: ' + id);
  }
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null);
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceBible = readFileSync(new URL('../docs/CHARACTER_VOICE_BIBLE.md', import.meta.url), 'utf8');
  assert.ok(expandedIndex.includes('28-the-weight-of-a-name.md'));
  assert.ok(manuscriptIndex.includes('28-the-weight-of-a-name.md'));
  assert.match(relationships, /Supplementary Valedorn and civic character relationships — Volume XXVIII/);
  assert.match(arcBible, /Supplementary Valedorn character journeys — Volume XXVIII/);
  assert.match(voiceBible, /Additional voices — Volume XXVIII/);
});


test('Volume XXIX routes the new specialist histories without exposing author-only details as NPC memory', () => {
  for (const id of ['tavian_rusk', 'arven_talm', 'kerran_vale']) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey);
    assert.equal(journey.supplementalHistoryDocument, 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md');
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(profile.relationshipLenses.length >= 2);
    assert.ok(profile.arcStages.length >= 4);
  }
  const history = readFileSync(new URL('../manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md', import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 4);
  assert.match(history, /private working copy is a protected personal fact, known only to him unless later revealed through a credible evidence or confession path/i);
});


test('Volume XXIX adds four Garamov Domain histories and preserves both Tavian journey routes', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = ['aveline_dorr', 'halric_sorne', 'dorrik_vask', 'tavian_rusk'];
  assert.equal([...history.matchAll(/^## [1-4]\./gm)].length, 4);
  assert.match(history, /No supernatural/);
  assert.match(history, /not completed 10,001-word viewpoint chapters/);
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing journey or literary profile: ' + id);
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath) || journey.supplementalHistoryDocument === historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath) || profile.expandedJourney.supplementalHistoryDocument === historyPath);
    assert.ok(history.includes('**Character ID:** ' + id));
    assert.ok(formatCharacterLiteraryGuidance(profile).length > 30);
  }
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceGuide = readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md', import.meta.url), 'utf8');
  assert.ok(expandedIndex.includes('29-the-four-pillars-of-the-domain.md'));
  assert.ok(manuscriptIndex.includes('29-the-four-pillars-of-the-domain.md'));
  assert.match(relationships, /Supplementary Garamov Domain relationship foundations — Volume XXIX/);
  assert.match(arcBible, /Supplementary Garamov Domain character journeys — Volume XXIX/);
  for (const name of ['Aveline Dorr', 'Halric Sorne', 'Dorrik Vask', 'Tavian Rusk']) {
    assert.ok(voiceGuide.includes(name), 'missing voice-guide entry: ' + name);
  }
});

test('Volume XXX deepens four existing independent-cast biographies and keeps author-only prose out of runtime guidance', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/30-the-accounts-behind-the-road.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = ['mara_venn', 'rellan_quist', 'savin_merrow', 'deren_kaust'];
  for (const n of [1, 2, 3, 4]) assert.ok(history.includes('## ' + n + '.'));
  assert.equal(history.split('### Third-person limited viewpoint:').length - 1, 4);
  assert.ok(history.includes('No numeric relationship state changes'));
  assert.ok(history.includes('strictly non-supernatural'));

  const starts = [1, 2, 3, 4].map(n => history.indexOf('## ' + n + '.'));
  const scenes = starts.map((start, i) =>
    history.slice(start, i === 3 ? history.indexOf('## Relationship bridges', start) : starts[i + 1])
  );

  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey && profile, 'missing existing independent-cast journey/profile: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath));
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath));
    assert.ok(history.includes('**Character ID:** ' + String.fromCharCode(96) + id + String.fromCharCode(96)));
    assert.ok(scenes[i].includes('### Third-person limited viewpoint:'));
    assert.ok(scenes[i].includes('### Chronology: Pre-campaign'));
    assert.ok(scenes[i].includes('### Continuity note'));
    assert.ok(scenes[i].length > 1500, 'short authored section: ' + id);
    assert.ok(profile.relationshipLenses.length >= 2);
    assert.ok(profile.arcStages.length >= 4);
    const guidance = formatCharacterLiteraryGuidance(profile);
    assert.ok(guidance.length > 30);
    assert.doesNotMatch(guidance, /Tella Venn|Saren Quist|Maera Merrow|Kell Kaust/);
  }

  const relationships = readFileSync(new URL('../docs/CHARACTER_RELATIONSHIP_MATRIX.md', import.meta.url), 'utf8');
  const arcBible = readFileSync(new URL('../docs/CHARACTER_ARC_BIBLE.md', import.meta.url), 'utf8');
  const voiceGuide = readFileSync(new URL('../docs/CHARACTER_VOICE_GUIDE.md', import.meta.url), 'utf8');
  const expandedIndex = readFileSync(new URL('../manuscript/character-development/expanded-journeys/README.md', import.meta.url), 'utf8');
  const manuscriptIndex = readFileSync(new URL('../manuscript/INDEX.md', import.meta.url), 'utf8');
  assert.ok(relationships.includes('Supplementary independent-cast relationship foundations — Volume XXX'));
  assert.ok(arcBible.includes('Supplementary independent-cast journeys — Volume XXX'));
  assert.ok(voiceGuide.includes('Independent-cast voices — Volume XXX'));
  assert.ok(expandedIndex.includes('30-the-accounts-behind-the-road.md'));
  assert.ok(manuscriptIndex.includes('30-the-accounts-behind-the-road.md'));
  for (const name of ['Mara Venn', 'Rellan Quist', 'Savin Merrow', 'Deren Kaust']) {
    assert.ok(voiceGuide.includes(name), 'missing voice entry: ' + name);
  }
});


test('Volume XXXII adds six canon-bounded Valedorn court histories without changing claimant outcomes or runtime knowledge', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/32-the-space-between-two-queens.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = ['isolde_valemont','elenora_valemont','edric_aldricson','maerwynn_solmere','mirena_vaust','othric_pell'];
  assert.equal([...history.matchAll(/^## \\d+\\./gm)].length, 6);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 6);
  assert.match(history, /The Last Testament remains unauthenticated/);
  assert.match(history, /four of seven Electors/);
  assert.match(history, /The setting remains strictly non-supernatural/);
  assert.match(history, /authorial history/);
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey, 'missing journey: ' + id);
    assert.ok(profile, 'missing literary profile: ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing supplemental history route: ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(historyPath), 'missing supplemental story-cycle route: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(!profile.runtimeGuidance?.includes('The Space Between Two Queens'));
    assert.ok(!formatCharacterLiteraryGuidance(profile).includes('The Space Between Two Queens'));
  }
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocuments.includes(historyPath), false);
  assert.equal(getExpandedCharacterJourney('cassian_garamov').supplementalHistoryDocuments.includes(historyPath), false);
  assert.doesNotMatch(history, /Last Testament authenticated|four Electors have pledged|Isolde abdicates|Edric is crowned|Maerwynn is crowned/i);
});
