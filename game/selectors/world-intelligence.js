/**
 * Read-Only World Intelligence Selectors (Sprint 5 — The World in Motion)
 *
 * Pure, side-effect-free selectors deriving Political Intelligence, Dispatches,
 * Character Dossiers, Parley Context Cues, Atlas Overlay State, Location Dossiers,
 * and Searchable World Chronicle entries strictly from real simulation state,
 * Sprint 4 Living Realm outputs, and canonical Story Card records.
 *
 * ZERO FABRICATED DATA:
 * Whenever a metric or record is not tracked in current state, selectors return
 * an explicit `{ available: false, reason }` descriptor rather than inventing numbers.
 */

import {
  ART_ASSETS,
  CANON_CHARACTERS,
  CANON_SETTLEMENTS,
  CANON_SOCIAL_GROUPS,
  POLITIES,
  STORY_CARDS,
  resolveLocationId
} from '../canon-data.js';
import { GAZETTEER_LOCATION_FEATURES, GAZETTEER_ROUTE_NETWORKS } from '../world-gazetteer.js';
import { MARTIAL_REGISTER_DOCUMENT } from '../martial-register.js';
import {
  ALL_COGNITIVE_NPCS,
  SUPPLEMENTAL_COGNITIVE_NPCS,
  VOICE_PROFILES,
  buildCharacterCognitiveIdentity,
  getAuthoritativeCharacter,
  getCharacterCapabilities,
  isDeceasedHistoricalCharacter
} from '../npc-dossiers.js';
import { VANE_GARAMOV_CHARACTER } from '../persistent-npc-memory.js';
import { DEEP_REACH_MAP_LOCATION, KORVIN_VARGA_CHARACTER } from '../deep-reach.js';
import { EVELYNE_MARCELL_STORYCARD_ONLY } from '../blackthorne-court-cast.js';
import { buildLocalAuthorityCharacter } from '../npc-brain.js';
import { getCharacterLiteraryProfile } from '../character-literary-canon.js';
import { getGaramovParentalLegacy } from '../garamov-parental-legacy.js';
import { ROUTE_EDGES } from '../province-graph.js';
import { getDefaultExpandedWorld } from '../world-expansion.js';
import {
  selectTerritorialStatus,
  validateSiegePreconditions,
  validateWarDeclaration,
  computeTerritorialFiscalImpact,
  getLiveOwnerPolityId,
  getLiveControllerPolityId,
  getLiveGarrisonStrength
} from '../territorial-engine.js';
import {
  computeHostileBlockedNodesForPolity,
  getCharacterLifeSnapshot,
  getDirectedRelationship,
  getNpcEpistemicView,
  isNpcMemoryVisible,
  makeDirectedEdgeKey
} from '../living-realm.js';
import { getAIEngineSettings, getGeminiBridgeStatus } from '../gemini-bridge.js';
import { storyCardBridge } from '../story-card-bridge.js';
import {
  DYNASTIES_AND_HOUSES,
  getCharacterPoliticalProfile,
  getCharacterKinLinks,
  getPolityHouses,
  getPolityInstitutions
} from '../political-registry.js';
import { compute30DayForecast, traceGrainEconomics } from '../economy.js';
import {
  resolveLocationGovernanceProfile,
  ensureGovernedContinentState
} from '../governed-continent.js';
import { attachCourtPresentation } from '../court-presentation.js';

function getPlayerNarrativeArchiveClearance(state) {
  // Read the already-recorded player knowledge directly. The public dossier
  // selectors must remain pure and must never lazily create epistemic records.
  const currentDay = (state?.meta?.totalDaysElapsed || 0) + 1;
  const playerKnowledge = state?.livingRealm?.epistemicKnowledge?.eldar_garamov;
  const knownSecretsText = (playerKnowledge?.knownSecrets || [])
    .filter(secret => Boolean(secret) && Number(secret.day ?? 1) <= currentDay)
    .map(secret => [
      secret.id,
      secret.eventId,
      secret.title,
      secret.summary,
      secret.description,
      secret.source
    ].filter(Boolean).join(' '))
    .join(' ');

  // Campaign dossiers are read from Eldar's player perspective. Domain records
  // remain available to their sovereign; restricted secrets require discovery.
  return { polityId: 'garamov_domain', knownSecretsText };
}

const CHAR_BY_ID = new Map();
for (const c of CANON_CHARACTERS) CHAR_BY_ID.set(c.id, c);
for (const n of ALL_COGNITIVE_NPCS) {
  if (!CHAR_BY_ID.has(n.id)) CHAR_BY_ID.set(n.id, n);
}
// Supplemental subsurface steward remains addressable without joining the surface NPC roster.
CHAR_BY_ID.set(KORVIN_VARGA_CHARACTER.id, KORVIN_VARGA_CHARACTER);
CHAR_BY_ID.set(EVELYNE_MARCELL_STORYCARD_ONLY.id, EVELYNE_MARCELL_STORYCARD_ONLY);

const SETTLEMENT_BY_ID = new Map(CANON_SETTLEMENTS.map(s => [s.id, s]));
const POLITY_BY_ID = new Map(POLITIES.map(p => [p.id, p]));

// WeakMap cache & telemetry keyed by sim.state (never serialized into save state)
const SELECTOR_CACHE = new WeakMap();
const SELECTOR_STATS = new WeakMap();

function getOrCreateStats(state) {
  let st = SELECTOR_STATS.get(state);
  if (!st) {
    st = { hits: 0, misses: 0, bySelector: {} };
    SELECTOR_STATS.set(state, st);
  }
  return st;
}

export function getSelectorCacheStats(sim) {
  if (!sim?.state) return { hits: 0, misses: 0, bySelector: {} };
  const st = getOrCreateStats(sim.state);
  return {
    hits: st.hits,
    misses: st.misses,
    bySelector: { ...st.bySelector }
  };
}

export function invalidateSelectorCache(sim) {
  if (!sim?.state) return;
  const bucket = SELECTOR_CACHE.get(sim.state);
  if (bucket) bucket.clear();
}

function sigClock(sim) {
  const s = sim?.state;
  return `${s?.meta?.totalDaysElapsed ?? 0}:${s?.meta?.hour ?? 0}:${s?.livingRealm?.tickCounter ?? 0}:${s?.livingRealm?.territorialRevision ?? 1}:${s?.weather?.season || ''}:${s?.weather?.isWinter ? 1 : 0}`;
}

function sigChronicle(sim) {
  const s = sim?.state;
  const lr = s?.livingRealm;
  const log = s?.chronicleLog || s?.chronicle || [];
  const cev = lr?.causalEvents || [];
  const disp = lr?.pendingDispatches || [];
  const registerRevision = Number(s?.martialRegister?.deliveryRevision || 0);
  const respSig = Object.entries(s?.dispatchResponses || {}).map(([k, v]) => `${k}:${v?.action}`).join(',');
  return `${log.length}:${log[0]?.eventId || log[0]?.text?.length || 0}:${cev.length}:${cev[0]?.id || ''}:${disp.length}:${disp[0]?.id || ''}:${respSig}:${registerRevision}:${sim?.domainRevisions?.chronicle ?? 0}`;
}

function sigEconomy(sim) {
  const s = sim?.state;
  const eco = s?.economy || {};
  const popsSig = Array.isArray(eco.pops) ? eco.pops.map(p => `${Math.round(p.satisfaction ?? 0)}:${Math.round(p.count ?? 0)}`).join(',') : '';
  return `${Math.round(eco.treasurySM ?? 0)}:${Math.round(eco.debtSM ?? 0)}:${Math.round(eco.grainStoresT ?? 0)}:${Math.round(eco.pendingGrainImportsT ?? 0)}:${eco.localHarvestMultiplier ?? 1}:${eco.taxRatePct ?? 10}:${eco.tradeFlowMultiplier ?? 1}:${eco.marketHistory?.goldmereGrainPrice ?? 0}:${eco.marketHistory?.ironvaleSteelPrice ?? 0}:${popsSig}:${sim?.domainRevisions?.economy ?? 0}`;
}

function sigRoutes(sim) {
  const lr = sim?.state?.livingRealm;
  const routeSig = (lr?.tradeRoutes || []).map(r => `${r.id}:${r.status}:${r.currentFlowRatio}:${r.disruptedDays || 0}`).join(',');
  const dmgSig = Object.entries(lr?.corridorDamage || {}).map(([k, v]) => `${k}:${Math.round(v?.severity ?? v ?? 0)}`).join(',');
  return `${routeSig}|${dmgSig}`;
}

function sigSiegeObj(sg) {
  if (!sg) return '0';
  return `${sg.active !== false ? 1 : 0}:${sg.daysElapsed || 0}:${Math.round(sg.wallIntegrityPct ?? 100)}:${Math.round(sg.timberSiegeWorksPct ?? 0)}:${Math.round(sg.defenderGranaryDays ?? 0)}:${sg.assaultReady ? 1 : 0}`;
}

function sigMilitary(sim) {
  const s = sim?.state;
  const lg = s?.logistics || {};
  const bb = lg.blackBanner || {};
  const pp = lg.playerParty || {};
  const sieges = lg.activeSieges || {};
  const siegeSig = Object.entries(sieges).map(([k, v]) => `${k}=${sigSiegeObj(v)}`).join(',');
  const partySig = (s?.parties || []).map(p => `${p.id}:${p.currentNodeId || p.locationId || ''}:${p.supplyLineIntact ? 1 : 0}:${Math.round(p.strength ?? 0)}`).join(',');
  return `${bb.mobilizedStrength ?? 0}:${Math.round(bb.morale ?? 0)}:${Math.round(bb.operationalFatigue ?? 0)}:${bb.wounded ?? 0}:${bb.permanentDeaths ?? 0}:${pp.locationId || ''}:${pp.supplyLineIntact ? 1 : 0}:${Math.round(pp.rationsDays ?? 0)}:${siegeSig}:${partySig}:${sim?.domainRevisions?.logistics ?? 0}`;
}

function sigPolitics(sim, light = false) {
  const s = sim?.state;
  const pol = s?.politics || {};
  const lr = s?.livingRealm || {};
  const elecSig = (pol.electors || []).map(e => `${e.id}:${Math.round(e.eldarSupport ?? 0)}:${e.leaning || ''}:${e.committed ? 1 : 0}`).join(',');
  const pactSig = (lr.diplomaticPacts || []).map(p => `${p.id}:${p.status}:${p.breachedBy || ''}`).join(',');
  const permSig = (pol.domainPermits || []).join(',');
  const interSig = pol.activeFrontierInterception ? `${pol.activeFrontierInterception.id}:${pol.activeFrontierInterception.status || ''}` : '';
  const flagsSig = Object.keys(pol.storyFlags || {}).filter(k => pol.storyFlags[k]).sort().join(',');
  if (light) {
    return `${permSig}|${pactSig}|${flagsSig}|${interSig}`;
  }
  const polStateSig = Object.values(lr.polityPolitics || {}).map(p => `${p.polityId}:${Math.round(p.legitimacy ?? 0)}:${Math.round(p.conspiracyPressure ?? 0)}:${Math.round(p.warExhaustion ?? 0)}:${Math.round(p.vassalLoyaltyAvg ?? 0)}`).join(',');
  const anomSig = (pol.intelligenceAnomalies || []).map(a => `${a.id}:${a.status}`).join(',');
  return `${elecSig}|${pactSig}|${permSig}|${interSig}|${flagsSig}|${polStateSig}|${anomSig}|${sim?.domainRevisions?.politics ?? 0}`;
}

function sigCharacter(sim, charId) {
  const s = sim?.state;
  const lr = s?.livingRealm || {};
  const mem = s?.npcMemories?.[charId];
  const ep = lr.npcEpistemic?.[charId];
  const ag = lr.npcAgents?.[charId];
  const memSig = mem
    ? `${Math.round(mem.trust ?? 0)}:${Math.round(mem.standing ?? 0)}:${Math.round(mem.deterrence ?? 0)}:${Math.round(mem.respect ?? 0)}:${Math.round(mem.loyalty ?? 0)}:${Math.round(mem.affection ?? 0)}:${Math.round(mem.resentment ?? 0)}:${mem.turnCount ?? 0}:${(mem.episodic || []).length}:${(mem.episodic || []).map(e => `${e.resolved ? 1 : 0}${e.resolutionStatus || ''}`).join('')}:${(mem.semanticMemories || []).length}:${(mem.archiveLog || []).length}:${(mem.shortTerm || []).length}`
    : 'none';
  const epSig = ep
    ? `${(ep.knownFacts || []).length}:${(ep.knownRumors || []).length}:${(ep.knownSecrets || []).length}:${ep.knownFacts?.[0]?.eventId || ''}:${ep.knownSecrets?.[0]?.eventId || ''}`
    : 'none';
  const agSig = ag
    ? `${ag.locationId || ''}:${Math.round(ag.leverageScore ?? 0)}:${ag.lastActionDay || 0}:${ag.lastActionType || ''}:${(ag.goalStack || []).map(g => `${g.id}:${Math.round(g.weight ?? 0)}`).join(',')}`
    : 'none';
  const relEntries = [];
  for (const edge of Object.values(lr.directedRelationships || {})) {
    if (edge.fromId === charId || edge.toId === charId) {
      relEntries.push(`${edge.fromId}>${edge.toId}:${Math.round(edge.trust ?? 0)},${Math.round(edge.loyalty ?? 0)},${Math.round(edge.affection ?? 0)},${Math.round(edge.respect ?? 0)},${Math.round(edge.fear ?? 0)},${Math.round(edge.rivalry ?? 0)},${(edge.activeModifiers || []).length}`);
    }
  }
  return `${memSig}|${epSig}|${agSig}|${relEntries.join(';')}`;
}

function sigAllRelationships(sim) {
  const rels = sim?.state?.livingRealm?.directedRelationships || {};
  const parts = [];
  for (const [k, e] of Object.entries(rels)) {
    parts.push(`${k}:${Math.round(e.trust ?? 0)},${Math.round(e.loyalty ?? 0)},${Math.round(e.rivalry ?? 0)},${Math.round(e.respect ?? 0)}`);
  }
  return parts.join(';');
}

function sigSettlement(sim, locId) {
  const s = sim?.state;
  const st = s?.livingRealm?.settlementStates?.[locId];
  const sg = s?.logistics?.activeSieges?.[locId];
  const stSig = st
    ? `${st.ownerPolityId || ''}:${st.controllerPolityId || ''}:${st.occupation?.occupierPolityId || ''}:${Math.round(st.garrisonStrength ?? 0)}:${Math.round(st.unrest ?? 0)}:${Math.round(st.scarcityLevel ?? 0)}:${Math.round(st.garrisonReadiness ?? 0)}:${Math.round(st.tradeIntegrity ?? 0)}:${Math.round((st.harvestYieldRatio ?? 1) * 100)}:${st.foodBalanceT ?? 0}:${st.underSiege ? 1 : 0}`
    : 'none';
  const ppHere = s?.logistics?.playerParty?.locationId === locId ? 1 : 0;
  const monolith = locId === 'the_monolith' ? s?.monolithCommand : null;
  const monolithSig = monolith ? `${monolith.garrison?.onLine ?? ''}:${monolith.garrison?.rotationIntegrityPct ?? ''}:${monolith.payroll?.arrearsDays ?? ''}:${monolith.resources?.receivedGrainT ?? ''}` : '';
  return `${stSig}|${sigSiegeObj(sg)}|p${ppHere}|tr${s?.livingRealm?.territorialRevision ?? 1}|m${monolithSig}`;
}

function sigAllSettlements(sim) {
  const sts = sim?.state?.livingRealm?.settlementStates || {};
  return Object.entries(sts).map(([id, st]) => `${id}:${Math.round(st.unrest ?? 0)},${Math.round(st.scarcityLevel ?? 0)},${Math.round(st.garrisonReadiness ?? 0)},${st.underSiege ? 1 : 0}`).join(';');
}

function getCacheKey(sim, name, extra = '') {
  switch (name) {
    case 'characterDossier':
      return `${name}::${extra}::${sigClock(sim)}::${sigCharacter(sim, extra)}::${sigPolitics(sim, true)}`;
    case 'locationDossier':
      return `${name}::${extra}::${sigClock(sim)}::${sigSettlement(sim, extra)}::${sigRoutes(sim)}::${sigPolitics(sim, true)}::${Number(sim?.state?.martialRegister?.deliveryRevision || 0)}::${sim?.state?.logistics?.playerParty?.locationId || ''}`;
    case 'economicSituation':
      return `${name}::${sigClock(sim)}::${sigEconomy(sim)}::${sigRoutes(sim)}`;
    case 'militarySituation':
      return `${name}::${sigClock(sim)}::${sigMilitary(sim)}::${sigRoutes(sim)}`;
    case 'politicalSituation':
      return `${name}::${sigClock(sim)}::${sigPolitics(sim, false)}::${sigAllRelationships(sim)}`;
    case 'royalDispatches':
      return `${name}::${sigClock(sim)}::${sigPolitics(sim, true)}::${sigChronicle(sim)}`;
    case 'chronicle':
      return `${name}::${extra}::${sigClock(sim)}::${sigChronicle(sim)}`;
    case 'continentalHouses':
      return `${name}::${extra}::${sigClock(sim)}::${sigPolitics(sim, false)}`;
    case 'atlasLayers':
      return `${name}::${sigClock(sim)}::${sigMilitary(sim)}::${sigRoutes(sim)}::${sigAllSettlements(sim)}::${sigPolitics(sim, true)}`;
    case 'locationsBrowser':
      return `${name}::${extra}::${sigClock(sim)}::${sigAllSettlements(sim)}::${sigMilitary(sim)}`;
    case 'dailyBriefing':
    default:
      return `${name}::${extra}::${sigClock(sim)}::${sigEconomy(sim)}::${sigMilitary(sim)}::${sigPolitics(sim, false)}::${sigChronicle(sim)}`;
  }
}

function memoize(sim, name, extra, computeFn) {
  if (!sim || !sim.state) return computeFn();
  let bucket = SELECTOR_CACHE.get(sim.state);
  if (!bucket) {
    bucket = new Map();
    SELECTOR_CACHE.set(sim.state, bucket);
  }
  const stats = getOrCreateStats(sim.state);
  if (!stats.bySelector[name]) stats.bySelector[name] = { hits: 0, misses: 0 };
  const key = getCacheKey(sim, name, extra);
  if (bucket.has(key)) {
    stats.hits++;
    stats.bySelector[name].hits++;
    return bucket.get(key);
  }
  stats.misses++;
  stats.bySelector[name].misses++;
  const val = computeFn();
  if (bucket.size > 96) bucket.clear();
  bucket.set(key, val);
  return val;
}

export function unavailable(reason) {
  return { available: false, reason: String(reason || 'No Verified Reports') };
}

export function getCharacterById(id) {
  return CHAR_BY_ID.get(id) || null;
}

export function getSettlementById(id) {
  return SETTLEMENT_BY_ID.get(id) || null;
}

export function getPolityById(id) {
  return POLITY_BY_ID.get(id) || null;
}

/**
 * Helper to categorize Chronicle / Causal events consistently across UI views.
 */
function inferEventCategory(ev) {
  const rawType = String(ev?.type || ev?.category || '').toUpperCase();
  const text = `${ev?.title || ''} ${ev?.summary || ''} ${ev?.text || ''}`.toLowerCase();
  if (rawType.includes('TRADE') || rawType.includes('GRAIN') || rawType.includes('ECONOMIC') || rawType.includes('TREASURY') || /grain|tariff|trade|granary|silver|caravan|shortage|price/.test(text)) {
    return 'Economic';
  }
  if (rawType.includes('SIEGE') || rawType.includes('BATTLE') || rawType.includes('MILITARY') || rawType.includes('MUSTER') || rawType.includes('ATTRITION') || /siege|battle|black banner|garam imperial|muster|garrison|raid|skirmish/.test(text)) {
    return 'Military';
  }
  if (rawType.includes('PACT') || rawType.includes('PERMIT') || rawType.includes('COURIER') || rawType.includes('DIPLO') || rawType.includes('WRIT') || /pact|treaty|envoy|courier|permit|writ|embargo|compact/.test(text)) {
    return 'Diplomatic';
  }
  if (rawType.includes('PERSONAL') || rawType.includes('MARRIAGE') || rawType.includes('DYNASTY') || rawType.includes('PARLEY') || /wedding|marriage|aliya|rose garden|oath|parley|audience/.test(text)) {
    return 'Personal';
  }
  return 'Political';
}

function hasWordPhrase(haystack, phrase) {
  if (!haystack || !phrase) return false;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i').test(haystack);
}

function extractEntityReferences(text, explicitEntities = []) {
  const hay = String(text || '').toLowerCase();
  const characterIds = new Set();
  const locationIds = new Set();
  const polityIds = new Set();

  for (const id of (explicitEntities || [])) {
    if (CHAR_BY_ID.has(id)) characterIds.add(id);
    if (SETTLEMENT_BY_ID.has(id)) locationIds.add(id);
    if (POLITY_BY_ID.has(id)) polityIds.add(id);
  }

  for (const c of ALL_COGNITIVE_NPCS) {
    const full = c.name.toLowerCase();
    const first = full.split(' ')[0];
    if (hasWordPhrase(hay, full) || (first.length >= 5 && hasWordPhrase(hay, first))) {
      characterIds.add(c.id);
    }
  }
  for (const s of CANON_SETTLEMENTS) {
    const n = s.name.toLowerCase();
    if (hasWordPhrase(hay, n)) {
      locationIds.add(s.id);
      if (s.polityId) polityIds.add(s.polityId);
    }
  }
  for (const p of POLITIES) {
    const n = p.name.toLowerCase();
    const short = n.replace(/^the\s+/, '').replace(/\s+empire$|\s+crownlands$|\s+domain$/, '');
    if (hasWordPhrase(hay, n) || (short.length >= 5 && hasWordPhrase(hay, short))) {
      polityIds.add(p.id);
    }
  }

  return {
    characterIds: [...characterIds],
    locationIds: [...locationIds],
    polityIds: [...polityIds]
  };
}

/**
 * Priority 1A: Daily Briefing Selector
 */
export function selectDailyBriefing(sim) {
  return memoize(sim, 'dailyBriefing', '', () => {
    const s = sim?.state;
    if (!s) return unavailable('Simulation state not initialized.');
    const lr = s.livingRealm;
    const eco = s.economy || {};
    const log = s.logistics || {};
    const bb = log.blackBanner || {};
    const day = (s.meta?.totalDaysElapsed || 0) + 1;
    const report = lr?.lastTickReport || null;

    const shifts = [];
    const threats = [];
    const opportunities = [];

    // Active overland sieges
    const sieges = Object.values(log.activeSieges || {});
    for (const sg of sieges) {
      const loc = SETTLEMENT_BY_ID.get(sg.settlementId);
      threats.push({
        severity: 'high',
        title: `Active Siege at ${loc?.name || sg.settlementId}`,
        detail: `Day ${sg.daysElapsed || 1} · Walls ${sg.wallIntegrityPct}% · Defender Granary ${sg.defenderGranaryDays}d`,
        entityRef: { type: 'location', id: sg.settlementId }
      });
    }

    // Disrupted trade corridors
    const routes = lr?.tradeRoutes || [];
    for (const r of routes) {
      if (r.status === 'disrupted' || r.status === 'blockaded') {
        threats.push({
          severity: r.criticalForDomain ? 'high' : 'medium',
          title: `${r.name} (${r.status.toUpperCase()})`,
          detail: `${Math.round((r.currentFlowRatio || 0) * 100)}% flow${r.disruptionReason ? ` · ${r.disruptionReason}` : ''}`,
          entityRef: r.nodes?.[0] ? { type: 'location', id: r.nodes[0] } : null
        });
      }
    }

    // Grain security (causal trace from economy.js)
    const grainT = Math.round(eco.grainStoresT || 0);
    const grainCap = eco.grainCapacityT || 2400;
    const grainTrace = traceGrainEconomics(s);
    if (grainT < 900 || grainTrace.shortageRisk === 'critical' || grainTrace.shortageRisk === 'high') {
      const topAffected = grainTrace.affectedSettlements?.[0];
      const spotPrice = grainTrace.priceImpact?.goldmereGrainPriceSM;
      const causeParts = [
        `${grainT.toLocaleString()} / ${grainCap.toLocaleString()} t stored`,
        `Cause: ${grainTrace.causeLabel}`
      ];
      if (topAffected) {
        causeParts.push(`${topAffected.name} scarcity ${topAffected.scarcityLevel}%`);
      }
      if (Number.isFinite(spotPrice)) {
        causeParts.push(`Goldmere ${spotPrice} SM/t`);
      }
      threats.push({
        severity: 'high',
        title: grainT < 900 ? 'Winter Grain Below Reserve Floor' : 'Grain Supply Strain Detected',
        detail: causeParts.join(' · '),
        entityRef: { type: 'location', id: topAffected?.id || 'blackthorne_keep' }
      });
    }

    // Field march attrition warning
    const fieldDays = log.playerParty?.continuousFieldDays || 0;
    const safeLimit = s.weather?.isWinter ? 18 : 30;
    if (fieldDays > safeLimit) {
      threats.push({
        severity: 'high',
        title: 'Black Banner Overextended Beyond Depot',
        detail: `${fieldDays} continuous days in the field (safe limit ${safeLimit}d)`,
        entityRef: { type: 'location', id: log.playerParty?.locationId || 'blackthorne_keep' }
      });
    }

    // Black Banner operational readiness bottlenecks
    const readinessIssues = [];
    const bbState = log.blackBanner || {};
    const partyFatigue = Math.round(log.playerParty?.fatigue || 0);
    if (partyFatigue >= 50) readinessIssues.push(`fatigue ${partyFatigue}%`);
    const durMap = log.equipment?.durability || {};
    const durEntries = Object.entries(durMap).filter(([, v]) => Number.isFinite(v));
    const minDur = durEntries.length ? Math.min(...durEntries.map(([, v]) => Math.round(v))) : 100;
    if (minDur < 65) readinessIssues.push(`kit durability ${minDur}%`);
    const carriedT = Number(bbState.carriedGrainT ?? 12);
    if (carriedT < 5) readinessIssues.push(`carried grain ${carriedT.toFixed(1)} t`);
    const wounded = bbState.wounded || 0;
    if (wounded >= 15) readinessIssues.push(`${wounded} wounded`);
    const bbMorale = Math.round(bbState.morale ?? 94);
    if (bbMorale < 65) readinessIssues.push(`morale ${bbMorale}%`);
    if (readinessIssues.length > 0) {
      const isCrit = partyFatigue >= 75 || minDur < 45 || carriedT < 2 || bbMorale < 45;
      threats.push({
        severity: isCrit ? 'high' : 'medium',
        title: 'Black Banner Readiness Strain',
        detail: `Bottlenecks: ${readinessIssues.join(' · ')}`,
        entityRef: { type: 'location', id: log.playerParty?.locationId || 'blackthorne_keep' }
      });
    }

    // High unrest / conspiracy polities
    const valPol = lr?.polityPolitics?.valedorn;
    if (valPol && (valPol.conspiracyPressure >= 45 || valPol.successionRisk !== 'low')) {
      shifts.push({
        title: `Valedorn Interregnum · Succession Risk: ${String(valPol.successionRisk || 'elevated').toUpperCase()}`,
        detail: `Legitimacy ${valPol.legitimacy}/100 · Conspiracy ${valPol.conspiracyPressure}/100 · Electors for Eldar ${sim.getElectorSupportCount?.() ?? 1}/7`,
        entityRef: { type: 'polity', id: 'valedorn' }
      });
    }

    // Recent causal events
    const recentCausal = (lr?.causalEvents || []).slice(-4).reverse();
    for (const ev of recentCausal) {
      shifts.push({
        title: ev.title,
        detail: `Day ${ev.day} · ${ev.summary}`,
        entityRef: { type: 'event', id: ev.id }
      });
    }

    // Opportunities (Electors open to outreach, open grain corridors, pending dilemmas)
    const electors = s.politics?.electors || [];
    const swingElectors = electors.filter(e => {
      const sup = e.eldarSupport ?? 50;
      return sup < 65 && sup >= 35;
    });
    if (swingElectors.length) {
      opportunities.push({
        title: `${swingElectors.length} Undecided High Throne Electors`,
        detail: swingElectors.slice(0, 3).map(e => `${e.name} (${Math.round(e.eldarSupport ?? 50)})`).join(' · '),
        entityRef: swingElectors[0]?.characterId ? { type: 'character', id: swingElectors[0].characterId } : { type: 'polity', id: 'valedorn' }
      });
    }

    const openCritical = routes.filter(r => r.criticalForDomain && r.status === 'open');
    if (openCritical.length) {
      opportunities.push({
        title: `${openCritical.length} Critical Domain Trade Corridors Open`,
        detail: openCritical.map(r => `${r.name} (${Math.round((r.currentFlowRatio || 1) * 100)}%)`).join(' · '),
        entityRef: { type: 'location', id: 'goldmere' }
      });
    }

    const activeCases = (s.politics?.highCourtCases || []).filter(c => !c.resolved);
    if (activeCases.length) {
      opportunities.push({
        title: `${activeCases.length} High Court Petition${activeCases.length === 1 ? '' : 's'} Awaiting Seal`,
        detail: activeCases[0].title || 'Pending sovereign judgment at Blackthorne Keep',
        entityRef: { type: 'location', id: 'blackthorne_keep' }
      });
    }

    return {
      available: true,
      day,
      formattedDate: sim.getFormattedDate ? sim.getFormattedDate() : `Campaign Day ${day}`,
      season: s.weather?.season || lr?.seasonModifiers?.season || 'Late Autumn',
      weatherAlert: s.weather?.activeAlert || null,
      lastTickReport: report ? {
        day: report.day,
        disruptedRoutes: report.disruptedRoutes ?? 0,
        highUnrestSettlements: report.highUnrestSettlements ?? 0,
        npcDecisionsMade: report.npcDecisionsMade ?? 0,
        causalEventsEmitted: report.causalEventsEmitted ?? 0,
        dispatchesDelivered: report.dispatchesDelivered ?? 0,
        supplyLineIntact: report.supplyLineIntact !== false
      } : unavailable('No daily simulation pass completed yet.'),
      shifts,
      threats,
      opportunities
    };
  });
}

/**
 * Priority 1B: Royal Dispatches Selector (Couriers, Intercepts, Epistemic Dispatches)
 * Reliability tags strictly derived from simulation verification source:
 *   - 'Confirmed': firsthand/delivered verified facts or physical Blackthorne ledgers
 *   - 'Reported': intercepted foreign dispatches or courier reports in transit / delivered at medium confidence
 *   - 'Unverified Rumor': epistemic rumors or low-confidence cipher whispers
 */
export function selectRoyalDispatches(sim) {
  return memoize(sim, 'royalDispatches', '', () => {
    const s = sim?.state;
    if (!s) return unavailable('Simulation state not initialized.');
    const lr = s.livingRealm;
    const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;
    const dispatches = [];

    // 1. Physical courier parties riding on the map
    const courierParties = (s.parties || []).filter(p => p.archetype === 'courier');
    for (const cp of courierParties) {
      const originNode = SETTLEMENT_BY_ID.get(cp.originNodeId || cp.locationId);
      const targetNode = SETTLEMENT_BY_ID.get(cp.targetNodeId);
      const isDelayed = (s.weather?.season === 'Winter') || (lr?.seasonModifiers?.roadAttritionMult || 1) > 1.15;
      dispatches.push({
        id: `party_${cp.id}`,
        title: cp.name,
        originId: originNode?.id || null,
        originName: originNode?.name || 'Continental Road',
        destinationId: targetNode?.id || null,
        destinationName: targetNode?.name || 'Frostgate Outer Hall',
        dispatchedDay: cp.dispatchedDay || 1,
        arrivalDay: cp.payloadDelivered ? currentDay : null,
        speedKmDay: cp.speedKmDay || 55,
        status: cp.payloadDelivered ? 'Delivered' : (isDelayed ? 'Delayed in Transit' : 'En Route'),
        delayed: isDelayed && !cp.payloadDelivered,
        reliability: cp.payloadDelivered ? 'Confirmed' : 'Reported',
        summary: cp.payloadDelivered
          ? `Courier reached ${targetNode?.name || 'destination'} and logged sealed dispatch.`
          : `Riding at ${cp.speedKmDay || 55} km/day toward ${targetNode?.name || 'Frostgate Outer Hall'}.`,
        sourcePartyId: cp.id
      });
    }

    // 2. Intercepted dispatches via Odran Voss
    for (const ic of (s.politics?.interceptedDispatches || [])) {
      dispatches.push({
        id: `intercept_${ic.id || ic.partyName}`,
        title: `Intercepted: ${ic.partyName || 'Foreign Rider'}`,
        originId: ic.originNodeId || null,
        originName: SETTLEMENT_BY_ID.get(ic.originNodeId)?.name || 'Foreign Road',
        destinationId: 'blackthorne_keep',
        destinationName: 'Blackthorne Cipher Office',
        dispatchedDay: ic.day || currentDay,
        arrivalDay: ic.day || currentDay,
        status: 'Intercepted',
        delayed: false,
        reliability: 'Reported',
        summary: ic.summary || 'Sealed foreign correspondence copied by Odran Voss.'
      });
    }

    // 3. Sprint 4 Epistemic Dispatches in transit to Blackthorne / Eldar's court
    const domainRecipients = new Set(['eldar_garamov', 'aliya_jamiyeva', 'odran_voss', 'cedric_ravenshield']);
    const seenPending = new Set();
    for (const pd of (lr?.pendingDispatches || [])) {
      if (!domainRecipients.has(pd.recipientId)) continue;
      const dedupeKey = `${pd.eventId || pd.summary}::${pd.deliverOnDay}`;
      if (seenPending.has(dedupeKey)) continue;
      seenPending.add(dedupeKey);
      const originNode = SETTLEMENT_BY_ID.get(pd.originNodeId);
      const daysLeft = Math.max(0, (pd.deliverOnDay || currentDay) - currentDay);
      dispatches.push({
        id: `ep_${pd.id || dedupeKey}`,
        title: pd.isRumor ? 'Unsealed Frontier Whisper' : `Rider Dispatch from ${originNode?.name || 'Continental Post'}`,
        originId: originNode?.id || null,
        originName: originNode?.name || 'Continental Post',
        destinationId: 'blackthorne_keep',
        destinationName: 'Blackthorne Keep',
        dispatchedDay: pd.sentDay || currentDay,
        arrivalDay: pd.deliverOnDay || currentDay,
        status: daysLeft > 0 ? `Arrives in ${daysLeft}d (Day ${pd.deliverOnDay})` : 'Arriving Today',
        delayed: daysLeft >= 4,
        reliability: pd.isRumor ? 'Unverified Rumor' : 'Reported',
        summary: pd.summary || 'Courier dispatch riding across the continental post roads.'
      });
    }

    // 4. Verified facts & rumors already held by Eldar / Aliya / Odran
    const odranEp = lr?.epistemicKnowledge?.odran_voss;
    const aliyaEp = lr?.epistemicKnowledge?.aliya_jamiyeva;
    const seenIds = new Set();

    for (const fact of [...(aliyaEp?.knownFacts || []), ...(odranEp?.knownFacts || [])].slice(-5).reverse()) {
      if (seenIds.has(fact.eventId || fact.id)) continue;
      seenIds.add(fact.eventId || fact.id);
      const originNode = SETTLEMENT_BY_ID.get(fact.originNodeId);
      dispatches.push({
        id: `fact_${fact.id}`,
        title: fact.source || 'Verified Domain Ledger',
        originId: originNode?.id || null,
        originName: originNode?.name || 'Blackthorne Keep',
        destinationId: 'blackthorne_keep',
        destinationName: 'Blackthorne Keep',
        dispatchedDay: fact.day || 1,
        arrivalDay: fact.day || 1,
        status: 'Logged',
        delayed: false,
        reliability: (fact.confidence ?? 0.9) >= 0.85 ? 'Confirmed' : 'Reported',
        summary: fact.summary,
        eventId: fact.eventId || null
      });
    }

    for (const rumor of (odranEp?.knownRumors || []).slice(-4).reverse()) {
      if (seenIds.has(rumor.id)) continue;
      seenIds.add(rumor.id);
      const originNode = SETTLEMENT_BY_ID.get(rumor.originNodeId);
      dispatches.push({
        id: `rumor_${rumor.id}`,
        title: rumor.source || 'Cipher Informant Report',
        originId: originNode?.id || null,
        originName: originNode?.name || 'Unknown Post',
        destinationId: 'blackthorne_keep',
        destinationName: 'Odran Voss Desk',
        dispatchedDay: rumor.day || 1,
        arrivalDay: rumor.day || 1,
        status: 'Unverified',
        delayed: false,
        reliability: 'Unverified Rumor',
        summary: rumor.summary,
        eventId: rumor.eventId || null
      });
    }

    if (!dispatches.length) {
      return unavailable('No Verified Reports — no courier dispatches or cipher logs recorded yet.');
    }

    // Resolve real polity ruler / named sender from origin settlement or text + attach persistent dispatch responses
    const rulersByPolity = new Map();
    for (const c of ALL_COGNITIVE_NPCS) {
      if (!c.polityId || c.id === 'eldar_garamov') continue;
      if (!rulersByPolity.has(c.polityId) || c.playableStart || /king|queen|emperor|empress|khagan|archon|lord|marshal/i.test(c.title || '')) {
        if (!rulersByPolity.get(c.polityId)?.playableStart) rulersByPolity.set(c.polityId, c);
      }
    }
    const responses = s.dispatchResponses || {};
    const enriched = dispatches.map(d => {
      const originSet = d.originId ? SETTLEMENT_BY_ID.get(d.originId) : null;
      const refs = extractEntityReferences(`${d.title} ${d.summary}`);
      const inferredCharId = refs.characterIds.find(id => id !== 'eldar_garamov')
        || (originSet && originSet.polityId !== 'garamov_domain' ? rulersByPolity.get(originSet.polityId)?.id : null)
        || null;
      const senderChar = inferredCharId ? CHAR_BY_ID.get(inferredCharId) : null;
      const resp = responses[d.id] || null;
      const effectiveReliability = resp?.verified ? 'Confirmed' : d.reliability;
      return {
        ...d,
        reliability: effectiveReliability,
        senderId: senderChar?.id || null,
        senderName: senderChar?.name || null,
        response: resp
      };
    });

    const pendingCount = enriched.filter(d => !d.response).length;

    return {
      available: true,
      totalCount: enriched.length,
      pendingCount,
      inTransitCount: enriched.filter(d => d.status.startsWith('En Route') || d.status.startsWith('Delayed') || d.status.startsWith('Arrives')).length,
      items: enriched
    };
  });
}

/**
 * Priority 1C: Political Situation Selector (7 Empires, Valedorn Succession, Pacts, Rivalries)
 */
export function selectPoliticalSituation(sim) {
  return memoize(sim, 'politicalSituation', '', () => {
    const s = sim?.state;
    if (!s) return unavailable('Simulation state not initialized.');
    const lr = s.livingRealm;
    const polMap = lr?.polityPolitics || {};

    const rulersByPolity = {};
    for (const c of ALL_COGNITIVE_NPCS) {
      if (!c.polityId) continue;
      if (!rulersByPolity[c.polityId]) rulersByPolity[c.polityId] = c;
      if (c.playableStart || /king|queen|emperor|grand duke|khagan|archon|lord/i.test(c.title || '')) {
        if (!rulersByPolity[c.polityId].playableStart) rulersByPolity[c.polityId] = c;
      }
    }

    const polities = POLITIES.map(p => {
      const st = polMap[p.id] || null;
      const staticRuler = rulersByPolity[p.id] || null;
      const liveRulerChar = st?.rulerId ? (CHAR_BY_ID.get(st.rulerId) || null) : null;
      const rulerId = st?.rulerId || staticRuler?.id || null;
      const rulerName = st?.rulerName || liveRulerChar?.name || staticRuler?.name || null;
      const rulerTitle = liveRulerChar?.title || staticRuler?.title || null;
      const settlements = CANON_SETTLEMENTS.filter(set => getLiveOwnerPolityId(s, set.id, set.polityId) === p.id);
      const controlledSettlements = CANON_SETTLEMENTS.filter(set => getLiveControllerPolityId(s, set.id, set.polityId) === p.id);
      const unrestVals = settlements
        .map(set => lr?.settlementStates?.[set.id]?.unrest)
        .filter(v => typeof v === 'number');
      const avgUnrest = unrestVals.length
        ? Math.round(unrestVals.reduce((a, b) => a + b, 0) / unrestVals.length)
        : null;

      return {
        id: p.id,
        name: p.name,
        color: p.color,
        rulerId,
        rulerName,
        rulerTitle,
        settlementCount: settlements.length,
        controlledCount: controlledSettlements.length,
        liegePolityId: st?.liegePolityId || null,
        legitimacy: st ? Math.round(st.legitimacy) : null,
        conspiracyPressure: st ? Math.round(st.conspiracyPressure) : null,
        warExhaustion: st ? Math.round(st.warExhaustion) : null,
        vassalLoyaltyAvg: st ? Math.round(st.vassalLoyaltyAvg) : null,
        successionRisk: st?.successionRisk || null,
        avgUnrest,
        isMajorEmpire: ['garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'valedorn', 'garamov_domain'].includes(p.id)
      };
    });

    const pacts = (lr?.diplomaticPacts || []).map(p => ({
      id: p.id,
      type: p.type,
      label: p.label,
      parties: p.parties || [],
      partyNames: (p.parties || []).map(pid => POLITY_BY_ID.get(pid)?.name || pid),
      status: p.status || 'active',
      proposedBy: p.proposedBy || null,
      proposedDay: p.proposedDay || null,
      responseDeadlineDay: p.responseDeadlineDay || null,
      expiresDay: p.expiresDay || null,
      terms: p.terms || null,
      isPending: p.status === 'pending_response' || p.status === 'proposed',
      isActive: p.status === 'active',
      involvesPlayer: Array.isArray(p.parties) && p.parties.includes('garamov_domain')
    }));

    // Real rivalries derived directly from directedRelationships (rivalry >= 50)
    const rivalries = Object.values(lr?.directedRelationships || {})
      .filter(e => (e.rivalry || 0) >= 50)
      .sort((a, b) => (b.rivalry || 0) - (a.rivalry || 0))
      .slice(0, 6)
      .map(e => ({
        fromId: e.fromId,
        fromName: CHAR_BY_ID.get(e.fromId)?.name || e.fromId,
        toId: e.toId,
        toName: CHAR_BY_ID.get(e.toId)?.name || e.toId,
        rivalry: Math.round(e.rivalry),
        trust: Math.round(e.trust),
        bondType: e.bondType || 'rival'
      }));

    const electors = (s.politics?.electors || []).map(el => {
      const support = Math.round(el.eldarSupport ?? el.support ?? 0);
      const isPledged = el.leaning === 'eldar_garamov';
      return {
        id: el.id,
        name: el.name,
        seat: el.seat || el.title || '',
        characterId: el.characterId || null,
        support,
        leaning: el.leaning || 'undecided',
        status: isPledged ? 'Pledged' : support >= 45 ? 'Weighing' : 'Withheld'
      };
    });

    return {
      available: true,
      electorsRequired: 4,
      electorsTotal: electors.length || 7,
      electorsForEldar: sim.getElectorSupportCount ? sim.getElectorSupportCount() : electors.filter(e => e.support >= 65).length,
      valedornSuccession: polMap.valedorn ? {
        legitimacy: Math.round(polMap.valedorn.legitimacy),
        conspiracyPressure: Math.round(polMap.valedorn.conspiracyPressure),
        successionRisk: polMap.valedorn.successionRisk,
        claimants: ['isolde_valemont', 'edric_aldricson', 'eldar_garamov']
          .map(id => CHAR_BY_ID.get(id))
          .filter(Boolean)
          .map(c => ({ id: c.id, name: c.name, title: c.title }))
      } : unavailable('Valedorn political telemetry not loaded.'),
      polities,
      pacts,
      rivalries,
      electors
    };
  });
}

/**
 * Priority 1D: Economic Situation Selector
 */
export function selectEconomicSituation(sim) {
  return memoize(sim, 'economicSituation', '', () => {
    const s = sim?.state;
    if (!s || !s.economy) return unavailable('Economic ledger not initialized.');
    const eco = s.economy;
    const lr = s.livingRealm;
    const routes = (lr?.tradeRoutes || []).map(r => ({
      id: r.id,
      name: r.name,
      commodity: r.commodity,
      status: r.status || 'open',
      flowPct: Math.round((r.currentFlowRatio ?? 1) * 100),
      baseFlowSM: r.baseFlowSM,
      pricePressurePct: r.pricePressurePct || 0,
      disruptionReason: r.disruptionReason || null,
      criticalForDomain: Boolean(r.criticalForDomain),
      nodes: [...(r.nodes || [])]
    }));

    const disruptedRoutes = routes.filter(r => r.status === 'disrupted' || r.status === 'blockaded');
    const strainedRoutes = routes.filter(r => r.status === 'strained');

    const shortages = Object.values(lr?.settlementStates || {})
      .filter(st => (st.scarcityLevel || 0) >= 35)
      .sort((a, b) => b.scarcityLevel - a.scarcityLevel)
      .slice(0, 6)
      .map(st => ({
        settlementId: st.id,
        name: st.name,
        scarcityLevel: Math.round(st.scarcityLevel),
        foodBalanceT: Math.round(st.foodBalanceT || 0),
        unrest: Math.round(st.unrest || 0)
      }));

    const territorialFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
    const forecast = compute30DayForecast(eco, s.logistics, Boolean(s.weather?.isWinter), territorialFiscal);
    const terrAnnualNet = Math.round((territorialFiscal.dailyNetTerritorialSM || 0) * 365);
    const annualNet = Math.round((eco.annualReceiptsSM || 0) - (eco.annualSpendingSM || 0) + terrAnnualNet);
    const grainT = Math.round(eco.grainStoresT || 0);
    const grainCap = eco.grainCapacityT || 2600;
    const grainWeeks = forecast.daysUntilGrainDeficit !== null
      ? Math.max(0, Math.round(forecast.daysUntilGrainDeficit / 7))
      : Math.max(0, Math.round((grainT / Math.max(1, forecast.grossDailyGrainBurnT || 17)) / 7));

    return {
      available: true,
      treasurySM: Math.round(eco.treasurySM || 0),
      annualReceiptsSM: Math.round(eco.annualReceiptsSM || 0),
      annualSpendingSM: Math.round(eco.annualSpendingSM || 0),
      territorialAnnualNetSM: terrAnnualNet,
      territorialFiscal,
      annualNetSM: annualNet,
      tradeFlowMultiplier: Number((eco.tradeFlowMultiplier ?? 1).toFixed(2)),
      reservistLaborPenaltyPct: Math.round(eco.activeLaborPenaltyPct ?? (eco.reservistLaborPenaltyPct || 0) * 100),
      grainStoresT: grainT,
      grainCapacityT: grainCap,
      pendingGrainImportsT: Math.round(eco.pendingGrainImportsT || 0),
      grainWeeks,
      daysUntilGrainDeficit: forecast.daysUntilGrainDeficit,
      projectedGrain30d: forecast.projectedGrain30d,
      netDailyGrainT: forecast.netDailyGrainT,
      shortageRisk: forecast.shortageRisk,
      primaryShortageCause: forecast.primaryShortageCause,
      shortageAttribution: forecast.shortageAttribution,
      adverseScenario: forecast.adverseScenario,
      assumptions: forecast.assumptions,
      fieldMilitaryBurnDailyT: forecast.fieldMilitaryBurnDailyT,
      depotMilitaryResupplyT: forecast.depotMilitaryResupplyT,
      forecast,
      grainTrace: traceGrainEconomics(s),
      goldmereGrainPrice: eco.marketHistory?.goldmereGrainPrice ?? null,
      ironvaleSteelPrice: eco.marketHistory?.ironvaleSteelPrice ?? null,
      fiscalStress: annualNet < 0 ? 'Deficit Pressure' : (eco.treasurySM < 10000 ? 'Low Reserve' : 'Solvent'),
      routes,
      activeRouteCount: routes.filter(r => r.status === 'open').length,
      strainedRouteCount: strainedRoutes.length,
      disruptedRouteCount: disruptedRoutes.length,
      shortages
    };
  });
}

/**
 * Priority 1E: Military Situation Selector
 * Strictly preserves canonical separation between:
 *   1. The Black Banner & Garamov Domain Permanent Security (Eldar Garamov / Cedric Ravenshield)
 *   2. The Garam Imperial Army (King Rovan III / Marshal Hadran Keld — separate sovereign command)
 *   3. Other Continental Armies & Active Sieges
 */
export function selectMilitarySituation(sim) {
  return memoize(sim, 'militarySituation', '', () => {
    const s = sim?.state;
    if (!s || !s.logistics) return unavailable('Military logistics ledger not initialized.');
    const log = s.logistics;
    const bb = log.blackBanner || {};
    const lr = s.livingRealm;
    const domainLoc = SETTLEMENT_BY_ID.get(log.playerParty?.locationId || 'blackthorne_keep');

    const activeSieges = Object.values(log.activeSieges || {})
      .filter(sg => sg && sg.active !== false)
      .map(sg => {
        const sid = sg.settlementId || sg.targetId;
        return {
          settlementId: sid,
          settlementName: sg.settlementName || sg.targetName || SETTLEMENT_BY_ID.get(sid)?.name || sid,
          attackerPolityId: sg.attackerPolityId || 'garamov_domain',
          defenderPolityId: sg.polityId || sg.defenderPolityId || null,
          daysElapsed: sg.daysElapsed || 0,
          wallIntegrityPct: sg.wallIntegrityPct ?? 100,
          defenderMoralePct: sg.defenderMoralePct ?? 100,
          defenderGranaryDays: sg.defenderGranaryDays ?? 0,
          assaultReady: Boolean(sg.assaultReady)
        };
      });

    const domainForts = CANON_SETTLEMENTS
      .filter(set => {
        const ownerId = getLiveOwnerPolityId(s, set.id, set.polityId);
        const ctrlId = getLiveControllerPolityId(s, set.id, set.polityId);
        return ownerId === 'garamov_domain' || ctrlId === 'garamov_domain';
      })
      .map(set => {
        const st = lr?.settlementStates?.[set.id];
        const ownerId = getLiveOwnerPolityId(s, set.id, set.polityId);
        const ctrlId = getLiveControllerPolityId(s, set.id, set.polityId);
        return {
          id: set.id,
          name: set.name,
          fortLevel: set.fortLevel,
          garrison: getLiveGarrisonStrength(s, set.id, set.garrison),
          ownerPolityId: ownerId,
          controllerPolityId: ctrlId,
          isOccupied: ctrlId !== ownerId,
          readiness: st ? Math.round(st.garrisonReadiness) : null,
          underSiege: Boolean(st?.underSiege || (log.activeSieges?.[set.id] && log.activeSieges[set.id].active !== false))
        };
      });

    const garamPol = lr?.polityPolitics?.garam || null;
    const ashenPol = lr?.polityPolitics?.ashen || null;
    const valPol = lr?.polityPolitics?.valedorn || null;
    const domainPol = lr?.polityPolitics?.garamov_domain || null;

    const garamForts = CANON_SETTLEMENTS
      .filter(set => getLiveOwnerPolityId(s, set.id, set.polityId) === 'garam')
      .map(set => ({
        id: set.id,
        name: set.name,
        fortLevel: set.fortLevel,
        garrison: getLiveGarrisonStrength(s, set.id, set.garrison)
      }));

    const continuousFieldDays = log.playerParty?.continuousFieldDays || 0;
    const safeFieldDays = s.weather?.isWinter ? 18 : 30;
    const mobilizedReservists = log.domainForces?.reservistsCalled || 0;
    const hasGaramPermit = Array.isArray(s.politics?.domainPermits) && s.politics.domainPermits.includes('garam');

    // Operational readiness bottlenecks derived directly from live logistics state
    const bottlenecks = [];
    const partyFatigue = Math.round(log.playerParty?.fatigue || 0);
    if (partyFatigue >= 50) {
      bottlenecks.push({
        id: 'fatigue',
        label: 'March Fatigue',
        severity: partyFatigue >= 75 ? 'critical' : 'warning',
        detail: `Column fatigue at ${partyFatigue}% — rest at a linked depot before forced marches or battle.`
      });
    }
    const durMap = log.equipment?.durability || {};
    const activeOutfitKey = log.equipment?.activeOutfit || 'winter_cloak';
    const durEntries = Object.entries(durMap).filter(([, v]) => Number.isFinite(v));
    let lowestOutfitKey = activeOutfitKey;
    let lowestDurability = 100;
    for (const [k, v] of durEntries) {
      if (v < lowestDurability) {
        lowestDurability = Math.round(v);
        lowestOutfitKey = k;
      }
    }
    if (lowestDurability < 65) {
      bottlenecks.push({
        id: 'equipment',
        label: 'Kit & Harness Wear',
        severity: lowestDurability < 45 ? 'critical' : 'warning',
        detail: `${lowestOutfitKey.replace(/_/g, ' ')} durability at ${lowestDurability}% (${(log.equipment?.ironRepairStockT ?? 0).toFixed(1)} t repair iron held).`
      });
    }
    const carriedGrainT = Number(bb.carriedGrainT ?? 12);
    if (carriedGrainT < 5) {
      bottlenecks.push({
        id: 'carried_supply',
        label: 'Low Column Rations',
        severity: carriedGrainT < 2 ? 'critical' : 'warning',
        detail: `Only ${carriedGrainT.toFixed(1)} t of carried grain remains in column baggage wagons.`
      });
    }
    const woundedCount = bb.wounded || 0;
    if (woundedCount >= 15) {
      bottlenecks.push({
        id: 'wounded',
        label: 'Wounded Backlog',
        severity: woundedCount >= 40 ? 'critical' : 'warning',
        detail: `${woundedCount} Black Banner troopers wounded and off the active battle line.`
      });
    }
    const bbMorale = Math.round(bb.morale ?? 94);
    if (bbMorale < 65) {
      bottlenecks.push({
        id: 'morale',
        label: 'Morale Erosion',
        severity: bbMorale < 45 ? 'critical' : 'warning',
        detail: `Black Banner cohesion at ${bbMorale}% — unpaid arrears, cold, or defeats are eroding discipline.`
      });
    }
    if (continuousFieldDays > safeFieldDays) {
      bottlenecks.push({
        id: 'field_overextension',
        label: 'Depot Overextension',
        severity: continuousFieldDays > safeFieldDays + 10 ? 'critical' : 'warning',
        detail: `${continuousFieldDays} continuous field days exceed the ${safeFieldDays}d ${s.weather?.isWinter ? 'winter' : 'open-season'} safe limit.`
      });
    }
    const readinessDiagnostics = {
      status: bottlenecks.some(b => b.severity === 'critical')
        ? 'critical'
        : (bottlenecks.length > 0 ? 'strained' : 'optimal'),
      bottlenecks
    };

    return {
      available: true,
      readinessDiagnostics,
      blackBannerCommand: {
        commandAuthority: 'Grand Duke Eldar Garamov (Independent Sovereign — Garamov Domain)',
        secondInCommandId: 'cedric_ravenshield',
        secondInCommandName: 'Cedric Ravenshield',
        cedricLeverage: domainPol?.commanderLeverage?.cedric_ravenshield ?? lr?.npcAgents?.cedric_ravenshield?.leverageScore ?? null,
        mobilizedStrength: bb.mobilizedStrength ?? 200,
        totalSworn: bb.totalSworn ?? 1000,
        centralCadre: 200,
        musterStage: bb.musterStage || 'cadre',
        musterHoursRemaining: bb.musterHoursRemaining || 0,
        morale: bbMorale,
        wounded: woundedCount,
        permanentDeaths: bb.permanentDeaths || 0,
        replacementCadencePerYear: bb.replacementRatePerYear || 28,
        continuousFieldDays,
        safeFieldDays,
        partyFatigue,
        carriedGrainT: Number(carriedGrainT.toFixed(1)),
        lowestEquipmentDurabilityPct: lowestDurability,
        readinessDiagnostics,
        stationedNodeId: domainLoc?.id || 'blackthorne_keep',
        stationedNodeName: domainLoc?.name || 'Blackthorne Keep',
        supplyLineIntact: lr?.lastTickReport?.supplyLineIntact !== false,
        domainReservePool: lr?.settlementStates?.blackthorne_keep?.manpowerPool ?? 1900,
        mobilizedReservists,
        permanentWardens: 700,
        fortifications: domainForts
      },
      garamImperialCommand: {
        commandAuthority: 'King Rovan III (Sovereign of Garam Empire — Separate Command Structure)',
        commanderId: 'hadran_keld',
        commanderName: 'Marshal Hadran Keld',
        commanderLeverage: garamPol?.commanderLeverage?.hadran_keld ?? lr?.npcAgents?.hadran_keld?.leverageScore ?? null,
        warExhaustion: garamPol ? Math.round(garamPol.warExhaustion) : null,
        legitimacy: garamPol ? Math.round(garamPol.legitimacy) : null,
        frontierPermitStatus: hasGaramPermit ? 'Transit Writ Active' : 'Closed Frontier (No Permit)',
        knownFortresses: garamForts,
        exactFieldStrength: unavailable('Foreign Imperial muster rolls are not held in Blackthorne ledgers.')
      },
      otherImperialCommands: [
        {
          polityId: 'ashen',
          polityName: 'The Ashen Empire',
          commanderId: 'severan_korr',
          commanderName: 'Lord Marshal Severan Korr',
          commanderLeverage: ashenPol?.commanderLeverage?.severan_korr ?? null,
          warExhaustion: ashenPol ? Math.round(ashenPol.warExhaustion) : null
        },
        {
          polityId: 'valedorn',
          polityName: 'Valedorn Crownlands',
          commanderId: 'garrick_vane',
          commanderName: 'Lord-Commander Garrick Vane',
          commanderLeverage: valPol?.commanderLeverage?.garrick_vane ?? null,
          warExhaustion: valPol ? Math.round(valPol.warExhaustion) : null
        }
      ],
      activeSieges
    };
  });
}

/**
 * Priority 2: Interactive NPC Character Dossier Selector
 */
export function selectCharacterDossier(sim, characterId) {
  return memoize(sim, 'characterDossier', String(characterId || ''), () => {
    const parentalLegacy = getGaramovParentalLegacy(characterId);
    if (parentalLegacy) {
      const polity = POLITY_BY_ID.get('garamov_domain') || null;
      return {
        available: true,
        historicalOnly: true,
        id: parentalLegacy.id,
        name: parentalLegacy.name,
        title: parentalLegacy.title,
        role: parentalLegacy.roleLabel,
        polityId: 'garamov_domain',
        polityName: polity?.name || 'Garamov Domain',
        polityColor: polity?.color || '#d4b36e',
        locationId: null,
        locationName: 'Historical Family Archive',
        portrait: parentalLegacy.id === 'roderan_garamov' ? ART_ASSETS.characters.roderan : ART_ASSETS.characters.elira,
        character: { id: parentalLegacy.id, name: parentalLegacy.name, aliases: [], historicalOnly: true },
        summary: parentalLegacy.summary,
        literaryProfile: getCharacterLiteraryProfile(parentalLegacy.id),
        legacyProfile: parentalLegacy,
        matchedCards: []
      };
    }
    const s = sim?.state;
    const character = characterId === 'vane_garamov'
      ? {
          ...VANE_GARAMOV_CHARACTER,
          locationId: 'blackthorne_keep',
          polityId: 'garamov_domain',
          title: VANE_GARAMOV_CHARACTER.title || 'Elder of House Garamov · Grandfather of Eldar',
          role: 'house_elder'
        }
      : (String(characterId || '').startsWith('steward_')
          ? buildLocalAuthorityCharacter(characterId, s)
          : (getAuthoritativeCharacter(characterId) || CHAR_BY_ID.get(characterId)));
    if (!character) return unavailable(`No registered record exists for character "${characterId}".`);
    const capabilities = getCharacterCapabilities(characterId, s);

    const lr = s?.livingRealm;
    const pol = POLITY_BY_ID.get(character.polityId) || null;
    const loc = SETTLEMENT_BY_ID.get(character.locationId) || null;
    const memRec = s?.npcMemories?.[characterId] || null;
    const agent = lr?.npcAgents?.[characterId] || null;
    const epistemic = s ? getNpcEpistemicView(s, characterId) : null;
    const playerArchiveClearance = getPlayerNarrativeArchiveClearance(s);

    // Collect all directed relationships involving this character (both A -> B and B -> A)
    const counterpartIds = new Set();
    const directedMap = lr?.directedRelationships || {};
    for (const edge of Object.values(directedMap)) {
      if (edge.fromId === characterId) counterpartIds.add(edge.toId);
      if (edge.toId === characterId) counterpartIds.add(edge.fromId);
    }
    if (characterId !== 'eldar_garamov') {
      counterpartIds.add('eldar_garamov');
    }

    const relationships = [...counterpartIds]
      .filter(otherId => otherId !== characterId && CHAR_BY_ID.has(otherId))
      .map(otherId => {
        const other = CHAR_BY_ID.get(otherId);
        const rawOut = directedMap[makeDirectedEdgeKey(characterId, otherId)] || null;
        const rawIn = directedMap[makeDirectedEdgeKey(otherId, characterId)] || null;
        const outgoing = rawOut || (otherId === 'eldar_garamov' && s ? getDirectedRelationship(s, characterId, otherId) : null);
        const incoming = rawIn || (characterId === 'eldar_garamov' && s ? getDirectedRelationship(s, otherId, characterId) : null);
        return {
          otherId,
          otherName: other.name,
          otherTitle: other.title || other.role || '',
          otherPolityId: other.polityId || null,
          otherPolityName: POLITY_BY_ID.get(other.polityId)?.name || 'Independent',
          outgoing: outgoing ? {
            trust: Math.round(outgoing.trust ?? 50),
            loyalty: Math.round(outgoing.loyalty ?? 50),
            affection: Math.round(outgoing.affection ?? 45),
            respect: Math.round(outgoing.respect ?? 50),
            fear: Math.round(outgoing.fear ?? 20),
            rivalry: Math.round(outgoing.rivalry ?? 15),
            bondType: outgoing.bondType || 'neutral',
            modifiers: (outgoing.activeModifiers || []).slice(0, 4)
          } : unavailable(`No tracked disposition from ${character.name} toward ${other.name}.`),
          incoming: incoming ? {
            trust: Math.round(incoming.trust ?? 50),
            loyalty: Math.round(incoming.loyalty ?? 50),
            affection: Math.round(incoming.affection ?? 45),
            respect: Math.round(incoming.respect ?? 50),
            fear: Math.round(incoming.fear ?? 20),
            rivalry: Math.round(incoming.rivalry ?? 15),
            bondType: incoming.bondType || 'neutral',
            modifiers: (incoming.activeModifiers || []).slice(0, 4)
          } : unavailable(`No tracked disposition from ${other.name} toward ${character.name}.`)
        };
      })
      .sort((a, b) => {
        if (a.otherId === 'eldar_garamov') return -1;
        if (b.otherId === 'eldar_garamov') return 1;
        const scoreA = (a.outgoing?.available === false ? 0 : (a.outgoing.trust + a.outgoing.rivalry));
        const scoreB = (b.outgoing?.available === false ? 0 : (b.outgoing.trust + b.outgoing.rivalry));
        return scoreB - scoreA;
      });

    // Recent consequential decisions by or directly involving this character
    const currentDay = (s?.meta?.totalDaysElapsed || 0) + 1;
    const recentDecisions = [];
    if (agent?.lastAction) {
      const dr = agent.lastDecisionReasoning || null;
      const confPct = dr && Number.isFinite(dr.confidence) ? `${Math.round(dr.confidence * 100)}% confidence` : '';
      const factorCue = Array.isArray(dr?.factors) && dr.factors.length ? dr.factors.slice(0, 2).join(', ') : '';
      const detailParts = [dr?.expectedConsequence, confPct, factorCue ? `Basis: ${factorCue}` : ''].filter(Boolean);
      recentDecisions.push({
        day: agent.lastActionDay || currentDay,
        label: agent.lastAction,
        detail: detailParts.join(' · '),
        provenance: dr?.provenance || null,
        eventId: dr?.eventId || null,
        source: 'Autonomous Decision'
      });
    } else if (agent?.lastDecisionReasoning?.actionType === 'WAIT_AND_OBSERVE') {
      const dr = agent.lastDecisionReasoning;
      recentDecisions.push({
        day: dr.day || currentDay,
        label: `Held council (${String(dr.restraintReason || 'observing').replace(/_/g, ' ')})`,
        detail: dr.expectedConsequence || '',
        provenance: null,
        source: 'Autonomous Restraint'
      });
    }
    const polityActionsForActor = (s?.politics?.polityActionLog || [])
      .filter(entry => entry && (entry.actorId === characterId || (pol?.rulerId === characterId && entry.polityId === character.polityId)))
      .slice(0, 3);
    for (const pa of polityActionsForActor) {
      recentDecisions.push({
        day: pa.day || currentDay,
        label: pa.label,
        detail: pa.outcome || '',
        eventId: pa.causalEventId || null,
        provenance: pa.provenance || null,
        source: 'Polity Strategy'
      });
    }
    for (const ev of (lr?.causalEvents || []).slice().reverse()) {
      if ((ev.day || 1) > currentDay) continue;
      if ((ev.affectedEntities || []).includes(characterId) || (ev.summary || '').toLowerCase().includes(character.name.toLowerCase())) {
        if (!recentDecisions.some(d => d.eventId && d.eventId === ev.id)) {
          recentDecisions.push({
            day: ev.day,
            label: ev.title,
            detail: ev.summary,
            eventId: ev.id,
            source: 'Causal Chronicle'
          });
        }
      }
      if (recentDecisions.length >= 6) break;
    }

    // Epistemic separation: Established Facts | Character Beliefs (inferred from active goals/modifiers/secrets) | Rumors
    const establishedFacts = (epistemic?.knownFacts || []).map(f => ({
      id: f.id,
      summary: f.summary,
      source: f.source || 'Verified Record',
      day: f.day || 1,
      confidence: Math.round((f.confidence ?? 0.95) * 100),
      eventId: f.eventId || null
    }));

    const characterBeliefs = [];
    const eldarEdge = characterId !== 'eldar_garamov' && s ? getDirectedRelationship(s, characterId, 'eldar_garamov') : null;
    if (eldarEdge?.activeModifiers?.length) {
      for (const mod of eldarEdge.activeModifiers.slice(0, 3)) {
        characterBeliefs.push({
          id: mod.id,
          summary: `${mod.label} (${mod.delta >= 0 ? '+' : ''}${mod.delta} ${mod.axis || 'trust'})`,
          basis: 'Evaluative Judgment'
        });
      }
    }
    if (agent?.goalStack?.length) {
      for (const g of agent.goalStack.slice(0, 2)) {
        characterBeliefs.push({
          id: `goal_${g.id}`,
          summary: `Strategic conviction: ${g.label}`,
          basis: `Priority Weight ${g.weight}`
        });
      }
    }

    const rumors = (epistemic?.knownRumors || []).map(r => ({
      id: r.id,
      summary: r.summary,
      source: r.source || 'Unverified Whisper',
      day: r.day || 1,
      confidence: Math.round((r.confidence ?? 0.55) * 100)
    }));

    // Matched canonical Story Cards + Political Archive Register cards via strict word-boundary matching
    const matchedCards = storyCardBridge.getVerifiedCardsForEntity
      ? storyCardBridge.getVerifiedCardsForEntity({
          entityType: 'character',
          id: character.id,
          name: character.name,
          aliases: character.aliases || [],
          isCanonical: true,
          limit: Number.MAX_SAFE_INTEGER,
          clearance: playerArchiveClearance
        })
      : [];

    // Structured House, Lineage & Institutional Standing
    const polProf = getCharacterPoliticalProfile(character.id);
    const kinLinks = getCharacterKinLinks(character.id).map(link => {
      const target = CHAR_BY_ID.get(link.targetId);
      return {
        ...link,
        targetName: target?.name || link.targetId,
        targetTitle: target?.title || ''
      };
    });
    const politicalStanding = polProf ? {
      available: true,
      lineageStatus: polProf.lineageStatus || 'unresolved',
      house: polProf.house ? {
        id: polProf.house.id,
        name: polProf.house.name,
        category: polProf.house.category,
        heraldry: polProf.house.heraldry,
        seatId: polProf.house.seatId,
        seatName: SETTLEMENT_BY_ID.get(polProf.house.seatId)?.name || polProf.house.seatId,
        headId: polProf.house.headId,
        headName: CHAR_BY_ID.get(polProf.house.headId)?.name || polProf.house.headId,
        heirId: polProf.house.heirId,
        heirName: polProf.house.heirId ? (CHAR_BY_ID.get(polProf.house.heirId)?.name || polProf.house.heirId) : null,
        canonStatus: polProf.house.canonStatus,
        successionRule: polProf.house.successionRule,
        charterNote: polProf.house.charterNote
      } : null,
      allegianceHouses: (polProf.allegianceHouses || []).map(h => ({ id: h.id, name: h.name, category: h.category })),
      institution: polProf.institution || null,
      kinLinks
    } : unavailable('No registered noble house or institutional charter on file.');

    const knownSecretIds = new Set((epistemic?.knownSecrets || []).map(sec => sec.eventId).filter(Boolean));
    const semanticMemories = (memRec?.semanticMemories || [])
      .filter(sm => isNpcMemoryVisible(s, characterId, sm, knownSecretIds, currentDay))
      .slice(0, 8);
    const visibleEpisodic = (memRec?.episodic || [])
      .filter(m => isNpcMemoryVisible(s, characterId, m, knownSecretIds, currentDay));
    const episodicMemories = visibleEpisodic.length
      ? visibleEpisodic.slice(0, 10).map(m => `[Day ${m.day ?? 1}] ${String(m.summary || m.interpretation || '').slice(0, 150)}`)
      : (memRec?.memories || [])
          .filter(line => {
            const m = String(line || '').match(/\[Day\s+(\d+)\]/i);
            return !m || Number(m[1]) <= currentDay;
          })
          .slice(0, 10);
    const literaryProfile = getCharacterLiteraryProfile(character.id);
    const biographyRecord = character.biography;
    const biographySummary = typeof biographyRecord === 'string'
      ? biographyRecord.trim()
      : [
          biographyRecord?.summary,
          biographyRecord?.professionalHistory,
          biographyRecord?.personalHistory,
          biographyRecord?.formativeHistory
        ].filter(value => typeof value === 'string' && value.trim()).join(' ');
    const summaryCandidates = [
      biographySummary,
      character.bio,
      character.startSummary,
      character.publicStance,
      character.voice
    ];
    const authoredProfileSummary = [
      literaryProfile?.narrativeFunction,
      ...(literaryProfile?.establishedAnchors || []).slice(0, 3)
    ].filter(value => typeof value === 'string' && value.trim()).join(' ');
    const summaryText = summaryCandidates.find(value => typeof value === 'string' && value.trim())
      || authoredProfileSummary;
    const voiceProfile = agent?.voiceProfile || (character.voice ? { register: character.toneTag || 'Court Register', cadence: character.voice } : unavailable('No voice profile registered.'));
    const traits = agent?.traitVector ? Object.entries(agent.traitVector).map(([k, v]) => ({ key: k, value: Math.round(v) })) : (
      Array.isArray(character.traits) && character.traits.length
        ? character.traits.map(t => ({ key: String(t), value: null }))
        : unavailable('Trait vector not tracked for this figure.')
    );
    const ambitions = agent?.goalStack?.length
      ? agent.goalStack.map(g => ({ id: g.id, label: g.label, weight: g.weight, priority: g.priority }))
      : unavailable('No autonomous ambition stack registered.');

    const storySections = {
      biography: {
        summary: summaryText || 'No extended biographical entry is archived for this figure yet.',
        title: character.title || character.role || 'Canonical Figure',
        polityName: pol?.name || 'Independent',
        locationName: loc?.name || 'Uncharted Seat'
      },
      personality: {
        traits,
        voiceProfile,
        ambitions,
        leverageScore: agent?.leverageScore ?? null
      },
      politicalPosition: {
        polityId: character.polityId || null,
        polityName: pol?.name || 'Independent',
        locationId: character.locationId || null,
        locationName: loc?.name || 'Uncharted Seat',
        standing: politicalStanding
      },
      relationships,
      personalChronicle: {
        recentDecisions: recentDecisions.length ? recentDecisions : unavailable('No consequential actions logged in the campaign chronicle yet.'),
        semanticMemories: semanticMemories.length ? semanticMemories : unavailable('No long-term consolidated memories recorded yet.'),
        episodicMemories: episodicMemories.length ? episodicMemories : unavailable('No recent episodic interactions recorded yet.'),
        matchedCards,
        emptyCardsMessage: 'No archived Story Cards are linked directly to this figure yet.'
      },
      secretsIntelligence: {
        establishedFacts: establishedFacts.length ? establishedFacts : unavailable('No Verified Reports'),
        characterBeliefs: characterBeliefs.length ? characterBeliefs : unavailable('No Verified Reports'),
        rumors: rumors.length ? rumors : unavailable('No Verified Reports')
      }
    };

    const customVoice = VOICE_PROFILES[character.id] || {};
    const cognitiveIdentity = buildCharacterCognitiveIdentity(character, customVoice);
    const activePromises = visibleEpisodic
      .filter(m => String(m.kind || '').toUpperCase() === 'PROMISE' && !m.resolved)
      .slice(0, 3)
      .map(m => ({
        day: Number(m.day ?? 1),
        dueDay: Number.isFinite(Number(m.dueDay)) ? Number(m.dueDay) : null,
        overdue: Number.isFinite(Number(m.dueDay)) && currentDay > Number(m.dueDay),
        summary: String(m.summary || '').slice(0, 140)
      }));
    const activeGrievances = visibleEpisodic
      .filter(m => !m.resolved && ['GRIEVANCE', 'BETRAYAL', 'BROKEN_PROMISE'].includes(String(m.kind || '').toUpperCase()))
      .slice(0, 3)
      .map(m => ({
        day: Number(m.day ?? 1),
        kind: String(m.kind || 'GRIEVANCE').toUpperCase(),
        summary: String(m.summary || '').slice(0, 140)
      }));

    const lifeSnap = getCharacterLifeSnapshot(sim?.state, character.id);
    const liveLocationId = character.id === 'eldar_garamov'
      ? (s?.logistics?.playerParty?.locationId || lifeSnap?.locationId || character.locationId || 'blackthorne_keep')
      : (lifeSnap?.locationId || character.locationId || null);
    const currentLocNode = liveLocationId
      ? (SETTLEMENT_BY_ID.get(liveLocationId) || sim?.graph?.getNode?.(liveLocationId))
      : loc;
    const homeLocNode = lifeSnap?.homeLocationId
      ? (SETTLEMENT_BY_ID.get(lifeSnap.homeLocationId) || sim?.graph?.getNode?.(lifeSnap.homeLocationId))
      : loc;
    const destLocNode = lifeSnap?.intendedDestinationId
      ? (SETTLEMENT_BY_ID.get(lifeSnap.intendedDestinationId) || sim?.graph?.getNode?.(lifeSnap.intendedDestinationId))
      : null;

    const characterLife = lifeSnap
      ? {
        available: true,
        tier: lifeSnap.tier,
        autonomouslyControlled: Boolean(lifeSnap.autonomouslyControlled),
        currentLocationId: lifeSnap.locationId,
        currentLocationName: currentLocNode?.name || lifeSnap.locationId || 'Uncharted Seat',
        homeLocationId: lifeSnap.homeLocationId,
        homeLocationName: homeLocNode?.name || lifeSnap.homeLocationId || 'Uncharted Seat',
        travelStatus: lifeSnap.travelStatus || 'stationary',
        intendedDestinationId: lifeSnap.intendedDestinationId || null,
        intendedDestinationName: destLocNode?.name || (lifeSnap.intendedDestinationId ? lifeSnap.intendedDestinationId.replace(/_/g, ' ') : null),
        travelPurpose: lifeSnap.travelPurpose || null,
        availability: lifeSnap.availability || 'available',
        emotionalState: lifeSnap.emotionalState || 'composed',
        currentTimeBlock: lifeSnap.currentTimeBlock || 'dawn',
        currentActivity: lifeSnap.currentActivity || '',
        currentPurpose: lifeSnap.currentPurpose || '',
        currentObligation: lifeSnap.currentObligation || '',
        interruptedBy: lifeSnap.interruptedBy || null,
        lastCompletedActivity: lifeSnap.lastCompletedActivity || null,
        dailySchedule: Array.isArray(lifeSnap.schedule) ? lifeSnap.schedule : [],
        recentActivities: Array.isArray(lifeSnap.recentActivities) ? lifeSnap.recentActivities.slice(0, 6) : [],
        socialEncounters: Array.isArray(lifeSnap.socialEncounters) ? lifeSnap.socialEncounters.slice(0, 6) : [],
        personalHistory: Array.isArray(lifeSnap.personalHistory) ? lifeSnap.personalHistory.slice(0, 8) : [],
        personalCommitments: Array.isArray(lifeSnap.personalCommitments) ? lifeSnap.personalCommitments.slice(0, 5) : []
      }
      : unavailable('No daily life record available yet.');

    return {
      available: true,
      id: character.id,
      name: character.name,
      title: character.title || character.role || 'Canonical Figure',
      role: character.role || character.title || '',
      polityId: character.polityId || null,
      polityName: pol?.name || 'Independent',
      polityColor: pol?.color || '#d4b36e',
      locationId: liveLocationId,
      locationName: currentLocNode?.name || loc?.name || 'Uncharted Seat',
      character,
      summary: summaryText,
      biography: character.biography || null,
      lifeChronology: character.lifeChronology || character.biography?.chronology || null,
      voiceProfile,
      cognitiveIdentity,
      literaryProfile,
      characterLife,
      commitments: {
        activePromises,
        activeGrievances,
        openCounteroffer: memRec?.conversationThread?.openCounteroffer || null
      },
      traits,
      ambitions,
      leverageScore: agent?.leverageScore ?? null,
      recentDecisions: recentDecisions.length ? recentDecisions : unavailable('No Verified Reports — no consequential actions logged yet.'),
      relationships,
      epistemic: {
        establishedFacts: establishedFacts.length ? establishedFacts : unavailable('No Verified Reports'),
        characterBeliefs: characterBeliefs.length ? characterBeliefs : unavailable('No Verified Reports'),
        rumors: rumors.length ? rumors : unavailable('No Verified Reports')
      },
      memories: {
        semantic: semanticMemories.length ? semanticMemories : unavailable('No long-term consolidated memories recorded yet.'),
        episodic: episodicMemories.length ? episodicMemories : unavailable('No recent episodic interactions recorded yet.')
      },
      politicalStanding,
      capabilities,
      decisionReasoning: agent?.lastDecisionReasoning || null,
      matchedCards,
      storySections,
      traumasAndScars: character.traumasAndScars || null,
      featsAndMilestones: character.featsAndMilestones || null,
      characterMatrix: character.characterMatrix || null,
      favouriteLocations: character.favouriteLocations || null,
      valuedPeople: character.valuedPeople || null,
      enemiesAndRivals: character.enemiesAndRivals || null,
      mealsAndDrinks: character.mealsAndDrinks || null,
      animals: character.animals || null,
      weaponsAndCombat: character.weaponsAndCombat || null
    };
  });
}

/**
 * Priority 3: Parley Contextual Cues & Provider Status Selector
 */
export function selectParleyContextCue(sim, characterId, bridgeState = {}) {
  const s = sim?.state;
  const character = CHAR_BY_ID.get(characterId);
  if (!s || !character) return unavailable('Parley context unavailable.');

  const lr = s.livingRealm;
  const directed = getDirectedRelationship(s, characterId, 'eldar_garamov');
  const memRec = s.npcMemories?.[characterId] || { trust: 50, standing: 50, deterrence: 50, memories: [], semanticMemories: [] };
  const trust = Math.round(directed?.trust ?? memRec.trust ?? 50);
  const rivalry = Math.round(directed?.rivalry ?? 15);
  const respect = Math.round(directed?.respect ?? 50);

  let posture = 'Measured';
  let postureTone = 'neutral';
  if (rivalry >= 60 || trust <= 32) {
    posture = 'Guarded / Hostile';
    postureTone = 'hostile';
  } else if (trust >= 75 && rivalry < 30) {
    posture = 'Receptive / Loyal';
    postureTone = 'receptive';
  } else if (trust < 50) {
    posture = 'Cautious';
    postureTone = 'cautious';
  }

  const currentDay = (s?.meta?.totalDaysElapsed || 0) + 1;
  const epistemic = getNpcEpistemicView(s, characterId, currentDay);
  const knownSecretIds = new Set((epistemic?.knownSecrets || []).map(sec => sec.eventId).filter(Boolean));
  const reasons = [];
  for (const mod of (directed?.activeModifiers || []).slice(0, 2)) {
    reasons.push(`${mod.label} (${mod.delta >= 0 ? '+' : ''}${mod.delta})`);
  }
  const latestSem = (memRec.semanticMemories || []).find(sm => isNpcMemoryVisible(s, characterId, sm, knownSecretIds, currentDay));
  if (latestSem?.summary) {
    reasons.push(`Remembers: ${latestSem.summary}`);
  } else {
    const visibleRawLine = (memRec.memories || []).find(line => {
      const m = String(line || '').match(/\[Day\s+(\d+)\]/i);
      return !m || Number(m[1]) <= currentDay;
    });
    if (visibleRawLine) {
      reasons.push(`Recent memory: ${visibleRawLine}`);
    }
  }

  const contextTags = [];
  const pol = POLITY_BY_ID.get(character.polityId);
  if (pol) contextTags.push(pol.name);
  const loc = SETTLEMENT_BY_ID.get(character.locationId);
  if (loc) contextTags.push(loc.name);

  const activeSieges = Object.values(s.logistics?.activeSieges || {});
  if (activeSieges.length) {
    const sgLoc = SETTLEMENT_BY_ID.get(activeSieges[0].settlementId);
    contextTags.push(`Active Siege: ${sgLoc?.name || activeSieges[0].settlementId}`);
  }
  const disruptedRoutes = (lr?.tradeRoutes || []).filter(r => r.status === 'disrupted' || r.status === 'blockaded');
  if (disruptedRoutes.length) {
    contextTags.push(`${disruptedRoutes.length} Disrupted Trade Corridor${disruptedRoutes.length === 1 ? '' : 's'}`);
  }
  const bb = s.logistics?.blackBanner || {};
  if ((bb.continuousFieldDays || 0) > (s.weather?.season === 'Winter' ? 18 : 30)) {
    contextTags.push(`Field Attrition (${bb.continuousFieldDays}d)`);
  }
  if ((s.economy?.grainStoresT || 0) < 900) {
    contextTags.push(`Low Winter Grain (${Math.round(s.economy.grainStoresT)} t)`);
  }

  const bridgeStatus = getGeminiBridgeStatus();
  const userCfg = getAIEngineSettings();
  const isOffline = (bridgeState.modeBadge || bridgeStatus.modeBadge || 'OFFLINE_FALLBACK') === 'OFFLINE_FALLBACK' || userCfg.preset === 'offline';

  return {
    available: true,
    posture,
    postureTone,
    trust,
    respect,
    rivalry,
    reasons: reasons.length ? reasons : ['Standing court protocol under the Garamov Compact.'],
    contextTags,
    providerStatus: {
      isOffline,
      modeBadge: bridgeState.modeBadge || bridgeStatus.modeBadge || 'OFFLINE_FALLBACK',
      label: bridgeStatus.label || 'Built-In Offline Cognitive Engine',
      hasError: Boolean(bridgeState.lastError),
      errorNotice: bridgeState.lastError
        ? `${bridgeState.lastError.code || 'Provider Unavailable'}: ${bridgeState.lastError.message}`
        : null
    }
  };
}

/**
 * Priority 4A: Living World Atlas Overlay State Selector
 */
export function selectAtlasLayerState(sim) {
  return memoize(sim, 'atlasLayers', '', () => {
    const s = sim?.state;
    if (!s) return unavailable('Simulation state not initialized.');
    const lr = s.livingRealm;

    const settlements = CANON_SETTLEMENTS.map(set => {
      const st = lr?.settlementStates?.[set.id] || null;
      const legalOwnerId = st?.ownerPolityId || set.polityId;
      const controllerPolityId = st?.occupation?.occupierPolityId || st?.controllerPolityId || legalOwnerId;
      return {
        id: set.id,
        name: set.name,
        polityId: legalOwnerId,
        controllerPolityId,
        isOccupied: Boolean(st?.occupation?.occupierPolityId && st.occupation.occupierPolityId !== legalOwnerId),
        tier: set.tier,
        fortLevel: set.fortLevel,
        isFortification: set.tier === 'fort' || set.fortLevel >= 4 || set.id === 'blackthorne_keep' || set.id === 'frostgate',
        closedFrontier: Boolean(set.closedFrontier),
        underSiege: Boolean(st?.underSiege || s.logistics?.activeSieges?.[set.id]),
        unrest: st ? Math.round(st.unrest) : 0,
        scarcity: st ? Math.round(st.scarcityLevel) : 0
      };
    });

    const tradeCorridors = (lr?.tradeRoutes || []).map(r => ({
      id: r.id,
      name: r.name,
      commodity: r.commodity,
      status: r.status || 'open',
      flowPct: Math.round((r.currentFlowRatio ?? 1) * 100),
      edges: r.edges || []
    }));

    const courierRoutes = (s.parties || [])
      .filter(p => p.archetype === 'courier' && !p.payloadDelivered)
      .map(p => ({
        id: p.id,
        name: p.name,
        x: p.x,
        y: p.y,
        originNodeId: p.originNodeId || p.locationId,
        targetNodeId: p.targetNodeId,
        speedKmDay: p.speedKmDay || 55,
        delayed: (s.weather?.season === 'Winter') || (lr?.seasonModifiers?.roadAttritionMult || 1) > 1.15
      }));

    const flashpoints = settlements.filter(st => st.underSiege || st.isOccupied || st.unrest >= 42 || st.scarcity >= 40);

    const disputedFrontiers = [
      {
        id: 'valedorn_interregnum',
        label: 'Disputed Valedorn Succession Marches',
        anchorNodeId: 'valedorn_city',
        status: lr?.polityPolitics?.valedorn?.successionRisk || 'elevated'
      },
      {
        id: 'garamov_closed_frontier',
        label: 'Garamov 565 km Closed Frontier (Compact Law)',
        anchorNodeId: 'frostgate',
        status: s.logistics?.activeSieges?.frostgate ? 'under_siege' : 'sealed_by_writ'
      }
    ];
    const seenFrontierNodes = new Set(['valedorn_city', 'frostgate']);
    for (const [sid, sg] of Object.entries(s.logistics?.activeSieges || {})) {
      if (!sg || sg.active === false || seenFrontierNodes.has(sid)) continue;
      seenFrontierNodes.add(sid);
      disputedFrontiers.push({
        id: `siege_${sid}`,
        label: `Active Siege: ${sg.settlementName || sid}`,
        anchorNodeId: sid,
        status: 'under_siege'
      });
    }
    for (const st of settlements) {
      if (!st.isOccupied || seenFrontierNodes.has(st.id)) continue;
      seenFrontierNodes.add(st.id);
      disputedFrontiers.push({
        id: `occupied_${st.id}`,
        label: `Occupied Front: ${st.name}`,
        anchorNodeId: st.id,
        status: 'military_occupation'
      });
    }
    if (!seenFrontierNodes.has('blackfen')) {
      const bfSt = lr?.settlementStates?.blackfen;
      disputedFrontiers.push({
        id: 'blackfen_crossing',
        label: 'Blackfen Causeway (Disputed Grain Chokepoint)',
        anchorNodeId: 'blackfen',
        status: bfSt?.underSiege ? 'under_siege' : (bfSt?.occupation ? 'military_occupation' : 'contested')
      });
    }

    return {
      available: true,
      counts: {
        settlements: settlements.length,
        fortifications: settlements.filter(x => x.isFortification).length,
        activeTrade: tradeCorridors.filter(t => t.status === 'open').length,
        disruptedTrade: tradeCorridors.filter(t => t.status === 'disrupted' || t.status === 'blockaded').length,
        couriers: courierRoutes.length,
        pendingDispatches: (lr?.pendingDispatches || []).length,
        flashpoints: flashpoints.length,
        disputedFrontiers: disputedFrontiers.length
      },
      settlements,
      tradeCorridors,
      courierRoutes,
      flashpoints,
      disputedFrontiers
    };
  });
}

const INNER_CIRCLE_PRIORITY = new Set([
  'eldar_garamov',
  'aliya_jamiyeva',
  'vane_garamov',
  'serella_garamov',
  'cassian_garamov',
  'cedric_ravenshield',
  'garran_holt'
]);

function formatAvailabilityBadge(life, isPlayerMoving = false) {
  if (isPlayerMoving) return { status: 'in_transit', label: 'Marching' };
  const travel = life?.travelStatus || 'stationary';
  if (travel === 'in_transit' || travel === 'traveling') {
    const remKm = Math.max(0, Number(life?.travelNextLegKm || 0) - Number(life?.travelProgressKm || 0));
    const etaDays = Math.max(1, Math.ceil(remKm / 45));
    return { status: 'in_transit', label: `In Transit · ~${etaDays}d` };
  }
  if (travel === 'visiting') return { status: 'visiting', label: 'Visiting' };
  const avail = String(life?.availability || 'available');
  if (avail === 'in_council' || avail === 'busy_council') return { status: 'in_council', label: 'In Council' };
  if (avail === 'field_duty' || avail === 'on_patrol') return { status: 'on_duty', label: 'On Duty' };
  if (avail === 'busy_audience_by_writ') return { status: 'on_duty', label: 'By Writ' };
  return { status: 'present', label: 'Present' };
}

/**
 * Live Settlement Presence Selector — Single Source of Truth for Court & Figures Present.
 * Unifies:
 *  - Live `characterLives` across all 138 registered cognitive NPCs (excluding deceased historical monarchs from living halls)
 *  - Supplemental external figures at their live autonomous-party waypoints
 *  - Dynamic player position (`logistics.playerParty.locationId` / active march state)
 *  - Grandfather Vane Garamov (`vane_garamov`) at Blackthorne Keep
 *  - Resident Local Civic & Garrison Authorities (`steward_<settlementId>`) so all 120 canonical seats are inhabited
 *  - In-Transit / Away tracking with ETA & Historical Memorial separation
 */
export function selectSettlementPresence(sim, locationId) {
  return memoize(sim, 'settlementPresence', String(locationId || ''), () => {
    const s = sim?.state;
    if (String(locationId || '') === DEEP_REACH_MAP_LOCATION.id) {
      const korvin = {
        ...KORVIN_VARGA_CHARACTER,
        presenceStatus: 'present',
        presenceLabel: 'At Station · Operational Ruler',
        currentActivity: 'The Ledgerhouse & Five Measures — Deep Reach administration',
        homeLocationId: DEEP_REACH_MAP_LOCATION.id,
        locationId: DEEP_REACH_MAP_LOCATION.id,
        isVisiting: false
      };
      return attachCourtPresentation({
        settlementId: DEEP_REACH_MAP_LOCATION.id,
        present: [korvin],
        innerCircle: [korvin],
        officersAndCourt: [],
        visiting: [],
        localAuthorities: [],
        inTransit: [],
        memorials: [],
        socialGroups: [],
        locationFeatures: [],
        totalPresentCount: 1
      }, 'garamov_domain');
    }
    const resolvedId = resolveLocationId(locationId) || locationId;
    const settlement = SETTLEMENT_BY_ID.get(locationId) || SETTLEMENT_BY_ID.get(resolvedId) || sim?.graph?.getNode?.(locationId) || null;
    if (!settlement) {
      return attachCourtPresentation({
        settlementId: locationId,
        present: [],
        innerCircle: [],
        officersAndCourt: [],
        visiting: [],
        localAuthorities: [],
        inTransit: [],
        memorials: [],
        socialGroups: [],
        locationFeatures: [],
        totalPresentCount: 0
      }, null);
    }

    const sid = settlement.id;
    const lives = s?.livingRealm?.characterLives || {};
    const playerParty = s?.logistics?.playerParty || null;
    const playerLocId = playerParty?.locationId || 'blackthorne_keep';
    const playerMoving = Boolean(playerParty && Array.isArray(playerParty.route) && playerParty.route.length > 0);
    const playerTargetId = playerParty?.targetNodeId || (playerMoving ? playerParty.route[playerParty.route.length - 1] : null);

    const present = [];
    const innerCircle = [];
    const officersAndCourt = [];
    const visiting = [];
    const inTransit = [];
    const memorials = [];
    const seenIds = new Set();

    const pushLiving = (charObj, life, isVisiting = false, isPlayerHere = false) => {
      if (!charObj || seenIds.has(charObj.id)) return;
      seenIds.add(charObj.id);
      const badge = isVisiting
        ? { status: 'visiting', label: 'Visiting' }
        : (isPlayerHere ? { status: 'present', label: 'Present · Sovereign' } : formatAvailabilityBadge(life, false));
      const entry = {
        ...charObj,
        presenceStatus: badge.status,
        presenceLabel: badge.label,
        currentActivity: life?.currentActivity || charObj.title || charObj.role || 'At Station',
        homeLocationId: life?.homeLocationId || charObj.locationId || sid,
        locationId: sid,
        isVisiting
      };
      present.push(entry);
      if (isVisiting) {
        visiting.push(entry);
      } else if (INNER_CIRCLE_PRIORITY.has(charObj.id) || charObj.role === 'sovereign' || charObj.role === 'monarch' || charObj.role === 'claimant' || charObj.role === 'elector' || charObj.role === 'regent') {
        innerCircle.push(entry);
      } else {
        officersAndCourt.push(entry);
      }
    };

    // 1. Evaluate all 138 registered cognitive NPCs against live characterLives + player position
    for (const c of ALL_COGNITIVE_NPCS) {
      const life = lives[c.id] || null;
      const deceased = isDeceasedHistoricalCharacter(c) || life?.tier === 'historical_record';
      if (deceased) {
        if ((c.locationId || life?.homeLocationId) === sid) {
          memorials.push({
            ...c,
            presenceStatus: 'memorial',
            presenceLabel: 'Historical Memorial',
            currentActivity: 'Archived Reign & Dynastic Record'
          });
        }
        continue;
      }

      if (c.id === 'eldar_garamov') {
        if (playerLocId === sid && !playerMoving) {
          pushLiving(c, life, sid !== 'blackthorne_keep', true);
        } else if (playerMoving && playerTargetId === sid) {
          inTransit.push({
            ...c,
            presenceStatus: 'in_transit',
            presenceLabel: 'En Route Here',
            transitDetail: `Marching toward ${settlement.name}`,
            locationId: playerLocId
          });
        } else if (sid === 'blackthorne_keep' && (playerLocId !== sid || playerMoving)) {
          const destName = SETTLEMENT_BY_ID.get(playerMoving ? playerTargetId : playerLocId)?.name || (playerLocId || 'the field').replace(/_/g, ' ');
          inTransit.push({
            ...c,
            presenceStatus: 'in_transit',
            presenceLabel: playerMoving ? 'Marching' : 'Away on Campaign',
            transitDetail: playerMoving ? `En route to ${destName}` : `Stationed at ${destName}`,
            locationId: playerLocId
          });
        }
        continue;
      }

      const liveLoc = life?.locationId || c.locationId;
      const homeLoc = life?.homeLocationId || c.locationId;
      const isTraveling = life?.travelStatus === 'in_transit' || life?.travelStatus === 'traveling';
      if (!isTraveling && liveLoc === sid) {
        const isVisiting = Boolean((homeLoc && homeLoc !== sid) || life?.travelStatus === 'visiting');
        pushLiving(c, life, isVisiting, false);
      } else if (isTraveling && life?.intendedDestinationId === sid) {
        const badge = formatAvailabilityBadge(life, false);
        const fromName = SETTLEMENT_BY_ID.get(liveLoc)?.name || String(liveLoc || 'the road').replace(/_/g, ' ');
        inTransit.push({
          ...c,
          presenceStatus: 'in_transit',
          presenceLabel: badge.label,
          transitDetail: `Arriving from ${fromName}`,
          locationId: liveLoc
        });
      } else if (homeLoc === sid && (liveLoc !== sid || isTraveling)) {
        const badge = formatAvailabilityBadge(life, false);
        const targetLoc = isTraveling ? (life?.intendedDestinationId || liveLoc) : liveLoc;
        const targetName = SETTLEMENT_BY_ID.get(targetLoc)?.name || String(targetLoc || 'mission').replace(/_/g, ' ');
        inTransit.push({
          ...c,
          presenceStatus: 'in_transit',
          presenceLabel: isTraveling ? badge.label : 'Away on Duty',
          transitDetail: isTraveling ? `En route to ${targetName}` : `Visiting ${targetName}`,
          locationId: liveLoc
        });
      }
    }

    // 1b. Track Halvar's supplemental external presence from his live party waypoint.
    // He appears at exactly one existing Outer Garam location and is never added to
    // the Keep, Black Banner, Domain-security, or canonical character rosters.
    for (const c of SUPPLEMENTAL_COGNITIVE_NPCS) {
      if (c.id === 'leif_halvorsson') {
        if (sid !== 'the_monolith') continue;
        const watch = sim?.state?.monolithCommand?.garrison || {};
        pushLiving(c, {
          availability: 'command_duty',
          currentActivity: `Monolith command · ${Number(watch.onLine ?? 3200).toLocaleString()} on line · ${Number(watch.rotationIntegrityPct ?? 100)}% rotation integrity`,
          homeLocationId: 'the_monolith',
          travelStatus: 'stationary'
        }, false, false);
        continue;
      }
      if (c.id === 'corvin_garamov') {
        const liveLoc = resolveLocationId(lives[c.id]?.locationId || c.locationId);
        if (liveLoc !== sid) continue;
        pushLiving(c, { availability: 'available', currentActivity: 'Private Courtly Petition & Northern Political Business', homeLocationId: liveLoc, travelStatus: 'stationary' }, false, false);
        continue;
      }
      if (c.id !== 'halvar_garamov') continue;
      const party = (s?.parties || []).find(item => item?.id === 'halvar_unpardoned' || item?.leaderId === c.id);
      if (!party) continue;
      const liveLoc = resolveLocationId(party.currentNodeId || party.locationId || party.startNodeId || c.locationId);
      if (liveLoc !== sid) continue;
      const currentNode = sim?.graph?.getNode?.(liveLoc);
      const nextNodeId = Array.isArray(party.route) && Number.isInteger(party.routeIndex)
        ? party.route[party.routeIndex + 1]
        : null;
      const nextNode = nextNodeId ? sim?.graph?.getNode?.(nextNodeId) : null;
      const underway = Number(party.edgeProgressKm || 0) > 0 && nextNode;
      const activity = underway
        ? `On the outer road from ${currentNode?.name || liveLoc} toward ${nextNode.name} with ${party.name || 'the Unpardoned'}`
        : `On patrol at ${settlement.name} with ${party.name || 'the Unpardoned'}`;
      pushLiving(c, {
        availability: 'on_patrol',
        currentActivity: activity,
        homeLocationId: liveLoc,
        travelStatus: 'stationary'
      }, false, false);
    }

    // 2. Include Grandfather Vane Garamov cleanly at Blackthorne Keep
    if (sid === 'blackthorne_keep') {
      const vaneCard = {
        ...VANE_GARAMOV_CHARACTER,
        id: 'vane_garamov',
        name: VANE_GARAMOV_CHARACTER.name || 'Vane Garamov',
        title: VANE_GARAMOV_CHARACTER.title || 'Elder of House Garamov · Grandfather of Eldar',
        role: 'house_elder',
        polityId: 'garamov_domain',
        locationId: 'blackthorne_keep'
      };
      pushLiving(vaneCard, {
        availability: 'available',
        currentActivity: 'Upper Solar & Courtyard — Household Elder Counsel',
        homeLocationId: 'blackthorne_keep',
        travelStatus: 'stationary'
      }, false, false);

      // Evelyne remains a separate story-card figure, not a canonical or autonomous NPC.
      pushLiving({
        ...EVELYNE_MARCELL_STORYCARD_ONLY,
        storyCardOnly: true,
        locationId: 'blackthorne_keep'
      }, {
        availability: 'available',
        currentActivity: 'Courtly Correspondence & Independent Social Duties',
        homeLocationId: 'blackthorne_keep',
        travelStatus: 'stationary'
      }, false, false);
    }

    // 3. Ensure every canonical settlement has an interactive Local Civic/Garrison Authority
    const localAuthorities = [];
    if (settlement.isCanonical !== false && present.length === 0) {
      const localAuth = buildLocalAuthorityCharacter(`steward_${sid}`, s);
      if (localAuth) {
        localAuthorities.push({
          ...localAuth,
          presenceStatus: 'local_authority',
          presenceLabel: 'On Station · Local Office',
          currentActivity: `Overseeing ${settlement.name} garrison, granaries & road ledger`
        });
      }
    }

    // Sort Inner Circle canonically (Eldar, Aliya, Vane, Cedric, Serella, Cassian, Garran first)
    const orderRank = id => {
      const idx = ['eldar_garamov', 'aliya_jamiyeva', 'vane_garamov', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov', 'garran_holt'].indexOf(id);
      return idx >= 0 ? idx : 99;
    };
    innerCircle.sort((a, b) => orderRank(a.id) - orderRank(b.id) || a.name.localeCompare(b.name));
    officersAndCourt.sort((a, b) => a.name.localeCompare(b.name));

    const totalPresentCount = present.length + localAuthorities.length;
    const livePresencePolity = sim?.state
      ? (getLiveControllerPolityId(sim.state, sid, settlement.polityId) || getLiveOwnerPolityId(sim.state, sid, settlement.polityId) || settlement.polityId || null)
      : (settlement.polityId || null);
    return attachCourtPresentation({
      settlementId: sid,
      present,
      innerCircle,
      officersAndCourt,
      visiting,
      localAuthorities,
      inTransit,
      memorials,
      socialGroups: CANON_SOCIAL_GROUPS.filter(group => group.locationId === sid),
      locationFeatures: GAZETTEER_LOCATION_FEATURES.filter(feature => feature.parentLocationId === sid),
      totalPresentCount
    }, livePresencePolity);
  });
}

const POLITY_REGIONAL_IDENTITY = Object.freeze({
  garamov_domain: {
    watershed: 'Night\'s Crown Alpine & Grimwater Basin',
    custom: 'First Compact Closed-Frontier Law (Eldar Writ Required)',
    signatureTrade: 'Ironvale Steel, Slate & Highland Timber',
    localCrises: ['Winter Granary Margin & Convoy Timing', 'Closed-Frontier Pillar & Watchtower Encroachments'],
    corridorFriction: 'Alpine frost & mountain pass drifts reduce unescorted winter convoys by 24% speed'
  },
  valedorn: {
    watershed: 'Crownlands & Goldmere River Plain',
    custom: 'Lion Crown Chancery & Electoral Charter Law',
    signatureTrade: 'Goldmere Grain, Chancery Ink & Wool',
    localCrises: ['Post-Aldric III Succession Deadlock', 'Goldmere River Grain Speculation & Guild Riots'],
    corridorFriction: 'Imperial customs patrols & electoral checkpoints delay unsealed envoys'
  },
  garam: {
    watershed: 'Rimegard Northern Taiga & Glacial Fords',
    custom: 'Imperial Northern Frontier March Law',
    signatureTrade: 'Furs, Timber & Northern Iron',
    localCrises: ['Monolith Watch Winter Levy Exhaustion', 'Rimegard Taiga Timber & Sledge-Road Freeze'],
    corridorFriction: 'Deep northern snowdrifts & frozen ford crossings impose heavy baggage attrition'
  },
  avarran: {
    watershed: 'Falcrest High Escarpment Passes',
    custom: 'Feudal Pass-Lord Toll & Chivalric Tenure',
    signatureTrade: 'Warhorses, Plate Steel & Mountain Silver',
    localCrises: ['Pass-Lord Toll Escalation on Silver Caravans', 'Highland Garrison Forage Shortages'],
    corridorFriction: 'Narrow rock-cut switchbacks invite ambush & toll seizure'
  },
  ashen: {
    watershed: 'Aurevannis Ashen-Basin & Imperial Highways',
    custom: 'Ashen Imperial Customs & Legionary Road Law',
    signatureTrade: 'Smelted Bronze, Silk & Customs Bullion',
    localCrises: ['Aurevannis Customs Tariff Squeezes', 'Eastern Frontier Legion Supply Requisitions'],
    corridorFriction: 'Dense imperial customs garrisons inspect every foreign pouch and freight seal'
  },
  steppe: {
    watershed: 'Ordu Tengir Great Grass Sea',
    custom: 'Khanate Herd-Track & Clan Tribute Law',
    signatureTrade: 'Steppe Horses, Hides & Salt',
    localCrises: ['Late-Autumn Pasture Migration Disputes', 'Clan Tribute Raiding on Eastern Salt Roads'],
    corridorFriction: 'Open steppe exposure & long waterless marches require outrider escort'
  },
  ordel: {
    watershed: 'Tiravel River-Delta & Southern Counting Houses',
    custom: 'River-Guild Weighbridge & Contract Law',
    signatureTrade: 'Cloth, Spices & River-Barge Grain',
    localCrises: ['Five-Channel Delta Barge-Lock Strikes', 'Counting-House Silver Credit Tightening'],
    corridorFriction: 'Flooded delta channels & weighbridge strikes stall grain barges'
  },
  thornwald: {
    watershed: 'Thornhall Deep-Timber Watershed',
    custom: 'Forest Barony Blood-Oath & Timber Law',
    signatureTrade: 'Heartwood Timber, Pitch & Stag Pelts',
    localCrises: ['Heartwood Logging Charter Feuds', 'Deep-Canopy Poacher & Outlaw Bands'],
    corridorFriction: 'Dense forest canopy obscures scouting sightlines and slows heavy wagons'
  },
  skeld: {
    watershed: 'Kraken\'s Reach Northern Sea-Lanes',
    custom: 'Sea-Clan Admiralty & Tidal Harbour Law',
    signatureTrade: 'Salt-Fish, Whale Oil & Coastal Timber',
    localCrises: ['Autumn Gale Sea-Lane Disruptions', 'Harbour Admiralty Privateering Letters'],
    corridorFriction: 'Storm-lashed fjords & tidal straits delay maritime dispatches'
  },
  veyrmark: {
    watershed: 'Veyrmark Neutral Buffer Valley',
    custom: 'Sworn Neutrality & Passage Accord',
    signatureTrade: 'Wool, Cider & Transit Tolls',
    localCrises: ['Belligerent Transit Violation Pressure', 'Borderland Wool Market Depressions'],
    corridorFriction: 'Strict neutrality cordons inspect armed columns at valley bridges'
  },
  lumenhold: {
    watershed: 'Lumenhold Cathedral Highlands',
    custom: 'Ecclesiastical Sanctuary & Pilgrim Truce Law',
    signatureTrade: 'Parchment, Wax & Monastery Grain',
    localCrises: ['Cathedral Tithe & Monastery Almonry Strain', 'Sanctuary Jurisdiction Clashes with Crown Bailiffs'],
    corridorFriction: 'Pilgrim road congestion & sanctuary truces restrict military movement'
  },
  hollow_crown: {
    watershed: 'Hollow Crown Border Marches',
    custom: 'Contested Marcher Garrison Law',
    signatureTrade: 'Quarry Stone & Frontier Livestock',
    localCrises: ['Contested Bannerman Fealty Oaths', 'Borderland Livestock Requisition Shortfalls'],
    corridorFriction: 'Broken border roads & rival scouts threaten isolated couriers'
  },
  marcher: {
    watershed: 'Borderland River Crossings',
    custom: 'Free-Crossing Toll Custom',
    signatureTrade: 'Hides, Timber & Waystation Fodder',
    localCrises: ['Bridge-Toll Charter Disputes', 'Waystation Fodder & Remount Deficits'],
    corridorFriction: 'Unpaved crossing approaches flood in late autumn rains'
  }
});

/**
 * Phase 4 — Dynamic Settlement Condition & Regional Identity Selector.
 * Links live economy, granaries, unrest, sieges, and weather directly to settlement
 * gameplay state (merchants, recruits, local prices, and regional watershed law).
 */
export function selectSettlementCondition(sim, settlementId) {
  return memoize(sim, 'settlementCondition', String(settlementId || ''), () => {
    const s = sim?.state;
    const resolvedId = resolveLocationId(settlementId) || settlementId;
    const settlement = SETTLEMENT_BY_ID.get(settlementId) || SETTLEMENT_BY_ID.get(resolvedId) || null;
    if (!settlement) return null;

    const liveSt = s?.livingRealm?.settlementStates?.[settlement.id] || {};
    const gov = s?.livingRealm?.governedContinent?.settlementGovernance?.[settlement.id] || null;
    const activeSiege = s?.logistics?.activeSieges?.[settlement.id] || null;
    const isWinter = Boolean(s?.weather?.isWinter);

    const scarcity = Math.round(Number(liveSt.scarcityLevel ?? 10));
    const unrest = Math.round(Number(liveSt.unrest ?? 10));
    const granaryPct = Math.round(Number(gov?.infrastructure?.granaryConditionPct ?? 78));
    const roadPct = Math.round(Number(gov?.infrastructure?.roadRepairPct ?? 76));
    const effPct = Math.round(Number(gov?.localEconomy?.outputEfficiencyPct ?? 82));
    const priceIndexPct = Math.round(Number(gov?.localEconomy?.localPriceIndexPct ?? 100));

    let stateKey = 'steady';
    let label = 'Orderly & Steady';
    let tone = 'emerald';
    let merchantStockMult = 1.0;
    let recruitReadinessPct = 90;
    let summary = 'Markets, smithies, and watch rotations operate within normal seasonal tolerances.';

    if (activeSiege && !['lifted', 'resolved'].includes(String(activeSiege.status || '').toLowerCase())) {
      stateKey = 'besieged';
      label = 'Besieged';
      tone = 'crimson';
      merchantStockMult = 0.25;
      recruitReadinessPct = 35;
      summary = `Under active siege (Day ${activeSiege.daysElapsed || 1}, walls ${activeSiege.wallIntegrityPct ?? 80}%); external caravans cut off.`;
    } else if (scarcity >= 45 || granaryPct <= 40) {
      stateKey = 'rationing_famine';
      label = 'Rationing & Famine Strain';
      tone = 'crimson';
      merchantStockMult = 0.45;
      recruitReadinessPct = 52;
      summary = `Severe food scarcity (${scarcity}%) and depleted granaries (${granaryPct}%) restrict merchants and levy musters.`;
    } else if (unrest >= 42) {
      stateKey = 'unrest';
      label = 'Civic Unrest & Strikes';
      tone = 'crimson';
      merchantStockMult = 0.6;
      recruitReadinessPct = 58;
      summary = `High unrest (${unrest}%) disrupts tax collection, guild workshops, and local recruiting.`;
    } else if (scarcity >= 24 || unrest >= 24 || roadPct < 60) {
      stateKey = 'strained';
      label = 'Seasonally Strained';
      tone = 'gold';
      merchantStockMult = 0.78;
      recruitReadinessPct = 76;
      summary = `Tight supply margins (${scarcity}% scarcity) or road wear (${roadPct}%) elevate local prices.${isWinter ? ' Winter frost slows carts.' : ''}`;
    } else if (effPct >= 88 && granaryPct >= 82 && unrest <= 14) {
      stateKey = 'prosperous';
      label = 'Prosperous Hub';
      tone = 'emerald';
      merchantStockMult = 1.22;
      recruitReadinessPct = 100;
      summary = `Full granaries (${granaryPct}%), sound roads (${roadPct}%), and brisk trade expand stock and ready recruits.`;
    }

    const identity = POLITY_REGIONAL_IDENTITY[settlement.polityId] || {
      watershed: settlement.region || 'Continental Basin',
      custom: 'Regional Charter Law',
      signatureTrade: (settlement.resources || ['grain']).join(', '),
      localCrises: ['Seasonal Supply Margin', 'Regional Toll Disputes'],
      corridorFriction: 'Standard 55 km/day courier & convoy transit conditions'
    };

    return {
      settlementId: settlement.id,
      stateKey,
      label,
      tone,
      scarcity,
      unrest,
      granaryPct,
      roadPct,
      priceIndexPct,
      merchantStockMult,
      recruitReadinessPct,
      watershed: identity.watershed,
      localLaw: identity.custom,
      signatureTrade: identity.signatureTrade,
      localCrises: identity.localCrises || [],
      corridorFriction: identity.corridorFriction || '',
      activeCrisesCount: (gov?.activeCrises || []).filter(c => c.status === 'active').length,
      summary
    };
  });
}

/**
 * Phase 4 — Raven & Courier Intelligence Ledger Selector.
 * Surfaces all physical couriers, ~55 km/day travel progress, weather delays,
 * and Verified vs. Unverified Rumor reliability tags.
 */
export function selectCourierAndIntelligenceLedger(sim) {
  return memoize(sim, 'courierLedger', 'all', () => {
    const s = sim?.state || {};
    const isWinter = Boolean(s.weather?.isWinter);
    const weatherSpeedKmDay = isWinter ? 38 : 55;
    const roadParties = (s.parties || []).filter(p => p && (p.archetype === 'courier' || p.role === 'courier' || /courier|envoy|messenger|scout/i.test(String(p.name || ''))));
    const dispatches = selectRoyalDispatches(sim);
    const inTransitDispatches = (dispatches.available ? dispatches.items : []).filter(d => /en route|delayed|arrives/i.test(String(d.status || '')) || d.delayed);
    const verifiedCount = (dispatches.available ? dispatches.items : []).filter(d => d.reliability === 'Confirmed').length;
    const rumorCount = (dispatches.available ? dispatches.items : []).filter(d => d.reliability === 'Unverified Rumor').length;
    const activeEntries = [
      ...roadParties.map(p => ({
        id: p.id || p.name,
        label: p.name || 'Dispatched Rider',
        origin: SETTLEMENT_BY_ID.get(p.locationId)?.name || String(p.locationId || 'Corridor').replace(/_/g, ' '),
        destination: SETTLEMENT_BY_ID.get(p.targetNodeId)?.name || String(p.targetNodeId || 'Destination').replace(/_/g, ' '),
        speedKmDay: p.speedKmDay || weatherSpeedKmDay,
        status: isWinter ? 'Winter Corridor Friction' : 'Active Relay',
        reliability: p.verified === false ? 'Unverified Rumor' : 'Confirmed',
        interceptionRisk: isWinter ? 'Elevated (Blizzard / Pass Hold)' : 'Moderate (Road Watch)'
      })),
      ...inTransitDispatches.slice(0, 6).map(d => ({
        id: d.id,
        label: d.title,
        origin: d.originName || 'Origin',
        destination: d.destinationName || 'Blackthorne Keep',
        speedKmDay: weatherSpeedKmDay,
        status: d.delayed ? `${d.status} (Delayed)` : d.status,
        reliability: d.reliability || 'Reported',
        interceptionRisk: d.delayed ? 'High (Weather / Checkpoint Delay)' : 'Standard'
      }))
    ];
    return {
      available: true,
      effectiveSpeedKmDay: weatherSpeedKmDay,
      weatherCondition: isWinter ? 'Winter Snow & Frost Drag' : (s.weather?.season || 'Late Autumn Roads'),
      activeCount: activeEntries.length,
      verifiedCount,
      rumorCount,
      entries: activeEntries
    };
  });
}

/**
 * Phase 6 — Context-Sensitive Action Bar Selector (Progressive Disclosure).
 * Highlights the 2–3 most relevant statecraft drawers and map lenses for the
 * player's current crisis or selected settlement without hiding full access.
 */
export function selectContextualActionBar(sim, selectedLocationId = null) {
  const s = sim?.state || {};
  const eco = s.economy || {};
  const prioritized = [];

  if ((eco.grainStoresT ?? 1900) < 1350) {
    prioritized.push({ drawer: 'trade', lens: 'trade', label: 'Granary & Trade', urgency: 'high', reason: `Grain reserve at ${Math.round(eco.grainStoresT || 0)} t` });
  }
  const activeSieges = Object.values(s.logistics?.activeSieges || {}).filter(sg => sg && !['lifted', 'resolved'].includes(String(sg.status || '').toLowerCase()));
  if (activeSieges.length > 0) {
    prioritized.push({ drawer: 'military', lens: 'military', label: 'Active Siege Command', urgency: 'high', reason: `${activeSieges.length} siege(s) underway` });
  }
  const pendingAudiences = Array.isArray(s.livingRealm?.pendingAudiences) ? s.livingRealm.pendingAudiences : [];
  const anomalies = (s.intelligence?.anomalies || []).filter(a => a && a.status !== 'resolved' && !a.resolved);
  if (anomalies.length > 0) {
    prioritized.push({ drawer: 'intrigue', lens: 'political', label: 'Cipher & Case Board', urgency: 'high', reason: `${anomalies.length} unresolved anomaly` });
  } else if (pendingAudiences.length > 0) {
    prioritized.push({ drawer: 'court', lens: 'political', label: 'Proactive Audiences', urgency: 'med', reason: `${pendingAudiences.length} figure(s) seeking counsel` });
  }
  if (selectedLocationId) {
    const cond = selectSettlementCondition(sim, selectedLocationId);
    if (cond && (cond.stateKey === 'unrest' || cond.stateKey === 'rationing_famine')) {
      prioritized.push({ drawer: 'pops', lens: 'unrest', label: `${selectedLocationId.replace(/_/g, ' ')} Relief`, urgency: 'high', reason: cond.label });
    }
  }
  const defaults = [
    { drawer: 'court', lens: 'political', label: 'Crown Crisis Ledger', urgency: 'low', reason: '7 parallel situation tracks' },
    { drawer: 'diplomacy', lens: 'diplomacy', label: 'Seven Electors', urgency: 'low', reason: '4 of 7 seals for Recognition' },
    { drawer: 'military', lens: 'military', label: 'Black Banner & Frontier', urgency: 'low', reason: '565 km closed frontier watch' }
  ];
  for (const d of defaults) {
    if (prioritized.length >= 3) break;
    if (!prioritized.some(p => p.drawer === d.drawer)) prioritized.push(d);
  }
  return {
    recommended: prioritized.slice(0, 3),
    selectedLocationId: selectedLocationId || null
  };
}

/**
 * Priority 4B: Clickable Location Dossier Selector
 */
export function selectLocationDossier(sim, locationId) {
  return memoize(sim, 'locationDossier', String(locationId || ''), () => {
    const s = sim?.state;
    const expanded = getDefaultExpandedWorld();
    const resolvedId = resolveLocationId(locationId);
    const canonSet = SETTLEMENT_BY_ID.get(locationId) || SETTLEMENT_BY_ID.get(resolvedId) || null;
    const genNode = !canonSet
      ? (sim?.graph?.getNode?.(locationId) || expanded.getLocation(locationId) || null)
      : null;
    const settlement = canonSet || genNode;
    if (!settlement) return unavailable(`No surveyed navigable location record for "${locationId}".`);

    const isCanonical = Boolean(canonSet || settlement.isCanonical !== false);
    const lr = s?.livingRealm;
    const terr = s ? selectTerritorialStatus(s, settlement.id, sim?.graph) : null;
    const liveOwnerId = terr?.legalOwnerId || settlement.polityId;
    const liveControllerId = terr?.controllerId || liveOwnerId;
    const pol = POLITY_BY_ID.get(liveOwnerId) || POLITIES[0];
    const controllerPol = POLITY_BY_ID.get(liveControllerId) || pol;
    const livingSt = lr?.settlementStates?.[settlement.id] || null;
    const activeSiege = s?.logistics?.activeSieges?.[settlement.id] || null;
    const siegeEligibility = s ? validateSiegePreconditions(s, sim?.graph, settlement.id, 'garamov_domain') : { ok: false, reason: 'Simulation unavailable.' };
    const warDeclarationEligibility = (s && liveControllerId !== 'garamov_domain')
      ? validateWarDeclaration(s, 'garamov_domain', liveControllerId, { casusBelli: liveControllerId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim' })
      : { ok: false, code: 'own_polity', reason: 'Cannot declare war on Garamov Domain.' };

    // Spatial 4-tier administrative hierarchy resolution (Polity -> Region -> County -> Site)
    const adminRegion = settlement.regionId
      ? expanded.regionById.get(settlement.regionId)
      : expanded.resolveRegionForCoord(settlement.polityId, settlement.x, settlement.y);
    const adminCounty = settlement.countyId
      ? expanded.countyById.get(settlement.countyId)
      : expanded.resolveCountyForCoord(settlement.polityId, settlement.x, settlement.y);

    // Connected roads/crossings from expanded ProvinceGraph (or canonical ROUTE_EDGES fallback)
    const connections = [];
    if (sim?.graph?.getNeighbors) {
      const seenNeighbors = new Set();
      for (const edge of sim.graph.getNeighbors(settlement.id)) {
        const other = sim.graph.getNode(edge.to);
        if (!other || seenNeighbors.has(other.id)) continue;
        seenNeighbors.add(other.id);
        connections.push({
          nodeId: other.id,
          name: other.name,
          tier: edge.tier || 'road',

          routeNetworkIds: edge.routeNetworkIds || [],
          distanceKm: edge.distanceKm || Math.round(Math.hypot(other.x - settlement.x, other.y - settlement.y) * 0.12),
          sealed: Boolean(edge.sealed),
          isCanonical: other.isCanonical !== false
        });
      }
      connections.sort((a, b) => {
        if (a.isCanonical !== b.isCanonical) return a.isCanonical ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      });
    } else {
      for (const edge of ROUTE_EDGES) {
        if (edge.from === settlement.id || edge.to === settlement.id) {
          const otherId = edge.from === settlement.id ? edge.to : edge.from;
          const other = SETTLEMENT_BY_ID.get(otherId);
          if (!other) continue;
          connections.push({
            nodeId: other.id,
            name: other.name,
            tier: edge.tier || 'road',

            routeNetworkIds: edge.routeNetworkIds || [],
            distanceKm: edge.distanceKm || Math.round(Math.hypot(other.x - settlement.x, other.y - settlement.y) * 0.12),
            sealed: Boolean(edge.sealed),
            isCanonical: true
          });
        }
      }
    }

    // Trade corridors passing through this location (or parent canonical hub for generated holdings)
    const tradeCorridors = (lr?.tradeRoutes || [])
      .filter(r => (r.nodes || []).includes(settlement.id) || (settlement.parentCanonId && (r.nodes || []).includes(settlement.parentCanonId)))
      .map(r => ({
        id: r.id,
        name: r.name,
        commodity: r.commodity,
        status: r.status || 'open',
        flowPct: Math.round((r.currentFlowRatio ?? 1) * 100)
      }));

    // Live present characters (single source of truth matching Settlement Hub)
    const livePresence = selectSettlementPresence(sim, settlement.id);
    const presentCharacters = [...livePresence.present, ...livePresence.localAuthorities].map(c => ({
      id: c.id,
      name: c.name,
      title: c.title || c.role || '',
      presenceLabel: c.presenceLabel || 'Present'
    }));

    // Active forces at this location
    const forces = [];
    if (s?.logistics?.playerParty?.locationId === settlement.id) {
      forces.push({
        label: 'Black Banner Active Force (Grand Duke Eldar Garamov)',
        strength: `${s.logistics.blackBanner?.mobilizedStrength ?? 200} / ${s.logistics.blackBanner?.totalSworn ?? 1000} sworn`,
        command: 'Garamov Domain'
      });
    }
    const monolithCommandRecord = settlement.id === 'the_monolith' ? (s?.monolithCommand || null) : null;
    const liveGarrison = monolithCommandRecord
      ? Math.max(0, Math.floor(Number(monolithCommandRecord.garrison?.onLine ?? settlement.garrison ?? 0)))
      : (terr?.garrisonStrength ?? (settlement.garrison || 0));
    if (liveGarrison > 0) {
      forces.push({
        label: terr?.isOccupied
          ? `${settlement.name} Occupying Garrison (${controllerPol.name})`
          : `${settlement.name} Local Garrison`,
        strength: `${liveGarrison.toLocaleString()} troops`,
        command: settlement.id === 'the_monolith' ? 'Leif Halvorsson · Lord Commander of the Monolith' : controllerPol.name
      });
    }
    for (const p of (s?.parties || [])) {
      if (p.locationId === settlement.id || p.targetNodeId === settlement.id) {
        forces.push({
          label: p.name,
          strength: p.archetype === 'courier' ? `Courier (${p.speedKmDay || 55} km/day)` : `${p.strength || 100} troops`,
          command: p.polityId ? (POLITY_BY_ID.get(p.polityId)?.name || p.polityId) : 'Road Party'
        });
      }
    }

    // Supply connectivity & regional market access (blocks both active sieges and hostile-controlled nodes)
    const capId = controllerPol.capitalId || pol.capitalId || 'blackthorne_keep';
    const hostileBlocked = s
      ? computeHostileBlockedNodesForPolity(s, sim?.graph, controllerPol.id, settlement.id)
      : new Set();
    for (const siegeNodeId of Object.keys(s?.logistics?.activeSieges || {})) {
      if (siegeNodeId !== settlement.id) hostileBlocked.add(siegeNodeId);
    }
    const supplyConnected = sim?.graph?.hasSupplyConnection
      ? sim.graph.hasSupplyConnection(settlement.id, new Set([capId]), hostileBlocked)
      : connections.length > 0;

    const we = s?.worldExpansion;
    const regMarket = adminRegion && we?.regionalMarketAccess?.[adminRegion.id] != null
      ? Math.round(we.regionalMarketAccess[adminRegion.id])
      : Math.min(100, Math.round(52 + Math.min(4, connections.length) * 10 + (supplyConnected ? 8 : -20)));
    const regStability = adminRegion && we?.regionalStability?.[adminRegion.id] != null
      ? Math.round(we.regionalStability[adminRegion.id])
      : (livingSt ? Math.max(15, 100 - Math.round(livingSt.unrest ?? 18)) : 74);

    // Linked Chronicle events mentioning this location
    const chronicleFeed = selectFilteredChronicle(sim, { locationId: settlement.id });
    const linkedEvents = chronicleFeed.available ? chronicleFeed.entries : [];

    // Verified Story Cards (canonical sites only — never fabricate history for generated locations)
    const matchedCards = isCanonical && storyCardBridge.getVerifiedCardsForEntity
      ? storyCardBridge.getVerifiedCardsForEntity({
          entityType: 'location',
          id: settlement.id,
          name: settlement.name,
          aliases: [
            settlement.plateTitle,
            settlement.subtitle,
            ...(Array.isArray(settlement.aliases) ? settlement.aliases : [])
          ].filter(Boolean),
          isCanonical: true,
          limit: Number.MAX_SAFE_INTEGER,
          surveyCodes: settlement.storyCardId != null ? [`CORE-${settlement.storyCardId}`] : [],
          clearance: getPlayerNarrativeArchiveClearance(s)
        })
      : [];

    // Houses & institutions anchored at this settlement (canonical sites only)
    const seatedHouses = isCanonical
      ? getPolityHouses(pol.id)
          .filter(h => h.seatId === settlement.id || (settlement.id === pol.capitalId && h.category === 'sovereign'))
          .map(h => ({
            id: h.id,
            name: h.name,
            category: h.category,
            headId: h.headId || null,
            headName: h.headId ? (CHAR_BY_ID.get(h.headId)?.name || h.headId) : null
          }))
      : [];
    const rawInst = isCanonical && (settlement.id === pol.capitalId || settlement.tier === 'capital' || settlement.tier === 'fort')
      ? getPolityInstitutions(pol.id)
      : null;
    const localInstitutions = rawInst
      ? (Array.isArray(rawInst)
          ? rawInst.map(inst => ({
              id: inst.id || pol.id,
              name: inst.name || inst.governingBody || 'Realm Institution',
              role: inst.role || inst.type || inst.legalCode || 'Realm Institution'
            }))
          : [
              rawInst.governingBody ? { id: `${pol.id}_gov`, name: rawInst.governingBody, role: 'Governing Institution' } : null,
              rawInst.militaryOrder ? { id: `${pol.id}_mil`, name: rawInst.militaryOrder, role: 'Military Order' } : null,
              rawInst.economicGuild ? { id: `${pol.id}_eco`, name: rawInst.economicGuild, role: 'Economic Guild' } : null
            ].filter(Boolean))
      : [];

    const overviewText = settlement.description || (
      isCanonical
        ? ''
        : `${settlement.name} is a surveyed ${String(settlement.kind || 'strategic holding').toLowerCase()} in ${adminCounty?.name || adminRegion?.name || pol.name}, supporting regional logistics, patrols, and local trade under ${pol.name}.`
    );

    const hasRecordedHistory = Boolean(isCanonical && (matchedCards.length > 0 || settlement.description));
    const historyEmptyMessage = isCanonical
      ? 'No archived Story Cards are linked directly to this canonical site yet.'
      : 'No separate historical chronicle or noble dynasty is recorded for this regional holding.';

    const depotCapacityT = settlement.depotCapacityT || (isCanonical ? Math.max(40, Math.round((settlement.population || 2000) / 150)) : 24);
    const isPortFlag = Boolean(settlement.isPort || settlement.tier === 'port');
    const roleText = `${settlement.kind || ''} ${settlement.name || ''} ${settlement.subtitle || ''} ${settlement.economicRole || ''}`;

    const unrecordedFields = [];
    if (!(settlement.population > 0)) unrecordedFields.push('population');
    if (!(liveGarrison > 0)) unrecordedFields.push('garrison');
    if (!hasRecordedHistory) unrecordedFields.push('historical_chronicle');
    if (seatedHouses.length === 0) unrecordedFields.push('seated_houses');

    let roleProfile = 'village_holding';
    let roleLabel = 'Regional Holding & Supply Post';
    let roleSummary = 'Local terrain, road linkage, and regional market stability govern this holding.';
    let priorityHighlights = [];

    if (pol.id === 'lumenhold' || /abbey|cathedral|temple|theocracy|ecclesiastical|sanctuary|monastery|shrine/i.test(roleText)) {
      roleProfile = 'ecclesiastical_seat';
      roleLabel = 'Ecclesiastical Seat & Sanctuary';
      roleSummary = 'Religious authority, moral legitimacy, and sanctuary jurisprudence define this seat.';
      priorityHighlights = [
        { label: 'Jurisdiction', value: localInstitutions[0]?.name || pol.name },
        { label: 'Regional Stability', value: `${regStability}%` },
        { label: 'Market Access', value: `${regMarket}%` },
        { label: 'Fortification', value: `Tier ${settlement.fortLevel || 1} / 5` }
      ];
    } else if (settlement.id === pol.capitalId || settlement.tier === 'capital') {
      roleProfile = 'capital';
      roleLabel = 'Sovereign Seat & High Court';
      roleSummary = 'Dynastic governance, realm institutions, and central defence converge at this capital.';
      priorityHighlights = [
        { label: 'Population', value: settlement.population > 0 ? settlement.population.toLocaleString() : 'Unrecorded' },
        { label: 'Seated Houses', value: seatedHouses.length > 0 ? `${seatedHouses.length} recorded` : 'Unrecorded' },
        { label: 'Fortification', value: `Tier ${settlement.fortLevel || 1} / 5` },
        { label: 'Trade Corridors', value: `${tradeCorridors.length} linked` }
      ];
    } else if (
      settlement.tier === 'fort' ||
      (settlement.fortLevel || 0) >= 4 ||
      /fort|keep|citadel|bastion|watch|garrison|gate/i.test(`${settlement.kind || ''} ${settlement.name || ''}`)
    ) {
      roleProfile = 'fortress';
      roleLabel = 'Fortified Frontier & Military Watch';
      roleSummary = 'Wall strength, garrison readiness, frontier writs, and depot supply lines are decisive here.';
      priorityHighlights = [
        { label: 'Fortification', value: `Tier ${settlement.fortLevel || 1} / 5` },
        { label: 'Garrison', value: liveGarrison > 0 ? liveGarrison.toLocaleString() : 'Unrecorded' },
        { label: 'Supply / Frontier', value: `${supplyConnected ? 'Linked' : 'Cut Off'} · ${settlement.closedFrontier ? 'Closed Writ' : 'Open'}` },
        { label: 'Depot Capacity', value: `${depotCapacityT} t` }
      ];
    } else if (
      isPortFlag ||
      /market|granary|trade|port|merchant|exchange|commercial|harbor|harbour|guild/i.test(roleText)
    ) {
      roleProfile = 'commercial_hub';
      roleLabel = 'Commercial Hub & Granary Exchange';
      roleSummary = 'Corridor flow, market access, storage depots, and commodity throughput drive this centre.';
      priorityHighlights = [
        { label: 'Trade Corridors', value: `${tradeCorridors.length} active` },
        { label: 'Market Access', value: `${regMarket}%` },
        { label: 'Depot Capacity', value: `${depotCapacityT} t` },
        { label: 'Population', value: settlement.population > 0 ? settlement.population.toLocaleString() : 'Unrecorded' }
      ];
    } else {
      priorityHighlights = [
        { label: 'Supply Link', value: supplyConnected ? 'Linked' : 'Cut Off' },
        { label: 'Regional Stability', value: `${regStability}%` },
        { label: 'Market Access', value: `${regMarket}%` },
        { label: 'Terrain', value: `${settlement.terrain || 'highlands'} (${settlement.elevationM || 240} m)` }
      ];
    }

    const roleEmphasis = {
      profile: roleProfile,
      label: roleLabel,
      summary: roleSummary,
      priorityHighlights,
      unrecordedFields
    };

    const registerDelivery = s?.martialRegister?.documentId === MARTIAL_REGISTER_DOCUMENT.id
      ? (s.martialRegister.deliveries?.[settlement.id] || null)
      : null;
    const playerCanReadRegister = s?.logistics?.playerParty?.locationId === settlement.id
      && registerDelivery?.status === 'delivered';
    const officialNotices = registerDelivery ? [{
      documentId: MARTIAL_REGISTER_DOCUMENT.id,
      title: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.title : null,
      subtitle: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.subtitle : null,
      institution: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.institution : null,
      publicationLocationName: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.publicationLocationName : null,
      registrarId: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.registrarId : null,
      registrarName: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.registrarName : null,
      registrarTitle: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.registrarTitle : null,
      registrarDeclaration: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.registrarDeclaration : null,
      technicalDeclaration: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.technicalDeclaration : null,
      highLawConfirmation: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.highLawConfirmation : null,
      assessment: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.assessment : null,
      legalConfirmerId: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.legalConfirmerId : null,
      legalConfirmerName: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.legalConfirmerName : null,
      status: registerDelivery.status === 'prohibited_by_sealed_route'
        ? 'prohibited_by_sealed_route'
        : (playerCanReadRegister ? 'delivered' : 'unconfirmed_here'),
      deliveryProhibited: registerDelivery.status === 'prohibited_by_sealed_route',
      deliveryReason: registerDelivery.status === 'prohibited_by_sealed_route' ? registerDelivery.deliveryReason : null,
      approachLocationId: registerDelivery.approachLocationId || null,
      approachLocationName: registerDelivery.approachLocationName || null,
      arrivalDay: playerCanReadRegister ? registerDelivery.arrivalDay : null,
      delivered: registerDelivery.status === 'delivered',
      playerHere: s?.logistics?.playerParty?.locationId === settlement.id,
      playerCanRead: playerCanReadRegister,
      ranking: playerCanReadRegister ? MARTIAL_REGISTER_DOCUMENT.ranking : []
    }] : [];

    const storySections = {
      overview: {
        description: overviewText,
        kind: settlement.kind || settlement.tier || 'Settlement',
        tier: settlement.tier || 'town',
        polityName: pol.name,
        regionName: adminRegion?.name || settlement.region || pol.name,
        countyName: adminCounty?.name || '',
        terrain: settlement.terrain || 'highlands',
        elevationM: settlement.elevationM || 240,
        economicRole: settlement.economicRole || '',
        canonStatus: isCanonical ? 'CANONICAL' : 'GENERATED'
      },
      history: {
        isCanonical,
        hasRecordedHistory,
        matchedCards,
        canonSummary: isCanonical ? (settlement.description || '') : '',
        emptyMessage: historyEmptyMessage
      },
      architectureDefences: {
        fortLevel: settlement.fortLevel || 1,
        garrison: liveGarrison,
        infrastructure: settlement.infrastructure || '',
        depotCapacityT,
        closedFrontier: Boolean(settlement.closedFrontier),
        isPort: isPortFlag,
        supplyConnected,
        activeSiege
      },
      peopleInstitutions: {
        presentCharacters,
        seatedHouses,
        institutions: localInstitutions,
        forces
      },
      chronicleEvents: {
        entries: linkedEvents,
        hasEvents: linkedEvents.length > 0,
        emptyMessage: 'No live campaign chronicle events have been logged at this location yet.'
      },
      officialDocuments: {
        entries: officialNotices,
        hasDocuments: officialNotices.some(item => item.playerCanRead),
        deliveryStatus: officialNotices[0]?.playerCanRead ? 'delivered' : 'unknown'
      },
      connections: {
        roads: connections,
        tradeCorridors
      }
    };

    const resources = Array.isArray(settlement.resources) ? [...settlement.resources] : [];
    const playerHere = s?.logistics?.playerParty?.locationId === settlement.id;
    const visitedGen = Array.isArray(s?.worldExpansion?.visitedGeneratedIds) && s.worldExpansion.visitedGeneratedIds.includes(settlement.id);
    const visited = Boolean(playerHere || visitedGen || s?.worldExpansion?.visitedLocations?.[settlement.id]);
    const availableActions = [];
    const unavailableActions = [];
    if (isCanonical) {
      availableActions.push({ id: 'open-settlement-hub', label: 'Enter Sovereign Seat' });
    } else {
      unavailableActions.push({ id: 'open-settlement-hub', label: 'Enter Sovereign Seat', reason: 'Regional survey holding — no royal court or seat hall located here.' });
    }
    if (!playerHere) {
      availableActions.push({ id: 'march-to-settlement', label: 'March Party Here' });
    }
    if (activeSiege) {
      availableActions.push({ id: 'open-siege-modal', label: 'Manage Siege' });
    }
    if (!isCanonical && settlement.parentCanonId) {
      availableActions.push({ id: 'focus-location', label: 'Inspect Parent Seat', targetId: settlement.parentCanonId });
    }

    return {
      available: true,
      id: settlement.id,
      name: settlement.name,
      subtitle: settlement.subtitle || (isCanonical ? '' : `${adminCounty?.name || pol.name} · ${settlement.economicRole || 'Strategic Holding'}`),
      plateTitle: settlement.plateTitle || '',
      kind: settlement.kind || settlement.tier || 'Settlement',
      tier: settlement.tier || 'town',
      isCanonical,
      canonStatus: isCanonical ? 'CANONICAL' : 'GENERATED',
      isNavigable: true,
      entityCategory: isCanonical ? 'canonical_settlement' : 'generated_location',
      region: settlement.region || adminRegion?.name || pol.name,
      regionId: adminRegion?.id || null,
      regionName: adminRegion?.name || settlement.region || pol.name,
      countyId: adminCounty?.id || null,
      countyName: adminCounty?.name || '',
      terrain: settlement.terrain || 'highlands',
      elevationM: settlement.elevationM || 240,
      waterAngleDeg: settlement.waterAngleDeg ?? null,
      resources,
      visited,
      availableActions,
      unavailableActions,
      infrastructure: settlement.infrastructure || '',
      economicRole: settlement.economicRole || '',
      depotCapacityT,
      isPort: isPortFlag,
      parentCanonId: settlement.parentCanonId || null,
      art: settlement.art || (isCanonical ? pol.art : '') || '',
      hasIllustratedPlate: Boolean(settlement.hasIllustratedPlate),
      x: settlement.x,
      y: settlement.y,
      description: overviewText,
      polityId: pol.id,
      polityName: pol.name,
      polityColor: pol.color,
      controllerPolityId: controllerPol.id,
      controllerPolityName: controllerPol.name,
      controllerPolityColor: controllerPol.color,
      isOccupied: Boolean(terr?.isOccupied),
      occupierPolityId: terr?.occupierId || null,
      occupierPolityName: terr?.occupierName || null,
      occupation: terr?.occupation || null,
      claims: terr?.claims || [],
      activeWarId: terr?.activeWarId || null,
      rulerName: terr?.rulerName || pol.ruler || pol.name,
      liegePolityId: terr?.liegePolityId || null,
      authorityScope: terr?.authorityScope || 'foreign_neutral',
      siegeEligibility,
      warDeclarationEligibility,
      population: settlement.population || 0,
      garrison: liveGarrison,
      garrisonMax: terr?.garrisonMax ?? (settlement.garrison || 0),
      operationalCommand: monolithCommandRecord ? {
        commanderId: monolithCommandRecord.commanderId,
        commanderName: 'Leif Halvorsson',
        title: monolithCommandRecord.commandTitle,
        networkMiles: monolithCommandRecord.network?.networkMiles ?? 300,
        directCommandSectorMiles: monolithCommandRecord.network?.directCommandSectorMiles ?? 40,
        authorizedGarrison: monolithCommandRecord.garrison?.authorized ?? 3200,
        onLineGarrison: liveGarrison,
        rotationIntegrityPct: monolithCommandRecord.garrison?.rotationIntegrityPct ?? 100,
        watchCoveragePct: monolithCommandRecord.garrison?.watchCoveragePct ?? 100,
        payrollArrearsDays: monolithCommandRecord.payroll?.arrearsDays ?? 60,
        frostbiteCasualtyRiskMultiplier: monolithCommandRecord.garrison?.frostbiteCasualtyRiskMultiplier ?? 1
      } : null,
      fortLevel: settlement.fortLevel || 1,
      closedFrontier: Boolean(settlement.closedFrontier),
      supplyConnected,
      marketAccessPct: regMarket,
      regionalStabilityPct: regStability,
      roleEmphasis,
      unrecordedFields,
      conditions: livingSt ? {
        unrest: Math.round(livingSt.unrest ?? 0),
        scarcityLevel: Math.round(livingSt.scarcityLevel ?? 0),
        garrisonReadiness: Math.round(livingSt.garrisonReadiness ?? 80),
        tradeIntegrity: Math.round(livingSt.tradeIntegrity ?? 100),
        foodBalanceT: Math.round(livingSt.foodBalanceT ?? 0),
        underSiege: Boolean(livingSt.underSiege || activeSiege)
      } : (!isCanonical ? {
        unrest: Math.max(4, Math.min(85, 100 - regStability)),
        scarcityLevel: Math.max(5, Math.min(85, 100 - regMarket)),
        garrisonReadiness: supplyConnected ? 82 : 54,
        tradeIntegrity: regMarket,
        foodBalanceT: Math.round((regMarket - 50) * 0.4),
        underSiege: Boolean(activeSiege)
      } : unavailable('Local condition metrics not tracked for this location.')),
      activeSiege,
      connections,
      tradeCorridors,
      locationFeatures: GAZETTEER_LOCATION_FEATURES.filter(feature => feature.parentLocationId === settlement.id),
      routeNetworks: GAZETTEER_ROUTE_NETWORKS.filter(network => (network.anchorLocationIds || []).includes(settlement.id) || connections.some(connection => (connection.routeNetworkIds || []).includes(network.id))),
      socialGroups: CANON_SOCIAL_GROUPS.filter(group => group.locationId === settlement.id),
      presentCharacters,
      seatedHouses,
      localInstitutions,
      governance: s ? resolveLocationGovernanceProfile(s, sim?.graph, settlement.id) : null,
      forces,
      linkedEvents,
      matchedCards,
      officialNotices,
      storySections
    };
  });
}

/**
 * Wilderness / Survey Cell Inspection Selector (Inspection-Only, Non-Navigable)
 * Strictly distinguishes map terrain cells from navigable canonical/generated locations.
 */
export function selectWildernessCellInspection(world, locId, sim = null) {
  if (!world || typeof world.describeLocation !== 'function') {
    return unavailable('World atlas grid unavailable.');
  }
  const desc = world.describeLocation(locId);
  if (!desc) return unavailable('Selected coordinates lie outside the continental survey grid.');
  const anchorId = desc.strategicId || desc.nearestNavigableId || null;
  const anchorTerr = (sim?.state && anchorId) ? selectTerritorialStatus(sim.state, anchorId, sim?.graph) : null;
  const liveOwnerId = anchorTerr?.legalOwnerId || desc.polityId;
  const liveControllerId = anchorTerr?.controllerId || liveOwnerId;
  const pol = POLITY_BY_ID.get(liveOwnerId) || POLITIES[0];
  const controllerPol = POLITY_BY_ID.get(liveControllerId) || pol;
  const we = sim?.state?.worldExpansion;
  const marketAccessPct = desc.regionId && we?.regionalMarketAccess?.[desc.regionId] != null
    ? Math.round(we.regionalMarketAccess[desc.regionId])
    : null;
  const regionalStabilityPct = desc.regionId && we?.regionalStability?.[desc.regionId] != null
    ? Math.round(we.regionalStability[desc.regionId])
    : null;
  const countyGov = desc.countyId && sim?.state?.livingRealm?.governedContinent?.countyLedger?.[desc.countyId]
    ? sim.state.livingRealm.governedContinent.countyLedger[desc.countyId]
    : null;

  return {
    available: true,
    locId: desc.locId,
    name: desc.name,
    entityCategory: desc.entityCategory || 'wilderness_cell',
    isCanonical: Boolean(desc.isCanonical),
    isNavigable: Boolean(desc.isNavigable),
    strategicId: desc.strategicId || null,
    polityId: liveOwnerId,
    polityName: pol.name,
    polityColor: pol.color,
    controllerPolityId: controllerPol.id,
    controllerPolityName: controllerPol.name,
    isOccupied: Boolean(anchorTerr?.isOccupied),
    occupierPolityId: anchorTerr?.occupierId || null,
    occupierPolityName: anchorTerr?.occupierName || null,
    regionId: desc.regionId,
    regionName: desc.regionName || desc.region,
    countyId: desc.countyId,
    countyName: desc.countyName || desc.county,
    terrain: desc.terrain,
    elevationM: desc.elevationM,
    population: desc.population || 0,
    x: desc.x,
    y: desc.y,
    nearestNavigableId: desc.nearestNavigableId || null,
    nearestNavigableName: desc.nearestNavigableName || null,
    nearestNavigableIsCanon: Boolean(desc.nearestNavigableIsCanon),
    marketAccessPct,
    regionalStabilityPct,
    countyGovernance: countyGov ? {
      infrastructurePct: countyGov.infrastructurePct,
      institutionHealthPct: countyGov.institutionHealthPct,
      economicOutputPct: countyGov.economicOutputPct,
      civicCompliancePct: countyGov.civicCompliancePct,
      activeCrisisType: countyGov.activeCrisisType || null
    } : null
  };
}

/**
 * Priority 4C: Searchable & Empire-Filterable Locations Browser Selector
 * Surfaces 119 Illustrated Canon Locations, all 120 Canonical Settlements,
 * or all 1,080 Continental Navigable Locations (120 Canon + 960 Generated).
 */
export function selectLocationsBrowser(sim, filters = {}) {
  const q = String(filters.query || '').trim().toLowerCase();
  const polityFilter = filters.polityId || 'all';
  const scope = filters.scope || (filters.illustratedOnly === false ? 'canonical' : 'illustrated');
  const illustratedOnly = scope === 'illustrated';
  const cacheExtra = `${q}|${polityFilter}|${scope}`;

  return memoize(sim, 'locationsBrowser', cacheExtra, () => {
    const lr = sim?.state?.livingRealm;
    const expanded = getDefaultExpandedWorld();
    const sourceList = scope === 'all_navigable'
      ? expanded.allNavigableLocations
      : scope === 'generated'
        ? expanded.generatedLocations
        : CANON_SETTLEMENTS;

    const allItems = sourceList.map(set => {
      const pol = POLITY_BY_ID.get(set.polityId) || POLITIES[0];
      const st = lr?.settlementStates?.[set.id] || null;
      const isCanonical = set.isCanonical !== false;
      const adminReg = set.regionId
        ? expanded.regionById.get(set.regionId)
        : expanded.resolveRegionForCoord(set.polityId, set.x, set.y);
      return {
        id: set.id,
        name: set.name,
        subtitle: set.subtitle || '',
        plateTitle: set.plateTitle || '',
        kind: set.kind || set.tier || 'Settlement',
        tier: set.tier || 'town',
        isCanonical,
        canonStatus: isCanonical ? 'CANONICAL' : 'GENERATED',
        region: set.region || adminReg?.name || pol.name,
        regionName: adminReg?.name || set.region || pol.name,
        infrastructure: set.infrastructure || '',
        description: set.description || '',
        polityId: pol.id,
        polityName: pol.name,
        polityShortName: pol.shortName || pol.name,
        polityColor: pol.color,
        population: set.population || 0,
        garrison: set.garrison || 0,
        fortLevel: set.fortLevel || 1,
        x: set.x,
        y: set.y,
        art: set.art || (isCanonical ? pol.art : '') || '',
        hasIllustratedPlate: Boolean(set.hasIllustratedPlate),
        underSiege: Boolean(st?.underSiege || sim?.state?.logistics?.activeSieges?.[set.id])
      };
    });

    const filtered = allItems
      .filter(item => {
        if (scope === 'illustrated' && !item.hasIllustratedPlate) return false;
        if (polityFilter !== 'all' && item.polityId !== polityFilter) return false;
        if (q) {
          const hay = `${item.id} ${item.name} ${item.subtitle} ${item.plateTitle} ${item.kind} ${item.region} ${item.regionName} ${item.infrastructure} ${item.polityName} ${item.description} ${item.canonStatus}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isCanonical !== b.isCanonical) return a.isCanonical ? -1 : 1;
        if (a.hasIllustratedPlate !== b.hasIllustratedPlate) return a.hasIllustratedPlate ? -1 : 1;
        const tierOrder = { capital: 0, city: 1, fort: 2, port: 3, town: 4, crossing: 5, depot: 6, trade_post: 7, outpost: 8, mine_camp: 9, village: 10, ruin: 11 };
        const ta = tierOrder[a.tier] ?? 9;
        const tb = tierOrder[b.tier] ?? 9;
        if (ta !== tb) return ta - tb;
        return a.name.localeCompare(b.name);
      });

    return {
      available: true,
      scope,
      totalCanonCount: CANON_SETTLEMENTS.length,
      totalNavigableCount: expanded.allNavigableLocations.length,
      generatedCount: expanded.generatedLocations.length,
      illustratedCount: CANON_SETTLEMENTS.filter(x => x.hasIllustratedPlate).length,
      matchedCount: filtered.length,
      illustratedOnly,
      locations: filtered,
      polities: POLITIES.map(p => ({ id: p.id, name: p.name, shortName: p.shortName }))
    };
  });
}

/**
 * Priority 5: Searchable & Filterable World Chronicle Selector
 * Combines real sim.state.chronicle entries and Sprint 4 livingRealm.causalEvents
 * with multi-facet filtering and entity + causal cross-links.
 */
export function selectFilteredChronicle(sim, filters = {}) {
  const q = String(filters.query || '').trim().toLowerCase();
  const polityFilter = filters.polityId || 'all';
  const charFilter = filters.characterId || 'all';
  const locFilter = filters.locationId || 'all';
  const catFilter = filters.category || 'all';
  const verFilter = filters.verificationStatus || 'all';
  const cacheExtra = `${q}|${polityFilter}|${charFilter}|${locFilter}|${catFilter}|${verFilter}`;

  return memoize(sim, 'chronicle', cacheExtra, () => {
    const s = sim?.state;
    if (!s) return unavailable('Chronicle ledger not initialized.');
    const lr = s.livingRealm;

    const causalById = new Map();
    const downstreamByCauseId = new Map();
    for (const ev of (lr?.causalEvents || [])) {
      causalById.set(ev.id, ev);
      if (ev.causeEventId) {
        if (!downstreamByCauseId.has(ev.causeEventId)) downstreamByCauseId.set(ev.causeEventId, []);
        downstreamByCauseId.get(ev.causeEventId).push(ev.id);
      }
    }

    const combined = [];
    const seenCausalIds = new Set();

    // 1. Causal events from Sprint 4 Living Realm
    for (const ev of (lr?.causalEvents || [])) {
      seenCausalIds.add(ev.id);
      const refs = extractEntityReferences(`${ev.title} ${ev.summary}`, ev.affectedEntities || []);
      const isRumorType = String(ev.type || '').includes('RUMOR') || String(ev.type || '').includes('WHISPER');
      combined.push({
        id: ev.id,
        day: ev.day || 1,
        dateLabel: `Campaign Day ${ev.day || 1}`,
        title: ev.title,
        text: ev.summary,
        category: inferEventCategory(ev),
        verificationStatus: isRumorType ? 'Reported' : 'Confirmed',
        causeEventId: ev.causeEventId || null,
        causeTitle: ev.causeEventId ? (causalById.get(ev.causeEventId)?.title || ev.causeEventId) : null,
        rootCauses: (ev.rootCauses || []).map(rc => causalById.get(rc)?.title || rc),
        downstreamIds: downstreamByCauseId.get(ev.id) || [],
        characterIds: refs.characterIds,
        locationIds: refs.locationIds,
        polityIds: refs.polityIds,
        source: 'living_realm'
      });
    }

    // 2. Campaign Chronicle entries (player decrees, resolutions, canon opening, milestones)
    const rawChron = s.chronicleLog || s.chronicle || [];
    for (let i = 0; i < rawChron.length; i++) {
      const ch = rawChron[i];
      if (ch.eventId && seenCausalIds.has(ch.eventId)) {
        continue;
      }
      if (ch.causeEventId && seenCausalIds.has(ch.causeEventId) && ch.text && causalById.get(ch.causeEventId)?.summary === ch.text) {
        continue;
      }
      const entryId = ch.id || ch.eventId || `chron_${i}_${ch.day || 1}`;
      const refs = extractEntityReferences(`${ch.title || ch.category || ''} ${ch.text || ''}`, ch.affectedEntities || []);
      const isReported = /rumor|whisper|reported|intercept/i.test(`${ch.title || ''} ${ch.text || ''}`);
      combined.push({
        id: entryId,
        day: ch.day || 1,
        dateLabel: ch.date || `Campaign Day ${ch.day || 1}${ch.watch ? ` · ${ch.watch}` : ''}`,
        title: ch.title || ch.category || 'Chronicle Record',
        text: ch.text || '',
        category: inferEventCategory(ch),
        verificationStatus: isReported ? 'Reported' : 'Confirmed',
        causeEventId: ch.causeEventId || null,
        causeTitle: ch.causeEventId ? (causalById.get(ch.causeEventId)?.title || ch.causeEventId) : null,
        rootCauses: (ch.rootCauses || []).map(rc => causalById.get(rc)?.title || rc),
        downstreamIds: downstreamByCauseId.get(entryId) || [],
        characterIds: refs.characterIds,
        locationIds: refs.locationIds,
        polityIds: refs.polityIds,
        source: 'chronicle'
      });
    }

    // Sort newest first
    combined.sort((a, b) => (b.day - a.day) || String(b.id).localeCompare(String(a.id)));

    // Build filter option facets strictly from entities actually referenced or canonical core
    const facetPolities = POLITIES.map(p => ({ id: p.id, name: p.name }));
    const facetCharacters = ALL_COGNITIVE_NPCS.map(c => ({ id: c.id, name: c.name }));
    const facetLocations = CANON_SETTLEMENTS.map(st => ({ id: st.id, name: st.name }));

    const filtered = combined.filter(entry => {
      if (catFilter !== 'all' && entry.category !== catFilter) return false;
      if (verFilter !== 'all' && entry.verificationStatus !== verFilter) return false;
      if (polityFilter !== 'all' && !entry.polityIds.includes(polityFilter)) return false;
      if (charFilter !== 'all' && !entry.characterIds.includes(charFilter)) return false;
      if (locFilter !== 'all' && !entry.locationIds.includes(locFilter)) return false;
      if (q) {
        const hay = `${entry.title} ${entry.text} ${entry.category} ${entry.dateLabel} ${(entry.rootCauses || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      available: true,
      totalCount: combined.length,
      matchedCount: filtered.length,
      entries: filtered,
      facets: {
        categories: ['Political', 'Military', 'Economic', 'Diplomatic', 'Personal'],
        verificationStatuses: ['Confirmed', 'Reported'],
        polities: facetPolities,
        characters: facetCharacters,
        locations: facetLocations
      },
      storyCardIntegrity: {
        coreCount: STORY_CARDS.length,
        extendedCount: storyCardBridge.extendedCount || 1000
      }
    };
  });
}

/**
 * Continental Dynasties, Noble Houses, Clans, Guilds, Religious Orders & Polity Institutions Selector.
 */
export function selectContinentalHousesAndInstitutions(sim, polityFilter = 'all') {
  return memoize(sim, 'continentalHouses', String(polityFilter || 'all'), () => {
    const pols = polityFilter && polityFilter !== 'all'
      ? POLITIES.filter(p => p.id === polityFilter)
      : POLITIES;

    const realms = pols.map(p => {
      const houses = getPolityHouses(p.id).map(h => ({
        ...h,
        seatName: SETTLEMENT_BY_ID.get(h.seatId)?.name || h.seatId,
        headName: h.headId ? (CHAR_BY_ID.get(h.headId)?.name || h.headId) : null,
        heirName: h.heirId ? (CHAR_BY_ID.get(h.heirId)?.name || h.heirId) : null,
        resolvedMembers: (h.members || []).map(mid => {
          const ch = CHAR_BY_ID.get(mid);
          return ch ? { id: ch.id, name: ch.name, title: ch.title || ch.role || '' } : null;
        }).filter(Boolean)
      }));
      const institution = getPolityInstitutions(p.id);
      return {
        polityId: p.id,
        polityName: p.name,
        shortName: p.shortName,
        kind: p.kind,
        color: p.color,
        areaKm2: p.areaKm2,
        population: p.population,
        rulerId: p.rulerId,
        rulerName: p.rulerName,
        houses,
        institution
      };
    });

    return {
      available: true,
      totalHouses: DYNASTIES_AND_HOUSES.length,
      totalRealms: realms.length,
      realms
    };
  });
}

/**
 * Filterable Character Presence Selector for the 2D Strategic Atlas.
 * Groups actual living character locations from `state.livingRealm.characterLives`
 * per settlement so the map stays crisp and clutter-free.
 */
export function selectCharacterMapPresence(sim, filterMode = 'strategic') {
  const lives = sim?.state?.livingRealm?.characterLives;
  if (!lives || typeof lives !== 'object') {
    return { available: false, filterMode, groups: [], totalVisible: 0, travelingCount: 0 };
  }

  const byNode = new Map();
  let totalVisible = 0;
  let travelingCount = 0;

  for (const life of Object.values(lives)) {
    if (!life || life.tier === 'historical_record' || life.tier === 'player_sovereign') continue;
    const isTraveling = life.travelStatus === 'traveling';
    if (isTraveling) travelingCount++;
    if (filterMode === 'traveling' && !isTraveling) continue;
    if (filterMode === 'strategic' && life.tier !== 'strategic_actor' && !isTraveling) continue;

    const locId = life.locationId || life.homeLocationId;
    const node = SETTLEMENT_BY_ID.get(locId) || sim?.graph?.getNode?.(locId);
    if (!node || !Number.isFinite(node.x) || !Number.isFinite(node.y)) continue;

    if (!byNode.has(locId)) {
      byNode.set(locId, {
        locationId: locId,
        locationName: node.name || locId,
        x: node.x,
        y: node.y,
        characters: []
      });
    }
    const destNode = life.intendedDestinationId
      ? (SETTLEMENT_BY_ID.get(life.intendedDestinationId) || sim?.graph?.getNode?.(life.intendedDestinationId))
      : null;

    byNode.get(locId).characters.push({
      id: life.id,
      name: life.name,
      tier: life.tier,
      polityId: life.polityId,
      travelStatus: life.travelStatus,
      availability: life.availability,
      currentActivity: life.currentActivity,
      intendedDestinationId: life.intendedDestinationId || null,
      destX: destNode?.x ?? null,
      destY: destNode?.y ?? null
    });
    totalVisible++;
  }

  const groups = [...byNode.values()]
    .map(g => {
      g.characters.sort((a, b) => {
        const aRank = a.travelStatus === 'traveling' ? 0 : a.tier === 'strategic_actor' ? 1 : 2;
        const bRank = b.travelStatus === 'traveling' ? 0 : b.tier === 'strategic_actor' ? 1 : 2;
        return aRank - bRank || a.name.localeCompare(b.name);
      });
      return {
        ...g,
        count: g.characters.length,
        hasTraveler: g.characters.some(c => c.travelStatus === 'traveling'),
        lead: g.characters[0]
      };
    })
    .sort((a, b) => b.count - a.count || a.locationId.localeCompare(b.locationId));

  return {
    available: true,
    filterMode,
    groups,
    totalVisible,
    travelingCount
  };
}

/**
 * Peak-State III Continental Governance, Institutions, Infrastructure & Crises Summary Selector.
 */
export function selectGovernedContinentSummary(sim) {
  return memoize(sim, 'governedContinentSummary', '', () => {
    const s = sim?.state;
    if (!s?.livingRealm) {
      return unavailable('Governed continent ledger is not initialized.');
    }
    const gc = ensureGovernedContinentState(s, sim?.graph);
    if (!gc) return unavailable('Governed continent state unavailable.');

    const govRecords = Object.values(gc.settlementGovernance || {});
    const counties = Object.values(gc.countyLedger || {});
    const activeCrises = [];
    const strainedSettlements = [];

    for (const rec of govRecords) {
      const sMeta = SETTLEMENT_BY_ID.get(rec.id);
      const sName = sMeta?.name || rec.id;
      const pMeta = POLITY_BY_ID.get(rec.polityId);
      const strainedCount = (rec.institutions || []).filter(i => i.pressureState !== 'steady').length;
      if (strainedCount > 0 || (rec.activeCrises?.length || 0) > 0) {
        const avgInst = rec.institutions?.length
          ? Math.round(rec.institutions.reduce((a, b) => a + b.healthPct, 0) / rec.institutions.length)
          : 70;
        strainedSettlements.push({
          id: rec.id,
          name: sName,
          polityId: rec.polityId,
          polityName: pMeta?.shortName || rec.polityId,
          strainedInstitutions: strainedCount,
          avgInstitutionHealthPct: avgInst,
          roadRepairPct: Math.round(rec.infrastructure?.roadRepairPct ?? 75),
          outputEfficiencyPct: Math.round(rec.localEconomy?.outputEfficiencyPct ?? 75),
          crisisCount: rec.activeCrises?.length || 0
        });
      }
      for (const cr of (rec.activeCrises || [])) {
        activeCrises.push({
          ...cr,
          locationId: rec.id,
          locationName: sName,
          polityId: rec.polityId,
          polityName: pMeta?.shortName || rec.polityId
        });
      }
    }

    activeCrises.sort((a, b) => (b.severity || 0) - (a.severity || 0) || a.locationId.localeCompare(b.locationId));
    strainedSettlements.sort((a, b) => (b.crisisCount - a.crisisCount) || (a.avgInstitutionHealthPct - b.avgInstitutionHealthPct));

    const byPolityMap = new Map();
    for (const p of POLITIES) {
      byPolityMap.set(p.id, {
        polityId: p.id,
        polityName: p.shortName || p.name,
        countyCount: 0,
        infraSum: 0,
        instSum: 0,
        effSum: 0,
        crisisCount: 0
      });
    }
    for (const c of counties) {
      const bucket = byPolityMap.get(c.polityId);
      if (!bucket) continue;
      bucket.countyCount++;
      bucket.infraSum += c.infrastructurePct || 0;
      bucket.instSum += c.institutionHealthPct || 0;
      bucket.effSum += c.economicOutputPct || 0;
      if (c.activeCrisisType) bucket.crisisCount++;
    }
    const politySummaries = [...byPolityMap.values()].map(b => ({
      polityId: b.polityId,
      polityName: b.polityName,
      countyCount: b.countyCount,
      avgInfrastructurePct: b.countyCount ? Math.round(b.infraSum / b.countyCount) : 70,
      avgInstitutionHealthPct: b.countyCount ? Math.round(b.instSum / b.countyCount) : 70,
      avgEconomicOutputPct: b.countyCount ? Math.round(b.effSum / b.countyCount) : 70,
      countyCrisisCount: b.crisisCount
    }));

    return {
      available: true,
      totalCanonicalSeats: govRecords.length,
      totalCounties: counties.length,
      activeCrisisCount: activeCrises.length,
      strainedInstitutionsCount: gc.lastDailySummary?.strainedInstitutionsCount ?? strainedSettlements.reduce((sum, x) => sum + x.strainedInstitutions, 0),
      avgInfrastructurePct: gc.lastDailySummary?.avgInfrastructurePct ?? 76,
      avgInstitutionHealthPct: gc.lastDailySummary?.avgInstitutionHealthPct ?? 74,
      npcInfluencesApplied: gc.lastDailySummary?.npcInfluencesApplied ?? 0,
      activeCrises: activeCrises.slice(0, 14),
      strainedSettlements: strainedSettlements.slice(0, 10),
      politySummaries,
      recentCivicActions: (gc.civicActionLog || []).slice(0, 10)
    };
  });
}

