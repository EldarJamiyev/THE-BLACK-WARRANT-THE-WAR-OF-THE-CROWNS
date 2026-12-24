import http from 'node:http';
import { normalizeDialogueHistory, buildDialogueIdentity } from './game/dialogue-runtime.js';
import { NATURAL_DIALOGUE_GUIDANCE } from './game/dialogue-style.js';
import { isProviderDialogueRefusal } from './game/dialogue-quality.js';
import {
  buildFirewallSystemGuardrails,
  buildFirewallWorldSnapshot,
  serializeEpistemicContextBlock,
  normalizeAttachedEvidenceList,
  canSpeakerProposeSovereignOrders
} from './game/epistemic-firewall.js';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveCharacterVoiceCast } from './game/npc-dossiers.js';
import { GameSimulation } from './game/engine-core.js';
import { createSimProtocolDispatcher } from './game/sim-protocol.js';

// Separate rate bucket map for /api/sim/* endpoints
const simRateBuckets = new Map();

export function isOpenRouterHost(urlStr = '') {
  try {
    return new URL(String(urlStr || '').trim()).hostname.toLowerCase() === 'openrouter.ai';
  } catch {
    return false;
  }
}

function escapeHtmlAttr(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const TOKEN_INJECT_HTML_FILES = new Set(['game.html', 'index.html']);

const SIM_BRIDGE_SESSIONS = new Map();
const MAX_SIM_BRIDGE_SESSIONS = 8;
const SIM_BRIDGE_TTL_MS = 30 * 60 * 1000;

function pruneSimBridgeSessions() {
  const now = Date.now();
  for (const [id, entry] of SIM_BRIDGE_SESSIONS.entries()) {
    if (now - entry.lastAccess > SIM_BRIDGE_TTL_MS) {
      SIM_BRIDGE_SESSIONS.delete(id);
    }
  }
  while (SIM_BRIDGE_SESSIONS.size >= MAX_SIM_BRIDGE_SESSIONS) {
    const oldest = SIM_BRIDGE_SESSIONS.keys().next().value;
    SIM_BRIDGE_SESSIONS.delete(oldest);
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

function loadLocalEnv() {
  const env = { ...process.env };
  for (const file of ['.env.local', '.env']) {
    const full = path.join(__dirname, file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && val && !env[key]) env[key] = val;
    }
  }
  return env;
}

const LOCAL_ENV = loadLocalEnv();
const ALLOW_LAN = (process.env.ALLOW_LAN || LOCAL_ENV.ALLOW_LAN) === '1';
const BIND_HOST = ALLOW_LAN ? (process.env.HOST || '0.0.0.0') : '127.0.0.1';
const API_AUTH_TOKEN = process.env.BW_API_TOKEN || crypto.randomBytes(32).toString('hex');

export function getApiAuthToken() {
  return API_AUTH_TOKEN;
}

export const ALLOWED_CLOUD_LLM_HOSTS = Object.freeze([
  'openrouter.ai',
  'api.groq.com',
  'api.mistral.ai',
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'api.featherless.ai',
  'api.together.xyz',
  'api.deepseek.com',
  'api.anthropic.com',
  'api.x.ai'
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm'
};

// Bounded sliding-window rate limiter with stale-key eviction & max tracked client cap
const MAX_RATE_BUCKETS = 2048;
const rateBuckets = new Map();

function pruneRateMap(buckets, now, windowMs, maxSize = MAX_RATE_BUCKETS) {
  for (const [key, timestamps] of buckets) {
    const active = timestamps.filter(ts => now - ts < windowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else if (active.length !== timestamps.length) {
      buckets.set(key, active);
    }
  }
  while (buckets.size > maxSize) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

function allowRateLimitInBucket(buckets, ip, limit = 20, windowMs = 60000, now = Date.now(), maxSize = MAX_RATE_BUCKETS) {
  const key = String(ip || 'local').slice(0, 128);
  if (buckets.size >= Math.max(64, Math.floor(maxSize * 0.75))) {
    pruneRateMap(buckets, now, windowMs, maxSize);
  }
  const existing = buckets.get(key);
  const list = existing ? existing.filter(ts => now - ts < windowMs) : [];
  if (list.length >= limit) {
    buckets.delete(key);
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  // Refresh insertion order for LRU eviction and enforce strict bucket ceiling
  buckets.delete(key);
  buckets.set(key, list);
  if (buckets.size > maxSize) {
    pruneRateMap(buckets, now, windowMs, maxSize);
  }
  return true;
}

function allowRateLimit(ip, limit = 20, windowMs = 60000, now = Date.now(), maxSize = MAX_RATE_BUCKETS) {
  return allowRateLimitInBucket(rateBuckets, ip, limit, windowMs, now, maxSize);
}

const ROOT_REALPATH = fs.realpathSync(__dirname);

const PUBLIC_ROOT_FILES = new Set([
  'game.html',
  'index.html',
  'showcase.html',
  'black_warrant_fandom_ultimate.html',
  'sw.js',
  'manifest.webmanifest',
  'adventure-USN2mtkSgpdm-story-cards-548.json',
  'archive-experience.js',
  'fandom-lore.css',
  'fandom-lore.js',
  'fandom-lore-data.js',
  'chronicle-tools.js',
  'chronicle-tools.css',
  'world-map.js',
  'world-map.css',
  'favicon.ico',
  'ELDAR_GARAMOV_CANON.md',
  'WORLD_ATLAS_SEVEN_EMPIRES.md',
  'The_Black_Warrant_The_War_of_the_Crowns.docx'
]);

const PUBLIC_ROOT_DIRS = new Set([
  'game',
  'assets',
  'public',
  'manuscript',
  'docs'
]);

function isPublicRelativePath(relPosix) {
  if (!relPosix || relPosix === '.' || relPosix.startsWith('/') || relPosix.includes('\0')) return false;
  const segments = relPosix.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.startsWith('.')) {
      return false;
    }
  }
  if (segments.length === 1) {
    return PUBLIC_ROOT_FILES.has(segments[0]);
  }
  return PUBLIC_ROOT_DIRS.has(segments[0]);
}

function safeResolve(urlPath) {
  if (typeof urlPath !== 'string' || !urlPath) {
    return { ok: false, status: 400, filePath: null, reason: 'Bad Request' };
  }
  const rawPathname = urlPath.split(/[?#]/)[0];
  let clean;
  try {
    clean = decodeURIComponent(rawPathname);
  } catch {
    return { ok: false, status: 400, filePath: null, reason: 'Malformed URL encoding' };
  }
  if (clean.includes('\0') || clean.includes('\\') || /[\x00-\x1f\x7f]/.test(clean)) {
    return { ok: false, status: 400, filePath: null, reason: 'Invalid request path' };
  }
  const target = clean === '/' ? '/game.html' : clean;
  const rawSegments = target.replace(/^\/+/, '').split('/');
  for (const seg of rawSegments) {
    if (seg === '..' || seg.startsWith('.')) {
      return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
    }
  }

  const candidate = path.resolve(ROOT_REALPATH, '.' + (target.startsWith('/') ? target : '/' + target));
  const relCandidate = path.relative(ROOT_REALPATH, candidate);
  if (!relCandidate || relCandidate === '..' || relCandidate.startsWith('..' + path.sep) || path.isAbsolute(relCandidate)) {
    return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
  }
  const relPosix = relCandidate.split(path.sep).join('/');
  if (!isPublicRelativePath(relPosix)) {
    return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
  }

  let realTarget;
  try {
    realTarget = fs.realpathSync(candidate);
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) {
      return { ok: false, status: 404, filePath: null, reason: 'Not Found' };
    }
    return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
  }

  const relReal = path.relative(ROOT_REALPATH, realTarget);
  if (!relReal || relReal === '..' || relReal.startsWith('..' + path.sep) || path.isAbsolute(relReal)) {
    return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
  }
  const relRealPosix = relReal.split(path.sep).join('/');
  if (!isPublicRelativePath(relRealPosix)) {
    return { ok: false, status: 403, filePath: null, reason: 'Forbidden' };
  }

  return { ok: true, status: 200, filePath: realTarget, reason: 'OK' };
}

class HttpBodyError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'HttpBodyError';
    this.statusCode = statusCode;
  }
}

function readJsonBody(req, maxBytes = 131072) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let total = 0;
    const chunks = [];

    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const contentLength = Number(req.headers?.['content-length']);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      req.resume();
      fail(new HttpBodyError('Payload too large', 413));
      return;
    }

    req.on('data', (c) => {
      if (settled) return;
      total += c.length;
      if (total > maxBytes) {
        chunks.length = 0;
        req.resume();
        fail(new HttpBodyError('Payload too large', 413));
        return;
      }
      chunks.push(c);
    });
    req.on('aborted', () => {
      chunks.length = 0;
      fail(new HttpBodyError('Request aborted', 400));
    });
    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        finish({});
        return;
      }
      try {
        finish(JSON.parse(raw));
      } catch {
        fail(new HttpBodyError('Invalid JSON', 400));
      }
    });
    req.on('error', (err) => {
      chunks.length = 0;
      fail(new HttpBodyError(err?.message || 'Request stream error', 400));
    });
  });
}

const PROVIDER_COOLDOWNS = new Map();

export function resetSmartCooldowns() {
  PROVIDER_COOLDOWNS.clear();
}

export function isCoolingDown(bucketKey) {
  const entry = PROVIDER_COOLDOWNS.get(bucketKey);
  if (!entry) return false;
  if (Date.now() >= entry.until) {
    PROVIDER_COOLDOWNS.delete(bucketKey);
    return false;
  }
  return true;
}

export function markCooldown(bucketKey, statusCode = 429, reason = '') {
  const msg = String(reason || '').toLowerCase();
  let durationMs = 90 * 1000;
  if (statusCode === 402 || statusCode === 403 || /billing|budget|credit|insufficient|daily|exhausted|quota|forbidden/i.test(msg)) {
    durationMs = 60 * 60 * 1000;
  } else if (statusCode === 401 || (statusCode === 400 && /terms|invalid_api_key/i.test(msg))) {
    durationMs = 60 * 60 * 1000;
  } else if (statusCode === 451 || /refusal/i.test(msg)) {
    durationMs = 10 * 60 * 1000;
  } else if (statusCode >= 500 || statusCode === 503) {
    durationMs = 60 * 1000;
  }
  PROVIDER_COOLDOWNS.set(bucketKey, {
    until: Date.now() + durationMs,
    statusCode,
    reason: String(reason || '').slice(0, 90)
  });
}

export function prioritizeHealthy(items = [], keyFn, useCooldown = true, { skipWhenAllCooled = false } = {}) {
  if (!useCooldown || items.length === 0) return [...items];
  const fresh = [];
  const cooled = [];
  for (const item of items) {
    if (isCoolingDown(keyFn(item))) cooled.push(item);
    else fresh.push(item);
  }
  if (fresh.length) return fresh;
  return skipWhenAllCooled ? [] : cooled;
}

export function getCooldownSnapshot() {
  const now = Date.now();
  const active = [];
  for (const [key, entry] of PROVIDER_COOLDOWNS.entries()) {
    if (now >= entry.until) {
      PROVIDER_COOLDOWNS.delete(key);
      continue;
    }
    active.push({
      key,
      remainingSec: Math.ceil((entry.until - now) / 1000),
      statusCode: entry.statusCode,
      reason: entry.reason
    });
  }
  return active;
}

export function isAiPolicyRefusal(text = '') {
  return isProviderDialogueRefusal(text);
}

export const OPENROUTER_FREE_MODELS = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'recursive/flint-v1.1:free',
  'google/gemma-4-26b-a4b-it:free',
  'openrouter/free'
];

export const GROQ_OPEN_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b'
];

export const MISTRAL_MODELS = [
  'mistral-small-latest',
  'mistral-medium-latest',
  'ministral-14b-latest'
];

export function normalizeOpenAIBaseUrl(rawUrl) {
  let clean = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (clean.endsWith('/chat/completions')) clean = clean.slice(0, -'/chat/completions'.length);
  if (/^https:\/\/openrouter\.ai$/i.test(clean)) return 'https://openrouter.ai/api/v1';
  if (/^https:\/\/api\.groq\.com$/i.test(clean)) return 'https://api.groq.com/openai/v1';
  if (/^https:\/\/api\.mistral\.ai$/i.test(clean)) return 'https://api.mistral.ai/v1';
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) return `${clean}/v1`;
  if (!/\/v\d+$/i.test(clean) && !/\/openai\/v1$/i.test(clean) && !/\/api\/v1$/i.test(clean)) {
    return `${clean}/v1`;
  }
  return clean;
}

export function isLocalBaseUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
  } catch {
    return false;
  }
}

export function isAllowedLlmBaseUrl(rawUrl, options = {}) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    return false;
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return false;

  const opts = typeof options === 'boolean' ? { allowLocal: options } : (options || {});
  const env = opts.env || LOCAL_ENV;
  const allowLocal = opts.allowLocal === true || process.env.ALLOW_LOCAL_LLM === '1' || env?.ALLOW_LOCAL_LLM === '1';

  if (isLocalBaseUrl(s)) {
    return allowLocal;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.port && parsed.port !== '443') return false;

  const host = parsed.hostname.toLowerCase();
  if (ALLOWED_CLOUD_LLM_HOSTS.includes(host)) return true;

  // Also permit exact HTTPS host explicitly configured in server-side .env
  const serverEnvUrls = [env?.LLM_BASE_URL, env?.TTS_BASE_URL].filter(Boolean);
  for (const envRaw of serverEnvUrls) {
    try {
      const eu = new URL(String(envRaw).trim());
      if (eu.protocol === 'https:' && eu.hostname.toLowerCase() === host) return true;
    } catch {
      // Ignore malformed env url
    }
  }
  return false;
}

export function buildStructuredDialoguePrompts(packet = {}) {
  const speaker = packet.speaker || {};
  const world = packet.worldContext || {};
  const relation = packet.relation || {};
  const snippets = Array.isArray(packet.canonSnippets) ? packet.canonSnippets.slice(0, 5).join('\n- ') : '';
  const memories = Array.isArray(relation.recentMemories)
    ? relation.recentMemories.slice(0, 6).map(m => (typeof m === 'string' ? m : (m?.summary || m?.text || JSON.stringify(m)))).join('\n- ')
    : '';
  const episodic = Array.isArray(relation.episodicPromises)
    ? relation.episodicPromises.map(e => `[${e.kind || 'FACT'} D${e.issuedDay || 1}] ${e.summary}`).join('\n- ')
    : '';
  const longSummary = relation.longTermSummary ? String(relation.longTermSummary).slice(-1200) : '';
  const shortTurns = Array.isArray(relation.shortTermTurns) ? relation.shortTermTurns.slice(-8) : [];
  const rpMode = packet.rpMode || 'say';
  const varSeed = Number(packet.variationSeed) || 0;

  const historyMessages = normalizeDialogueHistory(shortTurns, speaker.id);

  const relationshipNote = 'Use explicit relationship and office facts. Affiliation and affection do not establish marriage, household membership, or consent.';

  const system = [
    `You are roleplaying as ${speaker.name || 'an envoy'} (${speaker.title || 'Noble'}) in The Black Warrant: The War of the Crowns (dark, grounded medieval political strategy CRPG, zero magic).`,
    NATURAL_DIALOGUE_GUIDANCE,
    'A request is not a completed action. Do not invent consent or relationship facts. Relationship scores inform tone and motivations only. Each character may freely decline. Past consent never establishes present consent.' ,
    'Recall only topics evidenced in the supplied conversation or memories. If no prior topic is recorded, say so. Never invent a discussion, agreement or event to fill a gap.',
    'ANTI-LOOP RULE: Never repeat phrasing, sentence structures, or opening actions already present in your recent turns above. Move the conversation and dramatic stakes forward every turn.',
    buildFirewallSystemGuardrails(packet),
    relationshipNote,
    'CHARACTER CANON: ' + JSON.stringify(buildDialogueIdentity(speaker)),
    packet.agency ? 'CHARACTER AGENCY: ' + JSON.stringify(packet.agency) : '',
    packet.scene ? 'CURRENT DIALOGUE SCENE: ' + JSON.stringify(packet.scene) : '',
    packet.requestedRoom ? 'Requested room: ' + packet.requestedRoom + '. Return scene_update with this room and your decision if applicable.' : '',
    packet.boundary ? 'CURRENT PERSONAL BOUNDARY: ' + JSON.stringify(packet.boundary) + '. Respect declined decisions.' : '',
    packet.canonFacts?.length ? 'VERIFIED FACTS: ' + JSON.stringify(packet.canonFacts) : '',
    packet.rewriteOf ? 'Rewrite the prior reply without changing its decisions or outcomes: ' + String(packet.rewriteOf).slice(0, 1000) : '',
    speaker.toneTag ? `Signature Tone: ${speaker.toneTag}` : '',
    speaker.voice ? `Speaking cadence & rhythm: ${speaker.voice}` : '',
    speaker.vocabulary ? `Signature vocabulary (weave naturally): ${speaker.vocabulary}` : '',
    speaker.publicStance ? `Public stance: ${speaker.publicStance}` : '',
    speaker.hiddenThought ? `Private inner motive: ${speaker.hiddenThought}` : '',
    speaker.fears ? `Core fear: ${speaker.fears}` : '',
    speaker.rivalries ? `Key rivalries: ${speaker.rivalries}` : '',
    speaker.redLines ? `Unbreakable red lines: ${speaker.redLines}` : ''
  ].filter(Boolean).join('\n');

  const normalizedEvidence = normalizeAttachedEvidenceList(packet.attachedEvidence);
  const epistemicBlock = serializeEpistemicContextBlock(packet.epistemicContext);
  const canProposeOrders = canSpeakerProposeSovereignOrders(speaker);

  const user = [
    buildFirewallWorldSnapshot(packet),
    `RELATIONSHIP WITH ELDAR: trust=${relation.trust ?? 50}, standing=${relation.standing ?? 50}, deterrence=${relation.deterrence ?? 50}, respect=${relation.respect ?? 50}, resentment=${relation.resentment ?? 10}`,
    epistemicBlock,
    longSummary ? `LONG-TERM ARCHIVE SUMMARY:\n${longSummary}` : '',
    episodic ? `PINNED EPISODIC FACTS & PROMISES:\n- ${episodic}` : '',
    memories ? `RECENT MEMORIES:\n- ${memories}` : '',
    `STANCE: ${packet.stanceId || 'sovereign_law'} | TOPIC: ${packet.topicLabel || 'Parley'} | RP MODE: ${rpMode}${varSeed > 0 ? ` | VARIATION #${varSeed} (invent a completely fresh dramatic angle & phrasing)` : ''}`,
    normalizedEvidence.length
      ? `ATTACHED EVIDENCE:\n- ${normalizedEvidence.join('\n- ')}`
      : '',
    packet.playerPrompt
      ? (rpMode === 'narrate'
        ? `SCENE NARRATION / EVENT TRIGGERED: "${packet.playerPrompt}" (React immediately in-character to this scene development.)`
        : rpMode === 'do'
          ? `PLAYER PHYSICAL ACTION: *${packet.playerPrompt.replace(/^\*|\*$/g, '')}*`
          : `PLAYER INPUT: "${packet.playerPrompt}"`)
      : 'PLAYER PAUSES AND WATCHES YOU WAIT FOR YOUR NEXT MOVE.',
    snippets ? `VERIFIED CANON & KNOWLEDGE FOG-OF-WAR ANCHORS:\n- ${snippets}` : '',
    canProposeOrders ? (() => {
      const cmdCtx = world.availableCommandsContext || {};
      const electors = Array.isArray(cmdCtx.electorIds) && cmdCtx.electorIds.length
        ? cmdCtx.electorIds.join(', ')
        : 'valedorn, veyrmark, lumenhold, marcher, ordel, garam, thornwald';
      const pendingPacts = Array.isArray(cmdCtx.pendingPactIds) && cmdCtx.pendingPactIds.length
        ? cmdCtx.pendingPactIds.join(', ')
        : 'none';
      const convoys = Array.isArray(cmdCtx.tradeConvoyTargets) && cmdCtx.tradeConvoyTargets.length
        ? cmdCtx.tradeConvoyTargets.join(', ')
        : 'veyrmark, valedorn_city, tiravel, rimegard';
      return [
        'SOVEREIGN ORDER BRIDGE (proposed_actions rules — return [] if no concrete state decree is proposed; NEVER invent custom command strings):',
        '- ISSUE_DIPLOMATIC_PERMIT: { polityId: "<garam|valedorn|ashen|steppe|avarran|ordel|skeld|thornwald|veyrmark|lumenhold|marcher|hollow_crown>", crossing: "frostgate" } (NEVER widows_notch)',
        '- REVOKE_DIPLOMATIC_PERMIT: { polityId: "<polityId>" }',
        '- MUSTER_BANNER: { tier: "cadre"|"24h"|"72h"|"7d" }',
        '- ORDER_GRAIN_IMPORT: { tonnes: 50..800 }',
        `- COURT_ELECTOR: { electorId: "<${electors}>", budgetSM: 200..5000 }`,
        '- SET_ORDINANCE: { policy: "regulated"|"prohibition"|"strict_compact"|"open_trade_yard" } OR { taxRatePct: 6..16 }',
        `- RESPOND_TO_PACT: { pactId: "<${pendingPacts}>", decision: "accept"|"reject" }`,
        `- DISPATCH_TRADE_CONVOY: { targetId: "<${convoys}>" }`,
        '- COMMISSION_CHANCERY_INQUIRY: { targetId: "<polityId|npcId>", subject: "<short audit subject>", costSM: 250 }'
      ].join('\n');
    })() : 'SOVEREIGN ORDER BRIDGE: This speaker lacks sovereign or diplomatic command authority; return proposed_actions: [].',
    'Return ONLY valid JSON (no prose outside JSON) with keys: reply_text (string), emotional_state ({primary, intensity}), hidden_thought (string), conversational_intent (string), relationship_deltas ({trust, standing, deterrence, respect, loyalty, resentment}), memory_writes ([{kind, summary, deadline_days, importance}]), proposed_actions ([{command, params, justification}]), follow_up_hooks (string[]), physical_action (optional {kind: move|posture|pickup|putdown, object, posture, room}, only for an action by the speaker in a listed room or involving a listed object or posture; omit when no action occurs), boundary_decision (accepted, declined, or undecided for a specific intimacy request), scene_update ({room, decision}) only for an explicitly requested room transition; decision is accepted or declined. Do not infer completed actions from requests.'
  ].filter(Boolean).join('\n');

  return { system, user, historyMessages };
}

const SERVER_ALLOWED_AI_COMMANDS = [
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
];

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['reply_text', 'emotional_state', 'hidden_thought', 'conversational_intent', 'relationship_deltas', 'memory_writes', 'proposed_actions', 'follow_up_hooks'],
  properties: {
    reply_text: { type: 'STRING' },
    emotional_state: {
      type: 'OBJECT',
      required: ['primary', 'intensity'],
      properties: { primary: { type: 'STRING' }, intensity: { type: 'NUMBER' } }
    },
    hidden_thought: { type: 'STRING' },
    conversational_intent: { type: 'STRING' },
    relationship_deltas: {
      type: 'OBJECT',
      properties: {
        trust: { type: 'INTEGER' },
        standing: { type: 'INTEGER' },
        deterrence: { type: 'INTEGER' },
        respect: { type: 'INTEGER' },
        loyalty: { type: 'INTEGER' },
        resentment: { type: 'INTEGER' }
      }
    },
    memory_writes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          kind: { type: 'STRING' },
          summary: { type: 'STRING' },
          deadline_days: { type: 'INTEGER' },
          importance: { type: 'NUMBER' }
        }
      }
    },
    proposed_actions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['command', 'params', 'justification'],
        properties: {
          command: { type: 'STRING', enum: SERVER_ALLOWED_AI_COMMANDS },
          params: {
            type: 'OBJECT',
            properties: {
              polityId: { type: 'STRING' },
              crossing: { type: 'STRING' },
              tier: { type: 'STRING' },
              tonnes: { type: 'INTEGER' },
              electorId: { type: 'STRING' },
              budgetSM: { type: 'INTEGER' },
              policy: { type: 'STRING' },
              taxRatePct: { type: 'INTEGER' },
              pactId: { type: 'STRING' },
              decision: { type: 'STRING' },
              targetId: { type: 'STRING' },
              subject: { type: 'STRING' },
              costSM: { type: 'INTEGER' },
              order: { type: 'STRING' }
            }
          },
          justification: { type: 'STRING' }
        }
      }
    },
    physical_action: { type: 'OBJECT', properties: { kind: { type: 'STRING' }, object: { type: 'STRING' }, posture: { type: 'STRING' }, room: { type: 'STRING' } } },
    boundary_decision: { type: 'STRING' },
    scene_update: { type: 'OBJECT', properties: { room: { type: 'STRING' }, decision: { type: 'STRING' } } },
    follow_up_hooks: { type: 'ARRAY', items: { type: 'STRING' } }
  }
};

function normalizeStructuredReply(rawObj, fallbackSpeakerId, providerMode, providerName, model) {
  const obj = (rawObj && typeof rawObj === 'object') ? rawObj : {};
  let replyText = String(obj.reply_text || obj.dialogue || obj.text || '').trim();
  // Defensive unwrap if a truncated JSON string still holds a leading {"reply_text": "
  if (/^\s*\{/.test(replyText)) {
    const partial = replyText.match(/"(?:reply_text|dialogue)"\s*:\s*"([\s\S]*)$/);
    if (partial && partial[1]) {
      replyText = partial[1].replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/["}\s]+$/, '').trim();
    }
  }
  if (!replyText) return null;

  const deltas = obj.relationship_deltas || {
    trust: Number(obj.trustDelta) || 0,
    standing: Number(obj.legalDelta) || 0,
    deterrence: Number(obj.deterrenceDelta) || 0
  };
  const memWrites = Array.isArray(obj.memory_writes)
    ? obj.memory_writes.slice(0, 3)
    : (obj.memorySummary ? [{ kind: 'EXCHANGE', summary: String(obj.memorySummary).slice(0, 180), importance: 0.7 }] : []);

  return {
    mode: providerMode,
    provider: providerName,
    model,
    npc_id: fallbackSpeakerId || 'npc_unknown',
    text: replyText,
    reply_text: replyText,
    emotional_state: obj.emotional_state || { primary: 'measured', intensity: 0.55 },
    hidden_thought: String(obj.hidden_thought || obj.whisperAdvice || ''),
    whisper_advice: String(obj.whisperAdvice || ''),
    conversational_intent: String(obj.conversational_intent || 'dialogue'),
    scene_update: obj.scene_update || null,
    boundary_decision: obj.boundary_decision || null,
    physical_action: obj.physical_action || null,
    relationship_deltas: deltas,
    memory_writes: memWrites,
    proposed_actions: Array.isArray(obj.proposed_actions) ? obj.proposed_actions.slice(0, 3) : [],
    follow_up_hooks: Array.isArray(obj.follow_up_hooks) ? obj.follow_up_hooks.slice(0, 3) : []
  };
}

export function safeParseJsonText(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through to partial field extraction
      }
    }
    const m = cleaned.match(/"(?:reply_text|dialogue)"\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (m && m[1]) {
      try {
        return { reply_text: JSON.parse(`"${m[1]}"`) };
      } catch {
        return { reply_text: m[1] };
      }
    }
    const trunc = cleaned.match(/"(?:reply_text|dialogue)"\s*:\s*"([\s\S]+)$/);
    if (trunc && trunc[1]) {
      return { reply_text: trunc[1].replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/[",}\s]+$/, '').trim() };
    }
    return null;
  }
}

async function fetchWithRetry(url, init, timeoutMs = 30000, maxAttempts = 2) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
    try {
      const res = await fetch(url, { redirect: 'error', ...init, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || (res.status !== 429 && res.status < 500)) return res;
      if (attempt + 1 < maxAttempts) await new Promise(r => setTimeout(r, 450));
      else return res;
    } catch (err) {
      clearTimeout(timer);
      if (attempt + 1 >= maxAttempts) throw err;
    }
  }
  throw new Error('Retry exhausted');
}

async function detectLocalEngines() {
  const [ollamaRes, luRes] = await Promise.allSettled([
    fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(450) }).then(r => r.ok ? r.json() : null),
    fetch('http://127.0.0.1:8129/v1/models', { signal: AbortSignal.timeout(450) }).then(r => r.ok ? r.json() : null)
  ]);
  const ollamaModels = ollamaRes.status === 'fulfilled' && Array.isArray(ollamaRes.value?.models)
    ? ollamaRes.value.models.map(m => m.name || m.model).filter(Boolean)
    : [];
  const luModels = luRes.status === 'fulfilled' && Array.isArray(luRes.value?.data)
    ? luRes.value.data.map(m => m.id).filter(Boolean)
    : [];
  return {
    ollama: { running: ollamaRes.status === 'fulfilled' && Boolean(ollamaRes.value), models: ollamaModels },
    locallyUncensored: { running: luRes.status === 'fulfilled' && Boolean(luRes.value), models: luModels }
  };
}

async function callOpenAICompatibleEndpoint({
  baseUrl,
  apiKey = '',
  model,
  system,
  user,
  historyMessages = [],
  npcId,
  modeBadge,
  providerLabel,
  timeoutMs = null,
  fastNoReasoning = false,
  allowLocal = false,
  env = LOCAL_ENV
}) {
  if (!isAllowedLlmBaseUrl(baseUrl, { allowLocal, env })) {
    return { error: `Disallowed LLM_BASE_URL: ${baseUrl}`, status: 403 };
  }
  const cleanBase = normalizeOpenAIBaseUrl(baseUrl);
  const endpoint = `${cleanBase}/chat/completions`;
  const isLocal = isLocalBaseUrl(cleanBase);
  const effectiveTimeoutMs = timeoutMs || (isLocal ? 180000 : 20000);
  const maxAttempts = isLocal ? 1 : 2;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (isOpenRouterHost(cleanBase)) {
    headers['HTTP-Referer'] = `http://localhost:${PORT}`;
    headers['X-Title'] = 'The Black Warrant';
  }
  const messages = [{ role: 'system', content: system }, ...historyMessages, { role: 'user', content: user }];
  const isLocallyUncensoredPort = cleanBase.includes(':8129');
  const isOllamaPort = cleanBase.includes(':11434');
  const isQwenLocal = isLocal && /qwen/i.test(model || '');

  const variants = [
    { useJsonFormat: true, disableThinking: isLocallyUncensoredPort || isQwenLocal || isOllamaPort, useNoReasoning: fastNoReasoning },
    { useJsonFormat: false, disableThinking: isLocallyUncensoredPort || isQwenLocal || isOllamaPort, useNoReasoning: fastNoReasoning },
    { useJsonFormat: false, disableThinking: false, useNoReasoning: false }
  ];

  for (const variant of variants) {
    const payload = {
      model: model || undefined,
      messages,
      max_tokens: isLocal ? 420 : 1500,
      temperature: 0.82
    };
    if (variant.useJsonFormat) payload.response_format = { type: 'json_object' };
    if (variant.disableThinking) {
      if (isLocallyUncensoredPort || isQwenLocal) {
        payload.chat_template_kwargs = { enable_thinking: false };
      }
      if (isOllamaPort) {
        payload.think = false;
      }
    }
    if (variant.useNoReasoning && isOpenRouterHost(cleanBase)) {
      payload.reasoning = { effort: 'none' };
    }
    try {
      const res = await fetchWithRetry(endpoint, { method: 'POST', headers, body: JSON.stringify(payload) }, effectiveTimeoutMs, maxAttempts);
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        const parsed = safeParseJsonText(rawText) || (rawText ? { reply_text: rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() } : null);
        const norm = normalizeStructuredReply(parsed, npcId, modeBadge, providerLabel, model || data?.model || 'local');
        if (norm) return { result: norm };
      } else {
        const errBody = await res.text().catch(() => '');
        if (res.status === 400 && /response_format|json_object|chat_template_kwargs|think|reasoning|unknown field|unsupported/i.test(errBody)) {
          continue;
        }
        return { error: `HTTP ${res.status}: ${errBody.slice(0, 140)}`, status: res.status };
      }
    } catch (err) {
      return { error: err.message || 'Network/timeout error', status: 503 };
    }
  }
  return { error: 'Empty response from model', status: 502 };
}

export async function queryProvidersWithFailover(packet = {}, requestedModel = null, envOverride = null, engineConfig = null) {
  const result = await queryDialogueProviders(packet, requestedModel, envOverride, engineConfig);
  if (result?.reply_text && isAiPolicyRefusal(result.reply_text)) return { error: true, errorCode: 422, errorMessage: 'The selected provider declined this request. Review it or change the model in AI Settings.' };
  return result;
}

async function queryDialogueProviders(packet = {}, requestedModel = null, envOverride = null, engineConfig = null) {
  const env = envOverride || LOCAL_ENV;
  const { system, user, historyMessages } = buildStructuredDialoguePrompts(packet);
  const npcId = packet?.speaker?.id || 'npc_unknown';
  const cfg = (engineConfig && typeof engineConfig === 'object') ? engineConfig : {};
  const preset = String(cfg.preset || env.LLM_PROVIDER || 'auto').toLowerCase();
  const useCooldown = !envOverride || Boolean(cfg.useCooldowns);
  const errors = [];

  // 1. Explicit runtime or .env OpenAI-compatible / Local endpoint (Locally Uncensored, Ollama, KoboldCpp, Custom)
  const callerSuppliedUrl = Boolean(cfg.baseUrl);
  const customUrl = cfg.baseUrl || (['openai-compatible', 'local', 'locally_uncensored', 'ollama', 'koboldcpp', 'custom'].includes(preset) ? env.LLM_BASE_URL : '');
  if (customUrl && !['openrouter', 'openrouter_roleplay', 'groq', 'gemini', 'mistral'].includes(preset)) {
    const allowLocal = (env.ALLOW_LOCAL_LLM === '1' || process.env.ALLOW_LOCAL_LLM === '1');
    if (!isAllowedLlmBaseUrl(customUrl, { allowLocal, env })) {
      return {
        error: true,
        errorCode: 403,
        errorMessage: `Disallowed LLM baseUrl (${customUrl}). Enable ALLOW_LOCAL_LLM=1 for localhost or use an allowlisted HTTPS provider host.`,
        errors: [`Disallowed LLM baseUrl: ${customUrl}`]
      };
    }
    const isOrHost = isOpenRouterHost(customUrl);
    const isLocal = isLocalBaseUrl(customUrl);
    // Security: NEVER attach server cloud .env secrets to an arbitrary remote caller-supplied baseUrl.
    // Loopback local LLM endpoints (gated by ALLOW_LOCAL_LLM=1) may use LOCAL_LLM_API_KEY;
    // OpenRouter host may use OPENROUTER_API_KEY only when hostname is strictly openrouter.ai.
    const customKey = callerSuppliedUrl
      ? (cfg.apiKey || (isLocal && allowLocal ? (env.LOCAL_LLM_API_KEY || '') : (isOrHost ? (env.OPENROUTER_API_KEY || '') : '')))
      : (cfg.apiKey || env.LOCAL_LLM_API_KEY || env.LLM_API_KEY || (isOrHost ? env.OPENROUTER_API_KEY : ''));
    const customModel = cfg.model || requestedModel || env.LLM_MODEL || env.OPENROUTER_MODEL || (isOrHost ? OPENROUTER_FREE_MODELS[0] : 'local-model');
    const badge = isOrHost ? 'LIVE_OPENROUTER' : (isLocal ? 'LIVE_LOCAL' : 'LIVE_OPENAI_COMPAT');
    const pName = isOrHost ? 'openrouter' : (isLocal ? 'local' : 'openai_compatible');
    const out = await callOpenAICompatibleEndpoint({
      baseUrl: customUrl,
      apiKey: customKey,
      model: customModel,
      system,
      user,
      historyMessages,
      npcId,
      modeBadge: badge,
      providerLabel: pName,
      timeoutMs: isLocal ? 180000 : 20000,
      fastNoReasoning: isOrHost,
      allowLocal,
      env
    });
    if (out.result) return out.result;
    errors.push(`${pName}: ${out.error}`);
    if (cfg.strictEndpoint) {
      return { error: true, errorCode: out.status || 502, errorMessage: out.error, errors };
    }
  }

  // 2. Tier 1 Best Cloud: OpenRouter Roleplay Custom Slug OR :free Open-Weights Rotation
  const isOrRoleplay = preset === 'openrouter_roleplay';
  const orKey = ((preset === 'openrouter' || isOrRoleplay) && cfg.apiKey) ? cfg.apiKey : env.OPENROUTER_API_KEY;
  if (orKey && !['groq', 'gemini', 'mistral'].includes(preset)) {
    const envFreeList = env.OPENROUTER_FREE_MODELS
      ? env.OPENROUTER_FREE_MODELS.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const primaryOrModel = isOrRoleplay
      ? (cfg.openrouterCustomModel || cfg.model || requestedModel || env.OPENROUTER_ROLEPLAY_MODEL || OPENROUTER_FREE_MODELS[0])
      : ((preset === 'openrouter' ? cfg.model : null)
        || (requestedModel && requestedModel.includes('/') ? requestedModel : null)
        || env.OPENROUTER_MODEL
        || env.LLM_MODEL);
    const rawOrModels = isOrRoleplay && cfg.strictEndpoint
      ? [primaryOrModel]
      : [...new Set([primaryOrModel, ...envFreeList, ...OPENROUTER_FREE_MODELS].filter(Boolean))];
    const orModels = prioritizeHealthy(rawOrModels, m => `llm:openrouter:${m}`, useCooldown && preset === 'auto', { skipWhenAllCooled: useCooldown && preset === 'auto' });
    for (const model of orModels) {
      const out = await callOpenAICompatibleEndpoint({
        baseUrl: 'https://openrouter.ai/api/v1',
        apiKey: orKey,
        model,
        system,
        user,
        historyMessages,
        npcId,
        modeBadge: 'LIVE_OPENROUTER',
        providerLabel: 'openrouter',
        fastNoReasoning: cfg.fastNoReasoning !== false
      });
      if (out.result) {
        return out.result;
      }
      if (useCooldown) markCooldown(`llm:openrouter:${model}`, out.status, out.error);
      errors.push(`openrouter(${model}): ${out.error}`);
      if (out.status === 401 || out.status === 402 || out.status === 403) {
        if (useCooldown) {
          for (const rem of orModels) markCooldown(`llm:openrouter:${rem}`, out.status, out.error);
        }
        break;
      }
      if ((preset === 'openrouter' || isOrRoleplay) && cfg.strictEndpoint) break;
    }
    if (cfg.strictEndpoint) {
      return { error: true, errorCode: 429, errorMessage: errors[errors.length - 1] || 'OpenRouter unavailable', errors };
    }
  }

  // 3. Tier 2 Fast Cloud Overflow: Groq Open-Weights
  const groqKey = (preset === 'groq' && cfg.apiKey) ? cfg.apiKey : env.GROQ_API_KEY;
  if (groqKey && preset !== 'gemini' && preset !== 'mistral') {
    const rawGroqList = preset === 'groq' && cfg.strictEndpoint && cfg.model ? [cfg.model] : [...new Set([preset === 'groq' ? cfg.model : null, ...GROQ_OPEN_MODELS].filter(Boolean))];
    const groqList = prioritizeHealthy(rawGroqList, m => `llm:groq:${m}`, useCooldown && preset === 'auto', { skipWhenAllCooled: useCooldown && preset === 'auto' });
    for (const model of groqList) {
      const out = await callOpenAICompatibleEndpoint({
        baseUrl: 'https://api.groq.com/openai/v1',
        apiKey: groqKey,
        model,
        system,
        user,
        historyMessages,
        npcId,
        modeBadge: 'LIVE_GROQ',
        providerLabel: 'groq'
      });
      if (out.result) {
        return out.result;
      }
      if (useCooldown) markCooldown(`llm:groq:${model}`, out.status, out.error);
      errors.push(`groq(${model}): ${out.error}`);
      if (out.status === 401 || out.status === 402 || out.status === 403) {
        if (useCooldown) {
          for (const rem of groqList) markCooldown(`llm:groq:${rem}`, out.status, out.error);
        }
        break;
      }
    }
    if (cfg.strictEndpoint) {
      return { error: true, errorCode: 429, errorMessage: errors[errors.length - 1] || 'Groq unavailable', errors };
    }
  }

  // 4. Tier 3 Unlimited Uncensored Local Failover (runs ONLY when ALLOW_LOCAL_LLM=1 is explicitly enabled)
  const localFailoverEnabled = (env.ALLOW_LOCAL_LLM === '1' || process.env.ALLOW_LOCAL_LLM === '1');
  if (preset === 'auto' && !envOverride && localFailoverEnabled) {
    const localProbe = await detectLocalEngines();
    if (localProbe.ollama.running && localProbe.ollama.models.length && (!useCooldown || !isCoolingDown('llm:local:ollama'))) {
      const preferred = localProbe.ollama.models.find(m => /dolphin|abliterated|hermes|cydonia|mistral/i.test(m)) || localProbe.ollama.models[0];
      const out = await callOpenAICompatibleEndpoint({
        baseUrl: 'http://127.0.0.1:11434/v1',
        model: preferred,
        system,
        user,
        historyMessages,
        npcId,
        modeBadge: 'LIVE_LOCAL',
        providerLabel: 'local',
        timeoutMs: 180000,
        allowLocal: true,
        env
      });
      if (out.result) return out.result;
      if (useCooldown) markCooldown('llm:local:ollama', out.status, out.error);
      errors.push(`ollama(${preferred}): ${out.error}`);
    }
    if (localProbe.locallyUncensored.running && (!useCooldown || !isCoolingDown('llm:local:8129'))) {
      const luModel = localProbe.locallyUncensored.models[0] || 'qwen-3.5-9b-abliterated';
      const out = await callOpenAICompatibleEndpoint({
        baseUrl: 'http://127.0.0.1:8129/v1',
        apiKey: env.LOCAL_LLM_API_KEY || env.LLM_API_KEY || '',
        model: luModel,
        system,
        user,
        historyMessages,
        npcId,
        modeBadge: 'LIVE_LOCAL',
        providerLabel: 'local',
        timeoutMs: 180000,
        allowLocal: true,
        env
      });
      if (out.result) return out.result;
      if (useCooldown) markCooldown('llm:local:8129', out.status, out.error);
      errors.push(`locally_uncensored(${luModel}): ${out.error}`);
    }
  }

  // 5. Tier 4 Cloud Backup: Google Gemini
  const geminiKey = (preset === 'gemini' && cfg.apiKey) ? cfg.apiKey : env.GEMINI_API_KEY;
  if (geminiKey && preset !== 'mistral') {
    const geminiModelsRaw = ['gemini-3-flash-preview', 'gemini-flash-latest', 'gemini-3.5-flash-lite'];
    if (requestedModel && /^gemini-/i.test(requestedModel)) geminiModelsRaw.unshift(requestedModel);
    const geminiModels = prioritizeHealthy(preset === 'gemini' && cfg.strictEndpoint && requestedModel ? [requestedModel] : [...new Set(geminiModelsRaw)], m => `llm:gemini:${m}`, useCooldown && preset === 'auto', { skipWhenAllCooled: useCooldown && preset === 'auto' });
    for (const model of geminiModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const res = await fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [...historyMessages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), { role: 'user', parts: [{ text: user }] }],
            generationConfig: {
              maxOutputTokens: 1200,
              temperature: 0.78,
              responseMimeType: 'application/json',
              responseSchema: GEMINI_RESPONSE_SCHEMA
            }
          })
        });
        if (res.ok) {
          const data = await res.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          const parsed = safeParseJsonText(rawText) || (rawText && !rawText.trim().startsWith('{') ? { reply_text: rawText } : null);
          const norm = normalizeStructuredReply(parsed, npcId, 'LIVE_GEMINI', 'gemini', model);
          if (norm) return norm;
        } else {
          if (useCooldown) markCooldown(`llm:gemini:${model}`, res.status, `HTTP ${res.status}`);
          errors.push(`gemini(${model}): HTTP ${res.status}`);
          if (res.status === 401 || res.status === 402 || res.status === 403) {
            if (useCooldown) {
              for (const rem of geminiModels) markCooldown(`llm:gemini:${rem}`, res.status, `HTTP ${res.status}`);
            }
            break;
          }
        }
      } catch (err) {
        if (useCooldown) markCooldown(`llm:gemini:${model}`, 503, err.message);
        errors.push(`gemini(${model}): ${err.message}`);
      }
    }
  }

  // 6. Tier 5 Optional Backup: Mistral AI (auto-skipped cleanly once cooled down if 402 billing unset)
  const mistralKey = (preset === 'mistral' && cfg.apiKey) ? cfg.apiKey : env.MISTRAL_API_KEY;
  if (mistralKey && (!useCooldown || preset === 'mistral' || !isCoolingDown('llm:mistral'))) {
    const mistralList = [...new Set([preset === 'mistral' ? cfg.model : null, env.MISTRAL_MODEL, ...MISTRAL_MODELS].filter(Boolean))];
    for (const model of mistralList) {
      const out = await callOpenAICompatibleEndpoint({
        baseUrl: 'https://api.mistral.ai/v1',
        apiKey: mistralKey,
        model,
        system,
        user,
        historyMessages,
        npcId,
        modeBadge: 'LIVE_MISTRAL',
        providerLabel: 'mistral'
      });
      if (out.result) return out.result;
      if (useCooldown) markCooldown('llm:mistral', out.status, out.error);
      errors.push(`mistral(${model}): ${out.error}`);
      if (out.status === 401 || out.status === 402 || out.status === 403 || (preset === 'mistral' && cfg.strictEndpoint)) break;
    }
  }

  return {
    error: true,
    errorCode: 503,
    errorMessage: errors.length ? errors[0] : 'No live LLM provider configured in .env or Settings.',
    errors
  };
}

// Separate rate bucket map for TTS so rapid narration segments do not block chat
const ttsRateBuckets = new Map();
const TTS_LRU_CACHE = new Map();
const TTS_CACHE_MAX = 40;

export const GEMINI_TTS_MODELS = [
  'gemini-2.5-flash-preview-tts',
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts'
];

export function resolveTtsVoiceForCharacter(opts = {}) {
  return resolveCharacterVoiceCast(opts);
}

function ensurePlayableWavBuffer(buf, mimeType = '') {
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return { buffer: buf, contentType: 'audio/wav' };
  }
  if (/mp3|mpeg/i.test(mimeType)) {
    return { buffer: buf, contentType: 'audio/mpeg' };
  }
  if (/ogg|opus/i.test(mimeType)) {
    return { buffer: buf, contentType: 'audio/ogg' };
  }
  // Wrap raw PCM L16 chunks in a standard 44-byte RIFF WAV header
  const rateMatch = String(mimeType || '').match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(buf.length, 40);
  return { buffer: Buffer.concat([header, buf]), contentType: 'audio/wav' };
}

function setTtsCache(key, entry) {
  if (TTS_LRU_CACHE.has(key)) TTS_LRU_CACHE.delete(key);
  TTS_LRU_CACHE.set(key, entry);
  while (TTS_LRU_CACHE.size > TTS_CACHE_MAX) {
    const oldest = TTS_LRU_CACHE.keys().next().value;
    TTS_LRU_CACHE.delete(oldest);
  }
}

export async function synthesizeSpeechWithFailover(params = {}, envOverride = null) {
  const env = envOverride || LOCAL_ENV;
  const cleanText = String(params.text || '').replace(/\s+/g, ' ').trim().slice(0, 900);
  if (!cleanText) {
    return { error: true, errorCode: 400, errorMessage: 'TTS text is empty.' };
  }
  const cfg = (params.ttsConfig && typeof params.ttsConfig === 'object') ? params.ttsConfig : {};
  const providerPref = String(cfg.provider || env.TTS_PROVIDER || 'auto').toLowerCase();
  if (providerPref === 'browser' || providerPref === 'offline') {
    return { error: true, errorCode: 503, errorMessage: 'Browser offline speech mode selected.' };
  }
  const useCooldown = !envOverride || Boolean(cfg.useCooldowns);

  const voiceCast = resolveTtsVoiceForCharacter({
    characterId: params.characterId,
    voiceRole: params.voiceRole,
    gender: params.gender,
    pitchHz: params.pitchHz,
    voiceStyle: params.voiceStyle
  });
  const cacheKey = `${providerPref}|${voiceCast.gender}|${voiceCast.gemini}|${voiceCast.groq}|${cleanText}`;
  if (TTS_LRU_CACHE.has(cacheKey)) {
    const cached = TTS_LRU_CACHE.get(cacheKey);
    TTS_LRU_CACHE.delete(cacheKey);
    TTS_LRU_CACHE.set(cacheKey, cached);
    return { ...cached, cached: true };
  }

  const errors = [];
  const safeStyle = String(voiceCast.voiceStyle || (voiceCast.isFemale ? 'warm poised adult woman' : 'commanding adult man'))
    .replace(/[:\r\n]+/g, ';')
    .slice(0, 120);

  // 1. Custom OpenAI-Compatible TTS endpoint (if explicitly configured in .env or Settings)
  const customTtsUrl = cfg.baseUrl || env.TTS_BASE_URL || '';
  if (customTtsUrl && !['gemini', 'groq', 'elevenlabs'].includes(providerPref)) {
    const allowLocal = (env.ALLOW_LOCAL_LLM === '1' || process.env.ALLOW_LOCAL_LLM === '1');
    if (!isAllowedLlmBaseUrl(customTtsUrl, { allowLocal, env })) {
      errors.push('tts_custom: Disallowed URL');
      return { error: true, errorCode: 403, errorMessage: `Disallowed TTS baseUrl: ${customTtsUrl}`, errors };
    } else {
      const cleanBase = normalizeOpenAIBaseUrl(customTtsUrl);
      const endpoint = cleanBase.endsWith('/audio/speech') ? cleanBase : `${cleanBase}/audio/speech`;
      const headers = { 'Content-Type': 'application/json' };
      const apiKey = cfg.apiKey || env.TTS_API_KEY || '';
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      try {
        const res = await fetchWithRetry(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: cfg.model || env.TTS_MODEL || 'tts-1',
            input: cleanText,
            voice: voiceCast.openai,
            response_format: 'mp3'
          })
        }, 25000, 1);
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          const out = { buffer: buf, contentType: res.headers.get('content-type') || 'audio/mpeg', provider: 'openai_compat', voice: voiceCast.openai, cached: false };
          setTtsCache(cacheKey, out);
          return out;
        }
        errors.push(`openai_compat: HTTP ${res.status}`);
      } catch (err) {
        errors.push(`openai_compat: ${err.message}`);
      }
    }
  }

  // 2. Tier 1 Best Studio Realism (30 Distinct Gendered Voices + Acting Direction): Gemini Native Neural TTS
  const geminiKey = cfg.apiKey && providerPref === 'gemini' ? cfg.apiKey : env.GEMINI_API_KEY;
  if (geminiKey && (providerPref === 'auto' || providerPref === 'gemini')) {
    const rawModels = [...new Set([cfg.model && providerPref === 'gemini' ? cfg.model : null, ...GEMINI_TTS_MODELS].filter(Boolean))];
    const models = prioritizeHealthy(rawModels, m => `tts:gemini:${m}`, useCooldown && providerPref === 'auto', { skipWhenAllCooled: useCooldown && providerPref === 'auto' });
    for (const model of models) {
      const styledPrompt = model.includes('2.5')
        ? `Say naturally in character (${safeStyle}): ${cleanText}`
        : cleanText;
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const res = await fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: styledPrompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voiceCast.gemini }
                }
              }
            }
          })
        }, 25000, 1);
        if (res.ok) {
          const data = await res.json();
          const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (inline?.data) {
            const rawBuf = Buffer.from(inline.data, 'base64');
            const wrapped = ensurePlayableWavBuffer(rawBuf, inline.mimeType || '');
            const out = { buffer: wrapped.buffer, contentType: wrapped.contentType, provider: 'gemini_tts', voice: voiceCast.gemini, model, cached: false };
            setTtsCache(cacheKey, out);
            return out;
          }
        } else {
          if (useCooldown) markCooldown(`tts:gemini:${model}`, res.status, `HTTP ${res.status}`);
          errors.push(`gemini_tts(${model}): HTTP ${res.status}`);
          if (res.status === 401 || res.status === 402 || res.status === 403) {
            if (useCooldown) {
              for (const rem of models) markCooldown(`tts:gemini:${rem}`, res.status, `HTTP ${res.status}`);
            }
            break;
          }
        }
      } catch (err) {
        if (useCooldown) markCooldown(`tts:gemini:${model}`, 503, err.message);
        errors.push(`gemini_tts(${model}): ${err.message}`);
      }
    }
  }

  // 3. Tier 2 Fast Cloud Overflow: Groq Orpheus Neural TTS (3M/3F expressive voices, ~0.8s)
  const groqKey = cfg.apiKey && providerPref === 'groq' ? cfg.apiKey : env.GROQ_API_KEY;
  if (groqKey && (providerPref === 'groq' || (providerPref === 'auto' && (!useCooldown || !isCoolingDown('tts:groq'))))) {
    try {
      const res = await fetchWithRetry('https://api.groq.com/openai/v1/audio/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: 'canopylabs/orpheus-v1-english',
          input: cleanText,
          voice: voiceCast.groq,
          response_format: 'wav'
        })
      }, 20000, 1);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        const out = { buffer: buf, contentType: 'audio/wav', provider: 'groq_tts', voice: voiceCast.groq, cached: false };
        setTtsCache(cacheKey, out);
        return out;
      }
      const errTxt = await res.text().catch(() => '');
      if (useCooldown) markCooldown('tts:groq', res.status, errTxt);
      errors.push(`groq_tts: HTTP ${res.status}`);
    } catch (err) {
      if (useCooldown) markCooldown('tts:groq', 503, err.message);
      errors.push(`groq_tts: ${err.message}`);
    }
  }

  // 4. Tier 3 High-Realism 23-Actor Cinema Overflow: ElevenLabs Cloud Neural TTS (with ELEVENLABS_BACKUP_KEY failover)
  const elKeys = [];
  if (cfg.apiKey && providerPref === 'elevenlabs') elKeys.push({ label: 'custom', key: cfg.apiKey });
  if (env.ELEVENLABS_API_KEY) elKeys.push({ label: 'primary', key: env.ELEVENLABS_API_KEY });
  if (env.ELEVENLABS_BACKUP_KEY && env.ELEVENLABS_BACKUP_KEY !== env.ELEVENLABS_API_KEY) {
    elKeys.push({ label: 'backup', key: env.ELEVENLABS_BACKUP_KEY });
  }
  if (elKeys.length > 0 && (providerPref === 'elevenlabs' || (providerPref === 'auto' && (!useCooldown || !isCoolingDown('tts:elevenlabs'))))) {
    let lastElStatus = 503;
    for (const elCred of elKeys) {
      try {
        const res = await fetchWithRetry(`https://api.elevenlabs.io/v1/text-to-speech/${voiceCast.elevenlabs}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'xi-api-key': elCred.key },
          body: JSON.stringify({
            text: cleanText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.55, similarity_boost: 0.78 }
          })
        }, 25000, 1);
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          const out = { buffer: buf, contentType: 'audio/mpeg', provider: elCred.label === 'backup' ? 'elevenlabs_backup' : 'elevenlabs', voice: voiceCast.elevenlabs, cached: false };
          setTtsCache(cacheKey, out);
          return out;
        }
        lastElStatus = res.status;
        errors.push(`elevenlabs(${elCred.label}): HTTP ${res.status}`);
      } catch (err) {
        lastElStatus = 503;
        errors.push(`elevenlabs(${elCred.label}): ${err.message}`);
      }
    }
    if (useCooldown) markCooldown('tts:elevenlabs', lastElStatus, errors[errors.length - 1] || 'elevenlabs failed');
  }

  return {
    error: true,
    errorCode: 503,
    errorMessage: errors.length ? errors[0] : 'No live cloud TTS key configured; using browser speech fallback.',
    errors
  };
}

const CACHEABLE_MEDIA_EXTS = new Set(['.webp', '.mp3', '.svg', '.jpg', '.jpeg', '.png', '.woff2']);

function verifySameOriginHeaders(req) {
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    return { ok: false, status: 403, reason: 'Cross-site request rejected.' };
  }
  const hostHeader = String(req.headers.host || '').toLowerCase();
  const hostName = hostHeader.split(':')[0];
  const localPort = String(req.socket?.localPort || PORT);
  const checkUrl = (raw) => {
    try {
      const u = new URL(raw);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      const uh = u.hostname.toLowerCase();
      const up = u.port || (u.protocol === 'https:' ? '443' : '80');
      const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(uh);
      const hostMatches = ALLOW_LAN && hostName && uh === hostName;
      if (!isLoopback && !hostMatches) return false;
      const expectedPort = (hostHeader.includes(':') ? hostHeader.split(':')[1] : localPort);
      if (up !== expectedPort && up !== localPort) return false;
      return true;
    } catch {
      return false;
    }
  };
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  if (origin && !checkUrl(String(origin))) {
    return { ok: false, status: 403, reason: 'Disallowed Origin header.' };
  }
  if (referer && !checkUrl(String(referer))) {
    return { ok: false, status: 403, reason: 'Disallowed Referer header.' };
  }
  if (!origin && !referer) {
    return { ok: false, status: 403, reason: 'Missing Origin or Referer header.' };
  }
  return { ok: true };
}

function verifyProtectedApiRequest(req) {
  const originCheck = verifySameOriginHeaders(req);
  const presented = String(req.headers['x-bw-token'] || '');
  const expectedBuf = Buffer.from(API_AUTH_TOKEN, 'utf8');
  const presentedBuf = Buffer.from(presented, 'utf8');
  const tokenValid = presentedBuf.length === expectedBuf.length && crypto.timingSafeEqual(presentedBuf, expectedBuf);

  // Explicit cross-origin/evil Origin or Referer always yields 403 Forbidden
  if (!originCheck.ok && (req.headers.origin || req.headers.referer || String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site')) {
    return originCheck;
  }
  if (!tokenValid) {
    return { ok: false, status: 401, reason: 'Missing or invalid X-BW-Token header.' };
  }
  if (!originCheck.ok) {
    return originCheck;
  }
  return { ok: true };
}

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);
const STATIC_COMPRESS_CACHE = new Map();

function negotiateEncoding(req) {
  const raw = String(req.headers['accept-encoding'] || '').toLowerCase();
  if (raw.includes('br')) return 'br';
  if (raw.includes('gzip')) return 'gzip';
  return null;
}

function sendStaticCompressedOrRaw(req, res, filePath, stats, ext, baseHeaders) {
  const etag = `W/"${stats.size}-${Math.floor(stats.mtimeMs)}"`;
  const headers = {
    ...baseHeaders,
    ETag: etag,
    Vary: 'Accept-Encoding'
  };
  const ifNoneMatch = String(req.headers['if-none-match'] || '');
  if (ifNoneMatch && ifNoneMatch === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  const isHead = req.method === 'HEAD';
  const enc = COMPRESSIBLE_EXTS.has(ext) && stats.size >= 1024 ? negotiateEncoding(req) : null;
  if (!enc) {
    res.writeHead(200, { ...headers, 'Content-Length': String(stats.size) });
    if (isHead) {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      if (!res.writableEnded) res.end();
    });
    stream.pipe(res);
    return;
  }

  const cacheKey = `${filePath}|${Math.floor(stats.mtimeMs)}|${enc}`;
  const cached = STATIC_COMPRESS_CACHE.get(cacheKey);
  if (cached) {
    res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Content-Length': cached.length });
    res.end(isHead ? undefined : cached);
    return;
  }

  fs.readFile(filePath, (readErr, rawBuf) => {
    if (readErr) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Error');
      return;
    }
    const done = (zErr, outBuf) => {
      if (zErr || !outBuf || outBuf.length >= rawBuf.length) {
        res.writeHead(200, { ...headers, 'Content-Length': String(rawBuf.length) });
        res.end(isHead ? undefined : rawBuf);
        return;
      }
      if (STATIC_COMPRESS_CACHE.size >= 48) {
        const oldest = STATIC_COMPRESS_CACHE.keys().next().value;
        if (oldest) STATIC_COMPRESS_CACHE.delete(oldest);
      }
      STATIC_COMPRESS_CACHE.set(cacheKey, outBuf);
      res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Content-Length': outBuf.length });
      res.end(isHead ? undefined : outBuf);
    };
    if (enc === 'br') {
      zlib.brotliCompress(rawBuf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }, done);
    } else {
      zlib.gzip(rawBuf, { level: 6 }, done);
    }
  });
}

function sendJsonError(res, statusCode, payload, closeConnection = false) {
  if (res.headersSent || res.writableEnded) return;
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (closeConnection) headers.Connection = 'close';
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(payload));
}

async function handleHttpRequest(req, res) {
  if (!req.url) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const reqPath = req.url.split(/[?#]/)[0];

  if (req.method === 'GET' && reqPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify({
      ok: true,
      service: 'the-black-warrant-2d',
      architecture: 'hybrid-2d-3d',
      atlasCorePure2d: true,
      pure2d: false,
      zeroRuntimeDeps: true,
      bindHost: BIND_HOST,
      allowLan: ALLOW_LAN,
      nodeVersion: process.versions.node,
      uptimeSec: Math.round(process.uptime()),
      activeSimSessions: SIM_BRIDGE_SESSIONS.size,
      quotaGuard: {
        activeCooldowns: getCooldownSnapshot().length,
        nanoBananaEnabled: (process.env.NANO_BANANA_ENABLED || LOCAL_ENV.NANO_BANANA_ENABLED || '1') !== '0',
        nanoBananaMode: process.env.NANO_BANANA_MODE || LOCAL_ENV.NANO_BANANA_MODE || 'subagent_first',
        nanoBananaDailyCap: Number(process.env.NANO_BANANA_DAILY_CAP || LOCAL_ENV.NANO_BANANA_DAILY_CAP || 20),
        geminiQuotaTier: process.env.GEMINI_QUOTA_TIER || LOCAL_ENV.GEMINI_QUOTA_TIER || 'free',
        llmDailyRequestCap: Number(process.env.LLM_DAILY_REQUEST_CAP || LOCAL_ENV.LLM_DAILY_REQUEST_CAP || 250),
        ttsDailyCharCap: Number(process.env.TTS_DAILY_CHAR_CAP || LOCAL_ENV.TTS_DAILY_CHAR_CAP || 20000)
      },
      providersConfigured: {
        openrouter: Boolean(LOCAL_ENV.OPENROUTER_API_KEY),
        groq: Boolean(LOCAL_ENV.GROQ_API_KEY),
        mistral: Boolean(LOCAL_ENV.MISTRAL_API_KEY),
        gemini: Boolean(LOCAL_ENV.GEMINI_API_KEY),
        elevenlabs: Boolean(LOCAL_ENV.ELEVENLABS_API_KEY || LOCAL_ENV.ELEVENLABS_BACKUP_KEY),
        fal: Boolean(LOCAL_ENV.FAL_KEY),
        hf: Boolean(LOCAL_ENV.HF_TOKEN)
      }
    }));
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/sim/rpc') {
    const auth = verifyProtectedApiRequest(req);
    if (!auth.ok) {
      res.writeHead(auth.status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: auth.reason } }));
      return;
    }
    const simIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimitInBucket(simRateBuckets, simIp, 120, 60000)) {
      sendJsonError(res, 429, { jsonrpc: '2.0', id: null, error: { code: -32029, message: 'Simulation RPC rate limit exceeded.' } });
      return;
    }
    try {
      const body = await readJsonBody(req);
      pruneSimBridgeSessions();
      const requestedSessionId = typeof body?.sessionId === 'string' && /^sim_[a-f0-9]+$/.test(body.sessionId)
        ? body.sessionId
        : null;
      let sessionId = requestedSessionId;
      let entry = sessionId ? SIM_BRIDGE_SESSIONS.get(sessionId) : null;
      if (!entry) {
        sessionId = `sim_${crypto.randomBytes(6).toString('hex')}`;
        const sim = new GameSimulation({
          seed: Number.isFinite(Number(body?.params?.seed)) ? Number(body.params.seed) : 424242,
          startCharacterId: body?.params?.startCharacterId || 'eldar_garamov',
          toneMode: body?.params?.toneMode || 'canon_grounded'
        });
        entry = { sim, rpc: createSimProtocolDispatcher(sim), lastAccess: Date.now() };
        SIM_BRIDGE_SESSIONS.set(sessionId, entry);
      } else {
        entry.lastAccess = Date.now();
        if (!entry.rpc) entry.rpc = createSimProtocolDispatcher(entry.sim);
      }
      const rpcResp = entry.rpc.dispatch(body);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-BW-Sim-Session': sessionId
      });
      res.end(JSON.stringify({ ...rpcResp, sessionId }));
    } catch (err) {
      const status = Number(err?.statusCode) || 400;
      sendJsonError(res, status, { jsonrpc: '2.0', id: null, error: { code: -32700, message: err?.message || 'Bad Request' } }, status === 413);
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/sim/session') {
    const auth = verifyProtectedApiRequest(req);
    if (!auth.ok) {
      res.writeHead(auth.status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: auth.reason }));
      return;
    }
    const simIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimitInBucket(simRateBuckets, simIp, 120, 60000)) {
      sendJsonError(res, 429, { ok: false, error: 'Simulation bridge rate limit exceeded.' });
      return;
    }
    try {
      const body = await readJsonBody(req);
      pruneSimBridgeSessions();
      const sessionId = `sim_${crypto.randomBytes(6).toString('hex')}`;
      const sim = new GameSimulation({
        seed: Number.isFinite(Number(body?.seed)) ? Number(body.seed) : 424242,
        startCharacterId: body?.startCharacterId || 'eldar_garamov',
        toneMode: body?.toneMode || 'canon_grounded'
      });
      SIM_BRIDGE_SESSIONS.set(sessionId, { sim, lastAccess: Date.now() });
      res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        ok: true,
        sessionId,
        day: sim.state.meta.totalDaysElapsed + 1,
        locationId: sim.state.logistics.playerParty.locationId,
        treasurySM: Math.round(sim.state.economy.treasurySM),
        grainStoresT: Math.round(sim.state.economy.grainStoresT)
      }));
    } catch (err) {
      const status = Number(err?.statusCode) || 400;
      sendJsonError(res, status, { ok: false, error: err?.message || 'Bad Request' }, status === 413);
    }
    return;
  }

  const simMatch = /^\/api\/sim\/(sim_[a-f0-9]+)\/(snapshot|command)$/.exec(reqPath);
  if (simMatch) {
    const auth = verifyProtectedApiRequest(req);
    if (!auth.ok) {
      res.writeHead(auth.status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: auth.reason }));
      return;
    }
    const simIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimitInBucket(simRateBuckets, simIp, 120, 60000)) {
      sendJsonError(res, 429, { ok: false, error: 'Simulation bridge rate limit exceeded.' });
      return;
    }
    const [, sid, action] = simMatch;
    const entry = SIM_BRIDGE_SESSIONS.get(sid);
    if (!entry) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Unknown or expired simulation session.' }));
      return;
    }
    entry.lastAccess = Date.now();
    if (req.method === 'GET' && action === 'snapshot') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(entry.sim.exportSnapshot());
      return;
    }
    if (req.method === 'POST' && action === 'command') {
      try {
        const body = await readJsonBody(req);
        let result = null;
        if (body?.type === 'STEP_HOURS') {
          const hrs = Math.max(1, Math.min(240, Number(body.hours || 24)));
          for (let i = 0; i < hrs; i++) entry.sim.stepHour();
          result = { steppedHours: hrs };
        } else {
          result = entry.sim.executeCommand(body || {});
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({
          ok: true,
          result,
          day: entry.sim.state.meta.totalDaysElapsed + 1,
          treasurySM: Math.round(entry.sim.state.economy.treasurySM),
          grainStoresT: Math.round(entry.sim.state.economy.grainStoresT),
          invariantOk: entry.sim.validateInvariants().ok
        }));
      } catch (err) {
        const status = Number(err?.statusCode) || 400;
        sendJsonError(res, status, { ok: false, error: err?.message || 'Bad Request' }, status === 413);
      }
      return;
    }
  }

  if (req.method === 'GET' && reqPath === '/api/tts-status') {
    const activeProvider = LOCAL_ENV.TTS_BASE_URL
      ? 'openai_compat'
      : LOCAL_ENV.GEMINI_API_KEY
        ? 'gemini_tts'
        : (LOCAL_ENV.GROQ_API_KEY && !isCoolingDown('tts:groq'))
          ? 'groq_tts'
          : (LOCAL_ENV.ELEVENLABS_API_KEY || LOCAL_ENV.ELEVENLABS_BACKUP_KEY)
            ? 'elevenlabs'
            : 'browser';
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify({
      ready: true,
      activeProvider,
      cacheSize: TTS_LRU_CACHE.size,
      cooldowns: getCooldownSnapshot().filter(c => c.key.startsWith('tts:')),
      providers: {
        groq: Boolean(LOCAL_ENV.GROQ_API_KEY),
        gemini: Boolean(LOCAL_ENV.GEMINI_API_KEY),
        elevenlabs: Boolean(LOCAL_ENV.ELEVENLABS_API_KEY || LOCAL_ENV.ELEVENLABS_BACKUP_KEY),
        elevenlabsBackup: Boolean(LOCAL_ENV.ELEVENLABS_BACKUP_KEY),
        custom: Boolean(LOCAL_ENV.TTS_BASE_URL)
      }
    }));
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/tts') {
    const auth = verifyProtectedApiRequest(req);
    if (!auth.ok) {
      res.writeHead(auth.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: true, errorCode: auth.status, errorMessage: auth.reason }));
      return;
    }
    const clientIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimitInBucket(ttsRateBuckets, clientIp, 45, 60000)) {
      sendJsonError(res, 429, { error: true, errorCode: 429, errorMessage: 'TTS rate limit exceeded temporarily.' });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const out = await synthesizeSpeechWithFailover(body || {});
      if (!out || out.error) {
        const status = Number(out?.errorCode) || 503;
        sendJsonError(res, status >= 400 ? status : 503, { error: true, errorCode: status, errorMessage: out?.errorMessage || 'TTS unavailable' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': out.contentType || 'audio/wav',
        'Content-Length': String(out.buffer.length),
        'Cache-Control': 'no-store',
        'X-TTS-Provider': String(out.provider || 'cloud'),
        'X-TTS-Voice': String(out.voice || ''),
        'X-TTS-Cache': out.cached ? 'HIT' : 'MISS'
      });
      res.end(out.buffer);
    } catch (err) {
      const status = Number(err?.statusCode) || 400;
      sendJsonError(res, status, { error: true, errorCode: status, errorMessage: err?.message || 'Bad Request' }, status === 413);
    }
    return;
  }

  if (req.method === 'GET' && reqPath === '/api/cognitive-status') {
    const hasCustomBase = Boolean(LOCAL_ENV.LLM_BASE_URL);
    const activeProvider = hasCustomBase
      ? (isLocalBaseUrl(LOCAL_ENV.LLM_BASE_URL) ? 'local' : 'openai_compatible')
      : LOCAL_ENV.OPENROUTER_API_KEY
        ? 'openrouter'
        : LOCAL_ENV.GROQ_API_KEY
          ? 'groq'
          : LOCAL_ENV.GEMINI_API_KEY
            ? 'gemini'
            : LOCAL_ENV.MISTRAL_API_KEY
              ? 'mistral'
              : 'offline';
    const activeBadge = activeProvider === 'local'
      ? 'LIVE_LOCAL'
      : activeProvider === 'openai_compatible'
        ? 'LIVE_OPENAI_COMPAT'
        : activeProvider === 'openrouter'
          ? 'LIVE_OPENROUTER'
          : activeProvider === 'groq'
            ? 'LIVE_GROQ'
            : activeProvider === 'gemini'
              ? 'LIVE_GEMINI'
              : activeProvider === 'mistral'
                ? 'LIVE_MISTRAL'
                : 'OFFLINE_FALLBACK';
    const activeModel = LOCAL_ENV.LLM_MODEL || LOCAL_ENV.OPENROUTER_MODEL || OPENROUTER_FREE_MODELS[0];
    const allowLocalEngines = (process.env.ALLOW_LOCAL_LLM || LOCAL_ENV.ALLOW_LOCAL_LLM) === '1';
    const localEngines = allowLocalEngines
      ? await detectLocalEngines()
      : {
          ollama: { running: false, models: [], disabled: true },
          locallyUncensored: { running: false, models: [], disabled: true }
        };

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify({
      proxyReady: true,
      activeProvider,
      activeBadge,
      activeModel,
      tieredRouting: {
        simulation_fast: LOCAL_ENV.GROQ_API_KEY
          ? { provider: 'groq', model: GROQ_OPEN_MODELS[0] }
          : (LOCAL_ENV.MISTRAL_API_KEY
            ? { provider: 'mistral', model: MISTRAL_MODELS[0] }
            : (LOCAL_ENV.OPENROUTER_API_KEY ? { provider: 'openrouter', model: LOCAL_ENV.OPENROUTER_MODEL || OPENROUTER_FREE_MODELS[0] } : { provider: 'offline', model: 'deterministic_offline' })),
        parley_deep: LOCAL_ENV.OPENROUTER_API_KEY
          ? { provider: 'openrouter', model: LOCAL_ENV.OPENROUTER_ROLEPLAY_MODEL || LOCAL_ENV.OPENROUTER_MODEL || OPENROUTER_FREE_MODELS[0] }
          : (LOCAL_ENV.LLM_BASE_URL
            ? { provider: 'openai_compatible', model: LOCAL_ENV.LLM_MODEL || 'custom' }
            : (LOCAL_ENV.GROQ_API_KEY ? { provider: 'groq', model: GROQ_OPEN_MODELS[0] } : { provider: 'offline', model: 'deterministic_offline' }))
      },
      openrouterFreeModels: OPENROUTER_FREE_MODELS,
      groqModels: GROQ_OPEN_MODELS,
      mistralModels: MISTRAL_MODELS,
      localEngines,
      cooldowns: getCooldownSnapshot().filter(c => c.key.startsWith('llm:')),
      providers: {
        openrouter: Boolean(LOCAL_ENV.OPENROUTER_API_KEY),
        groq: Boolean(LOCAL_ENV.GROQ_API_KEY),
        gemini: Boolean(LOCAL_ENV.GEMINI_API_KEY),
        mistral: Boolean(LOCAL_ENV.MISTRAL_API_KEY),
        ollama: localEngines.ollama.running,
        locallyUncensored: localEngines.locallyUncensored.running,
        custom: Boolean(LOCAL_ENV.LLM_BASE_URL)
      }
    }));
    return;
  }

  if (req.method === 'POST' && (reqPath === '/api/npc/converse' || reqPath === '/api/cognitive-dialogue')) {
    const auth = verifyProtectedApiRequest(req);
    if (!auth.ok) {
      res.writeHead(auth.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: true, errorCode: auth.status, errorMessage: auth.reason, mode: 'LIVE_ERROR' }));
      return;
    }
    const clientIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimit(clientIp)) {
      res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: true, errorCode: 429, errorMessage: 'Local proxy rate limit exceeded (wait a few seconds).', mode: 'LIVE_ERROR' }));
      return;
    }
    try {
      const body = await readJsonBody(req);
      const packet = body?.packet;
      const hasValidPromptOrSpeaker = Boolean(
        packet && typeof packet === 'object' && (
          (typeof packet.playerPrompt === 'string' && packet.playerPrompt.trim().length > 0) ||
          (packet.speaker && typeof packet.speaker === 'object' && Object.keys(packet.speaker).length > 0)
        )
      );
      if (!hasValidPromptOrSpeaker) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ error: true, errorCode: 400, errorMessage: 'Missing required dialogue packet.speaker or packet.playerPrompt.', mode: 'LIVE_ERROR' }));
        return;
      }
      const wantsStream = Boolean(body?.stream);
      const tier = String(body?.tier || 'parley_deep').toLowerCase();
      const effectiveEngineConfig = { ...(body?.engineConfig || {}) };
      if (!effectiveEngineConfig.preset) {
        if (tier === 'simulation_fast' && LOCAL_ENV.GROQ_API_KEY) {
          effectiveEngineConfig.preset = 'groq';
        } else if (tier === 'simulation_fast' && LOCAL_ENV.MISTRAL_API_KEY) {
          effectiveEngineConfig.preset = 'mistral';
        }
      }
      const effectiveModel = body?.model || (
        tier === 'parley_deep' && LOCAL_ENV.OPENROUTER_ROLEPLAY_MODEL
          ? LOCAL_ENV.OPENROUTER_ROLEPLAY_MODEL
          : undefined
      );
      if (!wantsStream) {
        const reply = await queryProvidersWithFailover(body?.packet || {}, effectiveModel, null, effectiveEngineConfig);
        if (!reply || reply.error) {
          const status = Number(reply?.errorCode) || 502;
          res.writeHead(status >= 400 ? status : 502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            error: true,
            errorCode: status,
            errorMessage: reply?.errorMessage || 'Upstream AI provider unavailable or rate-limited.',
            errors: reply?.errors || [],
            mode: 'LIVE_ERROR'
          }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(reply));
      } else {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive'
        });
        const reply = await queryProvidersWithFailover(body?.packet || {}, effectiveModel, null, effectiveEngineConfig);
        if (!reply || reply.error) {
          res.write(`data: ${JSON.stringify({
            error: true,
            errorCode: Number(reply?.errorCode) || 502,
            errorMessage: reply?.errorMessage || 'Upstream AI provider unavailable or rate-limited.',
            errors: reply?.errors || [],
            mode: 'LIVE_ERROR'
          })}\n\n`);
          res.end();
          return;
        }
        const fullText = String(reply.reply_text || '');
        const chunkStep = Math.max(24, Math.ceil(fullText.length / 8));
        for (let pos = chunkStep; pos < fullText.length; pos += chunkStep) {
          res.write(`data: ${JSON.stringify({ partial: fullText.slice(0, pos) })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ partial: fullText, done: true, result: reply })}\n\n`);
        res.end();
      }
    } catch (err) {
      const status = Number(err?.statusCode) || 400;
      sendJsonError(res, status, { error: true, errorCode: status, errorMessage: err?.message || 'Bad Request', mode: 'LIVE_ERROR' }, status === 413);
    }
    return;
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && reqPath === '/favicon.ico') {
    const iconPath = path.join(__dirname, 'assets', 'sprites', 'black-banner-wax-seal.png');
    if (fs.existsSync(iconPath)) {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(iconPath);
      stream.on('error', () => {
        if (!res.writableEnded) res.end();
      });
      stream.pipe(res);
      return;
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      'Content-Type': 'text/plain; charset=utf-8',
      Allow: 'GET, HEAD',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end('Method Not Allowed');
    return;
  }

  const resolved = safeResolve(req.url);
  if (!resolved.ok) {
    res.writeHead(resolved.status, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(resolved.reason);
    return;
  }
  const filePath = resolved.filePath;

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.html') {
      fs.readFile(filePath, 'utf8', (readErr, html) => {
        if (readErr) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Internal Error');
          return;
        }
        const baseName = path.basename(filePath).toLowerCase();
        const shouldInjectToken = TOKEN_INJECT_HTML_FILES.has(baseName);
        let injected = html;
        if (shouldInjectToken) {
          const bannerDir = path.join(__dirname, 'public', 'images', 'banners');
          let availableBanners = [];
          try {
            if (fs.existsSync(bannerDir)) {
              availableBanners = fs.readdirSync(bannerDir).filter((name) => {
                if (!name.toLowerCase().endsWith('.png')) return false;
                try {
                  return fs.statSync(path.join(bannerDir, name)).size > 0;
                } catch {
                  return false;
                }
              });
            }
          } catch {}
          const metaTag = `<meta name="bw-token" content="${escapeHtmlAttr(API_AUTH_TOKEN)}">`;
          const bannerScript = `<script>window.__BW_AVAILABLE_BANNERS__=${JSON.stringify(availableBanners).replace(/</g, '\\u003c')};</script>`;
          injected = /<head[^>]*>/i.test(html)
            ? html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${metaTag}\n  ${bannerScript}`)
            : `${metaTag}\n${bannerScript}\n${html}`;
        }
        const baseHeaders = {
          'Content-Type': MIME[ext],
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'SAMEORIGIN',
          'Referrer-Policy': 'same-origin',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
          Vary: 'Accept-Encoding'
        };
        const isHead = req.method === 'HEAD';
        const enc = negotiateEncoding(req);
        if (enc) {
          const rawBuf = Buffer.from(injected, 'utf8');
          const done = (zErr, outBuf) => {
            if (zErr || !outBuf) {
              res.writeHead(200, { ...baseHeaders, 'Content-Length': String(rawBuf.length) });
              res.end(isHead ? undefined : rawBuf);
              return;
            }
            res.writeHead(200, { ...baseHeaders, 'Content-Encoding': enc, 'Content-Length': outBuf.length });
            res.end(isHead ? undefined : outBuf);
          };
          if (enc === 'br') {
            zlib.brotliCompress(rawBuf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }, done);
          } else {
            zlib.gzip(rawBuf, { level: 6 }, done);
          }
        } else {
          const rawBuf = Buffer.from(injected, 'utf8');
          res.writeHead(200, { ...baseHeaders, 'Content-Length': String(rawBuf.length) });
          res.end(isHead ? undefined : rawBuf);
        }
      });
      return;
    }
    sendStaticCompressedOrRaw(req, res, filePath, stats, ext, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': CACHEABLE_MEDIA_EXTS.has(ext) ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
  });
}

const server = http.createServer((req, res) => {
  Promise.resolve(handleHttpRequest(req, res)).catch((err) => {
    if (!res.headersSent && !res.writableEnded) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      res.end('Internal Server Error');
    }
  });
});

function openBrowserUrl(targetUrl) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd.exe', ['/c', 'start', '', targetUrl], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [targetUrl], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Non-fatal if headless/CI
  }
}

async function isOurServerRunning(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/cognitive-status`, { signal: AbortSignal.timeout(1200) });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data?.proxyReady);
  } catch {
    return false;
  }
}

function startCliServer(initialPort = PORT) {
  const shouldOpen = (process.argv.includes('--open') || process.env.OPEN_BROWSER === '1') && process.env.NO_OPEN !== '1';
  let currentPort = initialPort;

  const tryListen = (port) => {
    const onError = async (err) => {
      if (err && err.code === 'EADDRINUSE') {
        if (await isOurServerRunning(port)) {
          const url = `http://localhost:${port}/game.html`;
          console.log(`The Black Warrant 2D server is already running on ${url}`);
          if (shouldOpen) openBrowserUrl(url);
          process.exit(0);
          return;
        }
        if (port < initialPort + 20) {
          console.log(`Port ${port} is busy, trying port ${port + 1}...`);
          currentPort = port + 1;
          tryListen(currentPort);
          return;
        }
      }
      console.error(`Failed to start server on port ${port}:`, err?.message || err);
      process.exit(1);
    };

    server.once('error', onError);
    server.listen(port, BIND_HOST, () => {
      server.off('error', onError);
      const displayHost = BIND_HOST === '0.0.0.0' ? 'localhost' : BIND_HOST;
      const url = `http://${displayHost}:${port}/game.html`;
      console.log(`The Black Warrant 2D server listening on http://${BIND_HOST}:${port}${ALLOW_LAN ? ' (LAN enabled)' : ' (loopback only)'}`);
      console.log(`Open in browser: ${url}`);
      if (shouldOpen) openBrowserUrl(url);
    });
  };

  tryListen(currentPort);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startCliServer(PORT);
}
export {
  server,
  loadLocalEnv,
  safeResolve,
  allowRateLimit,
  pruneRateMap,
  readJsonBody,
  HttpBodyError,
  rateBuckets,
  ttsRateBuckets,
  API_AUTH_TOKEN,
  MAX_RATE_BUCKETS
};
