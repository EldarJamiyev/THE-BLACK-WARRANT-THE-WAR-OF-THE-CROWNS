/**
 * Phase 3.1 Deep Simulation Coupling, 29/29 Recurring Templates & 7-Elector Transparency Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { computeReservistLaborPenalty, computeSupplyWarningTier } from '../game/economy.js';
import { computeAllElectorBreakdowns, computeElectorBreakdown } from '../game/political-registry.js';
import { CAMPAIGN_EVENT_TEMPLATES, pickNextCampaignDilemma } from '../game/campaign-event-engine.js';
import { buildTooltipDataForTarget } from '../game/ui/tooltip-engine.js';

test('Phase 3.1: Reservist per-stratum labour coupling, supply warning ladder & fixed tooltip telemetry', () => {
  const sim = new GameSimulation({ seed: 3101 });
  const res = sim.executeCommand({ type: 'CALL_RESERVISTS', count: 1200 });
  assert.ok(res);
  assert.equal(sim.state.logistics.domainForces.reservistsCalled, 1200);

  const pen = computeReservistLaborPenalty(sim.state.logistics);
  assert.equal(pen.called, 1200);
  assert.equal(
    pen.strataImpact.miners + pen.strataImpact.quarrymen + pen.strataImpact.highlandFarmers + pen.strataImpact.cartersTeamsters,
    1200
  );
  assert.ok(pen.cartCapacityPenaltyPct > 0);
  assert.ok(sim.state.economy.weeklyLaborLossSM > 0);

  // Tooltip engine must report actual called reservists & real weekly SM loss
  const tt = buildTooltipDataForTarget(sim, { metric: 'treasury' });
  const laborRow = tt.rows.find(r => r.label.includes('Reservist'));
  assert.ok(laborRow, 'Expected Reservist Labor Trade-off row');
  assert.match(laborRow.value, /1,200 called/);
  assert.doesNotMatch(laborRow.value, /^0 called/);

  // Supply warning ladder progression: nominal -> advisory_14d -> alert_5d -> attrition_0d
  const nominal = computeSupplyWarningTier(sim.state.economy, sim.state.logistics, false);
  assert.equal(nominal.tier, 'nominal');

  sim.state.economy.grainStoresT = 160;
  const adv = computeSupplyWarningTier(sim.state.economy, sim.state.logistics, true);
  assert.equal(adv.tier, 'advisory_14d');

  sim.state.economy.grainStoresT = 55;
  const alert = computeSupplyWarningTier(sim.state.economy, sim.state.logistics, true);
  assert.equal(alert.tier, 'alert_5d');

  sim.state.economy.grainStoresT = 0;
  const attr = computeSupplyWarningTier(sim.state.economy, sim.state.logistics, true);
  assert.equal(attr.tier, 'attrition_0d');
});

test('Phase 3.1: 7-Elector institutional breakdowns, blockers & strict 4-of-7 quorum rule', () => {
  const sim = new GameSimulation({ seed: 3102 });
  const initial = computeAllElectorBreakdowns(sim.state);
  assert.equal(initial.totalSeats, 7);
  assert.equal(initial.quorumRequired, 4);
  assert.equal(initial.electors.length, 7);
  assert.equal(initial.quorumMet, false);
  assert.equal(initial.pledgedCount, 1);

  const domains = new Set(initial.electors.map(e => e.priorityDomain));
  assert.equal(domains.size, 7);

  sim.state.economy.debtSM = 4500;
  const othmar = computeElectorBreakdown(sim.state, 'veyrmark_elector');
  assert.ok(othmar.topBlockers.some(b => /debt/i.test(b)));

  for (const id of ['goldmere_elector', 'veyrmark_elector', 'ironvale_elector']) {
    const e = sim.state.politics.electors.find(x => x.id === id);
    e.eldarSupport = 82;
    e.leaning = 'eldar_garamov';
  }
  const after = computeAllElectorBreakdowns(sim.state);
  assert.equal(after.pledgedCount, 4);
  assert.equal(after.quorumMet, true);
  assert.equal(after.votesNeeded, 0);
});

test('Phase 3.1: All 32 non-Halvar CAMPAIGN_EVENT_TEMPLATES trigger cleanly on targeted state predicates', () => {
  assert.equal(CAMPAIGN_EVENT_TEMPLATES.filter(t => !t.key.startsWith('halvar_')).length, 32);
  assert.equal(CAMPAIGN_EVENT_TEMPLATES.length, 35);
  const triggered = new Set();

  const probe = (key, mutator) => {
    const sim = new GameSimulation({ seed: 3110 });
    sim.state.meta.totalDaysElapsed = 45;
    mutator(sim.state);
    const tpl = CAMPAIGN_EVENT_TEMPLATES.find(t => t.key === key);
    assert.ok(tpl, `Missing template ${key}`);
    const facts = tpl.inspect(sim.state);
    assert.ok(facts, `Template ${key} did not trigger on targeted state predicate`);
    if (key === 'garamov_frostgate_embargo_gambit') {
      assert.equal(facts.rimegardPressure, true, 'Frostgate dilemma must be caused by real Rimegard diplomatic pressure');
    }
    const built = tpl.build(sim.state, facts);
    assert.ok(built.title && built.summary && Array.isArray(built.choices) && built.choices.length >= 2 && built.choices.length <= 3, `Template ${key} produced invalid dilemma payload`);
    triggered.add(key);
  };

  probe('granary_pressure', s => { s.economy.grainStoresT = 400; });
  probe('treasury_liquidity', s => { s.economy.treasurySM = 2000; });
  probe('settlement_unrest', s => { s.livingRealm.settlementStates.blackthorne_ward.unrest = 52; });
  probe('frontier_siege', s => { s.logistics.activeSieges = { frostgate: { active: true, settlementId: 'frostgate', wallIntegrityPct: 68, defenderGranaryDays: 14 } }; });
  probe('trade_route_disruption', s => { s.livingRealm.tradeRoutes[0].status = 'disrupted'; s.livingRealm.tradeRoutes[0].currentFlowRatio = 0.45; });
  probe('elector_alignment', s => { s.politics.electors[3].eldarSupport = 32; s.politics.electors[3].leaning = 'undecided'; });
  probe('npc_ambition_petition', s => {
    const a = Object.values(s.livingRealm.npcAgents)[0];
    a.traitVector = { ...(a.traitVector || {}), ambition: 88 };
    a.goals = [{ id: 'expand_influence', label: 'Expand Influence', weight: 90, progress: 20 }];
    a.lastActionDay = 10;
  });
  probe('npc_action_consequence', s => {
    const a = Object.values(s.livingRealm.npcAgents)[0];
    a.lastActionDay = 45;
    a.lastActionType = 'TRADE_DISPATCH';
    a.lastActionSummary = 'Dispatched a convoy.';
  });
  probe('banner_morale', s => { s.logistics.blackBanner.morale = 42; });
  probe('polity_war_exhaustion', s => { s.livingRealm.polityPolitics.garam.warExhaustion = 64; });
  probe('religious_legitimacy', s => { s.livingRealm.polityPolitics.lumenhold.legitimacy = 42; });
  probe('dynastic_relationship', s => {
    s.npcMemories.aliya_jamiyeva = { ...(s.npcMemories.aliya_jamiyeva || {}), trust: 24, interactions: 3 };
  });
  probe('harvest_surplus', s => { s.economy.grainStoresT = 2400; s.economy.grainCapacityT = 2600; });
  probe('secure_trade_opportunity', s => {
    s.economy.treasurySM = 25000;
    s.livingRealm.tradeRoutes[0].status = 'open';
    s.livingRealm.tradeRoutes[0].currentFlowRatio = 0.98;
  });
  probe('frontier_settlement_scarcity', s => { s.livingRealm.settlementStates.frostgate.scarcityLevel = 55; });
  probe('war_frontier_readiness', s => { s.logistics.domainForces.readiness = 32; s.logistics.domainForces.reservistsCalled = 400; });
  probe('intelligence_dispatch', s => { s.intelligence.anomalies.push({ id: 'anom_test_31', title: 'Cipher Intercept', summary: 'Foreign dispatch intercepted at Outer Hall.', resolved: false }); });
  probe('administrative_debt', s => { s.economy.debtSM = 4200; });
  probe('npc_relationship_reckoning', s => {
    const a = Object.values(s.livingRealm.npcAgents)[0];
    s.npcMemories[a.id] = { ...(s.npcMemories[a.id] || {}), trust: 22, interactions: 4 };
  });
  probe('regional_legitimacy', s => { s.livingRealm.polityPolitics.valedorn.legitimacy = 36; });
  probe('curfew_aftermath', s => {
    s.eventEcosystem = {
      history: [{ id: 'prev_curfew', key: 'settlement_unrest', status: 'resolved', choiceId: 'impose_curfew', day: 20, subjectId: 'blackthorne_ward' }],
      cooldowns: {}
    };
    s.livingRealm.settlementStates.blackthorne_ward.unrest = 32;
  });
  probe('rationing_aftermath', s => {
    s.eventEcosystem = {
      history: [{ id: 'prev_ration', key: 'granary_pressure', status: 'resolved', choiceId: 'ration_by_charter', day: 20, subjectId: 'blackthorne_ward' }],
      cooldowns: {}
    };
    s.economy.grainStoresT = 900;
  });
  probe('blackfrost_assessment', s => { s.blackfrost.overallSeverity = 85; s.blackfrost.lastCouncilDay = 0; });
  probe('office_grant_rivalry', s => {
    const agent = s.livingRealm.npcAgents.cassian_garamov || Object.values(s.livingRealm.npcAgents)[0];
    agent.traitVector = { ...(agent.traitVector || {}), ambition: 84 };
    s.eventEcosystem = {
      history: [{ id: 'prev_grant', key: 'npc_ambition_petition', status: 'resolved', choiceId: 'grant_measured_office', day: 20, subjectId: agent.id }],
      cooldowns: {}
    };
  });

  probe('garamov_ironvein_coldflame', s => { s.livingRealm.settlementStates.ironvein.scarcityLevel = 32; });
  probe('garamov_grimwater_sluice', s => { s.livingRealm.settlementStates.grimwater.scarcityLevel = 35; });
  probe('garamov_crowglass_smugglers_blaze', s => { s.livingRealm.settlementStates.wolfcross.unrest = 28; });
  probe('garamov_frostgate_embargo_gambit', s => {
    assert.ok(s.livingRealm.settlementStates?.frostgate, 'Frostgate settlement state must exist');
    const currentEdges = s.livingRealm.directedRelationships;
    const edges = Array.isArray(currentEdges) ? currentEdges : Object.values(currentEdges || {});
    s.livingRealm.directedRelationships = [
      ...edges.filter(edge => !(edge?.fromId === 'rovan_iii' && edge?.toId === 'eldar_garamov')),
      { fromId: 'rovan_iii', toId: 'eldar_garamov', trust: 22, rivalry: 78 }
    ];
    const currentPacts = Array.isArray(s.livingRealm.diplomaticPacts) ? s.livingRealm.diplomaticPacts : [];
    s.livingRealm.diplomaticPacts = [
      ...currentPacts.filter(pact => pact?.id !== 'test_rimegard_trade_embargo'),
      { id: 'test_rimegard_trade_embargo', type: 'trade_embargo', status: 'active', parties: ['gar', 'garamov_domain'] }
    ];
  });
  probe('garamov_whitebarrow_restitution_envoy', s => { s.livingRealm.settlementStates.whitebarrow.unrest = 25; });
  probe('maelor_measured_requisition', s => { s.livingRealm.settlementStates.ironvein.scarcityLevel = 44; });
  probe('maelor_open_public_hearing', s => { s.livingRealm.settlementStates.blackthorne_ward.unrest = 56; });
  probe('maelor_pass_repair_compact', s => {
    s.livingRealm.tradeRoutes[0].status = 'disrupted';
    s.livingRealm.tradeRoutes[0].currentFlowRatio = 0.45;
  });
  assert.equal(triggered.size, 32, `Expected all 32 non-Halvar templates triggered, got ${triggered.size}`);
  const simLive = new GameSimulation({ seed: 3115 });
  simLive.state.economy.grainStoresT = 300;
  const selected = pickNextCampaignDilemma(simLive.state);
  assert.ok(selected && selected.id);
});
