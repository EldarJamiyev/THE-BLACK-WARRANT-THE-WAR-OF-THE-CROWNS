/**
 * Phase 5.0 Offline-First Tiered Service Worker (sw.js)
 *
 * Caching Policy:
 *   - Network-Only (NEVER cached): /api/* (cognitive AI, TTS, loopback sim bridge)
 *   - Precache (Install): game.html, game/game.css, manifest.webmanifest, Tier 0 boot SFX (48.3 KB)
 *   - Network-First: game.html, game/*.js, game/*.css (fresh code online, seamless offline fallback)
 *   - Stale-While-Revalidate: static portraits, WebP thumbs, Blender seats, battlefields, banners, audio
 */

const CACHE_VERSION = 'bw-artisan-v6.10.0';
const PRECACHE_URLS = [
  './game.html',
  './assets/fonts/typography.css',
  './assets/fonts/cinzel/cinzel-normal-600-700.woff2',
  './assets/fonts/source-serif-4/source-serif-4-normal-400-700.woff2',
  './assets/fonts/source-serif-4/source-serif-4-italic-400-600.woff2',
  './assets/fonts/source-sans-3/source-sans-3-normal-400-700.woff2',
  './assets/fonts/jetbrains-mono/jetbrains-mono-normal-400-700.woff2',
  './game/game.css',
  './game/artisan-theme.css',
  './manifest.webmanifest',
  './assets/art/main-menu-stage.webp',
  './assets/audio/manifest.json',
  './assets/sprites/units/black_banner.png',
  './assets/sprites/units/domain_wardens.png',
  './assets/sprites/units/steppe_horse_archers.png',
  './assets/sprites/units/avarran_lancers.png',
  './assets/sprites/units/ordel_pikemen.png',
  './assets/sprites/units/thornwald_vanguard.png',
  './assets/audio/sfx/wax-seal.mp3',
  './assets/audio/sfx/parchment-unfold.mp3',
  './assets/audio/sfx/war-horn.mp3',
  './assets/audio/sfx/marching-hooves.mp3',
  './assets/audio/sfx/crossbow-volley.mp3',
  './assets/audio/sfx/shieldwall-clash.mp3'
];

function createOfflineUnavailableResponse() {
  return new Response('Offline asset unavailable.', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

async function precacheTransactional(cacheName, urls) {
  const cache = await caches.open(cacheName);
  try {
    for (const assetUrl of urls) {
      const response = await fetch(assetUrl, { cache: 'reload' });
      if (!response || !response.ok) {
        throw new Error(`Precache failed for ${assetUrl} (HTTP ${response ? response.status : 'NETWORK_ERROR'})`);
      }
      await cache.put(assetUrl, response.clone());
    }
  } catch (err) {
    try {
      await caches.delete(cacheName);
    } catch {}
    throw err;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheTransactional(CACHE_VERSION, PRECACHE_URLS)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // STRICT NETWORK-ONLY: Never cache /api/* responses or credentials
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Network-First for HTML & ES6 application code
  const isCodeOrHtml = url.pathname.endsWith('.html') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css');
  if (isCodeOrHtml) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            const writePromise = caches.open(CACHE_VERSION)
              .then((c) => c.put(req, copy))
              .catch(() => {});
            if (typeof event.waitUntil === 'function') {
              event.waitUntil(writePromise);
            }
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || createOfflineUnavailableResponse()))
    );
    return;
  }

  // Stale-While-Revalidate for Pure-2D art, WebP thumbs, seats, battlefields & audio
  event.respondWith(
    caches.match(req).then((cached) => {
      const revalidatePromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            return caches.open(CACHE_VERSION)
              .then((c) => c.put(req, copy))
              .catch(() => {})
              .then(() => res);
          }
          return res;
        });

      if (cached) {
        if (typeof event.waitUntil === 'function') {
          event.waitUntil(revalidatePromise.catch(() => {}));
        } else {
          revalidatePromise.catch(() => {});
        }
        return cached;
      }

      return revalidatePromise.catch(() => createOfflineUnavailableResponse());
    })
  );
});
