/**
 * Module 6: Deterministic AI Action Validator (game/ai-action-validator.js)
 * Enforces Garamov Compact law, Closed-Frontier writs, Treasury/Grain bounds,
 * and Black Banner manpower caps before any LLM-proposed action mutates EngineCore.
 */

import { CANON_ANCHORS, resolveLocationId, resolvePolityId } from './canon-data.js';

const ALLOWED_AI_COMMANDS = new Set([
  'ISSUE_DIPLOMATIC_PERMIT',
  'REVOKE_DIPLOMATIC_PERMIT',
  'MUSTER_BANNER',
  'ORDER_GRAIN_IMPORT',
  'REPAIR_EQUIPMENT',
  'MAKE_CAMP',
  'SET_ORDINANCE',
  'FREE_TEXT_DECREE'
]);

export function validateAndExecuteAIActions(sim, proposedActions = [], actorPolityId = 'garamov_domain') {
  const accepted = [];
  const rejected = [];

  for (const act of (proposedActions || []).slice(0, 4)) {
    const cmd = String(act?.command || '').toUpperCase().trim();
    const params = act?.params || {};

    if (!ALLOWED_AI_COMMANDS.has(cmd)) {
      rejected.push({ command: cmd, reason: 'Command outside deterministic Compact whitelist.' });
      continue;
    }

    // Closed-Frontier Invariant: AI outside actors CANNOT bypass Eldar's writ or unseal Widow's Notch
    if (cmd === 'ISSUE_DIPLOMATIC_PERMIT') {
      const crossing = resolveLocationId(params.crossing || 'frostgate');
      if (crossing === 'widows_notch') {
        rejected.push({ command: cmd, reason: "Widow's Notch Track is permanently condemned and cannot be opened." });
        continue;
      }
      if (actorPolityId !== 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Only Grand Duke Eldar Garamov may stamp a Closed-Frontier Entry Writ.' });
        continue;
      }
      const targetPol = resolvePolityId(params.party || params.polity || 'garam');
      if (!sim.state.politics.domainPermits.includes(targetPol)) {
        sim.state.politics.domainPermits.push(targetPol);
      }
      sim.enqueueCommand({
        type: 'FREE_TEXT_DECREE',
        text: `Validated Writ: Granted ${targetPol} passage at ${crossing}.`
      });
      accepted.push({ command: cmd, polity: targetPol, crossing });
      continue;
    }

    if (cmd === 'ORDER_GRAIN_IMPORT') {
      const tonnes = Math.max(50, Math.min(600, Math.round(Number(params.tonnes) || 200)));
      const estCost = tonnes * 22;
      if (sim.state.economy.treasurySM < estCost) {
        rejected.push({ command: cmd, reason: `Insufficient treasury (${Math.round(sim.state.economy.treasurySM)} SM < ${estCost} SM).` });
        continue;
      }
      sim.enqueueCommand({ type: 'ORDER_GRAIN_IMPORT', tonnes });
      accepted.push({ command: cmd, tonnes });
      continue;
    }

    if (cmd === 'MUSTER_BANNER') {
      const tier = ['24h', '72h', '7d', 'stand_down'].includes(params.tier) ? params.tier : '24h';
      if (sim.state.logistics.blackBanner.totalSworn > CANON_ANCHORS.blackBannerSworn) {
        rejected.push({ command: cmd, reason: 'Black Banner cannot exceed 1,000 sworn members.' });
        continue;
      }
      sim.enqueueCommand({ type: 'MUSTER_BANNER', tier });
      accepted.push({ command: cmd, tier });
      continue;
    }

    if (cmd === 'MAKE_CAMP' || cmd === 'REPAIR_EQUIPMENT') {
      sim.enqueueCommand({ type: cmd });
      accepted.push({ command: cmd });
      continue;
    }

    if (cmd === 'FREE_TEXT_DECREE' && params.text) {
      sim.enqueueCommand({ type: 'FREE_TEXT_DECREE', text: String(params.text).slice(0, 140) });
      accepted.push({ command: cmd });
    }
  }

  sim.flushCommandQueue();
  return { accepted, rejected };
}
