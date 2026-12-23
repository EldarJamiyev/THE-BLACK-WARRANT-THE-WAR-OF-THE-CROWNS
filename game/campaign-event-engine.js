/**
 * Living campaign event ecosystem.
 *
 * This module extends the existing Royal Court & Frontier Dilemma Engine with
 * evidence-driven recurring incidents and procedural, replayable dilemmas.
 * It deliberately stores bounded history and finite cooldown indexes: campaign
 * duration does not increase the cost of event selection or retained event data.
 */
import { formatChoiceEffectsPreview } from './events-deck.js';
import { formatCanonicalNumber } from './i18n.js';
import { getBlackfrostPhenomena } from './blackfrost-system.js';
import { HALVAR_GARAMOV_ID } from './halvar-garamov-canon.js';
import { MAELOR_LEGACY_EVENT_TEMPLATES } from './maelor-garamov-legacy.js';

export const CAMPAIGN_EVENT_HISTORY_LIMIT = 240;
export const CAMPAIGN_WORLD_EVENT_LIMIT = 240;

const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
const EVALUATION_CACHE = new WeakMap();
function memoized(state, key, compute) {
  if (!state || typeof state !== 'object') return compute();
  let cache = EVALUATION_CACHE.get(state);
  if (!cache) { cache = new Map(); EVALUATION_CACHE.set(state, cache); }
  if (cache.has(key)) return cache.get(key);
  const value = compute();
  cache.set(key, value);
  return value;
}
function clearEvaluationCache(state) {
  if (state && typeof state === 'object') EVALUATION_CACHE.delete(state);
}
const currentDay = state => Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
const entries = value => value && typeof value === 'object' ? Object.entries(value) : [];

function stableHash(value) {
  let hash = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function stableOrder(state, day, key) {
  return stableHash(String(state?.meta?.seed || 0) + ':' + day + ':' + key);
}

function ensureArray(owner, key) {
  if (!Array.isArray(owner[key])) owner[key] = [];
  return owner[key];
}

export function createInitialCampaignEventState() {
  return {
    version: 1,
    nextSerial: 1,
    lastIncidentDay: 0,
    lastDilemmaDay: 0,
    lastProjectTickDay: 0,
    locationProjects: [],
    cooldowns: {},
    history: [],
    totals: { incidents: 0, dilemmasTriggered: 0, dilemmasResolved: 0 }
  };
}

export function ensureCampaignEventState(state) {
  if (!state || typeof state !== 'object') return createInitialCampaignEventState();
  if (!state.eventEcosystem || typeof state.eventEcosystem !== 'object') {
    state.eventEcosystem = createInitialCampaignEventState();
  }
  const ecosystem = state.eventEcosystem;
  ecosystem.version = 1;
  ecosystem.nextSerial = Math.max(1, Math.floor(Number(ecosystem.nextSerial) || 1));
  ecosystem.lastIncidentDay = Math.max(0, Math.floor(Number(ecosystem.lastIncidentDay) || 0));
  ecosystem.lastDilemmaDay = Math.max(0, Math.floor(Number(ecosystem.lastDilemmaDay) || 0));
  ecosystem.lastProjectTickDay = Math.max(0, Math.floor(Number(ecosystem.lastProjectTickDay) || 0));
  ecosystem.locationProjects = Array.isArray(ecosystem.locationProjects) ? ecosystem.locationProjects.slice(0, 32) : [];
  ecosystem.cooldowns = ecosystem.cooldowns && typeof ecosystem.cooldowns === 'object' && !Array.isArray(ecosystem.cooldowns)
    ? ecosystem.cooldowns
    : {};
  ecosystem.history = Array.isArray(ecosystem.history)
    ? ecosystem.history.slice(0, CAMPAIGN_EVENT_HISTORY_LIMIT)
    : [];
  ecosystem.totals = {
    incidents: Math.max(0, Number(ecosystem.totals?.incidents) || 0),
    dilemmasTriggered: Math.max(0, Number(ecosystem.totals?.dilemmasTriggered) || 0),
    dilemmasResolved: Math.max(0, Number(ecosystem.totals?.dilemmasResolved) || 0)
  };
  return ecosystem;
}

function pushBounded(array, item, limit = CAMPAIGN_EVENT_HISTORY_LIMIT) {
  array.unshift(item);
  if (array.length > limit) array.length = limit;
}

function getSettlements(state) {
  return memoized(state, 'settlements', () => entries(state?.livingRealm?.settlementStates).map(([id, value]) => ({ id, ...(value || {}) })));
}

function worstSettlement(state, field, threshold) {
  return memoized(state, 'worst-settlement:' + field + ':' + threshold, () => getSettlements(state)
    .filter(settlement => Number(settlement[field] || 0) >= threshold)
    .sort((a, b) => Number(b[field] || 0) - Number(a[field] || 0))[0] || null);
}

function disruptedRoutes(state) {
  return memoized(state, 'disrupted-routes', () => (state?.livingRealm?.tradeRoutes || []).filter(route =>
    route && (route.status === 'blockaded' || route.status === 'disrupted' || Number(route.currentFlowRatio ?? 1) < 0.72)
  ));
}

function activeSieges(state) {
  return memoized(state, 'active-sieges', () => {
    const source = state?.logistics?.activeSieges;
    if (Array.isArray(source)) return source.filter(siege => siege && siege.status !== 'lifted' && siege.status !== 'resolved');
    return entries(source).map(([id, siege]) => ({ settlementId: id, ...(siege || {}) }))
      .filter(siege => siege && siege.status !== 'lifted' && siege.status !== 'resolved');
  });
}

function ambitiousAgent(state) {
  return memoized(state, 'ambitious-agent', () => Object.values(state?.livingRealm?.npcAgents || {})
    .filter(agent => agent && Number(agent.traitVector?.ambition ?? 0) >= 72)
    .map(agent => ({
      ...agent,
      ambition: Number(agent.traitVector?.ambition || 0),
      highestGoal: (agent.goalStack || []).slice().sort((a, b) => Number(b.weight || 0) - Number(a.weight || 0))[0] || null
    }))
    .sort((a, b) => b.ambition - a.ambition)[0] || null);
}

function recentAgentAction(state) {
  return memoized(state, 'recent-agent-action', () => {
    const day = currentDay(state);
    return Object.values(state?.livingRealm?.npcAgents || {})
      .filter(agent => agent && agent.lastActionType && day - Number(agent.lastActionDay || 0) <= 3 && day >= Number(agent.lastActionDay || 0))
      .sort((a, b) => Number(b.lastActionDay || 0) - Number(a.lastActionDay || 0))[0] || null;
  });
}

function weakestElector(state) {
  return memoized(state, 'weakest-elector', () => (state?.politics?.electors || [])
    .filter(elector => elector && elector.id)
    .slice()
    .sort((a, b) => Number(a.eldarSupport ?? 50) - Number(b.eldarSupport ?? 50))[0] || null);
}

function weakestPolity(state) {
  return memoized(state, 'weakest-polity', () => entries(state?.livingRealm?.polityPolitics)
    .map(([id, polity]) => ({ id, ...(polity || {}) }))
    .filter(polity => polity.id !== 'garamov_domain')
    .sort((a, b) => Number(b.warExhaustion || 0) - Number(a.warExhaustion || 0))[0] || null);
}

function npcName(agent) {
  return agent?.name || agent?.displayName || agent?.id || 'the petitioner';
}
function grainUnitPrice(state) {
  return Math.max(1, Number(state?.economy?.marketHistory?.goldmereGrainPrice || 18));
}

function choice(id, label, effects) {
  return {
    id,
    label,
    effects,
    preview: formatChoiceEffectsPreview(effects)
  };
}

function settlementEffect(settlement, deltas) {
  return settlement ? { settlementDelta: { id: settlement.id, ...deltas } } : {};
}

/**
 * The templates are procedural archetypes, not fake content-count entries.
 * Each one requires a live, inspectable campaign condition and composes its
 * copy, target, choices and effects from the current authoritative state.
 */
export const CAMPAIGN_EVENT_TEMPLATES = Object.freeze([
  {
    key: 'blackfrost_assessment', domain: 'military', priority: 132, cooldownDays: 24,
    inspect(state) {
      const blackfrost = state?.blackfrost;
      const severity = Number(blackfrost?.overallSeverity || 0);
      const day = Number(state?.meta?.totalDaysElapsed || 0);
      if (severity < 70 || day - Number(blackfrost?.lastCouncilDay || 0) < 12) return null;
      const sector = blackfrost?.sectors?.[blackfrost?.worstSectorId] || {};
      const closedRoads = Object.values(blackfrost?.roads || {}).filter(road => ['closed','seasonal_closed'].includes(road.status)).length;
      const phenomena = getBlackfrostPhenomena(blackfrost || {}).map(item => item.name);
      return { severity, sectorName:sector.name || blackfrost?.worstSectorId || 'the high frontier', closedRoads, reportingStations:Number(blackfrost?.watchNetwork?.reportingStations ?? 31), phenomena, agent:{ id:'harlan_wycliffe' } };
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const closedRoad = Object.entries(state?.blackfrost?.roads || {}).find(([id,road]) => id !== 'widows_notch_track' && ['closed','seasonal_closed','ice_restricted'].includes(road.status));
      const roadId = closedRoad?.[0] || 'rimegate_road';
      const roadName = closedRoad?.[1]?.name || 'Rimegate Road';
      const roadChoice = treasury >= 180
        ? choice('blackfrost_roadwrights', 'Dispatch roadwright crews to ' + roadName + ' (180 SM); work improves serviceability but cannot overrule unsafe weather.', {
            treasurySM:-180, honour:2, blackfrostAction:{ order:'dispatch_road_crews', roadId }
          })
        : choice('blackfrost_publish_road_register', 'Publish the measured road register and defer unfunded repairs; no silver is spent.', {
            legality:3, honour:1, blackfrostAction:{ order:'inspect_and_publish' }
          });
      const watchChoice = treasury >= 220
        ? choice('blackfrost_watch_relief', 'Send measured relief to the isolated watch network (220 SM).', {
            treasurySM:-220, mercy:3, honour:2, blackfrostAction:{ order:'relieve_watch_network' }
          })
        : choice('blackfrost_watch_review', 'Order a written station-by-station report and preserve the remaining stores.', {
            legality:3, blackfrostAction:{ order:'inspect_and_publish' }
          });
      const inspectionChoice = choice('blackfrost_safety_notice', 'Publish conservative passage restrictions and order a fresh inspection of all eight active roads.', {
        honour:2, legality:4, blackfrostAction:{ order:'inspect_and_publish' }
      });
      return {
        title:'The Blackfrost Assessment',
        category:'frontier_emergency',
        summary:'Harlan Wycliffe’s supply and road tables are set beside Aliya Jamiyeva’s civil-continuity brief and Serella Garamov’s evidentiary classification of the latest Rimewatch and frontier returns. The worst confirmed conditions are in ' + facts.sectorName + ' (' + facts.severity + '/100). ' + facts.closedRoads + ' active road(s) are closed or seasonally closed; ' + facts.reportingStations + ' of 31 watch stations have returned reports. ' + (facts.phenomena.length ? 'The observed conditions include ' + facts.phenomena.join(', ') + '. ' : '') + 'Missing reports are marked unknown, not false and not proof of an incursion; delayed reports remain dated evidence, not current observation.',
        choices:[roadChoice,watchChoice,inspectionChoice]
      };
    }
  },
  {
    key: 'granary_pressure', domain: 'economic', priority: 120, cooldownDays: 90,
    inspect(state) {
      const stores = Number(state?.economy?.grainStoresT || 0);
      const cap = Math.max(1, Number(state?.economy?.grainCapacityT || 1));
      const routes = disruptedRoutes(state);
      const settlement = worstSettlement(state, 'scarcityLevel', 22);
      if (!(stores / cap < 0.62 || (routes.length && stores / cap < 0.82) || settlement)) return null;
      return { bucket: 'grain_' + Math.floor(stores / 250) + '_routes_' + routes.length + (settlement ? '_' + settlement.id : ''), stores, cap, routes, settlement };
    },
    build(state, facts) {
      const route = facts.routes[0];
      const settlement = facts.settlement;
      const unitPrice = grainUnitPrice(state);
      const treasury = Number(state?.economy?.treasurySM || 0);
      const requiredTonnes = Math.min(120, Math.max(20, Math.round(Math.max(0, facts.cap - facts.stores) * 0.18)));
      const contractCost = requiredTonnes * unitPrice;
      const contractChoice = treasury >= contractCost
        ? choice('secure_import_contract', 'Pay ' + formatCanonicalNumber(contractCost) + ' SM for ' + requiredTonnes + ' tonnes of imported grain', {
            treasurySM: -contractCost, pendingGrainImportsT: requiredTonnes, honour: 3, npcDelta: { id: 'elsbeth_goldmere', trust: 5, standing: 3 },
            ...(route ? { routeDelta: { id: route.id, flowRatioDelta: 0.12 } } : {})
          })
        : choice('audit_import_contracts', 'Audit import claims and publish a ration schedule before committing unavailable silver', {
            legality: 5, honour: 2, ...settlementEffect(settlement, { unrest: -2 })
          });
      const reserveRelease = Math.min(90, Math.max(0, facts.stores));
      const reserveChoice = reserveRelease >= 10
        ? choice('open_domain_reserves', 'Release ' + Math.round(reserveRelease) + ' tonnes from the domain reserve to distressed parishes', { grainStoresT: -reserveRelease, mercy: 8, honour: 4, ...settlementEffect(settlement, { scarcityLevel: -10, unrest: -5 }) })
        : treasury >= 30 * unitPrice
          ? choice('commission_small_import', 'Purchase 30 tonnes of emergency relief grain for ' + formatCanonicalNumber(30 * unitPrice) + ' SM', { treasurySM: -(30 * unitPrice), pendingGrainImportsT: 30, mercy: 4, honour: 2, ...settlementEffect(settlement, { scarcityLevel: -5 }) })
          : choice('publish_emergency_ration_register', 'Publish an emergency ration register and protect the remaining household stores', { legality: 5, mercy: 1, ...settlementEffect(settlement, { unrest: -2 }) });
      return {
        title: 'A Deficit in the Winter Granary Ledgers',
        category: 'Economic & Social Stability',
        summary: 'The current stores stand at ' + formatCanonicalNumber(Math.round(facts.stores)) + ' t of ' + formatCanonicalNumber(Math.round(facts.cap)) + ' t capacity.' +
          (route ? ' ' + (route.name || route.id) + ' is ' + route.status + ' at ' + Math.round(Number(route.currentFlowRatio ?? 1) * 100) + '% flow.' : '') +
          (settlement ? ' ' + (settlement.name || settlement.id) + ' reports scarcity at ' + Math.round(settlement.scarcityLevel || 0) + '/100.' : ''),
        choices: [
          contractChoice,
          reserveChoice,
          choice('ration_by_charter', 'Enforce measured rationing under the winter charter', {
            legality: 5, dread: 2, mercy: -4,
            ...settlementEffect(settlement, { scarcityLevel: 4, unrest: 2 })
          })
        ]
      };
    }
  },
  {
    key: 'treasury_liquidity', domain: 'economic', priority: 105, cooldownDays: 120,
    inspect(state) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const polity = state?.livingRealm?.polityPolitics?.garamov_domain;
      if (!(treasury < 4200 || Number(polity?.treasurySolvency ?? 100) < 32)) return null;
      return { bucket: 'silver_' + Math.floor(treasury / 500), treasury, solvency: Number(polity?.treasurySolvency ?? 100) };
    },
    build(state, facts) {
      return {
        title: 'The Mint Cannot Meet Every Claim',
        category: 'Treasury & Administration',
        summary: 'The treasury holds ' + formatCanonicalNumber(Math.round(facts.treasury)) + ' SM; the recorded domain solvency index is ' + Math.round(facts.solvency) + '/100. The chancery has submitted three measures.',
        choices: [
          choice('temporary_customs_levy', 'Apply a temporary customs levy to external caravans', { treasurySM: 650, legality: 3, mercy: -3 }),
          choice('household_austerity', 'Reduce non-essential household expenditure', { treasurySM: 320, honour: 3, bannerMorale: -2 }),
          choice('goldmere_credit', 'Request a documented short-term credit from Elsbeth of Goldmere', { treasurySM: 900, npcDelta: { id: 'elsbeth_goldmere', trust: 4, standing: 2 }, legality: 2 })
        ]
      };
    }
  },
  {
    key: 'settlement_unrest', domain: 'social', priority: 115, cooldownDays: 75,
    inspect(state) {
      const settlement = worstSettlement(state, 'unrest', 34);
      if (!settlement) return null;
      return { bucket: settlement.id + '_unrest_' + Math.floor(Number(settlement.unrest || 0) / 10), settlement };
    },
    build(state, facts) {
      const settlement = facts.settlement;
      const cost = Math.min(500, Math.max(100, Math.round(Number(settlement.population || 1000) / 20)));
      return {
        title: 'Petitions Gather at ' + (settlement.name || settlement.id),
        category: 'Social Order & Local Governance',
        summary: 'Local unrest has reached ' + Math.round(settlement.unrest || 0) + '/100 at ' + (settlement.name || settlement.id) +
          '. Recorded scarcity is ' + Math.round(settlement.scarcityLevel || 0) + '/100. The local administration requests a sovereign ruling.',
        choices: [
          choice('fund_local_relief', 'Commit ' + cost + ' SM to targeted relief and public works', { treasurySM: -cost, mercy: 7, legality: 2, ...settlementEffect(settlement, { unrest: -12, scarcityLevel: -7 }) }),
          choice('hold_public_hearing', 'Hear the petition under the Great Survey Register', { legality: 7, honour: 3, ...settlementEffect(settlement, { unrest: -6 }) }),
          choice('impose_curfew', 'Authorize a temporary curfew and arrest warrants', { dread: 8, mercy: -7, legality: 2, ...settlementEffect(settlement, { unrest: 3, garrisonReadiness: 4 }) })
        ]
      };
    }
  },
  {
    key: 'frontier_siege', domain: 'military', priority: 118, cooldownDays: 45,
    inspect(state) {
      const siege = activeSieges(state)[0];
      if (!siege) return null;
      return { bucket: (siege.settlementId || siege.id || 'frontier') + '_wall_' + Math.floor(Number(siege.wallIntegrityPct ?? 100) / 20), siege };
    },
    build(state, facts) {
      const siege = facts.siege;
      const settlementId = siege.settlementId || siege.id;
      const playerPolityId = state?.meta?.playerPolityId || 'garamov_domain';
      const playerIsBesieger = (siege.attackerPolityId || playerPolityId) === playerPolityId && siege.polityId !== playerPolityId;
      if (playerIsBesieger) {
        return {
          title: 'Besieging Lines at ' + (siege.settlementName || settlementId || 'the Frontier'),
          category: 'Military & Frontier',
          summary: 'Your siege trenches around ' + (siege.settlementName || settlementId || 'an enemy fortress') +
            ' report enemy wall integrity at ' + Math.round(Number(siege.wallIntegrityPct ?? 100)) + '% and defender granaries at ' +
            Math.round(Number(siege.defenderGranaryDays ?? 0)) + ' days. Your sappers await orders.',
          choices: [
            choice('press_sapper_breach', 'Fund heavy sapper galleries to crack the curtain wall', { treasurySM: -320, bannerMorale: 4, siegeDelta: { settlementId, wallIntegrityPct: -12, defenderGranaryDays: -2 } }),
            choice('open_siege_parley', 'Summon the garrison commander to honourable surrender parley', { legality: 5, honour: 4, siegeDelta: { settlementId, parleyAttempts: 1, defenderMoralePct: -8 } }),
            choice('cut_relief_roads', 'Deploy outriders to seal enemy relief and foraging roads', { treasurySM: -140, skillPoints: 1, siegeDelta: { settlementId, defenderGranaryDays: -4 } })
          ]
        };
      }
      return {
        title: 'A Field Report from the ' + (siege.settlementName || settlementId || 'Frontier') + ' Siege Lines',
        category: 'Military & Frontier',
        summary: 'The active siege ledger records ' + (siege.settlementName || settlementId || 'an unnamed position') +
          ' under enemy investment: wall integrity ' + Math.round(Number(siege.wallIntegrityPct ?? 100)) + '% and defender reserves of ' +
          Math.round(Number(siege.defenderGranaryDays ?? 0)) + ' days. The garrison awaits instruction.',
        choices: [
          choice('reinforce_siege_defences', 'Fund immediate masonry repairs and reinforce the garrison', { treasurySM: -350, bannerMorale: 5, honour: 2, siegeDelta: { settlementId, wallIntegrityPct: 8, defenderGranaryDays: 2 } }),
          choice('open_siege_parley', 'Offer a formal parley under witnessed terms', { legality: 5, honour: 4, siegeDelta: { settlementId, parleyAttempts: 1 } }),
          choice('disrupt_besieger_supply', 'Commit scouts to disrupt the besieger supply train', { treasurySM: -120, dread: 4, skillPoints: 1, siegeDelta: { settlementId, attackerSupplyDays: -2 } })
        ]
      };
    }
  },
  {
    key: 'trade_route_disruption', domain: 'economic', priority: 110, cooldownDays: 60,
    inspect(state) {
      const route = disruptedRoutes(state)[0];
      if (!route) return null;
      return { bucket: route.id + '_' + route.status + '_' + Math.floor(Number(route.currentFlowRatio ?? 1) * 10), route };
    },
    build(state, facts) {
      const route = facts.route;
      return {
        title: 'Merchants Refuse the ' + (route.name || route.id) + ' Road',
        category: 'Trade & Infrastructure',
        summary: 'The living trade ledger records ' + (route.name || route.id) + ' as ' + route.status +
          ' with ' + Math.round(Number(route.currentFlowRatio ?? 1) * 100) + '% of normal flow. Caravans are not reaching their recorded destinations at the expected rate.',
        choices: [
          choice('escort_trade_corridor', 'Pay for a protected convoy and reopen movement', { treasurySM: -240, honour: 4, routeDelta: { id: route.id, flowRatioDelta: 0.24 } }),
          choice('charter_alternate_route', 'Charter an alternate corridor at additional cost', { treasurySM: -380, legality: 4, routeDelta: { id: route.id, flowRatioDelta: 0.14 } }),
          choice('suspend_foreign_traffic', 'Suspend foreign traffic until the road is secured', { legality: 5, mercy: -2, routeDelta: { id: route.id, flowRatioDelta: -0.04 } })
        ]
      };
    }
  },
  {
    key: 'elector_alignment', domain: 'political', priority: 82, cooldownDays: 150,
    inspect(state) {
      const elector = weakestElector(state);
      if (!elector || Number(elector.eldarSupport ?? 50) > 38) return null;
      return { bucket: elector.id + '_support_' + Math.floor(Number(elector.eldarSupport ?? 50) / 10), elector };
    },
    build(state, facts) {
      const elector = facts.elector;
      const support = Math.round(Number(elector.eldarSupport ?? 50));
      return {
        title: 'An Elector’s Confidence Has Fallen',
        category: 'High Throne & Elector Diplomacy',
        summary: (elector.name || elector.id) + ' records only ' + support + '/100 support for Eldar. The court can pursue a lawful concession, personal audience or public pressure.',
        choices: [
          choice('lawful_elector_concession', 'Offer a written concession under the Continental Compact', { treasurySM: -300, legality: 5, boostElectorId: elector.id, npcDelta: elector.characterId ? { id: elector.characterId, trust: 5, standing: 4 } : undefined }),
          choice('private_elector_audience', 'Request a private audience and answer the elector’s stated objections', { honour: 4, mercy: 2, boostElectorId: elector.id, npcDelta: elector.characterId ? { id: elector.characterId, trust: 7, standing: 2 } : undefined }),
          choice('publish_sovereign_muster', 'Publish the Black Banner readiness register as a warning', { dread: 6, bannerMorale: 4, npcDelta: elector.characterId ? { id: elector.characterId, trust: -5, deterrence: 6 } : undefined })
        ]
      };
    }
  },
  {
    key: 'npc_ambition_petition', domain: 'personal', priority: 72, cooldownDays: 100,
    inspect(state) {
      const agent = ambitiousAgent(state);
      if (!agent || !agent.highestGoal || Number(agent.lastActionDay || 0) > currentDay(state)) return null;
      return { bucket: agent.id + '_' + agent.highestGoal.id, agent };
    },
    build(state, facts) {
      const agent = facts.agent;
      const name = npcName(agent);
      const goal = String(agent.highestGoal?.id || 'private ambition').replace(/_/g, ' ');
      return {
        title: name + ' Seeks a Greater Place at Court',
        category: 'Character Ambition & Court Politics',
        summary: name + ' has an ambition score of ' + agent.ambition + '/100 and a recorded priority of ' + goal +
          '. Their current rank, relationships and campaign position make this petition consequential.',
        choices: [
          choice('grant_measured_office', 'Grant a measured office with explicit limits', { honour: 2, legality: 3, npcDelta: { id: agent.id, trust: 7, standing: 5 } }),
          choice('demand_service_first', 'Require a demonstrated service before advancement', { legality: 5, npcDelta: { id: agent.id, trust: -2, standing: 4, deterrence: 2 } }),
          choice('deny_court_access', 'Deny the petition and restrict access to the sovereign chamber', { dread: 5, npcDelta: { id: agent.id, trust: -8, standing: -3, deterrence: 4 } })
        ]
      };
    }
  },
  {
    key: 'npc_action_consequence', domain: 'personal', priority: 68, cooldownDays: 55,
    inspect(state) {
      const agent = recentAgentAction(state);
      if (!agent) return null;
      return { bucket: agent.id + '_' + agent.lastActionType + '_' + Number(agent.lastActionDay || 0), agent };
    },
    build(state, facts) {
      const agent = facts.agent;
      const name = npcName(agent);
      const action = String(agent.lastActionType).replace(/_/g, ' ').toLowerCase();
      return {
        title: name + ' Acts Without Waiting for the High Court',
        category: 'Autonomous Character Decisions',
        summary: 'The autonomous realm record shows ' + name + ' completed ' + action + ' on campaign day ' + Number(agent.lastActionDay || 0) +
          '. Their action history and current relationships are now part of the court’s decision.',
        choices: [
          choice('ratify_npc_action', 'Ratify the action and recognize the initiative', { honour: 3, npcDelta: { id: agent.id, trust: 6, standing: 5 } }),
          choice('review_npc_action', 'Order a formal review before granting recognition', { legality: 5, npcDelta: { id: agent.id, trust: 1, standing: 2 } }),
          choice('reprimand_npc_action', 'Reprimand the character for acting beyond their remit', { dread: 3, legality: 2, npcDelta: { id: agent.id, trust: -7, standing: -4 } })
        ]
      };
    }
  },
  {
    key: 'banner_morale', domain: 'military', priority: 88, cooldownDays: 80,
    inspect(state) {
      const morale = Number(state?.logistics?.blackBanner?.morale ?? 100);
      if (morale >= 48) return null;
      return { bucket: 'morale_' + Math.floor(morale / 10), morale };
    },
    build(state, facts) {
      return {
        title: 'The Black Banner’s Muster Is Uneasy',
        category: 'Military & Household',
        summary: 'The Black Banner morale ledger stands at ' + Math.round(facts.morale) + '/100. Quartermasters report that the companies require a decision before the next muster.',
        choices: [
          choice('pay_rations_and_arrears', 'Pay arrears and issue the recorded winter ration allowance', { treasurySM: -420, bannerMorale: 10, honour: 3 }),
          choice('hold_oath_muster', 'Hold an oath muster under the sovereign standard', { bannerMorale: 5, honour: 5, legality: 2 }),
          choice('tighten_discipline', 'Enforce stricter discipline and additional watches', { bannerMorale: -2, dread: 5, legality: 4 })
        ]
      };
    }
  },
  {
    key: 'polity_war_exhaustion', domain: 'political', priority: 78, cooldownDays: 110,
    inspect(state) {
      const polity = weakestPolity(state);
      if (!polity || Number(polity.warExhaustion || 0) < 55) return null;
      return { bucket: polity.id + '_war_' + Math.floor(Number(polity.warExhaustion || 0) / 10), polity };
    },
    build(state, facts) {
      const polity = facts.polity;
      return {
        title: 'War Weariness Reaches ' + (polity.name || polity.id),
        category: 'International Politics & War',
        summary: (polity.name || polity.id) + ' has a recorded war-exhaustion index of ' + Math.round(polity.warExhaustion || 0) +
          '/100 and legitimacy of ' + Math.round(polity.legitimacy ?? 50) + '/100. Its weakness changes the regional balance.',
        choices: [
          choice('offer_neutral_mediation', 'Offer neutral mediation through the Compact', { honour: 5, legality: 4, npcDelta: polity.rulerId ? { id: polity.rulerId, trust: 5, standing: 3 } : undefined }),
          choice('secure_border_readiness', 'Increase frontier readiness while the rival realm is strained', { treasurySM: -180, bannerMorale: 4, dread: 2 }),
          choice('negotiate_trade_access', 'Offer a trade concession in exchange for a non-aggression undertaking', { treasurySM: -240, mercy: 2, npcDelta: polity.rulerId ? { id: polity.rulerId, trust: 4, standing: 4 } : undefined })
        ]
      };
    }
  },
  {
    key: 'religious_legitimacy', domain: 'political', priority: 66, cooldownDays: 160,
    inspect(state) {
      const polity = state?.livingRealm?.polityPolitics?.lumenhold;
      if (!polity || Number(polity.legitimacy ?? 100) >= 48) return null;
      return { bucket: 'lumenhold_legitimacy_' + Math.floor(Number(polity.legitimacy || 0) / 10), legitimacy: Number(polity.legitimacy || 0) };
    },
    build(state, facts) {
      return {
        title: 'The First Light Questions the Crowns',
        category: 'Ecclesiastical Politics',
        summary: 'Lumenhold’s recorded legitimacy has fallen to ' + Math.round(facts.legitimacy) + '/100. The Church’s political standing may influence the next recognition dispute.',
        choices: [
          choice('fund_lumenhold_relief', 'Fund relief and repairs under ecclesiastical witnesses', { treasurySM: -260, mercy: 5, honour: 3, npcDelta: { id: 'aurelian_ix', trust: 5, standing: 3 } }),
          choice('affirm_compact_law', 'Require the Church to recognize the Continental Compact', { legality: 7, honour: 2, npcDelta: { id: 'aurelian_ix', trust: -3, standing: 4 } }),
          choice('seek_private_concord', 'Seek a private concord with Pontiff-King Aurelian IX', { mercy: 3, honour: 4, npcDelta: { id: 'aurelian_ix', trust: 7, standing: 4 } })
        ]
      };
    }
  },
  {
    key: 'dynastic_relationship', domain: 'personal', priority: 74, cooldownDays: 130,
    inspect(state) {
      const candidates = entries(state?.npcMemories)
        .map(([id, memory]) => ({ id, ...(memory || {}) }))
        .filter(memory => memory.id !== 'eldar_garamov' && Number(memory.trust ?? 50) <= 28 && Number(memory.interactions ?? 0) > 0)
        .sort((a, b) => Number(a.trust ?? 50) - Number(b.trust ?? 50));
      const memory = candidates[0];
      if (!memory) return null;
      return { bucket: memory.id + '_trust_' + Math.floor(Number(memory.trust || 0) / 10), memory };
    },
    build(state, facts) {
      const memory = facts.memory;
      const name = String(memory.id).replace(/_/g, ' ');
      return {
        title: 'A Strained Bond Demands a Sovereign Answer',
        category: 'Dynasty & Personal Relationships',
        summary: name + ' has a recorded trust level of ' + Math.round(memory.trust || 0) + '/100 after ' +
          Math.round(memory.interactions || 0) + ' interactions. Earlier decisions have not been forgotten.',
        choices: [
          choice('offer_personal_reconciliation', 'Offer a private reconciliation backed by a concrete promise', { honour: 4, mercy: 4, npcDelta: { id: memory.id, trust: 10, standing: 2 } }),
          choice('seek_witnessed_mediation', 'Invite a trusted household witness to mediate', { legality: 4, npcDelta: { id: memory.id, trust: 5, standing: 3 } }),
          choice('accept_the_rift', 'Accept the estrangement and protect the sovereign household', { dread: 3, npcDelta: { id: memory.id, trust: -2, deterrence: 5 } })
        ]
      };
    }
  },
  {
    key: 'harvest_surplus', domain: 'economic', priority: 40, cooldownDays: 180,
    inspect(state) {
      const stores = Number(state?.economy?.grainStoresT || 0);
      const cap = Math.max(1, Number(state?.economy?.grainCapacityT || 1));
      const price = Number(state?.economy?.marketHistory?.goldmereGrainPrice || 0);
      if (!(stores / cap >= 0.9 && Number(state?.economy?.treasurySM || 0) >= 12000)) return null;
      return { bucket: 'surplus_' + Math.floor(stores / cap * 10) + '_price_' + Math.floor(price / 5), stores, cap, price };
    },
    build(state, facts) {
      return {
        title: 'The Granaries Hold a Marketable Surplus',
        category: 'Trade & Stewardship',
        summary: 'Recorded grain reserves are ' + formatCanonicalNumber(Math.round(facts.stores)) + ' t of ' + formatCanonicalNumber(Math.round(facts.cap)) +
          ' t capacity; the Goldmere benchmark is ' + Math.round(facts.price) + ' SM/t. The surplus can be held, traded or used for relief.',
        choices: [
          choice('charter_surplus_export', 'Charter a measured export to Goldmere', { treasurySM: 520, honour: 3, npcDelta: { id: 'elsbeth_goldmere', trust: 4, standing: 3 } }),
          choice('retain_strategic_reserve', 'Retain the surplus for the next winter', { legality: 3, honour: 2, bannerMorale: 2 }),
          choice('relieve_neighbouring_parishes', 'Release 100 tonnes to distressed neighbouring parishes', { grainStoresT: -100, mercy: 7, honour: 3 })
        ]
      };
    }
  },
  {
    key: 'secure_trade_opportunity', domain: 'economic', priority: 35, cooldownDays: 210,
    inspect(state) {
      const routes = state?.livingRealm?.tradeRoutes || [];
      const route = routes.find(r => r && r.status === 'open' && Number(r.currentFlowRatio ?? 1) >= 0.95);
      const treasury = Number(state?.economy?.treasurySM || 0);
      if (!route || treasury < 18000) return null;
      return { bucket: route.id + '_flow_' + Math.floor(Number(route.currentFlowRatio ?? 1) * 10), route };
    },
    build(state, facts) {
      const route = facts.route;
      return {
        title: 'A Reliable Corridor Invites a Long Charter',
        category: 'Trade & Infrastructure',
        summary: (route.name || route.id) + ' is open at ' + Math.round(Number(route.currentFlowRatio ?? 1) * 100) +
          '% flow. The treasury can finance a durable commercial agreement without compromising current reserves.',
        choices: [
          choice('sign_long_trade_charter', 'Sign a long-term merchant charter', { treasurySM: -700, legality: 6, honour: 3, routeDelta: { id: route.id, flowRatioDelta: 0.03 } }),
          choice('reserve_corridor_for_grain', 'Reserve priority passage for food and essential cargo', { legality: 5, mercy: 3, routeDelta: { id: route.id, flowRatioDelta: 0.05 } }),
          choice('collect_charter_fees', 'Collect a lawful charter fee from foreign merchants', { treasurySM: 420, legality: 2, mercy: -1 })
        ]
      };
    }
  },
  {
    key: 'frontier_settlement_scarcity', domain: 'social', priority: 92, cooldownDays: 90,
    inspect(state) {
      const settlement = worstSettlement(state, 'scarcityLevel', 38);
      if (!settlement) return null;
      return { bucket: settlement.id + '_scarcity_' + Math.floor(Number(settlement.scarcityLevel || 0) / 10), settlement };
    },
    build(state, facts) {
      const settlement = facts.settlement;
      const available = Math.min(60, Math.max(0, Number(state?.economy?.grainStoresT || 0)));
      const unitPrice = grainUnitPrice(state);
      const treasury = Number(state?.economy?.treasurySM || 0);
      const reliefChoice = available >= 10
        ? choice('dispatch_food_relief', 'Dispatch ' + Math.round(available) + ' tonnes from available stores', { grainStoresT: -available, mercy: 6, honour: 2, ...settlementEffect(settlement, { scarcityLevel: -12, unrest: -5 }) })
        : treasury >= 30 * unitPrice
          ? choice('purchase_emergency_relief', 'Purchase 30 tonnes of emergency relief for ' + formatCanonicalNumber(30 * unitPrice) + ' SM', { treasurySM: -(30 * unitPrice), pendingGrainImportsT: 30, mercy: 5, honour: 2, ...settlementEffect(settlement, { scarcityLevel: -6, unrest: -3 }) })
          : choice('audit_local_distribution', 'Audit local grain distribution and publish the verified household register', { legality: 5, honour: 2, ...settlementEffect(settlement, { unrest: -3 }) });
      const localSupplyCost = 40 * unitPrice;
      const localSupplyChoice = treasury >= localSupplyCost
        ? choice('buy_local_supplies', 'Purchase 40 tonnes of local supplies for ' + formatCanonicalNumber(localSupplyCost) + ' SM', { treasurySM: -localSupplyCost, pendingGrainImportsT: 40, legality: 2, ...settlementEffect(settlement, { scarcityLevel: -8 }) })
        : choice('audit_local_weighbills', 'Audit local weighbills and investigate unrecorded losses', { legality: 5, honour: 1, ...settlementEffect(settlement, { unrest: -2 }) });
      return {
        title: 'The Stores at ' + (settlement.name || settlement.id) + ' Are Thinning',
        category: 'Settlement & Population',
        summary: (settlement.name || settlement.id) + ' records scarcity at ' + Math.round(settlement.scarcityLevel || 0) +
          '/100 and local population of ' + formatCanonicalNumber(Math.round(settlement.population || 0)) +
          '. The report is based on the settlement ledger, not a random seasonal event.',
        choices: [
          reliefChoice,
          localSupplyChoice,
          choice('protect_existing_stocks', 'Protect the remaining stores and investigate losses', { legality: 5, dread: 3, ...settlementEffect(settlement, { scarcityLevel: -2, unrest: 1 }) })
        ]
      };
    }
  },
  {
    key: 'war_frontier_readiness', domain: 'military', priority: 86, cooldownDays: 100,
    inspect(state) {
      const forces = state?.logistics?.domainForces || {};
      const readiness = Number(forces.readiness ?? forces.musterReadiness ?? 100);
      const reservists = Number(forces.reservistsCalled || 0);
      if (!(readiness < 42 || reservists > 0 && readiness < 58)) return null;
      return { bucket: 'readiness_' + Math.floor(readiness / 10) + '_reservists_' + Math.floor(reservists / 25), readiness, reservists };
    },
    build(state, facts) {
      return {
        title: 'The Domain Forces Require Reorganization',
        category: 'Military Administration',
        summary: 'Domain force readiness is recorded at ' + Math.round(facts.readiness) + '/100 with ' +
          formatCanonicalNumber(Math.round(facts.reservists)) + ' reservists currently called. Commanders request a sustainable order.',
        choices: [
          choice('fund_readiness_repair', 'Fund equipment repair and paid readiness drills', { treasurySM: -460, bannerMorale: 4, honour: 2 }),
          choice('rotate_frontier_companies', 'Rotate companies away from prolonged field duty', { mercy: 3, bannerMorale: 3, legality: 2 }),
          choice('maintain_current_posture', 'Maintain the present posture and prioritize the frontier', { dread: 3, bannerMorale: -1, legality: 3 })
        ]
      };
    }
  },
  {
    key: 'intelligence_dispatch', domain: 'political', priority: 64, cooldownDays: 65,
    inspect(state) {
      const pending = state?.livingRealm?.pendingDispatches || [];
      const anomalies = state?.intelligence?.anomalies || [];
      const unresolved = anomalies.find(item => item && item.resolved !== true);
      const dispatch = pending.find(item => item && item.kind && item.payload?.summary);
      if (!unresolved && !dispatch) return null;
      const subject = unresolved?.id || dispatch?.payload?.eventId || dispatch?.npcId || 'courier';
      return { bucket: String(subject) + '_dispatch', unresolved, dispatch };
    },
    build(state, facts) {
      const evidence = facts.unresolved || facts.dispatch?.payload || {};
      const summary = evidence.summary || evidence.title || 'A physical dispatch remains unresolved in the intelligence ledger.';
      return {
        title: 'The Intelligence Office Requests a Decision',
        category: 'Espionage & Information',
        summary: String(summary) + ' The item is present in the campaign’s actual dispatch or anomaly records; its source and verification state remain attached to that record.',
        choices: [
          choice('commission_verification', 'Commission independent verification', { treasurySM: -180, legality: 5, skillPoints: 1 }),
          choice('protect_source', 'Protect the source and restrict circulation', { legality: 3, dread: 2, honour: 2 }),
          choice('publish_caveated_warning', 'Issue a caveated warning without claiming certainty', { honour: 3, mercy: 2, legality: 2 })
        ]
      };
    }
  },
  {
    key: 'administrative_debt', domain: 'economic', priority: 90, cooldownDays: 140,
    inspect(state) {
      const debt = Number(state?.economy?.debtSM || state?.economy?.outstandingDebtSM || 0);
      if (debt < 2500) return null;
      return { bucket: 'debt_' + Math.floor(debt / 1000), debt };
    },
    build(state, facts) {
      return {
        title: 'The Chancery Presents the Outstanding Debt Roll',
        category: 'Treasury & Public Administration',
        summary: 'Outstanding debt is recorded at ' + formatCanonicalNumber(Math.round(facts.debt)) +
          ' SM. The administration must choose between repayment discipline, creditor negotiation and temporary revenue measures.',
        choices: [
          choice('repay_debt_reserves', 'Commit available reserves to debt repayment', { treasurySM: -Math.min(650, Math.max(100, Math.round(facts.debt * 0.12))), legality: 5, honour: 3 }),
          choice('negotiate_credit_terms', 'Negotiate revised terms with the recorded creditors', { legality: 3, mercy: 2, honour: 2 }),
          choice('raise_temporary_revenue', 'Raise a temporary, published revenue measure', { treasurySM: 360, legality: 2, mercy: -2 })
        ]
      };
    }
  },
  {
    key: 'npc_relationship_reckoning', domain: 'personal', priority: 58, cooldownDays: 180,
    inspect(state) {
      const agents = Object.values(state?.livingRealm?.npcAgents || {});
      const candidate = agents
        .map(agent => ({ agent, relation: state?.npcMemories?.[agent?.id] }))
        .filter(x => x.agent && x.relation && Number(x.relation.trust ?? 50) <= 35 && Number(x.relation.interactions || 0) >= 2)
        .sort((a, b) => Number(a.relation.trust || 50) - Number(b.relation.trust || 50))[0];
      if (!candidate) return null;
      return { bucket: candidate.agent.id + '_relationship_' + Math.floor(Number(candidate.relation.trust || 0) / 10), ...candidate };
    },
    build(state, facts) {
      const name = npcName(facts.agent);
      return {
        title: name + ' Remembers the Earlier Dispute',
        category: 'Personal Consequences & NPC Memory',
        summary: name + ' has ' + Number(facts.relation.interactions || 0) +
          ' recorded interactions and trust ' + Math.round(facts.relation.trust || 0) +
          '/100. The current grievance is a consequence of prior campaign decisions.',
        choices: [
          choice('acknowledge_prior_harm', 'Acknowledge the earlier harm and offer restitution', { treasurySM: -160, mercy: 5, npcDelta: { id: facts.agent.id, trust: 9, standing: 2 } }),
          choice('appoint_neutral_witness', 'Appoint a neutral witness to review the grievance', { legality: 5, honour: 2, npcDelta: { id: facts.agent.id, trust: 3, standing: 3 } }),
          choice('refuse_reopening_dispute', 'Refuse to reopen the matter', { dread: 3, npcDelta: { id: facts.agent.id, trust: -5, deterrence: 3 } })
        ]
      };
    }
  },
  {
    key: 'regional_legitimacy', domain: 'political', priority: 70, cooldownDays: 125,
    inspect(state) {
      const polities = entries(state?.livingRealm?.polityPolitics)
        .map(([id, polity]) => ({ id, ...(polity || {}) }))
        .filter(polity => polity.id !== 'garamov_domain' && Number(polity.legitimacy ?? 100) < 42)
        .sort((a, b) => Number(a.legitimacy || 0) - Number(b.legitimacy || 0));
      const polity = polities[0];
      if (!polity) return null;
      return { bucket: polity.id + '_legitimacy_' + Math.floor(Number(polity.legitimacy || 0) / 10), polity };
    },
    build(state, facts) {
      const polity = facts.polity;
      return {
        title: 'A Neighbouring Crown Faces a Legitimacy Dispute',
        category: 'International Politics & Succession',
        summary: (polity.name || polity.id) + ' has a recorded legitimacy index of ' + Math.round(polity.legitimacy || 0) +
          '/100 and conspiracy pressure of ' + Math.round(polity.conspiracyPressure || 0) +
          '/100. Its instability may alter the balance of the Seven Crowns.',
        choices: [
          choice('recognize_lawful_arbitration', 'Offer lawful arbitration under witnessed terms', { honour: 5, legality: 4, npcDelta: polity.rulerId ? { id: polity.rulerId, trust: 5, standing: 3 } : undefined }),
          choice('secure_domain_neutrality', 'Issue a neutrality writ and secure the frontier', { legality: 5, bannerMorale: 2 }),
          choice('support_opposition_pressure', 'Quietly support constitutional pressure against the ruler', { dread: 4, legality: -3, npcDelta: polity.rulerId ? { id: polity.rulerId, trust: -6, deterrence: 3 } : undefined })
        ]
      };
    }
  }

  ,
  {
    key: 'curfew_aftermath', domain: 'social', priority: 89, cooldownDays: 150,
    inspect(state) {
      const day = currentDay(state);
      const prior = (state?.eventEcosystem?.history || []).find(entry =>
        entry?.key === 'settlement_unrest' && entry.status === 'resolved' && entry.choiceId === 'impose_curfew' &&
        day - Number(entry.day || 0) >= 14 && day - Number(entry.day || 0) <= 120
      );
      const settlement = prior?.subjectId ? state?.livingRealm?.settlementStates?.[prior.subjectId] : null;
      if (!prior || !settlement || Number(settlement.unrest || 0) < 20) return null;
      return { bucket: prior.id + '_' + Math.floor(Number(settlement.unrest || 0) / 10), prior, settlement };
    },
    build(state, facts) {
      const settlement = facts.settlement;
      return {
        title: 'The Curfew Has Not Settled ' + (settlement.name || settlement.id),
        category: 'Branching Social Consequences',
        summary: 'The earlier curfew order on day ' + facts.prior.day + ' did not end the dispute. ' +
          (settlement.name || settlement.id) + ' still records unrest ' + Math.round(settlement.unrest || 0) +
          '/100. The previous decision has created a second political obligation.',
        choices: [
          choice('lift_curfew_and_negotiate', 'Lift the curfew and reopen witnessed negotiations', { mercy: 7, honour: 3, legality: 2, ...settlementEffect(settlement, { unrest: -9 }) }),
          choice('audit_curfew_costs', 'Audit arrests, losses and the local command record', { legality: 7, skillPoints: 1, ...settlementEffect(settlement, { unrest: -4 }) }),
          choice('renew_emergency_enforcement', 'Renew emergency enforcement for another term', { dread: 6, mercy: -6, ...settlementEffect(settlement, { unrest: 3, garrisonReadiness: 3 }) })
        ]
      };
    }
  },
  {
    key: 'rationing_aftermath', domain: 'economic', priority: 87, cooldownDays: 145,
    inspect(state) {
      const day = currentDay(state);
      const prior = (state?.eventEcosystem?.history || []).find(entry =>
        entry?.key === 'granary_pressure' && entry.status === 'resolved' && entry.choiceId === 'ration_by_charter' &&
        day - Number(entry.day || 0) >= 14 && day - Number(entry.day || 0) <= 120
      );
      const settlement = prior?.subjectId ? state?.livingRealm?.settlementStates?.[prior.subjectId] : worstSettlement(state, 'scarcityLevel', 25);
      const grainStores = Number(state?.economy?.grainStoresT || 0);
      if (!prior || !(grainStores < 1500 || Number(settlement?.scarcityLevel || 0) >= 25)) return null;
      return { bucket: prior.id + '_grain_' + Math.floor(grainStores / 250), prior, settlement, grainStores };
    },
    build(state, facts) {
      return {
        title: 'The Ration Charter Comes Before the Court Again',
        category: 'Branching Economic Consequences',
        summary: 'The court chose rationing on day ' + facts.prior.day + '. Current stores are ' +
          formatCanonicalNumber(Math.round(facts.grainStores)) + ' t' +
          (facts.settlement ? '; ' + (facts.settlement.name || facts.settlement.id) + ' still records scarcity ' + Math.round(facts.settlement.scarcityLevel || 0) + '/100.' : '.') +
          ' The original order now requires review against current conditions.',
        choices: [
          choice('fund_ration_charter_relief', 'Fund targeted relief and review the ration schedule', { treasurySM: -180, mercy: 6, legality: 3, ...(facts.settlement ? settlementEffect(facts.settlement, { scarcityLevel: -8, unrest: -4 }) : {}) }),
          choice('end_emergency_rationing', 'End emergency rationing and restore ordinary market access', { honour: 4, mercy: 5, legality: -1, ...(facts.settlement ? settlementEffect(facts.settlement, { unrest: -3 }) : {}) }),
          choice('extend_ration_charter', 'Extend the charter with a published end date', { legality: 6, mercy: -2, ...(facts.settlement ? settlementEffect(facts.settlement, { scarcityLevel: 2 }) : {}) })
        ]
      };
    }
  },
  {
    key: 'office_grant_rivalry', domain: 'personal', priority: 76, cooldownDays: 170,
    inspect(state) {
      const day = currentDay(state);
      const prior = (state?.eventEcosystem?.history || []).find(entry =>
        entry?.key === 'npc_ambition_petition' && entry.status === 'resolved' && entry.choiceId === 'grant_measured_office' &&
        day - Number(entry.day || 0) >= 21 && day - Number(entry.day || 0) <= 160
      );
      const agent = prior?.subjectId ? state?.livingRealm?.npcAgents?.[prior.subjectId] : null;
      const memory = prior?.subjectId ? state?.npcMemories?.[prior.subjectId] : null;
      if (!prior || !agent || Number(agent.traitVector?.ambition || 0) < 72) return null;
      return { bucket: prior.id + '_ambition_' + Math.floor(Number(agent.traitVector?.ambition || 0) / 10), prior, agent, memory };
    },
    build(state, facts) {
      const name = npcName(facts.agent);
      return {
        title: 'The New Office Has Drawn Rival Claims',
        category: 'Branching Court & Character Consequences',
        summary: name + ' received a measured office on day ' + facts.prior.day +
          '. Their ambition remains ' + Number(facts.agent.traitVector?.ambition || 0) +
          '/100' + (facts.memory ? ' and their current trust is ' + Math.round(facts.memory.trust ?? 50) + '/100.' : '.') +
          ' Other court interests now challenge the appointment.',
        choices: [
          choice('confirm_office_and_set_bounds', 'Confirm the appointment with explicit limits and public duties', { legality: 5, honour: 2, npcDelta: { id: facts.agent.id, trust: 5, standing: 5 } }),
          choice('commission_performance_review', 'Commission a witnessed review of the office-holder’s work', { legality: 7, npcDelta: { id: facts.agent.id, trust: 1, standing: 2 } }),
          choice('revoke_office_after_review', 'Revoke the office after a formal review', { dread: 4, legality: 3, npcDelta: { id: facts.agent.id, trust: -8, standing: -5, deterrence: 3 } })
        ]
      };
    }
  }

  ,
  {
    key: 'garamov_ironvein_coldflame', domain: 'economy', priority: 118, cooldownDays: 90, oneShot: true,
    inspect(state) {
      const site = state?.livingRealm?.settlementStates?.ironvein;
      if (!site) return null;
      const severity = Number(state?.blackfrost?.overallSeverity || 0);
      if (Number(site.scarcityLevel || 0) < 24 && Number(site.unrest || 0) < 25 && severity < 65) return null;
      return { settlementId:'ironvein', name:site.name || 'Ironvein', scarcity:Math.round(site.scarcityLevel || 0), unrest:Math.round(site.unrest || 0), coldflameSeverity:severity };
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const output = choice('force_coldflame_output', 'Drive the Coldflame seam harder for immediate winter steel and mint returns; accept higher gas, collapse and guild-alienation risk.', {
        treasurySM: 300, honour: -2,
        settlementDelta:{id:'ironvein',commercialActivity:12,tradeIntegrity:-8,unrest:8,garrisonReadiness:-3},
        institutionDelta:{settlementId:'ironvein',settlementName:'Ironvein',institutionType:'armoury',healthPctDelta:-6,staffingPctDelta:-3},
        polityDelta:{id:'garamov_domain',vassalLoyaltyAvgDelta:-4}
      });
      const canFundShoring = treasury >= 260;
      const shoring = canFundShoring
        ? choice('enforce_timber_shoring', 'Commit 260 SM to Hadrik Stonehand and Darek Halverson’s timber-shoring rota; slow output for sixty days while protecting the guild and the seam.', {
            treasurySM:-260, honour:3, mercy:2,
            settlementDelta:{id:'ironvein',commercialActivity:-12,tradeIntegrity:8,unrest:-7,garrisonReadiness:3},
            institutionDelta:{settlementId:'ironvein',settlementName:'Ironvein',institutionType:'armoury',healthPctDelta:4,staffingPctDelta:5},
            polityDelta:{id:'garamov_domain',vassalLoyaltyAvgDelta:3}
          })
        : choice('defer_timber_shoring', 'Defer the 260-SM timber-shoring work order until the treasury can fund it; do not start an unfunded project.', {
            legality:2, honour:1
          });
      if (canFundShoring) {
        shoring.domainLocationProject = {
          id:'ironvein_timber_shoring',
          settlementId:'ironvein',
          durationDays:60,
          restoreDelta:{commercialActivity:12},
          completionDelta:{tradeIntegrity:4,garrisonReadiness:3,unrest:-2}
        };
      }
      return {
        title:'The Coldflame Seam Dilemma',
        category:'domain_industry',
        summary:'At Ironvein Redoubt, Hadrik Stonehand’s temper-ledgers and Darek Halverson’s mine-safety slate disagree with the new output forecast. Bramwell and Maren Cinderwright warn that another forced increase will cool the guild’s trust faster than the furnaces cool. Shaft Nine’s forty-two trapped miners remain a separate historic collapse; Elira’s Bitterglass gallery is not the same mine incident.',
        subjectId:'ironvein',
        choices:[output,shoring]
      };
    }
  },
  {
    key: 'garamov_grimwater_sluice', domain: 'economy', priority: 112, cooldownDays: 70, oneShot: true,
    inspect(state) {
      const site = state?.livingRealm?.settlementStates?.grimwater;
      if (!site) return null;
      const season = String(state?.weather?.season || state?.meta?.season || '').toLowerCase();
      const winterFreeze = (season.includes('winter') || season.includes('snow')) && Number(state?.blackfrost?.overallSeverity || 0) >= 45;
      if (!winterFreeze && Number(site.scarcityLevel || 0) < 25 && Number(site.unrest || 0) < 30) return null;
      return { settlementId:'grimwater', name:site.name || 'Grimwater', scarcity:Math.round(site.scarcityLevel || 0), unrest:Math.round(site.unrest || 0), winterFreeze };
    },
    build(state, facts) {
      const mill = choice('divert_water_to_flour', 'Divert the available water-power to emergency flour milling for Blackthorne Ward; defer tannery and timber-saw output.', {
        treasurySM:-80, mercy:4, honour:3,
        settlementDelta:[
          {id:'grimwater',commercialActivity:-8,tradeIntegrity:2},
          {id:'blackthorne_keep',foodBalanceT:160,scarcityLevel:-6,unrest:-4}
        ],
        institutionDelta:{settlementId:'grimwater',settlementName:'Grimwater',institutionType:'millworks',healthPctDelta:2,staffingPctDelta:5}
      });
      const works = choice('preserve_tannery_and_saws', 'Keep the water on tannery and timber-saws; preserve military leather and siege-timber repairs while accepting tighter civilian flour supply.', {
        honour:1,
        settlementDelta:[
          {id:'grimwater',commercialActivity:7,tradeIntegrity:4,garrisonReadiness:5},
          {id:'blackthorne_keep',foodBalanceT:-80,scarcityLevel:4,unrest:3}
        ],
        institutionDelta:{settlementId:'grimwater',settlementName:'Grimwater',institutionType:'tannery_and_saws',healthPctDelta:4,staffingPctDelta:2}
      });
      return {
        title:'The Sluice-Gate Rationing Crisis',
        category:'domain_civil_supply',
        summary:'The upper Grimwater weir is restricted. Guildmistress Tamsin Brookwright will not grind uninspected grain; Master Sawyer Corin Vance warns that every diverted race delays bridge-beam and siege-timber repairs. The Bell of the Sluice still governs dawn opening and dusk closure, but winter water cannot serve every workshop at once.',
        subjectId:'grimwater',
        choices:[mill,works]
      };
    }
  },
  {
    key: 'garamov_crowglass_smugglers_blaze', domain: 'security', priority: 108, cooldownDays: 80, oneShot: true,
    inspect(state) {
      const settlements = state?.livingRealm?.settlementStates || {};
      const wolf = settlements.wolfcross;
      const pine = settlements.pinefall;
      
      const route = (state?.livingRealm?.tradeRoutes || []).find(item =>
        item && Array.isArray(item.nodes) && (item.nodes.includes('pinefall') || item.nodes.includes('wolfcross')) &&
        (['disrupted','blockaded'].includes(item.status) || Number(item.currentFlowRatio ?? 1) < 0.9)
      );
      const pressured = Number(wolf?.unrest || 0) >= 22 || Number(pine?.unrest || 0) >= 22;
      if (!route && !pressured) return null;
      const target = Number(wolf?.unrest || 0) >= Number(pine?.unrest || 0) ? 'wolfcross' : 'pinefall';
      return { settlementId:target, settlementName:settlements[target]?.name || target, routeId:route?.id || null, flowRatio:route ? Number(route.currentFlowRatio ?? 1) : null };
    },
    build(state, facts) {
      const burn = choice('burn_unlicensed_blazes', 'Close and burn the unlicensed forest blazes, seize illicit guide tallies and restore customs control; local reconnaissance trust will suffer.', {
        treasurySM:120, honour:-1, legality:3,
        settlementDelta:{id:facts.settlementId,tradeIntegrity:6,unrest:7,commercialActivity:-5},
        polityDelta:{id:'garamov_domain',vassalLoyaltyAvgDelta:-3},
        ...(facts.routeId ? {routeDelta:{id:facts.routeId,flowRatioDelta:0.08}} : {})
      });
      const guides = choice('enroll_wolfcross_trackers', 'Bring Brenna Wolfwalker’s willing trackers into the Domain Wardens’ auxiliary guide register under Lantern-Law; preserve local route knowledge without creating a new military formation.', {
        treasurySM:-160, honour:4, legality:3,
        settlementDelta:{id:'wolfcross',garrisonReadiness:5,tradeIntegrity:6,unrest:-5},
        polityDelta:{id:'garamov_domain',vassalLoyaltyAvgDelta:3},
        ...(facts.routeId ? {routeDelta:{id:facts.routeId,flowRatioDelta:0.08}} : {})
      });
      return {
        title:'The Smugglers’ Blaze',
        category:'domain_frontier_security',
        summary:'Master Odran Voss’s cipher and patrol returns show unlicensed blazes through Crowglass Forest, bypassing Frostgate Exchange Yard. Matriarch Brenna Wolfwalker offers the trackers’ tally; Hobb Kettlefold warns that indiscriminate trail burning would also blind the lawful watch. The Longdark remains a forest locality, not a new settlement. The Blind Fog is weather and terrain, not a haunting.',
        subjectId:facts.settlementId,
        choices:[burn,guides]
      };
    }
  },
  {
    key: 'garamov_frostgate_embargo_gambit', domain: 'diplomacy', priority: 116, cooldownDays: 90, oneShot: true,
    inspect(state) {
      const site = state?.livingRealm?.settlementStates?.frostgate;
      if (!site) return null;
      const price = grainUnitPrice(state);
      const rovanToEldar = Object.values(state?.livingRealm?.directedRelationships || {}).find(edge =>
        edge?.fromId === 'rovan_iii' && edge?.toId === 'eldar_garamov'
      );
      const relationshipPressure = Boolean(rovanToEldar &&
        (Number(rovanToEldar.rivalry ?? 0) >= 70 || Number(rovanToEldar.trust ?? 100) <= 35));
      const activeRimegardPactPressure = (state?.livingRealm?.diplomaticPacts || []).some(pact =>
        pact?.status === 'active' &&
        ['war', 'trade_embargo'].includes(pact.type) &&
        Array.isArray(pact.parties) &&
        pact.parties.includes('gar') &&
        pact.parties.includes('garamov_domain')
      );
      const rimegardPressure = relationshipPressure || activeRimegardPactPressure;
      if (price < 26 && !rimegardPressure) return null;
      return {settlementId:'frostgate',name:site.name || 'Frostgate',grainPrice:price,rimegardPressure};
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const tonnes = 120;
      const cost = tonnes * facts.grainPrice;
      const inspections = choice('tighten_exchange_inspections', 'Tighten Outer Hall inspections and seal manifest loopholes; recover more customs control but risk a tighter food market.', {
        treasurySM:180, legality:4,
        settlementDelta:{id:'frostgate',commercialActivity:-8,tradeIntegrity:7,scarcityLevel:4,unrest:3}
      });
      const grainBays = treasury >= cost
        ? choice('open_marcher_grain_bays', 'Open temporary tariff-free Exchange Yard bays for Marcher League grain convoys, paying the current Goldmere benchmark for 120 tonnes.', {
            treasurySM:-cost, pendingGrainImportsT:tonnes, mercy:4, honour:2,
            settlementDelta:{id:'frostgate',scarcityLevel:-5,foodBalanceT:tonnes,tradeIntegrity:4}
          })
        : choice('publish_import_readiness', 'Publish the costed Marcher League grain schedule and defer any purchase until the treasury can pay; no grain is created or ordered.', {
            legality:4, honour:1,
            settlementDelta:{id:'frostgate',unrest:-2}
          });
      return {
        title:'The Embargo Gambit',
        category:'domain_external_trade',
        summary:(facts.grainPrice >= 26 && facts.rimegardPressure
          ? 'Goldmere grain prices are elevated and Rimegard diplomatic pressure has crossed the review threshold. '
          : facts.rimegardPressure
            ? 'Rimegard diplomatic pressure has crossed the review threshold. '
            : 'Goldmere grain prices have crossed the review threshold. ') +
          'Harlan Wycliffe separates the military manifests from civil cargo, while Weighmaster Sorenna Mintward checks clipped silver and the Outer Hall keeps envoys outside the Closed Frontier. No merchant is admitted into the Domain by an exchange-yard tariff.',
        subjectId:'frostgate_outer_hall',
        choices:[inspections,grainBays]
      };
    }
  },
  {
    key: 'garamov_whitebarrow_restitution_envoy', domain: 'diplomacy', priority: 114, cooldownDays: 3650, oneShot: true,
    inspect(state) {
      const site = state?.livingRealm?.settlementStates?.whitebarrow;
      const day = Number(state?.meta?.totalDaysElapsed || 0);
      const localPressure = Number(site?.unrest || 0) >= 20 || Number(site?.scarcityLevel || 0) >= 20;
      if (!site || day < 13 || !localPressure) return null;
      return {settlementId:'whitebarrow',name:site.name || 'Whitebarrow',unrest:Math.round(site.unrest || 0),scarcity:Math.round(site.scarcityLevel || 0)};
    },
    build(state, facts) {
      const quiet = choice('accept_quiet_silver_settlement', 'Accept the defeated Lesser Crown’s discounted silver marks for the treasury and close the claim quietly; Whitebarrow’s public restitution remains incomplete.', {
        treasurySM:320, honour:-3, legality:-2,
        settlementDelta:{id:'whitebarrow',unrest:5,tradeIntegrity:-4},
        polityDelta:{id:'garamov_domain',legitimacyDelta:-2,vassalLoyaltyAvgDelta:-2}
      });
      const publicRestitution = choice('demand_public_grain_restitution', 'Refuse a quiet discounted settlement and require full public grain restitution for Whitebarrow’s families.', {
        honour:5, mercy:4, legality:5,
        settlementDelta:{id:'whitebarrow',foodBalanceT:220,scarcityLevel:-8,unrest:-6,tradeIntegrity:4},
        polityDelta:{id:'garamov_domain',legitimacyDelta:4,vassalLoyaltyAvgDelta:2}
      });
      return {
        title:'The Whitebarrow Restitution Envoy',
        category:'domain_justice_and_restitution',
        summary:'A named envoy of a defeated Lesser Crown arrives at Frostgate Outer Hall with an offer of discounted silver marks. Reeve Aldous Barrowman and Elspeth of Gatewatch ask whether the rebuilt granary is to be remembered as a public obligation or converted into a quiet treasury receipt. Gatewatch is a watch-post landmark, not a new settlement.',
        subjectId:'whitebarrow',
        choices:[quiet,publicRestitution]
      };
    }
  },
  {
    key: 'halvar_outer_signal', domain: 'political', priority: 96, cooldownDays: 3650, oneShot: true,
    inspect(state) {
      const day = currentDay(state);
      const party = (state?.parties || []).find(item => item?.id === 'halvar_unpardoned');
      if (!party || day < 2) return null;
      return {
        bucket: 'outer-garam-signal',
        locationId: party.currentNodeId || party.locationId || 'wolfhaven',
        agent: { id: HALVAR_GARAMOV_ID }
      };
    },
    build(state, facts) {
      return {
        title: 'A Cold Signal from Outer Garam',
        category: 'Family & Frontier Intelligence',
        summary: 'A dated, sealed report reaches the Frostgate Outer Hall from a watcher on the Wolfhaven–Rimegard road. The sender identifies himself as Halvar Garamov, Roderan’s younger brother. He offers a narrow observation concerning movements associated with Bastian Harrow’s retinue. The report does not identify the unnamed Bitterglass Custody Warden, prove the retinue’s current destination or authorize anyone to cross the closed frontier.',
        choices: [
          choice('halvar_receive_report', 'Receive the limited report and seek independent corroboration through the Outer Hall register.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: 4, standing: 4 }, honour: 1, legality: 2
          }),
          choice('halvar_require_two_sources', 'Hold the report until a second, independent source confirms the observation.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: -1, standing: 4 }, honour: 2, legality: 4
          })
        ]
      };
    }
  },
  {
    key: 'halvar_ashened_hearth', domain: 'family', priority: 94, cooldownDays: 3650, oneShot: true,
    inspect(state) {
      const day = currentDay(state);
      const flags = state?.politics?.storyFlags || {};
      const received = state?.eventEcosystem?.history?.some(item => item?.key === 'halvar_outer_signal' && item?.status === 'resolved');
      if (day < 4 || !received || flags['second_founding:halvar_outer_signal'] !== true) return null;
      return { bucket: 'ashen-hearth-family-account', agent: { id: HALVAR_GARAMOV_ID } };
    },
    build(state, facts) {
      return {
        title: 'The Names Beneath the Ash',
        category: 'Family & Memory',
        summary: 'Halvar sends a private account of the Ashen Hearth: his wife Ragna and children Tovin and Eydis were killed when an Arveth-era punitive detachment destroyed his Outer Garam homestead after Roderan’s execution. The account is personal testimony. It does not add a new settlement, prove further perpetrators or alter the established responsibility of Arveth II’s regime and Bastian Harrow’s command.',
        choices: [
          choice('halvar_seal_family_account', 'Preserve the names in a sealed family record, with access limited to the House and the High Court.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: 3, standing: 4 }, honour: 2, legality: 3
          }),
          choice('halvar_keep_names_private', 'Keep the names private and do not turn the dead into public political instruments.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: 4, standing: 2 }, mercy: 2, honour: 2
          })
        ]
      };
    }
  },
  {
    key: 'halvar_outer_hall_parley', domain: 'diplomatic', priority: 92, cooldownDays: 3650, oneShot: true,
    inspect(state) {
      const day = currentDay(state);
      const flags = state?.politics?.storyFlags || {};
      const accountResolved = state?.eventEcosystem?.history?.some(item => item?.key === 'halvar_ashened_hearth' && item?.status === 'resolved');
      if (day < 6 || !accountResolved || flags['second_founding:halvar_ashened_hearth'] !== true) return null;
      return { bucket: 'outer-hall-parley-offer', agent: { id: HALVAR_GARAMOV_ID } };
    },
    build(state, facts) {
      return {
        title: 'A Meeting Beyond the Boundary',
        category: 'Diplomacy & Family',
        summary: 'Halvar offers to meet Eldar at Frostgate Outer Hall, which lies outside the surveyed Domain. He refuses to cross the closed frontier under his own oath. A meeting there requires no secret entrance, no change to the boundary and no automatic pardon for his past crimes.',
        choices: [
          choice('halvar_authorize_outer_hall_meeting', 'Authorize a supervised family parley at Frostgate Outer Hall; keep all Domain entry rules in force.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: 4, standing: 2 }, honour: 2, legality: 3
          }),
          choice('halvar_keep_courier_contact', 'Decline a meeting for now and maintain contact through authenticated sealed couriers.', {
            npcDelta: { id: HALVAR_GARAMOV_ID, trust: 1, standing: 4 }, legality: 4
          })
        ]
      };
    }
  },
  ...MAELOR_LEGACY_EVENT_TEMPLATES
]);

function isOnCooldown(ecosystem, key, day) {
  return Number(ecosystem.cooldowns[key] || 0) > day;
}

function recentFingerprintExists(ecosystem, fingerprint, day, windowDays) {
  return ecosystem.history.some(entry =>
    entry && entry.fingerprint === fingerprint && day - Number(entry.day || 0) <= windowDays
  );
}

export function evaluateCampaignEventCandidates(state) {
  clearEvaluationCache(state);
  const ecosystem = ensureCampaignEventState(state);
  const day = currentDay(state);
  const storyFlags = state?.politics?.storyFlags || {};
  const candidates = [];
  const recentFingerprints = new Map();
  for (const entry of ecosystem.history) {
    if (!entry?.fingerprint) continue;
    const entryDay = Number(entry.day || 0);
    if (day - entryDay > 45) continue;
    const prior = recentFingerprints.get(entry.fingerprint);
    if (prior === undefined || entryDay > prior) recentFingerprints.set(entry.fingerprint, entryDay);
  }

  for (const template of CAMPAIGN_EVENT_TEMPLATES) {
    // One-shot templates use a durable story flag that outlives bounded event history and cooldowns.
    if (template.oneShot === true && storyFlags['second_founding:' + template.key] === true) continue;
    const cooldownKey = 'dilemma:' + template.key;
    if (isOnCooldown(ecosystem, cooldownKey, day)) continue;
    const facts = template.inspect(state);
    if (!facts) continue;
    const fingerprint = template.key + ':' + facts.bucket;
    const lastFingerprintDay = recentFingerprints.get(fingerprint);
    if (lastFingerprintDay !== undefined && day - lastFingerprintDay <= Math.min(45, template.cooldownDays)) continue;
    candidates.push({
      template,
      facts,
      fingerprint,
      score: template.priority * 1000000 + (stableOrder(state, day, template.key) % 1000000),
      storyFlags
    });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export function pickNextCampaignDilemma(state) {
  if (!state || !state.politics || state.politics.activeDilemma) return null;
  const ecosystem = ensureCampaignEventState(state);
  const day = currentDay(state);
  if (day - ecosystem.lastDilemmaDay < 2 && ecosystem.lastDilemmaDay > 0) return null;

  const candidate = evaluateCampaignEventCandidates(state)[0];
  if (!candidate) return null;

  const serial = ecosystem.nextSerial++;
  const built = candidate.template.build(state, candidate.facts);
  const event = {
    id: 'campaign_' + candidate.template.key + '_' + serial,
    title: built.title,
    category: built.category,
    summary: built.summary,
    art: null,
    minDay: day,
    choices: built.choices,
    campaignEngine: true,
    recurrenceKey: candidate.template.key,
    conditionFingerprint: candidate.fingerprint,
    domain: candidate.template.domain,
    subjectId: candidate.facts.settlement?.id || candidate.facts.route?.id || candidate.facts.siege?.settlementId || candidate.facts.siege?.id || candidate.facts.elector?.id || candidate.facts.agent?.id || candidate.facts.polity?.id || null,
    generatedOnDay: day
  };

  ecosystem.lastDilemmaDay = day;
  ecosystem.totals.dilemmasTriggered++;
  pushBounded(ecosystem.history, {
    id: event.id,
    key: candidate.template.key,
    fingerprint: candidate.fingerprint,
    day,
    type: 'dilemma',
    status: 'triggered',
    domain: candidate.template.domain
  });
  return event;
}

export function recordCampaignDilemmaResolution(state, event, choiceId, resolvedDay = null) {
  if (!event?.campaignEngine || !event.recurrenceKey) return false;
  const ecosystem = ensureCampaignEventState(state);
  const day = Math.max(1, Math.floor(Number(resolvedDay) || currentDay(state)));
  const template = CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === event.recurrenceKey);
  if (!template) return false;

  const selectedChoice = (event.choices || []).find(item => item?.id === choiceId);
  if (!selectedChoice) return false;
  const oneShotFlag = 'second_founding:' + template.key;
  if (template.oneShot === true && state?.politics?.storyFlags?.[oneShotFlag] === true) return false;

  if (template.oneShot === true && state && typeof state === 'object') {
    if (!state.politics || typeof state.politics !== 'object') state.politics = {};
    if (!state.politics.storyFlags || typeof state.politics.storyFlags !== 'object') state.politics.storyFlags = {};
    state.politics.storyFlags[oneShotFlag] = true;
  }
  const project = selectedChoice?.domainLocationProject;
  if (project && state?.livingRealm?.settlementStates?.[project.settlementId] &&
      !ecosystem.locationProjects.some(item => item?.id === project.id && item.status === 'active')) {
    ecosystem.locationProjects.unshift({
      id: project.id, settlementId: project.settlementId,
      startedOnDay: day, endsOnDay: day + Math.max(1, Math.floor(Number(project.durationDays) || 1)),
      restoreDelta: { ...(project.restoreDelta || {}) },
      completionDelta: { ...(project.completionDelta || {}) },
      completionRouteDelta: project.completionRouteDelta ? { ...project.completionRouteDelta } : null,
      status: 'active'
    });
    ecosystem.locationProjects = ecosystem.locationProjects.slice(0, 32);
  }

  ecosystem.cooldowns['dilemma:' + template.key] = day + template.cooldownDays;
  ecosystem.totals.dilemmasResolved++;
  const record = ecosystem.history.find(entry => entry && entry.id === event.id);
  if (record) {
    record.status = 'resolved';
    record.resolvedOnDay = day;
    record.choiceId = String(choiceId || '');
    record.subjectId = event.subjectId || record.subjectId || null;
  } else {
    pushBounded(ecosystem.history, {
      id: event.id,
      key: event.recurrenceKey,
      fingerprint: event.conditionFingerprint || '',
      day,
      resolvedOnDay: day,
      choiceId: String(choiceId || ''),
      subjectId: event.subjectId || null,
      type: 'dilemma',
      status: 'resolved',
      domain: event.domain || template.domain
    });
  }
  return true;
}

function applyLocationProjectDelta(state, settlementId, delta = {}) {
  const settlement = state?.livingRealm?.settlementStates?.[settlementId];
  if (!settlement || !delta || typeof delta !== 'object') return false;
  const bounds = {
    unrest:[0,100], scarcityLevel:[0,100], garrisonReadiness:[0,100],
    foodBalanceT:[0,1000000], manpowerPool:[0,1000000], tradeIntegrity:[0,100],
    commercialActivity:[0,200], harvestYieldRatio:[0.4,1.3]
  };
  for (const [field, change] of Object.entries(delta)) {
    const range = bounds[field];
    if (!range || !Number.isFinite(Number(change))) continue;
    settlement[field] = Math.max(range[0], Math.min(range[1], Number(settlement[field] || 0) + Number(change)));
  }
  return true;
}

function tickDomainLocationProjects(state, ecosystem, day) {
  if (ecosystem.lastProjectTickDay === day) return;
  ecosystem.lastProjectTickDay = day;
  for (const project of ecosystem.locationProjects) {
    if (!project || project.status !== 'active' || day < Number(project.endsOnDay || Infinity)) continue;
    applyLocationProjectDelta(state, project.settlementId, project.restoreDelta);
    applyLocationProjectDelta(state, project.settlementId, project.completionDelta);
    if (project.completionRouteDelta?.id) {
      const route = (state?.livingRealm?.tradeRoutes || []).find(item => item?.id === project.completionRouteDelta.id);
      if (route) {
        route.currentFlowRatio = Math.max(0, Math.min(1, Number(((route.currentFlowRatio ?? 1) + Number(project.completionRouteDelta.flowRatioDelta || 0)).toFixed(3))));
        if (route.currentFlowRatio >= 0.72 && ['disrupted', 'blockaded', 'strained'].includes(route.status)) route.status = 'open';
      }
    }
    project.status = 'completed';
    project.completedOnDay = day;
    pushBounded(ecosystem.history, {
      id:'location_project_' + project.id + '_' + day,
      key:project.id, day, type:'location_project', status:'completed',
      settlementId:project.settlementId, startedOnDay:project.startedOnDay,
      durationDays:day - Number(project.startedOnDay || day)
    });
  }
}

const INCIDENT_RULES = Object.freeze([
  {
    key: 'incident_grain_watch', priority: 100, cooldownDays: 5,
    inspect(state) {
      const stores = Number(state?.economy?.grainStoresT || 0);
      const cap = Math.max(1, Number(state?.economy?.grainCapacityT || 1));
      const routes = disruptedRoutes(state).length;
      if (!(stores / cap < 0.58 || routes >= 2)) return null;
      return { grainStoresT: Math.round(stores), grainCapacityT: Math.round(cap), disruptedRoutes: routes };
    },
    text(facts) {
      return 'The daily granary watch records ' + formatCanonicalNumber(facts.grainStoresT) + ' t against ' +
        formatCanonicalNumber(facts.grainCapacityT) + ' t capacity; ' + facts.disruptedRoutes + ' critical route(s) are disrupted.';
    }
  },
  {
    key: 'incident_unrest_watch', priority: 95, cooldownDays: 4,
    inspect(state) {
      const settlement = worstSettlement(state, 'unrest', 35);
      if (!settlement) return null;
      return { settlementId: settlement.id, settlementName: settlement.name || settlement.id, unrest: Math.round(settlement.unrest || 0), scarcityLevel: Math.round(settlement.scarcityLevel || 0) };
    },
    text(facts) {
      return 'The settlement register reports ' + facts.settlementName + ' at unrest ' + facts.unrest + '/100 and scarcity ' + facts.scarcityLevel + '/100.';
    }
  },
  {
    key: 'incident_siege_watch', priority: 98, cooldownDays: 3,
    inspect(state) {
      const siege = activeSieges(state)[0];
      if (!siege) return null;
      return { settlementId: siege.settlementId || siege.id || 'frontier', settlementName: siege.settlementName || siege.settlementId || siege.id || 'frontier', wallIntegrityPct: Math.round(Number(siege.wallIntegrityPct ?? 100)), defenderGranaryDays: Math.round(Number(siege.defenderGranaryDays ?? 0)) };
    },
    text(facts) {
      return 'The active siege ledger at ' + facts.settlementName + ' records wall integrity ' + facts.wallIntegrityPct + '% and ' + facts.defenderGranaryDays + ' defender-granary day(s) remaining.';
    }
  },
  {
    key: 'incident_npc_decision', priority: 80, cooldownDays: 6,
    inspect(state) {
      const agent = recentAgentAction(state);
      if (!agent) return null;
      return { npcId: agent.id, npcName: npcName(agent), actionType: agent.lastActionType, actionDay: Number(agent.lastActionDay || 0) };
    },
    text(facts) {
      return 'The autonomous court register records ' + facts.npcName + ' carrying out ' +
        String(facts.actionType).replace(/_/g, ' ').toLowerCase() + ' on campaign day ' + facts.actionDay + '.';
    }
  },
  {
    key: 'incident_war_weariness', priority: 72, cooldownDays: 8,
    inspect(state) {
      const polity = weakestPolity(state);
      if (!polity || Number(polity.warExhaustion || 0) < 50) return null;
      return { polityId: polity.id, polityName: polity.name || polity.id, warExhaustion: Math.round(polity.warExhaustion || 0), legitimacy: Math.round(polity.legitimacy || 0) };
    },
    text(facts) {
      return facts.polityName + ' records war exhaustion ' + facts.warExhaustion + '/100 and legitimacy ' + facts.legitimacy + '/100 in the political register.';
    }
  },
  {
    key: 'incident_treasury_watch', priority: 68, cooldownDays: 7,
    inspect(state) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      if (treasury >= 3000) return null;
      return { treasurySM: Math.round(treasury) };
    },
    text(facts) {
      return 'The mint ledger closes the day with ' + formatCanonicalNumber(facts.treasurySM) + ' SM in available treasury.';
    }
  }
]);

/**
 * Records one evidence-backed ambient development at most every two days.
 * It reports an actual campaign condition or an actual autonomous NPC action;
 * it does not invent a new actor, resource balance or outcome.
 */
export function tickCampaignWorldEvents(state) {
  clearEvaluationCache(state);
  const ecosystem = ensureCampaignEventState(state);
  if (!state || typeof state !== 'object') return null;
  const day = currentDay(state);
  tickDomainLocationProjects(state, ecosystem, day);
  if (day - ecosystem.lastIncidentDay < 2 && ecosystem.lastIncidentDay > 0) return null;

  const candidates = [];
  for (const rule of INCIDENT_RULES) {
    // Campaign narrative templates use build(); only ambient incident rules expose text().
    if (typeof rule.text !== 'function') continue;
    const cooldownKey = 'incident:' + rule.key;
    if (isOnCooldown(ecosystem, cooldownKey, day)) continue;
    const facts = rule.inspect(state);
    if (!facts) continue;
    candidates.push({
      rule,
      facts,
      score: rule.priority * 1000000 + (stableOrder(state, day, rule.key) % 1000000)
    });
  }
  candidates.sort((a, b) => b.score - a.score);
  const selected = candidates[0];
  if (!selected) return null;

  const incident = {
    id: 'world_' + selected.rule.key + '_' + day,
    day,
    type: 'campaign_incident',
    category: selected.rule.key,
    title: selected.rule.key.replace(/^incident_/, '').replace(/_/g, ' '),
    text: selected.rule.text(selected.facts),
    evidence: selected.facts
  };

  ecosystem.cooldowns['incident:' + selected.rule.key] = day + selected.rule.cooldownDays;
  ecosystem.lastIncidentDay = day;
  ecosystem.totals.incidents++;
  pushBounded(ecosystem.history, {
    id: incident.id,
    key: selected.rule.key,
    day,
    type: 'incident',
    status: 'recorded',
    evidence: selected.facts
  });

  if (!Array.isArray(state.worldEvents)) state.worldEvents = [];
  state.worldEvents.unshift(incident);
  if (state.worldEvents.length > CAMPAIGN_WORLD_EVENT_LIMIT) {
    state.worldEvents.length = CAMPAIGN_WORLD_EVENT_LIMIT;
  }
  return incident;
}

export function getCampaignEventSystemStats(state) {
  const ecosystem = ensureCampaignEventState(state);
  return {
    authoredProceduralArchetypes: CAMPAIGN_EVENT_TEMPLATES.length,
    retainedHistory: ecosystem.history.length,
    historyLimit: CAMPAIGN_EVENT_HISTORY_LIMIT,
    worldEventLimit: CAMPAIGN_WORLD_EVENT_LIMIT,
    cooldownKeys: Object.keys(ecosystem.cooldowns).length,
    activeLocationProjects: ecosystem.locationProjects.filter(item => item?.status === 'active').length,
    completedLocationProjects: ecosystem.locationProjects.filter(item => item?.status === 'completed').length,
    ...ecosystem.totals,
    nextSerial: ecosystem.nextSerial
  };
}
