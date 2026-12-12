import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  formatChoiceEffectsPreview,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  CONTINUITY_DILEMMA_ARCHETYPES,
  applyContinuityWorldEffects,
  createInitialDilemmaContinuityState,
  ensureDilemmaContinuityState,
  pickNextContinuityDilemma,
  recordContinuityDilemmaResolution
} from '../game/continuity-dilemmas.js';
import { ensureCausalEventArchiveState, migrateSaveStateToV4 } from '../game/living-realm.js';

function makeSimulation(day = 70) {
  const sim = new GameSimulation({ seed: 7212026 });
  sim.state.meta.totalDaysElapsed = day;
  sim.state.politics.lastEventDay = 0;
  sim.state.politics.resolvedEventIds = [
    ...DILEMMA_EVENTS.map(event => event.id),
    'evt_veyra_broken_granaries'
  ];
  return sim;
}

test('continuity engine preserves the authored deck and initializes compact persistent history', () => {
  assert.equal(DILEMMA_EVENTS.length, 28, 'The authored one-time dilemma deck remains unchanged.');
  assert.equal(DILEMMA_EVENTS.reduce((sum, event) => sum + event.choices.length, 0), 84);
  assert.equal(STORY_ARC_CHAINS.length, 4);
  assert.equal(CONTINUITY_DILEMMA_ARCHETYPES.length, 8);

  const initial = createInitialDilemmaContinuityState();
  assert.equal(initial.version, 1);
  assert.equal(initial.totalResolved, 0);
  assert.deepEqual(initial.recentInstances, []);
  assert.deepEqual(initial.occurrenceCountsByKey, {});

  const sim = makeSimulation();
  const memory = ensureDilemmaContinuityState(sim.state.livingRealm);
  assert.ok(memory);
  assert.equal(memory.version, 1);
  assert.ok(sim.state.livingRealm.dilemmaContinuity);
});

test('procedural dilemmas are generated only from real campaign-state thresholds', () => {
  const grain = makeSimulation();
  grain.state.economy.grainStoresT = 240;
  grain.state.livingRealm.settlementStates.blackthorne_keep.scarcityLevel = 72;
  grain.state.livingRealm.settlementStates.blackthorne_keep.foodBalanceT = 55;
  const grainEvent = pickNextContinuityDilemma(grain.state);
  assert.ok(grainEvent?.continuityKey.startsWith('grain_distress:blackthorne_keep'));
  assert.match(grainEvent.summary, /240|72%|scarcity/i);
  assert.equal(grainEvent.choices.length, 3);

  const trade = makeSimulation();
  const route = trade.state.livingRealm.tradeRoutes.find(item => item.id === 'route_goldmere_frostgate');
  route.status = 'blockaded';
  route.currentFlowRatio = 0.22;
  route.disruptionReason = 'Verified blockade at Blackfen Bridge';
  const tradeEvent = pickNextContinuityDilemma(trade.state);
  assert.equal(tradeEvent?.continuityKey, 'trade_corridor:route_goldmere_frostgate');
  assert.match(tradeEvent.summary, /blockaded/i);

  const unrest = makeSimulation();
  unrest.state.livingRealm.settlementStates.blackfen.unrest = 81;
  assert.equal(
    pickNextContinuityDilemma(unrest.state)?.continuityKey,
    'regional_unrest:blackfen'
  );

  const politics = makeSimulation();
  politics.state.livingRealm.polityPolitics.valedorn.legitimacy = 34;
  politics.state.livingRealm.polityPolitics.valedorn.conspiracyPressure = 74;
  assert.equal(
    pickNextContinuityDilemma(politics.state)?.continuityKey,
    'legitimacy_council:valedorn'
  );

  const military = makeSimulation();
  military.state.livingRealm.settlementStates.blackfen.garrisonReadiness = 31;
  assert.equal(
    pickNextContinuityDilemma(military.state)?.continuityKey,
    'frontier_readiness:blackfen'
  );

  const war = makeSimulation();
  war.state.livingRealm.polityPolitics.ashen.warExhaustion = 76;
  assert.equal(
    pickNextContinuityDilemma(war.state)?.continuityKey,
    'war_exhaustion:ashen'
  );

  const harvest = makeSimulation();
  harvest.state.livingRealm.settlementStates.goldmere.harvestYieldRatio = 0.42;
  assert.equal(
    pickNextContinuityDilemma(harvest.state)?.continuityKey,
    'harvest_failure:goldmere'
  );

  const npc = makeSimulation();
  const agent = npc.state.livingRealm.npcAgents.darius_varkhan;
  agent.lastActionType = 'TRADE_EMBARGO';
  agent.lastAction = 'Ordered a trade embargo after a documented deterioration in relations.';
  agent.lastActionDay = 69;
  agent.actionHistory = [{ actionType: 'TRADE_EMBARGO', day: 69, score: 91 }];
  assert.equal(
    pickNextContinuityDilemma(npc.state)?.continuityKey,
    'autonomous_court_action:darius_varkhan'
  );
});

test('continuity selection is deterministic and existing dilemma UI preview derivation is reused', () => {
  const a = makeSimulation();
  const b = makeSimulation();
  for (const sim of [a, b]) {
    sim.state.economy.grainStoresT = 240;
    sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 72;
    sim.state.livingRealm.settlementStates.blackfen.foodBalanceT = 55;
  }

  const eventA = pickNextTriggeredDilemma(a.state);
  const eventB = pickNextTriggeredDilemma(b.state);
  assert.equal(eventA.id, eventB.id);
  assert.equal(eventA.summary, eventB.summary);
  assert.ok(eventA.id.startsWith('evt_continuity_'));
  for (const choice of eventA.choices) {
    assert.equal(choice.preview, formatChoiceEffectsPreview(choice.effects));
  }
});

test('continuity outcomes branch subsequent text and enforce per-condition cooldowns', () => {
  const sim = makeSimulation();
  sim.state.livingRealm.settlementStates.blackfen.unrest = 81;
  const event = pickNextContinuityDilemma(sim.state);
  assert.equal(event.continuityKey, 'regional_unrest:blackfen');

  const choice = event.choices.find(item => item.id === 'impose_curfew');
  const record = recordContinuityDilemmaResolution(sim.state, event, choice);
  assert.equal(record.choiceId, 'impose_curfew');

  const memory = sim.state.livingRealm.dilemmaContinuity;
  assert.equal(memory.totalResolved, 1);
  assert.equal(memory.occurrenceCountsByKey[event.continuityKey], 1);
  assert.equal(memory.lastChoiceByKey[event.continuityKey], 'impose_curfew');

  const blockedDay = memory.nextEligibleDayByKey[event.continuityKey] - 1;
  assert.equal(pickNextContinuityDilemma(sim.state, blockedDay), null);

  const recurrence = pickNextContinuityDilemma(sim.state, memory.nextEligibleDayByKey[event.continuityKey]);
  assert.ok(recurrence);
  assert.match(recurrence.title, /Returns/);
  assert.match(recurrence.summary, /curfew suppressed open disorder/i);
});

test('world consequences are whitelisted, bounded, and can alter actual NPC goal priorities', () => {
  const sim = makeSimulation();
  const settlement = sim.state.livingRealm.settlementStates.blackfen;
  const beforeUnrest = settlement.unrest;
  const beforeGoal = sim.state.livingRealm.npcAgents.aliya_jamiyeva.goalStack
    .find(goal => goal.id === 'dynastic_security').weight;

  const result = applyContinuityWorldEffects(sim.state, {
    settlementDelta: {
      settlementId: 'blackfen',
      deltas: { unrest: -1000, scarcityLevel: -8, unknownField: 500 }
    },
    polityDelta: {
      polityId: 'valedorn',
      deltas: { legitimacy: 1000, unrecognizedField: 100 }
    },
    npcGoalDelta: {
      npcId: 'aliya_jamiyeva',
      goalId: 'dynastic_security',
      weightDelta: 25,
      reason: 'Tested campaign endorsement'
    }
  });

  assert.equal(settlement.unrest, 0);
  assert.ok(settlement.unrest <= beforeUnrest);
  assert.equal(sim.state.livingRealm.polityPolitics.valedorn.legitimacy, 100);
  assert.equal(
    sim.state.livingRealm.npcAgents.aliya_jamiyeva.goalStack
      .find(goal => goal.id === 'dynastic_security').weight,
    Math.min(100, beforeGoal + 25)
  );
  assert.equal(result.settlementsChanged, 2);
  assert.equal(result.politiesChanged, 1);
  assert.equal(result.goalsChanged, 1);
});

test('resolving a continuity dilemma uses the existing command path and writes durable NPC memory', () => {
  const sim = makeSimulation();
  sim.state.economy.grainStoresT = 700;
  sim.state.livingRealm.settlementStates.blackthorne_keep.scarcityLevel = 72;
  sim.state.livingRealm.settlementStates.blackthorne_keep.foodBalanceT = 55;

  const event = pickNextTriggeredDilemma(sim.state);
  assert.ok(event?.continuityKey);
  sim.state.politics.activeDilemma = event;

  const treasuryBefore = sim.state.economy.treasurySM;
  const storesBefore = sim.state.economy.grainStoresT;
  const result = sim.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: 'release_reserves'
  });

  assert.equal(result, true);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore - 180);
  assert.equal(sim.state.economy.grainStoresT, storesBefore - 140);
  assert.ok(sim.state.livingRealm.settlementStates.blackthorne_keep.foodBalanceT >= 140);
  assert.equal(sim.state.livingRealm.dilemmaContinuity.totalResolved, 1);
  const historyEntry = sim.state.livingRealm.dilemmaContinuity.recentInstances.find(item => item.id === event.id);
  assert.ok(historyEntry);
  assert.equal(historyEntry.summary, event.summary);
  assert.equal(historyEntry.triggerSnapshot.settlementId, 'blackthorne_keep');
  assert.equal(sim.state.politics.resolvedEventIds.includes(event.id), false,
    'Recurring instances must not inflate the one-time resolvedEventIds ledger.');

  const npcId = event.participantNpcIds[0];
  const personalMemory = sim.state.npcMemories[npcId]?.episodic || [];
  assert.ok(personalMemory.some(memory => memory.kind === 'CAMPAIGN_DECISION' && memory.sourceEventId === `${event.id}:release_reserves`));
});

test('continuity history keeps lifetime counts while bounding recent instances', () => {
  const sim = makeSimulation(0);
  const continuity = ensureDilemmaContinuityState(sim.state.livingRealm);
  const event = {
    id: 'evt_continuity_test_d1',
    continuityKey: 'regional_unrest:blackfen',
    continuityDomain: 'social_political',
    continuityCooldownDays: 24,
    continuityLocationId: 'blackfen',
    participantNpcIds: []
  };
  const choice = {
    id: 'hear_petition',
    label: 'Hear the petition',
    effects: { chronicle: 'Petition heard.' }
  };
  for (let day = 1; day <= 10000; day++) {
    sim.state.meta.totalDaysElapsed = day - 1;
    recordContinuityDilemmaResolution(sim.state, event, choice);
  }
  assert.equal(continuity.totalResolved, 10000);
  assert.equal(continuity.occurrenceCountsByKey[event.continuityKey], 10000);
  assert.equal(continuity.recentInstances.length, 160);
  assert.equal(continuity.recentInstances[0].day, 10000);
  assert.equal(continuity.recentInstances.at(-1).day, 9841);
});

test('schema-v4 migration adds continuity state without discarding existing campaign records', () => {
  const sim = makeSimulation();
  const snapshot = JSON.parse(sim.exportSnapshot());
  snapshot.livingRealm.dilemmaContinuity = {
    version: 1,
    totalResolved: 12,
    nextEligibleDayByKey: { 'grain_distress:blackthorne_keep': 140 },
    occurrenceCountsByKey: { 'grain_distress:blackthorne_keep': 3 },
    lastChoiceByKey: { 'grain_distress:blackthorne_keep': 'release_reserves' },
    lastOutcomeByKey: { 'grain_distress:blackthorne_keep': { day: 100, choiceId: 'release_reserves' } },
    recentInstances: [{ id: 'evt_continuity_preserved', day: 100 }]
  };

  const migrated = migrateSaveStateToV4(snapshot, sim.graph);
  assert.equal(migrated.livingRealm.dilemmaContinuity.totalResolved, 12);
  assert.equal(migrated.livingRealm.dilemmaContinuity.nextEligibleDayByKey['grain_distress:blackthorne_keep'], 140);
  assert.equal(migrated.livingRealm.dilemmaContinuity.recentInstances[0].id, 'evt_continuity_preserved');

  delete snapshot.livingRealm.dilemmaContinuity;
  const legacyShape = migrateSaveStateToV4(snapshot, sim.graph);
  assert.equal(legacyShape.livingRealm.dilemmaContinuity.version, 1);
  assert.equal(legacyShape.livingRealm.dilemmaContinuity.totalResolved, 0);
  assert.deepEqual(legacyShape.livingRealm.dilemmaContinuity.recentInstances, []);
});

test('causal archive compaction retains recent lookups and lifetime aggregate counts', () => {
  const livingRealm = {
    archivedCausalEventIndex: {
      ev_old: { id: 'ev_old', type: 'TRADE_ROUTE_DISRUPTED' },
      ev_mid: { id: 'ev_mid', type: 'SIEGE_DECLARED' },
      ev_new: { id: 'ev_new', type: 'TRADE_ROUTE_DISRUPTED' }
    }
  };
  const stats = ensureCausalEventArchiveState(livingRealm, 2);
  assert.deepEqual(Object.keys(livingRealm.archivedCausalEventIndex), ['ev_mid', 'ev_new']);
  assert.equal(stats.totalArchived, 3);
  assert.equal(stats.byType.TRADE_ROUTE_DISRUPTED, 2);
  assert.equal(stats.byType.SIEGE_DECLARED, 1);
  assert.equal(livingRealm.archivedCausalEventOrder.length - livingRealm.archivedCausalEventHead, 2);

  const sameStats = ensureCausalEventArchiveState(livingRealm, 2);
  assert.equal(sameStats.totalArchived, 3, 'Repeated migration/normalization must not double-count archived events.');
});
