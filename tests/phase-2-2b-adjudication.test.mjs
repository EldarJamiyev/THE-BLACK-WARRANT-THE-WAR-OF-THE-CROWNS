import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  getDirectedRelationship,
  runAutonomousNpcDecisionPass
} from '../game/living-realm.js';

const CAMPAIGN_SEED = 2_220_201;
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
  assert.equal(parsed.meta.schemaVersion, 4, 'Phase 2.2B must remain compatible with schema-v4 saves.');
  const restored = new GameSimulation({ seed: parsed.meta.seed });
  restored.loadFromSnapshot(snapshot);
  assert.equal(restored.state.meta.rngCalls, parsed.meta.rngCalls);
  assert.equal(restored.state.meta.schemaVersion, 4);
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
  simulation.state.politics.activeDilemma = null;
  simulation.state.meta.paused = false;
}

function runCassianAmbitionPass(usurpationWeight) {
  const simulation = new GameSimulation({ seed: 2_220_202 });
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
  const restored = new GameSimulation({ seed: 2_220_202 });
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
  assert.equal(DILEMMA_EVENTS.length, 500, 'The canonical dilemma deck must remain exactly 500 events.');
  assert.equal(
    DILEMMA_EVENTS.reduce((total, event) => total + event.choices.length, 0),
    1_500,
    'The canonical dilemma deck must retain all 1,500 choices.'
  );
  assert.equal(STORY_ARC_CHAINS.length, 20);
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
