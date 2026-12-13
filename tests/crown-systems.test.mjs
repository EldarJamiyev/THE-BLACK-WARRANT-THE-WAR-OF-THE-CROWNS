import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  createCouncilMotion,
  purchasePoliticalFavor,
  callPoliticalFavor,
  castCouncilVote,
  recordKurultaiDecision,
  recordAvarranCouncilDecision,
  evaluateGovernmentConstraint,
  declareCampaign,
  recordCampaignBattleResult,
  calculateWarScore,
  draftPeaceTreaty,
  sealPeaceTreaty,
  setCompanyLoadout,
  queueProvincialInfrastructure,
  researchStateDoctrine,
  tickCrownSystemsDaily,
  distributeEmergencyGrain,
  crownSystemsSummary
} from '../game/crown-systems.js';
import { deliverEpistemicItem, getNpcEpistemicView } from '../game/living-realm.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import { computeCompanyLoadoutModifiers, presentPhysicalAsset, recordHouseChronicle, sendDiplomaticDispatch, startIntelligenceOperation, setDomainLaw } from '../game/crown-systems.js';

function deliverMotionTo(state, voterId, eventId) {
  const known = getNpcEpistemicView(state, voterId).knownFacts.some(item => item.eventId === eventId);
  if (known) return true;
  const pending = (state.livingRealm.pendingDispatches || []).find(item =>
    item.npcId === voterId && item.payload?.eventId === eventId
  );
  if (!pending) return false;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const deliveryDay = Math.max(currentDay, Number(pending.deliverOnDay || currentDay));
  state.meta.totalDaysElapsed = deliveryDay - 1;
  const delivered = deliverEpistemicItem(state, voterId, pending.kind, pending.payload);
  state.livingRealm.pendingDispatches = state.livingRealm.pendingDispatches.filter(item => item.id !== pending.id);
  return delivered || getNpcEpistemicView(state, voterId, deliveryDay).knownFacts.some(item => item.eventId === eventId);
}

function deliverAllForMotion(state, motion) {
  for (const voterId of motion.voterIds) deliverMotionTo(state, voterId, motion.ballotEventId);
}

test('Crown Systems: council ballots are courier-gated and written favors are binding votes', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.logistics.playerParty.locationId = 'blackthorne_keep';

  const treasuryBeforeFavor = state.economy.treasurySM;
  const purchased = purchasePoliticalFavor(state, sim.graph, {
    obligorId: 'aliya_jamiyeva',
    paidSM: 450,
    writtenTerms: 'Written affirmative vote on one subsequent charter motion.'
  });
  assert.equal(purchased.ok, true);
  assert.equal(purchased.favor.status, 'owed');
  assert.equal(state.economy.treasurySM, treasuryBeforeFavor - 450);

  const opened = createCouncilMotion(state, sim.graph, {
    title: 'Authorize the winter reserve charter',
    type: 'domain_law',
    scope: 'war_council'
  });
  assert.equal(opened.ok, true);
  const motion = opened.motion;
  assert.ok(motion.voterIds.includes('aliya_jamiyeva'));
  assert.equal(motion.status, 'ballots_in_transit');

  const aliyaPending = state.livingRealm.pendingDispatches.find(item =>
    item.npcId === 'aliya_jamiyeva' && item.payload?.eventId === motion.ballotEventId
  );
  if (aliyaPending) {
    const premature = castCouncilVote(state, motion.id, 'aliya_jamiyeva', 'yes');
    assert.equal(premature.ok, false);
    assert.match(premature.message, /physically reaches/i);
  }

  assert.equal(deliverMotionTo(state, 'aliya_jamiyeva', motion.ballotEventId), true);
  const called = callPoliticalFavor(state, purchased.favor.id, motion.id);
  assert.equal(called.ok, true);
  assert.equal(called.favor.status, 'called');
  assert.ok(motion.votes.some(vote => vote.voterId === 'aliya_jamiyeva' && vote.vote === 'yes' && vote.source === 'called_written_favor'));
});

test('Crown Systems: seven-elector threshold, war evidence and modular peace resolve through one campaign ledger', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.logistics.playerParty.locationId = 'blackthorne_keep';
  state.meta.totalDaysElapsed = 4;

  const opened = createCouncilMotion(state, sim.graph, {
    title: 'Declare a defensive campaign against Valedorn',
    type: 'war_declaration',
    scope: 'seven_electors'
  });
  assert.equal(opened.ok, true);
  assert.equal(opened.motion.voterIds.length, 7);
  assert.equal(opened.motion.quorumRequired, 4);
  deliverAllForMotion(state, opened.motion);

  for (const voterId of opened.motion.voterIds.slice(0, 3)) {
    assert.equal(castCouncilVote(state, opened.motion.id, voterId, 'yes').ok, true);
  }
  assert.notEqual(opened.motion.status, 'passed');
  assert.equal(castCouncilVote(state, opened.motion.id, opened.motion.voterIds[3], 'yes').ok, true);
  assert.equal(opened.motion.status, 'passed');

  const campaign = declareCampaign(state, sim.graph, {
    targetPolityId: 'valedorn',
    councilMotionId: opened.motion.id,
    casusBelli: 'defence_of_the_closed_frontier'
  });
  assert.equal(campaign.ok, true);

  for (let index = 1; index <= 3; index++) {
    const battleId = `test_verified_battle_${String(index).padStart(3, '0')}`;
    state.meta.appliedBattleIds.push(battleId);
    assert.equal(recordCampaignBattleResult(state, {
      warId: campaign.war.id,
      battleId,
      winnerPolityId: 'garamov_domain',
      locationId: 'valedorn_city',
      evidenceRef: battleId
    }).ok, true);
  }
  const targetSite = state.livingRealm.settlementStates.valedorn_city;
  assert.ok(targetSite);
  targetSite.ownerPolityId = 'valedorn';
  targetSite.occupationPolityId = null;
  state.logistics.activeSieges.valedorn_city = {
    active: true,
    polityId: 'valedorn',
    progressPct: 90,
    wallIntegrityPct: 10
  };
  const unsupportedCession = draftPeaceTreaty(state, sim.graph, {
    warId: campaign.war.id,
    demands: [{ type: 'cede_location', locationId: 'valedorn_city' }]
  });
  assert.equal(unsupportedCession.ok, false);
  assert.match(unsupportedCession.message, /physical occupation/i);

  targetSite.occupationPolityId = 'garamov_domain';
  const score = calculateWarScore(state, sim.graph, campaign.war.id);
  assert.equal(score.ok, true);
  assert.ok(score.score >= 52);
  assert.equal(score.components.verifiedBattles, 36);

  const draft = draftPeaceTreaty(state, sim.graph, {
    warId: campaign.war.id,
    demands: [
      { type: 'cede_location', locationId: 'valedorn_city' },
      { type: 'truce', days: 30 }
    ]
  });
  assert.equal(draft.ok, true);
  const sealed = sealPeaceTreaty(state, sim.graph, { draftId: draft.draft.id });
  assert.equal(sealed.ok, true);
  assert.equal(sealed.treaty.clauses[0].type, 'cede_location');
  assert.equal(campaign.war.status, 'peace_signed');
  assert.equal(targetSite.ownerPolityId, 'garamov_domain');
  assert.equal(targetSite.occupationPolityId, null);
  assert.equal(sim.graph.getNode('valedorn_city').polityId, 'garamov_domain');
  assert.equal(targetSite.lastTerritorialTransferTreatyId, draft.draft.id);

  const renewedWar = declareCampaign(state, sim.graph, {
    targetPolityId: 'valedorn',
    councilMotionId: opened.motion.id
  });
  assert.equal(renewedWar.ok, false);
  assert.match(renewedWar.message, /truce remains binding/i);
});

test('Crown Systems: doctrine, works, company procurement and grain relief spend real state', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.logistics.playerParty.locationId = 'blackthorne_keep';
  const openingTreasury = state.economy.treasurySM;
  const openingGrain = state.economy.grainStoresT;

  const loadout = setCompanyLoadout(state, {
    companyId: 'c1',
    composition: { shieldbearers: 35, mountainScouts: 15, crossbowmen: 35, sappers: 15 }
  });
  assert.equal(loadout.ok, true);
  assert.ok(loadout.procurementSM > 0);
  assert.equal(state.logistics.blackBanner.companies.find(c => c.id === 'c1').composition.crossbowmen, 35);
  const loadoutModifiers = computeCompanyLoadoutModifiers(state);
  assert.ok(loadoutModifiers.compositionPct.crossbowmen > 0);
  const battle = new TacticalBattleEngine({ scenarioId: 'walled_siege', locationId: 'blackfen', playerStrength: 160, companyComposition: loadoutModifiers.compositionPct, siegeContext: { wallIntegrityPct: 92, timberSiegeWorksPct: 10 } });
  assert.ok(battle.units.find(unit => unit.id === 'p_3').men > 0);
  if (loadoutModifiers.compositionPct.sappers >= 18) assert.ok(battle.abilities.sapper_charge);

  const works = queueProvincialInfrastructure(state, {
    locationId: 'blackthorne_keep',
    buildingId: 'signal_tower'
  });
  assert.equal(works.ok, true);
  assert.ok(state.politics.crownSystems.infrastructure.blackthorne_keep.queue.length === 1);

  const doctrine = researchStateDoctrine(state, { doctrineId: 'winter_semaphore_relays' });
  assert.equal(doctrine.ok, true);
  assert.equal(state.politics.crownSystems.doctrine.queue.length, 1);

  const site = state.livingRealm.settlementStates.blackthorne_keep;
  const beforeFood = Number(site.foodBalanceT || 0);
  const relief = distributeEmergencyGrain(state, { locationId: 'blackthorne_keep', tonnes: 40 });
  assert.equal(relief.ok, true);
  assert.equal(state.economy.grainStoresT, openingGrain - 40);
  assert.equal(site.foodBalanceT, beforeFood + 40);
  assert.ok(state.economy.treasurySM < openingTreasury);
});

test('Crown Systems: institutional consent, insurgency and migration remain grounded in live settlement state', () => {
  const sim = new GameSimulation();
  const state = sim.state;

  const blocked = evaluateGovernmentConstraint(state, 'steppe', 'major_campaign');
  assert.equal(blocked.allowed, false);
  const assembly = recordKurultaiDecision(state, {
    consented: true,
    assemblyRecord: 'Recorded Kurultai assembly minutes — seasonal campaign consent.'
  });
  assert.equal(assembly.ok, true);
  assert.equal(evaluateGovernmentConstraint(state, 'steppe', 'major_campaign').allowed, true);

  const settlement = state.livingRealm.settlementStates.blackthorne_keep;
  settlement.unrest = 76;
  settlement.manpowerPool = 700;
  state.meta.totalDaysElapsed = 0;
  tickCrownSystemsDaily(state, sim.graph);
  const summary = crownSystemsSummary(state, sim.graph);
  assert.ok(summary.activeCoalitions.some(item => item.locationId === 'blackthorne_keep'));
  assert.ok(summary.activeInsurgencies.some(item => item.locationId === 'blackthorne_keep'));
});


test('Crown Systems: diplomatic dispatches, intelligence operations and physical evidence use verified records', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.logistics.playerParty.locationId = 'blackthorne_keep';

  const dispatch = sendDiplomaticDispatch(state, sim.graph, {
    targetPolityId: 'valedorn',
    dispatchType: 'non_aggression',
    message: 'Thirty-day frontier truce pending formal reply.'
  });
  assert.equal(dispatch.ok, true);
  assert.ok(['courier_queued','delivered'].includes(dispatch.dispatch.status));
  if (dispatch.dispatch.status === 'courier_queued') {
    const courier = state.livingRealm.pendingDispatches.find(item => item.npcId === dispatch.dispatch.recipientId && item.payload?.eventId === dispatch.dispatch.eventId);
    assert.ok(courier);
    assert.ok(courier.distanceKm >= 0);
    assert.ok(courier.deliverOnDay >= dispatch.dispatch.issuedDay);
  }

  const network = (state.roguery?.spyNetworks || []).find(item => sim.graph.getNode(item.targetId));
  if (network) {
    const operation = startIntelligenceOperation(state, sim.graph, { targetId: network.targetId, operationType: 'counter_espionage' });
    assert.equal(operation.ok, true);
    assert.equal(operation.operation.status, 'active');
    assert.ok(operation.operation.durationDays >= 14);
  }

  const original = presentPhysicalAsset(state, { assetId: 'nightfall', recipientId: 'aliya_jamiyeva' });
  assert.equal(original.ok, true);
  assert.equal(original.presentation.evidenceWeight, 'authenticated_physical_record');
  const unknown = presentPhysicalAsset(state, { assetId: 'aldric_crimson_letter', recipientId: 'aliya_jamiyeva' });
  assert.equal(unknown.ok, false);
  assert.match(unknown.message, /location has not been verified/i);

  state.meta.appliedBattleIds.push('verified_chronicle_evidence_001');
  const chronicle = recordHouseChronicle(state, {
    eventId: 'verified_test_charter_event',
    title: 'Recorded Charter Precedent',
    detail: 'A unit-test verified entry in the chronicle ledger.',
    evidenceRef: 'verified_chronicle_evidence_001'
  });
  assert.equal(chronicle.ok, true);
  assert.equal(recordHouseChronicle(state, { eventId: 'verified_test_charter_event', evidenceRef: 'verified_chronicle_evidence_001' }).duplicate, true);
  assert.ok(state.politics.crownSystems.dynasticRenown >= 3);
  assert.equal(recordHouseChronicle(state, { eventId: 'unsupported_claim', evidenceRef: 'invented_reference' }).ok, false);
});

test('Crown Systems: passed council authority is required for law changes and the tariff remains canon-bounded', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.logistics.playerParty.locationId = 'blackthorne_keep';
  const opened = createCouncilMotion(state, sim.graph, {
    title: 'Amend frontier tariff within the Compact range',
    type: 'domain_law',
    scope: 'war_council'
  });
  assert.equal(opened.ok, true);
  deliverAllForMotion(state, opened.motion);
  for (const voterId of opened.motion.voterIds.slice(0, opened.motion.quorumRequired)) {
    assert.equal(castCouncilVote(state, opened.motion.id, voterId, 'yes').ok, true);
  }
  assert.equal(opened.motion.status, 'passed');
  const changed = setDomainLaw(state, {
    councilMotionId: opened.motion.id,
    lawId: 'frontierTariffPct',
    value: 3.5
  });
  assert.equal(changed.ok, true);
  assert.equal(state.economy.cargoTollPct, 3.5);
  const callUp = setDomainLaw(state, { councilMotionId: opened.motion.id, lawId: 'reservistCallUpPct', value: 35 });
  assert.equal(callUp.ok, true);
  assert.equal(state.logistics.domainForces.reservistCallUpMax, Math.floor(state.logistics.domainForces.reservistsMax * 0.35));
  sim.enqueueCommand({ type: 'CALL_RESERVISTS', count: 1800 });
  sim.flushCommandQueue();
  assert.equal(state.logistics.domainForces.reservistsCalled, Math.floor(state.logistics.domainForces.reservistsMax * 0.35));
  const blocked = setDomainLaw(state, {
    councilMotionId: opened.motion.id,
    lawId: 'frontierTariffPct',
    value: 5
  });
  assert.equal(blocked.ok, false);
  const roundTrip = new GameSimulation();
  roundTrip.loadFromSnapshot(sim.exportSnapshot());
  assert.deepEqual(roundTrip.state.politics.crownSystems.domainLaws, state.politics.crownSystems.domainLaws);
  assert.equal(roundTrip.state.politics.crownSystems.dynasticRenown, state.politics.crownSystems.dynasticRenown);
  assert.equal(roundTrip.state.logistics.domainForces.reservistCallUpMax, state.logistics.domainForces.reservistCallUpMax);
});


test('Crown Systems: asymmetric governments enforce their actual institutional and supply constraints', () => {
  const sim = new GameSimulation();
  const state = sim.state;
  state.livingRealm.tradeRoutes = [];
  for (const [locationId, site] of Object.entries(state.livingRealm.settlementStates || {})) {
    const owner = site.ownerPolityId || sim.graph.getNode(locationId)?.polityId;
    if (owner === 'thornwald') site.garrisonReadiness = 0;
  }
  assert.equal(evaluateGovernmentConstraint(state, 'ashen', 'extended_campaign').allowed, false);
  assert.equal(evaluateGovernmentConstraint(state, 'ordel', 'river_campaign', { graph: sim.graph }).allowed, false);
  assert.equal(evaluateGovernmentConstraint(state, 'skeld', 'inland_siege', { hasCoastalSupply: false }).allowed, false);
  assert.equal(evaluateGovernmentConstraint(state, 'avarran', 'major_campaign').allowed, false);
  assert.equal(evaluateGovernmentConstraint(state, 'thornwald', 'extended_campaign', { graph: sim.graph }).allowed, false);
  assert.equal(evaluateGovernmentConstraint(state, 'veyrmark', 'declare_war').allowed, false);

  const council = recordAvarranCouncilDecision(state, {
    consented: true,
    assemblyRecord: 'Council of Banner Lords minutes authorize the seasonal host.'
  });
  assert.equal(council.ok, true);
  assert.equal(evaluateGovernmentConstraint(state, 'avarran', 'major_campaign').allowed, true);
});
