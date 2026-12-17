import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { getDirectedRelationship, recordDirectedRelationshipDelta } from '../game/living-realm.js';
import { ALL_COGNITIVE_NPCS, VOICE_PROFILES } from '../game/npc-dossiers.js';
import { CANON_CHARACTERS, CANON_TOTAL_STORY_CARD_COUNT, ART_ASSETS, STORY_CARDS } from '../game/canon-data.js';
import { CHARACTER_LINEAGE_MAP } from '../game/political-registry.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import { CHRONICLE_DRAMATIS_PERSONAE } from '../game/chronicle-book.js';
import { renderChronicleBookModalHTML } from '../game/ui-book-reader.js';
import { esc } from '../game/ui-chrome.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import { evaluateProposedAIActions, resolveActorAuthority } from '../game/ai-action-validator.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { configureGeminiBridge } from '../game/gemini-bridge.js';
import { TOGRUL_GARAMOV_CANON, TOGRUL_GARAMOV_ID, TOGRUL_GARAMOV_PORTRAIT } from '../game/togrul-garamov-canon.js';

test('Toğrul is one canonical Garamov sibling with the supplied official portrait', () => {
  assert.equal(TOGRUL_GARAMOV_ID, 'togrul_garamov');
  assert.equal(TOGRUL_GARAMOV_CANON.name, 'Toğrul Garamov');
  assert.equal(TOGRUL_GARAMOV_CANON.ageAtCampaignStart, 28);
  assert.equal(TOGRUL_GARAMOV_CANON.ageDifferenceFromEldar, -4);
  assert.deepEqual(TOGRUL_GARAMOV_CANON.parentage, ['Roderan Garamov', 'Duchess Elira Garamov']);
  assert.equal(TOGRUL_GARAMOV_CANON.physicalProfile.heightCm, 204);
  assert.equal(TOGRUL_GARAMOV_CANON.physicalProfile.massKg, 124);
  assert.equal(TOGRUL_GARAMOV_PORTRAIT, ART_ASSETS.characters.togrul);
  assert.ok(fs.existsSync(path.resolve(TOGRUL_GARAMOV_PORTRAIT)), 'Official Toğrul JPG must exist in the repository');
  assert.equal(CANON_CHARACTERS.filter(character => character.id === TOGRUL_GARAMOV_ID).length, 1);
  assert.equal(CANON_TOTAL_STORY_CARD_COUNT, 1010);
  const castCard = STORY_CARDS.find(card => card.id === 6);
  assert.ok(castCard.text.includes('Toğrul Garamov'));
  assert.ok(castCard.text.includes('not a Black Banner member'));
  assert.ok(CHARACTER_LINEAGE_MAP.eldar_garamov.siblings.includes(TOGRUL_GARAMOV_ID));
  assert.ok(CHARACTER_LINEAGE_MAP.serella_garamov.siblings.includes(TOGRUL_GARAMOV_ID));
  assert.deepEqual(CHARACTER_LINEAGE_MAP.togrul_garamov.parents, ['roderan_garamov', 'elira_garamov']);
  assert.deepEqual(CHARACTER_LINEAGE_MAP.togrul_garamov.siblings, ['eldar_garamov', 'serella_garamov']);
  const artManifest = JSON.parse(fs.readFileSync(path.resolve('assets/art/manifest.json'), 'utf8'));
  assert.equal(artManifest.characters['togrul-garamov-the-black-thorn'].path, TOGRUL_GARAMOV_PORTRAIT);
  assert.equal(artManifest.totals.originalArtworks, 240);
  assert.equal(artManifest.totals.jpg, 241);
  assert.equal(artManifest.totals.characters, 108);
  assert.equal(artManifest.characters['eldar-garamov'].path, ART_ASSETS.characters.eldar);
  assert.deepEqual(artManifest.characters['eldar-garamov'].alternatePaths, ['assets/art/characters/eldar-garamov.jpg']);
  assert.equal(artManifest.characters['eldar-garamov'].webp, 'assets/art/thumbs/eldar-garamov.webp');
});

test('Toğrul remains the 100th cognitive NPC in the expanded 106-character registry with principal literary guidance and a non-command voice profile', () => {
  assert.equal(ALL_COGNITIVE_NPCS.length, 106);
  const npc = ALL_COGNITIVE_NPCS.find(character => character.id === TOGRUL_GARAMOV_ID);
  assert.ok(npc);
  assert.equal(npc.role, 'personal_champion');
  assert.equal(VOICE_PROFILES[TOGRUL_GARAMOV_ID].politicalGoal, 'None. He has no ambition for office, independent command or sovereignty; his chosen role is Eldar’s front-line personal champion.');
  const profile = getCharacterLiteraryProfile(TOGRUL_GARAMOV_ID);
  assert.ok(profile);
  assert.ok(profile.canonBoundaries.some(line => /100\/100/.test(line)));
  assert.ok(profile.canonBoundaries.some(line => /Black Banner/.test(line)));
  const personae = CHRONICLE_DRAMATIS_PERSONAE.flatMap(group => group.entries || []);
  const entry = personae.find(person => person.id === TOGRUL_GARAMOV_ID);
  assert.ok(entry);
  assert.equal(entry.art, TOGRUL_GARAMOV_PORTRAIT);
  const bookHtml = renderChronicleBookModalHTML({ tab: 'dramatis' });
  assert.ok(bookHtml.includes('src="./' + esc(TOGRUL_GARAMOV_PORTRAIT) + '"'));
  assert.ok(bookHtml.includes('Toğrul Garamov — The Black Thorn official portrait'));
});

test('Toğrul dossier resolves the official individual portrait and his exclusive Eldar loyalty', () => {
  const sim = new GameSimulation({ seed: 20261215 });
  const brain = new CognitiveNPCBrain(sim.state);
  const character = brain.getCharacter(TOGRUL_GARAMOV_ID);
  assert.equal(character.id, TOGRUL_GARAMOV_ID);
  assert.equal(brain.getRecord(TOGRUL_GARAMOV_ID).loyalty, 100);
  const html = renderCharacterDossierModalHTML(sim, TOGRUL_GARAMOV_ID);
  assert.match(html, /dossier-portrait-img/);
  assert.match(html, /data-portrait-tier="1"/);
  assert.ok(html.includes('data-full-art="./assets/art/characters/To%C4%9Frul'), 'Dossier must resolve Toğrul to the exact official image');
  assert.match(html, /Toğrul Garamov/);
  assert.match(html, /The Black Thorn/);
});

test('Toğrul to Eldar loyalty stays 100/100 after a hostile relationship delta and is not copied to the reverse edge', () => {
  const sim = new GameSimulation({ seed: 20261216 });
  const forward = getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov');
  assert.equal(forward.loyalty, 100);
  recordDirectedRelationshipDelta(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov', {
    trust: -25,
    loyalty: -100,
    affection: -20
  }, { label: 'Hostile simulation regression probe', delta: -50 });
  assert.equal(getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov').loyalty, 100);
  assert.equal(sim.state.npcMemories[TOGRUL_GARAMOV_ID].loyalty, 100);
  const reverse = getDirectedRelationship(sim.state, 'eldar_garamov', TOGRUL_GARAMOV_ID);
  assert.notEqual(reverse.fromId, TOGRUL_GARAMOV_ID);
  const sisterEdge = getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'serella_garamov');
  assert.equal(sisterEdge.loyalty, 42, 'Toğrul must not begin with 100/100 loyalty to anyone except Eldar');
  const serellaFear = getDirectedRelationship(sim.state, 'serella_garamov', TOGRUL_GARAMOV_ID);
  assert.equal(serellaFear.fear, TOGRUL_GARAMOV_CANON.reputation.firstContactFear, 'Everyone other than Eldar begins with fear of Toğrul’s reputation');
  const cedricFear = getDirectedRelationship(sim.state, 'cedric_ravenshield', TOGRUL_GARAMOV_ID);
  assert.equal(cedricFear.fear, 82);
  const eldarFear = getDirectedRelationship(sim.state, 'eldar_garamov', TOGRUL_GARAMOV_ID);
  assert.equal(eldarFear.fear, 0, 'Eldar is the sole exception to Toğrul’s fear reputation');
});

test('Toğrul loyalty survives NPC memory reset and negative adjustment', () => {
  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  brain.adjustRelations(TOGRUL_GARAMOV_ID, { trust: -12, loyalty: -100, affection: -10 }, 'Regression probe');
  assert.equal(brain.getRecord(TOGRUL_GARAMOV_ID).loyalty, 100);
  brain.clearCharacterMemory(TOGRUL_GARAMOV_ID, { scope: 'full_reset' });
  assert.equal(brain.getRecord(TOGRUL_GARAMOV_ID).loyalty, 100);
  assert.equal(getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov').loyalty, 100);
});

test('Toğrul is a real assault-formation attachment without adding manpower, and his image is loaded for battle rendering', () => {
  const previousImage = globalThis.Image;
  class ImageStub {
    constructor() {
      this.complete = true;
      this.naturalWidth = 640;
      this.naturalHeight = 960;
      this._src = '';
    }
    set src(value) { this._src = value; }
    get src() { return this._src; }
  }
  globalThis.Image = ImageStub;
  try {
    const engine = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420 });
    const championUnit = engine.units.find(unit => unit.namedChampionId === TOGRUL_GARAMOV_ID);
    assert.ok(championUnit);
    assert.equal(championUnit.id, 'p_2');
    assert.equal(championUnit.namedChampionRosterExcluded, true);
    assert.equal(championUnit.men, championUnit.maxMen);
    assert.equal(engine.units.filter(unit => unit.side === 'player').reduce((sum, unit) => sum + unit.men, 0), 420);
    assert.deepEqual(championUnit.namedChampionContribution, { attackBonusPct: 8, defenseBonusPct: 4, moraleBonus: 4 });
    assert.equal(championUnit.attack, 35);
    assert.equal(championUnit.defense, 27);
    assert.equal(championUnit.morale, 100);
    assert.ok(engine.battleLog.some(line => /Toğrul Garamov/.test(line)));
    assert.ok(engine.togrulChampionPortrait instanceof ImageStub);
    assert.match(engine.togrulChampionPortrait.src, /To%C4%9Frul|Toğrul/);
  } finally {
    if (previousImage === undefined) delete globalThis.Image;
    else globalThis.Image = previousImage;
  }
});

test('Book source and canon archive expose the same official portrait and consistent registry checks', () => {
  const novel = fs.readFileSync(path.resolve('docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.md'), 'utf8');
  const archive = fs.readFileSync(path.resolve('black_warrant_fandom_ultimate.html'), 'utf8');
  assert.ok(novel.includes('Toğrul Garamov'));
  assert.ok(novel.includes('The Black Thorn'));
  const togrulFilename = TOGRUL_GARAMOV_PORTRAIT.split('/').pop()
    .replace(/ /g, '%20')
    .replace(/—/g, '%E2%80%94')
    .replace(/;/g, '%3B')
    .replace(/·/g, '%C2%B7')
    .replace(/'/g, '%27');
  assert.ok(novel.includes(togrulFilename), 'Novel source must link the official Toğrul portrait using its repository filename');
  const togrulChapter = fs.readFileSync(path.resolve('manuscript/character-development/chapters/19-togrul-garamov-the-black-thorn.md'), 'utf8');
  assert.ok(togrulChapter.trim().split(/\s+/).length >= 10001, 'Toğrul viewpoint chapter must meet the 10,001-word minimum');
  assert.ok(fs.readFileSync(path.resolve('manuscript/character-development/chapters/README.md'), 'utf8').includes('19-togrul-garamov-the-black-thorn.md'));
  assert.ok(archive.includes(TOGRUL_GARAMOV_PORTRAIT));
  assert.ok(archive.includes('N.ALL_COGNITIVE_NPCS.length===100'));
  assert.ok(archive.includes('originalArtworks===240'));
});


test('Toğrul cognitive identity carries his actual volatile temperament and Eldar-only restraint authority', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  const brain = new CognitiveNPCBrain(sim.state);
  const character = brain.getCharacter(TOGRUL_GARAMOV_ID);
  const identity = character.cognitiveIdentity;

  assert.equal(identity.violentTemperament.sadism, 96);
  assert.equal(identity.violentTemperament.cruelty, 96);
  assert.equal(identity.violentTemperament.courage, 100);
  assert.equal(identity.violentTemperament.fearlessness, 100);
  assert.equal(identity.violentTemperament.restraint, 24);
  assert.equal(identity.violentTemperament.restraintAuthorityId, 'eldar_garamov');
  assert.match(identity.authorityStance, /Eldar Garamov alone/);

  const insult = brain.evaluateReactionToUtterance(TOGRUL_GARAMOV_ID, 'You are a coward. Kneel.', {
    stanceId: 'sovereign_law',
    currentDay: 1
  });
  assert.equal(insult.intent, 'disrespect');
  assert.ok(insult.deltas.trust <= -8);
  assert.ok(insult.deltas.standing <= -6);
  assert.ok(insult.deltas.resentment >= 9);
  assert.match(insult.reactionNote, /volatile aggression/i);

  const threat = brain.evaluateReactionToUtterance(TOGRUL_GARAMOV_ID, 'I will execute you if you disobey.', {
    stanceId: 'sovereign_law',
    currentDay: 1
  });
  assert.equal(threat.intent, 'threat');
  assert.ok(threat.deltas.trust <= -5);
  assert.ok(threat.deltas.deterrence <= 1);
  assert.ok(threat.deltas.resentment >= 7);
  assert.match(threat.reactionNote, /difficult to intimidate/i);
});

test('Toğrul has no command or ratification authority, even when a caller requests adviser mode', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  const stringAuthority = resolveActorAuthority(sim, TOGRUL_GARAMOV_ID);
  const objectAuthority = resolveActorAuthority(sim, {
    actorId: TOGRUL_GARAMOV_ID,
    actorPolityId: 'garamov_domain',
    recommendOnly: true
  });

  for (const authority of [stringAuthority, objectAuthority]) {
    assert.equal(authority.valid, true);
    assert.equal(authority.authorityLevel, 'personal_champion');
    assert.equal(authority.recommendOnly, false);
  }

  const beforeMusterStage = sim.state.logistics.blackBanner.musterStage;
  const evaluation = evaluateProposedAIActions(sim, [
    { command: 'MUSTER_BANNER', params: { tier: '7d' } }
  ], {
    actorId: TOGRUL_GARAMOV_ID,
    actorPolityId: 'garamov_domain',
    recommendOnly: true
  });

  assert.equal(evaluation.pendingConfirmation.length, 0);
  assert.equal(evaluation.recommendations.length, 0);
  assert.equal(evaluation.rejected.length, 1);
  assert.equal(evaluation.rejected[0].actorId, TOGRUL_GARAMOV_ID);
  assert.equal(evaluation.rejected[0].authorized, false);
  assert.equal(evaluation.rejected[0].canPlayerConfirm, false);
  assert.equal(evaluation.rejected[0].isRecommendation, false);
  assert.equal(sim.state.logistics.blackBanner.musterStage, beforeMusterStage);

  const eldarAuthority = resolveActorAuthority(sim, {
    actorId: 'eldar_garamov',
    actorPolityId: 'garamov_domain'
  });
  assert.equal(eldarAuthority.authorityLevel, 'player_sovereign');
});

test('offline parley turns Toğrul insults and threats into persistent directed relationship changes without breaking loyalty', async () => {
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
  const sim = new GameSimulation({ seed: 20261220 });
  const roleplay = new RoleplayEngine(sim);
  const before = { ...getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov') };
  const beforeMemory = { ...sim.state.npcMemories[TOGRUL_GARAMOV_ID] };

  const insult = await roleplay.submitPlayerMessage(
    TOGRUL_GARAMOV_ID,
    'You are a coward. Kneel.'
  );
  const afterInsult = { ...getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov') };
  const afterInsultMemory = { ...sim.state.npcMemories[TOGRUL_GARAMOV_ID] };

  assert.equal(insult.mode, 'OFFLINE_FALLBACK');
  assert.equal(insult.reactionIntent, 'disrespect');
  assert.match(insult.reactionNote, /volatile aggression/i);
  assert.match(insult.reply, /I heard you, brother/i);
  assert.ok(afterInsult.trust < before.trust);
  assert.ok(afterInsult.rivalry > before.rivalry, 'Directed relationship hostility must increase');
  assert.ok(afterInsultMemory.resentment > beforeMemory.resentment, 'NPC memory resentment must increase');
  assert.equal(afterInsult.loyalty, 100);
  assert.ok(
    sim.state.npcMemories[TOGRUL_GARAMOV_ID].conversationThread.unresolvedGrievances
      .some(item => /open disrespect/i.test(item.note)),
    'Insult must be retained in Toğrul’s persistent conversation grievance record'
  );

  const threat = await roleplay.submitPlayerMessage(
    TOGRUL_GARAMOV_ID,
    'I will execute you if you disobey.'
  );
  const afterThreat = { ...getDirectedRelationship(sim.state, TOGRUL_GARAMOV_ID, 'eldar_garamov') };
  const afterThreatMemory = { ...sim.state.npcMemories[TOGRUL_GARAMOV_ID] };

  assert.equal(threat.mode, 'OFFLINE_FALLBACK');
  assert.equal(threat.reactionIntent, 'threat');
  assert.match(threat.reactionNote, /difficult to intimidate/i);
  assert.match(threat.reply, /Threats do not make me step back, brother/i);
  assert.ok(afterThreat.trust < afterInsult.trust);
  assert.ok(afterThreat.rivalry > afterInsult.rivalry, 'Second hostile interaction must increase directed rivalry again');
  assert.ok(afterThreatMemory.resentment > afterInsultMemory.resentment, 'Second hostile interaction must increase persistent resentment again');
  assert.equal(afterThreat.loyalty, 100);
});
