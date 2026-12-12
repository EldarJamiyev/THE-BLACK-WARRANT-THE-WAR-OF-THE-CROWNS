import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CAMPAIGN_EVENT_HISTORY_LIMIT,
  CAMPAIGN_EVENT_TEMPLATES,
  createInitialCampaignEventState,
  ensureCampaignEventState,
  evaluateCampaignEventCandidates,
  pickNextCampaignDilemma,
  recordCampaignDilemmaResolution,
  tickCampaignWorldEvents,
  getCampaignEventSystemStats
} from '../game/campaign-event-engine.js';

function makeCampaignState() {
  return {
    meta: { seed: 88421, totalDaysElapsed: 200 },
    politics: { lastEventDay: 0, storyFlags: {}, resolvedEventIds: [], electors: [] },
    economy: { treasurySM: 20000, grainStoresT: 1900, grainCapacityT: 2600, marketHistory: { goldmereGrainPrice: 18 } },
    logistics: { blackBanner: { morale: 80 }, activeSieges: {}, domainForces: { readiness: 80, reservistsCalled: 0 } },
    weather: { isWinter: false, season: 'Summer' },
    morality: { honour: 40, legality: 50, dread: 10, mercy: 20 },
    npcMemories: {},
    livingRealm: {
      settlementStates: {},
      tradeRoutes: [],
      polityPolitics: {},
      npcAgents: {},
      pendingDispatches: [],
      diplomaticPacts: []
    }
  };
}

test('campaign event catalog contains distinct conditional archetypes, not duplicated count padding', () => {
  const keys = CAMPAIGN_EVENT_TEMPLATES.map(item => item.key);
  assert.ok(keys.length >= 16);
  assert.equal(new Set(keys).size, keys.length);
  for (const template of CAMPAIGN_EVENT_TEMPLATES) {
    assert.equal(typeof template.inspect, 'function', template.key + ' must inspect campaign state');
    assert.equal(typeof template.build, 'function', template.key + ' must build state-specific content');
    assert.ok(template.cooldownDays > 0, template.key + ' must define a recurrence cooldown');
  }
});

test('low treasury dilemma is generated from live campaign values and resolves into persistent cooldown history', () => {
  const state = makeCampaignState();
  state.economy.treasurySM = 1700;
  const candidates = evaluateCampaignEventCandidates(state);
  assert.ok(candidates.some(candidate => candidate.template.key === 'treasury_liquidity'));

  const event = pickNextCampaignDilemma(state);
  assert.ok(event);
  assert.equal(event.campaignEngine, true);
  assert.match(event.summary, /1,700 SM/);
  assert.equal(event.choices.length, 3);
  assert.ok(event.choices.some(option => option.id === 'temporary_customs_levy'));

  assert.equal(recordCampaignDilemmaResolution(state, event, 'temporary_customs_levy', 201), true);
  assert.equal(state.eventEcosystem.totals.dilemmasResolved, 1);
  assert.equal(state.eventEcosystem.history[0].status, 'resolved');
  assert.equal(state.eventEcosystem.cooldowns['dilemma:treasury_liquidity'], 321);

  state.meta.totalDaysElapsed = 250;
  assert.equal(pickNextCampaignDilemma(state), null, 'same template must remain on cooldown');
});

test('settlement, route and autonomous NPC events use actual state records', () => {
  const state = makeCampaignState();
  state.livingRealm.settlementStates.frostgate = {
    id: 'frostgate', name: 'Frostgate', unrest: 46, scarcityLevel: 39, population: 4200
  };
  state.livingRealm.tradeRoutes.push({
    id: 'route_goldmere_frostgate', name: 'Goldmere Grain Corridor',
    commodity: 'grain', status: 'disrupted', currentFlowRatio: 0.51
  });
  state.livingRealm.npcAgents.elsbeth_goldmere = {
    id: 'elsbeth_goldmere', name: 'Elsbeth of Goldmere',
    traitVector: { ambition: 83 },
    goalStack: [{ id: 'wealth', weight: 78 }],
    lastActionType: 'PROPOSE_PACT',
    lastActionDay: 199
  };
  const keys = new Set(evaluateCampaignEventCandidates(state).map(candidate => candidate.template.key));
  assert.ok(keys.has('settlement_unrest'));
  assert.ok(keys.has('frontier_settlement_scarcity'));
  assert.ok(keys.has('trade_route_disruption'));
  assert.ok(keys.has('npc_ambition_petition'));
  assert.ok(keys.has('npc_action_consequence'));
});

test('ambient incident records contain evidence from the real simulation state and stay bounded', () => {
  const state = makeCampaignState();
  state.economy.grainStoresT = 700;
  state.economy.grainCapacityT = 2600;
  const incident = tickCampaignWorldEvents(state);
  assert.ok(incident);
  assert.equal(incident.evidence.grainStoresT, 700);
  assert.equal(incident.evidence.grainCapacityT, 2600);
  assert.equal(state.worldEvents[0].id, incident.id);
  assert.equal(tickCampaignWorldEvents(state), null, 'one daily incident cannot be duplicated in the same day');
});

test('event state migrates old saves without losing existing fields', () => {
  const oldState = { meta: { totalDaysElapsed: 12 }, politics: { storyFlags: { old_arc: true } } };
  const ecosystem = ensureCampaignEventState(oldState);
  assert.equal(ecosystem.version, 1);
  assert.deepEqual(ecosystem.history, []);
  assert.equal(oldState.politics.storyFlags.old_arc, true);
  assert.equal(getCampaignEventSystemStats(oldState).retainedHistory, 0);
});

test('one million event-engine days retain bounded state and deterministic recurrence', { timeout: 120000 }, () => {
  const state = makeCampaignState();
  state.economy.treasurySM = 1700;
  const initial = createInitialCampaignEventState();
  state.eventEcosystem = initial;

  for (let day = 1; day <= 1_000_000; day++) {
    state.meta.totalDaysElapsed = day - 1;
    tickCampaignWorldEvents(state);
    const event = pickNextCampaignDilemma(state);
    if (event) {
      recordCampaignDilemmaResolution(state, event, 'temporary_customs_levy', day);
    }
  }

  const stats = getCampaignEventSystemStats(state);
  assert.ok(stats.dilemmasResolved > 1000);
  assert.ok(stats.incidents > 1000);
  assert.ok(stats.retainedHistory <= CAMPAIGN_EVENT_HISTORY_LIMIT);
  assert.ok(state.worldEvents.length <= 240);
  assert.ok(stats.cooldownKeys <= CAMPAIGN_EVENT_TEMPLATES.length + 6);
  assert.ok(stats.nextSerial > stats.dilemmasResolved);
});
