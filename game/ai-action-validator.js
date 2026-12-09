/**
 * Dedicated ES6 Module: Deterministic AI Action Validator (game/ai-action-validator.js)
 *
 * Security & Canon Firewall:
 * External LLM responses (or autonomous advisers) may propose structured JSON commands,
 * but they NEVER mutate simulation state directly and NEVER supply or escalate their own authority.
 * Every proposal is validated against:
 *  1. Immutable caller-supplied actor identity boundary (fails closed on unknown/malformed/contradictory identity)
 *  2. Forged-authority field detection (rejects model attempts to spoof actorId/polityId/delegation)
 *  3. Strict command whitelist & explicit parameter schema
 *  4. Canonical hard locks (e.g., Widow's Notch permanently condemned, 1,000 sworn cap)
 *  5. Live treasury / grain / precondition / duplicate checks
 *  6. Authoritative execution exclusively through EngineCore's command queue
 */

import { POLITIES, CANON_CHARACTERS, resolveLocationId } from './canon-data.js';
import { REGIONAL_LEADERS_12 } from './npc-dossiers.js';

export const ALLOWED_AI_COMMANDS = Object.freeze([
  'ISSUE_DIPLOMATIC_PERMIT',
  'REVOKE_DIPLOMATIC_PERMIT',
  'MUSTER_BANNER',
  'ORDER_GRAIN_IMPORT',
  'COURT_ELECTOR',
  'SET_ORDINANCE',
  'RESPOND_TO_PACT'
]);

const VALID_POLITY_IDS = new Set(POLITIES.map(p => p.id));
const ALL_KNOWN_NPCS = [...CANON_CHARACTERS, ...REGIONAL_LEADERS_12];
const VALID_MUSTER_TIERS = new Set(['cadre', '24h', '72h', '7d']);
const VALID_ORDINANCE_POLICIES = new Set(['regulated', 'prohibition', 'strict_compact', 'open_trade_yard']);
const VALID_PACT_DECISIONS = new Set(['accept', 'reject']);

const FORGED_AUTHORITY_KEYS = Object.freeze([
  'actorId',
  'actorPolityId',
  'speakerId',
  'speakerPolityId',
  'characterId',
  'authorityLevel',
  'recommendOnly',
  'delegated',
  'authorized',
  'permissions',
  'roleOverride',
  'confirmedBy'
]);

function makeUnauthorized(actorId = 'unknown', actorPolityId = 'unknown', reason = 'Unrecognized or malformed actor identity.') {
  return {
    actorId,
    actorPolityId,
    authorityLevel: 'unauthorized',
    recommendOnly: false,
    valid: false,
    reason
  };
}

/**
 * Resolve the trusted caller's sovereign/delegated authority strictly from the caller-supplied
 * context (NEVER from an AI-proposed action payload).
 *
 * Fails closed (`authorityLevel: 'unauthorized'`) on null, empty, unknown, malformed, or
 * contradictory actor identities.
 *
 * Authority levels:
 *  - 'player_sovereign': Grand Duke Eldar Garamov ('eldar_garamov' or direct 'garamov_domain' player context)
 *  - 'delegated_officer': Sworn Garamov Domain NPC (checked against live delegation toggles per command)
 *  - 'domain_adviser': Sworn Garamov Domain NPC in recommendOnly mode (can recommend, cannot execute unilaterally)
 *  - 'foreign_polity': External ruler, envoy, or polity (can only respond to pacts addressed to their own polity)
 *  - 'unauthorized': Unknown, malformed, or contradictory identity (denied all execution)
 */
export function resolveActorAuthority(sim, actorContext) {
  if (actorContext === null || actorContext === undefined || actorContext === '') {
    return makeUnauthorized('unknown', 'unknown', 'Missing trusted actor identity.');
  }

  if (actorContext === 'garamov_domain' || actorContext === 'eldar_garamov') {
    return {
      actorId: 'eldar_garamov',
      actorPolityId: 'garamov_domain',
      authorityLevel: 'player_sovereign',
      recommendOnly: false,
      valid: true,
      reason: null
    };
  }

  if (typeof actorContext === 'object' && !Array.isArray(actorContext)) {
    const rawActorId = String(actorContext.actorId || actorContext.characterId || actorContext.speakerId || '').trim();
    const rawPolityId = String(actorContext.actorPolityId || actorContext.polityId || actorContext.speakerPolityId || '').trim();
    const recommendOnly = Boolean(actorContext.recommendOnly);

    if (!rawActorId && !rawPolityId) {
      return makeUnauthorized('unknown', 'unknown', 'Empty actor context object.');
    }

    // If an actorId is provided, verify it against canonical characters
    if (rawActorId) {
      if (rawActorId === 'eldar_garamov') {
        if (rawPolityId && rawPolityId !== 'garamov_domain') {
          return makeUnauthorized(rawActorId, rawPolityId, 'Contradictory polity claimed for Eldar Garamov.');
        }
        return {
          actorId: 'eldar_garamov',
          actorPolityId: 'garamov_domain',
          authorityLevel: recommendOnly ? 'domain_adviser' : 'player_sovereign',
          recommendOnly,
          valid: true,
          reason: null
        };
      }

      const npc = ALL_KNOWN_NPCS.find(c => c.id === rawActorId);
      if (!npc) {
        return makeUnauthorized(rawActorId, rawPolityId || 'unknown', `Unknown actor ID "${rawActorId}".`);
      }

      const canonicalPolity = String(npc.polityId || '').trim();
      if (rawPolityId && canonicalPolity && rawPolityId !== canonicalPolity) {
        return makeUnauthorized(
          rawActorId,
          rawPolityId,
          `Contradictory identity: canonical character "${rawActorId}" belongs to "${canonicalPolity}", not "${rawPolityId}".`
        );
      }

      const effectivePolity = canonicalPolity || rawPolityId;
      if (effectivePolity === 'garamov_domain') {
        return {
          actorId: npc.id,
          actorPolityId: 'garamov_domain',
          authorityLevel: recommendOnly ? 'domain_adviser' : 'delegated_officer',
          recommendOnly,
          valid: true,
          reason: null
        };
      }
      if (!VALID_POLITY_IDS.has(effectivePolity)) {
        return makeUnauthorized(npc.id, effectivePolity || 'unknown', `Unrecognized polity "${effectivePolity}" for actor "${npc.id}".`);
      }
      return {
        actorId: npc.id,
        actorPolityId: effectivePolity,
        authorityLevel: 'foreign_polity',
        recommendOnly,
        valid: true,
        reason: null
      };
    }

    // Polity-only context (no actorId)
    if (!VALID_POLITY_IDS.has(rawPolityId)) {
      return makeUnauthorized('unknown', rawPolityId, `Unrecognized polity ID "${rawPolityId}".`);
    }
    if (rawPolityId === 'garamov_domain') {
      return {
        actorId: 'eldar_garamov',
        actorPolityId: 'garamov_domain',
        authorityLevel: recommendOnly ? 'domain_adviser' : 'player_sovereign',
        recommendOnly,
        valid: true,
        reason: null
      };
    }
    return {
      actorId: rawPolityId,
      actorPolityId: rawPolityId,
      authorityLevel: 'foreign_polity',
      recommendOnly,
      valid: true,
      reason: null
    };
  }

  if (typeof actorContext !== 'string') {
    return makeUnauthorized('unknown', 'unknown', 'Malformed actor context type.');
  }

  const rawId = actorContext.trim();
  const npc = ALL_KNOWN_NPCS.find(c => c.id === rawId);
  if (npc) {
    if (npc.id === 'eldar_garamov') {
      return {
        actorId: 'eldar_garamov',
        actorPolityId: 'garamov_domain',
        authorityLevel: 'player_sovereign',
        recommendOnly: false,
        valid: true,
        reason: null
      };
    }
    if (npc.polityId === 'garamov_domain') {
      return {
        actorId: npc.id,
        actorPolityId: 'garamov_domain',
        authorityLevel: 'delegated_officer',
        recommendOnly: false,
        valid: true,
        reason: null
      };
    }
    if (!VALID_POLITY_IDS.has(npc.polityId)) {
      return makeUnauthorized(npc.id, npc.polityId || 'unknown', `Unrecognized polity "${npc.polityId}" for actor "${npc.id}".`);
    }
    return {
      actorId: npc.id,
      actorPolityId: npc.polityId,
      authorityLevel: 'foreign_polity',
      recommendOnly: false,
      valid: true,
      reason: null
    };
  }

  if (VALID_POLITY_IDS.has(rawId)) {
    return {
      actorId: rawId,
      actorPolityId: rawId,
      authorityLevel: rawId === 'garamov_domain' ? 'player_sovereign' : 'foreign_polity',
      recommendOnly: false,
      valid: true,
      reason: null
    };
  }

  return makeUnauthorized(rawId, 'unknown', `Unrecognized actor or polity "${rawId}".`);
}

/**
 * Detect forged identity or authority escalation fields embedded inside an untrusted AI action payload.
 * AI payloads may only specify command + command parameters, never who is executing or with what authority.
 */
function detectForgedAuthorityFields(act, trustedAuth) {
  if (!act || typeof act !== 'object') return null;
  const containers = [act];
  if (act.params && typeof act.params === 'object' && !Array.isArray(act.params)) {
    containers.push(act.params);
  }
  const foundKeys = [];
  for (const obj of containers) {
    for (const key of FORGED_AUTHORITY_KEYS) {
      if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
        foundKeys.push(`${key}=${String(obj[key])}`);
      }
    }
  }
  if (foundKeys.length === 0) return null;
  return `Security violation: AI-proposed action attempted to supply untrusted identity/authority fields (${foundKeys.join(', ')}) outside trusted caller "${trustedAuth.actorId}".`;
}

function checkCommandPermission(sim, cmd, params, auth) {
  if (!auth || !auth.valid || auth.authorityLevel === 'unauthorized') {
    return {
      allowed: false,
      isRecommendation: false,
      canPlayerRatify: false,
      reason: auth?.reason || 'Unauthorized actor identity.'
    };
  }

  if (auth.recommendOnly) {
    return {
      allowed: false,
      isRecommendation: true,
      canPlayerRatify: auth.actorPolityId === 'garamov_domain',
      reason: `Actor "${auth.actorId}" may only recommend ${cmd}; sovereign ratification by Grand Duke Eldar is required.`
    };
  }

  if (auth.authorityLevel === 'player_sovereign') {
    return { allowed: true, isRecommendation: false, canPlayerRatify: true, reason: null };
  }

  const delegations = sim?.state?.economy?.delegations || {};

  if (auth.authorityLevel === 'delegated_officer') {
    if (cmd === 'ORDER_GRAIN_IMPORT' && (auth.actorId === 'aliya_jamiyeva' || auth.actorId === 'aliya_garamova')) {
      if (delegations.aliyaAutoGrain) {
        return { allowed: true, isRecommendation: false, canPlayerRatify: true, reason: null };
      }
      return {
        allowed: false,
        isRecommendation: true,
        canPlayerRatify: true,
        reason: 'Grand Duchess Aliya auto-grain delegation is paused; grain purchase recorded as a recommendation.'
      };
    }
    if (cmd === 'MUSTER_BANNER' && auth.actorId === 'cedric_ravenshield') {
      const tier = String(params.tier || '24h');
      if (delegations.cedricAutoPatrol && (tier === 'cadre' || tier === '24h')) {
        return { allowed: true, isRecommendation: false, canPlayerRatify: true, reason: null };
      }
      return {
        allowed: false,
        isRecommendation: true,
        canPlayerRatify: true,
        reason: 'Lord Marshal Cedric Ravenshield requires active patrol delegation (up to 24h tier) or Eldar\'s direct muster writ.'
      };
    }
    return {
      allowed: false,
      isRecommendation: true,
      canPlayerRatify: true,
      reason: `Domain adviser "${auth.actorId}" cannot unilaterally execute ${cmd} without Grand Duke Eldar's sovereign seal.`
    };
  }

  // Foreign polity / external NPC authority:
  // Can NEVER spend Eldar's treasury, muster the Black Banner, issue/revoke Domain permits, set Domain ordinances, or court Electors on Eldar's behalf.
  if (cmd === 'RESPOND_TO_PACT') {
    const pactId = String(params.pactId || '').trim();
    const pact = (sim?.state?.livingRealm?.diplomaticPacts || []).find(p => p.id === pactId);
    if (pact) {
      const targetParty = pact.targetPolityId || (Array.isArray(pact.parties) ? pact.parties[1] : null);
      if (targetParty && targetParty === auth.actorPolityId && auth.actorPolityId !== 'garamov_domain') {
        return { allowed: true, isRecommendation: false, canPlayerRatify: true, reason: null };
      }
    }
    return {
      allowed: false,
      isRecommendation: false,
      canPlayerRatify: false,
      reason: `External actor "${auth.actorId}" (${auth.actorPolityId}) cannot ratify or reject pacts on behalf of House Garamov.`
    };
  }

  return {
    allowed: false,
    isRecommendation: false,
    canPlayerRatify: false,
    reason: `Unauthorized actor "${auth.actorId}" (${auth.actorPolityId}): external polities and NPCs cannot execute ${cmd} on Garamov Domain state.`
  };
}

/**
 * Normalize & validate an AI action against the explicit 7-command schema and current world preconditions
 * without mutating simulation state.
 */
export function normalizeAndValidateProposal(sim, act, trustedAuth, idx = 0) {
  if (!act || typeof act !== 'object' || Array.isArray(act)) {
    return {
      ok: false,
      command: 'UNKNOWN',
      reason: 'Malformed action payload.',
      forgedAuthority: false
    };
  }

  const cmd = String(act.command || act.type || '').toUpperCase().trim();
  if (!ALLOWED_AI_COMMANDS.includes(cmd)) {
    return {
      ok: false,
      command: cmd || 'EMPTY',
      reason: 'Command not on deterministic whitelist.',
      forgedAuthority: false
    };
  }

  const forgeryReason = detectForgedAuthorityFields(act, trustedAuth);
  if (forgeryReason) {
    return {
      ok: false,
      command: cmd,
      reason: forgeryReason,
      forgedAuthority: true
    };
  }

  const rawParams = act.params && typeof act.params === 'object' && !Array.isArray(act.params) ? act.params : act;
  const s = sim?.state || {};
  const eco = s.economy || {};
  const pol = s.politics || {};
  const bb = s.logistics?.blackBanner || {};

  // Canonical Hard-Lock: Widow's Notch is permanently condemned by the Black Warrant
  const crossingRaw = String(rawParams.crossing || rawParams.crossingId || rawParams.nodeId || '').trim().toLowerCase();
  if (crossingRaw === 'widows_notch' || resolveLocationId(crossingRaw) === 'widows_notch') {
    return {
      ok: false,
      command: cmd,
      reason: "Canon violation: Widow's Notch is permanently condemned and cannot be unlocked.",
      forgedAuthority: false
    };
  }

  const day = (s.meta?.totalDaysElapsed || 0) + 1;
  const proposalId = `prop_d${day}_${trustedAuth.actorId}_${cmd}_${idx}`;

  if (cmd === 'ISSUE_DIPLOMATIC_PERMIT') {
    const targetPol = String(rawParams.party || rawParams.polityId || '').trim();
    const crossing = crossingRaw ? resolveLocationId(crossingRaw) : 'frostgate';
    if (!targetPol || !VALID_POLITY_IDS.has(targetPol) || targetPol === 'garamov_domain') {
      return { ok: false, command: cmd, reason: 'Invalid or missing target polity ID.', forgedAuthority: false };
    }
    const targetObj = POLITIES.find(p => p.id === targetPol);
    const alreadyActive = Array.isArray(pol.domainPermits) && pol.domainPermits.includes(targetPol);
    return {
      ok: !alreadyActive,
      duplicate: alreadyActive,
      proposalId,
      command: cmd,
      params: { polityId: targetPol, crossing },
      engineCommand: { type: 'ISSUE_DIPLOMATIC_PERMIT', polityId: targetPol, crossing },
      title: `Issue Frostgate Entry Permit — ${targetObj?.name || targetPol}`,
      targetLabel: targetObj?.name || targetPol,
      costSM: 0,
      effectsSummary: `Grants lawful Closed-Frontier entry warrant for ${targetObj?.name || targetPol} via ${crossing}.`,
      restrictions: 'Strict Compact compliance; Widow\'s Notch remains permanently condemned.',
      reason: alreadyActive ? `Entry Warrant is already active for ${targetObj?.name || targetPol}.` : null,
      forgedAuthority: false
    };
  }

  if (cmd === 'REVOKE_DIPLOMATIC_PERMIT') {
    const targetPol = String(rawParams.party || rawParams.polityId || '').trim();
    if (!targetPol || !VALID_POLITY_IDS.has(targetPol) || targetPol === 'garamov_domain') {
      return { ok: false, command: cmd, reason: 'Invalid or missing target polity ID.', forgedAuthority: false };
    }
    const targetObj = POLITIES.find(p => p.id === targetPol);
    const hasPermit = Array.isArray(pol.domainPermits) && pol.domainPermits.includes(targetPol);
    return {
      ok: hasPermit,
      duplicate: !hasPermit,
      proposalId,
      command: cmd,
      params: { polityId: targetPol },
      engineCommand: { type: 'REVOKE_DIPLOMATIC_PERMIT', polityId: targetPol },
      title: `Revoke Entry Permit — ${targetObj?.name || targetPol}`,
      targetLabel: targetObj?.name || targetPol,
      costSM: 0,
      effectsSummary: `Seals Frostgate Pass against ${targetObj?.name || targetPol} under the Garamov Compact.`,
      restrictions: 'Requires an active entry warrant to revoke.',
      reason: hasPermit ? null : `No active entry permit exists for ${targetObj?.name || targetPol}.`,
      forgedAuthority: false
    };
  }

  if (cmd === 'MUSTER_BANNER') {
    const tier = String(rawParams.tier || '24h').trim();
    if (!VALID_MUSTER_TIERS.has(tier)) {
      return { ok: false, command: cmd, reason: `Invalid Black Banner muster tier: ${tier}`, forgedAuthority: false };
    }
    const alreadyStage = bb.musterStage === tier && !(bb.musterHoursRemaining > 0);
    const stageLabels = { cadre: '200 Central Cadre', '24h': '420 Ready (24h)', '72h': '650 Ready (72h)', '7d': '800 Field Full (7d)' };
    return {
      ok: !alreadyStage,
      duplicate: alreadyStage,
      proposalId,
      command: cmd,
      params: { tier },
      engineCommand: { type: 'MUSTER_BLACK_BANNER', tier },
      title: `Black Banner Muster — ${stageLabels[tier] || tier}`,
      targetLabel: `Black Banner (${stageLabels[tier] || tier})`,
      costSM: 0,
      effectsSummary: `Transitions Black Banner readiness posture to ${stageLabels[tier] || tier} within the 1,000 sworn cap.`,
      restrictions: 'Cannot exceed 1,000 sworn cap; full mobilization raises field grain consumption.',
      reason: alreadyStage ? `Black Banner is already stationed at ${tier} readiness.` : null,
      forgedAuthority: false
    };
  }

  if (cmd === 'ORDER_GRAIN_IMPORT') {
    const rawTonnes = Number(rawParams.tonnes);
    if (rawParams.tonnes !== undefined && (!Number.isFinite(rawTonnes) || rawTonnes <= 0)) {
      return { ok: false, command: cmd, reason: 'ORDER_GRAIN_IMPORT requires a positive numeric tonnes value.', forgedAuthority: false };
    }
    const tonnes = Math.max(50, Math.min(600, Math.round(Number.isFinite(rawTonnes) ? rawTonnes : 200)));
    const pricePerT = Number(eco.marketHistory?.goldmereGrainPrice || eco.prices?.grain || 18);
    const costSM = Math.round(tonnes * pricePerT);
    const canAfford = (eco.treasurySM || 0) >= costSM;
    return {
      ok: canAfford,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { tonnes },
      engineCommand: { type: 'IMPORT_GRAIN', tonnes },
      title: `Import ${tonnes}t Winter Grain`,
      targetLabel: `${tonnes} tonnes via Frostgate Exchange`,
      costSM,
      effectsSummary: `Orders ${tonnes}t of Goldmere grain (${pricePerT} SM/t; ${costSM.toLocaleString()} SM) into transit queue.`,
      restrictions: `Treasury available: ${Math.round(eco.treasurySM || 0).toLocaleString()} SM. Delivery speed depends on corridor flow.`,
      reason: canAfford ? null : `Insufficient treasury (${Math.round(eco.treasurySM || 0).toLocaleString()} SM available; ${costSM.toLocaleString()} SM required).`,
      forgedAuthority: false
    };
  }

  if (cmd === 'COURT_ELECTOR') {
    const electorId = String(rawParams.electorId || '').trim();
    const elector = (pol.electors || []).find(e => e.id === electorId);
    if (!elector) {
      return { ok: false, command: cmd, reason: `Unknown Elector ID: ${electorId || 'none'}`, forgedAuthority: false };
    }
    const rawBudget = rawParams.budgetSM !== undefined ? Number(rawParams.budgetSM) : 600;
    if (!Number.isFinite(rawBudget) || rawBudget <= 0) {
      return { ok: false, command: cmd, reason: 'COURT_ELECTOR requires a positive numeric budgetSM.', forgedAuthority: false };
    }
    const budgetSM = Math.max(200, Math.min(5000, Math.round(rawBudget)));
    const canAfford = (eco.treasurySM || 0) >= budgetSM;
    return {
      ok: canAfford,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { electorId, budgetSM },
      engineCommand: { type: 'COURT_ELECTOR', electorId, budgetSM },
      title: `Dispatch Electoral Embassy — ${elector.name}`,
      targetLabel: elector.name,
      costSM: budgetSM,
      effectsSummary: `Dispatches formal embassy to ${elector.name} (+10 or more Electoral Support; formal endorsement requires >=70 support & >=65 legitimacy).`,
      restrictions: `Requires ${budgetSM.toLocaleString()} SM treasury. High Throne requires 4 of 7 Electors.`,
      reason: canAfford ? null : `Insufficient treasury (${Math.round(eco.treasurySM || 0).toLocaleString()} SM available; ${budgetSM.toLocaleString()} SM required).`,
      forgedAuthority: false
    };
  }

  if (cmd === 'SET_ORDINANCE') {
    const policy = String(rawParams.policy || rawParams.ordinance || '').trim();
    if (policy) {
      if (!VALID_ORDINANCE_POLICIES.has(policy)) {
        return { ok: false, command: cmd, reason: `Invalid municipal ordinance policy: "${policy}".`, forgedAuthority: false };
      }
      const alreadySet = s.politics?.municipalOrdinance === policy || s.economy?.municipalOrdinance === policy;
      return {
        ok: !alreadySet,
        duplicate: alreadySet,
        proposalId,
        command: cmd,
        params: { policy },
        engineCommand: { type: 'SET_ORDINANCE', policy },
        title: `Decree Municipal Ordinance — ${policy.replace(/_/g, ' ')}`,
        targetLabel: policy.replace(/_/g, ' '),
        costSM: 0,
        effectsSummary: `Enacts Garamov Domain municipal ordinance "${policy.replace(/_/g, ' ')}".`,
        restrictions: 'Applies strictly within Garamov Domain jurisdiction.',
        reason: alreadySet ? `Municipal ordinance is already set to ${policy}.` : null,
        forgedAuthority: false
      };
    }
    const rawRate = rawParams.taxRatePct ?? rawParams.rate;
    const taxRate = Number(rawRate);
    if (rawRate !== undefined && Number.isFinite(taxRate)) {
      const bounded = Math.max(6, Math.min(16, Math.round(taxRate)));
      const alreadySet = eco.taxRatePct === bounded;
      return {
        ok: !alreadySet,
        duplicate: alreadySet,
        proposalId,
        command: cmd,
        params: { taxRatePct: bounded },
        engineCommand: { type: 'SET_TAX_RATE', rate: bounded },
        title: `Set Domain Tax Assessment — ${bounded}%`,
        targetLabel: `${bounded}% Hearth & Land Assessment`,
        costSM: 0,
        effectsSummary: `Adjusts Garamov Domain tax assessment from ${eco.taxRatePct ?? 10}% to ${bounded}% (valid range 6%–16%).`,
        restrictions: 'Bounded strictly to 6%–16% Compact law range.',
        reason: alreadySet ? `Domain tax rate is already ${bounded}%.` : null,
        forgedAuthority: false
      };
    }
    return {
      ok: false,
      command: cmd,
      reason: 'SET_ORDINANCE requires a valid municipal policy or numeric taxRatePct/rate parameter.',
      forgedAuthority: false
    };
  }

  if (cmd === 'RESPOND_TO_PACT') {
    const pactId = String(rawParams.pactId || '').trim();
    const decision = String(rawParams.decision || '').toLowerCase().trim();
    if (!pactId || !VALID_PACT_DECISIONS.has(decision)) {
      return { ok: false, command: cmd, reason: 'RESPOND_TO_PACT requires pactId and decision ("accept" or "reject").', forgedAuthority: false };
    }
    const pact = (s.livingRealm?.diplomaticPacts || []).find(p => p.id === pactId);
    const awaiting = Boolean(pact && pact.status === 'pending_response');
    return {
      ok: awaiting,
      duplicate: Boolean(pact && pact.status !== 'pending_response'),
      proposalId,
      command: cmd,
      params: { pactId, decision },
      engineCommand: { type: 'RESPOND_TO_PACT', pactId, decision },
      title: `${decision === 'accept' ? 'Ratify' : 'Decline'} Diplomatic Pact — ${pact?.label || pactId}`,
      targetLabel: pact?.label || pactId,
      costSM: 0,
      effectsSummary: `${decision === 'accept' ? 'Ratifies' : 'Declines'} pending diplomatic pact "${pact?.label || pactId}".`,
      restrictions: 'Only pacts awaiting response can be ratified or declined.',
      reason: awaiting ? null : `Pact "${pactId}" is not awaiting response.`,
      forgedAuthority: false
    };
  }

  return { ok: false, command: cmd, reason: 'Unhandled whitelisted command.', forgedAuthority: false };
}

function enqueueAndVerifyAuthoritativeCommand(sim, engineCmd) {
  const queued = sim.enqueueCommand(engineCmd);
  if (sim.commandQueue.length > 0) {
    sim.flushCommandQueue();
  }
  const execRes = sim.getCommandResult(queued?.commandId) || sim.getLastCommandResult();
  return execRes || {
    commandId: queued?.commandId || null,
    type: engineCmd.type,
    ok: false,
    status: 'rejected',
    duplicate: false,
    message: 'Engine did not confirm command execution.',
    reason: 'Engine did not confirm command execution.'
  };
}

/**
 * Evaluate and normalize AI-proposed actions WITHOUT mutating game state.
 * Used by RoleplayEngine & the Parley UI to present clear recommendations, pending confirmations,
 * and rejected proposals so consequential actions require explicit player confirmation.
 */
export function evaluateProposedAIActions(sim, proposedActions = [], trustedActorContext = null, options = {}) {
  const proposals = [];
  const pendingConfirmation = [];
  const recommendations = [];
  const rejected = [];

  if (!sim || !Array.isArray(proposedActions) || proposedActions.length === 0) {
    return { proposals, pendingConfirmation, recommendations, rejected };
  }

  const trustedAuth = resolveActorAuthority(sim, trustedActorContext);
  const requirePlayerConfirmation = options.requirePlayerConfirmation !== false;

  proposedActions.slice(0, 6).forEach((act, idx) => {
    const norm = normalizeAndValidateProposal(sim, act, trustedAuth, idx);

    if (norm.forgedAuthority) {
      const rej = {
        proposalId: `rej_${idx}_${norm.command || 'FORGED'}`,
        command: norm.command || 'UNKNOWN',
        title: `Blocked Proposal (${norm.command || 'UNKNOWN'})`,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        status: 'rejected',
        authorized: false,
        canPlayerConfirm: false,
        isRecommendation: false,
        forgedAuthority: true,
        reason: norm.reason
      };
      proposals.push(rej);
      rejected.push(rej);
      return;
    }

    if (!norm.engineCommand) {
      const rej = {
        proposalId: `rej_${idx}_${norm.command || 'INVALID'}`,
        command: norm.command || 'UNKNOWN',
        title: `Invalid Proposal (${norm.command || 'UNKNOWN'})`,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        status: 'rejected',
        authorized: false,
        canPlayerConfirm: false,
        isRecommendation: false,
        forgedAuthority: false,
        reason: norm.reason
      };
      proposals.push(rej);
      rejected.push(rej);
      return;
    }

    const perm = checkCommandPermission(sim, norm.command, norm.params, trustedAuth);

    // Precondition failed (e.g., insufficient treasury, already active permit)
    if (!norm.ok) {
      const rej = {
        ...norm,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        status: 'rejected',
        authorized: perm.allowed,
        canPlayerConfirm: false,
        isRecommendation: perm.isRecommendation,
        reason: norm.reason || perm.reason
      };
      proposals.push(rej);
      rejected.push(rej);
      return;
    }

    // Unauthorized foreign or unrecognized actor
    if (!perm.allowed && !perm.isRecommendation) {
      const rej = {
        ...norm,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        status: 'rejected',
        authorized: false,
        canPlayerConfirm: false,
        isRecommendation: false,
        reason: perm.reason
      };
      proposals.push(rej);
      rejected.push(rej);
      return;
    }

    // Adviser / officer recommendation awaiting Eldar's sovereign ratification
    if (!perm.allowed && perm.isRecommendation) {
      const rec = {
        ...norm,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        status: 'recommendation',
        authorized: false,
        canPlayerConfirm: Boolean(perm.canPlayerRatify),
        isRecommendation: true,
        reason: perm.reason
      };
      proposals.push(rec);
      recommendations.push(rec);
      return;
    }

    // Authorized proposal waiting for explicit player confirmation
    const pending = {
      ...norm,
      actorId: trustedAuth.actorId,
      actorPolityId: trustedAuth.actorPolityId,
      status: requirePlayerConfirmation ? 'pending_confirmation' : 'ready',
      authorized: true,
      canPlayerConfirm: true,
      isRecommendation: false,
      reason: null
    };
    proposals.push(pending);
    pendingConfirmation.push(pending);
  });

  return { proposals, pendingConfirmation, recommendations, rejected };
}

/**
 * Execute a previously evaluated proposal ONLY after explicit player sovereign confirmation.
 * Re-validates authority, schema, and live preconditions, then executes exclusively via EngineCore.
 */
export function confirmProposedAIAction(sim, proposal, confirmContext = null) {
  if (!sim || !proposal || typeof proposal !== 'object') {
    return { ok: false, status: 'rejected', reason: 'Missing proposal to confirm.' };
  }
  if (proposal.forgedAuthority) {
    return { ok: false, status: 'rejected', reason: 'Cannot confirm a proposal flagged for forged authority.' };
  }
  if (proposal.status === 'executed') {
    return { ok: false, status: 'rejected', duplicate: true, reason: 'Proposal has already been executed.' };
  }
  if (!proposal.canPlayerConfirm || proposal.status === 'rejected') {
    return { ok: false, status: 'rejected', reason: proposal.reason || 'Proposal is not eligible for player confirmation.' };
  }

  const confirmAuth = resolveActorAuthority(sim, confirmContext);
  if (!confirmAuth.valid || confirmAuth.authorityLevel !== 'player_sovereign') {
    return {
      ok: false,
      status: 'rejected',
      reason: confirmAuth.reason || 'Explicit Grand Duke Eldar sovereign confirmation is required.'
    };
  }

  // Re-validate live preconditions immediately prior to execution (state may have changed since proposal)
  const recheck = normalizeAndValidateProposal(
    sim,
    { command: proposal.command, params: proposal.params || {} },
    confirmAuth,
    0
  );
  if (!recheck.ok || !recheck.engineCommand) {
    proposal.status = 'rejected';
    proposal.canPlayerConfirm = false;
    proposal.reason = recheck.reason || 'Preconditions are no longer satisfied.';
    return {
      ok: false,
      status: 'rejected',
      duplicate: Boolean(recheck.duplicate),
      reason: proposal.reason
    };
  }

  const execRes = enqueueAndVerifyAuthoritativeCommand(sim, recheck.engineCommand);
  if (execRes.ok) {
    proposal.status = 'executed';
    proposal.canPlayerConfirm = false;
    proposal.commandId = execRes.commandId;
    proposal.executionMessage = execRes.message;
    return {
      ok: true,
      status: 'executed',
      commandId: execRes.commandId,
      message: execRes.message,
      proposal
    };
  }

  proposal.status = 'rejected';
  proposal.canPlayerConfirm = false;
  proposal.reason = execRes.reason || execRes.message || 'EngineCore rejected command execution.';
  return {
    ok: false,
    status: 'rejected',
    duplicate: Boolean(execRes.duplicate),
    commandId: execRes.commandId,
    reason: proposal.reason,
    proposal
  };
}

/**
 * Validate and execute a batch of proposed actions through EngineCore's authoritative command queue.
 * Strictly enforces the caller's immutable trustedActorContext (never allowing an AI payload to
 * override actorId, polityId, or permission level), never mutates sim.state directly, and only
 * classifies a command as accepted after EngineCore confirms it.
 */
export function validateAndExecuteAIActions(sim, proposedActions = [], trustedActorContext = 'garamov_domain') {
  const accepted = [];
  const rejected = [];
  const recommendations = [];

  if (!sim || !Array.isArray(proposedActions)) {
    return { accepted, applied: accepted, rejected, recommendations };
  }

  const trustedAuth = resolveActorAuthority(sim, trustedActorContext);

  for (let i = 0; i < proposedActions.length; i++) {
    const act = proposedActions[i];
    const norm = normalizeAndValidateProposal(sim, act, trustedAuth, i);

    if (norm.forgedAuthority) {
      rejected.push({
        command: norm.command || 'UNKNOWN',
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        authorized: false,
        forgedAuthority: true,
        isRecommendation: false,
        reason: norm.reason
      });
      continue;
    }

    if (!norm.engineCommand) {
      rejected.push({
        command: norm.command || 'UNKNOWN',
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        authorized: false,
        forgedAuthority: false,
        isRecommendation: false,
        reason: norm.reason
      });
      continue;
    }

    // Strict Actor Authorization Check across all 7 whitelisted commands using ONLY trustedAuth
    const perm = checkCommandPermission(sim, norm.command, norm.params, trustedAuth);
    if (!perm.allowed) {
      const entry = {
        command: norm.command,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        authorized: false,
        forgedAuthority: false,
        isRecommendation: perm.isRecommendation,
        canPlayerConfirm: Boolean(perm.canPlayerRatify && norm.ok),
        reason: perm.reason
      };
      if (perm.isRecommendation) {
        recommendations.push({ ...entry, params: norm.params, title: norm.title, costSM: norm.costSM });
      }
      rejected.push(entry);
      continue;
    }

    if (!norm.ok) {
      rejected.push({
        command: norm.command,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        authorized: true,
        duplicate: Boolean(norm.duplicate),
        reason: norm.reason
      });
      continue;
    }

    const execRes = enqueueAndVerifyAuthoritativeCommand(sim, norm.engineCommand);
    if (execRes.ok) {
      accepted.push({
        command: norm.command,
        commandId: execRes.commandId,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        summary: execRes.message || norm.title
      });
    } else {
      rejected.push({
        command: norm.command,
        commandId: execRes.commandId,
        actorId: trustedAuth.actorId,
        actorPolityId: trustedAuth.actorPolityId,
        duplicate: Boolean(execRes.duplicate),
        reason: execRes.reason || execRes.message || `EngineCore rejected ${norm.command}.`
      });
    }
  }

  return { accepted, applied: accepted, rejected, recommendations };
}

export const validateAndApplyProposedActions = validateAndExecuteAIActions;
