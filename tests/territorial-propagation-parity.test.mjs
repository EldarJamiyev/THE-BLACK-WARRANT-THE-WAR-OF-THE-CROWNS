import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  selectTerritorialStatus,
  getDynamicSupplyDepotsForPolity,
  validateSiegePreconditions,
  initiateOverlandSiege,
  computeTerritorialFiscalImpact
} from '../game/territorial-engine.js';
import {
  selectPoliticalSituation,
  selectMilitarySituation,
  selectEconomicSituation
} from '../game/selectors/world-intelligence.js';
import { computeDailyGranaryTransition } from '../game/economy.js';

function advanceDays(sim, days) {
  for (let h = 0; h < days * 24; h++) {
    sim.stepHour();
  }
}

test('Phase 1: AI offensive siege preconditions normalize args, initiate canonical siege, and capitulate on starvation without clobbering player siege', () => {
  const sim = new GameSimulation();
  const s = sim.state;

  // Declare formal war between Valedorn and Garamov Domain
  const warRes = sim.declareWar('valedorn', 'border_claim', ['blackfen']);
  assert.equal(warRes.ok, true);

  // Legacy buggy object signature and corrected signature must both succeed now
  const legacyObjCheck = validateSiegePreconditions(s, sim.graph, 'frostgate', { attackerPolityId: 'valedorn', attackerStrength: 420 });
  const cleanCheck = validateSiegePreconditions(s, sim.graph, 'frostgate', 'valedorn', { attackerStrength: 420 });
  assert.equal(legacyObjCheck.ok, true);
  assert.equal(cleanCheck.ok, true);

  // Start player siege at blackfen AND AI siege at frostgate simultaneously
  s.logistics.playerParty.locationId = 'blackfen';
  s.logistics.playerParty.currentNodeId = 'blackfen';
  s.logistics.playerParty.route = [];
  const playerSiege = sim.startOverlandSiege('blackfen');
  assert.equal(playerSiege.ok, true);
  assert.equal(s.logistics.activeSiege?.settlementId, 'blackfen');

  const aiSiege = initiateOverlandSiege(s, sim.graph, 'frostgate', 'valedorn', {
    attackerStrength: 420,
    defenderGranaryDays: 2
  });
  assert.equal(aiSiege.ok, true);
  assert.equal(aiSiege.siege.settlementId, 'frostgate');
  assert.equal(aiSiege.siege.attackerPolityId, 'valedorn');
  // AI siege must not overwrite player activeSiege
  assert.equal(s.logistics.activeSiege?.settlementId, 'blackfen');

  // Tick 2 days: frostgate starves out and capitulates into Valedorn temporary military occupation
  const eventsDay1 = sim.tickActiveSiegesDaily();
  assert.equal(s.logistics.activeSiege?.settlementId, 'blackfen');
  const eventsDay2 = sim.tickActiveSiegesDaily();
  assert.ok(eventsDay2.some(e => /frostgate/i.test(e) && /capitulated/i.test(e)), 'Expected Frostgate capitulation event');

  const frostStatus = selectTerritorialStatus(s, 'frostgate', sim.graph);
  assert.equal(frostStatus.legalOwnerId, 'garamov_domain');
  assert.equal(frostStatus.controllerId, 'valedorn');
  assert.equal(frostStatus.isOccupied, true);
  assert.equal(Boolean(s.logistics.activeSieges.frostgate), false);
  // Player siege at blackfen must remain intact
  assert.equal(s.logistics.activeSiege?.settlementId, 'blackfen');
});

test('Phase 1: Occupied forward depots resupply Eldar, fiscal forecasts track conquests, and selectors/recon propagate live state & save round-trip', () => {
  const sim = new GameSimulation();
  const s = sim.state;
  const target = 'blackfen';

  const beforeEco = selectEconomicSituation(sim);
  const beforePol = selectPoliticalSituation(sim).polities.find(p => p.id === 'garamov_domain');
  const beforeMil = selectMilitarySituation(sim);
  const beforeDomainCount = beforePol.settlementCount;
  const beforeFortCount = beforeMil.blackBannerCommand.fortifications.length;

  const warRes = sim.declareWar('valedorn', 'border_claim', [target]);
  assert.equal(warRes.ok, true);

  s.logistics.playerParty.locationId = target;
  s.logistics.playerParty.currentNodeId = target;
  s.logistics.playerParty.route = [];
  s.logistics.blackBanner.carriedGrainT = 8;

  const siegeRes = sim.startOverlandSiege(target);
  assert.equal(siegeRes.ok, true);
  // Force surrender via siege operation
  s.logistics.activeSieges[target].defenderMoralePct = 10;
  s.logistics.activeSieges[target].defenderGranaryDays = 1;
  sim.tickActiveSiegesDaily();

  const occStatus = selectTerritorialStatus(s, target, sim.graph);
  assert.equal(occStatus.legalOwnerId, 'valedorn');
  assert.equal(occStatus.controllerId, 'garamov_domain');
  assert.equal(occStatus.isOccupied, true);

  // Dynamic depot resolution must include occupied blackfen
  const depots = getDynamicSupplyDepotsForPolity(s, 'garamov_domain');
  assert.equal(depots.has(target), true);

  // Daily granary transition must recognize occupied blackfen as friendly depot
  const granStep = computeDailyGranaryTransition(s.economy, s.logistics, false, { state: s });
  assert.equal(granStep.atFriendlyDepot, true);

  // Advance 2 days parked at occupied blackfen: carried grain must resupply rather than starve down
  const carriedBefore = s.logistics.blackBanner.carriedGrainT;
  advanceDays(sim, 2);
  assert.ok(s.logistics.blackBanner.carriedGrainT >= carriedBefore, 'Expected forward occupied depot to resupply Black Banner carried grain');

  // Economic selector must include territorial fiscal impact in forecast
  const occFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
  const occEco = selectEconomicSituation(sim);
  assert.equal(occEco.forecast.dailyTerritorialNetSM, occFiscal.dailyNetTerritorialSM);
  assert.notEqual(occEco.territorialAnnualNetSM, 0);

  // Military selector must include newly occupied blackfen with live garrison strength
  const occMil = selectMilitarySituation(sim);
  const blackfenFort = occMil.blackBannerCommand.fortifications.find(f => f.id === target);
  assert.ok(blackfenFort, 'Expected occupied blackfen in selectMilitarySituation.blackBannerCommand.fortifications');
  assert.equal(blackfenFort.isOccupied, true);
  assert.equal(blackfenFort.garrison, occStatus.garrisonStrength);

  // Scout recon must report live garrison rather than static Day-1 value
  s.livingRealm.settlementStates[target].garrisonStrength = 135;
  sim.enqueueCommand({ type: 'DISPATCH_SCOUT_RECON', targetNodeId: target });
  sim.flushCommandQueue();
  assert.equal(s.intelligence.verifiedRecon[target].garrisonEstimate, 135);

  // Ratify peace transferring permanent legal ownership of blackfen
  const activeWar = s.livingRealm.activeWars.find(w => w.status === 'active');
  const peaceRes = sim.proposePeaceSettlement(activeWar.id, {
    peaceType: 'negotiated',
    cedeHoldings: [target],
    warReparationsSM: 500,
    forceAccept: true
  });
  assert.equal(peaceRes.ok, true);

  const postPol = selectPoliticalSituation(sim).polities.find(p => p.id === 'garamov_domain');
  assert.equal(postPol.settlementCount, beforeDomainCount + 1);
  const postMil = selectMilitarySituation(sim);
  assert.equal(postMil.blackBannerCommand.fortifications.length, beforeFortCount + 1);

  // Ruler succession must propagate into selectPoliticalSituation
  const succRes = sim.applySuccessionOrVassalage('valedorn', {
    newRulerId: 'edric_aldricson',
    newRulerName: 'Prince Edric Aldricson',
    reason: 'Conclave Coronation'
  });
  assert.equal(succRes.ok, true);
  const valPol = selectPoliticalSituation(sim).polities.find(p => p.id === 'valedorn');
  assert.equal(valPol.rulerId, 'edric_aldricson');
  assert.equal(valPol.rulerName, 'Prince Edric Aldricson');

  // Save/load round-trip preserves annexed owner, garrison, and new ruler
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation();
  sim2.importSnapshot(snap);
  const reloadedStatus = selectTerritorialStatus(sim2.state, target, sim2.graph);
  assert.equal(reloadedStatus.legalOwnerId, 'garamov_domain');
  assert.equal(reloadedStatus.controllerId, 'garamov_domain');
  assert.equal(reloadedStatus.isOccupied, false);
  assert.equal(selectPoliticalSituation(sim2).polities.find(p => p.id === 'valedorn').rulerId, 'edric_aldricson');
  assert.ok(beforeEco.available);
});
