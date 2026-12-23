/**
 * Eldar's persistent decision / obligation ledger.
 * Records choices already applied by the campaign engine. It never applies
 * resources, relationship changes, evidence or time a second time.
 */
export const ELDAR_DECISION_LEDGER_VERSION = 1;
export const ELDAR_DECISION_LEDGER_LIMIT = 120;

const cleanText = (value, limit = 180) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit);
const finite = value => Number.isFinite(Number(value)) ? Number(value) : null;

function jsonCopy(value, limit = 12000) {
  if (value === undefined || value === null) return null;
  try {
    const copy = JSON.parse(JSON.stringify(value));
    const serialized = JSON.stringify(copy);
    return serialized.length <= limit ? copy : { truncated: true, preview: serialized.slice(0, limit) };
  } catch {
    return { unavailable: true };
  }
}

export function createInitialEldarDecisionLedger() {
  return { version: ELDAR_DECISION_LEDGER_VERSION, sequence: 0, entries: [] };
}

export function ensureEldarDecisionLedger(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  let ledger = state.politics.eldarDecisionLedger;
  if (!ledger || typeof ledger !== 'object' || ledger.version !== ELDAR_DECISION_LEDGER_VERSION) {
    ledger = state.politics.eldarDecisionLedger = createInitialEldarDecisionLedger();
  }
  if (!Number.isInteger(ledger.sequence) || ledger.sequence < 0) ledger.sequence = 0;
  if (!Array.isArray(ledger.entries)) ledger.entries = [];
  ledger.entries = ledger.entries.filter(entry => entry && typeof entry === 'object').slice(0, ELDAR_DECISION_LEDGER_LIMIT);
  return ledger;
}

function captureResourceEffects(effects = {}) {
  const scalarFields = [
    'treasurySM', 'grainStoresT', 'pendingGrainImportsT', 'honour', 'legality',
    'dread', 'mercy', 'bannerMorale', 'skillPoints', 'aliyaBond'
  ];
  const objectFields = [
    'settlementDelta', 'routeDelta', 'polityDelta', 'institutionDelta',
    'militaryDelta', 'siegeDelta', 'domainOperationDelta', 'independentCompanyDelta',
    'npcGoalDelta', 'warCampaignAction', 'spyBoost', 'delayParty',
    'cassianEvidence', 'regencyReview', 'blackfrostAction', 'authoredOutcome'
  ];
  const result = {};
  for (const field of scalarFields) {
    const value = finite(effects[field]);
    if (value !== null && value !== 0) result[field] = value;
  }
  for (const field of objectFields) {
    if (effects[field] !== undefined && effects[field] !== null) {
      result[field] = jsonCopy(effects[field]);
    }
  }
  const flagFields = ['exposeVeiledLead', 'boostElectorId', 'sealsEvidenceTag', 'cassianJudgment', 'cassianConfrontStance', 'veyraDecisionId'];
  for (const field of flagFields) {
    if (effects[field] !== undefined && effects[field] !== null && effects[field] !== false && effects[field] !== '') {
      result[field] = jsonCopy(effects[field], 2000);
    }
  }
  return result;
}

function captureKnowledge(effects = {}) {
  const participants = Array.isArray(effects.personalConsequence?.participants)
    ? effects.personalConsequence.participants
    : [];
  return participants.slice(0, 12).map(person => ({
    characterId: cleanText(person?.npcId, 64) || null,
    witnessedDirectly: person?.witnessedDirectly === true,
    kind: cleanText(person?.kind, 64) || null,
    epistemicStatus: cleanText(person?.epistemicStatus, 48) || 'unspecified',
    provenance: cleanText(person?.provenance, 180) || null,
    confidence: finite(person?.confidence),
    summary: cleanText(person?.summary, 220) || null,
    interpretation: cleanText(person?.interpretation, 220) || null
  }));
}

export function recordEldarDecision(state, { event, choice, day } = {}) {
  if (!event?.id || !choice?.id) return { recorded: false, reason: 'missing_event_or_choice' };
  const ledger = ensureEldarDecisionLedger(state);
  if (!ledger) return { recorded: false, reason: 'invalid_state' };
  const decisionId = 'eldar_decision:' + cleanText(event.id, 120) + ':' + cleanText(choice.id, 120);
  const existing = ledger.entries.find(entry => entry.id === decisionId);
  if (existing) return { recorded: false, duplicate: true, entry: existing };

  const effects = choice.effects || {};
  const npcDelta = effects.npcDelta && typeof effects.npcDelta === 'object'
    ? {
        characterId: cleanText(effects.npcDelta.id, 64) || null,
        trust: finite(effects.npcDelta.trust),
        standing: finite(effects.npcDelta.standing),
        respect: finite(effects.npcDelta.respect),
        loyalty: finite(effects.npcDelta.loyalty),
        affection: finite(effects.npcDelta.affection),
        deterrence: finite(effects.npcDelta.deterrence),
        fear: finite(effects.npcDelta.fear)
      }
    : null;
  const knowledge = captureKnowledge(effects);
  const entry = {
    id: decisionId,
    sequence: ++ledger.sequence,
    day: Math.max(1, Math.floor(Number(day) || 1)),
    actorId: 'eldar_garamov',
    eventId: cleanText(event.id, 120),
    eventTitle: cleanText(event.title, 180),
    domain: cleanText(event.authoredDomain || event.domain || event.category || 'campaign', 48),
    arcId: cleanText(event.chainId || '', 100) || null,
    stage: Number.isInteger(event.stage) ? event.stage : null,
    location: cleanText(event.location || state.logistics?.playerParty?.locationId || 'blackthorne_keep', 100),
    choiceId: cleanText(choice.id, 120),
    choiceLabel: cleanText(choice.label, 220),
    relationshipDelta: npcDelta,
    affectedCharacters: [...new Set([
      npcDelta?.characterId,
      ...knowledge.map(item => item.characterId)
    ].filter(Boolean))],
    knowledge,
    appliedEffects: captureResourceEffects(effects),
    chronicle: cleanText(effects.chronicle || (event.title + ': ' + choice.label), 260),
    recordedAfterResolution: true
  };
  ledger.entries.unshift(entry);
  if (ledger.entries.length > ELDAR_DECISION_LEDGER_LIMIT) {
    ledger.entries.length = ELDAR_DECISION_LEDGER_LIMIT;
  }
  return { recorded: true, entry };
}

export function getEldarDecisionLedger(state) {
  const ledger = ensureEldarDecisionLedger(state);
  return ledger ? { ...ledger, entries: ledger.entries.map(entry => ({ ...entry })) } : createInitialEldarDecisionLedger();
}
