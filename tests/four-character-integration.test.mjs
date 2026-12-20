import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { CANON_CHARACTERS, CANON_EXTENDED_STORY_CARD_COUNT, CANON_TOTAL_STORY_CARD_COUNT, formatArtUrl, getCharacterPortraitMarkup, resolveCharacterIllustratedArt, getPortraitTier } from '../game/canon-data.js';
import { INDEPENDENT_CAST_4 } from '../game/independent-cast.js';
import { ALL_COGNITIVE_NPCS, getFullCharacterProfile } from '../game/npc-dossiers.js';
import { AUTONOMOUS_AGENT_PROFILES, INITIAL_DIRECTED_EDGES, migrateSaveStateToV4 } from '../game/living-realm.js';
import { CHARACTER_LITERARY_PROFILE_IDS, getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { EXPANDED_CHARACTER_JOURNEY_IDS, getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';
import { GREY_PENNON_COMPANY } from '../game/independent-companies.js';
import { POLITICAL_ARCHIVE_CARDS } from '../game/political-registry.js';
import { StoryCardBridge } from '../game/story-card-bridge.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';

const APPROVED = Object.freeze([
  { id: 'mara_venn', name: 'Mara Venn', arc: 'redmill_weighhouse_measure' },
  { id: 'rellan_quist', name: 'Rellan Quist', arc: 'blackfen_lantern_brokerage' },
  { id: 'savin_merrow', name: 'Savin Merrow', arc: 'tiravel_annalist_provenance' },
  { id: 'deren_kaust', name: 'Deren Kaust', arc: 'grey_pennon_contract_muster' },
  { id: 'tavian_rusk', name: 'Tavian Rusk', arc: 'tavian_rusk_counter_siege' },
  { id: 'arven_talm', name: 'Arven Talm', arc: 'arven_talm_hearth_voice' },
  { id: 'kerran_vale', name: 'Kerran Vale', arc: 'kerran_vale_custody_record' }
]);

test('the seven approved characters are canonical, unique and cognitively registered', () => {
  assert.equal(CANON_CHARACTERS.length, 125);
  assert.equal(ALL_COGNITIVE_NPCS.length, 137);
  assert.equal(new Set(ALL_COGNITIVE_NPCS.map(character => character.id)).size, 137);
  assert.equal(INDEPENDENT_CAST_4.length, 6);
  for (const expected of APPROVED) {
    const character = CANON_CHARACTERS.find(item => item.id === expected.id);
    assert.ok(character, `Missing canonical character ${expected.id}`);
    assert.equal(character.name, expected.name);
    assert.ok(ALL_COGNITIVE_NPCS.some(item => item.id === expected.id));
    assert.ok(CHARACTER_LITERARY_PROFILE_IDS.includes(expected.id));
    assert.ok(EXPANDED_CHARACTER_JOURNEY_IDS.includes(expected.id));
    assert.ok(getCharacterLiteraryProfile(expected.id));
    assert.ok(getExpandedCharacterJourney(expected.id));
    const profile = getFullCharacterProfile(character);
    assert.equal(profile.id, expected.id);
    assert.equal(profile.name, expected.name);
    if (expected.id === 'deren_kaust') {
      assert.equal(character.role, 'company_contract_steward');
      assert.match(character.biography.professionalHistory, /Berric Kest remains the company commander/i);
    }
    assert.ok(profile.voice);
    assert.ok(Array.isArray(profile.dailySchedule));
    assert.equal(profile.dailySchedule.length, 4);
    assert.ok(profile.dailySchedule[0].activity.length > 10);
    assert.equal(profile.literaryProfile.characterId, expected.id);
    const requiredWork = { mara_venn: /Weighhouse|Scale/, rellan_quist: /Carrier Dispatch/, savin_merrow: /Copy Desk/, deren_kaust: /Muster/ };
    if (requiredWork[expected.id]) assert.match(profile.dailySchedule[0].activity, requiredWork[expected.id]);
  }
});

test('seven new characters initialize independent memory, schedules and autonomous agent state', () => {
  assert.equal(AUTONOMOUS_AGENT_PROFILES.length, 64);
  assert.equal(new Set(AUTONOMOUS_AGENT_PROFILES.map(profile => profile.id)).size, 64);
  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  for (const expected of APPROVED) {
    assert.equal(brain.getCharacter(expected.id).id, expected.id);
    assert.equal(brain.getRecord(expected.id).id, expected.id);
    assert.ok(sim.state.livingRealm.npcAgents[expected.id]);
    assert.ok(sim.state.livingRealm.epistemicKnowledge[expected.id]);
    assert.ok(sim.state.npcMemories[expected.id]);
    assert.ok(sim.state.livingRealm.characterLives[expected.id]);
  }
  // Residence in Valedorn's wider polity does not itself grant Dawn Watch news.
  for (const id of ['mara_venn', 'rellan_quist']) {
    const fact = sim.state.livingRealm.epistemicKnowledge[id].knownFacts[0];
    assert.doesNotMatch(fact.summary, /King Aldric III is dead/i);
    assert.match(fact.summary, /awaiting sealed couriers/i);
  }
});

test('Grey Pennon preserves Berric Kest command and has no invented fixed strength', () => {
  assert.equal(GREY_PENNON_COMPANY.id, 'grey_pennon_company');
  assert.equal(GREY_PENNON_COMPANY.commanderId, 'berric_kest');
  assert.equal(GREY_PENNON_COMPANY.contractMusterOfficerId, 'deren_kaust');
  assert.equal(GREY_PENNON_COMPANY.hasFixedStandingStrength, false);
  assert.equal(Object.hasOwn(GREY_PENNON_COMPANY, 'enrolledPersonnel'), false);
  assert.equal(GREY_PENNON_COMPANY.statusAtCampaignStart, 'uncontracted');
  assert.equal(GREY_PENNON_COMPANY.countsTowardPolityStandingArmy, false);
  assert.equal(GREY_PENNON_COMPANY.countsTowardMarcherStandingArmy, false);
  assert.equal(GREY_PENNON_COMPANY.countsTowardBlackBanner, false);
  assert.ok(CANON_CHARACTERS.some(character => character.id === 'berric_kest'));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'deren_kaust' && edge.toId === 'berric_kest' && edge.bondType === 'company_second_in_command'));
  assert.ok(INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === 'berric_kest' && edge.toId === 'deren_kaust' && edge.bondType === 'company_commander_muster_steward'));

  const sim = new GameSimulation({ seed: 20261218 });
  const state = sim.state.livingRealm.independentCompanies.grey_pennon_company;
  assert.equal(state.status, 'uncontracted');
  assert.equal(state.personnel.enrolled, null);
  assert.equal(state.personnel.deployableFighters, null);
  assert.equal(state.personnel.supportPersonnel, null);
  assert.equal(state.activeContracts.length, 0);
  assert.equal(state.pendingOffers.length, 0);
  assert.equal(state.finances.openingBalanceSM, null);

  // Existing schema-v4 saves without the new ledger must be hydrated without losing other state.
  const olderV4 = structuredClone(sim.state);
  delete olderV4.livingRealm.independentCompanies;
  const hydrated = migrateSaveStateToV4(olderV4, sim.graph);
  assert.equal(hydrated.livingRealm.independentCompanies.grey_pennon_company.status, 'uncontracted');

  // Existing company data and pending offers must survive migration and compaction.
  state.pendingOffers.push({
    id: 'legacy_conditional_offer',
    status: 'awaiting_verification_and_commander_review',
    approvalAuthority: 'berric_kest',
    active: false
  });
  state.finances.availableBalanceSM = 75;
  const beforeMigration = structuredClone(sim.state);
  const migrated = migrateSaveStateToV4(beforeMigration, sim.graph);
  assert.equal(migrated.livingRealm.independentCompanies.grey_pennon_company.pendingOffers[0].id, 'legacy_conditional_offer');
  assert.equal(migrated.livingRealm.independentCompanies.grey_pennon_company.finances.availableBalanceSM, 75);
  const roundTrip = expandSnapshotObject(compactSnapshotObject(migrated));
  assert.deepEqual(roundTrip.livingRealm.independentCompanies, migrated.livingRealm.independentCompanies);
});

test('each new character has a three-stage authored journey with three choices per stage', () => {
  for (const expected of APPROVED) {
    const arc = AUTHORED_STORY_ARCS.find(item => item.id === expected.arc);
    assert.ok(arc, `Missing authored arc ${expected.arc}`);
    assert.equal(arc.stages.length, 3);
    const stages = AUTHORED_EVENT_EXPANSION.filter(item => item.chainId === expected.arc).sort((a, b) => a.stage - b.stage);
    assert.deepEqual(stages.map(item => item.stage), [1, 2, 3]);
    for (const stage of stages) {
      assert.equal(stage.choices.length, 3);
      assert.ok(stage.minDay >= 29);
    }
  }
  const derenFinal = AUTHORED_EVENT_EXPANSION.find(item => item.chainId === 'grey_pennon_contract_muster' && item.stage === 3);
  assert.ok(derenFinal.choices.every(choice => choice.effects.independentCompanyDelta?.companyId === 'grey_pennon_company'));
  assert.ok(derenFinal.choices.every(choice => choice.effects.bannerMorale === undefined));
  assert.ok(derenFinal.choices.every(choice => choice.effects.independentCompanyDelta.status === 'uncontracted'));
  assert.ok(derenFinal.choices.slice(0, 2).every(choice => choice.effects.independentCompanyDelta.pendingOffers?.[0]?.status === 'awaiting_verification_and_commander_review'));
  assert.ok(derenFinal.choices.slice(0, 2).every(choice => choice.effects.independentCompanyDelta.pendingOffers?.[0]?.approvalAuthority === 'berric_kest'));
  assert.ok(derenFinal.choices.slice(0, 2).every(choice => choice.effects.independentCompanyDelta.pendingOffers?.[0]?.active === false));
  assert.ok(derenFinal.choices.every(choice => choice.effects.independentCompanyDelta.activeContracts?.length === 0));
});

test('the fifteen appended Story Cards preserve original positions and stable generated IDs', () => {
  const cards = JSON.parse(readFileSync(new URL('../adventure-USN2mtkSgpdm-story-cards-548.json', import.meta.url), 'utf8'));
  assert.equal(CANON_EXTENDED_STORY_CARD_COUNT, 1015);
  assert.equal(CANON_TOTAL_STORY_CARD_COUNT, 1025);
  assert.equal(cards.length, 1015);
  const bridge = new StoryCardBridge();
  assert.equal(bridge.ingestArray(cards), 1015);
  assert.ok(bridge.getCardById('SC-001'));
  assert.ok(bridge.getCardById('SC-1000'));
  assert.ok(bridge.getCardById('SC-1001'));
  assert.ok(bridge.getCardById('SC-1009'));
  assert.ok(bridge.getCardById('SC-1015'));
  for (const expected of APPROVED) {
    assert.ok(cards.some(card => (card.title || '').startsWith(expected.name + ' —')));
    assert.ok(cards.some(card => card.type === 'Character Roleplay Guide' && (card.title || '').startsWith(expected.name + ' —')));
  }
  assert.ok(cards.some(card => card.title === 'Grey Pennon Company — Independent Military Register'));
  assert.ok(POLITICAL_ARCHIVE_CARDS.some(card => card.id === 'independent_deren_kaust' && card.title === 'Deren Kaust — The Muster Steward'));
  assert.equal(POLITICAL_ARCHIVE_CARDS.filter(card => card.id === 'independent_deren_kaust').length, 1);
  for (const id of ['independent_tavian_rusk', 'independent_arven_talm', 'independent_kerran_vale']) {
    assert.equal(POLITICAL_ARCHIVE_CARDS.filter(card => card.id === id).length, 1, `missing or duplicate archive card ${id}`);
  }
});

test('the eleven supplied JPG portraits are the canonical main images across gameplay profile surfaces', () => {
  const expected = new Map([
    ['kerran_vale', 'assets/art/characters/KERRAN VALE — “THE IRON WRIT”.jpg'],
    ['arven_talm', 'assets/art/characters/ARVEN TALM — “THE HEARTH VOICE”.jpg'],
    ['mara_venn', 'assets/art/characters/MARA VENN — “THE GRAIN MEASURE”.jpg'],
    ['aveline_dorr', 'assets/art/characters/AVELINE DORR — “THE HEARTHS’ UNQUIET VOICE”.jpg'],
    ['tavian_rusk', 'assets/art/characters/TAVIAN RUSK — “THE IRON THREAD”.jpg'],
    ['dorrik_vask', 'assets/art/characters/DORRIK VASK — THE IRONVEIN MASTER.jpg'],
    ['halric_sorne', 'assets/art/characters/HALRIC SORNE — FIRST JUSTICIAR OF THE GARAMOV HIGH COURT.jpg'],
    ['rellan_quist', 'assets/art/characters/RELLAN QUIST — “THE LANTERN BROKER”.jpg'],
    ['savin_merrow', 'assets/art/characters/SAVIN MERROW — “THE ROADSIDE ANNALIST”.jpg'],
    ['tavren_sarven', 'assets/art/characters/TAVREN SARVEN — THE KEEPER OF THE HOUSEHOLD.jpg'],
    ['edran_sarven', 'assets/art/characters/EDRAN SARVEN — “THE HEIR OF TWO FIRES”.jpg'],
    ['deren_kaust', 'assets/art/characters/DEREN KAUST — “THE MUSTER STEWARD”.jpg']
  ]);
  for (const [id, path] of expected) {
    const character = CANON_CHARACTERS.find(item => item.id === id);
    assert.ok(character, `missing canonical profile ${id}`);
    assert.equal(character.art, path);
    assert.equal(resolveCharacterIllustratedArt(character), path);
    assert.equal(getPortraitTier(character), 1);

    const markup = getCharacterPortraitMarkup(character, 'portrait-thumb');
    const encodedPath = formatArtUrl(path);
    assert.ok(markup.includes(`data-full-art="${encodedPath}"`), `${id} profile must expose its canonical full image`);
    assert.ok(markup.includes(`src="${encodedPath}"`), `${id} gameplay thumbnail must use its verified source image`);
    if (path.endsWith('.jpg')) {
      assert.ok(!markup.includes('thumbs-extended/'), `${id} must not request a non-existent derived thumbnail`);
      const bytes = readFileSync(new URL('../' + path, import.meta.url));
      assert.deepEqual([...bytes.subarray(0, 2)], [0xff, 0xd8], `${id} asset must be a valid JPEG`);
    } else {
      assert.match(readFileSync(new URL('../' + path, import.meta.url), 'utf8'), /<svg/);
    }
  }
});
