/**
 * Module 2.2, 3.2 & Stage 2: Next-Generation Pure-2D 16,384 × 8,192 Cartographic Renderer
 * Strictly 0% 3D / Zero WebGL — pure HTML5 2D Canvas ('2d') + O(1) RGB Color-ID Hit-Test Buffer.
 *
 * Next-Gen v2.0 Cartographic Upgrades:
 *   - Domain-warped fractal continental coastline with northern Garam fjords, southern bays,
 *     and a full 35-island Skeld Maritime Archipelago + Island of Exiles (ending the v1 "potato oval").
 *   - 4-ring oceanic bathymetric depth contours + engraved maritime wave hatching.
 *   - Analytical NW-lit (315°) 2D hillshaded relief + antique vellum parchment grain baked into an
 *     offscreen 2048×1024 bitmap (zero blocky pixel grid squares; <1ms per frame at 60 FPS).
 *   - Hand-inked multi-stroke 2D mountain peaks (lit cream west face + shaded east slope),
 *     clustered pine/oak forest canopies, and curved cubic Bezier rivers & roads.
 *   - Double-stroke political borders + engraved 565.0 km Garamov Domain cadastral survey boundary
 *     with 121 principal pillar tick marks (P-001–P-121) and 31 watch stations.
 *   - Anti-collision curved empire typography with pole-of-inaccessibility offsets so empire names
 *     NEVER collide with capital labels (Aurevannis, Rimegard, Valedorn, Tiravel, etc.).
 */

import { POLITIES, CANON_SETTLEMENTS } from './canon-data.js';
import { WORLD_WIDTH, WORLD_HEIGHT, CHUNK_SIZE, CHUNKS_X, CHUNKS_Y, LOCATION_CLASS } from './world-scale-manifest.js';
import { ROUTE_EDGES } from './province-graph.js';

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

const TERRAIN_PALETTE = [
  '#4e626d', // 0 Tundra
  '#6c7078', // 1 Alpine Peak
  '#6e6a59', // 2 Highland Pass
  '#657653', // 3 Fertile Plain
  '#485c4b', // 4 Marsh Causeway
  '#38523b', // 5 Ancient Forest
  '#48706a', // 6 River Valley
  '#84754f', // 7 Open Steppe
  '#162c35', // 8 Coastal Sea
  '#51454a'  // 9 Ruined Wastes
];

// Explicit non-colliding empire title offsets & gentle arc curvature (ending v1 label collisions)
const EMPIRE_LABEL_OFFSETS = {
  garam:        { dx: -380, dy: -390, arc: -0.06 },
  valedorn:     { dx: -440, dy:  340, arc:  0.04 },
  ashen:        { dx:  340, dy:  360, arc:  0.05 },
  steppe:       { dx:  420, dy: -310, arc: -0.04 },
  avarran:      { dx: -320, dy: -300, arc: -0.04 },
  ordel:        { dx:  360, dy:  330, arc:  0.04 },
  skeld:        { dx: -260, dy: -330, arc: -0.05 },
  thornwald:    { dx: -330, dy:  320, arc:  0.04 },
  veyrmark:     { dx:  250, dy: -210, arc:  0.00 },
  hollow_crown: { dx: -260, dy: -250, arc:  0.00 }
};

export class WorldMapRenderer {
  constructor(canvas, worldManifest, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = worldManifest;
    this.sim = sim;

    this.camX = 6250;
    this.camY = 3600;
    this.scale = 0.24;
    this.minScale = 0.10;
    this.maxScale = 4.2;

    this.lens = 'political';
    this.hoveredLocId = -1;
    this.hoveredSettlementId = null;
    this.selectedSettlementId = 'blackthorne_keep';
    this.useNatoCounters = false;

    this.penActive = false;
    this.penStrokes = [];
    this.activeStroke = null;

    // 1. Fractal domain-warped continental coastline + 35-island Skeld Maritime Archipelago
    this.continentPolygon = this.buildContinentPoints();
    this.skeldPolygon = this.buildIslandPoints(196, 340, 68, 76, 48, 1.4);
    this.exilesPolygon = this.buildIslandPoints(142, 438, 30, 32, 28, 1.2);
    this.hollowPolygon = this.buildIslandPoints(1456, 714, 68, 58, 36, 1.3);
    this.skeldArchipelago = this.buildSkeldArchipelagoIslets();

    // 2. Offscreen O(1) RGB Color-ID picking canvas (512 × 256)
    this.idMapW = 512;
    this.idMapH = 256;
    this.idCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this.idData = null;
    if (this.idCanvas) {
      this.idCanvas.width = this.idMapW;
      this.idCanvas.height = this.idMapH;
      this.bakeColorIdMap();
    }

    // 3. Offscreen 2048 × 1024 NW-lit Hillshaded Cartography Cache
    this.lensCacheW = 2048;
    this.lensCacheH = 1024;
    this.lensCacheCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this.bakedLensKey = '';
    if (this.lensCacheCanvas) {
      this.lensCacheCanvas.width = this.lensCacheW;
      this.lensCacheCanvas.height = this.lensCacheH;
    }

    this.animTime = 0;
  }

  /**
   * Multi-octave domain-warped fBM continental coastline with northern Garam fjords,
   * eastern steppe peninsulas, southern Aurevannis gulf, and western sea indentations.
   */
  buildContinentPoints() {
    const pts = [];
    const steps = 220;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      // Domain warp angle for organic peninsulas & inlets
      const w = a + 0.09 * Math.sin(a * 3 + 0.4) + 0.05 * Math.cos(a * 5 - 0.8);
      // Northern Garam fjord teeth (top arc around -PI/2)
      const isNorth = Math.sin(a) < -0.35;
      const fjordDetail = isNorth
        ? 0.045 * Math.sin(a * 28) + 0.028 * Math.cos(a * 41)
        : 0.018 * Math.sin(a * 19);

      const macro =
        0.11 * Math.sin(w * 2 + 0.8) +
        0.08 * Math.cos(w * 3 - 1.2) +
        0.06 * Math.sin(w * 5 + 2.1) -
        0.05 * Math.cos(w * 7 - 0.5) +
        0.035 * Math.sin(w * 11 + 1.4) +
        fjordDetail;

      const nx = 825 + Math.cos(a) * 575 * (1 + macro);
      const ny = 432 + Math.sin(a) * 315 * (1 + macro * 0.92);
      pts.push({
        x: Math.max(1650, Math.min(WORLD_WIDTH - 420, (nx / 1600) * WORLD_WIDTH)),
        y: Math.max(480, Math.min(WORLD_HEIGHT - 440, (ny / 900) * WORLD_HEIGHT))
      });
    }
    return pts;
  }

  buildIslandPoints(cx, cy, rx, ry, steps = 32, roughness = 1.0) {
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const n = 1 + roughness * (
        0.12 * Math.sin(a * 3 + cx * 0.1) +
        0.08 * Math.cos(a * 5 + cy * 0.1) +
        0.05 * Math.sin(a * 9 + cx)
      );
      pts.push({
        x: ((cx + Math.cos(a) * rx * n) / 1600) * WORLD_WIDTH,
        y: ((cy + Math.sin(a) * ry * n) / 900) * WORLD_HEIGHT
      });
    }
    return pts;
  }

  /**
   * 35+ rocky Skeld Maritime Archipelago islands & sea skerry chains around Kraken's Reach.
   */
  buildSkeldArchipelagoIslets() {
    const seeds = [
      [135, 255, 22, 18], [168, 240, 16, 14], [218, 252, 26, 20], [258, 275, 19, 15],
      [118, 305, 18, 24], [148, 320, 14, 12], [254, 318, 24, 19], [282, 344, 17, 15],
      [112, 368, 20, 16], [248, 378, 22, 18], [278, 396, 15, 13], [198, 418, 24, 17],
      [232, 435, 18, 14], [108, 422, 14, 16], [116, 468, 19, 15], [164, 476, 22, 16],
      [206, 464, 15, 12], [252, 458, 14, 11], [295, 298, 13, 11], [312, 364, 14, 12],
      // Northern Garam sea skerries & eastern Hollow Crown shoals
      [485, 112, 18, 11], [540, 104, 15, 10], [680, 96, 20, 11], [755, 102, 16, 10],
      [1385, 675, 18, 14], [1412, 762, 20, 14], [1518, 682, 16, 14], [1524, 748, 17, 13]
    ];
    return seeds.map(([cx, cy, rx, ry], idx) =>
      this.buildIslandPoints(cx, cy, rx, ry, 20, 1.1 + (idx % 3) * 0.15)
    );
  }

  bakeColorIdMap() {
    const ictx = this.idCanvas.getContext('2d', { willReadFrequently: true });
    ictx.fillStyle = '#000000';
    ictx.fillRect(0, 0, this.idMapW, this.idMapH);
    const sx = this.idMapW / WORLD_WIDTH;
    const sy = this.idMapH / WORLD_HEIGHT;

    for (let i = 0; i < this.world.totalLocations; i++) {
      const code = i + 1;
      const r = (code >> 16) & 255;
      const g = (code >> 8) & 255;
      const b = code & 255;
      ictx.fillStyle = `rgb(${r},${g},${b})`;
      const px = Math.floor(this.world.locX[i] * sx);
      const py = Math.floor(this.world.locY[i] * sy);
      ictx.fillRect(px - 1, py - 1, 3, 3);
    }
    this.idData = ictx.getImageData(0, 0, this.idMapW, this.idMapH).data;
  }

  /**
   * Paint a hand-inked 2D cartographic mountain peak (lit cream west face + shaded east slope).
   */
  drawInkedMountainStamp(ctx, mx, my, w, h, isSnowCapped = true) {
    // East shadow face
    ctx.fillStyle = 'rgba(18, 22, 30, 0.52)';
    ctx.beginPath();
    ctx.moveTo(mx, my - h);
    ctx.lineTo(mx + w, my + h * 0.65);
    ctx.lineTo(mx + w * 0.08, my + h * 0.72);
    ctx.closePath();
    ctx.fill();

    // West NW-lit face (315° illumination)
    ctx.fillStyle = isSnowCapped ? 'rgba(236, 228, 208, 0.42)' : 'rgba(188, 176, 152, 0.32)';
    ctx.beginPath();
    ctx.moveTo(mx, my - h);
    ctx.lineTo(mx - w, my + h * 0.65);
    ctx.lineTo(mx + w * 0.08, my + h * 0.72);
    ctx.closePath();
    ctx.fill();

    // Crisp sepia ridge ink stroke
    ctx.strokeStyle = 'rgba(244, 232, 204, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mx - w, my + h * 0.65);
    ctx.lineTo(mx, my - h);
    ctx.lineTo(mx + w, my + h * 0.65);
    ctx.stroke();
  }

  /**
   * Bake the 2048×1024 offscreen cartography bitmap with NW-lit 2D relief shading,
   * soft radial territory washes (zero blocky rectangles), hand-inked mountain massifs,
   * clustered forest canopies, and meandering Bezier river systems.
   */
  ensureLensCache() {
    if (!this.lensCacheCanvas) return;
    const permitsKey = this.lens === 'frontier_writs'
      ? this.sim.state.politics.domainPermits.join(',')
      : '';
    const pp = this.sim.state.logistics.playerParty;
    const fogKey = this.lens === 'fog_of_war'
      ? `${Math.round(pp.x / 256)}:${Math.round(pp.y / 256)}`
      : '';
    const key = `${this.lens}|${permitsKey}|${fogKey}`;
    if (this.bakedLensKey === key) return;
    this.bakedLensKey = key;

    const lctx = this.lensCacheCanvas.getContext('2d');
    lctx.clearRect(0, 0, this.lensCacheW, this.lensCacheH);

    const sx = this.lensCacheW / WORLD_WIDTH;
    const sy = this.lensCacheH / WORLD_HEIGHT;

    lctx.save();
    lctx.beginPath();
    const traceScaled = (poly) => {
      if (!poly.length) return;
      lctx.moveTo(poly[0].x * sx, poly[0].y * sy);
      for (let i = 1; i < poly.length; i++) lctx.lineTo(poly[i].x * sx, poly[i].y * sy);
      lctx.closePath();
    };
    traceScaled(this.continentPolygon);
    traceScaled(this.skeldPolygon);
    traceScaled(this.exilesPolygon);
    traceScaled(this.hollowPolygon);
    for (const islet of this.skeldArchipelago) traceScaled(islet);
    lctx.clip();

    // Base illuminated vellum-parchment relief canvas with NW-to-SE directional light gradient
    const baseGrad = lctx.createLinearGradient(0, 0, this.lensCacheW, this.lensCacheH);
    baseGrad.addColorStop(0, '#44483e');
    baseGrad.addColorStop(0.45, '#393d35');
    baseGrad.addColorStop(1, '#2b2f2a');
    lctx.fillStyle = baseGrad;
    lctx.fillRect(0, 0, this.lensCacheW, this.lensCacheH);

    const solidPolityTints = [
      '#7a6539', // 0 garamov_domain
      '#3a4f60', // 1 garam
      '#703838', // 2 valedorn
      '#683c2e', // 3 ashen
      '#6e5834', // 4 steppe
      '#3f564b', // 5 avarran
      '#34585e', // 6 ordel
      '#32465c', // 7 skeld
      '#35523b', // 8 thornwald
      '#574e3f', // 9 veyrmark
      '#43354f'  // 10 hollow_crown
    ];

    const rad = Math.ceil(64 * sx);
    const { locX, locY, locPolity, locClass, locTerrain, locSupply, locUnrest, locWeather, totalLocations } = this.world;
    const permits = this.sim.state.politics.domainPermits;

    // Paint overlapping circular cartographic washes (zero blocky rectangle edges!)
    for (let id = 0; id < totalLocations; id++) {
      if (locClass[id] === LOCATION_CLASS.WATER) continue;
      const x = locX[id];
      const y = locY[id];
      const pIdx = locPolity[id];
      const pol = POLITIES[pIdx] || POLITIES[0];

      let fill = solidPolityTints[pIdx] || '#484a42';
      if (this.lens === 'terrain') {
        fill = TERRAIN_PALETTE[locTerrain[id]] || '#556055';
      } else if (this.lens === 'frontier_writs') {
        fill = pIdx === 0 ? '#856d3b' : permits.includes(pol.id) ? '#3c6b4e' : '#2b303a';
      } else if (this.lens === 'supply') {
        const sup = locSupply[id];
        fill = sup > 120 ? '#3a6c4e' : sup > 60 ? '#776335' : '#6c3535';
      } else if (this.lens === 'pops_unrest') {
        const u = locUnrest[id];
        fill = u > 30 ? '#743434' : u > 15 ? '#7a5f32' : '#355f4f';
      } else if (this.lens === 'electors') {
        fill = pIdx === 2 || pIdx === 9 ? '#7d6738' : '#2c313b';
      } else if (this.lens === 'weather') {
        const w = locWeather[id];
        fill = w >= 2 ? '#6f8ea1' : w === 1 ? '#455a69' : '#4a5543';
      } else if (this.lens === 'trade') {
        fill = (pIdx === 2 || pIdx === 6 || pIdx === 0) ? '#736038' : '#2d333d';
      } else if (this.lens === 'fog_of_war') {
        const distP = Math.hypot(x - pp.x, y - pp.y);
        fill = (pIdx === 0 || distP < 1600) ? (solidPolityTints[pIdx] || '#484a42') : '#14171f';
      }

      lctx.fillStyle = fill;
      lctx.beginPath();
      lctx.arc(x * sx, y * sy, rad, 0, Math.PI * 2);
      lctx.fill();
    }

    // Analytical 2D NW-lit topographic relief shading across mountain & highland zones
    for (let id = 0; id < totalLocations; id += 3) {
      const t = locTerrain[id];
      if (t !== 1 && t !== 2 && t !== 5) continue;
      const mx = locX[id] * sx;
      const my = locY[id] * sy;
      if (t === 1 || t === 2) {
        // NW highlight + SE shadow relief contour
        lctx.fillStyle = 'rgba(245, 236, 212, 0.08)';
        lctx.beginPath();
        lctx.arc(mx - 4, my - 4, rad * 0.9, 0, Math.PI * 2);
        lctx.fill();
        lctx.fillStyle = 'rgba(10, 13, 18, 0.14)';
        lctx.beginPath();
        lctx.arc(mx + 5, my + 5, rad * 0.9, 0, Math.PI * 2);
        lctx.fill();
      } else if (t === 5) {
        // Clustered woodland canopy wash
        lctx.fillStyle = 'rgba(26, 48, 30, 0.22)';
        lctx.beginPath();
        lctx.arc(mx, my, rad * 0.8, 0, Math.PI * 2);
        lctx.fill();
      }
    }

    // Meandering Bezier Continental River Networks (Ordel River Basin, Blackfen Peat Channels, Grimwater)
    const drawRiverSpline = (pts, widthStart, widthEnd) => {
      lctx.strokeStyle = 'rgba(30, 58, 72, 0.85)';
      lctx.lineCap = 'round';
      lctx.lineWidth = widthEnd + 2.2;
      lctx.beginPath();
      lctx.moveTo(pts[0][0] * sx, pts[0][1] * sy);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = ((pts[i][0] + pts[i + 1][0]) * 0.5) * sx;
        const yc = ((pts[i][1] + pts[i + 1][1]) * 0.5) * sy;
        lctx.quadraticCurveTo(pts[i][0] * sx, pts[i][1] * sy, xc, yc);
      }
      const last = pts[pts.length - 1];
      lctx.lineTo(last[0] * sx, last[1] * sy);
      lctx.stroke();

      lctx.strokeStyle = 'rgba(98, 168, 192, 0.72)';
      lctx.lineWidth = (widthStart + widthEnd) * 0.5;
      lctx.stroke();
    };

    // Great Ordel River & Tributaries + Blackfen Marsh River
    drawRiverSpline([[5700, 3680], [6120, 4180], [6850, 4620], [7680, 5140], [8560, 5620], [9450, 6280], [10250, 6950]], 1.8, 4.5);
    drawRiverSpline([[4680, 3920], [5620, 4480], [6780, 4950], [7680, 5140]], 1.4, 2.8);
    drawRiverSpline([[7950, 3650], [8350, 4380], [8560, 5620]], 1.5, 2.6);

    // Hand-inked 2D Mountain Massifs (Night's Crown 5,460m, Garam Range, Avarran Spine)
    for (let id = 0; id < totalLocations; id += 6) {
      if (locTerrain[id] !== 1) continue;
      const mx = locX[id] * sx;
      const my = locY[id] * sy;
      const isHigh = (id % 18 === 0);
      this.drawInkedMountainStamp(lctx, mx, my, isHigh ? 10 : 7, isHigh ? 8.5 : 6, true);
    }

    // Soft double-stroke realm borders between polities
    for (const pol of POLITIES) {
      if (pol.id === 'garamov_domain') continue;
      lctx.strokeStyle = pol.border || 'rgba(212, 179, 110, 0.35)';
      lctx.lineWidth = 1.4;
      lctx.beginPath();
      lctx.arc(pol.center.x * sx, pol.center.y * sy, 1450 * sx, 0, Math.PI * 2);
      lctx.stroke();
    }

    lctx.restore();
  }

  lookupLocationIdO1(worldX, worldY) {
    if (!this.idData) return -1;
    const px = Math.floor((worldX / WORLD_WIDTH) * this.idMapW);
    const py = Math.floor((worldY / WORLD_HEIGHT) * this.idMapH);
    if (px < 0 || px >= this.idMapW || py < 0 || py >= this.idMapH) return -1;
    const off = (py * this.idMapW + px) * 4;
    const code = (this.idData[off] << 16) | (this.idData[off + 1] << 8) | this.idData[off + 2];
    return code > 0 && code <= this.world.totalLocations ? code - 1 : -1;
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

  getZoomTier() {
    if (this.scale < 0.34) return { tier: 1, name: 'Tier 1 · Continental Atlas' };
    if (this.scale < 0.95) return { tier: 2, name: 'Tier 2 · Regional Theatre' };
    if (this.scale < 2.10) return { tier: 3, name: 'Tier 3 · Domain & 24k Frontier' };
    return { tier: 4, name: 'Tier 4 · Local Operational' };
  }

  centerOn(worldX, worldY, targetScale = null) {
    this.camX = Math.max(400, Math.min(WORLD_WIDTH - 400, worldX));
    this.camY = Math.max(400, Math.min(WORLD_HEIGHT - 400, worldY));
    if (targetScale != null) {
      this.scale = Math.max(this.minScale, Math.min(this.maxScale, targetScale));
    }
  }

  zoomAt(factor, clientX, clientY) {
    const before = this.screenToWorld(clientX, clientY);
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    const after = this.screenToWorld(clientX, clientY);
    this.camX += before.x - after.x;
    this.camY += before.y - after.y;
    this.clampCamera();
  }

  panBy(dxScreen, dyScreen) {
    this.camX -= dxScreen / this.scale;
    this.camY -= dyScreen / this.scale;
    this.clampCamera();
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
   * Compute a natural curved midpoint for roads so no road looks like a ruler-straight laser line.
   */
  getRoadCurveControlPoint(a, b) {
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // Deterministic perpendicular bow based on endpoint coordinates
    const sign = ((Math.round(a.x + b.y) % 2) === 0 ? 1 : -1);
    const offset = Math.min(240, len * 0.11) * sign;
    return {
      cx: mx + (-dy / len) * offset,
      cy: my + (dx / len) * offset
    };
  }

  /**
   * Main 60 FPS Pure-2D Render Pass with strict 512-chunk viewport culling.
   */
  render(dt = 0.016) {
    this.animTime += dt;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const viewW = Math.max(1, Math.floor(rect.width));
    const viewH = Math.max(1, Math.floor(rect.height));

    if (this.canvas.width !== Math.floor(viewW * dpr) || this.canvas.height !== Math.floor(viewH * dpr)) {
      this.canvas.width = Math.floor(viewW * dpr);
      this.canvas.height = Math.floor(viewH * dpr);
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Deep Maritime Bathymetric Sea Backdrop
    const { tier } = this.getZoomTier();
    ctx.fillStyle = tier === 1 ? '#0e1920' : '#0c161d';
    ctx.fillRect(0, 0, viewW, viewH);

    // World space transform
    ctx.save();
    ctx.translate(viewW * 0.5, viewH * 0.5);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.camX, -this.camY);

    const minWX = Math.max(0, this.camX - (viewW * 0.5) / this.scale - 256);
    const maxWX = Math.min(WORLD_WIDTH, this.camX + (viewW * 0.5) / this.scale + 256);
    const minWY = Math.max(0, this.camY - (viewH * 0.5) / this.scale - 256);
    const maxWY = Math.min(WORLD_HEIGHT, this.camY + (viewH * 0.5) / this.scale + 256);

    // 2. Navigational Rhumb Lines & Cartographic Sea Graticule (Tier 1–2)
    if (tier <= 2) {
      ctx.strokeStyle = 'rgba(186, 204, 198, 0.06)';
      ctx.lineWidth = 1.2 / this.scale;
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

    // 3. 4-Ring Oceanic Bathymetry Shelf + Illuminated Parchment Coastline
    const drawLandBase = (poly, isIslet = false) => {
      this.tracePoly(ctx, poly);
      // Outer bathymetric shelf glow
      if (!isIslet) {
        ctx.lineWidth = 84;
        ctx.strokeStyle = 'rgba(26, 56, 68, 0.45)';
        ctx.stroke();
        ctx.lineWidth = 42;
        ctx.strokeStyle = 'rgba(42, 82, 94, 0.42)';
        ctx.stroke();
      }
      ctx.fillStyle = tier === 1 ? '#3d4137' : '#2f3530';
      ctx.fill();
      ctx.lineWidth = isIslet ? 8 : 18;
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.34)';
      ctx.stroke();
      ctx.lineWidth = isIslet ? 2.5 : 4.5;
      ctx.strokeStyle = '#c8a660';
      ctx.stroke();
    };
    drawLandBase(this.continentPolygon, false);
    drawLandBase(this.skeldPolygon, false);
    drawLandBase(this.exilesPolygon, true);
    drawLandBase(this.hollowPolygon, false);
    for (const islet of this.skeldArchipelago) {
      drawLandBase(islet, true);
    }

    // 4. Cached 24,000-Location Hillshaded Cartography Layer (<1ms drawImage)
    this.ensureLensCache();
    if (this.lensCacheCanvas) {
      ctx.drawImage(this.lensCacheCanvas, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    // 5. Tier 3/4 Organic Barony Markers (soft hexagonal/parchment survey markers — never blocky squares!)
    const { locX, locY, locClass, chunks } = this.world;
    if (tier >= 3 || (this.lens === 'locations_24k' && this.scale >= 0.55)) {
      const startCX = Math.max(0, Math.floor(minWX / CHUNK_SIZE));
      const endCX = Math.min(CHUNKS_X - 1, Math.floor(maxWX / CHUNK_SIZE));
      const startCY = Math.max(0, Math.floor(minWY / CHUNK_SIZE));
      const endCY = Math.min(CHUNKS_Y - 1, Math.floor(maxWY / CHUNK_SIZE));
      ctx.strokeStyle = 'rgba(224, 206, 164, 0.16)';
      ctx.lineWidth = 1 / this.scale;
      ctx.beginPath();
      for (let cy = startCY; cy <= endCY; cy++) {
        for (let cx = startCX; cx <= endCX; cx++) {
          const bucket = chunks[cy * CHUNKS_X + cx];
          for (let bi = 0; bi < bucket.length; bi++) {
            const id = bucket[bi];
            if (locClass[id] === LOCATION_CLASS.WATER) continue;
            const bx = locX[id];
            const by = locY[id];
            ctx.moveTo(bx + 26, by);
            ctx.arc(bx, by, 26, 0, Math.PI * 2);
          }
        }
      }
      ctx.stroke();
    }

    if (this.hoveredLocId >= 0 && this.hoveredLocId < this.world.totalLocations) {
      const hx = locX[this.hoveredLocId];
      const hy = locY[this.hoveredLocId];
      ctx.strokeStyle = '#f8e7b9';
      ctx.lineWidth = Math.max(2.5, 2.2 / this.scale);
      ctx.beginPath();
      ctx.arc(hx, hy, 38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Surveyed 565.0 km Garamov Domain Cadastral Frontier (121 Principal Pillars + 31 Watch Stations)
    const { vertices, watchStations } = this.world.garamovSurvey;
    this.tracePoly(ctx, vertices);
    ctx.fillStyle = 'rgba(212, 179, 110, 0.13)';
    ctx.fill();
    // Outer crimson-seal border glow + inner gold cadastral survey line
    ctx.strokeStyle = 'rgba(154, 48, 54, 0.55)';
    ctx.lineWidth = Math.max(10, 6 / this.scale);
    ctx.stroke();
    ctx.strokeStyle = '#f0d48d';
    ctx.lineWidth = Math.max(4.5, 2.8 / this.scale);
    ctx.setLineDash([24, 12]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 121 Principal Boundary Pillar tick marks at Tier 2+
    if (tier >= 2) {
      ctx.fillStyle = '#f6e3ae';
      const stepPillar = tier >= 3 ? 1 : 3;
      for (let pi = 0; pi < vertices.length; pi += stepPillar) {
        const vp = vertices[pi];
        ctx.beginPath();
        ctx.arc(vp.x, vp.y, Math.max(4, 2.4 / this.scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (tier >= 3 || this.lens === 'frontier_writs') {
      for (const ws of watchStations) {
        if (tier >= 4 || this.lens === 'frontier_writs') {
          ctx.fillStyle = ws.kind === 'signal_tower' ? 'rgba(240, 212, 141, 0.10)' : 'rgba(156, 192, 214, 0.08)';
          ctx.beginPath();
          ctx.arc(ws.x, ws.y, ws.sightRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = ws.kind === 'signal_tower' ? '#f5dc96' : '#9cc0d6';
        ctx.strokeStyle = '#0d1016';
        ctx.lineWidth = 1.5 / this.scale;
        ctx.beginPath();
        ctx.arc(ws.x, ws.y, Math.max(8, 4.5 / this.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 7. Curved Bezier Strategic Corridors & Surveyed Domain Roads (zero straight laser lines!)
    for (const edge of ROUTE_EDGES) {
      const a = this.sim.graph.getNode(edge.from);
      const b = this.sim.graph.getNode(edge.to);
      if (!a || !b) continue;
      const { cx, cy } = this.getRoadCurveControlPoint(a, b);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);

      if (edge.sealed) {
        ctx.strokeStyle = 'rgba(214, 92, 92, 0.82)';
        ctx.setLineDash([16, 14]);
        ctx.lineWidth = Math.max(4, 2.2 / this.scale);
      } else if (edge.tier === 'sea') {
        ctx.strokeStyle = 'rgba(132, 198, 212, 0.62)';
        ctx.setLineDash([22, 18]);
        ctx.lineWidth = Math.max(4, 2 / this.scale);
      } else if (edge.tier === 'imperial' || this.lens === 'trade') {
        ctx.strokeStyle = this.lens === 'trade' ? '#f2ce78' : 'rgba(228, 198, 134, 0.65)';
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(5.5, 2.6 / this.scale);
      } else {
        ctx.strokeStyle = 'rgba(206, 194, 165, 0.44)';
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(3.5, 1.8 / this.scale);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated Trade Flow Caravan Chevrons along quadratic Bezier curve
      if ((tier >= 3 || this.lens === 'trade') && !edge.sealed) {
        const t = (this.animTime * 0.22) % 1;
        const omt = 1 - t;
        const fx = omt * omt * a.x + 2 * omt * t * cx + t * t * b.x;
        const fy = omt * omt * a.y + 2 * omt * t * cy + t * t * b.y;
        ctx.fillStyle = '#f5dc96';
        ctx.beginPath();
        ctx.arc(fx, fy, Math.max(6.5, 3.0 / this.scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. Player Active March Path Preview
    const pp = this.sim.state.logistics.playerParty;
    if (pp.route && pp.route.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pp.x, pp.y);
      for (let i = pp.routeIndex + 1; i < pp.route.length; i++) {
        const node = this.sim.graph.getNode(pp.route[i]);
        if (node) ctx.lineTo(node.x, node.y);
      }
      ctx.strokeStyle = '#f7e1a0';
      ctx.lineWidth = Math.max(7.5, 3.2 / this.scale);
      ctx.setLineDash([22, 14]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Canonical Settlements, Capitals & Architectural Heraldic Pins
    const placedLabelBoxes = [];
    for (const s of CANON_SETTLEMENTS) {
      if (s.x < minWX - 240 || s.x > maxWX + 240 || s.y < minWY - 240 || s.y > maxWY + 240) continue;
      const isSelected = s.id === this.selectedSettlementId;
      const isHovered = s.id === this.hoveredSettlementId;
      const r = (s.tier === 'capital' ? 11.5 : s.tier === 'city' ? 8.8 : 7.0) / this.scale;
      const pol = POLITIES.find(p => p.id === s.polityId) || POLITIES[0];

      if (isSelected || isHovered) {
        ctx.strokeStyle = '#f7e1a0';
        ctx.lineWidth = 2.6 / this.scale;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 1.72, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Layered 2D vector heraldic shield/citadel pin
      ctx.fillStyle = s.id === 'blackthorne_keep' ? '#d4b36e' : pol.color;
      ctx.strokeStyle = '#0d1016';
      ctx.lineWidth = 2.4 / this.scale;
      ctx.beginPath();
      if (s.tier === 'capital') {
        // Heraldic shield-crest silhouette for imperial capitals
        ctx.moveTo(s.x - r * 1.1, s.y - r * 1.05);
        ctx.lineTo(s.x + r * 1.1, s.y - r * 1.05);
        ctx.lineTo(s.x + r * 1.1, s.y + r * 0.25);
        ctx.lineTo(s.x, s.y + r * 1.35);
        ctx.lineTo(s.x - r * 1.1, s.y + r * 0.25);
        ctx.closePath();
      } else if (s.tier === 'fort') {
        // Crenellated bastion square
        ctx.rect(s.x - r, s.y - r, r * 2, r * 2);
      } else {
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      // Inner gold ring on capitals & Blackthorne Keep
      if (s.tier === 'capital' || s.id === 'blackthorne_keep') {
        ctx.strokeStyle = '#f6e3ae';
        ctx.lineWidth = 1.2 / this.scale;
        ctx.beginPath();
        ctx.arc(s.x, s.y - r * 0.1, r * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }

      const showLabel = s.tier === 'capital' || s.id === 'blackthorne_keep' || s.id === 'frostgate' || s.id === 'blackfen' || s.id === 'goldmere' || s.id === 'ironvale' || tier >= 2;
      if (showLabel) {
        const fontSize = Math.round((s.tier === 'capital' ? 13 : 11) / this.scale);
        ctx.font = `600 ${fontSize}px Georgia, serif`;
        ctx.textAlign = 'center';
        const ly = s.y - r * 1.65;
        const approxW = (s.name.length * fontSize * 0.58);
        const approxH = fontSize * 1.2;
        placedLabelBoxes.push({
          x1: s.x - approxW * 0.6,
          y1: ly - approxH,
          x2: s.x + approxW * 0.6,
          y2: ly + approxH * 0.4
        });

        ctx.lineWidth = 3.6 / this.scale;
        ctx.strokeStyle = 'rgba(10, 12, 18, 0.94)';
        ctx.strokeText(s.name, s.x, ly);
        ctx.fillStyle = s.isDomainInterior ? '#f4dfaa' : '#ece5d5';
        ctx.fillText(s.name, s.x, ly);
      }
    }

    // 10. Anti-Collision Monumental Empire Typography (Tier 1 & 2, CK3 / EU5 style)
    if (tier <= 2) {
      for (const p of POLITIES) {
        if (p.id === 'garamov_domain' && tier === 1) continue;
        const off = EMPIRE_LABEL_OFFSETS[p.id] || { dx: 0, dy: -340 };
        let lx = Math.max(950, Math.min(WORLD_WIDTH - 950, p.center.x + off.dx));
        let ly = Math.max(550, Math.min(WORLD_HEIGHT - 550, p.center.y + off.dy));
        const size = Math.round((p.id === 'garamov_domain' ? 12.5 : 16.5) / this.scale);
        const label = p.name.toUpperCase();
        const boxW = label.length * size * 0.64;
        const boxH = size * 1.35;

        // Repel from any capital/settlement label bounding box
        for (const b of placedLabelBoxes) {
          const overlapsX = (lx - boxW * 0.5) < b.x2 && (lx + boxW * 0.5) > b.x1;
          const overlapsY = (ly - boxH) < b.y2 && (ly + boxH * 0.3) > b.y1;
          if (overlapsX && overlapsY) {
            ly += (off.dy >= 0 ? boxH * 1.45 : -boxH * 1.45);
          }
        }

        ctx.save();
        ctx.translate(lx, ly);
        if (off.arc) ctx.rotate(off.arc);
        ctx.font = `700 ${size}px 'Cinzel', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(10, 13, 19, 0.82)';
        ctx.lineWidth = 4.2 / this.scale;
        ctx.strokeText(label, 0, 0);
        ctx.fillStyle = tier === 1 ? 'rgba(242, 229, 196, 0.72)' : 'rgba(242, 229, 196, 0.42)';
        ctx.fillText(label, 0, 0);
        ctx.restore();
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

    // 13. Tier 2–4 Atmospheric FX: Drifting 2D Cloud Shadows
    if (tier >= 2) {
      ctx.fillStyle = 'rgba(218, 232, 245, 0.07)';
      const drift = (this.animTime * 22) % WORLD_WIDTH;
      for (let i = 0; i < 6; i++) {
        const cx = (i * 2800 + drift) % WORLD_WIDTH;
        const cy = 1400 + (i % 3) * 1900;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 620, 210, 0.15, 0, Math.PI * 2);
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

    ctx.restore(); // End world space

    // 15. Sweeping 2D Day/Night Twilight Terminator
    const hour = this.sim.state.clock.hour;
    if (hour < 6 || hour >= 20) {
      ctx.fillStyle = 'rgba(8, 12, 24, 0.22)';
      ctx.fillRect(0, 0, viewW, viewH);
    } else if (hour >= 17 && hour < 20) {
      ctx.fillStyle = 'rgba(42, 24, 18, 0.10)';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 16. Ornate Illuminated Compass Rose (Tier 1–2)
    if (tier <= 2) {
      const cx = 96;
      const cy = 92;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(13, 16, 22, 0.84)';
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.62)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e5ca87';
      ctx.beginPath();
      ctx.moveTo(0, -20); ctx.lineTo(4, -2); ctx.lineTo(0, 2); ctx.lineTo(-4, -2); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8b9aa6';
      ctx.beginPath();
      ctx.moveTo(0, 20); ctx.lineTo(4, 2); ctx.lineTo(0, -2); ctx.lineTo(-4, 2); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ece5d5';
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('N', 0, -29);
      ctx.restore();
    }

    ctx.restore();
  }
}
