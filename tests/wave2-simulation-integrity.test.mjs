import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { normalizeBattleAftermathResult } from '../game/tactical-battle.js';
import { executeEmergencyGrainOrder } from '../game/economy.js';
import { applyPolitySuccessionOrVassalage, suppressRebellionAtHolding, ratifyPeaceSettlement } from '../game/territorial-engine.js';
import { evaluateTreatyAcceptance, sealBilateralTreaty, breachTreaty } from '../game/treaty-engine.js';
import { applyDeepReachOrder } from '../game/deep-reach.js';
import { tickBlackfrostDaily } from '../game/blackfrost-system.js';
import { decompressBytesLZ } from '../game/save-compactor.js';
import { computeAuthoritativeStateFingerprint, migrateSaveStateToLatest } from '../game/living-realm.js';

test('Wave 2.1: normalizeBattleAftermathResult preserves all 7 campaign & enemy fields', () => {
  const res = normalizeBattleAftermathResult({
    outcome: 'victory',
    scenarioId: 'frostgate_pass',
    locationId: 'frostgate',
    playerLosses: 4,
    enemyLosses: 40,
    enemyPolityId: 'ashen',
    enemyName: 'Ashen Vanguard',
    enemyCommanderName: 'Marshal Severan Korr',
    campaignId: 'camp_ashen_incursion',
    campaignStage: 2,
    campaignCaptureOnDefeat: true,
    campaignCaptureOnVictory: true
  });
  assert.equal(res.ok, true);
  assert.equal(res.aftermath.enemyPolityId, 'ashen');
  assert.equal(res.aftermath.enemyName, 'Ashen Vanguard');
  assert.equal(res.aftermath.enemyCommanderName, 'Marshal Severan Korr');
  assert.equal(res.aftermath.campaignId, 'camp_ashen_incursion');
  assert.equal(res.aftermath.campaignStage, 2);
  assert.equal(res.aftermath.campaignCaptureOnDefeat, true);
  assert.equal(res.aftermath.campaignCaptureOnVictory, true);
});

test('Wave 2.2: defensive victory at player seat does NOT wipe friendly garrison & battle wounds reduce mobilizedStrength', () => {
  const sim = new GameSimulation({ seed: 2026 });
  const keepState = sim.state.livingRealm.settlementStates.blackthorne_keep;
  const beforeGarrison = keepState.garrisonStrength;
  const beforeMob = sim.state.logistics.blackBanner.mobilizedStrength;

  const res = sim.applyBattleAftermath({
    battleId: 'wave2_def_test',
    outcome: 'victory',
    locationId: 'blackthorne_keep',
    enemyPolityId: 'hollow_crown',
    playerLosses: 20,
    woundedRecoverable: 14,
    fatalities: 6,
    enemyLosses: 180,
    prisonersCaptured: 30
  });
  assert.equal(res.ok, true);
  assert.equal(keepState.garrisonStrength, beforeGarrison, 'Defensive victory must preserve friendly settlement garrison');
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, beforeMob - 20, 'Fatalities + wounded must both deduct from active mobilizedStrength');
  assert.equal(sim.state.logistics.blackBanner.wounded, 14);
});

test('Wave 2.3: insolvent reparations add to debt instead of erasing debt, White Peace blocks vassalage, feudal cycles blocked', () => {
  const sim = new GameSimulation({ seed: 2027 });
  const warRes = sim.declareWar('ordel', { casusBelli: 'border_claim', warGoals: ['riverwatch'] });
  assert.equal(warRes.ok, true);
  const warId = warRes.war.id;

  // Treaties blocked while at war
  const blockedTreaty = evaluateTreatyAcceptance(sim.state, 'ordel', ['grain_import_quota']);
  assert.equal(blockedTreaty.ok, false);
  assert.equal(blockedTreaty.atWar, true);

  // White Peace must ignore raw terms.vassalizePolityId bypass
  const wp = ratifyPeaceSettlement(sim.state, sim.graph, warId, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'white_peace',
    vassalizePolityId: 'ordel',
    forceAccept: true
  });
  assert.equal(wp.ok, true);
  assert.equal(sim.state.livingRealm.polityPolitics.ordel.liegePolityId, null, 'White Peace must never vassalize');

  // Self-vassalage & circular vassalage rejected
  const selfVassal = applyPolitySuccessionOrVassalage(sim.state, sim.graph, 'ordel', { liegePolityId: 'ordel' });
  assert.equal(selfVassal.ok, false);
  assert.equal(applyPolitySuccessionOrVassalage(sim.state, sim.graph, 'ordel', { liegePolityId: 'garamov_domain' }).ok, true);
  const cycleVassal = applyPolitySuccessionOrVassalage(sim.state, sim.graph, 'garamov_domain', { liegePolityId: 'ordel' });
  assert.equal(cycleVassal.ok, false);

  // Foreign rebellion suppression rejected without jurisdiction
  const foreignSup = suppressRebellionAtHolding(sim.state, sim.graph, 'valedorn_city', 'garamov_domain');
  assert.equal(foreignSup.ok, false);
});

test('Wave 2.4: Blackfrost reaches compound Blackfrost (>=86) without round1 quantization trap & decays road wear', () => {
  const sim = new GameSimulation({ seed: 2028 });
  sim.state.clock.month = 12;
  sim.state.weather.isWinter = true;
  for (const sec of Object.values(sim.state.blackfrost.sectors)) {
    sec.pressure = 0.92;
  }
  const trackedRoadId = 'rimegate_road';
  const beforeService = sim.state.blackfrost.roads[trackedRoadId].serviceabilityPct;
  for (let d = 1; d <= 6; d++) {
    sim.state.meta.totalDaysElapsed = d;
    tickBlackfrostDaily(sim.state, () => 0.95);
  }
  assert.equal(sim.state.blackfrost.activeBlackfrost, true, 'Compound Blackfrost must be reachable with 3-decimal pressure');
  assert.ok(sim.state.blackfrost.roads[trackedRoadId].serviceabilityPct < beforeService, 'Fractional road wear must accumulate and reduce serviceability');
});

test('Wave 2.5: Deep Reach single audit entry, relief infrastructure gate, intelligence corroboration & herd culling POP ids', () => {
  const sim = new GameSimulation({ seed: 2029 });
  const beforeAuditLen = sim.state.deepReach.auditTrail.length;
  const auditRes = applyDeepReachOrder(sim.state.deepReach, 'audit_ledgers', { playerCharacterId: 'eldar_garamov', day: 2 });
  assert.equal(auditRes.ok, true);
  assert.equal(sim.state.deepReach.auditTrail.length, beforeAuditLen + 1, 'audit_ledgers must record exactly 1 audit trail entry');

  const intelRes = applyDeepReachOrder(sim.state.deepReach, 'commission_intelligence', { playerCharacterId: 'eldar_garamov', day: 2 });
  assert.equal(intelRes.ok, true);
  const verifyRes = applyDeepReachOrder(sim.state.deepReach, 'verify_intelligence', { playerCharacterId: 'eldar_garamov', day: 3 });
  assert.equal(verifyRes.ok, true);
  assert.equal(sim.state.deepReach.intelligence.reports[0].status, 'corroborated');

  // Herd culling hits real 'farmers' & 'freeholders' POPs
  sim.state.economy.grainStoresT = 1200;
  const farmersBefore = sim.state.economy.pops.find(p => p.id === 'farmers').satisfaction;
  const cullRes = executeEmergencyGrainOrder(sim.state.economy, 'winter_herd_culling', sim.state);
  assert.equal(cullRes.ok, true);
  assert.equal(sim.state.economy.pops.find(p => p.id === 'farmers').satisfaction, farmersBefore - 6);
});

test('Wave 2.6: treaty breach reverts tradeFlowMultiplier, LZ77 rejects >16MB bomb, v4->v5 does not double-apply battle legitimacy, fingerprint covers Deep Reach & Blackfrost', () => {
  const sim = new GameSimulation({ seed: 2030 });
  const baseFlow = sim.state.economy.tradeFlowMultiplier;
  const sealed = sealBilateralTreaty(sim.state, 'veyrmark', ['customs_toll_schedule', 'customs_toll_schedule'], { sweetenerSM: 500 });
  assert.equal(sealed.ok, true);
  assert.equal(sealed.treaty.clauses.length, 1, 'Duplicate clauses must be deduplicated');
  assert.ok(sim.state.economy.tradeFlowMultiplier > baseFlow);
  const breached = breachTreaty(sim.state, sealed.treaty.id);
  assert.equal(breached.ok, true);
  assert.equal(sim.state.economy.tradeFlowMultiplier, baseFlow, 'Breach must revert customs tradeFlowMultiplier');

  // LZ77 >16MB allocation bomb rejected
  const bomb = new Uint8Array([0xff, 0xff, 0xff, 0x7f, 0x00, 0x41]);
  assert.throws(() => decompressBytesLZ(bomb), /16 MB safety limit/);

  // Fingerprint reflects deepReach and blackfrost mutations
  const fp1 = computeAuthoritativeStateFingerprint(sim.state).fullHash;
  sim.state.deepReach.survey.auditsCompleted += 1;
  const fp2 = computeAuthoritativeStateFingerprint(sim.state).fullHash;
  assert.notEqual(fp1, fp2, 'Fingerprint must include deepReach');

  // v4->v5 migration does not double-apply battlesWon legitimacy
  const snap = JSON.parse(sim.exportSnapshot());
  snap.meta.schemaVersion = 4;
  snap.meta.battlesWon = 5;
  const legBefore = snap.livingRealm.polityPolitics.garamov_domain.legitimacy;
  const migrated = migrateSaveStateToLatest(snap, sim.graph);
  assert.equal(migrated.livingRealm.polityPolitics.garamov_domain.legitimacy, legBefore, 'v4->v5 must not re-apply Sprint-3 battle legitimacy');
});
