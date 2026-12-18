import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { validateCampaignState } from '../game/storage.js';
import { TacticalBattleEngine, mapLocationToTacticalSpec } from '../game/tactical-battle.js';
import {
  selectTerritorialStatus,
  establishMilitaryOccupation,
  computeTerritorialFiscalImpact
} from '../game/territorial-engine.js';
import { resolveFriendlyDepots, tickLogisticsDaily } from '../game/logistics.js';
import { resolveLocationGovernanceProfile } from '../game/governed-continent.js';
import { selectLocationDossier } from '../game/selectors/world-intelligence.js';
import { SAVE_SCHEMA_VERSION, computeAuthoritativeStateFingerprint, validateSimulationInvariants } from '../game/living-realm.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { MAP_LENSES, MAP_LENS_LEGENDS } from '../game/map-renderer.js';
import { GUIDED_FIRST_WEEK_BRIEFINGS } from '../game/onboarding.js';

function runDeterministicBattle(options, orders = ['F8', 'F3']) {
  const battle = new TacticalBattleEngine(options);
  battle.startBattle();
  for (const order of orders) battle.issueOrder(order);
  for (let i = 0; i < 1200 && battle.phase !== 'victory' && battle.phase !== 'defeat'; i++) {
    battle.step(0.25);
  }
  return battle;
}

test('Peak Master Golden Path: Real MARCH_TO -> Remote Siege Rejection -> Arrival Siege -> Real TacticalBattleEngine Defeat & Victory -> Occupation -> Peace Ratification -> Save/Load Parity', () => {
  const sim = new GameSimulation({ seed: 91021 });
  const targetId = 'blackfen';

  // 1. Canonical Day 1 opening invariant
  assert.equal(sim.state.logistics.playerParty.locationId, 'blackthorne_keep');
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, 200);
  assert.equal(sim.state.logistics.blackBanner.totalSworn, 1000);

  // 2. Declare formal war on Valedorn with lawful war goal targeting Blackfen
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: [targetId]
  });
  assert.equal(warRes.ok, true, 'Formal war declaration must succeed');
  const war = sim.state.livingRealm.activeWars.find(w => w.defenders.includes('valedorn'));
  assert.ok(war && war.id);

  // 3. Negative proof: START_SIEGE must be REJECTED while player army is still at Blackthorne Keep
  const remoteSiege = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId });
  assert.equal(remoteSiege.ok, false, 'Remote siege before physical arrival must be rejected');
  assert.match(remoteSiege.message || '', /march|present|arrive/i);

  // 4. Real overland journey via MARCH_TO + real hourly ticks (NO playerParty.locationId teleport!)
  const marchRes = sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: targetId });
  assert.equal(marchRes.ok, true, 'Real MARCH_TO route planning must succeed');
  assert.ok(sim.state.logistics.playerParty.route.length >= 1, 'Route must contain real road edges');

  let ticks = 0;
  while (sim.state.logistics.playerParty.locationId !== targetId && ticks < 24 * 60) {
    sim.stepHour();
    ticks++;
  }
  assert.equal(sim.state.logistics.playerParty.locationId, targetId, 'Army must arrive at Blackfen through real hourly ticks');
  assert.equal(sim.state.logistics.playerParty.route.length, 0);
  assert.ok(ticks > 0, 'Arrival must consume real travel hours');

  // 5. Initiate lawful siege upon physical arrival
  const siegeRes = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId });
  assert.equal(siegeRes.ok, true, 'Lawful siege at physically arrived enemy settlement must succeed');
  assert.equal(sim.state.livingRealm.settlementStates[targetId].underSiege, true);

  // 6. Real TacticalBattleEngine DEFEAT branch -> occupation MUST NOT be established
  const spec = mapLocationToTacticalSpec(targetId);
  assert.equal(spec.locationId, targetId);
  const defeatBattle = runDeterministicBattle({
    locationId: targetId,
    scenarioId: 'walled_siege',
    playerStrength: 30,
    battleSequence: 1,
    campaignContext: { operationalFatigue: 98, grainDaysLeft: 0 },
    siegeContext: { settlementId: targetId, wallIntegrity: 100 }
  }, ['F9', 'F1']);
  assert.equal(defeatBattle.phase, 'defeat', 'Severely outnumbered fatigued assault must resolve as genuine defeat');
  assert.ok(defeatBattle.aftermath && defeatBattle.aftermath.outcome === 'defeat');

  const defeatApply = sim.enqueueCommand({ type: 'APPLY_BATTLE_AFTERMATH', aftermath: defeatBattle.aftermath });
  assert.equal(defeatApply.ok, true);
  const afterDefeatStatus = selectTerritorialStatus(sim, targetId);
  assert.equal(afterDefeatStatus.isOccupied, false, 'Defeat MUST NOT establish military occupation');
  assert.equal(afterDefeatStatus.legalOwnerId, 'valedorn');

  // 7. Real TacticalBattleEngine VICTORY branch -> establishes Temporary Military Occupation
  if (!sim.state.livingRealm.settlementStates[targetId].underSiege) {
    const reSiege = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId });
    assert.equal(reSiege.ok, true);
  }
  const victoryBattle = runDeterministicBattle({
    locationId: targetId,
    scenarioId: 'walled_siege',
    playerStrength: 600,
    battleSequence: 2,
    siegeContext: { settlementId: targetId, wallIntegrity: 25 }
  }, ['F8', 'F3']);
  assert.equal(victoryBattle.phase, 'victory', 'Full-strength siege assault must resolve as genuine victory');
  assert.ok(victoryBattle.aftermath && victoryBattle.aftermath.outcome === 'victory');

  const victoryApply = sim.enqueueCommand({ type: 'APPLY_BATTLE_AFTERMATH', aftermath: victoryBattle.aftermath });
  assert.equal(victoryApply.ok, true);

  const occStatus = selectTerritorialStatus(sim, targetId);
  assert.equal(occStatus.legalOwnerId, 'valedorn', 'Legal owner must remain Valedorn under temporary occupation');
  assert.equal(occStatus.controllerId, 'garamov_domain', 'Controller must switch to Garamov Domain');
  assert.equal(occStatus.isOccupied, true, 'Holding must be temporarily occupied, not unilaterally annexed');
  assert.equal(occStatus.underSiege, false, 'Siege must clear cleanly upon capture');

  // Verify live logistics depot resupply, fiscal upkeep, dossier, and Law of Occupation all agree
  const liveDepots = resolveFriendlyDepots(sim.state, 'garamov_domain');
  assert.ok(liveDepots.has(targetId), 'Occupied holding must act as forward friendly depot');
  sim.state.logistics.blackBanner.carriedGrainT = 4;
  sim.state.economy.grainStoresT = 1200;
  tickLogisticsDaily(sim.state.logistics, sim.state.economy, false, false, {}, sim.state);
  assert.ok(sim.state.logistics.blackBanner.carriedGrainT > 10, 'Daily logistics must resupply from live occupied depot');

  const fiscal = computeTerritorialFiscalImpact(sim.state, 'garamov_domain');
  assert.ok(fiscal.occupiedHoldings >= 1);

  const dossier = selectLocationDossier(sim, targetId);
  assert.equal(dossier.isOccupied, true);
  assert.equal(dossier.occupierPolityId, 'garamov_domain');

  const gov = resolveLocationGovernanceProfile(sim.state, sim.graph, targetId);
  const charterAction = gov.actions.find(a => a.id === 'charter_institution');
  assert.equal(charterAction.available, false, 'Law of Occupation must block permanent civic charter');

  // 8. Non-omniscient NPC knowledge check: distant uninvolved Aurevannis sovereign must NOT see same-day Blackfen occupation
  const darius = { id: 'darius_varkhan', name: 'Emperor Darius Varkhan', polityId: 'ashen', locationId: 'aurevannis' };
  const distantPacket = buildCognitivePromptPacket({
    character: darius,
    simState: sim.state,
    graph: sim.graph,
    playerMessage: 'What happened at Blackfen?'
  });
  assert.ok(distantPacket && distantPacket.worldContext, 'Distant sovereign packet must build cleanly');
  assert.ok(Array.isArray(distantPacket.worldContext.activeWarsSummary), 'Packet must include structured activeWarsSummary');
  assert.equal(
    distantPacket.worldContext.territorialTransfersSummary.some(t => t.settlementId === targetId && t.type === 'occupation'),
    false,
    'Uninvolved distant sovereign in Aurevannis must NOT immediately see same-day Blackfen occupation prior to courier delivery'
  );
  // Belligerent Valedorn sovereign DOES know about their own occupied holding
  const isolde = { id: 'isolde_valemont', name: 'Queen Isolde Valemont', polityId: 'valedorn', locationId: 'valedorn_city' };
  const belligerentPacket = buildCognitivePromptPacket({
    character: isolde,
    simState: sim.state,
    graph: sim.graph,
    playerMessage: 'What happened at Blackfen?'
  });
  assert.ok(belligerentPacket.worldContext.territorialTransfersSummary.some(t => t.settlementId === targetId && t.type === 'occupation'));

  // 9. Occupy a second holding (ironvale) so we prove ONLY ceded holdings transfer at peace and non-ceded revert
  const secondOcc = establishMilitaryOccupation(sim.state, sim.graph, 'ironvale', 'garamov_domain', {
    warId: war.id,
    garrisonCommitted: 40
  });
  assert.equal(secondOcc.ok, true);
  assert.equal(selectTerritorialStatus(sim, 'ironvale').isOccupied, true);

  // 10. Peace ratification: cede ONLY blackfen -> ironvale must revert to legal owner, truce enforced, duplicate rejected
  const peaceRes = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: {
      proposerPolityId: 'garamov_domain',
      peaceType: 'negotiated',
      cedeHoldings: [targetId],
      releaseCaptives: true,
      truceDays: 360
    }
  });
  assert.equal(peaceRes.ok, true, `Ratified peace conference must succeed (${peaceRes.message || ''})`);

  const postPeaceBlackfen = selectTerritorialStatus(sim, targetId);
  assert.equal(postPeaceBlackfen.legalOwnerId, 'garamov_domain', 'Ceded holding must transfer permanent legal ownership');
  assert.equal(postPeaceBlackfen.controllerId, 'garamov_domain');
  assert.equal(postPeaceBlackfen.isOccupied, false);

  const postPeaceIronvale = selectTerritorialStatus(sim, 'ironvale');
  assert.equal(postPeaceIronvale.isOccupied, false, 'Non-ceded occupied holding must revert at peace');
  assert.equal(postPeaceIronvale.controllerId, postPeaceIronvale.legalOwnerId);

  // Duplicate peace proposal must be rejected cleanly
  const dupPeace = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: { proposerPolityId: 'garamov_domain', peaceType: 'negotiated', cedeHoldings: [targetId] }
  });
  assert.equal(dupPeace.ok, false, 'Duplicate peace ratification must be rejected');

  // Active truce must block immediate war re-declaration
  const truceBlocked = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: ['ironvale']
  });
  assert.equal(truceBlocked.ok, false, 'Sworn truce must block immediate re-declaration of war');

  // 11. Save/Load integrity: corrupt & v6 rejection must not mutate live state; clean import matches next-day fingerprint
  const snapshotJson = sim.exportSnapshot();
  const stateObj = sim.toJSON();
  assert.equal(stateObj.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(validateCampaignState(stateObj).ok, true);

  const preCorruptFingerprint = computeAuthoritativeStateFingerprint(sim.state);
  assert.throws(() => sim.importSnapshot({ meta: { schemaVersion: 6 }, broken: true }), /Unsupported save schema version/i);
  assert.deepEqual(
    computeAuthoritativeStateFingerprint(sim.state),
    preCorruptFingerprint,
    'Rejected import must leave active campaign state completely untouched'
  );

  // Deterministic next-day parity between live simulation and reloaded clone
  const reloadedSim = new GameSimulation({ seed: 91021 });
  reloadedSim.importSnapshot(snapshotJson);

  for (let h = 0; h < 24; h++) {
    sim.stepHour();
    reloadedSim.stepHour();
  }
  assert.deepEqual(
    computeAuthoritativeStateFingerprint(reloadedSim.state),
    computeAuthoritativeStateFingerprint(sim.state),
    'Reloaded campaign must advance deterministically with exact authoritative state parity'
  );
  const invCheck = validateSimulationInvariants(reloadedSim.state);
  assert.equal(invCheck.ok, true, `Simulation invariants failed: ${(invCheck.issues || []).join('; ')}`);
});

test('14 Map Lenses & Guided Onboarding Contract Certification', () => {
  assert.equal(MAP_LENSES.length, 16);
  const lensSet = new Set(MAP_LENSES.map(l => l.id));
  const keySet = new Set(MAP_LENSES.map(l => l.key));
  assert.equal(lensSet.size, 16);
  assert.equal(keySet.size, 16);
  for (const lens of MAP_LENSES) {
    assert.ok(MAP_LENS_LEGENDS[lens.id], `Missing legend metadata for lens ${lens.id}`);
  }
  for (const b of GUIDED_FIRST_WEEK_BRIEFINGS) {
    assert.ok(lensSet.has(b.lensHint), `Invalid onboarding lensHint on Day ${b.day}: ${b.lensHint}`);
  }
});
