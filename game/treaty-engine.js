/**
 * Phase 4.4 — Multi-Clause Bilateral Treaty & Compact Drafter (game/treaty-engine.js)
 *
 * Paradox/EU4-style diplomatic treaty drafting with transparent (+) / (-) AI acceptance math,
 * quarterly obligation enforcement, expiry & breach consequences, and strict canon guardrails:
 *   - Closed-Frontier Rule: transit writs are corridor-specific, time-limited, revocable,
 *     and NEVER permit entry via condemned Widow's Notch.
 *   - Dynastic Guardrails: consenting adults only, canonical kinship locks, and Grand Duchess
 *     Aliya Jamiyeva's inviolable marriage with Grand Duke Eldar Garamov.
 *   - Zero supernatural mechanics; all economic obligations pay real silver/grain.
 */

import { POLITIES } from './canon-data.js';
import { applyTreasuryDelta } from './economy.js';
import { recordPrincipalMemory, PERSISTENT_PRINCIPAL_IDS } from './persistent-npc-memory.js';

export const TREATY_CLAUSE_CATALOG = Object.freeze({
  grain_import_quota: {
    id: 'grain_import_quota',
    label: 'Grain Import Quota (Frostgate Yard)',
    category: 'economic',
    defaultParams: { tonnesPerQuarter: 300, priceDiscountPct: 8 },
    baseAcceptance: 6,
    summary: 'Locks a quarterly grain delivery corridor into Frostgate Exchange Yard at negotiated rates.'
  },
  customs_toll_schedule: {
    id: 'customs_toll_schedule',
    label: 'Customs & Transit Toll Schedule (2%–4%)',
    category: 'economic',
    defaultParams: { tollPct: 3 },
    baseAcceptance: 8,
    summary: 'Stabilizes declared cargo customs rates across border tollhouses between 2% and 4%.'
  },
  frontier_transit_writ: {
    id: 'frontier_transit_writ',
    label: 'Stamped Closed-Frontier Transit Writ',
    category: 'frontier',
    defaultParams: { corridor: 'frostgate_outer_hall', durationDays: 180 },
    baseAcceptance: 12,
    summary: 'Grants time-limited, revocable passage through Frostgate Outer Hall (never Widow’s Notch).'
  },
  mutual_mountain_defence: {
    id: 'mutual_mountain_defence',
    label: 'Mutual Mountain Defence & Corridor Escort',
    category: 'military',
    defaultParams: { escortStrength: 160 },
    baseAcceptance: 2,
    summary: 'Commits reciprocal pass-escort patrols against raiders along shared trade roads.'
  },
  sovereign_credit_terms: {
    id: 'sovereign_credit_terms',
    label: 'Sovereign Credit / Silvercross Restructuring',
    category: 'fiscal',
    defaultParams: { principalSM: 3000, interestCapPct: 2 },
    baseAcceptance: 4,
    summary: 'Establishes structured clearinghouse credit terms backed by Domain mine & timber revenues.'
  },
  electoral_endorsement: {
    id: 'electoral_endorsement',
    label: 'Electoral Endorsement Charter',
    category: 'constitutional',
    defaultParams: { supportBoost: 12 },
    baseAcceptance: -18,
    summary: 'Formal commitment to authenticate Eldar’s claim at the Great Gathering (requires high legality & honour).'
  },
  dynastic_marriage_contract: {
    id: 'dynastic_marriage_contract',
    label: 'Dynastic House Alliance Contract',
    category: 'dynastic',
    defaultParams: { brideOrGroomId: 'house_cadet_adult', dowrySM: 2200 },
    baseAcceptance: -6,
    summary: 'Seals a consenting-adult cadet house alliance respecting canonical kinship locks and Aliya’s marriage.'
  }
});

const PROTECTED_MARRIAGE_IDS = new Set(['eldar_garamov', 'aliya_jamiyeva', 'serella_garamov', 'cassian_garamov', 'vane_garamov']);

/**
 * Evaluate transparent (+) / (-) AI acceptance breakdown for a proposed multi-clause treaty.
 */
export function evaluateTreatyAcceptance(state, targetPolityId, clauses = [], options = {}) {
  const polity = POLITIES.find(p => p.id === targetPolityId);
  if (!polity || targetPolityId === 'garamov_domain') {
    return {
      ok: false,
      willAccept: false,
      totalScore: -100,
      factors: [{ label: 'Invalid counterparty polity', delta: -100 }],
      summary: 'Select a valid foreign polity to draft a bilateral treaty.'
    };
  }
  const clauseList = Array.isArray(clauses) ? clauses.filter(Boolean) : [];
  if (!clauseList.length) {
    return {
      ok: false,
      willAccept: false,
      totalScore: -50,
      factors: [{ label: 'No clauses selected', delta: -50 }],
      summary: 'Add at least one treaty clause before evaluating acceptance.'
    };
  }
  // Deduplicate clause IDs so repeating a clause cannot artificially inflate acceptance score
  const seenClauseIds = new Set();
  const uniqueClauses = [];
  for (const cl of clauseList) {
    const cid = typeof cl === 'string' ? cl : cl.id;
    if (!cid || seenClauseIds.has(cid)) continue;
    seenClauseIds.add(cid);
    uniqueClauses.push(cl);
  }

  // Block regular bilateral treaties while actively at war with the counterparty (use Peace Conference instead)
  const atWar = (state?.livingRealm?.activeWars || []).some(w =>
    w && w.status === 'active'
    && ((w.attackers || []).includes('garamov_domain') && (w.defenders || []).includes(targetPolityId)
      || (w.defenders || []).includes('garamov_domain') && (w.attackers || []).includes(targetPolityId))
  ) || (state?.livingRealm?.diplomaticPacts || []).some(p =>
    p && p.status === 'active' && p.type === 'war' && Array.isArray(p.parties)
    && p.parties.includes('garamov_domain') && p.parties.includes(targetPolityId)
  );
  if (atWar) {
    return {
      ok: false,
      atWar: true,
      willAccept: false,
      totalScore: -100,
      factors: [{ label: `Active state of war with ${polity.shortName}`, delta: -100 }],
      summary: `Cannot conclude a bilateral treaty with ${polity.shortName} while at war — negotiate terms in the Peace Conference.`
    };
  }

  const factors = [];
  let hardBlock = null;

  // 1. Constitutional & canon guardrails
  for (const cl of uniqueClauses) {
    const id = typeof cl === 'string' ? cl : cl.id;
    const params = (typeof cl === 'object' && cl.params) ? cl.params : (TREATY_CLAUSE_CATALOG[id]?.defaultParams || {});
    if (id === 'frontier_transit_writ' && String(params.corridor || '').toLowerCase().includes('widow')) {
      hardBlock = "Canon violation: Widow's Notch is permanently condemned and cannot be granted in any transit writ.";
    }
    if (id === 'dynastic_marriage_contract') {
      const targetChar = String(params.brideOrGroomId || '');
      if (PROTECTED_MARRIAGE_IDS.has(targetChar) || params.isMinor) {
        hardBlock = 'Canon guardrail: marriage contracts apply strictly to consenting adult cadet alliances and never violate Aliya’s marriage or kinship locks.';
      }
    }
    if (id === 'customs_toll_schedule') {
      const toll = Number(params.tollPct ?? 3);
      if (toll < 2 || toll > 4) {
        factors.push({ label: `Toll outside 2%–4% Compact norm (${toll}%)`, delta: -14 });
      }
    }
  }

  if (hardBlock) {
    return {
      ok: false,
      blockedByCanon: true,
      willAccept: false,
      totalScore: -100,
      factors: [{ label: hardBlock, delta: -100 }],
      summary: hardBlock
    };
  }

  // 2. Eldar Garamov's Honour & Compact Legality baseline
  const honour = Number(state?.morality?.honour ?? 95);
  const legality = Number(state?.morality?.legality ?? 75);
  const domainLegitimacy = Number(state?.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? 84);
  const debtSM = Number(state?.economy?.debtSM ?? 0);
  const sweetenerSM = Math.max(0, Math.round(Number(options.sweetenerSM || 0)));

  factors.push({ label: 'Eldar Garamov Sworn-Word Reputation', delta: honour >= 80 ? 12 : 4 });
  factors.push({ label: `Compact Legality (${Math.round(legality)}/100)`, delta: legality >= 65 ? 8 : -8 });
  if (domainLegitimacy >= 75) {
    factors.push({ label: `Domain Legitimacy (${Math.round(domainLegitimacy)}%)`, delta: 6 });
  } else if (domainLegitimacy < 55) {
    factors.push({ label: `Weak Domain Legitimacy (${Math.round(domainLegitimacy)}%)`, delta: -10 });
  }
  if (debtSM > 3000) {
    factors.push({ label: `Sovereign Debt Burden (${Math.round(debtSM)} SM)`, delta: -12 });
  }

  // 3. Clause-specific strategic weights
  for (const cl of uniqueClauses) {
    const id = typeof cl === 'string' ? cl : cl.id;
    const def = TREATY_CLAUSE_CATALOG[id];
    if (!def) continue;
    let clauseDelta = def.baseAcceptance;
    if (id === 'grain_import_quota' && (targetPolityId === 'valedorn' || targetPolityId === 'ordel' || targetPolityId === 'marcher')) {
      clauseDelta += 8;
    }
    if (id === 'sovereign_credit_terms' && targetPolityId === 'veyrmark') {
      clauseDelta += debtSM <= 2000 ? 10 : -12;
    }
    if (id === 'mutual_mountain_defence' && (targetPolityId === 'garam' || targetPolityId === 'avarran' || targetPolityId === 'marcher')) {
      clauseDelta += 8;
    }
    if (id === 'electoral_endorsement' && legality >= 70 && honour >= 85) {
      clauseDelta += 10;
    }
    factors.push({ label: def.label, delta: clauseDelta });
  }

  if (sweetenerSM > 0) {
    const bonus = Math.min(20, Math.floor(sweetenerSM / 250));
    if (bonus > 0) factors.push({ label: `Silver Charter Gift (${sweetenerSM.toLocaleString()} SM)`, delta: bonus });
  }

  // 4. Existing polity alignment / truce resistance
  const existingPol = state?.livingRealm?.polityPolitics?.[targetPolityId];
  if (existingPol && Number(existingPol.conspiracyPressure || 0) >= 60) {
    factors.push({ label: `${polity.shortName} Internal Factional Friction`, delta: -6 });
  }
  if (targetPolityId === 'hollow_crown') {
    factors.push({ label: 'Unresolved Ancient Remnant (No Accredited Chancery)', delta: -40 });
  }

  const totalScore = factors.reduce((sum, f) => sum + f.delta, 0);
  const willAccept = totalScore >= 10;

  return {
    ok: true,
    targetPolityId,
    targetPolityName: polity.name,
    willAccept,
    acceptanceThreshold: 10,
    totalScore,
    factors,
    summary: willAccept
      ? `${polity.shortName} Chancery is prepared to affix its seal (Score ${totalScore >= 0 ? '+' : ''}${totalScore} vs +10 threshold).`
      : `${polity.shortName} Chancery declines these terms (Score ${totalScore >= 0 ? '+' : ''}${totalScore} vs +10 threshold). Add reciprocal clauses or a silver charter gift.`
  };
}

/**
 * Seal a multi-clause bilateral treaty into state.politics.activeTreaties.
 */
export function sealBilateralTreaty(state, targetPolityId, clauses = [], options = {}) {
  if (!state?.politics) return { ok: false, message: 'Political state unavailable.' };
  const evalRes = evaluateTreatyAcceptance(state, targetPolityId, clauses, options);
  if (!evalRes.ok || !evalRes.willAccept) {
    return { ok: false, evaluation: evalRes, message: evalRes.summary };
  }

  const sweetenerSM = Math.max(0, Math.round(Number(options.sweetenerSM || 0)));
  const clauseIds = [...new Set(clauses.map(c => (typeof c === 'string' ? c : c.id)).filter(id => Boolean(TREATY_CLAUSE_CATALOG[id])))];
  const dowryCost = clauseIds.includes('dynastic_marriage_contract') ? 2200 : 0;
  const totalUpfrontSM = sweetenerSM + dowryCost;

  if (totalUpfrontSM > 0 && (state.economy?.treasurySM || 0) < totalUpfrontSM) {
    return {
      ok: false,
      evaluation: evalRes,
      message: `Insufficient treasury (${Math.round(state.economy?.treasurySM || 0).toLocaleString()} SM) for upfront treaty obligations (${totalUpfrontSM.toLocaleString()} SM).`
    };
  }
  if (totalUpfrontSM > 0 && state.economy) {
    applyTreasuryDelta(state.economy, -totalUpfrontSM);
  }

  if (!Array.isArray(state.politics.activeTreaties)) state.politics.activeTreaties = [];
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const durationDays = Math.max(90, Math.min(720, Math.round(Number(options.durationDays || 360))));
  const treaty = {
    id: `treaty_${targetPolityId}_d${currentDay}_${state.politics.activeTreaties.length + 1}`,
    targetPolityId,
    targetPolityName: evalRes.targetPolityName,
    clauses: clauseIds.map(id => ({ id, label: TREATY_CLAUSE_CATALOG[id].label })),
    signedDay: currentDay,
    expiresDay: currentDay + durationDays,
    lastQuarterlyDay: currentDay,
    upfrontSM: totalUpfrontSM,
    status: 'active',
    acceptanceScore: evalRes.totalScore
  };
  state.politics.activeTreaties.push(treaty);

  // Immediate grounded mechanical effects
  if (clauseIds.includes('grain_import_quota') && state.economy) {
    state.economy.pendingGrainImportsT = (state.economy.pendingGrainImportsT || 0) + 280;
  }
  if (clauseIds.includes('customs_toll_schedule') && state.economy) {
    state.economy.tradeFlowMultiplier = Math.min(1.15, Number(((state.economy.tradeFlowMultiplier || 1) + 0.05).toFixed(3)));
  }
  if (clauseIds.includes('electoral_endorsement')) {
    const elector = (state.politics.electors || []).find(e =>
      (targetPolityId === 'veyrmark' && e.id === 'veyrmark_elector') ||
      (targetPolityId === 'lumenhold' && e.id === 'church_first_light') ||
      (targetPolityId === 'valedorn' && e.id === 'goldmere_elector') ||
      (targetPolityId === 'marcher' && e.id === 'northern_marches')
    );
    if (elector) {
      elector.eldarSupport = Math.min(100, (elector.eldarSupport || 50) + 12);
      if (elector.eldarSupport >= 70) {
        elector.leaning = 'eldar_garamov';
        elector.backing = 'eldar';
      }
    }
  }

  // Record in persistent memory for relevant sovereign counterparty if tracked
  const polityPrincipal = {
    garam: 'rovan_iii',
    valedorn: 'isolde_valemont',
    lumenhold: 'aurelian_ix',
    veyrmark: 'othmar_veyrmark'
  }[targetPolityId];
  if (polityPrincipal && PERSISTENT_PRINCIPAL_IDS.includes(polityPrincipal)) {
    recordPrincipalMemory(state, polityPrincipal, {
      topic: 'bilateral_treaty',
      summary: `Sealed bilateral Compact with Eldar (${clauseIds.map(id => TREATY_CLAUSE_CATALOG[id].label).join('; ')}).`,
      provenance: 'recorded',
      visibility: 'public',
      sourceActor: 'eldar_garamov',
      campaignDay: currentDay,
      confidence: 'established'
    });
  }

  return {
    ok: true,
    treaty,
    evaluation: evalRes,
    message: `Sealed ${treaty.clauses.length}-clause Treaty with ${evalRes.targetPolityName} (valid ${durationDays}d until Day ${treaty.expiresDay}).`
  };
}

/**
 * Tick active bilateral treaties for quarterly obligations and expiration.
 */
export function tickActiveTreatiesDaily(state) {
  const treaties = state?.politics?.activeTreaties;
  if (!Array.isArray(treaties) || !treaties.length) return [];
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const events = [];

  for (const tr of treaties) {
    if (tr.status !== 'active') continue;
    if (currentDay >= tr.expiresDay) {
      tr.status = 'expired';
      if (state.economy && tr.clauses?.some(c => c.id === 'customs_toll_schedule')) {
        state.economy.tradeFlowMultiplier = Math.max(0.85, Number(((state.economy.tradeFlowMultiplier || 1) - 0.05).toFixed(3)));
      }
      events.push(`Bilateral treaty with ${tr.targetPolityName} reached its lawful term on Day ${currentDay}.`);
      continue;
    }
    if (currentDay - (tr.lastQuarterlyDay || tr.signedDay) >= 90) {
      tr.lastQuarterlyDay = currentDay;
      const hasGrain = tr.clauses.some(c => c.id === 'grain_import_quota');
      if (hasGrain && state.economy) {
        const spot = Number(state.economy.marketHistory?.goldmereGrainPrice || 14);
        const costSM = Math.round(250 * spot * 0.92);
        if ((state.economy.treasurySM || 0) >= costSM) {
          applyTreasuryDelta(state.economy, -costSM);
          state.economy.pendingGrainImportsT = (state.economy.pendingGrainImportsT || 0) + 250;
          events.push(`Quarterly treaty grain quota arrived from ${tr.targetPolityName}: +250 t queued (${costSM.toLocaleString()} SM).`);
        }
      }
    }
  }
  return events;
}

/**
 * Formally breach an active treaty with real diplomatic & legality penalties.
 */
export function breachTreaty(state, treatyId, reason = 'Unilateral revocation') {
  const treaties = state?.politics?.activeTreaties || [];
  const tr = treaties.find(t => t.id === treatyId && t.status === 'active');
  if (!tr) return { ok: false, message: 'Active treaty not found.' };
  tr.status = 'breached';
  tr.breachReason = String(reason || 'Unilateral revocation').slice(0, 120);
  if (state.economy && tr.clauses?.some(c => c.id === 'customs_toll_schedule')) {
    state.economy.tradeFlowMultiplier = Math.max(0.85, Number(((state.economy.tradeFlowMultiplier || 1) - 0.05).toFixed(3)));
  }
  if (state.morality) {
    state.morality.legality = Math.max(0, (state.morality.legality ?? 75) - 8);
  }
  return {
    ok: true,
    treaty: tr,
    message: `Treaty with ${tr.targetPolityName} revoked (${tr.breachReason}) — Compact Legality -8.`
  };
}

export {
  CASUS_BELLI_CATALOG,
  evaluatePeaceSettlement,
  ratifyPeaceSettlement,
  validateWarDeclaration,
  declarePolityWar
} from './territorial-engine.js';
