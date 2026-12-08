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

import { POLITIES } from './canon-data.js';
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
  getPolityIndexById
} from './world-scale-manifest.js';

export const RELIEF_PLATE_GRID = Object.freeze({ cols: 4, rows: 2 });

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
  'courier-rider': './assets/sprites/architectural/courier-rider.png'
});

export const BATTLEFIELD_PLATE_PATHS = Object.freeze({
  frostgate_pass: './assets/battlefields/frostgate-pass.webp',
  blackfen_bridge: './assets/battlefields/blackfen-bridge.webp',
  valedorn_field: './assets/battlefields/valedorn-field.webp',
  walled_siege: './assets/battlefields/walled-siege.webp'
});

// Keyed by stable polity string ID (zero fragile positional assumptions)
const POLITY_RGB_BY_ID = Object.freeze({
  garamov_domain: [208, 168, 88],  // burnished gold
  garam:          [84, 126, 156],  // northern steel-blue
  valedorn:       [172, 68, 72],   // royal crimson
  ashen:          [168, 92, 58],   // volcanic ochre-red
  steppe:         [184, 140, 68],  // sun-bronze
  avarran:        [86, 118, 158],  // highland cobalt
  ordel:          [66, 134, 128],  // river emerald-teal
  skeld:          [62, 112, 132],  // maritime slate
  thornwald:      [76, 122, 72],   // deep sylvan green
  veyrmark:       [124, 88, 168],  // alder plum-violet
  lumenhold:      [204, 148, 44],  // sacred lantern amber
  marcher:        [96, 136, 66],   // olive march-green
  hollow_crown:   [136, 64, 98]    // obsidian magenta-ash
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
    this.sprites = {};
    this.archSprites = {};
    this.battlePlates = {};
    this.reliefPlates = { 'relief-color': [], 'relief-shade': [] };
    this.assetsLoaded = false;

    // 1024 x 512 24-bit RGB Color-ID hit-test buffer (< 0.001 ms O(1) lookup)
    this.idMapW = 1024;
    this.idMapH = 512;
    this.idBuffer = new Uint32Array(this.idMapW * this.idMapH);
    this.polityMask = new Int8Array(this.idMapW * this.idMapH);
    this.elevMask = new Uint8Array(this.idMapW * this.idMapH); // 1 = land, 0 = sea
    this.bakeColorIdBuffer();

    // Global 1024 x 512 fallback overview + crisp 2048 x 1024 L3/L4 inner-edge political/lens overlay
    this.overviewW = 1024;
    this.overviewH = 512;
    this.overviewCanvas = create2DSurface(this.overviewW, this.overviewH);
    this.overviewKey = '';

    this.polityOverlayW = 2048;
    this.polityOverlayH = 1024;
    this.polityOverlayCanvas = create2DSurface(this.polityOverlayW, this.polityOverlayH);
    this.polityOverlayKey = '';

    this.preloadStaticAssets();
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

    for (const [key, url] of Object.entries(BATTLEFIELD_PLATE_PATHS)) {
      pending++;
      const img = new Image();
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      this.battlePlates[key] = img;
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

  /**
   * Draw visible 4K (4096x2048) Blender relief WebP plates directly in world space.
   * Returns true if plates are ready and drawn, false while fallback overview should render.
   */
  drawReliefPlates(ctx, pass = 'relief-color', minWX = 0, minWY = 0, maxWX = WORLD_WIDTH, maxWY = WORLD_HEIGHT) {
    if (!this.hasReliefPlates(pass)) return false;
    const grid = this.reliefPlates[pass];
    const tileW = WORLD_WIDTH / RELIEF_PLATE_GRID.cols;
    const tileH = WORLD_HEIGHT / RELIEF_PLATE_GRID.rows;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let r = 0; r < RELIEF_PLATE_GRID.rows; r++) {
      const y0 = r * tileH;
      if (y0 + tileH < minWY || y0 > maxWY) continue;
      for (let c = 0; c < RELIEF_PLATE_GRID.cols; c++) {
        const x0 = c * tileW;
        if (x0 + tileW < minWX || x0 > maxWX) continue;
        const img = grid[r][c];
        // Slight 2-world-unit overlap on interior seams avoids sub-pixel alpha hairline gaps
        ctx.drawImage(img, x0 - 1, y0 - 1, tileW + 2, tileH + 2);
      }
    }
    ctx.restore();
    return true;
  }

  invalidateChunks() {
    this.chunkCache.clear();
    this.overviewKey = '';
    this.polityOverlayKey = '';
  }

  bakeColorIdBuffer() {
    const cols = 200;
    const rows = 120;
    const { locX, locY, totalLocations, settlementByLocId } = this.world;

    for (let py = 0; py < this.idMapH; py++) {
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
  }

  lookupLocationIdAtWorld(worldX, worldY) {
    const px = Math.max(0, Math.min(this.idMapW - 1, Math.floor((worldX / WORLD_WIDTH) * this.idMapW)));
    const py = Math.max(0, Math.min(this.idMapH - 1, Math.floor((worldY / WORLD_HEIGHT) * this.idMapH)));
    const code = this.idBuffer[py * this.idMapW + px];
    if (!code) return -1;
    const r = (code >> 16) & 0xff;
    const g = (code >> 8) & 0xff;
    const b = code & 0xff;
    return decodeRGBToLocationId(r, g, b);
  }

  resolveLocationRGB(locId, lens, sim) {
    if (locId < 0) return [90, 86, 74];
    const { locPolity, locTerrain, locSupply, locUnrest, locWeather, locX, locY } = this.world;
    const pIdx = locPolity[locId];
    const pol = POLITIES[pIdx] || POLITIES[0];
    const pid = pol.id;

    if (lens === 'terrain') {
      return TERRAIN_RGB[locTerrain[locId]] || [96, 112, 92];
    }
    if (lens === 'frontier_writs') {
      const permits = sim.state.politics.domainPermits;
      if (pid === 'garamov_domain') return POLITY_RGB_BY_ID.garamov_domain;
      return permits.includes(pid) ? [68, 152, 102] : [48, 54, 66];
    }
    if (lens === 'supply') {
      const sup = locSupply[locId];
      return sup > 120 ? [62, 148, 96] : sup > 60 ? [168, 134, 64] : [162, 62, 62];
    }
    if (lens === 'pops_unrest') {
      const u = locUnrest[locId];
      return u > 30 ? [174, 58, 58] : u > 15 ? [172, 126, 56] : [58, 128, 96];
    }
    if (lens === 'electors') {
      return ELECTOR_POLITY_IDS.has(pid) ? [196, 152, 68] : [46, 54, 68];
    }
    if (lens === 'weather') {
      const w = locWeather[locId];
      return w >= 2 ? [156, 198, 224] : w === 1 ? [76, 114, 146] : [82, 112, 76];
    }
    if (lens === 'trade') {
      return TRADE_HUB_POLITY_IDS.has(pid) ? [188, 146, 68] : [48, 58, 72];
    }
    if (lens === 'fog_of_war') {
      const pp = sim.state.logistics.playerParty;
      const d = Math.hypot(locX[locId] - pp.x, locY[locId] - pp.y);
      return (pid === 'garamov_domain' || d < 1650) ? getPolityRGBByIndex(pIdx) : [16, 20, 28];
    }
    return getPolityRGBByIndex(pIdx);
  }

  /**
   * High-craft CK3 / Total War 2048x1024 anti-aliased Political/Data Border Overlay.
   * Keeps 4K Blender terrain sharp underneath while computing razor-sharp L3/L4 borders
   * via fast 2x2 uniform culling + exact high-res boundary sampling on border strips.
   */
  getPoliticalOverlaySurface(lens, sim) {
    if (!this.polityOverlayCanvas) return null;
    const permitsKey = lens === 'frontier_writs' ? sim.state.politics.domainPermits.join(',') : '';
    const pp = sim.state.logistics.playerParty;
    const fogKey = lens === 'fog_of_war' ? `${Math.round(pp.x / 256)}:${Math.round(pp.y / 256)}` : '';
    const key = `${lens}|${permitsKey}|${fogKey}`;
    if (this.polityOverlayKey === key) return this.polityOverlayCanvas;
    this.polityOverlayKey = key;

    const cw = this.idMapW;
    const ch = this.idMapH;
    const w = this.polityOverlayW;
    const h = this.polityOverlayH;
    const ctx = this.polityOverlayCanvas.getContext('2d');
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    const isParchment = lens === 'parchment_atlas';
    const isTerrain = lens === 'terrain';
    const isPolitical = lens === 'political';

    // Exact 3x3 Voronoi barony + land mask evaluator at 2048x1024 for border strips
    const cols = 200;
    const rows = 120;
    const { locX, locY, locPolity, totalLocations } = this.world;

    const skeldIdx = getPolityIndexById('skeld');
    const veyrmarkIdx = getPolityIndexById('veyrmark');

    // Step 1: Build crisp 2048x1024 land & polity masks using coarse uniformity skip
    const hrLand = new Uint8Array(w * h);
    const hrPolity = new Int8Array(w * h);

    const exactSampleAt = (wx, wy) => {
      const land = sampleWorldElevation(wx, wy) >= 0 ? 1 : 0;
      const pol = land ? resolvePolityIndexAt(wx, wy) : skeldIdx;
      return { land, pol };
    };

    for (let cy = 0; cy < ch; cy++) {
      const py0 = cy * 2;
      const cRow = cy * cw;
      const yMin = Math.max(0, cy - 1);
      const yMax = Math.min(ch - 1, cy + 1);
      for (let cx = 0; cx < cw; cx++) {
        const cIdx = cRow + cx;
        const cLand = this.elevMask[cIdx];
        const cPol = this.polityMask[cIdx];
        let uniform = true;
        const xMin = Math.max(0, cx - 1);
        const xMax = Math.min(cw - 1, cx + 1);
        for (let ny = yMin; ny <= yMax && uniform; ny++) {
          const nRow = ny * cw;
          for (let nx = xMin; nx <= xMax; nx++) {
            const ni = nRow + nx;
            if (this.elevMask[ni] !== cLand || this.polityMask[ni] !== cPol) {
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
          }
        } else {
          for (let dy = 0; dy < 2; dy++) {
            const py = py0 + dy;
            const wy = ((py + 0.5) / h) * WORLD_HEIGHT;
            for (let dx = 0; dx < 2; dx++) {
              const px = cx * 2 + dx;
              const wx = ((px + 0.5) / w) * WORLD_WIDTH;
              const s = exactSampleAt(wx, wy);
              const idx = py * w + px;
              hrLand[idx] = s.land;
              hrPolity[idx] = s.pol;
            }
          }
        }
      }
    }

    // Step 2: Paint razor-sharp L3/L4 inner-edge borders, sepia coastlines & interior tint
    const locIdAtCoarse = (px, py) => {
      const code = this.idBuffer[(py >> 1) * cw + (px >> 1)];
      return code > 0 ? code - 1 : -1;
    };

    for (let py = 0; py < h; py++) {
      const rowOff = py * w;
      for (let px = 0; px < w; px++) {
        const idx = rowOff + px;
        const pOff = idx * 4;

        if (hrLand[idx] === 0) {
          if (isParchment) {
            const wave = ((py % 8 === 0) && ((px + py) % 14 < 6)) ? -14 : 0;
            data[pOff] = 198 + wave; data[pOff + 1] = 188 + wave; data[pOff + 2] = 158 + wave; data[pOff + 3] = 148;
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
          if (distBorder === 1) {
            const dashGap = pol0 === veyrmarkIdx && ((px + py) % 10 >= 6);
            if (dashGap) {
              data[pOff] = baseRGB[0]; data[pOff + 1] = baseRGB[1]; data[pOff + 2] = baseRGB[2]; data[pOff + 3] = 110;
            } else {
              data[pOff] = 48; data[pOff + 1] = 32; data[pOff + 2] = 20; data[pOff + 3] = 225;
            }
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
        const rgb = isPolitical ? getPolityRGBByIndex(pol0) : this.resolveLocationRGB(locId, lens, sim);
        if (distBorder === 1) {
          const dashGap = pol0 === veyrmarkIdx && ((px + py) % 10 >= 6);
          if (dashGap) {
            data[pOff] = Math.min(255, Math.round(rgb[0] * 1.15));
            data[pOff + 1] = Math.min(255, Math.round(rgb[1] * 1.15));
            data[pOff + 2] = Math.min(255, Math.round(rgb[2] * 1.15));
            data[pOff + 3] = 128;
          } else {
            data[pOff] = 11; data[pOff + 1] = 13; data[pOff + 2] = 17; data[pOff + 3] = 226;
          }
        } else if (distBorder === 2 || distBorder === 3) {
          data[pOff] = Math.min(255, Math.round(rgb[0] * 1.24));
          data[pOff + 1] = Math.min(255, Math.round(rgb[1] * 1.24));
          data[pOff + 2] = Math.min(255, Math.round(rgb[2] * 1.24));
          data[pOff + 3] = distBorder === 2 ? 185 : 108;
        } else {
          const interiorAlpha = isPolitical ? 46 : lens === 'locations_24k' ? 40 : lens === 'fog_of_war' && rgb[0] < 30 ? 205 : 112;
          data[pOff] = rgb[0]; data[pOff + 1] = rgb[1]; data[pOff + 2] = rgb[2]; data[pOff + 3] = interiorAlpha;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return this.polityOverlayCanvas;
  }

  /**
   * Fallback 1024x512 NW-hillshaded overview surface while 4K plates download or in headless tests.
   */
  getOverviewSurface(lens, sim) {
    if (!this.overviewCanvas) return null;
    const permitsKey = lens === 'frontier_writs' ? sim.state.politics.domainPermits.join(',') : '';
    const pp = sim.state.logistics.playerParty;
    const fogKey = lens === 'fog_of_war' ? `${Math.round(pp.x / 256)}:${Math.round(pp.y / 256)}` : '';
    const key = `${lens}|${permitsKey}|${fogKey}|${this.assetsLoaded ? 1 : 0}`;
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
          const baseRGB = this.resolveLocationRGB(locId, lens === 'parchment_atlas' ? 'political' : lens, sim);
          const shade = computeAnalyticalHillshade(wx, wy, 32);
          const moisture = sampleWorldMoisture(wx, wy);

          let r = (baseRGB[0] * 0.72 + 216 * 0.28) * shade;
          let g = (baseRGB[1] * 0.72 + 198 * 0.28) * shade;
          let b = (baseRGB[2] * 0.72 + 164 * 0.28) * shade;

          if (px > 0 && py > 0) {
            const leftLoc = this.lookupLocationIdAtWorld(wx - 16, wy);
            const topLoc = this.lookupLocationIdAtWorld(wx, wy - 16);
            const p0 = this.world.locPolity[locId];
            if ((leftLoc >= 0 && this.world.locPolity[leftLoc] !== p0) ||
                (topLoc >= 0 && this.world.locPolity[topLoc] !== p0)) {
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
      this.chunkCache.set(key, surface);
      return surface;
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
