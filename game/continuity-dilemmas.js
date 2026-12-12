/**
 * Long-horizon, state-driven dilemmas for The Black Warrant.
 *
 * These are not random text events. Each instance is derived from authoritative campaign
 * state, has explicit prerequisites and cooldowns, applies bounded world-state effects, and
 * carries a compact outcome record so later recurrences can react to earlier decisions.
 */

import { ART_ASSETS, CANON_CHARACTERS } from './canon-data.js';

const RECENT_INSTANCE_LIMIT = 160;
const MAX_RECENT_ACTION_AGE_DAYS = 6;

const SETTLEMENT_DELTA_LIMITS = Object.freeze({
  foodBalanceT: [0, 1000000],
  scarcityLevel: [0, 100],
  unrest: [0, 100],
  garrisonReadiness: [0, 100],
  manpowerPool: [0, 1000000],
  tradeIntegrity: [0, 100],
  harvestYieldRatio: [0, 2],
  commercialActivity: [0, 200]
});

const POLITY_DELTA_LIMITS = Object.freeze({
  legitimacy: [0, 100],
  warExhaustion: [0, 100],
  treasurySolvency: [0, 100],
  conspiracyPressure: [0, 100],
  vassalLoyaltyAvg: [0, 100]
});

const SIGNIFICANT_NPC_ACTIONS = new Set([
  'TRADE_EMBARGO',
  'PROPOSE_PACT',
  'FOMENT_CONSPIRACY',
  'RALLY_GARRISON',
  'DEMAND_LEVERAGE',
  'PRESSURE_RIVAL_COURT',
  'BROKER_COALITION'
]);

const GOAL_FOR_ACTION = Object.freeze({
  TRADE_EMBARGO: 'territorial_expansion',
  PROPOSE_PACT: 'wealth',
  FOMENT_CONSPIRACY: 'usurpation',
  RALLY_GARRISON: 'loyalty_duty',
  DEMAND_LEVERAGE: 'wealth',
  PRESSURE_RIVAL_COURT: 'territorial_expansion',
  BROKER_COALITION: 'dynastic_security'
});

export const CONTINUITY_DILEMMA_ARCHETYPES = Object.freeze([
  Object.freeze({ id: 'grain_distress', domain: 'economic_social', label: 'Granary and Food Security', cooldownDays: 24 }),
  Object.freeze({ id: 'trade_corridor', domain: 'economic_diplomatic', label: 'Trade and Corridor Stability', cooldownDays: 28 }),
  Object.freeze({ id: 'regional_unrest', domain: 'social_political', label: 'Regional Petitions and Unrest', cooldownDays: 24 }),
  Object.freeze({ id: 'legitimacy_council', domain: 'political', label: 'Legitimacy and Court Stability', cooldownDays: 32 }),
  Object.freeze({ id: 'frontier_readiness', domain: 'military', label: 'Frontier and Garrison Readiness', cooldownDays: 24 }),
  Object.freeze({ id: 'war_exhaustion', domain: 'military_diplomatic', label: 'War Exhaustion and Armistice', cooldownDays: 36 }),
  Object.freeze({ id: 'harvest_failure', domain: 'economic', label: 'Harvest and Seasonal Reserves', cooldownDays: 30 }),
  Object.freeze({ id: 'autonomous_court_action', domain: 'personal_political', label: 'Autonomous NPC Decisions', cooldownDays: 18 })
]);
const CONTINUITY_DILEMMA_ARCHETYPE_IDS = new Set(CONTINUITY_DILEMMA_ARCHETYPES.map(archetype => archetype.id));

export function createInitialDilemmaContinuityState() {
  return {
    version: 1,
    totalResolved: 0,
    nextEligibleDayByKey: {},
    occurrenceCountsByKey: {},
    lastChoiceByKey: {},
    lastOutcomeByKey: {},
    recentInstances: []
  };
}

/**
 * Additive save hydration. All maps remain small by archetype/location key; only the most
 * recent 160 resolved instances are retained while lifetime counts and last outcomes persist.
 */
export function ensureDilemmaContinuityState(livingRealm) {
  if (!livingRealm || typeof livingRealm !== 'object') return null;
  const source = livingRealm.dilemmaContinuity && typeof livingRealm.dilemmaContinuity === 'object'
    ? livingRealm.dilemmaContinuity
    : {};
  const base = createInitialDilemmaContinuityState();
  livingRealm.dilemmaContinuity = {
    ...base,
    ...source,
    nextEligibleDayByKey: {
      ...base.nextEligibleDayByKey,
      ...(source.nextEligibleDayByKey && typeof source.nextEligibleDayByKey === 'object' ? source.nextEligibleDayByKey : {})
    },
    occurrenceCountsByKey: {
      ...base.occurrenceCountsByKey,
      ...(source.occurrenceCountsByKey && typeof source.occurrenceCountsByKey === 'object' ? source.occurrenceCountsByKey : {})
    },
    lastChoiceByKey: {
      ...base.lastChoiceByKey,
      ...(source.lastChoiceByKey && typeof source.lastChoiceByKey === 'object' ? source.lastChoiceByKey : {})
    },
    lastOutcomeByKey: {
      ...base.lastOutcomeByKey,
      ...(source.lastOutcomeByKey && typeof source.lastOutcomeByKey === 'object' ? source.lastOutcomeByKey : {})
    },
    recentInstances: Array.isArray(source.recentInstances)
      ? source.recentInstances.slice(0, RECENT_INSTANCE_LIMIT)
      : []
  };
  livingRealm.dilemmaContinuity.version = 1;
  livingRealm.dilemmaContinuity.totalResolved = Math.max(0, Math.floor(Number(livingRealm.dilemmaContinuity.totalResolved) || 0));
  return livingRealm.dilemmaContinuity;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Number(value) || 0));
}

function cleanCost(treasury, requested) {
  const available = Math.max(0, Number(treasury) || 0);
  return -Math.min(Math.max(0, requested), Math.max(0, available - 1));
}

function getSettlementName(settlement) {
  return settlement?.name || String(settlement?.id || 'Unknown settlement').replace(/_/g, ' ');
}

function getNpcName(npcId) {
  const character = CANON_CHARACTERS.find(c => c.id === npcId);
  return character?.name || character?.displayName || String(npcId || 'Unknown courtier').replace(/_/g, ' ');
}

function branchContext(memory, key) {
  const choice = memory.lastChoiceByKey[key];
  if (!choice) return '';
  const known = {
    release_reserves: 'The previous release eased immediate hunger, but the local stores have not fully recovered.',
    charter_convoys: 'The previous convoy charter brought relief; the next decision concerns the cost and reliability of continued supply.',
    ration_by_parish: 'The earlier parish rationing prevented a sudden collapse, but grievances remain among households receiving the smallest allotments.',
    escort_convoy: 'The last escort restored some movement; merchants now ask whether the protection can be sustained.',
    legal_arbitration: 'The earlier legal settlement improved confidence, but the corridor remains vulnerable to renewed pressure.',
    seize_tollworks: 'The previous seizure restored traffic at a political cost; local authorities now demand a lawful settlement.',
    hear_petition: 'The previous hearing raised expectations that the settlement will see practical relief.',
    provide_relief: 'The earlier relief reduced immediate hardship, but the council asks for a durable remedy.',
    impose_curfew: 'The previous curfew suppressed open disorder without removing the underlying grievance.',
    convene_compact: 'The earlier compact council strengthened lawful procedure; its credibility now depends on follow-through.',
    order_audit: 'The last inquiry exposed weaknesses in the record; the court expects the evidence to be acted upon.',
    recognize_local_order: 'The earlier recognition strengthened the local administration, while rival claimants continue to test it.',
    reinforce: 'The previous reinforcement improved readiness; commanders now request a sustainable rotation and supply plan.',
    repair_defences: 'The last works improved the position, but the garrison still needs dependable supplies and maintenance.',
    negotiate_exchange: 'The earlier exchange prevented immediate escalation; both sides now test the durability of the arrangement.',
    seek_armistice: 'The previous armistice approach reduced immediate pressure, but its terms remain politically fragile.',
    sustain_campaign: 'The decision to continue the campaign has increased the burden on the realm and its commanders.',
    secure_seed: 'The earlier seed reserve protected the next planting cycle; this season requires a renewed assessment.',
    purchase_imports: 'The previous imports covered part of the shortfall, but their cost has narrowed the treasury margin.',
    endorse_course: 'Your previous endorsement increased the agent’s confidence and sharpened the ambition behind the decision.',
    demand_account: 'The agent was required to account for the previous decision and now returns with a further report.',
    public_rebuke: 'The public rebuke altered the relationship; the agent’s latest action must be judged on its merits.'
  };
  return known[choice] || '';
}

function buildDilemma({ key, day, title, category, art, summary, choices, cooldownDays, domain, locationId, participantNpcIds = [], triggerSnapshot = {} }) {
  const normalizedKey = String(key).replace(/[^a-z0-9_:-]/gi, '_');
  return {
    id: `evt_continuity_${normalizedKey}_d${day}`,
    title,
    category,
    art,
    minDay: day,
    summary,
    choices,
    continuityKey: key,
    continuityDomain: domain,
    continuityCooldownDays: cooldownDays,
    continuityLocationId: locationId || 'blackthorne_keep',
    participantNpcIds: [...new Set(participantNpcIds.filter(Boolean))],
    triggerSnapshot
  };
}

function getMostDistressedSettlement(lr) {
  return Object.values(lr?.settlementStates || {})
    .filter(s => s && Number.isFinite(Number(s.scarcityLevel)))
    .sort((a, b) =>
      ((Number(b.scarcityLevel) * 0.65) + (Number(b.unrest) * 0.35))
      - ((Number(a.scarcityLevel) * 0.65) + (Number(a.unrest) * 0.35))
      || String(a.id).localeCompare(String(b.id))
    )[0] || null;
}

function getMostDisruptedRoute(lr) {
  return (lr?.tradeRoutes || [])
    .filter(r => r && (r.status === 'disrupted' || r.status === 'blockaded' || r.status === 'strained' || Number(r.currentFlowRatio ?? 1) < 0.78))
    .sort((a, b) => {
      const score = r => (r.status === 'blockaded' ? 40 : r.status === 'disrupted' ? 28 : r.status === 'strained' ? 12 : 0)
        + Math.max(0, 1 - Number(r.currentFlowRatio ?? 1)) * 55
        + (r.criticalForDomain ? 8 : 0);
      return score(b) - score(a) || String(a.id).localeCompare(String(b.id));
    })[0] || null;
}

function getRecentAutonomousAction(lr, day) {
  const candidates = Object.values(lr?.npcAgents || {})
    .filter(agent => agent && SIGNIFICANT_NPC_ACTIONS.has(agent.lastActionType)
      && Number.isFinite(Number(agent.lastActionDay))
      && day - Number(agent.lastActionDay) >= 0
      && day - Number(agent.lastActionDay) <= MAX_RECENT_ACTION_AGE_DAYS
      && agent.lastAction)
    .sort((a, b) =>
      Number(b.lastActionDay) - Number(a.lastActionDay)
      || Number(b.actionHistory?.[b.actionHistory.length - 1]?.score || 0) - Number(a.actionHistory?.[a.actionHistory.length - 1]?.score || 0)
      || String(a.id).localeCompare(String(b.id))
    );
  return candidates[0] || null;
}

export function pickNextContinuityDilemma(state, day = (state?.meta?.totalDaysElapsed || 0) + 1) {
  const lr = state?.livingRealm;
  if (!state || !lr) return null;
  const memory = ensureDilemmaContinuityState(lr);
  const currentDay = Math.max(1, Math.floor(Number(day) || 1));
  const candidates = [];
  const add = (key, priority, build) => {
    const archetypeId = String(key || '').split(':', 1)[0];
    if (!key || !CONTINUITY_DILEMMA_ARCHETYPE_IDS.has(archetypeId)) return;
    if (currentDay < Number(memory.nextEligibleDayByKey[key] || 0)) return;
    if (typeof build === 'function') candidates.push({ key, priority, build });
  };

  // 1. Food security: only raised when the actual stores or settlement scarcity are strained.
  const grainStores = Number(state.economy?.grainStoresT || 0);
  const grainCapacity = Math.max(1, Number(state.economy?.grainCapacityT || 2600));
  const distressedSettlement = getMostDistressedSettlement(lr);
  const scarcity = Number(distressedSettlement?.scarcityLevel || 0);
  const foodBalance = Number(distressedSettlement?.foodBalanceT || 0);
  if ((grainStores <= Math.max(350, grainCapacity * 0.16) || scarcity >= 58 || foodBalance <= 90) && distressedSettlement) {
    const key = `grain_distress:${distressedSettlement.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const lastChoice = memory.lastChoiceByKey[key];
    const name = getSettlementName(distressedSettlement);
    const owner = distressedSettlement.ownerPolityId || 'garamov_domain';
    const relevantNpc = owner === 'garamov_domain' ? 'aliya_jamiyeva' : name.toLowerCase().includes('goldmere') ? 'elsbeth_goldmere' : 'veyra_sorn';
    const previous = branchContext(memory, key);
    const severity = Math.max(scarcity, foodBalance <= 90 ? 62 : 0, grainStores <= 350 ? 66 : 0);
    add(key, 74 + severity * 0.45, () => buildDilemma({
      key, day: currentDay, domain: 'economic_social', cooldownDays: 24 + Math.min(24, count * 3),
      title: count ? `The Continuing Granary Petition at ${name}` : `A Granary Petition from ${name}`,
      category: 'Economic & Social Stability', art: ART_ASSETS.locations.frostgate,
      locationId: distressedSettlement.id, participantNpcIds: [relevantNpc],
      summary: `${name} reports food balance of ${Math.round(foodBalance).toLocaleString()} tonnes and scarcity at ${Math.round(scarcity)}%. The Domain stores stand at ${Math.round(grainStores).toLocaleString()} of ${Math.round(grainCapacity).toLocaleString()} tonnes. ${previous}`,
      triggerSnapshot: { settlementId: distressedSettlement.id, ownerPolityId: owner, foodBalanceT: foodBalance, scarcityLevel: scarcity, grainStoresT: grainStores },
      choices: [
        { id: 'release_reserves', label: 'Release a Measured Share of Existing Reserves', effects: {
          grainStoresT: -Math.min(140, grainStores),
          treasurySM: cleanCost(state.economy?.treasurySM, 180),
          settlementDelta: { settlementId: distressedSettlement.id, deltas: { foodBalanceT: 85, scarcityLevel: -13, unrest: -5 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: 2, vassalLoyaltyAvg: 2 } },
          npcDelta: { id: relevantNpc, trust: 4, standing: 3 },
          mercy: 4,
          chronicle: `Released weighed reserves to ${name}, improving the settlement's immediate food balance.`
        }},
        { id: 'charter_convoys', label: 'Charter a New Convoy Under Audited Market Terms', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 620),
          pendingGrainImportsT: 110,
          settlementDelta: { settlementId: distressedSettlement.id, deltas: { foodBalanceT: 65, scarcityLevel: -9, unrest: -4 } },
          npcDelta: { id: relevantNpc, trust: 6, standing: 2 },
          legality: 4,
          chronicle: `Ordered an audited grain convoy for ${name}; the import enters the existing delivery pipeline.`
        }},
        { id: 'ration_by_parish', label: 'Order Temporary Parish Rations and Protect the Seed Grain', effects: {
          grainStoresT: -Math.min(75, grainStores),
          settlementDelta: { settlementId: distressedSettlement.id, deltas: { foodBalanceT: 48, scarcityLevel: -6, unrest: -2 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: 1, vassalLoyaltyAvg: 3 } },
          mercy: 6,
          chronicle: `Set parish ration books at ${name} while reserving grain for the next planting cycle.`
        }}
      ]
    }));
  }

  // 2. Trade: respond only to an actually strained, disrupted, or blockaded corridor.
  const disruptedRoute = getMostDisruptedRoute(lr);
  if (disruptedRoute) {
    const key = `trade_corridor:${disruptedRoute.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const previous = branchContext(memory, key);
    const flow = Number(disruptedRoute.currentFlowRatio ?? 1);
    const routeName = disruptedRoute.name || disruptedRoute.id;
    const primaryNode = disruptedRoute.nodes?.[1] || disruptedRoute.nodes?.[0] || 'blackfen';
    const owner = lr.settlementStates?.[primaryNode]?.ownerPolityId || 'valedorn';
    const partnerNpc = owner === 'garamov_domain' ? 'aliya_jamiyeva' : 'elsbeth_goldmere';
    const pressure = disruptedRoute.status === 'blockaded' ? 92 : disruptedRoute.status === 'disrupted' ? 78 : Math.round((1 - flow) * 100 + 45);
    add(key, 68 + pressure * 0.42 + (disruptedRoute.criticalForDomain ? 8 : 0), () => buildDilemma({
      key, day: currentDay, domain: 'economic_diplomatic', cooldownDays: 28 + Math.min(28, count * 4),
      title: count ? `A Renewed Challenge to the ${routeName}` : `The ${routeName} Cannot Carry Its Usual Traffic`,
      category: 'Trade & Diplomacy', art: ART_ASSETS.locations.goldmere,
      locationId: primaryNode, participantNpcIds: [partnerNpc],
      summary: `${routeName} is ${disruptedRoute.status} at ${Math.round(flow * 100)}% of normal flow. ${disruptedRoute.disruptionReason || 'Merchants report delays and rising risk.'} ${previous}`,
      triggerSnapshot: { routeId: disruptedRoute.id, status: disruptedRoute.status, currentFlowRatio: flow },
      choices: [
        { id: 'escort_convoy', label: 'Fund an Audited Escort and Reopen the Main Flow', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 540),
          tradeRouteDelta: { routeId: disruptedRoute.id, flowRatioDelta: 0.24 },
          npcDelta: { id: partnerNpc, trust: 5, standing: 3 },
          honour: 3,
          chronicle: `Funded a measured escort for ${routeName}; corridor throughput improved without changing its legal ownership.`
        }},
        { id: 'legal_arbitration', label: 'Submit the Toll Dispute to Compact Arbitration', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 180),
          tradeRouteDelta: { routeId: disruptedRoute.id, flowRatioDelta: 0.15 },
          polityDelta: { polityId: owner, deltas: { legitimacy: 2, conspiracyPressure: -2 } },
          npcDelta: { id: partnerNpc, trust: 7, standing: 5 },
          legality: 6,
          chronicle: `Placed the ${routeName} toll dispute under Compact arbitration and restored part of its throughput.`
        }},
        { id: 'seize_tollworks', label: 'Clear the Obstruction by Sovereign Writ', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 80),
          tradeRouteDelta: { routeId: disruptedRoute.id, flowRatioDelta: 0.1 },
          settlementDelta: { settlementId: primaryNode, deltas: { unrest: 4, tradeIntegrity: 4 } },
          dread: 4,
          legality: -2,
          chronicle: `Cleared the immediate obstruction on ${routeName} by sovereign writ, accepting the political cost of coercion.`
        }}
      ]
    }));
  }

  // 3. Local unrest: petitions emerge from measured unrest, not from a random incident roll.
  const unrestSettlement = Object.values(lr.settlementStates || {})
    .filter(s => s && Number(s.unrest || 0) >= 58)
    .sort((a, b) => Number(b.unrest) - Number(a.unrest) || String(a.id).localeCompare(String(b.id)))[0];
  if (unrestSettlement) {
    const key = `regional_unrest:${unrestSettlement.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const name = getSettlementName(unrestSettlement);
    const owner = unrestSettlement.ownerPolityId || 'valedorn';
    const previous = branchContext(memory, key);
    const localNpc = owner === 'garamov_domain' ? 'aliya_jamiyeva' : owner === 'valedorn' ? 'veyra_sorn' : null;
    add(key, 62 + Number(unrestSettlement.unrest) * 0.5, () => buildDilemma({
      key, day: currentDay, domain: 'social_political', cooldownDays: 24 + Math.min(24, count * 3),
      title: count ? `The ${name} Council Returns` : `Petition from the ${name} Council`,
      category: 'Social Order & Governance', art: ART_ASSETS.factions.householdKeep,
      locationId: unrestSettlement.id, participantNpcIds: [localNpc],
      summary: `${name} records unrest at ${Math.round(unrestSettlement.unrest)}%. The council's petition cites local grievance and demands a response from ${owner.replace(/_/g, ' ')} authorities. ${previous}`,
      triggerSnapshot: { settlementId: unrestSettlement.id, ownerPolityId: owner, unrest: Number(unrestSettlement.unrest), scarcityLevel: Number(unrestSettlement.scarcityLevel || 0) },
      choices: [
        { id: 'hear_petition', label: 'Hear the Petition in Open Court and Record Its Terms', effects: {
          settlementDelta: { settlementId: unrestSettlement.id, deltas: { unrest: -11 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: 4, vassalLoyaltyAvg: 3 } },
          npcDelta: localNpc ? { id: localNpc, trust: 4, standing: 5 } : undefined,
          legality: 5,
          mercy: 3,
          chronicle: `Heard the ${name} petition in open court and entered the settlement terms into the campaign record.`
        }},
        { id: 'provide_relief', label: 'Fund Targeted Relief Through Named Parish Wardens', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 460),
          settlementDelta: { settlementId: unrestSettlement.id, deltas: { foodBalanceT: 35, scarcityLevel: -5, unrest: -9 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: 2, vassalLoyaltyAvg: 2 } },
          mercy: 6,
          chronicle: `Authorized targeted relief for ${name}, with distribution assigned to parish wardens rather than an unverified intermediary.`
        }},
        { id: 'impose_curfew', label: 'Impose a Time-Limited Curfew and Inspect the Watch', effects: {
          settlementDelta: { settlementId: unrestSettlement.id, deltas: { unrest: -4, garrisonReadiness: 5 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: -3, vassalLoyaltyAvg: -4 } },
          dread: 5,
          mercy: -5,
          chronicle: `Imposed a time-limited curfew at ${name}; visible disorder declined, but resentment toward the authorities increased.`
        }}
      ]
    }));
  }

  // 4. Political instability: require severe legitimacy, conspiracy, or succession signals.
  const unstablePolity = Object.values(lr.polityPolitics || {})
    .filter(p => p && (Number(p.legitimacy ?? 100) <= 40 || Number(p.conspiracyPressure || 0) >= 62 || p.successionRisk === 'critical'))
    .sort((a, b) => {
      const score = p => (100 - Number(p.legitimacy ?? 100)) * 0.7 + Number(p.conspiracyPressure || 0) * 0.55 + (p.successionRisk === 'critical' ? 24 : 0);
      return score(b) - score(a) || String(a.polityId).localeCompare(String(b.polityId));
    })[0];
  if (unstablePolity) {
    const key = `legitimacy_council:${unstablePolity.polityId}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const polityName = unstablePolity.name || unstablePolity.polityId;
    const ruler = Object.values(lr.npcAgents || {}).find(a => a.polityId === unstablePolity.polityId);
    const rulerId = ruler?.id || null;
    const previous = branchContext(memory, key);
    add(key, 58 + (100 - Number(unstablePolity.legitimacy ?? 100)) * 0.6 + Number(unstablePolity.conspiracyPressure || 0) * 0.35, () => buildDilemma({
      key, day: currentDay, domain: 'political', cooldownDays: 32 + Math.min(32, count * 4),
      title: count ? `A Further Test of ${polityName}'s Authority` : `The Authority of ${polityName} Is Contested`,
      category: 'Continental Politics', art: ART_ASSETS.factions.sevenElectors,
      locationId: ruler?.locationId || 'valedorn_city', participantNpcIds: [rulerId],
      summary: `${polityName} reports legitimacy at ${Math.round(unstablePolity.legitimacy)} and conspiracy pressure at ${Math.round(unstablePolity.conspiracyPressure)}. The succession register is ${unstablePolity.successionRisk || 'unclassified'}. ${previous}`,
      triggerSnapshot: { polityId: unstablePolity.polityId, legitimacy: unstablePolity.legitimacy, conspiracyPressure: unstablePolity.conspiracyPressure, successionRisk: unstablePolity.successionRisk },
      choices: [
        { id: 'convene_compact', label: 'Convene a Lawful Council with Recorded Witnesses', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 260),
          polityDelta: { polityId: unstablePolity.polityId, deltas: { legitimacy: 6, conspiracyPressure: -4, vassalLoyaltyAvg: 3 } },
          npcDelta: rulerId ? { id: rulerId, trust: 4, standing: 5 } : undefined,
          legality: 6,
          chronicle: `Called a witnessed Compact council to restore lawful procedure in ${polityName}.`
        }},
        { id: 'order_audit', label: 'Commission a Sealed Audit of the Succession and Treasury Records', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 380),
          polityDelta: { polityId: unstablePolity.polityId, deltas: { conspiracyPressure: -8, treasurySolvency: 2 } },
          spyBoost: { targetId: unstablePolity.polityId === 'valedorn' ? 'valedorn_city' : unstablePolity.polityId, amount: 5 },
          legality: 4,
          chronicle: `Commissioned a sealed audit of ${polityName}'s succession and treasury records; allegations remain unproven until corroborated.`
        }},
        { id: 'recognize_local_order', label: 'Recognize the Existing Administration Pending Review', effects: {
          polityDelta: { polityId: unstablePolity.polityId, deltas: { legitimacy: 3, conspiracyPressure: 2 } },
          npcDelta: rulerId ? { id: rulerId, trust: 6, standing: 2 } : undefined,
          honour: 2,
          chronicle: `Recognized ${polityName}'s existing administration provisionally, without treating unresolved allegations as established fact.`
        }}
      ]
    }));
  }

  // 5. Military readiness: a real siege or a materially weak garrison justifies a decision.
  const activeSieges = state.logistics?.activeSieges && typeof state.logistics.activeSieges === 'object'
    ? Object.keys(state.logistics.activeSieges)
    : [];
  const besiegedId = activeSieges.find(id => lr.settlementStates?.[id]) || null;
  const weakGarrison = Object.values(lr.settlementStates || {})
    .filter(s => s && Number(s.garrisonReadiness ?? 100) <= 48)
    .sort((a, b) => Number(a.garrisonReadiness) - Number(b.garrisonReadiness) || String(a.id).localeCompare(String(b.id)))[0] || null;
  const militarySettlement = (besiegedId && lr.settlementStates[besiegedId]) || weakGarrison;
  if (militarySettlement) {
    const key = `frontier_readiness:${militarySettlement.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const name = getSettlementName(militarySettlement);
    const readiness = Number(militarySettlement.garrisonReadiness || 0);
    const owner = militarySettlement.ownerPolityId || 'garamov_domain';
    const previous = branchContext(memory, key);
    const commander = owner === 'garamov_domain' ? 'cedric_ravenshield' : null;
    add(key, (besiegedId ? 92 : 70) + (100 - readiness) * 0.38, () => buildDilemma({
      key, day: currentDay, domain: 'military', cooldownDays: 24 + Math.min(30, count * 4),
      title: count ? `The ${name} Garrison Requires a Further Order` : `A Readiness Report from ${name}`,
      category: 'Military & Frontier Security', art: ART_ASSETS.factions.blackBanner,
      locationId: militarySettlement.id, participantNpcIds: [commander],
      summary: `${name} reports garrison readiness at ${Math.round(readiness)}%.${besiegedId ? ' An active siege is recorded at this settlement.' : ''} ${previous}`,
      triggerSnapshot: { settlementId: militarySettlement.id, garrisonReadiness: readiness, underSiege: Boolean(besiegedId) },
      choices: [
        { id: 'reinforce', label: 'Dispatch Supplies and a Measured Relief Detachment', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 520),
          settlementDelta: { settlementId: militarySettlement.id, deltas: { garrisonReadiness: 18, foodBalanceT: 28 } },
          bannerMorale: 3,
          npcDelta: commander ? { id: commander, trust: 5, standing: 4 } : undefined,
          chronicle: `Dispatched measured supplies and relief to the ${name} garrison; readiness and food stocks improved.`
        }},
        { id: 'repair_defences', label: 'Prioritize Repairs, Watch Rotations, and Secure the Stores', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 340),
          settlementDelta: { settlementId: militarySettlement.id, deltas: { garrisonReadiness: 13, tradeIntegrity: 3 } },
          legality: 3,
          chronicle: `Prioritized defensive works and watch rotations at ${name} rather than risking an unplanned field engagement.`
        }},
        { id: 'negotiate_exchange', label: 'Seek a Local Truce for Wounded and Civilian Passage', effects: {
          settlementDelta: { settlementId: militarySettlement.id, deltas: { garrisonReadiness: 5, unrest: -3 } },
          polityDelta: { polityId: owner, deltas: { warExhaustion: -3, legitimacy: 1 } },
          honour: 5,
          mercy: 4,
          chronicle: `Sought a limited local truce at ${name} for wounded and civilian passage; no wider peace is presumed.`
        }}
      ]
    }));
  }

  // 6. War exhaustion: the player can pursue a real negotiation or accept continued strain.
  const exhaustedPolity = Object.values(lr.polityPolitics || {})
    .filter(p => p && Number(p.warExhaustion || 0) >= 58)
    .sort((a, b) => Number(b.warExhaustion) - Number(a.warExhaustion) || String(a.polityId).localeCompare(String(b.polityId)))[0];
  if (exhaustedPolity) {
    const key = `war_exhaustion:${exhaustedPolity.polityId}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const previous = branchContext(memory, key);
    const polityName = exhaustedPolity.name || exhaustedPolity.polityId;
    const interlocutor = Object.values(lr.npcAgents || {}).find(a => a.polityId === exhaustedPolity.polityId);
    add(key, 64 + Number(exhaustedPolity.warExhaustion) * 0.42, () => buildDilemma({
      key, day: currentDay, domain: 'military_diplomatic', cooldownDays: 36 + Math.min(36, count * 5),
      title: count ? `The Cost of War Returns to ${polityName}` : `War Weariness in ${polityName}`,
      category: 'Military & Diplomacy', art: ART_ASSETS.factions.sevenElectors,
      locationId: interlocutor?.locationId || 'valedorn_city', participantNpcIds: [interlocutor?.id],
      summary: `${polityName}'s war exhaustion has reached ${Math.round(exhaustedPolity.warExhaustion)}%. Commanders and civil authorities report mounting strain. ${previous}`,
      triggerSnapshot: { polityId: exhaustedPolity.polityId, warExhaustion: exhaustedPolity.warExhaustion },
      choices: [
        { id: 'seek_armistice', label: 'Offer a Limited Armistice with Verifiable Terms', effects: {
          polityDelta: { polityId: exhaustedPolity.polityId, deltas: { warExhaustion: -9, legitimacy: 2 } },
          npcDelta: interlocutor ? { id: interlocutor.id, trust: 5, standing: 3 } : undefined,
          legality: 4,
          honour: 3,
          chronicle: `Opened a limited armistice channel with ${polityName}; no treaty takes effect until its terms are accepted.`
        }},
        { id: 'sustain_campaign', label: 'Maintain Pressure and Protect the Supply Corridors', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 420),
          polityDelta: { polityId: exhaustedPolity.polityId, deltas: { warExhaustion: 3, treasurySolvency: -2 } },
          bannerMorale: 2,
          chronicle: `Maintained pressure against ${polityName}, accepting further material and political strain.`
        }},
        { id: 'humanitarian_exchange', label: 'Arrange a Prisoner and Civilian Exchange', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 180),
          polityDelta: { polityId: exhaustedPolity.polityId, deltas: { warExhaustion: -5, vassalLoyaltyAvg: 2 } },
          honour: 5,
          mercy: 5,
          chronicle: `Arranged a limited prisoner and civilian exchange with ${polityName} without claiming a general peace.`
        }}
      ]
    }));
  }

  // 7. Harvest: only an objectively weak yield creates this seasonal decision.
  const poorHarvest = Object.values(lr.settlementStates || {})
    .filter(s => s && Number(s.harvestYieldRatio ?? 1) <= 0.58)
    .sort((a, b) => Number(a.harvestYieldRatio) - Number(b.harvestYieldRatio) || String(a.id).localeCompare(String(b.id)))[0];
  if (poorHarvest) {
    const key = `harvest_failure:${poorHarvest.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const name = getSettlementName(poorHarvest);
    const previous = branchContext(memory, key);
    const owner = poorHarvest.ownerPolityId || 'garamov_domain';
    add(key, 60 + (1 - Number(poorHarvest.harvestYieldRatio)) * 80, () => buildDilemma({
      key, day: currentDay, domain: 'economic', cooldownDays: 30 + Math.min(30, count * 4),
      title: count ? `A Second Harvest Assessment for ${name}` : `Poor Harvest Report from ${name}`,
      category: 'Economy & Seasonal Reserves', art: ART_ASSETS.locations.goldmere,
      locationId: poorHarvest.id, participantNpcIds: [owner === 'garamov_domain' ? 'aliya_jamiyeva' : 'elsbeth_goldmere'],
      summary: `${name}'s recorded harvest yield is ${Math.round(Number(poorHarvest.harvestYieldRatio) * 100)}% of its reference yield. ${previous}`,
      triggerSnapshot: { settlementId: poorHarvest.id, harvestYieldRatio: Number(poorHarvest.harvestYieldRatio) },
      choices: [
        { id: 'secure_seed', label: 'Protect Seed Grain and Fund the Next Planting', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 320),
          settlementDelta: { settlementId: poorHarvest.id, deltas: { harvestYieldRatio: 0.08, foodBalanceT: 22, scarcityLevel: -3 } },
          mercy: 3,
          chronicle: `Protected seed stock and planting capacity at ${name} after the poor harvest.`
        }},
        { id: 'purchase_imports', label: 'Purchase Grain Through Existing Trade Contracts', effects: {
          treasurySM: cleanCost(state.economy?.treasurySM, 520),
          pendingGrainImportsT: 80,
          settlementDelta: { settlementId: poorHarvest.id, deltas: { foodBalanceT: 48, scarcityLevel: -5 } },
          npcDelta: { id: owner === 'garamov_domain' ? 'aliya_jamiyeva' : 'elsbeth_goldmere', trust: 4, standing: 3 },
          chronicle: `Purchased grain through existing trade contracts to cover part of ${name}'s documented harvest shortfall.`
        }},
        { id: 'price_relief', label: 'Temporarily Reduce Local Levies on Staple Grain', effects: {
          treasurySM: -Math.min(260, Math.max(0, Number(state.economy?.treasurySM || 0) * 0.05)),
          settlementDelta: { settlementId: poorHarvest.id, deltas: { commercialActivity: 5, scarcityLevel: -2, unrest: -3 } },
          polityDelta: { polityId: owner, deltas: { legitimacy: 2, treasurySolvency: -1 } },
          mercy: 4,
          chronicle: `Granted temporary staple-grain levy relief in ${name}, trading near-term receipts for household stability.`
        }}
      ]
    }));
  }

  // 8. Personal and court events are grounded in a recent independent NPC decision.
  const actingAgent = getRecentAutonomousAction(lr, currentDay);
  if (actingAgent) {
    const key = `autonomous_court_action:${actingAgent.id}`;
    const count = Number(memory.occurrenceCountsByKey[key] || 0);
    const actionType = actingAgent.lastActionType;
    const goalId = GOAL_FOR_ACTION[actionType] || actingAgent.goalStack?.[0]?.id || null;
    const goal = actingAgent.goalStack?.find(g => g.id === goalId);
    const goalLabel = goal?.label || goalId || 'the agent’s ranked ambitions';
    const actionDay = Number(actingAgent.lastActionDay);
    const actionText = String(actingAgent.lastAction).slice(0, 240);
    const previous = branchContext(memory, key);
    add(key, 54 + Math.min(18, Number(actingAgent.actionHistory?.at(-1)?.score || 0) * 0.12), () => buildDilemma({
      key, day: currentDay, domain: 'personal_political', cooldownDays: 18 + Math.min(24, count * 3),
      title: count ? `${getNpcName(actingAgent.id)} Returns to Court After an Independent Decision` : `${getNpcName(actingAgent.id)}'s Independent Decision Reaches the Court`,
      category: 'Character & Court Agency', art: ART_ASSETS.factions.householdKeep,
      locationId: actingAgent.locationId || 'blackthorne_keep', participantNpcIds: [actingAgent.id],
      summary: `${getNpcName(actingAgent.id)} acted independently on Campaign Day ${actionDay}: ${actionText}. The decision reflects the agent's established traits and current priority in ${goalLabel}. ${previous}`,
      triggerSnapshot: { npcId: actingAgent.id, actionType, actionDay, goalId, goalWeight: Number(goal?.weight || 0) },
      choices: [
        { id: 'endorse_course', label: 'Endorse the Agent’s Conduct and Confirm Its Limits', effects: {
          npcDelta: { id: actingAgent.id, trust: 5, standing: 3 },
          npcGoalDelta: { npcId: actingAgent.id, goalId, weightDelta: 3, reason: 'Sovereign endorsement' },
          legality: 2,
          chronicle: `Eldar endorsed ${getNpcName(actingAgent.id)}'s independent action while confirming the lawful limits of the mandate.`
        }},
        { id: 'demand_account', label: 'Demand a Formal Account Before Confirming the Policy', effects: {
          npcDelta: { id: actingAgent.id, trust: 1, standing: 5 },
          npcGoalDelta: { npcId: actingAgent.id, goalId, weightDelta: -2, reason: 'Formal accountability' },
          legality: 5,
          chronicle: `Required ${getNpcName(actingAgent.id)} to account for the decision before extending further authority.`
        }},
        { id: 'public_rebuke', label: 'Publicly Rebuke the Agent and Restrict the Relevant Ambition', effects: {
          npcDelta: { id: actingAgent.id, trust: -6, standing: -2 },
          npcGoalDelta: { npcId: actingAgent.id, goalId, weightDelta: -8, reason: 'Public sovereign rebuke' },
          dread: 2,
          mercy: -2,
          chronicle: `Publicly rebuked ${getNpcName(actingAgent.id)} and reduced the priority assigned to the ambition behind the action.`
        }}
      ]
    }));
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.priority - a.priority || a.key.localeCompare(b.key));
  return candidates[0].build();
}

/**
 * Record a resolved recurring dilemma without growing the one-time resolvedEventIds array.
 */
export function recordContinuityDilemmaResolution(state, activeDilemma, choice) {
  if (!state?.livingRealm || !activeDilemma?.continuityKey || !choice?.id) return null;
  const memory = ensureDilemmaContinuityState(state.livingRealm);
  const key = activeDilemma.continuityKey;
  const day = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0) + 1));
  const count = Number(memory.occurrenceCountsByKey[key] || 0) + 1;
  const cooldown = Math.max(1, Math.floor(Number(activeDilemma.continuityCooldownDays) || 24));
  const triggerSnapshot = activeDilemma.triggerSnapshot && typeof activeDilemma.triggerSnapshot === 'object'
    ? Object.fromEntries(Object.entries(activeDilemma.triggerSnapshot)
      .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
      .slice(0, 12))
    : {};
  const record = {
    id: activeDilemma.id,
    key,
    day,
    choiceId: choice.id,
    choiceLabel: String(choice.label || choice.id).slice(0, 160),
    title: String(activeDilemma.title || key).slice(0, 180),
    summary: String(activeDilemma.summary || '').slice(0, 320),
    domain: activeDilemma.continuityDomain || 'world',
    locationId: activeDilemma.continuityLocationId || null,
    participantNpcIds: Array.isArray(activeDilemma.participantNpcIds) ? [...activeDilemma.participantNpcIds] : [],
    triggerSnapshot
  };
  memory.totalResolved++;
  memory.occurrenceCountsByKey[key] = count;
  memory.nextEligibleDayByKey[key] = day + cooldown;
  memory.lastChoiceByKey[key] = choice.id;
  memory.lastOutcomeByKey[key] = {
    day,
    choiceId: choice.id,
    choiceLabel: record.choiceLabel,
    summary: String(choice.effects?.chronicle || '').slice(0, 240)
  };
  memory.recentInstances.unshift(record);
  if (memory.recentInstances.length > RECENT_INSTANCE_LIMIT) {
    memory.recentInstances.length = RECENT_INSTANCE_LIMIT;
  }
  return record;
}

/**
 * Clamp and apply only explicit fields supported by the continuity system. Kept exported so
 * automated tests can verify the whitelist independently of the UI.
 */
export function applyContinuityWorldEffects(state, effects = {}) {
  const lr = state?.livingRealm;
  if (!lr) return { settlementsChanged: 0, politiesChanged: 0, routesChanged: 0, goalsChanged: 0 };
  const result = { settlementsChanged: 0, politiesChanged: 0, routesChanged: 0, goalsChanged: 0 };

  const settlementEffect = effects.settlementDelta;
  const settlement = settlementEffect?.settlementId ? lr.settlementStates?.[settlementEffect.settlementId] : null;
  if (settlement && settlementEffect.deltas && typeof settlementEffect.deltas === 'object') {
    for (const [field, delta] of Object.entries(settlementEffect.deltas)) {
      const bounds = SETTLEMENT_DELTA_LIMITS[field];
      if (!bounds || !Number.isFinite(Number(delta)) || !Number.isFinite(Number(settlement[field]))) continue;
      settlement[field] = clamp(Number(settlement[field]) + Number(delta), bounds[0], bounds[1]);
      result.settlementsChanged++;
    }
  }

  const polityEffect = effects.polityDelta;
  const polity = polityEffect?.polityId ? lr.polityPolitics?.[polityEffect.polityId] : null;
  if (polity && polityEffect.deltas && typeof polityEffect.deltas === 'object') {
    for (const [field, delta] of Object.entries(polityEffect.deltas)) {
      const bounds = POLITY_DELTA_LIMITS[field];
      if (!bounds || !Number.isFinite(Number(delta)) || !Number.isFinite(Number(polity[field]))) continue;
      polity[field] = clamp(Number(polity[field]) + Number(delta), bounds[0], bounds[1]);
      result.politiesChanged++;
    }
  }

  const routeEffect = effects.tradeRouteDelta;
  const route = routeEffect?.routeId ? lr.tradeRoutes?.find(r => r.id === routeEffect.routeId) : null;
  if (route) {
    if (Number.isFinite(Number(routeEffect.flowRatioDelta))) {
      route.currentFlowRatio = clamp(Number(route.currentFlowRatio ?? 1) + Number(routeEffect.flowRatioDelta), 0, 1.25);
      if (route.currentFlowRatio >= 0.92) {
        route.status = 'open';
        route.disruptionReason = null;
        route.disruptedDays = 0;
      } else if (route.currentFlowRatio >= 0.65 && route.status !== 'blockaded') {
        route.status = 'strained';
      }
      result.routesChanged++;
    }
  }

  const goalEffect = effects.npcGoalDelta;
  const agent = goalEffect?.npcId ? lr.npcAgents?.[goalEffect.npcId] : null;
  if (agent && goalEffect.goalId && Number.isFinite(Number(goalEffect.weightDelta)) && Array.isArray(agent.goalStack)) {
    const targetGoal = agent.goalStack.find(g => g.id === goalEffect.goalId);
    if (targetGoal) {
      targetGoal.weight = clamp(Number(targetGoal.weight ?? 30) + Number(goalEffect.weightDelta), 0, 100);
      agent.goalStack.sort((a, b) => Number(b.weight ?? 0) - Number(a.weight ?? 0));
      agent.goalStack.forEach((g, index) => { g.priority = index + 1; });
      agent.lastGoalAdjustment = {
        day: Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0) + 1)),
        goalId: goalEffect.goalId,
        weight: targetGoal.weight,
        reason: String(goalEffect.reason || 'Campaign consequence').slice(0, 120)
      };
      result.goalsChanged++;
    }
  }
  return result;
}
