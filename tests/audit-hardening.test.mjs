import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';

import {
  server,
  safeResolve,
  allowRateLimit,
  pruneRateMap,
  rateBuckets,
  API_AUTH_TOKEN,
  MAX_RATE_BUCKETS
} from '../server.mjs';
import {
  saveGameSlot,
  loadGameSlot,
  listSaveSlots,
  deleteGameSlot,
  validateCampaignState,
  exportSaveToJSONFile
} from '../game/storage.js';
import {
  generateWorldScaleManifest,
  LOCATION_CLASS,
  CHUNK_SIZE,
  CHUNKS_X,
  CHUNKS_Y,
  TOTAL_LOCATIONS,
  TERRAIN_TYPES
} from '../game/world-scale-manifest.js';
import { GameSimulation } from '../game/engine-core.js';

function httpRequest(port, reqPath, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: reqPath,
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        });
      });
    });
    req.on('error', reject);
    if (options.body !== undefined) {
      req.write(options.body);
    }
    req.end();
  });
}

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    _rawMap: map
  };
}

function createMockIndexedDB() {
  const store = new Map();
  return {
    _store: store,
    open() {
      const req = {};
      const db = {
        objectStoreNames: { contains: () => true },
        createObjectStore() {},
        transaction(_name, _mode) {
          const tx = {};
          const finish = () => queueMicrotask(() => tx.oncomplete && tx.oncomplete());
          tx.objectStore = () => ({
            put(rec) {
              store.set(rec.slotId, structuredClone(rec));
              finish();
              return {};
            },
            get(key) {
              const gReq = {};
              queueMicrotask(() => {
                gReq.result = store.has(key) ? structuredClone(store.get(key)) : undefined;
                if (gReq.onsuccess) gReq.onsuccess();
                finish();
              });
              return gReq;
            },
            getAll() {
              const aReq = {};
              queueMicrotask(() => {
                aReq.result = Array.from(store.values()).map(v => structuredClone(v));
                if (aReq.onsuccess) aReq.onsuccess();
                finish();
              });
              return aReq;
            },
            delete(key) {
              store.delete(key);
              finish();
              return {};
            }
          });
          return tx;
        }
      };
      queueMicrotask(() => {
        req.result = db;
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    }
  };
}

test('Audit 1 & 2 & 11: HTTP server blocks dotfiles, traversal, symlink escapes, malformed URI, oversized 413, and bad JSON 400', async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  assert.ok(port > 0, 'Ephemeral test server must bind cleanly');

  const tmpSymlink = path.resolve('public', '__audit_symlink_escape_test.json');
  try {
    // 1. Sensitive dotfiles & server/repo internals must return 403
    const forbiddenPaths = [
      '/.env',
      '/.env.local',
      '/.env.example',
      '/.git/HEAD',
      '/.github/workflows/ci.yml',
      '/server.mjs',
      '/package.json',
      '/scripts/lint-game.mjs',
      '/../package.json',
      '/%2e%2e/package.json',
      '/game/../../server.mjs'
    ];
    for (const p of forbiddenPaths) {
      const res = await httpRequest(port, p);
      assert.equal(res.status, 403, `Path "${p}" must be blocked with HTTP 403, got ${res.status}`);
      assert.ok(!res.body.includes('the-black-warrant-2d'), `Blocked path "${p}" must not leak package metadata`);
    }

    // 2. Malformed percent encoding must return 400 without crashing the server
    const malformedRes = await httpRequest(port, '/%E0%A4%A');
    assert.equal(malformedRes.status, 400, 'Malformed URI encoding must return HTTP 400');

    // 3. Symlink inside public/ escaping to package.json outside public allowlist must return 403
    try {
      if (fs.existsSync(tmpSymlink)) fs.unlinkSync(tmpSymlink);
      fs.symlinkSync(path.resolve('package.json'), tmpSymlink);
      const symRes = await httpRequest(port, '/public/__audit_symlink_escape_test.json');
      assert.equal(symRes.status, 403, 'Symlink pointing outside public allowlist must return HTTP 403');
      const resolvedCheck = safeResolve('/public/__audit_symlink_escape_test.json');
      assert.equal(resolvedCheck.ok, false);
      assert.equal(resolvedCheck.status, 403);
    } finally {
      if (fs.existsSync(tmpSymlink)) fs.unlinkSync(tmpSymlink);
    }

    // 4. Legitimate public web assets still return 200
    for (const okPath of ['/game.html', '/index.html', '/sw.js', '/manifest.webmanifest', '/game/storage.js']) {
      const res = await httpRequest(port, okPath);
      assert.equal(res.status, 200, `Public asset "${okPath}" must return HTTP 200, got ${res.status}`);
    }

    // 5. Cross-origin POST is rejected with 403
    const evilOriginRes = await httpRequest(port, '/api/sim/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
        'X-BW-Token': API_AUTH_TOKEN
      },
      body: JSON.stringify({ seed: 42 })
    });
    assert.equal(evilOriginRes.status, 403, 'Cross-origin protected API request must return HTTP 403');

    // 6. Oversized JSON request returns HTTP 413 cleanly without crashing server
    const sameOriginHeaders = {
      'Content-Type': 'application/json',
      Origin: `http://127.0.0.1:${port}`,
      'X-BW-Token': API_AUTH_TOKEN
    };
    const hugePayload = JSON.stringify({ pad: 'A'.repeat(150000) });
    const overRes = await httpRequest(port, '/api/sim/session', {
      method: 'POST',
      headers: sameOriginHeaders,
      body: hugePayload
    });
    assert.equal(overRes.status, 413, `Oversized JSON body must return HTTP 413, got ${overRes.status}`);

    // 7. Malformed JSON body returns HTTP 400 cleanly
    const badJsonRes = await httpRequest(port, '/api/sim/session', {
      method: 'POST',
      headers: sameOriginHeaders,
      body: '{"seed": broken'
    });
    assert.equal(badJsonRes.status, 400, `Malformed JSON body must return HTTP 400, got ${badJsonRes.status}`);

    // 8. Valid JSON body succeeds and server remains healthy after all attacks
    const okApiRes = await httpRequest(port, '/api/sim/session', {
      method: 'POST',
      headers: sameOriginHeaders,
      body: JSON.stringify({ seed: 42 })
    });
    assert.equal(okApiRes.status, 201);
    const healthRes = await httpRequest(port, '/api/health');
    assert.equal(healthRes.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Audit 12: Sliding-window rate limiter prunes stale keys and enforces bounded memory cap', () => {
  rateBuckets.clear();
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 20; i++) {
    assert.equal(allowRateLimit('192.0.2.1', 20, 60000, t0 + i), true);
  }
  assert.equal(allowRateLimit('192.0.2.1', 20, 60000, t0 + 100), false, '21st request in window must be rate-limited');

  // After window expires, stale key resets cleanly
  assert.equal(allowRateLimit('192.0.2.1', 20, 60000, t0 + 70000), true);

  // Flood with more distinct IPs than MAX_RATE_BUCKETS; map size must remain strictly bounded
  const smallCap = 128;
  rateBuckets.clear();
  for (let i = 0; i < 400; i++) {
    allowRateLimit(`10.0.${Math.floor(i / 256)}.${i % 256}`, 20, 60000, t0 + i, smallCap);
  }
  assert.ok(rateBuckets.size <= smallCap, `rateBuckets size (${rateBuckets.size}) must stay <= cap (${smallCap})`);

  // Pruning after window expiration empties all stale keys
  pruneRateMap(rateBuckets, t0 + 120000, 60000, smallCap);
  assert.equal(rateBuckets.size, 0, 'Expired rate-limit keys must be pruned');
  assert.ok(MAX_RATE_BUCKETS >= 512);
});

test('Audit 7, 8 & 9: Save validation, payloadDigest tamper detection, schema distinction, deduplication, IndexedDB mock & deferred export URL', async () => {
  const mem = createMemoryStorage();
  const sim = new GameSimulation({ seed: 55119 });
  sim.stepDay(2);
  const snap = sim.exportSnapshot();

  // 1. Unified validation rejects incomplete state at save time
  const invalidSave = await saveGameSlot('bad_slot', 'Incomplete', { meta: {} }, mem);
  assert.equal(invalidSave.ok, false);
  assert.equal(invalidSave.corrupt, true);
  assert.equal(mem.getItem('bw_save_bad_slot'), null, 'Invalid state must never be persisted');

  // 2. Valid save stores stateJson once (no duplicate `data` property persisted)
  const okSave = await saveGameSlot('slot_audit', 'Audit Save', snap, mem);
  assert.equal(okSave.ok, true);
  assert.ok(okSave.payloadDigest && okSave.payloadDigest.length === 8);
  const storedRaw = mem.getItem('bw_save_slot_audit');
  const storedObj = JSON.parse(storedRaw);
  assert.equal(typeof storedObj.stateJson, 'string');
  assert.equal('data' in storedObj, false, 'Persisted save record must not store duplicate `data` copy');

  // Load returns `data` for backward compatibility
  const loaded = await loadGameSlot('slot_audit', mem);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.data, snap);
  assert.equal(loaded.unverifiedLegacy, undefined);

  // 3. Tampered payload triggers payloadDigest failure
  const tamperedObj = JSON.parse(storedRaw);
  tamperedObj.stateJson = tamperedObj.stateJson.replace('"treasurySM":', '"treasurySM": 999999 + 0 * ');
  mem.setItem('bw_save_tampered', JSON.stringify(tamperedObj));
  const tamperedLoad = await loadGameSlot('tampered', mem);
  assert.equal(tamperedLoad.ok, false);
  assert.equal(tamperedLoad.corrupt, true);
  assert.equal(tamperedLoad.digestMismatch, true);

  // 4. Historical save lacking payloadDigest loads cleanly with unverifiedLegacy: true
  const legacyObj = JSON.parse(storedRaw);
  delete legacyObj.payloadDigest;
  mem.setItem('bw_save_legacy', JSON.stringify(legacyObj));
  const legacyLoad = await loadGameSlot('legacy', mem);
  assert.equal(legacyLoad.ok, true);
  assert.equal(legacyLoad.unverifiedLegacy, true);

  // 5. Unsupported future schema version is distinguished from corrupt data
  const futureState = JSON.parse(snap);
  futureState.meta.schemaVersion = 99;
  const futureVal = validateCampaignState(futureState);
  assert.equal(futureVal.ok, false);
  assert.equal(futureVal.unsupportedSchema, true);
  assert.equal(futureVal.corrupt, false);

  const futureSave = await saveGameSlot('future_slot', 'Future v99', futureState, mem);
  assert.equal(futureSave.ok, false);
  assert.equal(futureSave.unsupportedSchema, true);

  // Simulate pre-existing future record on disk
  const futureRec = {
    slotId: 'future_disk',
    stateJson: JSON.stringify(futureState)
  };
  mem.setItem('bw_save_future_disk', JSON.stringify(futureRec));
  const futureLoad = await loadGameSlot('future_disk', mem);
  assert.equal(futureLoad.ok, false);
  assert.equal(futureLoad.unsupportedSchema, true);
  assert.equal(futureLoad.corrupt, false);

  // 6. IndexedDB mock round-trip & tamper detection
  const origIDB = globalThis.indexedDB;
  try {
    const mockIDB = createMockIndexedDB();
    globalThis.indexedDB = mockIDB;
    const idbSave = await saveGameSlot('idb_slot', 'IDB Save', snap);
    assert.equal(idbSave.ok, true);
    assert.equal(idbSave.backend, 'indexeddb');
    assert.equal('data' in mockIDB._store.get('idb_slot'), false, 'IndexedDB record must not duplicate `data`');

    const idbLoad = await loadGameSlot('idb_slot');
    assert.equal(idbLoad.ok, true);
    assert.equal(idbLoad.data, snap);

    const slots = await listSaveSlots();
    assert.equal(slots.length, 1);
    assert.equal(slots[0].slotId, 'idb_slot');

    // Tamper inside IndexedDB store
    const rec = mockIDB._store.get('idb_slot');
    rec.stateJson = rec.stateJson + ' ';
    const badIdbLoad = await loadGameSlot('idb_slot');
    assert.equal(badIdbLoad.ok, false);
    assert.equal(badIdbLoad.digestMismatch, true);

    const delRes = await deleteGameSlot('idb_slot');
    assert.equal(delRes.ok, true);
  } finally {
    if (origIDB === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = origIDB;
  }

  // 7. Export save defers URL.revokeObjectURL instead of revoking synchronously
  const origDoc = globalThis.document;
  const origCreateObj = URL.createObjectURL;
  const origRevokeObj = URL.revokeObjectURL;
  let clicked = false;
  let revokedUrls = [];
  let createdBlob = null;
  try {
    URL.createObjectURL = (blob) => {
      createdBlob = blob;
      return 'blob:audit-test-save';
    };
    URL.revokeObjectURL = (u) => {
      revokedUrls.push(u);
    };
    globalThis.document = {
      body: { appendChild() {} },
      createElement() {
        return {
          href: '',
          download: '',
          click() { clicked = true; },
          remove() {}
        };
      }
    };
    const meta = exportSaveToJSONFile(JSON.parse(snap), 'audit-export.json', { revokeDelayMs: 25 });
    assert.equal(clicked, true);
    assert.equal(meta.filename, 'audit-export.json');
    assert.equal(meta.mimeType, 'application/json');
    assert.ok(meta.bytes > 100);
    assert.ok(createdBlob);
    assert.equal(revokedUrls.length, 0, 'Blob URL must NOT be revoked synchronously on click');
    await new Promise((r) => setTimeout(r, 60));
    assert.deepEqual(revokedUrls, ['blob:audit-test-save'], 'Blob URL must be revoked asynchronously after delay');
  } finally {
    URL.createObjectURL = origCreateObj;
    URL.revokeObjectURL = origRevokeObj;
    if (origDoc === undefined) delete globalThis.document;
    else globalThis.document = origDoc;
  }
});

test('Audit 4: World scale manifest reconciles terrain, chunk buckets (no duplicates), and final class counts', () => {
  const manifest = generateWorldScaleManifest(8420914);
  assert.equal(manifest.totalLocations, TOTAL_LOCATIONS);
  assert.equal(manifest.chunks.length, CHUNKS_X * CHUNKS_Y);
  assert.equal(manifest.hierarchy.navigableLocations, 1080);

  // Every location 0..23999 must belong to strictly ONE chunk matching its final (locX, locY)
  const seen = new Uint8Array(TOTAL_LOCATIONS);
  let totalInBuckets = 0;
  for (let cy = 0; cy < CHUNKS_Y; cy++) {
    for (let cx = 0; cx < CHUNKS_X; cx++) {
      const bucket = manifest.chunks[cy * CHUNKS_X + cx];
      for (let i = 0; i < bucket.length; i++) {
        const id = bucket[i];
        assert.ok(id >= 0 && id < TOTAL_LOCATIONS);
        seen[id]++;
        totalInBuckets++;
        const expectedCX = Math.min(CHUNKS_X - 1, Math.max(0, Math.floor(manifest.locX[id] / CHUNK_SIZE)));
        const expectedCY = Math.min(CHUNKS_Y - 1, Math.max(0, Math.floor(manifest.locY[id] / CHUNK_SIZE)));
        assert.equal(cx, expectedCX, `Location ${id} X-chunk mismatch`);
        assert.equal(cy, expectedCY, `Location ${id} Y-chunk mismatch`);
      }
    }
  }
  assert.equal(totalInBuckets, TOTAL_LOCATIONS, 'Chunk buckets must contain every location exactly once with zero duplicates');
  for (let id = 0; id < TOTAL_LOCATIONS; id++) {
    assert.equal(seen[id], 1, `Location ${id} appeared ${seen[id]} times in chunk buckets`);
  }

  // Final counts must match final locClass TypedArray exactly
  let hab = 0, cor = 0, imp = 0, wat = 0;
  for (let i = 0; i < TOTAL_LOCATIONS; i++) {
    const cls = manifest.locClass[i];
    if (cls === LOCATION_CLASS.HABITABLE) hab++;
    else if (cls === LOCATION_CLASS.CORRIDOR) cor++;
    else if (cls === LOCATION_CLASS.IMPASSABLE) imp++;
    else wat++;
    assert.ok(manifest.locTerrain[i] < TERRAIN_TYPES.length, `Location ${i} terrain index out of bounds`);
  }
  assert.equal(manifest.counts.habitable, hab);
  assert.equal(manifest.counts.corridors, cor);
  assert.equal(manifest.counts.impassable, imp);
  assert.equal(manifest.counts.water, wat);
  assert.equal(hab + cor + imp + wat, TOTAL_LOCATIONS);

  // Canonical settlements (0..119) & generated locations (120..1079) must have reconciled habitable class & elevation
  for (let id = 0; id < 1080; id++) {
    assert.equal(manifest.locClass[id], LOCATION_CLASS.HABITABLE);
    assert.ok(manifest.locElevationM[id] > 0, `Navigable site ${id} must have positive reconciled elevation`);
  }
});

test('Audit 5: Service worker sw.js performs transactional precache, preserves old cache on failure, and awaits background SWR writes', async () => {
  const swSource = fs.readFileSync('sw.js', 'utf8');

  function runSwSandbox({ failUrl = null, preExistingCaches = {} } = {}) {
    const cacheStorage = new Map();
    for (const [k, entries] of Object.entries(preExistingCaches)) {
      cacheStorage.set(k, new Map(Object.entries(entries)));
    }
    const listeners = {};
    let skipWaitingCalls = 0;
    let claimCalls = 0;

    const cachesMock = {
      async open(name) {
        if (!cacheStorage.has(name)) cacheStorage.set(name, new Map());
        const map = cacheStorage.get(name);
        return {
          async put(req, res) {
            const key = typeof req === 'string' ? req : req.url;
            map.set(key, res);
          },
          async match(req) {
            const key = typeof req === 'string' ? req : req.url;
            return map.get(key);
          }
        };
      },
      async keys() { return Array.from(cacheStorage.keys()); },
      async delete(name) { return cacheStorage.delete(name); },
      async match(req) {
        const key = typeof req === 'string' ? req : req.url;
        for (const map of cacheStorage.values()) {
          if (map.has(key)) return map.get(key);
        }
        return undefined;
      }
    };

    const fetchMock = async (req) => {
      const url = typeof req === 'string' ? req : req.url;
      if (failUrl && url.includes(failUrl)) {
        return new Response('Missing', { status: 404, statusText: 'Not Found' });
      }
      if (url.includes('offline-fail')) {
        throw new TypeError('Failed to fetch');
      }
      return new Response(`body:${url}`, { status: 200 });
    };

    const selfMock = {
      location: { origin: 'http://localhost:3000' },
      addEventListener(type, fn) { listeners[type] = fn; },
      skipWaiting() { skipWaitingCalls++; return Promise.resolve(); },
      clients: { claim() { claimCalls++; return Promise.resolve(); } }
    };

    vm.runInNewContext(swSource, {
      self: selfMock,
      caches: cachesMock,
      fetch: fetchMock,
      Response,
      URL
    });

    return {
      listeners,
      cacheStorage,
      getSkipWaitingCalls: () => skipWaitingCalls,
      getClaimCalls: () => claimCalls
    };
  }

  // 1. Failed precache must reject install, delete staging cache, NOT call skipWaiting, and keep prior working cache
  const failEnv = runSwSandbox({
    failUrl: 'war-horn.mp3',
    preExistingCaches: { 'bw-artisan-v6.1.0': { 'http://localhost:3000/game.html': new Response('old', { status: 200 }) } }
  });
  let installPromise = null;
  failEnv.listeners.install({ waitUntil(p) { installPromise = p; } });
  await assert.rejects(installPromise, /Precache failed/);
  assert.equal(failEnv.getSkipWaitingCalls(), 0, 'skipWaiting must NEVER be called when precache fails');
  assert.equal(failEnv.cacheStorage.has('bw-artisan-v6.1.0'), true, 'Previous working cache must survive failed update');
  assert.equal(failEnv.cacheStorage.size, 1, 'Incomplete staging cache must be cleaned up on failure');

  // 2. Successful precache activates cleanly, prunes old caches, and handles SWR waitUntil + offline 503
  const okEnv = runSwSandbox({
    preExistingCaches: { 'bw-artisan-v6.0.0': { 'http://localhost:3000/old.png': new Response('stale', { status: 200 }) } }
  });
  let okInstall = null;
  okEnv.listeners.install({ waitUntil(p) { okInstall = p; } });
  await okInstall;
  assert.equal(okEnv.getSkipWaitingCalls(), 1);

  let okActivate = null;
  okEnv.listeners.activate({ waitUntil(p) { okActivate = p; } });
  await okActivate;
  assert.equal(okEnv.getClaimCalls(), 1);
  assert.equal(okEnv.cacheStorage.has('bw-artisan-v6.0.0'), false, 'Activate must prune obsolete caches');

  // API request is network-only (respondWith not called)
  let apiIntercepted = false;
  okEnv.listeners.fetch({
    request: { method: 'GET', url: 'http://localhost:3000/api/health' },
    respondWith() { apiIntercepted = true; }
  });
  assert.equal(apiIntercepted, false, '/api/* must remain strictly network-only');

  // Offline uncached asset returns explicit 503 response
  let offlineRespPromise = null;
  okEnv.listeners.fetch({
    request: { method: 'GET', url: 'http://localhost:3000/assets/offline-fail.png' },
    respondWith(p) { offlineRespPromise = p; },
    waitUntil() {}
  });
  const offlineResp = await offlineRespPromise;
  assert.equal(offlineResp.status, 503, 'Uncached offline failure must return explicit 503 response');

  // SWR registers background revalidation via event.waitUntil
  const cachedKey = 'http://localhost:3000/assets/art/test.webp';
  const activeCache = Array.from(okEnv.cacheStorage.values())[0];
  activeCache.set(cachedKey, new Response('cached-v1', { status: 200 }));
  const waitUntilPromises = [];
  let swrRespPromise = null;
  okEnv.listeners.fetch({
    request: { method: 'GET', url: cachedKey },
    respondWith(p) { swrRespPromise = p; },
    waitUntil(p) { waitUntilPromises.push(p); }
  });
  const swrResp = await swrRespPromise;
  assert.equal(await swrResp.text(), 'cached-v1');
  assert.equal(waitUntilPromises.length, 1, 'SWR background revalidation must register with event.waitUntil');
  await Promise.all(waitUntilPromises);
  assert.equal(await activeCache.get(cachedKey).text(), `body:${cachedKey}`);
});

test('Persistence: snapshot export is canonical across nested object insertion order without mutating live state', () => {
  const first = new GameSimulation({ seed: 919191 });
  const second = new GameSimulation({ seed: 919191 });

  first.state.meta.serializationOrderProbe = {
    zeta: 2,
    alpha: 1,
    nested: { omega: 4, bravo: 3 }
  };
  second.state.meta.serializationOrderProbe = {
    alpha: 1,
    zeta: 2,
    nested: { bravo: 3, omega: 4 }
  };
  first.state.meta.serializationArrayProbe = [
    { id: 'first', zeta: 2, alpha: 1 },
    { id: 'second', omega: 4, bravo: 3 }
  ];
  second.state.meta.serializationArrayProbe = [
    { alpha: 1, id: 'first', zeta: 2 },
    { bravo: 3, omega: 4, id: 'second' }
  ];

  const firstLiveStateBefore = JSON.stringify(first.state);
  const secondLiveStateBefore = JSON.stringify(second.state);
  const firstSnapshot = first.exportSnapshot();
  const secondSnapshot = second.exportSnapshot();

  assert.equal(firstSnapshot, secondSnapshot,
    'Equivalent nested state must produce byte-identical snapshots regardless of key insertion order.');
  assert.equal(JSON.stringify(first.state), firstLiveStateBefore,
    'Canonical serialization must not reorder or mutate the live state.');
  assert.equal(JSON.stringify(second.state), secondLiveStateBefore,
    'Canonical serialization must not mutate the second live state.');

  const parsed = JSON.parse(firstSnapshot);
  assert.deepEqual(parsed.meta.serializationOrderProbe, {
    alpha: 1,
    nested: { bravo: 3, omega: 4 },
    zeta: 2
  });
  assert.deepEqual(parsed.meta.serializationArrayProbe.map(item => item.id), ['first', 'second'],
    'Canonicalization must preserve authored array order.');
  assert.deepEqual(parsed, first.state);
});

test('Audit 10: GameSimulation preserves seed 0, diverges on different seeds, and restores RNG stream across reload', () => {
  const simZeroA = new GameSimulation({ seed: 0 });
  const simZeroB = new GameSimulation({ seed: 0 });
  const simOther = new GameSimulation({ seed: 424242 });

  assert.equal(simZeroA.seed, 0, 'seed: 0 must not fall back to default 8420914');
  assert.equal(simZeroA.state.meta.seed, 0);
  assert.equal(simOther.seed, 424242);

  simZeroA.stepDay(10);
  simZeroB.stepDay(10);
  simOther.stepDay(10);

  assert.equal(simZeroA.state.meta.lastDailyChecksum, simZeroB.state.meta.lastDailyChecksum, 'Identical seed 0 runs must match');
  assert.notEqual(simZeroA.state.meta.lastDailyChecksum, simOther.state.meta.lastDailyChecksum, 'Different seeds must produce distinct outcomes');

  // Reload seed 0 snapshot into a differently-seeded simulation instance
  const snap = simZeroA.exportSnapshot();
  const restored = new GameSimulation({ seed: 999999 });
  assert.ok(restored.loadFromSnapshot(snap));
  assert.equal(restored.seed, 0);
  assert.equal(restored.state.meta.seed, 0);
  assert.equal(restored.state.meta.rngCalls, simZeroA.state.meta.rngCalls);

  simZeroA.stepDay(5);
  restored.stepDay(5);
  assert.equal(restored.state.meta.lastDailyChecksum, simZeroA.state.meta.lastDailyChecksum);
});

test('Audit 14 & 15: Landing page og:description matches 1,010 Story Cards and preflight scanner catches generic sk- / sk_ tokens', () => {
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  const ogMatch = indexHtml.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
  assert.ok(ogMatch, 'index.html must contain og:description meta tag');
  assert.ok(/1,010\s+Story\s+Cards/i.test(ogMatch[1]), `og:description must reflect 1,010 Story Cards (got: ${ogMatch[1]})`);

  const preflightSrc = fs.readFileSync('scripts/release-preflight.mjs', 'utf8');
  assert.ok(preflightSrc.includes('sk-[A-Za-z0-9_-]{16,}'), 'release-preflight.mjs must scan generic sk- tokens');
  assert.ok(preflightSrc.includes('sk_[A-Za-z0-9_-]{16,}'), 'release-preflight.mjs must scan generic sk_ tokens');
});
