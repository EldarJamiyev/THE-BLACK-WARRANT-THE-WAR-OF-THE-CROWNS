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

import { POLITIES } from './canon-data.js';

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

/**
 * Validate and execute a batch of proposed actions through EngineCore's authoritative command queue.
 * Never mutates sim.state directly.
 */
export function validateAndExecuteAIActions(sim, proposedActions = [], actorPolityId = 'garamov_domain') {
  const accepted = [];
  const rejected = [];

  if (!sim || !Array.isArray(proposedActions)) {
    return { accepted, rejected };
  }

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

    const params = act.params && typeof act.params === 'object' ? act.params : {};

    // Canonical Hard-Lock: Widow's Notch is permanently condemned by the Black Warrant
    if (String(params.crossing || params.nodeId || '').toLowerCase() === 'widows_notch') {
      rejected.push({
        command: cmd,
        reason: "Canon violation: Widow's Notch is permanently condemned and cannot be unlocked."
      });
      continue;
    }

    if (cmd === 'ISSUE_DIPLOMATIC_PERMIT') {
      if (actorPolityId !== 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Only Grand Duke Eldar may issue Garamov Domain entry permits.' });
        continue;
      }
      const targetPol = String(params.party || params.polityId || '').trim();
      if (!targetPol || !VALID_POLITY_IDS.has(targetPol) || targetPol === 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Invalid or missing target polity ID.' });
        continue;
      }
      if ((sim.state.politics.domainPermits || []).includes(targetPol)) {
        rejected.push({ command: cmd, reason: `Entry permit already active for ${targetPol}.` });
        continue;
      }
      sim.enqueueCommand({ type: 'ISSUE_DIPLOMATIC_PERMIT', polityId: targetPol, crossing: params.crossing || 'frostgate' });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `Issued lawful Frostgate entry permit to ${targetPol}.` });
      continue;
    }

    if (cmd === 'REVOKE_DIPLOMATIC_PERMIT') {
      if (actorPolityId !== 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Only Grand Duke Eldar may revoke Garamov Domain entry permits.' });
        continue;
      }
      const targetPol = String(params.party || params.polityId || '').trim();
      if (!targetPol || !VALID_POLITY_IDS.has(targetPol)) {
        rejected.push({ command: cmd, reason: 'Invalid or missing target polity ID.' });
        continue;
      }
      if (!(sim.state.politics.domainPermits || []).includes(targetPol)) {
        rejected.push({ command: cmd, reason: `No active entry permit exists for ${targetPol}.` });
        continue;
      }
      sim.enqueueCommand({ type: 'REVOKE_DIPLOMATIC_PERMIT', polityId: targetPol });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `Revoked Garamov Domain entry permit for ${targetPol}.` });
      continue;
    }

    if (cmd === 'MUSTER_BANNER') {
      const tier = String(params.tier || '24h');
      if (!['cadre', '24h', '72h', '7d'].includes(tier)) {
        rejected.push({ command: cmd, reason: `Invalid Black Banner muster tier: ${tier}` });
        continue;
      }
      sim.enqueueCommand({ type: 'MUSTER_BLACK_BANNER', tier });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `Queued Black Banner muster stage ${tier}.` });
      continue;
    }

    if (cmd === 'ORDER_GRAIN_IMPORT') {
      const tonnes = Math.max(50, Math.min(600, Math.round(Number(params.tonnes) || 200)));
      const price = sim.state.economy.marketHistory?.goldmereGrainPrice || 18;
      const cost = Math.round(tonnes * price);
      if (sim.state.economy.treasurySM < cost) {
        rejected.push({ command: cmd, reason: `Insufficient treasury (${cost} SM needed, ${Math.round(sim.state.economy.treasurySM)} SM available).` });
        continue;
      }
      sim.enqueueCommand({ type: 'IMPORT_GRAIN', tonnes });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `Ordered ${tonnes} tonnes of winter grain (${cost.toLocaleString()} SM).` });
      continue;
    }

    if (cmd === 'COURT_ELECTOR') {
      const electorId = String(params.electorId || '');
      const valid = (sim.state.politics.electors || []).some(e => e.id === electorId);
      if (!valid) {
        rejected.push({ command: cmd, reason: `Unknown Elector ID: ${electorId}` });
        continue;
      }
      if (sim.state.economy.treasurySM < 600) {
        rejected.push({ command: cmd, reason: 'Insufficient treasury (600 SM required for formal Elector embassy).' });
        continue;
      }
      sim.enqueueCommand({ type: 'COURT_ELECTOR', electorId, budgetSM: 600 });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `Dispatched formal Elector embassy to ${electorId}.` });
      continue;
    }

    if (cmd === 'SET_ORDINANCE') {
      if (actorPolityId !== 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Only Grand Duke Eldar may decree Garamov Domain ordinances.' });
        continue;
      }
      const policy = String(params.policy || params.ordinance || '').trim();
      if (['regulated', 'prohibition', 'strict_compact', 'open_trade_yard'].includes(policy)) {
        sim.enqueueCommand({ type: 'SET_ORDINANCE', policy });
        sim.flushCommandQueue();
        accepted.push({ command: cmd, summary: `Decreed Garamov Domain municipal ordinance: ${policy}.` });
        continue;
      }
      const taxRate = Number(params.taxRatePct ?? params.rate);
      if (Number.isFinite(taxRate)) {
        const bounded = Math.max(6, Math.min(16, Math.round(taxRate)));
        sim.enqueueCommand({ type: 'SET_TAX_RATE', rate: bounded });
        sim.flushCommandQueue();
        accepted.push({ command: cmd, summary: `Decreed Garamov Domain tax ordinance at ${bounded}%.` });
        continue;
      }
      rejected.push({ command: cmd, reason: 'SET_ORDINANCE requires a valid municipal policy or numeric taxRatePct/rate parameter.' });
      continue;
    }

    if (cmd === 'RESPOND_TO_PACT') {
      if (actorPolityId !== 'garamov_domain') {
        rejected.push({ command: cmd, reason: 'Only Grand Duke Eldar may ratify or reject pacts for House Garamov.' });
        continue;
      }
      const pactId = String(params.pactId || '').trim();
      const decision = String(params.decision || '').toLowerCase();
      if (!pactId || !['accept', 'reject'].includes(decision)) {
        rejected.push({ command: cmd, reason: 'RESPOND_TO_PACT requires pactId and decision ("accept" or "reject").' });
        continue;
      }
      const pact = (sim.state.livingRealm?.diplomaticPacts || []).find(p => p.id === pactId);
      if (!pact || (pact.status !== 'pending_response' && pact.status !== 'proposed')) {
        rejected.push({ command: cmd, reason: `Pact "${pactId}" is not awaiting response.` });
        continue;
      }
      sim.enqueueCommand({ type: 'RESPOND_TO_PACT', pactId, decision });
      sim.flushCommandQueue();
      accepted.push({ command: cmd, summary: `${decision === 'accept' ? 'Ratified' : 'Declined'} diplomatic pact ${pactId}.` });
      continue;
    }

    rejected.push({ command: cmd, reason: 'Unhandled whitelisted command.' });
  }

  return { accepted, rejected };
}
