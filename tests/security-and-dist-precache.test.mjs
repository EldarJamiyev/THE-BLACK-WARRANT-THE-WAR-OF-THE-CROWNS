import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  server,
  isOpenRouterHost,
  markCooldown,
  isCoolingDown,
  prioritizeHealthy,
  resetSmartCooldowns
} from '../server.mjs';
import { buildStaticDist, verifyDistPrecacheIntegrity, extractSwPrecacheUrls, isExcludedFromStaticDist } from '../scripts/package-static-dist.mjs';
import { validate3dAssetsManifest } from '../scripts/verify-3d-assets.mjs';
import { getVoiceSettings, saveVoiceSettings } from '../game/voice-narrator.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Wave 1.1: isOpenRouterHost uses strict hostname equality (no substring spoof)', () => {
  assert.equal(isOpenRouterHost('https://openrouter.ai/api/v1'), true);
  assert.equal(isOpenRouterHost('https://OPENROUTER.AI/api/v1/chat/completions'), true);
  assert.equal(isOpenRouterHost('https://evil.example/?ref=openrouter.ai'), false);
  assert.equal(isOpenRouterHost('https://openrouter.ai.evil.example/v1'), false);
  assert.equal(isOpenRouterHost('not a url'), false);
});

test('Wave 1.2: 403 errors trigger cooldown and prioritizeHealthy skips when all cooled in auto mode', () => {
  resetSmartCooldowns();
  markCooldown('llm:openrouter:m1', 403, 'Forbidden / exhausted');
  markCooldown('llm:openrouter:m2', 402, 'Insufficient credits');
  assert.equal(isCoolingDown('llm:openrouter:m1'), true);
  assert.equal(isCoolingDown('llm:openrouter:m2'), true);
  assert.deepEqual(
    prioritizeHealthy(['m1', 'm2'], (m) => `llm:openrouter:${m}`, true, { skipWhenAllCooled: true }),
    []
  );
  assert.deepEqual(
    prioritizeHealthy(['m1', 'm2', 'm3'], (m) => `llm:openrouter:${m}`, true, { skipWhenAllCooled: true }),
    ['m3']
  );
  resetSmartCooldowns();
});

test('Wave 1.3: voice-narrator never persists apiKey into localStorage', () => {
  const store = new Map();
  const prevWin = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    }
  };
  try {
    const saved = saveVoiceSettings({ provider: 'elevenlabs', apiKey: 'mock-voice-key-12345', autoVoice: true });
    assert.equal(saved.apiKey, 'mock-voice-key-12345');
    const rawStored = store.get('bw_voice_settings_v1') || '';
    assert.ok(!rawStored.includes('mock-voice-key-12345'), 'apiKey must never be persisted to localStorage');
    assert.equal(JSON.parse(rawStored).apiKey, undefined);
    const reloaded = getVoiceSettings();
    assert.equal(reloaded.apiKey, 'mock-voice-key-12345');
    saveVoiceSettings({ apiKey: '' });
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});

test('Wave 1.4: Fandom HTML sanitizes importBackup ratings/customScores & chronicle-tools escapes fields', () => {
  const fandomHtml = fs.readFileSync(path.join(ROOT, 'black_warrant_fandom_ultimate.html'), 'utf8');
  assert.match(fandomHtml, /function sanitizeRatingsMap\(/);
  assert.match(fandomHtml, /function sanitizeCustomScoresMap\(/);
  assert.match(fandomHtml, /function sanitizeNotesMap\(/);
  assert.ok(!fandomHtml.includes('<b>${ratings[c.n]||\'Not rated\'}</b>'), 'raw ratings[c.n] must not be interpolated unescaped');

  const toolsJs = fs.readFileSync(path.join(ROOT, 'chronicle-tools.js'), 'utf8');
  assert.ok(!toolsJs.includes("data-remove-treaty=\"'+t.id+'\""), 'treaty id must be escaped');
  assert.ok(!toolsJs.includes("data-edit-dyn=\"'+d.id+'\""), 'dynasty id must be escaped');
  assert.ok(!toolsJs.includes("<strong>'+m[1]+'</strong>"), 'ledger metrics must be escaped');
});

test('Wave 1.5: server.mjs token scoping, security headers, HEAD/405, health & ALLOW_LOCAL_LLM=0 gate', async () => {
  const srv = server.listen(0, '127.0.0.1');
  await new Promise((resolve) => srv.once('listening', resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const gameRes = await fetch(`${base}/game.html`);
    assert.equal(gameRes.status, 200);
    assert.equal(gameRes.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(gameRes.headers.get('referrer-policy'), 'same-origin');
    const gameHtml = await gameRes.text();
    assert.match(gameHtml, /<meta name="bw-token" content="[a-f0-9]+">/i);

    const fandomRes = await fetch(`${base}/black_warrant_fandom_ultimate.html`);
    assert.equal(fandomRes.status, 200);
    const fandomHtml = await fandomRes.text();
    assert.ok(!fandomHtml.includes('name="bw-token"'), 'Fandom HTML must NOT receive bw-token meta');

    const headRes = await fetch(`${base}/game.html`, { method: 'HEAD' });
    assert.equal(headRes.status, 200);
    assert.equal(await headRes.text(), '');

    const postStatic = await fetch(`${base}/game.html`, { method: 'POST' });
    assert.equal(postStatic.status, 405);
    assert.equal(postStatic.headers.get('allow'), 'GET, HEAD');

    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.ok, true);
    assert.equal(health.architecture, 'hybrid-2d-3d');
    assert.equal(health.atlasCorePure2d, true);
    assert.equal(health.pure2d, false);

    const cogStatus = await (await fetch(`${base}/api/cognitive-status`)).json();
    assert.equal(cogStatus.localEngines?.ollama?.running, false);
    assert.equal(cogStatus.localEngines?.locallyUncensored?.running, false);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('Wave 1.6: server.mjs passes Gemini key via header, never query string', () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.mjs'), 'utf8');
  assert.ok(!serverSrc.includes(':generateContent?key='), 'Gemini API key must never be placed in URL query string');
  assert.match(serverSrc, /'x-goog-api-key':\s*geminiKey/);
});

test('Wave 1.7: static dist packager includes public/ and verifies 100% of sw.js PRECACHE_URLS', () => {
  const res = buildStaticDist();
  const urls = extractSwPrecacheUrls();
  assert.ok(urls.length >= 70, `Expected >=70 precache URLs, got ${urls.length}`);
  assert.equal(res.precacheVerified, urls.length);
  const check = verifyDistPrecacheIntegrity();
  assert.equal(check.ok, true, `Missing precache files in dist/: ${check.missing.join(', ')}`);
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'public', 'assets', 'aistudio', 'main-menu_key_art_5909f077.jpeg')));
  assert.ok(!fs.existsSync(path.join(ROOT, 'dist', '.env')), '.env must never be copied to dist/');
  assert.ok(!fs.existsSync(path.join(ROOT, 'dist', 'assets', 'studio_8k_master')), '8K master archives must never be copied to dist/');
  assert.equal(isExcludedFromStaticDist('assets/studio_8k_master/blackthorne-keep/albedo.png'), true);
  assert.equal(isExcludedFromStaticDist('assets/raw_scene.blend'), true);
  assert.equal(isExcludedFromStaticDist('assets/models_3d/blackthorne-keep.glb'), false);
});

test('Wave 1.8: unified 3D manifest validator & 3D diorama runtime hardening pass invariants', () => {
  const res = validate3dAssetsManifest(ROOT);
  assert.equal(res.ok, true, `3D manifest validation failed: ${res.errors.join('; ')}`);
  assert.ok(res.count >= 6);

  const dioramaSrc = fs.readFileSync(path.join(ROOT, 'game', 'scene3d', 'frontier-landmark-diorama-3d.js'), 'utf8');
  assert.match(dioramaSrc, /function createSafeWebGLRenderer\(/);
  assert.match(dioramaSrc, /function disposeObjectTree\(/);
  assert.match(dioramaSrc, /template\.clone\(true\)/);
});
