/**
 * Dedicated ES6 Module: Cognitive Dialogue Bridge (game/gemini-bridge.js)
 * Assembles character canon, 558-card verified facts, episodic memories,
 * and 4-axis RDR2 morality into structured literary responses.
 *
 * Operates 100% FREE & OFFLINE by default via the deterministic combinatorial
 * literary synthesis engine, while seamlessly connecting to POST /api/npc/converse
 * when running on localhost or when configured with an external proxy URL.
 */

import { storyCardBridge } from './story-card-bridge.js';
import { MARCH_RATES_KM_DAY } from './logistics.js';
import { resolveLocationId } from './canon-data.js';

const bridgeConfig = {
  mode: 'offline_local', // 'offline_local' | 'external_endpoint'
  endpointUrl: null,
  model: 'gemini-flash-latest',
  timeoutMs: 18000,
  lastModeBadge: 'OFFLINE_FALLBACK',
  lastProvider: 'offline'
};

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
  if (typeof window === 'undefined' || typeof fetch !== 'function') return getGeminiBridgeStatus();
  const host = window.location?.hostname || '';
  if (host === 'localhost' || host === '127.0.0.1') {
    try {
      const res = await fetch('/api/cognitive-status', { signal: AbortSignal.timeout(1800) });
      if (res.ok) {
        const info = await res.json();
        const hasAny = info?.providers && (info.providers.gemini || info.providers.groq || info.providers.openrouter);
        if (hasAny) {
          configureGeminiBridge({ endpointUrl: '/api/npc/converse' });
          bridgeConfig.lastModeBadge = info.providers.gemini ? 'LIVE_GEMINI' : (info.providers.groq ? 'LIVE_GROQ' : 'LIVE_OPENROUTER');
          bridgeConfig.lastProvider = info.providers.gemini ? 'gemini' : (info.providers.groq ? 'groq' : 'openrouter');
        }
      }
    } catch {
      // Static server without /api/cognitive-status -> stay cleanly offline
    }
  }
  return getGeminiBridgeStatus();
}

export function getGeminiBridgeStatus() {
  const runtimeCfg = (typeof window !== 'undefined' && window.__BLACK_WARRANT_GEMINI_CONFIG__) || null;
  const activeEndpoint = bridgeConfig.endpointUrl || runtimeCfg?.endpointUrl || null;
  const badge = activeEndpoint ? bridgeConfig.lastModeBadge : 'OFFLINE_FALLBACK';
  return {
    mode: activeEndpoint ? 'external_endpoint' : 'offline_local',
    modeBadge: badge,
    provider: activeEndpoint ? bridgeConfig.lastProvider : 'offline',
    onlineConfigured: Boolean(activeEndpoint),
    model: runtimeCfg?.model || bridgeConfig.model,
    offlineGuaranteed: true,
    indexedCards: storyCardBridge.cards.length || storyCardBridge.coreCards.length,
    label: activeEndpoint
      ? `[${badge.replace('_', ' ')}] Live Cognitive Proxy (Offline Fallback Ready)`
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

/**
 * Assemble grounded structured prompt packet combining 558-card canon,
 * 3-tier per-NPC memories, Knowledge Fog-of-War, 4-axis morality, and live world state.
 */
export function buildCognitivePromptPacket({
  character,
  record,
  simState,
  graph = null,
  worldStateSummary,
  stance,
  stanceId,
  topic,
  topicLabel,
  playerPrompt = '',
  attachedEvidence = [],
  baselineReply = ''
}) {
  const resolvedStanceId = stanceId || stance?.id || 'sovereign_law';
  const resolvedTopicLabel = topicLabel || topic?.label || '';
  const canonSnippets = storyCardBridge.getGroundedCanonSnippet(
    character?.name || '',
    `${resolvedTopicLabel} ${playerPrompt || ''}`
  );
  const eco = simState?.economy || {};
  const log = simState?.logistics?.blackBanner || {};
  const mor = simState?.morality || {};
  const weather = simState?.weather || {};

  const knownEvents = filterKnownEventsForNPC(character?.locationId, simState, graph);
  const eventLines = knownEvents.slice(0, 4).map(e => `[${e.reliability || 'VERIFIED_DOCUMENT'}] ${e.title}: ${e.summary}`);

  return {
    speaker: {
      id: character?.id,
      name: character?.name,
      title: character?.title,
      polityId: character?.polityId,
      voice: character?.voice || '',
      vocabulary: character?.vocabulary || '',
      publicStance: character?.publicStance,
      hiddenThought: character?.hiddenThought,
      coreSecret: character?.coreSecret || '',
      redLines: character?.redLines || '',
      personality: character?.personality || {}
    },
    relation: {
      trust: record?.trust ?? 50,
      standing: record?.standing ?? 50,
      deterrence: record?.deterrence ?? 50,
      respect: record?.respect ?? 50,
      loyalty: record?.loyalty ?? 50,
      affection: record?.affection ?? 45,
      resentment: record?.resentment ?? 10,
      recentMemories: (record?.memories || []).slice(0, 6),
      shortTermTurns: (record?.shortTerm || []).slice(-8),
      episodicPromises: (record?.episodic || []).slice(0, 5),
      longTermSummary: record?.longTermSummary || ''
    },
    worldContext: {
      day: worldStateSummary?.day || (simState?.meta?.totalDaysElapsed || 0) + 1,
      season: weather.season || 'Late Autumn',
      treasurySM: Math.round(eco.treasurySM || 38500),
      grainStoresT: Math.round(eco.grainStoresT || 1900),
      blackBannerReady: worldStateSummary?.bannerMobilized || log.mobilizedStrength || 200,
      morality: {
        honour: mor.honour ?? 42,
        legality: mor.legality ?? 56,
        dread: mor.dread ?? 18,
        mercy: mor.mercy ?? 22
      }
    },
    stanceId: resolvedStanceId,
    topicLabel: resolvedTopicLabel,
    playerPrompt,
    attachedEvidence,
    baselineReply,
    canonSnippets: [...eventLines, ...canonSnippets]
  };
}

/**
 * Deterministic 100% Offline Literary Combinatorial Synthesis Engine.
 */
export function synthesizeOfflineDialogue(packet) {
  const { speaker, relation, worldContext, stanceId, topicLabel, playerPrompt, baselineReply, canonSnippets } = packet;
  const name = speaker.name || 'The Envoy';
  const p = speaker.personality || {};
  const grain = worldContext.grainStoresT;
  const banner = worldContext.blackBannerReady;
  const season = worldContext.season;

  const grainNote = grain < 1200
    ? `Every granary clerk knows Blackthorne's winter reserve has dipped to ${grain.toLocaleString()} tonnes.`
    : `With ${grain.toLocaleString()} tonnes still sealed in the mountain granaries, you speak from material strength rather than desperation.`;

  const bannerNote = banner >= 650
    ? `With ${banner} sworn Black Banner fighters already under harness, no council room south of Frostgate treats your seal lightly.`
    : banner >= 400
      ? `The 24-hour vanguard (${banner} sworn) gives your words unmistakable weight along the corridors.`
      : `Even with only the 200-man central cadre standing watch at Blackthorne Bastion, the reputation of the Black Warrant fills the silence.`;

  const canonAnchor = canonSnippets.length
    ? ` [Archive cross-check: ${canonSnippets[0].split(':')[0]}]`
    : '';

  const customLine = playerPrompt
    ? ` Addressing your words ("${playerPrompt.slice(0, 110)}"), `
    : ' ';

  let prose = '';
  let dTrust = 2;
  let dStanding = 2;
  let dDeterrence = 0;

  if (stanceId === 'sovereign_law') {
    dStanding = 5;
    prose = `${name} traces the waxed Compact seal before answering.${customLine}"Written law survives louder lords, Grand Duke. Under the Garamov Compact and the Law of the Seven Electors, jurisdiction is proven by pillars and charters—not rumour. ${grainNote}"`;
  } else if (stanceId === 'black_warrant') {
    dDeterrence = 6;
    prose = `A chill settles across the oak council table as ${name} weighs the silence.${customLine}"${bannerNote} If you mean to enforce your position across ${season}, state your terms plainly—deterrence works best when both sides count the wagons honestly."`;
  } else if (stanceId === 'honour_without_vanity') {
    dTrust = 5;
    prose = `${name}'s shoulders relax slightly at the measured restraint in your tone.${customLine}"Honour without vanity is rare while the Lion Crown sits empty. Keep the roads lawful through ${season}, and you will find allies who remember deeds longer than court flattery."`;
  } else if (stanceId === 'archive_evidence') {
    dStanding = 4;
    dTrust = 3;
    prose = `${name} draws a ledger folio closer and checks the seal marks.${customLine}"Good—let authenticated records settle '${topicLabel || 'this dispute'}'. Waybills, survey sheets, and sworn witnesses weigh heavier than whisperers from Lion Square."`;
  } else {
    dTrust = 5;
    const inner = p.paranoia > 65 && relation.trust < 55
      ? `"Candor is a luxury in an interregnum, Eldar—yet I will grant you this much: ${speaker.hiddenThought || 'everyone in Valedorn counts grain carts before crowns.'}"`
      : `"Between us, without scribes at the door: ${speaker.hiddenThought || 'winter will judge every claimant harsher than any Elector.'}"`;
    prose = `${name} glances toward the closed lancet shutters and lowers their voice.${customLine}${inner}`;
  }

  const fullText = baselineReply
    ? `${baselineReply} ${prose}${canonAnchor}`
    : `${prose}${canonAnchor}`;

  return {
    source: 'offline_cognitive_engine',
    mode: 'OFFLINE_FALLBACK',
    provider: 'offline',
    text: fullText,
    reply: fullText,
    reply_text: fullText,
    emotional_state: { primary: 'guarded_attention', intensity: 0.55 },
    hidden_thought: speaker.hiddenThought || '',
    relationship_deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
    memory_writes: playerPrompt ? [{ kind: 'EXCHANGE', summary: `Discussed "${playerPrompt.slice(0, 70)}"`, importance: 0.5 }] : [],
    proposed_actions: [],
    follow_up_hooks: [
      `Ask ${name} about winter grain & Blackfen tolls`,
      `Sound out ${name}'s stance on the Seven Electors`
    ],
    canonCitations: canonSnippets.slice(0, 2)
  };
}

/**
 * Primary async dialogue bridge: tries configured external endpoint (/api/npc/converse),
 * otherwise falls back transparently to offline synthesis with zero errors.
 */
export async function generateCognitiveResponse(params) {
  const packet = buildCognitivePromptPacket(params);
  const status = getGeminiBridgeStatus();

  if (status.mode === 'external_endpoint' && typeof fetch === 'function') {
    const runtimeCfg = (typeof window !== 'undefined' && window.__BLACK_WARRANT_GEMINI_CONFIG__) || null;
    const url = bridgeConfig.endpointUrl || runtimeCfg?.endpointUrl;
    if (url) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), bridgeConfig.timeoutMs);
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: status.model, packet }),
          signal: controller.signal
        });
        clearTimeout(timer);
        if (resp.ok) {
          const data = await resp.json();
          const text = String(data?.reply_text || data?.text || '').trim();
          if (text) {
            bridgeConfig.lastModeBadge = data.mode || 'LIVE_GEMINI';
            bridgeConfig.lastProvider = data.provider || 'gemini';
            return {
              source: 'external_endpoint',
              mode: bridgeConfig.lastModeBadge,
              provider: bridgeConfig.lastProvider,
              model: data.model || status.model,
              text,
              reply: text,
              reply_text: text,
              emotional_state: data.emotional_state || { primary: 'composed', intensity: 0.6 },
              hidden_thought: data.hidden_thought || '',
              conversational_intent: data.conversational_intent || 'parley',
              relationship_deltas: data.relationship_deltas || { trust: 0, standing: 0, deterrence: 0 },
              memory_writes: Array.isArray(data.memory_writes) ? data.memory_writes : [],
              proposed_actions: Array.isArray(data.proposed_actions) ? data.proposed_actions : [],
              follow_up_hooks: Array.isArray(data.follow_up_hooks) ? data.follow_up_hooks : [],
              canonCitations: packet.canonSnippets.slice(0, 2)
            };
          }
        }
      } catch {
        bridgeConfig.lastModeBadge = 'OFFLINE_FALLBACK';
        bridgeConfig.lastProvider = 'offline';
      }
    }
  }

  return synthesizeOfflineDialogue(packet);
}
