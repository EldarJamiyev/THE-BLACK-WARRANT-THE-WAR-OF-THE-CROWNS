/**
 * Dedicated ES6 Module: Cognitive Dialogue Bridge (game/gemini-bridge.js)
 * Assembles character canon, 1,025-card verified facts, episodic memories,
 * and 4-axis RDR2 morality into structured literary responses.
 *
 * Operates 100% FREE & OFFLINE by default via the deterministic combinatorial
 * literary synthesis engine, while seamlessly connecting to POST /api/npc/converse
 * when running on localhost or when configured with an external proxy URL.
 */

import { storyCardBridge } from './story-card-bridge.js';
import { normalizeDialogueHistory, buildDialogueIdentity, requestedDialogueRoom, activeDialogueBoundary } from './dialogue-runtime.js';
import { getAdultDialogueEligibility } from './dynasty-romance.js';
import { GARAMOV_FAMILY_CHARACTERS } from './garamov-family-canon.js';
import { MARCH_RATES_KM_DAY } from './logistics.js';
import { CANON_SETTLEMENTS, resolveLocationId } from './canon-data.js';
import { getChronicleContextForEntity } from './chronicle-book.js';
import { ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT, ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT } from './eldar-sovereign-canon.js';
import { evaluateDiplomaticThresholds } from './npc-brain.js';
import { buildCharacterCognitiveIdentity } from './npc-dossiers.js';
import { formatCharacterLiteraryGuidance } from './character-literary-canon.js';
import { NATURAL_DIALOGUE_GUIDANCE, casualOfflineReply } from './dialogue-style.js';
import { getTogrulKaelPartnerReferenceReply } from './togrul-kael-brotherhood.js';
import {
  getDirectedRelationship,
  getNpcEpistemicView,
  isNpcMemoryVisible,
  evaluateCassianEvidence,
  evaluateVeyraGrainDistress
} from './living-realm.js';
import { resolveLocationGovernanceProfile } from './governed-continent.js';
import { getConcludedWarCededHoldings } from './territorial-engine.js';
import {
  GARAMOV_HOUSEHOLD_IDS,
  isMatureDialogueAllowedForSpeaker,
  buildFirewallSystemGuardrails,
  buildFirewallWorldSnapshot,
  serializeEpistemicContextBlock,
  canSpeakerProposeSovereignOrders
} from './epistemic-firewall.js';

const ENGINE_STORAGE_KEY = 'bw_ai_engine_settings_v1';

export const AI_ENGINE_PRESETS = Object.freeze({
  auto: {
    id: 'auto',
    label: 'Smart Auto (Best -> Next -> Unlimited Local)',
    baseUrl: '',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    needsKey: false,
    badge: 'LIVE_OPENROUTER'
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter ($0 Free Open-Weights Rotation)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    needsKey: true,
    badge: 'LIVE_OPENROUTER'
  },
  openrouter_roleplay: {
    id: 'openrouter_roleplay',
    label: 'OR Roleplay / Custom Slug (2-3s Uncensored)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'cognitivecomputations/dolphin-mistral-24b-venice-edition',
    needsKey: true,
    badge: 'LIVE_OPENROUTER'
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama Unlimited Local (http://localhost:11434/v1 · dolphin-mistral:7b)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'dolphin-mistral:7b',
    needsKey: false,
    badge: 'LIVE_LOCAL'
  },
  locally_uncensored: {
    id: 'locally_uncensored',
    label: 'Locally Uncensored (http://localhost:8129/v1 · Qwen 3.5 9B Abliterated)',
    baseUrl: 'http://localhost:8129/v1',
    model: 'qwen-3.5-9b-abliterated',
    needsKey: false,
    badge: 'LIVE_LOCAL'
  },
  koboldcpp: {
    id: 'koboldcpp',
    label: 'KoboldCpp Local (http://localhost:5001/v1)',
    baseUrl: 'http://localhost:5001/v1',
    model: 'koboldcpp',
    needsKey: false,
    badge: 'LIVE_LOCAL'
  },
  groq: {
    id: 'groq',
    label: 'Groq Fast Open-Weights',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-120b',
    needsKey: true,
    badge: 'LIVE_GROQ'
  },
  mistral: {
    id: 'mistral',
    label: 'Mistral AI Backup',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest',
    needsKey: true,
    badge: 'LIVE_MISTRAL'
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini Fallback',
    baseUrl: '',
    model: 'gemini-3-flash-preview',
    needsKey: true,
    badge: 'LIVE_GEMINI'
  },
  custom: {
    id: 'custom',
    label: 'Custom OpenAI-Compatible Endpoint',
    baseUrl: 'http://localhost:8000/v1',
    model: 'local-model',
    needsKey: false,
    badge: 'LIVE_OPENAI_COMPAT'
  },
  offline: {
    id: 'offline',
    label: '100% Offline Built-In Engine',
    baseUrl: '',
    model: 'offline-deterministic',
    needsKey: false,
    badge: 'OFFLINE_FALLBACK'
  }
});

export const OPENROUTER_FREE_MODEL_CHOICES = Object.freeze([
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'recursive/flint-v1.1:free',
  'google/gemma-4-26b-a4b-it:free',
  'openrouter/free'
]);

export const OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS = Object.freeze([
  'cognitivecomputations/dolphin-mistral-24b-venice-edition',
  'thedrummer/cydonia-24b-v4.1',
  'gryphe/mythomax-l2-13b',
  'nousresearch/hermes-4-405b',
  ...OPENROUTER_FREE_MODEL_CHOICES
]);

const bridgeConfig = {
  mode: 'offline_local', // 'offline_local' | 'external_endpoint'
  endpointUrl: null,
  model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  timeoutMs: 42000,
  lastModeBadge: 'OFFLINE_FALLBACK',
  lastProvider: 'offline',
  serverProviders: null,
  localEngines: null
};

// Security invariant: raw provider API keys are kept in volatile page memory only
// and are NEVER written to browser localStorage or embedded in rendered HTML.
let sessionApiKey = '';

export function clearSessionAIApiKey() {
  sessionApiKey = '';
  const current = getAIEngineSettings();
  const sp = bridgeConfig.serverProviders || {};
  const hasServerProvider = Boolean(sp.openrouter || sp.groq || sp.gemini || sp.mistral || sp.ollama || sp.locallyUncensored || sp.custom);
  if (current.preset !== 'offline' && !hasServerProvider && !current.baseUrl) {
    configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
    bridgeConfig.lastModeBadge = 'OFFLINE_FALLBACK';
    bridgeConfig.lastProvider = 'offline';
  }
  return getGeminiBridgeStatus();
}

function sanitizePersistedEngineSettings(obj = {}) {
  const src = (obj && typeof obj === 'object') ? obj : {};
  return {
    preset: typeof src.preset === 'string' && src.preset.trim() ? src.preset.trim() : 'auto',
    baseUrl: typeof src.baseUrl === 'string' ? src.baseUrl.trim() : '',
    model: typeof src.model === 'string' && src.model.trim()
      ? src.model.trim()
      : (bridgeConfig.model || OPENROUTER_FREE_MODEL_CHOICES[0]),
    openrouterCustomModel: typeof src.openrouterCustomModel === 'string' && src.openrouterCustomModel.trim()
      ? src.openrouterCustomModel.trim()
      : 'cognitivecomputations/dolphin-mistral-24b-venice-edition',
    matureDialogue: src.matureDialogue === true,
    strictEndpoint: Boolean(src.strictEndpoint)
  };
}

export function getAIEngineSettings() {
  const def = {
    preset: 'auto',
    baseUrl: '',
    model: bridgeConfig.model || OPENROUTER_FREE_MODEL_CHOICES[0],
    openrouterCustomModel: 'cognitivecomputations/dolphin-mistral-24b-venice-edition',
    matureDialogue: false,
    strictEndpoint: false
  };
  let stored = def;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(ENGINE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          stored = sanitizePersistedEngineSettings({ ...def, ...parsed });
          // Scrub any legacy persisted apiKey from localStorage immediately.
          if (Object.prototype.hasOwnProperty.call(parsed, 'apiKey')) {
            try {
              window.localStorage.setItem(ENGINE_STORAGE_KEY, JSON.stringify(stored));
            } catch {}
          }
        }
      }
    } catch {}
  }
  return {
    ...stored,
    apiKey: sessionApiKey,
    hasSessionApiKey: Boolean(sessionApiKey),
    apiKeyStorageMode: sessionApiKey ? 'memory_only' : 'server_env_or_none'
  };
}

export function saveAIEngineSettings(next = {}) {
  const patch = (next && typeof next === 'object') ? next : {};
  if (patch.clearApiKey === true) {
    sessionApiKey = '';
  } else if (Object.prototype.hasOwnProperty.call(patch, 'apiKey')) {
    sessionApiKey = String(patch.apiKey || '').trim();
  }
  const current = getAIEngineSettings();
  const persistable = sanitizePersistedEngineSettings({
    preset: patch.preset !== undefined ? patch.preset : current.preset,
    baseUrl: patch.baseUrl !== undefined ? patch.baseUrl : current.baseUrl,
    model: patch.model !== undefined ? patch.model : current.model,
    openrouterCustomModel: patch.openrouterCustomModel !== undefined ? patch.openrouterCustomModel : current.openrouterCustomModel,
    matureDialogue: patch.matureDialogue !== undefined ? patch.matureDialogue : current.matureDialogue,
    strictEndpoint: patch.strictEndpoint !== undefined ? patch.strictEndpoint : current.strictEndpoint
  });
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(ENGINE_STORAGE_KEY, JSON.stringify(persistable));
    } catch {}
  }
  const merged = {
    ...persistable,
    apiKey: sessionApiKey
  };
  if (merged.preset === 'offline') {
    configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
    bridgeConfig.lastModeBadge = 'OFFLINE_FALLBACK';
    bridgeConfig.lastProvider = 'offline';
  } else {
    const p = AI_ENGINE_PRESETS[merged.preset] || AI_ENGINE_PRESETS.auto;
    const sp = bridgeConfig.serverProviders || {};
    const hasServerProvider = Boolean(sp.openrouter || sp.groq || sp.gemini || sp.mistral || sp.ollama || sp.locallyUncensored || sp.custom);
    const hasAnyConfigured = hasServerProvider || Boolean(merged.apiKey) || Boolean(merged.baseUrl);
    bridgeConfig.model = merged.model || p.model;
    if (!hasAnyConfigured) {
      configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
      bridgeConfig.lastModeBadge = 'OFFLINE_FALLBACK';
      bridgeConfig.lastProvider = 'offline';
    } else {
      bridgeConfig.lastModeBadge = p.badge;
      if (typeof window !== 'undefined' && (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1')) {
        configureGeminiBridge({ endpointUrl: '/api/npc/converse', model: bridgeConfig.model });
      } else if (merged.baseUrl) {
        configureGeminiBridge({ endpointUrl: merged.baseUrl, model: bridgeConfig.model });
      }
    }
  }
  return getGeminiBridgeStatus();
}

export function configureGeminiBridge(opts = {}) {
  if (opts.endpointUrl && typeof opts.endpointUrl === 'string') {
    bridgeConfig.endpointUrl = opts.endpointUrl.trim();
    bridgeConfig.mode = 'external_endpoint';
  } else if (opts.mode === 'offline_local' || opts.endpointUrl === null) {
    bridgeConfig.endpointUrl = null;
    bridgeConfig.mode = 'offline_local';
  }
  if (opts.model) bridgeConfig.model = String(opts.model);
  if (Number.isFinite(opts.timeoutMs)) bridgeConfig.timeoutMs = Math.max(1500, opts.timeoutMs);
  return getGeminiBridgeStatus();
}

export async function probeLiveCognitiveProxy() {
  const userCfg = getAIEngineSettings();
  if (userCfg.preset === 'offline') {
    configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
    bridgeConfig.lastModeBadge = 'OFFLINE_FALLBACK';
    return getGeminiBridgeStatus();
  }
  if (typeof window === 'undefined' || typeof fetch !== 'function') return getGeminiBridgeStatus();
  const host = window.location?.hostname || '';
  if (host === 'localhost' || host === '127.0.0.1') {
    try {
      const res = await fetch('/api/cognitive-status', { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const info = await res.json();
        bridgeConfig.serverProviders = info?.providers || null;
        bridgeConfig.localEngines = info?.localEngines || null;
        const p = info?.providers || {};
        const hasLocalPreset = ['locally_uncensored', 'ollama', 'koboldcpp', 'custom'].includes(userCfg.preset) && userCfg.baseUrl;
        const hasAny = hasLocalPreset || Boolean(userCfg.apiKey) || (p.openrouter || p.groq || p.gemini || p.mistral || p.ollama || p.locallyUncensored || p.custom);
        if (hasAny) {
          const presetInfo = AI_ENGINE_PRESETS[userCfg.preset];
          const chosenModel = userCfg.model || info.activeModel || OPENROUTER_FREE_MODEL_CHOICES[0];
          configureGeminiBridge({ endpointUrl: '/api/npc/converse', model: chosenModel });
          bridgeConfig.lastModeBadge = (userCfg.preset !== 'auto' && presetInfo)
            ? presetInfo.badge
            : (info.activeBadge || (p.openrouter ? 'LIVE_OPENROUTER' : p.groq ? 'LIVE_GROQ' : p.mistral ? 'LIVE_MISTRAL' : 'LIVE_GEMINI'));
          bridgeConfig.lastProvider = userCfg.preset !== 'auto' ? userCfg.preset : (info.activeProvider || 'openrouter');
        }
      }
    } catch {
      // Static server without /api/cognitive-status
    }
  } else if (userCfg.baseUrl) {
    const presetInfo = AI_ENGINE_PRESETS[userCfg.preset] || AI_ENGINE_PRESETS.custom;
    configureGeminiBridge({ endpointUrl: userCfg.baseUrl, model: userCfg.model || presetInfo.model });
    bridgeConfig.lastModeBadge = presetInfo.badge;
  }
  return getGeminiBridgeStatus();
}

export function getGeminiBridgeStatus() {
  const runtimeCfg = (typeof window !== 'undefined' && window.__BLACK_WARRANT_GEMINI_CONFIG__) || null;
  const userCfg = getAIEngineSettings();
  const activeEndpoint = bridgeConfig.endpointUrl || runtimeCfg?.endpointUrl || null;
  const badge = userCfg.preset === 'offline'
    ? 'OFFLINE_FALLBACK'
    : (activeEndpoint ? bridgeConfig.lastModeBadge : 'OFFLINE_FALLBACK');
  return {
    mode: activeEndpoint && userCfg.preset !== 'offline' ? 'external_endpoint' : 'offline_local',
    modeBadge: badge,
    provider: activeEndpoint && userCfg.preset !== 'offline' ? bridgeConfig.lastProvider : 'offline',
    preset: userCfg.preset || 'auto',
    onlineConfigured: Boolean(activeEndpoint && userCfg.preset !== 'offline'),
    model: userCfg.model || runtimeCfg?.model || bridgeConfig.model,
    offlineGuaranteed: true,
    hasSessionApiKey: Boolean(sessionApiKey),
    credentialStorage: 'memory_only',
    serverProviders: bridgeConfig.serverProviders,
    localEngines: bridgeConfig.localEngines,
    indexedCards: storyCardBridge.cards.length || storyCardBridge.coreCards.length,
    label: (activeEndpoint && userCfg.preset !== 'offline')
      ? `[${badge.replace(/_/g, ' ')}] ${(userCfg.model || bridgeConfig.model || '').split('/').pop()}`
      : '[OFFLINE FALLBACK] 100% Offline Local Cognitive Engine'
  };
}

/**
 * Knowledge Fog-of-War Filter:
 * Events travel over ProvinceGraph via physical couriers (~55 km/day = 2.29 km/hr).
 * An NPC cannot know about a distant world event until courier travel time has elapsed
 * OR the player explicitly informs/presents evidence of it.
 */
export function filterKnownEventsForNPC(npcLocationId, simState, graph = null) {
  const events = Array.isArray(simState?.worldEvents) ? simState.worldEvents : [];
  if (!events.length) return [];
  const npcLoc = resolveLocationId(npcLocationId || 'blackthorne_keep');
  const currentHour = simState?.meta?.totalHoursElapsed || 0;
  const courierKmPerHour = (MARCH_RATES_KM_DAY?.courier || 55) / 24;

  return events.filter(ev => {
    const origin = resolveLocationId(ev.originNodeId || 'valedorn_city');
    if (origin === npcLoc || ev.globalBroadcast) return true;
    let distKm = 320;
    if (graph) {
      const route = graph.findPath(origin, npcLoc, { hasDomainPermit: true, forceViolation: true });
      if (route && Number.isFinite(route.totalKm)) distKm = route.totalKm;
      else {
        const a = graph.getNode(origin);
        const b = graph.getNode(npcLoc);
        if (a && b) distKm = Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 0.18);
      }
    }
    const requiredHours = Math.ceil(distKm / Math.max(1.5, courierKmPerHour));
    return (currentHour - (ev.timestampHour || 0)) >= requiredHours;
  });
}

const STORY_FLAG_VISIBILITY = Object.freeze({
  flag_seals_stage_3: 'public_proclamation',
  seals_dossier_published: 'public_proclamation',
  flag_blackfen_tolls_cleared: 'public_proclamation',
  flag_seals_stage_1: 'secret_inquiry',
  flag_seals_stage_2: 'secret_inquiry',
  cassian_confronted: 'domain_confidential',
  veiled_leak_sealed: 'domain_confidential'
});

function computeGaramovSpyExposureForSpeaker(resolvedChar, simState, knownEvents = []) {
  const pid = resolvedChar?.polityId || '';
  if (pid === 'garamov_domain' || GARAMOV_HOUSEHOLD_IDS.has(resolvedChar?.id)) return 100;
  const lr = simState?.livingRealm;
  const isIntelligenceActor = /spymaster|veiled|cipher|inquisit|chancellor/i.test(`${resolvedChar?.role || ''} ${resolvedChar?.title || ''}`);
  const espionageKnowledge = knownEvents.some(e => /cassian|veiled|blackthorne|muster|reservist/i.test(`${e.type || ''} ${e.title || ''} ${e.summary || ''}`));
  const baseConspiracy = Number(lr?.polityPolitics?.garamov_domain?.conspiracyPressure || 0);
  if (espionageKnowledge) return 60;
  if (isIntelligenceActor && baseConspiracy >= 40) return 48;
  return Number(simState?.roguery?.foreignPenetrationOnGaramov?.[pid] || 0);
}

/**
 * Assemble grounded structured prompt packet combining 1,019-card canon,
 * 3-tier per-NPC memories, Knowledge Fog-of-War, 4-axis morality, and live world state.
 */
export function buildCognitivePromptPacket({
  rewriteOf = null,
  character,
  npc,
  record,
  simState,
  graph = null,
  worldStateSummary,
  stance,
  stanceId,
  topic,
  topicLabel,
  playerPrompt = '',
  playerInput = '',
  attachedEvidence = [],
  rankedMemories = null,
  baselineReply = '',
  rpMode = 'say',
  mode,
  variationSeed = 0
}) {
  const resolvedChar = character || npc || {};
  const resolvedRecord = record || (resolvedChar?.id ? simState?.npcMemories?.[resolvedChar.id] : null) || null;
  record = resolvedRecord;
  const resolvedPrompt = playerPrompt || playerInput || '';
  const resolvedMode = rpMode || mode || 'say';
  const resolvedStanceId = stanceId || stance?.id || 'sovereign_law';
  const resolvedTopicLabel = topicLabel || topic?.label || '';

  const speakerId = resolvedChar?.id || '';
  const lr = simState?.livingRealm || null;
  const epistemicView = lr && speakerId
    ? getNpcEpistemicView(simState, speakerId)
    : { knownFacts: [], knownRumors: [], knownSecrets: [] };
  const knownEvents = filterKnownEventsForNPC(resolvedChar?.locationId, simState, graph);
  const spyOnGaramov = computeGaramovSpyExposureForSpeaker(resolvedChar, simState, knownEvents);
  const attachedCardIds = new Set((attachedEvidence || []).map(c => c?.id).filter(Boolean));
  const knownSecretsText = [
    ...(epistemicView.knownSecrets || []).map(s => `${s.eventId || ''} ${s.summary || ''}`),
    ...(attachedEvidence || []).map(c => `${c.title || ''} ${c.keys || ''}`)
  ].join(' ');

  const canonSnippets = storyCardBridge.getGroundedCanonSnippet(
    resolvedChar?.name || '',
    `${resolvedTopicLabel} ${resolvedPrompt}`,
    {
      npcId: speakerId,
      polityId: resolvedChar?.polityId || '',
      spyOnGaramov,
      attachedCardIds,
      knownSecretsText
    }
  );
  const eco = simState?.economy || {};
  const log = simState?.logistics?.blackBanner || {};
  const domForces = simState?.logistics?.domainForces || {};
  const pp = simState?.logistics?.playerParty || {};
  const mor = simState?.morality || {};
  const weather = simState?.weather || {};

  const isAnonymousSystemQuery = !speakerId && !resolvedChar?.polityId;
  const isGaramovInner = isAnonymousSystemQuery || GARAMOV_HOUSEHOLD_IDS.has(speakerId) || resolvedChar?.polityId === 'garamov_domain';
  const canSeeDomainInternals = isGaramovInner || spyOnGaramov >= 45;
  const canSeeFieldAttrition = isGaramovInner || pp.locationId === resolvedChar?.locationId || spyOnGaramov >= 55;

  const maxSafeFieldDays = weather.isWinter ? 18 : 30;
  const continuousFieldDays = Math.max(
    pp.continuousFieldDays || 0,
    pp.daysWithoutSupply || 0,
    simState?.logistics?.continuousFieldDays || 0
  );
  const stragglerAttritionTotal = Number(pp.stragglerAttritionTotal ?? simState?.logistics?.stragglerAttritionTotal ?? 0);
  const liveFieldWarning = canSeeFieldAttrition
    ? (pp.fieldAttritionWarning || simState?.logistics?.fieldAttritionWarning || (
      continuousFieldDays > maxSafeFieldDays
        ? `LOGISTICS ATTRITION WARNING: Black Banner has marched ${continuousFieldDays} days in the field without depot resupply (safe limit ${maxSafeFieldDays}d) — morale is dropping and stragglers are falling behind.`
        : null
    ))
    : null;

  const knownEventText = [
    ...knownEvents.map(e => `${e.title || ''} ${e.summary || ''} ${e.originNodeId || ''}`),
    ...(epistemicView.knownFacts || []).map(f => `${f.eventId || ''} ${f.summary || ''}`),
    ...(epistemicView.knownRumors || []).map(r => `${r.eventId || ''} ${r.summary || ''}`)
  ].join(' ').toLowerCase();
  const speakerNodeId = resolveLocationId(resolvedChar?.locationId || 'blackthorne_keep');

  // Sprint 2 Active Overland Sieges (strictly epistemic-filtered by distance/courier/garrison)
  const rawSieges = simState?.logistics?.activeSieges || {};
  const allActiveSieges = Object.values(rawSieges)
    .filter(sg => sg && sg.active !== false)
    .map(sg => ({
      settlementId: sg.settlementId,
      settlementName: sg.settlementName || sg.settlementId,
      daysElapsed: sg.daysElapsed || 1,
      defenderGranaryDays: sg.defenderGranaryDays ?? 24,
      timberSiegeWorksPct: sg.timberSiegeWorksPct ?? 0,
      wallIntegrityPct: sg.wallIntegrityPct ?? 92,
      defenderMoralePct: sg.defenderMoralePct ?? 84,
      assaultReady: Boolean(sg.assaultReady),
      status: sg.status || 'encircled'
    }));
  if (!allActiveSieges.length && simState?.logistics?.activeSiege?.settlementId) {
    const sg = simState.logistics.activeSiege;
    allActiveSieges.push({
      settlementId: sg.settlementId,
      settlementName: sg.settlementName || sg.settlementId,
      daysElapsed: sg.daysElapsed || 1,
      defenderGranaryDays: sg.defenderGranaryDays ?? 24,
      timberSiegeWorksPct: sg.timberSiegeWorksPct ?? 0,
      wallIntegrityPct: sg.wallIntegrityPct ?? 92,
      defenderMoralePct: sg.defenderMoralePct ?? 84,
      assaultReady: Boolean(sg.assaultReady),
      status: sg.status || 'encircled'
    });
  }
  const activeSieges = allActiveSieges.filter(sg => {
    if (isGaramovInner) return true;
    const sNode = resolveLocationId(sg.settlementId);
    if (sNode === speakerNodeId) return true;
    const sName = String(sg.settlementName || '').toLowerCase();
    return Boolean((sNode && knownEventText.includes(sNode.toLowerCase())) || (sName && knownEventText.includes(sName)));
  });

  // Sprint 2 Reservist Labor Penalty (-0% to -22%) — gated by Domain clearance or >= 45 spy exposure
  const rawReservistsCalled = Number(domForces.reservistsCalled ?? simState?.logistics?.reservistsCalled ?? 0);
  const rawLaborPenaltyPct = Number.isFinite(eco.activeLaborPenaltyPct) && eco.activeLaborPenaltyPct > 0
    ? Number(eco.activeLaborPenaltyPct)
    : Number(((Math.min(1800, Math.max(0, rawReservistsCalled)) / 1800) * 22).toFixed(1));
  const rawWeeklyLaborLossSM = Number(eco.weeklyLaborLossSM || 0);
  const reservistsCalled = canSeeDomainInternals ? rawReservistsCalled : null;
  const reservistLaborPenaltyPct = canSeeDomainInternals ? rawLaborPenaltyPct : null;
  const weeklyLaborLossSM = canSeeDomainInternals ? rawWeeklyLaborLossSM : null;

  // Sprint 2 Black Banner Permanent Fatalities — gated by Domain clearance or >= 45 spy exposure
  const rawPermanentBannerDeaths = Number(log.permanentDeaths ?? simState?.logistics?.permanentDeaths ?? 0);
  const permanentBannerDeaths = canSeeDomainInternals ? rawPermanentBannerDeaths : null;
  const replacementPoolYear = canSeeDomainInternals ? Number(log.replacementPoolYear ?? simState?.logistics?.replacementPoolYear ?? 28) : null;
  const replacementProgressDays = canSeeDomainInternals ? Number(log.replacementProgressDays ?? simState?.logistics?.replacementProgressDays ?? 0) : null;
  const replacementsInductedTotal = canSeeDomainInternals ? Number(log.replacementsInductedTotal ?? simState?.logistics?.replacementsInductedTotal ?? 0) : null;

  // Sprint 2 Multi-Stage Story Chain Flags (epistemically filtered!)
  const rawStoryFlags = { ...(simState?.politics?.storyFlags || {}) };
  const evidenceText = (attachedEvidence || []).map(c => `${c.title || ''} ${c.keys || ''} ${c.id || ''}`).join(' ').toLowerCase();
  const isFlagVisibleToSpeaker = (flagKey) => {
    if (!rawStoryFlags[flagKey]) return false;
    const vis = STORY_FLAG_VISIBILITY[flagKey]
      || (/seals|cipher|cassian|veiled|secret/i.test(flagKey) ? 'secret_inquiry' : 'domain_confidential');
    if (vis === 'public_proclamation') {
      return isGaramovInner || knownEventText.includes('seals') || knownEventText.includes('proclaim') || (simState?.meta?.totalDaysElapsed || 0) >= 16;
    }
    if (vis === 'domain_confidential') {
      return canSeeDomainInternals;
    }
    // secret_inquiry: Cassian inquiry flags require explicit authorization or public exposure; other domain secrets allow Garamov inner circle or verified secret provenance
    const isCassianInquiryFlag = /cassian|veiled_leak/i.test(flagKey);
    const cassianStateForFlag = simState?.politics?.cassianInquiry || null;
    if (isCassianInquiryFlag && cassianStateForFlag?.secretProtected !== false) {
      const holders = Array.isArray(cassianStateForFlag?.authorizedSecretHolders) ? cassianStateForFlag.authorizedSecretHolders : [];
      const hasSecretRec = (epistemicView.knownSecrets || []).some(s => s && (s.id === 'secret_cassian_veiled' || String(s.id || '').startsWith('secret_cassian_proved_')));
      return speakerId === 'cassian_garamov' || holders.includes(speakerId) || hasSecretRec;
    }
    if (isGaramovInner) return true;
    const keyWords = flagKey.replace(/^flag_/, '').split('_').filter(w => w.length >= 4);
    const pureSecretsText = (epistemicView.knownSecrets || []).map(s => `${s.eventId || ''} ${s.summary || ''}`).join(' ').toLowerCase();
    const matchesSecret = pureSecretsText.length > 0 && keyWords.some(w => pureSecretsText.includes(w));
    const playerPresentedEvidence = evidenceText.length > 0 && keyWords.some(w => evidenceText.includes(w));
    return matchesSecret || playerPresentedEvidence;
  };
  const storyFlags = {};
  for (const k of Object.keys(rawStoryFlags)) {
    if (isFlagVisibleToSpeaker(k)) storyFlags[k] = rawStoryFlags[k];
  }
  const resolvedStoryFlags = Object.keys(storyFlags);

  const eventLines = knownEvents.slice(0, 4).map(e => `[${e.reliability || 'VERIFIED_DOCUMENT'}] ${e.title}: ${e.summary}`);

  const sprint2Notes = [];
  if (activeSieges.length) {
    sprint2Notes.push(`Active Sieges Known: ${activeSieges.map(s => `${s.settlementName} (Day ${s.daysElapsed}, Walls ${s.wallIntegrityPct}%, Granary ${s.defenderGranaryDays}d, Siege-Works ${s.timberSiegeWorksPct}%, ${s.assaultReady ? 'BREACH READY' : 'encircled'})`).join('; ')}`);
  }
  if (canSeeDomainInternals && (rawLaborPenaltyPct > 0 || rawReservistsCalled > 0)) {
    sprint2Notes.push(`Domain Reservists Mobilized: ${rawReservistsCalled}/1,800 (-${rawLaborPenaltyPct.toFixed(1)}% (-${Math.round(rawLaborPenaltyPct)}%) mine/quarry/mill labor output, -${rawWeeklyLaborLossSM} SM/wk)`);
  }
  if (canSeeDomainInternals && rawPermanentBannerDeaths > 0) {
    sprint2Notes.push(`Black Banner Fallen Veterans: ${rawPermanentBannerDeaths} permanent veteran deaths (${replacementPoolYear} sworn/yr replacement pipeline, ${replacementsInductedTotal} inducted)`);
  }
  if (resolvedStoryFlags.length) {
    sprint2Notes.push(`Resolved Story-Chain Flags: ${resolvedStoryFlags.join(', ')}`);
  }
  if (sprint2Notes.length) {
    eventLines.unshift(`[SPRINT2_CAMPAIGN_STATE] ${sprint2Notes.join(' | ')}`);
  }
  if (liveFieldWarning) {
    eventLines.unshift(`[LOGISTICS_ATTRITION_WARNING] ${liveFieldWarning}`);
  }

  // Pull keyword-matched long-past archive turns for unlimited cross-session memory recall
  const terms = String(playerPrompt || '').toLowerCase().split(/\W+/).filter(w => w.length >= 4);
  const archive = Array.isArray(record?.archiveLog) ? record.archiveLog : [];
  const recalledLines = [];
  if (terms.length && archive.length > 4) {
    for (let i = archive.length - 5; i >= 0 && recalledLines.length < 4; i--) {
      const a = archive[i];
      const hay = `${a.player} ${a.npc}`.toLowerCase();
      if (terms.some(t => hay.includes(t))) {
        recalledLines.push(`Day ${a.day} (Turn ${a.turn}): Eldar said "${a.player.slice(0, 75)}" -> Replied "${a.npc.slice(0, 95)}"`);
      }
    }
  }

  // Sprint 4 Living Realm Context Assembler (strictly bounded epistemic boundary, ranked goals, directed relationship & top-K salient memories)
  const currentDayForContext = worldStateSummary?.day ?? ((simState?.meta?.totalDaysElapsed || 0) + 1);
  const agentProfile = lr?.npcAgents?.[speakerId] || null;
  const directedEdge = lr && speakerId
    ? getDirectedRelationship(simState, speakerId, 'eldar_garamov')
    : null;
  const knownEventIds = new Set([
    ...(epistemicView.knownFacts || []).map(f => f.eventId),
    ...(epistemicView.knownRumors || []).map(r => r.eventId),
    ...(epistemicView.knownSecrets || []).map(s => s.eventId)
  ]);
  const relevantCausalEvents = lr?.causalEvents
    ? lr.causalEvents.filter(ev => knownEventIds.has(ev.id) && Number(ev.day ?? 1) <= currentDayForContext).slice(0, 5)
    : [];

  const knownSecretIds = new Set((epistemicView.knownSecrets || []).map(s => s.eventId).filter(Boolean));
  const isMemoryVisibleNow = (m) => isNpcMemoryVisible(simState, speakerId, m, knownSecretIds, currentDayForContext);

  const topEpisodic = [...(record?.episodic || [])]
    .filter(isMemoryVisibleNow)
    .sort((a, b) => (b.salience ?? b.importance ?? 0.5) - (a.salience ?? a.importance ?? 0.5) || (b.day ?? b.issuedDay ?? 0) - (a.day ?? a.issuedDay ?? 0))
    .slice(0, 6);
  const topSemantic = [...(record?.semanticMemories || [])]
    .filter(isMemoryVisibleNow)
    .sort((a, b) => (b.salience ?? 0.7) - (a.salience ?? 0.7) || (b.day ?? 0) - (a.day ?? 0))
    .slice(0, 4);

  const epistemicSnippets = [
    ...(epistemicView.knownFacts || []).slice(0, 4).map(f => `[KNOWN_FACT D${f.day}] ${f.summary}`),
    ...(epistemicView.knownRumors || []).slice(0, 2).map(r => `[KNOWN_RUMOR D${r.day}] ${r.summary}`)
  ];

  const domainPolitics = lr?.polityPolitics?.garamov_domain || null;
  const speakerSettlement = lr?.settlementStates?.[resolvedChar?.locationId] || null;
  const localSeatCondition = speakerSettlement ? {
    id: speakerSettlement.id,
    name: speakerSettlement.name,
    scarcityLevel: Math.round(speakerSettlement.scarcityLevel || 0),
    unrest: Math.round(speakerSettlement.unrest || 0),
    underSiege: Boolean(speakerSettlement.underSiege),
    garrisonReadiness: Math.round(speakerSettlement.garrisonReadiness || 0)
  } : null;

  // Epistemic filter for disrupted trade corridors: an NPC only knows about a disrupted corridor if
  // they are stationed at one of its nodes, they belong to Garamov Domain monitoring a critical Domain corridor,
  // or they have received an epistemic fact/rumor/causal event specifically referencing the route or its nodes.
  const knownEpistemicCorpus = [
    ...(epistemicView.knownFacts || []).map(f => `${f.eventId || ''} ${f.summary || ''}`),
    ...(epistemicView.knownRumors || []).map(r => `${r.eventId || ''} ${r.summary || ''}`),
    ...relevantCausalEvents.map(ev => `${ev.id || ''} ${ev.type || ''} ${ev.locationId || ''} ${ev.summary || ''}`)
  ].join(' ').toLowerCase();

  const doesSpeakerKnowRouteDisruption = (r) => {
    if (!r) return false;
    if (resolvedChar?.locationId && Array.isArray(r.nodes) && r.nodes.includes(resolvedChar.locationId)) {
      return true;
    }
    if (resolvedChar?.polityId === 'garamov_domain' && (r.criticalForDomain || (Array.isArray(r.nodes) && r.nodes.includes('blackthorne_keep')))) {
      return true;
    }
    const routeNameLow = String(r.name || '').toLowerCase();
    const routeIdLow = String(r.id || '').toLowerCase();
    if ((routeNameLow && knownEpistemicCorpus.includes(routeNameLow)) || (routeIdLow && knownEpistemicCorpus.includes(routeIdLow))) {
      return true;
    }
    if (Array.isArray(r.nodes)) {
      for (const nodeId of r.nodes) {
        const nodeToken = String(nodeId || '').toLowerCase();
        const nodeLabel = nodeToken.replace(/_/g, ' ');
        if ((knownEpistemicCorpus.includes(nodeToken) || knownEpistemicCorpus.includes(nodeLabel))
          && /\b(disrupt|blockad|siege|embargo|cut|raid|interdict|sever)\b/.test(knownEpistemicCorpus)) {
          return true;
        }
      }
    }
    return false;
  };

  const disruptedCorridors = (lr?.tradeRoutes || [])
    .filter(r => r.status === 'disrupted' || r.status === 'blockaded')
    .filter(doesSpeakerKnowRouteDisruption)
    .map(r => `${r.name} (${r.status}, ${Math.round(r.currentFlowRatio * 100)}% flow)`);

  const verifiedFacts = (epistemicView.knownFacts || [])
    .filter(f => Number(f.confidence ?? 0.9) >= 0.75)
    .slice(0, 6);
  const unverifiedRumors = [
    ...(epistemicView.knownRumors || []),
    ...(epistemicView.knownFacts || []).filter(f => Number(f.confidence ?? 0.9) < 0.75)
  ].slice(0, 4);
  const personalSecrets = (epistemicView.knownSecrets || []).slice(0, 3);

  const claimsAndSuspicions = [
    ...topEpisodic.filter(e => ['claim', 'suspicion', 'interpretation'].includes(e.epistemicStatus)),
    ...topSemantic.filter(s => ['claim', 'suspicion', 'interpretation'].includes(s.epistemicStatus))
  ].slice(0, 4);

  const visibleRecMemories = (record?.memories || []).filter(line => {
    const m = String(line || '').match(/\[Day\s+(\d+)\]/i);
    return !m || Number(m[1]) <= currentDayForContext;
  });
  const mergedRecentMemories = Array.isArray(rankedMemories) && rankedMemories.length
    ? [...rankedMemories, ...recalledLines].slice(0, 8)
    : [...recalledLines, ...topSemantic.map(s => `[Belief] ${s.summary}`), ...visibleRecMemories.slice(0, 4)].slice(0, 8);

  const activePactsForSpeaker = (lr?.diplomaticPacts || [])
    .filter(p => p.status === 'active' && Array.isArray(p.parties) && p.parties.includes(resolvedChar?.polityId))
    .map(p => ({ id: p.id, type: p.type, label: p.label, parties: p.parties, expiresDay: p.expiresDay }));
  const breachedPactsAgainstSpeaker = (lr?.diplomaticPacts || [])
    .filter(p => p.status === 'breached' && Array.isArray(p.parties) && p.parties.includes(resolvedChar?.polityId))
    .map(p => ({ id: p.id, label: p.label, breachedBy: p.breachedBy, breachedDay: p.breachedDay }));
  const currentDayForPromises = currentDayForContext;
  const allPromiseEntries = (record?.episodic || [])
    .filter(e => isMemoryVisibleNow(e) && ['PROMISE', 'BROKEN_PROMISE'].includes(String(e?.kind || '').toUpperCase()));
  const promiseLedger = { active: [], overdue: [], fulfilled: [], broken: [] };
  for (const e of allPromiseEntries) {
    const dueDay = (e.dueDay !== null && e.dueDay !== undefined && Number.isFinite(Number(e.dueDay))) ? Number(e.dueDay) : null;
    const isBroken = e.resolutionStatus === 'broken' || String(e.kind || '').toUpperCase() === 'BROKEN_PROMISE';
    const isFulfilled = e.resolutionStatus === 'fulfilled' || (e.resolved && !isBroken);
    const isOverdue = !e.resolved && !isBroken && dueDay !== null && currentDayForPromises > dueDay;
    const entry = {
      promiseId: e.promiseId || e.id || null,
      day: Number(e.day ?? e.issuedDay ?? 1),
      dueDay,
      summary: e.summary || '',
      stakes: e.stakes || '',
      status: isBroken ? 'broken' : (isFulfilled ? 'fulfilled' : (isOverdue ? 'overdue' : 'active'))
    };
    if (entry.status === 'broken') promiseLedger.broken.push(entry);
    else if (entry.status === 'fulfilled') promiseLedger.fulfilled.push(entry);
    else if (entry.status === 'overdue') promiseLedger.overdue.push(entry);
    else promiseLedger.active.push(entry);
  }
  const unresolvedPromises = [...promiseLedger.overdue, ...promiseLedger.active]
    .slice(0, 4)
    .map(e => ({ day: e.day, dueDay: e.dueDay, overdue: e.status === 'overdue', summary: e.summary }));
  const epistemicUncertainty = {
    verifiedFactCount: verifiedFacts.length,
    rumorCount: unverifiedRumors.length,
    claimCount: claimsAndSuspicions.length,
    rumorOnly: verifiedFacts.length === 0 && (unverifiedRumors.length > 0 || claimsAndSuspicions.length > 0)
  };

  const stakesList = [];
  if (localSeatCondition?.underSiege) stakesList.push(`Seat ${localSeatCondition.name} is actively under siege`);
  if ((localSeatCondition?.scarcityLevel || 0) >= 35) stakesList.push(`Local scarcity at ${localSeatCondition.name} (${localSeatCondition.scarcityLevel}%)`);
  if (disruptedCorridors.length) stakesList.push(`Disrupted trade corridors: ${disruptedCorridors.slice(0, 2).join('; ')}`);
  if (breachedPactsAgainstSpeaker.length) stakesList.push(`Unanswered treaty breach (${breachedPactsAgainstSpeaker[0].label})`);
  if (promiseLedger.overdue.length) stakesList.push(`Overdue promise (due Day ${promiseLedger.overdue[0].dueDay}): ${promiseLedger.overdue[0].summary.slice(0, 80)}`);
  else if (unresolvedPromises.length) stakesList.push(`Unfulfilled prior pledge: ${unresolvedPromises[0].summary.slice(0, 80)}`);
  if (!stakesList.length) stakesList.push('Succession alignment ahead of the four-of-seven Elector threshold in Valedorn');

  const cassianInq = simState?.politics?.cassianInquiry || null;
  const cassianEval = cassianInq ? evaluateCassianEvidence(simState) : null;
  const authorizedHolders = Array.isArray(cassianInq?.authorizedSecretHolders) ? cassianInq.authorizedSecretHolders : [];
  const hasVerifiedCassianSecretRecord = (epistemicView.knownSecrets || []).some(s =>
    s && (
      s.id === 'secret_cassian_veiled'
      || String(s.id || '').startsWith('secret_cassian_proved_')
      || (Array.isArray(s.tags) && s.tags.includes('cassian') && (s.tags.includes('corroborated') || s.tags.includes('secret')))
    )
  );
  const isCassianPubliclyExposed = Boolean(cassianInq && !cassianInq.secretProtected);
  const knowsCassianDomainDossier = Boolean(
    cassianInq && speakerId !== 'severic_nhal' && (
      speakerId === 'cassian_garamov'
      || authorizedHolders.includes(speakerId)
      || hasVerifiedCassianSecretRecord
      || isCassianPubliclyExposed
    )
  );
  const debtAmountVerified = Boolean(
    speakerId === 'cassian_garamov'
    || cassianInq?.stage === 'confronted'
    || isCassianPubliclyExposed
    || (Array.isArray(cassianInq?.evidence) && cassianInq.evidence.some(e => e && e.verified && Number(e.confidence || 0) >= 0.72 && (e.kind === 'debt_ledger' || e.kind === 'payment_ledger')))
  );
  const cassianInquirySummary = cassianInq && knowsCassianDomainDossier
    ? {
        stage: cassianInq.stage,
        compelledByDebtSM: debtAmountVerified ? (cassianInq.compelledByDebtSM || 4200) : null,
        distinctVerifiedCount: cassianEval?.distinctVerifiedKinds?.length || 0,
        hasSufficientEvidence: Boolean(cassianEval?.hasSufficientEvidence),
        leaksCount: cassianInq.leaksCount || 0,
        patrolCasualties: cassianInq.leakedPatrolCost?.patrolCasualties || 0,
        judgment: cassianInq.judgment?.disposition || null,
        secretProtected: Boolean(cassianInq.secretProtected)
      }
    : (cassianInq && speakerId === 'severic_nhal'
        ? {
            stage: cassianInq.stage === 'judged' ? 'judged' : (cassianInq.stage === 'confronted' ? 'confronted' : 'leverage_active'),
            compelledByDebtSM: cassianInq.compelledByDebtSM || 4200,
            eldarKnowsSecret: Boolean(authorizedHolders.includes('eldar_garamov') || !cassianInq.secretProtected || cassianInq.stage === 'confronted' || cassianInq.stage === 'judged'),
            judgment: cassianInq.stage === 'judged' ? (cassianInq.judgment?.disposition || 'settled') : null,
            secretProtected: Boolean(cassianInq.secretProtected)
          }
        : null);

  const regency = simState?.dynasty?.regency || null;
  const aliyaRegencyContext = (speakerId === 'aliya_jamiyeva' || isAnonymousSystemQuery) && regency
    ? {
        inEffect: Boolean(regency.inEffect),
        daysAwayFromDomain: Number(regency.daysAwayFromDomain || 0),
        disagreementState: regency.disagreementState || 'none',
        pendingDecisions: (regency.pendingDecisions || []).map(d => ({
          id: d.id,
          title: d.title,
          rationale: d.rationale,
          status: d.status
        })),
        completedDecisions: (regency.completedDecisions || []).slice(-4),
        aliyaBond: Number(simState?.dynasty?.aliyaBond ?? 86),
        netWeeklySurplusSM: Math.round((eco.projectedYearlyRevenueSM - eco.projectedYearlySpendSM) / 52)
      }
    : null;

  const veyraCrisis = simState?.politics?.veyraGrainCrisis || null;
  const veyraGrainContext = (speakerId === 'veyra_sorn' || speakerId === 'elsbeth_goldmere' || speakerId === 'aliya_jamiyeva' || isAnonymousSystemQuery) && veyraCrisis
    ? evaluateVeyraGrainDistress(simState)
    : null;

  return {
    scene: record?.dialogueScene || null,
    requestedRoom: requestedDialogueRoom(resolvedPrompt),
    boundary: activeDialogueBoundary(record?.dialogueBoundary, (simState?.meta?.totalDaysElapsed || 0) + 1),
    agency: { adultEligibility: getAdultDialogueEligibility(resolvedChar || {}), consent: 'Not established by relationship scores or past consent. Decide each request independently; a refusal remains valid until circumstances change.' },
    matureDialogue: isMatureDialogueAllowedForSpeaker(resolvedChar || {}, getAIEngineSettings().matureDialogue === true),
    canonFacts: resolvedChar?.id === 'eveline_rosenthal' || resolvedChar?.id === 'darian_garamov' ? GARAMOV_FAMILY_CHARACTERS.filter(c => c.id === 'darian_garamov').map(c => ({ name: 'Darian', age: c.age })) : [],
    rewriteOf: rewriteOf || null,
    speaker: {
      id: resolvedChar?.id,
      age: resolvedChar?.age ?? resolvedChar?.ageAtCampaignStart,
      officeBoundaries: resolvedChar?.officeBoundaries || '',
      name: resolvedChar?.name,
      title: resolvedChar?.title,
      role: resolvedChar?.role || '',
      polityId: resolvedChar?.polityId,
      locationId: resolvedChar?.locationId || null,
      toneTag: resolvedChar?.toneTag || 'Compact Envoy',
      pitchHz: resolvedChar?.pitchHz || 130,
      voice: resolvedChar?.voice || '',
      affectProfile: resolvedChar?.affectProfile || null,
      relationshipBond: resolvedChar?.relationshipBond || null,
      vocabulary: resolvedChar?.vocabulary || '',
      openerAction: resolvedChar?.openerAction || '',
      publicStance: resolvedChar?.publicStance,
      hiddenThought: resolvedChar?.hiddenThought,
      coreSecret: resolvedChar?.coreSecret || '',
      redLines: resolvedChar?.redLines || '',
      unwillingToReveal: [resolvedChar?.coreSecret, resolvedChar?.redLines].filter(Boolean),
      fears: resolvedChar?.fears || '',
      rivalries: resolvedChar?.rivalries || '',
      // Only send non-historical writing guidance to the dialogue model. The full
      // established-anchor and canon-boundary record stays in the authoring/dossier layer.
      literaryProfile: resolvedChar?.literaryProfile ? {
        characterId: resolvedChar.literaryProfile.characterId,
        name: resolvedChar.literaryProfile.name,
        narrativeFunction: resolvedChar.literaryProfile.narrativeFunction,
        centralTensions: resolvedChar.literaryProfile.centralTensions.slice(0, 2),
        independentAims: resolvedChar.literaryProfile.independentAims.slice(0, 2),
        dramaticQuestions: resolvedChar.literaryProfile.dramaticQuestions.slice(0, 2),
        privateVoiceLines: resolvedChar.literaryProfile.privateVoiceLines.slice(0, 3),
        dialogueRules: resolvedChar.literaryProfile.dialogueRules.slice(0, 3),
        relationshipLenses: (resolvedChar.literaryProfile.relationshipLenses || []).slice(0, 3),
        journeyGuidance: resolvedChar.literaryProfile.expandedJourney?.runtimeGuidance || ''
      } : null,
      personality: resolvedChar?.personality || {},
      traitVector: agentProfile?.traitVector || null,
      voiceProfile: agentProfile?.voiceProfile || null,
      cognitiveIdentity: resolvedChar?.cognitiveIdentity || buildCharacterCognitiveIdentity(resolvedChar, {
        toneTag: resolvedChar?.toneTag,
        voice: resolvedChar?.voice,
        redLines: resolvedChar?.redLines,
        fears: resolvedChar?.fears,
        politicalGoal: resolvedChar?.privateAgenda || resolvedChar?.politicalGoal
      }),
      activeGoals: (agentProfile?.goalStack || []).slice(0, 3),
      lastAutonomousAction: agentProfile?.lastAction || null,
      lastDecisionReasoning: agentProfile?.lastDecisionReasoning || null,
      leverageScore: agentProfile?.leverageScore ?? null,
      characterLife: (() => {
        const life = simState?.livingRealm?.characterLives?.[resolvedChar?.id];
        if (!life) return null;
        return {
          tier: life.tier,
          locationId: life.locationId,
          homeLocationId: life.homeLocationId,
          travelStatus: life.travelStatus,
          intendedDestinationId: life.intendedDestinationId || null,
          travelPurpose: life.travelPurpose || null,
          availability: life.availability,
          emotionalState: life.emotionalState || 'composed',
          currentTimeBlock: life.currentTimeBlock || 'dawn',
          currentActivity: life.currentActivity || '',
          currentObligation: life.currentObligation || '',
          interruptedBy: life.interruptedBy || null,
          lastCompletedActivity: life.lastCompletedActivity || null,
          recentPersonalHistory: (life.personalHistory || []).slice(0, 4).map(h => ({
            day: h.day,
            epistemicKind: h.epistemicKind,
            summary: h.summary
          })),
          recentSocialEncounters: (life.socialEncounters || []).slice(0, 3).map(e => ({
            day: e.day,
            label: e.label,
            summary: e.summary
          })),
          personalCommitments: (life.personalCommitments || []).slice(0, 3)
        };
      })(),
      localGovernance: (() => {
        const life = simState?.livingRealm?.characterLives?.[resolvedChar?.id];
        const locId = life?.locationId || agentProfile?.locationId || resolvedChar?.locationId || character?.locationId;
        if (!simState || !locId) return null;
        const gov = resolveLocationGovernanceProfile(simState, null, locId);
        if (!gov) return null;
        return {
          locationId: gov.locationId,
          locationName: gov.locationName,
          countyName: gov.countyName,
          authorityTitle: gov.authority?.title || '',
          governorStatus: gov.authority?.governorStatus || 'on_station',
          avgInfrastructurePct: gov.avgInfrastructurePct,
          avgInstitutionHealthPct: gov.avgInstitutionHealthPct,
          outputEfficiencyPct: gov.localEconomy?.outputEfficiencyPct ?? 75,
          activeCrises: (gov.activeCrises || []).slice(0, 2).map(c => ({ type: c.type, title: c.title, severity: c.severity })),
          strainedInstitutions: (gov.institutions || []).filter(i => i.pressureState !== 'steady').map(i => i.name),
          recentCivicActions: (gov.recentCivicActions || []).slice(0, 2).map(a => a.summary)
        };
      })()
    },
    relation: {
      trust: directedEdge?.trust ?? record?.trust ?? 50,
      standing: record?.standing ?? 50,
      deterrence: record?.deterrence ?? 50,
      respect: directedEdge?.respect ?? record?.respect ?? 50,
      loyalty: directedEdge?.loyalty ?? record?.loyalty ?? 50,
      affection: directedEdge?.affection ?? record?.affection ?? 45,
      fear: directedEdge?.fear ?? record?.fear ?? 25,
      rivalry: directedEdge?.rivalry ?? record?.resentment ?? 10,
      resentment: record?.resentment ?? 10,
      bondType: directedEdge?.bondType || 'diplomatic_peer',
      thresholdStatus: evaluateDiplomaticThresholds(record || {}, directedEdge || {}),
      betrayalMemory: directedEdge?.betrayalMemory || null,
      activeModifiers: (directedEdge?.activeModifiers || []).slice(0, 5),
      activeCommitments: {
        activePacts: activePactsForSpeaker,
        unresolvedPromises,
        overduePromises: promiseLedger.overdue,
        breachedPacts: breachedPactsAgainstSpeaker,
        promiseLedger
      },
      promiseLedger,
      conversationThread: record?.conversationThread || null,
      activeGrievances: topEpisodic
        .filter(e => !e.resolved && ['GRIEVANCE', 'BETRAYAL', 'BROKEN_PROMISE'].includes(String(e.kind || '').toUpperCase()))
        .slice(0, 3)
        .map(e => ({ day: Number(e.day ?? 1), kind: String(e.kind || 'GRIEVANCE').toUpperCase(), summary: String(e.summary || '').slice(0, 140) })),
      recentMemories: mergedRecentMemories,
      shortTermTurns: (record?.shortTerm || []).slice(-8),
      episodicPromises: topEpisodic,
      semanticMemories: topSemantic,
      longTermSummary: record?.longTermSummary || ''
    },
    epistemicContext: {
      canSeeDomainInternals,
      spyOnGaramov,
      knownFacts: verifiedFacts,
      knownRumors: unverifiedRumors,
      knownSecrets: personalSecrets,
      verifiedFacts,
      unverifiedRumors,
      personalSecrets,
      claimsAndSuspicions,
      epistemicUncertainty,
      localSeatCondition,
      whatIsAtStake: stakesList,
      relevantCausalEvents
    },
    worldContext: {
      protagonistCanon: ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT,
      protagonistBiography: ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT,
      day: worldStateSummary?.day || (simState?.meta?.totalDaysElapsed || 0) + 1,
      season: weather.season || 'Late Autumn',
      treasurySM: Math.round(eco.treasurySM ?? 38500),
      grainStoresT: Math.round(eco.grainStoresT ?? 1900),
      blackBannerReady: worldStateSummary?.bannerMobilized ?? log.mobilizedStrength ?? 200,
      continuousFieldDays,
      stragglerAttritionTotal,
      logisticsWarning: liveFieldWarning,
      activeSieges,
      reservistsCalled,
      reservistLaborPenaltyPct,
      weeklyLaborLossSM,
      permanentBannerDeaths,
      replacementPoolYear,
      replacementProgressDays,
      replacementsInductedTotal,
      storyFlags,
      resolvedStoryFlags,
      evidenceCount: (attachedEvidence || []).length,
      domainLegitimacy: domainPolitics?.legitimacy ?? 84,
      conspiracyPressure: domainPolitics?.conspiracyPressure ?? 18,
      disruptedCorridors,
      cassianInquirySummary,
      aliyaRegencyContext,
      veyraGrainContext,
      activeWarsSummary: (Array.isArray(lr?.activeWars) ? lr.activeWars : (simState?.wars || []))
        .filter((w, idx, arr) => w && (!w.status || w.status === 'active') && arr.findIndex(x => x?.id === w.id) === idx)
        .filter(w => {
          const attList = Array.isArray(w.attackers) ? w.attackers : (w.attackerPolityId ? [w.attackerPolityId] : []);
          const defList = Array.isArray(w.defenders) ? w.defenders : (w.defenderPolityId ? [w.defenderPolityId] : []);
          const speakerPol = resolvedChar?.polityId || null;
          if (isGaramovInner && (attList.includes('garamov_domain') || defList.includes('garamov_domain') || isAnonymousSystemQuery)) return true;
          if (speakerPol && (attList.includes(speakerPol) || defList.includes(speakerPol))) return true;
          if (spyOnGaramov >= 55 && (attList.includes('garamov_domain') || defList.includes('garamov_domain'))) return true;
          const wId = String(w.id || '').toLowerCase();
          const wName = String(w.name || '').toLowerCase();
          if ((wId && knownEventText.includes(wId)) || (wName && knownEventText.includes(wName))) return true;
          const curDay = Math.max(1, Math.floor(Number(simState?.meta?.totalDaysElapsed || 0)) + 1);
          return (curDay - Number(w.startedDay || 1)) >= 14;
        })
        .map(w => ({
          id: w.id,
          name: w.name || w.id,
          attacker: Array.isArray(w.attackers) ? w.attackers[0] : w.attackerPolityId,
          defender: Array.isArray(w.defenders) ? w.defenders[0] : w.defenderPolityId,
          casusBelli: w.casusBelli,
          warScore: Number.isFinite(w.warScore) ? w.warScore : (w.warscore ?? 0)
        })),
      territorialTransfersSummary: [
        ...Object.entries(lr?.settlementStates || {})
          .filter(([, st]) => st?.occupation?.occupierPolityId && st.occupation.occupierPolityId !== st.ownerPolityId)
          .map(([sid, st]) => ({
            settlementId: sid,
            type: 'occupation',
            fromPolityId: st.ownerPolityId,
            toPolityId: st.occupation.occupierPolityId,
            day: st.occupation.occupiedDay ?? st.occupation.startedDay ?? 1
          })),
        ...Object.entries(lr?.generatedTerritorialOverrides || lr?.siteTerritorialOverrides || {})
          .filter(([, ov]) => ov?.occupation?.occupierPolityId && ov.occupation.occupierPolityId !== ov.ownerPolityId)
          .map(([sid, ov]) => ({
            settlementId: sid,
            type: 'occupation',
            fromPolityId: ov.ownerPolityId,
            toPolityId: ov.occupation.occupierPolityId,
            day: ov.occupation.occupiedDay ?? ov.occupation.startedDay ?? 1
          })),
        ...(lr?.concludedWars || []).flatMap(cw => getConcludedWarCededHoldings(cw).map(c => ({
          settlementId: c.holdingId,
          type: 'peace_cession',
          fromPolityId: c.previousOwnerId || cw.defenders?.[0] || null,
          toPolityId: c.newOwnerId || cw.attackers?.[0] || null,
          warId: cw.id,
          day: cw.endedDay || 1
        }))),
        ...(!lr ? (simState?.territorialControl?.territorialTransfers || []) : [])
      ].filter((tr, idx, arr) => arr.findIndex(x =>
        x.settlementId === tr.settlementId && x.type === tr.type && x.toPolityId === tr.toPolityId && x.warId === tr.warId
      ) === idx).filter(tr => {
        const speakerPol = resolvedChar?.polityId || null;
        if (isAnonymousSystemQuery) return true;
        if (isGaramovInner && (tr.fromPolityId === 'garamov_domain' || tr.toPolityId === 'garamov_domain')) return true;
        if (speakerPol && (tr.fromPolityId === speakerPol || tr.toPolityId === speakerPol)) return true;
        const sNode = resolveLocationId(tr.settlementId);
        if (sNode && sNode === speakerNodeId) return true;
        const sCanon = CANON_SETTLEMENTS.find(s => s.id === tr.settlementId);
        const sIdLow = String(tr.settlementId || '').toLowerCase();
        const sNameLow = String(sCanon?.name || '').toLowerCase();
        if ((sIdLow && knownEventText.includes(sIdLow)) || (sNameLow && knownEventText.includes(sNameLow))) return true;
        const curDay = Math.max(1, Math.floor(Number(simState?.meta?.totalDaysElapsed || 0)) + 1);
        return (curDay - Number(tr.day || 1)) >= 14;
      }).slice(-8),
      activeTreatiesSummary: [
        ...(simState?.politics?.activeTreaties || []),
        ...(lr?.diplomaticPacts || []).filter(p => p.status === 'active')
      ].filter(t => {
        if (!t) return false;
        if (isAnonymousSystemQuery) return true;
        if (t.id === 'garamov_compact' || t.id === 'continental_compact') return true;
        const speakerPol = resolvedChar?.polityId || null;
        const parties = Array.isArray(t.parties) ? t.parties : [];
        if (isGaramovInner && (parties.includes('garamov_domain') || t.targetPolityId || !parties.length)) return true;
        if (speakerPol && (parties.includes(speakerPol) || t.targetPolityId === speakerPol)) return true;
        const tHay = `${t.id || ''} ${t.name || ''} ${t.partner || ''} ${t.targetPolityName || ''}`.trim().toLowerCase();
        return Boolean(tHay && tHay.split(/\s+/).some(tok => tok.length >= 5 && knownEventText.includes(tok)));
      }).slice(0, 8),
      persistentMemoryHighlights: (simState?.persistentNpcMemories?.[character?.id]?.events || []).slice(-5),
      availableCommandsContext: {
        allowedCommands: [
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
          'DECLARE_WAR',
          'SEAL_PEACE_TREATY',
          'APPOINT_STEWARD'
        ],
        validPolityIds: ['garam', 'valedorn', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'veyrmark', 'lumenhold', 'marcher', 'hollow_crown'],
        electorIds: (simState?.politics?.electors || []).map(e => e.id).filter(Boolean),
        pendingPactIds: (lr?.diplomaticPacts || []).filter(p => p.status === 'pending_response').map(p => p.id),
        tradeConvoyTargets: ['veyrmark', 'valedorn_city', 'tiravel', 'rimegard'],
        musterTiers: ['cadre', '24h', '72h', '7d'],
        ordinancePolicies: ['regulated', 'prohibition', 'strict_compact', 'open_trade_yard']
      },
      morality: {
        honour: mor.honour ?? 100,
        legality: mor.legality ?? 56,
        dread: mor.dread ?? 18,
        mercy: mor.mercy ?? 22
      }
    },
    stanceId: resolvedStanceId,
    topicLabel: resolvedTopicLabel,
    playerPrompt: resolvedPrompt,
    rpMode: resolvedMode,
    variationSeed,
    attachedEvidence,
    baselineReply,
    canonSnippets: [...eventLines, ...epistemicSnippets, ...canonSnippets].slice(0, 12)
  };
}

/**
 * Alias for explicit Sprint 4 Context Assembler callers.
 */
export function assembleCognitiveContextPacket(params) {
  return buildCognitivePromptPacket(params);
}

/**
 * Strict JSON schema validator for live AI dialogue responses.
 * Rejects malformed/empty payloads so callers can fail cleanly or fall back deterministically.
 */
export function validateCognitiveResponsePayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, reason: 'Payload is not a JSON object.' };
  }
  if (data.error) {
    return { valid: false, reason: String(data.errorMessage || data.error?.message || 'Upstream returned error object.') };
  }
  let parsedContentObj = null;
  const rawChoiceContent = data.choices?.[0]?.message?.content;
  if (typeof rawChoiceContent === 'string' && rawChoiceContent.trim().startsWith('{')) {
    try {
      const candidate = JSON.parse(rawChoiceContent.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim());
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsedContentObj = candidate;
      }
    } catch {}
  }
  const mergedData = parsedContentObj ? { ...data, ...parsedContentObj } : data;
  const replyText = String(
    mergedData.reply_text ?? mergedData.dialogue ?? mergedData.text ?? rawChoiceContent ?? ''
  ).trim();
  if (replyText.length < 2) {
    return { valid: false, reason: 'Missing or empty reply_text.' };
  }
  const deltas = mergedData.relationship_deltas && typeof mergedData.relationship_deltas === 'object' ? mergedData.relationship_deltas : {};
  const clampD = (v) => (Number.isFinite(Number(v)) ? Math.max(-12, Math.min(12, Math.round(Number(v)))) : 0);
  const emotion = mergedData.emotional_state && typeof mergedData.emotional_state === 'object' && typeof mergedData.emotional_state.primary === 'string'
    ? {
      primary: mergedData.emotional_state.primary.slice(0, 40),
      intensity: Number.isFinite(Number(mergedData.emotional_state.intensity)) ? Math.max(0, Math.min(1, Number(mergedData.emotional_state.intensity))) : 0.6
    }
    : { primary: 'composed', intensity: 0.6 };

  return {
    valid: true,
    normalized: {
      reply_text: replyText,
      scene_update: mergedData.scene_update || null,
      boundary_decision: mergedData.boundary_decision || null,
      physical_action: mergedData.physical_action || null,
      emotional_state: emotion,
      hidden_thought: typeof mergedData.hidden_thought === 'string' ? mergedData.hidden_thought.slice(0, 320) : '',
      whisper_advice: typeof mergedData.whisper_advice === 'string' ? mergedData.whisper_advice.slice(0, 260) : '',
      conversational_intent: typeof mergedData.conversational_intent === 'string' ? mergedData.conversational_intent.slice(0, 60) : 'parley',
      relationship_deltas: {
        trust: clampD(deltas.trust),
        standing: clampD(deltas.standing),
        deterrence: clampD(deltas.deterrence),
        respect: clampD(deltas.respect),
        loyalty: clampD(deltas.loyalty),
        resentment: clampD(deltas.resentment)
      },
      memory_writes: Array.isArray(data.memory_writes)
        ? data.memory_writes.filter(m => m && typeof m.summary === 'string' && m.summary.trim()).slice(0, 4)
        : [],
      proposed_actions: Array.isArray(data.proposed_actions) ? data.proposed_actions.slice(0, 4) : [],
      follow_up_hooks: Array.isArray(data.follow_up_hooks) ? data.follow_up_hooks.map(String).slice(0, 4) : []
    }
  };
}

function hashSpeakerSeed(str = '', salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function resolveSpeakerArchetype(speaker = {}) {
  const roleHay = `${speaker.title || ''} ${speaker.role || ''} ${speaker.toneTag || ''} ${speaker.voiceProfile?.archetype || ''}`.toLowerCase();
  if (/\b(bank|syndic|merchant|treasur|guild|tariff|coin|bursar|ledger|factor)\b/.test(roleHay)) {
    return 'mercantile';
  }
  if (/\b(pontiff|archimandrite|prelate|canon|synod|shrine|cleric|ecclesia|abbot|confessor)\b/.test(roleHay)) {
    return 'ecclesiastical';
  }
  if (/\b(spy|cipher|whisper|informant|intelligenc|shadow|agent|veiled|chamberlain)\b/.test(roleHay)) {
    return 'spymaster';
  }
  if (/\b(marshal|captain|commander|warden|general|vanguard|hetman|banner|kagan|khan)\b/.test(roleHay)) {
    return 'martial';
  }
  if (/\b(queen|king|regent|emperor|elector|claimant|duke|duchess|archduke|prince|sovereign)\b/.test(roleHay)) {
    return 'sovereign';
  }
  return 'diplomat';
}

/**
 * Deterministic 100% Offline Character.AI-style Reactive Roleplay Synthesis Engine.
 * Produces character-specific *action beats*, archetype-shaped reasoning, lexicon-colored voice cadence,
 * and awareness of unresolved promises or contradicted oaths.
 */
export function synthesizeOfflineDialogue(packet) {
  const { speaker, relation, worldContext, stanceId, topicLabel, playerPrompt, baselineReply, canonSnippets, rpMode = 'say', variationSeed = 0 } = packet;
  const casualReply = casualOfflineReply(packet);
  if (casualReply) return {
    source: 'offline_cognitive_engine', engineKind: 'deterministic_rule_engine', isLiveLLM: false,
    isOfflineDeterministic: true, mode: 'OFFLINE_FALLBACK', provider: 'offline',
    text: casualReply, reply: casualReply, reply_text: casualReply,
    emotional_state: { primary: 'casual', intensity: 0.4 }, hidden_thought: '',
    relationship_deltas: {}, memory_writes: [], proposed_actions: [], follow_up_hooks: []
  };
  const name = speaker.name || 'The Envoy';
  const firstName = name.split(' ')[0];
  const p = speaker.personality || {};
  const cogIdentity = speaker.cognitiveIdentity || buildCharacterCognitiveIdentity(speaker, {
    toneTag: speaker.toneTag,
    voice: speaker.voice,
    redLines: speaker.redLines,
    fears: speaker.fears
  });
  const archetype = cogIdentity?.archetype || resolveSpeakerArchetype(speaker);
  const literaryProfile = speaker.literaryProfile || null;
  const violentTemperament = cogIdentity?.violentTemperament || {};
  const isTogrul = speaker.id === 'togrul_garamov';
  const isKael = speaker.id === 'kael_draven';
  const togrulVolatile = isTogrul
    && Number(violentTemperament.sadism ?? p.sadism ?? 0) >= 90
    && Number(violentTemperament.cruelty ?? p.cruelty ?? 0) >= 90
    && Number(violentTemperament.restraint ?? 100) <= 30;
  const togrulFearless = isTogrul
    && Number(violentTemperament.courage ?? p.courage ?? 0) >= 95
    && Number(violentTemperament.fearlessness ?? 0) >= 95;
  const grain = worldContext.grainStoresT;
  const banner = worldContext.blackBannerReady;
  const season = worldContext.season;
  const turnSalt = (relation?.shortTermTurns?.length || 0) + (Number(variationSeed) || 0) * 17;
  const seed = hashSpeakerSeed(`${speaker.id || name}|${playerPrompt || topicLabel || ''}|${stanceId}`, turnSalt);
  const pick = (arr) => arr[seed % arr.length];

  const vocabTerms = String(speaker.vocabulary || 'Compact, winter, seal, charter, levy')
    .split(',')
    .map(w => w.trim())
    .filter(Boolean);
  const v0 = vocabTerms[seed % vocabTerms.length] || 'charter';
  const v1 = vocabTerms[(seed + 1) % vocabTerms.length] || 'winter';

  const rawPrompt = String(playerPrompt || '').trim();
  const pairReference = getTogrulKaelPartnerReferenceReply(speaker.id, rawPrompt);
  const low = rawPrompt.toLowerCase();
  const isContinue = !rawPrompt || /^(\*?(continue|wait|silence|nods)\*?)$/i.test(rawPrompt);
  const isNarrate = rpMode === 'narrate';
  const isActionOnly = rpMode === 'do' || (rawPrompt.startsWith('*') && rawPrompt.endsWith('*') && !rawPrompt.slice(1, -1).includes('"'));
  const hasQuestion = rawPrompt.includes('?') || /^(who|what|where|when|why|how|will|do|are|can)\b/i.test(low);
  const isChosenBrotherhoodQuestion = Boolean(pairReference)
    && hasQuestion
    && /\b(brother|brothers|brotherhood|blood|family|friend|friendship|bond|relationship|choice|chosen)\b/.test(low);
  const hasExplicitThreatAction = /\b(war|kill|blade|sword|hang|crush|siege|march|army|banner|force|warn|threat|burn|execute|seize|spill|murder|attack|slay|behead)\b/.test(low);
  const hasDisrespect = /\b(fool|coward|weak|pathetic|idiot|beggar|dog|traitor|worthless|shut up|kneel|grovel|incompetent|liar)\b/.test(low);
  const hasThreat = /\b(war|kill|blade|sword|hang|crush|siege|march|army|banner|force|warn|threat|blood|burn|execute|seize)\b/.test(low) || stanceId === 'black_warrant';
  const hasPromiseOffer = /\b(i promise|i swear|you have my word|i pledge|on my honour|i guarantee|by day \d+)\b/.test(low);
  const hasGrainTrade = /\b(grain|food|bread|barley|wheat|starv|trade|toll|gold|silver|coin|sm|wagon|convoy|iron|steel)\b/.test(low);
  const hasCrownOrElector = /\b(crown|throne|elector|valedorn|isolde|edric|roderic|maerwynn|aldric|vote|gathering|king|queen)\b/.test(low);
  const hasSecretOrBetray = /\b(secret|veiled|cassian|spy|betray|lie|treason|whisper|letter|evidence|proof|severic|nhal)\b/.test(low);
  const hasHistoryOrChronicle = /\b(eldar garamov|black warrant|nightfall|elyrath|seven seals|three lanterns|frostgate relief|greybridge|widow'?s notch|frostwall|shaft nine|corvin hale|maeron dusk|othric pell|roderan|elira|garrick vane|unbent lion|empty hearths|grey pass|river marches|broken granaries|first incursion|pale marshal|crimson seal|regency writ|continuity charter|rose garden|hadrik|orren of the low fords|sledge-ramp|sun-dial|scaffold|sluice-gates|iron boom|charcoal trenches|storehouse oath|chronicle of fallen|ashkar|vhalzareth)\b/.test(low);
  const hasPersonal = /\b(aliya|wife|family|love|trust|friend|past|afraid|fear|dream|sorry|thank|respect)\b/.test(low) || stanceId === 'private_candor';
  const hasPraise = /\b(wonderful|brilliant|magnificent|wise|admire|flatter|greatest|splendid|finest|dear friend|you are the best|truly noble|generous soul|charming)\b/.test(low);
  const isHollowFlattery = hasPraise && !hasGrainTrade && !hasCrownOrElector && !hasSecretOrBetray && !hasPromiseOffer && !hasThreat && !hasDisrespect;

  const tv = speaker.traitVector || {};
  const traitParanoia = Number(tv.paranoia ?? p.paranoia ?? 45);
  const traitHonour = Number(tv.honor ?? p.honour ?? 55);
  const traitPragmatism = Number(tv.pragmatism ?? p.pragmatism ?? 65);
  const traitPiety = Number(tv.piety ?? p.piety ?? 40);
  const traitAmbition = Number(tv.ambition ?? p.ambition ?? 55);
  const traitMartial = Number(tv.martial ?? p.martial ?? 50);

  const archetypeFrame = archetype === 'mercantile'
    ? `Every clause on ${v0} clears through silver marks, bond collateral, and wagon-weight before sentiment.`
    : archetype === 'ecclesiastical'
      ? `Canonical rite and sacred precedent bind ${v0} tighter than any seasonal emergency.`
      : archetype === 'spymaster'
        ? `Ink dries differently depending on who intercepted the courier before it reached ${v0}.`
        : archetype === 'martial'
          ? `Steel on the road, dry powder, and forage lines decide whether ${v0} holds past ${season}.`
          : archetype === 'sovereign'
            ? `Sovereign precedent and dynastic right determine who commands ${v0} when the snows close.`
            : `Diplomatic balance across ${v0} requires verifiable commitments on both sides.`;

  const traitLens = traitParanoia >= 68
    ? `Verify every witness before sealing ${v1}.`
    : traitPiety >= 72
      ? `No oath endures unless it answers to higher law.`
      : traitHonour >= 78
        ? `My house's word stands on open ground, never veiled clauses.`
        : traitMartial >= 80
          ? `Count ready spears and dry supply lines before spending ink.`
          : traitPragmatism >= 82
            ? `Weigh the net return in coin, grain, and winter leverage.`
            : traitAmbition >= 80
              ? `Whoever holds the initiative before midwinter writes the spring settlement.`
              : '';

  const openerBeat = speaker.openerAction || `*studies Eldar with sharp attention beneath ${season} lamplight*`;
  const altBeats = [
    openerBeat,
    traitParanoia > 65
      ? `*glances once toward the shuttered alcove before folding stiff fingers over the parchment margin*`
      : traitHonour > 75
        ? `*stands straighter, meeting Eldar Garamov's eyes without blinking*`
        : `*tilts their chin slightly, weighing the shifting tone across the table*`,
    `*taps two fingers softly against their ink-stained signet, mulling the exact phrasing of your words*`
  ];
  const beat = isTogrul
    ? `*his expression remains unchanged; his attention stays fixed on you*`
    : isKael
      ? `*his expression remains still; he studies you without visible reaction*`
      : isContinue
        ? pick(altBeats)
        : hasThreat
          ? `*tenses along the jaw, resting a steady palm closer to their pommel*`
          : pick(altBeats);

  let emotionPrimary = (isTogrul || isKael) ? 'flat_composure' : 'measured';
  let intensity = (isTogrul || isKael) ? 0.2 : 0.55;
  let dTrust = traitParanoia >= 70 ? 0 : 1;
  let dStanding = traitPragmatism >= 75 || archetype === 'mercantile' ? 2 : 1;
  let dDeterrence = archetype === 'martial' || traitMartial >= 78 ? 1 : 0;

  // Check if speaker holds a contradicted/broken oath, overdue promise, or unresolved promise in memory
  const brokenOathBelief = (relation?.semanticMemories || []).find(sm => sm.contradicted || sm.beliefType === 'broken_oath');
  const overduePromise = (relation?.promiseLedger?.overdue || relation?.commitments?.overduePromises || [])[0]
    || (relation?.episodicPromises || []).find(ep => String(ep.kind || '').toUpperCase() === 'PROMISE' && !ep.resolved && ep.dueDay !== null && ep.dueDay !== undefined && Number.isFinite(Number(ep.dueDay)) && (worldContext?.day || 1) > Number(ep.dueDay));
  const unresolvedPromise = (relation?.episodicPromises || []).find(ep => String(ep.kind || '').toUpperCase() === 'PROMISE' && !ep.resolved);
  const epUncertainty = packet?.epistemicContext?.epistemicUncertainty || null;
  const firstRumor = (packet?.epistemicContext?.unverifiedRumors || [])[0] || null;

  const cassianSum = worldContext.cassianInquirySummary || null;
  const aliyaReg = worldContext.aliyaRegencyContext || null;
  const veyraCtx = worldContext.veyraGrainContext || null;

  let reactionIntent = 'parley';
  let conditionalOffer = null;
  let dResentment = 0;

  let line = '';
  let concisePersonal = false;
  if (speaker.isLocalAuthority) {
    reactionIntent = 'local_steward_report';
    emotionPrimary = hasThreat ? 'guarded_compliance' : 'dutiful_candor';
    intensity = 0.62;
    const epistemicTag = firstRumor ? 'HEARSAY' : 'WITNESSED';
    const rumorClause = firstRumor
      ? ` By unverified courier hearsay, travellers whisper that ${String(firstRumor.summary || 'southern roads are strained').slice(0, 100)} — though I have seen no sealed writ.`
      : ` What I report stands witnessed in our own weighhouse ledger and watch-roll.`;
    line = `${beat} "${speaker.openingSpeech || `Your Grace, our station holds orderly watch.`}${rumorClause} With ${grain.toLocaleString()} tonnes in Domain stores and ${season} pressing the approaches, state your lawful order and I will record it under seal."`;
    return {
      reply_text: line,
      emotion: { primary: emotionPrimary, intensity },
      reactionIntent,
      epistemicTag,
      relationship_deltas: { trust: hasDisrespect ? -3 : 1, standing: 1, deterrence: hasThreat ? 1 : 0, resentment: hasDisrespect ? 4 : 0 },
      memory_write: null,
      follow_up_hooks: [
        'Inspect local granaries and bridge approaches',
        'Ask what travellers and couriers brought along the road',
        'Issue a Sovereign Relief or Engineering Writ'
      ]
    };
  }
  if (isChosenBrotherhoodQuestion && !isNarrate && !hasDisrespect && !hasExplicitThreatAction && !hasPromiseOffer && !hasSecretOrBetray && !hasGrainTrade && !hasCrownOrElector) {
    reactionIntent = 'chosen_brotherhood_reference';
    emotionPrimary = 'flat_composure';
    intensity = 0.2;
    line = `${beat} "${pairReference}"`;
  } else if (isNarrate && rawPrompt) {
    reactionIntent = 'scene_reaction';
    emotionPrimary = 'startled_alert';
    intensity = 0.72;
    line = `${beat} "${firstName} reacts at once as the shift in the room registers. ${archetypeFrame} Speak quickly, Eldar: how does Blackthorne turn this turn of events to your Compact's favour?"`;
  } else if (isContinue) {
    reactionIntent = 'prompt_decision';
    emotionPrimary = p.paranoia > 65 ? 'suspicious' : 'expectant';
    intensity = 0.52;
    const stanceNote = speaker.publicStance || 'Measured silence still calls for clear terms.';
    line = `${beat} "${stanceNote} Remember what looms before midwinter: ${speaker.fears || 'winter routes and political timing will not wait forever'}. Well—are we signing concrete terms on ${v0}, or standing on ceremony?"`;
  } else if (hasDisrespect) {
    reactionIntent = 'disrespect_rebuke';
    const trig = cogIdentity?.reactionTriggers?.disrespect || { trust: -4, standing: -3, resentment: 5 };
    emotionPrimary = togrulVolatile ? 'contained_fury' : (archetype === 'spymaster' ? 'icy_composure' : 'offended_steel');
    intensity = togrulVolatile ? 0.9 : 0.85;
    dTrust = trig.trust;
    dStanding = trig.standing;
    dResentment = trig.resentment;
    const rebukeByArchetype = togrulVolatile
      ? `I heard you, brother. The words change nothing. Tell me what you need, or say nothing.`
      : archetype === 'mercantile'
      ? `Contempt never cleared a single invoice on ${v0}, Grand Duke. Keep that tone and every ledger in my counting-house closes until you pay double surety.`
      : archetype === 'ecclesiastical'
        ? `Even the Black Warrant does not excuse scorn toward lawful office. Weigh your tongue before speaking of ${v0} in this chamber again.`
        : archetype === 'spymaster'
          ? `Insults are inexpensive, Grand Duke, and remarkably easy to remember when couriers carry your seals across ${v0}. I will keep my counsel until courtesy returns.`
          : archetype === 'martial'
            ? `Your name commands respect across every winter pass, Eldar, yet no commander swallows unearned contempt. Speak plainly on steel and terms, or end this parley.`
            : `Mind your phrasing before my court, Grand Duke. Until you address ${name} with lawful dignity, no seal moves on ${v0}.`;
    line = `${beat} "${rebukeByArchetype}"`;
  } else if (isHollowFlattery) {
    reactionIntent = 'flattery_skepticism';
    const trig = cogIdentity?.reactionTriggers?.praise || { trust: 0, standing: 0, resentment: 1 };
    emotionPrimary = cogIdentity?.skepticalOfFlattery ? 'dry_skepticism' : 'measured_restraint';
    intensity = 0.62;
    dTrust = Math.min(0, trig.trust);
    dStanding = Math.min(0, trig.standing);
    dResentment = trig.resentment || 0;
    const flatteryReply = archetype === 'mercantile'
      ? `Warm adjectives weigh zero silver marks on ${v0}, Grand Duke. Spare the court perfume and put concrete tonnage, tolls, or collateral on the table.`
      : archetype === 'spymaster'
        ? `When a sovereign opens with effortless praise, I check which courier just disappeared near ${v0}. State what you actually want from ${name}.`
        : archetype === 'martial'
          ? `Save gilded compliments for Lion Square salons, Eldar. Tell me how many spears hold the pass and what ${v0} requires before frost.`
          : archetype === 'ecclesiastical'
            ? `Courtesy is welcome, Grand Duke, yet scripture judges a house by fulfilled oaths and fed parishes, not polished words.`
            : `Smooth words travel cheaply across an interregnum, Grand Duke. If House Garamov seeks real accord on ${v0}, bring concrete terms rather than flattery.`;
    line = `${beat} "${flatteryReply}"`;
  } else if (hasPromiseOffer) {
    reactionIntent = 'promise_logged';
    const trig = cogIdentity?.reactionTriggers?.promise || { trust: 2, standing: 2, resentment: -1 };
    emotionPrimary = 'solemn_reckoning';
    intensity = 0.74;
    dTrust = trig.trust;
    dStanding = trig.standing;
    dResentment = trig.resentment;
    const dueMatch = low.match(/by day\s+(\d+)/i);
    const dueNote = dueMatch ? `by Day ${dueMatch[1]}` : `before the winter ledger turns`;
    conditionalOffer = {
      type: 'binding_pledge_watch',
      style: cogIdentity.negotiationStyle,
      condition: `Fulfill "${rawPrompt.slice(0, 90)}" ${dueNote}`
    };
    const promiseReply = archetype === 'mercantile'
      ? `I am writing that pledge into the margin beside today's date, Grand Duke—deliver ${dueNote} and my ledgers on ${v0} stay open; default, and credit closes overnight.`
      : archetype === 'ecclesiastical'
        ? `An oath spoken before witnesses binds both throne and conscience. Keep that word ${dueNote} and the archive will attest to House Garamov's good faith.`
        : archetype === 'spymaster'
          ? `Your word is noted and dated, Grand Duke. I will judge it not by today's polish, but by what arrives on ${v0} ${dueNote}.`
          : `I hold you to that pledge ${dueNote}, Grand Duke. Honour it cleanly and our houses can build firmer terms on ${v0}.`;
    line = `${beat} "${promiseReply}"`;
  } else if (speaker.id === 'cassian_garamov' && (hasSecretOrBetray || cassianSum?.stage === 'confronted' || cassianSum?.stage === 'judged')) {
    if (cassianSum?.hasSufficientEvidence || cassianSum?.stage === 'confronted' || cassianSum?.stage === 'judged') {
      emotionPrimary = cassianSum?.judgment ? 'chastened' : 'cornered_remorse';
      intensity = 0.84;
      dTrust += cassianSum?.judgment === 'monitored_double_courier' || cassianSum?.judgment === 'conditional_pardon' ? 2 : -1;
      line = `${beat} "Severic Nhal held ${(cassianSum?.compelledByDebtSM || 4200).toLocaleString()} silver marks of my surety notes in Valedorn—I told myself a few northern patrol dates wouldn't spill blood. ${cassianSum?.patrolCasualties ? `Now ${cassianSum.patrolCasualties} Black Banner men carry wounds from my ink.` : ''} ${cassianSum?.judgment ? `Your sentence (${String(cassianSum.judgment).replace(/_/g, ' ')}) is entered on the Compact roll.` : 'You laid corroborated proof on the table; I will not insult our blood with further denial.'}"`;
    } else {
      emotionPrimary = 'defensive_poise';
      intensity = 0.74;
      line = `${beat} "Mind whose desk ink you impugn on whispers, cousin. Bring two distinct verified seals under Sovereign Law—not tavern conjecture—before asking a Garamov kinsman to bow his neck."`;
    }
  } else if (speaker.id === 'aliya_jamiyeva' && aliyaReg && (hasPersonal || hasGrainTrade || aliyaReg.pendingDecisions.length > 0 || aliyaReg.disagreementState !== 'none')) {
    const aff = Number(relation?.affection ?? 84);
    const pendingTitles = aliyaReg.pendingDecisions.map(d => d.title).slice(0, 2).join('; ');
    const warmEdge = aff >= 60 ? 'Even when our council seats stand across from one another, my hand still reaches for yours when the lamps burn low.' : 'Keep our hearth clean between us, husband.';
    if (aliyaReg.disagreementState === 'awaiting_council_review' || aliyaReg.disagreementState === 'active_divergence' || aliyaReg.disagreementState === 'estranged_over_authority') {
      emotionPrimary = 'steadfast_dissent';
      intensity = 0.78;
      dStanding += 2;
      line = `${beat} "Look at the ledgers rather than my patience, Eldar: ${worldContext.treasurySM.toLocaleString()} SM in the vault and ${grain.toLocaleString()} tonnes of grain against winter snow. ${pendingTitles ? `I signed ${pendingTitles} to keep the Domain upright while you were beyond reach.` : 'Every regency signature kept Frostgate paid and fed.'} ${warmEdge}"`;
    } else {
      emotionPrimary = 'earnest_partnership';
      intensity = 0.68;
      dTrust += 3;
      line = `${beat} "You are back before Frostgate's ink dried—good. Treasury holds ${worldContext.treasurySM.toLocaleString()} SM with ${grain.toLocaleString()} t in store; let us settle hearth and granary tallies together before the southern envoys test us. ${warmEdge}"`;
    }
  } else if (speaker.id === 'veyra_sorn' && veyraCtx) {
    if (veyraCtx.suppressiveActionsCount > 0 && !veyraCtx.rootCauseAddressed) {
      emotionPrimary = 'bitter_resolve';
      intensity = 0.86;
      dTrust -= 2;
      line = `${beat} "Manacles never milled a single bushel of oats, Grand Duke. With ${grain.toLocaleString()} tonnes in your keeps and distress at ${veyraCtx.distressLevel}/100, arresting hungry organizers only proved whose barns stay locked."`;
    } else if (veyraCtx.rootCauseAddressed || veyraCtx.merchantHoardingExposed) {
      emotionPrimary = 'guarded_credit';
      intensity = 0.74;
      dTrust += 3;
      dStanding += 3;
      line = `${beat} "You actually broke open the speculator hoardings instead of beating villagers down. Parish tally shows ${grain.toLocaleString()} tonnes back in honest circulation—keep the Blackfen wagons moving and the Ashen Voice won't need riots."`;
    } else {
      emotionPrimary = 'urgent_plea';
      intensity = 0.76;
      line = `${beat} "Count sacks, not parchment flourishes, Eldar. Domain reserves stand at ${grain.toLocaleString()} tonnes (${veyraCtx.distressLevel}/100 distress)—audit the factors before cold snaps the mill-races."`;
    }
  } else if (speaker.id === 'severic_nhal') {
    const canReferenceCassianNote = Boolean(
      cassianSum && (cassianSum.eldarKnowsSecret || cassianSum.stage === 'confronted' || cassianSum.stage === 'judged' || !cassianSum.secretProtected)
    );
    emotionPrimary = 'silken_calculus';
    intensity = 0.68;
    line = !canReferenceCassianNote
      ? `${beat} "Rumours fly faster than sledges across Night's Crown, Grand Duke, and I never buy gossip I haven't priced in coin. Bring signed surety or authenticated Valedorn bills if you wish to trade with Master Severic Nhal."`
      : `${beat} "Sentimental loyalty never cleared a single bill of exchange in Lion Square, Grand Duke. A note for ${(cassianSum?.compelledByDebtSM || 4200).toLocaleString()} silver marks is quiet arithmetic—tell me plainly what coin or neutrality Blackthorne buys before spring."`;
  } else if (speaker.id === 'roderic_vael' && (hasThreat || hasCrownOrElector || hasQuestion)) {
    emotionPrimary = 'martial_appraisal';
    intensity = 0.76;
    line = `${beat} "${banner >= 420 ? `${banner} sworn Black Banner spears change the arithmetic on Blackfen Causeway—I respect real steel on cold stone.` : `Two hundred central cadre guard your gates cleanly, yet southern pikes outnumber mountain pride three to one.`} Give me pike ratios, pass readiness, and clear winter terms—never Lion Square rhetoric."`;
  } else if (speaker.id === 'elsbeth_goldmere' && (hasGrainTrade || hasCrownOrElector || veyraCtx)) {
    reactionIntent = 'conditional_trade_counteroffer';
    emotionPrimary = 'mercantile_candor';
    intensity = 0.68;
    dStanding += 2;
    conditionalOffer = {
      type: 'goldmere_grain_charter',
      style: cogIdentity.negotiationStyle,
      condition: 'Keep Blackfen Causeway tolls audited and clear of extortion'
    };
    line = `${beat} "Goldmere speaks in wagon axles, barley grade, and cleared bridge tolls—currently ${grain.toLocaleString()} tonnes sit in Blackthorne stores. Keep Blackfen Causeway honest and Goldmere's tally-box stays open to House Garamov."`;
  } else if (hasSecretOrBetray) {
    reactionIntent = 'evidence_demanded';
    emotionPrimary = 'guarded_edge';
    intensity = 0.78;
    dTrust += stanceId === 'archive_evidence' ? 4 : -1;
    dDeterrence += 3;
    const red = speaker.redLines || 'Never act on uncorroborated whispers.';
    line = `${beat} "${speaker.id === 'cassian_garamov' ? 'Mind whose desk ink you impugn, cousin—court rumours hang innocent kin as easily as spies.' : `Whispered ink cuts deeper than arrows in an interregnum, Grand Duke.`} My line stands fixed: ${red} Bring authenticated seals touching ${v0}, not tavern conjecture."`;
  } else if (hasThreat) {
    reactionIntent = 'threat_response';
    const trig = cogIdentity?.reactionTriggers?.threat || { trust: -3, deterrence: 4, resentment: 4 };
    emotionPrimary = archetype === 'martial' ? 'cold_appraisal' : (p.deterrence > 60 || (p.courage ?? 70) > 65 ? 'defiant' : 'tense');
    intensity = 0.82;
    dDeterrence += Math.max(2, trig.deterrence + 2);
    dTrust += trig.trust;
    dResentment += trig.resentment;
    const threatCounter = togrulFearless
      ? `Threats do not make me step back, brother. If you want me to stand down, give me the order plainly. I will obey it.`
      : archetype === 'ecclesiastical'
        ? `Iron at the gate cannot coerce canonical witness on ${v0}. Withdraw the threat if you wish lawful accord.`
        : archetype === 'mercantile'
          ? `Threaten my wagons on ${v0} and winter grain prices double overnight across three marches. Price steel carefully against bread.`
          : `${speaker.rivalries ? `I already watch ${speaker.rivalries.split(',')[0].trim()}` : `force alone buys fragile compliance`}—test my patience carelessly and you trigger what neither of us wants: ${speaker.redLines || 'a closed road across midwinter'}.`;
    line = togrulFearless
      ? `${beat} "${threatCounter}"`
      : `${beat} "${banner >= 400 ? `${banner} armed Black Banner veterans earn anyone's cold calculation.` : `Two hundred central cadre still guard frost passes cleanly, I know.`} Even so, hear ${name}'s counter-weight before shouting at ${v0}: ${threatCounter}"`;
  } else if (hasGrainTrade) {
    reactionIntent = 'conditional_trade_counteroffer';
    emotionPrimary = 'calculating';
    intensity = 0.64;
    dStanding += 3;
    dTrust += 2;
    conditionalOffer = {
      type: 'winter_corridor_counteroffer',
      style: cogIdentity.negotiationStyle,
      condition: `Guarantee clean bridge tolls and escort along ${v0} before deep snow`
    };
    line = `${beat} "${grain.toLocaleString()} tonnes in Blackthorne's stone vaults buys breathing room through ${season}, not endless indulgence. ${archetypeFrame} My counteroffer is simple: guarantee clean wagon tolls and escort discipline on ${v0} and ${v1}, and you will see numbers move faster than any Lion Square promise."`;
  } else if (hasHistoryOrChronicle) {
    const bookEntity = /\b(eldar garamov|black warrant|nightfall|frostgate relief|widow'?s notch|frostwall|shaft nine|greybridge|roderan|elira)\b/i.test(rawPrompt) ? 'Eldar Garamov' : name;
    const bookHits = getChronicleContextForEntity(bookEntity, rawPrompt, 1);
    const refSnippet = (bookHits[0] || canonSnippets.find(s => s.includes('Book I')) || canonSnippets[0] || '').replace(/^\[[^\]]+\]\s*/, '');
    emotionPrimary = 'reflective';
    intensity = 0.71;
    dStanding += 4;
    dTrust += 3;
    line = `${beat} "You reach deep into the chronicle ledger, Grand Duke. ${refSnippet ? refSnippet + ' ' : ''}Measure today's oath on ${v0} against what that history already cost in blood and ink: ${speaker.publicStance}"`;
  } else if (hasCrownOrElector) {
    reactionIntent = 'succession_calculus';
    emotionPrimary = 'strategic';
    intensity = 0.70;
    dStanding += 3;
    conditionalOffer = {
      type: 'electoral_condition',
      style: cogIdentity.negotiationStyle,
      condition: `Demonstrate Compact legality and concrete protection for ${v0}`
    };
    line = `${beat} "Valedorn counts four Elector hands before anyone wears Gold safely, Grand Duke. ${speaker.politicalGoal || speaker.publicStance} Watch ${speaker.rivalries || 'quiet rivals at court'} carefully—one misstep over ${v0} hands the initiative away before spring."`;
  } else if (hasPersonal || isActionOnly) {
    emotionPrimary = 'candid';
    intensity = 0.55;
    line = /\b(?:loyalty|loyal)\b/.test(low) && speaker.id === 'cedric_ravenshield'
      ? "It means I'll tell you when I think you're wrong. I'd rather have that argument than let a bad decision stand."
      : isActionOnly ? "I saw that. What do you need?" : "I'm listening. What's on your mind?";
    concisePersonal = true;
  } else if (hasQuestion) {
    emotionPrimary = 'attentive';
    intensity = 0.60;
    dStanding += 2;
    dTrust += 1;
    line = `${beat} "${speaker.publicStance} ${archetypeFrame} Weigh every promise I make by ${v0} and ${v1}—and by my open stake: ${speaker.politicalGoal || 'maintaining real order before deep snow hits'}."`;
  } else {
    emotionPrimary = 'measured';
    intensity = 0.56;
    dTrust += stanceId === 'honour_without_vanity' ? 3 : 1;
    dStanding += stanceId === 'sovereign_law' ? 3 : 1;
    line = `${beat} "${pick([
      `Words carry weight here only where ${v0} and ${v1} match reality. ${archetypeFrame} ${speaker.publicStance}`,
      `${speaker.politicalGoal || speaker.publicStance} Guard ${v0} closely across ${season}—${speaker.fears || 'every frontier cracks fastest from neglect'}.`
    ])}"`;
  }

  // Multi-turn conversational continuity: explicitly link back to the previous turn when continuing an active exchange
  const priorPlayerTurn = [...(relation?.shortTermTurns || [])].reverse().find(t => t && t.speaker === 'Eldar' && t.text);
  const activeGrievance = (relation?.activeGrievances || [])[0] || null;
  let continuityClause = '';
  if (priorPlayerTurn && !isContinue && rawPrompt && priorPlayerTurn.text.toLowerCase() !== rawPrompt.toLowerCase()) {
    const prevSnippet = String(priorPlayerTurn.text).replace(/\s+/g, ' ').slice(0, 64);
    if (relation?.conversationThread?.openCounteroffer?.condition) {
      continuityClause = ` Following your earlier point ("${prevSnippet}"), my condition still stands: ${relation.conversationThread.openCounteroffer.condition}.`;
    } else if (!hasDisrespect && !isHollowFlattery && (relation?.shortTermTurns?.length || 0) >= 2) {
      continuityClause = ` Bearing in mind what you just placed before me ("${prevSnippet}"), I expect consistency between your words and the winter ledger.`;
    }
  }
  if (activeGrievance && !hasDisrespect && !brokenOathBelief && !overduePromise) {
    continuityClause += ` Nor have I set aside Day ${activeGrievance.day}: ${activeGrievance.summary.slice(0, 96)}.`;
  }

  // 7-axis relationship posture differentiation (high loyalty + low trust = loyal dissent; high respect + low trust = respectful caution; high fear + low trust = fearful compliance)
  const relTrust = Number(relation?.trust ?? 50);
  const relLoyalty = Number(relation?.loyalty ?? 50);
  const relRespect = Number(relation?.respect ?? 50);
  const relFear = Number(relation?.fear ?? 25);
  const relResentment = Number(relation?.resentment ?? 10);

  const thresholdStatus = relation?.thresholdStatus || evaluateDiplomaticThresholds(relation || {}, relation || {});
  let relationshipPosture = 'balanced';
  let postureClause = '';
  if (thresholdStatus.stalledByResentment) {
    relationshipPosture = 'hostile_stall';
    emotionPrimary = emotionPrimary === 'measured' ? 'resentful_restraint' : emotionPrimary;
    dTrust = Math.min(dTrust, 0);
    postureClause = ` Deep grievance bars any warm concession right now—settle the past ledger honestly before asking for new favours.`;
  } else if (relLoyalty >= 65 && (relTrust < 48 || relResentment >= 45)) {
    relationshipPosture = 'loyal_dissent';
    emotionPrimary = emotionPrimary === 'measured' ? 'loyal_dissent' : emotionPrimary;
    postureClause = ` My oath to House Garamov does not waver, Eldar—yet loyalty obliges me to warn you plainly where I doubt this course.`;
  } else if (thresholdStatus.confidentialConcessionUnlocked) {
    relationshipPosture = 'confidential_partner';
    emotionPrimary = emotionPrimary === 'measured' ? 'candid_accord' : emotionPrimary;
    postureClause = ` Trust stands firm enough between us to speak beyond public ink and weigh confidential terms.`;
  } else if (relRespect >= 70 && relTrust < 48) {
    relationshipPosture = 'respectful_caution';
    emotionPrimary = emotionPrimary === 'measured' ? 'respectful_caution' : emotionPrimary;
    postureClause = ` Your standing and command merit full courtesy, Grand Duke, though until your actions prove reliable I will keep my seals guarded.`;
  } else if (thresholdStatus.reluctantDeterrenceCompliance || (relFear >= 68 && relTrust < 45 && relLoyalty < 50)) {
    relationshipPosture = 'fearful_compliance';
    emotionPrimary = emotionPrimary === 'measured' ? 'wary_deference' : emotionPrimary;
    postureClause = ` No one forgets what Blackthorne's warrant can enforce—do not mistake careful compliance for easy trust.`;
  }

  // Weave broken oath / overdue promise / unresolved promise / epistemic uncertainty naturally into offline dialogue
  const topGoal = speaker.activeGoals?.[0]?.label || '';
  const topSemanticMem = relation?.semanticMemories?.[0]?.summary || '';
  let memoryClause = '';
  const betrayalRec = relation?.betrayalMemory;
  if (betrayalRec?.reason && (!brokenOathBelief?.summary || (betrayalRec.lastDay || 0) >= (brokenOathBelief.day || 0))) {
    dTrust = Math.min(dTrust, 1);
    memoryClause = ` (No courtesy erases Day ${betrayalRec.lastDay || 1}: ${betrayalRec.reason}.)`;
  } else if (brokenOathBelief?.summary) {
    dTrust = Math.min(dTrust, 0);
    memoryClause = ` (I have not forgotten the broken pledge: ${brokenOathBelief.summary.replace(/^\[[^\]]+\]\s*/, '').slice(0, 110)}.)`;
  } else if (overduePromise?.summary) {
    dTrust = Math.min(dTrust, 0);
    emotionPrimary = emotionPrimary === 'measured' ? 'impatient_skepticism' : emotionPrimary;
    memoryClause = ` (Your pledge from Day ${overduePromise.day ?? 1} is now overdue past Day ${overduePromise.dueDay}: ${overduePromise.summary.slice(0, 100)}.)`;
  } else if (unresolvedPromise?.summary && !line.includes(unresolvedPromise.summary.slice(0, 24))) {
    memoryClause = ` (Your open pledge from Day ${unresolvedPromise.day ?? 1} still awaits proof: ${unresolvedPromise.summary.slice(0, 100)}.)`;
  } else if (topSemanticMem && !line.includes(topSemanticMem.slice(0, 24))) {
    memoryClause = ` (${topSemanticMem.replace(/^\[[^\]]+\]\s*/, '').slice(0, 110)}.)`;
  } else if (topGoal && isContinue) {
    memoryClause = ` My foremost duty remains plain: ${topGoal}.`;
  }

  let uncertaintyClause = '';
  if (epUncertainty?.rumorOnly && firstRumor?.summary) {
    uncertaintyClause = ` Mind that what has reached my ears so far remains unverified rumour—"${String(firstRumor.summary).slice(0, 90)}"—and I will not stake a seal on hearsay alone.`;
  }

  let seatAndPactClause = '';
  const seatCond = packet?.epistemicContext?.localSeatCondition || worldContext?.localSeatCondition || null;
  const breachedPactsList = packet?.relation?.activeCommitments?.breachedPacts || worldContext?.breachedPacts || [];
  if (seatCond?.underSiege) {
    seatAndPactClause = ` Siege lines draw tight around ${seatCond.name || v0}, so every barrel and courier gate counts doubly.`;
  } else if (speaker.localGovernance?.activeCrises?.length) {
    const cr = speaker.localGovernance.activeCrises[0];
    seatAndPactClause = ` Locally in ${speaker.localGovernance.locationName}, ${cr.title.toLowerCase()} (severity ${cr.severity}%) already tests every clerk and weighhouse ledger.`;
  } else if ((seatCond?.scarcityLevel || 0) >= 42 && !hasGrainTrade) {
    seatAndPactClause = ` Grain scarcity in ${seatCond.name || v0} (${Math.round(seatCond.scarcityLevel)}/100) narrows what patience anyone can afford.`;
  } else if (breachedPactsList.length > 0 && !brokenOathBelief && !betrayalRec) {
    seatAndPactClause = ` Remember also the breached charter already staining Valedorn's ledger (${breachedPactsList[0].label}).`;
  }

  let lifeContextClause = '';
  const cLife = speaker.characterLife || null;
  if (cLife) {
    if (cLife.travelStatus === 'traveling' && cLife.intendedDestinationId) {
      lifeContextClause = ` I speak to you on the road toward ${String(cLife.intendedDestinationId).replace(/_/g, ' ')} (${cLife.travelPurpose || 'urgent business'}), so keep terms brief.`;
    } else if (cLife.interruptedBy?.reason && !line.includes(String(cLife.interruptedBy.trigger || ''))) {
      lifeContextClause = ` My ordinary duties have been set aside by ${cLife.interruptedBy.reason.toLowerCase()}—${cLife.currentActivity}.`;
    } else if (cLife.recentSocialEncounters?.[0]?.summary && (worldContext?.day || 1) >= 2 && isContinue) {
      lifeContextClause = ` Only recently, ${cLife.recentSocialEncounters[0].summary.charAt(0).toLowerCase()}${cLife.recentSocialEncounters[0].summary.slice(1)}`;
    }
  }

  if (isTogrul || isKael) {
    emotionPrimary = 'flat_composure';
    intensity = 0.2;
  }

  const fullText = concisePersonal ? line : baselineReply
    ? `${baselineReply} ${line}${continuityClause}${lifeContextClause}${postureClause}${traitLens ? ` ${traitLens}` : ''}${seatAndPactClause}${uncertaintyClause}${memoryClause}`
    : `${line}${continuityClause}${lifeContextClause}${postureClause}${traitLens ? ` ${traitLens}` : ''}${seatAndPactClause}${uncertaintyClause}${memoryClause}`;

  return {
    source: 'offline_cognitive_engine',
    engineKind: 'deterministic_rule_engine',
    isLiveLLM: false,
    isOfflineDeterministic: true,
    mode: 'OFFLINE_FALLBACK',
    provider: 'offline',
    archetype,
    negotiationStyle: cogIdentity.negotiationStyle,
    reactionIntent,
    conditionalOffer,
    relationshipPosture,
    text: fullText,
    reply: fullText,
    reply_text: fullText,
    emotional_state: { primary: emotionPrimary, intensity },
    hidden_thought: speaker.hiddenThought || '',
    relationship_deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence, resentment: dResentment },
    memory_writes: rawPrompt && !isContinue ? [{ kind: hasDisrespect ? 'GRIEVANCE' : 'EXCHANGE', summary: `Discussed "${rawPrompt.slice(0, 70)}"`, salience: hasDisrespect ? 0.8 : 0.55, importance: hasDisrespect ? 0.8 : 0.55, emotionalImpact: hasDisrespect ? -0.55 : 0.1 }] : [],
    proposed_actions: [],
    follow_up_hooks: [
      conditionalOffer ? `Negotiate ${firstName}'s condition on ${v0}` : `Ask ${firstName} about ${v0}`,
      hasPersonal ? `*Offer ${firstName} a concrete winter pledge*` : `Ask ${firstName} what they fear most about ${season}`,
      speaker.rivalries ? `Ask ${firstName} about ${speaker.rivalries.split(',')[0].trim()}` : `Ask ${firstName}'s price for a signed pact`
    ],
    canonCitations: canonSnippets.slice(0, 2)
  };
}

/**
 * Primary async dialogue bridge: sends structured request to /api/npc/converse (or direct OpenAI-compatible URL)
 * when online mode is active; returns clean LIVE_ERROR when upstream fails unless allowOfflineFallback is true,
 * and falls back seamlessly to deterministic offline synthesis when mode is offline_local.
 */
export function extractPartialReplyText(rawJsonBuffer = '') {
  const m = String(rawJsonBuffer || '').match(/"reply_text"\s*:\s*"((?:\\.|[^"\\])*)/);
  if (!m) return '';
  try {
    return JSON.parse(`"${m[1]}"`);
  } catch {
    return m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
}

export async function generateCognitiveResponse(params) {
  const packet = buildCognitivePromptPacket(params);
  const status = getGeminiBridgeStatus();
  const userCfg = getAIEngineSettings();
  const fetchFn = params?.fetchImpl || (typeof fetch === 'function' ? fetch : null);

  if (status.mode === 'external_endpoint' && userCfg.preset !== 'offline' && fetchFn) {
    const runtimeCfg = (typeof window !== 'undefined' && window.__BLACK_WARRANT_GEMINI_CONFIG__) || null;
    const url = params?.endpointUrl || bridgeConfig.endpointUrl || runtimeCfg?.endpointUrl;
    if (url) {
      const isProxyPath = url.startsWith('/api/');
      const isLocalTarget = ['locally_uncensored', 'ollama', 'koboldcpp'].includes(userCfg.preset)
        || /localhost|127\.0\.0\.1/i.test(userCfg.baseUrl || (!isProxyPath ? url : ''));
      const reqTimeoutMs = isLocalTarget ? 185000 : bridgeConfig.timeoutMs;
      let timer = null;
      try {
        const controller = new AbortController();
        timer = setTimeout(() => controller.abort(new Error(`AI request timed out after ${Math.round(reqTimeoutMs / 1000)}s`)), reqTimeoutMs);
        let resp;
        if (isProxyPath) {
          const bwToken = (typeof document !== 'undefined' && document.querySelector('meta[name="bw-token"]')?.getAttribute('content')) || '';
          const wantsStream = typeof params?.onStreamToken === 'function';
          const proxyHeaders = { 'Content-Type': 'application/json' };
          if (bwToken) proxyHeaders['X-BW-Token'] = bwToken;
          resp = await fetchFn(url, {
            method: 'POST',
            headers: proxyHeaders,
            body: JSON.stringify({ model: status.model, packet, engineConfig: userCfg, stream: wantsStream }),
            signal: controller.signal
          });
        } else {
          // Direct OpenAI-compatible browser call (when opened statically with a CORS-enabled URL)
          const clean = url.replace(/\/+$/, '');
          const chatUrl = clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`;
          const headers = { 'Content-Type': 'application/json' };
          if (userCfg.apiKey) headers.Authorization = `Bearer ${userCfg.apiKey}`;
          resp = await fetchFn(chatUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model: status.model,
              messages: [
                { role: 'system', content: [NATURAL_DIALOGUE_GUIDANCE, buildFirewallSystemGuardrails(packet), `You are ${packet.speaker.name} (${packet.speaker.title}). ${packet.speaker.voice}.`, packet.speaker.affectProfile ? `Affect canon: ${JSON.stringify(packet.speaker.affectProfile)}.` : '', packet.speaker.relationshipBond ? `Relationship canon: ${JSON.stringify(packet.speaker.relationshipBond)}. Preserve the explicit relationship facts; do not infer marriage or consent.` : '', packet.speaker.literaryProfile ? `Character-specific literary guidance: ${formatCharacterLiteraryGuidance(packet.speaker.literaryProfile)} Do not invent events, reveal protected knowledge, or override established canon.` : '', `Reply naturally in character, using action only when useful. Return ONLY JSON with reply_text, emotional_state, hidden_thought, proposed_actions and optional physical_action ({kind: move|posture|pickup|putdown, object, posture, room}), boundary_decision (accepted, declined or undecided) and scene_update ({room, decision: accepted or declined}) for an explicitly requested room transition. Do not invent consent or completed actions. ${canSpeakerProposeSovereignOrders(packet.speaker) ? 'If proposing an action, command MUST be one of [ISSUE_DIPLOMATIC_PERMIT, REVOKE_DIPLOMATIC_PERMIT, MUSTER_BANNER, ORDER_GRAIN_IMPORT, COURT_ELECTOR, SET_ORDINANCE, RESPOND_TO_PACT, DISPATCH_TRADE_CONVOY, COMMISSION_CHANCERY_INQUIRY] with valid params (or [] if none).' : 'Return proposed_actions: [].'}`].filter(Boolean).join('\n') },
                ...normalizeDialogueHistory(packet.relation?.shortTermTurns, packet.speaker.id),
                { role: 'user', content: [ buildFirewallWorldSnapshot(packet), serializeEpistemicContextBlock(packet.epistemicContext), 'Character canon: ' + JSON.stringify(buildDialogueIdentity(packet.speaker)), packet.agency ? 'Character agency: ' + JSON.stringify(packet.agency) : '', packet.scene ? 'Current scene: ' + JSON.stringify(packet.scene) : '', packet.boundary ? 'Current boundary: ' + JSON.stringify(packet.boundary) : '', packet.canonFacts?.length ? 'Verified facts: ' + JSON.stringify(packet.canonFacts) : '', packet.relation?.recentMemories?.length ? 'Relevant memories: ' + JSON.stringify(packet.relation.recentMemories) : '', packet.canonSnippets?.length ? 'Verified context: ' + JSON.stringify(packet.canonSnippets) : '', packet.rewriteOf ? 'Rewrite without changing prior outcomes: ' + packet.rewriteOf : '', packet.playerPrompt || 'Continue.' ].filter(Boolean).join('\n') }
              ],
              max_tokens: isLocalTarget ? 420 : 680,
              temperature: 0.8
            }),
            signal: controller.signal
          });
        }
        clearTimeout(timer);
        let data = null;
        const ctype = String(resp.headers?.get?.('content-type') || '').toLowerCase();
        if (resp.ok && ctype.includes('text/event-stream') && resp.body && typeof resp.body.getReader === 'function') {
          const reader = resp.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const frames = buf.split('\n\n');
            buf = frames.pop() || '';
            for (const frame of frames) {
              for (const line of frame.split('\n')) {
                if (!line.startsWith('data:')) continue;
                const jsonStr = line.slice(5).trim();
                if (!jsonStr || jsonStr === '[DONE]') continue;
                try {
                  const evt = JSON.parse(jsonStr);
                  if (typeof evt.partial === 'string' && evt.partial && typeof params?.onStreamToken === 'function') {
                    params.onStreamToken(evt.partial);
                  }
                  if (evt.done && evt.result) data = evt.result;
                  else if (evt.error) data = evt;
                } catch {}
              }
            }
          }
        } else {
          data = await resp.json().catch(() => null);
        }
        const validated = resp.ok ? validateCognitiveResponsePayload(data) : { valid: false, reason: data?.errorMessage || data?.error?.message || `HTTP ${resp.status}` };
        if (resp.ok && validated.valid) {
          const norm = validated.normalized;
          bridgeConfig.lastModeBadge = data.mode || bridgeConfig.lastModeBadge || 'LIVE_OPENROUTER';
          bridgeConfig.lastProvider = data.provider || userCfg.preset || 'openrouter';
          return {
            ok: true,
            source: 'external_endpoint',
            mode: bridgeConfig.lastModeBadge,
            provider: bridgeConfig.lastProvider,
            model: data.model || status.model,
            text: norm.reply_text,
            reply: norm.reply_text,
            reply_text: norm.reply_text,
            emotional_state: norm.emotional_state,
            scene_update: norm.scene_update,
            boundary_decision: norm.boundary_decision,
            physical_action: norm.physical_action,
            hidden_thought: norm.hidden_thought || norm.whisper_advice || '',
            whisper_advice: norm.whisper_advice || '',
            conversational_intent: norm.conversational_intent || 'parley',
            relationship_deltas: norm.relationship_deltas,
            memory_writes: norm.memory_writes,
            proposed_actions: norm.proposed_actions,
            follow_up_hooks: norm.follow_up_hooks,
            canonCitations: packet.canonSnippets.slice(0, 2)
          };
        }
        const errMsg = validated.reason || `HTTP ${resp.status}`;
        if (params?.allowOfflineFallback) {
          return { ...synthesizeOfflineDialogue(packet), degradedFromLive: true, liveFailureReason: errMsg };
        }
        return { ok: false, error: true, mode: 'LIVE_ERROR', errorCode: resp.status || 422, errorMessage: errMsg };
      } catch (err) {
        if (timer) clearTimeout(timer);
        const errMsg = err?.message || 'Endpoint unreachable or timed out';
        if (params?.allowOfflineFallback) {
          return { ...synthesizeOfflineDialogue(packet), degradedFromLive: true, liveFailureReason: errMsg };
        }
        return { ok: false, error: true, mode: 'LIVE_ERROR', errorCode: 503, errorMessage: errMsg };
      }
    }
  }

  return synthesizeOfflineDialogue(packet);
}

/**
 * One-click "Test Live AI & Voice Connection" diagnostic check.
 * Reports real HTTP status, model name, latency (ms), JSON schema validity, and TTS readiness,
 * never fabricating success when unconfigured or running in offline mode.
 */
export async function testLiveAiAndVoiceConnection(opts = {}) {
  const t0 = Date.now();
  const userCfg = getAIEngineSettings();
  const status = getGeminiBridgeStatus();
  const simState = opts.simState || null;
  const fetchFn = opts.fetchImpl || (typeof fetch === 'function' ? fetch : null);

  let ttsProviders = { gemini: false, groq: false, elevenlabs: false, openai: false, browserWebSpeech: true };
  let ttsReady = false;
  let ttsHttpStatus = 0;

  if (fetchFn && opts.checkTtsStatus !== false) {
    try {
      const ttsResp = await fetchFn('/api/tts-status', { signal: AbortSignal.timeout(2500) });
      ttsHttpStatus = ttsResp.status;
      if (ttsResp.ok) {
        const ttsData = await ttsResp.json().catch(() => ({}));
        const rawProv = ttsData?.providers || ttsData?.ttsProviders || null;
        if (rawProv && typeof rawProv === 'object') {
          ttsProviders = {
            ...ttsProviders,
            ...rawProv,
            gemini: Boolean(rawProv.gemini || rawProv.geminiTts),
            groq: Boolean(rawProv.groq || rawProv.groqTts),
            elevenlabs: Boolean(rawProv.elevenlabs),
            openai: Boolean(rawProv.openai || rawProv.openaiTts || rawProv.custom)
          };
        }
        ttsReady = Boolean(ttsProviders.gemini || ttsProviders.groq || ttsProviders.elevenlabs || ttsProviders.openai);
      }
    } catch {
      ttsHttpStatus = 0;
    }
  }

  const activeCloudTtsList = Object.entries(ttsProviders)
    .filter(([k, v]) => !['browserWebSpeech', 'geminiTts', 'groqTts', 'openaiTts'].includes(k) && Boolean(v))
    .map(([k]) => k.toUpperCase());
  const ttsSummary = ttsReady
    ? `Neural Ready (${activeCloudTtsList.join(', ')})`
    : 'Unconfigured (Browser WebSpeech / Baked MP3 Fallback)';

  if (userCfg.preset === 'offline' || userCfg.mode === 'offline') {
    const latencyMs = Math.max(1, Date.now() - t0);
    return {
      ok: false,
      httpStatus: 0,
      model: 'offline_cognitive_engine',
      provider: 'offline',
      latencyMs,
      schemaValid: false,
      ttsReady,
      ttsHttpStatus,
      ttsProviders,
      ttsSummary,
      message: `Offline Mode Active (HTTP 0 · No live LLM call made · ${latencyMs} ms · Schema: N/A · TTS: ${ttsSummary})`
    };
  }

  const runtimeCfg = (typeof window !== 'undefined' && window.__BLACK_WARRANT_GEMINI_CONFIG__) || null;
  const host = (typeof window !== 'undefined' && window.location?.hostname) || '';
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  let url = opts.endpointUrl || bridgeConfig.endpointUrl || runtimeCfg?.endpointUrl || (userCfg.baseUrl || null);

  if (!url && isLocalHost && fetchFn) {
    try {
      const stResp = await fetchFn('/api/cognitive-status', { signal: AbortSignal.timeout(2000) });
      if (stResp.ok) {
        const stInfo = await stResp.json().catch(() => ({}));
        if (stInfo?.onlineConfigured || userCfg.apiKey || userCfg.baseUrl) {
          url = '/api/npc/converse';
        }
      }
    } catch {
      url = null;
    }
  }

  if (!url || !fetchFn) {
    const latencyMs = Math.max(1, Date.now() - t0);
    return {
      ok: false,
      httpStatus: 0,
      model: userCfg.model || status.model || 'unconfigured',
      provider: userCfg.preset || 'none',
      latencyMs,
      schemaValid: false,
      ttsReady,
      ttsHttpStatus,
      ttsProviders,
      ttsSummary,
      message: `Unconfigured (HTTP 0 · Model: ${userCfg.model || 'none'} · ${latencyMs} ms · Schema: INVALID · TTS: ${ttsSummary})`
    };
  }

  const packet = buildCognitivePromptPacket({
    character: {
      id: 'rovan_iii',
      name: 'King Rovan III',
      title: 'King of Garam',
      polityId: 'garam',
      voice: 'Direct winter monarch',
      publicStance: 'Guard northern roads'
    },
    record: { trust: 50, standing: 50, deterrence: 50, shortTerm: [] },
    simState,
    stanceId: 'sovereign_law',
    playerPrompt: 'Report northern frontier readiness in one concise sentence.'
  });

  const isProxyPath = url.startsWith('/api/');
  const isLocalTarget = ['locally_uncensored', 'ollama', 'koboldcpp'].includes(userCfg.preset)
    || /localhost|127\.0\.0\.1/i.test(userCfg.baseUrl || (!isProxyPath ? url : ''));
  const reqTimeoutMs = opts.timeoutMs || (isLocalTarget ? 15000 : 10000);

  let timer = null;
  try {
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(new Error(`Diagnostic timed out after ${Math.round(reqTimeoutMs / 1000)}s`)), reqTimeoutMs);
    let resp;
    if (isProxyPath) {
      const bwToken = opts.bwToken || (typeof document !== 'undefined' && document.querySelector('meta[name="bw-token"]')?.getAttribute('content')) || '';
      const proxyHeaders = { 'Content-Type': 'application/json' };
      if (bwToken) proxyHeaders['X-BW-Token'] = bwToken;
      resp = await fetchFn(url, {
        method: 'POST',
        headers: proxyHeaders,
        body: JSON.stringify({ model: status.model, packet, engineConfig: userCfg }),
        signal: controller.signal
      });
    } else {
      const clean = url.replace(/\/+$/, '');
      const chatUrl = clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`;
      const headers = { 'Content-Type': 'application/json' };
      if (userCfg.apiKey) headers.Authorization = `Bearer ${userCfg.apiKey}`;
      resp = await fetchFn(chatUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: status.model,
          messages: [
            { role: 'system', content: 'Return JSON with reply_text and emotional_state ({primary, intensity}).' },
            { role: 'user', content: packet.playerPrompt }
          ],
          max_tokens: 180,
          temperature: 0.5
        }),
        signal: controller.signal
      });
    }
    clearTimeout(timer);
    const latencyMs = Math.max(1, Date.now() - t0);
    const httpStatus = Number(resp.status || 0);
    const data = await resp.json().catch(() => ({}));
    const replyText = String(data?.reply_text || data?.dialogue || data?.text || data?.choices?.[0]?.message?.content || '').trim();
    const hasEmotionObj = Boolean(
      (data?.emotional_state && typeof data.emotional_state.primary === 'string') ||
      (!isProxyPath && replyText.length > 0)
    );
    const schemaValid = Boolean(resp.ok && !data?.error && replyText.length > 0 && hasEmotionObj);
    const resolvedModel = data?.model || userCfg.model || status.model || 'unknown';
    const resolvedProvider = data?.provider || userCfg.preset || 'unknown';

    if (resp.ok && schemaValid) {
      return {
        ok: true,
        httpStatus,
        model: resolvedModel,
        provider: resolvedProvider,
        latencyMs,
        schemaValid: true,
        ttsReady,
        ttsHttpStatus,
        ttsProviders,
        ttsSummary,
        message: `LIVE OK (HTTP ${httpStatus} · Model: ${resolvedModel} · ${latencyMs} ms · JSON Schema: VALID · TTS: ${ttsSummary})`
      };
    }

    const errReason = data?.errorMessage || data?.error?.message || (resp.ok ? 'Invalid JSON schema returned' : `HTTP ${httpStatus}`);
    return {
      ok: false,
      httpStatus,
      model: resolvedModel,
      provider: resolvedProvider,
      latencyMs,
      schemaValid,
      ttsReady,
      ttsHttpStatus,
      ttsProviders,
      ttsSummary,
      message: `LIVE FAILED (HTTP ${httpStatus} · Model: ${resolvedModel} · ${latencyMs} ms · JSON Schema: ${schemaValid ? 'VALID' : 'INVALID'} · Error: ${errReason} · TTS: ${ttsSummary})`
    };
  } catch (err) {
    if (timer) clearTimeout(timer);
    const latencyMs = Math.max(1, Date.now() - t0);
    return {
      ok: false,
      httpStatus: 503,
      model: userCfg.model || status.model || 'unknown',
      provider: userCfg.preset || 'unknown',
      latencyMs,
      schemaValid: false,
      ttsReady,
      ttsHttpStatus,
      ttsProviders,
      ttsSummary,
      message: `UNREACHABLE (HTTP 503 · Model: ${userCfg.model || status.model} · ${latencyMs} ms · JSON Schema: INVALID · Error: ${err?.message || 'Connection failed'} · TTS: ${ttsSummary})`
    };
  }
}

