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

export const CAMPAIGN_YEARS = 5;
export const DAYS_PER_CAMPAIGN_YEAR = 360;
export const CAMPAIGN_DAYS = CAMPAIGN_YEARS * DAYS_PER_CAMPAIGN_YEAR; // 1,800 actual simulation days (5 complete 360-day years)
export const CHECKPOINT_DAYS = Object.freeze([90, 360, 720, 1080, 1440, 1800]);
export const REQUIRED_SEASONS = Object.freeze(['Late Autumn', 'Deep Winter', 'Late Winter', 'High Summer']);
export const DECISION_DOMAINS = Object.freeze(['economic', 'political', 'military', 'npcAmbition']);
export const SEEDS = Object.freeze([424242, 919191]);

export const POLICIES = Object.freeze({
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

export const numberOrZero = value => Number.isFinite(Number(value)) ? Number(value) : 0;

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}
function serializedValueSummary(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (value && typeof value === 'object') return `Object(${Object.keys(value).length} keys)`;
  const encoded = JSON.stringify(value);
  return encoded.length > 160 ? encoded.slice(0, 157) + '...' : encoded;
}

export function compareSerializedSnapshots(expectedSnapshot, actualSnapshot, limit = 40) {
  const expected = typeof expectedSnapshot === 'string' ? JSON.parse(expectedSnapshot) : expectedSnapshot;
  const actual = typeof actualSnapshot === 'string' ? JSON.parse(actualSnapshot) : actualSnapshot;
  let differenceCount = 0;
  const differences = [];
  const add = difference => {
    differenceCount += 1;
    if (differences.length < limit) differences.push(difference);
  };
  const childPath = (base, key) => /^[A-Za-z_$][\\w$]*$/.test(key)
    ? `${base}.${key}`
    : `${base}[${JSON.stringify(key)}]`;

  const visit = (left, right, at) => {
    if (Object.is(left, right)) return;
    const leftArray = Array.isArray(left);
    const rightArray = Array.isArray(right);
    if (leftArray || rightArray) {
      if (!leftArray || !rightArray) {
        add({ path: at, kind: 'type', expected: serializedValueSummary(left), actual: serializedValueSummary(right) });
        return;
      }
      if (left.length !== right.length) {
        add({ path: at, kind: 'array_length', expected: left.length, actual: right.length });
      }
      const length = Math.max(left.length, right.length);
      for (let index = 0; index < length; index += 1) {
        if (index >= left.length) add({ path: `${at}[${index}]`, kind: 'missing_expected_array_item', actual: serializedValueSummary(right[index]) });
        else if (index >= right.length) add({ path: `${at}[${index}]`, kind: 'missing_actual_array_item', expected: serializedValueSummary(left[index]) });
        else visit(left[index], right[index], `${at}[${index}]`);
      }
      return;
    }

    const leftObject = left !== null && typeof left === 'object';
    const rightObject = right !== null && typeof right === 'object';
    if (leftObject || rightObject) {
      if (!leftObject || !rightObject) {
        add({ path: at, kind: 'type', expected: serializedValueSummary(left), actual: serializedValueSummary(right) });
        return;
      }
      const leftKeys = Object.keys(left);
      const rightKeys = Object.keys(right);
      const leftSet = new Set(leftKeys);
      const rightSet = new Set(rightKeys);
      if (leftKeys.length === rightKeys.length && leftKeys.some((key, index) => key !== rightKeys[index])
          && leftKeys.every(key => rightSet.has(key))) {
        add({ path: at, kind: 'object_key_order', expected: leftKeys, actual: rightKeys });
      }
      for (const key of leftKeys) {
        if (!rightSet.has(key)) add({ path: childPath(at, key), kind: 'missing_actual_property', expected: serializedValueSummary(left[key]) });
      }
      for (const key of rightKeys) {
        if (!leftSet.has(key)) add({ path: childPath(at, key), kind: 'unexpected_actual_property', actual: serializedValueSummary(right[key]) });
      }
      for (const key of leftKeys) {
        if (rightSet.has(key)) visit(left[key], right[key], childPath(at, key));
      }
      return;
    }

    add({ path: at, kind: 'value', expected: serializedValueSummary(left), actual: serializedValueSummary(right) });
  };

  visit(expected, actual, '

export function stableHash(value) {
  let hash = 2166136261;
  const source = String(value);
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function classifyEventSource(event) {
  if (!event || typeof event !== 'object') return 'unknown';
  if (event.campaignEngine || String(event.id || '').startsWith('campaign_')) return 'recurring';
  if (event.authoredDomain || String(event.id || '').startsWith('evt_authored_')) return 'authored';
  return 'legacy';
}

export function annualWeights(policy, day) {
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

export function scoreChoice(choice, policy, day, seed, eventId) {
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

export function decisionDomain(active, domainScores) {
  const descriptor = (String(active.category || '') + ' ' + String(active.title || '')).toLowerCase();
  if (/ambition|character|npc/.test(descriptor)) return 'npcAmbition';
  if (/economic|grain|trade|market|treasury|winter stores|social stability/.test(descriptor)) return 'economic';
  if (/military|banner|siege|war|garrison|frontier|martial/.test(descriptor)) return 'military';
  if (/politic|court|elector|compact|constitutional|sovereignty|governance|intrigue/.test(descriptor)) return 'political';

  return DECISION_DOMAINS.slice().sort((left, right) => domainScores[right] - domainScores[left])[0];
}

export function selectAffordableChoice(simulation, active, policy) {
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

function captureChoiceTargetReads(state, choice) {
  const eff = choice?.effects || {};
  const reads = [];
  const pushRead = (domain, entityId, field, getter) => {
    reads.push({ domain, entityId, field, before: getter(state), getter });
  };

  if (eff.treasurySM) pushRead('economy', 'garamov_domain', 'treasurySM', s => numberOrZero(s.economy?.treasurySM));
  if (eff.grainStoresT) pushRead('economy', 'garamov_domain', 'grainStoresT', s => numberOrZero(s.economy?.grainStoresT));
  if (eff.pendingGrainImportsT) pushRead('economy', 'garamov_domain', 'pendingGrainImportsT', s => numberOrZero(s.economy?.pendingGrainImportsT));

  for (const mField of ['honour', 'legality', 'dread', 'mercy']) {
    if (eff[mField]) pushRead('morality', 'eldar_garamov', mField, s => numberOrZero(s.morality?.[mField]));
  }
  if (eff.bannerMorale || eff.militaryDelta?.blackBannerMoraleDelta) {
    pushRead('military', 'black_banner', 'morale', s => numberOrZero(s.logistics?.blackBanner?.morale));
  }
  if (eff.militaryDelta?.operationalFatigueDelta) {
    pushRead('military', 'black_banner', 'operationalFatigue', s => numberOrZero(s.logistics?.blackBanner?.operationalFatigue));
  }
  if (eff.militaryDelta?.reservistsCalledDelta) {
    pushRead('military', 'domain_forces', 'reservistsCalled', s => numberOrZero(s.logistics?.domainForces?.reservistsCalled));
  }
  if (eff.settlementDelta) {
    const list = Array.isArray(eff.settlementDelta) ? eff.settlementDelta : [eff.settlementDelta];
    for (const sd of list) {
      if (!sd?.id) continue;
      for (const field of ['unrest', 'scarcityLevel', 'garrisonReadiness', 'foodBalanceT', 'manpowerPool', 'tradeIntegrity', 'commercialActivity', 'harvestYieldRatio']) {
        if (Number.isFinite(Number(sd[field])) && Number(sd[field]) !== 0) {
          pushRead('settlement', sd.id, field, s => numberOrZero(s.livingRealm?.settlementStates?.[sd.id]?.[field]));
        }
      }
    }
  }
  if (eff.routeDelta?.id) {
    const rid = eff.routeDelta.id;
    pushRead('route', rid, 'currentFlowRatio', s => numberOrZero(s.livingRealm?.tradeRoutes?.find(r => r?.id === rid)?.currentFlowRatio));
  }
  if (eff.polityDelta?.id) {
    const pid = eff.polityDelta.id;
    const map = [
      ['legitimacyDelta', 'legitimacy'],
      ['warExhaustionDelta', 'warExhaustion'],
      ['treasurySolvencyDelta', 'treasurySolvency'],
      ['conspiracyPressureDelta', 'conspiracyPressure'],
      ['vassalLoyaltyAvgDelta', 'vassalLoyaltyAvg']
    ];
    for (const [df, sf] of map) {
      if (Number.isFinite(Number(eff.polityDelta[df])) && Number(eff.polityDelta[df]) !== 0) {
        pushRead('polity', pid, sf, s => numberOrZero(s.livingRealm?.polityPolitics?.[pid]?.[sf]));
      }
    }
  }
  if (eff.institutionDelta?.settlementId) {
    const idelta = eff.institutionDelta;
    const sid = idelta.settlementId;
    const itype = idelta.institutionType;
    if (idelta.healthPctDelta) {
      pushRead('institution', `${sid}:${itype}`, 'healthPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.institutions?.find(i => i.type === itype)?.healthPct
      ));
    }
    if (idelta.staffingPctDelta) {
      pushRead('institution', `${sid}:${itype}`, 'staffingPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.institutions?.find(i => i.type === itype)?.staffingPct
      ));
    }
    if (idelta.authorityCompliancePctDelta) {
      pushRead('institution', sid, 'authority.compliancePct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.authority?.compliancePct
      ));
    }
    if (idelta.authorityLegitimacyPctDelta) {
      pushRead('institution', sid, 'authority.legitimacyPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.authority?.legitimacyPct
      ));
    }
    if (idelta.infrastructureField && idelta.infrastructureDelta) {
      const f = idelta.infrastructureField;
      pushRead('institution', sid, `infrastructure.${f}`, s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.infrastructure?.[f]
      ));
    }
  }
  if (eff.npcGoalDelta?.id && eff.npcGoalDelta?.goalId) {
    const npcId = eff.npcGoalDelta.id;
    const goalId = eff.npcGoalDelta.goalId;
    pushRead('npcAmbition', npcId, `goal:${goalId}`, s => {
      const g = s.livingRealm?.npcAgents?.[npcId]?.goalStack?.find(item => item.id === goalId);
      return g ? numberOrZero(g.weight) : null;
    });
  }
  if (eff.npcDelta?.id) {
    const npcId = eff.npcDelta.id;
    pushRead('npcRelationship', npcId, 'trust', s => numberOrZero(s.npcMemories?.[npcId]?.trust ?? 50));
    pushRead('npcRelationship', npcId, 'standing', s => numberOrZero(s.npcMemories?.[npcId]?.standing ?? 50));
    pushRead('npcRelationship', npcId, 'deterrence', s => numberOrZero(s.npcMemories?.[npcId]?.deterrence ?? 50));
  }
  if (eff.boostElectorId) {
    const eid = eff.boostElectorId;
    pushRead('politics', eid, 'eldarSupport', s => numberOrZero(
      s.politics?.electors?.find(x => x.id === eid || x.characterId === eid)?.eldarSupport
    ));
  }
  return reads;
}

export function resolveChoiceWithCausalAttribution(simulation, event, choice, { scenario = 'custom', domain = null, scoreByDomain = null, annualWeightsUsed = null } = {}) {
  const s = simulation.state;
  const preDay = numberOrZero(s.meta?.totalDaysElapsed) + 1;
  const preHour = numberOrZero(s.clock?.hour);
  const preCausalCount = Array.isArray(s.livingRealm?.causalEvents) ? s.livingRealm.causalEvents.length : 0;
  const preChronicleCount = Array.isArray(s.chronicle) ? s.chronicle.length : 0;
  const preAutonomousCount = Array.isArray(s.livingRealm?.autonomousActionLog) ? s.livingRealm.autonomousActionLog.length : 0;
  const targetReads = captureChoiceTargetReads(s, choice);

  const applied = simulation.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: choice.id
  });
  const result = simulation.getLastCommandResult();

  const directlyAffectedFields = targetReads.map(read => {
    const after = read.getter(simulation.state);
    const delta = (typeof read.before === 'number' && typeof after === 'number')
      ? Number((after - read.before).toFixed(4))
      : null;
    return {
      domain: read.domain,
      entityId: read.entityId,
      field: read.field,
      before: read.before,
      after,
      delta,
      classification: 'direct'
    };
  });

  const postCausalCount = Array.isArray(s.livingRealm?.causalEvents) ? s.livingRealm.causalEvents.length : 0;
  const postChronicleCount = Array.isArray(s.chronicle) ? s.chronicle.length : 0;
  const postAutonomousCount = Array.isArray(s.livingRealm?.autonomousActionLog) ? s.livingRealm.autonomousActionLog.length : 0;

  return {
    applied: Boolean(applied),
    result,
    attribution: {
      day: preDay,
      hour: preHour,
      seed: s.meta?.seed ?? null,
      scenario,
      eventId: event.id,
      title: event.title,
      category: event.category || 'Unclassified',
      source: classifyEventSource(event),
      choiceId: choice.id,
      choiceLabel: choice.label,
      selectedDomain: domain,
      scoreByDomain,
      annualWeights: annualWeightsUsed,
      commandStatus: result?.status || (applied ? 'applied' : 'rejected'),
      consequenceProfile: Object.keys(choice.effects || {}).filter(k => k !== 'chronicle' && choice.effects[k] !== undefined && choice.effects[k] !== null),
      directlyAffectedFields,
      directMutationCount: directlyAffectedFields.filter(f => f.delta !== null && f.delta !== 0).length,
      secondaryRecordsDelta: {
        causalEventsDelta: postCausalCount - preCausalCount,
        chronicleDelta: postChronicleCount - preChronicleCount,
        autonomousActionsDelta: postAutonomousCount - preAutonomousCount
      }
    }
  };
}

export function captureMultiDomainObservability(simulation, includeFingerprint = true) {
  const s = simulation.state;
  const econ = s.economy || {};
  const bb = s.logistics?.blackBanner || {};
  const df = s.logistics?.domainForces || {};
  const lr = s.livingRealm || {};
  const domainPol = lr.polityPolitics?.garamov_domain || {};

  const settlements = Object.values(lr.settlementStates || {});
  let unrestMin = Infinity, unrestMax = -Infinity, unrestSum = 0;
  let scarcityMax = 0, scarcitySum = 0;
  let tradeIntegritySum = 0, commercialSum = 0, foodTotalT = 0;
  for (const st of settlements) {
    const u = numberOrZero(st.unrest);
    if (u < unrestMin) unrestMin = u;
    if (u > unrestMax) unrestMax = u;
    unrestSum += u;
    const sc = numberOrZero(st.scarcityLevel);
    if (sc > scarcityMax) scarcityMax = sc;
    scarcitySum += sc;
    tradeIntegritySum += numberOrZero(st.tradeIntegrity);
    commercialSum += numberOrZero(st.commercialActivity);
    foodTotalT += numberOrZero(st.foodBalanceT);
  }
  const sCount = settlements.length || 1;

  const polities = Object.values(lr.polityPolitics || {});
  let polLegMin = Infinity, polLegMax = -Infinity, polWeMax = 0;
  for (const p of polities) {
    const leg = numberOrZero(p.legitimacy);
    if (leg < polLegMin) polLegMin = leg;
    if (leg > polLegMax) polLegMax = leg;
    const we = numberOrZero(p.warExhaustion);
    if (we > polWeMax) polWeMax = we;
  }

  const govEntries = Object.values(lr.governedContinent?.settlementGovernance || {});
  let instHealthMin = Infinity, instHealthSum = 0, instStaffSum = 0, instCount = 0;
  let authCompSum = 0, authLegSum = 0, roadCondSum = 0, granaryCondSum = 0;
  for (const g of govEntries) {
    authCompSum += numberOrZero(g.authority?.compliancePct);
    authLegSum += numberOrZero(g.authority?.legitimacyPct);
    roadCondSum += numberOrZero(g.infrastructure?.roadRepairPct);
    granaryCondSum += numberOrZero(g.infrastructure?.granaryConditionPct);
    for (const inst of (g.institutions || [])) {
      const hp = numberOrZero(inst.healthPct);
      if (hp < instHealthMin) instHealthMin = hp;
      instHealthSum += hp;
      instStaffSum += numberOrZero(inst.staffingPct);
      instCount += 1;
    }
  }
  const gCount = govEntries.length || 1;
  const iCount = instCount || 1;

  const routes = Array.isArray(lr.tradeRoutes) ? lr.tradeRoutes : [];
  let routeMin = Infinity, routeMax = -Infinity, routeSum = 0;
  let disruptedRoutes = 0, blockadedRoutes = 0;
  for (const r of routes) {
    const fr = numberOrZero(r.currentFlowRatio ?? 1);
    if (fr < routeMin) routeMin = fr;
    if (fr > routeMax) routeMax = fr;
    routeSum += fr;
    if (r.status === 'disrupted') disruptedRoutes += 1;
    if (r.status === 'blockaded') blockadedRoutes += 1;
  }
  const rCount = routes.length || 1;

  const npcs = Object.values(lr.npcAgents || {});
  let goalMin = Infinity, goalMax = -Infinity, goalAllFinite = true;
  let maxKnownFacts = 0, maxKnownRumors = 0;
  let autonomousActionsRecorded = 0;
  let activeAutonomousAgentsCount = 0;
  const autonomousActionTypes = {};
  for (const npc of npcs) {
    for (const g of (npc.goalStack || [])) {
      const w = Number(g.weight);
      if (!Number.isFinite(w)) goalAllFinite = false;
      else {
        if (w < goalMin) goalMin = w;
        if (w > goalMax) goalMax = w;
      }
    }
    const kf = Array.isArray(npc.knownFacts) ? npc.knownFacts.length : 0;
    const kr = Array.isArray(npc.knownRumors) ? npc.knownRumors.length : 0;
    if (kf > maxKnownFacts) maxKnownFacts = kf;
    if (kr > maxKnownRumors) maxKnownRumors = kr;
    const hist = Array.isArray(npc.actionHistory) ? npc.actionHistory : [];
    if (hist.length > 0) activeAutonomousAgentsCount += 1;
    autonomousActionsRecorded += hist.length;
    for (const entry of hist) {
      const at = entry?.actionType || 'UNKNOWN';
      autonomousActionTypes[at] = (autonomousActionTypes[at] || 0) + 1;
    }
  }

  const directedEdges = Object.values(lr.directedRelationships || {});
  let rivalryEdgesCount = 0;
  let allianceEdgesCount = 0;
  for (const edge of directedEdges) {
    if (!edge) continue;
    if (numberOrZero(edge.rivalry) >= 50) rivalryEdgesCount += 1;
    if (numberOrZero(edge.trust) >= 60 && numberOrZero(edge.rivalry) <= 40) allianceEdgesCount += 1;
  }

  const regionalStabilityVals = Object.values(s.worldExpansion?.regionalStability || {}).map(numberOrZero);
  const regionalMarketVals = Object.values(s.worldExpansion?.regionalMarketAccess || {}).map(numberOrZero);
  const regionalStabilityAvg = regionalStabilityVals.length
    ? Number((regionalStabilityVals.reduce((a, b) => a + b, 0) / regionalStabilityVals.length).toFixed(2))
    : 0;
  const regionalMarketAccessAvg = regionalMarketVals.length
    ? Number((regionalMarketVals.reduce((a, b) => a + b, 0) / regionalMarketVals.length).toFixed(2))
    : 0;

  let trustMin = Infinity, trustMax = -Infinity;
  for (const mem of Object.values(s.npcMemories || {})) {
    const t = numberOrZero(mem.trust ?? 50);
    if (t < trustMin) trustMin = t;
    if (t > trustMax) trustMax = t;
  }

  const activeSiegesCount = Array.isArray(s.logistics?.activeSieges)
    ? s.logistics.activeSieges.length
    : Object.keys(s.logistics?.activeSieges || {}).length;

  const fp = includeFingerprint ? computeAuthoritativeStateFingerprint(s) : null;

  return {
    day: numberOrZero(s.meta?.totalDaysElapsed),
    season: s.weather?.season || 'Unknown',
    economy: {
      treasurySM: Number(numberOrZero(econ.treasurySM).toFixed(2)),
      debtSM: Number(numberOrZero(econ.debtSM).toFixed(2)),
      grainStoresT: Number(numberOrZero(econ.grainStoresT).toFixed(2)),
      grainCapacityT: Number(numberOrZero(econ.grainCapacityT || 2600).toFixed(2)),
      pendingGrainImportsT: Number(numberOrZero(econ.pendingGrainImportsT).toFixed(2)),
      dailyNetCashSM: Number(numberOrZero(econ.lastDailyReport?.netCashSM ?? econ.dailyNetCashSM).toFixed(2)),
      settlementFoodTotalT: Number(foodTotalT.toFixed(1)),
      settlementAvgScarcity: Number((scarcitySum / sCount).toFixed(2)),
      settlementAvgTradeIntegrity: Number((tradeIntegritySum / sCount).toFixed(2)),
      settlementAvgCommercialActivity: Number((commercialSum / sCount).toFixed(2))
    },
    politics: {
      domainLegitimacy: Number(numberOrZero(domainPol.legitimacy).toFixed(2)),
      domainWarExhaustion: Number(numberOrZero(domainPol.warExhaustion).toFixed(2)),
      domainTreasurySolvency: Number(numberOrZero(domainPol.treasurySolvency).toFixed(2)),
      domainConspiracyPressure: Number(numberOrZero(domainPol.conspiracyPressure).toFixed(2)),
      domainVassalLoyaltyAvg: Number(numberOrZero(domainPol.vassalLoyaltyAvg).toFixed(2)),
      polityLegitimacyMin: polities.length ? Number(polLegMin.toFixed(2)) : 0,
      polityLegitimacyMax: polities.length ? Number(polLegMax.toFixed(2)) : 0,
      polityWarExhaustionMax: Number(polWeMax.toFixed(2)),
      institutionHealthMin: instCount ? Number(instHealthMin.toFixed(2)) : 0,
      institutionHealthAvg: Number((instHealthSum / iCount).toFixed(2)),
      institutionStaffingAvg: Number((instStaffSum / iCount).toFixed(2)),
      authorityComplianceAvg: Number((authCompSum / gCount).toFixed(2)),
      authorityLegitimacyAvg: Number((authLegSum / gCount).toFixed(2)),
      electorSupportCount: simulation.getElectorSupportCount(),
      morality: {
        honour: numberOrZero(s.morality?.honour),
        legality: numberOrZero(s.morality?.legality),
        dread: numberOrZero(s.morality?.dread),
        mercy: numberOrZero(s.morality?.mercy)
      },
      activePactsCount: Array.isArray(lr.diplomaticPacts) ? lr.diplomaticPacts.length : 0
    },
    military: {
      blackBannerMorale: Number(numberOrZero(bb.morale).toFixed(2)),
      blackBannerMobilized: numberOrZero(bb.mobilizedStrength),
      blackBannerFatigue: Number(numberOrZero(bb.operationalFatigue).toFixed(2)),
      blackBannerCapacity: numberOrZero(bb.maxCapacity || 1000),
      reservistsCalled: numberOrZero(df.reservistsCalled),
      reservistsMax: numberOrZero(df.reservistsMax),
      garrisonTotal: numberOrZero(df.garrisonTotal || 700),
      activeSiegesCount
    },
    settlementsAndRoutes: {
      settlementCount: settlements.length,
      unrestMin: settlements.length ? Number(unrestMin.toFixed(2)) : 0,
      unrestMax: settlements.length ? Number(unrestMax.toFixed(2)) : 0,
      unrestAvg: Number((unrestSum / sCount).toFixed(2)),
      scarcityMax: Number(scarcityMax.toFixed(2)),
      roadConditionAvg: Number((roadCondSum / gCount).toFixed(2)),
      granaryConditionAvg: Number((granaryCondSum / gCount).toFixed(2)),
      routeCount: routes.length,
      routeFlowMin: routes.length ? Number(routeMin.toFixed(3)) : 1,
      routeFlowMax: routes.length ? Number(routeMax.toFixed(3)) : 1,
      routeFlowAvg: Number((routeSum / rCount).toFixed(3)),
      disruptedRoutesCount: disruptedRoutes,
      blockadedRoutesCount: blockadedRoutes
    },
    institutions: {
      governedSeatsCount: govEntries.length,
      institutionsTotalCount: instCount,
      institutionHealthMin: instCount ? Number(instHealthMin.toFixed(2)) : 0,
      institutionHealthAvg: Number((instHealthSum / iCount).toFixed(2)),
      institutionStaffingAvg: Number((instStaffSum / iCount).toFixed(2)),
      authorityComplianceAvg: Number((authCompSum / gCount).toFixed(2)),
      authorityLegitimacyAvg: Number((authLegSum / gCount).toFixed(2))
    },
    regionalSystems: {
      regionsTrackedCount: regionalStabilityVals.length,
      regionalStabilityAvg,
      regionalMarketAccessAvg,
      settlementCount: settlements.length,
      unrestAvg: Number((unrestSum / sCount).toFixed(2)),
      scarcityAvg: Number((scarcitySum / sCount).toFixed(2)),
      roadConditionAvg: Number((roadCondSum / gCount).toFixed(2)),
      granaryConditionAvg: Number((granaryCondSum / gCount).toFixed(2)),
      routeFlowAvg: Number((routeSum / rCount).toFixed(3)),
      disruptedRoutesCount: disruptedRoutes,
      blockadedRoutesCount: blockadedRoutes
    },
    npcs: {
      npcAgentCount: npcs.length,
      activeAutonomousAgentsCount,
      goalWeightMin: goalMin === Infinity ? 0 : Number(goalMin.toFixed(2)),
      goalWeightMax: goalMax === -Infinity ? 0 : Number(goalMax.toFixed(2)),
      goalWeightsAllFinite: goalAllFinite,
      relationshipTrustMin: trustMin === Infinity ? 50 : Number(trustMin.toFixed(2)),
      relationshipTrustMax: trustMax === -Infinity ? 50 : Number(trustMax.toFixed(2)),
      directedRelationshipsCount: directedEdges.length,
      rivalryEdgesCount,
      allianceEdgesCount,
      maxKnownFactsPerNpc: maxKnownFacts,
      maxKnownRumorsPerNpc: maxKnownRumors,
      pendingDispatchesCount: Array.isArray(lr.pendingDispatches) ? lr.pendingDispatches.length : 0,
      autonomousActionsRecorded,
      autonomousActionTypes
    },
    ecosystemAndPersistence: {
      eventHistoryCount: Array.isArray(s.eventEcosystem?.history) ? s.eventEcosystem.history.length : 0,
      worldEventsCount: Array.isArray(s.eventEcosystem?.worldEvents) ? s.eventEcosystem.worldEvents.length : 0,
      resolvedEventIdsCount: Array.isArray(s.politics?.resolvedEventIds) ? s.politics.resolvedEventIds.length : 0,
      cooldownKeysCount: Object.keys(s.eventEcosystem?.cooldowns || {}).length,
      storyFlagsCount: Object.keys(s.politics?.storyFlags || {}).length,
      causalEventsLiveCount: Array.isArray(lr.causalEvents) ? lr.causalEvents.length : 0,
      archivedCausalIndexCount: Array.isArray(lr.archivedCausalEventIndex) ? lr.archivedCausalEventIndex.length : 0,
      alertsCount: Array.isArray(s.alerts) ? s.alerts.length : 0,
      unreadAlertsCount: Array.isArray(s.alerts) ? s.alerts.filter(a => a && !a.read).length : 0,
      chronicleCount: Array.isArray(s.chronicleLog) ? s.chronicleLog.length : 0,
      schemaVersion: s.meta?.schemaVersion ?? null,
      rngCalls: numberOrZero(s.meta?.rngCalls),
      fingerprint: fp
    }
  };
}

function flattenTrackedMetrics(obs) {
  return {
    treasurySM: obs.economy.treasurySM,
    debtSM: obs.economy.debtSM,
    grainStoresT: obs.economy.grainStoresT,
    settlementAvgScarcity: obs.economy.settlementAvgScarcity,
    settlementAvgTradeIntegrity: obs.economy.settlementAvgTradeIntegrity,
    domainLegitimacy: obs.politics.domainLegitimacy,
    domainWarExhaustion: obs.politics.domainWarExhaustion,
    institutionHealthAvg: obs.politics.institutionHealthAvg,
    authorityComplianceAvg: obs.politics.authorityComplianceAvg,
    electorSupportCount: obs.politics.electorSupportCount,
    blackBannerMorale: obs.military.blackBannerMorale,
    blackBannerFatigue: obs.military.blackBannerFatigue,
    reservistsCalled: obs.military.reservistsCalled,
    unrestAvg: obs.settlementsAndRoutes.unrestAvg,
    unrestMax: obs.settlementsAndRoutes.unrestMax,
    routeFlowAvg: obs.settlementsAndRoutes.routeFlowAvg,
    goalWeightMax: obs.npcs.goalWeightMax,
    eventHistoryCount: obs.ecosystemAndPersistence.eventHistoryCount,
    worldEventsCount: obs.ecosystemAndPersistence.worldEventsCount,
    archivedCausalIndexCount: obs.ecosystemAndPersistence.archivedCausalIndexCount
  };
}

export function analyzeMultiYearDrift({ initialObs, finalObs, dailyMin, dailyMax, rollingWindows, firstInvariantFailure, lastDecisionBeforeFailure, inflowsOutflows }) {
  const startFlat = flattenTrackedMetrics(initialObs);
  const finalFlat = flattenTrackedMetrics(finalObs);
  const trajectories = {};

  for (const key of Object.keys(startFlat)) {
    const startVal = startFlat[key];
    const endVal = finalFlat[key];
    const windowSeries = rollingWindows.map(w => w.metrics[key]);
    const windowDeltas = [];
    for (let i = 1; i < windowSeries.length; i++) {
      windowDeltas.push(Number((windowSeries[i] - windowSeries[i - 1]).toFixed(3)));
    }
    const positiveSteps = windowDeltas.filter(d => d > 0.01).length;
    const negativeSteps = windowDeltas.filter(d => d < -0.01).length;
    let trendDirection = 'stable';
    if (positiveSteps > 0 && negativeSteps === 0) trendDirection = 'rising';
    else if (negativeSteps > 0 && positiveSteps === 0) trendDirection = 'falling';
    else if (positiveSteps > 0 && negativeSteps > 0) trendDirection = Math.abs(endVal - startVal) < 0.5 ? 'oscillating' : (endVal > startVal ? 'net_rising_oscillating' : 'net_falling_oscillating');

    trajectories[key] = {
      initial: startVal,
      final: endVal,
      min: dailyMin[key],
      max: dailyMax[key],
      startToFinalDelta: Number((endVal - startVal).toFixed(3)),
      rolling90dDeltas: windowDeltas,
      trendDirection
    };
  }

  const classifications = [];

  if (firstInvariantFailure) {
    classifications.push({
      category: 'confirmed_invariant_violation',
      metric: 'simulation_invariants',
      day: firstInvariantFailure.day,
      detail: firstInvariantFailure.errors.join('; '),
      lastDecision: lastDecisionBeforeFailure
    });
  }

  // Check grain capacity & non-negativity
  if (dailyMin.grainStoresT < 0 || dailyMax.grainStoresT > finalObs.economy.grainCapacityT + 0.01) {
    classifications.push({
      category: 'confirmed_accounting_or_causal_inconsistency',
      metric: 'grainStoresT',
      detail: `Observed grainStoresT range [${dailyMin.grainStoresT}, ${dailyMax.grainStoresT}] exceeded [0, ${finalObs.economy.grainCapacityT}].`
    });
  }

  // Check debt sign
  if (dailyMin.debtSM < 0) {
    classifications.push({
      category: 'confirmed_accounting_or_causal_inconsistency',
      metric: 'debtSM',
      detail: `Debt became negative (${dailyMin.debtSM}).`
    });
  }

  // Check bounded history retention
  if (dailyMax.eventHistoryCount > 240 || dailyMax.worldEventsCount > 240) {
    classifications.push({
      category: 'confirmed_invariant_violation',
      metric: 'eventEcosystem_retention',
      detail: `Event history/worldEvents exceeded configured cap 240 (history max=${dailyMax.eventHistoryCount}, worldEvents max=${dailyMax.worldEventsCount}).`
    });
  }

  // Check treasury compounding / drift trend (transparent reporting, no synthetic cap)
  const treasuryDeltas = trajectories.treasurySM.rolling90dDeltas;
  const allRisingTreasury = treasuryDeltas.length >= 6 && treasuryDeltas.every(d => d > 0);
  const acceleratingTreasury = allRisingTreasury && treasuryDeltas[treasuryDeltas.length - 1] > treasuryDeltas[0] * 1.75;
  if (acceleratingTreasury) {
    classifications.push({
      category: 'demonstrated_runaway_feedback_loop',
      metric: 'treasurySM',
      detail: `Treasury expanded monotonically with accelerating 90-day inflows (${treasuryDeltas[0]} -> ${treasuryDeltas[treasuryDeltas.length - 1]} SM/90d; final=${finalFlat.treasurySM} SM).`
    });
  } else if (allRisingTreasury && finalFlat.treasurySM > startFlat.treasurySM * 5) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'treasurySM',
      detail: `Sustained multi-year treasury surplus accumulation without offsetting crisis drains (start=${startFlat.treasurySM} SM -> final=${finalFlat.treasurySM} SM; net tax/decision inflow=${inflowsOutflows.treasuryNetSM} SM).`
    });
  } else if (finalFlat.treasurySM !== startFlat.treasurySM) {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'treasurySM',
      detail: `Treasury moved from ${startFlat.treasurySM} SM to ${finalFlat.treasurySM} SM across ${CAMPAIGN_DAYS.toLocaleString('en-US')} days (${CAMPAIGN_YEARS} complete 360-day years; decision net=${inflowsOutflows.decisionTreasuryNetSM} SM, economic ledger net=${inflowsOutflows.ledgerTreasuryNetSM} SM).`
    });
  }

  // Check unrest / scarcity collapse or stability
  if (trajectories.unrestAvg.final >= 75 || trajectories.settlementAvgScarcity.final >= 75) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'settlement_stability',
      detail: `Elevated terminal unrestAvg (${trajectories.unrestAvg.final}) or scarcity (${trajectories.settlementAvgScarcity.final}).`
    });
  } else {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'settlement_stability',
      detail: `Unrest avg stayed in [${trajectories.unrestAvg.min}, ${trajectories.unrestAvg.max}] (final=${trajectories.unrestAvg.final}) and scarcity avg in [${trajectories.settlementAvgScarcity.min}, ${trajectories.settlementAvgScarcity.max}].`
    });
  }

  // Check military fatigue / morale balance
  if (trajectories.blackBannerMorale.min <= 15 || trajectories.blackBannerFatigue.max >= 95) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'military_readiness',
      detail: `Extreme military stress observed (morale min=${trajectories.blackBannerMorale.min}, fatigue max=${trajectories.blackBannerFatigue.max}).`
    });
  } else {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'military_readiness',
      detail: `Black Banner morale stayed in [${trajectories.blackBannerMorale.min}, ${trajectories.blackBannerMorale.max}] and fatigue in [${trajectories.blackBannerFatigue.min}, ${trajectories.blackBannerFatigue.max}].`
    });
  }

  return {
    trajectories,
    inflowsOutflows,
    firstInvariantFailure,
    lastDecisionBeforeFailure,
    classifications
  };
}

export function runAuditedMultiYearCampaign({
  seed,
  policyId,
  days = CAMPAIGN_DAYS,
  captureSnapshotsAtDays = CHECKPOINT_DAYS,
  captureMidSeasonDay = 150,
  captureFirstConsequentialEventSnapshot = true
}) {
  const t0 = Date.now();
  const policy = POLICIES[policyId];
  assert.ok(policy, `Unknown policyId: ${policyId}`);

  const simulation = new GameSimulation({ seed });
  const initialObs = captureMultiDomainObservability(simulation, true);
  const initialFlat = flattenTrackedMetrics(initialObs);
  const dailyMin = { ...initialFlat };
  const dailyMax = { ...initialFlat };

  const sourceCounts = { legacy: 0, authored: 0, recurring: 0, unknown: 0 };
  const domainCounts = Object.fromEntries(DECISION_DOMAINS.map(d => [d, 0]));
  const decisions = [];
  const deferredDilemmas = [];
  const deferredKeys = new Set();
  const rollingWindows = [{ day: 0, metrics: initialFlat }];
  const checkpoints = [];
  const savedSnapshots = {};
  const seasonsByYear = Object.fromEntries(
    Array.from({ length: CAMPAIGN_YEARS }, (_, idx) => [idx + 1, new Set()])
  );
  const dailyChecksums = [];

  let firstInvariantFailure = null;
  let lastDecisionBeforeFailure = null;
  let postConsequentialSnapshot = null;
  let decisionTreasuryNetSM = 0;
  let decisionGrainNetT = 0;

  const resolveIfActive = () => {
    const active = simulation.state.politics?.activeDilemma;
    if (!active) return false;
    const selected = selectAffordableChoice(simulation, active, policy);
    if (!selected) {
      const key = `${active.id}@${simulation.state.meta.totalDaysElapsed}`;
      if (!deferredKeys.has(key)) {
        deferredKeys.add(key);
        deferredDilemmas.push({
          day: numberOrZero(simulation.state.meta.totalDaysElapsed) + 1,
          eventId: active.id,
          title: active.title,
          treasurySM: numberOrZero(simulation.state.economy?.treasurySM)
        });
      }
      return false;
    }

    const domain = decisionDomain(active, selected.domainScores);
    const { applied, result, attribution } = resolveChoiceWithCausalAttribution(
      simulation,
      active,
      selected.choice,
      {
        scenario: policyId,
        domain,
        scoreByDomain: selected.domainScores,
        annualWeightsUsed: selected.weights
      }
    );

    assert.equal(applied, true, `RESOLVE_DILEMMA failed on ${active.id}/${selected.choice.id}: ${result?.message}`);
    assert.equal(result?.status, 'applied');

    domainCounts[domain] += 1;
    sourceCounts[attribution.source] = (sourceCounts[attribution.source] || 0) + 1;
    decisionTreasuryNetSM += numberOrZero(selected.choice.effects?.treasurySM);
    decisionGrainNetT += numberOrZero(selected.choice.effects?.grainStoresT);
    decisions.push(attribution);

    if (captureFirstConsequentialEventSnapshot && !postConsequentialSnapshot && attribution.directMutationCount >= 2 && simulation.state.meta.totalDaysElapsed >= 10) {
      postConsequentialSnapshot = {
        day: numberOrZero(simulation.state.meta.totalDaysElapsed),
        hour: numberOrZero(simulation.state.clock?.hour),
        decisionsIndex: decisions.length,
        eventId: active.id,
        choiceId: selected.choice.id,
        rngCalls: numberOrZero(simulation.state.meta.rngCalls),
        fingerprint: computeAuthoritativeStateFingerprint(simulation.state),
        snapshot: simulation.exportSnapshot()
      };
    }
    return true;
  };

  for (let day = 1; day <= days; day++) {
    for (let hour = 0; hour < 24; hour++) {
      resolveIfActive();
      simulation.stepHour();
      resolveIfActive();
    }

    const completedDay = numberOrZero(simulation.state.meta.totalDaysElapsed);
    assert.equal(completedDay, day, `Day counter discontinuity at day ${day}`);

    const yearIdx = Math.floor((day - 1) / DAYS_PER_CAMPAIGN_YEAR) + 1;
    if (seasonsByYear[yearIdx]) {
      seasonsByYear[yearIdx].add(simulation.state.weather?.season || 'Unknown');
    }

    const inv = simulation.validateInvariants();
    if (!inv.ok && !firstInvariantFailure) {
      firstInvariantFailure = { day, errors: inv.errors || [] };
      lastDecisionBeforeFailure = decisions[decisions.length - 1] || null;
    }

    const isCheckpoint = CHECKPOINT_DAYS.includes(day);
    const isRolling = day % 90 === 0 || day === days;
    const obs = captureMultiDomainObservability(simulation, isCheckpoint || day === days);
    const flat = flattenTrackedMetrics(obs);
    for (const k of Object.keys(dailyMin)) {
      if (flat[k] < dailyMin[k]) dailyMin[k] = flat[k];
      if (flat[k] > dailyMax[k]) dailyMax[k] = flat[k];
    }

    const dailyChecksum = simulation.state.meta.lastDailyChecksum || computeAuthoritativeStateFingerprint(simulation.state).checksum8;
    dailyChecksums.push(dailyChecksum);

    if (isRolling) {
      rollingWindows.push({ day, metrics: flat });
    }

    if (isCheckpoint) {
      checkpoints.push({
        day,
        decisionsIndex: decisions.length,
        season: obs.season,
        rngCalls: obs.ecosystemAndPersistence.rngCalls,
        checksum8: obs.ecosystemAndPersistence.fingerprint.checksum8,
        fullHash: obs.ecosystemAndPersistence.fingerprint.fullHash,
        domains: obs.ecosystemAndPersistence.fingerprint.domains,
        observability: {
          economy: obs.economy,
          politics: obs.politics,
          military: obs.military,
          institutions: obs.institutions,
          regionalSystems: obs.regionalSystems,
          settlementsAndRoutes: obs.settlementsAndRoutes,
          npcs: obs.npcs,
          ecosystemAndPersistence: {
            eventHistoryCount: obs.ecosystemAndPersistence.eventHistoryCount,
            worldEventsCount: obs.ecosystemAndPersistence.worldEventsCount,
            resolvedEventIdsCount: obs.ecosystemAndPersistence.resolvedEventIdsCount,
            cooldownKeysCount: obs.ecosystemAndPersistence.cooldownKeysCount,
            causalEventsLiveCount: obs.ecosystemAndPersistence.causalEventsLiveCount,
            archivedCausalIndexCount: obs.ecosystemAndPersistence.archivedCausalIndexCount,
            alertsCount: obs.ecosystemAndPersistence.alertsCount,
            unreadAlertsCount: obs.ecosystemAndPersistence.unreadAlertsCount,
            schemaVersion: obs.ecosystemAndPersistence.schemaVersion
          }
        }
      });
    }

    if (captureSnapshotsAtDays.includes(day) || day === captureMidSeasonDay) {
      savedSnapshots[day] = {
        day,
        decisionsIndex: decisions.length,
        rngCalls: numberOrZero(simulation.state.meta.rngCalls),
        fingerprint: computeAuthoritativeStateFingerprint(simulation.state),
        snapshot: simulation.exportSnapshot()
      };
    }
  }

  const finalObs = captureMultiDomainObservability(simulation, true);
  const finalSnapshot = simulation.exportSnapshot();
  const finalSnapshotSha256 = sha256(finalSnapshot);
  const treasuryNetTotal = Number((finalObs.economy.treasurySM - initialObs.economy.treasurySM).toFixed(2));

  const driftAnalysis = analyzeMultiYearDrift({
    initialObs,
    finalObs,
    dailyMin,
    dailyMax,
    rollingWindows,
    firstInvariantFailure,
    lastDecisionBeforeFailure,
    inflowsOutflows: {
      treasuryNetSM: treasuryNetTotal,
      decisionTreasuryNetSM: Number(decisionTreasuryNetSM.toFixed(2)),
      ledgerTreasuryNetSM: Number((treasuryNetTotal - decisionTreasuryNetSM).toFixed(2)),
      grainNetT: Number((finalObs.economy.grainStoresT - initialObs.economy.grainStoresT).toFixed(2)),
      decisionGrainNetT: Number(decisionGrainNetT.toFixed(2))
    }
  });

  const seasonsPerCompleteYear = {};
  for (let y = 1; y <= CAMPAIGN_YEARS; y++) {
    const arr = Array.from(seasonsByYear[y]);
    seasonsPerCompleteYear[`year${y}`] = {
      observed: arr,
      allFourSeasonsObserved: REQUIRED_SEASONS.every(s => seasonsByYear[y].has(s))
    };
  }

  return {
    seed,
    policy: policyId,
    runtimeMs: Date.now() - t0,
    totalDaysElapsed: numberOrZero(simulation.state.meta.totalDaysElapsed),
    totalHoursElapsed: numberOrZero(simulation.state.meta.totalHoursElapsed),
    campaignYearsCompleted: Number((numberOrZero(simulation.state.meta.totalDaysElapsed) / DAYS_PER_CAMPAIGN_YEAR).toFixed(4)),
    seasonsPerCompleteYear,
    resolvedDilemmas: decisions.length,
    sourceCounts,
    domainCounts,
    deferredDilemmasCount: deferredDilemmas.length,
    deferredDilemmas,
    dailyChecksumSha256: sha256(dailyChecksums.join('\n')),
    finalFingerprint: finalObs.ecosystemAndPersistence.fingerprint,
    finalSnapshotSha256,
    finalSnapshot,
    initialObservability: initialObs,
    finalObservability: finalObs,
    checkpoints,
    driftAnalysis,
    decisions,
    savedSnapshots,
    postConsequentialSnapshot
  };
}

export function verifyRemainingCampaignContinuation({
  seed,
  policyId,
  checkpointDay,
  snapshot,
  targetDay = CAMPAIGN_DAYS,
  expectedRestoreFingerprint,
  expectedDecisionsAfterCheckpoint,
  expectedRemainingCheckpoints,
  expectedFinalFingerprint,
  expectedFinalSnapshotSha256,
  expectedFinalSnapshot = null,
  isMidHourPostEvent = false
}) {
  const t0 = Date.now();
  const policy = POLICIES[policyId];
  const parsed = JSON.parse(snapshot);
  assert.equal(parsed.meta.schemaVersion, SAVE_SCHEMA_VERSION, `Checkpoint day ${checkpointDay} must serialize schema v${SAVE_SCHEMA_VERSION}`);

  const restored = new GameSimulation({ seed });
  assert.ok(restored.loadFromSnapshot(snapshot), `Failed to restore checkpoint day ${checkpointDay}`);
  const restoreFp = computeAuthoritativeStateFingerprint(restored.state);

  const restoredObs = captureMultiDomainObservability(restored, false);
  const restoreParity = {
    schemaVersion: restored.state.meta.schemaVersion,
    rngCalls: numberOrZero(restored.state.meta.rngCalls),
    day: numberOrZero(restored.state.meta.totalDaysElapsed),
    hour: numberOrZero(restored.state.clock?.hour),
    invariantOk: restored.validateInvariants().ok,
    alertsCount: restoredObs.ecosystemAndPersistence.alertsCount,
    unreadAlertsCount: restoredObs.ecosystemAndPersistence.unreadAlertsCount,
    authoredOutcomesCount: Object.keys(restored.state.politics?.authoredEventOutcomes || {}).length,
    autonomousActionsRecorded: restoredObs.npcs.autonomousActionsRecorded,
    causalEventsLiveCount: restoredObs.ecosystemAndPersistence.causalEventsLiveCount,
    cooldownKeysCount: restoredObs.ecosystemAndPersistence.cooldownKeysCount,
    fullHashMatch: restoreFp.fullHash === expectedRestoreFingerprint.fullHash,
    checksum8Match: restoreFp.checksum8 === expectedRestoreFingerprint.checksum8,
    domainMatches: Object.fromEntries(
      Object.keys(expectedRestoreFingerprint.domains).map(k => [k, restoreFp.domains[k] === expectedRestoreFingerprint.domains[k]])
    )
  };

  assert.equal(restoreParity.invariantOk, true, `Restored snapshot failed invariants at day ${checkpointDay}`);
  assert.equal(restoreParity.fullHashMatch, true, `Immediate restore fullHash mismatch at day ${checkpointDay}`);

  const continuedDecisions = [];
  const resolveIfActive = () => {
    const active = restored.state.politics?.activeDilemma;
    if (!active) return false;
    const selected = selectAffordableChoice(restored, active, policy);
    if (!selected) return false;
    const applied = restored.executeCommand({
      type: 'RESOLVE_DILEMMA',
      eventId: active.id,
      choiceId: selected.choice.id
    });
    assert.equal(applied, true);
    continuedDecisions.push({
      day: numberOrZero(restored.state.meta.totalDaysElapsed) + 1,
      hour: numberOrZero(restored.state.clock?.hour),
      eventId: active.id,
      choiceId: selected.choice.id
    });
    return true;
  };

  // If restored mid-day (e.g., immediately after a consequential event), finish remaining hours of that day first
  const remainingHoursInCurrentDay = isMidHourPostEvent
    ? ((24 - ((numberOrZero(restored.state.meta.totalHoursElapsed)) % 24)) % 24)
    : 0;
  for (let h = 0; h < remainingHoursInCurrentDay; h++) {
    resolveIfActive();
    restored.stepHour();
    resolveIfActive();
  }

  const checkpointMatches = [];
  while (numberOrZero(restored.state.meta.totalDaysElapsed) < targetDay) {
    for (let h = 0; h < 24; h++) {
      resolveIfActive();
      restored.stepHour();
      resolveIfActive();
    }
    const curDay = numberOrZero(restored.state.meta.totalDaysElapsed);
    assert.equal(restored.validateInvariants().ok, true, `Restored continuation failed invariants on day ${curDay}`);

    const expectedCp = expectedRemainingCheckpoints.find(cp => cp.day === curDay);
    if (expectedCp) {
      const fp = computeAuthoritativeStateFingerprint(restored.state);
      checkpointMatches.push({
        day: curDay,
        fullHashMatch: fp.fullHash === expectedCp.fullHash,
        checksum8Match: fp.checksum8 === expectedCp.checksum8,
        rngCallsMatch: numberOrZero(restored.state.meta.rngCalls) === expectedCp.rngCalls
      });
      assert.equal(fp.fullHash, expectedCp.fullHash, `Restored continuation diverged at checkpoint day ${curDay} from restore day ${checkpointDay}`);
    }
  }

  const finalFp = computeAuthoritativeStateFingerprint(restored.state);
  const continuedFinalSnapshot = restored.exportSnapshot();
  const finalSnapSha256 = sha256(continuedFinalSnapshot);
  const serializedSnapshotDiff = expectedFinalSnapshot
    ? compareSerializedSnapshots(expectedFinalSnapshot, continuedFinalSnapshot)
    : null;

  const expectedSig = expectedDecisionsAfterCheckpoint.map(d => `${d.day}:${d.eventId}:${d.choiceId}`).join('|');
  const actualSig = continuedDecisions.map(d => `${d.day}:${d.eventId}:${d.choiceId}`).join('|');

  let firstDivergence = null;
  if (finalFp.fullHash !== expectedFinalFingerprint.fullHash) {
    firstDivergence = `Final fullHash mismatch (${finalFp.fullHash} !== ${expectedFinalFingerprint.fullHash})`;
  } else if (expectedSig !== actualSig) {
    firstDivergence = `Decision transcript mismatch after checkpoint day ${checkpointDay}`;
  } else if (expectedFinalSnapshotSha256 && finalSnapSha256 !== expectedFinalSnapshotSha256) {
    const firstDifference = serializedSnapshotDiff?.differences?.[0];
    const detail = firstDifference
      ? `; first serialized difference at ${firstDifference.path} (${firstDifference.kind}): expected=${JSON.stringify(firstDifference.expected)} actual=${JSON.stringify(firstDifference.actual)}`
      : expectedFinalSnapshot
        ? '; parsed snapshots are structurally equal, so the mismatch is in raw serialization/encoding'
        : '';
    const totalDifferences = serializedSnapshotDiff?.differenceCount ?? 'not compared';
    firstDivergence = `Serialized snapshot SHA-256 mismatch at day ${targetDay} (structural differences: ${totalDifferences})${detail}`;
  }

  assert.equal(firstDivergence, null, firstDivergence || '');

  return {
    seed,
    policy: policyId,
    checkpointDay,
    targetDay,
    daysContinued: targetDay - checkpointDay,
    isMidHourPostEvent,
    runtimeMs: Date.now() - t0,
    restoreParity,
    remainingCheckpointsVerified: checkpointMatches,
    decisionsAfterCheckpointCount: continuedDecisions.length,
    decisionTranscriptExactMatch: expectedSig === actualSig,
    finalFullHashMatch: finalFp.fullHash === expectedFinalFingerprint.fullHash,
    finalSnapshotSha256Match: expectedFinalSnapshotSha256 ? finalSnapSha256 === expectedFinalSnapshotSha256 : true,
    finalFullHash: finalFp.fullHash,
    finalSnapshotSha256: finalSnapSha256,
    serializedSnapshotDifferenceCount: serializedSnapshotDiff?.differenceCount ?? null,
    firstSerializedSnapshotDifference: serializedSnapshotDiff?.differences?.[0] ?? null,
    serializedSnapshotDifferences: serializedSnapshotDiff?.differences ?? [],
    firstDivergence
  };
}

export function getPhase22bReportPath(filename = 'phase-2-2b-causal-audit-results.json') {
  if (filename === 'phase-2-2b-causal-audit-results.json' && process.env.PHASE_2_2B_REPORT_PATH) {
    return path.resolve(process.env.PHASE_2_2B_REPORT_PATH);
  }
  return path.join(process.env.RUNNER_TEMP || os.tmpdir(), filename);
}

export function writeJsonArtifact(outputPath, payload) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return outputPath;
}

export { diffAuthoritativeStates };
);
  return { differenceCount, differences };
}


export function stableHash(value) {
  let hash = 2166136261;
  const source = String(value);
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function classifyEventSource(event) {
  if (!event || typeof event !== 'object') return 'unknown';
  if (event.campaignEngine || String(event.id || '').startsWith('campaign_')) return 'recurring';
  if (event.authoredDomain || String(event.id || '').startsWith('evt_authored_')) return 'authored';
  return 'legacy';
}

export function annualWeights(policy, day) {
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

export function scoreChoice(choice, policy, day, seed, eventId) {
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

export function decisionDomain(active, domainScores) {
  const descriptor = (String(active.category || '') + ' ' + String(active.title || '')).toLowerCase();
  if (/ambition|character|npc/.test(descriptor)) return 'npcAmbition';
  if (/economic|grain|trade|market|treasury|winter stores|social stability/.test(descriptor)) return 'economic';
  if (/military|banner|siege|war|garrison|frontier|martial/.test(descriptor)) return 'military';
  if (/politic|court|elector|compact|constitutional|sovereignty|governance|intrigue/.test(descriptor)) return 'political';

  return DECISION_DOMAINS.slice().sort((left, right) => domainScores[right] - domainScores[left])[0];
}

export function selectAffordableChoice(simulation, active, policy) {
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

function captureChoiceTargetReads(state, choice) {
  const eff = choice?.effects || {};
  const reads = [];
  const pushRead = (domain, entityId, field, getter) => {
    reads.push({ domain, entityId, field, before: getter(state), getter });
  };

  if (eff.treasurySM) pushRead('economy', 'garamov_domain', 'treasurySM', s => numberOrZero(s.economy?.treasurySM));
  if (eff.grainStoresT) pushRead('economy', 'garamov_domain', 'grainStoresT', s => numberOrZero(s.economy?.grainStoresT));
  if (eff.pendingGrainImportsT) pushRead('economy', 'garamov_domain', 'pendingGrainImportsT', s => numberOrZero(s.economy?.pendingGrainImportsT));

  for (const mField of ['honour', 'legality', 'dread', 'mercy']) {
    if (eff[mField]) pushRead('morality', 'eldar_garamov', mField, s => numberOrZero(s.morality?.[mField]));
  }
  if (eff.bannerMorale || eff.militaryDelta?.blackBannerMoraleDelta) {
    pushRead('military', 'black_banner', 'morale', s => numberOrZero(s.logistics?.blackBanner?.morale));
  }
  if (eff.militaryDelta?.operationalFatigueDelta) {
    pushRead('military', 'black_banner', 'operationalFatigue', s => numberOrZero(s.logistics?.blackBanner?.operationalFatigue));
  }
  if (eff.militaryDelta?.reservistsCalledDelta) {
    pushRead('military', 'domain_forces', 'reservistsCalled', s => numberOrZero(s.logistics?.domainForces?.reservistsCalled));
  }
  if (eff.settlementDelta) {
    const list = Array.isArray(eff.settlementDelta) ? eff.settlementDelta : [eff.settlementDelta];
    for (const sd of list) {
      if (!sd?.id) continue;
      for (const field of ['unrest', 'scarcityLevel', 'garrisonReadiness', 'foodBalanceT', 'manpowerPool', 'tradeIntegrity', 'commercialActivity', 'harvestYieldRatio']) {
        if (Number.isFinite(Number(sd[field])) && Number(sd[field]) !== 0) {
          pushRead('settlement', sd.id, field, s => numberOrZero(s.livingRealm?.settlementStates?.[sd.id]?.[field]));
        }
      }
    }
  }
  if (eff.routeDelta?.id) {
    const rid = eff.routeDelta.id;
    pushRead('route', rid, 'currentFlowRatio', s => numberOrZero(s.livingRealm?.tradeRoutes?.find(r => r?.id === rid)?.currentFlowRatio));
  }
  if (eff.polityDelta?.id) {
    const pid = eff.polityDelta.id;
    const map = [
      ['legitimacyDelta', 'legitimacy'],
      ['warExhaustionDelta', 'warExhaustion'],
      ['treasurySolvencyDelta', 'treasurySolvency'],
      ['conspiracyPressureDelta', 'conspiracyPressure'],
      ['vassalLoyaltyAvgDelta', 'vassalLoyaltyAvg']
    ];
    for (const [df, sf] of map) {
      if (Number.isFinite(Number(eff.polityDelta[df])) && Number(eff.polityDelta[df]) !== 0) {
        pushRead('polity', pid, sf, s => numberOrZero(s.livingRealm?.polityPolitics?.[pid]?.[sf]));
      }
    }
  }
  if (eff.institutionDelta?.settlementId) {
    const idelta = eff.institutionDelta;
    const sid = idelta.settlementId;
    const itype = idelta.institutionType;
    if (idelta.healthPctDelta) {
      pushRead('institution', `${sid}:${itype}`, 'healthPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.institutions?.find(i => i.type === itype)?.healthPct
      ));
    }
    if (idelta.staffingPctDelta) {
      pushRead('institution', `${sid}:${itype}`, 'staffingPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.institutions?.find(i => i.type === itype)?.staffingPct
      ));
    }
    if (idelta.authorityCompliancePctDelta) {
      pushRead('institution', sid, 'authority.compliancePct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.authority?.compliancePct
      ));
    }
    if (idelta.authorityLegitimacyPctDelta) {
      pushRead('institution', sid, 'authority.legitimacyPct', s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.authority?.legitimacyPct
      ));
    }
    if (idelta.infrastructureField && idelta.infrastructureDelta) {
      const f = idelta.infrastructureField;
      pushRead('institution', sid, `infrastructure.${f}`, s => numberOrZero(
        s.livingRealm?.governedContinent?.settlementGovernance?.[sid]?.infrastructure?.[f]
      ));
    }
  }
  if (eff.npcGoalDelta?.id && eff.npcGoalDelta?.goalId) {
    const npcId = eff.npcGoalDelta.id;
    const goalId = eff.npcGoalDelta.goalId;
    pushRead('npcAmbition', npcId, `goal:${goalId}`, s => {
      const g = s.livingRealm?.npcAgents?.[npcId]?.goalStack?.find(item => item.id === goalId);
      return g ? numberOrZero(g.weight) : null;
    });
  }
  if (eff.npcDelta?.id) {
    const npcId = eff.npcDelta.id;
    pushRead('npcRelationship', npcId, 'trust', s => numberOrZero(s.npcMemories?.[npcId]?.trust ?? 50));
    pushRead('npcRelationship', npcId, 'standing', s => numberOrZero(s.npcMemories?.[npcId]?.standing ?? 50));
    pushRead('npcRelationship', npcId, 'deterrence', s => numberOrZero(s.npcMemories?.[npcId]?.deterrence ?? 50));
  }
  if (eff.boostElectorId) {
    const eid = eff.boostElectorId;
    pushRead('politics', eid, 'eldarSupport', s => numberOrZero(
      s.politics?.electors?.find(x => x.id === eid || x.characterId === eid)?.eldarSupport
    ));
  }
  return reads;
}

export function resolveChoiceWithCausalAttribution(simulation, event, choice, { scenario = 'custom', domain = null, scoreByDomain = null, annualWeightsUsed = null } = {}) {
  const s = simulation.state;
  const preDay = numberOrZero(s.meta?.totalDaysElapsed) + 1;
  const preHour = numberOrZero(s.clock?.hour);
  const preCausalCount = Array.isArray(s.livingRealm?.causalEvents) ? s.livingRealm.causalEvents.length : 0;
  const preChronicleCount = Array.isArray(s.chronicle) ? s.chronicle.length : 0;
  const preAutonomousCount = Array.isArray(s.livingRealm?.autonomousActionLog) ? s.livingRealm.autonomousActionLog.length : 0;
  const targetReads = captureChoiceTargetReads(s, choice);

  const applied = simulation.executeCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: choice.id
  });
  const result = simulation.getLastCommandResult();

  const directlyAffectedFields = targetReads.map(read => {
    const after = read.getter(simulation.state);
    const delta = (typeof read.before === 'number' && typeof after === 'number')
      ? Number((after - read.before).toFixed(4))
      : null;
    return {
      domain: read.domain,
      entityId: read.entityId,
      field: read.field,
      before: read.before,
      after,
      delta,
      classification: 'direct'
    };
  });

  const postCausalCount = Array.isArray(s.livingRealm?.causalEvents) ? s.livingRealm.causalEvents.length : 0;
  const postChronicleCount = Array.isArray(s.chronicle) ? s.chronicle.length : 0;
  const postAutonomousCount = Array.isArray(s.livingRealm?.autonomousActionLog) ? s.livingRealm.autonomousActionLog.length : 0;

  return {
    applied: Boolean(applied),
    result,
    attribution: {
      day: preDay,
      hour: preHour,
      seed: s.meta?.seed ?? null,
      scenario,
      eventId: event.id,
      title: event.title,
      category: event.category || 'Unclassified',
      source: classifyEventSource(event),
      choiceId: choice.id,
      choiceLabel: choice.label,
      selectedDomain: domain,
      scoreByDomain,
      annualWeights: annualWeightsUsed,
      commandStatus: result?.status || (applied ? 'applied' : 'rejected'),
      consequenceProfile: Object.keys(choice.effects || {}).filter(k => k !== 'chronicle' && choice.effects[k] !== undefined && choice.effects[k] !== null),
      directlyAffectedFields,
      directMutationCount: directlyAffectedFields.filter(f => f.delta !== null && f.delta !== 0).length,
      secondaryRecordsDelta: {
        causalEventsDelta: postCausalCount - preCausalCount,
        chronicleDelta: postChronicleCount - preChronicleCount,
        autonomousActionsDelta: postAutonomousCount - preAutonomousCount
      }
    }
  };
}

export function captureMultiDomainObservability(simulation, includeFingerprint = true) {
  const s = simulation.state;
  const econ = s.economy || {};
  const bb = s.logistics?.blackBanner || {};
  const df = s.logistics?.domainForces || {};
  const lr = s.livingRealm || {};
  const domainPol = lr.polityPolitics?.garamov_domain || {};

  const settlements = Object.values(lr.settlementStates || {});
  let unrestMin = Infinity, unrestMax = -Infinity, unrestSum = 0;
  let scarcityMax = 0, scarcitySum = 0;
  let tradeIntegritySum = 0, commercialSum = 0, foodTotalT = 0;
  for (const st of settlements) {
    const u = numberOrZero(st.unrest);
    if (u < unrestMin) unrestMin = u;
    if (u > unrestMax) unrestMax = u;
    unrestSum += u;
    const sc = numberOrZero(st.scarcityLevel);
    if (sc > scarcityMax) scarcityMax = sc;
    scarcitySum += sc;
    tradeIntegritySum += numberOrZero(st.tradeIntegrity);
    commercialSum += numberOrZero(st.commercialActivity);
    foodTotalT += numberOrZero(st.foodBalanceT);
  }
  const sCount = settlements.length || 1;

  const polities = Object.values(lr.polityPolitics || {});
  let polLegMin = Infinity, polLegMax = -Infinity, polWeMax = 0;
  for (const p of polities) {
    const leg = numberOrZero(p.legitimacy);
    if (leg < polLegMin) polLegMin = leg;
    if (leg > polLegMax) polLegMax = leg;
    const we = numberOrZero(p.warExhaustion);
    if (we > polWeMax) polWeMax = we;
  }

  const govEntries = Object.values(lr.governedContinent?.settlementGovernance || {});
  let instHealthMin = Infinity, instHealthSum = 0, instStaffSum = 0, instCount = 0;
  let authCompSum = 0, authLegSum = 0, roadCondSum = 0, granaryCondSum = 0;
  for (const g of govEntries) {
    authCompSum += numberOrZero(g.authority?.compliancePct);
    authLegSum += numberOrZero(g.authority?.legitimacyPct);
    roadCondSum += numberOrZero(g.infrastructure?.roadRepairPct);
    granaryCondSum += numberOrZero(g.infrastructure?.granaryConditionPct);
    for (const inst of (g.institutions || [])) {
      const hp = numberOrZero(inst.healthPct);
      if (hp < instHealthMin) instHealthMin = hp;
      instHealthSum += hp;
      instStaffSum += numberOrZero(inst.staffingPct);
      instCount += 1;
    }
  }
  const gCount = govEntries.length || 1;
  const iCount = instCount || 1;

  const routes = Array.isArray(lr.tradeRoutes) ? lr.tradeRoutes : [];
  let routeMin = Infinity, routeMax = -Infinity, routeSum = 0;
  let disruptedRoutes = 0, blockadedRoutes = 0;
  for (const r of routes) {
    const fr = numberOrZero(r.currentFlowRatio ?? 1);
    if (fr < routeMin) routeMin = fr;
    if (fr > routeMax) routeMax = fr;
    routeSum += fr;
    if (r.status === 'disrupted') disruptedRoutes += 1;
    if (r.status === 'blockaded') blockadedRoutes += 1;
  }
  const rCount = routes.length || 1;

  const npcs = Object.values(lr.npcAgents || {});
  let goalMin = Infinity, goalMax = -Infinity, goalAllFinite = true;
  let maxKnownFacts = 0, maxKnownRumors = 0;
  let autonomousActionsRecorded = 0;
  let activeAutonomousAgentsCount = 0;
  const autonomousActionTypes = {};
  for (const npc of npcs) {
    for (const g of (npc.goalStack || [])) {
      const w = Number(g.weight);
      if (!Number.isFinite(w)) goalAllFinite = false;
      else {
        if (w < goalMin) goalMin = w;
        if (w > goalMax) goalMax = w;
      }
    }
    const kf = Array.isArray(npc.knownFacts) ? npc.knownFacts.length : 0;
    const kr = Array.isArray(npc.knownRumors) ? npc.knownRumors.length : 0;
    if (kf > maxKnownFacts) maxKnownFacts = kf;
    if (kr > maxKnownRumors) maxKnownRumors = kr;
    const hist = Array.isArray(npc.actionHistory) ? npc.actionHistory : [];
    if (hist.length > 0) activeAutonomousAgentsCount += 1;
    autonomousActionsRecorded += hist.length;
    for (const entry of hist) {
      const at = entry?.actionType || 'UNKNOWN';
      autonomousActionTypes[at] = (autonomousActionTypes[at] || 0) + 1;
    }
  }

  const directedEdges = Object.values(lr.directedRelationships || {});
  let rivalryEdgesCount = 0;
  let allianceEdgesCount = 0;
  for (const edge of directedEdges) {
    if (!edge) continue;
    if (numberOrZero(edge.rivalry) >= 50) rivalryEdgesCount += 1;
    if (numberOrZero(edge.trust) >= 60 && numberOrZero(edge.rivalry) <= 40) allianceEdgesCount += 1;
  }

  const regionalStabilityVals = Object.values(s.worldExpansion?.regionalStability || {}).map(numberOrZero);
  const regionalMarketVals = Object.values(s.worldExpansion?.regionalMarketAccess || {}).map(numberOrZero);
  const regionalStabilityAvg = regionalStabilityVals.length
    ? Number((regionalStabilityVals.reduce((a, b) => a + b, 0) / regionalStabilityVals.length).toFixed(2))
    : 0;
  const regionalMarketAccessAvg = regionalMarketVals.length
    ? Number((regionalMarketVals.reduce((a, b) => a + b, 0) / regionalMarketVals.length).toFixed(2))
    : 0;

  let trustMin = Infinity, trustMax = -Infinity;
  for (const mem of Object.values(s.npcMemories || {})) {
    const t = numberOrZero(mem.trust ?? 50);
    if (t < trustMin) trustMin = t;
    if (t > trustMax) trustMax = t;
  }

  const activeSiegesCount = Array.isArray(s.logistics?.activeSieges)
    ? s.logistics.activeSieges.length
    : Object.keys(s.logistics?.activeSieges || {}).length;

  const fp = includeFingerprint ? computeAuthoritativeStateFingerprint(s) : null;

  return {
    day: numberOrZero(s.meta?.totalDaysElapsed),
    season: s.weather?.season || 'Unknown',
    economy: {
      treasurySM: Number(numberOrZero(econ.treasurySM).toFixed(2)),
      debtSM: Number(numberOrZero(econ.debtSM).toFixed(2)),
      grainStoresT: Number(numberOrZero(econ.grainStoresT).toFixed(2)),
      grainCapacityT: Number(numberOrZero(econ.grainCapacityT || 2600).toFixed(2)),
      pendingGrainImportsT: Number(numberOrZero(econ.pendingGrainImportsT).toFixed(2)),
      dailyNetCashSM: Number(numberOrZero(econ.lastDailyReport?.netCashSM ?? econ.dailyNetCashSM).toFixed(2)),
      settlementFoodTotalT: Number(foodTotalT.toFixed(1)),
      settlementAvgScarcity: Number((scarcitySum / sCount).toFixed(2)),
      settlementAvgTradeIntegrity: Number((tradeIntegritySum / sCount).toFixed(2)),
      settlementAvgCommercialActivity: Number((commercialSum / sCount).toFixed(2))
    },
    politics: {
      domainLegitimacy: Number(numberOrZero(domainPol.legitimacy).toFixed(2)),
      domainWarExhaustion: Number(numberOrZero(domainPol.warExhaustion).toFixed(2)),
      domainTreasurySolvency: Number(numberOrZero(domainPol.treasurySolvency).toFixed(2)),
      domainConspiracyPressure: Number(numberOrZero(domainPol.conspiracyPressure).toFixed(2)),
      domainVassalLoyaltyAvg: Number(numberOrZero(domainPol.vassalLoyaltyAvg).toFixed(2)),
      polityLegitimacyMin: polities.length ? Number(polLegMin.toFixed(2)) : 0,
      polityLegitimacyMax: polities.length ? Number(polLegMax.toFixed(2)) : 0,
      polityWarExhaustionMax: Number(polWeMax.toFixed(2)),
      institutionHealthMin: instCount ? Number(instHealthMin.toFixed(2)) : 0,
      institutionHealthAvg: Number((instHealthSum / iCount).toFixed(2)),
      institutionStaffingAvg: Number((instStaffSum / iCount).toFixed(2)),
      authorityComplianceAvg: Number((authCompSum / gCount).toFixed(2)),
      authorityLegitimacyAvg: Number((authLegSum / gCount).toFixed(2)),
      electorSupportCount: simulation.getElectorSupportCount(),
      morality: {
        honour: numberOrZero(s.morality?.honour),
        legality: numberOrZero(s.morality?.legality),
        dread: numberOrZero(s.morality?.dread),
        mercy: numberOrZero(s.morality?.mercy)
      },
      activePactsCount: Array.isArray(lr.diplomaticPacts) ? lr.diplomaticPacts.length : 0
    },
    military: {
      blackBannerMorale: Number(numberOrZero(bb.morale).toFixed(2)),
      blackBannerMobilized: numberOrZero(bb.mobilizedStrength),
      blackBannerFatigue: Number(numberOrZero(bb.operationalFatigue).toFixed(2)),
      blackBannerCapacity: numberOrZero(bb.maxCapacity || 1000),
      reservistsCalled: numberOrZero(df.reservistsCalled),
      reservistsMax: numberOrZero(df.reservistsMax),
      garrisonTotal: numberOrZero(df.garrisonTotal || 700),
      activeSiegesCount
    },
    settlementsAndRoutes: {
      settlementCount: settlements.length,
      unrestMin: settlements.length ? Number(unrestMin.toFixed(2)) : 0,
      unrestMax: settlements.length ? Number(unrestMax.toFixed(2)) : 0,
      unrestAvg: Number((unrestSum / sCount).toFixed(2)),
      scarcityMax: Number(scarcityMax.toFixed(2)),
      roadConditionAvg: Number((roadCondSum / gCount).toFixed(2)),
      granaryConditionAvg: Number((granaryCondSum / gCount).toFixed(2)),
      routeCount: routes.length,
      routeFlowMin: routes.length ? Number(routeMin.toFixed(3)) : 1,
      routeFlowMax: routes.length ? Number(routeMax.toFixed(3)) : 1,
      routeFlowAvg: Number((routeSum / rCount).toFixed(3)),
      disruptedRoutesCount: disruptedRoutes,
      blockadedRoutesCount: blockadedRoutes
    },
    institutions: {
      governedSeatsCount: govEntries.length,
      institutionsTotalCount: instCount,
      institutionHealthMin: instCount ? Number(instHealthMin.toFixed(2)) : 0,
      institutionHealthAvg: Number((instHealthSum / iCount).toFixed(2)),
      institutionStaffingAvg: Number((instStaffSum / iCount).toFixed(2)),
      authorityComplianceAvg: Number((authCompSum / gCount).toFixed(2)),
      authorityLegitimacyAvg: Number((authLegSum / gCount).toFixed(2))
    },
    regionalSystems: {
      regionsTrackedCount: regionalStabilityVals.length,
      regionalStabilityAvg,
      regionalMarketAccessAvg,
      settlementCount: settlements.length,
      unrestAvg: Number((unrestSum / sCount).toFixed(2)),
      scarcityAvg: Number((scarcitySum / sCount).toFixed(2)),
      roadConditionAvg: Number((roadCondSum / gCount).toFixed(2)),
      granaryConditionAvg: Number((granaryCondSum / gCount).toFixed(2)),
      routeFlowAvg: Number((routeSum / rCount).toFixed(3)),
      disruptedRoutesCount: disruptedRoutes,
      blockadedRoutesCount: blockadedRoutes
    },
    npcs: {
      npcAgentCount: npcs.length,
      activeAutonomousAgentsCount,
      goalWeightMin: goalMin === Infinity ? 0 : Number(goalMin.toFixed(2)),
      goalWeightMax: goalMax === -Infinity ? 0 : Number(goalMax.toFixed(2)),
      goalWeightsAllFinite: goalAllFinite,
      relationshipTrustMin: trustMin === Infinity ? 50 : Number(trustMin.toFixed(2)),
      relationshipTrustMax: trustMax === -Infinity ? 50 : Number(trustMax.toFixed(2)),
      directedRelationshipsCount: directedEdges.length,
      rivalryEdgesCount,
      allianceEdgesCount,
      maxKnownFactsPerNpc: maxKnownFacts,
      maxKnownRumorsPerNpc: maxKnownRumors,
      pendingDispatchesCount: Array.isArray(lr.pendingDispatches) ? lr.pendingDispatches.length : 0,
      autonomousActionsRecorded,
      autonomousActionTypes
    },
    ecosystemAndPersistence: {
      eventHistoryCount: Array.isArray(s.eventEcosystem?.history) ? s.eventEcosystem.history.length : 0,
      worldEventsCount: Array.isArray(s.eventEcosystem?.worldEvents) ? s.eventEcosystem.worldEvents.length : 0,
      resolvedEventIdsCount: Array.isArray(s.politics?.resolvedEventIds) ? s.politics.resolvedEventIds.length : 0,
      cooldownKeysCount: Object.keys(s.eventEcosystem?.cooldowns || {}).length,
      storyFlagsCount: Object.keys(s.politics?.storyFlags || {}).length,
      causalEventsLiveCount: Array.isArray(lr.causalEvents) ? lr.causalEvents.length : 0,
      archivedCausalIndexCount: Array.isArray(lr.archivedCausalEventIndex) ? lr.archivedCausalEventIndex.length : 0,
      alertsCount: Array.isArray(s.alerts) ? s.alerts.length : 0,
      unreadAlertsCount: Array.isArray(s.alerts) ? s.alerts.filter(a => a && !a.read).length : 0,
      chronicleCount: Array.isArray(s.chronicleLog) ? s.chronicleLog.length : 0,
      schemaVersion: s.meta?.schemaVersion ?? null,
      rngCalls: numberOrZero(s.meta?.rngCalls),
      fingerprint: fp
    }
  };
}

function flattenTrackedMetrics(obs) {
  return {
    treasurySM: obs.economy.treasurySM,
    debtSM: obs.economy.debtSM,
    grainStoresT: obs.economy.grainStoresT,
    settlementAvgScarcity: obs.economy.settlementAvgScarcity,
    settlementAvgTradeIntegrity: obs.economy.settlementAvgTradeIntegrity,
    domainLegitimacy: obs.politics.domainLegitimacy,
    domainWarExhaustion: obs.politics.domainWarExhaustion,
    institutionHealthAvg: obs.politics.institutionHealthAvg,
    authorityComplianceAvg: obs.politics.authorityComplianceAvg,
    electorSupportCount: obs.politics.electorSupportCount,
    blackBannerMorale: obs.military.blackBannerMorale,
    blackBannerFatigue: obs.military.blackBannerFatigue,
    reservistsCalled: obs.military.reservistsCalled,
    unrestAvg: obs.settlementsAndRoutes.unrestAvg,
    unrestMax: obs.settlementsAndRoutes.unrestMax,
    routeFlowAvg: obs.settlementsAndRoutes.routeFlowAvg,
    goalWeightMax: obs.npcs.goalWeightMax,
    eventHistoryCount: obs.ecosystemAndPersistence.eventHistoryCount,
    worldEventsCount: obs.ecosystemAndPersistence.worldEventsCount,
    archivedCausalIndexCount: obs.ecosystemAndPersistence.archivedCausalIndexCount
  };
}

export function analyzeMultiYearDrift({ initialObs, finalObs, dailyMin, dailyMax, rollingWindows, firstInvariantFailure, lastDecisionBeforeFailure, inflowsOutflows }) {
  const startFlat = flattenTrackedMetrics(initialObs);
  const finalFlat = flattenTrackedMetrics(finalObs);
  const trajectories = {};

  for (const key of Object.keys(startFlat)) {
    const startVal = startFlat[key];
    const endVal = finalFlat[key];
    const windowSeries = rollingWindows.map(w => w.metrics[key]);
    const windowDeltas = [];
    for (let i = 1; i < windowSeries.length; i++) {
      windowDeltas.push(Number((windowSeries[i] - windowSeries[i - 1]).toFixed(3)));
    }
    const positiveSteps = windowDeltas.filter(d => d > 0.01).length;
    const negativeSteps = windowDeltas.filter(d => d < -0.01).length;
    let trendDirection = 'stable';
    if (positiveSteps > 0 && negativeSteps === 0) trendDirection = 'rising';
    else if (negativeSteps > 0 && positiveSteps === 0) trendDirection = 'falling';
    else if (positiveSteps > 0 && negativeSteps > 0) trendDirection = Math.abs(endVal - startVal) < 0.5 ? 'oscillating' : (endVal > startVal ? 'net_rising_oscillating' : 'net_falling_oscillating');

    trajectories[key] = {
      initial: startVal,
      final: endVal,
      min: dailyMin[key],
      max: dailyMax[key],
      startToFinalDelta: Number((endVal - startVal).toFixed(3)),
      rolling90dDeltas: windowDeltas,
      trendDirection
    };
  }

  const classifications = [];

  if (firstInvariantFailure) {
    classifications.push({
      category: 'confirmed_invariant_violation',
      metric: 'simulation_invariants',
      day: firstInvariantFailure.day,
      detail: firstInvariantFailure.errors.join('; '),
      lastDecision: lastDecisionBeforeFailure
    });
  }

  // Check grain capacity & non-negativity
  if (dailyMin.grainStoresT < 0 || dailyMax.grainStoresT > finalObs.economy.grainCapacityT + 0.01) {
    classifications.push({
      category: 'confirmed_accounting_or_causal_inconsistency',
      metric: 'grainStoresT',
      detail: `Observed grainStoresT range [${dailyMin.grainStoresT}, ${dailyMax.grainStoresT}] exceeded [0, ${finalObs.economy.grainCapacityT}].`
    });
  }

  // Check debt sign
  if (dailyMin.debtSM < 0) {
    classifications.push({
      category: 'confirmed_accounting_or_causal_inconsistency',
      metric: 'debtSM',
      detail: `Debt became negative (${dailyMin.debtSM}).`
    });
  }

  // Check bounded history retention
  if (dailyMax.eventHistoryCount > 240 || dailyMax.worldEventsCount > 240) {
    classifications.push({
      category: 'confirmed_invariant_violation',
      metric: 'eventEcosystem_retention',
      detail: `Event history/worldEvents exceeded configured cap 240 (history max=${dailyMax.eventHistoryCount}, worldEvents max=${dailyMax.worldEventsCount}).`
    });
  }

  // Check treasury compounding / drift trend (transparent reporting, no synthetic cap)
  const treasuryDeltas = trajectories.treasurySM.rolling90dDeltas;
  const allRisingTreasury = treasuryDeltas.length >= 6 && treasuryDeltas.every(d => d > 0);
  const acceleratingTreasury = allRisingTreasury && treasuryDeltas[treasuryDeltas.length - 1] > treasuryDeltas[0] * 1.75;
  if (acceleratingTreasury) {
    classifications.push({
      category: 'demonstrated_runaway_feedback_loop',
      metric: 'treasurySM',
      detail: `Treasury expanded monotonically with accelerating 90-day inflows (${treasuryDeltas[0]} -> ${treasuryDeltas[treasuryDeltas.length - 1]} SM/90d; final=${finalFlat.treasurySM} SM).`
    });
  } else if (allRisingTreasury && finalFlat.treasurySM > startFlat.treasurySM * 5) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'treasurySM',
      detail: `Sustained multi-year treasury surplus accumulation without offsetting crisis drains (start=${startFlat.treasurySM} SM -> final=${finalFlat.treasurySM} SM; net tax/decision inflow=${inflowsOutflows.treasuryNetSM} SM).`
    });
  } else if (finalFlat.treasurySM !== startFlat.treasurySM) {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'treasurySM',
      detail: `Treasury moved from ${startFlat.treasurySM} SM to ${finalFlat.treasurySM} SM across ${CAMPAIGN_DAYS.toLocaleString('en-US')} days (${CAMPAIGN_YEARS} complete 360-day years; decision net=${inflowsOutflows.decisionTreasuryNetSM} SM, economic ledger net=${inflowsOutflows.ledgerTreasuryNetSM} SM).`
    });
  }

  // Check unrest / scarcity collapse or stability
  if (trajectories.unrestAvg.final >= 75 || trajectories.settlementAvgScarcity.final >= 75) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'settlement_stability',
      detail: `Elevated terminal unrestAvg (${trajectories.unrestAvg.final}) or scarcity (${trajectories.settlementAvgScarcity.final}).`
    });
  } else {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'settlement_stability',
      detail: `Unrest avg stayed in [${trajectories.unrestAvg.min}, ${trajectories.unrestAvg.max}] (final=${trajectories.unrestAvg.final}) and scarcity avg in [${trajectories.settlementAvgScarcity.min}, ${trajectories.settlementAvgScarcity.max}].`
    });
  }

  // Check military fatigue / morale balance
  if (trajectories.blackBannerMorale.min <= 15 || trajectories.blackBannerFatigue.max >= 95) {
    classifications.push({
      category: 'long_term_balance_warning',
      metric: 'military_readiness',
      detail: `Extreme military stress observed (morale min=${trajectories.blackBannerMorale.min}, fatigue max=${trajectories.blackBannerFatigue.max}).`
    });
  } else {
    classifications.push({
      category: 'legitimate_campaign_consequence',
      metric: 'military_readiness',
      detail: `Black Banner morale stayed in [${trajectories.blackBannerMorale.min}, ${trajectories.blackBannerMorale.max}] and fatigue in [${trajectories.blackBannerFatigue.min}, ${trajectories.blackBannerFatigue.max}].`
    });
  }

  return {
    trajectories,
    inflowsOutflows,
    firstInvariantFailure,
    lastDecisionBeforeFailure,
    classifications
  };
}

export function runAuditedMultiYearCampaign({
  seed,
  policyId,
  days = CAMPAIGN_DAYS,
  captureSnapshotsAtDays = CHECKPOINT_DAYS,
  captureMidSeasonDay = 150,
  captureFirstConsequentialEventSnapshot = true
}) {
  const t0 = Date.now();
  const policy = POLICIES[policyId];
  assert.ok(policy, `Unknown policyId: ${policyId}`);

  const simulation = new GameSimulation({ seed });
  const initialObs = captureMultiDomainObservability(simulation, true);
  const initialFlat = flattenTrackedMetrics(initialObs);
  const dailyMin = { ...initialFlat };
  const dailyMax = { ...initialFlat };

  const sourceCounts = { legacy: 0, authored: 0, recurring: 0, unknown: 0 };
  const domainCounts = Object.fromEntries(DECISION_DOMAINS.map(d => [d, 0]));
  const decisions = [];
  const deferredDilemmas = [];
  const deferredKeys = new Set();
  const rollingWindows = [{ day: 0, metrics: initialFlat }];
  const checkpoints = [];
  const savedSnapshots = {};
  const seasonsByYear = Object.fromEntries(
    Array.from({ length: CAMPAIGN_YEARS }, (_, idx) => [idx + 1, new Set()])
  );
  const dailyChecksums = [];

  let firstInvariantFailure = null;
  let lastDecisionBeforeFailure = null;
  let postConsequentialSnapshot = null;
  let decisionTreasuryNetSM = 0;
  let decisionGrainNetT = 0;

  const resolveIfActive = () => {
    const active = simulation.state.politics?.activeDilemma;
    if (!active) return false;
    const selected = selectAffordableChoice(simulation, active, policy);
    if (!selected) {
      const key = `${active.id}@${simulation.state.meta.totalDaysElapsed}`;
      if (!deferredKeys.has(key)) {
        deferredKeys.add(key);
        deferredDilemmas.push({
          day: numberOrZero(simulation.state.meta.totalDaysElapsed) + 1,
          eventId: active.id,
          title: active.title,
          treasurySM: numberOrZero(simulation.state.economy?.treasurySM)
        });
      }
      return false;
    }

    const domain = decisionDomain(active, selected.domainScores);
    const { applied, result, attribution } = resolveChoiceWithCausalAttribution(
      simulation,
      active,
      selected.choice,
      {
        scenario: policyId,
        domain,
        scoreByDomain: selected.domainScores,
        annualWeightsUsed: selected.weights
      }
    );

    assert.equal(applied, true, `RESOLVE_DILEMMA failed on ${active.id}/${selected.choice.id}: ${result?.message}`);
    assert.equal(result?.status, 'applied');

    domainCounts[domain] += 1;
    sourceCounts[attribution.source] = (sourceCounts[attribution.source] || 0) + 1;
    decisionTreasuryNetSM += numberOrZero(selected.choice.effects?.treasurySM);
    decisionGrainNetT += numberOrZero(selected.choice.effects?.grainStoresT);
    decisions.push(attribution);

    if (captureFirstConsequentialEventSnapshot && !postConsequentialSnapshot && attribution.directMutationCount >= 2 && simulation.state.meta.totalDaysElapsed >= 10) {
      postConsequentialSnapshot = {
        day: numberOrZero(simulation.state.meta.totalDaysElapsed),
        hour: numberOrZero(simulation.state.clock?.hour),
        decisionsIndex: decisions.length,
        eventId: active.id,
        choiceId: selected.choice.id,
        rngCalls: numberOrZero(simulation.state.meta.rngCalls),
        fingerprint: computeAuthoritativeStateFingerprint(simulation.state),
        snapshot: simulation.exportSnapshot()
      };
    }
    return true;
  };

  for (let day = 1; day <= days; day++) {
    for (let hour = 0; hour < 24; hour++) {
      resolveIfActive();
      simulation.stepHour();
      resolveIfActive();
    }

    const completedDay = numberOrZero(simulation.state.meta.totalDaysElapsed);
    assert.equal(completedDay, day, `Day counter discontinuity at day ${day}`);

    const yearIdx = Math.floor((day - 1) / DAYS_PER_CAMPAIGN_YEAR) + 1;
    if (seasonsByYear[yearIdx]) {
      seasonsByYear[yearIdx].add(simulation.state.weather?.season || 'Unknown');
    }

    const inv = simulation.validateInvariants();
    if (!inv.ok && !firstInvariantFailure) {
      firstInvariantFailure = { day, errors: inv.errors || [] };
      lastDecisionBeforeFailure = decisions[decisions.length - 1] || null;
    }

    const isCheckpoint = CHECKPOINT_DAYS.includes(day);
    const isRolling = day % 90 === 0 || day === days;
    const obs = captureMultiDomainObservability(simulation, isCheckpoint || day === days);
    const flat = flattenTrackedMetrics(obs);
    for (const k of Object.keys(dailyMin)) {
      if (flat[k] < dailyMin[k]) dailyMin[k] = flat[k];
      if (flat[k] > dailyMax[k]) dailyMax[k] = flat[k];
    }

    const dailyChecksum = simulation.state.meta.lastDailyChecksum || computeAuthoritativeStateFingerprint(simulation.state).checksum8;
    dailyChecksums.push(dailyChecksum);

    if (isRolling) {
      rollingWindows.push({ day, metrics: flat });
    }

    if (isCheckpoint) {
      checkpoints.push({
        day,
        decisionsIndex: decisions.length,
        season: obs.season,
        rngCalls: obs.ecosystemAndPersistence.rngCalls,
        checksum8: obs.ecosystemAndPersistence.fingerprint.checksum8,
        fullHash: obs.ecosystemAndPersistence.fingerprint.fullHash,
        domains: obs.ecosystemAndPersistence.fingerprint.domains,
        observability: {
          economy: obs.economy,
          politics: obs.politics,
          military: obs.military,
          institutions: obs.institutions,
          regionalSystems: obs.regionalSystems,
          settlementsAndRoutes: obs.settlementsAndRoutes,
          npcs: obs.npcs,
          ecosystemAndPersistence: {
            eventHistoryCount: obs.ecosystemAndPersistence.eventHistoryCount,
            worldEventsCount: obs.ecosystemAndPersistence.worldEventsCount,
            resolvedEventIdsCount: obs.ecosystemAndPersistence.resolvedEventIdsCount,
            cooldownKeysCount: obs.ecosystemAndPersistence.cooldownKeysCount,
            causalEventsLiveCount: obs.ecosystemAndPersistence.causalEventsLiveCount,
            archivedCausalIndexCount: obs.ecosystemAndPersistence.archivedCausalIndexCount,
            alertsCount: obs.ecosystemAndPersistence.alertsCount,
            unreadAlertsCount: obs.ecosystemAndPersistence.unreadAlertsCount,
            schemaVersion: obs.ecosystemAndPersistence.schemaVersion
          }
        }
      });
    }

    if (captureSnapshotsAtDays.includes(day) || day === captureMidSeasonDay) {
      savedSnapshots[day] = {
        day,
        decisionsIndex: decisions.length,
        rngCalls: numberOrZero(simulation.state.meta.rngCalls),
        fingerprint: computeAuthoritativeStateFingerprint(simulation.state),
        snapshot: simulation.exportSnapshot()
      };
    }
  }

  const finalObs = captureMultiDomainObservability(simulation, true);
  const finalSnapshot = simulation.exportSnapshot();
  const finalSnapshotSha256 = sha256(finalSnapshot);
  const treasuryNetTotal = Number((finalObs.economy.treasurySM - initialObs.economy.treasurySM).toFixed(2));

  const driftAnalysis = analyzeMultiYearDrift({
    initialObs,
    finalObs,
    dailyMin,
    dailyMax,
    rollingWindows,
    firstInvariantFailure,
    lastDecisionBeforeFailure,
    inflowsOutflows: {
      treasuryNetSM: treasuryNetTotal,
      decisionTreasuryNetSM: Number(decisionTreasuryNetSM.toFixed(2)),
      ledgerTreasuryNetSM: Number((treasuryNetTotal - decisionTreasuryNetSM).toFixed(2)),
      grainNetT: Number((finalObs.economy.grainStoresT - initialObs.economy.grainStoresT).toFixed(2)),
      decisionGrainNetT: Number(decisionGrainNetT.toFixed(2))
    }
  });

  const seasonsPerCompleteYear = {};
  for (let y = 1; y <= CAMPAIGN_YEARS; y++) {
    const arr = Array.from(seasonsByYear[y]);
    seasonsPerCompleteYear[`year${y}`] = {
      observed: arr,
      allFourSeasonsObserved: REQUIRED_SEASONS.every(s => seasonsByYear[y].has(s))
    };
  }

  return {
    seed,
    policy: policyId,
    runtimeMs: Date.now() - t0,
    totalDaysElapsed: numberOrZero(simulation.state.meta.totalDaysElapsed),
    totalHoursElapsed: numberOrZero(simulation.state.meta.totalHoursElapsed),
    campaignYearsCompleted: Number((numberOrZero(simulation.state.meta.totalDaysElapsed) / DAYS_PER_CAMPAIGN_YEAR).toFixed(4)),
    seasonsPerCompleteYear,
    resolvedDilemmas: decisions.length,
    sourceCounts,
    domainCounts,
    deferredDilemmasCount: deferredDilemmas.length,
    deferredDilemmas,
    dailyChecksumSha256: sha256(dailyChecksums.join('\n')),
    finalFingerprint: finalObs.ecosystemAndPersistence.fingerprint,
    finalSnapshotSha256,
    initialObservability: initialObs,
    finalObservability: finalObs,
    checkpoints,
    driftAnalysis,
    decisions,
    savedSnapshots,
    postConsequentialSnapshot
  };
}

export function verifyRemainingCampaignContinuation({
  seed,
  policyId,
  checkpointDay,
  snapshot,
  targetDay = CAMPAIGN_DAYS,
  expectedRestoreFingerprint,
  expectedDecisionsAfterCheckpoint,
  expectedRemainingCheckpoints,
  expectedFinalFingerprint,
  expectedFinalSnapshotSha256,
  isMidHourPostEvent = false
}) {
  const t0 = Date.now();
  const policy = POLICIES[policyId];
  const parsed = JSON.parse(snapshot);
  assert.equal(parsed.meta.schemaVersion, SAVE_SCHEMA_VERSION, `Checkpoint day ${checkpointDay} must serialize schema v${SAVE_SCHEMA_VERSION}`);

  const restored = new GameSimulation({ seed });
  assert.ok(restored.loadFromSnapshot(snapshot), `Failed to restore checkpoint day ${checkpointDay}`);
  const restoreFp = computeAuthoritativeStateFingerprint(restored.state);

  const restoredObs = captureMultiDomainObservability(restored, false);
  const restoreParity = {
    schemaVersion: restored.state.meta.schemaVersion,
    rngCalls: numberOrZero(restored.state.meta.rngCalls),
    day: numberOrZero(restored.state.meta.totalDaysElapsed),
    hour: numberOrZero(restored.state.clock?.hour),
    invariantOk: restored.validateInvariants().ok,
    alertsCount: restoredObs.ecosystemAndPersistence.alertsCount,
    unreadAlertsCount: restoredObs.ecosystemAndPersistence.unreadAlertsCount,
    authoredOutcomesCount: Object.keys(restored.state.politics?.authoredEventOutcomes || {}).length,
    autonomousActionsRecorded: restoredObs.npcs.autonomousActionsRecorded,
    causalEventsLiveCount: restoredObs.ecosystemAndPersistence.causalEventsLiveCount,
    cooldownKeysCount: restoredObs.ecosystemAndPersistence.cooldownKeysCount,
    fullHashMatch: restoreFp.fullHash === expectedRestoreFingerprint.fullHash,
    checksum8Match: restoreFp.checksum8 === expectedRestoreFingerprint.checksum8,
    domainMatches: Object.fromEntries(
      Object.keys(expectedRestoreFingerprint.domains).map(k => [k, restoreFp.domains[k] === expectedRestoreFingerprint.domains[k]])
    )
  };

  assert.equal(restoreParity.invariantOk, true, `Restored snapshot failed invariants at day ${checkpointDay}`);
  assert.equal(restoreParity.fullHashMatch, true, `Immediate restore fullHash mismatch at day ${checkpointDay}`);

  const continuedDecisions = [];
  const resolveIfActive = () => {
    const active = restored.state.politics?.activeDilemma;
    if (!active) return false;
    const selected = selectAffordableChoice(restored, active, policy);
    if (!selected) return false;
    const applied = restored.executeCommand({
      type: 'RESOLVE_DILEMMA',
      eventId: active.id,
      choiceId: selected.choice.id
    });
    assert.equal(applied, true);
    continuedDecisions.push({
      day: numberOrZero(restored.state.meta.totalDaysElapsed) + 1,
      hour: numberOrZero(restored.state.clock?.hour),
      eventId: active.id,
      choiceId: selected.choice.id
    });
    return true;
  };

  // If restored mid-day (e.g., immediately after a consequential event), finish remaining hours of that day first
  const remainingHoursInCurrentDay = isMidHourPostEvent
    ? ((24 - ((numberOrZero(restored.state.meta.totalHoursElapsed)) % 24)) % 24)
    : 0;
  for (let h = 0; h < remainingHoursInCurrentDay; h++) {
    resolveIfActive();
    restored.stepHour();
    resolveIfActive();
  }

  const checkpointMatches = [];
  while (numberOrZero(restored.state.meta.totalDaysElapsed) < targetDay) {
    for (let h = 0; h < 24; h++) {
      resolveIfActive();
      restored.stepHour();
      resolveIfActive();
    }
    const curDay = numberOrZero(restored.state.meta.totalDaysElapsed);
    assert.equal(restored.validateInvariants().ok, true, `Restored continuation failed invariants on day ${curDay}`);

    const expectedCp = expectedRemainingCheckpoints.find(cp => cp.day === curDay);
    if (expectedCp) {
      const fp = computeAuthoritativeStateFingerprint(restored.state);
      checkpointMatches.push({
        day: curDay,
        fullHashMatch: fp.fullHash === expectedCp.fullHash,
        checksum8Match: fp.checksum8 === expectedCp.checksum8,
        rngCallsMatch: numberOrZero(restored.state.meta.rngCalls) === expectedCp.rngCalls
      });
      assert.equal(fp.fullHash, expectedCp.fullHash, `Restored continuation diverged at checkpoint day ${curDay} from restore day ${checkpointDay}`);
    }
  }

  const finalFp = computeAuthoritativeStateFingerprint(restored.state);
  const finalSnapSha256 = sha256(restored.exportSnapshot());

  const expectedSig = expectedDecisionsAfterCheckpoint.map(d => `${d.day}:${d.eventId}:${d.choiceId}`).join('|');
  const actualSig = continuedDecisions.map(d => `${d.day}:${d.eventId}:${d.choiceId}`).join('|');

  let firstDivergence = null;
  if (finalFp.fullHash !== expectedFinalFingerprint.fullHash) {
    firstDivergence = `Final fullHash mismatch (${finalFp.fullHash} !== ${expectedFinalFingerprint.fullHash})`;
  } else if (expectedSig !== actualSig) {
    firstDivergence = `Decision transcript mismatch after checkpoint day ${checkpointDay}`;
  } else if (expectedFinalSnapshotSha256 && finalSnapSha256 !== expectedFinalSnapshotSha256) {
    firstDivergence = `Serialized snapshot SHA-256 mismatch at day ${targetDay}`;
  }

  assert.equal(firstDivergence, null, firstDivergence || '');

  return {
    seed,
    policy: policyId,
    checkpointDay,
    targetDay,
    daysContinued: targetDay - checkpointDay,
    isMidHourPostEvent,
    runtimeMs: Date.now() - t0,
    restoreParity,
    remainingCheckpointsVerified: checkpointMatches,
    decisionsAfterCheckpointCount: continuedDecisions.length,
    decisionTranscriptExactMatch: expectedSig === actualSig,
    finalFullHashMatch: finalFp.fullHash === expectedFinalFingerprint.fullHash,
    finalSnapshotSha256Match: expectedFinalSnapshotSha256 ? finalSnapSha256 === expectedFinalSnapshotSha256 : true,
    finalFullHash: finalFp.fullHash,
    finalSnapshotSha256: finalSnapSha256,
    firstDivergence
  };
}

export function getPhase22bReportPath(filename = 'phase-2-2b-causal-audit-results.json') {
  if (filename === 'phase-2-2b-causal-audit-results.json' && process.env.PHASE_2_2B_REPORT_PATH) {
    return path.resolve(process.env.PHASE_2_2B_REPORT_PATH);
  }
  return path.join(process.env.RUNNER_TEMP || os.tmpdir(), filename);
}

export function writeJsonArtifact(outputPath, payload) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return outputPath;
}

export { diffAuthoritativeStates };
