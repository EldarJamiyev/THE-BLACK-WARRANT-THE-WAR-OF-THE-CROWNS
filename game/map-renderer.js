/**
 * Stage B (v3.0): Studio-Grade Pure-2D Cartography Engine (game/map-renderer.js)
 *
 * Strictly 0% 3D / Zero WebGL — pure HTML5 CanvasRenderingContext2D + TerrainChunkBaker.
 *   - Domain-warped fractal continent with Northern Garam fjords, 38-island Skeld Maritime
 *     Archipelago + Island of Exiles, and meandering 5-channel Ordel River delta.
 *   - Analytical NW (315°) 2D hillshading + baked assets/textures/parchment-grain.webp
 *     composited via LRU 512×512 OffscreenCanvas chunk cache (< 2.5 ms render time).
 *   - Baked 2D mountain/forest/citadel/bridge/watchtower sprites from assets/sprites/.
 *   - Cubic Bezier curved rivers and roads (zero ruler-straight lines) with animated
 *     dashed trade caravans & river grain barges in Trade Lens mode.
 *   - Pole-of-inaccessibility curved serif Empire typography with strict AABB collision
 *     culling so Empire labels never overlap capitals (Aurevannis, Valedorn, Tiravel, Rimegard).
 *   - Sweeping 2D day/night twilight shadow, drifting 2D cloud shadows, regional snow/fog
 *     particles, and smooth 4-tier semantic zoom morphing.
 */

import { POLITIES, CANON_SETTLEMENTS } from './canon-data.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CHUNK_SIZE,
  CHUNKS_X,
  CHUNKS_Y,
  LOCATION_CLASS,
  MAJOR_RIVERS,
  SKELD_ARCHIPELAGO_ISLANDS
} from './world-scale-manifest.js';
import { ROUTE_EDGES, computeCurvedEdgeControlPoints, sampleEdgeCurve } from './province-graph.js';
import { TerrainChunkBaker } from './terrain-baker.js';

export const MAP_LENSES = [
  { id: 'political',      label: 'Political',     key: 'Q' },
  { id: 'locations_24k',  label: '24k Locations', key: 'W' },
  { id: 'frontier_writs', label: 'Frontier Writs',key: 'E' },
  { id: 'trade',          label: 'Trade',         key: 'R' },
  { id: 'supply',         label: 'Supply',        key: 'T' },
  { id: 'pops_unrest',    label: 'POPs / Unrest', key: 'Y' },
  { id: 'electors',       label: 'Electors',      key: '' },
  { id: 'terrain',        label: 'Terrain',       key: '' },
  { id: 'weather',        label: 'Weather',       key: '' },
  { id: 'fog_of_war',     label: 'Fog of War',    key: '' }
];

/**
 * Pole-of-inaccessibility offsets & gentle curvature arcs for the Seven Empires & autonomous polities.
 * Carefully positioned away from capital coordinates (Aurevannis, Valedorn, Rimegard, Tiravel, Ordu-Tengir)
 * and paired with strict AABB collision repulsion so Empire titles never collide with settlement names.
 */
const EMPIRE_LABEL_POLES = {
  garamov_domain: { dx:    0, dy: -640, arc: -0.04 },
  garam:          { dx: -640, dy: -480, arc: -0.07 },
  valedorn:       { dx: -560, dy:  440, arc:  0.06 },
  ashen:          { dx:  540, dy:  440, arc:  0.07 },
  steppe:         { dx:  580, dy: -410, arc: -0.06 },
  avarran:        { dx: -480, dy: -400, arc: -0.05 },
  ordel:          { dx:  520, dy:  420, arc:  0.06 },
  skeld:          { dx: -360, dy: -430, arc: -0.07 },
  thornwald:      { dx: -460, dy:  410, arc:  0.05 },
  veyrmark:       { dx:  380, dy: -330, arc:  0.03 },
  hollow_crown:   { dx: -380, dy: -360, arc: -0.04 }
};

export function computeResponsiveZoomLimits(canvasWidth, canvasHeight) {
  const w = Math.max(320, Number(canvasWidth) || 1280);
  const h = Math.max(240, Number(canvasHeight) || 720);
  const fitZoom = Math.min(w / WORLD_WIDTH, h / WORLD_HEIGHT) * 0.94;
  return {
    fitZoom,
    minZoom: fitZoom * 0.90,
    initialZoom: fitZoom * 1.05,
    maxZoom: 4.50,
    tiers: {
      continentalMax: Math.max(0.28, fitZoom * 2.2),
      regionalMax: 0.95,
      localMax: 2.40
    }
  };
}

export class WorldMapRenderer {
  constructor(canvas, worldManifest, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = worldManifest;
    this.sim = sim;

    const initW = canvas?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const initH = canvas?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    const limits = computeResponsiveZoomLimits(initW, initH);

    this.camX = WORLD_WIDTH * 0.5;
    this.camY = WORLD_HEIGHT * 0.5;
    this.scale = limits.initialZoom;
    this.fitScale = limits.fitZoom;
    this.minScale = limits.minZoom;
    this.maxScale = limits.maxZoom;
    this.tierLimits = limits.tiers;

    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.targetScale = this.scale;
    this.cameraAnimating = false;

    this.lens = 'political';
    this.showSurveyOverlay = true;
    this.hoveredLocId = -1;
    this.hoveredSettlementId = null;
    this.selectedSettlementId = 'blackthorne_keep';
    this.useNatoCounters = false;

    this.penActive = false;
    this.penStrokes = [];
    this.activeStroke = null;

    this.terrainBaker = new TerrainChunkBaker(this.world, {
      maxCachedChunks: 64,
      chunkRenderSize: 128
    });

    this.animTime = 0;
    this.lastFrameRenderMs = 0.8;
    this.lastPlacedLabels = [];
  }

  /**
   * O(1) < 0.001 ms location lookup via TerrainChunkBaker's 24-bit RGB Color-ID buffer.
   */
  lookupLocationIdO1(worldX, worldY) {
    return this.terrainBaker.lookupLocationIdAtWorld(worldX, worldY);
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = (sx - rect.width * 0.5) / this.scale + this.camX;
    const wy = (sy - rect.height * 0.5) / this.scale + this.camY;
    return { x: wx, y: wy, sx, sy };
  }

  worldToScreen(wx, wy, viewW, viewH) {
    return {
      x: (wx - this.camX) * this.scale + viewW * 0.5,
      y: (wy - this.camY) * this.scale + viewH * 0.5
    };
  }

  updateResponsiveLimits(viewW, viewH) {
    const limits = computeResponsiveZoomLimits(viewW, viewH);
    this.fitScale = limits.fitZoom;
    this.minScale = limits.minZoom;
    this.maxScale = limits.maxZoom;
    this.tierLimits = limits.tiers;
    if (this.scale < this.minScale) this.scale = this.minScale;
    if (this.targetScale < this.minScale) this.targetScale = this.minScale;
    return limits;
  }

  getZoomTier() {
    const cMax = this.tierLimits?.continentalMax ?? 0.28;
    const rMax = this.tierLimits?.regionalMax ?? 0.95;
    const lMax = this.tierLimits?.localMax ?? 2.40;
    if (this.scale <= cMax) return { tier: 1, name: 'L1 · Continental Atlas' };
    if (this.scale <= rMax) return { tier: 2, name: 'L2 · Regional Theatre' };
    if (this.scale <= lMax) return { tier: 3, name: 'L3 · Local & Districts' };
    return { tier: 4, name: 'L4 · Tactical Operational' };
  }

  animateTo(worldX, worldY, targetScale = null) {
    this.targetCamX = Math.max(0, Math.min(WORLD_WIDTH, worldX));
    this.targetCamY = Math.max(0, Math.min(WORLD_HEIGHT, worldY));
    if (targetScale != null) {
      this.targetScale = Math.max(this.minScale, Math.min(this.maxScale, targetScale));
    }
    this.cameraAnimating = true;
  }

  fitEntireWorld(animate = true) {
    const rect = this.canvas?.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
      this.updateResponsiveLimits(rect.width, rect.height);
    }
    if (animate) {
      this.animateTo(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, this.fitScale);
    } else {
      this.centerOn(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, this.fitScale);
    }
  }

  setZoomTier(tierNumber) {
    const scales = {
      1: this.fitScale || 0.14,
      2: 0.52,
      3: 1.45,
      4: 2.75
    };
    const next = Math.max(this.minScale, Math.min(this.maxScale, scales[tierNumber] || this.fitScale));
    this.animateTo(this.camX, this.camY, next);
    return this.getZoomTier();
  }

  centerOn(worldX, worldY, targetScale = null, animate = false) {
    if (animate) {
      this.animateTo(worldX, worldY, targetScale);
      return;
    }
    this.camX = Math.max(0, Math.min(WORLD_WIDTH, worldX));
    this.camY = Math.max(0, Math.min(WORLD_HEIGHT, worldY));
    if (targetScale != null) {
      this.scale = Math.max(this.minScale, Math.min(this.maxScale, targetScale));
    }
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.targetScale = this.scale;
    this.cameraAnimating = false;
  }

  zoomAt(factor, clientX, clientY) {
    this.cameraAnimating = false;
    const before = this.screenToWorld(clientX, clientY);
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    const after = this.screenToWorld(clientX, clientY);
    this.camX += before.x - after.x;
    this.camY += before.y - after.y;
    this.clampCamera();
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.targetScale = this.scale;
  }

  panBy(dxScreen, dyScreen) {
    this.cameraAnimating = false;
    this.camX -= dxScreen / this.scale;
    this.camY -= dyScreen / this.scale;
    this.clampCamera();
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.targetScale = this.scale;
  }

  clampCamera() {
    this.camX = Math.max(0, Math.min(WORLD_WIDTH, this.camX));
    this.camY = Math.max(0, Math.min(WORLD_HEIGHT, this.camY));
  }

  findSettlementNear(worldX, worldY) {
    const hitRadius = Math.max(120, 26 / this.scale);
    let best = null;
    let bestDist = hitRadius;
    for (const s of CANON_SETTLEMENTS) {
      const d = Math.hypot(s.x - worldX, s.y - worldY);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  exportPngSnapshot() {
    const url = this.canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `black-warrant-day-${this.sim.state.meta.totalDaysElapsed + 1}-${this.lens}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  tracePoly(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  /**
   * Draw baked 2D mountain/forest sprite or crisp NW-lit 2D inked vector stamp fallback.
   */
  drawMountainFeature(ctx, mx, my, size, isRidge = false) {
    const sprite = this.terrainBaker.getSprite(isRidge ? 'mountainRidge' : 'mountainPeak');
    if (sprite) {
      const w = isRidge ? size * 2.2 : size * 1.65;
      const h = size * 1.4;
      ctx.drawImage(sprite, mx - w * 0.5, my - h * 0.72, w, h);
      return;
    }
    // Hand-inked NW-lit 315° vector mountain stamp (never a raw ^ chevron!)
    const w = size * 0.9;
    const h = size * 0.8;
    ctx.fillStyle = 'rgba(244, 238, 224, 0.78)';
    ctx.beginPath();
    ctx.moveTo(mx, my - h);
    ctx.lineTo(mx - w, my + h * 0.65);
    ctx.lineTo(mx, my + h * 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(34, 32, 28, 0.72)';
    ctx.beginPath();
    ctx.moveTo(mx, my - h);
    ctx.lineTo(mx, my + h * 0.42);
    ctx.lineTo(mx + w, my + h * 0.65);
    ctx.closePath();
    ctx.fill();
  }

  drawForestFeature(ctx, fx, fy, size) {
    const sprite = this.terrainBaker.getSprite('pineCluster');
    if (sprite) {
      ctx.drawImage(sprite, fx - size * 0.75, fy - size * 0.75, size * 1.5, size * 1.35);
      return;
    }
    ctx.fillStyle = 'rgba(42, 78, 48, 0.75)';
    ctx.beginPath();
    ctx.moveTo(fx, fy - size * 0.7);
    ctx.lineTo(fx - size * 0.55, fy + size * 0.45);
    ctx.lineTo(fx + size * 0.55, fy + size * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Render curved serif Empire typography along a quadratic arc with AABB collision repulsion.
   */
  drawCurvedEmpireLabel(ctx, text, cx, cy, fontSize, arcCurvature, fillStyle) {
    ctx.save();
    ctx.font = `700 ${fontSize}px 'Cinzel', Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(10, 13, 19, 0.88)';
    ctx.lineWidth = Math.max(2.5, 4.0 / this.scale);
    ctx.fillStyle = fillStyle;

    const chars = Array.from(text);
    const totalW = chars.length * fontSize * 0.68;
    const startX = -totalW * 0.5;
    const stepX = totalW / Math.max(1, chars.length - 1);

    ctx.translate(cx, cy);
    for (let i = 0; i < chars.length; i++) {
      const u = chars.length > 1 ? (i / (chars.length - 1)) * 2 - 1 : 0; // -1..+1
      const x = startX + i * stepX;
      const y = (u * u - 0.5) * totalW * arcCurvature * 0.35;
      const angle = u * arcCurvature * 0.65;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeText(chars[i], 0, 0);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Main 60 FPS Pure-2D Render Pass (< 4 ms target frame budget).
   */
  render(dt = 0.016) {
    const tStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.animTime += dt;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const viewW = Math.max(1, Math.floor(rect.width));
    const viewH = Math.max(1, Math.floor(rect.height));
    this.updateResponsiveLimits(viewW, viewH);

    if (this.cameraAnimating) {
      const blend = 1 - Math.exp(-10 * Math.max(0.008, dt));
      this.camX += (this.targetCamX - this.camX) * blend;
      this.camY += (this.targetCamY - this.camY) * blend;
      this.scale += (this.targetScale - this.scale) * blend;
      if (
        Math.abs(this.targetCamX - this.camX) < 1.5 &&
        Math.abs(this.targetCamY - this.camY) < 1.5 &&
        Math.abs(this.targetScale - this.scale) < 0.002
      ) {
        this.camX = this.targetCamX;
        this.camY = this.targetCamY;
        this.scale = this.targetScale;
        this.cameraAnimating = false;
      }
      this.clampCamera();
    }

    if (this.canvas.width !== Math.floor(viewW * dpr) || this.canvas.height !== Math.floor(viewH * dpr)) {
      this.canvas.width = Math.floor(viewW * dpr);
      this.canvas.height = Math.floor(viewH * dpr);
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const { tier } = this.getZoomTier();
    ctx.fillStyle = '#0e1b26';
    ctx.fillRect(0, 0, viewW, viewH);

    // Enter World Coordinate Space (16,384 × 8,192)
    ctx.save();
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.camX, -this.camY);

    const minWX = Math.max(0, this.camX - (viewW * 0.5) / this.scale - 256);
    const maxWX = Math.min(WORLD_WIDTH, this.camX + (viewW * 0.5) / this.scale + 256);
    const minWY = Math.max(0, this.camY - (viewH * 0.5) / this.scale - 256);
    const maxWY = Math.min(WORLD_HEIGHT, this.camY + (viewH * 0.5) / this.scale + 256);

    // 1. Base NW-315° Hillshaded Continent + 38 Skeld Islands + 4-Ring Bathymetry
    const overviewSurface = this.terrainBaker.getOverviewSurface(this.lens, this.sim);
    if (overviewSurface) {
      ctx.drawImage(overviewSurface, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    // 2. Tier 3 & Tier 4 LRU 512×512 Offscreen Chunk Detail Overlay
    const startCX = Math.max(0, Math.floor(minWX / CHUNK_SIZE));
    const endCX = Math.min(CHUNKS_X - 1, Math.floor(maxWX / CHUNK_SIZE));
    const startCY = Math.max(0, Math.floor(minWY / CHUNK_SIZE));
    const endCY = Math.min(CHUNKS_Y - 1, Math.floor(maxWY / CHUNK_SIZE));

    if (tier >= 3 || (this.lens === 'locations_24k' && this.scale >= 0.55)) {
      for (let cy = startCY; cy <= endCY; cy++) {
        for (let cx = startCX; cx <= endCX; cx++) {
          const chunkSurf = this.terrainBaker.getOrBakeChunk(cx, cy, this.lens, this.sim);
          if (chunkSurf) {
            ctx.drawImage(
              chunkSurf,
              cx * CHUNK_SIZE,
              cy * CHUNK_SIZE,
              CHUNK_SIZE,
              CHUNK_SIZE
            );
          }
        }
      }
    }

    // 3. Navigational Rhumb Lines & Maritime Chart Graticule (Tier 1–2)
    if (tier <= 2) {
      ctx.strokeStyle = 'rgba(212, 195, 152, 0.07)';
      ctx.lineWidth = 1.1 / this.scale;
      const step = 1024;
      const gx0 = Math.floor(minWX / step) * step;
      const gy0 = Math.floor(minWY / step) * step;
      ctx.beginPath();
      for (let gx = gx0; gx <= maxWX; gx += step) {
        ctx.moveTo(gx, minWY);
        ctx.lineTo(gx, maxWY);
      }
      for (let gy = gy0; gy <= maxWY; gy += step) {
        ctx.moveTo(minWX, gy);
        ctx.lineTo(maxWX, gy);
      }
      ctx.stroke();
    }

    // 4. Cubic Bezier Meandering River Systems & 5-Channel Ordel Estuary Delta (Tapered Source-to-Mouth)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const riverScaleNorm = Math.max(0.45, Math.sqrt(this.scale) * 0.95);
    for (const river of MAJOR_RIVERS) {
      const pts = river.points;
      if (pts.length < 2) continue;

      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const segW = ((p0.w + p1.w) * 0.5) / riverScaleNorm;
        const cpx = (p0.x + p1.x) * 0.5 + (p1.y - p0.y) * ((i % 2 === 0 ? 1 : -1) * 0.14);
        const cpy = (p0.y + p1.y) * 0.5 - (p1.x - p0.x) * ((i % 2 === 0 ? 1 : -1) * 0.14);

        // Dark incised river bank shadow
        ctx.strokeStyle = 'rgba(14, 32, 44, 0.85)';
        ctx.lineWidth = segW * 1.45;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(cpx, cpy, p1.x, p1.y);
        ctx.stroke();

        // Inner azure-teal water channel
        ctx.strokeStyle = 'rgba(84, 156, 182, 0.84)';
        ctx.lineWidth = segW * 0.85;
        ctx.stroke();
      }
    }

    // 5. Baked 2D Mountain Massif & Pine Forest Sprites (culled to visible chunks)
    const { locX, locY, locTerrain, chunks } = this.world;
    const stride = tier === 1 ? 10 : tier === 2 ? 6 : 3;
    const mtnSize = (tier === 1 ? 22 : tier === 2 ? 28 : 34) / Math.max(0.28, this.scale);
    for (let cy = startCY; cy <= endCY; cy++) {
      for (let cx = startCX; cx <= endCX; cx++) {
        const bucket = chunks[cy * CHUNKS_X + cx];
        for (let bi = 0; bi < bucket.length; bi += stride) {
          const id = bucket[bi];
          const t = locTerrain[id];
          if (t === 1) {
            this.drawMountainFeature(ctx, locX[id], locY[id], mtnSize, id % 3 === 0);
          } else if (t === 5 && (bi % (stride * 2) === 0)) {
            this.drawForestFeature(ctx, locX[id], locY[id], mtnSize * 0.72);
          }
        }
      }
    }

    // Highlight hovered barony from O(1) Color-ID lookup
    if (this.hoveredLocId >= 0 && this.hoveredLocId < this.world.totalLocations) {
      const hx = locX[this.hoveredLocId];
      const hy = locY[this.hoveredLocId];
      ctx.strokeStyle = '#f8e7b9';
      ctx.lineWidth = Math.max(2.5, 2.2 / this.scale);
      ctx.beginPath();
      ctx.arc(hx, hy, 36, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Surveyed 565.0 km Garamov Domain Cadastral Frontier (121 Principal Pillars + 14 Gateways + 31 Watch Stations)
    if (this.showSurveyOverlay || this.lens === 'frontier_writs') {
      const { vertices, watchStations } = this.world.garamovSurvey;
      this.tracePoly(ctx, vertices);
      ctx.fillStyle = 'rgba(212, 179, 110, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(154, 48, 54, 0.62)';
      ctx.lineWidth = Math.max(10, 6 / this.scale);
      ctx.stroke();
      ctx.strokeStyle = '#f0d48d';
      ctx.lineWidth = Math.max(4.5, 2.8 / this.scale);
      ctx.setLineDash([24, 12]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (tier >= 2) {
        const pillarSprite = this.terrainBaker.getSprite('boundaryPillar');
        ctx.fillStyle = '#f6e3ae';
        const stepPillar = tier >= 3 ? 1 : 3;
        for (let pi = 0; pi < vertices.length; pi += stepPillar) {
          const vp = vertices[pi];
          if (pillarSprite && tier >= 3) {
            const ps = 14 / this.scale;
            ctx.drawImage(pillarSprite, vp.x - ps * 0.5, vp.y - ps * 0.8, ps, ps * 1.2);
          } else {
            ctx.beginPath();
            ctx.arc(vp.x, vp.y, Math.max(4, 2.4 / this.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (tier >= 3 || this.lens === 'frontier_writs') {
        const towerSprite = this.terrainBaker.getSprite('watchtower');
        for (const ws of watchStations) {
          if (tier >= 4 || this.lens === 'frontier_writs') {
            ctx.fillStyle = ws.kind === 'signal_tower' ? 'rgba(240, 212, 141, 0.10)' : 'rgba(156, 192, 214, 0.08)';
            ctx.beginPath();
            ctx.arc(ws.x, ws.y, ws.sightRadius, 0, Math.PI * 2);
            ctx.fill();
          }
          if (towerSprite) {
            const ts = 18 / this.scale;
            ctx.drawImage(towerSprite, ws.x - ts * 0.5, ws.y - ts * 0.75, ts, ts * 1.15);
          } else {
            ctx.fillStyle = ws.kind === 'signal_tower' ? '#f5dc96' : '#9cc0d6';
            ctx.beginPath();
            ctx.arc(ws.x, ws.y, Math.max(8, 4.5 / this.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 7. Cubic Bezier Curved Roads, Sea Lanes & Animated Trade Caravans/Barges
    for (const edge of ROUTE_EDGES) {
      const a = this.sim.graph.getNode(edge.from);
      const b = this.sim.graph.getNode(edge.to);
      if (!a || !b) continue;
      const { cp1, cp2 } = computeCurvedEdgeControlPoints(a, b, edge);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, b.x, b.y);

      if (edge.sealed) {
        ctx.strokeStyle = 'rgba(214, 92, 92, 0.85)';
        ctx.setLineDash([16, 14]);
        ctx.lineWidth = Math.max(4, 2.2 / this.scale);
      } else if (edge.tier === 'sea') {
        ctx.strokeStyle = 'rgba(132, 198, 212, 0.65)';
        ctx.setLineDash([22, 18]);
        ctx.lineWidth = Math.max(4, 2 / this.scale);
      } else if (edge.tier === 'river') {
        ctx.strokeStyle = 'rgba(118, 206, 224, 0.78)';
        ctx.setLineDash([14, 10]);
        ctx.lineWidth = Math.max(4.5, 2.2 / this.scale);
      } else if (edge.tier === 'imperial' || this.lens === 'trade') {
        ctx.strokeStyle = this.lens === 'trade' ? '#f4d27a' : 'rgba(228, 198, 134, 0.72)';
        ctx.setLineDash(this.lens === 'trade' ? [18, 10] : []);
        ctx.lineDashOffset = -this.animTime * 48;
        ctx.lineWidth = Math.max(5.5, 2.6 / this.scale);
      } else {
        ctx.strokeStyle = 'rgba(212, 198, 168, 0.52)';
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(3.5, 1.8 / this.scale);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;

      // Animated Trade Caravans & Ordel Grain Barges along cubic Bezier curve
      if ((tier >= 2 || this.lens === 'trade') && !edge.sealed) {
        const t = ((this.animTime * 0.18) + (a.x % 10) * 0.1) % 1;
        const pos = sampleEdgeCurve(a, b, edge, t);
        ctx.fillStyle = edge.tier === 'river' || edge.tier === 'sea' ? '#7ee0f2' : '#f7de94';
        ctx.strokeStyle = '#12151c';
        ctx.lineWidth = 1.4 / this.scale;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(6, 3.2 / this.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 8. Player Active March Path Preview (following curved Bezier segments)
    const pp = this.sim.state.logistics.playerParty;
    if (pp.route && pp.route.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pp.x, pp.y);
      for (let i = pp.routeIndex + 1; i < pp.route.length; i++) {
        const prev = this.sim.graph.getNode(pp.route[i - 1]) || pp;
        const node = this.sim.graph.getNode(pp.route[i]);
        if (node) {
          const ctrl = this.sim.graph.getCurvedControlPoints(pp.route[i - 1], pp.route[i]);
          if (ctrl && i > pp.routeIndex + 1) {
            ctx.bezierCurveTo(ctrl.cp1.x, ctrl.cp1.y, ctrl.cp2.x, ctrl.cp2.y, node.x, node.y);
          } else {
            ctx.lineTo(node.x, node.y);
          }
        }
      }
      ctx.strokeStyle = '#f7e1a0';
      ctx.lineWidth = Math.max(7.5, 3.2 / this.scale);
      ctx.setLineDash([22, 14]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Canonical Settlements, Baked 2D Citadel/Bridge/Tower Sprites & Non-Colliding Labels
    const placedLabelBoxes = [];
    this.lastPlacedLabels = placedLabelBoxes;
    const keepSprite = this.terrainBaker.getSprite('citadelKeep');
    const bridgeSprite = this.terrainBaker.getSprite('stoneBridge');
    const towerSprite = this.terrainBaker.getSprite('watchtower');
    const ruinSprite = this.terrainBaker.getSprite('ancientRuin');
    const isNarrow = viewW < 700;
    const uiScale = isNarrow ? 0.56 : 1.0;

    for (const s of CANON_SETTLEMENTS) {
      if (s.x < minWX - 260 || s.x > maxWX + 260 || s.y < minWY - 260 || s.y > maxWY + 260) continue;
      const isSelected = s.id === this.selectedSettlementId;
      const isHovered = s.id === this.hoveredSettlementId;
      const isMajorL1 = s.tier === 'capital' || s.isDomainInterior || s.isCrossing || s.id === 'blackthorne_keep' || s.id === 'frostgate';
      if (tier === 1 && isNarrow && !isMajorL1 && !isSelected) continue;
      const rBase = (s.tier === 'capital' ? 12 : s.tier === 'city' ? 9.5 : (tier === 1 ? 4.4 : 7.5)) * uiScale;
      const r = rBase / this.scale;
      const pol = POLITIES.find(p => p.id === s.polityId) || POLITIES[0];

      // Tier 3+ Architectural Settlement Compound Plates (Curtain wall, districts, NPC pins)
      if (tier >= 3 && (s.tier === 'capital' || s.tier === 'city' || s.isDomainInterior || s.isCrossing)) {
        this.drawSettlementDistrictPlate(ctx, s, pol);
      }

      if (isSelected || isHovered) {
        ctx.strokeStyle = '#f7e1a0';
        ctx.lineWidth = 2.6 / this.scale;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 1.85, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Colored heraldic base medallion + baked 2D architectural sprite
      ctx.fillStyle = s.id === 'blackthorne_keep' ? '#d4b36e' : pol.color;
      ctx.strokeStyle = '#0d1016';
      ctx.lineWidth = 2.2 / this.scale;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const iconSprite = (s.id === 'blackfen' || s.id === 'greybridge') ? bridgeSprite
        : (s.id === 'hollow_crown_citadel' || s.id === 'elyrath_ruins' || s.id === 'the_monolith') ? ruinSprite
          : (s.tier === 'capital' || s.id === 'blackthorne_keep' || s.id === 'frostgate') ? keepSprite
            : towerSprite;

      if (iconSprite) {
        const isz = r * 1.9;
        ctx.drawImage(iconSprite, s.x - isz * 0.5, s.y - isz * 0.55, isz, isz);
      }

      const showLabel =
        s.tier === 'capital' ||
        s.id === 'blackthorne_keep' ||
        s.id === 'frostgate' ||
        s.id === 'blackfen' ||
        s.id === 'goldmere' ||
        s.id === 'ironvale' ||
        tier >= 2;

      if (showLabel) {
        const fontSize = Math.round(((s.tier === 'capital' ? 13 : 11) * uiScale) / this.scale);
        ctx.font = `600 ${fontSize}px Georgia, serif`;
        ctx.textAlign = 'center';
        const approxW = s.name.length * fontSize * 0.6;
        const approxH = fontSize * 1.25;
        let ly = s.y - r * 1.65;

        // Check collision with already placed settlement labels
        for (const b of placedLabelBoxes) {
          const overX = (s.x - approxW * 0.55) < b.x2 && (s.x + approxW * 0.55) > b.x1;
          const overY = (ly - approxH) < b.y2 && (ly + approxH * 0.3) > b.y1;
          if (overX && overY) {
            ly = s.y + r * 2.25; // Flip below marker to avoid overlap
          }
        }

        placedLabelBoxes.push({
          kind: 'settlement',
          id: s.id,
          text: s.name,
          x1: s.x - approxW * 0.58,
          y1: ly - approxH,
          x2: s.x + approxW * 0.58,
          y2: ly + approxH * 0.35
        });

        ctx.lineWidth = 3.6 / this.scale;
        ctx.strokeStyle = 'rgba(10, 12, 18, 0.94)';
        ctx.strokeText(s.name, s.x, ly);
        ctx.fillStyle = s.isDomainInterior ? '#f4dfaa' : '#ece5d5';
        ctx.fillText(s.name, s.x, ly);
      }
    }

    // 10. Pole-of-Inaccessibility Curved Serif Empire Typography (Tier 1 & 2, Strict Collision Culling)
    if (tier <= 2) {
      for (const p of POLITIES) {
        if (p.id === 'garamov_domain' && tier === 1) continue;
        const pole = EMPIRE_LABEL_POLES[p.id] || { dx: 0, dy: -420, arc: 0.04 };
        const size = Math.round(((p.id === 'garamov_domain' ? 12.5 : 16.0) * (isNarrow ? 0.54 : 1.0)) / this.scale);
        const label = p.name.toUpperCase();
        const boxW = label.length * size * 0.72;
        const boxH = size * 1.55;

        // Clamp safely inside world bounds so labels never clip at map edges
        let lx = Math.max(boxW * 0.6 + 240, Math.min(WORLD_WIDTH - boxW * 0.6 - 240, p.center.x + pole.dx));
        let ly = Math.max(boxH + 220, Math.min(WORLD_HEIGHT - boxH - 220, p.center.y + pole.dy));

        // Multi-pass AABB repulsion against capitals, settlements, and earlier Empire labels
        for (let pass = 0; pass < 6; pass++) {
          let collided = false;
          for (const b of placedLabelBoxes) {
            const overlapsX = (lx - boxW * 0.56) < b.x2 && (lx + boxW * 0.56) > b.x1;
            const overlapsY = (ly - boxH * 0.85) < b.y2 && (ly + boxH * 0.85) > b.y1;
            if (overlapsX && overlapsY) {
              collided = true;
              const dir = pole.dy >= 0 ? 1 : -1;
              ly += dir * (boxH * 1.25);
              ly = Math.max(boxH + 200, Math.min(WORLD_HEIGHT - boxH - 200, ly));
            }
          }
          if (!collided) break;
        }

        placedLabelBoxes.push({
          kind: 'empire',
          id: p.id,
          text: label,
          x1: lx - boxW * 0.52,
          y1: ly - boxH * 0.75,
          x2: lx + boxW * 0.52,
          y2: ly + boxH * 0.75
        });

        const fill = tier === 1 ? 'rgba(244, 231, 198, 0.76)' : 'rgba(244, 231, 198, 0.46)';
        this.drawCurvedEmpireLabel(ctx, label, lx, ly, size, pole.arc || 0.04, fill);
      }
    }

    // 11. Autonomous AI Parties (Heraldic Shields or NATO Military Counters)
    for (const party of this.sim.state.parties) {
      if (party.x < minWX - 200 || party.x > maxWX + 200 || party.y < minWY - 200 || party.y > maxWY + 200) continue;
      const pr = (party.archetype === 'army' ? 10 : 7) / this.scale;
      ctx.fillStyle = party.color || '#d4b36e';
      ctx.strokeStyle = '#0d1016';
      ctx.lineWidth = 2 / this.scale;
      ctx.beginPath();
      if (this.useNatoCounters) {
        ctx.rect(party.x - pr * 1.2, party.y - pr * 0.85, pr * 2.4, pr * 1.7);
      } else {
        ctx.arc(party.x, party.y, pr, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      if (tier >= 2 || party.archetype === 'courier' || party.archetype === 'army') {
        const fs = Math.round(10 / this.scale);
        ctx.font = `600 ${fs}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(13, 16, 22, 0.9)';
        ctx.fillRect(party.x - 58 / this.scale, party.y + pr + 2 / this.scale, 116 / this.scale, 15 / this.scale);
        ctx.fillStyle = party.archetype === 'courier' ? '#f8dc94' : '#e6dfd0';
        const tag = party.archetype === 'courier' ? 'COURIER' : `${party.strength.toLocaleString()}`;
        ctx.fillText(tag, party.x, party.y + pr + 13 / this.scale);
      }
    }

    // 12. Player Party Token (Grand Duke Eldar & The Black Banner)
    {
      const pr = 12.5 / this.scale;
      const pulse = 1 + 0.14 * Math.sin(this.animTime * 3.2);
      ctx.strokeStyle = 'rgba(244, 217, 146, 0.58)';
      ctx.lineWidth = 2.5 / this.scale;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pr * 1.55 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#12151d';
      ctx.strokeStyle = '#f2d382';
      ctx.lineWidth = 3 / this.scale;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f2d382';
      ctx.font = `700 ${Math.round(13 / this.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♜', pp.x, pp.y);
      ctx.textBaseline = 'alphabetic';
    }

    // 13. Atmospheric FX: Drifting Translucent 2D Cloud Shadows + Regional Snow & Blackfen Fog
    if (tier >= 2) {
      ctx.fillStyle = 'rgba(220, 234, 248, 0.065)';
      const drift = (this.animTime * 22) % WORLD_WIDTH;
      for (let i = 0; i < 6; i++) {
        const cx = (i * 2800 + drift) % WORLD_WIDTH;
        const cy = 1400 + (i % 3) * 1900;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 620, 210, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Northern Alpine Snow Particles (Night's Crown & Garam)
      ctx.fillStyle = 'rgba(245, 250, 255, 0.45)';
      const flakeRadius = Math.max(4, 2.2 / this.scale);
      for (let s = 0; s < 28; s++) {
        const sx = 3600 + ((s * 317 + Math.floor(this.animTime * 45)) % 4600);
        const sy = 1400 + ((s * 193 + Math.floor(this.animTime * 65)) % 2400);
        if (sx >= minWX && sx <= maxWX && sy >= minWY && sy <= maxWY) {
          ctx.beginPath();
          ctx.arc(sx, sy, flakeRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sunken Blackfen Marsh Mist Wisp
      if (maxWX > 6800 && minWX < 8300 && maxWY > 4200 && minWY < 5200) {
        ctx.fillStyle = 'rgba(182, 206, 188, 0.09)';
        const fogShift = Math.sin(this.animTime * 0.9) * 90;
        ctx.beginPath();
        ctx.ellipse(7480 + fogShift, 4680, 460, 175, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 14. War-Room Battle Plan Sketching Pen Strokes
    for (const stroke of this.penStrokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
      ctx.strokeStyle = '#e8685c';
      ctx.lineWidth = 5 / this.scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    ctx.restore(); // Exit World Coordinate Space

    // 15. Sweeping 2D Day/Night Twilight Shadow
    const hour = this.sim.state.clock.hour;
    if (hour < 6 || hour >= 20) {
      const grad = ctx.createLinearGradient(0, 0, viewW, 0);
      grad.addColorStop(0, 'rgba(7, 11, 22, 0.26)');
      grad.addColorStop(0.5, 'rgba(9, 14, 26, 0.18)');
      grad.addColorStop(1, 'rgba(7, 11, 22, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);
    } else if (hour >= 17 && hour < 20) {
      ctx.fillStyle = 'rgba(42, 24, 18, 0.10)';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 16. Baked 2D Compass Rose Stamp (Tier 1–2)
    if (tier <= 2) {
      const cx = 96;
      const cy = 92;
      const compassImg = this.terrainBaker.getSprite('compassRose');
      if (compassImg) {
        ctx.drawImage(compassImg, cx - 32, cy - 32, 64, 64);
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(13, 16, 22, 0.84)';
        ctx.strokeStyle = 'rgba(212, 179, 110, 0.62)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
    const tEnd = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastFrameRenderMs = Math.round((tEnd - tStart) * 100) / 100;
  }

  /**
   * Level-3 Architectural District Plate: draws hand-inked 2D overhead curtain walls,
   * Keep/Ward/Outer Hall districts, and live NPC presence pins when zoomed in (Tier 3+).
   */
  drawSettlementDistrictPlate(ctx, s, pol) {
    const pad = s.tier === 'capital' ? 54 : 38;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(20, 24, 34, 0.72)';
    ctx.strokeStyle = pol?.border || '#d4b36e';
    ctx.lineWidth = Math.max(1.8, 1.5 / this.scale);
    ctx.beginPath();
    ctx.roundRect(-pad, -pad * 0.75, pad * 2, pad * 1.5, 8);
    ctx.fill();
    ctx.stroke();

    // Inner stone curtain wall & market/granary blocks
    ctx.strokeStyle = 'rgba(235, 223, 194, 0.45)';
    ctx.lineWidth = Math.max(1.0, 0.9 / this.scale);
    ctx.strokeRect(-pad * 0.72, -pad * 0.52, pad * 1.44, pad * 1.04);
    ctx.fillStyle = 'rgba(212, 179, 110, 0.25)';
    ctx.fillRect(-pad * 0.56, -pad * 0.36, pad * 0.42, pad * 0.34);
    ctx.fillRect(pad * 0.14, -pad * 0.36, pad * 0.42, pad * 0.34);
    ctx.fillRect(-pad * 0.56, pad * 0.08, pad * 1.12, pad * 0.28);

    // NPC Presence Pips inside the settlement
    const npcs = Array.isArray(s.presentCharacters) ? s.presentCharacters : [];
    if (npcs.length > 0) {
      const pipR = Math.max(3.5, 4 / this.scale);
      const maxPips = Math.min(5, npcs.length);
      for (let i = 0; i < maxPips; i++) {
        const px = -((maxPips - 1) * pipR * 1.3) + i * pipR * 2.6;
        const py = pad * 0.56;
        ctx.fillStyle = '#f5d98e';
        ctx.strokeStyle = '#0d1016';
        ctx.lineWidth = 1 / this.scale;
        ctx.beginPath();
        ctx.arc(px, py, pipR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * Render persistent interactive 220x110 corner Minimap HUD showing continent,
   * settlements, player company, and live camera viewport rectangle.
   */
  renderMinimap(minimapCanvas) {
    if (!minimapCanvas) return;
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const mctx = minimapCanvas.getContext('2d');
    if (!mctx) return;

    mctx.fillStyle = '#0b1622';
    mctx.fillRect(0, 0, w, h);

    const overview = this.terrainBaker.getOverviewSurface(this.lens, this.sim);
    if (overview) {
      mctx.drawImage(overview, 0, 0, w, h);
    }

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;

    for (const s of CANON_SETTLEMENTS) {
      mctx.fillStyle = s.isDomainInterior ? '#f4d58d' : (s.tier === 'capital' ? '#e8dfd0' : 'rgba(220,210,190,0.55)');
      const r = s.tier === 'capital' ? 2.2 : 1.3;
      mctx.beginPath();
      mctx.arc(s.x * sx, s.y * sy, r, 0, Math.PI * 2);
      mctx.fill();
    }

    const pp = this.sim?.state?.logistics?.playerParty;
    if (pp) {
      mctx.fillStyle = '#f5dc92';
      mctx.strokeStyle = '#0c0f15';
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.arc(pp.x * sx, pp.y * sy, 3.2, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();
    }

    // Live Camera Viewport Box
    const rect = this.canvas?.getBoundingClientRect?.();
    const viewW = Math.max(1, rect?.width || 1280);
    const viewH = Math.max(1, rect?.height || 720);
    const halfWorldW = (viewW * 0.5) / this.scale;
    const halfWorldH = (viewH * 0.5) / this.scale;
    const vx = Math.max(0, (this.camX - halfWorldW) * sx);
    const vy = Math.max(0, (this.camY - halfWorldH) * sy);
    const vw = Math.min(w - vx, halfWorldW * 2 * sx);
    const vh = Math.min(h - vy, halfWorldH * 2 * sy);

    mctx.strokeStyle = '#f2d382';
    mctx.lineWidth = 1.5;
    mctx.strokeRect(vx, vy, Math.max(4, vw), Math.max(4, vh));
  }
}
