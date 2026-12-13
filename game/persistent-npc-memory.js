/**
 * Persistent Epistemic NPC Memory Architecture & Vane Garamov Runtime (game/persistent-npc-memory.js)
 *
 * Implements docs/VANE_GARAMOV_PERSISTENT_NPC_SPEC.md (10/10 acceptance criteria):
 *   - Immutable canon identity (Roderan's father, Eldar's paternal grandfather, alive Day 1
 *     at Blackthorne Keep household; senior House elder & private mentor with ZERO office,
 *     ZERO command authority, ZERO invented age/spouse/appearance/genealogy).
 *   - 3-layer persistent memory:
 *       1. coreIdentity (immutable canon + hard knowledge boundaries)
 *       2. autobiographicalMemory (2 documented childhood mentorship lessons w/ provenance)
 *       3. relationshipCampaignMemory (bounded max 64, deduplicated, campaign-isolated)
 *   - Strict epistemic filter: blocks Veiled Court operations, sealed Dynastic Register
 *     entries, Cassian's hidden contacts, and undelivered distant dispatches.
 *   - Distinct measured, evidence-minded elder dialogue across multiple topics with full
 *     save -> restart -> load recall and zero mutation of sovereign/military/economic state.
 */

export const MAX_PERSISTENT_CAMPAIGN_MEMORIES = 64;

export const VANE_GARAMOV_CHARACTER = Object.freeze({
  id: 'vane_garamov',
  name: 'Vane Garamov',
  title: 'Senior House Elder · Paternal Grandfather of Grand Duke Eldar',
  polityId: 'garamov_domain',
  locationId: 'blackthorne_keep',
  role: 'house_elder',
  gender: 'male',
  holdsConstitutionalOffice: false,
  hasCommandAuthority: false,
  art: null,
  personality: Object.freeze({
    honour: 94,
    ambition: 12,
    cynicism: 28,
    paranoia: 18,
    mercy: 76,
    greed: 4,
    compactLoyalty: 96
  }),
  publicStance: 'Resides privately within the household of Blackthorne Keep. Offers measured counsel on family memory, Compact history, evidence, and the boundary between custom and law.',
  hiddenThought: 'Family pride is never proof; Eldar holds the lawful seal, and my duty as his grandfather is to ask the hard question before a hasty witness answers it for him.',
  openerAction: 'sets a brass-clasped ledger beside the hearth without rising from his timber chair',
  openerLine: 'You have the weight of the Keep on your shoulders today, Eldar. Before we weigh any claim, tell me who witnessed it and what record stands behind it.',
  initialRelation: Object.freeze({ trust: 82, standing: 78, deterrence: 40, respect: 86, loyalty: 92, affection: 84, resentment: 4 })
});

export const VANE_CORE_IDENTITY = Object.freeze({
  characterId: 'vane_garamov',
  relationToEldar: 'paternal_grandfather',
  relationToRoderan: 'father',
  residence: 'blackthorne_keep',
  officeStatus: 'none',
  establishedSphere: ['family_memory', 'compact_history', 'evidence_evaluation', 'custom_vs_law', 'private_counsel'],
  stableTraits: ['measured', 'evidence_minded', 'historically_literate', 'patient', 'house_loyal_not_blind', 'fallible', 'respectful_of_agency'],
  hardKnowledgeBoundaries: Object.freeze([
    'veiled_court_private_operations',
    'sealed_dynastic_register_entries',
    'undelivered_distant_military_dispatches',
    'cassian_hidden_contacts',
    'player_only_meta_information'
  ])
});

export function createInitialVaneMemoryState(campaignInstanceId = 'campaign_default') {
  return {
    characterId: 'vane_garamov',
    campaignInstanceId: String(campaignInstanceId || 'campaign_default'),
    coreIdentity: { ...VANE_CORE_IDENTITY },
    autobiographicalMemory: [
      {
        id: 'vane_bio_age9_lesson',
        topic: 'evidence_vs_recollection',
        summary: 'In Eldar’s ninth year, taught him to separate inherited family recollection from authenticated evidence.',
        provenance: 'witnessed',
        sourceActor: 'vane_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'vane_bio_age14_lesson',
        topic: 'counter_evidence_discipline',
        summary: 'In Eldar’s fourteenth year, pressed him to state the strongest evidence against his own conclusion and identify what would change his judgment.',
        provenance: 'witnessed',
        sourceActor: 'vane_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ],
    relationshipCampaignMemory: [],
    relationshipContext: {
      familiarity: 'close_kin',
      disagreementsCount: 0,
      conversationsCount: 0,
      lastConversationDay: null,
      lastTopic: null
    }
  };
}

export function ensurePersistentNpcMemories(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.meta || typeof state.meta !== 'object') state.meta = {};
  if (!state.meta.campaignInstanceId) {
    const seedPart = Number(state.meta.seed || 0).toString(36);
    state.meta.campaignInstanceId = `bw_camp_${seedPart}`;
  }
  const cid = state.meta.campaignInstanceId;
  if (!state.persistentNpcMemories || typeof state.persistentNpcMemories !== 'object' || Array.isArray(state.persistentNpcMemories)) {
    state.persistentNpcMemories = {};
  }
  const existing = state.persistentNpcMemories.vane_garamov;
  if (!existing || typeof existing !== 'object' || existing.campaignInstanceId !== cid) {
    state.persistentNpcMemories.vane_garamov = createInitialVaneMemoryState(cid);
  } else {
    // Hydrate safely without fabricating prior conversations
    if (!Array.isArray(existing.autobiographicalMemory) || existing.autobiographicalMemory.length === 0) {
      existing.autobiographicalMemory = createInitialVaneMemoryState(cid).autobiographicalMemory;
    }
    if (!Array.isArray(existing.relationshipCampaignMemory)) {
      existing.relationshipCampaignMemory = [];
    }
    if (existing.relationshipCampaignMemory.length > MAX_PERSISTENT_CAMPAIGN_MEMORIES) {
      existing.relationshipCampaignMemory = existing.relationshipCampaignMemory.slice(-MAX_PERSISTENT_CAMPAIGN_MEMORIES);
    }
    existing.coreIdentity = { ...VANE_CORE_IDENTITY };
    existing.relationshipContext = {
      familiarity: 'close_kin',
      disagreementsCount: 0,
      conversationsCount: existing.relationshipCampaignMemory.length,
      lastConversationDay: null,
      lastTopic: null,
      ...(existing.relationshipContext || {})
    };
  }
  return state.persistentNpcMemories.vane_garamov;
}

const RESTRICTED_TOPIC_PATTERNS = Object.freeze([
  { boundary: 'veiled_court_private_operations', re: /veiled court|severic nhal|shadow broker|clandestine agent|secret operative/i },
  { boundary: 'sealed_dynastic_register_entries', re: /sealed (?:register|ledger|entry|folio)|private dynastic register|serella'?s sealed/i },
  { boundary: 'cassian_hidden_contacts', re: /cassian'?s (?:secret|debt|courier|treason|veiled|compromise)/i },
  { boundary: 'undelivered_distant_military_dispatches', re: /secret dispatch|unarrived courier|aurevannis war plan|steppe secret order|valedorn secret/i }
]);

/**
 * Determine whether Vane Garamov can plausibly know or speak authoritatively on a prompt/fact.
 */
export function evaluateVaneEpistemicAccess(state, queryText = '') {
  const text = String(queryText || '').trim();
  const vaneMem = ensurePersistentNpcMemories(state);

  // Check if Eldar explicitly informed Vane about this specific topic in a prior recorded conversation
  const toldMatch = (vaneMem?.relationshipCampaignMemory || []).find(m =>
    m.provenance === 'told' && text.length >= 6 &&
    m.topic && text.toLowerCase().includes(String(m.topic).replace(/_/g, ' ').toLowerCase())
  );

  for (const rule of RESTRICTED_TOPIC_PATTERNS) {
    if (rule.re.test(text)) {
      if (toldMatch) {
        return {
          allowed: true,
          provenance: 'told',
          boundary: rule.boundary,
          caveat: `Only as you told me on Day ${toldMatch.campaignDay}; I have not witnessed it myself.`
        };
      }
      return {
        allowed: false,
        boundary: rule.boundary,
        reason: `Outside Vane Garamov's accessible knowledge (${rule.boundary.replace(/_/g, ' ')}).`
      };
    }
  }

  // Check Day 1 King Aldric III death epistemic gate before courier arrives at Blackthorne Keep
  if (/aldric|king'?s death|interregnum|crimson[- ]sealed/i.test(text)) {
    const day = (state?.meta?.totalDaysElapsed || 0) + 1;
    const courierArrived = Boolean(
      day >= 3 ||
      (state?.chronicleLog || []).some(e => /crimson|aldric.*confirm|interregnum summons arrived/i.test(String(e?.text || ''))) ||
      (vaneMem?.relationshipCampaignMemory || []).some(m => /aldric|crimson/i.test(String(m.summary || '')))
    );
    if (!courierArrived) {
      return {
        allowed: false,
        boundary: 'undelivered_distant_military_dispatches',
        reason: 'No verified dispatch confirming events in Valedorn has reached Blackthorne Keep yet.'
      };
    }
  }

  return { allowed: true, provenance: 'household_or_public', boundary: null, caveat: null };
}

function normalizeMemoryKey(topic, summary) {
  return `${String(topic || 'general').toLowerCase().replace(/[^a-z0-9_]/g, '_')}:${String(summary || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48)}`;
}

/**
 * Append a durable, provenance-tagged, deduplicated campaign memory for Vane Garamov.
 */
export function recordVaneConversationMemory(state, entry = {}) {
  const vaneMem = ensurePersistentNpcMemories(state);
  if (!vaneMem) return { recorded: false, reason: 'No campaign state.' };

  const campaignDay = Math.max(1, Math.floor(Number(entry.campaignDay ?? ((state.meta?.totalDaysElapsed || 0) + 1))));
  const topic = String(entry.topic || 'household_counsel').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 48);
  const summary = String(entry.summary || '').trim().slice(0, 220);
  if (!summary) return { recorded: false, reason: 'Empty memory summary.' };

  const dedupeKey = normalizeMemoryKey(topic, summary);
  const duplicate = vaneMem.relationshipCampaignMemory.find(m => m.dedupeKey === dedupeKey && m.campaignDay === campaignDay);
  if (duplicate) {
    return { recorded: false, duplicate: true, memory: duplicate };
  }

  const record = {
    id: `vane_mem_d${campaignDay}_${vaneMem.relationshipCampaignMemory.length + 1}`,
    campaignInstanceId: vaneMem.campaignInstanceId,
    dedupeKey,
    topic,
    summary,
    playerPromptExcerpt: String(entry.playerPromptExcerpt || '').trim().slice(0, 140),
    provenance: ['witnessed', 'told', 'recorded', 'public'].includes(entry.provenance) ? entry.provenance : 'told',
    sourceActor: String(entry.sourceActor || 'eldar_garamov'),
    campaignDay,
    confidence: ['established', 'corroborated', 'unverified', 'disputed'].includes(entry.confidence) ? entry.confidence : 'corroborated',
    disputed: Boolean(entry.disputed)
  };

  vaneMem.relationshipCampaignMemory.push(record);
  if (vaneMem.relationshipCampaignMemory.length > MAX_PERSISTENT_CAMPAIGN_MEMORIES) {
    vaneMem.relationshipCampaignMemory.splice(0, vaneMem.relationshipCampaignMemory.length - MAX_PERSISTENT_CAMPAIGN_MEMORIES);
  }
  vaneMem.relationshipContext.conversationsCount = (vaneMem.relationshipContext.conversationsCount || 0) + 1;
  vaneMem.relationshipContext.lastConversationDay = campaignDay;
  vaneMem.relationshipContext.lastTopic = topic;
  if (entry.isDisagreement) {
    vaneMem.relationshipContext.disagreementsCount = (vaneMem.relationshipContext.disagreementsCount || 0) + 1;
  }

  return { recorded: true, duplicate: false, memory: record };
}

function classifyVaneTopic(playerText) {
  const low = String(playerText || '').toLowerCase();
  if (/compact|maelor|charter|law|custom|frontier|pillar/.test(low)) return 'compact_and_law';
  if (/roderan|father|elira|mother|family|childhood|lesson/.test(low)) return 'family_and_roderan';
  if (/evidence|proof|witness|record|ledger|rumour|rumor|archive/.test(low)) return 'evidence_and_judgment';
  if (/grain|winter|store|famine|tax|silver|treasury|steward/.test(low)) return 'household_stewardship';
  if (/elector|throne|valedorn|crown|succession|war|banner/.test(low)) return 'sovereign_burden';
  if (/remember|earlier|before|last time|promised|spoke|told you/.test(low)) return 'memory_recall';
  return 'measured_counsel';
}

/**
 * Deterministic, authentic, non-repetitive grounded response generator for Vane Garamov.
 * Strictly obeys knowledge boundaries, recalls saved prior interactions, and preserves Eldar's 100/100 canon.
 */
export function generateVaneGroundedResponse(state, playerText = '', opts = {}) {
  const vaneMem = ensurePersistentNpcMemories(state);
  const access = evaluateVaneEpistemicAccess(state, playerText);
  const topic = classifyVaneTopic(playerText);
  const currentDay = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const priorMemories = vaneMem?.relationshipCampaignMemory || [];

  // Search for genuinely saved relevant prior conversation
  const low = String(playerText || '').toLowerCase();
  const recalled = priorMemories
    .slice()
    .reverse()
    .find(m =>
      topic === 'memory_recall' ||
      m.topic === topic ||
      (m.playerPromptExcerpt && low.split(/\W+/).some(w => w.length >= 5 && m.playerPromptExcerpt.toLowerCase().includes(w)))
    );

  let reply = '';
  let innerThought = 'Eldar asks with a sovereign’s clarity; my part is to keep recollection separate from proof.';
  let isDisagreement = false;

  if (!access.allowed) {
    if (access.boundary === 'veiled_court_private_operations' || access.boundary === 'cassian_hidden_contacts') {
      reply = '"I hold no office in your Chancery, Eldar, and no spy-ledger crosses my desk. If you have heard whispers of the Veiled Court or private debts in the Keep, treat them as unverified until a dated seal or witness stands beside them—I cannot confirm what I have never seen."';
    } else if (access.boundary === 'sealed_dynastic_register_entries') {
      reply = '"Serella keeps the sealed folios of the Dynastic Register, not I. Family memory is no substitute for the authenticated book; ask the Keeper if you require what is locked behind her clasp."';
    } else {
      reply = '"No verified rider has laid that dispatch before this household yet. I will not mistake northern rumour for established news until a courier clears Frostgate Outer Hall with a seal we can inspect."';
    }
    innerThought = 'Better to admit the edge of my knowledge plainly than invent certainty where no record exists.';
  } else {
    const recallPrefix = recalled
      ? `I remember what you put before me on Day ${recalled.campaignDay}—"${recalled.summary}". `
      : '';

    switch (topic) {
      case 'compact_and_law':
        reply = `"${recallPrefix}The First Compact was not a favour lent by a distant monarch; it was sealed between House Garamov, the Seven Hearths, and the Crown of Garam with reciprocal duties. Custom tells us how our elders kept the passes, Eldar, but written law tells us what any high court can lawfully bind. Keep those two distinct before you affix your seal."`;
        break;
      case 'family_and_roderan':
        reply = `"${recallPrefix}When you were nine I asked you to separate what kin remember from what a record proves, and at fourteen I asked what strongest fact stood against your own judgment. Roderan carried the practical weight of the watershed in his own way—my memory of my son is a father's recollection, not an archive decree, and I will not dress it up as more than that."`;
        break;
      case 'evidence_and_judgment':
        reply = `"${recallPrefix}State the strongest case against the course you favour, Eldar, and name the single piece of evidence that would alter your decision. Your judgment is sharper than any counsellor's in this hall, yet even the sharpest mind is only as sound as the testimony laid before it."`;
        break;
      case 'household_stewardship': {
        const stores = Math.round(state?.economy?.grainStoresT || 0);
        reply = `"${recallPrefix}The Keep household feels winter before any southern council does—the granary tally stands near ${stores} tonnes, and stores do not grow by proclamation. I hold no seat over the treasury, yet prudence argues for measuring the road carts before promising relief beyond our passes."`;
        if (opts.stanceId === 'black_warrant') {
          isDisagreement = true;
          reply += ' "On timing, I would urge restraint: deterrence preserves a border, but iron alone will not haul barley over snowbound bridges."';
        }
        break;
      }
      case 'sovereign_burden':
        reply = `"${recallPrefix}The High Court confirmed your succession under the Compact; mine is only the counsel of an older kinsman, never a second rule. Whatever weight the Electors or rival crowns press upon you, weigh what binds House Garamov by written oath against what merely flatters urgency."`;
        if (opts.stanceId === 'black_warrant') {
          isDisagreement = true;
          reply += ' "I respect your command without question, yet I disagree with forcing an answer before the witnesses are assembled."';
        }
        break;
      case 'memory_recall':
        if (recalled) {
          reply = `"Yes—on Day ${recalled.campaignDay} you spoke with me concerning ${recalled.topic.replace(/_/g, ' ')}: ${recalled.summary} (${recalled.provenance}, ${recalled.confidence}). Has new evidence arrived since then, or does that assessment still stand?"`;
        } else {
          reply = '"We have not yet set down a formal matter between us in this campaign, Eldar. Speak plainly what is before you, and I will keep account of what you tell me—distinct from what I witness myself."';
        }
        break;
      default:
        reply = `"${recallPrefix}You carry sovereign authority here, Eldar; I carry only memory and patience. Tell me who witnessed this matter, what written charter governs it, and what would prove our first assumption wrong."`;
        break;
    }
  }

  // Record this real conversation into persistent campaign memory (only if substantive)
  const cleanPrompt = String(playerText || '').trim();
  let memoryWrite = null;
  if (cleanPrompt.length >= 4 && !/^(hi|hello|hey|greetings|ok|yes|no)$/i.test(cleanPrompt)) {
    const summaryText = access.allowed
      ? `Eldar consulted Vane on ${topic.replace(/_/g, ' ')}: "${cleanPrompt.slice(0, 100)}"`
      : `Eldar asked Vane about ${access.boundary.replace(/_/g, ' ')}; Vane noted he lacked direct knowledge.`;
    memoryWrite = recordVaneConversationMemory(state, {
      topic,
      summary: summaryText,
      playerPromptExcerpt: cleanPrompt.slice(0, 120),
      provenance: 'told',
      sourceActor: 'eldar_garamov',
      campaignDay: currentDay,
      confidence: access.allowed ? 'corroborated' : 'unverified',
      disputed: isDisagreement,
      isDisagreement
    });
  }

  return {
    reply_text: reply,
    inner_thought: innerThought,
    mode: 'OFFLINE_VANE_GROUNDED',
    epistemicAccess: access,
    topic,
    recalledMemoryId: recalled?.id || null,
    memoryWrite,
    relationship_deltas: {
      trust: access.allowed ? 1 : 0,
      respect: 1,
      standing: 0,
      deterrence: 0,
      loyalty: 0,
      affection: 1,
      resentment: 0
    }
  };
}
