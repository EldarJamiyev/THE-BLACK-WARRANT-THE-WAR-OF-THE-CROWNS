/**
 * Stage B (v4.0): Pure-2D 4K Blender Relief Compositor, Architectural Miniature Preloader,
 * CK3 Inner-Edge Political Overlay Baker & 24-Bit RGB Color-ID Hit-Test Buffer (game/terrain-baker.js)
 *
 * Strictly Zero-3D: Uses only CanvasRenderingContext2D / OffscreenCanvas.
 *   - Preloads 8 offline-baked 4K Blender Cycles PBR terrain plates (4x2 of 1024x1024)
 *     + 8 clay AO/shadow plates + 12 isometric 256x256 Blender architectural miniature PNGs
 *   - Composites CK3/Total-War inner-edge political borders, sepia coastlines & Illuminated Parchment Atlas lens
 *   - Maintains 24-bit RGB Color-ID buffer for < 0.001 ms O(1) hover/click lookup across 24,000 baronies
 *   - Keeps analytical NW-315° hillshader intact for fast terrain queries & canon tests
 */

import { CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import {
  selectTerritorialStatus,
  getDynamicSupplyDepotsForPolity,
  arePolitiesAtWar,
  hasActiveTruce,
  isRebelOccupation
} from './territorial-engine.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CHUNK_SIZE,
  CHUNKS_X,
  CHUNKS_Y,
  LOCATION_CLASS,
  sampleWorldElevation,
  sampleWorldMoisture,
  encodeLocationIdToRGB,
  decodeRGBToLocationId,
  resolvePolityIndexAt,
  getPolityIndexById,
  WORLD_GEOGRAPHY_MODEL_VERSION
} from './world-scale-manifest.js';

export const RELIEF_PLATE_GRID = Object.freeze({ cols: 4, rows: 2 });
export const HD_RELIEF_PLATE_GRID = Object.freeze({ cols: 8, rows: 4 });

export const MICRO_TEXTURE_PATHS = Object.freeze({
  rock:     './assets/textures/micro/alpine-rock.webp',
  meadow:   './assets/textures/micro/meadow-grass.webp',
  forest:   './assets/textures/micro/forest-floor.webp',
  marsh:    './assets/textures/micro/marsh-mud.webp',
  steppe:   './assets/textures/micro/steppe-sand.webp',
  snow:     './assets/textures/micro/alpine-snow.webp',
  cobble:   './assets/textures/micro/imperial-cobble.webp'
});

export const PROP_SPRITE_PATHS = Object.freeze({
  'pine-dense':     './assets/sprites/props/pine-dense.png',
  'pine-snow':      './assets/sprites/props/pine-snow.png',
  'oak-forest':     './assets/sprites/props/oak-forest.png',
  'alpine-crag':    './assets/sprites/props/alpine-crag.png',
  'marsh-reeds':    './assets/sprites/props/marsh-reeds.png',
  'farmland-plots': './assets/sprites/props/farmland-plots.png',
  'hamlet-village': './assets/sprites/props/hamlet-village.png',
  'mine-camp':      './assets/sprites/props/mine-camp.png',
  'trade-wagon':    './assets/sprites/props/trade-wagon.png',
  'merchant-ship':  './assets/sprites/props/merchant-ship.png',
  'river-barge':    './assets/sprites/props/river-barge.png'
});

export const FRONTIER_PROP_SPRITE_PATHS = Object.freeze({
  'frontier-pine':    './assets/sprites/props/frontier/black-pine-bough.webp',
  'frontier-pillar':  './assets/sprites/props/frontier/basalt-boundary-pillar.webp',
  'frontier-cairn':   './assets/sprites/props/frontier/frontier-cairn-cluster.webp',
  'frontier-brazier': './assets/sprites/props/frontier/watch-brazier-heather.webp',
  'widows-notch-ruin':'./assets/showcase/widows-notch-ruin.webp'
});

export const BAKED_TEXTURE_PATHS = Object.freeze({
  parchment: './assets/textures/parchment-grain.webp',
  ocean: './assets/textures/ocean-bathymetry.webp',
  snow: './assets/textures/alpine-snow.webp',
  marsh: './assets/textures/blackfen-marsh.webp',
  canopy: './assets/textures/thornwald-canopy.webp',
  masonry: './assets/textures/basalt-masonry.webp'
});

export const BAKED_SPRITE_PATHS = Object.freeze({
  mountainPeak: './assets/sprites/mountain-peak.svg',
  mountainRidge: './assets/sprites/mountain-ridge.svg',
  pineCluster: './assets/sprites/pine-cluster.svg',
  citadelKeep: './assets/sprites/citadel-keep.svg',
  watchtower: './assets/sprites/watchtower.svg',
  stoneBridge: './assets/sprites/stone-bridge.svg',
  mineWheel: './assets/sprites/mine-wheel.svg',
  granaryMill: './assets/sprites/granary-mill.svg',
  harborAnchor: './assets/sprites/harbor-anchor.svg',
  ancientRuin: './assets/sprites/ancient-ruin.svg',
  boundaryPillar: './assets/sprites/boundary-pillar.svg',
  compassRose: './assets/sprites/compass-rose.svg'
});

export const ARCH_SPRITE_PATHS = Object.freeze({
  'blackthorne-keep': './assets/sprites/architectural/blackthorne-keep.png',
  'imperial-capital': './assets/sprites/architectural/imperial-capital.png',
  'ancient-ruin': './assets/sprites/architectural/ancient-ruin.png',
  'fortress-crossing': './assets/sprites/architectural/fortress-crossing.png',
  'walled-city': './assets/sprites/architectural/walled-city.png',
  'stone-bridge': './assets/sprites/architectural/stone-bridge.png',
  'harbor-port': './assets/sprites/architectural/harbor-port.png',
  'steppe-ordu': './assets/sprites/architectural/steppe-ordu.png',
  'watchtower': './assets/sprites/architectural/watchtower.png',
  'boundary-pillar': './assets/sprites/architectural/boundary-pillar.png',
  'army-banner': './assets/sprites/architectural/army-banner.png',
  'courier-rider': './assets/sprites/architectural/courier-rider.png',
  'river-port': './assets/sprites/architectural/river-port.png',
  'coastal-fortress': './assets/sprites/architectural/coastal-fortress.png',
  'alpine-pass-fort': './assets/sprites/architectural/alpine-pass-fort.png',
  'walled-citadel-sprawl': './assets/sprites/architectural/walled-citadel-sprawl.png',
  'estate-village': './assets/sprites/architectural/estate-village.png'
});

export const NAMED_SEAT_SPRITE_PATHS = Object.freeze({
  blackthorne_keep: './assets/sprites/seats/blackthorne-keep.webp',
  frostgate: './assets/sprites/seats/frostgate-citadel.webp',
  valedorn_city: './assets/sprites/seats/valedorn-city.webp',
  rimegard: './assets/sprites/seats/rimegard.webp',
  aurevannis: './assets/sprites/seats/aurevannis.webp',
  ordu_tengir: './assets/sprites/seats/ordu-tengir.webp',
  falcrest: './assets/sprites/seats/falcrest.webp',
  tiravel: './assets/sprites/seats/tiravel.webp',
  krakens_reach: './assets/sprites/seats/krakens-reach.webp',
  thornhall: './assets/sprites/seats/thornhall.webp',
  silvercross: './assets/sprites/seats/silvercross.webp',
  lumenhold: './assets/sprites/seats/lumenhold.webp',
  hollow_crown_citadel: './assets/sprites/seats/hollow-crown-citadel.webp'
});

export const LANDMARK_SEAT_SPRITE_PATHS = Object.freeze({
  greybridge: './assets/sprites/seats/landmarks/greybridge-arch.webp',
  ironvein: './assets/sprites/seats/landmarks/ironvein-redoubt.webp',
  goldmere: './assets/sprites/seats/landmarks/goldmere-granary.webp',
  widows_notch: './assets/sprites/seats/landmarks/widows-notch-sealfort.webp',
  grimwater: './assets/sprites/seats/landmarks/grimwater-mill.webp',
  rimewatch_fort: './assets/sprites/seats/landmarks/rimewatch-fort.webp',
  blackfen: './assets/sprites/seats/landmarks/blackfen-towers.webp',
  ashen_stair: './assets/sprites/seats/landmarks/ashen-stair-fort.webp'
});

export const NAMED_SEAT_WINTER_SPRITE_PATHS = Object.freeze({
  blackthorne_keep: './assets/sprites/seats/blackthorne-keep-winter.webp',
  frostgate: './assets/sprites/seats/frostgate-citadel-winter.webp',
  valedorn_city: './assets/sprites/seats/valedorn-city-winter.webp',
  rimegard: './assets/sprites/seats/rimegard-winter.webp',
  aurevannis: './assets/sprites/seats/aurevannis-winter.webp',
  ordu_tengir: './assets/sprites/seats/ordu-tengir-winter.webp',
  falcrest: './assets/sprites/seats/falcrest-winter.webp',
  tiravel: './assets/sprites/seats/tiravel-winter.webp',
  krakens_reach: './assets/sprites/seats/krakens-reach-winter.webp',
  thornhall: './assets/sprites/seats/thornhall-winter.webp',
  silvercross: './assets/sprites/seats/silvercross-winter.webp',
  lumenhold: './assets/sprites/seats/lumenhold-winter.webp',
  hollow_crown_citadel: './assets/sprites/seats/hollow-crown-citadel-winter.webp'
});

export const BATTLEFIELD_PLATE_PATHS = Object.freeze({
  frostgate_pass: './assets/battlefields/frostgate-pass.webp',
  blackfen_bridge: './assets/battlefields/blackfen-bridge.webp',
  valedorn_field: './assets/battlefields/valedorn-field.webp',
  walled_siege: './assets/battlefields/walled-siege.webp',
  greybridge_crossing: './assets/battlefields/greybridge-crossing.webp',
  widows_notch_defile: './assets/battlefields/widows-notch-defile.webp',
  frostwall_breach: './assets/battlefields/frostwall-breach.webp',
  hollow_crown_crag: './assets/battlefields/hollow-crown-crag.webp'
});

export const UNIT_SPRITE_PATHS = Object.freeze({
  black_banner: './assets/sprites/units/black_banner.png',
  domain_wardens: './assets/sprites/units/domain_wardens.png',
  steppe_horse_archers: './assets/sprites/units/steppe_horse_archers.png',
  avarran_lancers: './assets/sprites/units/avarran_lancers.png',
  ordel_pikemen: './assets/sprites/units/ordel_pikemen.png',
  thornwald_vanguard: './assets/sprites/units/thornwald_vanguard.png'
});

// Keyed by stable polity string ID (zero fragile positional assumptions)
const POLITY_RGB_BY_ID = Object.freeze({
  garamov_domain: [216, 176, 82],  // sovereign burnished gold
  garam:          [92, 134, 174],  // northern frost-steel blue
  valedorn:       [178, 62, 70],   // royal burgundy crimson
  ashen:          [188, 96, 52],   // volcanic ember ochre
  steppe:         [198, 152, 62],  // saffron steppe amber
  avarran:        [62, 148, 154],  // alpine glacier teal
  ordel:          [62, 148, 98],   // verdant river emerald
  skeld:          [46, 86, 148],   // deep maritime cobalt
  thornwald:      [52, 108, 56],   // deep sylvan moss
  veyrmark:       [132, 90, 176],  // alder plum-violet
  lumenhold:      [218, 162, 48],  // sacred lantern gold-amber
  marcher:        [106, 146, 68],  // olive march-green
  hollow_crown:   [150, 58, 102]   // obsidian crimson-plum
});

const ELECTOR_POLITY_IDS = new Set(['garamov_domain', 'valedorn', 'veyrmark', 'lumenhold', 'marcher']);
const TRADE_HUB_POLITY_IDS = new Set(['garamov_domain', 'valedorn', 'ordel', 'skeld']);

function getPolityRGBByIndex(pIdx) {
  const pol = POLITIES[pIdx];
  return (pol && POLITY_RGB_BY_ID[pol.id]) || [90, 86, 74];
}

const TERRAIN_RGB = [
  [86, 106, 118],  // 0 Tundra
  [134, 138, 146], // 1 Alpine Peak
  [122, 116, 98],  // 2 Highland Pass
  [104, 122, 86],  // 3 Fertile Plain
  [72, 92, 76],    // 4 Marsh Causeway
  [56, 84, 60],    // 5 Ancient Forest
  [74, 114, 108],  // 6 River Valley
  [138, 122, 84],  // 7 Open Steppe
  [22, 44, 56],    // 8 Coastal Sea
  [84, 72, 78]     // 9 Ruined Wastes
];

function create2DSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }
  return null;
}

/**
 * Compute analytical NW (315° azimuth, 42° altitude) 2D hillshade value in [0..1]
 * at world coordinate (wx, wy).
 */
export function computeAnalyticalHillshade(wx, wy, delta = 42) {
  const e0 = sampleWorldElevation(wx, wy);
  if (e0 < 0) {
    if (e0 > -0.06) return 0.85;
    if (e0 > -0.16) return 0.68;
    if (e0 > -0.32) return 0.52;
    return 0.38;
  }
  const ex = sampleWorldElevation(wx + delta, wy) - sampleWorldElevation(wx - delta, wy);
  const ey = sampleWorldElevation(wx, wy + delta) - sampleWorldElevation(wx, wy - delta);
  const slopeLit = (-ex * 0.7071 - ey * 0.7071) * 3.8;
  return Math.max(0.08, Math.min(1.0, 0.72 + slopeLit));
}

export class TerrainChunkBaker {
  constructor(worldManifest, options = {}) {
    this.world = worldManifest;
    this.maxCachedChunks = options.maxCachedChunks || 64;
    this.chunkRenderSize = options.chunkRenderSize || 128;
    this.chunkCache = new Map();

    this.textures = {};
    this.microTextures = {};
    this.microPatterns = {};
    this.sprites = {};
    this.archSprites = {};
    this.namedSeatSprites = {};
    this.namedSeatWinterSprites = {};
    this.propSprites = {};
    this.frontierPropSprites = {};
    this.battlePlates = {};
    this.unitSprites = {};
    this.reliefPlates = { 'relief-color': [], 'relief-shade': [] };
    this.hdReliefCache = new Map();
    this.hdMaxCached = 16;
    this.borderChunkCache = new Map();
    this.realmBorderChunkCache = new Map();
    this._realmBorderRev = -1;
    this.microChunkCache = new Map();
    this.maxMicroChunks = 48;
    this.assetsLoaded = false;
    this.onHdTileLoad = null;

    // 1024 x 512 24-bit RGB Color-ID hit-test buffer + non-blocking idle warmup
    this.idMapW = 1024;
    this.idMapH = 512;
    this.idBuffer = new Uint32Array(this.idMapW * this.idMapH);
    this.polityMask = new Int8Array(this.idMapW * this.idMapH);
    this.elevMask = new Uint8Array(this.idMapW * this.idMapH); // 1 = land, 0 = sea
    this.colorMasksBaked = false;
    this.colorMasksNextRow = 0;

    // Global 1024 x 512 fallback overview + crisp 2048 x 1024 L3/L4 inner-edge political/lens overlay
    this.overviewW = 1024;
    this.overviewH = 512;
    this.overviewCanvas = create2DSurface(this.overviewW, this.overviewH);
    this.overviewKey = '';

    this.polityOverlayW = 2048;
    this.polityOverlayH = 1024;
    this.polityOverlayCanvas = create2DSurface(this.polityOverlayW, this.polityOverlayH);
    this.polityOverlayKey = '';

    // Dedicated lightweight 512 x 256 Fog-of-War compositor (decoupled from 2M-px political borders)
    this.fogMaskW = 512;
    this.fogMaskH = 256;
    this.fogMaskCanvas = create2DSurface(this.fogMaskW, this.fogMaskH);
    this.fogMaskKey = '';
    this.garamovVisionMaskCanvas = null;
    this.seasonalSurface = create2DSurface(512, 256);
    this.seasonalKey = '';

    this.preloadStaticAssets();
    if (typeof requestIdleCallback === 'function') {
      this._scheduleColorMaskWarmup();
    } else if (options.syncColorMasks) {
      this.ensureColorMasksBaked();
    }
  }

  preloadStaticAssets() {
    if (typeof Image === 'undefined') return;
    let pending = 0;
    const onDone = () => {
      pending--;
      if (pending <= 0) {
        this.assetsLoaded = true;
        this.invalidateChunks();
      }
    };

    for (const [key, url] of Object.entries(BAKED_TEXTURE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.textures[key] = img;
    }

    for (const [key, url] of Object.entries(MICRO_TEXTURE_PATHS)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.microPatterns = {};
        onDone();
      };
      img.onerror = onDone;
      img.src = url;
      this.microTextures[key] = img;
    }

    for (const [key, url] of Object.entries(PROP_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.propSprites[key] = img;
    }

    for (const [key, url] of Object.entries(FRONTIER_PROP_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.frontierPropSprites[key] = img;
    }

    for (const [key, url] of Object.entries(BAKED_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.sprites[key] = img;
    }

    for (const [key, url] of Object.entries(ARCH_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.archSprites[key] = img;
    }
    for (const [seatId, url] of Object.entries({ ...NAMED_SEAT_SPRITE_PATHS, ...LANDMARK_SEAT_SPRITE_PATHS })) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.namedSeatSprites[seatId] = img;
    }
    for (const [seatId, url] of Object.entries(NAMED_SEAT_WINTER_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.namedSeatWinterSprites[seatId] = img;
    }

    for (const [key, url] of Object.entries(BATTLEFIELD_PLATE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.battlePlates[key] = img;
    }

    for (const [key, url] of Object.entries(UNIT_SPRITE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.unitSprites[key] = img;
    }

    for (const pass of ['relief-color', 'relief-shade']) {
      this.reliefPlates[pass] = [];
      for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
        const rowArr = [];
        for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
          pending++;
          const img = new Image();
          img.onload = onDone;
          img.onerror = onDone;
          img.src = `./assets/map-plates/${pass}-r${r}-c${c}.webp`;
          rowArr.push(img);
        }
        this.reliefPlates[pass].push(rowArr);
      }
    }
  }

  getSprite(key) {
    const img = this.sprites[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getArchSprite(key) {
    const img = this.archSprites[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getNamedSeatSprite(seatId, isWinter = false) {
    if (isWinter) {
      const wImg = this.namedSeatWinterSprites?.[seatId];
      if (wImg && wImg.complete && wImg.naturalWidth > 0) return wImg;
    }
    const img = this.namedSeatSprites?.[seatId];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getUnitSprite(archetypeId) {
    const img = this.unitSprites?.[archetypeId];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getPropSprite(key) {
    const img = this.propSprites[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getMicroTexture(key) {
    const img = this.microTextures[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  getMicroPattern(ctx, key) {
    const img = this.getMicroTexture(key);
    if (!img || typeof ctx?.createPattern !== 'function') return null;
    if (!this.microPatterns[key]) {
      try {
        this.microPatterns[key] = ctx.createPattern(img, 'repeat');
      } catch {
        return null;
      }
    }
    return this.microPatterns[key] || null;
  }

  getBattlefieldPlate(key) {
    const img = this.battlePlates[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  hasReliefPlates(pass = 'relief-color') {
    const grid = this.reliefPlates[pass];
    if (!grid || !grid.length) return false;
    for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
      for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
        const img = grid[r]?.[c];
        if (!img || !img.complete || img.naturalWidth <= 0) return false;
      }
    }
    return true;
  }

  getOrRequestHdTile(r, c) {
    if (typeof Image === 'undefined') return null;
    const key = `${r}:${c}`;
    if (this.hdReliefCache.has(key)) {
      const rec = this.hdReliefCache.get(key);
      // Refresh LRU order
      this.hdReliefCache.delete(key);
      this.hdReliefCache.set(key, rec);
      return rec.loaded && !rec.failed && rec.img.naturalWidth > 0 ? rec.img : null;
    }
    if (this.hdReliefCache.size >= this.hdMaxCached) {
      const oldest = this.hdReliefCache.keys().next().value;
      this.hdReliefCache.delete(oldest);
    }
    const img = new Image();
    img.decoding = 'async';
    const rec = { img, loaded: false, failed: false };
    img.onload = () => {
      rec.loaded = true;
      if (typeof this.onHdTileLoad === 'function') this.onHdTileLoad();
    };
    img.onerror = () => {
      rec.failed = true;
    };
    img.src = `./assets/map-plates/hd/relief-color-r${r}-c${c}.webp`;
    this.hdReliefCache.set(key, rec);
    return null;
  }

  getCompositeReliefSurface(pass = 'relief-color') {
    if (!this.hasReliefPlates(pass)) return null;
    if (!this._compositeReliefCache) this._compositeReliefCache = new Map();
    const cached = this._compositeReliefCache.get(pass);
    if (cached) return cached;
    const w = 2048;
    const h = 1024;
    const surf = create2DSurface(w, h);
    if (!surf) return null;
    const sctx = surf.getContext('2d');
    const grid = this.reliefPlates[pass];
    const tileW = w / RELIEF_PLATE_GRID.cols;
    const tileH = h / RELIEF_PLATE_GRID.rows;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'medium';
    for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
      for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
        sctx.drawImage(grid[r][c], c * tileW, r * tileH, tileW + 0.5, tileH + 0.5);
      }
    }
    this._compositeReliefCache.set(pass, surf);
    return surf;
  }

  /**
   * Draw visible 4K (4096x2048) Blender relief WebP plates directly in world space,
   * using a single pre-composited 2048x1024 L1 continental surface when zoomed out,
   * and lazily streamed 8K (8192x4096, 8x4) HD tiles when zoomed in (`scale >= 0.42`).
   */
  drawReliefPlates(ctx, pass = 'relief-color', minWX = 0, minWY = 0, maxWX = WORLD_WIDTH, maxWY = WORLD_HEIGHT, scale = 0.2) {
    if (!this.hasReliefPlates(pass)) return false;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';

    // Fast path for continental L1 overview: single pre-composited 2048x1024 blit
    if (scale <= 0.30) {
      const comp = this.getCompositeReliefSurface(pass);
      if (comp) {
        ctx.drawImage(comp, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        ctx.restore();
        return true;
      }
    }

    const grid = this.reliefPlates[pass];
    const tileW = WORLD_WIDTH / RELIEF_PLATE_GRID.cols;
    const tileH = WORLD_HEIGHT / RELIEF_PLATE_GRID.rows;

    // When zoomed in (`scale >= 0.42`) on relief-color, avoid double-drawing 4K tiles completely covered by loaded 8K HD tiles
    if (pass === 'relief-color' && scale >= 0.42) {
      const hdW = WORLD_WIDTH / HD_RELIEF_PLATE_GRID.cols;
      const hdH = WORLD_HEIGHT / HD_RELIEF_PLATE_GRID.rows;
      const hdPerCol = HD_RELIEF_PLATE_GRID.cols / RELIEF_PLATE_GRID.cols;
      const hdPerRow = HD_RELIEF_PLATE_GRID.rows / RELIEF_PLATE_GRID.rows;
      const loadedHd = [];
      let allVisibleHdReady = true;

      for (let r = 0; r < HD_RELIEF_PLATE_GRID.rows; r++) {
        const y0 = r * hdH;
        if (y0 + hdH < minWY || y0 > maxWY) continue;
        for (let c = 0; c < HD_RELIEF_PLATE_GRID.cols; c++) {
          const x0 = c * hdW;
          if (x0 + hdW < minWX || x0 > maxWX) continue;
          const hdImg = this.getOrRequestHdTile(r, c);
          if (hdImg) {
            loadedHd.push({ img: hdImg, x0, y0 });
          } else {
            allVisibleHdReady = false;
          }
        }
      }

      if (!allVisibleHdReady) {
        for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
          const y0 = r * tileH;
          if (y0 + tileH < minWY || y0 > maxWY) continue;
          for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
            const x0 = c * tileW;
            if (x0 + tileW < minWX || x0 > maxWX) continue;
            ctx.drawImage(grid[r][c], x0 - 1, y0 - 1, tileW + 2, tileH + 2);
          }
        }
      }

      for (let i = 0; i < loadedHd.length; i++) {
        const h = loadedHd[i];
        ctx.drawImage(h.img, h.x0 - 1, h.y0 - 1, hdW + 2, hdH + 2);
      }
      ctx.restore();
      return true;
    }

    for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
      const y0 = r * tileH;
      if (y0 + tileH < minWY || y0 > maxWY) continue;
      for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
        const x0 = c * tileW;
        if (x0 + tileW < minWX || x0 > maxWX) continue;
        const img = grid[r][c];
        ctx.drawImage(img, x0 - 1, y0 - 1, tileW + 2, tileH + 2);
      }
    }

    ctx.restore();
    return true;
  }

  invalidateChunks() {
    this.chunkCache.clear();
    this.borderChunkCache.clear();
    if (this.realmBorderChunkCache) this.realmBorderChunkCache.clear();
    if (this.microChunkCache) this.microChunkCache.clear();
    if (this._compositeReliefCache) this._compositeReliefCache.clear();
    this.overviewKey = '';
    this.polityOverlayKey = '';
    this.fogMaskKey = '';
  }

  _bakeColorIdRows(startRow, endRow) {
    const cols = 200;
    const rows = 120;
    const { locX, locY, totalLocations } = this.world;
    for (let py = startRow; py < endRow; py++) {
      const wy = ((py + 0.5) / this.idMapH) * WORLD_HEIGHT;
      const gy = Math.min(rows - 1, Math.max(0, Math.floor((wy / WORLD_HEIGHT) * rows)));
      const rowOff = py * this.idMapW;

      for (let px = 0; px < this.idMapW; px++) {
        const wx = ((px + 0.5) / this.idMapW) * WORLD_WIDTH;
        const gx = Math.min(cols - 1, Math.max(0, Math.floor((wx / WORLD_WIDTH) * cols)));

        let bestId = gy * cols + gx;
        let bestDistSq = Infinity;

        for (let dy = -1; dy <= 1; dy++) {
          const ngy = gy + dy;
          if (ngy < 0 || ngy >= rows) continue;
          const baseRow = ngy * cols;
          for (let dx = -1; dx <= 1; dx++) {
            const ngx = gx + dx;
            if (ngx < 0 || ngx >= cols) continue;
            const candId = baseRow + ngx;
            if (candId >= totalLocations) continue;
            const ddx = locX[candId] - wx;
            const ddy = locY[candId] - wy;
            const dSq = ddx * ddx + ddy * ddy;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestId = candId;
            }
          }
        }

        const idx = rowOff + px;
        this.idBuffer[idx] = encodeLocationIdToRGB(bestId).int24;
        this.polityMask[idx] = this.world.locPolity[bestId];
        this.elevMask[idx] = sampleWorldElevation(wx, wy) >= 0 ? 1 : 0;
      }
    }
  }

  _finalizeColorIdAnchors() {
    const { locX, locY, settlementByLocId } = this.world;
    const sx = this.idMapW / WORLD_WIDTH;
    const sy = this.idMapH / WORLD_HEIGHT;
    for (const [anchorLocId] of settlementByLocId.entries()) {
      const rgb24 = encodeLocationIdToRGB(anchorLocId).int24;
      const cx = Math.floor(locX[anchorLocId] * sx);
      const cy = Math.floor(locY[anchorLocId] * sy);
      for (let dy = -2; dy <= 2; dy++) {
        const py = cy + dy;
        if (py < 0 || py >= this.idMapH) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const px = cx + dx;
          if (px < 0 || px >= this.idMapW) continue;
          this.idBuffer[py * this.idMapW + px] = rgb24;
        }
      }
    }
    this.colorMasksBaked = true;
    this.colorMasksNextRow = this.idMapH;
  }

  _scheduleColorMaskWarmup() {
    if (this.colorMasksBaked) return;
    const step = (deadline) => {
      if (this.colorMasksBaked) return;
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      while (this.colorMasksNextRow < this.idMapH) {
        const end = Math.min(this.idMapH, this.colorMasksNextRow + 32);
        this._bakeColorIdRows(this.colorMasksNextRow, end);
        this.colorMasksNextRow = end;
        if (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 4) break;
        if (t0 && performance.now() - t0 > 7) break;
      }
      if (this.colorMasksNextRow >= this.idMapH) {
        this._finalizeColorIdAnchors();
      } else if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(step, { timeout: 250 });
      }
    };
    requestIdleCallback(step, { timeout: 250 });
  }

  ensureColorMasksBaked() {
    if (this.colorMasksBaked) return;
    this._bakeColorIdRows(this.colorMasksNextRow, this.idMapH);
    this._finalizeColorIdAnchors();
  }

  bakeColorIdBuffer() {
    this.colorMasksNextRow = 0;
    this.colorMasksBaked = false;
    this.ensureColorMasksBaked();
  }

  lookupLocationIdAtWorld(worldX, worldY) {
    if (this.colorMasksBaked) {
      const px = Math.max(0, Math.min(this.idMapW - 1, Math.floor((worldX / WORLD_WIDTH) * this.idMapW)));
      const py = Math.max(0, Math.min(this.idMapH - 1, Math.floor((worldY / WORLD_HEIGHT) * this.idMapH)));
      const code = this.idBuffer[py * this.idMapW + px];
      if (!code) return -1;
      const r = (code >> 16) & 0xff;
      const g = (code >> 8) & 0xff;
      const b = code & 0xff;
      return decodeRGBToLocationId(r, g, b);
    }
    // Instant O(1) analytical 3x3 Voronoi cell lookup (< 0.002ms without waiting for startup bake)
    const wx = Math.max(0, Math.min(WORLD_WIDTH - 1, Number(worldX) || 0));
    const wy = Math.max(0, Math.min(WORLD_HEIGHT - 1, Number(worldY) || 0));
    const cols = 200;
    const rows = 120;
    const gx = Math.min(cols - 1, Math.max(0, Math.floor((wx / WORLD_WIDTH) * cols)));
    const gy = Math.min(rows - 1, Math.max(0, Math.floor((wy / WORLD_HEIGHT) * rows)));
    const { locX, locY, totalLocations } = this.world;
    let bestId = gy * cols + gx;
    let bestDistSq = Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      const ngy = gy + dy;
      if (ngy < 0 || ngy >= rows) continue;
      const baseRow = ngy * cols;
      for (let dx = -1; dx <= 1; dx++) {
        const ngx = gx + dx;
        if (ngx < 0 || ngx >= cols) continue;
        const candId = baseRow + ngx;
        if (candId >= totalLocations) continue;
        const ddx = locX[candId] - wx;
        const ddy = locY[candId] - wy;
        const dSq = ddx * ddx + ddy * ddy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestId = candId;
        }
      }
    }
    return bestId;
  }

  ensureLocToCanonMap() {
    if (this.locToCanonIdx) return this.locToCanonIdx;
    const total = this.world?.totalLocations || 0;
    const { locX, locY, locPolity } = this.world || {};
    const map = new Int16Array(total);
    map.fill(-1);
    const canonPolIdx = CANON_SETTLEMENTS.map(s => getPolityIndexById(s.polityId));
    for (let i = 0; i < total; i++) {
      const lx = locX[i];
      const ly = locY[i];
      const lp = locPolity[i];
      let bestSame = -1;
      let bestSameD = Infinity;
      let bestAny = 0;
      let bestAnyD = Infinity;
      for (let c = 0; c < CANON_SETTLEMENTS.length; c++) {
        const s = CANON_SETTLEMENTS[c];
        const dx = lx - s.x;
        const dy = ly - s.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestAnyD) {
          bestAnyD = dSq;
          bestAny = c;
        }
        if (canonPolIdx[c] === lp && dSq < bestSameD) {
          bestSameD = dSq;
          bestSame = c;
        }
      }
      map[i] = bestSame >= 0 ? bestSame : bestAny;
    }
    this.locToCanonIdx = map;
    return map;
  }

  // Revisions are local to a campaign. A loaded save can share the previous
  // campaign's revision while describing a different world.
  ensureLiveRealmCache(sim) {
    const realm = sim?.state?.livingRealm || sim?.state || null;
    if (this._cachedLiveRealm === realm) return;
    this._cachedLiveRealm = realm;
    this._liveTablesRev = -1;
    this._supplyReachCache = null;
    this._visionCache = null;
    this._realmBorderRev = -1;
    this.realmBorderChunkCache?.clear();
    this.polityOverlayKey = '';
    this.overviewKey = '';
    this.fogMaskKey = '';
  }

  buildLivePolityTables(sim) {
    this.ensureLiveRealmCache(sim);
    const rev = sim?.state?.livingRealm?.territorialRevision ?? 1;
    if (this._liveTablesRev === rev && this._liveOwnerIdx && this._liveOccIdx && this._liveGenOverrides) {
      return {
        ownerIdx: this._liveOwnerIdx,
        occIdx: this._liveOccIdx,
        genOverrides: this._liveGenOverrides,
        hasAnyDelta: this._liveHasDelta
      };
    }
    const ownerIdx = new Int8Array(CANON_SETTLEMENTS.length);
    const occIdx = new Int8Array(CANON_SETTLEMENTS.length);
    let hasAnyDelta = false;
    for (let c = 0; c < CANON_SETTLEMENTS.length; c++) {
      const s = CANON_SETTLEMENTS[c];
      const baseIdx = getPolityIndexById(s.polityId);
      const terr = sim?.state ? selectTerritorialStatus(sim.state, s.id, sim.graph) : null;
      const liveOwner = terr ? getPolityIndexById(terr.legalOwnerId) : baseIdx;
      const liveOcc = (terr && terr.isOccupied && terr.occupierId) ? getPolityIndexById(terr.occupierId) : -1;
      ownerIdx[c] = liveOwner >= 0 ? liveOwner : baseIdx;
      occIdx[c] = liveOcc;
      if (ownerIdx[c] !== baseIdx || liveOcc >= 0) hasAnyDelta = true;
    }

    const genOverrides = [];
    const rawGen = sim?.state?.livingRealm?.generatedTerritorialOverrides || sim?.state?.livingRealm?.siteTerritorialOverrides || {};
    for (const [gid, ov] of Object.entries(rawGen)) {
      if (!ov) continue;
      const node = sim?.graph?.getNode?.(gid);
      if (!node || !Number.isFinite(node.x) || !Number.isFinite(node.y)) continue;
      const baseIdx = getPolityIndexById(node.polityId);
      const liveOwner = ov.ownerPolityId ? getPolityIndexById(ov.ownerPolityId) : baseIdx;
      const liveOcc = (ov.occupation?.occupierPolityId && ov.occupation.occupierPolityId !== (ov.ownerPolityId || node.polityId))
        ? getPolityIndexById(ov.occupation.occupierPolityId)
        : -1;
      if ((liveOwner >= 0 && liveOwner !== baseIdx) || liveOcc >= 0) {
        genOverrides.push({
          id: gid,
          x: node.x,
          y: node.y,
          radiusSq: 215 * 215,
          baseIdx,
          ownerIdx: liveOwner >= 0 ? liveOwner : baseIdx,
          occIdx: liveOcc
        });
        hasAnyDelta = true;
      }
    }

    this._liveTablesRev = rev;
    this._liveOwnerIdx = ownerIdx;
    this._liveOccIdx = occIdx;
    this._liveGenOverrides = genOverrides;
    this._liveHasDelta = hasAnyDelta;
    return { ownerIdx, occIdx, genOverrides, hasAnyDelta };
  }

  getCachedSupplyReach(sim, polityId = 'garamov_domain') {
    this.ensureLiveRealmCache(sim);
    const rev = sim?.state?.livingRealm?.territorialRevision ?? 1;
    const day = sim?.state?.meta?.totalDaysElapsed ?? 0;
    const isWinter = Boolean(sim?.state?.weather?.isWinter);
    const cacheKey = `${polityId}|tr${rev}|d${day}|w${isWinter ? 1 : 0}`;
    if (this._supplyReachCache?.key === cacheKey) return this._supplyReachCache;

    const depots = sim?.state ? getDynamicSupplyDepotsForPolity(sim.state, polityId) : new Set();
    const maxReachKm = isWinter ? 680 : 980;
    const reachableKm = new Map();
    const supplyEdges = [];
    const graph = sim?.graph;
    const lr = sim?.state?.livingRealm;
    const adj = graph?.adj || graph?.adjacency || null;

    if (graph && adj && depots.size > 0) {
      const queue = [];
      for (const dId of depots) {
        if (!graph.getNode(dId)) continue;
        reachableKm.set(dId, 0);
        queue.push({ id: dId, dist: 0 });
      }
      while (queue.length > 0) {
        let bestIdx = 0;
        for (let i = 1; i < queue.length; i++) {
          if (queue[i].dist < queue[bestIdx].dist) bestIdx = i;
        }
        const cur = queue.splice(bestIdx, 1)[0];
        if (cur.dist > (reachableKm.get(cur.id) ?? Infinity)) continue;
        const neighbors = adj.get ? (adj.get(cur.id) || []) : (adj[cur.id] || []);
        for (const edge of neighbors) {
          const nextId = edge.to || edge.target || edge.nodeId;
          if (!nextId) continue;
          const nextNode = graph.getNode(nextId);
          if (!nextNode) continue;
          const nextSt = lr?.settlementStates?.[nextId];
          if (nextSt?.underSiege) continue;
          const nextCtrl = nextSt?.occupation?.occupierPolityId || nextSt?.controllerPolityId || nextSt?.ownerPolityId || nextNode.polityId;
          if (nextCtrl && nextCtrl !== polityId && sim?.state && (arePolitiesAtWar(sim.state, polityId, nextCtrl) || nextCtrl === 'hollow_crown' || isRebelOccupation(nextSt?.occupation))) {
            continue;
          }
          const stepKm = Math.max(15, Number(edge.distanceKm || edge.km || edge.weight || 90)) * (isWinter && edge.winterPenalty ? 1.25 : 1.0);
          const nextDist = cur.dist + stepKm;
          if (nextDist <= maxReachKm && nextDist < (reachableKm.get(nextId) ?? Infinity)) {
            reachableKm.set(nextId, nextDist);
            queue.push({ id: nextId, dist: nextDist });
          }
        }
      }
      const seenEdge = new Set();
      for (const [nodeId, distKm] of reachableKm.entries()) {
        const a = graph.getNode(nodeId);
        if (!a) continue;
        const neighbors = adj.get ? (adj.get(nodeId) || []) : (adj[nodeId] || []);
        for (const edge of neighbors) {
          const nextId = edge.to || edge.target || edge.nodeId;
          if (!nextId || !reachableKm.has(nextId)) continue;
          const eKey = nodeId < nextId ? `${nodeId}|${nextId}` : `${nextId}|${nodeId}`;
          if (seenEdge.has(eKey)) continue;
          seenEdge.add(eKey);
          const b = graph.getNode(nextId);
          if (!b) continue;
          const maxEndDist = Math.max(distKm, reachableKm.get(nextId));
          supplyEdges.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, ratio: Math.min(1, maxEndDist / maxReachKm) });
        }
      }
    }

    const result = { key: cacheKey, depots, reachableKm, supplyEdges, maxReachKm, isWinter };
    this._supplyReachCache = result;
    return result;
  }

  getCachedVisionSources(sim) {
    this.ensureLiveRealmCache(sim);
    const pp = sim?.state?.logistics?.playerParty || { x: 5680, y: 3120 };
    const rev = sim?.state?.livingRealm?.territorialRevision ?? 1;
    const day = sim?.state?.meta?.totalDaysElapsed ?? 0;
    const parties = sim?.state?.parties || [];
    const cacheKey = `tr${rev}|d${day}|p${Math.round((pp.x || 0) / 30)},${Math.round((pp.y || 0) / 30)}|n${parties.length}`;
    if (this._visionCache?.key === cacheKey) return this._visionCache.sources;

    const sources = [{ x: pp.x ?? 5680, y: pp.y ?? 3120, rSq: 1050 * 1050 }];
    const lr = sim?.state?.livingRealm;
    const pacts = lr?.diplomaticPacts || [];
    const alliedPolities = new Set();
    for (const p of pacts) {
      if (p?.status === 'active' && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(p.type) && p.parties?.includes('garamov_domain')) {
        for (const pid of p.parties) {
          if (pid !== 'garamov_domain') alliedPolities.add(pid);
        }
      }
    }
    for (const s of CANON_SETTLEMENTS) {
      const st = lr?.settlementStates?.[s.id];
      const ctrl = st?.occupation?.occupierPolityId || st?.controllerPolityId || st?.ownerPolityId || s.polityId;
      if (ctrl === 'garamov_domain') {
        const rad = (s.tier === 'fortress' || s.tier === 'fort' || s.tier === 'capital' || s.type === 'watch_station' || Number(s.fortLevel || 0) >= 3) ? 680 : 540;
        sources.push({ x: s.x, y: s.y, rSq: rad * rad });
      } else if (alliedPolities.has(ctrl) && (s.tier === 'capital' || s.tier === 'fortress' || s.tier === 'fort' || Number(s.fortLevel || 0) >= 3)) {
        sources.push({ x: s.x, y: s.y, rSq: 520 * 520 });
      }
    }
    for (const party of parties) {
      if (!party || party.missionResolved || party.hostile) continue;
      if (party.polityId === 'garamov_domain' || party.faction === 'garamov_domain') {
        const rad = party.archetype === 'scout' || party.archetype === 'patrol' ? 620 : 480;
        sources.push({ x: party.x, y: party.y, rSq: rad * rad });
      }
    }
    this._visionCache = { key: cacheKey, sources };
    return sources;
  }

  resolveDynamicPolityForLoc(locId, sim) {
    if (locId < 0) return { ownerIdx: 0, occIdx: -1, canonIdx: -1, genOverride: null };
    const map = this.ensureLocToCanonMap();
    const cIdx = map[locId] ?? -1;
    const { ownerIdx, occIdx, genOverrides } = this.buildLivePolityTables(sim);
    if (genOverrides && genOverrides.length > 0) {
      const lx = this.world.locX[locId];
      const ly = this.world.locY[locId];
      let bestOv = null;
      let bestD = Infinity;
      for (let i = 0; i < genOverrides.length; i++) {
        const ov = genOverrides[i];
        const dx = lx - ov.x;
        const dy = ly - ov.y;
        const dSq = dx * dx + dy * dy;
        if (dSq <= ov.radiusSq && dSq < bestD) {
          bestD = dSq;
          bestOv = ov;
        }
      }
      if (bestOv) {
        return { ownerIdx: bestOv.ownerIdx, occIdx: bestOv.occIdx, canonIdx: cIdx, genOverride: bestOv };
      }
    }
    if (cIdx < 0) {
      return { ownerIdx: this.world.locPolity[locId] ?? 0, occIdx: -1, canonIdx: -1, genOverride: null };
    }
    return { ownerIdx: ownerIdx[cIdx], occIdx: occIdx[cIdx], canonIdx: cIdx, genOverride: null };
  }

  resolveLocationRGB(locId, lens, sim, focalPolityId = 'garamov_domain') {
    if (locId < 0) return [90, 86, 74];
    const { locTerrain, locX, locY } = this.world;
    const { ownerIdx: pIdx, occIdx, canonIdx } = this.resolveDynamicPolityForLoc(locId, sim);
    const pol = POLITIES[pIdx] || POLITIES[0];
    const pid = pol.id;
    const canonSet = canonIdx >= 0 ? CANON_SETTLEMENTS[canonIdx] : null;
    const lr = sim?.state?.livingRealm;
    const liveSt = canonSet ? lr?.settlementStates?.[canonSet.id] : null;

    if (lens === 'terrain') {
      return TERRAIN_RGB[locTerrain[locId]] || [96, 112, 92];
    }
    if (lens === 'frontier_writs') {
      const permits = sim?.state?.politics?.domainPermits || [];
      if (pid === 'garamov_domain') return POLITY_RGB_BY_ID.garamov_domain;
      return permits.includes(pid) ? [68, 152, 102] : [48, 54, 66];
    }
    if (lens === 'wars_occupation') {
      if (liveSt?.underSiege) return [214, 72, 66];
      if (occIdx >= 0) return getPolityRGBByIndex(occIdx);
      if (pid === 'garamov_domain') return [202, 166, 78];
      if (sim?.state && (arePolitiesAtWar(sim.state, 'garamov_domain', pid) || pid === 'hollow_crown')) {
        return [184, 54, 54];
      }
      if (sim?.state && hasActiveTruce(sim.state, 'garamov_domain', pid)) {
        return [132, 148, 164];
      }
      const pacts = lr?.diplomaticPacts || [];
      const isAlly = pacts.some(p => p.status === 'active' && ['alliance', 'defensive_pact'].includes(p.type) && p.parties?.includes('garamov_domain') && p.parties?.includes(pid));
      if (isAlly) return [64, 152, 104];
      return [56, 62, 74];
    }
    if (lens === 'diplomacy') {
      const focal = focalPolityId || 'garamov_domain';
      if (pid === focal) return [208, 172, 84];
      if (sim?.state && (arePolitiesAtWar(sim.state, focal, pid) || (focal === 'garamov_domain' && pid === 'hollow_crown') || (pid === 'hollow_crown' && focal !== 'hollow_crown'))) {
        return [188, 56, 56];
      }
      if (sim?.state && hasActiveTruce(sim.state, focal, pid)) return [142, 156, 172];
      const pacts = lr?.diplomaticPacts || [];
      if (pacts.some(p => p.status === 'active' && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(p.type) && p.parties?.includes(focal) && p.parties?.includes(pid))) {
        return [62, 156, 106];
      }
      const focalPol = lr?.polityPolitics?.[focal];
      const targetPol = lr?.polityPolitics?.[pid];
      if (focalPol?.liegePolityId === pid || targetPol?.liegePolityId === focal) {
        return [112, 148, 212];
      }
      const hasPermit = (focal === 'garamov_domain' && (sim?.state?.politics?.domainPermits || []).includes(pid))
        || (pid === 'garamov_domain' && (sim?.state?.politics?.domainPermits || []).includes(focal));
      if (hasPermit || pacts.some(p => p.status === 'active' && ['non_aggression', 'trade_treaty', 'convoy_charter', 'frontier_charter'].includes(p.type) && p.parties?.includes(focal) && p.parties?.includes(pid))) {
        return [74, 142, 174];
      }
      if (pacts.some(p => p.status === 'active' && ['rivalry', 'trade_embargo'].includes(p.type) && p.parties?.includes(focal) && p.parties?.includes(pid))) {
        return [192, 128, 52];
      }
      return [62, 68, 78];
    }
    if (lens === 'claims_dejure') {
      const claims = liveSt?.claims || [];
      if (claims.includes('garamov_domain')) return [214, 176, 76];
      const electors = sim?.state?.politics?.electors || [];
      if (canonSet && electors.some(e => (e.seatId || e.seat) === canonSet.id)) return [134, 92, 172];
      if (claims.length > 0) return [178, 92, 68];
      return [54, 60, 72];
    }
    if (lens === 'supply') {
      if (liveSt?.underSiege) return [174, 54, 54];
      const reach = this.getCachedSupplyReach(sim, 'garamov_domain');
      if (canonSet && reach.depots.has(canonSet.id)) return [58, 168, 106];
      const distKm = canonSet ? reach.reachableKm.get(canonSet.id) : undefined;
      if (distKm !== undefined) {
        return distKm <= reach.maxReachKm * 0.58 ? [76, 152, 102] : [176, 138, 62];
      }
      const ctrl = liveSt?.occupation?.occupierPolityId || liveSt?.controllerPolityId || pid;
      if (ctrl === 'garamov_domain') return [74, 148, 98];
      if (sim?.state && (arePolitiesAtWar(sim.state, 'garamov_domain', ctrl) || ctrl === 'hollow_crown' || isRebelOccupation(liveSt?.occupation))) return [168, 62, 62];
      const food = liveSt?.foodBalanceT ?? 160;
      return food > 260 ? [84, 146, 104] : food > 110 ? [168, 134, 64] : [162, 68, 62];
    }
    if (lens === 'economy_wealth') {
      if (liveSt?.underSiege || occIdx >= 0 || (liveSt?.devastationPct ?? liveSt?.devastation ?? 0) >= 35) return [168, 54, 52];
      const prosperity = liveSt?.prosperityPct ?? (canonSet?.tier === 'capital' ? 82 : canonSet?.tier === 'city' ? 72 : 58);
      if (prosperity >= 76 || (TRADE_HUB_POLITY_IDS.has(pid) && (canonSet?.tier === 'capital' || canonSet?.tier === 'city'))) {
        return [212, 174, 72];
      }
      if (pid === 'garamov_domain' || prosperity >= 60) return [68, 152, 102];
      return prosperity >= 44 ? [176, 130, 58] : [72, 82, 96];
    }
    if (lens === 'military_garrison') {
      if (liveSt?.underSiege) return [214, 68, 62];
      if (occIdx >= 0) return [196, 104, 52];
      const garrison = liveSt?.garrisonStrength ?? (canonSet?.garrison || 0);
      const isFortTier = canonSet?.tier === 'fortress' || canonSet?.tier === 'fort';
      if (pid === 'garamov_domain' && (garrison >= 150 || (isFortTier && garrison >= 100) || canonSet?.tier === 'capital')) {
        return [208, 170, 76];
      }
      if (garrison >= 400 || canonSet?.tier === 'capital' || (isFortTier && garrison >= 200)) return [84, 134, 198];
      if (garrison >= 150 || pid === 'garamov_domain') return [74, 146, 132];
      return [58, 68, 82];
    }
    if (lens === 'pops_unrest') {
      const u = liveSt?.unrest ?? this.world.locUnrest[locId] ?? 12;
      return u >= 70 ? [184, 48, 48] : u >= 42 ? [196, 106, 48] : u >= 22 ? [174, 138, 58] : [58, 134, 96];
    }
    if (lens === 'electors') {
      const electors = sim?.state?.politics?.electors || [];
      if (pid === 'garamov_domain') return [208, 168, 72];
      const seatMatches = canonSet
        ? electors.filter(e => (e.seatId || e.seat) === canonSet.id)
        : [];
      const polityMatches = electors.filter(e => {
        if (e.polityId === pid) return true;
        const seatId = e.seatId || e.seat;
        if (!seatId) return false;
        const seatOwner = lr?.settlementStates?.[seatId]?.ownerPolityId
          || CANON_SETTLEMENTS.find(s => s.id === seatId)?.polityId;
        return seatOwner === pid;
      });
      const activeMatches = seatMatches.length > 0 ? seatMatches : polityMatches;
      if (activeMatches.length > 0) {
        const anyEldar = activeMatches.some(e => e.leaning === 'eldar_garamov' || e.backing === 'eldar' || Number(e.eldarSupport || 0) >= 65);
        const anyRival = activeMatches.some(e => e.leaning && e.leaning !== 'undecided' && e.leaning !== 'eldar_garamov');
        if (anyEldar) return [208, 168, 72];
        return anyRival ? [176, 72, 68] : [156, 136, 86];
      }
      if (ELECTOR_POLITY_IDS.has(pid)) {
        return [144, 126, 86];
      }
      return [46, 54, 68];
    }
    if (lens === 'weather') {
      const isWin = Boolean(sim?.state?.weather?.isWinter);
      const northFactor = locY[locId] / WORLD_HEIGHT;
      if (isWin && northFactor < 0.58) return [166, 206, 232];
      if (isWin || northFactor < 0.34) return [84, 126, 158];
      return [82, 114, 78];
    }
    if (lens === 'trade') {
      const routes = lr?.tradeRoutes || [];
      if (canonSet) {
        const hitRoute = routes.find(r => Array.isArray(r.nodes) && r.nodes.includes(canonSet.id));
        if (hitRoute) {
          if (hitRoute.status === 'blockaded' || hitRoute.status === 'disrupted') return [182, 64, 58];
          if (hitRoute.status === 'strained') return [194, 136, 56];
          return [204, 164, 74];
        }
      }
      return TRADE_HUB_POLITY_IDS.has(pid) ? [172, 138, 68] : [48, 58, 72];
    }
    // Note: fog_of_war intentionally uses the political base layer + map-renderer.js's lightweight epistemic veil compositor.
    return getPolityRGBByIndex(pIdx);
  }

  /**
   * High-craft CK3 / Total War 2048x1024 anti-aliased Political/Data Border Overlay.
   * Keeps 4K Blender terrain sharp underneath while computing razor-sharp L3/L4 borders
   * via live territorial revision tracking and 45-degree diagonal occupation hatching.
   */
  getLensStateKey(effectiveLens, sim, focalPolityId = 'garamov_domain') {
    const terrRev = sim?.state?.livingRealm?.territorialRevision ?? 1;
    const dayKey = sim?.state?.meta?.totalDaysElapsed ?? 0;
    const weatherKey = sim?.state?.weather?.isWinter ? 'W' : String(sim?.state?.weather?.season || 'A').slice(0, 3);
    const permitsKey = effectiveLens === 'frontier_writs' || effectiveLens === 'diplomacy'
      ? (sim?.state?.politics?.domainPermits || []).join(',')
      : '';
    const elecKey = effectiveLens === 'electors'
      ? (sim?.state?.politics?.electors || []).map(e => `${e.leaning || ''}:${Math.round(e.eldarSupport || 0)}`).join(',')
      : '';
    const warsKey = (effectiveLens === 'wars_occupation' || effectiveLens === 'diplomacy')
      ? (sim?.state?.livingRealm?.activeWars || []).map(w => w.id).join(',')
      : '';
    const dipKey = effectiveLens === 'diplomacy' ? (focalPolityId || 'garamov_domain') : '';
    const needsDailyRefresh = ['supply', 'pops_unrest', 'trade', 'weather', 'economy_wealth', 'military_garrison', 'wars_occupation', 'diplomacy'].includes(effectiveLens);
    const diplomaticKey = ['diplomacy', 'wars_occupation'].includes(effectiveLens)
      ? JSON.stringify([
        (sim?.state?.livingRealm?.diplomaticPacts || []).map(p => [p.type, p.status, p.parties]),
        (sim?.state?.livingRealm?.activeTruces || []).map(t => [t.status, t.expiresDay, t.parties]),
        Object.entries(sim?.state?.livingRealm?.polityPolitics || {}).map(([id, p]) => [id, p.liegePolityId])
      ]) : '';
    return `${effectiveLens}|geo${WORLD_GEOGRAPHY_MODEL_VERSION}|tr${terrRev}|${needsDailyRefresh ? `d${dayKey}|${weatherKey}` : ''}|${permitsKey}|${elecKey}|${warsKey}|${dipKey}|${diplomaticKey}`;
  }

  getPoliticalOverlaySurface(lens, sim, focalPolityId = 'garamov_domain') {
    this.ensureLiveRealmCache(sim);
    if (!this.polityOverlayCanvas) return null;
    this.ensureColorMasksBaked();
    const effectiveLens = lens === 'fog_of_war' ? 'political' : lens;
    const key = this.getLensStateKey(effectiveLens, sim, focalPolityId);
    if (this.polityOverlayKey === key) return this.polityOverlayCanvas;
    this.polityOverlayKey = key;

    const cw = this.idMapW;
    const ch = this.idMapH;
    const w = this.polityOverlayW;
    const h = this.polityOverlayH;
    const ctx = this.polityOverlayCanvas.getContext('2d');
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    const isParchment = effectiveLens === 'parchment_atlas';
    const isTerrain = effectiveLens === 'terrain';
    const isPolitical = effectiveLens === 'political';

    const locToCanon = this.ensureLocToCanonMap();
    const { ownerIdx: liveOwnerIdx, occIdx: liveOccIdx, hasAnyDelta } = this.buildLivePolityTables(sim);

    const skeldIdx = getPolityIndexById('skeld');
    const veyrmarkIdx = getPolityIndexById('veyrmark');

    // Step 1: Build crisp 2048x1024 land & dynamic legal-owner polity masks
    const hrLand = new Uint8Array(w * h);
    const hrPolity = new Int8Array(w * h);
    const hrOcc = new Int8Array(w * h);
    hrOcc.fill(-1);

    const locIdAtCoarse = (px, py) => {
      const code = this.idBuffer[(py >> 1) * cw + (px >> 1)];
      return code > 0 ? code - 1 : -1;
    };

    const exactSampleAt = (wx, wy, px, py) => {
      const land = sampleWorldElevation(wx, wy) >= 0 ? 1 : 0;
      if (!land) return { land: 0, pol: skeldIdx, occ: -1 };
      if (hasAnyDelta) {
        const lid = locIdAtCoarse(px, py);
        if (lid >= 0) {
          const dyn = this.resolveDynamicPolityForLoc(lid, sim);
          if (dyn.genOverride) return { land: 1, pol: dyn.ownerIdx, occ: dyn.occIdx };
          const cIdx = locToCanon[lid];
          if (cIdx >= 0) return { land: 1, pol: liveOwnerIdx[cIdx], occ: liveOccIdx[cIdx] };
        }
      }
      return { land: 1, pol: resolvePolityIndexAt(wx, wy), occ: -1 };
    };

    for (let cy = 0; cy < ch; cy++) {
      const py0 = cy * 2;
      const cRow = cy * cw;
      const yMin = Math.max(0, cy - 1);
      const yMax = Math.min(ch - 1, cy + 1);
      for (let cx = 0; cx < cw; cx++) {
        const cIdx = cRow + cx;
        const cLand = this.elevMask[cIdx];
        const coarseCode = this.idBuffer[cIdx];
        const coarseLoc = coarseCode > 0 ? coarseCode - 1 : -1;
        const dynCoarse = (hasAnyDelta && cLand && coarseLoc >= 0) ? this.resolveDynamicPolityForLoc(coarseLoc, sim) : null;
        const canonIdx = (hasAnyDelta && coarseLoc >= 0) ? locToCanon[coarseLoc] : -1;
        const cPol = dynCoarse?.genOverride
          ? dynCoarse.ownerIdx
          : ((cLand && canonIdx >= 0) ? liveOwnerIdx[canonIdx] : this.polityMask[cIdx]);
        const cOcc = dynCoarse?.genOverride
          ? dynCoarse.occIdx
          : ((cLand && canonIdx >= 0) ? liveOccIdx[canonIdx] : -1);

        // P1-1 Per-cell uniform fast-path: keep 2x2 blit when cell AND 3x3 neighbors share identical live polity & occupation (no full-map rebake cliff!)
        let uniform = true;
        const xMin = Math.max(0, cx - 1);
        const xMax = Math.min(cw - 1, cx + 1);
        for (let ny = yMin; ny <= yMax && uniform; ny++) {
          const nRow = ny * cw;
          for (let nx = xMin; nx <= xMax; nx++) {
            const ni = nRow + nx;
            const nLand = this.elevMask[ni];
            if (nLand !== cLand) {
              uniform = false;
              break;
            }
            let nPol = this.polityMask[ni];
            let nOcc = -1;
            if (hasAnyDelta && nLand) {
              const nCode = this.idBuffer[ni];
              const nLoc = nCode > 0 ? nCode - 1 : -1;
              if (nLoc >= 0) {
                const nDyn = this.resolveDynamicPolityForLoc(nLoc, sim);
                if (nDyn.genOverride) {
                  nPol = nDyn.ownerIdx;
                  nOcc = nDyn.occIdx;
                } else {
                  const nCanon = locToCanon[nLoc];
                  if (nCanon >= 0) {
                    nPol = liveOwnerIdx[nCanon];
                    nOcc = liveOccIdx[nCanon];
                  }
                }
              }
            }
            if (nPol !== cPol || nOcc !== cOcc) {
              uniform = false;
              break;
            }
          }
        }
        if (uniform) {
          for (let dy = 0; dy < 2; dy++) {
            const o = (py0 + dy) * w + cx * 2;
            hrLand[o] = cLand; hrLand[o + 1] = cLand;
            hrPolity[o] = cPol; hrPolity[o + 1] = cPol;
            hrOcc[o] = cOcc; hrOcc[o + 1] = cOcc;
          }
        } else {
          for (let dy = 0; dy < 2; dy++) {
            const py = py0 + dy;
            const wy = ((py + 0.5) / h) * WORLD_HEIGHT;
            for (let dx = 0; dx < 2; dx++) {
              const px = cx * 2 + dx;
              const wx = ((px + 0.5) / w) * WORLD_WIDTH;
              const s = exactSampleAt(wx, wy, px, py);
              const idx = py * w + px;
              hrLand[idx] = s.land;
              hrPolity[idx] = s.pol;
              hrOcc[idx] = s.occ;
            }
          }
        }
      }
    }

    // Step 2: Paint razor-sharp L3/L4 inner-edge borders, sepia coastlines, interior tint & CK2 diagonal occupation stripes

    for (let py = 0; py < h; py++) {
      const rowOff = py * w;
      for (let px = 0; px < w; px++) {
        const idx = rowOff + px;
        const pOff = idx * 4;

        if (hrLand[idx] === 0) {
          if (isParchment) {
            // Concentric engraved copperplate coastal water-lining ripples (2px, 5px, 9px offshore)
            let coastRing = 0;
            const ringRadii = [2, 5, 9];
            for (let ri = 0; ri < ringRadii.length; ri++) {
              const rd = ringRadii[ri];
              const lHit =
                hrLand[py * w + Math.max(0, px - rd)] === 1 ||
                hrLand[py * w + Math.min(w - 1, px + rd)] === 1 ||
                hrLand[Math.max(0, py - rd) * w + px] === 1 ||
                hrLand[Math.min(h - 1, py + rd) * w + px] === 1 ||
                hrLand[Math.max(0, py - rd) * w + Math.max(0, px - rd)] === 1 ||
                hrLand[Math.min(h - 1, py + rd) * w + Math.min(w - 1, px + rd)] === 1;
              if (lHit) {
                coastRing = ri + 1;
                break;
              }
            }
            if (coastRing === 1) {
              data[pOff] = 112; data[pOff + 1] = 104; data[pOff + 2] = 88; data[pOff + 3] = 186;
            } else if (coastRing === 2) {
              const dash2 = ((px + py) % 5) < 4;
              data[pOff] = dash2 ? 142 : 194; data[pOff + 1] = dash2 ? 134 : 184; data[pOff + 2] = dash2 ? 114 : 154; data[pOff + 3] = dash2 ? 168 : 146;
            } else if (coastRing === 3) {
              const dash3 = ((px - py + 4096) % 7) < 4;
              data[pOff] = dash3 ? 166 : 196; data[pOff + 1] = dash3 ? 156 : 186; data[pOff + 2] = dash3 ? 132 : 156; data[pOff + 3] = dash3 ? 156 : 144;
            } else {
              const wave = ((py % 8 === 0) && ((px + py) % 14 < 6)) ? -14 : 0;
              data[pOff] = 198 + wave; data[pOff + 1] = 188 + wave; data[pOff + 2] = 158 + wave; data[pOff + 3] = 148;
            }
          } else {
            data[pOff + 3] = 0;
          }
          continue;
        }

        const pol0 = hrPolity[idx] >= 0 ? hrPolity[idx] : 0;
        let isCoastEdge = false;
        let distBorder = 99;

        for (let r = 1; r <= 3; r++) {
          const checkPts = [
            [Math.max(0, px - r), py],
            [Math.min(w - 1, px + r), py],
            [px, Math.max(0, py - r)],
            [px, Math.min(h - 1, py + r)]
          ];
          for (let k = 0; k < 4; k++) {
            const nIdx = checkPts[k][1] * w + checkPts[k][0];
            if (hrLand[nIdx] === 0) {
              if (r <= 2) isCoastEdge = true;
            } else {
              const nPol = hrPolity[nIdx] >= 0 ? hrPolity[nIdx] : pol0;
              if (nPol !== pol0 && r < distBorder) distBorder = r;
            }
          }
        }

        if (isCoastEdge) {
          if (isParchment) {
            data[pOff] = 44; data[pOff + 1] = 32; data[pOff + 2] = 20; data[pOff + 3] = 228;
          } else {
            data[pOff] = 12; data[pOff + 1] = 16; data[pOff + 2] = 22; data[pOff + 3] = 200;
          }
          continue;
        }

        if (isParchment) {
          const baseRGB = getPolityRGBByIndex(pol0);
          const occPol = hrOcc[idx];
          const isStripe = occPol >= 0 && occPol !== pol0 && (((px + py) % 10) < 4);
          if (distBorder === 1) {
            const dashGap = pol0 === veyrmarkIdx && ((px + py) % 10 >= 6);
            if (dashGap) {
              data[pOff] = baseRGB[0]; data[pOff + 1] = baseRGB[1]; data[pOff + 2] = baseRGB[2]; data[pOff + 3] = 110;
            } else {
              data[pOff] = 48; data[pOff + 1] = 32; data[pOff + 2] = 20; data[pOff + 3] = 225;
            }
          } else if (isStripe) {
            const occRGB = getPolityRGBByIndex(occPol);
            data[pOff] = Math.round(occRGB[0] * 0.62 + 124 * 0.38);
            data[pOff + 1] = Math.round(occRGB[1] * 0.50 + 52 * 0.50);
            data[pOff + 2] = Math.round(occRGB[2] * 0.45 + 36 * 0.55);
            data[pOff + 3] = 178;
          } else if (distBorder <= 3) {
            data[pOff] = baseRGB[0]; data[pOff + 1] = baseRGB[1]; data[pOff + 2] = baseRGB[2]; data[pOff + 3] = distBorder === 2 ? 156 : 96;
          } else {
            data[pOff] = Math.round(218 * 0.78 + baseRGB[0] * 0.22);
            data[pOff + 1] = Math.round(198 * 0.78 + baseRGB[1] * 0.22);
            data[pOff + 2] = Math.round(156 * 0.78 + baseRGB[2] * 0.22);
            data[pOff + 3] = 114;
          }
          continue;
        }

        if (isTerrain) {
          if (distBorder === 1) {
            data[pOff] = 28; data[pOff + 1] = 24; data[pOff + 2] = 18; data[pOff + 3] = 90;
          } else {
            data[pOff + 3] = 0;
          }
          continue;
        }

        const locId = locIdAtCoarse(px, py);
        const occPol = hrOcc[idx];
        const isStripe = occPol >= 0 && occPol !== pol0 && (((px + py) % 10) < 4);
        const rgb = isStripe
          ? getPolityRGBByIndex(occPol)
          : (isPolitical ? getPolityRGBByIndex(pol0) : this.resolveLocationRGB(locId, effectiveLens, sim, focalPolityId));
        if (distBorder === 1) {
          const dashGap = pol0 === veyrmarkIdx && ((px + py) % 10 >= 6);
          if (dashGap) {
            data[pOff] = Math.min(255, Math.round(rgb[0] * 1.18));
            data[pOff + 1] = Math.min(255, Math.round(rgb[1] * 1.18));
            data[pOff + 2] = Math.min(255, Math.round(rgb[2] * 1.18));
            data[pOff + 3] = 142;
          } else {
            data[pOff] = 10; data[pOff + 1] = 12; data[pOff + 2] = 16; data[pOff + 3] = 242;
          }
        } else if (distBorder === 2 || distBorder === 3) {
          data[pOff] = Math.min(255, Math.round(rgb[0] * 1.30));
          data[pOff + 1] = Math.min(255, Math.round(rgb[1] * 1.30));
          data[pOff + 2] = Math.min(255, Math.round(rgb[2] * 1.30));
          data[pOff + 3] = distBorder === 2 ? 206 : 124;
        } else {
          const interiorAlpha = isStripe ? 174 : (isPolitical ? 84 : effectiveLens === 'locations_24k' ? 48 : 118);
          data[pOff] = rgb[0]; data[pOff + 1] = rgb[1]; data[pOff + 2] = rgb[2]; data[pOff + 3] = interiorAlpha;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return this.polityOverlayCanvas;
  }

  /**
   * Dedicated Lightweight 512x256 Fog-of-War Compositor Surface (< 0.4ms update).
   * Punches smooth radial visibility holes for Garamov Domain's 31 watch stations,
   * active Black Banner scouts, and spy networks >= 40 without reallocating 2048x1024 buffers.
   */
  getFogMaskSurface(sim) {
    this.ensureLiveRealmCache(sim);
    if (!this.fogMaskCanvas || !sim?.state) return null;
    const pp = sim.state.logistics?.playerParty || { x: 5680, y: 3120 };
    const isWinter = Boolean(sim.state.weather?.isWinter);
    const spyKey = (sim.state.roguery?.spyNetworks || [])
      .filter(r => (r.strength || 0) >= 40)
      .map(r => r.targetId)
      .join(',');
    const friendlyParties = (sim.state.parties || []).filter(p =>
      p && p.polityId === 'garamov_domain' && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.strength == null || p.strength > 0)
    );
    const patrolKey = friendlyParties.slice(0, 12).map(p => `${Math.round(p.x / 128)}:${Math.round(p.y / 128)}`).join(';');
    const terrRev = sim.state.livingRealm?.territorialRevision ?? 1;
    const key = `${Math.round(pp.x / 96)}:${Math.round(pp.y / 96)}|${isWinter ? 1 : 0}|${spyKey}|${patrolKey}|tr${terrRev}`;
    if (this.fogMaskKey === key) return this.fogMaskCanvas;
    this.fogMaskKey = key;

    const w = this.fogMaskW;
    const h = this.fogMaskH;
    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;
    const ctx = this.fogMaskCanvas.getContext('2d');

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(10, 13, 20, 0.78)';
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'destination-out';
    const punchCircle = (wx, wy, worldRadius) => {
      const cx = wx * sx;
      const cy = wy * sy;
      const cr = Math.max(8, worldRadius * sx);
      const grad = ctx.createRadialGradient(cx, cy, cr * 0.42, cx, cy, cr);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.75, 'rgba(0,0,0,0.88)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const fp of friendlyParties) {
      punchCircle(fp.x, fp.y, isWinter ? 620 : 820);
    }

    // Garamov Domain controlled territory (owned + occupied) & 31 watch stations
    for (const s of CANON_SETTLEMENTS) {
      const terr = selectTerritorialStatus(sim.state, s.id, sim.graph);
      if ((terr?.controllerId || s.polityId) === 'garamov_domain') {
        punchCircle(s.x, s.y, s.id === 'blackthorne_keep' ? 980 : 720);
      }
    }
    const vertices = this.world?.garamovSurvey?.vertices || [];
    for (let i = 0; i < vertices.length; i += 6) {
      punchCircle(vertices[i].x, vertices[i].y, 440);
    }

    // Eldar & Black Banner live scouting radius
    punchCircle(pp.x, pp.y, isWinter ? 1150 : 1480);

    // Friendly patrols/parties & infiltrated cities
    for (const pt of (sim.state.parties || [])) {
      if (pt.polityId === 'garamov_domain' || pt.polityId === 'black_banner') {
        punchCircle(pt.x, pt.y, 760);
      }
    }
    for (const ring of (sim.state.roguery?.spyNetworks || [])) {
      if ((ring.strength || 0) >= 40) {
        const n = sim.graph?.getNode?.(ring.targetId);
        if (n) punchCircle(n.x, n.y, 640);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    return this.fogMaskCanvas;
  }

  /**
   * Fallback 1024x512 NW-hillshaded overview surface while 4K plates download or in headless tests.
   */
  getOverviewSurface(lens, sim) {
    this.ensureLiveRealmCache(sim);
    if (!this.overviewCanvas) return null;
    this.ensureColorMasksBaked();
    const effectiveLens = lens === 'fog_of_war' ? 'political' : lens;
    const key = `${this.getLensStateKey(effectiveLens, sim)}|${this.assetsLoaded ? 1 : 0}`;
    if (this.overviewKey === key) return this.overviewCanvas;
    this.overviewKey = key;

    const ctx = this.overviewCanvas.getContext('2d');
    const imgData = ctx.createImageData(this.overviewW, this.overviewH);
    const data = imgData.data;

    for (let py = 0; py < this.overviewH; py++) {
      const wy = (py / this.overviewH) * WORLD_HEIGHT;
      const rowOff = py * this.overviewW;
      for (let px = 0; px < this.overviewW; px++) {
        const wx = (px / this.overviewW) * WORLD_WIDTH;
        const elev = sampleWorldElevation(wx, wy);
        const pOff = (rowOff + px) * 4;

        if (elev < 0) {
          let r = 14, g = 27, b = 38;
          if (elev > -0.05) {
            r = 34; g = 68; b = 82;
          } else if (elev > -0.14) {
            r = 25; g = 52; b = 66;
          } else if (elev > -0.28) {
            r = 19; g = 39; b = 52;
          }
          if ((py % 4 === 0) && ((px + py) % 7 < 3)) {
            r += 5; g += 8; b += 10;
          }
          data[pOff] = r; data[pOff + 1] = g; data[pOff + 2] = b; data[pOff + 3] = 255;
        } else {
          const locId = this.lookupLocationIdAtWorld(wx, wy);
          const baseRGB = this.resolveLocationRGB(locId, effectiveLens === 'parchment_atlas' ? 'political' : effectiveLens, sim);
          const shade = computeAnalyticalHillshade(wx, wy, 32);
          const moisture = sampleWorldMoisture(wx, wy);

          let r = (baseRGB[0] * 0.72 + 216 * 0.28) * shade;
          let g = (baseRGB[1] * 0.72 + 198 * 0.28) * shade;
          let b = (baseRGB[2] * 0.72 + 164 * 0.28) * shade;

          if (px > 0 && py > 0) {
            const leftLoc = this.lookupLocationIdAtWorld(wx - 16, wy);
            const topLoc = this.lookupLocationIdAtWorld(wx, wy - 16);
            const p0 = this.resolveDynamicPolityForLoc(locId, sim).ownerIdx;
            if ((leftLoc >= 0 && this.resolveDynamicPolityForLoc(leftLoc, sim).ownerIdx !== p0) ||
                (topLoc >= 0 && this.resolveDynamicPolityForLoc(topLoc, sim).ownerIdx !== p0)) {
              r = r * 0.72 + 34 * 0.28;
              g = g * 0.72 + 28 * 0.28;
              b = b * 0.72 + 22 * 0.28;
            }
          }

          if (elev > 0.62) {
            const snowT = Math.min(0.78, (elev - 0.62) * 1.95);
            r = r * (1 - snowT) + 238 * snowT;
            g = g * (1 - snowT) + 242 * snowT;
            b = b * (1 - snowT) + 248 * snowT;
          } else if (moisture > 0.64 && elev < 0.35) {
            r *= 0.88; g *= 0.95; b *= 0.86;
          }

          if (elev < 0.032) {
            r = r * 0.55 + 212 * 0.45;
            g = g * 0.55 + 179 * 0.45;
            b = b * 0.55 + 110 * 0.45;
          }

          data[pOff] = Math.max(0, Math.min(255, r));
          data[pOff + 1] = Math.max(0, Math.min(255, g));
          data[pOff + 2] = Math.max(0, Math.min(255, b));
          data[pOff + 3] = 255;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return this.overviewCanvas;
  }

  /**
   * Extract immutable Marching-Squares coastline contours (elev=0) & static county segments
   * per 512x512 chunk (cached once forever), paired with revision-keyed dynamic realm borders.
   */
  _getStaticChunkVectorContours(cx, cy) {
    const key = `${WORLD_GEOGRAPHY_MODEL_VERSION}:${cx}:${cy}`;
    if (this.borderChunkCache.has(key)) {
      return this.borderChunkCache.get(key);
    }
    if (this.borderChunkCache.size >= 160) {
      const oldest = this.borderChunkCache.keys().next().value;
      this.borderChunkCache.delete(oldest);
    }

    const N = 16;
    const step = CHUNK_SIZE / N;
    const x0 = cx * CHUNK_SIZE;
    const y0 = cy * CHUNK_SIZE;

    const elev = new Float32Array((N + 1) * (N + 1));
    const staticPol = new Int8Array((N + 1) * (N + 1));
    const sampleLocIds = new Int32Array((N + 1) * (N + 1));
    const reg = new Int16Array((N + 1) * (N + 1));
    let anyLand = false;
    for (let j = 0; j <= N; j++) {
      const wy = y0 + j * step;
      for (let i = 0; i <= N; i++) {
        const wx = x0 + i * step;
        const e = sampleWorldElevation(wx, wy);
        const idx = j * (N + 1) + i;
        elev[idx] = e;
        if (e >= 0) {
          anyLand = true;
          staticPol[idx] = resolvePolityIndexAt(wx, wy);
          const lid = this.lookupLocationIdAtWorld(wx, wy);
          sampleLocIds[idx] = lid;
          reg[idx] = (lid >= 0 && this.world?.locCounty) ? this.world.locCounty[lid] : -1;
        } else {
          staticPol[idx] = -1;
          sampleLocIds[idx] = -1;
          reg[idx] = -1;
        }
      }
    }

    const coastSegments = [];
    const countySegments = [];
    if (anyLand) {
      const interp = (va, vb) => {
        const den = vb - va;
        if (Math.abs(den) < 1e-5) return 0.5;
        return Math.max(0.05, Math.min(0.95, -va / den));
      };
      for (let j = 0; j < N; j++) {
        const wy = y0 + j * step;
        for (let i = 0; i < N; i++) {
          const wx = x0 + i * step;
          const i00 = j * (N + 1) + i;
          const i10 = i00 + 1;
          const i01 = i00 + (N + 1);
          const i11 = i01 + 1;

          const e00 = elev[i00], e10 = elev[i10], e01 = elev[i01], e11 = elev[i11];
          const b00 = e00 >= 0 ? 1 : 0;
          const b10 = e10 >= 0 ? 1 : 0;
          const b11 = e11 >= 0 ? 1 : 0;
          const b01 = e01 >= 0 ? 1 : 0;
          const mask = b00 | (b10 << 1) | (b11 << 2) | (b01 << 3);

          if (mask !== 0 && mask !== 15) {
            const pts = [];
            if (b00 !== b10) pts.push([wx + step * interp(e00, e10), wy]);
            if (b10 !== b11) pts.push([wx + step, wy + step * interp(e10, e11)]);
            if (b01 !== b11) pts.push([wx + step * interp(e01, e11), wy + step]);
            if (b00 !== b01) pts.push([wx, wy + step * interp(e00, e01)]);
            if (pts.length >= 2) {
              coastSegments.push(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
              if (pts.length === 4) {
                coastSegments.push(pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
              }
            }
          }

          const c00 = reg[i00], c10 = reg[i10], c11 = reg[i11], c01 = reg[i01];
          if (c00 >= 0 && (c10 !== c00 || c11 !== c00 || c01 !== c00)) {
            const cpts = [];
            if (c00 !== c10) cpts.push([wx + step * 0.5, wy]);
            if (c10 !== c11) cpts.push([wx + step, wy + step * 0.5]);
            if (c01 !== c11) cpts.push([wx + step * 0.5, wy + step]);
            if (c00 !== c01) cpts.push([wx, wy + step * 0.5]);
            if (cpts.length >= 2) {
              countySegments.push(cpts[0][0], cpts[0][1], cpts[1][0], cpts[1][1]);
            }
          }
        }
      }
    }

    let coastPath2D = null;
    let countyPath2D = null;
    if (typeof Path2D !== 'undefined') {
      if (coastSegments.length) {
        coastPath2D = new Path2D();
        for (let i = 0; i < coastSegments.length; i += 4) {
          coastPath2D.moveTo(coastSegments[i], coastSegments[i + 1]);
          coastPath2D.lineTo(coastSegments[i + 2], coastSegments[i + 3]);
        }
      }
      if (countySegments.length) {
        countyPath2D = new Path2D();
        for (let i = 0; i < countySegments.length; i += 4) {
          countyPath2D.moveTo(countySegments[i], countySegments[i + 1]);
          countyPath2D.lineTo(countySegments[i + 2], countySegments[i + 3]);
        }
      }
    }

    const res = { N, step, x0, y0, anyLand, staticPol, sampleLocIds, coastSegments, countySegments, coastPath2D, countyPath2D };
    this.borderChunkCache.set(key, res);
    return res;
  }

  /**
   * Revision-keyed dynamic realm border vectors for chunk (cx, cy).
   * Preserves smooth Day-1 hand-calibrated borders on untouched holdings while
   * immediately redrawing live borders around legally transferred holdings.
   */
  getChunkRealmBorderPath(cx, cy, sim = null) {
    this.ensureLiveRealmCache(sim);
    const terrRev = sim?.state?.livingRealm?.territorialRevision ?? 1;
    if (this._realmBorderRev !== terrRev) {
      this.realmBorderChunkCache.clear();
      this._realmBorderRev = terrRev;
    }
    const key = `${cx}:${cy}:tr${terrRev}`;
    if (this.realmBorderChunkCache.has(key)) {
      return this.realmBorderChunkCache.get(key);
    }
    if (this.realmBorderChunkCache.size >= 160) {
      const oldest = this.realmBorderChunkCache.keys().next().value;
      this.realmBorderChunkCache.delete(oldest);
    }

    const base = this._getStaticChunkVectorContours(cx, cy);
    const { N, step, x0, y0, anyLand, staticPol, sampleLocIds } = base;
    const borderSegments = [];
    if (anyLand) {
      const liveTables = sim?.state ? this.buildLivePolityTables(sim) : null;
      const hasAnyDelta = Boolean(liveTables?.hasAnyDelta);
      const pol = hasAnyDelta ? new Int8Array(staticPol.length) : staticPol;
      if (hasAnyDelta) {
        for (let idx = 0; idx < staticPol.length; idx++) {
          const sp = staticPol[idx];
          if (sp < 0) { pol[idx] = -1; continue; }
          const lid = sampleLocIds[idx];
          if (lid >= 0) {
            const dyn = this.resolveDynamicPolityForLoc(lid, sim);
            const cIdx = dyn.canonIdx;
            if (dyn.genOverride) {
              pol[idx] = dyn.ownerIdx;
            } else if (cIdx >= 0 && dyn.ownerIdx !== getPolityIndexById(CANON_SETTLEMENTS[cIdx].polityId)) {
              pol[idx] = dyn.ownerIdx;
            } else {
              pol[idx] = sp;
            }
          } else {
            pol[idx] = sp;
          }
        }
      }

      for (let j = 0; j < N; j++) {
        const wy = y0 + j * step;
        for (let i = 0; i < N; i++) {
          const wx = x0 + i * step;
          const i00 = j * (N + 1) + i;
          const i10 = i00 + 1;
          const i01 = i00 + (N + 1);
          const i11 = i01 + 1;
          const p00 = pol[i00], p10 = pol[i10], p11 = pol[i11], p01 = pol[i01];
          if (p00 >= 0 && p10 >= 0 && p11 >= 0 && p01 >= 0) {
            if (p10 !== p00 || p11 !== p00 || p01 !== p00) {
              const bpts = [];
              if (p00 !== p10) bpts.push([wx + step * 0.5, wy]);
              if (p10 !== p11) bpts.push([wx + step, wy + step * 0.5]);
              if (p01 !== p11) bpts.push([wx + step * 0.5, wy + step]);
              if (p00 !== p01) bpts.push([wx, wy + step * 0.5]);
              if (bpts.length >= 2) {
                borderSegments.push(bpts[0][0], bpts[0][1], bpts[1][0], bpts[1][1]);
                if (bpts.length === 4) {
                  borderSegments.push(bpts[2][0], bpts[2][1], bpts[3][0], bpts[3][1]);
                }
              }
            }
          }
        }
      }
    }

    let borderPath2D = null;
    if (typeof Path2D !== 'undefined' && borderSegments.length) {
      borderPath2D = new Path2D();
      for (let i = 0; i < borderSegments.length; i += 4) {
        borderPath2D.moveTo(borderSegments[i], borderSegments[i + 1]);
        borderPath2D.lineTo(borderSegments[i + 2], borderSegments[i + 3]);
      }
    }

    const res = { borderSegments, borderPath2D, revision: terrRev };
    this.realmBorderChunkCache.set(key, res);
    return res;
  }

  getChunkVectorContours(cx, cy, sim = null) {
    const base = this._getStaticChunkVectorContours(cx, cy);
    const realm = this.getChunkRealmBorderPath(cx, cy, sim);
    return {
      coastSegments: base.coastSegments,
      countySegments: base.countySegments,
      coastPath2D: base.coastPath2D,
      countyPath2D: base.countyPath2D,
      borderSegments: realm.borderSegments,
      borderPath2D: realm.borderPath2D,
      revision: realm.revision
    };
  }

  /**
   * Draw razor-sharp anti-aliased vector borders, subtle county limits & coastlines at L2-L4 zoom using cached Path2D.
   */
  drawChunkVectorBorders(ctx, startCX, endCX, startCY, endCY, isParchment, scale, isTerrain, sim = null) {
    if (scale < 0.35) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const coastStrokeOuter = isParchment ? 'rgba(92, 118, 124, 0.28)' : 'rgba(116, 208, 224, 0.28)';
    const coastStrokeInner = isParchment ? 'rgba(46, 32, 20, 0.85)' : 'rgba(10, 18, 26, 0.88)';
    const borderStrokeOuter = isParchment ? 'rgba(138, 92, 46, 0.36)' : 'rgba(222, 190, 118, 0.38)';
    const borderStrokeInner = isParchment ? 'rgba(54, 34, 22, 0.90)' : 'rgba(12, 15, 21, 0.92)';
    const drawCounties = scale >= 0.48 && !isTerrain;
    const countyStroke = isParchment ? 'rgba(72, 54, 36, 0.28)' : 'rgba(214, 198, 158, 0.22)';

    for (let cy = startCY; cy <= endCY; cy++) {
      for (let cx = startCX; cx <= endCX; cx++) {
        const contours = this._getStaticChunkVectorContours(cx, cy);
        const realmBorders = !isTerrain ? this.getChunkRealmBorderPath(cx, cy, sim) : null;
        if (drawCounties && contours.countyPath2D) {
          ctx.save();
          ctx.strokeStyle = countyStroke;
          ctx.lineWidth = Math.max(0.8, 0.95 / scale);
          ctx.setLineDash([7 / scale, 6 / scale]);
          ctx.stroke(contours.countyPath2D);
          ctx.restore();
        }
        if (contours.coastPath2D) {
          ctx.strokeStyle = coastStrokeOuter;
          ctx.lineWidth = Math.max(4.5, 5.4 / scale);
          ctx.stroke(contours.coastPath2D);
          ctx.strokeStyle = coastStrokeInner;
          ctx.lineWidth = Math.max(1.8, 2.0 / scale);
          ctx.stroke(contours.coastPath2D);
        }
        if (realmBorders?.borderPath2D && !isTerrain) {
          ctx.strokeStyle = borderStrokeOuter;
          ctx.lineWidth = Math.max(5.5, 6.4 / scale);
          ctx.stroke(realmBorders.borderPath2D);
          ctx.strokeStyle = borderStrokeInner;
          ctx.lineWidth = Math.max(2.1, 2.3 / scale);
          ctx.stroke(realmBorders.borderPath2D);
        }
      }
    }

    ctx.restore();
  }

  /**
   * Cached 512x256 seasonal frost / spring thaw climate overlay driven by weather state.
   */
  getSeasonalClimateSurface(sim) {
    const surface = this.seasonalSurface;
    if (!surface) return null;
    const season = String(sim?.state?.weather?.season || 'Late Autumn');
    const isWinter = Boolean(sim?.state?.weather?.isWinter || /winter|freeze/i.test(season));
    const isSpring = !isWinter && /spring|thaw/i.test(season);
    if (!isWinter && !isSpring) {
      return null;
    }
    const key = `${season}:${isWinter ? 1 : 0}`;
    if (this.seasonalKey === key) return surface;
    this.seasonalKey = key;

    const sctx = surface.getContext('2d');
    const w = surface.width;
    const h = surface.height;
    sctx.clearRect(0, 0, w, h);

    const img = sctx.createImageData(w, h);
    const data = img.data;
    for (let py = 0; py < h; py++) {
      const wy = (py / h) * WORLD_HEIGHT;
      const ny = py / h;
      for (let px = 0; px < w; px++) {
        const wx = (px / w) * WORLD_WIDTH;
        const elev = sampleWorldElevation(wx, wy);
        if (elev <= 0.01) continue;
        const idx = (py * w + px) * 4;
        if (isWinter) {
          // Winter frost & high-elevation snowpack sweeping from White Spine southward
          const northWeight = Math.max(0, 1.0 - ny / 0.62);
          const frost = Math.min(1, Math.max(0, (elev - 0.14) * 1.45 + northWeight * 0.48));
          if (frost > 0.08) {
            data[idx] = 224;
            data[idx + 1] = 236;
            data[idx + 2] = 248;
            data[idx + 3] = Math.round(frost * 92);
          }
        } else if (isSpring && elev < 0.36) {
          // Soft vernal meadow warmth in fertile lowlands
          const low = 1.0 - elev / 0.36;
          data[idx] = 74;
          data[idx + 1] = 132;
          data[idx + 2] = 68;
          data[idx + 3] = Math.round(low * 34);
        }
      }
    }
    sctx.putImageData(img, 0, 0);
    return surface;
  }

  /**
   * Pre-bake a single 256×256 micro-PBR biome chunk once (meadow base + feathered
   * snow/rock/marsh/forest blend) into an LRU OffscreenCanvas so per-frame L3/L4
   * rendering executes only a single ctx.drawImage() with zero createPattern/clip/soft-light cost.
   */
  getOrBakeMicroChunk(cx, cy, isParchment) {
    if (cx < 0 || cx >= CHUNKS_X || cy < 0 || cy >= CHUNKS_Y) return null;
    const key = `${cx}:${cy}:${isParchment ? 1 : 0}`;
    if (this.microChunkCache.has(key)) {
      const hit = this.microChunkCache.get(key);
      this.microChunkCache.delete(key);
      this.microChunkCache.set(key, hit);
      return hit;
    }

    const meadow = this.getMicroTexture('meadow');
    const rock = this.getMicroTexture('rock');
    const forest = this.getMicroTexture('forest');
    const marsh = this.getMicroTexture('marsh');
    const snow = this.getMicroTexture('snow');
    if (!meadow && !rock && !forest) return null;

    if (this.microChunkCache.size >= this.maxMicroChunks) {
      const oldest = this.microChunkCache.keys().next().value;
      this.microChunkCache.delete(oldest);
    }

    const size = 256;
    const surface = create2DSurface(size, size);
    if (!surface) return null;
    const mctx = surface.getContext('2d');
    mctx.clearRect(0, 0, size, size);

    const drawTiled = (tex, alpha) => {
      if (!tex || !tex.complete || tex.naturalWidth <= 0) return;
      mctx.save();
      mctx.globalAlpha = alpha;
      mctx.drawImage(tex, 0, 0, size, size);
      mctx.restore();
    };

    const wx = (cx + 0.5) * CHUNK_SIZE;
    const wy = (cy + 0.5) * CHUNK_SIZE;
    const elev = sampleWorldElevation(wx, wy);

    if (elev < 0.02) {
      this.microChunkCache.set(key, null);
      return null;
    }

    // 1. Base meadow/earth micro-grain
    if (meadow) drawTiled(meadow, isParchment ? 0.55 : 0.85);

    // 2. Feathered biome accent (snow / alpine rock / marsh / forest)
    const moist = sampleWorldMoisture(wx, wy);
    let accent = null;
    if (elev > 0.60 && snow) accent = snow;
    else if (elev > 0.34 && rock) accent = rock;
    else if (wx > 6900 && wx < 8100 && wy > 4300 && wy < 5100 && marsh) accent = marsh;
    else if (moist > 0.55 && forest) accent = forest;

    if (accent) {
      mctx.save();
      mctx.beginPath();
      mctx.arc(size * 0.5, size * 0.5, size * 0.48, 0, Math.PI * 2);
      mctx.clip();
      drawTiled(accent, isParchment ? 0.42 : 0.72);
      mctx.restore();
    }

    this.microChunkCache.set(key, surface);
    return surface;
  }

  /**
   * Draw pre-baked micro-PBR biome chunks across the visible viewport (scale >= 0.70).
   * Zero per-frame createPattern, DOMMatrix, circular clip, or soft-light compositing.
   */
  drawVisibleMicroDetail(ctx, minWX, minWY, maxWX, maxWY, startCX, endCX, startCY, endCY, scale, isParchment) {
    if (scale < 0.70) return;
    const alpha = Math.min(0.24, Math.max(0.10, (scale - 0.65) * 0.14));

    ctx.save();
    ctx.globalAlpha = isParchment ? alpha * 0.55 : alpha;
    for (let cy = startCY; cy <= endCY; cy++) {
      for (let cx = startCX; cx <= endCX; cx++) {
        const surf = this.getOrBakeMicroChunk(cx, cy, isParchment);
        if (surf) {
          ctx.drawImage(surf, cx * CHUNK_SIZE, cy * CHUNK_SIZE, CHUNK_SIZE, CHUNK_SIZE);
        }
      }
    }
    ctx.restore();
  }

  getOrBakeChunk(cx, cy, lens, sim) {
    if (cx < 0 || cx >= CHUNKS_X || cy < 0 || cy >= CHUNKS_Y) return null;
    const key = `${cx}:${cy}:${lens}`;
    if (this.chunkCache.has(key)) {
      const hit = this.chunkCache.get(key);
      this.chunkCache.delete(key);
      this.chunkCache.set(key, hit);
      return hit;
    }

    if (this.chunkCache.size >= this.maxCachedChunks) {
      const oldestKey = this.chunkCache.keys().next().value;
      this.chunkCache.delete(oldestKey);
    }

    const size = this.chunkRenderSize;
    const surface = create2DSurface(size, size);
    if (!surface) return null;

    const ctx = surface.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const bucket = this.world.chunks[cy * CHUNKS_X + cx];
    const scale = size / CHUNK_SIZE;
    const worldX0 = cx * CHUNK_SIZE;
    const worldY0 = cy * CHUNK_SIZE;

    const isParchment = lens === 'parchment_atlas';
    if (lens !== 'locations_24k' && this.hasReliefPlates('relief-color')) {
      this.chunkCache.set(key, null);
      return null;
    }
    ctx.strokeStyle = isParchment ? 'rgba(64, 46, 26, 0.20)' : 'rgba(238, 222, 186, 0.14)';
    ctx.fillStyle = isParchment ? 'rgba(64, 46, 26, 0.30)' : 'rgba(244, 228, 192, 0.24)';
    ctx.lineWidth = 0.85;
    for (let i = 0; i < bucket.length; i++) {
      const id = bucket[i];
      if (this.world.locClass[id] === LOCATION_CLASS.WATER) continue;
      const lx = (this.world.locX[id] - worldX0) * scale;
      const ly = (this.world.locY[id] - worldY0) * scale;
      ctx.beginPath();
      ctx.arc(lx, ly, 4.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lx, ly, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    this.chunkCache.set(key, surface);
    return surface;
  }
}
