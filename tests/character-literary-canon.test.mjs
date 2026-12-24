import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { REGIONAL_LEADERS_12, VOICE_PROFILES } from '../game/npc-dossiers.js';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { buildCognitivePromptPacket, synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile, formatCharacterLiteraryGuidance } from '../game/character-literary-canon.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import { isAllowedDossierManuscriptPath, renderDossierMarkdown, renderDossierManuscriptReaderHTML } from '../game/ui/dossier-manuscript-reader.js';
import { STORY_CARDS } from '../game/canon-data.js';
import { StoryCardBridge } from '../game/story-card-bridge.js';
import { renderEntityChronicleHistoryHTML } from '../game/ui/chronicle-history.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { PRINCIPAL_MEMORY_PROFILES } from '../game/persistent-npc-memory.js';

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
  assert.match(reply.reply_text, /tell you when I think you're wrong/);
  assert.ok(!packet.speaker.literaryProfile.privateVoiceLines.some(line => reply.reply_text.includes(line)));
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
  const biographyStart = html.indexOf('data-dossier-section="biography-personality"');
  const biographyEnd = html.indexOf('Established Trait Vector', biographyStart);
  assert.ok(biographyStart >= 0 && biographyEnd > biographyStart, 'full character history must be placed inside Biography & Personality');
  assert.ok(html.slice(biographyStart, biographyEnd).includes('Complete Character Story &amp; Canonical Chronicles'));
  assert.ok(html.indexOf('5. Personal Chronicle &amp; Campaign Memory') > biographyEnd, 'the later section should remain dedicated to campaign memory');
  const escapeForHTML = (value) => String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  for (const item of profile.centralTensions) {
    assert.ok(html.includes(escapeForHTML(item)), `missing full central tension: ${item}`);
  }
  for (const item of profile.independentAims) {
    assert.ok(html.includes(escapeForHTML(item)), `missing full independent aim: ${item}`);
  }
  for (const item of profile.dramaticQuestions || []) {
    assert.ok(html.includes(escapeForHTML(item)), `missing full dramatic question: ${item}`);
  }
  assert.ok(html.includes(profile.expandedJourney.dossierSummary));
  for (const field of ['establishedAnchors', 'privateVoiceLines', 'dialogueRules', 'relationshipLenses', 'arcStages', 'sceneSeeds', 'canonBoundaries']) {
    for (const item of profile[field] || []) {
      assert.ok(html.includes(escapeForHTML(item)), 'missing complete ' + field + ' entry: ' + item);
    }
  }
  assert.match(html, /data-testid="dossier-biographical-narrative"/);
  assert.match(html, /Expanded Biographical Narrative/);
  assert.match(html, /data-testid="dossier-expanded-literary-record"/);
  assert.match(html, /data-testid="dossier-manuscript-index"/);
  assert.match(html, /data-action="read-dossier-manuscript"/);
  assert.ok(html.includes(profile.expandedJourney.document));

  const cassianProfile = getCharacterLiteraryProfile('cassian_garamov');
  assert.ok(!html.includes(cassianProfile.narrativeFunction), 'The dossier must render only the selected character’s literary profile');
});


test('short individual biographies expose the full literary dossier and manuscript chapters in gameplay', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const html = renderCharacterDossierModalHTML(sim, 'nella_reed');
  const profile = getCharacterLiteraryProfile('nella_reed');
  assert.match(html, /data-character-id="nella_reed"/);
  assert.match(html, /I\. Biography &amp; Personality/);
  assert.match(html, /Read the Complete Manuscript Archive/);
  assert.match(html, /data-testid="dossier-biographical-narrative"/);
  assert.ok(html.includes(profile.expandedJourney.document));
  for (const item of profile.establishedAnchors) assert.ok(html.includes(item));
  for (const item of profile.arcStages) assert.ok(html.includes(item));
});


test('all 139 canonical and regional characters render their full biography and manuscript archive', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const cast = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  assert.equal(cast.length, 139);
  for (const character of cast) {
    const profile = getCharacterLiteraryProfile(character.id);
    assert.ok(profile, 'missing literary profile: ' + character.id);
    const html = renderCharacterDossierModalHTML(sim, character.id);
    assert.match(html, new RegExp('data-character-id="' + character.id + '"'), 'missing dossier: ' + character.id);
    assert.match(html, /data-testid="dossier-biographical-narrative"/, 'missing continuous biography: ' + character.id);
    assert.match(html, /data-testid="dossier-expanded-literary-record"/, 'missing structured literary details: ' + character.id);
    assert.match(html, /data-testid="dossier-manuscript-index"/, 'missing manuscript archive: ' + character.id);
    assert.match(html, /aria-expanded="true">Collapse Full Narrative/, 'full Biography & Personality must be open by default: ' + character.id);
    assert.match(html, /class="sd-bio-prose is-expanded"/, 'full biography and personality summary must not be line-clamped: ' + character.id);
    const narrativeHost = html.match(/<div id="sdExpandedNarrativeHost" class="sd-expanded-narrative-host"([^>]*)>/);
    assert.ok(narrativeHost, 'missing biography narrative host: ' + character.id);
    assert.ok(!narrativeHost[1].includes('hidden'), 'biography and personality must be visible without an extra click: ' + character.id);
    const biographyCardStart = html.indexOf('data-dossier-section="biography-personality"');
    const intelligenceCardStart = html.indexOf('data-dossier-section="secrets-intelligence"', biographyCardStart);
    const biographyCard = html.slice(biographyCardStart, intelligenceCardStart);
    assert.ok(!biographyCard.includes('No extended biographical entry is archived for this figure yet.'), 'biography fallback must be populated: ' + character.id);
    assert.match(biographyCard, /data-testid="dossier-personality-snapshot"/, 'personality and independent aims must be visible: ' + character.id);
    assert.ok(html.includes(profile.expandedJourney.document), 'missing individual journey document: ' + character.id);
    const linkedPaths = [...html.matchAll(/data-path="([^"]+)"/g)].map(match => match[1]);
    assert.ok(linkedPaths.length > 0, 'no readable source chapters linked: ' + character.id);
    for (const sourcePath of linkedPaths) {
      assert.ok(existsSync(sourcePath), 'dossier links to a missing manuscript: ' + character.id + ' → ' + sourcePath);
    }
  }
});


test('Eldar and Korvin dossiers link their authoritative life and Deep Reach records', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const eldar = renderCharacterDossierModalHTML(sim, 'eldar_garamov');
  for (const path of [
    'docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md',
    'docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md',
    'docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md',
    'docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md'
  ]) {
    assert.ok(eldar.includes(path), 'missing authoritative Eldar life record: ' + path);
  }
  assert.match(eldar, /Chronology preserves the age markers/);

  const korvin = renderCharacterDossierModalHTML(sim, 'korvin_varga');
  assert.match(korvin, /data-character-id="korvin_varga"/);
  assert.ok(korvin.includes('docs/DEEP_REACH_EXPANSION.md'));
  assert.ok(korvin.includes('manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md'));
  assert.ok(existsSync('docs/DEEP_REACH_EXPANSION.md'));
  assert.match(korvin, /data-testid="dossier-biographical-narrative"/);
});

test('the in-game archive reader validates public source paths and escapes manuscript markup', () => {
  assert.equal(isAllowedDossierManuscriptPath('manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md'), true);
  assert.equal(isAllowedDossierManuscriptPath('docs/DEEP_REACH_EXPANSION.md'), true);
  assert.equal(isAllowedDossierManuscriptPath('../../.env'), false);
  assert.equal(isAllowedDossierManuscriptPath('https://example.com/story.md'), false);
  assert.equal(isAllowedDossierManuscriptPath('game/main.js'), false);

  const rendered = renderDossierMarkdown('# A Recorded Life\n\nA **verified** account with <script>alert(1)</script>.\n\n- First entry\n- Second entry');
  assert.match(rendered, /<h2>A Recorded Life<\/h2>/);
  assert.match(rendered, /<strong>verified<\/strong>/);
  assert.match(rendered, /&lt;script&gt;/);
  assert.doesNotMatch(rendered, /<script>/);
  assert.match(rendered, /<ul>/);

  const reader = renderDossierManuscriptReaderHTML({ title: 'Archive <Title>', sourcePath: 'manuscript/story.md', markdown: '# Chapter' });
  assert.match(reader, /Archive &lt;Title&gt;/);
  assert.match(reader, /data-action="close-dossier-manuscript"/);
  assert.match(reader, /<h2>Chapter<\/h2>/);
});

test('Serella dossier and persistent NPC memory include her full life beyond the Register', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const journey = getExpandedCharacterJourney('serella_garamov');
  const document = 'manuscript/character-development/chapters/24-serella-the-hours-the-register-cannot-hold.md';
  assert.equal(journey.biographicalManuscriptDocument, document);
  assert.ok(existsSync(document));
  const html = renderCharacterDossierModalHTML(sim, 'serella_garamov');
  assert.ok(html.includes(document), 'Serella dossier must expose the second full-length manuscript');

  const memory = PRINCIPAL_MEMORY_PROFILES.serella_garamov;
  assert.ok(memory.establishedSphere.includes('personal_interests'));
  assert.ok(memory.establishedSphere.includes('private_friendships'));
  assert.ok(memory.hardKnowledgeBoundaries.includes('cassian_sealed_surety_debt'));
  assert.ok(memory.hardKnowledgeBoundaries.includes('cassian_confidential_merchant_correspondence'));
  const topics = memory.autobiographical.map(item => item.topic);
  assert.ok(topics.includes('family_memory'));
  assert.ok(topics.includes('personal_interests'));
  assert.ok(topics.includes('private_friendships'));
  const summaries = memory.autobiographical.map(item => item.summary).join(' ');
  assert.match(summaries, /lap-harp/);
  assert.match(summaries, /Darian/);
  assert.match(summaries, /Silvercross/);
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


test('all 139 canonical and regional cognitive characters have individual literary journeys', () => {
  const registry = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
  const ids = registry.map((character) => character.id);
  assert.equal(ids.length, 139);
  assert.equal(new Set(ids).size, 139);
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
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 141);
  assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes('vane_garamov'), 'Vane retains his separate persistent-NPC profile');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 141);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 141);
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


test('Volume XXXIV routes five existing champions to author-only family histories', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/34-the-lives-behind-the-oaths.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  assert.equal([...history.matchAll(/^## \d+\./gm)].length, 5);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 5);
  assert.match(history, /authorial supporting figures/i);
  assert.match(history, /strictly non-supernatural/i);
  assert.match(history, /not be copied into dialogue prompts as shared NPC knowledge/i);
  const ids = ['mahir_qadren','khasar_tegin','dain_orrow','haakon_greywake','garran_veld'];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey, 'missing existing champion journey: ' + id);
    assert.ok(profile, 'missing existing champion profile: ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing history route: ' + id);
    assert.equal(journey.supplementalHistoryDocument, historyPath);
    assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
    assert.ok(!(journey.supplementalStoryCycleDocuments || []).includes(historyPath), 'biography must not be misclassified as a campaign story cycle');
  }
  const mahirGuidance = formatCharacterLiteraryGuidance(getCharacterLiteraryProfile('mahir_qadren'));
  const haakonGuidance = formatCharacterLiteraryGuidance(getCharacterLiteraryProfile('haakon_greywake'));
  assert.ok(!mahirGuidance.includes('Rafi Qadren') && !mahirGuidance.includes('Nadira Qadren'));
  assert.ok(!haakonGuidance.includes('Mera Eik'), 'author-only past romance must not leak into live dialogue guidance');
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
    'manuscript/character-development/expanded-journeys/32-the-space-between-two-queens.md',
    'manuscript/character-development/expanded-journeys/36-the-man-beyond-the-black-thorn.md',
    'manuscript/character-development/expanded-journeys/38-the-accounts-that-survive.md',
    'manuscript/character-development/expanded-journeys/40-the-lives-between-oaths.md',
    'manuscript/character-development/expanded-journeys/40-the-sovereign-debts-and-seven-electoral-vows.md',
    'manuscript/character-development/expanded-journeys/41-the-roads-must-answer.md',
    'manuscript/character-development/expanded-journeys/42-the-people-beneath-the-seal.md',
    'manuscript/character-development/expanded-journeys/43-the-crown-and-the-measure.md',
    'manuscript/character-development/expanded-journeys/44-the-prices-without-a-master.md',
    'manuscript/character-development/expanded-journeys/45-the-people-who-knew-him-before-crowns.md'
  ];
  const cycleContents = new Map(cycleFiles.map(file => [
    file,
    readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  ]));
  const allIds = [];
  const volumeXXXIIds = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale']);
  const volumeXXXIIIds = new Set(['isolde_valemont','elenora_valemont','edric_aldricson','maerwynn_solmere','mirena_vaust','othric_pell']);
  const volumeXXXVIIIIds = new Set(['mara_venn','rellan_quist','savin_merrow','deren_kaust','garran_holt','mistress_elowen','harlan_wycliffe','dorrik_vask','hadrik_stonehand','ysabet_marlowe','torren_reed','aveline_dorr','halric_sorne','cedric_ravenshield','aldwin_crowe','kael_draven','tavian_rusk','eldar_garamov','aliya_jamiyeva','serella_garamov','togrul_garamov']);
  const volumeXLIds = new Set(['ilyan_serat','haldor_skarn','rhela_taryn','berric_kest','tavren_sarven','edran_sarven']);
  const volumeXLSovereignIds = new Set(['rovan_iii','darius_varkhan','arslan_temur','yseld_avarenne','talia_ordel','ysra_hald','maelin_thornhart','isolde_valemont','aurelian_ix','cedric_ashbourne','valric_thornwall','elsbeth_goldmere','othmar_veyrmark','oswin_ironholt','lysa_quill']);
  const volumeXLIIIds = new Set(['arslan_temur','yseld_avarenne','talia_ordel','ysra_hald','maelin_thornhart','aurelian_ix','cedric_ashbourne','valric_thornwall','elsbeth_goldmere','othmar_veyrmark','oswin_ironholt','lysa_quill','edric_aldricson','hadran_keld','seraphine_varkhan','nadir_varkhan','zahra_khalid']);
  const volumeXLIIIIds = new Set(['rovan_iii','darius_varkhan']);
  const volumeXLVIds = new Set(['vane_garamov','eldar_garamov','halvar_garamov','aliya_jamiyeva','serella_garamov','cassian_garamov','togrul_garamov','darian_garamov','mirelle_ashcombe','roderic_vael','isolde_valemont','edric_aldricson','maerwynn_solmere','odran_voss','lucien_veyne','cedric_ravenshield','aldwin_crowe','harlan_wycliffe','halric_sorne']);
  const volumeXLIVIds = new Set(['arslan_temur','yseld_avarenne','talia_ordel','ysra_hald','maelin_thornhart','aurelian_ix','cedric_ashbourne','valric_thornwall','elsbeth_goldmere','othmar_veyrmark','oswin_ironholt','lysa_quill','edric_aldricson','hadran_keld','seraphine_varkhan','nadir_varkhan','zahra_khalid','aldric_iii']);
  const volumeXLIIds = new Set(['dragomir_vukovic','gideon_marches','sorin_blackwater','tumar_bek','saran_temur','arslan_temur','renna_vale','corin_avarenne','yseld_avarenne','jorin_vass','cassander_ordel','talia_ordel','hakon_strom','freya_skarsdottir','ysra_hald','rowena_briar','brennan_oakhart','maelin_thornhart','albrecht_silvermint','helena_veyrmark','othmar_veyrmark','sister_celeste_morn','arch_prelate_solon','aurelian_ix','torvan_keld','hadran_keld','rovan_iii','zahra_khalid','nadir_varkhan','darius_varkhan']);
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
    const expectedSceneCount = (character.id === 'tavian_rusk' ? 3 : volumeXXXIIds.has(character.id) ? 2 : 1) + (volumeXXXIIIds.has(character.id) ? 1 : 0) + (volumeXXXVIIIIds.has(character.id) ? 1 : 0) + (volumeXLIds.has(character.id) ? 1 : 0) + (volumeXLSovereignIds.has(character.id) ? 1 : 0) + (volumeXLIIds.has(character.id) ? 1 : 0) + (volumeXLIIIds.has(character.id) ? 1 : 0) + (volumeXLIIIIds.has(character.id) ? 1 : 0) + (volumeXLIVIds.has(character.id) ? 1 : 0) + (volumeXLVIds.has(character.id) ? 1 : 0) + (character.id === 'togrul_garamov' ? 1 : 0);
    assert.equal([...cycleContents.values()].filter(content => content.includes(marker)).length, expectedSceneCount, 'unexpected duplicate authored scene: ' + character.id);
    allIds.push(character.id);
  }

  const vane = getExpandedCharacterJourney('vane_garamov');
  assert.ok(vane);
  assert.equal(vane.storyCycleDocument, cycleFiles[0]);
  assert.ok(cycleContents.get(vane.storyCycleDocument).includes('**Character ID:** ' + tick + 'vane_garamov' + tick));
  allIds.push('vane_garamov');

  // Evelyne is not a canonical or autonomous NPC, but her separately indexed
  // story-card record retains one authored, canon-bounded viewpoint scene.
  const evelyne = getExpandedCharacterJourney('evelyne_marcell');
  assert.ok(evelyne, 'missing supplemental story-card journey for Evelyne');
  assert.ok(cycleContents.has(evelyne.storyCycleDocument), 'missing Evelyne story-cycle route');
  const evelyneMarker = '**Character ID:** ' + tick + 'evelyne_marcell' + tick;
  assert.ok(cycleContents.get(evelyne.storyCycleDocument).includes(evelyneMarker), 'missing Evelyne authored scene');
  for (const document of evelyne.supplementalStoryCycleDocuments || []) {
    assert.ok(cycleContents.has(document), 'missing Evelyne supplemental story-cycle route');
    assert.ok(cycleContents.get(document).includes(evelyneMarker), 'missing Evelyne supplemental authored scene');
  }
  assert.equal([...cycleContents.values()].filter(content => content.includes(evelyneMarker)).length, 1, 'Evelyne must have exactly one authored story-card scene');
  allIds.push('evelyne_marcell');

  assert.equal(new Set(allIds).size, 141);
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
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath));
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
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing history route: '+id);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments.includes(historyPath));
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
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing history route: '+id);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments.includes(historyPath));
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
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing history route: ' + id);
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments.includes(historyPath));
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
    assert.ok(journey.supplementalHistoryDocuments.includes('manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md'));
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
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath));
    assert.ok(journey.supplementalHistoryDocuments?.includes(historyPath));
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments?.includes(historyPath));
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
  assert.equal(history.split('\n').filter((line) => /^## [0-9]+\./.test(line)).length, 6);
  assert.equal([...history.matchAll(/^### Third-person limited viewpoint:/gm)].length, 6);
  assert.match(history, /The Last Testament remains unauthenticated/);
  assert.match(history, /four of seven Electors/);
  assert.match(history, /strictly non-supernatural/);
  assert.match(history, /authorial history/);
  assert.doesNotMatch(history, /mother-in-law|secret marriage|romantic compact/i);
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    const profile = getCharacterLiteraryProfile(id);
    assert.ok(journey, 'missing journey: ' + id);
    assert.ok(profile, 'missing literary profile: ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing supplemental history route: ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(historyPath), 'missing supplemental story-cycle route: ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath));
    assert.ok(profile.expandedJourney.supplementalHistoryDocuments.includes(historyPath));
    assert.ok(!profile.expandedJourney.runtimeGuidance.includes('The Space Between Two Queens'));
    assert.ok(!formatCharacterLiteraryGuidance(profile).includes('The Space Between Two Queens'));
  }
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocuments.includes(historyPath), false);
  assert.equal(getExpandedCharacterJourney('cassian_garamov').supplementalHistoryDocuments.includes(historyPath), false);
  assert.doesNotMatch(history, /Last Testament authenticated|four Electors have pledged|Isolde abdicates|Edric is crowned|Maerwynn is crowned/i);
});

test('Volume XXXIII adds Korvin Varga authorial history and routes it without leaking private family material', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const journey = getExpandedCharacterJourney('korvin_varga');
  const profile = getCharacterLiteraryProfile('korvin_varga');

  assert.ok(journey, 'Korvin must have an individual journey route');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 141, 'supplemental Korvin must not alter the established 141-character journey registry');
  assert.ok(!EXPANDED_CHARACTER_JOURNEY_IDS.includes('korvin_varga'), 'Korvin remains supplemental rather than a canonical cognitive-registry entry');
  assert.ok(profile, 'Korvin must retain his supplemental literary profile');
  assert.equal(journey.document, historyPath);
  assert.equal(journey.storyCycleDocument, historyPath);
  assert.equal(journey.supplementalHistoryDocument, historyPath);
  assert.ok(journey.supplementalHistoryDocuments.includes(historyPath));
  assert.ok(journey.supplementalStoryCycleDocuments.includes(historyPath));
  assert.equal(profile.expandedJourney.supplementalHistoryDocument, historyPath);
  assert.equal(history.split('### Third-person limited viewpoint: Korvin Varga').length - 1, 4);
  assert.match(history, /The Five Measures are existing offices\/remits/);
  assert.match(history, /Crownless Deep remain unmapped/);
  assert.match(history, /No path is selected by this pre-campaign history/);
  assert.match(history, /Eldar Garamov's conditions for the Deep Reach/);
  assert.doesNotMatch(formatCharacterLiteraryGuidance(profile), /instrument-repairing mother|household book|elder sister/);
  assert.equal(getExpandedCharacterJourney('eldar_garamov').supplementalHistoryDocument, null,
    'Korvin history must not alter unrelated character routes');
});


test('Volume XXXVII is routed as supplementary authorial history to the existing Garamov cast and the Academy First Preceptor', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/37-the-records-that-remain.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = [
    'vane_garamov','serella_garamov','halric_sorne','aveline_dorr','harlan_wycliffe',
    'hadrik_stonehand','dorrik_vask','darian_garamov','eveline_rosenthal','aliya_jamiyeva',
    'odran_voss','garran_holt','cedric_ravenshield','eldar_garamov','aldwin_crowe',
    'tavian_rusk','ysabet_marlowe','mistress_elowen','torren_reed','tristan_valehart',
    'edran_thalen','korvin_varga'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing Volume XXXVII dossier route for ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing supplementary history path for ' + id);
    assert.equal(journey.supplementalHistoryDocuments.filter(document => document === historyPath).length, 1,
      'Volume XXXVII must be routed exactly once for ' + id);
  }
  assert.equal(getExpandedCharacterJourney('korvin_varga').document,
    'manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md',
    'Korvin’s primary literary record remains Volume XXXIII');
  assert.equal(getExpandedCharacterJourney('korvin_varga').supplementalHistoryDocument,
    'manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md');
  assert.equal(getExpandedCharacterJourney('edran_thalen').document, 'docs/BLACKTHORNE_ACADEMY_CANON.md');
  assert.ok(getExpandedCharacterJourney('korvin_varga').supplementalStoryCycleDocuments.includes(historyPath));
  assert.equal(getExpandedCharacterJourney('edran_thalen').storyCycleDocument, 'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 141, 'supplemental Edran and Korvin routes do not inflate the 141-character registry');
  assert.equal(isAllowedDossierManuscriptPath(historyPath), true);
  assert.match(history, /Frost-Ledger Closure & Five Measures Audit/);
  assert.match(history, /Standing Regency Writ & Command Continuity Drills/);
  assert.match(history, /Muster Readiness Staged Gates/);
});


test('Volume XXXVIII is routed as supplementary authorial history to the supporting cast and central Garamov ensemble', () => {
  const historyPath = 'manuscript/character-development/expanded-journeys/38-the-accounts-that-survive.md';
  const history = readFileSync(new URL('../' + historyPath, import.meta.url), 'utf8');
  const ids = [
    'mara_venn','rellan_quist','savin_merrow','deren_kaust','garran_holt','mistress_elowen',
    'harlan_wycliffe','dorrik_vask','hadrik_stonehand','ysabet_marlowe','torren_reed',
    'aveline_dorr','halric_sorne','cedric_ravenshield','aldwin_crowe','kael_draven',
    'tavian_rusk','eldar_garamov','aliya_jamiyeva','serella_garamov','togrul_garamov'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing Volume XXXVIII dossier route for ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(historyPath), 'missing supplementary history path for ' + id);
    assert.equal(journey.supplementalHistoryDocuments.filter(document => document === historyPath).length, 1,
      'Volume XXXVIII must be routed exactly once for ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(historyPath), 'missing story-cycle route for ' + id);
  }
  const korvin = getExpandedCharacterJourney('korvin_varga');
  assert.ok(korvin.supplementalHistoryDocuments.includes(historyPath), "Korvin's supplemental journey retains the shared Domain cycle");
  assert.ok(korvin.supplementalStoryCycleDocuments.includes(historyPath));
  assert.equal(korvin.document, 'manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md');
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 141, 'supplemental Volume XXXVIII routing does not inflate the 141-character registry');
  assert.equal(isAllowedDossierManuscriptPath(historyPath), true);
  assert.match(history, /The Five Measures and the Closed Page/);
  assert.match(history, /The Wall That Must Not Open/);
  assert.match(history, /The Measure of Readiness/);
});


test('entity story dossiers include every exact-match archive record without bypassing clearance', () => {
  const bridge = new StoryCardBridge();
  bridge.ingestArray(Array.from({ length: 9 }, (_, index) => ({
    title: `Mara Venn — Grain Measure Record ${index + 1}`,
    keys: 'Mara Venn, grain measure',
    entry: `Full archival record ${index + 1}. The complete account remains available to the reader.`,
    type: 'Canonical Character History'
  })));

  const records = bridge.getVerifiedCardsForEntity({
    entityType: 'character',
    id: 'mara_venn',
    name: 'Mara Venn',
    isCanonical: true,
    limit: Number.MAX_SAFE_INTEGER,
    clearance: { polityId: 'garamov_domain' }
  });
  const matchingRecords = records.filter((record) => record.id.startsWith('SC-'));
  assert.equal(matchingRecords.length, 9, 'the dossier archive must not stop after six matching records');
  assert.ok(matchingRecords.every((record) => record.entry.includes('complete account')));

  const restrictedBridge = new StoryCardBridge();
  restrictedBridge.ingestArray([{
    title: 'Cassian Garamov — Veiled Court Secret',
    keys: 'Cassian Garamov, Veiled Court, secret account',
    entry: 'A restricted record that must remain hidden until Eldar has discovered it.',
    type: 'Restricted Character History'
  }]);
  const request = {
    entityType: 'character',
    id: 'cassian_garamov',
    name: 'Cassian Garamov',
    isCanonical: true,
    limit: Number.MAX_SAFE_INTEGER
  };
  const unknownRestrictedRecords = restrictedBridge.getVerifiedCardsForEntity({
    ...request,
    clearance: { polityId: 'garamov_domain', knownSecretsText: '' }
  }).filter((record) => record.id.startsWith('SC-'));
  assert.equal(unknownRestrictedRecords.length, 0, 'unknown restricted records must not appear in the player dossier');
  const discoveredRestrictedRecords = restrictedBridge.getVerifiedCardsForEntity({
    ...request,
    clearance: { polityId: 'garamov_domain', knownSecretsText: 'Cassian Garamov Veiled Court account' }
  }).filter((record) => record.id.startsWith('SC-'));
  assert.equal(discoveredRestrictedRecords.length, 1, 'a discovered secret may be read from the archive');
});

test('location dossiers can resolve their declared core card to the complete canonical text', () => {
  const source = STORY_CARDS[0];
  assert.ok(source, 'the core Story Card register must be populated');
  const bridge = new StoryCardBridge();
  const records = bridge.getVerifiedCardsForEntity({
    entityType: 'location',
    id: 'archive_site',
    name: 'Archive Site',
    isCanonical: true,
    surveyCodes: [`CORE-${source.id}`],
    limit: Number.MAX_SAFE_INTEGER,
    clearance: { polityId: 'garamov_domain' }
  });
  const linked = records.find((record) => record.id === `CORE-${source.id}`);
  assert.ok(linked, 'the explicitly linked core Story Card must be attached');
  assert.equal(linked.entry, source.text || source.summary, 'the full core text, not only its summary, must be returned');
});

test('entity chronicle panels open the complete archival text on selection', () => {
  const html = renderEntityChronicleHistoryHTML({
    entityName: 'Mara Venn',
    cards: [{
      id: 'SC-TEST-001',
      title: 'Mara Venn — Complete Account',
      type: 'Canonical Character History',
      excerpt: 'The opening summary.',
      entry: 'The opening summary.\\n\\nThe complete second paragraph, which must remain readable without another expansion click.'
    }],
    expandRecords: true
  });
  assert.match(html, /<details class="chronicle-full-record" open>/);
  assert.ok(html.includes('The complete second paragraph'));
});


test('Kael Draven Chapter 25, dossier route and literary guidance preserve canon boundaries', () => {
  const chapterPath = new URL('../manuscript/character-development/chapters/25-kael-draven-the-measure-before-the-charge.md', import.meta.url);
  const chapter = readFileSync(chapterPath, 'utf8');
  assert.equal(chapter.trim().split(/\s+/).filter(Boolean).length, 16999);
  assert.match(chapter, /^### Third-person limited viewpoint: Kael Draven$/m);
  assert.match(chapter, /The Three-Day Authorization/);
  assert.match(chapter, /Torvan Keld/);
  assert.match(chapter, /Siege of Frostwall/);
  assert.match(chapter, /It established no victor, injury, ranking change or new combat achievement/i);

  const profile = getCharacterLiteraryProfile('kael_draven');
  assert.match(profile.narrativeFunction, /founding Black Banner assault commander/i);
  assert.ok(profile.establishedAnchors.some(item => /Three-Day Authorization/.test(item)));
  assert.ok(profile.establishedAnchors.some(item => /Torvan Keld/.test(item)));
  assert.ok(profile.establishedAnchors.some(item => /Siege of Frostwall/.test(item)));
  assert.ok(profile.independentAims.some(item => /bring the people entrusted to it home/i));
  assert.ok(profile.canonBoundaries.some(item => /conditional Vael, Mahir/i));
  assert.match(formatCharacterLiteraryGuidance(profile), /stopping conditions/i);

  const journey = getExpandedCharacterJourney('kael_draven');
  const document = 'manuscript/character-development/chapters/25-kael-draven-the-measure-before-the-charge.md';
  assert.equal(journey.biographicalManuscriptDocument, document);
  assert.ok(existsSync(document));
  const sim = new GameSimulation({ seed: 20261220 });
  const html = renderCharacterDossierModalHTML(sim, 'kael_draven');
  assert.ok(html.includes(document), 'Kael dossier must expose Chapter 25 to the in-game reader');

  const kael = CANON_CHARACTERS.find(character => character.id === 'kael_draven');
  assert.equal(kael.title, 'The Edge of the Black Banner · Assault Commander');
  assert.deepEqual(kael.personality, {
    honour: 84, ambition: 48, cynicism: 46, paranoia: 42, mercy: 40, greed: 8, compactLoyalty: 96
  });
  assert.match(kael.hiddenThought, /front rank never hesitates/i);
  assert.match(VOICE_PROFILES.kael_draven.fears, /men behind him/i);
  assert.match(VOICE_PROFILES.kael_draven.politicalGoal, /no sovereign or political ambition/i);

  const cedric = getCharacterLiteraryProfile('cedric_ravenshield');
  assert.doesNotMatch(formatCharacterLiteraryGuidance(cedric), /Three-Day Authorization|nineteen garrison soldiers/i);

  const canon = readFileSync(new URL('../docs/KAEL_DRAVEN_CANON_EXPANSION.md', import.meta.url), 'utf8');
  assert.match(canon, /Conditional campaign scenarios — not pre-campaign history/);
  assert.match(canon, /The Deep Reach remains a lawful subsurface engineering/i);
});

test('generated settlement steward dossiers show their recorded biography and personality measures', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const html = renderCharacterDossierModalHTML(sim, 'steward_blackthorne_keep');
  assert.match(html, /data-character-id="steward_blackthorne_keep"/);
  assert.match(html, /Lawful resident .* stationed at Blackthorne Keep/);
  assert.match(html, /data-testid="dossier-personality-snapshot"/);
  assert.match(html, /Recorded temperament measures:/);
  assert.match(html, /Honour 82\/100/);
  assert.match(html, /Pragmatism 84\/100/);
});

test('generated settlement steward dossiers show their recorded biography and personality measures', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const html = renderCharacterDossierModalHTML(sim, 'steward_blackthorne_keep');
  assert.match(html, /data-character-id="steward_blackthorne_keep"/);
  assert.match(html, /Lawful resident .* stationed at Blackthorne Keep/);
  assert.match(html, /data-testid="dossier-personality-snapshot"/);
  assert.match(html, /Recorded temperament measures:/);
  assert.match(html, /Honour 82\/100/);
  assert.match(html, /Pragmatism 84\/100/);
});


test('Volume XLI regional journeys are discoverable from all existing character dossiers', () => {
  const document = 'manuscript/character-development/expanded-journeys/41-the-roads-must-answer.md';
  const ids = [
    'dragomir_vukovic','gideon_marches','sorin_blackwater',
    'tumar_bek','saran_temur','arslan_temur',
    'renna_vale','corin_avarenne','yseld_avarenne',
    'jorin_vass','cassander_ordel','talia_ordel',
    'freya_skarsdottir','hakon_strom','ysra_hald',
    'rowena_briar','brennan_oakhart','maelin_thornhart',
    'albrecht_silvermint','helena_veyrmark','othmar_veyrmark',
    'sister_celeste_morn','arch_prelate_solon','aurelian_ix',
    'torvan_keld','hadran_keld','rovan_iii','zahra_khalid','nadir_varkhan','darius_varkhan'
  ];
  assert.ok(existsSync(document));
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing existing journey for ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(document), 'missing Volume XLI route for ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(document), 'missing Volume XLI history path for ' + id);
  }
});
