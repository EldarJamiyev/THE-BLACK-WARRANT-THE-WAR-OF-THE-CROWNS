/**
 * Dedicated ES6 Module: Deterministic AI Action Validator (game/ai-action-validator.js)
 *
 * Security & Canon Firewall:
 * External LLM responses (or autonomous advisers) may propose structured JSON commands,
 * but they NEVER mutate simulation state directly. Every proposal is validated against:
 *  1. Strict command whitelist
 *  2. Canonical hard locks (e.g., Widow's Notch permanently condemned, 1,000 sworn cap)
 *  3. Real treasury / grain / authority preconditions
 *  4. Authoritative execution exclusively through EngineCore's command queue
 */

import { POLITIES, CANON_CHARACTERS } from './canon-data.js';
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

/**
 * Resolve who is proposing the action and what sovereign/delegated authority they possess:
 *  - 'player_sovereign': Grand Duke Eldar Garamov ('eldar_garamov' or direct 'garamov_domain' player context)
 *  - 'delegated_officer': Sworn Garamov Domain officer with an active delegation toggle (e.g. Aliya auto-grain, Cedric auto-patrol)
 *  - 'domain_adviser': Sworn Garamov Domain NPC without direct execution delegation (can recommend, cannot spend/muster unilaterally)
 *  - 'foreign_polity': External ruler, envoy, or polity (can only respond to pacts addressed to their own polity)
 */
export function resolveActorAuthority(sim, actorContext = 'garamov_domain') {
  if (!actorContext || actorContext === 'garamov_domain' || actorContext === 'eldar_garamov') {
    return {
      actorId: 'eldar_garamov',
      actorPolityId: 'garamov_domain',
      authorityLevel: 'player_sovereign',
      recommendOnly: false
    };
  }

  if (typeof actorContext === 'object') {
    const actorId = String(actorContext.actorId || actorContext.characterId || actorContext.speakerId || '').trim();
    const npc = ALL_KNOWN_NPCS.find(c => c.id === actorId);
    const actorPolityId = String(actorContext.actorPolityId || actorContext.polityId || actorContext.speakerPolityId || npc?.polityId || 'garamov_domain').trim();
    const recommendOnly = Boolean(actorContext.recommendOnly);
    if ((actorId === 'eldar_garamov' || (!actorId && actorPolityId === 'garamov_domain')) && !recommendOnly) {
      return {
        actorId: 'eldar_garamov',
        actorPolityId: 'garamov_domain',
        authorityLevel: 'player_sovereign',
        recommendOnly: false
      };
    }
    if (actorPolityId === 'garamov_domain') {
      return {
        actorId: actorId || 'domain_adviser',
        actorPolityId: 'garamov_domain',
        authorityLevel: recommendOnly ? 'domain_adviser' : 'delegated_officer',
        recommendOnly
      };
    }
    return {
      actorId: actorId || actorPolityId,
      actorPolityId,
      authorityLevel: 'foreign_polity',
      recommendOnly
    };
  }

  const rawId = String(actorContext).trim();
  const npc = ALL_KNOWN_NPCS.find(c => c.id === rawId);
  if (npc) {
    if (npc.id === 'eldar_garamov') {
      return {
        actorId: 'eldar_garamov',
        actorPolityId: 'garamov_domain',
        authorityLevel: 'player_sovereign',
        recommendOnly: false
      };
    }
    if (npc.polityId === 'garamov_domain') {
      return {
        actorId: npc.id,
        actorPolityId: 'garamov_domain',
        authorityLevel: 'delegated_officer',
        recommendOnly: false
      };
    }
    return {
      actorId: npc.id,
      actorPolityId: npc.polityId || 'foreign',
      authorityLevel: 'foreign_polity',
      recommendOnly: false
    };
  }

  return {
    actorId: rawId,
    actorPolityId: rawId,
    authorityLevel: rawId === 'garamov_domain' ? 'player_sovereign' : 'foreign_polity',
    recommendOnly: false
  };
}

function checkCommandPermission(sim, cmd, params, auth) {
  if (auth.recommendOnly) {
    return {
      allowed: false,
      isRecommendation: true,
      reason: `Actor "${auth.actorId}" may only recommend ${cmd}; sovereign ratification by Grand Duke Eldar is required.`
    };
  }

  if (auth.authorityLevel === 'player_sovereign') {
    return { allowed: true, isRecommendation: false, reason: null };
  }

  const delegations = sim?.state?.economy?.delegations || {};

  if (auth.authorityLevel === 'delegated_officer') {
    if (cmd === 'ORDER_GRAIN_IMPORT' && (auth.actorId === 'aliya_jamiyeva' || auth.actorId === 'aliya_garamova')) {
      if (delegations.aliyaAutoGrain) {
        return { allowed: true, isRecommendation: false, reason: null };
      }
      return {
        allowed: false,
        isRecommendation: true,
        reason: 'Grand Duchess Aliya auto-grain delegation is paused; grain purchase recorded as a recommendation.'
      };
    }
    if (cmd === 'MUSTER_BANNER' && auth.actorId === 'cedric_ravenshield') {
      const tier = String(params.tier || '24h');
      if (delegations.cedricAutoPatrol && (tier === 'cadre' || tier === '24h')) {
        return { allowed: true, isRecommendation: false, reason: null };
      }
      return {
        allowed: false,
        isRecommendation: true,
        reason: 'Lord Marshal Cedric Ravenshield requires active patrol delegation (up to 24h tier) or Eldar\'s direct muster writ.'
      };
    }
    return {
      allowed: false,
      isRecommendation: true,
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
        return { allowed: true, isRecommendation: false, reason: null };
      }
    }
    return {
      allowed: false,
      isRecommendation: false,
      reason: `External actor "${auth.actorId}" (${auth.actorPolityId}) cannot ratify or reject pacts on behalf of House Garamov.`
    };
  }

  return {
    allowed: false,
    isRecommendation: false,
    reason: `Unauthorized actor "${auth.actorId}" (${auth.actorPolityId}): external polities and NPCs cannot execute ${cmd} on Garamov Domain state.`
  };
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
 * Validate and execute a batch of proposed actions through EngineCore's authoritative command queue.
 * Never mutates sim.state directly, and only classifies a command as accepted after EngineCore confirms it.
 */
export function validateAndExecuteAIActions(sim, proposedActions = [], actorContext = 'garamov_domain') {
  const accepted = [];
  const rejected = [];
  const recommendations = [];

  if (!sim || !Array.isArray(proposedActions)) {
    return { accepted, rejected, recommendations };
  }

  const baseAuth = resolveActorAuthority(sim, actorContext);

  for (const act of proposedActions) {
    if (!act || typeof act !== 'object') {
      rejected.push({ command: 'UNKNOWN', reason: 'Malformed action payload.' });
      continue;
    }

    const cmd = String(act.command || act.type || '').toUpperCase().trim();
    if (!ALLOWED_AI_COMMANDS.includes(cmd)) {
      rejected.push({ command: cmd || 'EMPTY', reason: 'Command not on deterministic whitelist.' });
      continue;
    }

    const params = act.params && typeof act.params === 'object' ? act.params : act;
    const actAuth = act.actorId || act.actorPolityId || act.recommendOnly !== undefined
      ? resolveActorAuthority(sim, {
          actorId: act.actorId || baseAuth.actorId,
          actorPolityId: act.actorPolityId || baseAuth.actorPolityId,
          recommendOnly: act.recommendOnly ?? baseAuth.recommendOnly
        })
      : baseAuth;

    // Canonical Hard-Lock: Widow's Notch is permanently condemned by the Black Warrant
    if (String(params.crossing || params.nodeId || '').toLowerCase() === 'widows_notch') {
      rejected.push({
        command: cmd,
        reason: "Canon violation: Widow's Notch is permanently condemned and cannot be unlocked."
      });
      continue;
    }

    // Strict Actor Authorization Check across all 7 whitelisted commands
    const perm = checkCommandPermission(sim, cmd, params, actAuth);
    if (!perm.allowed) {
      const entry = {
        command: cmd,
        actorId: actAuth.actorId,
        actorPolityId: actAuth.actorPolityId,
        authorized: false,
        isRecommendation: perm.isRecommendation,
        reason: perm.reason
      };
      if (perm.isRecommendation) {
        recommendations.push({ ...entry, params });
      }
      rejected.push(entry);
      continue;
    }

    if (cmd === 'ISSUE_DIPLOMATIC_PERMIT') {
      const targetPol = String(params.party || params.polityId || '').trim();
      if (!targetPol || !VALID_POLITY_IDS.has(targetPol) || targetPol === 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Invalid or missing target polity ID.' });
        continue;
      }
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'ISSUE_DIPLOMATIC_PERMIT',
        polityId: targetPol,
        crossing: params.crossing || 'frostgate'
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `Issued lawful Frostgate entry permit to ${targetPol}.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || `Entry permit could not be issued for ${targetPol}.`
        });
      }
      continue;
    }

    if (cmd === 'REVOKE_DIPLOMATIC_PERMIT') {
      const targetPol = String(params.party || params.polityId || '').trim();
      if (!targetPol || !VALID_POLITY_IDS.has(targetPol)) {
        rejected.push({ command: cmd, reason: 'Invalid or missing target polity ID.' });
        continue;
      }
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'REVOKE_DIPLOMATIC_PERMIT',
        polityId: targetPol
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `Revoked Garamov Domain entry permit for ${targetPol}.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || `No active entry permit exists for ${targetPol}.`
        });
      }
      continue;
    }

    if (cmd === 'MUSTER_BANNER') {
      const tier = String(params.tier || '24h');
      if (!['cadre', '24h', '72h', '7d'].includes(tier)) {
        rejected.push({ command: cmd, reason: `Invalid Black Banner muster tier: ${tier}` });
        continue;
      }
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'MUSTER_BLACK_BANNER',
        tier
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `Queued Black Banner muster stage ${tier}.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || `Black Banner muster (${tier}) was rejected.`
        });
      }
      continue;
    }

    if (cmd === 'ORDER_GRAIN_IMPORT') {
      const tonnes = Math.max(50, Math.min(600, Math.round(Number(params.tonnes) || 200)));
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'IMPORT_GRAIN',
        tonnes
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `Ordered ${tonnes} tonnes of winter grain.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || 'Grain import order rejected.'
        });
      }
      continue;
    }

    if (cmd === 'COURT_ELECTOR') {
      const electorId = String(params.electorId || '');
      const valid = (sim.state.politics.electors || []).some(e => e.id === electorId);
      if (!valid) {
        rejected.push({ command: cmd, reason: `Unknown Elector ID: ${electorId}` });
        continue;
      }
      const budgetSM = Number(params.budgetSM) > 0 ? Number(params.budgetSM) : 600;
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'COURT_ELECTOR',
        electorId,
        budgetSM
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `Dispatched formal Elector embassy to ${electorId}.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || 'Elector embassy rejected.'
        });
      }
      continue;
    }

    if (cmd === 'SET_ORDINANCE') {
      const policy = String(params.policy || params.ordinance || '').trim();
      if (['regulated', 'prohibition', 'strict_compact', 'open_trade_yard'].includes(policy)) {
        const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
          type: 'SET_ORDINANCE',
          policy
        });
        if (execRes.ok) {
          accepted.push({
            command: cmd,
            commandId: execRes.commandId,
            summary: execRes.message || `Decreed Garamov Domain municipal ordinance: ${policy}.`
          });
        } else {
          rejected.push({
            command: cmd,
            commandId: execRes.commandId,
            duplicate: Boolean(execRes.duplicate),
            reason: execRes.reason || execRes.message || `Failed to set ordinance ${policy}.`
          });
        }
        continue;
      }
      const taxRate = Number(params.taxRatePct ?? params.rate);
      if (Number.isFinite(taxRate)) {
        const bounded = Math.max(6, Math.min(16, Math.round(taxRate)));
        const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
          type: 'SET_TAX_RATE',
          rate: bounded
        });
        if (execRes.ok) {
          accepted.push({
            command: cmd,
            commandId: execRes.commandId,
            summary: execRes.message || `Decreed Garamov Domain tax ordinance at ${bounded}%.`
          });
        } else {
          rejected.push({
            command: cmd,
            commandId: execRes.commandId,
            duplicate: Boolean(execRes.duplicate),
            reason: execRes.reason || execRes.message || 'Failed to update tax rate.'
          });
        }
        continue;
      }
      rejected.push({ command: cmd, reason: 'SET_ORDINANCE requires a valid municipal policy or numeric taxRatePct/rate parameter.' });
      continue;
    }

    if (cmd === 'RESPOND_TO_PACT') {
      const pactId = String(params.pactId || '').trim();
      const decision = String(params.decision || '').toLowerCase();
      if (!pactId || !['accept', 'reject'].includes(decision)) {
        rejected.push({ command: cmd, reason: 'RESPOND_TO_PACT requires pactId and decision ("accept" or "reject").' });
        continue;
      }
      const execRes = enqueueAndVerifyAuthoritativeCommand(sim, {
        type: 'RESPOND_TO_PACT',
        pactId,
        decision
      });
      if (execRes.ok) {
        accepted.push({
          command: cmd,
          commandId: execRes.commandId,
          summary: execRes.message || `${decision === 'accept' ? 'Ratified' : 'Declined'} diplomatic pact ${pactId}.`
        });
      } else {
        rejected.push({
          command: cmd,
          commandId: execRes.commandId,
          duplicate: Boolean(execRes.duplicate),
          reason: execRes.reason || execRes.message || `Pact "${pactId}" is not awaiting response.`
        });
      }
      continue;
    }

    rejected.push({ command: cmd, reason: 'Unhandled whitelisted command.' });
  }

  return { accepted, applied: accepted, rejected, recommendations };
}

export const validateAndApplyProposedActions = validateAndExecuteAIActions;
