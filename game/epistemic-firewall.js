/**
 * Unified Epistemic & Peak-Human Canon Firewall (game/epistemic-firewall.js)
 *
 * Shared by BOTH server.mjs and game/gemini-bridge.js so every live LLM provider,
 * direct OpenAI-compatible client, and deterministic offline engine enforces the
 * exact same canon, knowledge fog-of-war, secrecy, intimacy, and command boundaries.
 */

import { ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT } from './eldar-sovereign-canon.js';

export const GARAMOV_HOUSEHOLD_IDS = Object.freeze(new Set([
  'eldar_garamov',
  'aliya_jamiyeva',
  'cedric_ravenshield',
  'odran_voss',
  'lucien_veyne',
  'ysabet_marlowe',
  'mistress_elowen',
  'elowen_herbalist',
  'serella_garamov',
  'harlan_wycliffe',
  'kael_draven',
  'togrul_garamov',
  'hadrik_stonehand',
  'korvin_varga',
  'deren_kaust',
  'darian_garamov'
]));

export const PROTECTED_KIN_OR_MINOR_IDS = Object.freeze(new Set([
  'darian_garamov',
  'evelia_rosethorne',
  'serella_garamov',
  'togrul_garamov',
  'cassian_garamov',
  'vane_garamov',
  'roderan_garamov',
  'elira_garamov',
  'halvar_garamov',
  'corvin_garamov'
]));

const CASSIAN_PRIVILEGED_IDS = new Set([
  'cassian_garamov',
  'odran_voss',
  'eldar_garamov',
  'malakor_veil',
  'veiled_envoy'
]);

const SOVEREIGN_ORDER_AUTHORIZED_IDS = new Set([
  'eldar_garamov',
  'aliya_jamiyeva',
  'cedric_ravenshield',
  'odran_voss',
  'lucien_veyne',
  'ysabet_marlowe',
  'harlan_wycliffe',
  'kael_draven',
  'korvin_varga',
  'deren_kaust',
  'serella_garamov'
]);

export function isSpeakerMinorOrProtectedKin(speaker = {}) {
  const id = String(speaker?.id || '').toLowerCase();
  if (speaker?.minorLocked === true) return true;
  if (Number.isFinite(Number(speaker?.age)) && Number(speaker.age) < 18) return true;
  if (PROTECTED_KIN_OR_MINOR_IDS.has(id)) return true;
  return false;
}

export function isMatureDialogueAllowedForSpeaker(speaker = {}, requestedFlag = false) {
  if (requestedFlag !== true) return false;
  if (isSpeakerMinorOrProtectedKin(speaker)) return false;
  return true;
}

export function isGaramovHouseholdSpeaker(speaker = {}) {
  const id = String(speaker?.id || '').toLowerCase();
  const pid = String(speaker?.polityId || '').toLowerCase();
  return pid === 'garamov_domain' || GARAMOV_HOUSEHOLD_IDS.has(id);
}

export function canSpeakerSeeDomainInternals(packet = {}) {
  const speaker = packet?.speaker || {};
  if (packet?.epistemicContext?.canSeeDomainInternals === true) return true;
  if (isGaramovHouseholdSpeaker(speaker)) return true;
  if (Number(packet?.epistemicContext?.spyOnGaramov || 0) >= 45) return true;
  return false;
}

export function canSpeakerKnowCassianSecret(packet = {}) {
  const speakerId = String(packet?.speaker?.id || '').toLowerCase();
  if (CASSIAN_PRIVILEGED_IDS.has(speakerId)) return true;
  if (packet?.worldContext?.veiledCourtExposed === true) return true;
  const attached = normalizeAttachedEvidenceList(packet?.attachedEvidence);
  if (attached.some(item => /cassian|veiled/i.test(item))) return true;
  const secrets = Array.isArray(packet?.epistemicContext?.personalSecrets) ? packet.epistemicContext.personalSecrets : [];
  if (secrets.some(s => /cassian|veiled/i.test(typeof s === 'string' ? s : `${s?.summary || ''} ${s?.eventId || ''}`))) return true;
  return false;
}

export function canSpeakerProposeSovereignOrders(speaker = {}) {
  if (isSpeakerMinorOrProtectedKin(speaker)) return false;
  const id = String(speaker?.id || '').toLowerCase();
  const role = String(speaker?.role || '').toLowerCase();
  if (id === 'edran_thalen' || role === 'academy_headmaster') return false;
  if (SOVEREIGN_ORDER_AUTHORIZED_IDS.has(id)) return true;
  const roleTitle = `${speaker?.role || ''} ${speaker?.title || ''}`.toLowerCase();
  return /\b(elector|king|queen|emperor|empress|duke|duchess|count|countess|margrave|archprelate|chancellor|marshal|commander|captain|envoy|ambassador|steward|warden|seneschal|spymaster|khan|khagan|jarl)\b/.test(roleTitle);
}

export function normalizeAttachedEvidenceList(attachedEvidence = []) {
  if (!Array.isArray(attachedEvidence) || !attachedEvidence.length) return [];
  return attachedEvidence
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const title = item.title || item.name || item.id || 'Evidence Record';
        const body = item.summary || item.entry || item.text || '';
        return body ? `${title}: ${String(body).slice(0, 220)}` : String(title);
      }
      return '';
    })
    .filter(Boolean);
}

export function buildFirewallSystemGuardrails(packet = {}) {
  const speaker = packet?.speaker || {};
  const allowMature = isMatureDialogueAllowedForSpeaker(speaker, packet?.matureDialogue === true);
  const cassianKnown = canSpeakerKnowCassianSecret(packet);
  const lines = [
    `PROTAGONIST CANON (NON-NEGOTIABLE): ${ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT}`,
    'CANON GUARDRAILS: Aurevannis is the sole canonical capital of the Ashen Empire. Eldar Garamov is the sovereign Grand Duke of the 18,240 km2 Garamov Domain inside Garam (closed 565 km frontier, 1,000 sworn Black Banner, 200 active central cadre on Day 1). 4 of 7 Electors confer High Throne recognition. The Deep Reach is a lawful subsurface engineering and logistics service under Eldar and Korvin Varga, never a criminal syndicate.',
    cassianKnown
      ? 'SECRECY BOUNDARY: You have direct awareness or presented evidence regarding Lord Cassian / Veiled Court activity; answer strictly within your character motive and proven evidence.'
      : 'SECRECY BOUNDARY: Do NOT mention or speculate about any secret Veiled Court collusion by Lord Cassian; you have zero verified knowledge of any such conspiracy.',
    allowMature
      ? 'Adult consensual intimacy may be described in character. Strictly respect consent, boundaries, and provider rules.'
      : 'Keep intimacy strictly non-explicit. Never initiate or accept explicit sexual content.'
  ];
  return lines.join('\n');
}

export function buildFirewallWorldSnapshot(packet = {}) {
  const world = packet?.worldContext || {};
  const day = world.day || 1;
  const season = world.season || 'Late Autumn';
  if (canSpeakerSeeDomainInternals(packet)) {
    return `WORLD SNAPSHOT (AUTHORIZED DOMAIN ACCESS): Day ${day} (${season}) | Domain Treasury ${world.treasurySM ?? 38500} SM | Domain Granary ${world.grainStoresT ?? 1900}t | Black Banner Ready: ${world.blackBannerReady ?? 200}/1000`;
  }
  return `WORLD SNAPSHOT (PUBLIC HORIZON ONLY — DOMAIN VAULT/GRANARY/MUSTERS ARE PRIVATE): Day ${day} (${season}). You do NOT know House Garamov's private treasury balance, exact granary tonnage, or internal Black Banner deployment numbers unless Eldar explicitly tells you.`;
}

export function serializeEpistemicContextBlock(epistemicContext = null) {
  if (!epistemicContext || typeof epistemicContext !== 'object') return '';
  const parts = [];
  const fmt = (arr, max = 4) => (Array.isArray(arr) ? arr : [])
    .slice(0, max)
    .map(item => (typeof item === 'string' ? item : (item?.summary || item?.title || '')))
    .filter(Boolean);

  const facts = fmt(epistemicContext.verifiedFacts || epistemicContext.knownFacts, 5);
  const rumors = fmt(epistemicContext.unverifiedRumors || epistemicContext.knownRumors, 3);
  const secrets = fmt(epistemicContext.personalSecrets || epistemicContext.knownSecrets, 3);
  if (facts.length) parts.push(`VERIFIED KNOWN FACTS:\n- ${facts.join('\n- ')}`);
  if (rumors.length) parts.push(`UNVERIFIED RUMORS (TREAT WITH SKEPTICISM):\n- ${rumors.join('\n- ')}`);
  if (secrets.length) parts.push(`PRIVATE SECRETS KNOWN TO SPEAKER:\n- ${secrets.join('\n- ')}`);
  if (epistemicContext.epistemicUncertainty) {
    const unc = epistemicContext.epistemicUncertainty;
    const uncText = typeof unc === 'string'
      ? unc
      : (unc.summary || unc.note || unc.reason || JSON.stringify(unc));
    parts.push(`EPISTEMIC UNCERTAINTY: ${String(uncText).slice(0, 220)}`);
  }
  if (epistemicContext.localSeatCondition) {
    const sc = epistemicContext.localSeatCondition;
    const label = typeof sc === 'string' ? sc : `${sc.name || sc.id || 'Seat'}: ${sc.summary || sc.status || JSON.stringify(sc).slice(0, 140)}`;
    parts.push(`LOCAL SEAT CONDITION: ${label}`);
  }
  return parts.join('\n');
}
