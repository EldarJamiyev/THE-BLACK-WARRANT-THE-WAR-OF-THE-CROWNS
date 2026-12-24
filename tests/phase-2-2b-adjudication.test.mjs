import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  SAVE_SCHEMA_VERSION,
  getDirectedRelationship,
  runAutonomousNpcDecisionPass
} from '../game/living-realm.js';

const CAMPAIGN_SEED = 2_301_201;
const VeyraEmergencyEventId = 'evt_veyra_broken_granaries';

function resolveSelectedStage(simulation, expectedEventId, choiceIndex) {
  const event = pickNextTriggeredDilemma(simulation.state);
  assert.ok(event, 'The real event selector must return the eligible story stage.');
  assert.equal(event.id, expectedEventId, 'The real event selector must choose the expected arc stage.');
  assert.ok(event.choices[choiceIndex], expectedEventId + ' must expose branch ' + choiceIndex);

  simulation.state.politics.activeDilemma = event;
  simulation.state.meta.paused = true;
  const choice = event.choices[choiceIndex];
  const accepted = simulation.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: choice.id
  });
  const result = simulation.getLastCommandResult();

  assert.equal(accepted, true, expectedEventId + '/' + choice.id + ' must be accepted by the authoritative command path.');
  assert.equal(result?.type, 'RESOLVE_DILEMMA');
  assert.equal(result?.status, 'applied', 'A story branch counts only after an applied engine command.');
  assert.equal(simulation.state.politics.activeDilemma, null);

  return { event, choice, result };
}

function restoreSimulation(simulation) {
  const snapshot = simulation.exportSnapshot();
  const parsed = JSON.parse(snapshot);
  assert.equal(parsed.meta.schemaVersion, SAVE_SCHEMA_VERSION, 'Phase 2.2B must remain compatible with active save schema.');
  const restored = new GameSimulation({ seed: parsed.meta.seed });
  restored.loadFromSnapshot(snapshot);
  assert.equal(restored.state.meta.rngCalls, parsed.meta.rngCalls);
  assert.equal(restored.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  return restored;
}

function isolateStoryChain(chain) {
  const simulation = new GameSimulation({ seed: CAMPAIGN_SEED });
  const chainIds = new Set(chain.stages);
  simulation.state.politics.resolvedEventIds = DILEMMA_EVENTS
    .map(event => event.id)
    .filter(eventId => !chainIds.has(eventId));
  if (!simulation.state.politics.resolvedEventIds.includes(VeyraEmergencyEventId)) {
    simulation.state.politics.resolvedEventIds.push(VeyraEmergencyEventId);
  }
  simulation.state.politics.storyFlags = {};
  simulation.state.politics.authoredEventOutcomes = {};
  simulation.state.politics.lastEventDay = 0;
  simulation.state.politics.activeDilemma = null;
  simulation.state.meta.paused = false;
  const firstStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[0]);
  for (const flag of firstStage?.requiresFlag || []) simulation.state.politics.storyFlags[flag] = true;
  if (firstStage?.requiredLocationId) {
    simulation.state.logistics.playerParty.locationId = firstStage.requiredLocationId;
  }
  // This is a test fixture for command affordability, not a simulated campaign result.
  simulation.state.economy.treasurySM = 1_000_000;
  return simulation;
}

function moveToNextSelectionWindow(simulation, previousResolutionDay, nextStage) {
  simulation.state.meta.totalDaysElapsed = Math.max(
    previousResolutionDay + 1,
    Number(nextStage.minDay || 1) - 1
  );
  simulation.state.politics.lastEventDay = previousResolutionDay;
  if (nextStage.requiredLocationId) {
    simulation.state.logistics.playerParty.locationId = nextStage.requiredLocationId;
  }
  simulation.state.politics.activeDilemma = null;
  simulation.state.meta.paused = false;
}

function runCassianAmbitionPass(usurpationWeight) {
  const simulation = new GameSimulation({ seed: 2_301_202 });
  const agents = simulation.state.livingRealm.npcAgents;
  const cassian = agents.cassian_garamov;
  assert.ok(cassian, 'Cassian must exist as an authoritative autonomous agent.');

  const goal = cassian.goalStack.find(item => item.id === 'usurpation');
  assert.ok(goal, 'Cassian must retain the authored usurpation goal.');
  goal.weight = usurpationWeight;

  Object.assign(cassian.traitVector, {
    ambition: 60,
    paranoia: 82,
    honor: 34
  });
  cassian.lastActionDay = -10;
  cassian.lastActionType = null;
  cassian.actionHistory = [];

  // Hold all unrelated agents out of this single-pass comparison. The compared copies
  // differ only in Cassian's authored goal priority.
  const agentOrder = Object.keys(agents);
  const cassianIndex = agentOrder.indexOf('cassian_garamov');
  assert.ok(cassianIndex >= 0);
  const currentDay = ((5 - (cassianIndex % 5)) % 5) || 5;
  simulation.state.meta.totalDaysElapsed = currentDay - 1;
  for (const agent of Object.values(agents)) {
    if (agent.id !== 'cassian_garamov') agent.lastActionDay = currentDay;
  }

  simulation.state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure = 42;
  const relationship = getDirectedRelationship(simulation.state, 'cassian_garamov', 'eldar_garamov');
  relationship.loyalty = 35;

  // Keep the comparison focused on the NPC's actual goal-driven court action,
  // not unrelated inter-NPC alliance or rivalry candidates.
  for (const [key, edge] of Object.entries(simulation.state.livingRealm.directedRelationships)) {
    if (edge.fromId === 'cassian_garamov' && edge.toId !== 'eldar_garamov') {
      delete simulation.state.livingRealm.directedRelationships[key];
    }
  }

  const relationshipBefore = {
    loyalty: relationship.loyalty,
    rivalry: relationship.rivalry
  };
  const pass = runAutonomousNpcDecisionPass(
    simulation.state,
    simulation.graph,
    () => 0.5
  );
  const actor = simulation.state.livingRealm.npcAgents.cassian_garamov;

  return {
    simulation,
    pass,
    actionType: actor.lastActionType,
    reasoning: actor.lastDecisionReasoning,
    actionHistory: actor.actionHistory,
    relationshipBefore,
    relationshipAfter: getDirectedRelationship(
      simulation.state,
      'cassian_garamov',
      'eldar_garamov'
    ),
    conspiracyPressure: simulation.state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure
  };
}

test('Phase 2.2B: autonomous NPC ambition changes real action selection, relationships and causal records', () => {
  const lowPriority = runCassianAmbitionPass(0);
  const highPriority = runCassianAmbitionPass(100);

  assert.notEqual(
    lowPriority.actionType,
    highPriority.actionType,
    'A material goal-priority change must alter the authoritative autonomous decision.'
  );
  assert.notEqual(lowPriority.actionType, 'FOMENT_CONSPIRACY');
  assert.equal(highPriority.actionType, 'FOMENT_CONSPIRACY');
  assert.ok(highPriority.reasoning.consideredCandidates.some(
    candidate => candidate.actionType === 'FOMENT_CONSPIRACY'
  ));
  assert.ok(highPriority.reasoning.competingGoals.some(
    candidate => candidate.id === 'usurpation' && candidate.weight === 100
  ));
  assert.equal(highPriority.pass.decisionsMade, 1);
  assert.equal(highPriority.pass.emittedEvents.length, 1);
  assert.equal(highPriority.pass.emittedEvents[0].type, 'AUTONOMOUS_CONSPIRACY_MOVE');
  assert.ok(highPriority.actionHistory.some(entry => entry.actionType === 'FOMENT_CONSPIRACY'));
  assert.equal(highPriority.conspiracyPressure, 48);
  assert.notEqual(
    highPriority.relationshipAfter.loyalty,
    highPriority.relationshipBefore.loyalty,
    'Cassian ambition must produce a real directed relationship consequence.'
  );
  assert.notEqual(
    highPriority.relationshipAfter.rivalry,
    highPriority.relationshipBefore.rivalry
  );

  const snapshot = highPriority.simulation.exportSnapshot();
  const restored = new GameSimulation({ seed: 2_301_202 });
  restored.loadFromSnapshot(snapshot);
  const restoredActor = restored.state.livingRealm.npcAgents.cassian_garamov;
  assert.equal(restoredActor.lastActionType, 'FOMENT_CONSPIRACY');
  assert.deepEqual(restoredActor.actionHistory, highPriority.actionHistory);
  assert.ok(restored.state.livingRealm.causalEvents.some(
    event => event.type === 'AUTONOMOUS_CONSPIRACY_MOVE'
      && event.affectedEntities.includes('cassian_garamov')
  ));
  const restoredRelationship = getDirectedRelationship(
    restored.state,
    'cassian_garamov',
    'eldar_garamov'
  );
  assert.deepEqual(
    {
      loyalty: restoredRelationship.loyalty,
      rivalry: restoredRelationship.rivalry
    },
    {
      loyalty: highPriority.relationshipAfter.loyalty,
      rivalry: highPriority.relationshipAfter.rivalry
    },
    'Cassian\'s directed relationship consequences must survive schema-v4 restoration.'
  );
  assert.equal(
    restored.state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure,
    highPriority.conspiracyPressure,
    'The conspiracy-pressure consequence must survive schema-v4 restoration.'
  );
});

test('Phase 2.2B: every existing story chain and each authored branch prerequisite resolves through the live selector and command path', {
  timeout: 120000
}, () => {
  assert.equal(DILEMMA_EVENTS.length, 767, 'The canonical dilemma deck must contain 767 events.');
  assert.equal(
    DILEMMA_EVENTS.reduce((total, event) => total + event.choices.length, 0),
    2_301,
    'The canonical dilemma deck must include all 2,301 choices.'
  );
  assert.equal(STORY_ARC_CHAINS.length, 109);
  const allEventIds = new Set(DILEMMA_EVENTS.map(event => event.id));
  let completedPaths = 0;
  let appliedStages = 0;

  for (const chain of STORY_ARC_CHAINS) {
    assert.equal(chain.stages.length, 3, chain.id + ' must preserve its three canonical stages.');
    const stages = chain.stages.map(eventId => DILEMMA_EVENTS.find(event => event.id === eventId));
    assert.ok(stages.every(Boolean), chain.id + ' must reference three existing authored events.');
    const chainIds = new Set(chain.stages);

    // Neither stage II nor stage III may be selected merely because its date has arrived.
    for (const stageIndex of [1, 2]) {
      const blocked = new GameSimulation({ seed: CAMPAIGN_SEED });
      blocked.state.politics.resolvedEventIds = [...allEventIds]
        .filter(eventId => eventId !== stages[stageIndex].id);
      blocked.state.politics.resolvedEventIds.push(VeyraEmergencyEventId);
      blocked.state.politics.storyFlags = {};
      blocked.state.politics.lastEventDay = 0;
      blocked.state.meta.totalDaysElapsed = Number(stages[stageIndex].minDay || 1) + 2;
      if (stages[stageIndex].requiredLocationId) {
        blocked.state.logistics.playerParty.locationId = stages[stageIndex].requiredLocationId;
      }
      assert.equal(
        pickNextTriggeredDilemma(blocked.state),
        null,
        chain.id + ' stage ' + (stageIndex + 1) + ' must remain locked without its prerequisite flag.'
      );
    }

    // The three branch-aligned paths exercise every choice at every stage, including
    // every branch-specific stage-II and stage-III prerequisite in the 16 authored arcs.
    for (let branch = 0; branch < 3; branch++) {
      let simulation = isolateStoryChain(chain);
      const [stageOne, stageTwo, stageThree] = stages;

      simulation.state.meta.totalDaysElapsed = Number(stageOne.minDay || 1) - 1;
      const first = resolveSelectedStage(simulation, stageOne.id, branch);
      appliedStages++;
      const firstResolutionDay = simulation.state.meta.totalDaysElapsed + 1;

      const firstFlag = first.choice.setsFlag || first.choice.effects?.setsFlag;
      assert.ok(firstFlag, chain.id + ' stage I branch ' + branch + ' must record its authored progression flag.');
      assert.equal(simulation.state.politics.storyFlags[firstFlag], true);

      if (stageOne.authoredDomain) {
        assert.ok(
          simulation.state.politics.authoredEventOutcomes?.[chain.id]?.['1']?.observed,
          chain.id + ' stage I must persist its observed mechanical outcome.'
        );
      }

      simulation = restoreSimulation(simulation);
      moveToNextSelectionWindow(simulation, firstResolutionDay, stageTwo);
      const second = resolveSelectedStage(simulation, stageTwo.id, branch);
      appliedStages++;
      if (stageTwo.authoredDomain) {
        assert.ok(
          second.event.summary.includes(first.choice.label),
          chain.id + ' stage II context must reflect the selected stage-I branch.'
        );
        assert.ok(
          second.event.summary.includes('Recorded world outcome'),
          chain.id + ' stage II must consume the persisted observed stage-I outcome.'
        );
        assert.ok(
          simulation.state.politics.authoredEventOutcomes?.[chain.id]?.['2']?.observed,
          chain.id + ' stage II must persist its observed mechanical outcome.'
        );
      }
      const secondResolutionDay = simulation.state.meta.totalDaysElapsed + 1;

      simulation = restoreSimulation(simulation);
      moveToNextSelectionWindow(simulation, secondResolutionDay, stageThree);
      const third = resolveSelectedStage(simulation, stageThree.id, branch);
      appliedStages++;
      if (stageThree.authoredDomain) {
        assert.ok(
          third.event.summary.includes(second.choice.label),
          chain.id + ' stage III context must reflect the selected stage-II branch.'
        );
        assert.ok(
          third.event.summary.includes('Recorded world outcome'),
          chain.id + ' stage III must consume the persisted observed stage-II outcome.'
        );
      }

      const finalFlag = third.choice.setsFlag || third.choice.effects?.setsFlag;
      assert.ok(finalFlag, chain.id + ' stage III branch ' + branch + ' must record a completion flag.');
      assert.equal(simulation.state.politics.storyFlags[finalFlag], true);
      assert.ok(simulation.state.politics.resolvedEventIds.includes(stageOne.id));
      assert.ok(simulation.state.politics.resolvedEventIds.includes(stageTwo.id));
      assert.ok(simulation.state.politics.resolvedEventIds.includes(stageThree.id));
      completedPaths++;
    }
  }

  assert.equal(completedPaths, STORY_ARC_CHAINS.length * 3);
  assert.equal(appliedStages, STORY_ARC_CHAINS.length * 3 * 3);
});


test('Phase 2.2B: schema-v4 saves with omitted optional ledgers restore and continue deterministically', () => {
  const seed = 2_301_204;
  const source = new GameSimulation({ seed });
  for (let hour = 0; hour < 24; hour++) source.stepHour();

  const legacyV4 = JSON.parse(source.exportSnapshot());
  assert.equal(legacyV4.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  legacyV4.meta.schemaVersion = 4;
  assert.ok(legacyV4.livingRealm, 'The fixture must be an existing schema-v4 save, not a pre-v4 migration.');

  // These ledgers were added after the initial schema-v4 shape and must remain optional
  // when an older v4 save is opened. Core campaign state and causal history stay intact.
  for (const key of [
    'archivedCausalEventIndex',
    'corridorDamage',
    'crisisBacklogDays',
    'pendingPersonalConsequences',
    'deliveredPersonalConsequenceIds',
    'rejectedEpistemicDispatches',
    'characterLives',
    'socialEncounterLog',
    'governedContinent'
  ]) {
    delete legacyV4.livingRealm[key];
  }
  delete legacyV4.eventEcosystem;
  delete legacyV4.politics.polityActionLog;
  delete legacyV4.politics.factionPostures;
  delete legacyV4.meta.appliedBattleIds;
  delete legacyV4.worldExpansion.roadConditions;
  delete legacyV4.worldExpansion.visitedGeneratedIds;

  const snapshot = JSON.stringify(legacyV4);
  const first = new GameSimulation({ seed });
  const second = new GameSimulation({ seed });
  first.loadFromSnapshot(snapshot);
  second.loadFromSnapshot(snapshot);

  for (const simulation of [first, second]) {
    const realm = simulation.state.livingRealm;
    assert.deepEqual(realm.archivedCausalEventIndex, {});
    assert.deepEqual(realm.corridorDamage, {});
    assert.deepEqual(realm.crisisBacklogDays, {});
    assert.deepEqual(realm.pendingPersonalConsequences, []);
    assert.deepEqual(realm.deliveredPersonalConsequenceIds, []);
    assert.deepEqual(realm.rejectedEpistemicDispatches, []);
    assert.ok(realm.characterLives && typeof realm.characterLives === 'object');
    assert.deepEqual(realm.socialEncounterLog, []);
    assert.ok(realm.governedContinent && typeof realm.governedContinent === 'object');
    assert.deepEqual(simulation.state.eventEcosystem.cooldowns, {});
    assert.deepEqual(simulation.state.eventEcosystem.history, []);
    assert.deepEqual(simulation.state.politics.polityActionLog, []);
    assert.deepEqual(simulation.state.politics.factionPostures, {});
    assert.deepEqual(simulation.state.meta.appliedBattleIds, []);
    assert.deepEqual(simulation.state.worldExpansion.roadConditions, {});
    assert.deepEqual(simulation.state.worldExpansion.visitedGeneratedIds, []);
    assert.equal(simulation.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
    assert.equal(simulation.validateInvariants().ok, true);
  }

  assert.equal(first.state.meta.rngCalls, second.state.meta.rngCalls);
  for (let hour = 0; hour < 24; hour++) {
    first.stepHour();
    second.stepHour();
  }

  assert.deepEqual(
    JSON.parse(first.exportSnapshot()),
    JSON.parse(second.exportSnapshot()),
    'Two independently restored v4 saves with omitted optional ledgers must continue identically.'
  );
  assert.equal(first.state.meta.rngCalls, second.state.meta.rngCalls);
  assert.equal(first.state.meta.totalDaysElapsed, 2);
  assert.equal(second.state.meta.totalDaysElapsed, 2);
  assert.equal(first.validateInvariants().ok, true);
  assert.equal(second.validateInvariants().ok, true);
});
