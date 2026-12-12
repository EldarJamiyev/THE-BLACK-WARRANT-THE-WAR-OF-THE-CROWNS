import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { getAuthoritativeCharacter } from '../game/npc-dossiers.js';
import {
  AUTHORED_EVENT_EXPANSION,
  AUTHORED_EVENT_EXPANSION_STATS,
  AUTHORED_STORY_ARCS
} from '../game/authored-event-expansion.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  pickNextTriggeredDilemma,
  resolveDynamicDilemmaEvent
} from '../game/events-deck.js';

const EXPECTED_DOMAIN_COUNTS = Object.freeze({
  political: 91,
  military: 85,
  economic: 82,
  diplomatic: 63,
  social: 57,
  dynastic: 44,
  personal: 50
});

test('authored expansion contains exactly 472 new entries and the complete 500-event deck', () => {
  assert.equal(AUTHORED_EVENT_EXPANSION.length, 472);
  assert.equal(DILEMMA_EVENTS.length, 500);
  assert.deepEqual(AUTHORED_EVENT_EXPANSION_STATS.byDomain, EXPECTED_DOMAIN_COUNTS);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.total, 472);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.storyArcs, 16);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.storyArcStages, 48);

  const ids = DILEMMA_EVENTS.map(event => event.id);
  const titles = DILEMMA_EVENTS.map(event => event.title);
  assert.equal(new Set(ids).size, ids.length, 'event IDs must be globally unique');
  assert.equal(new Set(titles).size, titles.length, 'event titles must be globally distinct');

  for (const [domain, expectedCount] of Object.entries(EXPECTED_DOMAIN_COUNTS)) {
    const events = AUTHORED_EVENT_EXPANSION.filter(event => event.authoredDomain === domain);
    assert.equal(events.length, expectedCount, domain + ' event count');
  }
});

test('every authored event has three meaningful options and real NPC consequence records', () => {
  for (const event of AUTHORED_EVENT_EXPANSION) {
    assert.ok(event.id.startsWith('evt_authored_'));
    assert.ok(getAuthoritativeCharacter(event.choices[0].effects.npcDelta.id), event.id + ' must reference a canonical living NPC');
    assert.ok(event.title && event.summary && event.category && event.art);
    assert.equal(event.choices.length, 3, event.id + ' must offer exactly three choices');
    assert.equal(new Set(event.choices.map(choice => choice.id)).size, 3);
    assert.ok(Number.isInteger(event.minDay) && event.minDay >= 29);

    for (const choice of event.choices) {
      assert.ok(choice.label.length >= 20, event.id + ' choice labels must be decision-specific');
      assert.ok(choice.effects && Object.keys(choice.effects).length > 0);
      assert.equal(choice.effects.npcDelta?.id, event.choices[0].effects.npcDelta.id);
      assert.ok(choice.effects.personalConsequence);
      assert.equal(choice.effects.personalConsequence.participants.length, 1);
      assert.equal(
        choice.effects.personalConsequence.participants[0].npcId,
        choice.effects.npcDelta.id
      );
      assert.ok(choice.effects.chronicle);
    }
  }
});

test('all sixteen authored arcs have three ordered stages with branch-specific prerequisites', () => {
  assert.equal(AUTHORED_STORY_ARCS.length, 16);
  assert.equal(STORY_ARC_CHAINS.length, 20);
  assert.equal(new Set(STORY_ARC_CHAINS.map(chain => chain.id)).size, 20);

  for (const chain of AUTHORED_STORY_ARCS) {
    assert.equal(chain.stages.length, 3, chain.id);
    const stages = chain.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
    assert.ok(stages.every(Boolean), chain.id + ' must reference existing events');
    assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
    assert.equal(stages[0].requiresFlag, null);
    assert.equal(stages[1].requiresFlag.length, 3);
    assert.equal(stages[2].requiresFlag.length, 3);

    for (let stageIndex = 1; stageIndex < stages.length; stageIndex++) {
      const previousFlags = new Set(stages[stageIndex - 1].choices.map(choice => choice.setsFlag));
      for (const requiredFlag of stages[stageIndex].requiresFlag) {
        assert.ok(previousFlags.has(requiredFlag), chain.id + ' follow-up must require a real previous-stage branch');
      }
      assert.equal(stages[stageIndex].followUpContexts.length, 3);
    }
  }
});

test('follow-up summary reflects the actual prior branch selected by the player', () => {
  const chain = AUTHORED_STORY_ARCS[0];
  const firstStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[0]);
  const secondStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[1]);
  const priorChoice = firstStage.choices[1];
  const state = {
    politics: {
      storyFlags: { [priorChoice.setsFlag]: true }
    }
  };

  const contextual = resolveDynamicDilemmaEvent(secondStage, state);
  assert.ok(contextual.summary.includes(priorChoice.label));
  assert.notEqual(contextual.summary, secondStage.summary);
});

test('authored dilemmas enter the existing daily selection path after the legacy deck', () => {
  const sim = new GameSimulation({ seed: 90731 });
  sim.state.meta.totalDaysElapsed = 28;
  sim.state.politics.lastEventDay = 0;
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS
    .filter(event => !event.authoredDomain)
    .map(event => event.id);
  sim.state.politics.resolvedEventIds.push('evt_veyra_broken_granaries');

  const first = pickNextTriggeredDilemma(sim.state);
  assert.equal(first?.id, AUTHORED_EVENT_EXPANSION[0].id);
  assert.equal(first?.chainId, AUTHORED_EVENT_EXPANSION[0].chainId);

  const selectedBranch = first.choices[2];
  sim.state.politics.resolvedEventIds.push(first.id);
  sim.state.politics.storyFlags[selectedBranch.setsFlag] = true;
  sim.state.meta.totalDaysElapsed = first.minDay + 1;
  sim.state.politics.lastEventDay = first.minDay - 1;

  const next = pickNextTriggeredDilemma(sim.state);
  assert.equal(next?.id, AUTHORED_EVENT_EXPANSION[1].id);
  assert.ok(next.summary.includes(selectedBranch.label));
});

test('a real authored choice applies through RESOLVE_DILEMMA and persists an NPC memory', () => {
  const sim = new GameSimulation({ seed: 90732 });
  const event = AUTHORED_EVENT_EXPANSION.find(item =>
    item.authoredDomain === 'personal' && !item.chainId
  );
  assert.ok(event);

  const choice = event.choices[0];
  const npcId = choice.effects.npcDelta.id;
  const initialHonour = sim.state.morality.honour;
  sim.state.politics.activeDilemma = event;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);

  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: choice.id
  });

  assert.equal(result.ok, true);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.equal(sim.state.politics.resolvedEventIds.includes(event.id), true);
  assert.equal(sim.state.morality.honour, Math.max(-100, Math.min(100, initialHonour + choice.effects.honour)));
  assert.ok(sim.state.npcMemories[npcId], 'the NPC relationship record must be updated');

  const consequenceEventId = choice.effects.personalConsequence.eventId;
  const expectedMemoryId = 'pcon_' + consequenceEventId + '_' + npcId;
  assert.ok(
    sim.state.livingRealm.deliveredPersonalConsequenceIds.includes(expectedMemoryId)
      || sim.state.livingRealm.pendingPersonalConsequences.some(item => item.id === expectedMemoryId),
    'the choice must persist its personal consequence in the living-realm memory pipeline'
  );

  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 90732 });
  restored.importSnapshot(snapshot);
  assert.ok(restored.state.politics.resolvedEventIds.includes(event.id));
  assert.ok(restored.state.livingRealm.deliveredPersonalConsequenceIds.includes(expectedMemoryId)
    || restored.state.livingRealm.pendingPersonalConsequences.some(item => item.id === expectedMemoryId));
});
