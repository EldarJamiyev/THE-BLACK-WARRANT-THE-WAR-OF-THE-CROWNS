/**
 * Phase 7.1 — Authoritative Territorial Control, War, Siege, Occupation & Peace Engine
 * (game/territorial-war-engine.js)
 *
 * Strictly Pure-2D, zero runtime dependencies, deterministic.
 * Single source of truth for:
 *  - Live settlement & county sovereignty + military occupation (420 counties + 120+ canonical seats)
 *  - Active wars, truces, casus belli, and warscore math
 *  - Deterministic field battle auto-resolution + battleHistory logging
 *  - Siege completion -> occupation/liberation (starvation, negotiated surrender, breach assault)
 *  - Bilateral peace treaties (territorial cession, reparations, vassalage, captive release, white peace, truce locks)
 *  - Holding steward appointments and controlEpoch dirty-region invalidation for TerrainBaker & MapRenderer
 */

import { CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { applyTreasuryDelta } from './economy.js';

export const CASUS_BELLI_CATALOG = Object.freeze({
  border_reclamation: {
    id: 'border_reclamation',
    label: 'Frontier Border Reclamation',
    legalityDelta: -2,
    warscoreMultiplier: 1.0,
    summary: 'Enforce surveyed boundary markers and contested frontier holdings by arms.'
  },
  compact_enforcement: {
    id: 'compact_enforcement',
    label: 'Continental Compact Enforcement',
    legalityDelta: 2,
    warscoreMultiplier: 1.05,
    summary: 'Respond to treaty breach, illegal border incursion, or usurpation under written Compact law.'
  },
  succession_claim: {
    id: 'succession_claim',
    label: 'High Throne Succession Contest',
    legalityDelta: 0,
    warscoreMultiplier: 1.15,
    summary: 'Contest a rival claimant’s seats and electoral leverage during the Interregnum.'
  },
  retaliatory_expedition: {
    id: 'retaliatory_expedition',
    label: 'Retaliatory Relief & Reparations',
    legalityDelta: 0,
    warscoreMultiplier: 1.0,
    summary: 'Counter-offensive against raids, supply interdiction, or hostile siege lines.'
  }
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function deterministicRoll(seed, salt = 0) {
  let x = (Math.imul(Number(seed) || 1337, 2654435761) ^ Math.imul(Number(salt) || 17, 2246822519)) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 3266489917) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Derive a deterministic county index (0..419) for a settlement when world grid isn't mounted yet,
 * or read from an explicit settlement->county map when available.
 */
function resolveSettlementCountyId(settlement, index, countyBySettlementId = null) {
  if (countyBySettlementId && countyBySettlementId[settlement.id] !== undefined) {
    return countyBySettlementId[settlement.id];
  }
  if (Number.isInteger(settlement.countyId) && settlement.countyId >= 0) {
    return settlement.countyId;
  }
  return index % 420;
}

/**
 * Initialize authoritative territorial control across all 120+ canonical settlements and 420 counties.
 */
export function createInitialTerritorialControl(options = {}) {
  const countyBySettlementId = options.countyBySettlementId || null;
  const settlements = {};
  const counties = {};

  for (let i = 0; i < CANON_SETTLEMENTS.length; i++) {
    const st = CANON_SETTLEMENTS[i];
    const countyId = resolveSettlementCountyId(st, i, countyBySettlementId);
    const garrisonMax = Math.max(80, Math.round(Number(st.garrison) || 250));
    settlements[st.id] = {
      id: st.id,
      name: st.name,
      countyId,
      sovereignPolityId: st.polityId,
      occupierPolityId: null,
      garrisonCount: garrisonMax,
      garrisonMax,
      fortLevel: Math.max(1, Number(st.fortLevel) || 1),
      devastationPct: 0,
      autonomyPct: st.polityId === 'garamov_domain' ? 0 : 10,
      corePolityIds: [st.polityId],
      claimPolityIds: [],
      stewardCharacterId: null,
      lastControlChangeDay: 0
    };
    if (!counties[countyId]) {
      counties[countyId] = {
        id: countyId,
        sovereignPolityId: st.polityId,
        occupierPolityId: null,
        settlementIds: [st.id]
      };
    } else {
      counties[countyId].settlementIds.push(st.id);
    }
  }

  return {
    controlEpoch: 1,
    settlements,
    counties,
    territorialTransfers: []
  };
}

/**
 * Initialize authoritative war, truce, and claim ledgers.
 */
export function createInitialWarRegistry() {
  return {
    wars: [],
    warHistory: [],
    truces: [],
    claims: [
      { id: 'claim_valedorn_high_throne', claimantPolityId: 'garamov_domain', targetSettlementId: 'valedorn_city', targetPolityId: 'valedorn', type: 'succession_claim', strength: 'strong', issuedDay: 1 },
      { id: 'claim_blackfen_causeway', claimantPolityId: 'garamov_domain', targetSettlementId: 'blackfen', targetPolityId: 'valedorn', type: 'border_reclamation', strength: 'pressed', issuedDay: 1 },
      { id: 'claim_goldmere_corridor', claimantPolityId: 'ashen', targetSettlementId: 'goldmere', targetPolityId: 'ordel', type: 'border_reclamation', strength: 'pressed', issuedDay: 1 },
      { id: 'claim_monolith_approaches', claimantPolityId: 'garam', targetSettlementId: 'frostgate', targetPolityId: 'garamov_domain', type: 'compact_dispute', strength: 'contested', issuedDay: 1 }
    ]
  };
}

/**
 * Ensure territorialControl, warRegistry, and chronicle.battleHistory exist on any state (including migrated saves).
 */
export function ensureTerritorialWarState(state) {
  if (!state) return null;
  if (!state.territorialControl || !state.territorialControl.settlements) {
    state.territorialControl = createInitialTerritorialControl();
  }
  if (!Array.isArray(state.territorialControl.territorialTransfers)) {
    state.territorialControl.territorialTransfers = [];
  }
  if (!Number.isFinite(Number(state.territorialControl.controlEpoch))) {
    state.territorialControl.controlEpoch = 1;
  }
  if (!state.wars || !Array.isArray(state.wars)) {
    const reg = createInitialWarRegistry();
    state.wars = reg.wars;
    state.warHistory = Array.isArray(state.warHistory) ? state.warHistory : reg.warHistory;
    state.truces = Array.isArray(state.truces) ? state.truces : reg.truces;
    state.claims = Array.isArray(state.claims) ? state.claims : reg.claims;
  } else {
    if (!Array.isArray(state.warHistory)) state.warHistory = [];
    if (!Array.isArray(state.truces)) state.truces = [];
    if (!Array.isArray(state.claims)) state.claims = createInitialWarRegistry().claims;
  }
  if (!Array.isArray(state.battleHistory)) {
    state.battleHistory = Array.isArray(state.chronicle?.battleHistory)
      ? [...state.chronicle.battleHistory]
      : [];
  }
  return state.territorialControl;
}

export function getSettlementControl(state, settlementId) {
  ensureTerritorialWarState(state);
  return state.territorialControl.settlements[settlementId] || null;
}

export function getEffectiveOwnerPolity(state, settlementId) {
  const rec = getSettlementControl(state, settlementId);
  if (rec) return rec.occupierPolityId || rec.sovereignPolityId;
  return CANON_SETTLEMENTS.find(s => s.id === settlementId)?.polityId || null;
}

export function getSovereignOwnerPolity(state, settlementId) {
  const rec = getSettlementControl(state, settlementId);
  if (rec) return rec.sovereignPolityId;
  return CANON_SETTLEMENTS.find(s => s.id === settlementId)?.polityId || null;
}

export function getPolityControlledSettlements(state, polityId, { includeOccupied = true } = {}) {
  ensureTerritorialWarState(state);
  return Object.values(state.territorialControl.settlements).filter(rec => {
    if (includeOccupied) return (rec.occupierPolityId || rec.sovereignPolityId) === polityId;
    return rec.sovereignPolityId === polityId && !rec.occupierPolityId;
  });
}

export function getActiveWarBetween(state, polityA, polityB) {
  ensureTerritorialWarState(state);
  if (!polityA || !polityB || polityA === polityB) return null;
  return state.wars.find(w =>
    w && w.status === 'active' && (
      (w.attackerPolityId === polityA && w.defenderPolityId === polityB) ||
      (w.attackerPolityId === polityB && w.defenderPolityId === polityA)
    )
  ) || null;
}

export function areAtWar(state, polityA, polityB) {
  return Boolean(getActiveWarBetween(state, polityA, polityB));
}

export function getActiveTruceBetween(state, polityA, polityB) {
  ensureTerritorialWarState(state);
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  return state.truces.find(t =>
    t && t.expiresDay >= currentDay && (
      (t.polityA === polityA && t.polityB === polityB) ||
      (t.polityA === polityB && t.polityB === polityA)
    )
  ) || null;
}

/**
 * Recalculate warscore (-100..+100 from attacker's perspective) for an active war.
 */
export function recalculateWarScore(state, war) {
  if (!war) return 0;
  ensureTerritorialWarState(state);
  let score = 0;

  // Battle warscore capped at +-45
  let battleScore = 0;
  for (const b of (war.battles || [])) {
    if (b.winnerPolityId === war.attackerPolityId) battleScore += Number(b.warscoreDelta || 10);
    else if (b.winnerPolityId === war.defenderPolityId) battleScore -= Number(b.warscoreDelta || 10);
  }
  score += clamp(battleScore, -45, 45);

  // Occupation warscore
  const settlements = Object.values(state.territorialControl.settlements);
  const defenderCap = POLITIES.find(p => p.id === war.defenderPolityId)?.capitalId;
  const attackerCap = POLITIES.find(p => p.id === war.attackerPolityId)?.capitalId;
  const occByAttacker = [];
  const occByDefender = [];

  for (const rec of settlements) {
    if (rec.sovereignPolityId === war.defenderPolityId && rec.occupierPolityId === war.attackerPolityId) {
      occByAttacker.push(rec.id);
      let pts = 18;
      if (rec.id === war.wargoalSettlementId) pts += 18;
      if (rec.id === defenderCap) pts += 24;
      score += pts;
    } else if (rec.sovereignPolityId === war.attackerPolityId && rec.occupierPolityId === war.defenderPolityId) {
      occByDefender.push(rec.id);
      let pts = 18;
      if (rec.id === attackerCap) pts += 24;
      score -= pts;
    }
  }

  war.occupiedByAttacker = occByAttacker;
  war.occupiedByDefender = occByDefender;
  war.warscore = clamp(Math.round(score), -100, 100);
  return war.warscore;
}

/**
 * Declare an authoritative war between two polities.
 */
export function declareWar(state, attackerPolityId, defenderPolityId, options = {}) {
  ensureTerritorialWarState(state);
  if (!attackerPolityId || !defenderPolityId || attackerPolityId === defenderPolityId) {
    return { ok: false, message: 'Cannot declare war without two distinct sovereign polities.' };
  }
  const existing = getActiveWarBetween(state, attackerPolityId, defenderPolityId);
  if (existing) {
    return { ok: false, war: existing, message: `An active state of war already exists between ${attackerPolityId} and ${defenderPolityId}.` };
  }

  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const truce = getActiveTruceBetween(state, attackerPolityId, defenderPolityId);
  const cbSpec = CASUS_BELLI_CATALOG[options.casusBelli] || CASUS_BELLI_CATALOG.border_reclamation;
  const attPol = POLITIES.find(p => p.id === attackerPolityId);
  const defPol = POLITIES.find(p => p.id === defenderPolityId);

  const war = {
    id: `war_${attackerPolityId}_vs_${defenderPolityId}_d${currentDay}_${state.wars.length + state.warHistory.length + 1}`,
    name: `${attPol?.shortName || attackerPolityId}–${defPol?.shortName || defenderPolityId} ${cbSpec.label}`,
    attackerPolityId,
    defenderPolityId,
    casusBelli: cbSpec.id,
    casusBelliLabel: cbSpec.label,
    wargoalSettlementId: options.wargoalSettlementId || defPol?.capitalId || null,
    startedDay: currentDay,
    warscore: 0,
    battles: [],
    occupiedByAttacker: [],
    occupiedByDefender: [],
    truceBroken: Boolean(truce),
    status: 'active'
  };

  state.wars.push(war);

  // Void bilateral treaties and diplomatic pacts between belligerents
  for (const t of (state.politics?.activeTreaties || [])) {
    if (t && t.status === 'active' && (
      (attackerPolityId === 'garamov_domain' && t.targetPolityId === defenderPolityId) ||
      (defenderPolityId === 'garamov_domain' && t.targetPolityId === attackerPolityId)
    )) {
      t.status = 'cancelled_by_war';
    }
  }
  for (const p of (state.livingRealm?.diplomaticPacts || [])) {
    if (p && p.status === 'active' && Array.isArray(p.parties) && p.parties.includes(attackerPolityId) && p.parties.includes(defenderPolityId)) {
      p.status = 'broken_by_war';
    }
  }

  // Apply external diplomatic standing impact (Eldar's intrinsic honour stays 100/100; external trust/legality reflect war)
  if (attackerPolityId === 'garamov_domain') {
    if (state.politicalGauges) {
      state.politicalGauges.foreignTrust = clamp((state.politicalGauges.foreignTrust ?? 68) - (truce ? 24 : 8), 0, 100);
      state.politicalGauges.publicLegitimacy = clamp((state.politicalGauges.publicLegitimacy ?? 84) + cbSpec.legalityDelta - (truce ? 12 : 0), 0, 100);
    }
    if (state.morality) {
      state.morality.legality = clamp((state.morality.legality ?? 86) + cbSpec.legalityDelta - (truce ? 14 : 0), -100, 100);
    }
    if (Array.isArray(state.politics?.domainPermits)) {
      state.politics.domainPermits = state.politics.domainPermits.filter(pid => pid !== defenderPolityId);
    }
  }

  state.territorialControl.controlEpoch += 1;
  const msg = `War declared: ${attPol?.name || attackerPolityId} vs. ${defPol?.name || defenderPolityId} (${cbSpec.label}${truce ? ' · TRUCE BROKEN' : ''}).`;
  return { ok: true, war, message: msg };
}

/**
 * Occupy (or liberate) a settlement and its mapped county, updating active wars and bumping controlEpoch.
 */
export function occupySettlement(state, settlementId, occupierPolityId, options = {}) {
  ensureTerritorialWarState(state);
  const rec = state.territorialControl.settlements[settlementId];
  if (!rec) {
    return { ok: false, message: `Unknown settlement "${settlementId}" in territorial control registry.` };
  }
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const prevOccupier = rec.occupierPolityId;
  const isLiberation = occupierPolityId === rec.sovereignPolityId;

  rec.occupierPolityId = isLiberation ? null : occupierPolityId;
  rec.garrisonCount = Math.max(40, Math.min(rec.garrisonMax, Math.round(Number(options.garrisonLeft ?? Math.min(180, rec.garrisonMax * 0.45)))));
  rec.devastationPct = clamp((rec.devastationPct || 0) + (options.method === 'negotiated_surrender' ? 4 : 12), 0, 100);
  rec.lastControlChangeDay = currentDay;

  // Sync county occupation state
  const county = state.territorialControl.counties[rec.countyId];
  if (county) {
    county.occupierPolityId = rec.occupierPolityId;
  }

  // Clear active siege on this settlement if present
  if (state.logistics?.activeSieges?.[settlementId]) {
    delete state.logistics.activeSieges[settlementId];
    const rem = Object.keys(state.logistics.activeSieges);
    state.logistics.activeSiege = rem.length ? state.logistics.activeSieges[rem[0]] : null;
  }

  // Record territorial transfer event for Annals & Timelapse
  const transfer = {
    day: currentDay,
    settlementId: rec.id,
    settlementName: rec.name,
    type: isLiberation ? 'liberation' : 'occupation',
    method: options.method || 'siege',
    fromPolityId: prevOccupier || rec.sovereignPolityId,
    toPolityId: occupierPolityId,
    sovereignPolityId: rec.sovereignPolityId
  };
  state.territorialControl.territorialTransfers.push(transfer);
  state.territorialControl.controlEpoch += 1;

  // Update warscore on any active war involving the sovereign and occupier
  const war = getActiveWarBetween(state, rec.sovereignPolityId, occupierPolityId)
    || (prevOccupier ? getActiveWarBetween(state, rec.sovereignPolityId, prevOccupier) : null);
  if (war) {
    recalculateWarScore(state, war);
  }

  const occPol = POLITIES.find(p => p.id === occupierPolityId);
  const msg = isLiberation
    ? `${rec.name} liberated by ${occPol?.name || occupierPolityId} forces (control restored to sovereign banner).`
    : `${rec.name} occupied by ${occPol?.name || occupierPolityId} (${options.method || 'siege'}; garrison ${rec.garrisonCount}).`;
  return { ok: true, transfer, settlementControl: rec, war, message: msg };
}

/**
 * Deterministic field battle auto-resolver with grounded military math, real casualties,
 * warscore update, and chronicle.battleHistory logging.
 */
/**
 * Explicit, temporary siege-engineering support.
 * Tavian's assignment affects one active siege only; it never adds troops or command authority.
 */
export function getSiegeEngineeringSupport(state, settlementId, currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1)) {
  const siege = state.logistics?.activeSieges?.[settlementId]
    || (state.logistics?.activeSiege?.settlementId === settlementId ? state.logistics.activeSiege : null);
  if (!siege || siege.active === false || siege.settlementId !== settlementId) {
    return { applied: false, reason: 'no_active_siege', multiplier: 1 };
  }
  if (siege.engineerId !== 'tavian_rusk') {
    return { applied: false, reason: 'no_engineer_assigned', multiplier: 1 };
  }
  if (!['attacker', 'defender'].includes(siege.engineeringSide)) {
    return { applied: false, reason: 'invalid_engineering_side', multiplier: 1 };
  }
  if (Number(currentDay) < Number(siege.engineerReadyDay || Infinity)) {
    return { applied: false, reason: 'inspection_not_ready', multiplier: 1, engineerId: 'tavian_rusk', side: siege.engineeringSide };
  }
  return {
    applied: true,
    reason: 'four_load_survey_ready',
    engineerId: 'tavian_rusk',
    side: siege.engineeringSide,
    multiplier: 1.06,
    bonusPct: 6,
    method: siege.engineerMethod || 'four_load_survey'
  };
}

export function autoResolveFieldBattle(state, spec = {}) {
  ensureTerritorialWarState(state);
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const attackerPolityId = spec.attackerPolityId || 'garamov_domain';
  const defenderPolityId = spec.defenderPolityId || getEffectiveOwnerPolity(state, spec.settlementId) || 'valedorn';
  const settlementId = spec.settlementId || state.logistics?.playerParty?.locationId || 'frostgate';
  const stRec = getSettlementControl(state, settlementId);

  const attackerStrength = Math.max(40, Math.round(Number(
    spec.attackerStrength ?? (attackerPolityId === 'garamov_domain' ? (state.logistics?.blackBanner?.mobilizedStrength || 200) : 450)
  )));
  const defenderStrength = Math.max(40, Math.round(Number(
    spec.defenderStrength ?? stRec?.garrisonCount ?? 350
  )));

  const terrainDefMult = {
    mountain_pass: 1.24,
    alpine: 1.22,
    fortress: 1.28,
    forest: 1.12,
    river_crossing: 1.18,
    plains: 1.0
  }[spec.terrain || 'plains'] || 1.0;

  // Grounded peak-human command mastery for Eldar (never supernatural, bounded by real numbers & terrain)
  const attackerCmdMult = attackerPolityId === 'garamov_domain' ? 1.18 : 1.0;
  const defenderCmdMult = defenderPolityId === 'garamov_domain' ? 1.18 : 1.0;
  const roll = 0.92 + deterministicRoll(state.meta?.seed || 424242, currentDay * 31 + attackerStrength + defenderStrength) * 0.16;

  const siegeEngineerSupport = getSiegeEngineeringSupport(state, settlementId, currentDay);
  const baseAttPower = attackerStrength * attackerCmdMult * roll;
  const baseDefPower = defenderStrength * defenderCmdMult * terrainDefMult;
  const attPower = baseAttPower * (siegeEngineerSupport.applied && siegeEngineerSupport.side === 'attacker' ? siegeEngineerSupport.multiplier : 1);
  const defPower = baseDefPower * (siegeEngineerSupport.applied && siegeEngineerSupport.side === 'defender' ? siegeEngineerSupport.multiplier : 1);
  const attackerWon = attPower >= defPower;
  const ratio = attackerWon ? attPower / Math.max(1, defPower) : defPower / Math.max(1, attPower);

  const winnerLossRate = clamp(0.16 / Math.sqrt(ratio), 0.04, 0.22);
  const loserLossRate = clamp(0.24 * Math.sqrt(ratio), 0.16, 0.48);

  const attackerLosses = Math.max(5, Math.round(attackerStrength * (attackerWon ? winnerLossRate : loserLossRate)));
  const defenderLosses = Math.max(5, Math.round(defenderStrength * (attackerWon ? loserLossRate : winnerLossRate)));
  const winnerPolityId = attackerWon ? attackerPolityId : defenderPolityId;
  const warscoreDelta = clamp(Math.round(8 + Math.min(14, (attackerLosses + defenderLosses) / 55)), 8, 22);

  // Apply real casualties to player Black Banner if involved
  if (attackerPolityId === 'garamov_domain' || defenderPolityId === 'garamov_domain') {
    const playerLosses = attackerPolityId === 'garamov_domain' ? attackerLosses : defenderLosses;
    const playerWon = winnerPolityId === 'garamov_domain';
    const bb = state.logistics?.blackBanner;
    if (bb) {
      bb.mobilizedStrength = Math.max(20, (bb.mobilizedStrength || 200) - playerLosses);
      bb.morale = clamp((bb.morale ?? 92) + (playerWon ? 4 : -9), 10, 100);
    }
    if (state.meta) {
      if (playerWon) state.meta.battlesWon = (state.meta.battlesWon || 0) + 1;
      else state.meta.battlesLost = (state.meta.battlesLost || 0) + 1;
    }
  }

  // Apply garrison casualties if fighting at a holding
  if (stRec && defenderPolityId === (stRec.occupierPolityId || stRec.sovereignPolityId)) {
    stRec.garrisonCount = Math.max(0, stRec.garrisonCount - defenderLosses);
  }

  const battleRecord = {
    id: `battle_${settlementId}_d${currentDay}_${state.battleHistory.length + 1}`,
    day: currentDay,
    settlementId,
    settlementName: stRec?.name || settlementId,
    attackerPolityId,
    defenderPolityId,
    attackerStrength,
    defenderStrength,
    siegeEngineerId: siegeEngineerSupport.applied ? siegeEngineerSupport.engineerId : null,
    siegeEngineerSide: siegeEngineerSupport.applied ? siegeEngineerSupport.side : null,
    siegeEngineeringBonusPct: siegeEngineerSupport.applied ? siegeEngineerSupport.bonusPct : 0,
    attackerLosses,
    defenderLosses,
    winnerPolityId,
    warscoreDelta,
    mode: spec.mode || 'auto_resolve',
    summary: `${attackerWon ? attackerPolityId : defenderPolityId} prevailed at ${stRec?.name || settlementId} (Attacker -${attackerLosses}, Defender -${defenderLosses}).`
  };

  state.battleHistory.push(battleRecord);

  // Auto-link to active war
  const war = getActiveWarBetween(state, attackerPolityId, defenderPolityId);
  if (war) {
    war.battles.push(battleRecord);
    recalculateWarScore(state, war);
  }

  // Optional immediate occupation on siege breach assault victory
  let occupationResult = null;
  if (spec.occupyOnVictory && attackerWon && stRec && (stRec.occupierPolityId || stRec.sovereignPolityId) === defenderPolityId) {
    occupationResult = occupySettlement(state, settlementId, attackerPolityId, {
      method: spec.method || 'assault',
      garrisonLeft: Math.max(60, Math.round((attackerStrength - attackerLosses) * 0.25))
    });
  }

  return {
    ok: true,
    attackerWon,
    battle: battleRecord,
    war,
    occupationResult,
    message: battleRecord.summary
  };
}

/**
 * Evaluate transparent peace treaty acceptance math before sealing.
 */
export function evaluatePeaceOffer(state, warId, terms = {}) {
  ensureTerritorialWarState(state);
  const war = state.wars.find(w => w.id === warId && w.status === 'active');
  if (!war) {
    return { ok: false, willAccept: false, termsCost: 0, warscore: 0, reason: 'No active war found for that peace treaty.' };
  }
  const proposerPolityId = terms.proposerPolityId || 'garamov_domain';
  const rawScore = recalculateWarScore(state, war);
  const proposerScore = proposerPolityId === war.attackerPolityId ? rawScore : -rawScore;

  const cedeIds = Array.isArray(terms.cedeSettlementIds) ? terms.cedeSettlementIds.filter(Boolean) : [];
  const reparationsSM = Math.max(0, Math.round(Number(terms.reparationsSM || 0)));
  const vassalize = Boolean(terms.vassalize);
  const whitePeace = Boolean(terms.whitePeace) || (!cedeIds.length && reparationsSM === 0 && !vassalize);

  let termsCost = 0;
  for (const sid of cedeIds) {
    const rec = getSettlementControl(state, sid);
    const isOccupiedByProposer = rec && rec.occupierPolityId === proposerPolityId;
    termsCost += isOccupiedByProposer ? 16 : 36;
  }
  termsCost += Math.round(reparationsSM / 250);
  if (vassalize) termsCost += 65;

  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const warDurationDays = Math.max(0, currentDay - (war.startedDay || 1));
  const exhaustionBonus = Math.min(18, Math.floor(warDurationDays / 10) * 3);

  const willAccept = whitePeace
    ? (proposerScore >= -8 || warDurationDays >= 30)
    : ((proposerScore + exhaustionBonus) >= termsCost);

  return {
    ok: true,
    willAccept,
    whitePeace,
    proposerScore,
    exhaustionBonus,
    termsCost,
    margin: (proposerScore + exhaustionBonus) - termsCost,
    reason: willAccept
      ? (whitePeace ? 'Belligerents accept White Peace and restoration of pre-war borders.' : `Terms acceptable (Warscore ${proposerScore} + Exhaustion ${exhaustionBonus} >= Cost ${termsCost}).`)
      : `Enemy court rejects demands (Warscore ${proposerScore} + Exhaustion ${exhaustionBonus} < Cost ${termsCost}).`
  };
}

/**
 * Seal a binding peace treaty: transfers ceded settlements/counties permanently, pays reparations,
 * clears remaining occupations, creates a 180-day truce, and archives the war to warHistory.
 */
export function sealPeaceTreaty(state, warId, terms = {}) {
  ensureTerritorialWarState(state);
  const warIdx = state.wars.findIndex(w => w.id === warId && w.status === 'active');
  if (warIdx < 0) {
    return { ok: false, message: 'No active war matches that peace treaty.' };
  }
  const war = state.wars[warIdx];
  const evalRes = evaluatePeaceOffer(state, warId, terms);
  if (!evalRes.willAccept && !terms.forceAccept) {
    return { ok: false, evaluation: evalRes, message: evalRes.reason };
  }

  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const proposerPolityId = terms.proposerPolityId || 'garamov_domain';
  const opponentPolityId = proposerPolityId === war.attackerPolityId ? war.defenderPolityId : war.attackerPolityId;
  const cedeIds = Array.isArray(terms.cedeSettlementIds) ? terms.cedeSettlementIds.filter(Boolean) : [];
  const cededNames = [];

  for (const sid of cedeIds) {
    const rec = state.territorialControl.settlements[sid];
    if (!rec) continue;
    const prevSovereign = rec.sovereignPolityId;
    rec.sovereignPolityId = proposerPolityId;
    rec.occupierPolityId = null;
    rec.autonomyPct = Math.max(25, rec.autonomyPct || 0);
    rec.lastControlChangeDay = currentDay;
    if (!rec.corePolityIds.includes(proposerPolityId)) {
      rec.claimPolityIds = Array.from(new Set([...(rec.claimPolityIds || []), prevSovereign]));
    }
    const county = state.territorialControl.counties[rec.countyId];
    if (county) {
      county.sovereignPolityId = proposerPolityId;
      county.occupierPolityId = null;
    }
    cededNames.push(rec.name);
    state.territorialControl.territorialTransfers.push({
      day: currentDay,
      settlementId: rec.id,
      settlementName: rec.name,
      type: 'peace_cession',
      method: 'peace_treaty',
      fromPolityId: prevSovereign,
      toPolityId: proposerPolityId,
      sovereignPolityId: proposerPolityId,
      warId: war.id
    });
  }

  // Clear all remaining military occupations between the two belligerents
  for (const rec of Object.values(state.territorialControl.settlements)) {
    if (
      (rec.sovereignPolityId === opponentPolityId && rec.occupierPolityId === proposerPolityId) ||
      (rec.sovereignPolityId === proposerPolityId && rec.occupierPolityId === opponentPolityId)
    ) {
      rec.occupierPolityId = null;
      const county = state.territorialControl.counties[rec.countyId];
      if (county && county.occupierPolityId) county.occupierPolityId = null;
    }
  }

  // Transfer silver reparations if player is involved
  const reparationsSM = Math.max(0, Math.round(Number(terms.reparationsSM || 0)));
  if (reparationsSM > 0 && state.economy) {
    if (proposerPolityId === 'garamov_domain') {
      applyTreasuryDelta(state.economy, reparationsSM);
    } else if (opponentPolityId === 'garamov_domain') {
      applyTreasuryDelta(state.economy, -reparationsSM);
    }
  }

  // Release captives if negotiated
  if (terms.releaseCaptives && state.logistics) {
    state.logistics.captivesHeld = 0;
  }

  // Create binding 180-day truce
  const truceDuration = Math.max(30, Math.round(Number(terms.truceDays || 180)));
  const truce = {
    id: `truce_${war.id}`,
    polityA: war.attackerPolityId,
    polityB: war.defenderPolityId,
    signedDay: currentDay,
    expiresDay: currentDay + truceDuration,
    warId: war.id
  };
  state.truces.push(truce);

  // Archive war
  war.status = 'concluded';
  war.endedDay = currentDay;
  war.peaceTerms = {
    proposerPolityId,
    whitePeace: evalRes.whitePeace,
    cededSettlementIds: [...cedeIds],
    cededNames,
    reparationsSM,
    vassalize: Boolean(terms.vassalize),
    truceExpiresDay: truce.expiresDay
  };
  state.wars.splice(warIdx, 1);
  state.warHistory.push(war);
  state.territorialControl.controlEpoch += 1;

  const summaryParts = [];
  if (cededNames.length) summaryParts.push(`Ceded: ${cededNames.join(', ')}`);
  if (reparationsSM > 0) summaryParts.push(`Reparations: ${reparationsSM.toLocaleString('en-US')} SM`);
  if (terms.vassalize) summaryParts.push('Sworn Vassalage');
  if (!summaryParts.length) summaryParts.push('White Peace');

  return {
    ok: true,
    war,
    truce,
    cededNames,
    message: `Peace sealed (${war.name}): ${summaryParts.join(' · ')}. Truce holds until Day ${truce.expiresDay}.`
  };
}

/**
 * Appoint a local steward to govern a player-owned or newly annexed holding, cutting autonomy and unrest.
 */
export function appointHoldingSteward(state, settlementId, characterId) {
  ensureTerritorialWarState(state);
  const rec = state.territorialControl.settlements[settlementId];
  if (!rec) return { ok: false, message: 'Unknown holding for steward appointment.' };
  const playerPol = state.meta?.playerPolityId || 'garamov_domain';
  if (rec.sovereignPolityId !== playerPol && rec.occupierPolityId !== playerPol) {
    return { ok: false, message: `You cannot appoint a steward to ${rec.name} without sovereign or military control.` };
  }
  rec.stewardCharacterId = characterId || 'domain_steward';
  rec.autonomyPct = Math.max(0, (rec.autonomyPct || 0) - 18);
  rec.devastationPct = Math.max(0, (rec.devastationPct || 0) - 6);
  state.territorialControl.controlEpoch += 1;
  return {
    ok: true,
    settlementControl: rec,
    message: `Appointed ${rec.stewardCharacterId.replace(/_/g, ' ')} as Steward of ${rec.name} (Autonomy reduced to ${rec.autonomyPct}%).`
  };
}

/**
 * Daily recovery of devastation and garrison regeneration across all controlled holdings.
 */
export function tickTerritorialControlDaily(state) {
  ensureTerritorialWarState(state);
  const sieges = state.logistics?.activeSieges || {};
  for (const rec of Object.values(state.territorialControl.settlements)) {
    const underSiege = Boolean(sieges[rec.id]?.active);
    if (!underSiege && !rec.occupierPolityId) {
      if (rec.devastationPct > 0) rec.devastationPct = Math.max(0, rec.devastationPct - 0.5);
      if (rec.garrisonCount < rec.garrisonMax) {
        rec.garrisonCount = Math.min(rec.garrisonMax, rec.garrisonCount + Math.max(2, Math.round(rec.garrisonMax * 0.015)));
      }
      if (rec.stewardCharacterId && rec.autonomyPct > 0) {
        rec.autonomyPct = Math.max(0, rec.autonomyPct - 0.25);
      }
    }
  }
}
