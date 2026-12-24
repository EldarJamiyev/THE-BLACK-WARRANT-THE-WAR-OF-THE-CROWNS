/**
 * Phase 5.0 Offline-First Tiered Service Worker (sw.js)
 *
 * Caching Policy:
 *   - Network-Only (NEVER cached): /api/* (cognitive AI, TTS, loopback sim bridge)
 *   - Precache (Install): game.html, game/game.css, manifest.webmanifest, Tier 0 boot SFX (48.3 KB)
 *   - Network-First: game.html, game/*.js, game/*.css (fresh code online, seamless offline fallback)
 *   - Stale-While-Revalidate: static portraits, WebP thumbs, Blender seats, battlefields, banners, audio
 */

const CACHE_VERSION = 'bw-artisan-v6.25.0';
const PRECACHE_CONCURRENCY = 6;
const PRECACHE_URLS = [
  './game.html',
  './showcase.html',
  './fandom-lore.css',
  './fandom-lore.js',
  './fandom-lore-data.js',
  './assets/fonts/typography.css',
  './game/sovereign-tokens.css',
  './game/sovereign-redesign.css',
  './game/game.css',
  './game/artisan-theme.css',
  './game/showcase.css',
  './game/main.js',
  './game/canon-data.js',
  './game/world-scale-manifest.js',
  './game/world-geography-contract.js',
  './game/domain-boundary-geometry.js',
  './game/special-territory-geometry.js',
  './game/province-graph.js',
  './game/story-card-bridge.js',
  './game/living-realm.js',
  './game/territorial-engine.js',
  './game/engine-core.js',
  './game/map-renderer.js',
  './game/terrain-baker.js',
  './game/l5-settlement-renderer.js',
  './game/tactical-battle.js',
  './game/roleplay-engine.js',
  './game/chronicle-book.js',
  './game/ui-hud.js',
  './game/ui/tooltip-engine.js',
  './game/ui/title-heraldry-codex.js',
  './game/ui/dossier-manuscript-reader.js',
  './game/gemini-bridge.js',
  './game/storage.js',
  './game/audio.js',
  './game/voice-narrator.js',
  './game/telemetry.js',
  './game/automation-bridge.js',
  './game/onboarding.js',
  './game/i18n.js',
  './game/blackthorne-showcase.js',
  './game/blackfrost-system.js',
  './game/ui/blackfrost-drawer.js',
  './game/sim-protocol.js',
  './game/scene3d/frontier-landmark-diorama-3d.js',
  './assets/showcase/great-hall-cockpit-frame.png',
  './assets/showcase/widows-notch-ruin.webp',
  './assets/sprites/props/frontier/black-pine-bough.webp',
  './assets/sprites/props/frontier/basalt-boundary-pillar.webp',
  './assets/sprites/props/frontier/frontier-cairn-cluster.webp',
  './assets/sprites/props/frontier/watch-brazier-heather.webp',
  './manifest.webmanifest',
  './public/assets/aistudio/main-menu_key_art_5909f077.jpeg',
  './assets/art/characters/VANE GARAMOV — Senior Patriarch of House Garamov, Grandfather of Eldar Garamov..jpg',
  './assets/art/characters/KORVIN VARGA — “THE FROST-LEDGER”.jpg',
  './assets/art/characters/DEREN KAUST — “THE MUSTER STEWARD”.jpg',
  './assets/art/extended/mathias-wrenford-steady-hand.webp',
  './assets/art/extended/isolde-fenwick-quiet-healer.webp',
  './assets/art/extended/tristan-valehart-keeper-of-the-stables.webp',
  './assets/art/extended/eveline-rosenthal-silver-envoy.webp',
  './assets/art/extended/malcolm-greymark-house-marshal.webp',
  './assets/art/extended/hugh-fenmere-warden-of-lands.svg',
  './assets/art/extended/alistair-penrose-keeper-of-seal.svg',
  './assets/art/extended/roland-ashcombe-shield-at-door.svg',
  './assets/art/extended/benedict-crownhall-keeper-of-purse.svg',
  './assets/art/extended/corvin-steelwright-steel-keeper.webp',
  './assets/art/extended/garrick-morn-black-gavel.svg',
  './assets/art/extended/oswin-fletcher-ravens-reach.svg',
  './assets/art/extended/edric-stoneward-stonebreaker.svg',
  './assets/art/extended/roderic-vale-black-spur.svg',
  './assets/art/extended/gareth-blackthorn-iron-hand.svg',
  './assets/art/extended/halric-voss-reluctant-veteran.svg',
  './assets/art/extended/brynn-calder-standard-bearer.svg',
  './assets/art/extended/torren-reed-master-of-scouts.svg',
  './assets/art/extended/evelyne-marcell-velvet-rose.svg',
  './assets/art/extended/beatrice-fenwick-household-courtesy.svg',
  './assets/art/extended/nella-reed-senior-attendant.svg',
  './assets/art/extended/ysoria-vale-literate-companion.svg',
  './assets/art/extended/edran-thalen.webp',
  './assets/art/extended/captain-torren.jpg',
  './assets/art/extended/steward-ashen.jpg',
  './assets/art/extended/steward-steppe.jpg',
  './assets/art/chronicle/the-fallen-king.jpg',
  './assets/art/chronicle/the-seven-electors.jpg',
  './assets/art/chronicle/the-veiled-court.jpg',
  './assets/art/chronicle/the-war-of-crowns.jpg',
  './assets/sprites/seats/landmarks/greybridge-arch.webp',
  './assets/sprites/seats/landmarks/ironvein-redoubt.webp',
  './assets/sprites/seats/landmarks/goldmere-granary.webp',
  './assets/sprites/seats/landmarks/widows-notch-sealfort.webp',
  './assets/sprites/seats/landmarks/grimwater-mill.webp',
  './assets/sprites/seats/landmarks/rimewatch-fort.webp',
  './assets/sprites/seats/landmarks/blackfen-towers.webp',
  './assets/sprites/seats/landmarks/ashen-stair-fort.webp',
  './assets/art/tactical/steppe-open-plains.jpg',
  './assets/art/tactical/thornwald-deep-forest.jpg',
  './assets/art/tactical/skeld-coastal-harbour.jpg',
  './assets/battlefields/hollow-crown-crag.webp',
  './assets/plates/peace-conference-table.jpg',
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
  const queue = [...urls];
  let aborted = false;
  try {
    const worker = async () => {
      while (!aborted && queue.length > 0) {
        const assetUrl = queue.shift();
        const response = await fetch(assetUrl, { cache: 'reload' });
        if (!response || !response.ok) {
          aborted = true;
          throw new Error(`Precache failed for ${assetUrl} (HTTP ${response ? response.status : 'NETWORK_ERROR'})`);
        }
        await cache.put(assetUrl, response.clone());
      }
    };
    const workerCount = Math.min(PRECACHE_CONCURRENCY, Math.max(1, urls.length));
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  } catch (err) {
    aborted = true;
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
