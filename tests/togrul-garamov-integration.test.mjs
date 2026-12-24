import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { getDirectedRelationship, recordDirectedRelationshipDelta, runNpcSocialSimulationPass } from '../game/living-realm.js';
import { getTogrulKaelBondGuidance, ensureTogrulKaelBrotherhoodState, recordTogrulKaelSharedExperience } from '../game/togrul-kael-brotherhood.js';
import { ALL_COGNITIVE_NPCS, VOICE_PROFILES } from '../game/npc-dossiers.js';
import { CANON_CHARACTERS, CANON_TOTAL_STORY_CARD_COUNT, ART_ASSETS, STORY_CARDS } from '../game/canon-data.js';
import { CHARACTER_LINEAGE_MAP } from '../game/political-registry.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import { CHRONICLE_DRAMATIS_PERSONAE } from '../game/chronicle-book.js';
import { renderChronicleBookModalHTML } from '../game/ui-book-reader.js';
import { esc } from '../game/ui-chrome.js';
import { TacticalBattleEngine, resolveTogrulBattleAvailability, resolveTogrulBattlePresence } from '../game/tactical-battle.js';
import { evaluateProposedAIActions, resolveActorAuthority } from '../game/ai-action-validator.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { configureGeminiBridge, buildCognitivePromptPacket, synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import { TOGRUL_GARAMOV_CANON, TOGRUL_GARAMOV_ID, TOGRUL_GARAMOV_PORTRAIT } from '../game/togrul-garamov-canon.js';

test('Toğrul is one canonical Garamov sibling with the supplied official portrait', () => {
  assert.equal(TOGRUL_GARAMOV_ID, 'togrul_garamov');
  assert.equal(TOGRUL_GARAMOV_CANON.name, 'Toğrul Garamov');
  assert.equal(TOGRUL_GARAMOV_CANON.ageAtCampaignStart, 28);
  assert.equal(TOGRUL_GARAMOV_CANON.ageDifferenceFromEldar, -4);
  assert.deepEqual(TOGRUL_GARAMOV_CANON.parentage, ['Roderan Garamov', 'Elira Garamov']);
  const ageAnchors = new Map(TOGRUL_GARAMOV_CANON.chronology.map(item => [item.anchor, item]));
  assert.equal(ageAnchors.get('Eldar age 15')?.togrulAge, 11);
  assert.match(ageAnchors.get('Eldar age 15')?.fact || '', /King Arveth II and Lord Marshal Bastian Harrow jointly betray safe conduct under a truce flag and order Roderan’s public execution at Frostgate Outer Hall/);
  assert.equal(ageAnchors.get('Eldar age 20')?.togrulAge, 16);
  assert.equal(ageAnchors.get('Eldar age 24')?.togrulAge, 20);
  assert.match(ageAnchors.get('Eldar age 24')?.fact || '', /Kael Draven, aged twenty-seven/);
  assert.equal(ageAnchors.get('Eldar age 25')?.togrulAge, 21);
  assert.equal(ageAnchors.get('Eldar age 27')?.togrulAge, 23);
  assert.equal(ageAnchors.get('Campaign Day 1')?.togrulAge, 28);
  assert.equal(TOGRUL_GARAMOV_CANON.physicalProfile.heightCm, 204);
  assert.equal(TOGRUL_GARAMOV_CANON.physicalProfile.massKg, 124);
  assert.equal(TOGRUL_GARAMOV_PORTRAIT, ART_ASSETS.characters.togrul);
  assert.ok(fs.existsSync(path.resolve(TOGRUL_GARAMOV_PORTRAIT)), 'Official Toğrul JPG must exist in the repository');
  assert.equal(CANON_CHARACTERS.filter(character => character.id === TOGRUL_GARAMOV_ID).length, 1);
  assert.equal(CANON_TOTAL_STORY_CARD_COUNT, 1025);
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
  assert.equal(artManifest.totals.supplementalCharacterProfilePortraits, 13);
  assert.equal(artManifest.totals.jpg, 254 + Object.keys(artManifest.additionalCharacterPortraits || {}).length);
  assert.equal(artManifest.totals.characters, 108);
  assert.equal(artManifest.characters['eldar-garamov'].path, ART_ASSETS.characters.eldar);
  assert.deepEqual(artManifest.characters['eldar-garamov'].alternatePaths, ['assets/art/characters/eldar-garamov.jpg']);
  assert.equal(artManifest.characters['eldar-garamov'].webp, 'assets/art/thumbs/eldar-garamov.webp');
});

test('Toğrul remains a canonical Garamov sibling in the expanded 137-character registry with principal literary guidance and a non-command voice profile', () => {
  assert.equal(ALL_COGNITIVE_NPCS.length, 139);
  const npc = ALL_COGNITIVE_NPCS.find(character => character.id === TOGRUL_GARAMOV_ID);
  assert.ok(npc);
  assert.equal(npc.role, 'personal_champion');
  assert.equal(VOICE_PROFILES[TOGRUL_GARAMOV_ID].politicalGoal, 'None. He has no ambition for office, independent command or sovereignty; his chosen role is Eldar’s front-line personal champion.');
  const profile = getCharacterLiteraryProfile(TOGRUL_GARAMOV_ID);
  assert.ok(profile);
  assert.ok(profile.canonBoundaries.some(line => /100\/100/.test(line)));
  assert.ok(profile.canonBoundaries.some(line => /Black Banner/.test(line)));
  assert.ok(profile.arcStages.some(stage => /witness account/i.test(stage)), 'Literary guidance must include the new intimidation-consequence arc');
  assert.ok(profile.arcStages.some(stage => /Darian/i.test(stage)), 'Literary guidance must retain the player-contingent uncle-nephew scene');
  const expandedJourney = getExpandedCharacterJourney(TOGRUL_GARAMOV_ID);
  const secondVolume = 'manuscript/character-development/expanded-journeys/36-the-man-beyond-the-black-thorn.md';
  assert.ok(expandedJourney.supplementalStoryCycleDocuments.includes(secondVolume));
  assert.ok(expandedJourney.supplementalHistoryDocuments.includes(secondVolume));
  assert.equal(expandedJourney.supplementalHistoryDocument, secondVolume);
  assert.ok(fs.existsSync(path.resolve(secondVolume)), 'The second Toğrul story volume must exist in the repository');
  const personae = CHRONICLE_DRAMATIS_PERSONAE.flatMap(group => group.entries || []);
  const entry = personae.find(person => person.id === TOGRUL_GARAMOV_ID);
  assert.ok(entry);
  assert.equal(entry.art, TOGRUL_GARAMOV_PORTRAIT);
  const bookHtml = renderChronicleBookModalHTML({ tab: 'dramatis' });
  assert.ok(bookHtml.includes('src="./' + esc(TOGRUL_GARAMOV_PORTRAIT) + '"'));
  assert.ok(bookHtml.includes('Toğrul Garamov — The Black Thorn official portrait'));
});

test('Toğrul canon exposes the full psychological, material, social and combat-readiness invariants', () => {
  assert.match(TOGRUL_GARAMOV_CANON.behavioralModel.dominance, /genuine satisfaction in dominance/i);
  assert.match(TOGRUL_GARAMOV_CANON.behavioralModel.bodilyFeedback, /not general numbness/i);
  assert.ok(TOGRUL_GARAMOV_CANON.materialConstraints.some(item => /narrow stairs.*low doors/i.test(item)));
  assert.ok(TOGRUL_GARAMOV_CANON.socialConsequences.some(item => /false agreement.*omitted details/i.test(item)));
  assert.deepEqual(TOGRUL_GARAMOV_CANON.battleReadiness.requiredChecks, ['present', 'medicallyFit', 'equipped', 'assigned']);
  assert.match(TOGRUL_GARAMOV_CANON.battleReadiness.failureRule, /soldier count/i);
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

test('Toğrul battlefield presence follows location, availability and movement instead of being assumed', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const liveTogrul = sim.state.livingRealm?.characterLives?.togrul_garamov;
  const liveParty = sim.state.logistics?.playerParty;
  const livePartyLocation = liveParty?.locationId || liveParty?.currentNodeId;
  assert.ok(liveTogrul, 'Toğrul must exist in the live campaign character-life state');
  assert.equal(liveTogrul.locationId, 'blackthorne_keep');
  assert.equal(livePartyLocation, 'blackthorne_keep');
  assert.equal(resolveTogrulBattlePresence({ life: liveTogrul, partyLocationId: livePartyLocation }), true,
    'Day 1 Toğrul is present with the Blackthorne party');
  const availableAtParty = { locationId: 'blackthorne_keep', availability: 'available', travelStatus: 'stationary' };
  assert.equal(resolveTogrulBattlePresence({ life: availableAtParty, partyLocationId: 'blackthorne_keep' }), true);
  assert.equal(resolveTogrulBattlePresence({ life: availableAtParty, partyLocationId: 'greybridge' }), false);
  assert.equal(resolveTogrulBattlePresence({ life: availableAtParty, partyLocationId: 'blackthorne_keep', partyInTransit: true }), false);
  assert.equal(resolveTogrulBattlePresence({ life: { ...availableAtParty, travelStatus: 'travelling' }, partyLocationId: 'blackthorne_keep' }), false);
  assert.equal(resolveTogrulBattlePresence({ life: { ...availableAtParty, travelStatus: 'traveling' }, partyLocationId: 'blackthorne_keep' }), false,
    'the Living Realm uses the exact travelStatus value traveling');
  assert.equal(resolveTogrulBattlePresence({ life: { ...availableAtParty, availability: 'unavailable_travel' }, partyLocationId: 'blackthorne_keep' }), false,
    'the Living Realm marks an active journey as unavailable_travel');
  assert.equal(resolveTogrulBattlePresence({ life: { ...availableAtParty, availability: 'medical_recovery' }, partyLocationId: 'blackthorne_keep' }), false);
  assert.equal(resolveTogrulBattlePresence({ life: null, partyLocationId: 'blackthorne_keep' }), false);
  assert.equal(resolveTogrulBattlePresence({ life: null, partyLocationId: 'greybridge', explicitlyPresent: true }), true);
  assert.equal(resolveTogrulBattlePresence({ life: availableAtParty, partyLocationId: 'blackthorne_keep', explicitlyPresent: false }), false);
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
    const engine = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420, togrulPresent: true });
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

test('an absent Toğrul grants no named-champion bonus and adds no manpower', () => {
  const engine = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420, togrulPresent: false });
  const breach = engine.units.find(unit => unit.id === 'p_2');
  assert.ok(breach);
  assert.equal(engine.togrulPresent, false);
  assert.equal(breach.namedChampionId, undefined);
  assert.equal(breach.namedChampionRosterExcluded, undefined);
  assert.equal(breach.namedChampionContribution, null);
  assert.equal(breach.name, '2nd Nightfall Breach');
  assert.equal(engine.units.filter(unit => unit.side === 'player').reduce((sum, unit) => sum + unit.men, 0), 420);
  assert.equal(engine.togrulChampionPortrait, null);
});

test('Toğrul combat attachment is gated by presence, medical clearance, equipment and assignment without changing manpower', () => {
  assert.equal(resolveTogrulBattleAvailability(null, true).available, true, 'the established Frostgate attachment remains backward-compatible');
  assert.equal(resolveTogrulBattleAvailability(null, false).available, false, 'unrecorded presence elsewhere must not be assumed');
  const blockedStates = [
    { present: false, medicallyFit: true, equipped: true, assigned: true },
    { present: true, medicallyFit: false, equipped: true, assigned: true },
    { present: true, medicallyFit: true, equipped: false, assigned: true },
    { present: true, medicallyFit: true, equipped: true, assigned: false },
    { present: true, medicallyFit: true, equipped: true, assigned: true, recoveryDaysRemaining: 2 },
    { present: true, medicallyFit: true, equipped: true, assigned: true, medicalRestrictionActive: true },
    { present: true, medicallyFit: true, equipped: true, assigned: true, weaponServiceable: false },
    { present: true, medicallyFit: true, equipped: true, assigned: true, armourServiceable: false }
  ];
  for (const readiness of blockedStates) {
    const engine = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420, togrulReadiness: readiness });
    const champion = engine.units.find(unit => unit.namedChampionId === TOGRUL_GARAMOV_ID);
    const assault = engine.units.find(unit => unit.id === 'p_2');
    assert.equal(champion, undefined, JSON.stringify(readiness));
    assert.equal(assault.namedChampionContribution, null);
    assert.equal(assault.namedChampionRosterExcluded, undefined);
    assert.equal(assault.attack, 32);
    assert.equal(assault.defense, 26);
    assert.equal(engine.units.filter(unit => unit.side === 'player').reduce((sum, unit) => sum + unit.men, 0), 420);
    assert.ok(engine.battleLog.some(line => /Toğrul Garamov is not attached/.test(line)));
  }
  const ordinaryBattle = new TacticalBattleEngine({ scenarioId: 'skeld_coastal_harbour', playerStrength: 420 });
  assert.equal(ordinaryBattle.units.some(unit => unit.namedChampionId === TOGRUL_GARAMOV_ID), false,
    'a battle outside the established Frostgate attachment requires an explicit readiness snapshot');
  const explicitlyAssigned = new TacticalBattleEngine({
    scenarioId: 'skeld_coastal_harbour',
    playerStrength: 420,
    togrulReadiness: { present: true, medicallyFit: true, equipped: true, assigned: true },
    togrulPresent: true
  });
  assert.ok(explicitlyAssigned.units.some(unit => unit.namedChampionId === TOGRUL_GARAMOV_ID));
  assert.equal(explicitlyAssigned.units.filter(unit => unit.side === 'player').reduce((sum, unit) => sum + unit.men, 0), 420);
});

test('Toğrul companion biography and canon archive expose the official portrait and consistent registry checks', () => {
  // Toğrul is documented in his dedicated companion biography and registered viewpoint chapter;
  // do not require an unapproved insertion into the separate Book I source manuscript.
  const biography = fs.readFileSync(path.resolve('manuscript/eldar-garamov/togrul-garamov-the-black-thorn.md'), 'utf8');
  const archive = fs.readFileSync(path.resolve('black_warrant_fandom_ultimate.html'), 'utf8');
  assert.ok(biography.includes('Toğrul Garamov'));
  assert.ok(biography.includes('The Black Thorn'));
  assert.ok(biography.includes(TOGRUL_GARAMOV_PORTRAIT));
  assert.ok(fs.existsSync(TOGRUL_GARAMOV_PORTRAIT), 'Official Toğrul portrait must exist at its canon path');
  const togrulChapter = fs.readFileSync(path.resolve('manuscript/character-development/chapters/19-togrul-garamov-the-black-thorn.md'), 'utf8');
  assert.ok(togrulChapter.trim().split(/\s+/).length >= 10001, 'Toğrul viewpoint chapter must meet the 10,001-word minimum');
  assert.ok(fs.readFileSync(path.resolve('manuscript/character-development/chapters/README.md'), 'utf8').includes('19-togrul-garamov-the-black-thorn.md'));
  assert.ok(archive.includes(TOGRUL_GARAMOV_PORTRAIT));
  assert.ok(archive.includes('N.ALL_COGNITIVE_NPCS.length===139'));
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


test('Toğrul and Kael are chosen brothers, not blood or adoptive kin, with emotionless voices and unchanged stats, appearances and offices', () => {
  const sim = new GameSimulation({ seed: 20261217 });
  const brain = new CognitiveNPCBrain(sim.state);
  const togrul = brain.getCharacter('togrul_garamov');
  const kael = brain.getCharacter('kael_draven');
  const bond = getTogrulKaelBondGuidance('togrul_garamov', sim.state);

  assert.equal(bond.kinship, 'Brothers by choice; neither blood-related nor adoptive kin.');
  assert.equal(bond.bloodRelation, false);
  assert.equal(bond.adoptiveRelation, false);
  assert.equal(bond.firstMeeting.status, 'established');
  assert.equal(bond.firstMeeting.eventId, 'widows_notch_stair_of_fourteen');
  assert.match(bond.firstMeeting.chronology, /Eldar age 24; Toğrul age 20; Kael age 27/);
  assert.equal(bond.canonicalSharedHistory.length, 11);
  assert.equal(bond.definingSacrifices.length, 6);
  assert.ok(bond.canonicalSharedHistory.some(event => /Veyr and Salk/.test(event.opposition)));
  assert.ok(bond.canonicalSharedHistory.some(event => /Veiled Court/.test(event.opposition)));
  assert.ok(bond.canonicalSharedHistory.some(event => /Teren Vask and Miraq Dorr/.test(event.opposition)));
  assert.ok(bond.canonicalSharedHistory.some(event => /Duke Roderic Vael/.test(event.opposition)));
  assert.ok(bond.canonicalSharedHistory.some(event => /Marshal Severan Korr/.test(event.opposition)));
  assert.ok(bond.canonicalSharedHistory.some(event => /Kharven Sorn/.test(event.opposition)));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_twelve_through_the_gate'));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_polehammer_left_in_the_snow'));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_captains_honest_report'));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_last_man_across_the_span'));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_enemy_he_did_not_kill'));
  assert.ok(bond.definingSacrifices.some(event => event.sacrificeId === 'the_watch_that_was_not_his'));
  assert.equal(kael.relationshipBond.partnerId, 'togrul_garamov');
  assert.equal(togrul.relationshipBond.partnerId, 'kael_draven');
  assert.match(togrul.affectProfile.presentation, /never smiles, laughs/i);
  assert.match(togrul.affectProfile.painPerception, /no physical pain sensation/i);
  assert.match(togrul.affectProfile.painPerception, /bleeding.*shock.*fatigue/i);
  assert.match(kael.affectProfile.presentation, /emotionally flat/i);
  assert.match(kael.affectProfile.provocation, /deliberate.*dry/i);
  assert.match(VOICE_PROFILES.togrul_garamov.voice, /blank wall/i);
  assert.match(VOICE_PROFILES.togrul_garamov.voice, /never smiles, laughs/i);
  assert.match(VOICE_PROFILES.kael_draven.voice, /never smiles, laughs|does not smile, laugh/i);
  assert.match(VOICE_PROFILES.kael_draven.voice, /dry.*provocation/i);
  assert.doesNotMatch(VOICE_PROFILES.kael_draven.openerAction, /grin|smile/i);
  assert.deepEqual(togrul.attributes, TOGRUL_GARAMOV_CANON.attributes);
  assert.equal(togrul.art, TOGRUL_GARAMOV_PORTRAIT);
  assert.equal(togrul.role, 'personal_champion');
  assert.equal(kael.role, 'officer');
  assert.equal(kael.title, 'The Edge of the Black Banner · Assault Commander');
  assert.equal(kael.art, CANON_CHARACTERS.find(character => character.id === 'kael_draven').art);
  assert.deepEqual(kael.personality, { honour: 84, ambition: 48, cynicism: 46, paranoia: 42, mercy: 40, greed: 8, compactLoyalty: 96 });
  assert.equal(bond.roleSeparation.togrul_garamov.includes('not a Black Banner member'), true);
  assert.equal(bond.roleSeparation.kael_draven.includes('assault commander'), true);
  const dusk = togrul.dailySchedule.find(block => block.timeBlock === 'dusk');
  assert.ok(dusk.participants.includes('kael_draven'));
  assert.ok(dusk.participants.includes('togrul_garamov'));
  assert.doesNotMatch(JSON.stringify(bond), /combatMastery|strength|weaponMastery|heightCm|massKg/i);
});

test('offline dialogue identifies the chosen brotherhood without making either man cheerful', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  const brain = new CognitiveNPCBrain(sim.state);
  const togrul = brain.getCharacter('togrul_garamov');
  const a = buildCognitivePromptPacket({ character:togrul, record:brain.getRecord('togrul_garamov'), simState:sim.state, graph:sim.graph, playerPrompt:'Is Kael Draven your brother by choice?' });
  const ar = synthesizeOfflineDialogue(a);
  assert.equal(ar.reactionIntent, 'chosen_brotherhood_reference');
  assert.match(ar.reply_text, /not my blood.*stands beside me by choice/i);
  assert.equal(ar.emotional_state.primary, 'flat_composure');

  const kael = brain.getCharacter('kael_draven');
  const b = buildCognitivePromptPacket({ character:kael, record:brain.getRecord('kael_draven'), simState:sim.state, graph:sim.graph, playerPrompt:'Is Toğrul your brother by blood or choice?' });
  const br = synthesizeOfflineDialogue(b);
  assert.equal(br.reactionIntent, 'chosen_brotherhood_reference');
  assert.match(br.reply_text, /not my blood.*brother by choice/i);
  assert.equal(br.emotional_state.primary, 'flat_composure');
});

test('real co-located social simulation records a deduplicated Toğrul–Kael memory that survives save/load', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  ensureTogrulKaelBrotherhoodState(sim.state);
  const lives = sim.state.livingRealm.characterLives;
  assert.ok(lives.togrul_garamov && lives.kael_draven);
  for (const [id, life] of Object.entries(lives)) {
    life.locationId = (id === 'togrul_garamov' || id === 'kael_draven') ? 'blackthorne_keep' : ('isolated_' + id);
    life.autonomouslyControlled = id === 'togrul_garamov' || id === 'kael_draven';
    life.travelStatus = 'stationary';
  }
  const pass = runNpcSocialSimulationPass(sim.state, sim.graph);
  assert.equal(pass.encountersCount, 1);
  assert.deepEqual(new Set(pass.encounters[0].participantIds), new Set(['kael_draven', 'togrul_garamov']));
  assert.match(pass.encounters[0].summary, /dry provocation received no visible reaction/i);
  const bond = sim.state.meta.togrulKaelBrotherhood;
  assert.equal(bond.sharedEvents.length, 1);
  assert.equal(bond.sharedEvents[0].eventId, pass.encounters[0].id);
  assert.equal(bond.sharedEvents[0].source, 'living_realm_social_simulation');
  assert.equal(bond.sharedEvents[0].provenance, 'direct_experience');
  const duplicate = recordTogrulKaelSharedExperience(sim.state, {
    eventId: pass.encounters[0].id, day:pass.encounters[0].day, kind:'shared_social_encounter',
    summary:pass.encounters[0].summary, source:'living_realm_social_simulation',
    provenance:'direct_experience', participantIds:pass.encounters[0].participantIds
  });
  assert.equal(duplicate.recorded, false);
  assert.equal(duplicate.duplicate, true);
  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 20261219 });
  restored.importSnapshot(snapshot);
  assert.deepEqual(restored.state.meta.togrulKaelBrotherhood, bond);
});
