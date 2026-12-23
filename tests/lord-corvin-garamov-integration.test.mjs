import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { DILEMMA_EVENTS, STORY_ARC_CHAINS, pickNextTriggeredDilemma, resolveDynamicDilemmaEvent } from '../game/events-deck.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { CORVIN_GARAMOV_ID, CORVIN_GARAMOV_CHARACTER, CORVIN_GARAMOV_PORTRAIT } from '../game/lord-corvin-garamov-canon.js';
import { getAuthoritativeCharacter, getCharacterCapabilities, SUPPLEMENTAL_COGNITIVE_NPCS } from '../game/npc-dossiers.js';
import { ART_ASSETS, CANON_CHARACTERS } from '../game/canon-data.js';
import { CHARACTER_LINEAGE_MAP } from '../game/political-registry.js';
import { PERSISTENT_PRINCIPAL_IDS, PRINCIPAL_MEMORY_PROFILES } from '../game/persistent-npc-memory.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { selectSettlementPresence, selectCharacterDossier } from '../game/selectors/world-intelligence.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import { GARAMOV_DAY_ONE_PHASE_ONE_ROSTER, GARAMOV_DAY_ONE_PHASE_TWO_ROSTER } from '../game/garamov-second-founding-canon.js';

test('Lord Corvin Garamov is integrated as a supplemental external NPC without changing the Keep roster', () => {
  assert.equal(CORVIN_GARAMOV_ID, 'corvin_garamov');
  assert.equal(CORVIN_GARAMOV_CHARACTER.locationId, 'rimegard');
  assert.equal(CORVIN_GARAMOV_CHARACTER.role, 'collateral_noble');
  assert.equal(CORVIN_GARAMOV_CHARACTER.age, undefined);
  assert.equal(CORVIN_GARAMOV_PORTRAIT, 'assets/art/characters/Lord Corvin Garamov, a collateral noble of House Garamov and private political petitioner who holds no formal office, epithet, or military command..jpg');
  assert.equal(CORVIN_GARAMOV_CHARACTER.art, CORVIN_GARAMOV_PORTRAIT);
  assert.equal(ART_ASSETS.characters.corvinGaramov, CORVIN_GARAMOV_PORTRAIT);
  assert.equal(CANON_CHARACTERS.some(c => c.id === CORVIN_GARAMOV_ID), false);
  assert.ok(SUPPLEMENTAL_COGNITIVE_NPCS.some(c => c.id === CORVIN_GARAMOV_ID));
  assert.equal(getAuthoritativeCharacter(CORVIN_GARAMOV_ID).name, 'Lord Corvin Garamov');
  const capabilities = getCharacterCapabilities(CORVIN_GARAMOV_ID);
  assert.equal(capabilities.registryTier, 'supplemental_external');
  assert.equal(capabilities.hasCognitiveProfile, true);
  assert.equal(capabilities.hasPersistentMemory, true);
  assert.equal(capabilities.canFullParley, true);
  assert.equal(capabilities.canAutonomousDecide, false);
  assert.ok(CHARACTER_LINEAGE_MAP[CORVIN_GARAMOV_ID]);
  assert.deepEqual(CHARACTER_LINEAGE_MAP[CORVIN_GARAMOV_ID].parents, []);
  assert.ok(PERSISTENT_PRINCIPAL_IDS.includes(CORVIN_GARAMOV_ID));
  assert.ok(PRINCIPAL_MEMORY_PROFILES[CORVIN_GARAMOV_ID].autobiographical.some(m => /crisis remains unspecified/i.test(m.summary)));
  assert.ok(getCharacterLiteraryProfile(CORVIN_GARAMOV_ID));

  const sim = new GameSimulation({ seed: 20261223 });
  assert.equal(GARAMOV_DAY_ONE_PHASE_ONE_ROSTER.length + GARAMOV_DAY_ONE_PHASE_TWO_ROSTER.length, 40);
  assert.ok(!GARAMOV_DAY_ONE_PHASE_ONE_ROSTER.includes(CORVIN_GARAMOV_ID));
  assert.ok(!GARAMOV_DAY_ONE_PHASE_TWO_ROSTER.includes(CORVIN_GARAMOV_ID));
  const brain = new CognitiveNPCBrain(sim.state);
  assert.equal(brain.getCharacter(CORVIN_GARAMOV_ID).name, 'Lord Corvin Garamov');
  assert.match(brain.getCharacter(CORVIN_GARAMOV_ID).voice, /cultured, controlled/i);
  const memory = brain.getRecord(CORVIN_GARAMOV_ID);
  assert.equal(memory.trust, 58);
  assert.equal(memory.standing, 42);
  assert.equal(memory.deterrence, 86);
  assert.equal(memory.respect, 65);
  assert.equal(memory.loyalty, 52);
  assert.equal(memory.affection, 38);
  assert.equal(memory.resentment, 64);

  const presence = selectSettlementPresence(sim, 'rimegard');
  const card = presence.present.find(c => c.id === CORVIN_GARAMOV_ID);
  assert.ok(card, 'Corvin must appear in Rimegard Court & Figures Present');
  assert.equal(card.role, 'collateral_noble');
  assert.match(card.currentActivity, /Private Courtly Petition/i);
  assert.equal(selectSettlementPresence(sim, 'blackthorne_keep').present.some(c => c.id === CORVIN_GARAMOV_ID), false);

  const dossier = selectCharacterDossier(sim, CORVIN_GARAMOV_ID);
  assert.equal(dossier.character.id, CORVIN_GARAMOV_ID);
  const tree = buildFamilyTreeModel(sim.state).lineages.garamov;
  const node = tree.nodes.find(n => n.id === CORVIN_GARAMOV_ID);
  assert.ok(node);
  assert.equal(node.successionRank, 'Not Ranked · Parentage Unresolved');
  assert.equal(tree.edges.some(edge => edge.from === CORVIN_GARAMOV_ID || edge.to === CORVIN_GARAMOV_ID), false);
});


test('Corvin literary journey and three-stage Rimegard political chain are playable, bounded, and persistent', () => {
  const profile = getCharacterLiteraryProfile(CORVIN_GARAMOV_ID);
  assert.equal(profile.expandedJourney.document, 'manuscript/character-development/expanded-journeys/39-the-measure-of-access.md');
  assert.ok(profile.behavioralAxes?.publicMask);
  assert.equal(profile.behavioralAxes?.moralBoundary.includes('frontier'), true);
  assert.ok(profile.unspokenLedger.some(item => /private crisis remains private/i.test(item)));
  assert.ok(profile.materialDecisionRules.some(item => /maintenance/i.test(item)));
  assert.ok(profile.adversarialFailureModes.some(item => /fail/i.test(item)));

  const chain = STORY_ARC_CHAINS.find(item => item.id === 'corvin_measure_of_access');
  assert.deepEqual(chain.stages, [
    'evt_corvin_measure_1_audience',
    'evt_corvin_measure_2_verbal_truce',
    'evt_corvin_measure_3_cost_and_authority'
  ]);
  const stages = chain.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
  assert.ok(stages.every(Boolean));
  assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
  assert.ok(stages.every(event => event.requiredLocationId === 'rimegard'));
  assert.deepEqual(stages.map(event => event.minDay), [1, 5, 9]);
  assert.ok(stages.every(event => event.choices.length === 3));
  assert.ok(stages.every(event => event.choices.every(choice => choice.effects.npcDelta?.id === CORVIN_GARAMOV_ID)));
  assert.ok(stages.every(event => event.choices.every(choice =>
    !choice.effects.routeDelta && !choice.effects.treasurySM && !choice.effects.settlementDelta &&
    !choice.effects.institutionDelta && !choice.effects.domainOperationDelta
  )), 'hearing and review flags must not secretly authorize construction, spending, or territorial change');

  const sim = new GameSimulation({ seed: 20261224 });
  const firstStage = stages[0];
  assert.notEqual(pickNextTriggeredDilemma(sim.state)?.id, firstStage.id,
    'Corvin’s Rimegard petition must not trigger while the player is elsewhere');
  sim.state.logistics.playerParty.locationId = 'rimegard';
  assert.equal(pickNextTriggeredDilemma(sim.state)?.id, firstStage.id,
    'the first stage should appear when the player is physically at Rimegard');

  const treasuryBefore = sim.state.economy.treasurySM;
  const routesBefore = JSON.stringify(sim.state.livingRealm.tradeRoutes);
  const permitsBefore = JSON.stringify(sim.state.politics.domainPermits || []);
  const resolve = (event, choiceId) => {
    sim.state.politics.activeDilemma = resolveDynamicDilemmaEvent(event, sim.state);
    const accepted = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: event.id, choiceId });
    return { accepted, result: sim.getLastCommandResult() };
  };

  const firstResolution = resolve(firstStage, 'hear_private_petition');
  assert.equal(firstResolution.accepted, true);
  assert.equal(firstResolution.result.status, 'applied');
  assert.equal(sim.state.politics.storyFlags.flag_corvin_audience_heard, true);
  assert.equal(sim.state.npcMemories[CORVIN_GARAMOV_ID].trust, 61);
  assert.equal(sim.state.npcMemories[CORVIN_GARAMOV_ID].standing, 44);

  sim.state.meta.totalDaysElapsed = 4;
  const secondStage = resolveDynamicDilemmaEvent(stages[1], sim.state);
  assert.match(secondStage.summary, /heard privately/i);
  const secondResolution = resolve(stages[1], 'request_written_case');
  assert.equal(secondResolution.accepted, true);
  assert.equal(secondResolution.result.status, 'applied');
  assert.equal(sim.state.politics.storyFlags.flag_corvin_terms_written, true);
  assert.equal(sim.state.npcMemories[CORVIN_GARAMOV_ID].trust, 64);

  sim.state.meta.totalDaysElapsed = 8;
  const thirdStage = resolveDynamicDilemmaEvent(stages[2], sim.state);
  assert.match(thirdStage.summary, /written reasoning/i);
  const thirdResolution = resolve(stages[2], 'authorize_nonbinding_costed_review');
  assert.equal(thirdResolution.accepted, true);
  assert.equal(thirdResolution.result.status, 'applied');
  assert.equal(sim.state.politics.storyFlags.flag_corvin_outcome_review_only, true);
  assert.equal(sim.state.npcMemories[CORVIN_GARAMOV_ID].trust, 68);
  assert.equal(sim.state.npcMemories[CORVIN_GARAMOV_ID].standing, 49);

  assert.equal(sim.state.economy.treasurySM, treasuryBefore);
  assert.equal(JSON.stringify(sim.state.livingRealm.tradeRoutes), routesBefore);
  assert.equal(JSON.stringify(sim.state.politics.domainPermits || []), permitsBefore);
  assert.ok(sim.state.chronicleLog.some(entry => /non-binding review/i.test(entry.text || entry.description || '')),
    'the final decision must survive in the Chronicle');
});
