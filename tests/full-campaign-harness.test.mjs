import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import {
  SAVE_SCHEMA_VERSION,
  computeAuthoritativeStateFingerprint
} from '../game/living-realm.js';

const CAMPAIGN_DAYS = 1460;
const DAYS_PER_CAMPAIGN_YEAR = 360;
const CHECKPOINT_DAYS = Object.freeze([90, 365, 730, 1095, 1460]);
const DECISION_DOMAINS = Object.freeze(['economic', 'political', 'military', 'npcAmbition']);
const SEEDS = Object.freeze([424242, 919191]);

// The two paired policies deliberately rotate their leading domain in opposite orders.
// Both policies still score every dimension on every real dilemma; the annual focus
// changes its relative weight without injecting commands or changing world state.
const POLICIES = Object.freeze({
  compact_stewardship: Object.freeze({
    id: 'compact_stewardship',
    domainOrder: Object.freeze(['economic', 'political', 'npcAmbition', 'military']),
    trustBias: 0.9,
    deterrenceBias: 0.2
  }),
  iron_sovereignty: Object.freeze({
    id: 'iron_sovereignty',
    domainOrder: Object.freeze(['military', 'npcAmbition', 'political', 'economic']),
    trustBias: 0.15,
    deterrenceBias: 1.0
  })
});

const numberOrZero = value => Number.isFinite(Number(value)) ? Number(value) : 0;

function stableHash(value) {
  let hash = 2166136261;
  const source = String(value);
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function annualWeights(policy, day) {
  const yearIndex = Math.floor(Math.max(0, day - 1) / DAYS_PER_CAMPAIGN_YEAR) % DECISION_DOMAINS.length;
  const focusIndex = policy.domainOrder.indexOf(policy.domainOrder[yearIndex]);
  const weights = {};
  for (const domain of DECISION_DOMAINS) {
    const distance = (DECISION_DOMAINS.length + policy.domainOrder.indexOf(domain) - focusIndex) % DECISION_DOMAINS.length;
    weights[domain] = distance === 0 ? 3.8 : distance === 1 ? 1.55 : distance === 2 ? 0.95 : 0.55;
  }
  return weights;
}

function settlementEconomicValue(settlementDelta) {
  const changes = Array.isArray(settlementDelta)
    ? settlementDelta
    : settlementDelta && typeof settlementDelta === 'object' ? [settlementDelta] : [];
  return changes.reduce((total, change) => {
    return total
      - numberOrZero(change.unrest) * 0.25
      - numberOrZero(change.scarcityLevel) * 0.35
      + numberOrZero(change.tradeIntegrity) * 0.2
      + numberOrZero(change.commercialActivity) * 0.1
      + numberOrZero(change.foodBalanceT) / 500;
  }, 0);
}

function scoreChoice(choice, policy, day, seed, eventId) {
  const effects = choice.effects || {};
  const npc = effects.npcDelta || {};
  const military = effects.militaryDelta || {};
  const siege = effects.siegeDelta || {};
  const route = effects.routeDelta || {};
  const spy = effects.spyBoost || {};

  const domainScores = {
    economic:
      numberOrZero(effects.treasurySM) / 700
      + numberOrZero(effects.grainStoresT) / 100
      + numberOrZero(effects.pendingGrainImportsT) / 100
      + numberOrZero(route.flowRatioDelta) * 12
      + settlementEconomicValue(effects.settlementDelta),
    political:
      numberOrZero(effects.legality) / 6
      + numberOrZero(effects.honour) / 8
      + numberOrZero(effects.mercy) / 10
      + (effects.boostElectorId ? 1.5 : 0)
      + (effects.setsFlag || choice.setsFlag ? 0.5 : 0),
    military:
      numberOrZero(effects.bannerMorale) / 5
      + numberOrZero(military.blackBannerMoraleDelta) / 5
      - numberOrZero(military.operationalFatigueDelta) / 10
      + numberOrZero(military.reservistsCalledDelta) / 100
      + numberOrZero(effects.dread) / 7
      + numberOrZero(spy.amount) / 5
      + numberOrZero(siege.wallIntegrityPct) / 10
      - numberOrZero(siege.attackerSupplyDays) / 4
      + numberOrZero(effects.skillPoints) / 2,
    npcAmbition:
      numberOrZero(effects.npcGoalDelta?.weightDelta) / 4
      + numberOrZero(npc.trust) * policy.trustBias / 5
      + numberOrZero(npc.standing) / 6
      + numberOrZero(npc.deterrence) * policy.deterrenceBias / 6
  };

  const weights = annualWeights(policy, day);
  const total = DECISION_DOMAINS.reduce((sum, domain) => sum + domainScores[domain] * weights[domain], 0);
  return {
    choice,
    domainScores,
    weights,
    score: total,
    tieBreak: stableHash(seed + ':' + day + ':' + eventId + ':' + choice.id)
  };
}

function decisionDomain(active, domainScores) {
  const descriptor = (String(active.category || '') + ' ' + String(active.title || '')).toLowerCase();
  if (/ambition|character|npc/.test(descriptor)) return 'npcAmbition';
  if (/economic|grain|trade|market|treasury|winter stores|social stability/.test(descriptor)) return 'economic';
  if (/military|banner|siege|war|garrison|frontier|martial/.test(descriptor)) return 'military';
  if (/politic|court|elector|compact|constitutional|sovereignty|governance|intrigue/.test(descriptor)) return 'political';

  return DECISION_DOMAINS.slice().sort((left, right) => domainScores[right] - domainScores[left])[0];
}

function selectAffordableChoice(simulation, active, policy) {
  const treasury = numberOrZero(simulation.state.economy?.treasurySM);
  const day = Math.max(1, numberOrZero(simulation.state.meta?.totalDaysElapsed) + 1);
  const eligible = (Array.isArray(active.choices) ? active.choices : [])
    .filter(choice => choice && typeof choice.id === 'string' && choice.id.length > 0)
    .filter(choice => {
      const cost = numberOrZero(choice.effects?.treasurySM);
      return cost >= 0 || treasury + cost >= 0;
    })
    .map(choice => scoreChoice(choice, policy, day, simulation.state.meta.seed, active.id));

  eligible.sort((left, right) => {
    const scoreDifference = right.score - left.score;
    return Math.abs(scoreDifference) > 1e-10 ? scoreDifference : left.tieBreak - right.tieBreak;
  });
  return eligible[0] || null;
}

function resolveActiveDilemma(simulation, policy, campaignRecord = null) {
  const active = simulation.state.politics?.activeDilemma;
  if (!active) return false;

  assert.ok(Array.isArray(active.choices) && active.choices.length > 0,
    'Active dilemma ' + String(active.id) + ' must expose real authored choices.');

  const selected = selectAffordableChoice(simulation, active, policy);
  if (!selected) {
    if (campaignRecord) {
      const key = String(active.id) + '@' + String(simulation.state.meta.totalDaysElapsed);
      if (!campaignRecord.deferredKeys.has(key)) {
        campaignRecord.deferredKeys.add(key);
        campaignRecord.deferredDilemmas.push({
          day: simulation.state.meta.totalDaysElapsed,
          eventId: active.id,
          title: active.title,
          treasurySM: numberOrZero(simulation.state.economy?.treasurySM),
          unaffordableChoiceCosts: active.choices
            .map(choice => numberOrZero(choice?.effects?.treasurySM))
            .filter(cost => cost < 0)
        });
      }
    }
    return false;
  }

  const applied = simulation.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: active.id,
    choiceId: selected.choice.id
  });
  const result = simulation.getLastCommandResult();

  assert.equal(applied, true,
    'RESOLVE_DILEMMA rejected ' + active.id + '/' + selected.choice.id + ': ' + String(result?.message || 'no command result'));
  assert.equal(result?.type, 'RESOLVE_DILEMMA');
  assert.equal(result?.status, 'applied',
    'Only an authoritative applied command counts as a resolved dilemma.');

  if (campaignRecord) {
    const domain = decisionDomain(active, selected.domainScores);
    campaignRecord.domainCounts[domain]++;
    campaignRecord.decisions.push({
      day: numberOrZero(simulation.state.meta.totalDaysElapsed) + 1,
      eventId: active.id,
      title: active.title,
      category: active.category || 'Unclassified',
      choiceId: selected.choice.id,
      choiceLabel: selected.choice.label,
      selectedDomain: domain,
      scoreByDomain: selected.domainScores,
      annualWeights: selected.weights,
      commandStatus: result.status,
      postDecision: {
        treasurySM: numberOrZero(simulation.state.economy?.treasurySM),
        grainStoresT: numberOrZero(simulation.state.economy?.grainStoresT),
        bannerMorale: numberOrZero(simulation.state.logistics?.blackBanner?.morale),
        electorSupport: simulation.getElectorSupportCount()
      }
    });
  }

  return true;
}

function advanceOneDay(simulation, policy, campaignRecord = null) {
  const startingDay = numberOrZero(simulation.state.meta.totalDaysElapsed);

  for (let hour = 0; hour < 24; hour++) {
    resolveActiveDilemma(simulation, policy, campaignRecord);
    simulation.stepHour();
    resolveActiveDilemma(simulation, policy, campaignRecord);
  }

  assert.equal(numberOrZero(simulation.state.meta.totalDaysElapsed), startingDay + 1,
    'A campaign day must contain exactly 24 authoritative hourly ticks.');

  const invariant = simulation.validateInvariants();
  assert.equal(invariant.ok, true,
    'Simulation invariants failed on day ' + (startingDay + 1) + ': ' + (invariant.errors || []).join('; '));
  assert.equal(simulation.state.meta.lastInvariantStatus?.ok, true,
    'Daily invariant record must remain valid on day ' + (startingDay + 1));

  const authoritativeFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
  return {
    day: numberOrZero(simulation.state.meta.totalDaysElapsed),
    checksum: authoritativeFingerprint.checksum8,
    rngCalls: numberOrZero(simulation.state.meta.rngCalls)
  };
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function verifyPersistenceCheckpoint(simulation, policy, seed, checkpointDay) {
  const snapshot = simulation.exportSnapshot();
  const parsed = JSON.parse(snapshot);
  const sourceFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
  assert.equal(parsed.meta.schemaVersion, SAVE_SCHEMA_VERSION,
    'Checkpoint day ' + checkpointDay + ' must save schema v' + SAVE_SCHEMA_VERSION);

  const restored = new GameSimulation({ seed });
  const replay = new GameSimulation({ seed });
  assert.ok(restored.loadFromSnapshot(snapshot), 'Snapshot reload must return a live state at day ' + checkpointDay);
  assert.ok(replay.loadFromSnapshot(snapshot), 'Independent replay reload must return a live state at day ' + checkpointDay);

  for (const candidate of [restored, replay]) {
    assert.equal(candidate.state.meta.totalDaysElapsed, checkpointDay);
    assert.equal(candidate.state.meta.totalHoursElapsed, checkpointDay * 24);
    assert.equal(candidate.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
    assert.equal(candidate.state.meta.seed, seed);
    assert.equal(candidate.state.meta.rngCalls, simulation.state.meta.rngCalls,
      'RNG stream position must survive the day ' + checkpointDay + ' save.');
    assert.equal(candidate.state.meta.lastDailyChecksum, sourceFingerprint.checksum8,
      'Reload must restore the authoritative state fingerprint at day ' + checkpointDay + '.');
    assert.equal(candidate.validateInvariants().ok, true,
      'Reloaded checkpoint must satisfy invariants at day ' + checkpointDay);
  }

  // Advance two independently reloaded copies by one full day. At the terminal checkpoint,
  // this proves continuation beyond day 1,460 without changing the campaign's final-day result.
  const left = restored;
  const right = replay;
  const leftDay = advanceOneDay(left, policy);
  const rightDay = advanceOneDay(right, policy);
  const leftSnapshotDigest = sha256(left.exportSnapshot());
  const rightSnapshotDigest = sha256(right.exportSnapshot());

  assert.equal(left.state.meta.totalDaysElapsed, checkpointDay + 1);
  assert.equal(right.state.meta.totalDaysElapsed, checkpointDay + 1);
  assert.equal(left.state.meta.rngCalls, right.state.meta.rngCalls,
    'Reloaded continuation must consume the same deterministic RNG stream at checkpoint ' + checkpointDay);
  assert.equal(leftDay.checksum, rightDay.checksum,
    'Daily authoritative checksums must agree after reload continuation at checkpoint ' + checkpointDay);
  assert.equal(leftSnapshotDigest, rightSnapshotDigest,
    'Full serialized state must agree after reload continuation at checkpoint ' + checkpointDay);

  const fingerprint = computeAuthoritativeStateFingerprint(right.state);
  return {
    day: checkpointDay,
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedRngCalls: numberOrZero(parsed.meta.rngCalls),
    savedDailyChecksum: sourceFingerprint.checksum8,
    continuationDay: checkpointDay + 1,
    continuationRngCalls: right.state.meta.rngCalls,
    continuationChecksum: fingerprint.checksum8,
    serializedContinuationSha256: rightSnapshotDigest,
    deterministicContinuationVerified: true
  };
}

function runCampaign(seed, policy) {
  const simulation = new GameSimulation({ seed });
  const campaignRecord = {
    seed,
    policy: policy.id,
    days: CAMPAIGN_DAYS,
    decisions: [],
    deferredDilemmas: [],
    deferredKeys: new Set(),
    domainCounts: Object.fromEntries(DECISION_DOMAINS.map(domain => [domain, 0])),
    dailyChecksums: [],
    checkpoints: []
  };

  for (let day = 1; day <= CAMPAIGN_DAYS; day++) {
    const daily = advanceOneDay(simulation, policy, campaignRecord);
    assert.equal(daily.day, day, 'Campaign day sequence must be continuous with no gaps.');
    assert.ok(typeof daily.checksum === 'string' && daily.checksum.length > 0,
      'Every completed day must expose an authoritative checksum.');
    campaignRecord.dailyChecksums.push(daily.checksum);

    if (CHECKPOINT_DAYS.includes(day)) {
      campaignRecord.checkpoints.push(
        verifyPersistenceCheckpoint(simulation, policy, seed, day)
      );
    }
  }

  assert.equal(simulation.state.meta.totalDaysElapsed, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.totalHoursElapsed, CAMPAIGN_DAYS * 24);
  assert.equal(campaignRecord.dailyChecksums.length, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(simulation.validateInvariants().ok, true);
  assert.equal(simulation.state.politics.activeDilemma, null,
    'No actual dilemma may remain unresolved at the end of the four-year campaign.');
  assert.ok(campaignRecord.decisions.length > 0,
    'The campaign must resolve actual dilemmas through RESOLVE_DILEMMA.');

  const report = {
    seed,
    policy: policy.id,
    totalDaysElapsed: simulation.state.meta.totalDaysElapsed,
    totalHoursElapsed: simulation.state.meta.totalHoursElapsed,
    campaignYearsCompleted: simulation.state.meta.totalDaysElapsed / DAYS_PER_CAMPAIGN_YEAR,
    rngCalls: numberOrZero(simulation.state.meta.rngCalls),
    resolvedDilemmas: campaignRecord.decisions.length,
    deferredDilemmaObservations: campaignRecord.deferredDilemmas,
    domainCounts: campaignRecord.domainCounts,
    checkpoints: campaignRecord.checkpoints,
    dailyChecksumSha256: sha256(campaignRecord.dailyChecksums.join('\n')),
    finalDailyChecksum: computeAuthoritativeStateFingerprint(simulation.state).checksum8,
    engineRecordedDailyChecksum: simulation.state.meta.lastDailyChecksum,
    finalState: {
      treasurySM: numberOrZero(simulation.state.economy.treasurySM),
      grainStoresT: numberOrZero(simulation.state.economy.grainStoresT),
      bannerMorale: numberOrZero(simulation.state.logistics.blackBanner.morale),
      electorSupport: simulation.getElectorSupportCount(),
      activeDilemmaId: simulation.state.politics.activeDilemma?.id || null,
      campaignEventHistoryEntries: simulation.state.eventEcosystem?.history?.length || 0,
      npcAgentCount: Object.keys(simulation.state.livingRealm?.npcAgents || {}).length,
      invariantStatus: simulation.validateInvariants()
    },
    decisions: campaignRecord.decisions
  };

  return report;
}

function decisionSignature(campaign) {
  return campaign.decisions
    .map(decision => [decision.day, decision.eventId, decision.choiceId].join(':'))
    .join('|');
}

function writeEvidenceReport(report) {
  const requestedPath = process.env.FULL_CAMPAIGN_REPORT_PATH;
  const outputPath = requestedPath
    ? path.resolve(requestedPath)
    : path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'full-campaign-harness-results.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  return outputPath;
}

test('Phase 2.2A: paired deterministic 1,460-day campaigns, authoritative dilemmas and v4 persistence', () => {
  const campaignResults = [];

  for (const seed of SEEDS) {
    const paired = [];
    for (const policy of Object.values(POLICIES)) {
      const campaign = runCampaign(seed, policy);
      assert.equal(campaign.totalDaysElapsed, CAMPAIGN_DAYS);
      assert.equal(campaign.checkpoints.length, CHECKPOINT_DAYS.length);
      assert.deepEqual(
        campaign.checkpoints.map(checkpoint => checkpoint.day),
        CHECKPOINT_DAYS
      );
      assert.ok(campaign.resolvedDilemmas > 0);
      assert.ok(campaign.finalState.invariantStatus.ok);
      for (const domain of DECISION_DOMAINS) {
        assert.ok(campaign.domainCounts[domain] > 0,
          'Campaign ' + seed + '/' + policy.id + ' must record real ' + domain + ' decisions.');
      }
      paired.push(campaign);
      campaignResults.push(campaign);
    }

    assert.notEqual(
      decisionSignature(paired[0]),
      decisionSignature(paired[1]),
      'Contrasting policies must produce different authoritative choices for seed ' + seed + '.'
    );
  }

  const aggregateDomainCounts = Object.fromEntries(DECISION_DOMAINS.map(domain => [
    domain,
    campaignResults.reduce((sum, campaign) => sum + campaign.domainCounts[domain], 0)
  ]));
  for (const domain of DECISION_DOMAINS) {
    assert.ok(aggregateDomainCounts[domain] > 0,
      'The paired two-seed campaign set must exercise ' + domain + ' decisions.');
  }

  const report = {
    harness: 'Phase 2.2A deterministic multi-year campaign harness',
    version: 1,
    campaignDays: CAMPAIGN_DAYS,
    engineCampaignYearDays: DAYS_PER_CAMPAIGN_YEAR,
    note: '1,460 completed days cover four 360-day campaign years plus a 20-day validation tail.',
    seeds: SEEDS,
    policies: Object.keys(POLICIES),
    campaigns: campaignResults,
    aggregateDomainCounts
  };
  const reportPath = writeEvidenceReport(report);

  console.log('PHASE_2_2A_CAMPAIGN_EVIDENCE=' + JSON.stringify({
    reportPath,
    campaigns: campaignResults.map(campaign => ({
      seed: campaign.seed,
      policy: campaign.policy,
      days: campaign.totalDaysElapsed,
      resolvedDilemmas: campaign.resolvedDilemmas,
      domainCounts: campaign.domainCounts,
      dailyChecksumSha256: campaign.dailyChecksumSha256,
      finalDailyChecksum: campaign.finalDailyChecksum
    })),
    aggregateDomainCounts
  }));
});
