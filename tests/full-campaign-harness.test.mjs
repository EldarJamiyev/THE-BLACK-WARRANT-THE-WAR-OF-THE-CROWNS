import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import {
  SAVE_SCHEMA_VERSION,
  computeAuthoritativeStateFingerprint,
  diffAuthoritativeStates
} from '../game/living-realm.js';

const CAMPAIGN_DAYS = 1800;
const DAYS_PER_CAMPAIGN_YEAR = 360;
const CHECKPOINT_DAYS = Object.freeze([90, 360, 720, 1080, 1440, 1800]);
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

  const preDecision = {
    campaignDay: Math.max(1, numberOrZero(simulation.state.meta.totalDaysElapsed)),
    engineDay: numberOrZero(simulation.state.meta.totalDaysElapsed) + 1,
    day: numberOrZero(simulation.state.meta.totalDaysElapsed) + 1,
    treasurySM: numberOrZero(simulation.state.economy?.treasurySM),
    grainStoresT: numberOrZero(simulation.state.economy?.grainStoresT),
    bannerMorale: numberOrZero(simulation.state.logistics?.blackBanner?.morale),
    electorSupport: simulation.getElectorSupportCount()
  };
  const causalEventIdsBefore = new Set(
    (simulation.state.livingRealm?.causalEvents || []).map(event => event?.id).filter(Boolean)
  );
  const applied = simulation.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: active.id,
    choiceId: selected.choice.id
  });
  const result = simulation.getLastCommandResult();
  const decisionCausalEvents = (simulation.state.livingRealm?.causalEvents || [])
    .filter(event => event?.id && !causalEventIdsBefore.has(event.id));

  assert.equal(applied, true,
    'RESOLVE_DILEMMA rejected ' + active.id + '/' + selected.choice.id + ': ' + String(result?.message || 'no command result'));
  assert.equal(result?.type, 'RESOLVE_DILEMMA');
  assert.equal(result?.status, 'applied',
    'Only an authoritative applied command counts as a resolved dilemma.');

  if (campaignRecord) {
    const domain = decisionDomain(active, selected.domainScores);
    campaignRecord.domainCounts[domain]++;
    campaignRecord.decisions.push({
      day: preDecision.engineDay,
      campaignDay: preDecision.campaignDay,
      engineDay: preDecision.engineDay,
      eventId: active.id,
      title: active.title,
      category: active.category || 'Unclassified',
      choiceId: selected.choice.id,
      choiceLabel: selected.choice.label,
      selectedDomain: domain,
      scoreByDomain: selected.domainScores,
      annualWeights: selected.weights,
      commandStatus: result.status,
      preDecision,
      emittedCausalEvents: cloneEvidence(decisionCausalEvents),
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
  const campaignDay = startingDay + 1;
  const dailyBefore = campaignRecord ? captureDailyBoundaryStart(simulation) : null;

  for (let hour = 0; hour < 24; hour++) {
    resolveActiveDilemma(simulation, policy, campaignRecord);
    simulation.stepHour();
    resolveActiveDilemma(simulation, policy, campaignRecord);
  }

  assert.equal(numberOrZero(simulation.state.meta.totalDaysElapsed), campaignDay,
    'A campaign day must contain exactly 24 authoritative hourly ticks.');

  const invariant = simulation.validateInvariants();
  assert.equal(invariant.ok, true,
    'Simulation invariants failed on day ' + campaignDay + ': ' + (invariant.errors || []).join('; '));
  assert.equal(simulation.state.meta.lastInvariantStatus?.ok, true,
    'Daily invariant record must remain valid on day ' + campaignDay);

  const authoritativeFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
  if (campaignRecord) captureDailyCampaignEvidence(simulation, campaignRecord, campaignDay, dailyBefore);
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
    const restoredFingerprint = computeAuthoritativeStateFingerprint(candidate.state);
    assert.equal(restoredFingerprint.fullHash, sourceFingerprint.fullHash,
      'Every authoritative field must match immediately after reload at day ' + checkpointDay + '.');
    assert.equal(candidate.state.meta.lastDailyChecksum, sourceFingerprint.checksum8,
      'Reload must restore the authoritative state fingerprint at day ' + checkpointDay + '.');
    assert.equal(candidate.validateInvariants().ok, true,
      'Reloaded checkpoint must satisfy invariants at day ' + checkpointDay);
  }

  // Advance two independently reloaded copies by one full day. At the terminal checkpoint,
  // this proves continuation beyond day 1,800 without changing the campaign's final-day result.
  const controlDay = advanceOneDay(simulation, policy);
  const controlContinuationState = JSON.parse(simulation.exportSnapshot());
  const controlContinuationFingerprint = computeAuthoritativeStateFingerprint(controlContinuationState);
  const controlSnapshotDigest = sha256(JSON.stringify(controlContinuationState));
  assert.ok(simulation.loadFromSnapshot(snapshot),
    'The original campaign instance must be restored after the continuation comparison.');
  assert.equal(
    computeAuthoritativeStateFingerprint(simulation.state).fullHash,
    sourceFingerprint.fullHash,
    'The original campaign instance must return to the saved checkpoint before the main loop continues.'
  );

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
  assert.equal(controlDay.checksum, leftDay.checksum,
    'The uninterrupted source instance and reloaded instance must continue identically at checkpoint ' + checkpointDay);
  const leftFingerprint = computeAuthoritativeStateFingerprint(left.state);
  const rightFingerprint = computeAuthoritativeStateFingerprint(right.state);
  assert.equal(controlContinuationFingerprint.fullHash, leftFingerprint.fullHash,
    'The uninterrupted source and reloaded continuation must match across all 64-bit authoritative domains at checkpoint ' + checkpointDay);
  assert.deepEqual(controlContinuationFingerprint.domains, leftFingerprint.domains,
    'Each authoritative domain fingerprint must match after reload continuation at checkpoint ' + checkpointDay);
  assert.equal(leftFingerprint.fullHash, rightFingerprint.fullHash,
    'Independent reload continuations must match across all 64-bit authoritative domains at checkpoint ' + checkpointDay);
  assert.deepEqual(leftFingerprint.domains, rightFingerprint.domains,
    'Independent reload continuations must match every authoritative domain at checkpoint ' + checkpointDay);
  const sourceReloadDiff = diffAuthoritativeStates(controlContinuationState, left.state);
  const independentReloadDiff = diffAuthoritativeStates(left.state, right.state);
  assert.equal(sourceReloadDiff.identical, true, sourceReloadDiff.summary);
  assert.equal(independentReloadDiff.identical, true, independentReloadDiff.summary);

  const fingerprint = rightFingerprint;
  return {
    day: checkpointDay,
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedRngCalls: numberOrZero(parsed.meta.rngCalls),
    savedDailyChecksum: sourceFingerprint.checksum8,
    savedSnapshotSha256: sha256(snapshot),
    sourceContinuationChecksum: controlDay.checksum,
    sourceRawSnapshotSha256: controlSnapshotDigest,
    restoredRawSnapshotSha256: leftSnapshotDigest,
    independentReloadRawSnapshotSha256: rightSnapshotDigest,
    rawSnapshotSerializationEqual: controlSnapshotDigest === leftSnapshotDigest
      && leftSnapshotDigest === rightSnapshotDigest,
    continuationDay: checkpointDay + 1,
    continuationRngCalls: right.state.meta.rngCalls,
    continuationChecksum: fingerprint.checksum8,
    continuationAuthoritativeFingerprint: fingerprint,
    deterministicContinuationVerified: true
  };
}

const CAUSAL_DOMAINS = Object.freeze(['economy', 'politics', 'military', 'institutions', 'regions']);

function cloneEvidence(value) {
  return JSON.parse(JSON.stringify(value === undefined ? null : value));
}

function captureCausalDomainSnapshot(simulation) {
  const state = simulation.state;
  const realm = state.livingRealm || {};
  const governance = realm.governedContinent || {};
  const expansion = state.worldExpansion || {};
  return {
    economy: cloneEvidence({
      economy: state.economy || {},
      tradeRoutes: realm.tradeRoutes || [],
      settlementMarkets: realm.settlementStates || {}
    }),
    politics: cloneEvidence({
      politics: state.politics || {},
      morality: state.morality || {},
      dynasty: state.dynasty || {},
      polities: realm.polityPolitics || {},
      diplomaticPacts: realm.diplomaticPacts || [],
      directedRelationships: realm.directedRelationships || {}
    }),
    military: cloneEvidence({
      logistics: state.logistics || {},
      autonomousParties: state.parties || {},
      battles: { won: state.meta?.battlesWon || 0, lost: state.meta?.battlesLost || 0 }
    }),
    institutions: cloneEvidence({
      dailySummary: governance.lastDailySummary || {},
      settlements: governance.settlementGovernance || {},
      counties: governance.countyLedger || {},
      generatedOverrides: governance.generatedOverrides || {}
    }),
    regions: cloneEvidence({
      regionalStability: expansion.regionalStability || {},
      regionalMarketAccess: expansion.regionalMarketAccess || {},
      roadConditions: expansion.roadConditions || {},
      visitedGeneratedIds: expansion.visitedGeneratedIds || []
    })
  };
}

function collectStateChanges(before, after) {
  const changes = [];
  const walk = (left, right, path) => {
    if (Object.is(left, right)) return;
    if (typeof left === 'number' && typeof right === 'number' && Number.isFinite(left) && Number.isFinite(right)) {
      changes.push({ path, before: left, after: right, delta: right - left, valueType: 'number' });
      return;
    }
    const leftArray = Array.isArray(left);
    const rightArray = Array.isArray(right);
    if ((leftArray && rightArray) ||
      (!leftArray && !rightArray && left && right && typeof left === 'object' && typeof right === 'object')) {
      const leftKeys = leftArray ? Array.from({ length: left.length }, (_, i) => String(i)) : Object.keys(left);
      const rightKeys = rightArray ? Array.from({ length: right.length }, (_, i) => String(i)) : Object.keys(right);
      for (const key of [...new Set([...leftKeys, ...rightKeys])].sort()) {
        const hasLeft = leftArray ? Number(key) < left.length : Object.prototype.hasOwnProperty.call(left, key);
        const hasRight = rightArray ? Number(key) < right.length : Object.prototype.hasOwnProperty.call(right, key);
        const childPath = leftArray ? path + '[' + key + ']' : path + '.' + key;
        if (!hasLeft || !hasRight) {
          changes.push({
            path: childPath,
            before: hasLeft ? cloneEvidence(left[key]) : null,
            after: hasRight ? cloneEvidence(right[key]) : null,
            changeType: hasLeft ? 'removed' : 'added',
            valueType: 'structural'
          });
        } else {
          walk(left[key], right[key], childPath);
        }
      }
      return;
    }
    changes.push({
      path,
      before: left === undefined ? null : cloneEvidence(left),
      after: right === undefined ? null : cloneEvidence(right),
      changeType: left === undefined ? 'added' : right === undefined ? 'removed' : 'changed',
      valueType: 'scalar'
    });
  };
  walk(before, after, '
  const simulation = new GameSimulation({ seed });
  const record = {
    seed, policy: policy.id, days: CAMPAIGN_DAYS,
    decisions: [], deferredDilemmas: [], deferredKeys: new Set(),
    domainCounts: Object.fromEntries(DECISION_DOMAINS.map(domain => [domain, 0])),
    dailyChecksums: [], checkpoints: [], yearlyLedger: [],
    npcDecisionTraces: [], relationshipChanges: [], causalEvents: [],
    institutionalActions: [], dailyPassEvidence: [],
    previousDomainSnapshot: captureCausalDomainSnapshot(simulation)
  };

  for (let day = 1; day <= CAMPAIGN_DAYS; day++) {
    const daily = advanceOneDay(simulation, policy, record);
    assert.equal(daily.day, day, 'Campaign day sequence must be continuous with no gaps.');
    assert.ok(typeof daily.checksum === 'string' && daily.checksum.length > 0,
      'Every completed day must expose an authoritative checksum.');
    record.dailyChecksums.push(daily.checksum);

    if (day % DAYS_PER_CAMPAIGN_YEAR === 0) {
      const current = captureCausalDomainSnapshot(simulation);
      const year = day / DAYS_PER_CAMPAIGN_YEAR;
      record.yearlyLedger.push(buildYearlyCausalLedger(record, year, record.previousDomainSnapshot, current));
      record.previousDomainSnapshot = current;
    }
    if (CHECKPOINT_DAYS.includes(day)) {
      record.checkpoints.push(verifyPersistenceCheckpoint(simulation, policy, seed, day));
    }
  }

  assert.equal(simulation.state.meta.totalDaysElapsed, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.totalHoursElapsed, CAMPAIGN_DAYS * 24);
  assert.equal(record.dailyChecksums.length, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(simulation.validateInvariants().ok, true);
  assert.equal(simulation.state.politics.activeDilemma, null,
    'No actual dilemma may remain unresolved at the end of the five-year campaign.');
  assert.ok(record.decisions.length > 0, 'The campaign must apply real RESOLVE_DILEMMA commands.');
  assert.equal(record.yearlyLedger.length, 5, 'Each seed/policy must produce five full annual ledgers.');
  assert.equal(record.dailyPassEvidence.length, CAMPAIGN_DAYS, 'Daily evidence must cover every executed engine day.');
  assert.ok(record.npcDecisionTraces.length > 0, 'Actual autonomous NPC reasoning traces must be retained.');
  assert.ok(record.relationshipChanges.length > 0, 'Actual directed relationship developments must be retained.');
  assert.ok(record.causalEvents.length > 0, 'Actual causal-event records must be retained.');
  assert.ok(record.institutionalActions.length > 0, 'Actual governed-continent actions must be retained.');

  const changedDomains = Object.fromEntries(CAUSAL_DOMAINS.map(domain => [
    domain, record.yearlyLedger.reduce((sum, year) => sum + year.domains[domain].changedValueCount, 0)
  ]));
  for (const domain of CAUSAL_DOMAINS) {
    assert.ok(changedDomains[domain] > 0, 'The campaign must measure actual changes in ' + domain + '.');
  }
  for (const [index, year] of record.yearlyLedger.entries()) {
    assert.equal(year.year, index + 1);
    assert.equal(year.startDay, index * DAYS_PER_CAMPAIGN_YEAR);
    assert.equal(year.endDay, (index + 1) * DAYS_PER_CAMPAIGN_YEAR);
    assert.equal(year.coverage.dailyPasses, DAYS_PER_CAMPAIGN_YEAR);
    assert.deepEqual(year.coverage.domainsWithMeasuredChanges.slice().sort(), CAUSAL_DOMAINS.slice().sort(),
      'Every annual ledger must contain actual changes across all five causal domains.');
  }

  return {
    seed, policy: policy.id,
    totalDaysElapsed: simulation.state.meta.totalDaysElapsed,
    totalHoursElapsed: simulation.state.meta.totalHoursElapsed,
    campaignYearsCompleted: simulation.state.meta.totalDaysElapsed / DAYS_PER_CAMPAIGN_YEAR,
    rngCalls: numberOrZero(simulation.state.meta.rngCalls),
    resolvedDilemmas: record.decisions.length,
    deferredDilemmaObservations: record.deferredDilemmas,
    decisionDomainCounts: record.domainCounts,
    measuredCausalDomains: CAUSAL_DOMAINS,
    changedDomains,
    checkpoints: record.checkpoints,
    yearlyLedger: record.yearlyLedger,
    dailyChecksumSha256: sha256(record.dailyChecksums.join('\n')),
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
    decisions: record.decisions,
    npcDecisionTraces: record.npcDecisionTraces,
    // Preserve each agent's complete action history once; daily traces above retain
    // the exact observation count and latest action at every decision point.
    npcActionHistories: Object.fromEntries(
      Object.values(simulation.state.livingRealm?.npcAgents || {})
        .filter(agent => agent?.id)
        .map(agent => [agent.id, cloneEvidence(agent.actionHistory || [])])
    ),
    relationshipChanges: record.relationshipChanges,
    causalEvents: record.causalEvents,
    institutionalActions: record.institutionalActions,
    dailyPassEvidence: record.dailyPassEvidence
  };
}
function decisionSignature(campaign) {
  return campaign.decisions
    .map(decision => [decision.day, decision.eventId, decision.choiceId].join(':'))
    .join('|');
}

function* iterateJsonChunks(value, ancestors = new Set()) {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    yield encoded === undefined ? 'null' : encoded;
    return;
  }

  if (ancestors.has(value)) {
    throw new TypeError('Campaign evidence contains a circular reference.');
  }
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      yield '[';
      for (let index = 0; index < value.length; index++) {
        if (index > 0) yield ',';
        yield* iterateJsonChunks(value[index], ancestors);
      }
      yield ']';
      return;
    }

    yield '{';
    let first = true;
    for (const key of Object.keys(value)) {
      const entry = value[key];
      if (entry === undefined || typeof entry === 'function' || typeof entry === 'symbol') continue;
      if (!first) yield ',';
      first = false;
      yield JSON.stringify(key);
      yield ':';
      yield* iterateJsonChunks(entry, ancestors);
    }
    yield '}';
  } finally {
    ancestors.delete(value);
  }
}

function writeEvidenceReport(report) {
  const requestedPath = process.env.FULL_CAMPAIGN_REPORT_PATH;
  const outputPath = requestedPath
    ? path.resolve(requestedPath)
    : path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'full-campaign-harness-results.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const descriptor = fs.openSync(outputPath, 'w');
  let pending = '';
  const flush = () => {
    if (!pending) return;
    const buffer = Buffer.from(pending, 'utf8');
    let offset = 0;
    while (offset < buffer.length) {
      const written = fs.writeSync(descriptor, buffer, offset, buffer.length - offset);
      if (written <= 0) throw new Error('Unable to write campaign evidence report.');
      offset += written;
    }
    pending = '';
  };

  try {
    for (const chunk of iterateJsonChunks(report)) {
      pending += chunk;
      if (pending.length >= 64 * 1024) flush();
    }
    pending += '\n';
    flush();
  } finally {
    fs.closeSync(descriptor);
  }
  return outputPath;
}

test('Phase 2.2B.1: paired deterministic 1,800-day campaigns, five-domain causal ledgers, NPC traces and v4 continuation', () => {
  const campaignResults = [];

  for (const seed of SEEDS) {
    const paired = [];
    for (const policy of Object.values(POLICIES)) {
      const campaign = runCampaign(seed, policy);
      assert.equal(campaign.totalDaysElapsed, CAMPAIGN_DAYS);
      assert.equal(campaign.campaignYearsCompleted, 5);
      assert.equal(campaign.yearlyLedger.length, 5);
      assert.equal(campaign.checkpoints.length, CHECKPOINT_DAYS.length);
      assert.deepEqual(campaign.checkpoints.map(checkpoint => checkpoint.day), CHECKPOINT_DAYS);
      assert.ok(campaign.resolvedDilemmas > 0);
      assert.ok(campaign.finalState.invariantStatus.ok);
      assert.ok(campaign.npcDecisionTraces.length > 0);
      assert.ok(campaign.relationshipChanges.length > 0);
      assert.ok(campaign.causalEvents.length > 0);
      assert.ok(campaign.institutionalActions.length > 0);
      for (const domain of DECISION_DOMAINS) {
        assert.ok(campaign.decisionDomainCounts[domain] > 0,
          'Campaign ' + seed + '/' + policy.id + ' must record real ' + domain + ' decisions.');
      }
      for (const domain of CAUSAL_DOMAINS) {
        assert.ok(campaign.changedDomains[domain] > 0,
          'Campaign ' + seed + '/' + policy.id + ' must record measured ' + domain + ' changes.');
      }
      paired.push(campaign);
      campaignResults.push(campaign);
    }
    assert.notEqual(
      decisionSignature(paired[0]), decisionSignature(paired[1]),
      'Contrasting policies must produce different authoritative choices for seed ' + seed + '.'
    );
  }

  const aggregateDomainCounts = Object.fromEntries(DECISION_DOMAINS.map(domain => [
    domain, campaignResults.reduce((sum, campaign) => sum + campaign.decisionDomainCounts[domain], 0)
  ]));
  const aggregateCausalChanges = Object.fromEntries(CAUSAL_DOMAINS.map(domain => [
    domain, campaignResults.reduce((sum, campaign) => sum + campaign.changedDomains[domain], 0)
  ]));
  const evidenceCoverage = {
    npcDecisionTraces: campaignResults.reduce((sum, campaign) => sum + campaign.npcDecisionTraces.length, 0),
    relationshipChangeDays: campaignResults.reduce((sum, campaign) => sum + campaign.relationshipChanges.length, 0),
    causalEvents: campaignResults.reduce((sum, campaign) => sum + campaign.causalEvents.length, 0),
    institutionalActions: campaignResults.reduce((sum, campaign) => sum + campaign.institutionalActions.length, 0),
    dailyPasses: campaignResults.reduce((sum, campaign) => sum + campaign.dailyPassEvidence.length, 0),
    yearLedgers: campaignResults.reduce((sum, campaign) => sum + campaign.yearlyLedger.length, 0)
  };

  const report = {
    harness: 'Phase 2.2B.1 full five-year causal campaign ledger',
    version: 2,
    campaignDays: CAMPAIGN_DAYS,
    campaignYears: 5,
    engineCampaignYearDays: DAYS_PER_CAMPAIGN_YEAR,
    causalDomains: CAUSAL_DOMAINS,
    persistenceCheckpoints: CHECKPOINT_DAYS,
    note: 'Each of four campaigns executes 1,800 real engine days. Yearly before/after state snapshots, field-level deltas, NPC reasoning and causal records come from the authoritative simulation.',
    seeds: SEEDS,
    policies: Object.keys(POLICIES),
    campaigns: campaignResults,
    aggregateDomainCounts,
    aggregateCausalChanges,
    evidenceCoverage
  };
  const reportPath = writeEvidenceReport(report);
  console.log('PHASE_2_2B_1_CAUSAL_CAMPAIGN_EVIDENCE=' + JSON.stringify({
    reportPath,
    campaigns: campaignResults.map(campaign => ({
      seed: campaign.seed, policy: campaign.policy, days: campaign.totalDaysElapsed,
      resolvedDilemmas: campaign.resolvedDilemmas, decisionDomainCounts: campaign.decisionDomainCounts,
      changedDomains: campaign.changedDomains, yearlyLedgerCoverage: campaign.yearlyLedger.map(year => year.coverage),
      checkpoints: campaign.checkpoints, dailyChecksumSha256: campaign.dailyChecksumSha256,
      finalDailyChecksum: campaign.finalDailyChecksum
    })),
    aggregateDomainCounts, aggregateCausalChanges, evidenceCoverage
  }));
});

);
  return changes;
}

function captureDailyBoundaryStart(simulation) {
  const realm = simulation.state.livingRealm || {};
  const governance = realm.governedContinent || {};
  return {
    relationships: cloneEvidence(realm.directedRelationships || {}),
    causalEventIds: new Set((realm.causalEvents || []).map(event => event?.id).filter(Boolean)),
    civicActionIds: new Set((governance.civicActionLog || []).map(action => action?.id).filter(Boolean))
  };
}

function captureDailyCampaignEvidence(simulation, record, campaignDay, before) {
  const state = simulation.state;
  const realm = state.livingRealm || {};
  const governance = realm.governedContinent || {};
  const engineDay = Number(state.meta?.totalDaysElapsed || 0) + 1;
  const agents = Object.values(realm.npcAgents || {});
  let npcDecisionTraceCount = 0;

  // Mirror the engine's actual five-day cohort and last-action cooldown checks.
  for (let index = 0; index < agents.length; index++) {
    const agent = agents[index];
    if ((engineDay + index) % 5 !== 0 || engineDay - Number(agent.lastActionDay || 0) < 4) continue;
    if (!agent.lastDecisionReasoning || Number(agent.lastDecisionReasoning.day) !== engineDay) continue;
    npcDecisionTraceCount++;
    record.npcDecisionTraces.push({
      campaignDay, engineDay, actorId: agent.id, polityId: agent.polityId || null,
      goalStack: cloneEvidence(agent.goalStack || []),
      traitVector: cloneEvidence(agent.traitVector || {}),
      lastActionType: agent.lastActionType || 'UNRECORDED',
      lastActionDay: Number(agent.lastActionDay || 0),
      lastAction: agent.lastAction || null,
      decisionReasoning: cloneEvidence(agent.lastDecisionReasoning),
      actionHistoryCount: Array.isArray(agent.actionHistory) ? agent.actionHistory.length : 0,
      latestActionHistoryEntry: Array.isArray(agent.actionHistory) && agent.actionHistory.length
        ? cloneEvidence(agent.actionHistory[agent.actionHistory.length - 1])
        : null
    });
  }

  const relationshipChanges = collectStateChanges(before.relationships, realm.directedRelationships || {});
  if (relationshipChanges.length) {
    record.relationshipChanges.push({ campaignDay, engineDay, changes: relationshipChanges });
  }

  const causalEvents = Array.isArray(realm.causalEvents) ? realm.causalEvents : [];
  let emittedCausalEventCount = 0;
  for (const event of causalEvents) {
    if (event?.id && !before.causalEventIds.has(event.id)) {
      emittedCausalEventCount++;
      record.causalEvents.push({ campaignDay, engineDay, event: cloneEvidence(event) });
    }
  }

  const civicActions = Array.isArray(governance.civicActionLog) ? governance.civicActionLog : [];
  let institutionalActionCount = 0;
  for (const action of civicActions) {
    if (action?.id && !before.civicActionIds.has(action.id)) {
      institutionalActionCount++;
      record.institutionalActions.push({ campaignDay, engineDay, action: cloneEvidence(action) });
    }
  }

  record.dailyPassEvidence.push({
    campaignDay,
    engineDay,
    authoritativeChecksum: state.meta?.lastDailyChecksum || null,
    rngCalls: Number(state.meta?.rngCalls || 0),
    invariantStatus: cloneEvidence(state.meta?.lastInvariantStatus || simulation.validateInvariants()),
    capturedNpcDecisionTraces: npcDecisionTraceCount,
    emittedCausalEventCount,
    institutionalActionCount
  });
}

function evidenceRange(items, startDay, endDay, field = 'campaignDay') {
  let startIndex = -1;
  let endIndexExclusive = -1;
  let count = 0;
  for (let index = 0; index < items.length; index++) {
    const day = Number(items[index]?.[field] || 0);
    if (day <= startDay || day > endDay) continue;
    if (startIndex < 0) startIndex = index;
    endIndexExclusive = index + 1;
    count++;
  }
  return {
    count,
    startIndex: startIndex < 0 ? null : startIndex,
    endIndexExclusive: endIndexExclusive < 0 ? null : endIndexExclusive
  };
}

function buildYearlyCausalLedger(record, year, before, after) {
  const startDay = (year - 1) * DAYS_PER_CAMPAIGN_YEAR;
  const endDay = year * DAYS_PER_CAMPAIGN_YEAR;
  const domains = {};
  for (const domain of CAUSAL_DOMAINS) {
    const changes = collectStateChanges(before[domain], after[domain]);
    domains[domain] = {
      before: before[domain],
      after: after[domain],
      changes,
      changedValueCount: changes.length,
      numericIncreaseCount: changes.filter(change => change.valueType === 'number' && change.delta > 0).length,
      numericDecreaseCount: changes.filter(change => change.valueType === 'number' && change.delta < 0).length
    };
  }
  const inYear = (items, field) => items.filter(item => Number(item[field] || 0) > startDay && Number(item[field] || 0) <= endDay);
  const decisions = inYear(record.decisions, 'campaignDay');
  const npcTraces = inYear(record.npcDecisionTraces, 'campaignDay');
  const relationshipChanges = inYear(record.relationshipChanges, 'campaignDay');
  const causalEvents = inYear(record.causalEvents, 'campaignDay');
  const institutionalActions = inYear(record.institutionalActions, 'campaignDay');
  const dailyPasses = inYear(record.dailyPassEvidence, 'campaignDay');
  return {
    year, startDay, endDay, domains,
    // Keep each raw observation in its campaign-level evidence stream once.
    // Annual ledgers point to exact contiguous ranges instead of copying large records.
    causalAttribution: {
      appliedDecisions: evidenceRange(record.decisions, startDay, endDay),
      autonomousNpcDecisionTraces: evidenceRange(record.npcDecisionTraces, startDay, endDay),
      directedRelationshipChanges: evidenceRange(record.relationshipChanges, startDay, endDay),
      causalEvents: evidenceRange(record.causalEvents, startDay, endDay),
      institutionalActions: evidenceRange(record.institutionalActions, startDay, endDay),
      dailyPasses: evidenceRange(record.dailyPassEvidence, startDay, endDay)
    },
    coverage: {
      dailyPasses: dailyPasses.length,
      appliedDecisions: decisions.length,
      npcDecisionTraces: npcTraces.length,
      relationshipChangeDays: relationshipChanges.length,
      causalEvents: causalEvents.length,
      institutionalActions: institutionalActions.length,
      domainsWithMeasuredChanges: CAUSAL_DOMAINS.filter(domain => domains[domain].changedValueCount > 0)
    }
  };
}

function runCampaign(seed, policy) {
  const simulation = new GameSimulation({ seed });
  const record = {
    seed, policy: policy.id, days: CAMPAIGN_DAYS,
    decisions: [], deferredDilemmas: [], deferredKeys: new Set(),
    domainCounts: Object.fromEntries(DECISION_DOMAINS.map(domain => [domain, 0])),
    dailyChecksums: [], checkpoints: [], yearlyLedger: [],
    npcDecisionTraces: [], relationshipChanges: [], causalEvents: [],
    institutionalActions: [], dailyPassEvidence: [],
    previousDomainSnapshot: captureCausalDomainSnapshot(simulation)
  };

  for (let day = 1; day <= CAMPAIGN_DAYS; day++) {
    const daily = advanceOneDay(simulation, policy, record);
    assert.equal(daily.day, day, 'Campaign day sequence must be continuous with no gaps.');
    assert.ok(typeof daily.checksum === 'string' && daily.checksum.length > 0,
      'Every completed day must expose an authoritative checksum.');
    record.dailyChecksums.push(daily.checksum);

    if (day % DAYS_PER_CAMPAIGN_YEAR === 0) {
      const current = captureCausalDomainSnapshot(simulation);
      const year = day / DAYS_PER_CAMPAIGN_YEAR;
      record.yearlyLedger.push(buildYearlyCausalLedger(record, year, record.previousDomainSnapshot, current));
      record.previousDomainSnapshot = current;
    }
    if (CHECKPOINT_DAYS.includes(day)) {
      record.checkpoints.push(verifyPersistenceCheckpoint(simulation, policy, seed, day));
    }
  }

  assert.equal(simulation.state.meta.totalDaysElapsed, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.totalHoursElapsed, CAMPAIGN_DAYS * 24);
  assert.equal(record.dailyChecksums.length, CAMPAIGN_DAYS);
  assert.equal(simulation.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(simulation.validateInvariants().ok, true);
  assert.equal(simulation.state.politics.activeDilemma, null,
    'No actual dilemma may remain unresolved at the end of the five-year campaign.');
  assert.ok(record.decisions.length > 0, 'The campaign must apply real RESOLVE_DILEMMA commands.');
  assert.equal(record.yearlyLedger.length, 5, 'Each seed/policy must produce five full annual ledgers.');
  assert.equal(record.dailyPassEvidence.length, CAMPAIGN_DAYS, 'Daily evidence must cover every executed engine day.');
  assert.ok(record.npcDecisionTraces.length > 0, 'Actual autonomous NPC reasoning traces must be retained.');
  assert.ok(record.relationshipChanges.length > 0, 'Actual directed relationship developments must be retained.');
  assert.ok(record.causalEvents.length > 0, 'Actual causal-event records must be retained.');
  assert.ok(record.institutionalActions.length > 0, 'Actual governed-continent actions must be retained.');

  const changedDomains = Object.fromEntries(CAUSAL_DOMAINS.map(domain => [
    domain, record.yearlyLedger.reduce((sum, year) => sum + year.domains[domain].changedValueCount, 0)
  ]));
  for (const domain of CAUSAL_DOMAINS) {
    assert.ok(changedDomains[domain] > 0, 'The campaign must measure actual changes in ' + domain + '.');
  }
  for (const [index, year] of record.yearlyLedger.entries()) {
    assert.equal(year.year, index + 1);
    assert.equal(year.startDay, index * DAYS_PER_CAMPAIGN_YEAR);
    assert.equal(year.endDay, (index + 1) * DAYS_PER_CAMPAIGN_YEAR);
    assert.equal(year.coverage.dailyPasses, DAYS_PER_CAMPAIGN_YEAR);
    assert.deepEqual(year.coverage.domainsWithMeasuredChanges.slice().sort(), CAUSAL_DOMAINS.slice().sort(),
      'Every annual ledger must contain actual changes across all five causal domains.');
  }

  return {
    seed, policy: policy.id,
    totalDaysElapsed: simulation.state.meta.totalDaysElapsed,
    totalHoursElapsed: simulation.state.meta.totalHoursElapsed,
    campaignYearsCompleted: simulation.state.meta.totalDaysElapsed / DAYS_PER_CAMPAIGN_YEAR,
    rngCalls: numberOrZero(simulation.state.meta.rngCalls),
    resolvedDilemmas: record.decisions.length,
    deferredDilemmaObservations: record.deferredDilemmas,
    decisionDomainCounts: record.domainCounts,
    measuredCausalDomains: CAUSAL_DOMAINS,
    changedDomains,
    checkpoints: record.checkpoints,
    yearlyLedger: record.yearlyLedger,
    dailyChecksumSha256: sha256(record.dailyChecksums.join('\n')),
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
    decisions: record.decisions,
    npcDecisionTraces: record.npcDecisionTraces,
    // Preserve each agent's complete action history once; daily traces above retain
    // the exact observation count and latest action at every decision point.
    npcActionHistories: Object.fromEntries(
      Object.values(simulation.state.livingRealm?.npcAgents || {})
        .filter(agent => agent?.id)
        .map(agent => [agent.id, cloneEvidence(agent.actionHistory || [])])
    ),
    relationshipChanges: record.relationshipChanges,
    causalEvents: record.causalEvents,
    institutionalActions: record.institutionalActions,
    dailyPassEvidence: record.dailyPassEvidence
  };
}
function decisionSignature(campaign) {
  return campaign.decisions
    .map(decision => [decision.day, decision.eventId, decision.choiceId].join(':'))
    .join('|');
}

function* iterateJsonChunks(value, ancestors = new Set()) {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    yield encoded === undefined ? 'null' : encoded;
    return;
  }

  if (ancestors.has(value)) {
    throw new TypeError('Campaign evidence contains a circular reference.');
  }
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      yield '[';
      for (let index = 0; index < value.length; index++) {
        if (index > 0) yield ',';
        yield* iterateJsonChunks(value[index], ancestors);
      }
      yield ']';
      return;
    }

    yield '{';
    let first = true;
    for (const key of Object.keys(value)) {
      const entry = value[key];
      if (entry === undefined || typeof entry === 'function' || typeof entry === 'symbol') continue;
      if (!first) yield ',';
      first = false;
      yield JSON.stringify(key);
      yield ':';
      yield* iterateJsonChunks(entry, ancestors);
    }
    yield '}';
  } finally {
    ancestors.delete(value);
  }
}

function writeEvidenceReport(report) {
  const requestedPath = process.env.FULL_CAMPAIGN_REPORT_PATH;
  const outputPath = requestedPath
    ? path.resolve(requestedPath)
    : path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'full-campaign-harness-results.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const descriptor = fs.openSync(outputPath, 'w');
  let pending = '';
  const flush = () => {
    if (!pending) return;
    const buffer = Buffer.from(pending, 'utf8');
    let offset = 0;
    while (offset < buffer.length) {
      const written = fs.writeSync(descriptor, buffer, offset, buffer.length - offset);
      if (written <= 0) throw new Error('Unable to write campaign evidence report.');
      offset += written;
    }
    pending = '';
  };

  try {
    for (const chunk of iterateJsonChunks(report)) {
      pending += chunk;
      if (pending.length >= 64 * 1024) flush();
    }
    pending += '\n';
    flush();
  } finally {
    fs.closeSync(descriptor);
  }
  return outputPath;
}

test('Phase 2.2B.1: paired deterministic 1,800-day campaigns, five-domain causal ledgers, NPC traces and v4 continuation', () => {
  const campaignResults = [];

  for (const seed of SEEDS) {
    const paired = [];
    for (const policy of Object.values(POLICIES)) {
      const campaign = runCampaign(seed, policy);
      assert.equal(campaign.totalDaysElapsed, CAMPAIGN_DAYS);
      assert.equal(campaign.campaignYearsCompleted, 5);
      assert.equal(campaign.yearlyLedger.length, 5);
      assert.equal(campaign.checkpoints.length, CHECKPOINT_DAYS.length);
      assert.deepEqual(campaign.checkpoints.map(checkpoint => checkpoint.day), CHECKPOINT_DAYS);
      assert.ok(campaign.resolvedDilemmas > 0);
      assert.ok(campaign.finalState.invariantStatus.ok);
      assert.ok(campaign.npcDecisionTraces.length > 0);
      assert.ok(campaign.relationshipChanges.length > 0);
      assert.ok(campaign.causalEvents.length > 0);
      assert.ok(campaign.institutionalActions.length > 0);
      for (const domain of DECISION_DOMAINS) {
        assert.ok(campaign.decisionDomainCounts[domain] > 0,
          'Campaign ' + seed + '/' + policy.id + ' must record real ' + domain + ' decisions.');
      }
      for (const domain of CAUSAL_DOMAINS) {
        assert.ok(campaign.changedDomains[domain] > 0,
          'Campaign ' + seed + '/' + policy.id + ' must record measured ' + domain + ' changes.');
      }
      paired.push(campaign);
      campaignResults.push(campaign);
    }
    assert.notEqual(
      decisionSignature(paired[0]), decisionSignature(paired[1]),
      'Contrasting policies must produce different authoritative choices for seed ' + seed + '.'
    );
  }

  const aggregateDomainCounts = Object.fromEntries(DECISION_DOMAINS.map(domain => [
    domain, campaignResults.reduce((sum, campaign) => sum + campaign.decisionDomainCounts[domain], 0)
  ]));
  const aggregateCausalChanges = Object.fromEntries(CAUSAL_DOMAINS.map(domain => [
    domain, campaignResults.reduce((sum, campaign) => sum + campaign.changedDomains[domain], 0)
  ]));
  const evidenceCoverage = {
    npcDecisionTraces: campaignResults.reduce((sum, campaign) => sum + campaign.npcDecisionTraces.length, 0),
    relationshipChangeDays: campaignResults.reduce((sum, campaign) => sum + campaign.relationshipChanges.length, 0),
    causalEvents: campaignResults.reduce((sum, campaign) => sum + campaign.causalEvents.length, 0),
    institutionalActions: campaignResults.reduce((sum, campaign) => sum + campaign.institutionalActions.length, 0),
    dailyPasses: campaignResults.reduce((sum, campaign) => sum + campaign.dailyPassEvidence.length, 0),
    yearLedgers: campaignResults.reduce((sum, campaign) => sum + campaign.yearlyLedger.length, 0)
  };

  const report = {
    harness: 'Phase 2.2B.1 full five-year causal campaign ledger',
    version: 2,
    campaignDays: CAMPAIGN_DAYS,
    campaignYears: 5,
    engineCampaignYearDays: DAYS_PER_CAMPAIGN_YEAR,
    causalDomains: CAUSAL_DOMAINS,
    persistenceCheckpoints: CHECKPOINT_DAYS,
    note: 'Each of four campaigns executes 1,800 real engine days. Yearly before/after state snapshots, field-level deltas, NPC reasoning and causal records come from the authoritative simulation.',
    seeds: SEEDS,
    policies: Object.keys(POLICIES),
    campaigns: campaignResults,
    aggregateDomainCounts,
    aggregateCausalChanges,
    evidenceCoverage
  };
  const reportPath = writeEvidenceReport(report);
  console.log('PHASE_2_2B_1_CAUSAL_CAMPAIGN_EVIDENCE=' + JSON.stringify({
    reportPath,
    campaigns: campaignResults.map(campaign => ({
      seed: campaign.seed, policy: campaign.policy, days: campaign.totalDaysElapsed,
      resolvedDilemmas: campaign.resolvedDilemmas, decisionDomainCounts: campaign.decisionDomainCounts,
      changedDomains: campaign.changedDomains, yearlyLedgerCoverage: campaign.yearlyLedger.map(year => year.coverage),
      checkpoints: campaign.checkpoints, dailyChecksumSha256: campaign.dailyChecksumSha256,
      finalDailyChecksum: campaign.finalDailyChecksum
    })),
    aggregateDomainCounts, aggregateCausalChanges, evidenceCoverage
  }));
});

