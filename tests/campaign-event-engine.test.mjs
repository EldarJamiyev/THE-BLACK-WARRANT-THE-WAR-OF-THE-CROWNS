import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { DILEMMA_EVENTS } from '../game/events-deck.js';
import { computeAuthoritativeStateFingerprint } from '../game/living-realm.js';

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
  assert.equal(state.politics.storyFlags['second_founding:treasury_liquidity'], undefined,
    'ordinary recurring dilemmas must not acquire permanent Second Founding locks');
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

test('one million event-engine days retain bounded state and repeat eligible events', { timeout: 120000 }, () => {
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


test('daily engine integrates generated dilemmas with the existing UI command, save and checksum paths', () => {
  const sim = new GameSimulation({ seed: 44291 });
  sim.state.meta.totalDaysElapsed = 300;
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(event => event.id);
  sim.state.politics.lastEventDay = 0;
  sim.state.economy.treasurySM = 1700;
  sim.state.economy.grainStoresT = 1900;
  sim.state.economy.debtSM = 0;
  sim.state.economy.outstandingDebtSM = 0;
  sim.state.logistics.blackBanner.morale = 80;
  sim.state.logistics.activeSieges = {};
  sim.state.logistics.domainForces.readiness = 80;
  sim.state.npcMemories = {};

  for (const settlement of Object.values(sim.state.livingRealm.settlementStates || {})) {
    settlement.unrest = 0;
    settlement.scarcityLevel = 0;
  }
  for (const route of sim.state.livingRealm.tradeRoutes || []) {
    route.status = 'open';
    route.currentFlowRatio = 1;
  }
  for (const polity of Object.values(sim.state.livingRealm.polityPolitics || {})) {
    polity.legitimacy = 85;
    polity.warExhaustion = 0;
  }
  for (const agent of Object.values(sim.state.livingRealm.npcAgents || {})) {
    agent.lastActionType = null;
    agent.lastActionDay = 0;
    if (agent.traitVector) agent.traitVector.ambition = 20;
  }

  sim.state.meta.paused = false;
  sim.stepDay(1);

  const event = sim.state.politics.activeDilemma;
  assert.ok(event?.campaignEngine, 'daily pulse should reach the procedural event engine after the authored deck');
  assert.equal(event.recurrenceKey, 'treasury_liquidity');
  assert.ok(event.choices.some(option => option.id === 'temporary_customs_levy'));

  const treasuryBefore = sim.state.economy.treasurySM;
  const resolution = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: 'temporary_customs_levy'
  });
  assert.equal(resolution.ok, true);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore + 650);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.ok(sim.state.eventEcosystem.cooldowns['dilemma:treasury_liquidity'] > sim.state.meta.totalDaysElapsed);
  assert.equal(sim.state.politics.resolvedEventIds.includes(event.id), false, 'recurring IDs must not grow the legacy one-off resolved list');
  const stableChoiceFlag = 'campaign:' + event.recurrenceKey + ':temporary_customs_levy';
  assert.equal(sim.state.politics.storyFlags[stableChoiceFlag], true);
  assert.equal(sim.state.politics.storyFlags[event.id + ':temporary_customs_levy'], undefined,
    'per-occurrence generated IDs must not create unbounded story-flag keys');

  const fingerprintBefore = computeAuthoritativeStateFingerprint(sim.state).domains.politics;
  sim.state.eventEcosystem.cooldowns.fingerprint_probe = 123456;
  const fingerprintAfter = computeAuthoritativeStateFingerprint(sim.state).domains.politics;
  assert.notEqual(fingerprintAfter, fingerprintBefore, 'daily integrity fingerprint must include recurring-event state');

  sim.state.worldEvents = Array.from({ length: 300 }, (_, index) => ({ id: 'legacy_' + index, day: 300 - index }));
  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 44291 });
  restored.importSnapshot(snapshot);
  assert.deepEqual(restored.state.eventEcosystem, sim.state.eventEcosystem);
  assert.equal(restored.state.worldEvents.length, 240, 'loading a legacy event list must normalize retained history to the configured bound');
});


test('branch follow-ups depend on previous player choices and current campaign consequences', () => {
  const state = makeCampaignState();
  state.livingRealm.settlementStates.frostgate = {
    id: 'frostgate', name: 'Frostgate', unrest: 42, scarcityLevel: 28, population: 4200
  };
  state.eventEcosystem = {
    ...createInitialCampaignEventState(),
    history: [{
      id: 'campaign_settlement_unrest_4',
      key: 'settlement_unrest',
      day: 100,
      type: 'dilemma',
      status: 'resolved',
      choiceId: 'impose_curfew',
      subjectId: 'frostgate'
    }]
  };
  state.meta.totalDaysElapsed = 129;
  let keys = new Set(evaluateCampaignEventCandidates(state).map(candidate => candidate.template.key));
  assert.ok(keys.has('curfew_aftermath'), 'curfew choice must unlock a later consequence when unrest remains high');

  state.eventEcosystem.history[0].choiceId = 'hold_public_hearing';
  keys = new Set(evaluateCampaignEventCandidates(state).map(candidate => candidate.template.key));
  assert.equal(keys.has('curfew_aftermath'), false, 'different earlier choice must not unlock the curfew branch');

  state.eventEcosystem.history[0].key = 'granary_pressure';
  state.eventEcosystem.history[0].choiceId = 'ration_by_charter';
  state.economy.grainStoresT = 900;
  keys = new Set(evaluateCampaignEventCandidates(state).map(candidate => candidate.template.key));
  assert.ok(keys.has('rationing_aftermath'), 'rationing branch must re-enter only when current grain or settlement facts still justify it');
});


test('identical seeded campaign states produce identical incident and dilemma sequences', () => {
  const replay = () => {
    const state = makeCampaignState();
    state.economy.treasurySM = 1700;
    const sequence = [];
    for (let day = 1; day <= 1200; day++) {
      state.meta.totalDaysElapsed = day - 1;
      const incident = tickCampaignWorldEvents(state);
      const event = pickNextCampaignDilemma(state);
      sequence.push([incident?.id || null, event?.id || null, event?.choices?.[0]?.id || null]);
      if (event) recordCampaignDilemmaResolution(state, event, event.choices[0].id, day);
    }
    return sequence;
  };
  assert.deepEqual(replay(), replay());
});


test('grain relief never creates imported stock without paying the live market price', () => {
  const state = makeCampaignState();
  state.economy.grainStoresT = 0;
  state.economy.grainCapacityT = 2600;
  state.economy.treasurySM = 0;
  state.economy.marketHistory.goldmereGrainPrice = 18;

  const granary = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'granary_pressure');
  const granaryEvent = granary.build(state, granary.inspect(state));
  for (const option of granaryEvent.choices) {
    const effects = option.effects || {};
    if (effects.pendingGrainImportsT > 0) {
      assert.ok(effects.treasurySM < 0, option.id + ' must charge treasury for imported grain');
      assert.equal(Math.abs(effects.treasurySM), effects.pendingGrainImportsT * 18,
        option.id + ' must use the live Goldmere grain benchmark');
    }
  }
  assert.ok(granaryEvent.choices.some(option => option.id === 'audit_import_contracts'));
  assert.ok(granaryEvent.choices.some(option => option.id === 'publish_emergency_ration_register'));

  const scarcityState = makeCampaignState();
  scarcityState.economy.grainStoresT = 0;
  scarcityState.economy.grainCapacityT = 2600;
  scarcityState.economy.treasurySM = 0;
  scarcityState.economy.marketHistory.goldmereGrainPrice = 18;
  scarcityState.livingRealm.settlementStates.frostgate = {
    id: 'frostgate', name: 'Frostgate', unrest: 45, scarcityLevel: 60, population: 4200
  };
  const scarcity = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'frontier_settlement_scarcity');
  const scarcityEvent = scarcity.build(scarcityState, scarcity.inspect(scarcityState));
  for (const option of scarcityEvent.choices) {
    const effects = option.effects || {};
    if (effects.pendingGrainImportsT > 0) {
      assert.ok(effects.treasurySM < 0, option.id + ' must not grant unpaid imported grain');
      assert.equal(Math.abs(effects.treasurySM), effects.pendingGrainImportsT * 18,
        option.id + ' must use the live market benchmark');
    }
  }
  assert.ok(scarcityEvent.choices.some(option => option.id === 'audit_local_distribution'));
  assert.ok(scarcityEvent.choices.some(option => option.id === 'audit_local_weighbills'));
});


test('the five Second Founding location dilemmas are live, state-backed and one-shot', () => {
  const setups = [
    ['garamov_ironvein_coldflame', state => {
      state.livingRealm.settlementStates.ironvein = {id:'ironvein',name:'Ironvein',scarcityLevel:28,unrest:30,commercialActivity:100,tradeIntegrity:100};
    }],
    ['garamov_grimwater_sluice', state => {
      state.livingRealm.settlementStates.grimwater = {id:'grimwater',name:'Grimwater',scarcityLevel:32,unrest:20};
    }],
    ['garamov_crowglass_smugglers_blaze', state => {
      state.livingRealm.settlementStates.wolfcross = {id:'wolfcross',name:'Wolfcross',unrest:30,tradeIntegrity:80};
    }],
    ['garamov_frostgate_embargo_gambit', state => {
      state.livingRealm.settlementStates.frostgate = {id:'frostgate',name:'Frostgate',scarcityLevel:20};
      state.economy.marketHistory.goldmereGrainPrice = 30;
      state.economy.treasurySM = 10000;
    }],
    ['garamov_whitebarrow_restitution_envoy', state => {
      state.livingRealm.settlementStates.whitebarrow = {id:'whitebarrow',name:'Whitebarrow',unrest:40,scarcityLevel:28};
      state.meta.totalDaysElapsed = 20;
    }]
  ];
  for (const [key, configure] of setups) {
    const state = makeCampaignState();
    configure(state);
    const template = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === key);
    assert.ok(template, key + ' must exist in the live event engine');
    assert.equal(template.oneShot, true, key + ' must declare its permanent one-shot lifecycle');
    const facts = template.inspect(state);
    assert.ok(facts, key + ' must trigger from its authored live condition');
    const event = template.build(state, facts);
    assert.equal(event.choices.length, 2, key + ' must expose a real player decision');
    assert.ok(event.choices.every(option => option.effects && Object.keys(option.effects).length > 0), key + ' choices must mutate authoritative state');
    assert.equal(recordCampaignDilemmaResolution(state, {...event,campaignEngine:true,recurrenceKey:key,id:'test_'+key}, event.choices[0].id, state.meta.totalDaysElapsed+1), true);
    assert.equal(state.politics.storyFlags['second_founding:' + key], true, key + ' must persist a stable story-flag lock');
    assert.equal(
      recordCampaignDilemmaResolution(state, {...event,campaignEngine:true,recurrenceKey:key,id:'test_'+key}, event.choices[0].id, state.meta.totalDaysElapsed+2),
      false,
      key + ' must reject duplicate resolution after its permanent lock is set'
    );
    state.eventEcosystem.history = [];
    assert.equal(
      evaluateCampaignEventCandidates(state).some(candidate => candidate.template.key === key),
      false,
      key + ' must not be selected again after its permanent lock survives bounded-history pruning'
    );
  }
});

test('Frostgate Outer Hall responds to Rimegard diplomatic pressure, not Garam war exhaustion', () => {
  const state = makeCampaignState();
  state.livingRealm.settlementStates.frostgate = {id:'frostgate',name:'Frostgate'};
  state.economy.marketHistory.goldmereGrainPrice = 18;
  state.livingRealm.polityPolitics.garam = {warExhaustion:90};
  state.livingRealm.directedRelationships = {
    rovan_to_eldar: {fromId:'rovan_iii',toId:'eldar_garamov',trust:46,rivalry:64}
  };
  const template = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'garamov_frostgate_embargo_gambit');
  assert.ok(template);
  assert.equal(template.inspect(state), null,
    'high Garam war exhaustion alone is not Rimegard pressure; the baseline compact relationship is below the trigger threshold');

  state.livingRealm.directedRelationships.rovan_to_eldar.rivalry = 70;
  assert.equal(template.inspect(state).rimegardPressure, true,
    'Rovan’s directed rivalry crossing the threshold must trigger the Outer Hall dilemma');

  state.livingRealm.directedRelationships.rovan_to_eldar.rivalry = 64;
  state.livingRealm.diplomaticPacts = [{
    id:'pact_test_rimegard_embargo',
    status:'active',
    type:'trade_embargo',
    parties:['gar','garamov_domain']
  }];
  assert.equal(template.inspect(state).rimegardPressure, true,
    'an active Rimegard trade embargo must trigger the Outer Hall dilemma');
});

test('Ironvein timber shoring is not offered as a free project when the treasury is short', () => {
  const state = makeCampaignState();
  state.economy.treasurySM = 120;
  state.livingRealm.settlementStates.ironvein = {
    id:'ironvein',name:'Ironvein',scarcityLevel:30,unrest:28,
    commercialActivity:100,tradeIntegrity:70,garrisonReadiness:80
  };
  const template = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'garamov_ironvein_coldflame');
  const event = template.build(state, template.inspect(state));
  const deferral = event.choices.find(option => option.id === 'defer_timber_shoring');
  assert.ok(deferral, 'an underfunded treasury must be offered a responsible deferral');
  assert.equal(deferral.domainLocationProject, undefined, 'an unfunded choice cannot create the sixty-day work order');
  assert.equal(deferral.effects.treasurySM, undefined, 'the deferral must not create or spend silver');
  assert.equal(event.choices.some(option => option.id === 'enforce_timber_shoring'), false,
    'the funded shoring option must not be offered below its 260-SM cost');
});

test('Ironvein timber shoring creates a persistent sixty-day project and completes exactly once', () => {
  const state = makeCampaignState();
  state.meta.totalDaysElapsed = 200;
  state.livingRealm.settlementStates.ironvein = {
    id:'ironvein',name:'Ironvein',scarcityLevel:30,unrest:28,
    commercialActivity:100,tradeIntegrity:70,garrisonReadiness:80
  };
  const template = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'garamov_ironvein_coldflame');
  const event = template.build(state, template.inspect(state));
  const shoring = event.choices.find(option => option.id === 'enforce_timber_shoring');
  assert.ok(shoring?.domainLocationProject);
  assert.equal(shoring.domainLocationProject.durationDays,60);
  state.livingRealm.settlementStates.ironvein.commercialActivity -= 12;
  assert.equal(recordCampaignDilemmaResolution(state,{...event,campaignEngine:true,recurrenceKey:template.key,id:'test_ironvein'},shoring.id,201),true);
  assert.equal(state.eventEcosystem.locationProjects[0].status,'active');
  state.meta.totalDaysElapsed = 259;
  tickCampaignWorldEvents(state);
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity,88,'the reduced output must remain through day 260');
  assert.equal(state.eventEcosystem.locationProjects[0].status,'active');
  state.meta.totalDaysElapsed = 260;
  tickCampaignWorldEvents(state);
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity,100,'output returns on day 261');
  assert.equal(state.livingRealm.settlementStates.ironvein.tradeIntegrity,74);
  assert.equal(state.livingRealm.settlementStates.ironvein.garrisonReadiness,83);
  assert.equal(state.eventEcosystem.locationProjects[0].status,'completed');
  tickCampaignWorldEvents(state);
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity,100,'completed project cannot apply twice');
});
