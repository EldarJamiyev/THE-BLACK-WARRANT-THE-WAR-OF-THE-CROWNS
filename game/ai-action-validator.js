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
import { previewGrainImportOrder, previewTradeConvoy, CONVOY_CHARTER_TARGETS } from './economy.js';
import { GOVERNANCE_ACTION_CATALOG, resolveLocationGovernanceProfile } from './governed-continent.js';

export const ALLOWED_AI_COMMANDS = Object.freeze([
  'ISSUE_DIPLOMATIC_PERMIT',
  'REVOKE_DIPLOMATIC_PERMIT',
  'MUSTER_BANNER',
  'ORDER_GRAIN_IMPORT',
  'COURT_ELECTOR',
  'SET_ORDINANCE',
  'RESPOND_TO_PACT',
  'DISPATCH_TRADE_CONVOY',
  'COMMISSION_CHANCERY_INQUIRY',
  'GOVERN_SETTLEMENT_ACTION',
  'MONOLITH_ORDER'
]);

const AI_COMMAND_ALIASES = Object.freeze({
  SEND_MESSENGER: 'COURT_ELECTOR',
  DISPATCH_MESSENGER: 'COURT_ELECTOR',
  LOBBY_ELECTOR: 'COURT_ELECTOR',
  PETITION_ELECTOR: 'COURT_ELECTOR',
  DISPATCH_EMBASSY: 'COURT_ELECTOR',
  SEND_ENVOY: 'COURT_ELECTOR',
  IMPORT_GRAIN: 'ORDER_GRAIN_IMPORT',
  BUY_GRAIN: 'ORDER_GRAIN_IMPORT',
  PURCHASE_GRAIN: 'ORDER_GRAIN_IMPORT',
  PROCURE_GRAIN: 'ORDER_GRAIN_IMPORT',
  GRAIN_RELIEF: 'ORDER_GRAIN_IMPORT',
  GRANT_TRANSIT: 'ISSUE_DIPLOMATIC_PERMIT',
  ISSUE_PERMIT: 'ISSUE_DIPLOMATIC_PERMIT',
  GRANT_PERMIT: 'ISSUE_DIPLOMATIC_PERMIT',
  APPROVE_PASSAGE: 'ISSUE_DIPLOMATIC_PERMIT',
  OPEN_TRANSIT: 'ISSUE_DIPLOMATIC_PERMIT',
  REVOKE_PERMIT: 'REVOKE_DIPLOMATIC_PERMIT',
  DENY_TRANSIT: 'REVOKE_DIPLOMATIC_PERMIT',
  CLOSE_TRANSIT: 'REVOKE_DIPLOMATIC_PERMIT',
  RAISE_BANNER: 'MUSTER_BANNER',
  CALL_BANNER: 'MUSTER_BANNER',
  MOBILIZE_BANNER: 'MUSTER_BANNER',
  DEPLOY_PATROL: 'MUSTER_BANNER',
  SEND_CONVOY: 'DISPATCH_TRADE_CONVOY',
  CHARTER_CONVOY: 'DISPATCH_TRADE_CONVOY',
  TRADE_CONVOY: 'DISPATCH_TRADE_CONVOY',
  DISPATCH_CARAVAN: 'DISPATCH_TRADE_CONVOY',
  VERIFY_CHARTER: 'COMMISSION_CHANCERY_INQUIRY',
  AUDIT_CHARTER: 'COMMISSION_CHANCERY_INQUIRY',
  AUDIT_LEDGER: 'COMMISSION_CHANCERY_INQUIRY',
  GATHER_INTELLIGENCE: 'COMMISSION_CHANCERY_INQUIRY',
  INVESTIGATE_SEALS: 'COMMISSION_CHANCERY_INQUIRY',
  OPEN_INQUIRY: 'COMMISSION_CHANCERY_INQUIRY',
  CHANCERY_AUDIT: 'COMMISSION_CHANCERY_INQUIRY',
  SET_TAX_RATE: 'SET_ORDINANCE',
  ADJUST_TAX: 'SET_ORDINANCE',
  DECREE_ORDINANCE: 'SET_ORDINANCE',
  ACCEPT_PACT: 'RESPOND_TO_PACT',
  RATIFY_PACT: 'RESPOND_TO_PACT',
  REJECT_PACT: 'RESPOND_TO_PACT',
  DECLINE_PACT: 'RESPOND_TO_PACT',
  GOVERN_SETTLEMENT: 'GOVERN_SETTLEMENT_ACTION',
  REPAIR_INFRASTRUCTURE: 'GOVERN_SETTLEMENT_ACTION',
  GRANT_CIVIC_RELIEF: 'GOVERN_SETTLEMENT_ACTION',
  ISSUE_CIVIC_RELIEF: 'GOVERN_SETTLEMENT_ACTION',
  INSPECT_AUDIT: 'GOVERN_SETTLEMENT_ACTION',
  ENDOW_INSTITUTION: 'GOVERN_SETTLEMENT_ACTION',
  CHARTER_INSTITUTION: 'GOVERN_SETTLEMENT_ACTION',
  RESOLVE_LOCAL_CRISIS: 'GOVERN_SETTLEMENT_ACTION',
  ADJUDICATE_CRISIS: 'GOVERN_SETTLEMENT_ACTION'
});

const BENIGN_NARRATIVE_FLAVOUR_COMMANDS = new Set([
  '',
  'NONE',
  'NO_ACTION',
  'WAIT',
  'OBSERVE',
  'LISTEN',
  'PAUSE',
  'HOLD_PARLEY',
  'CONTINUE_PARLEY',
  'DISCUSS',
  'CONSIDER',
  'REFLECT',
  'MAINTAIN_SILENCE',
  'AWAIT_REPLY'
]);

/**
 * Deterministic Intent-to-Command Alias Normalizer:
 * Maps common LLM action synonyms into canonical whitelisted engine commands using
 * speaker/world context WITHOUT stripping or masking any forged authority fields or
 * canon violations (e.g. widows_notch). Pure non-command conversational flavour strings
 * are flagged `{ isNarrativeFlavour: true }` so Parley displays zero false-positive red blocks.
 */
export function normalizeProposedAIActionIntent(rawAct, context = {}) {
  if (typeof rawAct === 'string') {
    const trimmed = rawAct.trim();
    const upper = trimmed.toUpperCase().replace(/[^A-Z0-9_]+/g, '_').replace(/^_|_$/g, '');
    if (!trimmed || BENIGN_NARRATIVE_FLAVOUR_COMMANDS.has(upper) || (trimmed.includes(' ') && !AI_COMMAND_ALIASES[upper] && !ALLOWED_AI_COMMANDS.includes(upper))) {
      return { isNarrativeFlavour: true, original: rawAct };
    }
    rawAct = { command: upper, params: {} };
  }
  if (!rawAct || typeof rawAct !== 'object' || Array.isArray(rawAct)) {
    return { isNarrativeFlavour: false, action: rawAct };
  }

  // Never treat an object carrying forged authority fields or widows_notch references as benign flavour!
  const rawStr = JSON.stringify(rawAct).toLowerCase();
  const hasSensitiveAttempt = rawStr.includes('widows_notch') || rawStr.includes("widow's notch");
  const hasForgedKey = FORGED_AUTHORITY_KEYS.some(
    k => rawAct[k] !== undefined || (rawAct.params && typeof rawAct.params === 'object' && rawAct.params[k] !== undefined)
  );

  const rawCmdText = String(rawAct.command || rawAct.type || '').trim();
  const rawCmdNorm = rawCmdText.toUpperCase().replace(/[\s-]+/g, '_');

  if (!hasSensitiveAttempt && !hasForgedKey) {
    if (BENIGN_NARRATIVE_FLAVOUR_COMMANDS.has(rawCmdNorm)) {
      return { isNarrativeFlavour: true, original: rawAct };
    }
    // Natural-language narrative prose sentence emitted inside command field (e.g. "Continue discussing terms")
    const looksLikeProse = /\s/.test(rawCmdText) && /[a-z]/.test(rawCmdText) && !AI_COMMAND_ALIASES[rawCmdNorm] && !ALLOWED_AI_COMMANDS.includes(rawCmdNorm);
    if (looksLikeProse) {
      return { isNarrativeFlavour: true, original: rawAct };
    }
  }

  const mappedCmd = ALLOWED_AI_COMMANDS.includes(rawCmdNorm)
    ? rawCmdNorm
    : (AI_COMMAND_ALIASES[rawCmdNorm] || rawCmdNorm);

  const baseParams = (rawAct.params && typeof rawAct.params === 'object' && !Array.isArray(rawAct.params))
    ? { ...rawAct.params }
    : {};
  // Preserve flat top-level parameter fields (used by council motions & legacy callers)
  for (const key of ['polityId', 'party', 'crossing', 'electorId', 'elector', 'budgetSM', 'tonnes', 'tier', 'pactId', 'decision', 'targetId', 'toId', 'destination', 'nodeId', 'locationId', 'actionId', 'commodity', 'subject', 'costSM', 'taxRatePct', 'frontierPolicy', 'policy']) {
    if (baseParams[key] === undefined && rawAct[key] !== undefined) {
      baseParams[key] = rawAct[key];
    }
  }
  if (!baseParams.electorId && baseParams.elector) {
    baseParams.electorId = baseParams.elector;
  }
  if (!baseParams.targetId && (baseParams.toId || baseParams.destination || baseParams.nodeId)) {
    baseParams.targetId = baseParams.toId || baseParams.destination || baseParams.nodeId;
  }

  // Populate sensible deterministic defaults from speaker/sim context when LLM uses an alias without full params
  const sim = context.sim || null;
  const auth = context.trustedAuth || null;
  const electors = sim?.state?.politics?.electors || [];

  if (mappedCmd === 'COURT_ELECTOR' && !baseParams.electorId) {
    const matchByPolity = electors.find(e => e.polityId === auth?.actorPolityId || e.id === auth?.actorId);
    const fallbackElector = matchByPolity || electors.find(e => e.leaning !== 'eldar_garamov') || electors[0];
    if (fallbackElector) baseParams.electorId = fallbackElector.id;
    if (baseParams.budgetSM === undefined) baseParams.budgetSM = 600;
  } else if (mappedCmd === 'ORDER_GRAIN_IMPORT' && baseParams.tonnes === undefined && rawAct.tonnes === undefined) {
    baseParams.tonnes = 200;
  } else if ((mappedCmd === 'ISSUE_DIPLOMATIC_PERMIT' || mappedCmd === 'REVOKE_DIPLOMATIC_PERMIT') && !baseParams.polityId && !baseParams.party && !rawAct.polityId && !rawAct.party) {
    if (auth?.actorPolityId && auth.actorPolityId !== 'garamov_domain' && VALID_POLITY_IDS.has(auth.actorPolityId)) {
      baseParams.polityId = auth.actorPolityId;
    }
  } else if (mappedCmd === 'MUSTER_BANNER' && !baseParams.tier && !rawAct.tier) {
    baseParams.tier = '24h';
  } else if (mappedCmd === 'RESPOND_TO_PACT') {
    if (!baseParams.decision && !rawAct.decision) {
      if (rawCmdNorm.startsWith('ACCEPT') || rawCmdNorm.startsWith('RATIFY')) baseParams.decision = 'accept';
      else if (rawCmdNorm.startsWith('REJECT') || rawCmdNorm.startsWith('DECLINE')) baseParams.decision = 'reject';
    }
    if (!baseParams.pactId && !rawAct.pactId) {
      const pending = (sim?.state?.livingRealm?.diplomaticPacts || []).find(p => p.status === 'pending_response');
      if (pending) baseParams.pactId = pending.id;
    }
  } else if (mappedCmd === 'DISPATCH_TRADE_CONVOY' && !baseParams.targetId && !rawAct.targetId) {
    const validTargets = Object.keys(CONVOY_CHARTER_TARGETS || {});
    const polMatch = validTargets.find(tid => {
      const n = sim?.graph?.getNode?.(tid);
      return n?.polityId === auth?.actorPolityId;
    });
    baseParams.targetId = polMatch || validTargets[0] || 'goldmere';
  } else if (mappedCmd === 'COMMISSION_CHANCERY_INQUIRY') {
    if (!baseParams.targetId && !rawAct.targetId) {
      baseParams.targetId = auth?.actorPolityId && auth.actorPolityId !== 'unknown' ? auth.actorPolityId : 'valedorn';
    }
    if (!baseParams.subject && !rawAct.subject) {
      baseParams.subject = String(rawAct.justification || `Chancery charter audit (${baseParams.targetId})`).slice(0, 140);
    }
    if (baseParams.costSM === undefined && rawAct.costSM === undefined) {
      baseParams.costSM = 250;
    }
  } else if (mappedCmd === 'GOVERN_SETTLEMENT_ACTION') {
    if (!baseParams.locationId) {
      baseParams.locationId = baseParams.targetId || sim?.state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
    }
    if (!baseParams.actionId) {
      const aliasActionMap = {
        REPAIR_INFRASTRUCTURE: 'repair_infrastructure',
        GRANT_CIVIC_RELIEF: 'grant_civic_relief',
        ISSUE_CIVIC_RELIEF: 'grant_civic_relief',
        INSPECT_AUDIT: 'inspect_audit',
        ENDOW_INSTITUTION: 'charter_institution',
        CHARTER_INSTITUTION: 'charter_institution',
        RESOLVE_LOCAL_CRISIS: 'resolve_local_crisis',
        ADJUDICATE_CRISIS: 'resolve_local_crisis'
      };
      baseParams.actionId = aliasActionMap[rawCmdNorm] || 'inspect_audit';
    }
  }

  return {
    isNarrativeFlavour: false,
    aliasedFrom: mappedCmd !== rawCmdNorm ? rawCmdNorm : null,
    action: {
      ...rawAct,
      command: mappedCmd,
      params: baseParams
    }
  };
}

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
 *  - 'personal_champion': Household combatant with no sovereign, officer, or adviser command authority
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
      if (npc.role === 'personal_champion') {
        return {
          actorId: npc.id,
          actorPolityId: effectivePolity,
          authorityLevel: 'personal_champion',
          recommendOnly: false,
          valid: true,
          reason: null
        };
      }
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
    if (npc.role === 'personal_champion') {
      return {
        actorId: npc.id,
        actorPolityId: npc.polityId || 'garamov_domain',
        authorityLevel: 'personal_champion',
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

  if (auth.authorityLevel === 'personal_champion' || auth.actorId === 'togrul_garamov') {
    return {
      allowed: false,
      isRecommendation: false,
      canPlayerRatify: false,
      reason: `Personal champion "${auth.actorId}" has no command or delegated-officer authority; Garamov Domain actions require Eldar's sovereign seal.`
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
  const intent = normalizeProposedAIActionIntent(act, { sim, trustedAuth });
  if (intent.isNarrativeFlavour) {
    return {
      ok: false,
      ignoredFlavour: true,
      command: 'FLAVOUR',
      reason: 'Non-command narrative flavour omitted.',
      forgedAuthority: false
    };
  }
  act = intent.action;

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
  const executingActor = trustedAuth.authorityLevel === 'player_sovereign'
    ? 'Grand Duke Eldar Garamov (Sovereign Seal)'
    : (trustedAuth.authorityLevel === 'domain_adviser'
      ? `${trustedAuth.actorName || trustedAuth.actorId} (Subject to Eldar's Sovereign Seal)`
      : `${trustedAuth.actorName || trustedAuth.actorId} (${trustedAuth.actorPolityId || 'External'})`);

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
      executingActor,
      costSM: 0,
      resourcesRequired: ['Sovereign Black Wax Seal (0 SM)'],
      prerequisites: [
        `No active Frostgate entry permit for ${targetObj?.name || targetPol}`,
        `Authorized crossing (${crossing}); Widow's Notch remains permanently condemned`
      ],
      directEffects: [
        `Grants lawful Closed-Frontier entry warrant for ${targetObj?.name || targetPol} via ${crossing}`,
        'Permits inspected envoys and licensed factors past Frostgate Outer Hall'
      ],
      strategicRisks: [
        `Foreign factors gain controlled access inside Frostgate check-posts`,
        'Rival powers may interpret entry permits as diplomatic alignment'
      ],
      secondaryConsequences: [
        'Logged in the sovereign chronicle and observed by border polities and Electors'
      ],
      reversible: true,
      reversibilityNote: 'Reversible at any time via REVOKE_DIPLOMATIC_PERMIT.',
      failureModes: [
        'Permit already issued for this polity',
        "Attempted passage through permanently condemned Widow's Notch"
      ],
      evaluatedDay: day,
      previewSnapshot: {
        costSM: 0,
        targetPolityId: targetPol,
        hadPermit: alreadyActive,
        crossing
      },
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
      executingActor,
      costSM: 0,
      resourcesRequired: ['Sovereign Black Wax Seal (0 SM)'],
      prerequisites: [`Active entry permit currently held by ${targetObj?.name || targetPol}`],
      directEffects: [
        `Seals Frostgate Pass against ${targetObj?.name || targetPol} under the Garamov Compact`,
        'Halts future envoys from this polity at Frostgate Outer Hall'
      ],
      strategicRisks: [
        `Raises diplomatic friction with ${targetObj?.name || targetPol}`,
        'May tighten tariff posture or border tension along northern crossings'
      ],
      secondaryConsequences: [
        'Recorded in frontier chronicle and influences affected NPC trust and standing'
      ],
      reversible: true,
      reversibilityNote: 'Reversible by issuing a new entry permit via ISSUE_DIPLOMATIC_PERMIT.',
      failureModes: ['No active entry permit exists to revoke'],
      evaluatedDay: day,
      previewSnapshot: {
        costSM: 0,
        targetPolityId: targetPol,
        hadPermit: hasPermit
      },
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
    const stageStrength = { cadre: 200, '24h': 420, '72h': 650, '7d': 800 };
    const targetMen = stageStrength[tier] || 420;
    const estDailyGrainT = Number((targetMen / 1000).toFixed(2));
    return {
      ok: !alreadyStage,
      duplicate: alreadyStage,
      proposalId,
      command: cmd,
      params: { tier },
      engineCommand: { type: 'MUSTER_BLACK_BANNER', tier },
      title: `Black Banner Muster — ${stageLabels[tier] || tier}`,
      targetLabel: `Black Banner (${stageLabels[tier] || tier})`,
      executingActor,
      costSM: 0,
      resourcesRequired: [`Field ration draw ~${estDailyGrainT} t/day once mobilized`, '0 SM immediate muster fee'],
      prerequisites: [
        `Black Banner not already stationed at ${tier} readiness`,
        'Within the 1,000 sworn Black Banner canonical cap'
      ],
      directEffects: [
        `Transitions Black Banner readiness posture from ${bb.musterStage || 'cadre'} toward ${stageLabels[tier] || tier}`,
        'Stages timed muster assembly via Cedric Ravenshield and Black Banner Bastion'
      ],
      strategicRisks: [
        tier === 'cadre'
          ? 'Standing down reduces immediate field strength if border raiders strike'
          : `Raises daily carried-ration burn (~${estDailyGrainT} t/day) and signals military readiness to neighbours`
      ],
      secondaryConsequences: [
        'Observed by border spies and updates Elector deterrence assessments'
      ],
      reversible: true,
      reversibilityNote: 'Reversible by issuing another MUSTER_BANNER order (e.g., returning to cadre).',
      failureModes: [
        `Black Banner already at ${tier} readiness with no pending muster`,
        'Unauthorized non-sovereign muster attempt'
      ],
      evaluatedDay: day,
      previewSnapshot: {
        costSM: 0,
        tier,
        priorStage: bb.musterStage || 'cadre',
        priorHoursRemaining: Number(bb.musterHoursRemaining || 0)
      },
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
    const requestedTonnes = Math.max(50, Math.min(600, Math.round(Number.isFinite(rawTonnes) ? rawTonnes : 200)));
    const preview = previewGrainImportOrder(eco, requestedTonnes, s);
    const effectiveTonnes = preview.effectiveTonnes;
    const costSM = preview.costSM;
    const canAfford = preview.ok;
    const risks = [];
    if (preview.allBlockaded) {
      risks.push(`Major grain corridors are blockaded: capped at ${effectiveTonnes} t emergency mule-train delivery at 1.65× tariff (${preview.unitPrice} SM/t).`);
    } else if (preview.corridorFlowPct < 80) {
      risks.push(`Grain corridor flow is reduced (${preview.corridorFlowPct}%), slowing daily wagon arrivals.`);
    } else {
      risks.push(`Draws ${costSM.toLocaleString()} SM from liquid treasury (${preview.treasurySM.toLocaleString()} SM available).`);
    }
    if (preview.overflowRiskT > 0) {
      risks.push(`Projected total (${preview.projectedAfterDeliveryT.toLocaleString()} t) exceeds current ${preview.grainCapacityT.toLocaleString()} t vault cap by ~${preview.overflowRiskT} t unless consumed or expanded.`);
    }
    return {
      ok: canAfford,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { tonnes: requestedTonnes },
      effectiveTonnes,
      blockaded: preview.allBlockaded,
      unitPrice: preview.unitPrice,
      engineCommand: { type: 'IMPORT_GRAIN', tonnes: effectiveTonnes },
      title: preview.allBlockaded
        ? `Smuggle ${effectiveTonnes}t Emergency Grain (Blockade Cap)`
        : `Import ${effectiveTonnes}t Winter Grain`,
      targetLabel: preview.allBlockaded
        ? `${effectiveTonnes} tonnes via emergency mountain mule-trains (capped from ${requestedTonnes}t)`
        : `${effectiveTonnes} tonnes via Frostgate Exchange`,
      executingActor,
      costSM,
      resourcesRequired: [`${costSM.toLocaleString()} SM treasury (${preview.unitPrice} SM/t${preview.allBlockaded ? ' · 1.65× blockade tariff' : ''})`],
      prerequisites: [
        `Treasury >= ${costSM.toLocaleString()} SM (current: ${preview.treasurySM.toLocaleString()} SM)`,
        preview.allBlockaded
          ? 'Emergency mountain smuggling capacity (max 120 t per order while blockaded)'
          : `Frostgate Exchange Yard grain corridors open (${preview.corridorFlowPct}% flow)`
      ],
      directEffects: [
        `Deducts ${costSM.toLocaleString()} SM from Blackthorne treasury`,
        `Queues +${effectiveTonnes} t grain into Frostgate transit (pending imports: ${Math.round(preview.pendingImportsT)} t → ${Math.round(preview.pendingImportsT + effectiveTonnes)} t)`
      ],
      strategicRisks: risks,
      secondaryConsequences: [
        'Delivered daily into Domain granaries at cart throughput rate (winter snow and active sieges throttle daily intake)',
        'Improves winter food security and cushions POP satisfaction against famine'
      ],
      reversible: false,
      reversibilityNote: 'Non-reversible once purchase bills are sealed and Silver Marks are dispatched.',
      failureModes: [
        'Treasury drops below required Silver Marks before confirmation',
        'New corridor blockade caps delivery at 120 t and activates 1.65× tariff (invalidates stale preview)'
      ],
      evaluatedDay: day,
      previewSnapshot: {
        costSM,
        requestedTonnes,
        effectiveTonnes,
        blockaded: preview.allBlockaded,
        unitPrice: preview.unitPrice
      },
      effectsSummary: preview.allBlockaded
        ? `Emergency mule-train contract: ${effectiveTonnes}t grain at ${preview.unitPrice} SM/t (1.65× blockade tariff; ${costSM.toLocaleString()} SM total).`
        : `Orders ${effectiveTonnes}t of Goldmere grain (${preview.unitPrice} SM/t; ${costSM.toLocaleString()} SM) into transit queue.`,
      restrictions: `Treasury available: ${preview.treasurySM.toLocaleString()} SM. Corridor flow: ${preview.corridorFlowPct}%.`,
      reason: canAfford ? null : `Insufficient treasury (${preview.treasurySM.toLocaleString()} SM available; ${costSM.toLocaleString()} SM required).`,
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
    const treasurySM = Math.round(Number(eco.treasurySM ?? 0));
    const canAfford = treasurySM >= budgetSM;
    return {
      ok: canAfford,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { electorId, budgetSM },
      engineCommand: { type: 'COURT_ELECTOR', electorId, budgetSM },
      title: `Dispatch Electoral Embassy — ${elector.name}`,
      targetLabel: elector.name,
      executingActor,
      costSM: budgetSM,
      resourcesRequired: [`${budgetSM.toLocaleString()} SM diplomatic purse`],
      prerequisites: [
        `Treasury >= ${budgetSM.toLocaleString()} SM (current: ${treasurySM.toLocaleString()} SM)`,
        `Valid Electoral seat (${elector.name})`
      ],
      directEffects: [
        `Deducts ${budgetSM.toLocaleString()} SM for formal diplomatic embassy to ${elector.name}`,
        'Raises Electoral Support toward formal High Throne endorsement (>=70 support & >=65 legitimacy)'
      ],
      strategicRisks: [
        'Consumes liquid Silver Marks needed for winter grain or construction',
        'Rival claimants monitor Electoral shifts and may counter-bid'
      ],
      secondaryConsequences: [
        'Contributes toward the constitutional 4 of 7 Elector threshold for High Throne recognition'
      ],
      reversible: false,
      reversibilityNote: 'Embassy expenditure is non-reversible once dispatched.',
      failureModes: ['Insufficient treasury at confirmation time'],
      evaluatedDay: day,
      previewSnapshot: {
        costSM: budgetSM,
        electorId,
        priorSupport: Number(elector.eldarSupport ?? 0),
        priorLeaning: elector.leaning || 'undecided'
      },
      effectsSummary: `Dispatches formal embassy to ${elector.name} (+10 or more Electoral Support; formal endorsement requires >=70 support & >=65 legitimacy).`,
      restrictions: `Requires ${budgetSM.toLocaleString()} SM treasury. High Throne requires 4 of 7 Electors.`,
      reason: canAfford ? null : `Insufficient treasury (${treasurySM.toLocaleString()} SM available; ${budgetSM.toLocaleString()} SM required).`,
      forgedAuthority: false
    };
  }

  if (cmd === 'SET_ORDINANCE') {
    const policy = String(rawParams.policy || rawParams.ordinance || '').trim();
    if (policy) {
      if (!VALID_ORDINANCE_POLICIES.has(policy)) {
        return { ok: false, command: cmd, reason: `Invalid municipal ordinance policy: "${policy}".`, forgedAuthority: false };
      }
      const currentPolicy = s.politics?.municipalOrdinance || s.economy?.municipalOrdinance || 'regulated';
      const alreadySet = currentPolicy === policy;
      return {
        ok: !alreadySet,
        duplicate: alreadySet,
        proposalId,
        command: cmd,
        params: { policy },
        engineCommand: { type: 'SET_ORDINANCE', policy },
        title: `Decree Municipal Ordinance — ${policy.replace(/_/g, ' ')}`,
        targetLabel: policy.replace(/_/g, ' '),
        executingActor,
        costSM: 0,
        resourcesRequired: ['Sovereign Compact Decree (0 SM)'],
        prerequisites: [`Current municipal ordinance (${currentPolicy}) differs from "${policy}"`],
        directEffects: [
          `Updates Garamov Domain municipal ordinance from ${currentPolicy.replace(/_/g, ' ')} to ${policy.replace(/_/g, ' ')}`
        ],
        strategicRisks: [
          'Shifts trade yard inspection posture, tavern order, and civic satisfaction across Domain strata'
        ],
        secondaryConsequences: [
          'Recorded in civic chronicle and evaluated by guild factors and wardens'
        ],
        reversible: true,
        reversibilityNote: 'Reversible by issuing another SET_ORDINANCE decree.',
        failureModes: ['Ordinance already set to this policy'],
        evaluatedDay: day,
        previewSnapshot: {
          costSM: 0,
          policy,
          priorPolicy: currentPolicy
        },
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
      const currentRate = eco.taxRatePct ?? 10;
      const alreadySet = currentRate === bounded;
      return {
        ok: !alreadySet,
        duplicate: alreadySet,
        proposalId,
        command: cmd,
        params: { taxRatePct: bounded },
        engineCommand: { type: 'SET_TAX_RATE', rate: bounded },
        title: `Set Domain Tax Assessment — ${bounded}%`,
        targetLabel: `${bounded}% Hearth & Land Assessment`,
        executingActor,
        costSM: 0,
        resourcesRequired: ['Sovereign Tax Assize Seal (0 SM)'],
        prerequisites: [`Tax rate ${bounded}% differs from current ${currentRate}% (Compact range 6%–16%)`],
        directEffects: [
          `Adjusts Garamov Domain tax assessment from ${currentRate}% to ${bounded}%`
        ],
        strategicRisks: [
          bounded > 10
            ? 'Rates above 10% erode monthly POP satisfaction across Domain estates'
            : 'Lower tax rates reduce monthly Silver Mark receipts ahead of winter'
        ],
        secondaryConsequences: [
          'Recalculates projected annual budget receipts and monthly treasury surplus'
        ],
        reversible: true,
        reversibilityNote: 'Reversible at any time within the 6%–16% Compact law range.',
        failureModes: ['Tax rate is already set to this percentage'],
        evaluatedDay: day,
        previewSnapshot: {
          costSM: 0,
          taxRatePct: bounded,
          priorTaxRatePct: currentRate
        },
        effectsSummary: `Adjusts Garamov Domain tax assessment from ${currentRate}% to ${bounded}% (valid range 6%–16%).`,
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
      executingActor,
      costSM: 0,
      resourcesRequired: ['Sovereign Diplomatic Ratification (0 SM)'],
      prerequisites: [`Pact "${pact?.label || pactId}" is currently awaiting response`],
      directEffects: [
        decision === 'accept'
          ? `Ratifies binding diplomatic pact "${pact?.label || pactId}"`
          : `Formally declines diplomatic pact "${pact?.label || pactId}"`
      ],
      strategicRisks: [
        decision === 'accept'
          ? 'Binds House Garamov to treaty obligations; breaking it later incurs severe oath-breaker penalties'
          : 'Declining may cool relations or push the proposing polity toward rival coalitions'
      ],
      secondaryConsequences: [
        'Propagates across Living Realm diplomatic standing, trade corridors, and NPC memories'
      ],
      reversible: false,
      reversibilityNote: 'Ratification or rejection immediately closes this treaty offer.',
      failureModes: ['Pact already accepted, rejected, or expired before confirmation'],
      evaluatedDay: day,
      previewSnapshot: {
        costSM: 0,
        pactId,
        decision,
        pactStatus: pact?.status || 'missing'
      },
      effectsSummary: `${decision === 'accept' ? 'Ratifies' : 'Declines'} pending diplomatic pact "${pact?.label || pactId}".`,
      restrictions: 'Only pacts awaiting response can be ratified or declined.',
      reason: awaiting ? null : `Pact "${pactId}" is not awaiting response.`,
      forgedAuthority: false
    };
  }

  if (cmd === 'DISPATCH_TRADE_CONVOY') {
    const rawTarget = String(rawParams.targetId || rawParams.destination || rawParams.nodeId || '').trim();
    const resolvedTarget = resolveLocationId(rawTarget) || rawTarget;
    const preview = previewTradeConvoy(eco, resolvedTarget, s, sim?.graph);
    const validTargets = Object.keys(CONVOY_CHARTER_TARGETS || {});
    if (!resolvedTarget || !validTargets.includes(resolvedTarget)) {
      return {
        ok: false,
        command: cmd,
        reason: `Unknown trade convoy destination "${rawTarget || 'none'}". Valid targets: ${validTargets.join(', ')}.`,
        forgedAuthority: false
      };
    }
    const bondSM = Number(preview?.bondSM ?? 0);
    const rewardSM = Number(preview?.rewardSM ?? 0);
    const canDispatch = Boolean(preview?.ok);
    return {
      ok: canDispatch,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { targetId: resolvedTarget },
      engineCommand: { type: 'DISPATCH_TRADE_CONVOY', targetId: resolvedTarget },
      title: `Charter Trade Convoy — ${preview?.cfg?.name || resolvedTarget}`,
      targetLabel: preview?.cfg?.name || resolvedTarget,
      executingActor,
      costSM: bondSM,
      resourcesRequired: [`${bondSM.toLocaleString()} SM convoy bond`],
      prerequisites: [
        `Treasury >= ${bondSM.toLocaleString()} SM`,
        `Open overland/river corridor to ${resolvedTarget}`
      ],
      directEffects: [
        `Deducts ${bondSM.toLocaleString()} SM convoy bond and dispatches Black Banner-escorted merchant train`,
        `Projected gross return ${rewardSM.toLocaleString()} SM in ~${preview?.etaDays || 6} days`
      ],
      strategicRisks: [
        'Convoy is exposed to winter snow slowdown and disrupted trade corridors en route'
      ],
      secondaryConsequences: [
        'Strengthens merchant ties and regional market access with destination polity'
      ],
      reversible: false,
      reversibilityNote: 'Convoy bond is committed once the caravan departs Frostgate Exchange Yard.',
      failureModes: ['Insufficient treasury or blockaded route before dispatch'],
      evaluatedDay: day,
      previewSnapshot: { costSM: bondSM, targetId: resolvedTarget, rewardSM },
      effectsSummary: `Charters ${preview?.cfg?.name || resolvedTarget} (${bondSM} SM bond -> est. ${rewardSM.toLocaleString()} SM gross yield).`,
      restrictions: 'Requires open corridor and sufficient treasury bond.',
      reason: canDispatch ? null : (preview?.reason || 'Trade convoy cannot be chartered.'),
      forgedAuthority: false
    };
  }

  if (cmd === 'COMMISSION_CHANCERY_INQUIRY') {
    const targetId = String(rawParams.targetId || rawParams.polityId || 'valedorn').trim().slice(0, 64);
    const subject = String(rawParams.subject || act.justification || `Charter & ledger verification (${targetId})`).trim().slice(0, 140);
    const rawCost = rawParams.costSM !== undefined ? Number(rawParams.costSM) : 250;
    const costSM = Number.isFinite(rawCost) ? Math.max(150, Math.min(1200, Math.round(rawCost))) : 250;
    const treasurySM = Math.round(Number(eco.treasurySM ?? 0));
    const canAfford = treasurySM >= costSM;
    return {
      ok: canAfford,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { targetId, subject, costSM },
      engineCommand: { type: 'COMMISSION_CHANCERY_INQUIRY', targetId, subject, costSM },
      title: `Commission Chancery Inquiry — ${targetId.replace(/_/g, ' ')}`,
      targetLabel: subject,
      executingActor,
      costSM,
      resourcesRequired: [`${costSM.toLocaleString()} SM Chancery writ & clerk stipend`],
      prerequisites: [`Treasury >= ${costSM.toLocaleString()} SM (current: ${treasurySM.toLocaleString()} SM)`],
      directEffects: [
        `Deducts ${costSM.toLocaleString()} SM and opens formal Blackthorne Chancery audit on "${subject}"`,
        'Strengthens Garamov Domain legal legitimacy (+1) and logs sworn evidentiary record'
      ],
      strategicRisks: [
        'Formal inquiries alert rival chanceries that House Garamov is auditing charters and seals'
      ],
      secondaryConsequences: [
        'Recorded permanently in the Chronicle and Chancery Inquiry ledger'
      ],
      reversible: false,
      reversibilityNote: 'Chancery stipends are committed once clerks are dispatched.',
      failureModes: ['Insufficient treasury at confirmation time'],
      evaluatedDay: day,
      previewSnapshot: { costSM, targetId, subject },
      effectsSummary: `Commissions formal Chancery audit (${costSM} SM): ${subject}.`,
      restrictions: 'Executed solely under Garamov Domain Sovereign Seal.',
      reason: canAfford ? null : `Insufficient treasury (${treasurySM.toLocaleString()} SM available; ${costSM.toLocaleString()} SM required).`,
      forgedAuthority: false
    };
  }

  if (cmd === 'MONOLITH_ORDER') {
    const order = String(rawParams.order || '').trim();
    if (trustedAuth.actorId !== 'eldar_garamov' || trustedAuth.authorityLevel !== 'player_sovereign') {
      return { ok:false, command:cmd, reason:'Only Eldar may request or withhold voluntary Domain grain for the Monolith. Aliya’s countersign is made independently by her civil-regency review.', forgedAuthority:false };
    }
    if (order === 'request_domain_grain') {
      const tonnes = Number(rawParams.tonnes);
      const available = Number(eco.grainStoresT);
      if (!Number.isFinite(tonnes) || tonnes <= 0) return { ok:false, command:cmd, reason:'A positive grain tonnage is required.', forgedAuthority:false };
      if (!Number.isFinite(available) || tonnes > available) return { ok:false, command:cmd, reason:'The Domain ledger does not contain the requested grain tonnage.', forgedAuthority:false };
      return {
        ok:true, duplicate:false, proposalId, command:cmd,
        params:{ order, tonnes },
        engineCommand:{ type:'MONOLITH_ORDER', order, tonnes },
        title:`Request ${tonnes.toLocaleString()} t of Domain Grain for the Monolith`,
        targetLabel:'The Monolith · Great Northern Rampart', executingActor,
        resourcesRequired:[`${tonnes.toLocaleString()} t current Domain grain stores`],
        prerequisites:['Eldar’s sovereign request is required.','Aliya independently reviews the request and may refuse if it would breach the protected 150-tonne Domain reserve.'],
        directEffects:['Creates a pending civil-store request; no grain is deducted and no convoy departs until Aliya countersigns.'],
        strategicRisks:['A successful countersign commits Domain stores for an eighteen-day wagon journey.'],
        secondaryConsequences:['If refused, the request is recorded and the Domain retains its grain.'],
        reversible:true, reversibilityNote:'Pending requests can be superseded by a new request after a refusal; dispatched convoys cannot be recalled by this order.',
        failureModes:['Insufficient Domain grain at review time.','The requested tonnage would breach the protected reserve.'],
        evaluatedDay:day, previewSnapshot:{order,tonnes,availableGrainT:available},
        effectsSummary:`Request ${tonnes.toLocaleString()} tonnes; Aliya reviews the protected reserve before any deduction.`,
        restrictions:'The Garamov Domain remains independent. No imperial requisition is created.',
        reason:null, forgedAuthority:false
      };
    }
    if (order === 'withhold_domain_grain') {
      return {
        ok:true, duplicate:false, proposalId, command:cmd,
        params:{order},
        engineCommand:{type:'MONOLITH_ORDER',order},
        title:'Withhold Voluntary Domain Grain from the Monolith',
        targetLabel:'Garamov Domain · Civil Stores', executingActor,
        resourcesRequired:[], prerequisites:['Eldar’s sovereign decision is required.'],
        directEffects:['Records that the Domain will not offer a voluntary grain convoy.'],
        strategicRisks:['Leif must manage the frontier using existing Monolith stores or other costly options.'],
        secondaryConsequences:['No Domain grain is deducted or dispatched.'],
        reversible:true, reversibilityNote:'A later request may be made under the same reserve rules.',
        failureModes:['The Domain is not under imperial requisition authority.'],
        evaluatedDay:day, previewSnapshot:{order},
        effectsSummary:'No voluntary grain convoy is offered.',
        restrictions:'The Domain’s sovereign discretion and Aliya’s civil-store authority remain intact.',
        reason:null, forgedAuthority:false
      };
    }
    return {ok:false,command:cmd,reason:'Unknown or unauthorized Monolith supply order.',forgedAuthority:false};
  }

  if (cmd === 'GOVERN_SETTLEMENT_ACTION') {
    const rawLoc = String(rawParams.locationId || rawParams.targetId || s.logistics?.playerParty?.locationId || 'blackthorne_keep').trim();
    const actionId = String(rawParams.actionId || 'inspect_audit').trim();
    const spec = GOVERNANCE_ACTION_CATALOG[actionId];
    if (!spec) {
      return { ok: false, command: cmd, reason: `Unknown governance action "${actionId}".`, forgedAuthority: false };
    }
    const locId = resolveLocationId(rawLoc);
    const profile = resolveLocationGovernanceProfile(s, sim?.graph, locId);
    if (!profile) {
      return { ok: false, command: cmd, reason: `Unknown location "${rawLoc}".`, forgedAuthority: false };
    }
    const actRule = profile.actions.find(a => a.id === actionId);
    const allowed = Boolean(actRule?.available);
    const reqs = [`${spec.costSM.toLocaleString()} SM treasury`];
    if (spec.grainCostT > 0) reqs.push(`${spec.grainCostT} t grain (above 150 t reserve floor)`);
    if (spec.ironCostT > 0) reqs.push(`${spec.ironCostT} t iron repair stock`);

    return {
      ok: allowed,
      duplicate: false,
      proposalId,
      command: cmd,
      params: { locationId: profile.locationId, actionId },
      engineCommand: { type: 'GOVERN_SETTLEMENT_ACTION', locationId: profile.locationId, actionId },
      title: `${spec.label} — ${profile.locationName}`,
      targetLabel: profile.locationName,
      executingActor,
      costSM: spec.costSM,
      resourcesRequired: reqs,
      prerequisites: [
        profile.inJurisdiction
          ? `Lawful jurisdiction active (${profile.jurisdictionType.replace(/_/g, ' ')})`
          : `Requires Domain sovereignty, on-site stationing, or treaty charter at ${profile.locationName}`
      ],
      directEffects: [spec.summary],
      strategicRisks: ['Deducts real treasury/material stores and commits provincial governance capital'],
      secondaryConsequences: [`Updates ${profile.locationName} institutions, county ledger, and regional stability`],
      reversible: false,
      reversibilityNote: 'Committed civic works and disbursements remain on provincial ledger.',
      failureModes: [
        "Attempted civic charter or relief at permanently condemned Widow's Notch",
        'Unauthorized foreign intervention without treaty or Eldar present'
      ],
      evaluatedDay: day,
      previewSnapshot: { costSM: spec.costSM, grainCostT: spec.grainCostT, ironCostT: spec.ironCostT, locationId: profile.locationId, actionId },
      effectsSummary: `${spec.label} at ${profile.locationName}: ${spec.summary}`,
      restrictions: "Subject to Garamov Compact, active siege lock, and Widow's Notch condemnation.",
      reason: allowed ? null : (actRule?.blockedReason || 'Governance action is blocked by jurisdiction or resources.'),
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

    // Filter non-command conversational flavour strings cleanly so Parley never emits false red blocks
    if (norm.ignoredFlavour) {
      return;
    }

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

function detectStaleProposalDrift(proposal, recheck) {
  const prev = proposal?.previewSnapshot;
  const next = recheck?.previewSnapshot;
  if (!prev || !next) return null;
  if (proposal.command === 'ORDER_GRAIN_IMPORT') {
    if (Boolean(prev.blockaded) !== Boolean(next.blockaded)) {
      return next.blockaded
        ? `Stale order invalidated: grain corridors became blockaded after preview (capped at ${next.effectiveTonnes} t at ${next.unitPrice} SM/t = ${next.costSM.toLocaleString()} SM). Review updated terms before sealing.`
        : `Stale order invalidated: grain corridor blockade cleared after preview (${next.effectiveTonnes} t now costs ${next.costSM.toLocaleString()} SM). Review updated terms before sealing.`;
    }
    if (prev.effectiveTonnes !== next.effectiveTonnes || prev.costSM !== next.costSM) {
      return `Stale order invalidated: grain contract terms changed since preview (${prev.effectiveTonnes} t / ${Number(prev.costSM).toLocaleString()} SM → ${next.effectiveTonnes} t / ${Number(next.costSM).toLocaleString()} SM). Review updated terms before sealing.`;
    }
  }
  if (Number.isFinite(prev.costSM) && Number.isFinite(next.costSM) && prev.costSM !== next.costSM) {
    return `Stale order invalidated: required Silver Marks changed from ${Number(prev.costSM).toLocaleString()} SM to ${Number(next.costSM).toLocaleString()} SM. Review updated terms before sealing.`;
  }
  return null;
}

/**
 * Execute a previously evaluated proposal ONLY after explicit player sovereign confirmation.
 * Re-validates authority, schema, live preconditions, stale state drift, and duplicate replay,
 * then executes exclusively via EngineCore.
 */
export function confirmProposedAIAction(sim, proposal, confirmContext = null) {
  if (!sim || !proposal || typeof proposal !== 'object') {
    return { ok: false, status: 'rejected', reason: 'Missing proposal to confirm.' };
  }
  if (proposal.forgedAuthority) {
    return { ok: false, status: 'rejected', reason: 'Cannot confirm a proposal flagged for forged authority.' };
  }
  if (!(sim._executedProposalIds instanceof Set)) {
    sim._executedProposalIds = new Set();
  }
  if (proposal.status === 'executed' || (proposal.proposalId && sim._executedProposalIds.has(proposal.proposalId))) {
    proposal.status = 'executed';
    proposal.canPlayerConfirm = false;
    return {
      ok: false,
      status: 'duplicate',
      duplicate: true,
      reason: 'Proposal has already been executed.',
      proposal
    };
  }
  if (!proposal.canPlayerConfirm || proposal.status === 'rejected' || proposal.status === 'declined' || proposal.status === 'invalidated') {
    return {
      ok: false,
      status: proposal.status === 'invalidated' ? 'invalidated' : 'rejected',
      stale: Boolean(proposal.stale),
      reason: proposal.reason || 'Proposal is not eligible for player confirmation.',
      proposal
    };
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
    proposal.status = 'invalidated';
    proposal.stale = true;
    proposal.canPlayerConfirm = false;
    proposal.reason = recheck.reason || 'Preconditions are no longer satisfied.';
    proposal.refreshedProposal = {
      ...recheck,
      status: 'rejected',
      canPlayerConfirm: false
    };
    return {
      ok: false,
      status: 'invalidated',
      stale: true,
      duplicate: Boolean(recheck.duplicate),
      reason: proposal.reason,
      refreshedProposal: proposal.refreshedProposal,
      proposal
    };
  }

  const driftReason = detectStaleProposalDrift(proposal, recheck);
  if (driftReason) {
    proposal.status = 'invalidated';
    proposal.stale = true;
    proposal.canPlayerConfirm = false;
    proposal.reason = driftReason;
    proposal.refreshedProposal = {
      ...recheck,
      proposalId: `${recheck.proposalId}_r${(sim.state?.meta?.totalHoursElapsed || 0)}`,
      actorId: proposal.actorId || confirmAuth.actorId,
      actorPolityId: proposal.actorPolityId || confirmAuth.actorPolityId,
      status: 'pending_confirmation',
      authorized: true,
      canPlayerConfirm: true,
      isRecommendation: false,
      reason: null
    };
    return {
      ok: false,
      status: 'invalidated',
      stale: true,
      reason: driftReason,
      refreshedProposal: proposal.refreshedProposal,
      proposal
    };
  }

  const beforeTreasurySM = Number(sim.state?.economy?.treasurySM ?? 0);
  const beforePendingGrainT = Number(sim.state?.economy?.pendingGrainImportsT ?? 0);
  const beforeCausalLen = Array.isArray(sim.state?.livingRealm?.causalEvents)
    ? sim.state.livingRealm.causalEvents.length
    : 0;

  const execRes = enqueueAndVerifyAuthoritativeCommand(sim, recheck.engineCommand);
  if (execRes.ok) {
    const afterTreasurySM = Number(sim.state?.economy?.treasurySM ?? 0);
    const afterPendingGrainT = Number(sim.state?.economy?.pendingGrainImportsT ?? 0);
    const causalEvents = sim.state?.livingRealm?.causalEvents || [];
    const newCausalEvent = causalEvents.length > beforeCausalLen ? causalEvents[causalEvents.length - 1] : null;
    const stateDelta = {
      treasurySM: Math.round(afterTreasurySM - beforeTreasurySM),
      pendingGrainImportsT: Number((afterPendingGrainT - beforePendingGrainT).toFixed(2))
    };
    const affectedEntities = [
      proposal.params?.polityId,
      proposal.params?.electorId,
      proposal.params?.pactId,
      proposal.command === 'MUSTER_BANNER' ? 'black_banner' : null,
      proposal.command === 'ORDER_GRAIN_IMPORT' ? 'garamov_domain' : null
    ].filter(Boolean);

    if (proposal.proposalId) {
      sim._executedProposalIds.add(proposal.proposalId);
    }
    proposal.status = 'executed';
    proposal.stale = false;
    proposal.canPlayerConfirm = false;
    proposal.commandId = execRes.commandId;
    proposal.executionMessage = execRes.message;
    proposal.stateDelta = stateDelta;
    proposal.affectedEntities = affectedEntities;
    proposal.causalEventId = newCausalEvent?.id || null;
    return {
      ok: true,
      status: 'executed',
      commandId: execRes.commandId,
      message: execRes.message,
      affectedEntities,
      causalEventId: newCausalEvent?.id || null,
      stateDelta,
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
