import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { MAELOR_GARAMOV_ARCHIVE_DOSSIER, MAELOR_GARAMOV_LEGACY, MAELOR_LEGACY_EVENT_TEMPLATES } from '../game/maelor-garamov-legacy.js';
import {
  CAMPAIGN_EVENT_TEMPLATES,
  evaluateCampaignEventCandidates,
  recordCampaignDilemmaResolution,
  tickCampaignWorldEvents
} from '../game/campaign-event-engine.js';

function makeState() {
  return {
    meta: { seed: 7411, totalDaysElapsed: 20 },
    politics: { storyFlags: {} },
    economy: { treasurySM: 5000, marketHistory: { goldmereGrainPrice: 18 } },
    morality: { honour: 50, legality: 50, mercy: 50, dread: 0 },
    eventEcosystem: { version: 1, nextSerial: 1, history: [], cooldowns: {}, locationProjects: [], totals: {} },
    livingRealm: {
      settlementStates: {
        ironvein: { id: 'ironvein', name: 'Ironvein', population: 1800, scarcityLevel: 40, unrest: 28, commercialActivity: 100, tradeIntegrity: 70 },
        blackthorne_ward: { id: 'blackthorne_ward', name: 'Blackthorne Ward', population: 4400, scarcityLevel: 10, unrest: 52, commercialActivity: 100, tradeIntegrity: 80 }
      },
      tradeRoutes: [{ id: 'rimegate_route', name: 'Rimegate Road', status: 'disrupted', currentFlowRatio: 0.45, nodes: ['ironvein', 'blackthorne_ward'] }]
    }
  };
}

function resolve(state, template, event, choiceId) {
  return recordCampaignDilemmaResolution(
    state,
    { ...event, campaignEngine: true, recurrenceKey: template.key, id: 'test_' + template.key },
    choiceId,
    state.meta.totalDaysElapsed + 1
  );
}

test('Maelor archive separates binding history, interpretation and unresolved details', () => {
  assert.equal(MAELOR_GARAMOV_LEGACY.name, 'Maelor Garamov');
  assert.equal(MAELOR_GARAMOV_LEGACY.popularEpithet, 'The Chain-Breaker');
  assert.equal(MAELOR_GARAMOV_LEGACY.constitutionalEpithet, 'The Measure-Keeper');
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.originalSurveyAreaKm2, 18240);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.principalPillars, 121);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.subsidiaryCairns, 387);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.currentRestoredFrontierKm, 565);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.currentPopulation, 31600);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.currentWatchStations, 31);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.campaignPresence, 'historical figure; never add Maelor to the living NPC roster or Day-1 location presence');
  assert.ok(MAELOR_GARAMOV_LEGACY.unresolved.some(item => item.includes('genealogy')));
  assert.ok(MAELOR_GARAMOV_LEGACY.unresolved.some(item => item.includes('lifespan')));
  assert.equal(MAELOR_GARAMOV_ARCHIVE_DOSSIER.id, 'maelor-chain-breaker');
  assert.equal(MAELOR_GARAMOV_ARCHIVE_DOSSIER.portrait, 'assets/art/characters/Maelor Garamov, the legendary founder of the Garamov Domain known as The Chain-Breaker and The Measure-Keeper, a rugged, broad-shouldered former bonded mountain labourer turned founding leader.jpg');
  assert.equal(MAELOR_GARAMOV_ARCHIVE_DOSSIER.sections.length, 6);
  const loreRenderer = fs.readFileSync(new URL('../fandom-lore.js', import.meta.url), 'utf8');
  assert.match(loreRenderer, /entry\.portrait[\s\S]*fandom-lore-portrait/);
  assert.equal(MAELOR_LEGACY_EVENT_TEMPLATES.length, 3);
});

test('Maelor legacy dilemmas are registered once and expose live, finite choices', () => {
  const keys = MAELOR_LEGACY_EVENT_TEMPLATES.map(item => item.key);
  assert.deepEqual(keys, ['maelor_measured_requisition', 'maelor_open_public_hearing', 'maelor_pass_repair_compact']);
  for (const template of MAELOR_LEGACY_EVENT_TEMPLATES) {
    assert.equal(template.oneShot, true);
    assert.equal(typeof template.inspect, 'function');
    assert.equal(typeof template.build, 'function');
    assert.ok(CAMPAIGN_EVENT_TEMPLATES.some(item => item.key === template.key), template.key + ' must be registered in the live engine');
  }
  assert.equal(new Set(CAMPAIGN_EVENT_TEMPLATES.map(item => item.key)).size, CAMPAIGN_EVENT_TEMPLATES.length);
});

test('measured requisition imports only when affordable and never counts pending grain as delivered', () => {
  const state = makeState();
  const template = MAELOR_LEGACY_EVENT_TEMPLATES.find(item => item.key === 'maelor_measured_requisition');
  const facts = template.inspect(state);
  assert.equal(facts.settlementId, 'ironvein');
  const event = template.build(state, facts);
  const purchase = event.choices.find(item => item.id === 'maelor_buy_measured_relief');
  assert.ok(purchase);
  assert.equal(purchase.effects.treasurySM, -purchase.effects.pendingGrainImportsT * 18);
  assert.equal(purchase.effects.settlementDelta, undefined, 'ordered grain must not reduce scarcity before delivery');
  state.economy.treasurySM = 1;
  const poorEvent = template.build(state, template.inspect(state));
  assert.equal(poorEvent.choices.some(item => item.id === 'maelor_buy_measured_relief'), false, 'unaffordable relief must not be offered');
  assert.ok(poorEvent.choices.length >= 2);
  assert.equal(resolve(state, template, poorEvent, poorEvent.choices[0].id), true);
  assert.equal(state.politics.storyFlags['second_founding:' + template.key], true);
  state.eventEcosystem.history = [];
  assert.equal(evaluateCampaignEventCandidates(state).some(item => item.template.key === template.key), false, 'one-shot lock must survive bounded history pruning');
});

test('open hearing uses current unrest and charges only when funds exist', () => {
  const state = makeState();
  const template = MAELOR_LEGACY_EVENT_TEMPLATES.find(item => item.key === 'maelor_open_public_hearing');
  const facts = template.inspect(state);
  assert.equal(facts.settlementId, 'blackthorne_ward');
  const funded = template.build(state, facts);
  const hearing = funded.choices.find(item => item.id === 'maelor_fund_open_hearing');
  assert.equal(hearing.effects.treasurySM, -80);
  state.economy.treasurySM = 20;
  const unfunded = template.build(state, template.inspect(state));
  assert.ok(unfunded.choices.some(item => item.id === 'maelor_schedule_local_hearing'));
  assert.equal(unfunded.choices.some(item => item.id === 'maelor_fund_open_hearing'), false);
  const executive = unfunded.choices.find(item => item.id === 'maelor_issue_unreviewed_order');
  assert.equal(executive.effects.legality, -5);
  assert.equal(resolve(state, template, unfunded, executive.id), true);
});

test('pass repair creates a finite paid project and applies completion effects once', () => {
  const state = makeState();
  const template = MAELOR_LEGACY_EVENT_TEMPLATES.find(item => item.key === 'maelor_pass_repair_compact');
  const facts = template.inspect(state);
  assert.equal(facts.routeId, 'rimegate_route');
  assert.equal(facts.settlementId, 'ironvein');
  const event = template.build(state, facts);
  const repair = event.choices.find(item => item.id === 'maelor_fund_measured_pass_repair');
  assert.ok(repair?.domainLocationProject);
  assert.equal(repair.domainLocationProject.durationDays, 45);
  assert.deepEqual(repair.domainLocationProject.completionRouteDelta, { id: 'rimegate_route', flowRatioDelta: 0.28 });
  assert.equal(repair.effects.treasurySM, -240);
  assert.deepEqual(repair.effects.settlementDelta, { id: 'ironvein', commercialActivity: -8, tradeIntegrity: 2 });
  // The engine applies the selected choice's immediate settlement delta before
  // recordCampaignDilemmaResolution schedules the delayed project.
  state.livingRealm.settlementStates.ironvein.commercialActivity -= 8;
  state.livingRealm.settlementStates.ironvein.tradeIntegrity += 2;
  assert.equal(resolve(state, template, event, repair.id), true);
  assert.equal(state.eventEcosystem.locationProjects[0].status, 'active');
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity, 92);
  state.meta.totalDaysElapsed = state.eventEcosystem.locationProjects[0].endsOnDay - 2;
  tickCampaignWorldEvents(state);
  assert.equal(state.eventEcosystem.locationProjects[0].status, 'active');
  state.meta.totalDaysElapsed += 1;
  tickCampaignWorldEvents(state);
  assert.equal(state.eventEcosystem.locationProjects[0].status, 'completed');
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity, 100);
  assert.equal(state.livingRealm.settlementStates.ironvein.tradeIntegrity, 77);
  assert.equal(state.livingRealm.settlementStates.ironvein.unrest, 26);
  assert.equal(state.livingRealm.tradeRoutes[0].currentFlowRatio, 0.73);
  assert.equal(state.livingRealm.tradeRoutes[0].status, 'open');
  tickCampaignWorldEvents(state);
  assert.equal(state.livingRealm.settlementStates.ironvein.commercialActivity, 100, 'completion applies exactly once');
});

test('Maelor remains a historical archive figure; his integration never creates a live NPC or map presence', () => {
  const state = makeState();
  assert.equal(state.livingRealm.npcAgents?.maelor_garamov, undefined);
  assert.equal(Boolean(state.parties?.some(item => item?.characterId === 'maelor_garamov')), false);
  assert.equal(MAELOR_GARAMOV_LEGACY.invariants.supernatural, false);
});
