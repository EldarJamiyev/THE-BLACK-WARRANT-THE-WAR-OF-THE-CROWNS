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

import { POLITIES, CANON_SETTLEMENTS, formatArtUrl } from './canon-data.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CHUNK_SIZE,
  CHUNKS_X,
  CHUNKS_Y,
  LOCATION_CLASS,
  MAJOR_RIVERS,
  getSubdividedMajorRivers,
  SKELD_ARCHIPELAGO_ISLANDS,
  getCalibratedPolityVisualPoles,
  isLandCoordinate,
  sampleWorldElevation,
  sampleWorldMoisture
} from './world-scale-manifest.js';
import { ROUTE_EDGES, classifyRoadHierarchyTier, computeCurvedEdgeControlPoints, sampleEdgeCurve, traceEdgePath } from './province-graph.js';
import { TerrainChunkBaker } from './terrain-baker.js';
import { selectTerritorialStatus } from './territorial-engine.js';
import { resolveEffectiveBannerUrl } from './heraldry.js';
import { DEEP_REACH_MAP_LOCATION, isDeepReachMapLocationHit } from './deep-reach.js';
import { renderBattleReplayOnCampaignMap } from './battle-replay.js';

export const GRAPHICS_PROFILES = Object.freeze({
  low: Object.freeze({
    id: 'low',
    maxDpr: 1.25,
    maxWeatherParticles: 40,
    enableCloudDrift: false,
    enableContactShadows: false,
    enableAtlasVignette: false,
    seatSpriteScale: 0.94
  }),
  balanced: Object.freeze({
    id: 'balanced',
    maxDpr: 1.75,
    maxWeatherParticles: 140,
    enableCloudDrift: true,
    enableContactShadows: true,
    enableAtlasVignette: true,
    seatSpriteScale: 1.0
  }),
  ultra: Object.freeze({
    id: 'ultra',
    maxDpr: 2.0,
    maxWeatherParticles: 220,
    enableCloudDrift: true,
    enableContactShadows: true,
    enableAtlasVignette: true,
    seatSpriteScale: 1.08
  })
});

export const MAP_LENSES = [
  { id: 'political',      label: 'Political',       key: 'Q' },
  { id: 'parchment_atlas',label: 'Parchment',       key: 'O' },
  { id: 'wars_occupation',label: 'Wars & Occ.',     key: 'Z' },
  { id: 'diplomacy',      label: 'Diplomacy',       key: 'X' },
  { id: 'claims_dejure',  label: 'Claims & De-Jure',key: 'G' },
  { id: 'locations_24k',  label: '24k Survey Cells',key: 'W' },
  { id: 'frontier_writs', label: 'Frontier Writs',  key: 'E' },
  { id: 'trade',          label: 'Trade',           key: 'R' },
  { id: 'supply',         label: 'Supply',          key: 'T' },
  { id: 'pops_unrest',    label: 'POPs / Unrest',   key: 'Y' },
  { id: 'electors',       label: 'Electors',        key: 'U' },
  { id: 'terrain',        label: 'Terrain',         key: 'H' },
  { id: 'weather',        label: 'Weather',         key: 'K' },
  { id: 'fog_of_war',     label: 'Fog of War',      key: 'F' },
  { id: 'economy_wealth', label: 'Economy & Wealth',key: 'V' },
  { id: 'military_garrison', label: 'Military & Garrisons', key: 'D' }
];

export const MAP_LENS_LEGENDS = Object.freeze({
  political: {
    title: 'Political Realms & Occupation',
    subtitle: 'Legal realm colour + diagonal hatching for military occupation',
    items: [
      { color: '#c6a25c', pattern: 'solid', label: 'Garamov Domain (Legal Owner)' },
      { color: '#9c4146', pattern: 'solid', label: 'Sovereign Realm Borders' },
      { color: '#d4b36e', pattern: 'striped', label: 'Temporary Military Occupation (Not Annexed)' },
      { color: '#e26064', pattern: 'dashed', label: 'Active Overland Siege Ring' }
    ]
  },
  parchment_atlas: {
    title: 'Illuminated Parchment Atlas',
    subtitle: 'Surveyed vellum cartography with live borders & occupation hatching',
    items: [
      { color: '#d9c69e', pattern: 'solid', label: 'Surveyed Continental Realm' },
      { color: '#3a2a1a', pattern: 'solid', label: 'Authoritative Realm Frontier' },
      { color: '#b47840', pattern: 'striped', label: 'Occupied Holding (Pending Peace)' }
    ]
  },
  wars_occupation: {
    title: 'Wars, Fronts & Occupations',
    subtitle: 'Active belligerents, occupied holdings, sieges & sworn truces',
    items: [
      { color: '#caa64e', pattern: 'solid', label: 'Garamov Domain (Player)' },
      { color: '#409868', pattern: 'solid', label: 'Allied Belligerents' },
      { color: '#b83636', pattern: 'solid', label: 'Active Enemy Belligerents' },
      { color: '#d64842', pattern: 'striped', label: 'Temporarily Occupied Holding' },
      { color: '#8494a4', pattern: 'solid', label: 'Sworn Truce Active' }
    ]
  },
  diplomacy: {
    title: 'Diplomatic Standing (13 Polities)',
    subtitle: 'Live treaties, transit writs, alliances, rivalries & truces',
    items: [
      { color: '#d0ac54', pattern: 'solid', label: 'Garamov Domain' },
      { color: '#3e9c6a', pattern: 'solid', label: 'Alliance / Defensive Pact' },
      { color: '#4a8eae', pattern: 'solid', label: 'Transit Writ / Trade Compact' },
      { color: '#c08034', pattern: 'solid', label: 'Rivalry / Trade Embargo' },
      { color: '#bc3838', pattern: 'solid', label: 'Active War / Hostile' },
      { color: '#8e9cac', pattern: 'solid', label: 'Active Truce' }
    ]
  },
  claims_dejure: {
    title: 'Claims & De-Jure Hierarchy',
    subtitle: 'Registered territorial claims & Electoral seats across 68 regions & 420 counties',
    items: [
      { color: '#d6b04c', pattern: 'solid', label: 'Garamov Domain Registered Claim' },
      { color: '#865cac', pattern: 'solid', label: 'Elector Seat Jurisdiction' },
      { color: '#b25c44', pattern: 'solid', label: 'Foreign / Contested Claim' },
      { color: '#363c48', pattern: 'solid', label: 'Uncontested Holding' }
    ]
  },
  locations_24k: {
    title: '24,000 Survey Terrain Cells',
    subtitle: '24,000 spatial cells · 1,080 sites · 420 counties · 68 regions',
    items: [
      { color: '#c6a25c', pattern: 'solid', label: 'Canonical Seats (120) & Regional Holdings (960)' },
      { color: '#6b7a8a', pattern: 'solid', label: 'Survey Terrain Cells (Inspection Only)' }
    ]
  },
  frontier_writs: {
    title: 'Closed-Frontier Writs (565 km)',
    subtitle: '121 Pillars · 31 Watch Stations · Revocable Transit Permits',
    items: [
      { color: '#c6a25c', pattern: 'solid', label: 'Garamov Closed Sanctuary' },
      { color: '#449866', pattern: 'solid', label: 'Stamped Transit Writ Active' },
      { color: '#303642', pattern: 'solid', label: 'No Entry Permit (Interception Enforced)' }
    ]
  },
  trade: {
    title: 'Continental Trade Corridors',
    subtitle: 'Live caravan throughput & corridor blockades',
    items: [
      { color: '#cca44a', pattern: 'solid', label: 'Open Corridor (Full Flow)' },
      { color: '#c28838', pattern: 'solid', label: 'Strained Corridor (Price Spike)' },
      { color: '#b6403a', pattern: 'solid', label: 'Disrupted / Blockaded Corridor' },
      { color: '#303a48', pattern: 'solid', label: 'Off-Corridor Hinterland' }
    ]
  },
  supply: {
    title: 'Military Supply & Depots',
    subtitle: 'Live owned, occupied & allied forward supply reachability',
    items: [
      { color: '#3aa268', pattern: 'solid', label: 'Active Friendly / Occupied Supply Depot' },
      { color: '#a88640', pattern: 'solid', label: 'Stretched Supply / Moderate Stores' },
      { color: '#ae3636', pattern: 'solid', label: 'Cut Off / Hostile / Besieged Node' }
    ]
  },
  pops_unrest: {
    title: 'POPs, Scarcity & Unrest',
    subtitle: 'Live local compliance & partisan uprising risk',
    items: [
      { color: '#3a8660', pattern: 'solid', label: 'Calm (0–21% Unrest)' },
      { color: '#ae8a3a', pattern: 'solid', label: 'Strained (22–41% Unrest)' },
      { color: '#c46a30', pattern: 'solid', label: 'Volatile (42–69% Unrest)' },
      { color: '#b83030', pattern: 'solid', label: 'Revolt Risk (70%+ Unrest)' }
    ]
  },
  electors: {
    title: 'Seven Electors Quorum (4 of 7)',
    subtitle: 'Live High Throne authentication standings',
    items: [
      { color: '#d0a848', pattern: 'solid', label: 'Pledged / Authenticated to Eldar' },
      { color: '#907e56', pattern: 'solid', label: 'Undecided / Bargaining Open' },
      { color: '#ac4a48', pattern: 'solid', label: 'Leaning Rival Claimant' },
      { color: '#2e3644', pattern: 'solid', label: 'Non-Elector Polity' }
    ]
  },
  terrain: {
    title: 'Physical Terrain & Elevation',
    subtitle: 'Alpine passes, 18 rivers, marshlands & steppe relief',
    items: [
      { color: '#7a8f74', pattern: 'solid', label: 'Highland Valleys & Farmland' },
      { color: '#5c6b5c', pattern: 'solid', label: 'Deep Forest & Marsh' },
      { color: '#c4b898', pattern: 'solid', label: 'Steppe Plains & Arid Wastes' },
      { color: '#dce4ec', pattern: 'solid', label: 'Glacier Peaks & Snowline Passes' }
    ]
  },
  weather: {
    title: 'Seasonal Weather & Frost',
    subtitle: 'Seasonal snowline & winter march-rate impact; regional Blackfrost reports are in the Frontier panel',
    items: [
      { color: '#a6cee8', pattern: 'solid', label: 'Deep Winter / Heavy Snowfall' },
      { color: '#547e9e', pattern: 'solid', label: 'Highland Frost / Cold Passes' },
      { color: '#52724e', pattern: 'solid', label: 'Clear / Temperate Campaigning' }
    ]
  },
  fog_of_war: {
    title: 'Intelligence & Fog of War',
    subtitle: 'Owned/occupied sightlines, 31 watch stations, scouts & allied intelligence',
    items: [
      { color: '#d4b36e', pattern: 'solid', label: 'Direct Observation (Today)' },
      { color: '#6b7a8c', pattern: 'solid', label: 'Dated Courier / Scout Report' },
      { color: '#10141c', pattern: 'solid', label: 'Unobserved (Shrouded)' }
    ]
  },
  economy_wealth: {
    title: 'Economy, Tax Base & Prosperity',
    subtitle: 'Imperial wealth centres, domain tax cores & war-devastated holdings',
    items: [
      { color: '#d4ae48', pattern: 'solid', label: 'Imperial Trade & Wealth Centre' },
      { color: '#449866', pattern: 'solid', label: 'Prosperous / Domain Tax Core' },
      { color: '#b0823a', pattern: 'solid', label: 'Strained Frontier Economy' },
      { color: '#a83634', pattern: 'solid', label: 'Occupied / War-Devastated' }
    ]
  },
  military_garrison: {
    title: 'Military Strength & Garrisons',
    subtitle: 'Fortified citadels, domain strongholds, sieges & occupation garrisons',
    items: [
      { color: '#d0aa4c', pattern: 'solid', label: 'Garamov Fortified Stronghold' },
      { color: '#5486c6', pattern: 'solid', label: 'Major Foreign Citadel (400+ Garrison)' },
      { color: '#4a9284', pattern: 'solid', label: 'Regional Garrison Hold' },
      { color: '#c46834', pattern: 'solid', label: 'Occupied Military Garrison' },
      { color: '#d6443e', pattern: 'solid', label: 'Active Overland Siege' }
    ]
  }
});

/**
 * Style metadata for curved Empire/Polity typography.
 * Actual (x, y) placement is derived dynamically from calibrated visual interior poles
 * (getCalibratedPolityVisualPoles()) so every title sits inside its true territory.
 */
const EMPIRE_LABEL_STYLE = Object.freeze({
  garamov_domain: { arc: -0.04, minTier: 2, shortAtL1: 'GARAMOV DOMAIN' },
  garam:          { arc: -0.05, minTier: 1, shortAtL1: 'GARAM EMPIRE' },
  valedorn:       { arc:  0.03, minTier: 1, shortAtL1: 'VALEDORN' },
  ashen:          { arc:  0.05, minTier: 1, shortAtL1: 'ASHEN EMPIRE' },
  steppe:         { arc: -0.05, minTier: 1, shortAtL1: 'EASTERN STEPPE EMPIRE' },
  avarran:        { arc: -0.04, minTier: 1, shortAtL1: 'AVARRAN EMPIRE' },
  ordel:          { arc:  0.05, minTier: 1, shortAtL1: 'ORDEL RIVER EMPIRE' },
  skeld:          { arc: -0.06, minTier: 1, shortAtL1: 'SKELD EMPIRE' },
  thornwald:      { arc:  0.04, minTier: 1, shortAtL1: 'THORNWALD EMPIRE' },
  veyrmark:       { arc:  0.03, minTier: 2, shortAtL1: 'VEYRMARK' },
  lumenhold:      { arc:  0.02, minTier: 2, shortAtL1: 'LUMENHOLD' },
  marcher:        { arc: -0.03, minTier: 2, shortAtL1: 'MARCHER LEAGUE' },
  hollow_crown:   { arc: -0.04, minTier: 1, shortAtL1: 'HOLLOW CROWN' }
});

const PRIORITY_SETTLEMENT_IDS = new Set([
  'blackthorne_keep',
  'frostgate',
  'rimegard',
  'valedorn_city',
  'aurevannis',
  'thornhall',
  'silvercross',
  'lumenhold',
  'hollow_crown_citadel',
  'tiravel',
  'falcrest',
  'ordu_tengir',
  'krakens_reach'
]);

function settlementLabelPriority(s) {
  if (s.isCanonical === false) {
    if (s.tier === 'town') return 28;
    if (s.tier === 'fort') return 26;
    if (s.tier === 'port') return 25;
    if (s.tier === 'crossing') return 24;
    if (s.tier === 'depot' || s.tier === 'trade_post') return 20;
    if (s.tier === 'outpost' || s.tier === 'mine_camp') return 16;
    return 12;
  }
  if (s.id === 'blackthorne_keep') return 100;
  if (s.id === 'valedorn_city') return 98;
  if (s.id === 'rimegard' || s.id === 'aurevannis' || s.id === 'thornhall') return 95;
  if (s.id === 'silvercross' || s.id === 'lumenhold' || s.id === 'hollow_crown_citadel') return 92;
  if (s.id === 'frostgate') return 90;
  if (s.tier === 'capital') return 85;
  if (s.isDomainInterior) return 70;
  if (s.tier === 'city') return 60;
  return 40;
}

export function resolveSettlementSpriteKind(s) {
  if (!s) return 'watchtower';
  if (s.id === 'blackthorne_keep') return 'blackthorne-keep';
  if (s.id === 'hollow_crown_citadel' || s.id === 'elyrath_ruins' || s.id === 'the_monolith' || s.tier === 'ruin') return 'ancient-ruin';
  const terr = String(s.terrain || '').toLowerCase();
  const nm = String(s.name || '').toLowerCase();
  if (s.id === 'blackfen' || s.id === 'greybridge' || s.id === 'crownbridge' || s.id === 'floodgate_keep' || terr.includes('bridge')) return 'stone-bridge';
  if (terr === 'river_port') return 'river-port';
  if (terr === 'sea_cliff_fort') return 'coastal-fortress';
  if (s.tier === 'port' || s.id === 'krakens_reach' || terr.includes('harb') || terr.includes('port')) return 'harbor-port';
  if (terr === 'alpine_pass' || terr === 'cliff_pass' || s.id === 'frostgate' || s.id === 'ashen_stair' || s.id === 'widows_notch' || s.id === 'rimewatch_fort') return 'alpine-pass-fort';
  if (s.tier === 'crossing') {
    if (/(bridge|ford|ferry|sluice|weir)\b/.test(nm) || terr.includes('river') || terr.includes('ford') || (s.isCanonical === false && terr !== 'alpine_pass' && terr !== 'cliff_pass')) {
      return 'stone-bridge';
    }
    return 'fortress-crossing';
  }
  if (s.polityId === 'steppe' && (s.tier === 'capital' || s.tier === 'city' || (s.isCanonical === false && s.tier === 'town'))) return 'steppe-ordu';
  if (s.tier === 'capital') return 'walled-citadel-sprawl';
  if (s.isCrossing || s.tier === 'fort') return 'fortress-crossing';
  if (s.tier === 'city') return 'walled-city';
  if (s.isCanonical === false && s.tier === 'town') return 'walled-city';
  if (s.tier === 'town' || s.tier === 'village' || s.tier === 'depot' || s.tier === 'trade_post') return 'estate-village';
  return 'watchtower';
}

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
      continentalMax: Math.max(0.18, fitZoom * 1.8),
      regionalMax: 0.95,
      localMax: 2.40
    }
  };
}

/**
 * Pure camera clamping helper that keeps the viewport strictly inside [0..worldWidth] × [0..worldHeight]
 * based on half-viewport world extents (or centers on the axis when zoomed out beyond world size).
 */
export function computeClampedCamera({
  camX,
  camY,
  scale,
  viewportWidth,
  viewportHeight,
  worldWidth = WORLD_WIDTH,
  worldHeight = WORLD_HEIGHT,
  insetLeft = 0,
  insetRight = 0,
  insetTop = 0,
  insetBottom = 0
} = {}) {
  const safeScale = Math.max(0.01, Number(scale) || 0.25);
  const safeViewW = Math.max(240, Number(viewportWidth) || 1280);
  const safeViewH = Math.max(240, Number(viewportHeight) || 720);
  const safeWorldW = Math.max(1, Number(worldWidth) || WORLD_WIDTH);
  const safeWorldH = Math.max(1, Number(worldHeight) || WORLD_HEIGHT);

  const safeLeft = Math.max(0, Number(insetLeft) || 0);
  const safeRight = Math.max(0, Number(insetRight) || 0);
  const safeTop = Math.max(0, Number(insetTop) || 0);
  const safeBottom = Math.max(0, Number(insetBottom) || 0);

  const halfW = (safeViewW * 0.5) / safeScale;
  const halfH = (safeViewH * 0.5) / safeScale;
  const effViewW = Math.max(180, safeViewW - safeLeft - safeRight);
  const effViewH = Math.max(160, safeViewH - safeTop - safeBottom);
  const effHalfW = (effViewW * 0.5) / safeScale;
  const effHalfH = (effViewH * 0.5) / safeScale;
  const offsetWorldX = (safeRight - safeLeft) / (2 * safeScale);
  const offsetWorldY = (safeBottom - safeTop) / (2 * safeScale);

  const clampedX = effHalfW * 2 >= safeWorldW
    ? (safeWorldW * 0.5 + offsetWorldX)
    : Math.max(
        effHalfW - safeLeft / safeScale,
        Math.min(safeWorldW - effHalfW + safeRight / safeScale, Number.isFinite(camX) ? camX : safeWorldW * 0.5 + offsetWorldX)
      );
  const clampedY = effHalfH * 2 >= safeWorldH
    ? (safeWorldH * 0.5 + offsetWorldY)
    : Math.max(
        effHalfH - safeTop / safeScale,
        Math.min(safeWorldH - effHalfH + safeBottom / safeScale, Number.isFinite(camY) ? camY : safeWorldH * 0.5 + offsetWorldY)
      );

  return { camX: clampedX, camY: clampedY, halfW, halfH };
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
    this.overlayToggles = {
      settlements: true,
      frontiers: true,
      trade: true,
      flashpoints: true,
      watchLighting: true,
      characterPresence: false
    };
    this.hoveredLocId = -1;
    this.hoveredSettlementId = null;
    this.hoveredDeepReach = false;
    this.selectedDeepReach = false;
    this.hoveredRoutePreview = null;
    this.selectedSettlementId = 'blackthorne_keep';
    this.useNatoCounters = false;

    this.penActive = false;
    this.penStrokes = [];
    this.activeStroke = null;
    this.battleReplayOverlay = null;

    this.terrainBaker = new TerrainChunkBaker(this.world, {
      maxCachedChunks: 64,
      chunkRenderSize: typeof OffscreenCanvas !== 'undefined' ? 256 : 128
    });

    this.animTime = 0;
    this.lastFrameRenderMs = 0.8;
    this.graphicsProfileMode = 'balanced';
    this.effectiveGraphicsProfileId = 'balanced';
    this._frameWindow = new Float32Array(60);
    this._frameWindowIdx = 0;
    this._frameWindowFilled = false;
    this._weatherPoolCount = 220;
    this.lastPlacedLabels = [];
    this._labelBuckets = new Map();
    this.locationImageCache = new Map();
    this.bannerImgCache = new Map();
    this.curvedLabelCache = new Map();
    this.polityMap = new Map(POLITIES.map(p => [p.id, p]));
    this.roadCache = null;
    this.staticVectorBatches = null;
    this.panVelX = 0;
    this.panVelY = 0;
    this.zoomAnchorClientX = null;
    this.zoomAnchorClientY = null;
    this._parchmentPattern = null;
    this._parchmentPatternImg = null;
    this._brazierHaloCanvas = null;
    this._weatherPool = new Float32Array(this._weatherPoolCount * 4);
    for (let i = 0; i < this._weatherPoolCount; i++) {
      const off = i * 4;
      this._weatherPool[off] = ((i * 7919) % 1000) / 1000;
      this._weatherPool[off + 1] = ((i * 4211) % 1000) / 1000;
      this._weatherPool[off + 2] = 0.018 + ((i * 37) % 19) * 0.0014;
      this._weatherPool[off + 3] = 0.048 + ((i * 53) % 23) * 0.0022;
    }
    this.strategicLocations = (Array.isArray(this.world?.allNavigableLocations) && this.world.allNavigableLocations.length)
      ? this.world.allNavigableLocations
      : CANON_SETTLEMENTS;
    this.strategicById = new Map();
    this.settlementChunks = new Array(CHUNKS_X * CHUNKS_Y);
    for (let i = 0; i < this.settlementChunks.length; i++) this.settlementChunks[i] = [];
    for (let i = 0; i < this.strategicLocations.length; i++) {
      const st = this.strategicLocations[i];
      if (!st || !Number.isFinite(st.x) || !Number.isFinite(st.y)) continue;
      this.strategicById.set(st.id, st);
      const cx = Math.max(0, Math.min(CHUNKS_X - 1, Math.floor(st.x / CHUNK_SIZE)));
      const cy = Math.max(0, Math.min(CHUNKS_Y - 1, Math.floor(st.y / CHUNK_SIZE)));
      this.settlementChunks[cy * CHUNKS_X + cx].push(st);
    }
    this.selectedDiplomacyPolityId = 'garamov_domain';
    this._dynamicPolesRev = -1;
    this._dynamicPoles = null;
    this.onAssetLoad = null;
    this._cachedCanvasRect = null;
    this._hudInsetMinScale = null;
    if (typeof ResizeObserver !== 'undefined' && this.canvas) {
      try {
        this._resizeObserver = new ResizeObserver(() => {
          this._cachedCanvasRect = this.canvas?.getBoundingClientRect?.() || null;
        });
        this._resizeObserver.observe(this.canvas);
      } catch {}
    }
    this.terrainBaker.onHdTileLoad = () => {
      if (typeof this.onAssetLoad === 'function') this.onAssetLoad();
    };
  }

  hasNearbySettlement(wx, wy, radius = 140, canonicalOnly = false) {
    const cx0 = Math.max(0, Math.floor((wx - radius) / CHUNK_SIZE));
    const cx1 = Math.min(CHUNKS_X - 1, Math.floor((wx + radius) / CHUNK_SIZE));
    const cy0 = Math.max(0, Math.floor((wy - radius) / CHUNK_SIZE));
    const cy1 = Math.min(CHUNKS_Y - 1, Math.floor((wy + radius) / CHUNK_SIZE));
    const r2 = radius * radius;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const list = this.settlementChunks[cy * CHUNKS_X + cx];
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (canonicalOnly && item.isCanonical === false) continue;
          const dx = wx - item.x;
          const dy = wy - item.y;
          if (dx * dx + dy * dy < r2) return true;
        }
      }
    }
    return false;
  }

  /**
   * Single authoritative visibility predicate shared by both rendering and hit-testing
   * across all 1,080 navigable strategic locations (120 canonical + 960 generated).
   */
  isLocationVisibleAtTier(s, tier) {
    if (!s) return false;
    if (s.id === this.selectedSettlementId || s.id === this.hoveredSettlementId) return true;
    if (s.isCanonical !== false) {
      const isIconicL1 = PRIORITY_SETTLEMENT_IDS.has(s.id) || s.tier === 'capital' || s.id === 'blackfen' || s.id === 'goldmere' || s.id === 'ironvale';
      if (tier === 1) return isIconicL1;
      if (tier === 2) return isIconicL1 || Boolean(s.hasIllustratedPlate) || s.tier === 'city' || Boolean(s.isDomainInterior) || Boolean(s.isCrossing);
      return true;
    }
    if (tier === 1) return false;
    if (tier === 2) return s.tier === 'town' || s.tier === 'port' || s.tier === 'fort' || s.tier === 'crossing';
    return true;
  }

  getBrazierHaloSprite() {
    if (this._brazierHaloCanvas) return this._brazierHaloCanvas;
    if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return null;
    const sz = 64;
    const c = typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(sz, sz)
      : Object.assign(document.createElement('canvas'), { width: sz, height: sz });
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const grad = gctx.createRadialGradient(sz * 0.5, sz * 0.5, 2, sz * 0.5, sz * 0.5, sz * 0.5);
    grad.addColorStop(0, 'rgba(255, 214, 128, 0.72)');
    grad.addColorStop(0.45, 'rgba(235, 148, 62, 0.28)');
    grad.addColorStop(1, 'rgba(235, 120, 42, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, sz, sz);
    this._brazierHaloCanvas = c;
    return c;
  }

  applyPanInertia(vxScreenPerSec, vyScreenPerSec) {
    this.panVelX = Math.max(-2800, Math.min(2800, Number(vxScreenPerSec) || 0));
    this.panVelY = Math.max(-2800, Math.min(2800, Number(vyScreenPerSec) || 0));
  }

  getBannerImage(entityId) {
    if (!entityId || typeof Image === 'undefined') return null;
    const key = String(entityId).trim().toLowerCase();
    let rec = this.bannerImgCache.get(key);
    if (!rec) {
      const url = resolveEffectiveBannerUrl(key, 'thumb');
      if (!url) return null;
      const img = new Image();
      img.decoding = 'async';
      rec = { img, loaded: false, failed: false };
      img.onload = () => {
        rec.loaded = true;
        if (typeof this.onAssetLoad === 'function') this.onAssetLoad();
      };
      img.onerror = () => {
        rec.failed = true;
      };
      img.src = url;
      this.bannerImgCache.set(key, rec);
    }
    return rec.loaded && !rec.failed && rec.img.naturalWidth > 0 ? rec.img : null;
  }

  getCachedStaticVectorBatches() {
    if (this.staticVectorBatches || typeof Path2D === 'undefined') return this.staticVectorBatches;
    const riverCore = new Path2D();
    const riverNarrow = new Path2D();
    const riverMid = new Path2D();
    const riverWide = new Path2D();
    const subdividedRivers = getSubdividedMajorRivers();
    for (const river of subdividedRivers) {
      const pts = river.points;
      if (!pts || pts.length < 2) continue;
      riverCore.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        riverCore.lineTo(pts[i].x, pts[i].y);
      }
      let activeBucket = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const w = (p0.w + p1.w) * 0.5;
        const target = w <= 4.5 ? riverNarrow : w <= 9.5 ? riverMid : riverWide;
        if (target !== activeBucket) {
          target.moveTo(p0.x, p0.y);
          activeBucket = target;
        }
        target.lineTo(p1.x, p1.y);
      }
    }
    const imperialHighway = new Path2D();
    const regionalRoad = new Path2D();
    const causewayRoad = new Path2D();
    const seaLane = new Path2D();
    const riverLane = new Path2D();
    for (const edge of ROUTE_EDGES) {
      if (edge.sealed) continue;
      const a = this.sim?.graph?.getNode?.(edge.from);
      const b = this.sim?.graph?.getNode?.(edge.to);
      if (!a || !b) continue;
      const bucket = edge.tier === 'sea'
        ? seaLane
        : edge.tier === 'river'
          ? riverLane
          : edge.tier === 'imperial'
            ? imperialHighway
            : ((edge.from === 'blackfen' || edge.to === 'blackfen') ? causewayRoad : regionalRoad);
      traceEdgePath(bucket, a, b, edge);
    }
    this.staticVectorBatches = {
      riverCore,
      riverNarrow,
      riverMid,
      riverWide,
      imperialHighway,
      regionalRoad,
      causewayRoad,
      seaLane,
      riverLane
    };
    return this.staticVectorBatches;
  }

  /**
   * Precompute river polyline segments and road-river bridge crossing coordinates
   * cleanly once so per-frame road/bridge rendering spends near-zero geometry CPU.
   */
  getCachedRoadAndBridgeData() {
    if (this.roadCache) return this.roadCache;
    const riverSegs = [];
    const subdividedRivers = getSubdividedMajorRivers();
    for (const river of subdividedRivers) {
      const pts = river.points || [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        riverSegs.push({
          x1: p0.x,
          y1: p0.y,
          x2: p1.x,
          y2: p1.y,
          w: (p0.w + p1.w) * 0.5,
          riverAngle: Math.atan2(p1.y - p0.y, p1.x - p0.x)
        });
      }
    }

    const segIntersect = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const rX = bx - ax, rY = by - ay;
      const sX = dx - cx, sY = dy - cy;
      const denom = rX * sY - rY * sX;
      if (Math.abs(denom) < 1e-6) return null;
      const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
      const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
      if (t >= 0.05 && t <= 0.95 && u >= 0 && u <= 1) {
        // Bridge deck spans perpendicular to local river tangent (sX, sY)
        return { x: ax + t * rX, y: ay + t * rY, angle: Math.atan2(sY, sX) + Math.PI * 0.5 };
      }
      return null;
    };

    const bridges = [];
    const checkedSeen = new Set();
    const allEdges = Array.isArray(this.sim?.graph?.edges) && this.sim.graph.edges.length
      ? this.sim.graph.edges
      : ROUTE_EDGES;

    for (let ei = 0; ei < allEdges.length; ei++) {
      const edge = allEdges[ei];
      if (edge.tier === 'sea' || edge.tier === 'river') continue;
      const ek = edge.from < edge.to ? `${edge.from}::${edge.to}` : `${edge.to}::${edge.from}`;
      if (checkedSeen.has(ek)) continue;
      checkedSeen.add(ek);
      const a = this.sim?.graph?.getNode ? this.sim.graph.getNode(edge.from) : null;
      const b = this.sim?.graph?.getNode ? this.sim.graph.getNode(edge.to) : null;
      if (!a || !b) continue;
      let px = a.x, py = a.y;
      for (let s = 1; s <= 5; s++) {
        const t = s / 5;
        const pos = sampleEdgeCurve(a, b, edge, t);
        let hitFound = false;
        for (let ri = 0; ri < riverSegs.length; ri++) {
          const rs = riverSegs[ri];
          if (Math.max(px, pos.x) < Math.min(rs.x1, rs.x2) - 8 || Math.min(px, pos.x) > Math.max(rs.x1, rs.x2) + 8 ||
              Math.max(py, pos.y) < Math.min(rs.y1, rs.y2) - 8 || Math.min(py, pos.y) > Math.max(rs.y1, rs.y2) + 8) {
            continue;
          }
          const hit = segIntersect(px, py, pos.x, pos.y, rs.x1, rs.y1, rs.x2, rs.y2);
          if (hit) {
            bridges.push({ x: hit.x, y: hit.y, angle: hit.angle, width: rs.w, tier: edge.tier || 'road' });
            hitFound = true;
            break;
          }
        }
        px = pos.x;
        py = pos.y;
        if (hitFound && !edge.isCanonical) break;
      }
    }

    // Spatial bucket of non-canonical feeder edges into 32x16 chunks so L3/L4 renders only visible viewport edges
    const feederBuckets = new Array(CHUNKS_X * CHUNKS_Y);
    for (let i = 0; i < feederBuckets.length; i++) feederBuckets[i] = [];
    for (let ei = 0; ei < allEdges.length; ei++) {
      const edge = allEdges[ei];
      if (edge.isCanonical) continue;
      const a = this.sim?.graph?.getNode ? this.sim.graph.getNode(edge.from) : null;
      const b = this.sim?.graph?.getNode ? this.sim.graph.getNode(edge.to) : null;
      if (!a || !b) continue;
      const minC = Math.max(0, Math.min(CHUNKS_X - 1, Math.floor(Math.min(a.x, b.x) / CHUNK_SIZE)));
      const maxC = Math.max(0, Math.min(CHUNKS_X - 1, Math.floor(Math.max(a.x, b.x) / CHUNK_SIZE)));
      const minR = Math.max(0, Math.min(CHUNKS_Y - 1, Math.floor(Math.min(a.y, b.y) / CHUNK_SIZE)));
      const maxR = Math.max(0, Math.min(CHUNKS_Y - 1, Math.floor(Math.max(a.y, b.y) / CHUNK_SIZE)));
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          feederBuckets[r * CHUNKS_X + c].push(edge);
        }
      }
    }

    // Precompute deterministic L3/L4 biome props per chunk (clear of water, rivers & settlements)
    const minRiverDistSq = (px, py) => {
      let best = Infinity;
      for (let ri = 0; ri < MAJOR_RIVERS.length; ri++) {
        const pts = MAJOR_RIVERS[ri].points;
        for (let i = 0; i < pts.length - 1; i++) {
          const x1 = pts[i].x, y1 = pts[i].y, x2 = pts[i + 1].x, y2 = pts[i + 1].y;
          const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
          const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
          const d2 = (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
          if (d2 < best) best = d2;
        }
      }
      return best;
    };

    const propBuckets = new Array(CHUNKS_X * CHUNKS_Y);
    for (let cy = 0; cy < CHUNKS_Y; cy++) {
      for (let cx = 0; cx < CHUNKS_X; cx++) {
        const list = [];
        for (let s = 0; s < 10; s++) {
          const hashA = ((cx * 73856093) ^ (cy * 19349663) ^ (s * 83492791)) >>> 0;
          const hashB = ((cx * 2971215073) ^ (cy * 480636121) ^ (s * 9712341)) >>> 0;
          const wx = cx * CHUNK_SIZE + 42 + (hashA % (CHUNK_SIZE - 84));
          const wy = cy * CHUNK_SIZE + 42 + (hashB % (CHUNK_SIZE - 84));
          const elev = sampleWorldElevation(wx, wy);
          if (elev < 0.045) continue;
          if (!isLandCoordinate(wx - 22, wy) || !isLandCoordinate(wx + 22, wy) ||
              !isLandCoordinate(wx, wy - 22) || !isLandCoordinate(wx, wy + 22)) {
            continue;
          }
          if (minRiverDistSq(wx, wy) < 1600) continue; // Keep trees/crops strictly out of river channels (>=40px)
          if (this.hasNearbySettlement(wx, wy, 92, true) || this.hasNearbySettlement(wx, wy, 48, false)) {
            continue;
          }
          const moist = sampleWorldMoisture(wx, wy);
          let kind = null;
          if (elev > 0.48) kind = 'alpine-crag';
          else if (wx > 6950 && wx < 8050 && wy > 4320 && wy < 5080) kind = 'marsh-reeds';
          else if (moist > 0.52) kind = wy < 3650 ? (elev > 0.30 ? 'pine-snow' : 'pine-dense') : (wx > 7800 && wy > 4900 ? 'oak-forest' : 'pine-dense');
          else if (elev < 0.28 && moist >= 0.40 && wx < 10600 && (s % 2 === 0)) kind = 'farmland-plots';
          if (kind) {
            list.push({ x: wx, y: wy, kind, scaleMul: 0.90 + ((hashA % 35) / 100) });
          }
        }
        propBuckets[cy * CHUNKS_X + cx] = list;
      }
    }

    // Add coastal anchored merchant ships strictly in open sea offshore of major coastal ports
    for (let si = 0; si < CANON_SETTLEMENTS.length; si++) {
      const st = CANON_SETTLEMENTS[si];
      if (st.waterAngleDeg == null || st.terrain === 'river_port') continue;
      const rad = (st.waterAngleDeg * Math.PI) / 180;
      const sx = Math.round(st.x + Math.cos(rad) * 76);
      const sy = Math.round(st.y + Math.sin(rad) * 76);
      if (sx < 60 || sx > WORLD_WIDTH - 60 || sy < 60 || sy > WORLD_HEIGHT - 60) continue;
      if (sampleWorldElevation(sx, sy) < -0.025) {
        const cx = Math.min(CHUNKS_X - 1, Math.max(0, Math.floor(sx / CHUNK_SIZE)));
        const cy = Math.min(CHUNKS_Y - 1, Math.max(0, Math.floor(sy / CHUNK_SIZE)));
        propBuckets[cy * CHUNKS_X + cx].push({ x: sx, y: sy, kind: 'merchant-ship', scaleMul: 0.85, seaAnchored: true });
      }
    }

    // Precompute per-chunk batched Path2D feeder objects (one Path2D per chunk+tier so L3/L4 renders in O(visibleChunks) strokes)
    let chunkFeederBatches = null;
    if (typeof Path2D !== 'undefined') {
      chunkFeederBatches = new Array(CHUNKS_X * CHUNKS_Y);
      for (let i = 0; i < feederBuckets.length; i++) {
        const list = feederBuckets[i];
        if (!list.length) {
          chunkFeederBatches[i] = null;
          continue;
        }
        const seaP = new Path2D();
        const rivP = new Path2D();
        const regMtnP = new Path2D();
        const regDirtP = new Path2D();
        const locMtnP = new Path2D();
        const locDirtP = new Path2D();
        let hasSea = false, hasRiv = false, hasRegMtn = false, hasRegDirt = false, hasLocMtn = false, hasLocDirt = false;
        const edgeKeys = [];
        for (let ei = 0; ei < list.length; ei++) {
          const edge = list[ei];
          const a = this.sim.graph.getNode(edge.from);
          const b = this.sim.graph.getNode(edge.to);
          if (!a || !b) continue;
          const ek = edge.from < edge.to ? `${edge.from}::${edge.to}` : `${edge.to}::${edge.from}`;
          edgeKeys.push(ek);
          const hTier = classifyRoadHierarchyTier(edge, a, b);
          if (edge.tier === 'sea') {
            hasSea = true;
            traceEdgePath(seaP, a, b, edge);
          } else if (edge.tier === 'river') {
            hasRiv = true;
            traceEdgePath(rivP, a, b, edge);
          } else if (hTier === 'local') {
            if (edge.tier === 'mountain') {
              hasLocMtn = true;
              traceEdgePath(locMtnP, a, b, edge);
            } else {
              hasLocDirt = true;
              traceEdgePath(locDirtP, a, b, edge);
            }
          } else if (edge.tier === 'mountain') {
            hasRegMtn = true;
            traceEdgePath(regMtnP, a, b, edge);
          } else {
            hasRegDirt = true;
            traceEdgePath(regDirtP, a, b, edge);
          }
        }
        chunkFeederBatches[i] = {
          sea: hasSea ? seaP : null,
          river: hasRiv ? rivP : null,
          regMountain: hasRegMtn ? regMtnP : null,
          regDirt: hasRegDirt ? regDirtP : null,
          locMountain: hasLocMtn ? locMtnP : null,
          locDirt: hasLocDirt ? locDirtP : null,
          edgeKeys
        };
      }
    }

    this.roadCache = { bridges, feederBuckets, chunkFeederBatches, propBuckets };
    return this.roadCache;
  }

  getLocationArtworkImage(artPath) {
    if (!artPath || typeof Image === 'undefined') return null;
    const url = formatArtUrl(artPath);
    if (!url) return null;
    let rec = this.locationImageCache.get(url);
    if (!rec) {
      const img = new Image();
      img.decoding = 'async';
      rec = { img, loaded: false, failed: false };
      img.onload = () => {
        rec.loaded = true;
        if (typeof this.onAssetLoad === 'function') this.onAssetLoad();
      };
      img.onerror = () => {
        rec.failed = true;
      };
      img.src = url;
      this.locationImageCache.set(url, rec);
    }
    return rec.loaded && !rec.failed && rec.img.naturalWidth > 0 ? rec.img : null;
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

  _getCachedCanvasRect() {
    if (this._cachedCanvasRect && this._cachedCanvasRect.width > 0 && this._cachedCanvasRect.height > 0) {
      return this._cachedCanvasRect;
    }
    const r = this.canvas?.getBoundingClientRect?.() || null;
    if (r && r.width > 0 && r.height > 0) {
      this._cachedCanvasRect = r;
    }
    return r;
  }

  _getViewportDimensions(viewW = null, viewH = null) {
    const rect = this._getCachedCanvasRect();
    const fallbackW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const fallbackH = typeof window !== 'undefined' ? window.innerHeight : 720;
    const w = Math.max(240, Number(viewW) || Number(rect?.width) || Number(this.canvas?.clientWidth) || fallbackW);
    const h = Math.max(240, Number(viewH) || Number(rect?.height) || Number(this.canvas?.clientHeight) || fallbackH);
    return { width: w, height: h };
  }

  updateResponsiveLimits(viewW, viewH) {
    const limits = computeResponsiveZoomLimits(viewW, viewH);
    this.fitScale = this._hudInsetMinScale ? Math.min(limits.fitZoom, this._hudInsetMinScale / 0.92) : limits.fitZoom;
    this.minScale = this._hudInsetMinScale ? Math.min(limits.minZoom, this._hudInsetMinScale) : limits.minZoom;
    this.maxScale = limits.maxZoom;
    this.tierLimits = limits.tiers;
    if (this.scale < this.minScale) this.scale = this.minScale;
    if (this.targetScale < this.minScale) this.targetScale = this.minScale;
    const clamped = computeClampedCamera({
      camX: this.camX,
      camY: this.camY,
      scale: this.scale,
      viewportWidth: viewW,
      viewportHeight: viewH
    });
    this.camX = clamped.camX;
    this.camY = clamped.camY;
    const clampedTarget = computeClampedCamera({
      camX: this.targetCamX,
      camY: this.targetCamY,
      scale: this.targetScale,
      viewportWidth: viewW,
      viewportHeight: viewH
    });
    this.targetCamX = clampedTarget.camX;
    this.targetCamY = clampedTarget.camY;
    return limits;
  }

  getZoomTier() {
    const cMax = this.tierLimits?.continentalMax ?? 0.18;
    const rMax = this.tierLimits?.regionalMax ?? 0.95;
    const lMax = this.tierLimits?.localMax ?? 2.40;
    if (this.scale <= cMax) return { tier: 1, name: 'L1 · Continental Atlas' };
    if (this.scale <= rMax) return { tier: 2, name: 'L2 · Regional Theatre' };
    if (this.scale <= lMax) return { tier: 3, name: 'L3 · Local & Districts' };
    return { tier: 4, name: 'L4 · Tactical Operational' };
  }

  animateTo(worldX, worldY, targetScale = null) {
    if (targetScale != null) {
      this.targetScale = Math.max(this.minScale, Math.min(this.maxScale, targetScale));
    }
    const vp = this._getViewportDimensions();
    const clamped = computeClampedCamera({
      camX: worldX,
      camY: worldY,
      scale: this.targetScale || this.scale,
      viewportWidth: vp.width,
      viewportHeight: vp.height
    });
    this.targetCamX = clamped.camX;
    this.targetCamY = clamped.camY;
    this.cameraAnimating = true;
  }

  _getHudInsets(viewW = null, viewH = null) {
    if (typeof document === 'undefined' || !this.canvas) {
      return { insetLeft: 0, insetRight: 0, insetTop: 0, insetBottom: 0 };
    }
    const vp = this._getViewportDimensions(viewW, viewH);
    const canvasRect = this.canvas.getBoundingClientRect?.() || { left: 0, top: 0, width: vp.width, height: vp.height };
    let insetLeft = 0;
    let insetRight = 0;
    let insetTop = 0;
    let insetBottom = 0;

    const rail = document.getElementById('leftStatecraftRail');
    if (rail && rail.offsetParent !== null) {
      const r = rail.getBoundingClientRect();
      if (r.width > 0 && r.right > canvasRect.left) {
        insetLeft = Math.max(insetLeft, Math.min(vp.width * 0.35, r.right - canvasRect.left + 8));
      }
    }
    const drawer = document.getElementById('statecraftDrawer');
    if (drawer && drawer.classList.contains('open')) {
      const r = drawer.getBoundingClientRect();
      if (r.width > 0 && r.right > canvasRect.left) {
        insetLeft = Math.max(insetLeft, Math.min(vp.width * 0.55, r.right - canvasRect.left + 8));
      }
    }
    const outliner = document.getElementById('rightOutliner');
    if (outliner && !outliner.classList.contains('collapsed') && outliner.offsetParent !== null) {
      const r = outliner.getBoundingClientRect();
      if (r.width > 0 && r.left < canvasRect.left + vp.width) {
        insetRight = Math.max(insetRight, Math.min(vp.width * 0.32, (canvasRect.left + vp.width) - r.left + 8));
      }
    }
    const topbar = document.querySelector('.hud-topbar');
    if (topbar && topbar.offsetParent !== null) {
      const r = topbar.getBoundingClientRect();
      if (r.height > 0) insetTop = Math.max(insetTop, Math.min(140, r.bottom - canvasRect.top + 6));
    }
    const bottomDock = document.querySelector('.bottom-command-dock, .bottom-status-strip, #bottomCommandDock');
    if (bottomDock && bottomDock.offsetParent !== null) {
      const r = bottomDock.getBoundingClientRect();
      if (r.height > 0 && r.top < canvasRect.top + vp.height) {
        insetBottom = Math.max(insetBottom, Math.min(160, (canvasRect.top + vp.height) - r.top + 8));
      }
    }
    return { insetLeft, insetRight, insetTop, insetBottom };
  }

  fitEntireWorld(animate = true) {
    const rect = this.canvas?.getBoundingClientRect?.();
    const vp = this._getViewportDimensions(rect?.width, rect?.height);
    if (rect && rect.width > 0 && rect.height > 0) {
      this.updateResponsiveLimits(rect.width, rect.height);
    }
    const insets = this._getHudInsets(vp.width, vp.height);
    const effW = Math.max(320, vp.width - insets.insetLeft - insets.insetRight);
    const effH = Math.max(220, vp.height - insets.insetTop - insets.insetBottom);
    const unobstructedFit = Math.min(effW / WORLD_WIDTH, effH / WORLD_HEIGHT) * 0.94;
    this.fitScale = unobstructedFit;
    this._hudInsetMinScale = unobstructedFit * 0.92;
    this.minScale = Math.min(this.minScale, this._hudInsetMinScale);
    const targetX = WORLD_WIDTH * 0.5 + (insets.insetRight - insets.insetLeft) / (2 * unobstructedFit);
    const targetY = WORLD_HEIGHT * 0.5 + (insets.insetBottom - insets.insetTop) / (2 * unobstructedFit);
    if (animate) {
      this.targetScale = Math.max(this.minScale, Math.min(this.maxScale, unobstructedFit));
      const clamped = computeClampedCamera({
        camX: targetX,
        camY: targetY,
        scale: this.targetScale,
        viewportWidth: vp.width,
        viewportHeight: vp.height,
        ...insets
      });
      this.targetCamX = clamped.camX;
      this.targetCamY = clamped.camY;
      this.cameraAnimating = true;
    } else {
      this.scale = Math.max(this.minScale, Math.min(this.maxScale, unobstructedFit));
      const clamped = computeClampedCamera({
        camX: targetX,
        camY: targetY,
        scale: this.scale,
        viewportWidth: vp.width,
        viewportHeight: vp.height,
        ...insets
      });
      this.camX = clamped.camX;
      this.camY = clamped.camY;
      this.targetCamX = this.camX;
      this.targetCamY = this.camY;
      this.targetScale = this.scale;
      this.cameraAnimating = false;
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
    if (targetScale != null) {
      this.scale = Math.max(this.minScale, Math.min(this.maxScale, targetScale));
    }
    const vp = this._getViewportDimensions();
    const clamped = computeClampedCamera({
      camX: worldX,
      camY: worldY,
      scale: this.scale,
      viewportWidth: vp.width,
      viewportHeight: vp.height
    });
    this.camX = clamped.camX;
    this.camY = clamped.camY;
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

  /**
   * Cursor-anchored smooth wheel zoom using exponential damping inside render().
   */
  smoothZoomAt(factor, clientX, clientY) {
    const vp = this._getViewportDimensions();
    const rect = this.canvas?.getBoundingClientRect?.();
    const rectW = rect?.width > 0 ? rect.width : vp.width;
    const rectH = rect?.height > 0 ? rect.height : vp.height;
    const sx = clientX - (rect?.left || 0);
    const sy = clientY - (rect?.top || 0);
    const baseScale = this.cameraAnimating ? this.targetScale : this.scale;
    const nextScale = Math.max(this.minScale, Math.min(this.maxScale, baseScale * factor));
    const worldX = (sx - rectW * 0.5) / this.scale + this.camX;
    const worldY = (sy - rectH * 0.5) / this.scale + this.camY;
    this.targetScale = nextScale;
    const rawTargetX = worldX - (sx - rectW * 0.5) / nextScale;
    const rawTargetY = worldY - (sy - rectH * 0.5) / nextScale;
    const clamped = computeClampedCamera({
      camX: rawTargetX,
      camY: rawTargetY,
      scale: nextScale,
      viewportWidth: rectW,
      viewportHeight: rectH
    });
    this.targetCamX = clamped.camX;
    this.targetCamY = clamped.camY;
    this.cameraAnimating = true;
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
    const vp = this._getViewportDimensions();
    const insets = this._getHudInsets(vp.width, vp.height);
    const clamped = computeClampedCamera({
      camX: this.camX,
      camY: this.camY,
      scale: this.scale,
      viewportWidth: vp.width,
      viewportHeight: vp.height,
      ...insets
    });
    this.camX = clamped.camX;
    this.camY = clamped.camY;
  }

  findDeepReachNear(worldX, worldY) {
    if (this.overlayToggles?.settlements === false) return null;
    return isDeepReachMapLocationHit(worldX, worldY, this.scale)
      ? DEEP_REACH_MAP_LOCATION
      : null;
  }

  findSettlementNear(worldX, worldY) {
    if (this.overlayToggles?.settlements === false) return null;
    const { tier } = this.getZoomTier();
    const canonHitRadius = tier >= 3 ? Math.max(44, 26 / this.scale) : Math.max(110, 26 / this.scale);
    const genHitRadius = Math.max(30, 20 / this.scale);
    const searchRadius = Math.max(canonHitRadius, genHitRadius);
    const cx0 = Math.max(0, Math.floor((worldX - searchRadius) / CHUNK_SIZE));
    const cx1 = Math.min(CHUNKS_X - 1, Math.floor((worldX + searchRadius) / CHUNK_SIZE));
    const cy0 = Math.max(0, Math.floor((worldY - searchRadius) / CHUNK_SIZE));
    const cy1 = Math.min(CHUNKS_Y - 1, Math.floor((worldY + searchRadius) / CHUNK_SIZE));

    let bestCanon = null;
    let bestCanonDist = canonHitRadius;
    let bestGen = null;
    let bestGenDist = genHitRadius;

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const bucket = this.settlementChunks[cy * CHUNKS_X + cx];
        for (let i = 0; i < bucket.length; i++) {
          const s = bucket[i];
          if (!this.isLocationVisibleAtTier(s, tier)) continue;
          const dx = s.x - worldX;
          const dy = s.y - worldY;
          if (Math.abs(dx) > searchRadius || Math.abs(dy) > searchRadius) continue;
          const d = Math.hypot(dx, dy);
          if (s.isCanonical !== false) {
            if (d < bestCanonDist) {
              bestCanonDist = d;
              bestCanon = s;
            }
          } else if (d < bestGenDist) {
            bestGenDist = d;
            bestGen = s;
          }
        }
      }
    }
    if (bestCanon) return bestCanon;
    if (bestGen) return bestGen;
    return null;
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
   * Render curved serif Empire typography along a quadratic arc with offscreen canvas caching.
   */
  drawCurvedEmpireLabel(ctx, text, cx, cy, fontSize, arcCurvature, fillStyle, strokeStyle = 'rgba(10, 13, 19, 0.90)') {
    const lineW = Math.max(2.6, 4.2 / this.scale);
    const roundedFont = Math.max(10, Math.round(fontSize));
    const qScale = Math.round(lineW * 2);
    const cacheKey = `${text}|${roundedFont}|${arcCurvature}|${fillStyle}|${strokeStyle}|${qScale}`;
    const chars = Array.from(text);
    const totalW = chars.length * fontSize * 0.80;

    if (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined') {
      let sprite = this.curvedLabelCache.get(cacheKey);
      if (!sprite) {
        if (this.curvedLabelCache.size >= 64) {
          const oldest = this.curvedLabelCache.keys().next().value;
          this.curvedLabelCache.delete(oldest);
        }
        const pad = Math.ceil(roundedFont * 1.4 + lineW * 2);
        const cw = Math.max(16, Math.ceil(chars.length * roundedFont * 0.80 + pad * 2));
        const maxSag = Math.abs(chars.length * roundedFont * 0.80 * arcCurvature * 0.26);
        const ch = Math.max(16, Math.ceil(roundedFont * 1.8 + maxSag * 2 + pad));
        const off = typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(cw, ch)
          : (() => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; })();
        const octx = off.getContext('2d');
        octx.font = `700 ${roundedFont}px 'Cinzel', Georgia, serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.strokeStyle = strokeStyle;
        octx.lineWidth = lineW;
        octx.fillStyle = fillStyle;
        const cTotalW = chars.length * roundedFont * 0.80;
        const startX = -cTotalW * 0.5;
        const stepX = cTotalW / Math.max(1, chars.length - 1);
        octx.translate(cw * 0.5, ch * 0.5);
        for (let i = 0; i < chars.length; i++) {
          const u = chars.length > 1 ? (i / (chars.length - 1)) * 2 - 1 : 0;
          const x = startX + i * stepX;
          const y = (u * u - 0.5) * cTotalW * arcCurvature * 0.26;
          const angle = u * arcCurvature * 0.45;
          octx.save();
          octx.translate(x, y);
          octx.rotate(angle);
          octx.strokeText(chars[i], 0, 0);
          octx.fillText(chars[i], 0, 0);
          octx.restore();
        }
        sprite = { canvas: off, w: cw, h: ch, fontPx: roundedFont };
        this.curvedLabelCache.set(cacheKey, sprite);
      }
      const ratio = fontSize / sprite.fontPx;
      const dw = sprite.w * ratio;
      const dh = sprite.h * ratio;
      ctx.drawImage(sprite.canvas, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
      return;
    }

    ctx.save();
    ctx.font = `700 ${fontSize}px 'Cinzel', Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineW;
    ctx.fillStyle = fillStyle;
    const startX = -totalW * 0.5;
    const stepX = totalW / Math.max(1, chars.length - 1);
    ctx.translate(cx, cy);
    for (let i = 0; i < chars.length; i++) {
      const u = chars.length > 1 ? (i / (chars.length - 1)) * 2 - 1 : 0;
      const x = startX + i * stepX;
      const y = (u * u - 0.5) * totalW * arcCurvature * 0.26;
      const angle = u * arcCurvature * 0.45;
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
    const rect = this._getCachedCanvasRect() || { width: this.canvas?.clientWidth || 1280, height: this.canvas?.clientHeight || 720 };
    const viewW = Math.max(1, Math.floor(rect.width));
    const viewH = Math.max(1, Math.floor(rect.height));
    this.updateResponsiveLimits(viewW, viewH);

    const clampedDt = Math.max(0.004, Math.min(0.05, dt));
    if (this.cameraAnimating) {
      const blend = 1 - Math.exp(-14 * clampedDt);
      this.camX += (this.targetCamX - this.camX) * blend;
      this.camY += (this.targetCamY - this.camY) * blend;
      this.scale += (this.targetScale - this.scale) * blend;
      if (
        Math.abs(this.targetCamX - this.camX) < 1.2 &&
        Math.abs(this.targetCamY - this.camY) < 1.2 &&
        Math.abs(this.targetScale - this.scale) < 0.0015
      ) {
        this.camX = this.targetCamX;
        this.camY = this.targetCamY;
        this.scale = this.targetScale;
        this.cameraAnimating = false;
      }
      this.clampCamera();
    } else if (Math.abs(this.panVelX) > 4 || Math.abs(this.panVelY) > 4) {
      this.camX -= (this.panVelX * clampedDt) / this.scale;
      this.camY -= (this.panVelY * clampedDt) / this.scale;
      const decay = Math.exp(-10 * clampedDt);
      this.panVelX *= decay;
      this.panVelY *= decay;
      this.clampCamera();
      this.targetCamX = this.camX;
      this.targetCamY = this.camY;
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

    const isParchment = this.lens === 'parchment_atlas';
    const hasColorPlates = this.terrainBaker.hasReliefPlates('relief-color');
    const hasShadePlates = this.terrainBaker.hasReliefPlates('relief-shade');

    // 1. Base 4K -> 8K Blender Cycles PBR Relief Plates (or Illuminated Parchment Atlas) + CK3 Tint
    if (isParchment && hasShadePlates) {
      ctx.fillStyle = '#c8bfaa';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      this.terrainBaker.drawReliefPlates(ctx, 'relief-shade', minWX, minWY, maxWX, maxWY, this.scale);
      ctx.fillStyle = 'rgba(222, 204, 166, 0.34)';
      ctx.fillRect(minWX, minWY, maxWX - minWX, maxWY - minWY);
      const polOverlay = this.terrainBaker.getPoliticalOverlaySurface('parchment_atlas', this.sim);
      if (polOverlay) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.globalAlpha = this.scale >= 0.65 ? 0.52 : 1.0;
        if (this.scale >= 0.45 && polOverlay.width > 0 && polOverlay.height > 0) {
          const sx = (minWX / WORLD_WIDTH) * polOverlay.width;
          const sy = (minWY / WORLD_HEIGHT) * polOverlay.height;
          const sw = Math.max(1, ((maxWX - minWX) / WORLD_WIDTH) * polOverlay.width);
          const sh = Math.max(1, ((maxWY - minWY) / WORLD_HEIGHT) * polOverlay.height);
          ctx.drawImage(polOverlay, sx, sy, sw, sh, minWX, minWY, maxWX - minWX, maxWY - minWY);
        } else {
          ctx.drawImage(polOverlay, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        }
        ctx.restore();
      }
      const parchImg = this.terrainBaker.textures.parchment;
      if (parchImg && parchImg.complete && parchImg.naturalWidth > 0) {
        if (!this._parchmentPattern || this._parchmentPatternImg !== parchImg) {
          this._parchmentPattern = ctx.createPattern(parchImg, 'repeat');
          this._parchmentPatternImg = parchImg;
        }
        if (this._parchmentPattern) {
          ctx.save();
          ctx.globalAlpha = 0.20;
          ctx.globalCompositeOperation = 'multiply';
          ctx.fillStyle = this._parchmentPattern;
          ctx.fillRect(minWX, minWY, maxWX - minWX, maxWY - minWY);
          ctx.restore();
        }
      }
    } else if (hasColorPlates) {
      this.terrainBaker.drawReliefPlates(ctx, 'relief-color', minWX, minWY, maxWX, maxWY, this.scale);
      const polOverlay = this.terrainBaker.getPoliticalOverlaySurface(this.lens, this.sim, this.selectedDiplomacyPolityId);
      if (polOverlay) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        // CK3/EU5 dynamic zoom-morph: full translucent political wash at Continental L1, fading out into sunlit terrain as camera zooms into L3-L4
        const morphAlpha = this.lens === 'political'
          ? (this.scale <= 0.24 ? 0.94 : this.scale >= 0.78 ? 0.14 : 0.94 - ((this.scale - 0.24) / 0.54) * 0.80)
          : (this.scale >= 0.45 ? 0.56 : 1.0);
        ctx.globalAlpha = morphAlpha;
        if (this.scale >= 0.45 && polOverlay.width > 0 && polOverlay.height > 0) {
          const sx = (minWX / WORLD_WIDTH) * polOverlay.width;
          const sy = (minWY / WORLD_HEIGHT) * polOverlay.height;
          const sw = Math.max(1, ((maxWX - minWX) / WORLD_WIDTH) * polOverlay.width);
          const sh = Math.max(1, ((maxWY - minWY) / WORLD_HEIGHT) * polOverlay.height);
          ctx.drawImage(polOverlay, sx, sy, sw, sh, minWX, minWY, maxWX - minWX, maxWY - minWY);
        } else {
          ctx.drawImage(polOverlay, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        }
        ctx.restore();
      }
      const seasonSurf = this.terrainBaker.getSeasonalClimateSurface(this.sim);
      if (seasonSurf) {
        ctx.drawImage(seasonSurf, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      }
    } else {
      const overviewSurface = this.terrainBaker.getOverviewSurface(this.lens, this.sim);
      if (overviewSurface) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.drawImage(overviewSurface, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        ctx.restore();
      }
    }

    // 2. Tier 2.5-L4 Seamless CC0 Micro-PBR Ground Detail & Vector Borders/Coastlines
    const startCX = Math.max(0, Math.floor(minWX / CHUNK_SIZE));
    const endCX = Math.min(CHUNKS_X - 1, Math.floor(maxWX / CHUNK_SIZE));
    const startCY = Math.max(0, Math.floor(minWY / CHUNK_SIZE));
    const endCY = Math.min(CHUNKS_Y - 1, Math.floor(maxWY / CHUNK_SIZE));

    this.terrainBaker.drawVisibleMicroDetail(ctx, minWX, minWY, maxWX, maxWY, startCX, endCX, startCY, endCY, this.scale, isParchment);
    this.terrainBaker.drawChunkVectorBorders(ctx, startCX, endCX, startCY, endCY, isParchment, this.scale, this.lens === 'terrain', this.sim);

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

    // 3. Navigational Rhumb Lines & Maritime Chart Graticule (Tier 1–2 + Engraved Windrose Rays in Parchment)
    if (tier <= 2) {
      ctx.strokeStyle = isParchment ? 'rgba(64, 48, 30, 0.12)' : 'rgba(212, 195, 152, 0.07)';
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

      // Engraved Royal Parchment & Nautical Windrose Rhumb-Line Rays across open seas
      const roseCenters = [
        { x: 1680, y: 6320, r: 2400 },
        { x: 14780, y: 2040, r: 2200 },
        { x: 8420, y: 7420, r: 1950 }
      ];
      ctx.save();
      ctx.strokeStyle = isParchment ? 'rgba(72, 54, 34, 0.16)' : 'rgba(214, 194, 146, 0.09)';
      ctx.lineWidth = 0.95 / this.scale;
      for (let rci = 0; rci < roseCenters.length; rci++) {
        const rc = roseCenters[rci];
        if (rc.x + rc.r < minWX || rc.x - rc.r > maxWX || rc.y + rc.r < minWY || rc.y - rc.r > maxWY) continue;
        ctx.beginPath();
        for (let ray = 0; ray < 16; ray++) {
          const ang = (ray / 16) * Math.PI * 2;
          ctx.moveTo(rc.x, rc.y);
          ctx.lineTo(rc.x + Math.cos(ang) * rc.r, rc.y + Math.sin(ang) * rc.r);
        }
        ctx.stroke();
        const medR = 76 / Math.max(0.22, this.scale * 2.2);
        ctx.beginPath();
        ctx.arc(rc.x, rc.y, medR, 0, Math.PI * 2);
        ctx.arc(rc.x, rc.y, medR * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Phase 6.2 Hand-Inked Maritime Cartographic Vignettes (Sailing Caravels & Northern Sea Serpent)
      if (tier === 1 && this.getEffectiveGraphicsProfile().id !== 'low') {
        const ships = [
          { x: 3580, y: 1280, dir: 1, s: 1.0 },
          { x: 2480, y: 6950, dir: 1, s: 1.05 },
          { x: 12860, y: 6920, dir: -1, s: 0.98 },
          { x: 13880, y: 2880, dir: -1, s: 0.92 }
        ];
        ctx.save();
        for (const sh of ships) {
          if (sh.x < minWX - 200 || sh.x > maxWX + 200 || sh.y < minWY - 200 || sh.y > maxWY + 200) continue;
          const sc = (18 * sh.s) / this.scale;
          const bob = Math.sin(this.animTime * 1.1 + sh.x * 0.01) * (1.2 / this.scale);
          ctx.save();
          ctx.translate(sh.x, sh.y + bob);
          ctx.scale(sh.dir, 1);
          // Sea wake ripples
          ctx.strokeStyle = isParchment ? 'rgba(62, 50, 34, 0.34)' : 'rgba(180, 214, 228, 0.28)';
          ctx.lineWidth = 1.2 / this.scale;
          ctx.beginPath();
          ctx.moveTo(-sc * 1.35, sc * 0.45);
          ctx.quadraticCurveTo(0, sc * 0.68, sc * 1.35, sc * 0.45);
          ctx.stroke();
          // Oak hull
          ctx.fillStyle = '#5a3a22';
          ctx.strokeStyle = '#1b120b';
          ctx.lineWidth = 1.2 / this.scale;
          ctx.beginPath();
          ctx.moveTo(-sc * 0.95, 0);
          ctx.lineTo(sc * 1.0, -sc * 0.12);
          ctx.lineTo(sc * 0.68, sc * 0.42);
          ctx.lineTo(-sc * 0.65, sc * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Billowing parchment square sail
          ctx.fillStyle = '#e8d7b2';
          ctx.beginPath();
          ctx.moveTo(-sc * 0.2, -sc * 1.05);
          ctx.quadraticCurveTo(sc * 0.68, -sc * 0.62, sc * 0.45, -sc * 0.08);
          ctx.lineTo(-sc * 0.42, -sc * 0.08);
          ctx.quadraticCurveTo(-sc * 0.12, -sc * 0.58, -sc * 0.2, -sc * 1.05);
          ctx.fill();
          ctx.stroke();
          // Mast & crimson pennant
          ctx.beginPath();
          ctx.moveTo(-sc * 0.05, 0);
          ctx.lineTo(-sc * 0.05, -sc * 1.28);
          ctx.stroke();
          ctx.fillStyle = '#992427';
          ctx.beginPath();
          ctx.moveTo(-sc * 0.05, -sc * 1.28);
          ctx.lineTo(sc * 0.42, -sc * 1.18);
          ctx.lineTo(-sc * 0.05, -sc * 1.08);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        // Decorative cartographic sea-serpent engraving in far northern open ocean
        const sx = 9480;
        const sy = 1040;
        if (sx >= minWX - 300 && sx <= maxWX + 300 && sy >= minWY - 300 && sy <= maxWY + 300) {
          const u = 16 / this.scale;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.strokeStyle = isParchment ? 'rgba(54, 42, 28, 0.45)' : 'rgba(202, 214, 216, 0.36)';
          ctx.fillStyle = isParchment ? 'rgba(92, 74, 52, 0.28)' : 'rgba(84, 110, 118, 0.42)';
          ctx.lineWidth = 1.4 / this.scale;
          ctx.beginPath();
          ctx.moveTo(-u * 2.1, u * 0.2);
          ctx.bezierCurveTo(-u * 1.4, -u * 1.1, -u * 0.6, u * 0.7, 0, -u * 0.45);
          ctx.bezierCurveTo(u * 0.65, -u * 1.25, u * 1.3, u * 0.55, u * 2.1, -u * 0.1);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-u * 1.9, -u * 0.15, u * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // 4. Multi-Pass Sub-Pixel Meandering Catmull-Rom Rivers, Estuary Deltas & Current Ribbons
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const riverScaleNorm = Math.max(0.45, Math.sqrt(this.scale) * 1.10);
    const vecBatches = this.getCachedStaticVectorBatches();
    const subdividedRivers = getSubdividedMajorRivers();
    if (tier === 1 && vecBatches?.riverNarrow && vecBatches?.riverMid && vecBatches?.riverWide) {
      const rw = 22 / riverScaleNorm;
      const drawL1Bucket = (path, mult) => {
        const bw = rw * mult;
        ctx.strokeStyle = isParchment ? 'rgba(46, 38, 28, 0.58)' : 'rgba(8, 18, 26, 0.78)';
        ctx.lineWidth = bw * 1.45;
        ctx.stroke(path);
        ctx.strokeStyle = isParchment ? 'rgba(42, 74, 88, 0.86)' : 'rgba(28, 86, 114, 0.90)';
        ctx.lineWidth = bw * 0.86;
        ctx.stroke(path);
        ctx.strokeStyle = isParchment ? 'rgba(84, 122, 134, 0.56)' : 'rgba(78, 166, 198, 0.58)';
        ctx.lineWidth = bw * 0.36;
        ctx.stroke(path);
      };
      ctx.lineCap = 'round';
      drawL1Bucket(vecBatches.riverNarrow, 0.42);
      drawL1Bucket(vecBatches.riverMid, 0.74);
      ctx.lineCap = 'butt';
      drawL1Bucket(vecBatches.riverWide, 1.08);
      ctx.lineCap = 'round';
    } else {
      for (let ri = 0; ri < subdividedRivers.length; ri++) {
        const river = subdividedRivers[ri];
        const pts = river.points;
        if (!pts || pts.length < 2) continue;

        const mouthPt = pts[pts.length - 1];
        const endsInSea = sampleWorldElevation(mouthPt.x, mouthPt.y) < -0.005;

        // Tapered Catmull-Rom watershed rendering in 8 width-banded runs for silky zero-kink curves
        const bands = 8;
        const stepLen = Math.max(1, Math.floor((pts.length - 1) / bands));
        for (let bStart = 0; bStart < pts.length - 1; bStart += stepLen) {
          const bEnd = Math.min(pts.length - 1, bStart + stepLen);
          const isSpringBand = bStart === 0;
          const isMouthBand = bEnd === pts.length - 1;
          let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
          let wSum = 0;
          for (let k = bStart; k <= bEnd; k++) {
            const p = pts[k];
            if (p.x < bx0) bx0 = p.x;
            if (p.x > bx1) bx1 = p.x;
            if (p.y < by0) by0 = p.y;
            if (p.y > by1) by1 = p.y;
            wSum += p.w;
          }
          if (bx1 < minWX - 120 || bx0 > maxWX + 120 || by1 < minWY - 120 || by0 > maxWY + 120) continue;
          const springTaper = isSpringBand ? 0.68 : 1.0;
          const segW = ((wSum / (bEnd - bStart + 1)) * springTaper) / riverScaleNorm;

          ctx.lineCap = 'round';
          let bankEnd = bEnd;
          if (isMouthBand && endsInSea) {
            while (bankEnd > bStart && sampleWorldElevation(pts[bankEnd].x, pts[bankEnd].y) < -0.002) {
              bankEnd--;
            }
          }

          if (bankEnd > bStart) {
            ctx.lineCap = (isMouthBand && endsInSea) ? 'butt' : 'round';
            ctx.beginPath();
            ctx.moveTo(pts[bStart].x, pts[bStart].y);
            for (let k = bStart + 1; k <= bankEnd; k++) {
              ctx.lineTo(pts[k].x, pts[k].y);
            }
            ctx.strokeStyle = isParchment ? 'rgba(46, 38, 28, 0.58)' : 'rgba(8, 18, 26, 0.78)';
            ctx.lineWidth = segW * 1.52;
            ctx.stroke();

            ctx.strokeStyle = isParchment ? 'rgba(132, 114, 82, 0.50)' : 'rgba(42, 62, 68, 0.62)';
            ctx.lineWidth = segW * 1.16;
            ctx.stroke();
          }

          ctx.lineCap = (isMouthBand && endsInSea) ? 'butt' : 'round';
          ctx.beginPath();
          ctx.moveTo(pts[bStart].x, pts[bStart].y);
          for (let k = bStart + 1; k <= bEnd; k++) {
            ctx.lineTo(pts[k].x, pts[k].y);
          }

          ctx.strokeStyle = isParchment ? 'rgba(38, 68, 84, 0.88)' : 'rgba(28, 86, 114, 0.90)';
          ctx.lineWidth = segW * 0.86;
          ctx.stroke();

          ctx.strokeStyle = isParchment ? 'rgba(92, 128, 138, 0.58)' : 'rgba(78, 166, 198, 0.58)';
          ctx.lineWidth = segW * 0.36;
          ctx.stroke();
        }
        ctx.lineCap = 'round';

        // Sandbar estuary deltas at coastal river mouths
        if (river.estuaryDelta && tier >= 2) {
          const ed = river.estuaryDelta;
          if (ed.x >= minWX - 160 && ed.x <= maxWX + 160 && ed.y >= minWY - 160 && ed.y <= maxWY + 160) {
            ctx.save();
            ctx.fillStyle = isParchment ? 'rgba(182, 158, 114, 0.84)' : 'rgba(142, 132, 102, 0.76)';
            ctx.strokeStyle = isParchment ? 'rgba(64, 52, 36, 0.52)' : 'rgba(26, 48, 56, 0.60)';
            ctx.lineWidth = 1.0 / this.scale;
            for (let si = 0; si < ed.sandbars.length; si++) {
              const sb = ed.sandbars[si];
              ctx.beginPath();
              ctx.ellipse(sb.x, sb.y, sb.rx / riverScaleNorm, sb.ry / riverScaleNorm, sb.rot, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Animated flow glints aligned along exact Catmull-Rom unit tangents
        ctx.strokeStyle = isParchment ? 'rgba(248, 240, 218, 0.34)' : 'rgba(198, 238, 252, 0.42)';
        ctx.lineWidth = Math.max(1.4, 1.4 / this.scale);
        const glintStride = Math.max(8, Math.floor(pts.length / 7));
        const rLen = Math.max(8, 12 / this.scale);
        for (let gi = 4; gi < pts.length - 4; gi += glintStride) {
          const offsetIdx = Math.min(pts.length - 2, Math.floor(gi + ((this.animTime * 4.5 + ri * 3.1) % glintStride)));
          const gp = pts[offsetIdx];
          if (gp.x < minWX - 80 || gp.x > maxWX + 80 || gp.y < minWY - 80 || gp.y > maxWY + 80) continue;
          ctx.beginPath();
          ctx.moveTo(gp.x - gp.tx * rLen, gp.y - gp.ty * rLen);
          ctx.lineTo(gp.x + gp.tx * rLen, gp.y + gp.ty * rLen);
          ctx.stroke();
        }
      }
    }

    // 5. Cartographic Hachure Stickers (Parchment Atlas / Pre-Plate Fallback only — 4K Blender mountains shine cleanly in Dark Prestige)
    const { locX, locY, locTerrain, chunks } = this.world;
    if (isParchment || !hasColorPlates) {
      const stride = tier === 1 ? 10 : tier === 2 ? 6 : 3;
      const mtnSize = (tier === 1 ? 22 : tier === 2 ? 28 : 34) / Math.max(0.28, this.scale);
      ctx.save();
      if (isParchment) ctx.globalAlpha = 0.34;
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
      ctx.restore();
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

    // 6. Surveyed 565.0 km Garamov Domain Cadastral Frontier (clean surveyed line + milestone obelisks)
    if (this.showSurveyOverlay || this.lens === 'frontier_writs') {
      const { vertices, watchStations } = this.world.garamovSurvey;
      this.tracePoly(ctx, vertices);
      ctx.fillStyle = isParchment ? 'rgba(182, 138, 68, 0.08)' : 'rgba(212, 179, 110, 0.09)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(138, 42, 48, 0.48)';
      ctx.lineWidth = Math.max(7.5, 4.4 / this.scale);
      ctx.stroke();
      ctx.strokeStyle = '#ecd088';
      ctx.lineWidth = Math.max(3.0, 2.0 / this.scale);
      ctx.setLineDash([28, 16]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (tier >= 2) {
        const archPillar = this.terrainBaker.getArchSprite('boundary-pillar');
        const pillarSprite = archPillar || this.terrainBaker.getSprite('boundaryPillar');
        const stepPillar = tier >= 4 ? 2 : tier === 3 ? 4 : 10;
        for (let pi = 0; pi < vertices.length; pi += stepPillar) {
          const vp = vertices[pi];
          if (vp.x < minWX - 80 || vp.x > maxWX + 80 || vp.y < minWY - 80 || vp.y > maxWY + 80) continue;
          if (pillarSprite && tier >= 3) {
            const ps = (archPillar ? 20 : 12) / this.scale;
            ctx.drawImage(pillarSprite, vp.x - ps * 0.5, vp.y - ps * 0.85, ps, ps);
          } else {
            ctx.fillStyle = '#181410';
            ctx.strokeStyle = '#f2d992';
            ctx.lineWidth = 1.2 / this.scale;
            ctx.beginPath();
            ctx.arc(vp.x, vp.y, Math.max(3.2, 2.2 / this.scale), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      if (tier >= 3 || this.lens === 'frontier_writs') {
        const archTower = this.terrainBaker.getArchSprite('watchtower');
        const towerSprite = archTower || this.terrainBaker.getSprite('watchtower');
        for (const ws of watchStations) {
          if (ws.x < minWX - 180 || ws.x > maxWX + 180 || ws.y < minWY - 180 || ws.y > maxWY + 180) continue;
          if (tier >= 4 || this.lens === 'frontier_writs') {
            ctx.fillStyle = ws.kind === 'signal_tower' ? 'rgba(240, 212, 141, 0.08)' : 'rgba(156, 192, 214, 0.06)';
            ctx.beginPath();
            ctx.arc(ws.x, ws.y, ws.sightRadius, 0, Math.PI * 2);
            ctx.fill();
          }
          if (towerSprite) {
            const ts = (archTower ? 26 : 18) / this.scale;
            ctx.drawImage(towerSprite, ws.x - ts * 0.5, ws.y - ts * 0.78, ts, ts);
            if (ws.kind === 'signal_tower') {
              const pulse = 0.28 + 0.16 * Math.sin(this.animTime * 4.4 + ws.x * 0.01);
              ctx.fillStyle = `rgba(255, 168, 62, ${pulse.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(ws.x, ws.y - ts * 0.58, ts * 0.34, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = ws.kind === 'signal_tower' ? '#f5dc96' : '#9cc0d6';
            ctx.beginPath();
            ctx.arc(ws.x, ws.y, Math.max(8, 4.5 / this.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 7. Physical Multi-Pass Roads, Cobblestone Imperial Highways, Marsh Causeways, Bridges & Animated Traffic
    const disruptedEdgeKeys = new Set();
    for (const tr of (this.sim.state.livingRealm?.tradeRoutes || [])) {
      if (tr.status === 'disrupted' || tr.status === 'blockaded') {
        for (const [ea, eb] of (tr.edges || [])) {
          disruptedEdgeKeys.add(`${ea}::${eb}`);
          disruptedEdgeKeys.add(`${eb}::${ea}`);
        }
      }
    }

    const showTradeOverlay = this.overlayToggles?.trade !== false;
    const showFrontierOverlay = this.overlayToggles?.frontiers !== false;
    const showSettlementOverlay = this.overlayToggles?.settlements !== false;
    const showFlashpointOverlay = this.overlayToggles?.flashpoints !== false;

    const roadData = this.getCachedRoadAndBridgeData();
    const cobblePat = this.scale >= 0.70 ? this.terrainBaker.getMicroPattern(ctx, 'cobble') : null;
    if (cobblePat && typeof cobblePat.setTransform === 'function' && typeof DOMMatrix !== 'undefined') {
      const cobScale = 20 / 512;
      cobblePat.setTransform(new DOMMatrix().scale(cobScale, cobScale));
    }
    const wagonSprite = this.terrainBaker.getPropSprite('trade-wagon');
    const shipSprite = this.terrainBaker.getPropSprite('merchant-ship');
    const bargeSprite = this.terrainBaker.getPropSprite('river-barge');

    // 7A. 3-Tier Progressive EU5 Feeder Roads:
    //   - Tier-2 Regional County Roads visible at L2.5–L4 (`scale >= 0.42`)
    //   - Tier-3 Local Parish Tracks visible at L3.5–L4 (`scale >= 0.72`) as subtle dashed earth tracks
    const showRegionalFeeders = this.scale >= 0.42;
    const showLocalParishTracks = this.scale >= 0.72;
    if (showRegionalFeeders && (showTradeOverlay || this.lens === 'trade') && roadData?.feederBuckets) {
      const roadConds = this.sim?.state?.worldExpansion?.roadConditions || null;
      const chunkBatches = roadData.chunkFeederBatches;
      const vergeW = Math.min(5.2, Math.max(2.4, 3.2 / Math.max(0.5, this.scale)));
      const trackW = Math.min(3.0, Math.max(1.3, 1.8 / Math.max(0.5, this.scale)));
      const drawnFeeder = roadConds ? new Set() : null;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let cy = startCY; cy <= endCY; cy++) {
        for (let cx = startCX; cx <= endCX; cx++) {
          const bIdx = cy * CHUNKS_X + cx;
          const batch = chunkBatches?.[bIdx];
          const hasDamaged = roadConds && batch && batch.edgeKeys.some(ek => typeof roadConds[ek] === 'number' && roadConds[ek] < 55);
          if (batch && !hasDamaged) {
            if (batch.sea) {
              ctx.strokeStyle = isParchment ? 'rgba(48, 66, 78, 0.28)' : 'rgba(116, 186, 206, 0.28)';
              ctx.setLineDash([16, 12]);
              ctx.lineWidth = Math.max(2.0, 1.3 / this.scale);
              ctx.stroke(batch.sea);
            }
            if (batch.river) {
              ctx.strokeStyle = isParchment ? 'rgba(48, 86, 98, 0.36)' : 'rgba(118, 198, 218, 0.36)';
              ctx.setLineDash([12, 8]);
              ctx.lineWidth = Math.max(2.2, 1.4 / this.scale);
              ctx.stroke(batch.river);
            }
            // Tier-2 Regional County Roads (L2.5–L4)
            if (batch.regMountain || batch.regDirt) {
              ctx.setLineDash([]);
              ctx.strokeStyle = isParchment ? 'rgba(48, 36, 24, 0.34)' : 'rgba(16, 18, 14, 0.50)';
              ctx.lineWidth = vergeW;
              if (batch.regMountain) ctx.stroke(batch.regMountain);
              if (batch.regDirt) ctx.stroke(batch.regDirt);

              ctx.lineWidth = trackW;
              if (batch.regMountain) {
                ctx.strokeStyle = isParchment ? 'rgba(112, 92, 68, 0.65)' : 'rgba(138, 124, 98, 0.72)';
                ctx.stroke(batch.regMountain);
              }
              if (batch.regDirt) {
                ctx.strokeStyle = isParchment ? 'rgba(118, 88, 56, 0.62)' : 'rgba(156, 132, 96, 0.72)';
                ctx.stroke(batch.regDirt);
              }
              if (tier >= 4) {
                ctx.strokeStyle = 'rgba(218, 196, 154, 0.32)';
                ctx.lineWidth = 0.75;
                if (batch.regMountain) ctx.stroke(batch.regMountain);
                if (batch.regDirt) ctx.stroke(batch.regDirt);
              }
            }
            // Tier-3 Local Parish Tracks (L3.5–L4, subtle dashed paths eliminating spiderweb clutter)
            if (showLocalParishTracks && (batch.locMountain || batch.locDirt)) {
              ctx.setLineDash([7 / Math.max(0.7, this.scale), 6 / Math.max(0.7, this.scale)]);
              ctx.lineWidth = Math.max(1.1, trackW * 0.68);
              if (batch.locMountain) {
                ctx.strokeStyle = isParchment ? 'rgba(98, 80, 58, 0.42)' : 'rgba(146, 134, 108, 0.44)';
                ctx.stroke(batch.locMountain);
              }
              if (batch.locDirt) {
                ctx.strokeStyle = isParchment ? 'rgba(108, 82, 54, 0.40)' : 'rgba(162, 138, 102, 0.42)';
                ctx.stroke(batch.locDirt);
              }
            }
            continue;
          }

          const bucket = roadData.feederBuckets[bIdx];
          if (!bucket || !bucket.length) continue;
          for (let ei = 0; ei < bucket.length; ei++) {
            const edge = bucket[ei];
            const ek = edge.from < edge.to ? `${edge.from}::${edge.to}` : `${edge.to}::${edge.from}`;
            if (drawnFeeder) {
              if (drawnFeeder.has(ek)) continue;
              drawnFeeder.add(ek);
            }
            const a = this.sim.graph.getNode(edge.from);
            const b = this.sim.graph.getNode(edge.to);
            if (!a || !b) continue;
            const hTier = classifyRoadHierarchyTier(edge, a, b);
            if (hTier === 'local' && !showLocalParishTracks) continue;
            const damaged = roadConds && typeof roadConds[ek] === 'number' && roadConds[ek] < 55;

            ctx.beginPath();
            traceEdgePath(ctx, a, b, edge);

            if (edge.tier === 'sea') {
              ctx.strokeStyle = isParchment ? 'rgba(48, 66, 78, 0.28)' : 'rgba(116, 186, 206, 0.28)';
              ctx.setLineDash([16, 12]);
              ctx.lineWidth = Math.max(2.0, 1.3 / this.scale);
              ctx.stroke();
            } else if (edge.tier === 'river') {
              ctx.strokeStyle = isParchment ? 'rgba(48, 86, 98, 0.36)' : 'rgba(118, 198, 218, 0.36)';
              ctx.setLineDash([12, 8]);
              ctx.lineWidth = Math.max(2.2, 1.4 / this.scale);
              ctx.stroke();
            } else if (hTier === 'local') {
              ctx.setLineDash([7 / Math.max(0.7, this.scale), 6 / Math.max(0.7, this.scale)]);
              ctx.strokeStyle = damaged
                ? 'rgba(148, 88, 62, 0.60)'
                : (isParchment ? 'rgba(108, 82, 54, 0.42)' : 'rgba(162, 138, 102, 0.44)');
              ctx.lineWidth = Math.max(1.1, trackW * 0.68);
              ctx.stroke();
            } else {
              ctx.setLineDash([]);
              ctx.strokeStyle = isParchment ? 'rgba(48, 36, 24, 0.34)' : 'rgba(16, 18, 14, 0.50)';
              ctx.lineWidth = vergeW;
              ctx.stroke();

              ctx.strokeStyle = damaged
                ? 'rgba(148, 88, 62, 0.72)'
                : edge.tier === 'mountain'
                  ? (isParchment ? 'rgba(112, 92, 68, 0.65)' : 'rgba(138, 124, 98, 0.72)')
                  : (isParchment ? 'rgba(118, 88, 56, 0.62)' : 'rgba(156, 132, 96, 0.72)');
              ctx.setLineDash(damaged ? [10, 8] : []);
              ctx.lineWidth = trackW;
              ctx.stroke();

              if (tier >= 4 && !damaged) {
                ctx.setLineDash([]);
                ctx.strokeStyle = 'rgba(218, 196, 154, 0.36)';
                ctx.lineWidth = 0.75;
                ctx.stroke();
              }
            }
          }
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 7B. Canonical Arterial Highways, Marsh Causeways, Alpine Passes & Maritime Sea Lanes
    const canFastBatchCanonical = vecBatches && disruptedEdgeKeys.size === 0 && this.lens !== 'trade';
    if (canFastBatchCanonical && (showTradeOverlay)) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Batched Sea & River Lanes
      ctx.strokeStyle = isParchment ? 'rgba(46, 56, 62, 0.45)' : 'rgba(132, 198, 212, 0.46)';
      ctx.setLineDash([24, 16]);
      ctx.lineDashOffset = -this.animTime * 18;
      ctx.lineWidth = Math.max(3.2, 1.6 / this.scale);
      ctx.stroke(vecBatches.seaLane);
      if (tier >= 2) {
        ctx.strokeStyle = isParchment ? 'rgba(48, 86, 98, 0.56)' : 'rgba(118, 206, 224, 0.56)';
        ctx.setLineDash([16, 10]);
        ctx.lineDashOffset = -this.animTime * 22;
        ctx.lineWidth = Math.max(3.6, 1.9 / this.scale);
        ctx.stroke(vecBatches.riverLane);
      }
      ctx.setLineDash([]);
      // Batched Regional & Causeway Roads (Tier 2+)
      if (tier >= 2) {
        const regW = Math.min(5.6, Math.max(3.2, 3.8 / Math.max(0.35, this.scale)));
        ctx.strokeStyle = isParchment ? 'rgba(62, 46, 30, 0.48)' : 'rgba(12, 14, 18, 0.72)';
        ctx.lineWidth = regW * 1.28;
        ctx.stroke(vecBatches.regionalRoad);
        ctx.stroke(vecBatches.causewayRoad);
        ctx.strokeStyle = isParchment ? 'rgba(134, 102, 66, 0.72)' : 'rgba(154, 132, 98, 0.82)';
        ctx.lineWidth = regW * 0.82;
        ctx.stroke(vecBatches.regionalRoad);
        ctx.strokeStyle = 'rgba(104, 112, 102, 0.88)';
        ctx.stroke(vecBatches.causewayRoad);
      }
      // Batched Imperial Highways
      const roadBaseW = Math.min(8.6, Math.max(4.8, (tier >= 3 ? 6.6 : 3.2) / Math.max(0.28, this.scale)));
      ctx.strokeStyle = isParchment ? 'rgba(54, 34, 22, 0.56)' : 'rgba(10, 12, 16, 0.80)';
      ctx.lineWidth = roadBaseW * 1.32;
      ctx.stroke(vecBatches.imperialHighway);
      ctx.strokeStyle = isParchment ? 'rgba(148, 114, 72, 0.82)' : 'rgba(168, 146, 108, 0.86)';
      ctx.lineWidth = roadBaseW * 1.04;
      ctx.stroke(vecBatches.imperialHighway);
      ctx.strokeStyle = cobblePat || (isParchment ? 'rgba(182, 144, 92, 0.88)' : 'rgba(132, 122, 106, 0.92)');
      ctx.lineWidth = roadBaseW * 0.80;
      ctx.stroke(vecBatches.imperialHighway);
      ctx.restore();
    }

    for (const edge of ROUTE_EDGES) {
      if (!showTradeOverlay && this.lens !== 'trade') continue;
      const isDisruptedCorridor = disruptedEdgeKeys.has(`${edge.from}::${edge.to}`);
      if (tier === 1 && this.lens !== 'trade' && !isDisruptedCorridor && edge.tier !== 'imperial' && edge.tier !== 'sea') {
        continue;
      }
      const a = this.sim.graph.getNode(edge.from);
      const b = this.sim.graph.getNode(edge.to);
      if (!a || !b) continue;
      if (Math.max(a.x, b.x) < minWX - 220 || Math.min(a.x, b.x) > maxWX + 220 ||
          Math.max(a.y, b.y) < minWY - 220 || Math.min(a.y, b.y) > maxWY + 220) {
        continue;
      }
      if (edge.sealed || !canFastBatchCanonical || isDisruptedCorridor) {
        const isCauseway = edge.from === 'blackfen' || edge.to === 'blackfen';

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        traceEdgePath(ctx, a, b, edge);

        if (edge.sealed || isDisruptedCorridor) {
          ctx.strokeStyle = 'rgba(28, 14, 14, 0.65)';
          ctx.lineWidth = Math.max(9.0, 4.8 / this.scale);
          ctx.stroke();
          ctx.strokeStyle = edge.sealed ? 'rgba(214, 92, 92, 0.88)' : 'rgba(226, 123, 126, 0.82)';
          ctx.setLineDash([18, 12]);
          ctx.lineWidth = Math.max(4.4, 2.4 / this.scale);
          ctx.stroke();
        } else if (edge.tier === 'sea') {
          ctx.strokeStyle = isParchment ? 'rgba(46, 56, 62, 0.45)' : 'rgba(132, 198, 212, 0.46)';
          ctx.setLineDash([24, 16]);
          ctx.lineDashOffset = -this.animTime * 18;
          ctx.lineWidth = Math.max(3.2, 1.6 / this.scale);
          ctx.stroke();
        } else if (edge.tier === 'river') {
          ctx.strokeStyle = isParchment ? 'rgba(48, 86, 98, 0.56)' : 'rgba(118, 206, 224, 0.56)';
          ctx.setLineDash([16, 10]);
          ctx.lineDashOffset = -this.animTime * 22;
          ctx.lineWidth = Math.max(3.6, 1.9 / this.scale);
          ctx.stroke();
        } else if (edge.tier === 'imperial' || this.lens === 'trade') {
          const roadBaseW = Math.min(8.6, Math.max(4.8, (tier >= 3 ? 6.6 : 3.2) / Math.max(0.28, this.scale)));
          ctx.strokeStyle = isParchment ? 'rgba(54, 34, 22, 0.56)' : 'rgba(10, 12, 16, 0.80)';
          ctx.lineWidth = roadBaseW * 1.32;
          ctx.stroke();
          ctx.strokeStyle = isParchment ? 'rgba(148, 114, 72, 0.82)' : 'rgba(168, 146, 108, 0.86)';
          ctx.lineWidth = roadBaseW * 1.04;
          ctx.stroke();
          ctx.strokeStyle = this.lens === 'trade'
            ? '#f4d27a'
            : (cobblePat || (isParchment ? 'rgba(182, 144, 92, 0.88)' : 'rgba(132, 122, 106, 0.92)'));
          ctx.lineWidth = roadBaseW * 0.80;
          ctx.stroke();
          if (tier >= 2) {
            ctx.strokeStyle = this.lens === 'trade' ? 'rgba(255, 240, 192, 0.85)' : 'rgba(222, 198, 146, 0.40)';
            ctx.setLineDash(this.lens === 'trade' ? [18, 10] : []);
            ctx.lineDashOffset = this.lens === 'trade' ? -this.animTime * 48 : 0;
            ctx.lineWidth = Math.min(1.5, Math.max(0.9, 1.0 / this.scale));
            ctx.stroke();
          }
        } else {
          const regW = Math.min(5.6, Math.max(3.2, 3.8 / Math.max(0.35, this.scale)));
          ctx.strokeStyle = isCauseway ? 'rgba(16, 22, 18, 0.82)' : (isParchment ? 'rgba(62, 46, 30, 0.48)' : 'rgba(12, 14, 18, 0.72)');
          ctx.lineWidth = regW * 1.28;
          ctx.stroke();
          ctx.strokeStyle = isCauseway
            ? 'rgba(104, 112, 102, 0.88)'
            : (isParchment ? 'rgba(134, 102, 66, 0.72)' : 'rgba(154, 132, 98, 0.82)');
          ctx.lineWidth = regW * 0.82;
          ctx.stroke();
        }
        ctx.restore();
      }
      if (!edge.sealed && !isDisruptedCorridor && tier >= 3 && edge.tier === 'imperial') {
        for (let mt = 0.2; mt <= 0.8; mt += 0.3) {
          const mp = sampleEdgeCurve(a, b, edge, mt);
          ctx.fillStyle = '#d4b36e';
          ctx.strokeStyle = '#12141a';
          ctx.lineWidth = 0.9 / this.scale;
          ctx.fillRect(mp.x - 1.8, mp.y - 1.8, 3.6, 3.6);
          ctx.strokeRect(mp.x - 1.8, mp.y - 1.8, 3.6, 3.6);
        }
      }

      // Animated 2.5D Trade Wagons, Skeld Merchant Ships & Ordel River Barges
      if ((tier >= 2 || this.lens === 'trade') && !edge.sealed) {
        const t = ((this.animTime * 0.14) + ((Math.abs(a.x) + Math.abs(b.y)) % 17) * 0.058) % 1;
        const pos = sampleEdgeCurve(a, b, edge, t);
        const posAhead = sampleEdgeCurve(a, b, edge, Math.min(0.995, t + 0.015));
        const heading = Math.atan2(posAhead.y - pos.y, posAhead.x - pos.x);
        const sprite = edge.tier === 'sea' ? shipSprite : (edge.tier === 'river' ? bargeSprite : wagonSprite);
        if (sprite) {
          const spSize = (edge.tier === 'sea' ? 22 : 17) / this.scale;
          ctx.save();
          ctx.translate(pos.x, pos.y);
          if (Math.cos(heading) < 0) ctx.scale(-1, 1);
          ctx.drawImage(sprite, -spSize * 0.5, -spSize * 0.65, spSize, spSize);
          ctx.restore();
        } else {
          ctx.fillStyle = edge.tier === 'river' || edge.tier === 'sea' ? '#7ee0f2' : '#f7de94';
          ctx.strokeStyle = '#12151c';
          ctx.lineWidth = 1.4 / this.scale;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, Math.max(5.5, 3.0 / this.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // 7C. Masonry Stone Bridges at Automated Road-River Intersections (Tier 2+)
    if (tier >= 2 && roadData?.bridges?.length) {
      const bridgeSprite = this.terrainBaker.getArchSprite('stone-bridge') || this.terrainBaker.getSprite('stoneBridge');
      for (let bi = 0; bi < roadData.bridges.length; bi++) {
        const br = roadData.bridges[bi];
        if (br.x < minWX - 80 || br.x > maxWX + 80 || br.y < minWY - 80 || br.y > maxWY + 80) continue;
        if (tier === 2 && br.tier !== 'imperial' && bi % 2 !== 0) continue;
        ctx.save();
        ctx.translate(br.x, br.y);
        if (bridgeSprite && tier >= 3) {
          const bSz = 24 / this.scale;
          ctx.drawImage(bridgeSprite, -bSz * 0.5, -bSz * 0.65, bSz, bSz);
        } else {
          ctx.rotate(br.angle);
          const span = Math.max(22, 16 / this.scale);
          const deck = Math.max(8, 5.5 / this.scale);
          ctx.fillStyle = 'rgba(8, 12, 16, 0.72)';
          ctx.fillRect(-span * 0.54, -deck * 0.68, span * 1.08, deck * 1.36);
          ctx.fillStyle = isParchment ? '#c9b896' : '#a89f8c';
          ctx.strokeStyle = '#181410';
          ctx.lineWidth = 1.1 / this.scale;
          ctx.fillRect(-span * 0.5, -deck * 0.5, span, deck);
          ctx.strokeRect(-span * 0.5, -deck * 0.5, span, deck);
        }
        ctx.restore();
      }
    }

    // 8. Player Active March Path Preview (following curved waypoint/Bezier segments)
    const pp = this.sim.state.logistics.playerParty;
    if (pp.route && pp.route.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pp.x, pp.y);
      for (let i = pp.routeIndex + 1; i < pp.route.length; i++) {
        const prev = this.sim.graph.getNode(pp.route[i - 1]) || pp;
        const node = this.sim.graph.getNode(pp.route[i]);
        if (node) {
          const edge = this.sim.graph.getEdge(pp.route[i - 1], pp.route[i]);
          if (edge && i > pp.routeIndex + 1) {
            traceEdgePath(ctx, prev, node, edge);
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

    // 8C. 2.5D Blender-Baked Biome Landscape Props (Tier 3-4: Forests, Alpine Crags, Farms, Reeds)
    if (tier >= 3 && roadData?.propBuckets) {
      for (let cy = startCY; cy <= endCY; cy++) {
        for (let cx = startCX; cx <= endCX; cx++) {
          const props = roadData.propBuckets[cy * CHUNKS_X + cx];
          if (!props || !props.length) continue;
          for (let pi = 0; pi < props.length; pi++) {
            const prp = props[pi];
            if (prp.x < minWX - 80 || prp.x > maxWX + 80 || prp.y < minWY - 80 || prp.y > maxWY + 80) continue;
            const sprite = this.terrainBaker.getPropSprite(prp.kind);
            if (!sprite) continue;
            const pSz = Math.max(prp.kind === 'farmland-plots' ? 30 : 22, ((prp.kind === 'farmland-plots' ? 40 : 32) * prp.scaleMul) / this.scale);
            ctx.drawImage(sprite, prp.x - pSz * 0.5, prp.y - pSz * 0.72, pSz, pSz);
          }
        }
      }
    }

    // 9. Canonical Settlements, 2.5D Blender Architectural Miniatures & Heraldic Nameplate Ribbons
    const placedLabelBoxes = [];
    this.lastPlacedLabels = placedLabelBoxes;
    const isNarrow = viewW < 700;
    const uiScale = isNarrow ? 0.58 : 1.0;

    // O(1) spatial hash grid for label placement instead of linear O(N^2) scanning
    const labelBuckets = this._labelBuckets;
    labelBuckets.clear();
    const bucketCellW = Math.max(80, 260 / Math.max(0.08, this.scale));
    const bucketCellH = Math.max(40, 120 / Math.max(0.08, this.scale));
    const registerLabelBox = (boxObj) => {
      const idx = placedLabelBoxes.length;
      placedLabelBoxes.push(boxObj);
      const bx0 = Math.floor(boxObj.x1 / bucketCellW);
      const bx1 = Math.floor(boxObj.x2 / bucketCellW);
      const by0 = Math.floor(boxObj.y1 / bucketCellH);
      const by1 = Math.floor(boxObj.y2 / bucketCellH);
      for (let by = by0; by <= by1; by++) {
        for (let bx = bx0; bx <= bx1; bx++) {
          const bk = (by * 4096) + bx;
          let arr = labelBuckets.get(bk);
          if (!arr) {
            arr = [];
            labelBuckets.set(bk, arr);
          }
          arr.push(idx);
        }
      }
    };
    const boxesOverlap = (x1, y1, x2, y2, pad = 0) => {
      const px1 = x1 - pad;
      const py1 = y1 - pad;
      const px2 = x2 + pad;
      const py2 = y2 + pad;
      const bx0 = Math.floor(px1 / bucketCellW);
      const bx1 = Math.floor(px2 / bucketCellW);
      const by0 = Math.floor(py1 / bucketCellH);
      const by1 = Math.floor(py2 / bucketCellH);
      for (let by = by0; by <= by1; by++) {
        for (let bx = bx0; bx <= bx1; bx++) {
          const arr = labelBuckets.get((by * 4096) + bx);
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const b = placedLabelBoxes[arr[i]];
            if (px1 < b.x2 && px2 > b.x1 && py1 < b.y2 && py2 > b.y1) {
              return true;
            }
          }
        }
      }
      return false;
    };

    if (showSettlementOverlay) {
      // Unified spatial-chunked visibility query across ALL 1,080 strategic locations (120 Canon + 960 Generated)
      const visibleCanon = [];
      const visibleGenerated = [];
      const padW = tier <= 2 ? 260 : 120;
      const sx0 = Math.max(0, Math.floor((minWX - padW) / CHUNK_SIZE));
      const sx1 = Math.min(CHUNKS_X - 1, Math.floor((maxWX + padW) / CHUNK_SIZE));
      const sy0 = Math.max(0, Math.floor((minWY - padW) / CHUNK_SIZE));
      const sy1 = Math.min(CHUNKS_Y - 1, Math.floor((maxWY + padW) / CHUNK_SIZE));
      const polMap = this.polityMap;

      for (let cy = sy0; cy <= sy1; cy++) {
        for (let cx = sx0; cx <= sx1; cx++) {
          const bucket = this.settlementChunks[cy * CHUNKS_X + cx];
          for (let bi = 0; bi < bucket.length; bi++) {
            const s = bucket[bi];
            if (s.x < minWX - padW || s.x > maxWX + padW || s.y < minWY - padW || s.y > maxWY + padW) continue;
            if (!this.isLocationVisibleAtTier(s, tier)) continue;
            if (s.isCanonical !== false) {
              visibleCanon.push(s);
            } else {
              visibleGenerated.push(s);
            }
          }
        }
      }
      visibleCanon.sort((a, b) => settlementLabelPriority(b) - settlementLabelPriority(a));
      visibleGenerated.sort((a, b) => settlementLabelPriority(b) - settlementLabelPriority(a));

      // 9A-1. Canonical Settlements (highest visual hierarchy & priority labels)
      for (const s of visibleCanon) {
        const isSelected = s.id === this.selectedSettlementId;
        const isHovered = s.id === this.hoveredSettlementId;
        const isIconicL1 = PRIORITY_SETTLEMENT_IDS.has(s.id) || s.tier === 'capital' || s.id === 'blackfen' || s.id === 'goldmere' || s.id === 'ironvale';

        const terr = this.sim?.state ? selectTerritorialStatus(this.sim.state, s.id, this.sim.graph) : null;
        const liveOwnerId = terr?.legalOwnerId || s.polityId;
        const pol = polMap.get(liveOwnerId) || POLITIES[0];
        const occupierPol = (terr?.isOccupied && terr.occupierId) ? (polMap.get(terr.occupierId) || null) : null;
        const spriteKind = resolveSettlementSpriteKind(s);
        const isWinterMap = Boolean(this.sim.state.weather?.isWinter || String(this.sim.state.weather?.season || '').includes('Winter'));
        const archSprite = this.terrainBaker.getNamedSeatSprite?.(s.id, isWinterMap) || this.terrainBaker.getArchSprite(spriteKind);
        const isHeroLandmark = spriteKind === 'blackthorne-keep' || s.tier === 'capital' || s.id === 'hollow_crown_citadel';
        const basePx = isHeroLandmark
          ? (tier === 1 ? 38 : tier === 2 ? 48 : 64)
          : (s.tier === 'city' || s.isCrossing || s.id === 'frostgate')
            ? (tier === 1 ? 26 : 44)
            : (tier >= 2 ? 32 : 20);
        const minWorldSz = isHeroLandmark ? 38 : (s.tier === 'city' || s.isCrossing || s.id === 'frostgate' ? 28 : 20);
        const iconW = Math.max(minWorldSz * uiScale, (basePx * uiScale) / this.scale);
        const iconH = iconW;

        if (tier >= 3 && (s.tier === 'capital' || s.tier === 'city' || s.isDomainInterior || s.isCrossing)) {
          this.drawSettlementDistrictPlate(ctx, s, pol);
        }

        const livingSt = this.sim.state.livingRealm?.settlementStates?.[s.id] || null;
        if (showFlashpointOverlay && livingSt && (livingSt.underSiege || livingSt.unrest >= 42 || livingSt.scarcityLevel >= 40)) {
          ctx.strokeStyle = livingSt.underSiege ? 'rgba(226, 96, 100, 0.90)' : 'rgba(232, 164, 78, 0.78)';
          ctx.lineWidth = 2.4 / this.scale;
          ctx.setLineDash([6 / this.scale, 4 / this.scale]);
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + iconH * 0.08, iconW * 0.68, iconW * 0.37, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (isSelected || isHovered) {
          ctx.strokeStyle = '#f7e1a0';
          ctx.lineWidth = 2.4 / this.scale;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + iconH * 0.08, iconW * 0.56, iconW * 0.30, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (archSprite) {
          const gfxCfg = this.getEffectiveGraphicsProfile();
          if (gfxCfg.enableContactShadows) {
            ctx.fillStyle = 'rgba(6, 8, 12, 0.34)';
            ctx.beginPath();
            ctx.ellipse(s.x, s.y + iconH * 0.16, iconW * 0.44, iconH * 0.18, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          const flipHarborWest = (spriteKind === 'harbor-port' || spriteKind === 'river-port') && s.waterAngleDeg != null && Math.cos((s.waterAngleDeg * Math.PI) / 180) < -0.15;
          if (flipHarborWest) {
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.scale(-1, 1);
            ctx.drawImage(archSprite, -iconW * 0.5, -iconH * 0.72, iconW, iconH);
            ctx.restore();
          } else {
            ctx.drawImage(archSprite, s.x - iconW * 0.5, s.y - iconH * 0.72, iconW, iconH);
          }
        } else {
          const dr = (iconW * 0.28);
          ctx.fillStyle = s.id === 'blackthorne_keep' ? '#d4b36e' : pol.color;
          ctx.strokeStyle = '#0d1016';
          ctx.lineWidth = 2 / this.scale;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - dr);
          ctx.lineTo(s.x + dr, s.y);
          ctx.lineTo(s.x, s.y + dr);
          ctx.lineTo(s.x - dr, s.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Occupation ring when temporarily occupied (distinct from legal ownership)
        if (terr?.isOccupied && occupierPol) {
          ctx.save();
          ctx.strokeStyle = occupierPol.color || '#d4b36e';
          ctx.lineWidth = 2.6 / this.scale;
          ctx.setLineDash([4 / this.scale, 3 / this.scale]);
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + iconH * 0.08, iconW * 0.62, iconW * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Painted fluttering Heraldic Banner on Capitals, Blackthorne Keep, Occupied, or Newly Ceded Holdings
        const ownershipChanged = liveOwnerId !== s.polityId;
        if (s.tier === 'capital' || s.id === 'blackthorne_keep' || ownershipChanged || terr?.isOccupied) {
          const bw = (13.5 * uiScale) / this.scale;
          const bh = (18.0 * uiScale) / this.scale;
          const bx = s.x - iconW * 0.52;
          const by = s.y - iconH * 0.72;
          const bannerId = liveOwnerId;
          this.drawWorldBannerFlag(ctx, bannerId, bx, by, bw, bh, pol, s.x * 0.01);
          // Dual banner: smaller occupying force pennant on the right crest when temporarily occupied
          if (terr?.isOccupied && occupierPol) {
            this.drawWorldBannerFlag(ctx, occupierPol.id, s.x + iconW * 0.30, by + bh * 0.14, bw * 0.82, bh * 0.82, occupierPol, s.x * 0.01 + 1.4);
          }
        }

        // Framed pure-2D circular JPEG artwork cameo for illustrated locations (Tier 2+ or selected/hovered)
        if (s.hasIllustratedPlate && s.art && (tier >= 2 || isSelected || isHovered)) {
          const cameoImg = this.getLocationArtworkImage(s.art);
          if (cameoImg) {
            const cameoR = ((isSelected || isHovered ? 13 : (tier >= 3 ? 11.5 : 9)) * uiScale) / this.scale;
            const cameoX = s.x + iconW * 0.42;
            const cameoY = s.y - iconH * 0.46;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cameoX, cameoY, cameoR, 0, Math.PI * 2);
            ctx.fillStyle = '#0e1118';
            ctx.fill();
            ctx.clip();
            const iw = cameoImg.naturalWidth;
            const ih = cameoImg.naturalHeight;
            const side = Math.min(iw, ih);
            const sx = (iw - side) * 0.5;
            const sy = (ih - side) * 0.5;
            ctx.drawImage(cameoImg, sx, sy, side, side, cameoX - cameoR, cameoY - cameoR, cameoR * 2, cameoR * 2);
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(cameoX, cameoY, cameoR, 0, Math.PI * 2);
            ctx.strokeStyle = (isSelected || isHovered) ? '#f7e1a0' : (pol.border || '#d4b36e');
            ctx.lineWidth = (isSelected || isHovered ? 2.2 : 1.5) / this.scale;
            ctx.stroke();
            ctx.restore();
          }
        }

        const showLabel = isNarrow && tier === 1
          ? (s.id === 'blackthorne_keep' || s.id === 'valedorn_city' || s.id === 'rimegard' || s.id === 'aurevannis' || s.id === 'ordu_tengir')
          : (isIconicL1 || tier >= 2);
        if (showLabel) {
          const isKey = PRIORITY_SETTLEMENT_IDS.has(s.id) || isSelected;
          const fontSize = Math.round(((s.tier === 'capital' || s.id === 'blackthorne_keep' ? 11.0 : 9.8) * uiScale) / this.scale);
          ctx.font = `600 ${fontSize}px 'Cinzel', Georgia, serif`;
          const displayLabel = terr?.isOccupied ? `${s.name} [OCC]` : s.name;
          const textW = ctx.measureText(displayLabel).width;
          const pipR = 2.8 / this.scale;
          const padX = 6.5 / this.scale;
          const padY = 2.8 / this.scale;
          const boxW = textW + padX * 2 + pipR * 2.8;
          const boxH = fontSize + padY * 2;
          const padGap = 4 / this.scale;

          const candidates = [
            { cx: s.x, cy: s.y + iconH * 0.30 + boxH * 0.52 },
            { cx: s.x, cy: s.y - iconH * 0.78 - boxH * 0.52 },
            { cx: s.x + iconW * 0.52 + boxW * 0.52, cy: s.y - iconH * 0.14 },
            { cx: s.x - iconW * 0.52 - boxW * 0.52, cy: s.y - iconH * 0.14 },
            { cx: s.x + iconW * 0.44 + boxW * 0.44, cy: s.y + iconH * 0.36 + boxH * 0.52 },
            { cx: s.x - iconW * 0.44 - boxW * 0.44, cy: s.y - iconH * 0.74 - boxH * 0.52 },
            { cx: s.x, cy: s.y + iconH * 0.30 + boxH * 1.62 },
            { cx: s.x, cy: s.y - iconH * 0.78 - boxH * 1.62 }
          ];

          let chosen = null;
          for (let ci = 0; ci < candidates.length; ci++) {
            const cand = candidates[ci];
            const rx0 = cand.cx - boxW * 0.5;
            const ry0 = cand.cy - boxH * 0.5;
            if (!boxesOverlap(rx0, ry0, rx0 + boxW, ry0 + boxH, padGap)) {
              chosen = cand;
              break;
            }
          }
          if (!chosen && !isSelected && !isHovered && tier <= 2) {
            continue;
          }
          if (!chosen) chosen = candidates[0];

          const rx = chosen.cx - boxW * 0.5;
          const ry = chosen.cy - boxH * 0.5;
          const ly = chosen.cy;
          registerLabelBox({
            kind: 'settlement',
            id: s.id,
            text: displayLabel,
            x1: rx,
            y1: ry,
            x2: rx + boxW,
            y2: ry + boxH
          });

          ctx.save();
          // Grounded drop shadow & double-bezel dark-oak/brass plaque (matched to assets/design-refs/map/atlas-l3-blackthorne-relief.jpg)
          ctx.fillStyle = isParchment ? 'rgba(34, 24, 14, 0.22)' : 'rgba(4, 3, 2, 0.56)';
          ctx.beginPath();
          ctx.roundRect(rx + 1.2 / this.scale, ry + 1.8 / this.scale, boxW, boxH, 2.8 / this.scale);
          ctx.fill();

          ctx.fillStyle = isParchment ? 'rgba(241, 229, 198, 0.95)' : 'rgba(26, 20, 14, 0.95)';
          ctx.strokeStyle = isSelected ? '#f7e1a0' : (terr?.isOccupied ? (occupierPol?.color || '#e5c16c') : (s.id === 'blackthorne_keep' || s.tier === 'capital' ? 'rgba(224, 190, 116, 0.90)' : (pol.border || pol.color || '#8f6c30')));
          ctx.lineWidth = (isSelected || s.tier === 'capital' || terr?.isOccupied ? 1.6 : 1.1) / this.scale;
          ctx.beginPath();
          ctx.roundRect(rx, ry, boxW, boxH, 2.8 / this.scale);
          ctx.fill();
          ctx.stroke();

          if (isSelected || s.id === 'blackthorne_keep' || s.tier === 'capital') {
            const inset = 1.9 / this.scale;
            ctx.strokeStyle = isParchment ? 'rgba(138, 102, 41, 0.42)' : 'rgba(245, 226, 181, 0.26)';
            ctx.lineWidth = 0.7 / this.scale;
            ctx.beginPath();
            ctx.roundRect(rx + inset, ry + inset, Math.max(2, boxW - inset * 2), Math.max(2, boxH - inset * 2), 1.6 / this.scale);
            ctx.stroke();
          }

          ctx.fillStyle = terr?.isOccupied ? (occupierPol?.color || '#e5c16c') : (liveOwnerId === 'garamov_domain' ? '#e5c16c' : pol.color);
          ctx.beginPath();
          ctx.arc(rx + padX + pipR, ly, pipR, 0, Math.PI * 2);
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isParchment ? '#241a10' : (liveOwnerId === 'garamov_domain' ? '#f4dfaa' : '#efe7d6');
          ctx.fillText(displayLabel, rx + padX + pipR * 2.6, ly);
          ctx.restore();
        }
      }

      // 9A-2. Regional Administrative Labels (Tier 2 Regional Theatre — 68 spatially coherent regions)
      if (tier === 2 && Array.isArray(this.world?.regions)) {
        ctx.save();
        const regFont = Math.round((10.5 * uiScale) / this.scale);
        ctx.font = `600 ${regFont}px 'Cinzel', Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let ri = 0; ri < this.world.regions.length; ri++) {
          const reg = this.world.regions[ri];
          if (reg.x < minWX - 120 || reg.x > maxWX + 120 || reg.y < minWY - 120 || reg.y > maxWY + 120) continue;
          const label = reg.name.toUpperCase();
          const tw = ctx.measureText(label).width;
          const bx1 = reg.x - tw * 0.52;
          const by1 = reg.y - regFont * 0.65;
          const bx2 = reg.x + tw * 0.52;
          const by2 = reg.y + regFont * 0.65;
          if (boxesOverlap(bx1, by1, bx2, by2, 8 / this.scale)) continue;
          registerLabelBox({ kind: 'region', id: reg.id, text: label, x1: bx1, y1: by1, x2: bx2, y2: by2 });
          ctx.strokeStyle = isParchment ? 'rgba(244, 234, 208, 0.72)' : 'rgba(9, 12, 18, 0.76)';
          ctx.lineWidth = 2.6 / this.scale;
          ctx.fillStyle = isParchment ? 'rgba(54, 38, 22, 0.68)' : 'rgba(222, 208, 174, 0.60)';
          ctx.strokeText(label, reg.x, reg.y);
          ctx.fillText(label, reg.x, reg.y);
        }
        ctx.restore();
      }

      // 9A-3. Unified Architectural Rendering for Generated Navigable Strategic Locations (960 sites)
      // Rendered via chunk culling + resolveSettlementSpriteKind() across L2 (hubs) and L3–L4 (all holdings).
      if (visibleGenerated.length) {
        const weState = this.sim?.state?.worldExpansion;
        for (let gi = 0; gi < visibleGenerated.length; gi++) {
          const g = visibleGenerated[gi];
          const isSelected = g.id === this.selectedSettlementId;
          const isHovered = g.id === this.hoveredSettlementId;
          const gTerr = this.sim?.state ? selectTerritorialStatus(this.sim.state, g.id, this.sim.graph) : null;
          const pol = polMap.get(gTerr?.legalOwnerId || g.polityId) || POLITIES[0];
          const spriteKind = resolveSettlementSpriteKind(g);
          const archSprite = (g.tier === 'mine_camp' && this.terrainBaker.getPropSprite('mine-camp'))
            || this.terrainBaker.getArchSprite(spriteKind);
          const isMajorGen = g.tier === 'town' || g.tier === 'fort' || g.tier === 'port' || g.tier === 'crossing';
          const baseGenPx = tier >= 4
            ? (isMajorGen ? 30 : 23)
            : tier === 3
              ? (isMajorGen ? 24 : 18)
              : (isSelected || isHovered ? 20 : 14);
          const minWorldGen = isMajorGen ? 15 : 11;
          const gSz = Math.max(minWorldGen * uiScale, (baseGenPx * uiScale) / this.scale);
          const r = ((tier >= 3 ? (isSelected || isHovered ? 7.0 : 5.2) : 3.8) * uiScale) / this.scale;
          const activeSiege = this.sim?.state?.logistics?.activeSieges?.[g.id] || null;
          const regStab = g.regionId && weState?.regionalStability?.[g.regionId] != null
            ? weState.regionalStability[g.regionId]
            : 75;

          ctx.save();
          const isGenOccupied = Boolean(gTerr?.isOccupied && gTerr?.occupierId);
          const occGenPol = isGenOccupied ? (polMap.get(gTerr.occupierId) || null) : null;
          if (isGenOccupied) {
            ctx.strokeStyle = occGenPol?.border || occGenPol?.color || '#d64842';
            ctx.lineWidth = 2.0 / this.scale;
            ctx.setLineDash([4.5 / this.scale, 2.5 / this.scale]);
            ctx.beginPath();
            ctx.ellipse(g.x, g.y + gSz * 0.08, gSz * 0.48, gSz * 0.25, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (showFlashpointOverlay && (activeSiege || regStab < 42)) {
            ctx.strokeStyle = activeSiege ? 'rgba(226, 96, 100, 0.88)' : 'rgba(232, 164, 78, 0.65)';
            ctx.lineWidth = 1.8 / this.scale;
            ctx.setLineDash([4 / this.scale, 3 / this.scale]);
            ctx.beginPath();
            ctx.ellipse(g.x, g.y + gSz * 0.08, gSz * 0.58, gSz * 0.30, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (isSelected || isHovered) {
            ctx.strokeStyle = '#f7e1a0';
            ctx.lineWidth = 2.0 / this.scale;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y + gSz * 0.08, gSz * 0.52, gSz * 0.28, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (archSprite) {
            // Subtle polity-coded plinth under architectural sprite to distinguish generated holdings cleanly from canonical seats
            ctx.fillStyle = isParchment ? 'rgba(236, 224, 196, 0.72)' : 'rgba(14, 18, 26, 0.68)';
            ctx.strokeStyle = isSelected ? '#f7e1a0' : (pol.border || pol.color || '#a69470');
            ctx.lineWidth = (isSelected ? 1.5 : 1.0) / this.scale;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y + gSz * 0.08, gSz * 0.36, gSz * 0.19, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            const flipGenWest = (spriteKind === 'harbor-port' || spriteKind === 'river-port') && g.waterAngleDeg != null && Math.cos((g.waterAngleDeg * Math.PI) / 180) < -0.15;
            if (flipGenWest) {
              ctx.save();
              ctx.translate(g.x, g.y);
              ctx.scale(-1, 1);
              ctx.drawImage(archSprite, -gSz * 0.5, -gSz * 0.72, gSz, gSz);
              ctx.restore();
            } else {
              ctx.drawImage(archSprite, g.x - gSz * 0.5, g.y - gSz * 0.72, gSz, gSz);
            }
          } else {
            // Clean heraldic fallback diamond if sprite is still loading
            ctx.fillStyle = isParchment ? 'rgba(244, 234, 210, 0.88)' : 'rgba(18, 22, 30, 0.86)';
            ctx.strokeStyle = isSelected ? '#f7e1a0' : (pol.border || pol.color || '#b8a47a');
            ctx.lineWidth = 1.25 / this.scale;
            ctx.beginPath();
            ctx.moveTo(g.x, g.y - r);
            ctx.lineTo(g.x + r, g.y);
            ctx.lineTo(g.x, g.y + r);
            ctx.lineTo(g.x - r, g.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // Collision-culled subtle label at Tier 3–4 (or when selected/hovered/occupied at Tier 2; always yields to canonical seats)
          if (tier >= 3 || isSelected || isHovered || isGenOccupied) {
            const genLabelText = isGenOccupied ? `${g.name} [OCC]` : g.name;
            const fs = Math.round(((isMajorGen ? 8.8 : 8.0) * uiScale) / this.scale);
            ctx.font = `500 ${fs}px 'Cinzel', Georgia, serif`;
            const tw = ctx.measureText(genLabelText).width;
            const padX = 4.5 / this.scale;
            const padY = 2.0 / this.scale;
            const bw = tw + padX * 2;
            const bh = fs + padY * 2;
            const lx = g.x - bw * 0.5;
            const ly = g.y + gSz * 0.28 + 2.5 / this.scale;
            if (isSelected || isHovered || isGenOccupied || !boxesOverlap(lx, ly, lx + bw, ly + bh, 3.5 / this.scale)) {
              registerLabelBox({ kind: 'generated', id: g.id, text: genLabelText, x1: lx, y1: ly, x2: lx + bw, y2: ly + bh });
              ctx.fillStyle = isGenOccupied
                ? 'rgba(72, 22, 24, 0.86)'
                : (isParchment ? 'rgba(240, 229, 198, 0.80)' : 'rgba(12, 16, 23, 0.74)');
              ctx.strokeStyle = isSelected ? '#f7e1a0' : (isGenOccupied ? (occGenPol?.border || '#e0645c') : 'rgba(182, 168, 138, 0.42)');
              ctx.lineWidth = 0.85 / this.scale;
              ctx.beginPath();
              ctx.roundRect(lx, ly, bw, bh, 2.5 / this.scale);
              ctx.fill();
              ctx.stroke();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = isParchment ? '#2a2015' : '#d6ccb6';
              ctx.fillText(g.name, g.x, ly + bh * 0.52);
            }
          }
          ctx.restore();
        }
      }
    }

    // 9A-4. Dedicated subsurface destination marker. This is a gameplay locator, not a surface settlement.
    const deepReach = DEEP_REACH_MAP_LOCATION;
    if (
      showSettlementOverlay &&
      deepReach.x >= minWX - 180 && deepReach.x <= maxWX + 180 &&
      deepReach.y >= minWY - 180 && deepReach.y <= maxWY + 180
    ) {
      const px = 1 / Math.max(0.16, this.scale);
      const radius = 13 * px;
      const highlighted = this.hoveredDeepReach || this.selectedDeepReach;
      ctx.save();
      ctx.fillStyle = isParchment ? 'rgba(48, 35, 31, 0.96)' : 'rgba(19, 18, 24, 0.96)';
      ctx.strokeStyle = highlighted ? '#f5dfaa' : '#b99a69';
      ctx.lineWidth = (highlighted ? 2.5 : 1.8) * px;
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.beginPath();
      ctx.arc(deepReach.x, deepReach.y, radius * 1.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(deepReach.x, deepReach.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Descending tunnel glyph: deliberately unlike a city, fort, or surface-access icon.
      ctx.beginPath();
      ctx.moveTo(deepReach.x, deepReach.y - 6 * px);
      ctx.lineTo(deepReach.x, deepReach.y + 1 * px);
      ctx.moveTo(deepReach.x - 5 * px, deepReach.y - 1 * px);
      ctx.lineTo(deepReach.x, deepReach.y + 5 * px);
      ctx.lineTo(deepReach.x + 5 * px, deepReach.y - 1 * px);
      ctx.strokeStyle = '#e0c38d';
      ctx.lineWidth = 2 * px;
      ctx.stroke();

      if (tier >= 2 || highlighted) {
        const label = 'THE DEEP REACH';
        const fs = Math.max(9, 10.5 * px);
        ctx.font = '700 ' + fs + 'px Cinzel, Georgia, serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const tx = deepReach.x + 19 * px;
        const ty = deepReach.y - 1 * px;
        const padX = 6 * px;
        const padY = 3.5 * px;
        const width = ctx.measureText(label).width + padX * 2;
        const height = fs + padY * 2;
        ctx.fillStyle = isParchment ? 'rgba(237, 224, 196, 0.94)' : 'rgba(19, 18, 24, 0.94)';
        ctx.strokeStyle = highlighted ? '#f5dfaa' : 'rgba(185, 154, 105, 0.82)';
        ctx.lineWidth = 1.1 * px;
        ctx.beginPath();
        ctx.roundRect(tx, ty - height * 0.5, width, height, 3 * px);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isParchment ? '#2a2119' : '#e7d1a6';
        ctx.fillText(label, tx + padX, ty);
        if (highlighted || tier >= 3) {
          const sub = 'SUBSURFACE · NO SURFACE ENTRY';
          const sfs = Math.max(7.5, 8.2 * px);
          ctx.font = '600 ' + sfs + 'px Cinzel, Georgia, serif';
          const sw = ctx.measureText(sub).width + padX * 1.6;
          const sh = sfs + 4 * px;
          ctx.fillStyle = isParchment ? 'rgba(232, 218, 190, 0.92)' : 'rgba(15, 16, 22, 0.92)';
          ctx.strokeStyle = 'rgba(185, 154, 105, 0.55)';
          ctx.lineWidth = 0.9 * px;
          ctx.beginPath();
          ctx.roundRect(tx, ty + height * 0.5 + 2 * px, sw, sh, 2.5 * px);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isParchment ? '#544230' : '#c9b691';
          ctx.fillText(sub, tx + padX * 0.8, ty + height * 0.5 + 2 * px + sh * 0.52);
        }
      }
      ctx.restore();
    }

    // 9B. Sprint 5 Overlay: Explicitly Marked Disputed / Unresolved Frontiers & Active Courier Route Lines
    if (showFrontierOverlay) {
      const valNode = this.sim.graph.getNode('valedorn_city');
      const bfNode = this.sim.graph.getNode('blackfen');
      if (valNode && bfNode) {
        ctx.save();
        ctx.strokeStyle = 'rgba(212, 179, 110, 0.42)';
        ctx.lineWidth = 2.0 / this.scale;
        ctx.setLineDash([12 / this.scale, 9 / this.scale]);
        ctx.beginPath();
        ctx.ellipse((valNode.x + bfNode.x) * 0.5, (valNode.y + bfNode.y) * 0.5, 420, 260, 0.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Couriers remain visible as moving parties, but intentionally have no map-wide origin-to-destination connector.
    // The martial register dispatches many riders from Valedorn at once; drawing each as a straight chord creates a false starburst.

    // 9C. Live Strategic Lens Overlays: Road-Following War-Front Arcs, Graph Supply Corridors, Revolt Warnings
    if (this.lens === 'wars_occupation') {
      const parties = this.sim?.state?.parties || [];
      for (const party of parties) {
        if (!party || (party.archetype !== 'army' && party.archetype !== 'patrol')) continue;
        if (party.missionResolved || (!party.targetNodeId && !(Array.isArray(party.route) && party.route.length))) continue;
        const target = party.targetNodeId ? this.sim.graph.getNode(party.targetNodeId) : null;
        const routeNodes = Array.isArray(party.route)
          ? party.route.map(nid => this.sim.graph.getNode(nid)).filter(Boolean)
          : [];
        if (!target && !routeNodes.length) continue;
        ctx.save();
        ctx.strokeStyle = party.hostile ? 'rgba(232, 86, 86, 0.85)' : 'rgba(218, 186, 108, 0.78)';
        ctx.lineWidth = 2.6 / this.scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([10 / this.scale, 6 / this.scale]);
        ctx.beginPath();
        ctx.moveTo(party.x, party.y);
        if (routeNodes.length > 0) {
          for (const rn of routeNodes) {
            ctx.lineTo(rn.x, rn.y);
          }
          if (target && routeNodes[routeNodes.length - 1]?.id !== target.id) {
            ctx.lineTo(target.x, target.y);
          }
        } else if (target) {
          ctx.lineTo(target.x, target.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    if (this.lens === 'supply' && this.sim?.state && this.terrainBaker?.getCachedSupplyReach) {
      const reach = this.terrainBaker.getCachedSupplyReach(this.sim, 'garamov_domain');
      ctx.save();
      ctx.lineCap = 'round';
      for (const edge of (reach.supplyEdges || [])) {
        ctx.strokeStyle = edge.ratio <= 0.58
          ? (reach.isWinter ? 'rgba(130, 198, 232, 0.68)' : 'rgba(84, 202, 134, 0.72)')
          : 'rgba(216, 168, 72, 0.64)';
        ctx.lineWidth = (edge.ratio <= 0.58 ? 3.2 : 2.3) / this.scale;
        ctx.setLineDash(edge.ratio <= 0.58 ? [] : [10 / this.scale, 7 / this.scale]);
        ctx.beginPath();
        ctx.moveTo(edge.ax, edge.ay);
        ctx.lineTo(edge.bx, edge.by);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const dId of (reach.depots || [])) {
        const node = this.sim.graph.getNode(dId);
        if (!node) continue;
        ctx.strokeStyle = reach.isWinter ? 'rgba(156, 214, 242, 0.88)' : 'rgba(98, 224, 148, 0.90)';
        ctx.lineWidth = 2.4 / this.scale;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 18 / Math.sqrt(Math.max(0.18, this.scale)), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.lens === 'pops_unrest' && this.sim?.state?.livingRealm?.settlementStates) {
      const states = this.sim.state.livingRealm.settlementStates;
      ctx.save();
      for (const s of CANON_SETTLEMENTS) {
        const st = states[s.id];
        if (!st) continue;
        const revoltHot = (st.unrest ?? 0) >= 70 || (st.occupation?.resistancePct ?? 0) >= 75;
        if (!revoltHot) continue;
        if (s.x < minWX - 80 || s.x > maxWX + 80 || s.y < minWY - 80 || s.y > maxWY + 80) continue;
        const r = 10 / this.scale;
        ctx.fillStyle = 'rgba(184, 38, 38, 0.92)';
        ctx.strokeStyle = '#f8e6be';
        ctx.lineWidth = 1.4 / this.scale;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 18 / this.scale, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff8ea';
        ctx.font = `700 ${Math.round(11 / this.scale)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', s.x, s.y - 18 / this.scale);
      }
      ctx.restore();
    }

    if (this.lens === 'electors' && this.sim?.state?.politics?.electors) {
      const electors = this.sim.state.politics.electors;
      ctx.save();
      for (const el of electors) {
        const seatId = el.seatId || el.seat;
        const seat = (seatId && this.sim.graph?.getNode?.(seatId))
          || CANON_SETTLEMENTS.find(s => s.id === seatId);
        if (!seat) continue;
        if (seat.x < minWX - 120 || seat.x > maxWX + 120 || seat.y < minWY - 120 || seat.y > maxWY + 120) continue;
        const sup = Math.max(0, Math.min(100, Math.round(Number(el.eldarSupport ?? 50))));
        const isEldar = el.leaning === 'eldar_garamov' || el.backing === 'eldar' || sup >= 65;
        const isRival = !isEldar && el.leaning && el.leaning !== 'undecided';
        const r = 15 / Math.sqrt(Math.max(0.22, this.scale));
        const cy = seat.y - r * 1.15;
        ctx.fillStyle = isEldar ? 'rgba(184, 144, 52, 0.94)' : (isRival ? 'rgba(156, 48, 48, 0.92)' : 'rgba(64, 58, 48, 0.92)');
        ctx.strokeStyle = isEldar ? '#fce7a8' : (isRival ? '#f4b0a8' : '#d4b36e');
        ctx.lineWidth = 1.8 / this.scale;
        ctx.beginPath();
        ctx.arc(seat.x, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Radial Eldar support arc
        ctx.strokeStyle = '#fae196';
        ctx.lineWidth = 2.6 / this.scale;
        ctx.beginPath();
        ctx.arc(seat.x, cy, r + 3 / this.scale, -Math.PI * 0.5, -Math.PI * 0.5 + (Math.PI * 2) * (sup / 100));
        ctx.stroke();
        ctx.fillStyle = '#fff9eb';
        ctx.font = `700 ${Math.max(8, Math.round(9.5 / Math.sqrt(Math.max(0.22, this.scale))))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${sup}%`, seat.x, cy);
      }
      ctx.restore();
    }

    if (this.lens === 'claims_dejure' && this.sim?.state?.livingRealm?.settlementStates) {
      const states = this.sim.state.livingRealm.settlementStates;
      const electors = this.sim.state.politics?.electors || [];
      const electorSeats = new Set(electors.map(e => e.seatId || e.seat).filter(Boolean));
      ctx.save();
      for (const s of CANON_SETTLEMENTS) {
        if (s.x < minWX - 100 || s.x > maxWX + 100 || s.y < minWY - 100 || s.y > maxWY + 100) continue;
        const st = states[s.id];
        const claims = Array.isArray(st?.claims) ? st.claims : [];
        const isElectorSeat = electorSeats.has(s.id);
        if (!claims.length && !isElectorSeat) continue;
        const hasPlayerClaim = claims.includes('garamov_domain');
        const r = 14 / Math.sqrt(Math.max(0.22, this.scale));
        ctx.strokeStyle = hasPlayerClaim ? '#f5d478' : (isElectorSeat ? '#c69bf0' : '#e07d5a');
        ctx.lineWidth = 2.0 / this.scale;
        ctx.setLineDash([5 / this.scale, 4 / this.scale]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (claims.length > 0 && tier >= 2) {
          const bw = 22 / Math.sqrt(Math.max(0.22, this.scale));
          const bh = 13 / Math.sqrt(Math.max(0.22, this.scale));
          ctx.fillStyle = hasPlayerClaim ? 'rgba(92, 68, 22, 0.94)' : 'rgba(84, 34, 28, 0.92)';
          ctx.fillRect(s.x - bw * 0.5, s.y - r - bh - 2 / this.scale, bw, bh);
          ctx.strokeStyle = hasPlayerClaim ? '#f5d478' : '#e59d7e';
          ctx.lineWidth = 1.1 / this.scale;
          ctx.strokeRect(s.x - bw * 0.5, s.y - r - bh - 2 / this.scale, bw, bh);
          ctx.fillStyle = '#fff5dc';
          ctx.font = `700 ${Math.max(7, Math.round(8.5 / Math.sqrt(Math.max(0.22, this.scale))))}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`C${claims.length}`, s.x, s.y - r - bh * 0.5 - 2 / this.scale);
        }
      }
      ctx.restore();
    }

    if (this.lens === 'military_garrison' && this.sim?.state) {
      const states = this.sim.state.livingRealm?.settlementStates || {};
      const minFortTier = tier <= 1 ? 4 : (tier === 2 ? 3 : 1);
      ctx.save();
      for (const s of CANON_SETTLEMENTS) {
        if (s.x < minWX - 100 || s.x > maxWX + 100 || s.y < minWY - 100 || s.y > maxWY + 100) continue;
        const st = states[s.id];
        const fortLvl = Number(s.fortLevel || 1);
        const liveGarr = Math.round(st?.garrisonStrength ?? s.garrison ?? 0);
        if (fortLvl < minFortTier && liveGarr < 350 && !st?.underSiege) continue;
        const scaleFactor = Math.sqrt(Math.max(0.24, this.scale));
        const pillW = 42 / scaleFactor;
        const pillH = 14 / scaleFactor;
        const px = s.x - pillW * 0.5;
        const py = s.y - 22 / scaleFactor;
        ctx.fillStyle = st?.underSiege ? 'rgba(156, 30, 30, 0.94)' : (st?.occupation ? 'rgba(138, 66, 26, 0.92)' : 'rgba(16, 22, 32, 0.90)');
        ctx.fillRect(px, py, pillW, pillH);
        ctx.strokeStyle = st?.underSiege ? '#ff9b96' : (fortLvl >= 4 ? '#f0cf7b' : '#8cb0d8');
        ctx.lineWidth = 1.2 / this.scale;
        ctx.strokeRect(px, py, pillW, pillH);
        ctx.fillStyle = '#f6eedc';
        ctx.font = `700 ${Math.max(7, Math.round(8.5 / scaleFactor))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`T${fortLvl}·${liveGarr}`, s.x, py + pillH * 0.5);
      }
      if (tier >= 3 && this.sim.state.livingRealm?.generatedTerritorialOverrides && this.sim.graph?.getNode) {
        const scaleFactor = Math.sqrt(Math.max(0.24, this.scale));
        let regPills = 0;
        for (const [gid, ov] of Object.entries(this.sim.state.livingRealm.generatedTerritorialOverrides)) {
          if (regPills >= 32 || (!ov?.occupation && (ov?.garrisonStrength ?? 0) < 80)) continue;
          const gn = this.sim.graph.getNode(gid);
          if (!gn || gn.x < minWX - 80 || gn.x > maxWX + 80 || gn.y < minWY - 80 || gn.y > maxWY + 80) continue;
          const pillW = 36 / scaleFactor;
          const pillH = 12 / scaleFactor;
          const px = gn.x - pillW * 0.5;
          const py = gn.y - 18 / scaleFactor;
          ctx.fillStyle = ov?.occupation ? 'rgba(138, 66, 26, 0.90)' : 'rgba(16, 22, 32, 0.86)';
          ctx.fillRect(px, py, pillW, pillH);
          ctx.strokeStyle = ov?.occupation ? '#f6b26b' : '#8cb0d8';
          ctx.lineWidth = 1.0 / this.scale;
          ctx.strokeRect(px, py, pillW, pillH);
          ctx.fillStyle = '#f6eedc';
          ctx.font = `700 ${Math.max(6.5, Math.round(7.6 / scaleFactor))}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${Math.round(ov?.garrisonStrength ?? gn.garrison ?? 0)}`, gn.x, py + pillH * 0.5);
          regPills++;
        }
      }
      ctx.restore();
    }

    if (this.lens === 'economy_wealth' && this.sim?.state) {
      const states = this.sim.state.livingRealm?.settlementStates || {};
      ctx.save();
      for (const s of CANON_SETTLEMENTS) {
        if (tier === 1 && s.tier !== 'capital' && s.tier !== 'city') continue;
        if (s.x < minWX - 100 || s.x > maxWX + 100 || s.y < minWY - 100 || s.y > maxWY + 100) continue;
        const st = states[s.id];
        const prosp = Math.round(st?.prosperityPct ?? (s.tier === 'capital' ? 82 : s.tier === 'city' ? 72 : 58));
        const dev = Math.round(st?.devastationPct ?? st?.devastation ?? 0);
        const scaleFactor = Math.sqrt(Math.max(0.24, this.scale));
        const pillW = 36 / scaleFactor;
        const pillH = 13 / scaleFactor;
        const px = s.x - pillW * 0.5;
        const py = s.y - 20 / scaleFactor;
        ctx.fillStyle = dev >= 20 ? 'rgba(128, 34, 30, 0.92)' : (prosp >= 75 ? 'rgba(92, 70, 22, 0.92)' : 'rgba(24, 48, 34, 0.88)');
        ctx.fillRect(px, py, pillW, pillH);
        ctx.strokeStyle = dev >= 20 ? '#f28b82' : (prosp >= 75 ? '#f5d478' : '#7ec49b');
        ctx.lineWidth = 1.1 / this.scale;
        ctx.strokeRect(px, py, pillW, pillH);
        ctx.fillStyle = '#fff5dc';
        ctx.font = `700 ${Math.max(7, Math.round(8.2 / scaleFactor))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dev >= 20 ? `-${dev}%` : `${prosp}%`, s.x, py + pillH * 0.5);
      }
      if (tier >= 3 && this.sim.state.livingRealm?.generatedTerritorialOverrides && this.sim.graph?.getNode) {
        const scaleFactor = Math.sqrt(Math.max(0.24, this.scale));
        let regEco = 0;
        for (const [gid, ov] of Object.entries(this.sim.state.livingRealm.generatedTerritorialOverrides)) {
          if (regEco >= 32) break;
          const dev = Math.round(ov?.devastationPct ?? ov?.devastation ?? 0);
          if (!ov?.occupation && dev < 20) continue;
          const gn = this.sim.graph.getNode(gid);
          if (!gn || gn.x < minWX - 80 || gn.x > maxWX + 80 || gn.y < minWY - 80 || gn.y > maxWY + 80) continue;
          const pillW = 34 / scaleFactor;
          const pillH = 12 / scaleFactor;
          const px = gn.x - pillW * 0.5;
          const py = gn.y - 18 / scaleFactor;
          ctx.fillStyle = dev >= 20 ? 'rgba(128, 34, 30, 0.90)' : 'rgba(138, 66, 26, 0.88)';
          ctx.fillRect(px, py, pillW, pillH);
          ctx.strokeStyle = dev >= 20 ? '#f28b82' : '#f6b26b';
          ctx.lineWidth = 1.0 / this.scale;
          ctx.strokeRect(px, py, pillW, pillH);
          ctx.fillStyle = '#fff5dc';
          ctx.font = `700 ${Math.max(6.5, Math.round(7.6 / scaleFactor))}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(dev >= 20 ? `-${dev}%` : 'OCC', gn.x, py + pillH * 0.5);
          regEco++;
        }
      }
      ctx.restore();
    }

    if (this.lens === 'weather' && this.sim?.state) {
      const isWin = Boolean(this.sim.state.weather?.isWinter);
      const snowY = (isWin ? 0.58 : 0.34) * WORLD_HEIGHT;
      ctx.save();
      // Dynamic seasonal snowline iso-contour
      ctx.strokeStyle = isWin ? 'rgba(210, 236, 255, 0.85)' : 'rgba(164, 206, 235, 0.72)';
      ctx.lineWidth = 2.6 / this.scale;
      ctx.setLineDash([14 / this.scale, 8 / this.scale]);
      ctx.beginPath();
      for (let x = 0; x <= WORLD_WIDTH; x += 240) {
        const wave = Math.sin(x * 0.0018) * 65 + Math.cos(x * 0.0041) * 28;
        const y = snowY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      // Prevailing katabatic northern wind chevrons above snowline
      ctx.strokeStyle = isWin ? 'rgba(218, 240, 255, 0.52)' : 'rgba(176, 212, 236, 0.42)';
      ctx.lineWidth = 1.6 / this.scale;
      const stepX = 520;
      const stepY = 320;
      for (let wx = 260; wx < WORLD_WIDTH; wx += stepX) {
        for (let wy = 180; wy < snowY - 40; wy += stepY) {
          if (wx < minWX - 200 || wx > maxWX + 200 || wy < minWY - 200 || wy > maxWY + 200) continue;
          const len = 68 / Math.sqrt(Math.max(0.22, this.scale));
          ctx.beginPath();
          ctx.moveTo(wx - len * 0.5, wy - len * 0.25);
          ctx.lineTo(wx + len * 0.5, wy + len * 0.25);
          ctx.lineTo(wx + len * 0.28, wy + len * 0.06);
          ctx.moveTo(wx + len * 0.5, wy + len * 0.25);
          ctx.lineTo(wx + len * 0.22, wy + len * 0.34);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (this.lens === 'diplomacy' && this.sim?.state) {
      const focalId = this.selectedDiplomacyPolityId || 'garamov_domain';
      const resolveLivePolitySeat = (polId) => {
        const pol = POLITIES.find(x => x.id === polId);
        const origId = pol?.capitalId || (polId === 'garamov_domain' ? 'blackthorne_keep' : null);
        const tierRank = { capital: 4, fortress: 3, fort: 3, city: 2, town: 1 };
        if (origId) {
          const st = selectTerritorialStatus(this.sim.state, origId, this.sim.graph);
          if (st?.legalOwnerId === polId) {
            return this.sim.graph?.getNode?.(origId) || CANON_SETTLEMENTS.find(s => s.id === origId);
          }
        }
        let best = null;
        let bestScore = -1;
        for (const s of CANON_SETTLEMENTS) {
          const st = selectTerritorialStatus(this.sim.state, s.id, this.sim.graph);
          if (st?.legalOwnerId !== polId) continue;
          const score = (tierRank[s.tier] || 0) * 10 + (s.fortLevel || 0);
          if (score > bestScore) {
            bestScore = score;
            best = s;
          }
        }
        return best || (origId ? (this.sim.graph?.getNode?.(origId) || CANON_SETTLEMENTS.find(s => s.id === origId)) : null);
      };
      const focalCap = resolveLivePolitySeat(focalId);
      if (focalCap) {
        const pacts = this.sim.state.livingRealm?.diplomaticPacts || [];
        const activeWars = (this.sim.state.livingRealm?.activeWars || []).filter(w => w && w.status !== 'concluded');
        ctx.save();
        for (const p of POLITIES) {
          if (p.id === focalId) continue;
          const cap = resolveLivePolitySeat(p.id);
          if (!cap) continue;
          const atWar = activeWars.some(w =>
            (w.attackerPolityId === focalId && w.defenderPolityId === p.id) ||
            (w.defenderPolityId === focalId && w.attackerPolityId === p.id) ||
            (w.attackers?.includes(focalId) && w.defenders?.includes(p.id)) ||
            (w.defenders?.includes(focalId) && w.attackers?.includes(p.id))
          );
          const isAlly = !atWar && pacts.some(pk => pk.status === 'active' && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(pk.type) && pk.parties?.includes(focalId) && pk.parties?.includes(p.id));
          const isVassalLink = this.sim.state.livingRealm?.polityPolitics?.[p.id]?.liegePolityId === focalId
            || this.sim.state.livingRealm?.polityPolitics?.[focalId]?.liegePolityId === p.id;
          if (!atWar && !isAlly && !isVassalLink) continue;
          const midX = (focalCap.x + cap.x) * 0.5;
          const midY = (focalCap.y + cap.y) * 0.5 - Math.hypot(cap.x - focalCap.x, cap.y - focalCap.y) * 0.14;
          ctx.strokeStyle = atWar ? 'rgba(226, 78, 78, 0.82)' : (isVassalLink ? 'rgba(116, 168, 240, 0.80)' : 'rgba(84, 198, 134, 0.78)');
          ctx.lineWidth = (atWar ? 2.6 : 2.0) / this.scale;
          ctx.setLineDash(atWar ? [8 / this.scale, 5 / this.scale] : []);
          ctx.beginPath();
          ctx.moveTo(focalCap.x, focalCap.y);
          ctx.quadraticCurveTo(midX, midY, cap.x, cap.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    // 10. Anchored Curved Serif Empire Typography (Calibrated Visual Poles + Dynamic Border Recentering)
    if (tier <= 2 && !(isNarrow && tier === 1)) {
      const visualPoles = this.getDynamicPolityLabelPoles();
      const empireFill = isParchment
        ? (tier === 1 ? 'rgba(42, 28, 16, 0.82)' : 'rgba(42, 28, 16, 0.52)')
        : (tier === 1 ? 'rgba(246, 232, 198, 0.86)' : 'rgba(246, 232, 198, 0.56)');
      const empireStroke = isParchment ? 'rgba(242, 232, 206, 0.85)' : 'rgba(10, 13, 19, 0.92)';

      for (const p of POLITIES) {
        if (p.id === 'hollow_crown' && placedLabelBoxes.some(b => b.kind === 'settlement' && b.id === 'hollow_crown_citadel')) {
          continue;
        }
        if (p.id === 'lumenhold' && tier === 1 && placedLabelBoxes.some(b => b.kind === 'settlement' && b.id === 'lumenhold')) {
          continue;
        }
        const style = EMPIRE_LABEL_STYLE[p.id];
        const hasPoleEntry = Object.prototype.hasOwnProperty.call(visualPoles, p.id);
        const pole = hasPoleEntry ? visualPoles[p.id] : p.center;
        if (!style || !pole) continue;
        if (tier < (style.minTier || 1)) continue;

        const isMinorPolity = p.id === 'garamov_domain' || p.id === 'lumenhold' || p.id === 'marcher' || p.id === 'veyrmark';
        const size = Math.round(((isMinorPolity ? 11.2 : 14.5) * (isNarrow ? 0.54 : 1.0)) / this.scale);
        const label = tier === 1 && style.shortAtL1 ? style.shortAtL1 : p.name.toUpperCase();
        const boxW = label.length * size * 0.68;
        const boxH = size * 1.42;

        const maxRightX = WORLD_WIDTH - boxW * 0.54 - (tier === 1 ? 1850 : 260);
        const clampX = (x) => Math.max(boxW * 0.54 + 260, Math.min(maxRightX, x));
        const clampY = (y) => Math.max(boxH + 220, Math.min(WORLD_HEIGHT - boxH - 220, y));

        const baseX = clampX(pole.x);
        const baseY = clampY(pole.y);
        const stepX = Math.max(120, boxW * 0.28);
        const stepY = Math.max(90, boxH * 1.12);
        const offsets = [
          [0, 0], [0, -1], [0, 1], [1, 0], [-1, 0],
          [0, -2], [0, 2], [1, -1], [-1, -1], [1, 1], [-1, 1],
          [2, 0], [-2, 0], [0, -3], [0, 3]
        ];

        let lx = baseX;
        let ly = baseY;
        let placed = false;
        for (let oi = 0; oi < offsets.length; oi++) {
          const cx = clampX(baseX + offsets[oi][0] * stepX);
          const cy = clampY(baseY + offsets[oi][1] * stepY);
          if (!boxesOverlap(cx - boxW * 0.52, cy - boxH * 0.65, cx + boxW * 0.52, cy + boxH * 0.65, 6 / this.scale)) {
            lx = cx;
            ly = cy;
            placed = true;
            break;
          }
        }
        // Always render major empires; skip minor regional labels only if completely blocked at L1
        if (!placed && isMinorPolity && tier === 1) continue;

        registerLabelBox({
          kind: 'empire',
          id: p.id,
          text: label,
          x1: lx - boxW * 0.5,
          y1: ly - boxH * 0.65,
          x2: lx + boxW * 0.5,
          y2: ly + boxH * 0.65
        });

        this.drawCurvedEmpireLabel(ctx, label, lx, ly, size, style.arc || 0.04, empireFill, empireStroke);
      }

      // 10B. Curved Geographic Feature Labels (L1–L2 Cartographic Cinema)
      const geoFeatures = [
        { id: 'geo_white_spine', label: 'THE WHITE SPINE', x: 6350, y: 2060, arc: -0.05 },
        { id: 'geo_ordel_river', label: 'ORDEL GREAT RIVER', x: 9850, y: 5150, arc: 0.06 },
        { id: 'geo_skeld_sound', label: 'SKELD OUTER SOUND', x: 2480, y: 5980, arc: -0.04 },
        { id: 'geo_blackfen', label: 'BLACKFEN MARSHES', x: 7520, y: 4740, arc: 0.03 },
        { id: 'geo_nights_crown', label: "NIGHT'S CROWN RIDGE", x: 5250, y: 2740, arc: -0.05 }
      ];
      const geoSize = Math.round((9.6 * (isNarrow ? 0.58 : 1.0)) / this.scale);
      const geoFill = isParchment ? 'rgba(66, 48, 30, 0.56)' : 'rgba(186, 204, 218, 0.56)';
      const geoStroke = isParchment ? 'rgba(244, 234, 210, 0.72)' : 'rgba(8, 12, 18, 0.78)';
      for (let gi = 0; gi < geoFeatures.length; gi++) {
        const gf = geoFeatures[gi];
        if (gf.x < minWX - 600 || gf.x > maxWX + 600 || gf.y < minWY - 400 || gf.y > maxWY + 400) continue;
        const gW = gf.label.length * geoSize * 0.62;
        const gH = geoSize * 1.3;
        if (boxesOverlap(gf.x - gW * 0.5, gf.y - gH * 0.5, gf.x + gW * 0.5, gf.y + gH * 0.5, 4 / this.scale)) continue;
        registerLabelBox({ kind: 'geo', id: gf.id, text: gf.label, x1: gf.x - gW * 0.5, y1: gf.y - gH * 0.5, x2: gf.x + gW * 0.5, y2: gf.y + gH * 0.5 });
        this.drawCurvedEmpireLabel(ctx, gf.label, gf.x, gf.y, geoSize, gf.arc, geoFill, geoStroke);
      }
    }

    // 11. Autonomous AI Parties (Epistemic Sightlines + Last-Known Intel Ghost Markers)
    const armySprite = this.terrainBaker.getArchSprite('army-banner');
    const courierSprite = this.terrainBaker.getArchSprite('courier-rider');
    const omniscientDebug = Boolean(this.sim.state.intelligence?.omniscientMapDebug);
    const currentDay = (this.sim.state.meta?.totalDaysElapsed || 0) + 1;
    const isWinter = Boolean(this.sim.state.weather?.isWinter);
    const scoutRadius = isWinter ? 1150 : 1480;
    const activeWatchPts = [];
    const lrWatchSeats = this.sim.state.livingRealm?.settlementStates || {};
    const watchPacts = this.sim.state.livingRealm?.diplomaticPacts || [];
    const alliedWatchPols = new Set();
    for (const p of watchPacts) {
      if (p?.status === 'active' && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(p.type) && p.parties?.includes('garamov_domain')) {
        for (const pid of p.parties) {
          if (pid !== 'garamov_domain') alliedWatchPols.add(pid);
        }
      }
    }
    for (const s of CANON_SETTLEMENTS) {
      const st = lrWatchSeats[s.id];
      const ctrl = st?.occupation?.occupierPolityId || st?.controllerPolityId || st?.ownerPolityId || s.polityId;
      const isFort = s.tier === 'fort' || s.tier === 'fortress' || (s.fortLevel || 0) >= 4;
      if (ctrl === 'garamov_domain') {
        activeWatchPts.push({ x: s.x, y: s.y, r: (s.tier === 'capital' || isFort) ? 880 : 620 });
      } else if (alliedWatchPols.has(ctrl) && (s.tier === 'capital' || isFort)) {
        activeWatchPts.push({ x: s.x, y: s.y, r: 580 });
      }
    }
    for (const r of (this.sim.state.roguery?.spyNetworks || [])) {
      if ((r.strength || 0) >= 40) {
        const sn = this.sim.graph.getNode(r.targetId);
        if (sn) activeWatchPts.push({ x: sn.x, y: sn.y, r: 640 });
      }
    }
    const isPartySeenNow = (party) => {
      if (omniscientDebug) return true;
      if (party.polityId === 'garamov_domain' || party.polityId === 'black_banner') return true;
      if (party.archetype === 'courier' && party.targetNodeId === 'blackthorne_keep') return true;
      if (Math.hypot((party.x || 0) - pp.x, (party.y || 0) - pp.y) <= scoutRadius) return true;
      return activeWatchPts.some(w => Math.hypot((party.x || 0) - w.x, (party.y || 0) - w.y) <= w.r);
    };
    const lastKnownSightings = this.sim.state.intelligence?.lastKnownSightings || {};

    for (const party of this.sim.state.parties) {
      const seenLive = isPartySeenNow(party);
      const sighting = !seenLive ? lastKnownSightings[party.id] : null;
      if (!seenLive && !sighting) continue;
      const ageDays = sighting ? Math.max(0, currentDay - (sighting.spottedDay || currentDay)) : 0;
      if (!seenLive && ageDays > 14) continue;

      const srcX = seenLive ? party.x : sighting.x;
      const srcY = seenLive ? party.y : sighting.y;
      if (srcX < minWX - 200 || srcX > maxWX + 200 || srcY < minWY - 200 || srcY > maxWY + 200) continue;

      let drawX = srcX;
      let drawY = srcY;
      if (this.hasNearbySettlement(srcX, srcY, 140)) {
        drawX += 18 / this.scale;
        drawY -= 14 / this.scale;
      }

      const pr = (party.archetype === 'army' ? 10 : 7) / this.scale;
      const pSprite = !this.useNatoCounters
        ? (party.archetype === 'courier' ? courierSprite : armySprite)
        : null;
      const psz = (party.archetype === 'army' ? 26 : 18) / this.scale;

      ctx.save();
      if (!seenLive) {
        ctx.globalAlpha = Math.max(0.28, 0.72 - ageDays * 0.03);
      }

      if (pSprite) {
        // Subtle marching hoof/dust trail behind active live parties
        if (seenLive && party.route && party.route.length > 1) {
          ctx.fillStyle = 'rgba(218, 198, 152, 0.28)';
          for (let ti = 1; ti <= 3; ti++) {
            const ox = Math.sin(this.animTime * 2 + ti) * (3 / this.scale);
            ctx.beginPath();
            ctx.arc(drawX - ti * (7 / this.scale) + ox, drawY + psz * 0.14, (3.6 - ti * 0.8) / this.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = seenLive ? (party.color || '#d4b36e') : '#8b95a8';
        ctx.beginPath();
        ctx.ellipse(drawX, drawY + psz * 0.10, psz * 0.34, psz * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(pSprite, drawX - psz * 0.5, drawY - psz * 0.72, psz, psz);
        if (party.archetype === 'army' && !this.useNatoCounters && party.polityId) {
          this.drawWorldBannerFlag(
            ctx,
            party.polityId,
            drawX + psz * 0.30,
            drawY - psz * 0.82,
            11 / this.scale,
            15 / this.scale,
            { color: party.color, border: '#d4b36e' },
            drawX * 0.02
          );
        }
      } else {
        ctx.fillStyle = seenLive ? (party.color || '#d4b36e') : '#8b95a8';
        ctx.strokeStyle = '#0d1016';
        ctx.lineWidth = 2 / this.scale;
        ctx.beginPath();
        if (this.useNatoCounters) {
          ctx.rect(drawX - pr * 1.2, drawY - pr * 0.85, pr * 2.4, pr * 1.7);
        } else {
          ctx.arc(drawX, drawY, pr, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      if ((tier >= 2 || party.archetype === 'courier' || party.archetype === 'army') && !(isNarrow && tier === 1)) {
        const tagW = (seenLive ? 88 : 104) / this.scale;
        const tagH = 18 / this.scale;
        const tagX = drawX - tagW * 0.5;
        let tagY = drawY - psz * 0.88 - tagH;
        const hasCollision = (y) => boxesOverlap(tagX, y, tagX + tagW, y + tagH, 0);
        for (let step = 0; step < 3 && hasCollision(tagY); step++) {
          tagY -= tagH + (4 / this.scale);
        }
        if (!hasCollision(tagY)) {
          const fs = Math.round(9.5 / this.scale);
          ctx.save();
          ctx.font = `600 ${fs}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = seenLive ? 'rgba(13, 16, 22, 0.90)' : 'rgba(18, 22, 32, 0.78)';
          ctx.strokeStyle = !seenLive
            ? 'rgba(148, 163, 184, 0.45)'
            : (party.archetype === 'courier' ? 'rgba(248, 220, 148, 0.55)' : 'rgba(212, 179, 110, 0.35)');
          ctx.lineWidth = 1 / this.scale;
          ctx.fillRect(tagX, tagY, tagW, tagH);
          ctx.strokeRect(tagX, tagY, tagW, tagH);
          ctx.fillStyle = !seenLive ? '#cbd5e1' : (party.archetype === 'courier' ? '#f8dc94' : '#e6dfd0');
          const roleGlyph = party.archetype === 'patrol'
            ? '🛡 '
            : (party.archetype === 'rebel_band' || party.archetype === 'raider' ? '⚑ ' : '⚔ ');
          const tag = !seenLive
            ? `? ${ageDays}d · ~${sighting.strengthEstimate || party.strength}`
            : (party.archetype === 'courier' ? '✉ COURIER' : `${roleGlyph}${party.strength.toLocaleString()}`);
          ctx.fillText(tag, drawX, tagY + tagH * 0.52);
          ctx.restore();
          registerLabelBox({
            kind: 'party',
            id: party.id,
            x1: tagX,
            y1: tagY,
            x2: tagX + tagW,
            y2: tagY + tagH
          });
        }
      }
    }

    // 11B. Interactive A* March Route Hover Preview (Animated Brass/Crimson Dashed Spline)
    if (this.hoveredRoutePreview && Array.isArray(this.hoveredRoutePreview.path) && this.hoveredRoutePreview.path.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const hasDanger = Boolean(this.hoveredRoutePreview.legalWarning || this.hoveredRoutePreview.bridgeWarning);
      ctx.beginPath();
      for (let ri = 0; ri < this.hoveredRoutePreview.path.length - 1; ri++) {
        const ra = this.sim.graph.getNode(this.hoveredRoutePreview.path[ri]);
        const rb = this.sim.graph.getNode(this.hoveredRoutePreview.path[ri + 1]);
        if (!ra || !rb) continue;
        const re = this.sim.graph.getEdge(ra.id, rb.id);
        if (re) {
          traceEdgePath(ctx, ra, rb, re);
        } else {
          if (ri === 0) ctx.moveTo(ra.x, ra.y);
          ctx.lineTo(rb.x, rb.y);
        }
      }
      ctx.strokeStyle = 'rgba(10, 13, 19, 0.72)';
      ctx.lineWidth = Math.max(5.5, 4.4 / this.scale);
      ctx.stroke();
      ctx.strokeStyle = hasDanger ? '#e07a68' : '#f2d382';
      ctx.lineWidth = Math.max(2.6, 2.2 / this.scale);
      ctx.setLineDash([16 / this.scale, 10 / this.scale]);
      ctx.lineDashOffset = -this.animTime * 42;
      ctx.stroke();
      ctx.setLineDash([]);
      const destId = this.hoveredRoutePreview.path[this.hoveredRoutePreview.path.length - 1];
      const destNode = this.sim.graph.getNode(destId);
      if (destNode) {
        const km = Math.round(this.hoveredRoutePreview.totalKm || 0);
        const eta = this.hoveredRoutePreview.estimatedDays ?? '?';
        const grainT = this.hoveredRoutePreview.grainCostT ?? 0;
        const rulerLabel = `${km} km · ~${eta}d · -${grainT}t${this.hoveredRoutePreview.legalWarning ? ' · PERMIT SEALED' : ''}`;
        const fSz = Math.round(10.5 / this.scale);
        ctx.font = `600 ${fSz}px system-ui, sans-serif`;
        const lw = ctx.measureText(rulerLabel).width + 16 / this.scale;
        const lh = fSz + 10 / this.scale;
        const rx = destNode.x - lw * 0.5;
        const ry = destNode.y - 40 / this.scale - lh;
        ctx.fillStyle = 'rgba(11, 14, 21, 0.92)';
        ctx.strokeStyle = hasDanger ? '#e27b7e' : '#f2d382';
        ctx.lineWidth = 1.2 / this.scale;
        ctx.beginPath();
        ctx.roundRect(rx, ry, lw, lh, 4 / this.scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hasDanger ? '#f4a8aa' : '#f7e1a0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rulerLabel, destNode.x, ry + lh * 0.5);
      }
      ctx.restore();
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

      // Fluttering independent Black Banner war standard beside Eldar's company
      this.drawWorldBannerFlag(
        ctx,
        'black_banner',
        pp.x + pr * 0.75,
        pp.y - pr * 2.15,
        15 / this.scale,
        20 / this.scale,
        { color: '#14171d', border: '#e5c16c' },
        0.7
      );
    }

    // 12b. Opt-in Living World II Character Presence Layer (grouped per settlement, zero clutter)
    if (this.overlayToggles.characterPresence && this.sim?.state?.livingRealm?.characterLives) {
      const lives = Object.values(this.sim.state.livingRealm.characterLives);
      const grouped = new Map();
      for (let i = 0; i < lives.length; i++) {
        const life = lives[i];
        if (!life || life.tier === 'historical_record' || life.tier === 'player_sovereign') continue;
        if (life.tier !== 'strategic_actor' && life.travelStatus !== 'traveling') continue;
        const node = this.sim.graph?.getNode?.(life.locationId);
        if (!node) continue;
        if (node.x < minWX - 220 || node.x > maxWX + 220 || node.y < minWY - 220 || node.y > maxWY + 220) continue;
        let bucket = grouped.get(life.locationId);
        if (!bucket) {
          bucket = { node, count: 0, traveling: 0, lead: life };
          grouped.set(life.locationId, bucket);
        }
        bucket.count++;
        if (life.travelStatus === 'traveling') {
          bucket.traveling++;
          bucket.lead = life;
        }
      }
      ctx.save();
      const invS = 1 / Math.max(0.16, this.scale);
      const pillR = 9.5 * invS;
      for (const b of grouped.values()) {
        const bx = b.node.x + 16 * invS;
        const by = b.node.y - 18 * invS;
        if (b.lead?.travelStatus === 'traveling' && b.lead.intendedDestinationId) {
          const destNode = this.sim.graph?.getNode?.(b.lead.intendedDestinationId);
          if (destNode) {
            ctx.beginPath();
            ctx.setLineDash([5 * invS, 4 * invS]);
            ctx.moveTo(b.node.x, b.node.y);
            ctx.lineTo(destNode.x, destNode.y);
            ctx.strokeStyle = 'rgba(235, 200, 118, 0.72)';
            ctx.lineWidth = 1.6 * invS;
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.beginPath();
        ctx.arc(bx, by, pillR, 0, Math.PI * 2);
        ctx.fillStyle = b.traveling > 0 ? '#3b2812' : '#141923';
        ctx.fill();
        ctx.lineWidth = 1.4 * invS;
        ctx.strokeStyle = b.traveling > 0 ? '#f3cf78' : '#c8a85e';
        ctx.stroke();
        ctx.fillStyle = '#f8ebc6';
        ctx.font = `700 ${Math.max(8, 9.5 * invS)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.count), bx, by + 0.5 * invS);
      }
      ctx.restore();
    }

    // 13. Atmospheric FX: Drifting 2D Cloud Shadows, Blackfen Mist & Watch-Fire Brazier Halos
    const showWatchLighting = this.overlayToggles.watchLighting !== false;
    const hour = this.sim.state.clock.hour;
    const isDimWatch = hour < 8 || hour >= 17;
    if (showWatchLighting && isDimWatch) {
      const haloSprite = this.getBrazierHaloSprite();
      if (haloSprite) {
        const flicker = 0.88 + Math.sin(this.animTime * 5.2) * 0.12;
        const haloR = (42 / Math.max(0.18, this.scale)) * flicker;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (hour < 6 || hour >= 20) ? 0.52 : 0.28;
        for (let i = 0; i < CANON_SETTLEMENTS.length; i++) {
          const st = CANON_SETTLEMENTS[i];
          if (st.tier !== 'capital' && st.id !== 'blackthorne_keep' && st.id !== 'frostgate') continue;
          if (st.x < minWX - haloR || st.x > maxWX + haloR || st.y < minWY - haloR || st.y > maxWY + haloR) continue;
          ctx.drawImage(haloSprite, st.x - haloR, st.y - haloR, haloR * 2, haloR * 2);
        }
        ctx.restore();
      }
    }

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

      // Subtle animated wave glints across Skeld Archipelago & Ordel Estuary
      if (!isParchment && maxWX > 1200) {
        const seaWaveAlpha = 0.14 + 0.08 * Math.sin(this.animTime * 2.1);
        ctx.strokeStyle = `rgba(176, 224, 240, ${seaWaveAlpha.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.8, 1.5 / this.scale);
        const crests = [[2180, 3260], [2680, 4120], [1920, 4950], [9980, 6220], [10540, 6080]];
        for (let ci = 0; ci < crests.length; ci++) {
          const [wx, wy] = crests[ci];
          if (wx < minWX - 200 || wx > maxWX + 200 || wy < minWY - 200 || wy > maxWY + 200) continue;
          const phase = Math.sin(this.animTime * 1.4 + ci * 1.7) * 18;
          ctx.beginPath();
          ctx.arc(wx + phase, wy, 52 / Math.max(0.25, Math.sqrt(this.scale)), 0.15, 1.35);
          ctx.stroke();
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

    // 14A. Living Northern Frontier Props (4 Blender highland assets) & Ambient Ravens/Eagle at L2–L4
    if (this.scale >= 0.34 && maxWX > 4950 && minWX < 7650 && maxWY > 1250 && minWY < 3250) {
      this._drawNorthernFrontierLife(ctx, minWX, minWY, maxWX, maxWY);
    }

    // 14B. Dedicated Lightweight Fog-of-War Mask Compositor (lens === 'fog_of_war')
    if (this.lens === 'fog_of_war') {
      const fogMask = this.terrainBaker.getFogMaskSurface(this.sim);
      if (fogMask) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.drawImage(fogMask, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        ctx.restore();
      }
    }

    // 14B2. Active Post-Battle Tactical Replay Overlay on Campaign Map
    if (this.battleReplayOverlay?.active && this.battleReplayOverlay?.replay) {
      renderBattleReplayOnCampaignMap(ctx, this, this.battleReplayOverlay);
    }

    ctx.restore(); // Exit World Coordinate Space

    // 14C. Pre-Allocated 140-Particle Seasonal Weather Pool + 4-Season Atmospheric Wash (Zero Per-Frame Allocations)
    const seasonName = String(this.sim.state.weather?.season || 'Late Autumn');
    const isDeepWinter = seasonName === 'Deep Winter';
    const isLateWinter = seasonName === 'Late Winter';
    if (isDeepWinter || isLateWinter) {
      ctx.save();
      const snowGrad = ctx.createLinearGradient(0, 0, 0, viewH * 0.52);
      snowGrad.addColorStop(0, isDeepWinter ? 'rgba(218, 234, 248, 0.16)' : 'rgba(202, 218, 232, 0.09)');
      snowGrad.addColorStop(1, 'rgba(218, 234, 248, 0)');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, 0, viewW, viewH * 0.52);
      ctx.restore();
    }
    if (tier >= 2 && this._weatherPool) {
      const pool = this._weatherPool;
      const isWinterWeather = Boolean(this.sim.state.weather?.isWinter || this.sim.state.weather?.season === 'Winter');
      const count = tier >= 3 ? this._weatherPoolCount : 72;
      ctx.save();
      if (isWinterWeather) {
        ctx.fillStyle = 'rgba(238, 246, 255, 0.42)';
        for (let i = 0; i < count; i++) {
          const off = i * 4;
          const px = ((pool[off] + this.animTime * pool[off + 2]) % 1) * viewW;
          const py = ((pool[off + 1] + this.animTime * pool[off + 3]) % 1) * viewH;
          const r = (i % 3 === 0) ? 2.1 : 1.3;
          ctx.fillRect(px, py, r, r);
        }
      } else {
        ctx.strokeStyle = 'rgba(182, 206, 224, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const off = i * 4;
          const px = ((pool[off] + this.animTime * pool[off + 2] * 1.4) % 1) * viewW;
          const py = ((pool[off + 1] + this.animTime * pool[off + 3] * 2.1) % 1) * viewH;
          ctx.moveTo(px, py);
          ctx.lineTo(px + 3.5, py + 9.5);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 15. Toggleable 24-Hour Living Watch Lighting (Dawn / High / Dusk / Night)
    if (showWatchLighting) {
      if (hour < 5 || hour >= 20) {
        const grad = ctx.createLinearGradient(0, 0, viewW, 0);
        grad.addColorStop(0, 'rgba(8, 12, 28, 0.28)');
        grad.addColorStop(0.5, 'rgba(12, 18, 36, 0.19)');
        grad.addColorStop(1, 'rgba(8, 12, 28, 0.29)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (hour >= 5 && hour < 9) {
        ctx.fillStyle = 'rgba(198, 134, 88, 0.075)';
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (hour >= 17 && hour < 20) {
        ctx.fillStyle = 'rgba(146, 68, 42, 0.11)';
        ctx.fillRect(0, 0, viewW, viewH);
      }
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

    // 16B. Grounded Cartographic Folio Vignette (Balanced / Ultra on Parchment Atlas or High-DPI)
    const activeGfx = this.getEffectiveGraphicsProfile();
    if (activeGfx.enableAtlasVignette && (this.lens === 'parchment_atlas' || activeGfx.id === 'ultra')) {
      const vig = ctx.createRadialGradient(
        viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.34,
        viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, this.lens === 'parchment_atlas' ? 'rgba(34, 24, 14, 0.24)' : 'rgba(6, 9, 14, 0.18)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.restore();
    const tEnd = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.lastFrameRenderMs = Math.round((tEnd - tStart) * 100) / 100;
    this.recordRenderTimingAndGovern(this.lastFrameRenderMs);
  }

  setGraphicsProfile(profile = 'balanced') {
    const clean = String(profile || 'balanced').toLowerCase();
    if (clean === 'auto') {
      this.graphicsProfileMode = 'auto';
      if (!GRAPHICS_PROFILES[this.effectiveGraphicsProfileId]) {
        this.effectiveGraphicsProfileId = 'balanced';
      }
      return this.effectiveGraphicsProfileId;
    }
    const resolved = GRAPHICS_PROFILES[clean] ? clean : 'balanced';
    this.graphicsProfileMode = resolved;
    this.effectiveGraphicsProfileId = resolved;
    return resolved;
  }

  getEffectiveGraphicsProfile() {
    return GRAPHICS_PROFILES[this.effectiveGraphicsProfileId] || GRAPHICS_PROFILES.balanced;
  }

  recordRenderTimingAndGovern(drawMs) {
    const ms = Number(drawMs);
    if (!Number.isFinite(ms) || ms < 0) return this.effectiveGraphicsProfileId;
    this._frameWindow[this._frameWindowIdx] = ms;
    this._frameWindowIdx = (this._frameWindowIdx + 1) % this._frameWindow.length;
    if (this._frameWindowIdx === 0) this._frameWindowFilled = true;
    if (this.graphicsProfileMode !== 'auto' || !this._frameWindowFilled) {
      return this.effectiveGraphicsProfileId;
    }
    const sorted = Array.from(this._frameWindow).sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
    if (p95 > 12.0) {
      if (this.effectiveGraphicsProfileId === 'ultra') this.effectiveGraphicsProfileId = 'balanced';
      else if (this.effectiveGraphicsProfileId === 'balanced') this.effectiveGraphicsProfileId = 'low';
      this._frameWindowFilled = false;
      this._frameWindowIdx = 0;
    } else if (p95 < 4.0 && this.effectiveGraphicsProfileId === 'low') {
      this.effectiveGraphicsProfileId = 'balanced';
      this._frameWindowFilled = false;
      this._frameWindowIdx = 0;
    }
    return this.effectiveGraphicsProfileId;
  }

  /**
   * Draw a crisp world-space painted heraldic banner standard on a gilded pike with subtle cloth sway.
   */
  drawWorldBannerFlag(ctx, entityId, x, y, w, h, pol, phase = 0) {
    const img = this.getBannerImage(entityId);
    const sway = Math.sin(this.animTime * 2.8 + phase) * 0.045;
    ctx.save();
    ctx.translate(x, y + h);
    ctx.rotate(sway);

    // Contact shadow + gilded vertical pike & finial
    ctx.strokeStyle = 'rgba(8, 10, 14, 0.72)';
    ctx.lineWidth = 2.4 / this.scale;
    ctx.beginPath();
    ctx.moveTo(0, 2 / this.scale);
    ctx.lineTo(0, -h * 1.15);
    ctx.stroke();

    ctx.strokeStyle = '#ebd38e';
    ctx.lineWidth = 1.25 / this.scale;
    ctx.beginPath();
    ctx.moveTo(0, 2 / this.scale);
    ctx.lineTo(0, -h * 1.15);
    ctx.stroke();

    if (img) {
      ctx.drawImage(img, 1 / this.scale, -h * 1.05, w, h);
    } else {
      ctx.fillStyle = pol?.color || '#181a22';
      ctx.strokeStyle = pol?.border || '#d4b36e';
      ctx.lineWidth = 1.2 / this.scale;
      ctx.beginPath();
      ctx.moveTo(0, -h * 1.02);
      ctx.lineTo(w, -h * 1.02);
      ctx.lineTo(w, -h * 0.30);
      ctx.lineTo(w * 0.5, -h * 0.06);
      ctx.lineTo(0, -h * 0.30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Level-3/L4 Organic Grounded Diorama Footprint (Zero clunky geometric polygon rings):
   * cobbled soil apron blending naturally into terrain, scattered medieval suburb gables,
   * and discrete golden NPC presence medallions.
   */
  drawSettlementDistrictPlate(ctx, s, pol) {
    const rOuter = s.tier === 'capital' ? 46 : (s.tier === 'city' || s.id === 'frostgate' ? 32 : 21);
    ctx.save();
    ctx.translate(s.x, s.y);

    // Soft agrarian/cobbled ground apron fading seamlessly into the Blender relief
    const grad = ctx.createRadialGradient(0, 0, rOuter * 0.25, 0, 0, rOuter * 1.45);
    grad.addColorStop(0, 'rgba(132, 114, 82, 0.36)');
    grad.addColorStop(0.55, 'rgba(78, 68, 50, 0.20)');
    grad.addColorStop(1, 'rgba(24, 20, 16, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rOuter * 1.45, rOuter * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle organic suburban cottage gables tucked around capitals & major cities
    if (s.tier === 'capital' || s.tier === 'city') {
      const count = s.tier === 'capital' ? 10 : 5;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.35;
        const rr = rOuter * (1.02 + (i % 2) * 0.16);
        const hx = Math.cos(a) * rr;
        const hy = Math.sin(a) * rr * 0.76;
        // Skip cottage sprawl over coastal water on seaports!
        if (s.waterAngleDeg != null) {
          const wa = (s.waterAngleDeg * Math.PI) / 180;
          if (Math.cos(a - wa) > 0.35) continue;
        }
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(a + Math.PI * 0.5);
        ctx.fillStyle = 'rgba(10, 12, 16, 0.55)';
        ctx.fillRect(-4.2, -3.0, 9.2, 7.0);
        ctx.fillStyle = i % 3 === 0 ? '#784034' : '#4a5460';
        ctx.fillRect(-3.8, -2.6, 7.6, 5.4);
        ctx.restore();
      }
    }

    // Gentle hearth-smoke wisp drift for living cities & keeps at L3-L4
    if ((s.tier === 'capital' || s.tier === 'city') && !s.sealed) {
      for (let wi = 0; wi < 2; wi++) {
        const wp = ((this.animTime * 0.35) + wi * 0.5 + (s.x % 7) * 0.1) % 1;
        const sx = 6 + wp * 14 + Math.sin(wp * 5 + wi) * 3;
        const sy = -22 - wp * 28;
        ctx.fillStyle = `rgba(218, 224, 232, ${(0.22 * (1 - wp)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (2.2 + wp * 4.5) / Math.max(0.45, Math.sqrt(this.scale)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // NPC Presence Pips gently tucked below citadel base
    const npcs = Array.isArray(s.presentCharacters) ? s.presentCharacters : [];
    if (npcs.length > 0) {
      const pipR = Math.max(3.0, 3.2 / this.scale);
      const maxPips = Math.min(5, npcs.length);
      for (let i = 0; i < maxPips; i++) {
        const px = -((maxPips - 1) * pipR * 1.35) + i * pipR * 2.7;
        const py = rOuter * 0.42;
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
   * Compute dynamic polity label visual poles cached by territorialRevision.
   * Untouched polities retain their exact hand-calibrated Day-1 aesthetic poles;
   * polities that gain/lose settlements recenter on their owned holdings (or hide at 0).
   */
  ensureLiveRealmCache() {
    const realm = this.sim?.state?.livingRealm || this.sim?.state || null;
    if (this._cachedLiveRealm === realm) return;
    this._cachedLiveRealm = realm;
    this._dynamicPoles = null;
    this._dynamicPolesRev = -1;
    this._minimapBaseCanvas = null;
    this._minimapBaseKey = '';
  }

  getDynamicPolityLabelPoles() {
    this.ensureLiveRealmCache();
    const rev = this.sim?.state?.livingRealm?.territorialRevision ?? 1;
    if (this._dynamicPoles && this._dynamicPolesRev === rev) {
      return this._dynamicPoles;
    }
    const basePoles = getCalibratedPolityVisualPoles();
    const out = { ...basePoles };
    const states = this.sim?.state?.livingRealm?.settlementStates;
    if (!states) {
      this._dynamicPoles = out;
      this._dynamicPolesRev = rev;
      return out;
    }

    const baseCounts = new Map();
    const liveOwned = new Map();
    for (const s of CANON_SETTLEMENTS) {
      baseCounts.set(s.polityId, (baseCounts.get(s.polityId) || 0) + 1);
      const ownerId = states[s.id]?.ownerPolityId || s.polityId;
      if (!liveOwned.has(ownerId)) liveOwned.set(ownerId, []);
      liveOwned.get(ownerId).push(s);
    }

    for (const p of POLITIES) {
      const list = liveOwned.get(p.id) || [];
      const baseCnt = baseCounts.get(p.id) || 0;
      if (list.length === 0) {
        out[p.id] = null;
        continue;
      }
      const unchanged = list.length === baseCnt && list.every(s => s.polityId === p.id);
      if (unchanged) continue;

      let wxSum = 0;
      let wySum = 0;
      let wTot = 0;
      for (const s of list) {
        const w = s.tier === 'capital' ? 3 : s.tier === 'fortress' ? 2 : 1;
        wxSum += s.x * w;
        wySum += s.y * w;
        wTot += w;
      }
      let cx = wxSum / Math.max(1, wTot);
      let cy = wySum / Math.max(1, wTot);
      if (!isLandCoordinate(cx, cy)) {
        let best = list[0];
        let bestD = Infinity;
        for (const s of list) {
          const d = Math.hypot(s.x - cx, s.y - cy);
          if (d < bestD) { bestD = d; best = s; }
        }
        cx = best.x;
        cy = best.y;
      }
      out[p.id] = { x: Math.round(cx), y: Math.round(cy) };
    }

    this._dynamicPoles = out;
    this._dynamicPolesRev = rev;
    return out;
  }

  _getMinimapBaseSurface(w, h) {
    this.ensureLiveRealmCache();
    const pass = this.lens === 'parchment_atlas' ? 'relief-shade' : 'relief-color';
    const hasRelief = this.terrainBaker.hasReliefPlates(pass);
    const terrRev = this.sim?.state?.livingRealm?.territorialRevision ?? 1;
    const dipFocus = this.lens === 'diplomacy' ? (this.selectedDiplomacyPolityId || 'garamov_domain') : '';
    const warsKey = (this.lens === 'wars_occupation' || this.lens === 'diplomacy')
      ? (this.sim?.state?.livingRealm?.activeWars || []).map(x => x.id).join(',')
      : '';
    const key = `${w}:${h}:${pass}:${hasRelief ? 1 : 0}:${this.lens}:tr${terrRev}:${dipFocus}:${warsKey}`;
    if (this._minimapBaseCanvas && this._minimapBaseKey === key) {
      return this._minimapBaseCanvas;
    }
    const base = typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(w, h)
      : (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : null);
    if (!base) return null;
    const bctx = base.getContext('2d');
    if (!bctx) return null;

    bctx.fillStyle = '#0b1622';
    bctx.fillRect(0, 0, w, h);

    if (hasRelief) {
      const comp = this.terrainBaker.getCompositeReliefSurface?.(pass);
      if (comp) {
        bctx.imageSmoothingEnabled = true;
        bctx.drawImage(comp, 0, 0, w, h);
      } else {
        const tileW = w / 4;
        const tileH = h / 2;
        const grid = this.terrainBaker.reliefPlates[pass];
        bctx.imageSmoothingEnabled = true;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 4; c++) {
            bctx.drawImage(grid[r][c], c * tileW, r * tileH, tileW + 0.5, tileH + 0.5);
          }
        }
      }
      const polOverlay = this.terrainBaker.getPoliticalOverlaySurface(this.lens, this.sim, this.selectedDiplomacyPolityId);
      if (polOverlay) {
        bctx.save();
        bctx.globalAlpha = this.lens === 'terrain' ? 0.24 : 0.62;
        bctx.imageSmoothingEnabled = true;
        bctx.drawImage(polOverlay, 0, 0, w, h);
        bctx.restore();
      }
    } else {
      const overview = this.terrainBaker.getOverviewSurface(this.lens, this.sim);
      if (overview) {
        bctx.drawImage(overview, 0, 0, w, h);
      }
    }

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;

    const genLocs = this.world?.generatedLocations;
    if (genLocs && genLocs.length) {
      bctx.fillStyle = 'rgba(202, 188, 158, 0.30)';
      for (let i = 0; i < genLocs.length; i++) {
        const g = genLocs[i];
        bctx.fillRect(g.x * sx - 0.45, g.y * sy - 0.45, 0.9, 0.9);
      }
    }

    for (const s of CANON_SETTLEMENTS) {
      const terr = this.sim?.state ? selectTerritorialStatus(this.sim.state, s.id, this.sim.graph) : null;
      const isPlayerOwned = terr ? terr.legalOwnerId === 'garamov_domain' : s.isDomainInterior;
      const isOccupied = Boolean(terr?.isOccupied);
      const underSiege = Boolean(terr?.underSiege);
      bctx.fillStyle = underSiege
        ? '#ff5252'
        : isOccupied
          ? '#e8a84a'
          : isPlayerOwned
            ? '#f4d58d'
            : (s.tier === 'capital' ? '#efe7d6' : 'rgba(224,214,194,0.68)');
      const r = underSiege ? 2.5 : (s.tier === 'capital' ? 2.2 : 1.35);
      bctx.beginPath();
      bctx.arc(s.x * sx, s.y * sy, r, 0, Math.PI * 2);
      bctx.fill();
      if (isOccupied) {
        bctx.strokeStyle = '#c83434';
        bctx.lineWidth = 0.8;
        bctx.stroke();
      }
    }

    // Subsurface locator is drawn on the minimap but is not counted as a surface settlement.
    bctx.fillStyle = '#8d7195';
    bctx.strokeStyle = '#e2c99a';
    bctx.lineWidth = 0.9;
    bctx.beginPath();
    bctx.arc(DEEP_REACH_MAP_LOCATION.x * sx, DEEP_REACH_MAP_LOCATION.y * sy, 2.4, 0, Math.PI * 2);
    bctx.fill();
    bctx.stroke();

    this._minimapBaseCanvas = base;
    this._minimapBaseKey = key;
    return base;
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

    const base = this._getMinimapBaseSurface(w, h);
    if (base) {
      mctx.drawImage(base, 0, 0);
    } else {
      mctx.fillStyle = '#0b1622';
      mctx.fillRect(0, 0, w, h);
    }

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;

    // Active sieges (crimson alert beacon)
    const activeSieges = this.sim?.state?.logistics?.activeSieges || {};
    for (const sgId of Object.keys(activeSieges)) {
      const targetLoc = this.strategicById.get(sgId) || this.sim?.graph?.getNode?.(sgId);
      if (!targetLoc) continue;
      mctx.fillStyle = '#e05858';
      mctx.strokeStyle = '#ffd0d0';
      mctx.lineWidth = 0.8;
      mctx.beginPath();
      mctx.arc(targetLoc.x * sx, targetLoc.y * sy, 2.8, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();
    }

    // Autonomous mobile parties & couriers (compact tactical pips)
    for (const p of (this.sim?.state?.parties || [])) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      mctx.fillStyle = p.archetype === 'courier' ? '#7acde0' : '#d69c5c';
      mctx.fillRect(p.x * sx - 1.1, p.y * sy - 1.1, 2.2, 2.2);
    }

    // Highlight currently selected location (canonical OR generated)
    if (this.selectedSettlementId) {
      const selLoc = this.strategicById.get(this.selectedSettlementId) || this.sim?.graph?.getNode?.(this.selectedSettlementId);
      if (selLoc) {
        mctx.strokeStyle = '#f7e1a0';
        mctx.lineWidth = 1.4;
        mctx.beginPath();
        mctx.arc(selLoc.x * sx, selLoc.y * sy, 4.2, 0, Math.PI * 2);
        mctx.stroke();
      }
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

    if (this.selectedDeepReach) {
      mctx.strokeStyle = '#f5dfaa';
      mctx.lineWidth = 1.2;
      mctx.beginPath();
      mctx.arc(DEEP_REACH_MAP_LOCATION.x * sx, DEEP_REACH_MAP_LOCATION.y * sy, 4.1, 0, Math.PI * 2);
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

  /**
   * Stage 4 & 5 Pure-2D Living Northern Frontier Overlay (L2–L4, Garamov Domain & Night's Crown).
   * Draws wind-swaying Blender highland frontier props (pine, pillars, cairns, heather braziers)
   * and gliding northern ravens + mountain eagle with strict viewport culling (< 0.15 ms cost).
   */
  _drawNorthernFrontierLife(ctx, minWX, minWY, maxWX, maxWY) {
    const props = this.terrainBaker?.frontierPropSprites;
    const t = this.animTime || 0;
    const beaconsLit = this.sim?.state?.livingRealm?.watchBeaconsLit !== false;

    if (props) {
      const frontierSpots = [
        { k: 'frontier-pine',    x: 5985, y: 2040, s: 44, sway: 0.045 },
        { k: 'frontier-pine',    x: 6120, y: 1965, s: 40, sway: 0.05 },
        { k: 'frontier-pillar',  x: 6265, y: 2110, s: 34, sway: 0 },
        { k: 'frontier-cairn',   x: 6040, y: 2215, s: 32, sway: 0 },
        { k: 'frontier-brazier', x: 6185, y: 2085, s: 34, sway: 0.015 },
        { k: 'frontier-pillar',  x: 6510, y: 2260, s: 34, sway: 0 },
        { k: 'frontier-brazier', x: 6435, y: 2330, s: 34, sway: 0.015 },
        { k: 'frontier-cairn',   x: 6620, y: 2180, s: 32, sway: 0 },
        { k: 'frontier-pine',    x: 6720, y: 2090, s: 42, sway: 0.045 },
        { k: 'widows-notch-ruin', x: 6815, y: 2375, s: 64, sway: 0 }
      ];
      for (let i = 0; i < frontierSpots.length; i++) {
        const sp = frontierSpots[i];
        if (sp.x < minWX - 80 || sp.x > maxWX + 80 || sp.y < minWY - 80 || sp.y > maxWY + 80) continue;
        const img = props[sp.k];
        if (!img || !img.complete || !img.naturalWidth) continue;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        if (sp.sway) ctx.rotate(Math.sin(t * 1.45 + i * 1.3) * sp.sway);
        ctx.globalAlpha = 0.88;
        ctx.drawImage(img, -sp.s * 0.5, -sp.s * 0.82, sp.s, sp.s);
        if (sp.k === 'frontier-brazier' && beaconsLit) {
          const glowR = sp.s * 0.85;
          const g = ctx.createRadialGradient(0, -sp.s * 0.45, 2, 0, -sp.s * 0.45, glowR);
          g.addColorStop(0, 'rgba(236, 152, 62, 0.34)');
          g.addColorStop(1, 'rgba(236, 152, 62, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(-glowR, -sp.s * 0.45 - glowR, glowR * 2, glowR * 2);
        }
        ctx.restore();
      }
    }

    // Gliding northern ravens & lone ridge eagle circling Night's Crown Ridge
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 30, 42, 0.72)';
    ctx.lineWidth = Math.max(1.2, 1.5 / this.scale);
    for (let b = 0; b < 5; b++) {
      const ang = t * (0.24 + b * 0.03) + b * 1.25;
      const rx = 6260 + Math.cos(ang) * (240 + b * 55);
      const ry = 2050 + Math.sin(ang * 0.85) * (135 + b * 28);
      if (rx < minWX - 40 || rx > maxWX + 40 || ry < minWY - 40 || ry > maxWY + 40) continue;
      const span = b === 0 ? 15 / Math.sqrt(this.scale) : 9 / Math.sqrt(this.scale);
      const flap = Math.sin(t * (b === 0 ? 2.4 : 5.2) + b) * (span * 0.32);
      ctx.beginPath();
      ctx.moveTo(rx - span, ry + flap);
      ctx.quadraticCurveTo(rx - span * 0.35, ry - span * 0.25, rx, ry);
      ctx.quadraticCurveTo(rx + span * 0.35, ry - span * 0.25, rx + span, ry + flap);
      ctx.stroke();
    }
    ctx.restore();
  }
}
