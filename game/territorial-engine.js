/**
 * Authoritative Territorial Control, Occupation, War & Peace Engine (game/territorial-engine.js)
 *
 * Single source of truth for:
 *   - Legal ownership (ownerPolityId) vs temporary military occupation (controllerPolityId + occupation)
 *   - Formal war declarations (activeWars), warscore, casus belli, and peace conferences (ratifyPeaceSettlement)
 *   - Strict siege preconditions (validateSiegePreconditions) shared by player, UI, and 13-polity AI
 *   - Sparse territorial inheritance for 960 generated strategic sites alongside 120 canonical seats
 *   - Dynamic supply depots, owner-vs-occupier fiscal impact, truce expiry, rebellions, and succession/vassalage
 *
 * Zero runtime dependencies. Strictly Pure-2D / vanilla ES6 ESM.
 * Preserves Eldar Garamov 100/100 honour canon & Law of Occupation invariants.
 */

import { CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { getDefaultExpandedWorld } from './world-expansion.js';
import { applyTreasuryDelta } from './economy.js';

const POLITY_BY_ID = new Map(POLITIES.map(p => [p.id, p]));
const CANON_BY_ID = new Map(CANON_SETTLEMENTS.map(s => [s.id, s]));

export const CASUS_BELLI_CATALOG = Object.freeze({
  hollow_crown_suppression: {
    id: 'hollow_crown_suppression',
    label: 'Suppression of Hollow Crown Raiders',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: +2,
    summary: 'Lawful military suppression against outlaw Hollow Crown raiders threatening continental peace.'
  },
  frontier_violation: {
    id: 'frontier_violation',
    label: 'Closed-Frontier Breach Redress',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: +1,
    summary: 'Armed redress under the Garamov Compact following unauthorized incursion or hostile embargo.'
  },
  reclamation: {
    id: 'reclamation',
    label: 'Reclamation of Lawful Holding',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: +2,
    summary: 'Restore a de-jure or claimed holding held by a rival polity.'
  },
  defensive_compact: {
    id: 'defensive_compact',
    label: 'Honouring Defensive Compact',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: +3,
    summary: 'Enter an active conflict in fulfilment of a sworn bilateral defensive treaty.'
  },
  electoral_claim: {
    id: 'electoral_claim',
    label: 'High Throne Constitutional Enforcement',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: 0,
    summary: 'Enforce constitutional claims during the Interregnum under the First Coronation Charter.'
  },
  border_claim: {
    id: 'border_claim',
    label: 'Contested Frontier Claim',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: -2,
    summary: 'Press a registered border claim over a contested frontier stronghold.'
  },
  rebellion_suppression: {
    id: 'rebellion_suppression',
    label: 'Suppression of Armed Insurrection',
    lawfulForEldar: true,
    honourCost: 0,
    legalityDelta: +1,
    summary: 'Restore lawful order in a rebellious holding.'
  }
});

/**
 * Determine whether an occupation record or territorial status represents an armed insurrection / rebel seizure.
 */
export function isRebelOccupation(occOrStatus) {
  if (!occOrStatus || typeof occOrStatus !== 'object') return false;
  const occ = occOrStatus.occupation && typeof occOrStatus.occupation === 'object' ? occOrStatus.occupation : occOrStatus;
  if (occ.isRebel === true || occ.method === 'rebel_seizure') return true;
  const occId = String(occ.occupierPolityId || occ.occupierId || '');
  if (!occId) return false;
  return occId === 'hollow_crown' || /^rebel_|_insurgent/i.test(occId);
}

/**
 * Canonical devastation percentage reader reconciling devastationPct and legacy devastation field.
 */
export function getHoldingDevastationPct(st) {
  if (!st || typeof st !== 'object') return 0;
  return Math.max(0, Math.min(100, Math.round(Number(st.devastationPct ?? st.devastation ?? 0))));
}

export const INITIAL_POLITY_RULERS = Object.freeze({
  garamov_domain: { rulerId: 'eldar_garamov', rulerName: 'Grand Duke Eldar Garamov', heirId: 'aliya_jamiyeva', liegePolityId: null },
  garam: { rulerId: 'rovan_iii', rulerName: 'King Rovan III', heirId: 'amara_garam', liegePolityId: null },
  valedorn: { rulerId: 'isolde_valemont', rulerName: 'Queen Isolde Valemont', heirId: null, liegePolityId: null },
  ashen: { rulerId: 'darius_varkhan', rulerName: 'Emperor Darius Varkhan', heirId: 'nadir_varkhan', liegePolityId: null },
  steppe: { rulerId: 'arslan_temur', rulerName: 'Great Khan Arslan Temur', heirId: 'saran_temur', liegePolityId: null },
  avarran: { rulerId: 'yseld_avarenne', rulerName: 'Empress Yseld Avarenne', heirId: 'corin_avarenne', liegePolityId: null },
  ordel: { rulerId: 'talia_ordel', rulerName: 'Empress Talia Ordel', heirId: null, liegePolityId: null },
  skeld: { rulerId: 'ysra_hald', rulerName: 'Sea-Empress Ysra Hald', heirId: 'eira_hald', liegePolityId: null },
  thornwald: { rulerId: 'maelin_thornhart', rulerName: 'Empress Maelin Thornhart', heirId: 'orren_thornhart', liegePolityId: null },
  veyrmark: { rulerId: 'othmar_veyrmark', rulerName: 'Grand Duke Othmar of Veyrmark', heirId: null, liegePolityId: null },
  lumenhold: { rulerId: 'aurelian_ix', rulerName: 'Pontiff-King Aurelian IX', heirId: null, liegePolityId: null },
  marcher: { rulerId: 'dragomir_vukovic', rulerName: 'Voivode Dragomir Vuković', heirId: null, liegePolityId: null },
  hollow_crown: { rulerId: 'vhalzareth', rulerName: 'Vhalzareth (The Hollow Crown)', heirId: null, liegePolityId: null }
});

const INITIAL_CLAIMS = Object.freeze({
  hollow_crown_citadel: ['garamov_domain', 'ashen'],
  blackfen: ['valedorn', 'garam', 'garamov_domain'],
  greybridge: ['garamov_domain', 'garam'],
  frostgate: ['garamov_domain'],
  valedorn_city: ['valedorn', 'ashen'],
  rimegard: ['garamov_domain', 'marcher']
});

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getCurrentDay(state) {
  return Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
}

function resolveNodeRecord(locationId, graph = null) {
  if (!locationId) return null;
  const canon = CANON_BY_ID.get(locationId);
  if (canon) return canon;
  if (graph?.getNode) {
    const gNode = graph.getNode(locationId);
    if (gNode) return gNode;
  }
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  return expanded?.getLocation?.(locationId) || null;
}

/**
 * Ensure backward-compatible schema-v4 territorial, war, truce, and ruler fields exist
 * on state.livingRealm. Safe to call repeatedly (idempotent).
 */
export function ensureTerritorialState(state, graph = null) {
  if (!state || typeof state !== 'object') return null;
  if (!state.livingRealm || typeof state.livingRealm !== 'object') {
    state.livingRealm = {};
  }
  const lr = state.livingRealm;

  if (!Number.isFinite(lr.territorialRevision) || lr.territorialRevision < 1) {
    lr.territorialRevision = 1;
  }
  if (!lr.generatedTerritorialOverrides || typeof lr.generatedTerritorialOverrides !== 'object') {
    lr.generatedTerritorialOverrides = {};
  }
  if (!Array.isArray(lr.activeWars)) lr.activeWars = [];
  if (!Array.isArray(lr.concludedWars)) lr.concludedWars = [];
  if (!Array.isArray(lr.activeTruces)) lr.activeTruces = [];
  if (!lr.settlementStates || typeof lr.settlementStates !== 'object') {
    lr.settlementStates = {};
  }

  for (const s of CANON_SETTLEMENTS) {
    let st = lr.settlementStates[s.id];
    if (!st) {
      st = {
        id: s.id,
        name: s.name,
        ownerPolityId: s.polityId,
        foodBalanceT: Math.max(120, Math.round((s.population || 2000) * 0.08)),
        scarcityLevel: 12,
        unrest: 12,
        garrisonReadiness: s.polityId === 'garamov_domain' ? 92 : 80,
        manpowerPool: Math.max(80, Math.round((s.population || 1500) * 0.06)),
        tradeIntegrity: 100,
        harvestYieldRatio: 1.0,
        commercialActivity: 100,
        underSiege: false
      };
      lr.settlementStates[s.id] = st;
    }
    if (!st.ownerPolityId || !POLITY_BY_ID.has(st.ownerPolityId)) {
      st.ownerPolityId = s.polityId;
    }
    if (!st.controllerPolityId || !POLITY_BY_ID.has(st.controllerPolityId)) {
      st.controllerPolityId = st.occupation?.occupierPolityId && POLITY_BY_ID.has(st.occupation.occupierPolityId)
        ? st.occupation.occupierPolityId
        : st.ownerPolityId;
    }
    if (st.occupation === undefined) {
      st.occupation = null;
    }
    if (st.occupation && (!st.occupation.occupierPolityId || st.occupation.occupierPolityId === st.ownerPolityId)) {
      st.occupation = null;
      st.controllerPolityId = st.ownerPolityId;
    }
    const baseGarrison = Math.max(40, Math.round(Number(s.garrison || (s.fortLevel || 1) * 180)));
    if (!Number.isFinite(st.garrisonMax) || st.garrisonMax < 40) {
      st.garrisonMax = baseGarrison;
    }
    if (!Number.isFinite(st.garrisonStrength) || st.garrisonStrength < 0) {
      st.garrisonStrength = baseGarrison;
    }
    if (!Array.isArray(st.claims)) {
      st.claims = INITIAL_CLAIMS[s.id] ? [...INITIAL_CLAIMS[s.id]] : [];
    }
  }

  if (lr.polityPolitics && typeof lr.polityPolitics === 'object') {
    for (const pol of POLITIES) {
      const pp = lr.polityPolitics[pol.id];
      if (!pp) continue;
      const defaults = INITIAL_POLITY_RULERS[pol.id] || {
        rulerId: null,
        rulerName: pol.ruler || pol.name,
        heirId: null,
        liegePolityId: null
      };
      if (pp.rulerId === undefined) pp.rulerId = defaults.rulerId;
      if (!pp.rulerName) pp.rulerName = defaults.rulerName;
      if (pp.heirId === undefined) pp.heirId = defaults.heirId;
      if (pp.liegePolityId === undefined) pp.liegePolityId = defaults.liegePolityId;
    }
  }
  if (!Array.isArray(lr.pendingPeaceOffers)) lr.pendingPeaceOffers = [];

  return lr;
}

export function bumpTerritorialRevision(state) {
  const lr = ensureTerritorialState(state);
  if (!lr) return 0;
  lr.territorialRevision = (lr.territorialRevision || 1) + 1;
  return lr.territorialRevision;
}

/**
 * Single authoritative selector for ANY canonical (120) or generated (960) holding's
 * legal owner, military controller/occupier, siege status, claims, garrison, and authority scope.
 */
export function selectTerritorialStatus(simOrState, locationId, graphOverride = null) {
  const state = simOrState?.state || simOrState;
  const graph = graphOverride || simOrState?.graph || null;
  if (!state || !locationId) return null;

  const lr = ensureTerritorialState(state, graph);
  const node = resolveNodeRecord(locationId, graph);
  if (!node) return null;

  const isCanonical = Boolean(CANON_BY_ID.has(node.id) || node.isCanonical !== false);
  const activeSiege = state.logistics?.activeSieges?.[node.id] || null;
  const underSiege = Boolean(activeSiege && activeSiege.active !== false);

  let legalOwnerId = node.polityId || 'garam';
  let controllerId = legalOwnerId;
  let occupation = null;
  let garrisonStrength = Math.max(25, Math.round(Number(node.garrison || (node.fortLevel || 1) * 140)));
  let garrisonMax = garrisonStrength;
  let claims = [];
  let parentCanonId = node.parentCanonId || null;

  if (isCanonical) {
    const st = lr.settlementStates[node.id];
    if (st) {
      legalOwnerId = st.ownerPolityId || legalOwnerId;
      occupation = st.occupation ? { ...st.occupation } : null;
      controllerId = occupation?.occupierPolityId || st.controllerPolityId || legalOwnerId;
      garrisonStrength = Math.max(0, Math.round(Number(st.garrisonStrength ?? garrisonStrength)));
      garrisonMax = Math.max(40, Math.round(Number(st.garrisonMax ?? garrisonMax)));
      claims = Array.isArray(st.claims) ? [...st.claims] : [];
    }
  } else {
    const ov = lr.generatedTerritorialOverrides[node.id] || null;
    const parentSt = parentCanonId ? lr.settlementStates[parentCanonId] : null;
    if (ov) {
      legalOwnerId = ov.ownerPolityId || parentSt?.ownerPolityId || legalOwnerId;
      occupation = ov.occupation ? { ...ov.occupation } : null;
      controllerId = occupation?.occupierPolityId || ov.controllerPolityId || legalOwnerId;
      if (Number.isFinite(ov.garrisonStrength)) garrisonStrength = Math.max(0, Math.round(ov.garrisonStrength));
      if (Array.isArray(ov.claims)) claims = [...ov.claims];
    } else if (parentSt) {
      // Unfortified subordinate regional holdings inherit live parent canonical seat control
      legalOwnerId = parentSt.ownerPolityId || legalOwnerId;
      occupation = parentSt.occupation ? { ...parentSt.occupation, inheritedFrom: parentCanonId } : null;
      controllerId = occupation?.occupierPolityId || parentSt.controllerPolityId || legalOwnerId;
    }
  }

  const isOccupied = Boolean(occupation && controllerId !== legalOwnerId);
  const occupierId = isOccupied ? controllerId : null;
  const ownerPol = POLITY_BY_ID.get(legalOwnerId) || POLITIES[0];
  const controllerPol = POLITY_BY_ID.get(controllerId) || ownerPol;
  const ownerPolit = lr.polityPolitics?.[legalOwnerId] || null;

  const activeWar = findActiveWarBetween(state, 'garamov_domain', controllerId)
    || findActiveWarBetween(state, 'garamov_domain', legalOwnerId)
    || (occupation?.warId ? (lr.activeWars || []).find(w => w.id === occupation.warId) : null)
    || null;

  let authorityScope = 'foreign_neutral';
  if (legalOwnerId === 'garamov_domain' && !isOccupied) {
    authorityScope = 'legal_owner';
  } else if (isOccupied && occupierId === 'garamov_domain') {
    authorityScope = 'military_occupier';
  } else if (legalOwnerId === 'garamov_domain' && isOccupied) {
    authorityScope = 'occupied_by_enemy';
  } else if (arePolitiesAtWar(state, 'garamov_domain', controllerId) || controllerId === 'hollow_crown') {
    authorityScope = 'hostile';
  } else {
    const pacts = lr.diplomaticPacts || [];
    const permits = state.politics?.domainPermits || [];
    const allied = permits.includes(controllerId) || pacts.some(p =>
      p.status === 'active'
      && ['alliance', 'defensive_pact', 'trade_treaty', 'non_aggression', 'convoy_charter'].includes(p.type)
      && Array.isArray(p.parties) && p.parties.includes('garamov_domain') && p.parties.includes(controllerId)
    );
    if (allied) authorityScope = 'allied_access';
  }

  return {
    locationId: node.id,
    name: node.name || node.id,
    isCanonical,
    parentCanonId,
    legalOwnerId,
    legalOwnerName: ownerPol.name,
    controllerId,
    controllerName: controllerPol.name,
    isOccupied,
    occupierId,
    occupierName: occupierId ? controllerPol.name : null,
    occupation,
    underSiege,
    activeSiege: underSiege ? activeSiege : null,
    activeWarId: activeWar?.id || null,
    claims,
    garrisonStrength,
    garrisonMax,
    rulerId: ownerPolit?.rulerId || null,
    rulerName: ownerPolit?.rulerName || ownerPol.ruler || ownerPol.name,
    liegePolityId: ownerPolit?.liegePolityId || null,
    authorityScope
  };
}

export function hasActiveTruce(state, polityA, polityB) {
  if (!state?.livingRealm || !polityA || !polityB || polityA === polityB) return null;
  const currentDay = getCurrentDay(state);
  const truces = state.livingRealm.activeTruces || [];
  return truces.find(tr =>
    tr && tr.status === 'active'
    && tr.expiresDay > currentDay
    && Array.isArray(tr.parties)
    && tr.parties.includes(polityA)
    && tr.parties.includes(polityB)
  ) || null;
}

export function findActiveWarBetween(state, polityA, polityB) {
  if (!state?.livingRealm || !polityA || !polityB || polityA === polityB) return null;
  const wars = state.livingRealm.activeWars || [];
  return wars.find(w =>
    w && w.status === 'active' && (
      (w.attackers.includes(polityA) && w.defenders.includes(polityB))
      || (w.attackers.includes(polityB) && w.defenders.includes(polityA))
    )
  ) || null;
}

export function arePolitiesAtWar(state, polityA, polityB) {
  if (!polityA || !polityB || polityA === polityB) return false;
  if (findActiveWarBetween(state, polityA, polityB)) return true;
  const pacts = state?.livingRealm?.diplomaticPacts || [];
  return pacts.some(p =>
    p && p.status === 'active' && p.type === 'war'
    && Array.isArray(p.parties) && p.parties.includes(polityA) && p.parties.includes(polityB)
  );
}

export function validateWarDeclaration(state, attackerPolityId, defenderPolityId, options = {}) {
  ensureTerritorialState(state);
  const attacker = POLITY_BY_ID.get(attackerPolityId);
  const defender = POLITY_BY_ID.get(defenderPolityId);
  if (!attacker || !defender) {
    return { ok: false, code: 'invalid_polity', reason: 'Both attacker and defender must be valid continental polities.' };
  }
  if (attackerPolityId === defenderPolityId) {
    return { ok: false, code: 'self_war', reason: 'A sovereign polity cannot declare war upon itself.' };
  }
  const existingWar = findActiveWarBetween(state, attackerPolityId, defenderPolityId);
  if (existingWar) {
    return { ok: false, code: 'already_at_war', reason: `${attacker.name} is already at war with ${defender.name} (${existingWar.name}).`, war: existingWar };
  }
  const truce = hasActiveTruce(state, attackerPolityId, defenderPolityId);
  if (truce) {
    return {
      ok: false,
      code: 'active_truce',
      reason: `Sworn truce with ${defender.name} holds until Campaign Day ${truce.expiresDay}; breaking a sworn truce violates Eldar Garamov's Compact Honour.`
    };
  }
  const cbId = options.casusBelli || (defenderPolityId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim');
  const cb = CASUS_BELLI_CATALOG[cbId];
  if (!cb) {
    return { ok: false, code: 'invalid_casus_belli', reason: `Unrecognized casus belli "${cbId}". Lawful written cause is required.` };
  }
  if (attackerPolityId === 'garamov_domain' && !cb.lawfulForEldar) {
    return { ok: false, code: 'unlawful_war', reason: 'Grand Duke Eldar Garamov will not launch an unlawful war without valid cause.' };
  }
  return { ok: true, casusBelli: cb, attacker, defender };
}

/**
 * Declare a formal bilateral war with explicit casus belli, war goals, ally calls,
 * diplomaticPacts synchronization, and territorialRevision increment.
 */
export function declarePolityWar(state, graph, attackerPolityId, defenderPolityId, options = {}) {
  const check = validateWarDeclaration(state, attackerPolityId, defenderPolityId, options);
  if (!check.ok) return check;

  const lr = ensureTerritorialState(state, graph);
  const currentDay = getCurrentDay(state);
  const cb = check.casusBelli;
  const warId = options.warId || `war_${attackerPolityId}_vs_${defenderPolityId}_d${currentDay}_${lr.activeWars.length + lr.concludedWars.length + 1}`;

  const targetHoldings = Array.isArray(options.warGoals) && options.warGoals.length
    ? options.warGoals.filter(id => Boolean(resolveNodeRecord(id, graph)))
    : (check.defender.capitalId ? [check.defender.capitalId] : []);

  // Call defensive allies if they have active defensive treaties and no truce
  const attackers = [attackerPolityId];
  const defenders = [defenderPolityId];
  for (const p of (lr.diplomaticPacts || [])) {
    if (p.status !== 'active' || !Array.isArray(p.parties)) continue;
    if (!['alliance', 'defensive_pact'].includes(p.type)) continue;
    if (p.parties.includes(defenderPolityId)) {
      const ally = p.parties.find(x => x !== defenderPolityId);
      if (ally && ally !== attackerPolityId && !defenders.includes(ally) && !hasActiveTruce(state, ally, attackerPolityId)) {
        defenders.push(ally);
      }
    }
  }

  // Suspend non-aggression/trade/defensive/treaty pacts between active belligerents using canonical 'cancelled' status
  for (const p of (lr.diplomaticPacts || [])) {
    if (p.status !== 'active' || !Array.isArray(p.parties)) continue;
    const connects = (p.parties.includes(attackerPolityId) && p.parties.includes(defenderPolityId));
    if (connects && ['non_aggression', 'trade_treaty', 'convoy_charter', 'alliance', 'defensive_pact', 'treaty'].includes(p.type)) {
      p.status = 'cancelled';
      p.suspensionReason = 'war';
      p.suspendedWarId = warId;
    }
  }
  if (Array.isArray(state?.politics?.activeTreaties)) {
    const enemyOfPlayer = attackerPolityId === 'garamov_domain'
      ? defenderPolityId
      : (defenderPolityId === 'garamov_domain' ? attackerPolityId : null);
    if (enemyOfPlayer) {
      for (const tr of state.politics.activeTreaties) {
        if (tr && tr.status === 'active' && tr.targetPolityId === enemyOfPlayer) {
          tr.status = 'cancelled';
          tr.cancelReason = `War declared (${warId})`;
          if (state.economy && tr.clauses?.some(c => c.id === 'customs_toll_schedule')) {
            state.economy.tradeFlowMultiplier = Math.max(0.85, Number(((state.economy.tradeFlowMultiplier || 1) - 0.05).toFixed(3)));
          }
        }
      }
    }
  }

  // Create authoritative war pact for arePolitiesHostile & logistics
  const warSummary = `${check.attacker.name} declared formal war on ${check.defender.name} (${cb.label}).`;
  lr.diplomaticPacts.unshift({
    id: `pact_${warId}`,
    type: 'war',
    label: `war (${attackerPolityId} / ${defenderPolityId})`,
    status: 'active',
    parties: [attackerPolityId, defenderPolityId],
    warId,
    casusBelli: cb.id,
    createdDay: currentDay,
    terms: warSummary,
    summary: warSummary
  });

  const war = {
    id: warId,
    name: options.name || `${check.attacker.name}–${check.defender.name} ${cb.label}`,
    casusBelli: cb.id,
    casusBelliLabel: cb.label,
    attackers,
    defenders,
    primaryAttacker: attackerPolityId,
    primaryDefender: defenderPolityId,
    warGoals: targetHoldings,
    startedDay: currentDay,
    status: 'active',
    warScore: 0, // -100 (defender dominant) to +100 (attacker dominant)
    attackerBattleScore: 0,
    occupiedHoldings: [],
    battles: [],
    outcome: null
  };
  lr.activeWars.unshift(war);

  if (attackerPolityId === 'garamov_domain' && state.morality && cb.legalityDelta) {
    state.morality.legality = clamp((state.morality.legality ?? 75) + cb.legalityDelta, 0, 100);
  }

  bumpTerritorialRevision(state);
  return {
    ok: true,
    war,
    message: `Formal War Declared against ${check.defender.name} under ${cb.label}.`
  };
}

/**
 * Shared authoritative siege eligibility validator used identically by engine-core,
 * UI selectors, dossiers, and AI action validator.
 */
export function validateSiegePreconditions(state, graph, settlementId, attackerPolityId = 'garamov_domain', options = {}) {
  let resolvedAttackerId = attackerPolityId;
  let resolvedOptions = options;
  if (attackerPolityId && typeof attackerPolityId === 'object') {
    resolvedOptions = attackerPolityId;
    resolvedAttackerId = attackerPolityId.attackerPolityId || 'garamov_domain';
  }
  attackerPolityId = resolvedAttackerId || 'garamov_domain';
  options = resolvedOptions || {};
  const lr = ensureTerritorialState(state, graph);
  const node = resolveNodeRecord(settlementId, graph);
  if (!node) {
    return { ok: false, code: 'unknown_location', reason: `Settlement "${settlementId}" is not on the surveyed continent.` };
  }
  const status = selectTerritorialStatus(state, node.id, graph);
  if (!status) {
    return { ok: false, code: 'unavailable_status', reason: `Territorial status unavailable for ${node.name}.` };
  }
  if (status.controllerId === attackerPolityId) {
    return {
      ok: false,
      code: 'own_holding',
      reason: `Cannot besiege ${node.name}: it is already under ${status.controllerName} control.`
    };
  }
  const existingSiege = state.logistics?.activeSieges?.[node.id];
  if (existingSiege && existingSiege.active !== false) {
    return {
      ok: false,
      code: 'already_besieged',
      reason: `Siege lines are already active around ${node.name}.`,
      siege: existingSiege
    };
  }
  const fortLevel = Number(node.fortLevel ?? (status.isCanonical ? 1 : 0));
  if (fortLevel < 1 && !status.isCanonical) {
    return {
      ok: false,
      code: 'unfortified',
      reason: `${node.name} has no fortress walls to besiege.`
    };
  }

  const activeWar = findActiveWarBetween(state, attackerPolityId, status.controllerId)
    || findActiveWarBetween(state, attackerPolityId, status.legalOwnerId);
  const hostile = Boolean(
    activeWar
    || arePolitiesAtWar(state, attackerPolityId, status.controllerId)
    || attackerPolityId === 'hollow_crown'
    || status.controllerId === 'hollow_crown'
  );
  if (!hostile) {
    return {
      ok: false,
      code: 'not_at_war',
      reason: `Cannot besiege ${node.name}: no active war with ${status.controllerName}. Declare formal war first.`
    };
  }

  if (attackerPolityId === 'garamov_domain' && !options.skipPositionCheck) {
    const pp = state.logistics?.playerParty;
    const playerLocId = pp?.locationId || 'blackthorne_keep';
    const isAtTarget = playerLocId === node.id;
    let isAdjacent = false;
    if (!isAtTarget && options.allowAdjacent && graph?.getNeighbors) {
      isAdjacent = graph.getNeighbors(playerLocId).some(e => e.to === node.id);
    }
    if (!isAtTarget && !isAdjacent) {
      const curName = resolveNodeRecord(playerLocId, graph)?.name || playerLocId;
      return {
        ok: false,
        code: 'army_not_present',
        reason: `Black Banner is stationed at ${curName}. March your army to ${node.name} before initiating a siege.`
      };
    }
    const strength = Number(state.logistics?.blackBanner?.mobilizedStrength ?? 0);
    const minStrength = Number(options.minStrength ?? 80);
    if (strength < minStrength) {
      return {
        ok: false,
        code: 'insufficient_force',
        reason: `Initiating siege lines requires at least ${minStrength} mobilized troops (${strength} currently active).`
      };
    }
  }

  return { ok: true, node, status, activeWar, lr };
}

function recalculateWarScore(state, war) {
  if (!war || war.status !== 'active') return 0;
  const lr = ensureTerritorialState(state);
  let occScore = 0;
  const occupiedIds = [];
  for (const st of Object.values(lr.settlementStates)) {
    if (!st.occupation || st.occupation.warId !== war.id) continue;
    occupiedIds.push(st.id);
    const isGoal = (war.warGoals || []).includes(st.id);
    const weight = isGoal ? 28 : 16;
    if (war.attackers.includes(st.occupation.occupierPolityId)) {
      occScore += weight;
    } else if (war.defenders.includes(st.occupation.occupierPolityId)) {
      occScore -= weight;
    }
  }
  war.occupiedHoldings = occupiedIds;
  const battleComponent = clamp(Number(war.attackerBattleScore || 0), -40, 40);
  war.warScore = clamp(Math.round(occScore + battleComponent), -100, 100);
  return war.warScore;
}

export function recordWarBattleOutcome(state, locationId, winnerPolityId, loserPolityId, battleId = null) {
  const war = findActiveWarBetween(state, winnerPolityId, loserPolityId);
  if (!war) return null;
  if (battleId && war.battles.some(b => b.battleId === battleId)) return war;
  const delta = war.attackers.includes(winnerPolityId) ? 14 : -14;
  war.attackerBattleScore = clamp((war.attackerBattleScore || 0) + delta, -40, 40);
  war.battles.push({
    battleId: battleId || `bat_d${getCurrentDay(state)}_${war.battles.length + 1}`,
    locationId,
    winnerPolityId,
    loserPolityId,
    day: getCurrentDay(state)
  });
  if (war.battles.length > 40) war.battles.shift();
  recalculateWarScore(state, war);
  return war;
}

function _allocateOccupyingGarrison(state, occupierPolityId, requested) {
  const desired = Math.max(40, Math.round(Number(requested || 80)));
  if (occupierPolityId !== 'garamov_domain' || !state?.logistics) {
    return { assigned: desired, source: null };
  }
  const log = state.logistics;
  const df = log.domainForces;
  const bb = log.blackBanner;
  let fromDomainGarrison = 0;
  let fromBlackBanner = 0;
  let rem = desired;

  // Prefer drawing from Domain permanent fort garrisons (canonical 250) first, preserving at least 60 home fort guards
  if (df && Number.isFinite(df.fortGarrisons)) {
    const availDom = Math.max(0, Math.floor(df.fortGarrisons - 60));
    fromDomainGarrison = Math.min(rem, availDom);
    if (fromDomainGarrison > 0) {
      df.fortGarrisons -= fromDomainGarrison;
      rem -= fromDomainGarrison;
    }
  }
  // Remainder drawn from mobilized Black Banner field cadre, preserving at least 40 escorts with Eldar
  if (rem > 0 && bb && Number.isFinite(bb.mobilizedStrength)) {
    const availBb = Math.max(0, Math.floor(bb.mobilizedStrength - 40));
    fromBlackBanner = Math.min(rem, availBb);
    if (fromBlackBanner > 0) {
      bb.mobilizedStrength -= fromBlackBanner;
      rem -= fromBlackBanner;
    }
  }
  // Never conjure phantom occupying soldiers out of thin air when manpower pools are already at floor
  const actual = fromDomainGarrison + fromBlackBanner;
  return {
    assigned: actual,
    source: { fromDomainGarrison, fromBlackBanner }
  };
}

function _returnOccupyingGarrison(state, occRecord, survivalRatio = 1.0) {
  if (!occRecord || occRecord.occupierPolityId !== 'garamov_domain' || !occRecord.garrisonSource || !state?.logistics) {
    return;
  }
  const src = occRecord.garrisonSource;
  const log = state.logistics;
  const bb = log.blackBanner;
  const df = log.domainForces;
  const retBb = Math.max(0, Math.round((src.fromBlackBanner || 0) * survivalRatio));
  const retDom = Math.max(0, Math.round((src.fromDomainGarrison || 0) * survivalRatio));
  if (bb && retBb > 0) {
    const maxSworn = bb.totalSworn || 1000;
    bb.mobilizedStrength = Math.min(maxSworn, (bb.mobilizedStrength || 0) + retBb);
  }
  if (df && retDom > 0 && Number.isFinite(df.fortGarrisons)) {
    df.fortGarrisons = Math.min(400, (df.fortGarrisons || 0) + retDom);
  }
  occRecord.garrisonSource = { fromDomainGarrison: 0, fromBlackBanner: 0 };
}

/**
 * Establish temporary military occupation after siege surrender or victorious assault.
 * Legal owner (ownerPolityId) is NEVER mutated here — only ratified peace transfers title.
 */
export function establishMilitaryOccupation(state, graph, settlementId, occupierPolityId, options = {}) {
  const lr = ensureTerritorialState(state, graph);
  const node = resolveNodeRecord(settlementId, graph);
  if (!node) return { ok: false, reason: `Unknown settlement "${settlementId}".` };
  if (!POLITY_BY_ID.has(occupierPolityId)) return { ok: false, reason: `Invalid occupier polity "${occupierPolityId}".` };

  const currentDay = getCurrentDay(state);
  const isCanonical = CANON_BY_ID.has(node.id);
  const st = isCanonical ? lr.settlementStates[node.id] : null;
  const legalOwnerId = st ? st.ownerPolityId : (lr.generatedTerritorialOverrides[node.id]?.ownerPolityId || node.polityId);

  // Close active siege cleanly
  if (state.logistics?.activeSieges?.[node.id]) {
    state.logistics.activeSieges[node.id].active = false;
    state.logistics.activeSieges[node.id].status = options.method || 'occupied';
    delete state.logistics.activeSieges[node.id];
    const rem = Object.keys(state.logistics.activeSieges);
    state.logistics.activeSiege = rem.length ? state.logistics.activeSieges[rem[0]] : null;
  }

  // If the occupier IS the legal owner, this is a liberation!
  if (occupierPolityId === legalOwnerId) {
    return liberateOrRecaptureHolding(state, graph, node.id, occupierPolityId, options);
  }

  // Ensure an active war record exists when occupying an enemy stronghold (e.g. Hollow Crown)
  let war = options.warId
    ? lr.activeWars.find(w => w.id === options.warId && w.status === 'active')
    : findActiveWarBetween(state, occupierPolityId, legalOwnerId);
  if (!war && (legalOwnerId === 'hollow_crown' || occupierPolityId === 'hollow_crown' || arePolitiesAtWar(state, occupierPolityId, legalOwnerId))) {
    const decl = declarePolityWar(state, graph, occupierPolityId, legalOwnerId, {
      casusBelli: legalOwnerId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim',
      warGoals: [node.id]
    });
    if (decl.ok) war = decl.war;
  }

  const prevOcc = st ? st.occupation : lr.generatedTerritorialOverrides[node.id]?.occupation;
  if (prevOcc) {
    _returnOccupyingGarrison(state, prevOcc, 0.55);
  }

  const requestedGarrison = Math.max(40, Math.round(Number(options.garrisonAssigned ?? Math.min(240, Math.max(60, Math.round((node.fortLevel || 2) * 45))))));
  const alloc = _allocateOccupyingGarrison(state, occupierPolityId, requestedGarrison);
  const garrisonAssigned = alloc.assigned;
  const occRecord = {
    occupierPolityId,
    warId: war?.id || options.warId || null,
    startedDay: currentDay,
    method: options.method || 'negotiated_surrender',
    garrisonAssigned,
    garrisonSource: alloc.source,
    resistancePct: options.method === 'negotiated_surrender' ? 18 : 34,
    battleId: options.battleId || null,
    ...(options.isRebel || options.method === 'rebel_seizure' ? {
      isRebel: true,
      rebelName: options.rebelName || 'Armed Insurgents',
      rebelOriginPolityId: options.rebelOriginPolityId || legalOwnerId
    } : {})
  };

  if (st) {
    st.underSiege = false;
    st.controllerPolityId = occupierPolityId;
    st.occupation = occRecord;
    // Defender garrison is defeated/surrendered; replaced by occupying garrison detachment
    st.garrisonStrength = garrisonAssigned;
    st.garrisonReadiness = options.method === 'negotiated_surrender' ? 76 : 64;
    st.unrest = clamp((st.unrest || 12) + (options.method === 'negotiated_surrender' ? 10 : 22), 0, 100);
  } else {
    lr.generatedTerritorialOverrides[node.id] = {
      ...(lr.generatedTerritorialOverrides[node.id] || {}),
      ownerPolityId: legalOwnerId,
      controllerPolityId: occupierPolityId,
      occupation: occRecord,
      garrisonStrength: garrisonAssigned
    };
  }

  if (war) recalculateWarScore(state, war);
  bumpTerritorialRevision(state);

  const occPolName = POLITY_BY_ID.get(occupierPolityId)?.name || occupierPolityId;
  const ownerPolName = POLITY_BY_ID.get(legalOwnerId)?.name || legalOwnerId;
  return {
    ok: true,
    settlementId: node.id,
    legalOwnerId,
    controllerId: occupierPolityId,
    occupation: occRecord,
    warId: war?.id || null,
    message: `${node.name} is now under temporary military occupation by ${occPolName} (Legal Owner remains ${ownerPolName} pending peace treaty).`
  };
}

/**
 * Liberate an occupied holding back to its legal owner or transfer occupation upon recapture.
 */
export function liberateOrRecaptureHolding(state, graph, settlementId, actorPolityId, options = {}) {
  const lr = ensureTerritorialState(state, graph);
  const node = resolveNodeRecord(settlementId, graph);
  if (!node) return { ok: false, reason: `Unknown settlement "${settlementId}".` };

  const isCanonical = CANON_BY_ID.has(node.id);
  const st = isCanonical ? lr.settlementStates[node.id] : null;
  const legalOwnerId = st ? st.ownerPolityId : (lr.generatedTerritorialOverrides[node.id]?.ownerPolityId || node.polityId);
  const prevOcc = st ? st.occupation : lr.generatedTerritorialOverrides[node.id]?.occupation;
  const affectedWarId = prevOcc?.warId || null;

  if (state.logistics?.activeSieges?.[node.id]) {
    delete state.logistics.activeSieges[node.id];
    const rem = Object.keys(state.logistics.activeSieges);
    state.logistics.activeSiege = rem.length ? state.logistics.activeSieges[rem[0]] : null;
  }

  if (actorPolityId === legalOwnerId) {
    if (prevOcc) {
      const survival = options.method === 'ai_recapture' || options.method === 'partisan_uprising' ? 0.65 : 1.0;
      _returnOccupyingGarrison(state, prevOcc, survival);
    }
    if (st) {
      st.underSiege = false;
      st.controllerPolityId = legalOwnerId;
      st.occupation = null;
      st.garrisonStrength = Math.max(80, Math.round((st.garrisonMax || 300) * 0.45));
      st.unrest = clamp((st.unrest || 20) - 10, 0, 100);
    } else if (lr.generatedTerritorialOverrides[node.id]) {
      lr.generatedTerritorialOverrides[node.id].controllerPolityId = legalOwnerId;
      lr.generatedTerritorialOverrides[node.id].occupation = null;
    }
    if (affectedWarId) {
      const war = lr.activeWars.find(w => w.id === affectedWarId);
      if (war) recalculateWarScore(state, war);
    }
    bumpTerritorialRevision(state);
    const ownerName = POLITY_BY_ID.get(legalOwnerId)?.name || legalOwnerId;
    return {
      ok: true,
      liberated: true,
      settlementId: node.id,
      legalOwnerId,
      controllerId: legalOwnerId,
      message: `${node.name} liberated and restored to ${ownerName} control.`
    };
  }

  return establishMilitaryOccupation(state, graph, node.id, actorPolityId, {
    ...options,
    method: options.method || 'recapture'
  });
}

/**
 * Evaluate transparent (+)/(-) AI acceptance for a War Peace Settlement.
 */
export function evaluatePeaceSettlement(state, warId, terms = {}) {
  const lr = ensureTerritorialState(state);
  const war = lr.activeWars.find(w => w.id === warId && w.status === 'active');
  if (!war) {
    return {
      ok: false,
      willAccept: false,
      totalScore: -100,
      factors: [{ label: 'Active war not found', delta: -100 }],
      summary: 'Select an active war to negotiate peace.'
    };
  }

  const proposerId = terms.proposerPolityId || 'garamov_domain';
  const proposerIsAttacker = war.attackers.includes(proposerId);
  const proposerIsDefender = war.defenders.includes(proposerId);
  if (!proposerIsAttacker && !proposerIsDefender) {
    return {
      ok: false,
      willAccept: false,
      totalScore: -100,
      factors: [{ label: 'Not a belligerent in this war', delta: -100 }],
      summary: 'Only active war belligerents may propose peace terms.'
    };
  }

  const counterpartyId = proposerIsAttacker ? war.primaryDefender : war.primaryAttacker;
  const counterpartyPol = POLITY_BY_ID.get(counterpartyId) || { id: counterpartyId, name: counterpartyId };
  const counterpartyPolit = lr.polityPolitics?.[counterpartyId] || {};
  const peaceType = terms.peaceType || 'negotiated';
  const cedeHoldings = Array.isArray(terms.cedeHoldings) ? [...new Set(terms.cedeHoldings)] : [];
  const concedeHoldings = Array.isArray(terms.concedeHoldings) ? [...new Set(terms.concedeHoldings)] : [];
  const warReparationsSM = Math.max(0, Math.round(Number(terms.warReparationsSM || 0)));
  const releaseCaptives = Boolean(terms.releaseCaptives);
  const demandVassalage = Boolean(terms.demandVassalage || terms.vassalizePolityId) && peaceType !== 'white_peace';
  const vassalizePolityId = demandVassalage ? (terms.vassalizePolityId || counterpartyId) : null;
  const truceDays = clamp(Math.round(Number(terms.truceDays || 360)), 180, 1080);

  // Validate requested cessions: every holding must belong to enemy belligerents and be occupied or claimed
  const proposerSide = new Set(proposerIsAttacker ? war.attackers : war.defenders);
  const enemySet = new Set(proposerIsAttacker ? war.defenders : war.attackers);
  for (const hid of cedeHoldings) {
    const st = selectTerritorialStatus(state, hid);
    if (!st) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `Invalid holding "${hid}"`, delta: -100 }],
        summary: `Holding "${hid}" does not exist.`
      };
    }
    if (!enemySet.has(st.legalOwnerId)) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `${st.name} is not legally owned by an enemy belligerent`, delta: -100 }],
        summary: `${st.name} cannot be ceded because it is not owned by the opposing belligerent.`
      };
    }
    const isOccupiedByProposerSide = st.isOccupied && proposerSide.has(st.occupierId);
    const hasClaim = st.claims.includes(proposerId) || (st.claims || []).some(cid => proposerSide.has(cid));
    if (!isOccupiedByProposerSide && !hasClaim) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `${st.name} is neither occupied nor legally claimed`, delta: -100 }],
        summary: `You must occupy or hold a formal claim on ${st.name} to demand its cession in peace.`
      };
    }
  }

  // Validate voluntary/defeat concessions: must be owned by proposer and occupied or claimed by enemy side
  for (const hid of concedeHoldings) {
    const st = selectTerritorialStatus(state, hid);
    if (!st) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `Invalid concession "${hid}"`, delta: -100 }],
        summary: `Holding "${hid}" does not exist.`
      };
    }
    if (!proposerSide.has(st.legalOwnerId)) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `${st.name} is not legally owned by your side`, delta: -100 }],
        summary: `${st.name} cannot be conceded because it is not owned by your side.`
      };
    }
    const isOccupiedByEnemy = st.isOccupied && enemySet.has(st.occupierId);
    const enemyHasClaim = (st.claims || []).some(cid => enemySet.has(cid));
    if (!isOccupiedByEnemy && !enemyHasClaim) {
      return {
        ok: false,
        willAccept: false,
        totalScore: -100,
        factors: [{ label: `${st.name} is neither enemy-occupied nor claimed`, delta: -100 }],
        summary: `${st.name} can only be conceded if occupied or claimed by an opposing belligerent.`
      };
    }
  }

  recalculateWarScore(state, war);
  const proposerWarScore = proposerIsAttacker ? war.warScore : -war.warScore;
  const factors = [];

  // Base reluctance to surrender
  factors.push({ label: 'Sovereign Reluctance to Yield', delta: peaceType === 'white_peace' ? -6 : -14 });

  // Warscore impact
  const wsDelta = Math.round(proposerWarScore * 0.75);
  factors.push({ label: `War Score (${proposerWarScore >= 0 ? '+' : ''}${proposerWarScore}%)`, delta: wsDelta });

  // Enemy war exhaustion & winter strain
  const enemyExhaustion = Math.round(Number(counterpartyPolit.warExhaustion ?? 12));
  const exhDelta = Math.round(enemyExhaustion * 0.4);
  if (exhDelta > 0) {
    factors.push({ label: `${counterpartyPol.name} War Exhaustion (${enemyExhaustion}%)`, delta: exhDelta });
  }
  if (state.weather?.isWinter) {
    factors.push({ label: 'Winter Campaign Attrition Pressure', delta: 6 });
  }

  // Cost of each ceded holding
  if (peaceType !== 'white_peace' && cedeHoldings.length > 0) {
    let demandCost = 0;
    for (const hid of cedeHoldings) {
      const st = selectTerritorialStatus(state, hid);
      const isOccupiedByProposerSide = st?.isOccupied && proposerSide.has(st.occupierId);
      const isCapital = hid === counterpartyPol.capitalId;
      const baseCost = isCapital ? 26 : 16;
      demandCost += isOccupiedByProposerSide ? Math.round(baseCost * 0.6) : baseCost + 12;
    }
    factors.push({ label: `Territorial Cession (${cedeHoldings.length} holding${cedeHoldings.length === 1 ? '' : 's'})`, delta: -demandCost });
  }

  // Bonus for offering concessions when losing / negotiating compromise
  if (peaceType !== 'white_peace' && concedeHoldings.length > 0) {
    let concessionGain = 0;
    for (const hid of concedeHoldings) {
      const isPlayerCap = hid === (POLITY_BY_ID.get(proposerId)?.capitalId || 'blackthorne_keep');
      concessionGain += isPlayerCap ? 20 : 12;
    }
    factors.push({ label: `Territorial Concessions Offered (${concedeHoldings.length})`, delta: concessionGain });
  }

  if (warReparationsSM > 0 && peaceType !== 'white_peace') {
    const repCost = Math.min(25, Math.ceil(warReparationsSM / 500) * 3);
    factors.push({ label: `War Reparations (${warReparationsSM.toLocaleString()} SM)`, delta: -repCost });
  }

  if (demandVassalage) {
    if (proposerWarScore < 65 && !terms.forceAccept) {
      factors.push({ label: `Feudal Vassalage Oath (${counterpartyPol.name}) — requires ≥ +65% War Score`, delta: -85 });
    } else {
      factors.push({ label: `Feudal Vassalage Oath (${counterpartyPol.name})`, delta: -38 });
    }
  }

  if (releaseCaptives) {
    factors.push({ label: 'Honourable Parole & Captive Exchange', delta: 10 });
  }

  if (proposerId === 'garamov_domain') {
    const honour = Number(state.morality?.honour ?? 100);
    if (honour >= 90) {
      factors.push({ label: 'Eldar Garamov Sworn-Word Credibility', delta: 8 });
    }
  }

  const totalScore = factors.reduce((sum, f) => sum + f.delta, 0);
  const vassalGateOk = !demandVassalage || proposerWarScore >= 65 || Boolean(terms.forceAccept);
  const willAccept = Boolean(terms.forceAccept) || (vassalGateOk && totalScore >= 0);
  return {
    ok: true,
    warId: war.id,
    warName: war.name,
    proposerId,
    counterpartyId,
    counterpartyName: counterpartyPol.name,
    peaceType,
    cedeHoldings,
    concedeHoldings,
    warReparationsSM: peaceType === 'white_peace' ? 0 : warReparationsSM,
    releaseCaptives,
    demandVassalage,
    vassalizePolityId,
    truceDays,
    proposerWarScore,
    totalScore,
    willAccept,
    factors,
    summary: willAccept
      ? `${counterpartyPol.name} will ratify these peace terms (${totalScore >= 0 ? `+${totalScore}` : totalScore}).`
      : (!vassalGateOk
        ? `Demanding Feudal Vassalage from ${counterpartyPol.name} requires at least +65% War Score (currently ${proposerWarScore >= 0 ? `+${proposerWarScore}` : proposerWarScore}%).`
        : `${counterpartyPol.name} rejects these peace terms (${totalScore}); increase warscore, offer concessions, or moderate territorial demands.`)
  };
}

/**
 * Ratify an accepted Peace Settlement atomically & idempotently.
 * Transfers legal ownerPolityId ONLY for holdings explicitly named in terms.cedeHoldings;
 * restores ALL other holdings occupied during this war back to their legal owners.
 */
export function ratifyPeaceSettlement(state, graph, warId, terms = {}) {
  const lr = ensureTerritorialState(state, graph);
  const existingConcluded = lr.concludedWars.find(w => w.id === warId);
  if (existingConcluded) {
    return {
      ok: false,
      duplicate: true,
      reason: 'war_already_concluded',
      message: `War "${existingConcluded.name}" has already concluded by peace settlement.`
    };
  }

  const evalRes = evaluatePeaceSettlement(state, warId, terms);
  if (!evalRes.ok || !evalRes.willAccept) {
    return {
      ok: false,
      rejected: evalRes.ok && !evalRes.willAccept,
      evaluation: evalRes,
      message: evalRes.summary
    };
  }

  const warIdx = lr.activeWars.findIndex(w => w.id === warId && w.status === 'active');
  if (warIdx < 0) return { ok: false, message: 'Active war not found.' };
  const war = lr.activeWars[warIdx];
  const currentDay = getCurrentDay(state);
  const peaceTreatyId = terms.peaceTreatyId || `peace_${war.id}_d${currentDay}`;

  const cededDetails = [];
  const concededDetails = [];
  const returnedDetails = [];
  const cededSet = new Set(evalRes.peaceType === 'white_peace' ? [] : evalRes.cedeHoldings);
  const concededSet = new Set(evalRes.peaceType === 'white_peace' ? [] : (evalRes.concedeHoldings || []));
  const transferredSet = new Set([...cededSet, ...concededSet]);
  const transferRecipients = new Map();
  for (const hid of cededSet) {
    const occId = lr.settlementStates[hid]?.occupation?.occupierPolityId
      || lr.generatedTerritorialOverrides[hid]?.occupation?.occupierPolityId;
    const isAlliedOcc = occId && occId !== evalRes.proposerId && (war.attackers.includes(evalRes.proposerId) ? war.attackers.includes(occId) : war.defenders.includes(occId));
    transferRecipients.set(hid, (isAlliedOcc && terms.preserveAllyOccupations) ? occId : evalRes.proposerId);
  }
  for (const hid of concededSet) {
    const occId = lr.settlementStates[hid]?.occupation?.occupierPolityId
      || lr.generatedTerritorialOverrides[hid]?.occupation?.occupierPolityId;
    const isEnemyOcc = occId && occId !== evalRes.counterpartyId && (war.attackers.includes(evalRes.counterpartyId) ? war.attackers.includes(occId) : war.defenders.includes(occId));
    transferRecipients.set(hid, isEnemyOcc ? occId : evalRes.counterpartyId);
  }

  // 1. Transfer legal ownership ONLY for explicitly listed ceded/conceded holdings
  for (const hid of transferredSet) {
    const node = resolveNodeRecord(hid, graph);
    if (!node) continue;
    const isCanonical = CANON_BY_ID.has(hid);
    const st = isCanonical ? lr.settlementStates[hid] : null;
    const prevOwner = st ? st.ownerPolityId : (lr.generatedTerritorialOverrides[hid]?.ownerPolityId || node.polityId);
    const newOwner = transferRecipients.get(hid) || (concededSet.has(hid) ? evalRes.counterpartyId : evalRes.proposerId);

    if (st) {
      if (st.occupation) _returnOccupyingGarrison(state, st.occupation, 1.0);
      st.ownerPolityId = newOwner;
      st.controllerPolityId = newOwner;
      st.occupation = null;
      st.underSiege = false;
      st.garrisonStrength = Math.max(120, Math.round((st.garrisonMax || 300) * 0.55));
      st.garrisonReadiness = 82;
      st.unrest = clamp((st.unrest || 18) + 6, 0, 100);
      if (!st.claims.includes(prevOwner)) st.claims.push(prevOwner);
    } else {
      if (lr.generatedTerritorialOverrides[hid]?.occupation) {
        _returnOccupyingGarrison(state, lr.generatedTerritorialOverrides[hid].occupation, 1.0);
      }
      lr.generatedTerritorialOverrides[hid] = {
        ...(lr.generatedTerritorialOverrides[hid] || {}),
        ownerPolityId: newOwner,
        controllerPolityId: newOwner,
        occupation: null
      };
    }

    // Clear subordinate generated overrides that were temporarily occupied under this war so they inherit the new legal owner
    for (const [gid, ov] of Object.entries(lr.generatedTerritorialOverrides)) {
      const gNode = resolveNodeRecord(gid, graph);
      if (gNode?.parentCanonId === hid && (!ov.occupation || ov.occupation.warId === war.id)) {
        ov.ownerPolityId = newOwner;
        ov.controllerPolityId = newOwner;
        ov.occupation = null;
      }
    }

    const detail = {
      holdingId: hid,
      holdingName: node.name || hid,
      previousOwnerId: prevOwner,
      newOwnerId: newOwner
    };
    if (concededSet.has(hid)) concededDetails.push(detail);
    else cededDetails.push(detail);
  }

  // 2. Restore ALL other holdings occupied during this war back to their legal owners
  for (const st of Object.values(lr.settlementStates)) {
    if (st.occupation && st.occupation.warId === war.id && !transferredSet.has(st.id)) {
      const prevOccId = st.occupation.occupierPolityId;
      _returnOccupyingGarrison(state, st.occupation, 1.0);
      st.controllerPolityId = st.ownerPolityId;
      st.occupation = null;
      st.underSiege = false;
      st.garrisonStrength = Math.max(80, Math.round((st.garrisonMax || 300) * 0.5));
      returnedDetails.push({
        holdingId: st.id,
        holdingName: st.name || st.id,
        legalOwnerId: st.ownerPolityId,
        previousOccupierId: prevOccId
      });
    }
  }
  for (const [gid, ov] of Object.entries(lr.generatedTerritorialOverrides)) {
    if (ov.occupation && ov.occupation.warId === war.id && !transferredSet.has(gid)) {
      _returnOccupyingGarrison(state, ov.occupation, 1.0);
      ov.controllerPolityId = ov.ownerPolityId;
      ov.occupation = null;
    }
  }

  // 3. Close any remaining active sieges belonging specifically to this concluded war
  const warSideA = new Set(war.attackers || []);
  const warSideB = new Set(war.defenders || []);
  const allBelligerents = new Set([...warSideA, ...warSideB]);
  const activeSieges = state.logistics?.activeSieges || {};
  for (const [sid, sg] of Object.entries(activeSieges)) {
    if (!sg) continue;
    const status = selectTerritorialStatus(state, sid, graph);
    const attackerId = sg.attackerPolityId || 'garamov_domain';
    const defenderId = status?.legalOwnerId || sg.polityId || null;
    const opposingPair = (warSideA.has(attackerId) && warSideB.has(defenderId))
      || (warSideB.has(attackerId) && warSideA.has(defenderId));
    if (sg.warId === war.id || (!sg.warId && opposingPair)) {
      delete activeSieges[sid];
      if (lr.settlementStates[sid]) lr.settlementStates[sid].underSiege = false;
    }
  }
  const remSieges = Object.keys(activeSieges);
  if (state.logistics) {
    state.logistics.activeSiege = remSieges.length ? activeSieges[remSieges[0]] : null;
  }

  // 4. Financial & captive settlement terms
  if (evalRes.warReparationsSM > 0 && state.economy) {
    if (evalRes.proposerId === 'garamov_domain') {
      applyTreasuryDelta(state.economy, evalRes.warReparationsSM);
    } else if (evalRes.counterpartyId === 'garamov_domain') {
      // Never compute -Math.min(negativeTreasury, rep) which would erase debt!
      const payable = Math.min(Math.max(0, Number(state.economy.treasurySM || 0)), evalRes.warReparationsSM);
      const unpaidDebt = Math.max(0, evalRes.warReparationsSM - payable);
      if (payable > 0) applyTreasuryDelta(state.economy, -payable);
      if (unpaidDebt > 0) state.economy.debtSM = Math.max(0, Number(state.economy.debtSM || 0)) + unpaidDebt;
    }
  }
  if (evalRes.releaseCaptives && state.logistics && (state.logistics.captivesHeld || 0) > 0) {
    state.logistics.captivesHeld = 0;
  }

  // 5. Vassalage oath ONLY if evaluated & accepted (never bypass White Peace via raw terms.vassalizePolityId)
  const vassalTargetId = evalRes.peaceType === 'white_peace' ? null : (evalRes.vassalizePolityId || null);
  let vassalizedPolityId = null;
  if (vassalTargetId && lr.polityPolitics?.[vassalTargetId] && vassalTargetId !== evalRes.proposerId) {
    const vassalRes = applyPolitySuccessionOrVassalage(state, graph, vassalTargetId, {
      liegePolityId: evalRes.proposerId,
      reason: `Peace Treaty Feudal Vassalage (${war.name})`
    });
    if (vassalRes?.ok) vassalizedPolityId = vassalTargetId;
  }

  // 6. Close war pacts using canonical 'expired' status & establish formal timed truce
  for (const p of (lr.diplomaticPacts || [])) {
    if (p.status === 'active' && p.type === 'war' && (
      p.warId === war.id
      || (Array.isArray(p.parties) && p.parties.includes(war.primaryAttacker) && p.parties.includes(war.primaryDefender))
      || (Array.isArray(p.parties) && p.parties.some(x => warSideA.has(x)) && p.parties.some(x => warSideB.has(x)))
    )) {
      p.status = 'expired';
      p.concludedDay = currentDay;
      p.peaceTreatyId = peaceTreatyId;
    }
  }

  const truce = {
    id: `truce_${peaceTreatyId}`,
    peaceTreatyId,
    warId: war.id,
    parties: [war.primaryAttacker, war.primaryDefender],
    signedDay: currentDay,
    expiresDay: currentDay + evalRes.truceDays,
    status: 'active'
  };
  lr.activeTruces.unshift(truce);

  // 7. Archive war immutably
  war.status = 'concluded';
  war.endedDay = currentDay;
  war.outcome = {
    peaceTreatyId,
    peaceType: evalRes.peaceType,
    proposerId: evalRes.proposerId,
    counterpartyId: evalRes.counterpartyId,
    cededHoldings: cededDetails,
    concededHoldings: concededDetails,
    returnedHoldings: returnedDetails,
    warReparationsSM: evalRes.warReparationsSM,
    releaseCaptives: evalRes.releaseCaptives,
    truceExpiresDay: truce.expiresDay,
    signedDay: currentDay
  };
  lr.activeWars.splice(warIdx, 1);
  lr.concludedWars.unshift(war);
  if (lr.concludedWars.length > 48) lr.concludedWars.length = 48;

  // Reduce war exhaustion for signatories
  for (const pid of allBelligerents) {
    if (lr.polityPolitics?.[pid]) {
      lr.polityPolitics[pid].warExhaustion = Math.max(0, (lr.polityPolitics[pid].warExhaustion || 10) - 12);
    }
  }

  bumpTerritorialRevision(state);

  const cededText = cededDetails.length
    ? ` Ceded: ${cededDetails.map(c => c.holdingName).join(', ')}.`
    : '';
  const concededText = concededDetails.length
    ? ` Conceded: ${concededDetails.map(c => c.holdingName).join(', ')}.`
    : '';
  const statusText = (!cededDetails.length && !concededDetails.length) ? ' Status quo / white peace (no territory transferred).' : '';
  return {
    ok: true,
    peaceTreatyId,
    war,
    truce,
    cededDetails,
    concededDetails,
    returnedDetails,
    evaluation: evalRes,
    message: `Peace Ratified with ${evalRes.counterpartyName} (${evalRes.peaceType.replace(/_/g, ' ')}).${cededText}${concededText}${statusText} Truce holds until Day ${truce.expiresDay}.`
  };
}

/**
 * Dynamic authoritative supply depot list for a polity (owned + occupied + allied-access depots).
 */
export function getDynamicSupplyDepotsForPolity(state, polityId = 'garamov_domain') {
  const lr = ensureTerritorialState(state);
  const depots = new Set();
  const activeSieges = state?.logistics?.activeSieges || {};
  const permits = state?.politics?.domainPermits || [];
  const pacts = lr?.diplomaticPacts || [];

  const alliedPolities = new Set([polityId]);
  if (polityId === 'garamov_domain') {
    for (const pid of permits) alliedPolities.add(pid);
  }
  for (const p of pacts) {
    if (p.status !== 'active' || !Array.isArray(p.parties)) continue;
    if (!['alliance', 'defensive_pact', 'convoy_charter'].includes(p.type)) continue;
    if (p.parties.includes(polityId)) {
      const other = p.parties.find(x => x !== polityId);
      if (other) alliedPolities.add(other);
    }
  }

  for (const s of CANON_SETTLEMENTS) {
    if (activeSieges[s.id] && activeSieges[s.id].active !== false) continue;
    const st = lr?.settlementStates?.[s.id];
    const ctrl = st?.occupation?.occupierPolityId || st?.controllerPolityId || st?.ownerPolityId || s.polityId;
    if (ctrl === polityId) {
      // Every controlled settlement with fortLevel >= 2 or depot capacity serves as a forward supply depot
      if ((s.fortLevel || 0) >= 2 || (s.depotCapacityT || 0) >= 200 || s.id === 'blackthorne_keep' || s.id === 'frostgate') {
        depots.add(s.id);
      }
    } else if (alliedPolities.has(ctrl) && (s.depotCapacityT || 0) >= 400) {
      depots.add(s.id);
    }
  }

  return depots;
}

/**
 * Compute owner vs occupier fiscal/grain impact for economy.js & 30-day forecast.
 * Keeps Day-1 baseline unchanged (extra ceded holdings above Day-1 count add revenue;
 * occupied holdings carry Law-of-Occupation garrison upkeep rather than annexation tax).
 */
export function computeTerritorialFiscalImpact(state, polityId = 'garamov_domain') {
  const lr = ensureTerritorialState(state);
  let baseOwnedCount = 0;
  let currentLegalOwned = 0;
  let extraCededOwned = 0;
  let lostCoreHoldings = 0;
  let occupiedHoldings = 0;
  let dailyExtraTaxSM = 0;
  let dailyOccupationUpkeepSM = 0;
  let dailyOccupationGrainT = 0;

  for (const s of CANON_SETTLEMENTS) {
    const isOrig = s.polityId === polityId;
    if (isOrig) baseOwnedCount++;
    const st = lr.settlementStates[s.id];
    const owner = st?.ownerPolityId || s.polityId;
    const ctrl = st?.controllerPolityId || owner;
    const isOcc = Boolean(st?.occupation && ctrl !== owner);

    if (owner === polityId && !isOcc) {
      currentLegalOwned++;
      if (!isOrig) {
        extraCededOwned++;
        dailyExtraTaxSM += Math.round(18 + (s.population || 1500) * 0.008);
      }
    } else if (isOrig && (owner !== polityId || isOcc)) {
      lostCoreHoldings++;
      dailyExtraTaxSM -= Math.round(22 + (s.population || 1500) * 0.006);
    }

    if (isOcc && ctrl === polityId) {
      occupiedHoldings++;
      const garr = st.occupation.garrisonAssigned || 100;
      dailyOccupationUpkeepSM += Math.round(16 + garr * 0.14);
      dailyOccupationGrainT += Number((garr * 0.006).toFixed(2));
    }
  }

  // Feudal Vassal Tribute (strictly 0 unless polities have liegePolityId === polityId)
  let vassalCount = 0;
  let dailyVassalTributeSM = 0;
  for (const pp of Object.values(lr.polityPolitics || {})) {
    if (!pp || pp.liegePolityId !== polityId || pp.polityId === polityId) continue;
    vassalCount++;
    const rate = pp.vassalCharter?.tributeTier === 'high'
      ? 95
      : (pp.vassalCharter?.tributeTier === 'low' ? 35 : 65);
    dailyVassalTributeSM += rate;
  }

  return {
    baseOwnedCount,
    currentLegalOwned,
    extraCededOwned,
    lostCoreHoldings,
    occupiedHoldings,
    vassalCount,
    dailyExtraTaxSM,
    dailyVassalTributeSM,
    dailyOccupationUpkeepSM,
    dailyNetTerritorialSM: dailyExtraTaxSM + dailyVassalTributeSM - dailyOccupationUpkeepSM,
    dailyOccupationGrainT
  };
}

/**
 * Daily tick for active wars, truce expirations, occupation resistance, and partisan uprisings.
 */
export function tickWarsTrucesAndOccupationDaily(state, graph, rng = Math.random) {
  const lr = ensureTerritorialState(state, graph);
  const currentDay = getCurrentDay(state);
  const events = [];

  // 1. Expire completed truces
  for (const tr of lr.activeTruces) {
    if (tr.status === 'active' && currentDay >= tr.expiresDay) {
      tr.status = 'expired';
      const pA = POLITY_BY_ID.get(tr.parties[0])?.name || tr.parties[0];
      const pB = POLITY_BY_ID.get(tr.parties[1])?.name || tr.parties[1];
      events.push({
        type: 'TRUCE_EXPIRED',
        text: `Sworn truce between ${pA} and ${pB} reached its lawful term on Day ${currentDay}.`
      });
    }
  }

  // 2. Tick active war exhaustion & warscore
  for (const war of lr.activeWars) {
    if (war.status !== 'active') continue;
    recalculateWarScore(state, war);
    for (const pid of [...war.attackers, ...war.defenders]) {
      const pp = lr.polityPolitics?.[pid];
      if (pp) {
        const inc = state.weather?.isWinter ? 0.45 : 0.25;
        pp.warExhaustion = clamp(Number(((pp.warExhaustion || 6) + inc).toFixed(2)), 0, 100);
      }
    }
  }

  // 3. Tick temporary military occupations (resistance & grounded partisan uprisings)
  for (const st of Object.values(lr.settlementStates)) {
    if (!st.occupation) continue;
    const occ = st.occupation;
    const unrest = Number(st.unrest ?? 20);
    // Resistance rises with extreme unrest and decays slowly under disciplined garrison
    if (unrest >= 55) {
      occ.resistancePct = clamp((occ.resistancePct || 20) + 2, 0, 100);
    } else if (unrest <= 30 && (st.garrisonStrength || 0) >= 80) {
      occ.resistancePct = clamp((occ.resistancePct || 20) - 1, 0, 100);
    }

    // Grounded local uprising if resistance >= 82 and unrest >= 75 and garrison is weak
    if (occ.resistancePct >= 82 && unrest >= 75 && (st.garrisonStrength || 0) < 120 && rng() < 0.35) {
      const lib = liberateOrRecaptureHolding(state, graph, st.id, st.ownerPolityId, { method: 'local_uprising' });
      if (lib.ok) {
        events.push({
          type: 'LOCAL_REBELLION',
          settlementId: st.id,
          ownerPolityId: st.ownerPolityId,
          text: `Local partisan uprising in ${st.name} expelled the weak occupying garrison and restored ${POLITY_BY_ID.get(st.ownerPolityId)?.name || st.ownerPolityId} control!`
        });
      }
    }
  }

  return events;
}

/**
 * Apply a ruler succession or vassal/liege transition on a polity cleanly.
 */
export function applyPolitySuccessionOrVassalage(state, graph, polityId, options = {}) {
  const lr = ensureTerritorialState(state, graph);
  const pp = lr.polityPolitics?.[polityId];
  if (!pp) return { ok: false, reason: `Unknown polity "${polityId}".` };

  const changes = [];
  const nextRulerId = options.rulerId !== undefined ? options.rulerId : options.newRulerId;
  const nextRulerName = options.rulerName !== undefined ? options.rulerName : options.newRulerName;
  if (nextRulerId !== undefined) {
    pp.rulerId = nextRulerId;
    if (nextRulerName) pp.rulerName = nextRulerName;
    changes.push(`ruler=${pp.rulerName || pp.rulerId}`);
  }
  if (options.heirId !== undefined || options.newHeirId !== undefined) {
    pp.heirId = options.heirId !== undefined ? options.heirId : options.newHeirId;
    changes.push(`heir=${pp.heirId || 'none'}`);
  }
  if (options.liegePolityId !== undefined) {
    if (options.liegePolityId !== null) {
      if (!POLITY_BY_ID.has(options.liegePolityId)) {
        return { ok: false, reason: `Invalid liege polity "${options.liegePolityId}".` };
      }
      if (options.liegePolityId === polityId) {
        return { ok: false, reason: `${pp.name} cannot become its own feudal liege.` };
      }
      // Prevent feudal vassalage cycles (A -> B -> ... -> A)
      let cursor = options.liegePolityId;
      const visited = new Set([polityId]);
      while (cursor) {
        if (visited.has(cursor)) {
          return { ok: false, reason: `Circular feudal liege chain detected involving ${polityId} and ${options.liegePolityId}.` };
        }
        visited.add(cursor);
        cursor = lr.polityPolitics?.[cursor]?.liegePolityId || null;
      }
    }
    pp.liegePolityId = options.liegePolityId;
    changes.push(`liege=${pp.liegePolityId || 'independent'}`);
  }

  bumpTerritorialRevision(state);
  return {
    ok: true,
    polityId,
    rulerId: pp.rulerId,
    rulerName: pp.rulerName,
    liegePolityId: pp.liegePolityId,
    message: `${pp.name} authority updated (${changes.join(', ')}).`
  };
}

/**
 * Register a formal Compact/Chancery territorial claim on a foreign holding (costs 350 SM).
 */
export function registerChanceryClaim(state, graph, settlementId, claimantPolityId = 'garamov_domain', options = {}) {
  const lr = ensureTerritorialState(state, graph);
  const status = selectTerritorialStatus(state, settlementId, graph);
  if (!status) return { ok: false, reason: `Unknown holding "${settlementId}".` };
  if (status.legalOwnerId === claimantPolityId) {
    return { ok: false, reason: `${status.name} is already lawfully owned by ${status.legalOwnerName}.` };
  }
  const st = lr.settlementStates?.[settlementId] || lr.generatedTerritorialOverrides?.[settlementId] || null;
  if (!st) return { ok: false, reason: `No territorial record available for ${status.name}.` };
  if (!Array.isArray(st.claims)) st.claims = [];
  if (st.claims.includes(claimantPolityId)) {
    return { ok: false, reason: `A formal Chancery claim on ${status.name} is already registered.` };
  }
  const costSM = Math.max(0, Number(options.costSM ?? 350));
  if (claimantPolityId === 'garamov_domain' && costSM > 0) {
    if ((state.economy?.treasurySM || 0) < costSM) {
      return { ok: false, reason: `Insufficient treasury (${costSM.toLocaleString()} SM required to register a formal Chancery claim).` };
    }
    applyTreasuryDelta(state.economy, -costSM);
  }
  st.claims.push(claimantPolityId);
  bumpTerritorialRevision(state);
  return {
    ok: true,
    settlementId,
    claimantPolityId,
    costSM,
    message: `Chancery claim formally registered on ${status.name} (${costSM} SM) — unlocks Border Claim Casus Belli and reduces peace annexation cost.`
  };
}

/**
 * Suppress partisan unrest or a Hollow Crown rebel seizure at a holding (costs 260 SM).
 */
export function suppressRebellionAtHolding(state, graph, settlementId, actorPolityId = 'garamov_domain', options = {}) {
  const lr = ensureTerritorialState(state, graph);
  const status = selectTerritorialStatus(state, settlementId, graph);
  if (!status) return { ok: false, reason: `Unknown holding "${settlementId}".` };
  const st = lr.settlementStates?.[settlementId] || lr.generatedTerritorialOverrides?.[settlementId] || null;
  if (!st) return { ok: false, reason: `No settlement ledger found for ${status.name}.` };
  // Authority gate: actor must own, control, or be liege of the holding's owner (or liberate an ally/vassal holding)
  const ownerLiege = lr.polityPolitics?.[status.legalOwnerId]?.liegePolityId || null;
  const hasJurisdiction = status.legalOwnerId === actorPolityId
    || status.controllerId === actorPolityId
    || ownerLiege === actorPolityId;
  if (!hasJurisdiction) {
    return { ok: false, reason: `${actorPolityId} lacks sovereign jurisdiction to suppress internal unrest in foreign holding ${status.name}.` };
  }
  const isRebelOccupied = status.isOccupied && isRebelOccupation(status.occupation || status);
  const matchingRebels = (state.parties || []).filter(
    p => p && p.archetype === 'rebel_band' && (p.currentNodeId === settlementId || p.locationId === settlementId || p.targetNodeId === settlementId)
  );
  const highUnrest = (st.unrest ?? 0) >= 40;
  if (!isRebelOccupied && !matchingRebels.length && !highUnrest) {
    return { ok: false, reason: `${status.name} has no active insurrection or severe unrest to suppress.` };
  }
  const costSM = Math.max(0, Number(options.costSM ?? 260));
  if (actorPolityId === 'garamov_domain' && costSM > 0) {
    if ((state.economy?.treasurySM || 0) < costSM) {
      return { ok: false, reason: `Insufficient treasury (${costSM.toLocaleString()} SM required to dispatch suppression patrol).` };
    }
    applyTreasuryDelta(state.economy, -costSM);
  }
  let liberated = false;
  if (isRebelOccupied) {
    const lib = liberateOrRecaptureHolding(state, graph, settlementId, actorPolityId, { method: 'rebellion_suppression' });
    liberated = Boolean(lib.ok);
  }
  if (matchingRebels.length > 0 && Array.isArray(state.parties)) {
    const removeIds = new Set(matchingRebels.map(p => p.id));
    state.parties = state.parties.filter(p => !removeIds.has(p.id));
  }
  st.unrest = Math.max(8, Math.round((st.unrest ?? 40) - 38));
  st.garrisonReadiness = Math.min(100, Math.round((st.garrisonReadiness ?? 75) + 12));
  bumpTerritorialRevision(state);
  return {
    ok: true,
    settlementId,
    liberated,
    rebelsDispersed: matchingRebels.length,
    unrestAfter: st.unrest,
    message: `Suppression force restored order at ${status.name} (${costSM} SM${liberated ? ' · liberated from insurgents' : ''}${matchingRebels.length ? ` · ${matchingRebels.length} rebel band(s) dispersed` : ''} · unrest now ${st.unrest}%).`
  };
}

/**
 * Update feudal vassal charter obligations (tributeTier: 'low' | 'standard' | 'high', autonomy: boolean).
 */
export function updateVassalCharter(state, graph, vassalPolityId, charter = {}) {
  const lr = ensureTerritorialState(state, graph);
  const pp = lr.polityPolitics?.[vassalPolityId];
  if (!pp) return { ok: false, reason: `Unknown vassal polity "${vassalPolityId}".` };
  if (pp.liegePolityId !== 'garamov_domain') {
    return { ok: false, reason: `${pp.name} is not currently a sworn vassal of Garamov Domain.` };
  }
  const tier = ['low', 'standard', 'high'].includes(charter.tributeTier)
    ? charter.tributeTier
    : (pp.vassalCharter?.tributeTier || 'standard');
  const autonomyGuaranteed = charter.autonomyGuaranteed !== undefined
    ? Boolean(charter.autonomyGuaranteed)
    : Boolean(pp.vassalCharter?.autonomyGuaranteed);
  const prevTier = pp.vassalCharter?.tributeTier || 'standard';
  const prevAuto = Boolean(pp.vassalCharter?.autonomyGuaranteed);
  const currentDay = getCurrentDay(state);
  if (pp.vassalCharter?.updatedDay && (currentDay - pp.vassalCharter.updatedDay) < 7 && prevTier === tier && prevAuto === autonomyGuaranteed) {
    return { ok: false, reason: `${pp.name} feudal charter already reflects ${tier.toUpperCase()} tribute${autonomyGuaranteed ? ' with guaranteed autonomy' : ''}.` };
  }
  const changed = prevTier !== tier || prevAuto !== autonomyGuaranteed;
  pp.vassalCharter = {
    tributeTier: tier,
    autonomyGuaranteed,
    updatedDay: currentDay
  };
  if (changed) {
    const loyaltyShift = tier === 'low' && prevTier !== 'low'
      ? 6
      : (tier === 'high' && prevTier !== 'high' ? -7 : (tier === 'standard' && prevTier === 'high' ? 4 : 0));
    const autoBonus = (autonomyGuaranteed && !prevAuto) ? 4 : ((!autonomyGuaranteed && prevAuto) ? -4 : 0);
    pp.vassalLoyaltyAvg = Math.max(15, Math.min(100, Math.round((pp.vassalLoyaltyAvg ?? 74) + loyaltyShift + autoBonus)));
  }
  const dailyTribute = tier === 'high' ? 95 : (tier === 'low' ? 35 : 65);
  bumpTerritorialRevision(state);
  return {
    ok: true,
    vassalPolityId,
    tributeTier: tier,
    dailyTributeSM: dailyTribute,
    vassalLoyaltyAvg: pp.vassalLoyaltyAvg,
    message: `Updated feudal charter for ${pp.name}: ${tier.toUpperCase()} tribute (${dailyTribute} SM/day)${autonomyGuaranteed ? ' · local autonomy guaranteed' : ''} · loyalty ${pp.vassalLoyaltyAvg}%.`
  };
}

/**
 * Reinforce (+delta) or Recall (-delta) troops on an occupied holding using grounded
 * Domain/Black Banner manpower pools (strictly conserving total manpower).
 */
export function adjustOccupationGarrison(state, graph, settlementId, delta, actorPolityId = 'garamov_domain') {
  const lr = ensureTerritorialState(state, graph);
  const st = lr.settlementStates?.[settlementId];
  const ov = !st ? lr.generatedTerritorialOverrides?.[settlementId] : null;
  const occ = st ? st.occupation : ov?.occupation;
  if (!occ) return { ok: false, reason: `${settlementId} is not currently under military occupation.` };
  if (occ.occupierPolityId !== actorPolityId) {
    return { ok: false, reason: `Only occupying authority (${occ.occupierPolityId}) may adjust this garrison.` };
  }

  const req = Math.round(Number(delta || 0));
  if (!req) return { ok: false, reason: 'Specify a non-zero garrison adjustment.' };
  const log = state.logistics;
  const bb = log?.blackBanner;
  const df = log?.domainForces;
  if (!occ.garrisonSource) occ.garrisonSource = { fromDomainGarrison: 0, fromBlackBanner: 0 };

  let applied = 0;
  if (req > 0) {
    let rem = req;
    if (actorPolityId === 'garamov_domain' && df && Number.isFinite(df.fortGarrisons)) {
      const takeDom = Math.min(rem, Math.max(0, Math.floor(df.fortGarrisons - 60)));
      if (takeDom > 0) {
        df.fortGarrisons -= takeDom;
        occ.garrisonSource.fromDomainGarrison = (occ.garrisonSource.fromDomainGarrison || 0) + takeDom;
        rem -= takeDom;
        applied += takeDom;
      }
    }
    if (rem > 0 && actorPolityId === 'garamov_domain' && bb && Number.isFinite(bb.mobilizedStrength)) {
      const takeBb = Math.min(rem, Math.max(0, Math.floor(bb.mobilizedStrength - 40)));
      if (takeBb > 0) {
        bb.mobilizedStrength -= takeBb;
        occ.garrisonSource.fromBlackBanner = (occ.garrisonSource.fromBlackBanner || 0) + takeBb;
        rem -= takeBb;
        applied += takeBb;
      }
    }
    if (applied <= 0) {
      return { ok: false, reason: 'No surplus Domain garrison or Black Banner field troops available to detach.' };
    }
    occ.garrisonAssigned = (occ.garrisonAssigned || 0) + applied;
    if (st) st.garrisonStrength = (st.garrisonStrength || 0) + applied;
    else if (ov) ov.garrisonStrength = (ov.garrisonStrength || 0) + applied;
    bumpTerritorialRevision(state);
    return {
      ok: true,
      applied,
      garrisonStrength: st ? st.garrisonStrength : ov?.garrisonStrength,
      message: `Reinforced occupying garrison at ${st?.name || settlementId} by +${applied} troops (now ${st ? st.garrisonStrength : ov?.garrisonStrength}).`
    };
  }

  // Recall (-delta) while keeping minimum 40 watchmen on the ramparts
  const curStrength = st ? (st.garrisonStrength || occ.garrisonAssigned || 0) : (ov?.garrisonStrength || occ.garrisonAssigned || 0);
  const maxRecall = Math.max(0, curStrength - 40);
  const wantRecall = Math.min(Math.abs(req), maxRecall);
  if (wantRecall <= 0) {
    return { ok: false, reason: 'Occupying garrison is already at the 40-troop minimum holding watch.' };
  }
  let rem = wantRecall;
  const retBb = Math.min(rem, occ.garrisonSource.fromBlackBanner || 0);
  if (retBb > 0 && bb) {
    bb.mobilizedStrength = Math.min(bb.totalSworn || 1000, (bb.mobilizedStrength || 0) + retBb);
    occ.garrisonSource.fromBlackBanner -= retBb;
    rem -= retBb;
    applied += retBb;
  }
  const retDom = Math.min(rem, occ.garrisonSource.fromDomainGarrison || 0);
  if (retDom > 0 && df && Number.isFinite(df.fortGarrisons)) {
    df.fortGarrisons = Math.min(400, (df.fortGarrisons || 0) + retDom);
    occ.garrisonSource.fromDomainGarrison -= retDom;
    rem -= retDom;
    applied += retDom;
  }
  // If any remaining recallable troops were created prior to source tracking, return cleanly to Domain fort garrisons
  if (rem > 0 && df && Number.isFinite(df.fortGarrisons)) {
    df.fortGarrisons = Math.min(400, (df.fortGarrisons || 0) + rem);
    applied += rem;
  }
  occ.garrisonAssigned = Math.max(40, (occ.garrisonAssigned || curStrength) - applied);
  if (st) st.garrisonStrength = Math.max(40, curStrength - applied);
  else if (ov) ov.garrisonStrength = Math.max(40, curStrength - applied);
  bumpTerritorialRevision(state);
  return {
    ok: true,
    applied: -applied,
    garrisonStrength: st ? st.garrisonStrength : ov?.garrisonStrength,
    message: `Recalled ${applied} occupying troops from ${st?.name || settlementId} back to active reserves (garrison now ${st ? st.garrisonStrength : ov?.garrisonStrength}).`
  };
}

/**
 * Evaluate and execute CALL_ALLY_TO_WAR for an active declared war.
 */
export function callAllyToWar(state, graph, warId, allyPolityId, callerPolityId = 'garamov_domain') {
  const lr = ensureTerritorialState(state, graph);
  const war = lr.activeWars.find(w => w.id === warId && w.status === 'active');
  if (!war) return { ok: false, reason: 'Active war not found.' };
  if (!POLITY_BY_ID.has(allyPolityId)) return { ok: false, reason: `Unknown polity "${allyPolityId}".` };
  if (war.attackers.includes(allyPolityId) || war.defenders.includes(allyPolityId)) {
    return { ok: false, duplicate: true, reason: `${POLITY_BY_ID.get(allyPolityId)?.name || allyPolityId} is already a belligerent in ${war.name}.` };
  }
  const callerIsAttacker = war.attackers.includes(callerPolityId);
  const callerIsDefender = war.defenders.includes(callerPolityId);
  if (!callerIsAttacker && !callerIsDefender) {
    return { ok: false, reason: 'Only an active belligerent may issue a Call to Arms.' };
  }

  const pacts = lr.diplomaticPacts || [];
  const hasAlliance = pacts.some(p =>
    p.status === 'active'
    && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(p.type)
    && Array.isArray(p.parties) && p.parties.includes(callerPolityId) && p.parties.includes(allyPolityId)
  );
  if (!hasAlliance) {
    return { ok: false, reason: `${POLITY_BY_ID.get(allyPolityId)?.name || allyPolityId} holds no active Alliance or Mutual Defence pact with you.` };
  }

  const enemySide = callerIsAttacker ? war.defenders : war.attackers;
  const enemyPolId = enemySide[0];
  if (enemySide.some(eid => hasActiveTruce(state, allyPolityId, eid))) {
    return { ok: false, reason: `${POLITY_BY_ID.get(allyPolityId)?.name || allyPolityId} is bound by an active truce with the opposing belligerent.` };
  }

  const allyPol = lr.polityPolitics?.[allyPolityId] || {};
  const callerPol = lr.polityPolitics?.[callerPolityId] || {};
  const base = callerIsDefender ? 60 : 48;
  const legitBonus = Math.round(((callerPol.legitimacy ?? 75) - 55) * 0.45);
  const exhPenalty = Math.round((allyPol.warExhaustion ?? 10) * 0.55);
  const score = base + legitBonus - exhPenalty;
  const allyName = POLITY_BY_ID.get(allyPolityId)?.name || allyPolityId;
  if (score < 50) {
    return {
      ok: false,
      accepted: false,
      score,
      reason: `${allyName} declined the Call to Arms (score ${score}/50 — war exhaustion ${Math.round(allyPol.warExhaustion ?? 10)}%).`
    };
  }

  if (callerIsAttacker) war.attackers.push(allyPolityId);
  else war.defenders.push(allyPolityId);

  const currentDay = getCurrentDay(state);
  if (enemyPolId) {
    const existingWarPact = pacts.find(p =>
      p.status === 'active' && p.type === 'war' && Array.isArray(p.parties) && p.parties.includes(allyPolityId) && p.parties.includes(enemyPolId)
    );
    if (!existingWarPact) {
      pacts.push({
        id: `pact_war_ally_${war.id}_${allyPolityId}`,
        type: 'war',
        warId: war.id,
        label: `Allied Entry into ${war.name}`,
        parties: [allyPolityId, enemyPolId],
        status: 'active',
        signedDay: currentDay,
        expiresDay: null,
        terms: `${allyName} honored its sworn alliance to join ${war.name}.`
      });
    }
  }
  bumpTerritorialRevision(state);
  return {
    ok: true,
    accepted: true,
    score,
    warId: war.id,
    allyPolityId,
    message: `${allyName} honored its alliance and entered ${war.name} (acceptance ${score}/50).`
  };
}

/**
 * Single authoritative overland siege initializer shared by player commands and AI armies.
 * Ensures uniform schema keys, territorial revision invalidation, and isolates player activeSiege.
 */
export function initiateOverlandSiege(state, graph, settlementId, attackerPolityId = 'garamov_domain', options = {}) {
  const pre = validateSiegePreconditions(state, graph, settlementId, attackerPolityId, options);
  if (!pre.ok) {
    if (pre.code === 'already_besieged' && pre.siege && attackerPolityId === 'garamov_domain' && state.logistics) {
      state.logistics.activeSiege = pre.siege;
    }
    return { ok: false, code: pre.code, message: pre.reason, siege: pre.siege || null };
  }
  const node = pre.node;
  const status = pre.status;
  if (!state.logistics) state.logistics = {};
  if (!state.logistics.activeSieges || typeof state.logistics.activeSieges !== 'object') {
    state.logistics.activeSieges = {};
  }
  const fortLevel = Number(node.fortLevel ?? 2);
  const defaultGranary = state.weather?.isWinter
    ? Math.max(12, Math.min(28, fortLevel * 7))
    : Math.max(16, Math.min(42, fortLevel * 9));
  const siege = {
    settlementId: node.id,
    settlementName: node.name || node.id,
    polityId: status.controllerId,
    legalOwnerId: status.legalOwnerId,
    attackerPolityId,
    warId: pre.activeWar?.id || null,
    startedDay: getCurrentDay(state),
    active: true,
    daysElapsed: 0,
    defenderGranaryDays: Number(options.defenderGranaryDays ?? defaultGranary),
    defenderGarrison: Number(status.garrisonStrength || node.garrison || 180),
    attackerStrength: Number(options.attackerStrength || (attackerPolityId === 'garamov_domain' ? (state.logistics?.blackBanner?.mobilizedStrength || 200) : 320)),
    timberSiegeWorksPct: attackerPolityId === 'garamov_domain' ? 15 : 10,
    wallIntegrityPct: Number(options.wallIntegrityPct ?? 92),
    defenderMoralePct: Number(options.defenderMoralePct ?? 84),
    timberSpentT: attackerPolityId === 'garamov_domain' ? 12 : 8,
    assaultReady: false,
    status: 'encircled'
  };
  state.logistics.activeSieges[node.id] = siege;
  if (attackerPolityId === 'garamov_domain') {
    state.logistics.activeSiege = siege;
  }
  if (state.livingRealm?.settlementStates?.[node.id]) {
    state.livingRealm.settlementStates[node.id].underSiege = true;
  }
  bumpTerritorialRevision(state);
  return {
    ok: true,
    siege,
    node,
    status,
    activeWar: pre.activeWar || null,
    message: `Overland Fortress Siege initiated at ${siege.settlementName}: circumvallation lines dug (${siege.defenderGranaryDays}d defender granary stores remaining).`
  };
}

/**
 * Extract normalized ceded holding records from a concluded war entry (supports both
 * modern `cededHoldings` and legacy `terms.cededHoldings` / string-ID arrays).
 */
export function getConcludedWarCededHoldings(concludedWar) {
  if (!concludedWar || typeof concludedWar !== 'object') return [];
  const raw = Array.isArray(concludedWar.outcome?.cededHoldings) && concludedWar.outcome.cededHoldings.length
    ? concludedWar.outcome.cededHoldings
    : Array.isArray(concludedWar.cededHoldings) && concludedWar.cededHoldings.length
      ? concludedWar.cededHoldings
      : Array.isArray(concludedWar.terms?.cededHoldings) && concludedWar.terms.cededHoldings.length
        ? concludedWar.terms.cededHoldings
        : Array.isArray(concludedWar.peaceTerms?.cedeHoldings) && concludedWar.peaceTerms.cedeHoldings.length
          ? concludedWar.peaceTerms.cedeHoldings
          : (Array.isArray(concludedWar.peaceTerms?.cededSettlementIds) ? concludedWar.peaceTerms.cededSettlementIds : []);
  const out = [];
  for (const item of raw) {
    if (!item) continue;
    if (typeof item === 'string') {
      out.push({
        holdingId: item,
        holdingName: CANON_BY_ID.get(item)?.name || item,
        name: CANON_BY_ID.get(item)?.name || item,
        previousOwnerId: concludedWar.defenders?.[0] || null,
        newOwnerId: concludedWar.outcome?.proposerId || concludedWar.attackers?.[0] || null,
        fromPolityId: concludedWar.defenders?.[0] || null,
        toPolityId: concludedWar.outcome?.proposerId || concludedWar.attackers?.[0] || null
      });
    } else if (typeof item === 'object') {
      const hid = item.holdingId || item.id || item.settlementId;
      if (!hid) continue;
      const hName = item.holdingName || item.name || CANON_BY_ID.get(hid)?.name || hid;
      const prevOwner = item.previousOwnerId || item.fromPolityId || concludedWar.defenders?.[0] || null;
      const nextOwner = item.newOwnerId || item.toPolityId || concludedWar.outcome?.proposerId || concludedWar.attackers?.[0] || null;
      out.push({
        holdingId: hid,
        holdingName: hName,
        name: hName,
        previousOwnerId: prevOwner,
        newOwnerId: nextOwner,
        fromPolityId: prevOwner,
        toPolityId: nextOwner
      });
    }
  }
  return out;
}

/**
 * Authoritative live-state read helpers eliminating static CANON_SETTLEMENTS.polityId/garrison leaks.
 */
export function getLiveOwnerPolityId(state, settlementId, fallbackPolityId = null) {
  const st = state?.livingRealm?.settlementStates?.[settlementId];
  if (st?.ownerPolityId) return st.ownerPolityId;
  const ov = state?.livingRealm?.generatedTerritorialOverrides?.[settlementId]
    || state?.livingRealm?.siteTerritorialOverrides?.[settlementId];
  if (ov?.ownerPolityId) return ov.ownerPolityId;
  return fallbackPolityId ?? CANON_BY_ID.get(settlementId)?.polityId ?? null;
}

export function getLiveControllerPolityId(state, settlementId, fallbackPolityId = null) {
  const st = state?.livingRealm?.settlementStates?.[settlementId];
  if (st) return st.occupation?.occupierPolityId || st.controllerPolityId || st.ownerPolityId || fallbackPolityId;
  const ov = state?.livingRealm?.generatedTerritorialOverrides?.[settlementId]
    || state?.livingRealm?.siteTerritorialOverrides?.[settlementId];
  if (ov) return ov.occupation?.occupierPolityId || ov.controllerPolityId || ov.ownerPolityId || fallbackPolityId;
  return fallbackPolityId ?? CANON_BY_ID.get(settlementId)?.polityId ?? null;
}

export function getLiveGarrisonStrength(state, settlementId, fallbackGarrison = 0) {
  const st = state?.livingRealm?.settlementStates?.[settlementId];
  if (st && Number.isFinite(Number(st.garrisonStrength))) return Math.max(0, Math.round(Number(st.garrisonStrength)));
  const ov = state?.livingRealm?.generatedTerritorialOverrides?.[settlementId]
    || state?.livingRealm?.siteTerritorialOverrides?.[settlementId];
  if (ov && Number.isFinite(Number(ov.garrisonStrength))) return Math.max(0, Math.round(Number(ov.garrisonStrength)));
  return Math.max(0, Math.round(Number(fallbackGarrison ?? CANON_BY_ID.get(settlementId)?.garrison ?? 0)));
}

export function getDomainPerimeterNodeIds(state, graph = null) {
  const perimeter = new Set();
  const lrSeats = state?.livingRealm?.settlementStates;
  if (lrSeats && Object.keys(lrSeats).length > 0) {
    for (const [id, st] of Object.entries(lrSeats)) {
      if (!st) continue;
      const ctrl = st.occupation?.occupierPolityId || st.controllerPolityId || st.ownerPolityId;
      if (ctrl !== 'garamov_domain') continue;
      const node = graph?.getNode?.(id) || CANON_BY_ID.get(id);
      if (node?.closedFrontier || ['frostgate', 'greybridge', 'ashen_stair', 'blackthorne_keep', 'watch_station_east'].includes(id)) {
        perimeter.add(id);
      } else if (graph?.getNeighbors) {
        const neighbors = graph.getNeighbors(id) || [];
        if (neighbors.some(e => getLiveControllerPolityId(state, e.to || e.target) !== 'garamov_domain')) {
          perimeter.add(id);
        }
      }
    }
  }
  if (perimeter.size === 0) {
    for (const id of ['frostgate', 'greybridge', 'ashen_stair', 'blackthorne_keep', 'watch_station_east']) {
      if (getLiveControllerPolityId(state, id, 'garamov_domain') === 'garamov_domain') perimeter.add(id);
    }
  }
  return perimeter;
}

