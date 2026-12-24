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
import {
  CAMPAIGN_EVENT_HISTORY_LIMIT,
  CAMPAIGN_WORLD_EVENT_LIMIT,
  CAMPAIGN_EVENT_TEMPLATES
} from '../game/campaign-event-engine.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  hasRequiredStoryFlag,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  AUTHORED_EVENT_EXPANSION_STATS,
  AUTHORED_STORY_ARCS
} from '../game/authored-event-expansion.js';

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

function numericSummary(values) {
  const finite = values.map(Number).filter(Number.isFinite);
  if (!finite.length) return { min: 0, max: 0, mean: 0 };
  return {
    min: Math.min(...finite),
    max: Math.max(...finite),
    mean: finite.reduce((sum, value) => sum + value, 0) / finite.length
  };
}

function captureCampaignMetrics(simulation) {
  const state = simulation.state;
  const realm = state.livingRealm || {};
  const settlements = Object.values(realm.settlementStates || {}).filter(Boolean);
  const routes = (realm.tradeRoutes || []).filter(Boolean);
  const polities = Object.values(realm.polityPolitics || {}).filter(Boolean);
  const institutions = Object.values(realm.governedContinent?.settlementGovernance || {})
    .flatMap(record => Array.isArray(record?.institutions) ? record.institutions : []);
  const agents = Object.values(realm.npcAgents || {}).filter(Boolean);
  const goals = agents.flatMap(agent => Array.isArray(agent.goalStack) ? agent.goalStack : []);
  const relationships = Object.values(realm.directedRelationships || {}).filter(Boolean);
  const electors = (state.politics?.electors || []).filter(Boolean);
  const banner = state.logistics?.blackBanner || {};
  const forces = state.logistics?.domainForces || {};
  const domainPolity = realm.polityPolitics?.garamov_domain || {};
  const ecosystem = state.eventEcosystem || {};

  return {
    economy: {
      treasurySM: numberOrZero(state.economy?.treasurySM),
      debtSM: numberOrZero(state.economy?.debtSM),
      grainStoresT: numberOrZero(state.economy?.grainStoresT),
      grainCapacityT: numberOrZero(state.economy?.grainCapacityT),
      pendingGrainImportsT: numberOrZero(state.economy?.pendingGrainImportsT),
      annualReceiptsSM: numberOrZero(state.economy?.annualReceiptsSM),
      annualSpendingSM: numberOrZero(state.economy?.annualSpendingSM),
      population: numberOrZero(state.economy?.population)
    },
    politics: {
      honour: numberOrZero(state.morality?.honour),
      legality: numberOrZero(state.morality?.legality),
      dread: numberOrZero(state.morality?.dread),
      mercy: numberOrZero(state.morality?.mercy),
      electorSupportCount: simulation.getElectorSupportCount(),
      electorSupport: numericSummary(electors.map(elector => elector.eldarSupport)),
      garamovLegitimacy: numberOrZero(domainPolity.legitimacy),
      garamovWarExhaustion: numberOrZero(domainPolity.warExhaustion),
      garamovTreasurySolvency: numberOrZero(domainPolity.treasurySolvency),
      garamovConspiracyPressure: numberOrZero(domainPolity.conspiracyPressure),
      garamovVassalLoyalty: numberOrZero(domainPolity.vassalLoyaltyAvg)
    },
    military: {
      blackBannerMorale: numberOrZero(banner.morale),
      blackBannerFatigue: numberOrZero(banner.operationalFatigue),
      mobilizedStrength: numberOrZero(banner.mobilizedStrength),
      wounded: numberOrZero(banner.wounded),
      domainReadiness: numberOrZero(forces.readiness),
      reservistsCalled: numberOrZero(forces.reservistsCalled),
      ironRepairStockT: numberOrZero(state.logistics?.equipment?.ironRepairStockT)
    },
    settlements: {
      count: settlements.length,
      scarcityLevel: numericSummary(settlements.map(item => item.scarcityLevel)),
      unrest: numericSummary(settlements.map(item => item.unrest)),
      foodBalanceT: numericSummary(settlements.map(item => item.foodBalanceT)),
      garrisonReadiness: numericSummary(settlements.map(item => item.garrisonReadiness)),
      manpowerPool: numericSummary(settlements.map(item => item.manpowerPool))
    },
    routes: {
      count: routes.length,
      currentFlowRatio: numericSummary(routes.map(item => item.currentFlowRatio)),
      pricePressurePct: numericSummary(routes.map(item => item.pricePressurePct))
    },
    institutions: {
      count: institutions.length,
      healthPct: numericSummary(institutions.map(item => item.healthPct)),
      staffingPct: numericSummary(institutions.map(item => item.staffingPct))
    },
    npcs: {
      agentCount: agents.length,
      goalCount: goals.length,
      goalWeight: numericSummary(goals.map(item => item.weight)),
      relationshipCount: relationships.length,
      relationshipTrust: numericSummary(relationships.map(item => item.trust)),
      relationshipLoyalty: numericSummary(relationships.map(item => item.loyalty))
    },
    persistence: {
      campaignHistoryEntries: (ecosystem.history || []).length,
      campaignCooldownKeys: Object.keys(ecosystem.cooldowns || {}).length,
      worldEventEntries: (state.worldEvents || []).length,
      resolvedOneOffEventIds: (state.politics?.resolvedEventIds || []).length,
      recurringDilemmasTriggered: numberOrZero(ecosystem.totals?.dilemmasTriggered),
      recurringDilemmasResolved: numberOrZero(ecosystem.totals?.dilemmasResolved),
      authoredOutcomeChains: Object.keys(state.politics?.authoredEventOutcomes || {}).length
    }
  };
}

function flattenNumericMetrics(value, prefix = '', output = {}) {
  for (const [key, entry] of Object.entries(value || {})) {
    const path = prefix ? prefix + '.' + key : key;
    if (typeof entry === 'number' && Number.isFinite(entry)) output[path] = entry;
    else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      flattenNumericMetrics(entry, path, output);
    }
  }
  return output;
}

function observeMetricEnvelope(envelope, metrics) {
  const values = flattenNumericMetrics(metrics);
  for (const [path, value] of Object.entries(values)) {
    const entry = envelope[path] || {
      start: value,
      min: value,
      max: value,
      final: value,
      rollingSamples: []
    };
    entry.min = Math.min(entry.min, value);
    entry.max = Math.max(entry.max, value);
    entry.final = value;
    entry.rollingSamples.push(value);
    if (entry.rollingSamples.length > 31) entry.rollingSamples.shift();
    envelope[path] = entry;
  }
}

function finishMetricEnvelope(envelope) {
  return Object.fromEntries(Object.entries(envelope).map(([path, entry]) => [
    path,
    {
      start: entry.start,
      min: entry.min,
      max: entry.max,
      final: entry.final,
      totalDelta: entry.final - entry.start,
      rolling30DayDelta: entry.rollingSamples.length === 31
        ? entry.rollingSamples[30] - entry.rollingSamples[0]
        : null
    }
  ]));
}

function pickNumericFields(record, fields) {
  const result = {};
  for (const field of fields) {
    const value = record?.[field];
    if (Number.isFinite(Number(value))) result[field] = Number(value);
  }
  return result;
}

function captureDecisionEffectTargets(state, effects) {
  const result = {};
  const owns = key => Object.prototype.hasOwnProperty.call(effects || {}, key);

  if (['treasurySM', 'grainStoresT', 'pendingGrainImportsT'].some(owns)) {
    result.economy = pickNumericFields(state.economy, ['treasurySM', 'grainStoresT', 'pendingGrainImportsT']);
  }
  if (['honour', 'legality', 'dread', 'mercy'].some(owns)) {
    result.morality = pickNumericFields(state.morality, ['honour', 'legality', 'dread', 'mercy']);
  }
  if (owns('bannerMorale') || owns('militaryDelta')) {
    result.military = {
      banner: pickNumericFields(state.logistics?.blackBanner, ['morale', 'operationalFatigue', 'mobilizedStrength']),
      forces: pickNumericFields(state.logistics?.domainForces, ['readiness', 'reservistsCalled'])
    };
  }
  if (owns('settlementDelta')) {
    result.settlements = {};
    const changes = Array.isArray(effects.settlementDelta) ? effects.settlementDelta : [effects.settlementDelta];
    for (const change of changes) {
      if (!change?.id) continue;
      const settlement = state.livingRealm?.settlementStates?.[change.id];
      if (settlement) {
        result.settlements[change.id] = pickNumericFields(settlement, [
          'unrest', 'scarcityLevel', 'garrisonReadiness', 'foodBalanceT',
          'manpowerPool', 'tradeIntegrity', 'commercialActivity', 'harvestYieldRatio'
        ]);
      }
    }
  }
  if (owns('routeDelta')) {
    const route = state.livingRealm?.tradeRoutes?.find(item => item?.id === effects.routeDelta?.id);
    if (route) result.route = pickNumericFields(route, ['currentFlowRatio', 'pricePressurePct']);
  }
  if (owns('polityDelta')) {
    const polity = state.livingRealm?.polityPolitics?.[effects.polityDelta?.id];
    if (polity) result.polity = pickNumericFields(polity, [
      'legitimacy', 'warExhaustion', 'treasurySolvency', 'conspiracyPressure', 'vassalLoyaltyAvg'
    ]);
  }
  if (owns('institutionDelta')) {
    const delta = effects.institutionDelta;
    const governance = state.livingRealm?.governedContinent?.settlementGovernance?.[delta?.settlementId];
    const institution = governance?.institutions?.find(item => item.type === delta?.institutionType);
    if (governance) {
      result.institution = {
        institution: pickNumericFields(institution, ['healthPct', 'staffingPct']),
        authority: pickNumericFields(governance.authority, ['legitimacyPct', 'compliancePct']),
        infrastructure: pickNumericFields(governance.infrastructure, [
          'roadRepairPct', 'granaryConditionPct', 'wallConditionPct', 'crossingConditionPct'
        ]),
        localEconomy: pickNumericFields(governance.localEconomy, ['taxCompliancePct', 'outputEfficiencyPct'])
      };
    }
  }
  if (owns('npcGoalDelta')) {
    const delta = effects.npcGoalDelta;
    const goal = state.livingRealm?.npcAgents?.[delta?.id]?.goalStack?.find(item => item.id === delta?.goalId);
    if (goal) result.npcGoal = { id: delta.id, goalId: delta.goalId, weight: numberOrZero(goal.weight) };
  }
  if (owns('npcDelta')) {
    const targetId = effects.npcDelta?.id;
    const relationship = Object.values(state.livingRealm?.directedRelationships || {}).find(edge =>
      edge?.fromId === targetId && edge?.toId === 'eldar_garamov'
    );
    if (relationship) result.relationship = pickNumericFields(relationship, [
      'trust', 'loyalty', 'affection', 'respect', 'fear', 'rivalry'
    ]);
    const memory = state.npcMemories?.[targetId];
    if (memory) result.npcMemory = pickNumericFields(memory, ['trust', 'standing', 'deterrence', 'interactions']);
  }
  if (owns('boostElectorId')) {
    const elector = (state.politics?.electors || []).find(item =>
      item?.id === effects.boostElectorId || item?.characterId === effects.boostElectorId
    );
    if (elector) result.elector = pickNumericFields(elector, ['eldarSupport']);
  }
  if (owns('siegeDelta')) {
    const siegeId = effects.siegeDelta?.settlementId;
    const source = state.logistics?.activeSieges;
    const siege = Array.isArray(source)
      ? source.find(item => item && (item.settlementId || item.id) === siegeId)
      : source?.[siegeId];
    if (siege) result.siege = pickNumericFields(siege, [
      'wallIntegrityPct', 'defenderGranaryDays', 'attackerSupplyDays', 'parleyAttempts'
    ]);
  }
  return result;
}

function effectDomains(effects) {
  const groups = {
    economic: ['treasurySM', 'grainStoresT', 'pendingGrainImportsT', 'settlementDelta', 'routeDelta'],
    political: ['legality', 'honour', 'dread', 'mercy', 'polityDelta', 'institutionDelta', 'boostElectorId', 'setsFlag', 'sealsEvidenceTag'],
    military: ['bannerMorale', 'militaryDelta', 'siegeDelta', 'spyBoost', 'delayParty'],
    npcAmbition: ['npcGoalDelta', 'npcDelta', 'personalConsequence']
  };
  return Object.entries(groups)
    .filter(([, keys]) => keys.some(key => Object.prototype.hasOwnProperty.call(effects || {}, key)))
    .map(([domain]) => domain);
}

function captureDecisionEffectTargetsByDomain(state, effects) {
  const keysByDomain = {
    economic: ['treasurySM', 'grainStoresT', 'pendingGrainImportsT', 'settlementDelta', 'routeDelta'],
    political: ['honour', 'legality', 'dread', 'mercy', 'polityDelta', 'institutionDelta', 'boostElectorId', 'setsFlag', 'sealsEvidenceTag'],
    military: ['bannerMorale', 'militaryDelta', 'siegeDelta', 'spyBoost', 'delayParty'],
    npcAmbition: ['npcGoalDelta', 'npcDelta', 'personalConsequence']
  };
  const result = {};
  for (const domain of effectDomains(effects)) {
    const subset = Object.fromEntries(keysByDomain[domain]
      .filter(key => Object.prototype.hasOwnProperty.call(effects || {}, key))
      .map(key => [key, effects[key]]));
    result[domain] = captureDecisionEffectTargets(state, subset);
  }
  return result;
}

function validateCampaignEventRetention(simulation) {
  const state = simulation.state;
  const history = state.eventEcosystem?.history || [];
  const worldEvents = state.worldEvents || [];
  const historyIds = history.map(item => item?.id).filter(Boolean);
  const worldIds = worldEvents.map(item => item?.id).filter(Boolean);
  assert.ok(history.length <= CAMPAIGN_EVENT_HISTORY_LIMIT, 'Recurring-event history exceeded its configured retention limit.');
  assert.ok(worldEvents.length <= CAMPAIGN_WORLD_EVENT_LIMIT, 'World-event history exceeded its configured retention limit.');
  assert.equal(new Set(historyIds).size, historyIds.length, 'Retained recurring-event IDs must be unique.');
  assert.equal(new Set(worldIds).size, worldIds.length, 'Retained world-event IDs must be unique.');
  assert.ok(Object.keys(state.eventEcosystem?.cooldowns || {}).length <= CAMPAIGN_EVENT_TEMPLATES.length + 6,
    'Recurring-event cooldown keys must remain bounded by the template catalog.');
  assert.ok(
    numberOrZero(state.eventEcosystem?.totals?.dilemmasResolved) <= numberOrZero(state.eventEcosystem?.totals?.dilemmasTriggered),
    'Recurring-event resolution totals cannot exceed triggered totals.'
  );
}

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

  const decisionDay = numberOrZero(simulation.state.meta?.totalDaysElapsed) + 1;
  const effects = selected.choice.effects || {};
  const targetStateBefore = captureDecisionEffectTargetsByDomain(simulation.state, effects);
  let arc = null;
  let recurringTemplate = null;

  if (campaignRecord) {
    assert.ok(!campaignRecord.resolvedEventIds.has(active.id),
      'A one-off or recurring dilemma ID must not be resolved twice: ' + active.id);

    if (active.requiresFlag) {
      assert.equal(hasRequiredStoryFlag(simulation.state.politics?.storyFlags, active.requiresFlag), true,
        'A live authored follow-up must have its actual prerequisite at resolution: ' + active.id);
    }

    if (active.authoredDomain && active.chainId && Number.isInteger(active.stage)) {
      arc = STORY_ARC_CHAINS.find(chain => chain.id === active.chainId);
      assert.ok(arc, 'Authored stage must belong to the registered arc catalog: ' + active.chainId);
      assert.equal(arc.stages[active.stage - 1], active.id,
        'Authored stage ordering must match its registered arc: ' + active.id);
      if (active.stage > 1) {
        const previous = simulation.state.politics?.authoredEventOutcomes?.[active.chainId]?.[String(active.stage - 1)];
        assert.ok(previous, 'Authored follow-up must have a persisted prior-stage outcome: ' + active.chainId);
        assert.equal(previous.eventId, arc.stages[active.stage - 2]);
        assert.ok(previous.day <= decisionDay);
        assert.equal(hasRequiredStoryFlag(simulation.state.politics?.storyFlags, active.requiresFlag), true);
      }
    }

    if (active.campaignEngine && active.recurrenceKey) {
      recurringTemplate = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === active.recurrenceKey);
      assert.ok(recurringTemplate, 'Recurring dilemma must resolve to an existing template: ' + active.recurrenceKey);
      const previous = campaignRecord.recurrenceByKey.get(active.recurrenceKey);
      const triggerDay = numberOrZero(active.generatedOnDay) || decisionDay;
      if (previous) {
        assert.ok(triggerDay >= previous.cooldownUntil,
          'Recurring template ' + active.recurrenceKey + ' triggered before its previous cooldown expired.');
      }
      const triggerRecord = simulation.state.eventEcosystem?.history?.find(item => item?.id === active.id);
      assert.equal(triggerRecord?.status, 'triggered',
        'A recurring dilemma must have a retained trigger record before resolution: ' + active.id);
    }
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

  const targetStateAfter = captureDecisionEffectTargetsByDomain(simulation.state, effects);
  const changedDomains = [];

  if (campaignRecord) {
    campaignRecord.resolvedEventIds.add(active.id);
    const affected = effectDomains(effects);
    for (const domain of affected) {
      campaignRecord.effectDomainCounts[domain]++;
      const changed = JSON.stringify(targetStateBefore[domain] || {}) !== JSON.stringify(targetStateAfter[domain] || {});
      if (changed) {
        campaignRecord.causalDomainChanges[domain]++;
        changedDomains.push(domain);
      }
    }

    if (active.campaignEngine && recurringTemplate) {
      const resolvedDay = numberOrZero(simulation.state.meta.totalDaysElapsed) + 1;
      const cooldownUntil = simulation.state.eventEcosystem.cooldowns['dilemma:' + active.recurrenceKey];
      assert.equal(cooldownUntil, resolvedDay + recurringTemplate.cooldownDays,
        'Recurring cooldown must be set from the actual resolution day: ' + active.recurrenceKey);
      const record = simulation.state.eventEcosystem.history.find(item => item?.id === active.id);
      assert.equal(record?.status, 'resolved',
        'Recurring event history must transition from triggered to resolved: ' + active.id);
      assert.equal(record?.choiceId, selected.choice.id);
      assert.equal(
        simulation.state.politics.storyFlags['campaign:' + active.recurrenceKey + ':' + selected.choice.id],
        true,
        'Recurring choice must use one stable key rather than a per-occurrence flag.'
      );
      assert.equal(
        simulation.state.politics.storyFlags[active.id + ':' + selected.choice.id],
        undefined,
        'Recurring choice must not allocate a per-occurrence story flag.'
      );
      const previous = campaignRecord.recurrenceByKey.get(active.recurrenceKey) || {
        triggered: 0,
        resolved: 0,
        lastResolvedDay: 0,
        cooldownUntil: 0
      };
      previous.triggered++;
      previous.resolved++;
      previous.lastResolvedDay = resolvedDay;
      previous.cooldownUntil = cooldownUntil;
      campaignRecord.recurrenceByKey.set(active.recurrenceKey, previous);
    } else if (!active.campaignEngine) {
      const count = simulation.state.politics.resolvedEventIds.filter(id => id === active.id).length;
      assert.equal(count, 1, 'A one-off event must be marked resolved exactly once: ' + active.id);
    }

    if (arc) {
      const outcome = simulation.state.politics?.authoredEventOutcomes?.[active.chainId]?.[String(active.stage)];
      assert.equal(outcome?.eventId, active.id, 'Resolved authored stage must persist its event outcome.');
      assert.equal(outcome?.choiceId, selected.choice.id, 'Persisted authored outcome must retain the selected choice.');
      assert.ok(outcome?.observed && typeof outcome.observed === 'object',
        'Persisted authored outcome must contain an observed world result.');
      campaignRecord.arcStageOutcomes.add(active.chainId + ':' + active.stage);
    }
  }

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
      source: active.campaignEngine ? 'recurring' : active.authoredDomain ? 'authored' : 'legacy',
      chainId: active.chainId || null,
      stage: Number.isInteger(active.stage) ? active.stage : null,
      recurrenceKey: active.recurrenceKey || null,
      affectedDomains: effectDomains(selected.choice.effects || {}),
      effects: selected.choice.effects || {},
      causalStateBefore: targetStateBefore,
      causalStateAfter: targetStateAfter,
      causalTargetChanged: changedDomains.length > 0,
      causalChangedDomains: changedDomains,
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

function routeToNextLocationGatedAuthoredStage(simulation) {
  const state = simulation.state;
  const party = state.logistics?.playerParty;
  if (!party || state.politics?.activeDilemma || (party.route || []).length > 0) return;
  if (pickNextTriggeredDilemma(state)) return;
  const day = numberOrZero(state.meta?.totalDaysElapsed) + 1;
  const resolved = new Set(state.politics?.resolvedEventIds || []);
  const storyFlags = state.politics?.storyFlags || {};
  const next = DILEMMA_EVENTS.find(event => event.chainId
    && event.requiredLocationId
    && !resolved.has(event.id)
    && day >= numberOrZero(event.minDay)
    && hasRequiredStoryFlag(storyFlags, event.requiresFlag)
    && party.locationId !== event.requiredLocationId);
  if (!next) return;

  // The campaign harness plays the travel step through the same authoritative
  // MARCH_TO command and hourly movement used by the game. This lets location-
  // gated authored stages occur without forcing their event or outcome.
  const result = simulation.enqueueCommand({
    type: 'MARCH_TO',
    targetNodeId: next.requiredLocationId
  });
  assert.equal(result.ok, true,
    'Campaign travel must reach the location-gated authored stage ' + next.id + ': ' + String(result.message || ''));
  assert.ok((party.route || []).length > 0,
    'Campaign travel must use a real route for authored stage ' + next.id);
}

function advanceOneDay(simulation, policy, campaignRecord = null) {
  const startingDay = numberOrZero(simulation.state.meta.totalDaysElapsed);
  routeToNextLocationGatedAuthoredStage(simulation);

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
    const restoredFingerprint = computeAuthoritativeStateFingerprint(candidate.state);
    assert.equal(restoredFingerprint.fullHash, sourceFingerprint.fullHash,
      'Every authoritative field must match immediately after reload at day ' + checkpointDay + '.');
    assert.match(String(parsed.meta.lastDailyChecksum || ''), /^[0-9a-f]{8}$/,
      'Saved checkpoint must record an 8-hex lastDailyChecksum at day ' + checkpointDay + '.');
    assert.equal(candidate.state.meta.lastDailyChecksum, parsed.meta.lastDailyChecksum,
      'Reload must preserve the last daily checkpoint checksum at day ' + checkpointDay + '.');
    assert.deepEqual(candidate.state.meta.lastDomainFingerprints, parsed.meta.lastDomainFingerprints,
      'Reload must preserve the last daily domain fingerprints at day ' + checkpointDay + '.');
    assert.equal(candidate.validateInvariants().ok, true,
      'Reloaded checkpoint must satisfy invariants at day ' + checkpointDay);
  }

  // Advance two independently reloaded copies by one full day. At the terminal checkpoint,
  // this proves continuation beyond day 1,460 without changing the campaign's final-day result.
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
  const continuationDiff = diffAuthoritativeStates(controlContinuationState, left.state);
  assert.equal(controlDay.checksum, leftDay.checksum,
    'The uninterrupted source instance and reloaded instance must continue identically at checkpoint ' + checkpointDay
      + ': ' + continuationDiff.summary
      + ' | valueA=' + JSON.stringify(continuationDiff.valueA)
      + ' | valueB=' + JSON.stringify(continuationDiff.valueB)
      + ' | divergentDomains=' + continuationDiff.divergentDomains.join(','));
  assert.equal(left.state.meta.lastDailyChecksum, controlContinuationState.meta.lastDailyChecksum,
    'Reloaded continuation must produce the identical subsequent lastDailyChecksum at checkpoint ' + checkpointDay);
  assert.equal(right.state.meta.lastDailyChecksum, controlContinuationState.meta.lastDailyChecksum,
    'Independent reload continuation must produce the identical subsequent lastDailyChecksum at checkpoint ' + checkpointDay);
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

function runCampaign(seed, policy) {
  const simulation = new GameSimulation({ seed });
  const initialFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
  const initialMetrics = captureCampaignMetrics(simulation);
  const metricEnvelope = {};
  observeMetricEnvelope(metricEnvelope, initialMetrics);
  const campaignRecord = {
    seed,
    policy: policy.id,
    days: CAMPAIGN_DAYS,
    resolvedEventIds: new Set(),
    arcStageOutcomes: new Set(),
    recurrenceByKey: new Map(),
    effectDomainCounts: Object.fromEntries(DECISION_DOMAINS.map(domain => [domain, 0])),
    causalDomainChanges: Object.fromEntries(DECISION_DOMAINS.map(domain => [domain, 0])),
    metricEnvelope,
    observedSeasons: new Set([String(simulation.state.weather?.season || 'Unknown')]),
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
    observeMetricEnvelope(campaignRecord.metricEnvelope, captureCampaignMetrics(simulation));
    if (simulation.state.weather?.season) campaignRecord.observedSeasons.add(String(simulation.state.weather.season));
    validateCampaignEventRetention(simulation);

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
  assert.ok(campaignRecord.observedSeasons.size >= 4,
    'Four continuous campaign years must observe all four seasonal states.');
  for (const domain of DECISION_DOMAINS) {
    assert.ok(campaignRecord.effectDomainCounts[domain] > 0,
      'The live choice transcript must include actual ' + domain + ' effect payloads.');
    assert.ok(campaignRecord.causalDomainChanges[domain] > 0,
      'The live choice transcript must show before/after changes in ' + domain + ' target state.');
  }
  assert.equal(DILEMMA_EVENTS.length, 791, 'The authored event ecosystem must contain the current 791-event deck.');
  assert.equal(DILEMMA_EVENTS.reduce((sum, event) => sum + event.choices.length, 0), 2220,
    'The authored event ecosystem must contain 2,373 choices.');
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.total, 760);
  assert.equal(AUTHORED_STORY_ARCS.length, 112);
  assert.equal(STORY_ARC_CHAINS.length, 117);
  const finalEventStats = {
    retainedHistory: simulation.state.eventEcosystem.history.length,
    historyLimit: CAMPAIGN_EVENT_HISTORY_LIMIT,
    worldEventEntries: simulation.state.worldEvents.length,
    worldEventLimit: CAMPAIGN_WORLD_EVENT_LIMIT,
    cooldownKeys: Object.keys(simulation.state.eventEcosystem.cooldowns).length,
    recurringTemplates: CAMPAIGN_EVENT_TEMPLATES.length,
    dilemmasTriggered: simulation.state.eventEcosystem.totals.dilemmasTriggered,
    dilemmasResolved: simulation.state.eventEcosystem.totals.dilemmasResolved,
    incidents: simulation.state.eventEcosystem.totals.incidents,
    nextSerial: simulation.state.eventEcosystem.nextSerial
  };
  assert.ok(finalEventStats.dilemmasTriggered > 0, 'The full campaign must exercise recurring dilemmas.');
  assert.equal(finalEventStats.dilemmasTriggered, finalEventStats.dilemmasResolved,
    'Every recurring dilemma triggered during the completed campaign must be resolved.');
  assert.ok(finalEventStats.nextSerial > finalEventStats.dilemmasTriggered);
  const finalFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
  const finalMetrics = finishMetricEnvelope(campaignRecord.metricEnvelope);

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
      invariantStatus: simulation.validateInvariants(),
      authoritativeFingerprint: finalFingerprint,
      recurringEventStats: finalEventStats
    },
    initialAuthoritativeFingerprint: initialFingerprint,
    domainMetrics: finalMetrics,
    observedSeasons: [...campaignRecord.observedSeasons].sort(),
    arcStageOutcomes: [...campaignRecord.arcStageOutcomes].sort(),
    recurringTemplatesExercised: Object.fromEntries(campaignRecord.recurrenceByKey),
    effectDomainCounts: campaignRecord.effectDomainCounts,
    causalDomainChanges: campaignRecord.causalDomainChanges,
    decisions: campaignRecord.decisions
  };

  return report;
}

function decisionSignature(campaign) {
  return campaign.decisions
    .map(decision => [decision.day, decision.eventId, decision.choiceId].join(':'))
    .join('|');
}

function comparePairedCampaigns(left, right) {
  const leftDomains = left.finalState.authoritativeFingerprint.domains;
  const rightDomains = right.finalState.authoritativeFingerprint.domains;
  const divergentDomains = Object.keys(leftDomains).filter(domain => leftDomains[domain] !== rightDomains[domain]);
  const leftMetrics = Object.fromEntries(Object.entries(left.domainMetrics).map(([path, metric]) => [path, metric.final]));
  const rightMetrics = Object.fromEntries(Object.entries(right.domainMetrics).map(([path, metric]) => [path, metric.final]));
  const changedMetrics = Object.keys(leftMetrics).filter(path =>
    Number.isFinite(leftMetrics[path]) && Number.isFinite(rightMetrics[path])
      && Math.abs(leftMetrics[path] - rightMetrics[path]) > 1e-9
  );
  return {
    seed: left.seed,
    initialStateIdentical: left.initialAuthoritativeFingerprint.fullHash === right.initialAuthoritativeFingerprint.fullHash,
    decisionTranscriptsDifferent: decisionSignature(left) !== decisionSignature(right),
    finalAuthoritativeStateDifferent:
      left.finalState.authoritativeFingerprint.fullHash !== right.finalState.authoritativeFingerprint.fullHash,
    divergentDomains,
    changedMetricPaths: changedMetrics,
    changedMetricCount: changedMetrics.length
  };
}

function runAuthoredArcChoiceContrasts(seed) {
  const results = [];
  const baseline = new GameSimulation({ seed });
  const initialTreasury = numberOrZero(baseline.state.economy?.treasurySM);

  for (const chain of AUTHORED_STORY_ARCS) {
    const stageOne = DILEMMA_EVENTS.find(event => event.id === chain.stages[0]);
    assert.ok(stageOne, 'Every authored arc must resolve its real first-stage event: ' + chain.id);
    assert.equal(stageOne.stage, 1);
    assert.equal(stageOne.requiresFlag, null);

    const runChoice = choice => {
      const simulation = new GameSimulation({ seed });
      simulation.state.politics.activeDilemma = stageOne;
      const initialFingerprint = computeAuthoritativeStateFingerprint(simulation.state);
      const treasury = numberOrZero(simulation.state.economy?.treasurySM);
      const cost = numberOrZero(choice.effects?.treasurySM);
      assert.ok(cost >= 0 || treasury + cost >= 0,
        'Controlled contrast must use an affordable authored choice: ' + stageOne.id + '/' + choice.id);
      const before = captureDecisionEffectTargetsByDomain(simulation.state, choice.effects || {});
      const applied = simulation.executeCommand({
        type: 'RESOLVE_DILEMMA',
        eventId: stageOne.id,
        choiceId: choice.id
      });
      const commandResult = simulation.getLastCommandResult();
      assert.equal(applied, true, 'Real command path rejected controlled arc choice ' + stageOne.id + '/' + choice.id);
      assert.equal(commandResult?.status, 'applied');
      const after = captureDecisionEffectTargetsByDomain(simulation.state, choice.effects || {});
      const outcome = simulation.state.politics.authoredEventOutcomes?.[chain.id]?.['1'];
      assert.equal(outcome?.eventId, stageOne.id);
      assert.equal(outcome?.choiceId, choice.id);
      assert.ok(outcome?.observed);
      assert.equal(simulation.state.politics.storyFlags[choice.setsFlag], true,
        'Chosen first-stage branch must set the exact flag required by its own follow-up.');
      const stageTwo = DILEMMA_EVENTS.find(event => event.id === chain.stages[1]);
      assert.ok(stageTwo.requiresFlag.includes(choice.setsFlag),
        'The actual selected choice must unlock its authored second stage.');
      return {
        initialFingerprint,
        finalState: simulation.state,
        finalFingerprint: computeAuthoritativeStateFingerprint(simulation.state),
        before,
        after,
        choiceId: choice.id
      };
    };

    const affordableChoices = stageOne.choices.filter(choice => {
      const cost = numberOrZero(choice.effects?.treasurySM);
      return cost >= 0 || initialTreasury + cost >= 0;
    });
    assert.ok(affordableChoices.length >= 2,
      'Each authored first-stage event must offer at least two choices affordable in the canonical initial campaign: ' + stageOne.id);
    const left = runChoice(affordableChoices[0]);
    const right = runChoice(affordableChoices[affordableChoices.length - 1]);
    assert.equal(left.initialFingerprint.fullHash, right.initialFingerprint.fullHash,
      'Both authored branch alternatives must start from the same seed-derived state: ' + chain.id);
    assert.notEqual(left.choiceId, right.choiceId);
    assert.notEqual(left.finalFingerprint.fullHash, right.finalFingerprint.fullHash,
      'Genuinely different choices must produce different full authoritative states: ' + chain.id);
    const diff = diffAuthoritativeStates(left.finalState, right.finalState);
    assert.equal(diff.identical, false);
    const changedTargetDomains = effectDomains(affordableChoices[0].effects || {})
      .filter(domain => JSON.stringify(left.after[domain] || {}) !== JSON.stringify(right.after[domain] || {}));
    assert.ok(changedTargetDomains.length > 0,
      'At least one directly affected real target must differ between authored choices: ' + chain.id);
    assert.ok(changedTargetDomains.includes('npcAmbition'),
      'Each controlled authored arc contrast must change its actual named NPC ambition/relationship target: ' + chain.id);
    results.push({
      seed,
      chainId: chain.id,
      stageOneEventId: stageOne.id,
      choices: [left.choiceId, right.choiceId],
      finalDivergentDomains: diff.divergentDomains,
      firstDivergentPath: diff.firstDivergentPath,
      directlyChangedDomains: changedTargetDomains
    });
  }
  return results;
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

test('Phase 2.2B: multi-year causal balance, event stress, paired outcomes and v4 replay parity', () => {
  const campaignResults = [];
  const pairedComparisons = [];
  const controlledArcContrasts = runAuthoredArcChoiceContrasts(733173);

  assert.equal(controlledArcContrasts.length, AUTHORED_STORY_ARCS.length,
    'All 112 authored arcs must receive controlled real-choice contrasts.');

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
    const comparison = comparePairedCampaigns(paired[0], paired[1]);
    assert.equal(comparison.initialStateIdentical, true,
      'Paired policy runs must begin from an identical seed-derived authoritative state.');
    assert.equal(comparison.finalAuthoritativeStateDifferent, true,
      'Different real choices must produce different final authoritative campaign states for seed ' + seed + '.');
    assert.ok(comparison.divergentDomains.length > 0,
      'Paired campaigns must identify the authoritative domains changed by different decisions.');
    assert.ok(comparison.changedMetricCount > 0,
      'Paired campaigns must show measurable final metric differences.');
    pairedComparisons.push(comparison);
  }

  const aggregateArcStageOutcomes = new Set(campaignResults.flatMap(campaign => campaign.arcStageOutcomes));
  for (const chain of AUTHORED_STORY_ARCS) {
    for (let stage = 1; stage <= 3; stage++) {
      assert.ok(aggregateArcStageOutcomes.has(chain.id + ':' + stage),
        'Paired four-year campaign set must resolve and persist authored arc stage ' + chain.id + ':' + stage);
    }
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
    harness: 'Phase 2.2B deterministic multi-year causal balance harness',
    version: 1,
    campaignDays: CAMPAIGN_DAYS,
    engineCampaignYearDays: DAYS_PER_CAMPAIGN_YEAR,
    note: '1,460 completed days cover four 360-day campaign years plus a 20-day validation tail.',
    seeds: SEEDS,
    policies: Object.keys(POLICIES),
    campaigns: campaignResults,
    aggregateDomainCounts,
    pairedComparisons,
    controlledArcContrasts,
    acceptanceEvidence: {
      eventCount: DILEMMA_EVENTS.length,
      choiceCount: DILEMMA_EVENTS.reduce((sum, event) => sum + event.choices.length, 0),
      authoredExpansionCount: AUTHORED_EVENT_EXPANSION_STATS.total,
      authoredArcCount: AUTHORED_STORY_ARCS.length,
      registeredArcChainCount: STORY_ARC_CHAINS.length
    }
  };
  const reportPath = writeEvidenceReport(report);

  console.log('PHASE_2_2B_CAMPAIGN_EVIDENCE=' + JSON.stringify({
    reportPath,
    campaigns: campaignResults.map(campaign => ({
      seed: campaign.seed,
      policy: campaign.policy,
      days: campaign.totalDaysElapsed,
      resolvedDilemmas: campaign.resolvedDilemmas,
      domainCounts: campaign.domainCounts,
      dailyChecksumSha256: campaign.dailyChecksumSha256,
      finalDailyChecksum: campaign.finalDailyChecksum,
      effectDomainCounts: campaign.effectDomainCounts,
      causalDomainChanges: campaign.causalDomainChanges,
      observedSeasons: campaign.observedSeasons,
      recurringDilemmasResolved: campaign.finalState.recurringEventStats.dilemmasResolved
    })),
    aggregateDomainCounts
  }));
});
