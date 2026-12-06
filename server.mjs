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

function safeResolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = clean === '/' ? '/game.html' : clean;
  const resolved = path.resolve(__dirname, '.' + target);
  if (!resolved.startsWith(__dirname)) return null;
  return resolved;
}

function readJsonBody(req, maxBytes = 65536) {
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

function buildDialoguePrompts(packet = {}) {
  const speaker = packet.speaker || {};
  const world = packet.worldContext || {};
  const relation = packet.relation || {};
  const snippets = Array.isArray(packet.canonSnippets) ? packet.canonSnippets.slice(0, 3).join('\n- ') : '';
  const system = [
    `You are ${speaker.name || 'an envoy'} (${speaker.title || 'Noble'}) in The Black Warrant: The War of the Crowns.`,
    'Write 2-4 crisp, grounded literary sentences in medieval political CRPG style. Stay strictly faithful to canon facts.',
    speaker.publicStance ? `Public stance: ${speaker.publicStance}` : '',
    speaker.hiddenThought ? `Private motive: ${speaker.hiddenThought}` : ''
  ].filter(Boolean).join('\n');

  const user = [
    `Day ${world.day || 1} (${world.season || 'Late Autumn'}) | Treasury ${world.treasurySM ?? 38500} SM | Grain ${world.grainStoresT ?? 1900}t | Black Banner ready: ${world.blackBannerReady ?? 200}`,
    `Relation: trust=${relation.trust ?? 50}, standing=${relation.standing ?? 50}, deterrence=${relation.deterrence ?? 50}`,
    `Stance: ${packet.stanceId || 'sovereign_law'} | Topic: ${packet.topicLabel || 'Council'}`,
    packet.playerPrompt ? `Player says: "${packet.playerPrompt}"` : 'Player awaits your reply.',
    snippets ? `Canon anchors:\n- ${snippets}` : ''
  ].filter(Boolean).join('\n');

  return { system, user };
}

async function queryProvidersWithFailover(packet, requestedModel) {
  const { system, user } = buildDialoguePrompts(packet);
  const timeoutMs = 5500;

  if (LOCAL_ENV.GEMINI_API_KEY) {
    try {
      const model = requestedModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(LOCAL_ENV.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: 220, temperature: 0.7 }
        })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { provider: 'gemini', model, text };
      }
    } catch { /* fall through to Groq */ }
  }

  if (LOCAL_ENV.GROQ_API_KEY) {
    try {
      const model = 'llama-3.3-70b-versatile';
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${LOCAL_ENV.GROQ_API_KEY}`
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
          max_tokens: 220,
          temperature: 0.7
        })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return { provider: 'groq', model, text };
      }
    } catch { /* fall through to OpenRouter */ }
  }

  if (LOCAL_ENV.OPENROUTER_API_KEY) {
    try {
      const model = 'google/gemini-2.5-flash';
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${LOCAL_ENV.OPENROUTER_API_KEY}`
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
          max_tokens: 220,
          temperature: 0.7
        })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return { provider: 'openrouter', model, text };
      }
    } catch { /* fall through to offline fallback */ }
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

  if (req.method === 'POST' && reqPath === '/api/cognitive-dialogue') {
    try {
      const body = await readJsonBody(req);
      const reply = await queryProvidersWithFailover(body?.packet || {}, body?.model);
      if (!reply) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'no_live_provider_available' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(reply));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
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

server.listen(PORT, '0.0.0.0', () => {
  console.log(`The Black Warrant 2D server listening on http://localhost:${PORT}`);
});
