import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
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
  '.woff2': 'font/woff2'
};

// Sliding-window rate limiter (20 req/min per IP)
const rateBuckets = new Map();
function allowRateLimit(ip, limit = 20, windowMs = 60000) {
  const now = Date.now();
  const list = (rateBuckets.get(ip) || []).filter(ts => now - ts < windowMs);
  if (list.length >= limit) {
    rateBuckets.set(ip, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(ip, list);
  return true;
}

function safeResolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = clean === '/' ? '/game.html' : clean;
  const resolved = path.resolve(__dirname, '.' + target);
  if (!resolved.startsWith(__dirname)) return null;
  return resolved;
}

function readJsonBody(req, maxBytes = 131072) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function buildStructuredDialoguePrompts(packet = {}) {
  const speaker = packet.speaker || {};
  const world = packet.worldContext || {};
  const relation = packet.relation || {};
  const snippets = Array.isArray(packet.canonSnippets) ? packet.canonSnippets.slice(0, 4).join('\n- ') : '';
  const memories = Array.isArray(relation.recentMemories) ? relation.recentMemories.slice(0, 6).join('\n- ') : '';
  const turns = Array.isArray(relation.shortTermTurns)
    ? relation.shortTermTurns.slice(-6).map(t => `Eldar: ${t.player}\n${speaker.name}: ${t.npc}`).join('\n')
    : '';
  const rpMode = packet.rpMode || 'say';
  const varSeed = Number(packet.variationSeed) || 0;

  const system = [
    `You are roleplaying LIVE as ${speaker.name || 'an envoy'} (${speaker.title || 'Noble'}) in an interactive medieval political roleplay (The Black Warrant: The War of the Crowns — strictly grounded low-fantasy, zero magic).`,
    'STYLE (Character.AI / AI Dungeon immersive RP): Write reply_text combining 1 concise vivid *physical action, gesture, or facial expression in asterisks* with in-character spoken dialogue in quotes ("..."). Never write generic diplomatic filler or repeat canned phrases. Directly react to every *action*, question, taunt, secret, or offer from the player.',
    'VOICE CONSISTENCY: Stay 100% faithful to this single character\'s voice cadence, lexicon, temperament, fears, and moral red lines—never sound like any other nobleman.',
    'CANON GUARDRAILS: Aurevannis is the Ashen capital (never Ashenspire). Eldar rules the sovereign 18,240 km2 Garamov Domain (closed 565 km frontier, 1,000 sworn Black Banner, 200 central cadre on Day 1). 4 of 7 Electors confer High Throne recognition. Never reveal Lord Cassian\'s Veiled Court collusion unless verified evidence is attached.',
    speaker.toneTag ? `Signature Tone: ${speaker.toneTag}` : '',
    speaker.voice ? `Speaking cadence & rhythm: ${speaker.voice}` : '',
    speaker.vocabulary ? `Signature vocabulary (weave naturally): ${speaker.vocabulary}` : '',
    speaker.publicStance ? `Public stance: ${speaker.publicStance}` : '',
    speaker.hiddenThought ? `Private motive: ${speaker.hiddenThought}` : '',
    speaker.fears ? `Core fear: ${speaker.fears}` : '',
    speaker.rivalries ? `Key rivalries: ${speaker.rivalries}` : '',
    speaker.redLines ? `Unbreakable red lines: ${speaker.redLines}` : ''
  ].filter(Boolean).join('\n');

  const user = [
    `WORLD SNAPSHOT: Day ${world.day || 1} (${world.season || 'Late Autumn'}) | Treasury ${world.treasurySM ?? 38500} SM | Grain ${world.grainStoresT ?? 1900}t | Black Banner Ready: ${world.blackBannerReady ?? 200}/1000`,
    `RELATIONSHIP WITH ELDAR: trust=${relation.trust ?? 50}, standing=${relation.standing ?? 50}, deterrence=${relation.deterrence ?? 50}, respect=${relation.respect ?? 50}, resentment=${relation.resentment ?? 10}`,
    memories ? `LONG-TERM MEMORIES:\n- ${memories}` : '',
    turns ? `RECENT CHAT HISTORY:\n${turns}` : '',
    `STANCE: ${packet.stanceId || 'sovereign_law'} | TOPIC: ${packet.topicLabel || 'Parley'} | RP MODE: ${rpMode}${varSeed > 0 ? ` | VARIATION #${varSeed} (give a distinctly fresh angle and phrasing)` : ''}`,
    Array.isArray(packet.attachedEvidence) && packet.attachedEvidence.length
      ? `ATTACHED EVIDENCE:\n- ${packet.attachedEvidence.join('\n- ')}`
      : '',
    packet.playerPrompt
      ? (rpMode === 'narrate'
        ? `SCENE NARRATION / EVENT TRIGGERED: "${packet.playerPrompt}" (React immediately in-character to this scene development.)`
        : rpMode === 'do'
          ? `PLAYER PHYSICAL ACTION: *${packet.playerPrompt.replace(/^\*|\*$/g, '')}*`
          : `PLAYER INPUT: "${packet.playerPrompt}"`)
      : 'PLAYER PAUSES AND WATCHES YOU WAIT FOR YOUR NEXT MOVE.',
    snippets ? `VERIFIED CANON & KNOWLEDGE FOG-OF-WAR ANCHORS:\n- ${snippets}` : '',
    'Return ONLY valid JSON with keys: reply_text, emotional_state ({primary, intensity}), hidden_thought, conversational_intent, relationship_deltas ({trust, standing, deterrence, respect, loyalty, resentment}), memory_writes ([{kind, summary, deadline_days, importance}]), proposed_actions ([{command, params, justification}]), follow_up_hooks (string[]).'
  ].filter(Boolean).join('\n');

  return { system, user };
}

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
        properties: {
          command: { type: 'STRING' },
          justification: { type: 'STRING' }
        }
      }
    },
    follow_up_hooks: { type: 'ARRAY', items: { type: 'STRING' } }
  }
};

function normalizeStructuredReply(rawObj, fallbackSpeakerId, providerMode, providerName, model) {
  const obj = (rawObj && typeof rawObj === 'object') ? rawObj : {};
  const replyText = String(obj.reply_text || obj.text || '').trim();
  if (!replyText) return null;
  return {
    mode: providerMode,
    provider: providerName,
    model,
    npc_id: fallbackSpeakerId || 'npc_unknown',
    text: replyText,
    reply_text: replyText,
    emotional_state: obj.emotional_state || { primary: 'measured', intensity: 0.5 },
    hidden_thought: String(obj.hidden_thought || ''),
    conversational_intent: String(obj.conversational_intent || 'dialogue'),
    relationship_deltas: obj.relationship_deltas || { trust: 0, standing: 0, deterrence: 0 },
    memory_writes: Array.isArray(obj.memory_writes) ? obj.memory_writes.slice(0, 3) : [],
    proposed_actions: Array.isArray(obj.proposed_actions) ? obj.proposed_actions.slice(0, 3) : [],
    follow_up_hooks: Array.isArray(obj.follow_up_hooks) ? obj.follow_up_hooks.slice(0, 3) : []
  };
}

function safeParseJsonText(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through to partial reply_text extraction
      }
    }
    const m = cleaned.match(/"reply_text"\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (m && m[1]) {
      try {
        return { reply_text: JSON.parse(`"${m[1]}"`) };
      } catch {
        return { reply_text: m[1] };
      }
    }
    return null;
  }
}

async function fetchWithRetry(url, init, timeoutMs = 18000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || (res.status !== 429 && res.status < 500)) return res;
      if (attempt === 0) await new Promise(r => setTimeout(r, 450));
      else return res;
    } catch (err) {
      clearTimeout(timer);
      if (attempt === 1) throw err;
    }
  }
  throw new Error('Retry exhausted');
}

export async function queryProvidersWithFailover(packet = {}, requestedModel = null, envOverride = null) {
  const env = envOverride || LOCAL_ENV;
  const { system, user } = buildStructuredDialoguePrompts(packet);
  const npcId = packet?.speaker?.id || 'npc_unknown';

  if (env.GEMINI_API_KEY) {
    const geminiModels = ['gemini-3-flash-preview', requestedModel, 'gemini-flash-latest', 'gemini-3.5-flash-lite'].filter(Boolean);
    for (const model of [...new Set(geminiModels)]) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
        const res = await fetchWithRetry(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: {
              maxOutputTokens: 1200,
              temperature: 0.72,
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
        }
      } catch { /* try next Gemini model or failover to Groq */ }
    }
  }

  if (env.GROQ_API_KEY) {
    for (const model of ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']) {
      try {
        const res = await fetchWithRetry('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            response_format: { type: 'json_object' },
            max_tokens: 480,
            temperature: 0.72
          })
        });
        if (res.ok) {
          const data = await res.json();
          const rawText = data?.choices?.[0]?.message?.content;
          const parsed = safeParseJsonText(rawText) || (rawText ? { reply_text: rawText } : null);
          const norm = normalizeStructuredReply(parsed, npcId, 'LIVE_GROQ', 'groq', model);
          if (norm) return norm;
        }
      } catch { /* try next Groq model or failover to OpenRouter */ }
    }
  }

  if (env.OPENROUTER_API_KEY) {
    for (const model of ['google/gemini-4-neon', 'recursive/flint-v1.1:free']) {
      try {
        const res = await fetchWithRetry('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.OPENROUTER_API_KEY}`
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            response_format: { type: 'json_object' },
            max_tokens: 480,
            temperature: 0.72
          })
        });
        if (res.ok) {
          const data = await res.json();
          const rawText = data?.choices?.[0]?.message?.content;
          const parsed = safeParseJsonText(rawText) || (rawText ? { reply_text: rawText } : null);
          const norm = normalizeStructuredReply(parsed, npcId, 'LIVE_OPENROUTER', 'openrouter', model);
          if (norm) return norm;
        }
      } catch { /* failover to offline fallback */ }
    }
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const reqPath = req.url.split('?')[0];

  if (req.method === 'GET' && reqPath === '/api/cognitive-status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify({
      proxyReady: true,
      providers: {
        gemini: Boolean(LOCAL_ENV.GEMINI_API_KEY),
        groq: Boolean(LOCAL_ENV.GROQ_API_KEY),
        openrouter: Boolean(LOCAL_ENV.OPENROUTER_API_KEY)
      }
    }));
    return;
  }

  if (req.method === 'POST' && (reqPath === '/api/npc/converse' || reqPath === '/api/cognitive-dialogue')) {
    const clientIp = req.socket?.remoteAddress || 'local';
    if (!allowRateLimit(clientIp)) {
      res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'rate_limit_exceeded', mode: 'OFFLINE_FALLBACK' }));
      return;
    }
    try {
      const body = await readJsonBody(req);
      const reply = await queryProvidersWithFailover(body?.packet || {}, body?.model);
      if (!reply) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'no_live_provider_available', mode: 'OFFLINE_FALLBACK' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(reply));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: err.message, mode: 'OFFLINE_FALLBACK' }));
    }
    return;
  }

  if (req.method === 'GET' && reqPath === '/favicon.ico') {
    const iconPath = path.join(__dirname, 'assets', 'sprites', 'black-banner-wax-seal.png');
    if (fs.existsSync(iconPath)) {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' });
      fs.createReadStream(iconPath).pipe(res);
      return;
    }
  }

  const filePath = safeResolve(req.url);
  if (!filePath) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found: ' + req.url);
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.jpg' || ext === '.png' ? 'public, max-age=3600' : 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`The Black Warrant 2D server listening on http://localhost:${PORT}`);
  });
}
export { server, loadLocalEnv };
