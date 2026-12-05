/**
 * Module 3 & 4: Hybrid Canon + Procedural 24,000-Location World Scale Generator
 * 16,384 × 8,192 world grid -> 512 spatial chunks (32 × 16 of 512 × 512 px)
 * 4-Tier administrative hierarchy:
 *   11 Polities -> 68 Regions/Duchies -> 420 Counties/Domains -> 24,000 Granular Locations
 * Stored in flat TypedArrays (< 5 MB RAM) for locked 60 FPS culling & O(1) RGB Color-ID lookup.
 */

import { POLITIES, CANON_SETTLEMENTS, DOMAIN_SURVEY_REGISTRY } from './canon-data.js';

export const WORLD_WIDTH = 16384;
export const WORLD_HEIGHT = 8192;
export const CHUNK_SIZE = 512;
export const CHUNKS_X = 32; // 32 * 512 = 16384
export const CHUNKS_Y = 16; // 16 * 512 = 8192
export const TOTAL_LOCATIONS = 24000;

export const LOCATION_CLASS = Object.freeze({
  HABITABLE: 0,    // 19,500
  CORRIDOR: 1,     // 1,800
  IMPASSABLE: 2,   // 1,200
  WATER: 3         // 1,500
});

export const TERRAIN_TYPES = Object.freeze([
  'Tundra',        // 0
  'Alpine Peak',   // 1
  'Highland Pass', // 2
  'Fertile Plain', // 3
  'Marsh Causeway',// 4
  'Ancient Forest',// 5
  'River Valley',  // 6
  'Open Steppe',   // 7
  'Coastal Sea',   // 8
  'Ruined Wastes'  // 9
]);

/** Deterministic seeded PRNG (mulberry32) */
export function createSeededRng(seed = 8420914) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Continental landmass mask (matches the canonical silhouette of the Seven Empires + Skeld Islands + Hollow Crown isle).
 * Returns true if (x, y) on 16384x8192 lies on continental/island land.
 */
export function isLandCoordinate(x, y) {
  // Normalize to 1600x900 atlas coordinates for consistent silhouette fidelity
  const nx = (x / WORLD_WIDTH) * 1600;
  const ny = (y / WORLD_HEIGHT) * 900;

  // Skeld main island & Island of Exiles (west)
  const dSkeld = Math.hypot((nx - 196) / 56, (ny - 340) / 62);
  if (dSkeld <= 1.0) return true;
  const dExiles = Math.hypot((nx - 146) / 28, (ny - 434) / 30);
  if (dExiles <= 1.0) return true;

  // Hollow Crown remote eastern island/peninsula
  const dHollow = Math.hypot((nx - 1462) / 62, (ny - 718) / 54);
  if (dHollow <= 1.0) return true;

  // Main continent organic deformed ellipse with coastal bays
  const cx = 805;
  const cy = 425;
  const dx = (nx - cx) / 570;
  const dy = (ny - cy) / 305;
  const angle = Math.atan2(dy, dx);
  const coastNoise =
    0.08 * Math.sin(angle * 3 + 0.7) +
    0.05 * Math.cos(angle * 5 - 1.1) +
    0.04 * Math.sin(angle * 8 + 2.3) +
    0.03 * Math.cos(angle * 11 + 0.4);
  const r = Math.hypot(dx, dy);
  return r <= (1.0 + coastNoise);
}

/**
 * Determine if a point sits within the surveyed Garamov Domain polygon (18,240 km² inside Garam).
 */
export function isInsideGaramovDomain(x, y) {
  const dx = (x - 5640) / 540;
  const dy = (y - 3150) / 480;
  const angle = Math.atan2(dy, dx);
  const ridge = 0.09 * Math.sin(angle * 4 + 0.6) + 0.05 * Math.cos(angle * 7 - 0.3);
  return Math.hypot(dx, dy) <= (1.0 + ridge);
}

/**
 * Generate the exact 565.0 km surveyed Garamov Domain boundary polygon & 31 watch stations
 * (11 permanent signal towers + 20 seasonal posts) for Tier 3 & 4 rendering.
 */
export function buildGaramovSurveyPerimeter() {
  const vertices = [];
  const count = 121; // 121 principal survey pillars (P-001 to P-121)
  for (let i = 0; i < count; i++) {
    const theta = -Math.PI * 0.75 + (i / count) * Math.PI * 2;
    const ridge = 0.09 * Math.sin(theta * 4 + 0.6) + 0.05 * Math.cos(theta * 7 - 0.3);
    const rx = 540 * (1.0 + ridge);
    const ry = 480 * (1.0 + ridge);
    vertices.push({
      pillarId: `P-${String(i + 1).padStart(3, '0')}`,
      x: Math.round(5640 + Math.cos(theta) * rx),
      y: Math.round(3150 + Math.sin(theta) * ry)
    });
  }

  const watchStations = [];
  const towers = DOMAIN_SURVEY_REGISTRY.watchStations.signalTowers;
  const posts = DOMAIN_SURVEY_REGISTRY.watchStations.seasonalPosts;
  const total = towers.length + posts.length; // 31
  for (let i = 0; i < total; i++) {
    const v = vertices[Math.floor((i / total) * vertices.length)];
    const isSignalTower = i < towers.length;
    const name = isSignalTower ? towers[i] : posts[i - towers.length];
    watchStations.push({
      id: `ws_${i + 1}`,
      name,
      kind: isSignalTower ? 'signal_tower' : 'seasonal_post',
      sightRadius: isSignalTower ? 220 : 120,
      x: v.x,
      y: v.y
    });
  }

  return { vertices, watchStations };
}

/**
 * Build the 24,000-location TypedArray world manifest deterministically.
 */
export function generateWorldScaleManifest(seed = 8420914) {
  const rng = createSeededRng(seed);

  // Flat TypedArrays for all 24,000 locations (< 1.5 MB raw)
  const locX = new Uint16Array(TOTAL_LOCATIONS);
  const locY = new Uint16Array(TOTAL_LOCATIONS);
  const locPolity = new Uint8Array(TOTAL_LOCATIONS);    // index into POLITIES
  const locRegion = new Uint8Array(TOTAL_LOCATIONS);    // 0..67 (68 Regions)
  const locCounty = new Uint16Array(TOTAL_LOCATIONS);   // 0..419 (420 Counties)
  const locClass = new Uint8Array(TOTAL_LOCATIONS);     // LOCATION_CLASS
  const locTerrain = new Uint8Array(TOTAL_LOCATIONS);   // TERRAIN_TYPES index
  const locPop = new Uint32Array(TOTAL_LOCATIONS);      // Resident count
  const locDev = new Uint8Array(TOTAL_LOCATIONS);       // Development 1..100
  const locSupply = new Uint8Array(TOTAL_LOCATIONS);    // Supply limit 10..255
  const locUnrest = new Uint8Array(TOTAL_LOCATIONS);    // Unrest 0..100
  const locWeather = new Uint8Array(TOTAL_LOCATIONS);   // 0 Clear, 1 Rain/Mud, 2 Heavy Snow, 3 Blizzard

  // Spatial chunk index: 512 buckets (32 × 16) holding location indices for O(visible chunks) culling
  const chunkBuckets = Array.from({ length: CHUNKS_X * CHUNKS_Y }, () => []);

  const polityCenters = POLITIES.map((p, idx) => ({
    idx,
    id: p.id,
    x: p.center.x,
    y: p.center.y,
    weight: p.id === 'garamov_domain' ? 0.25 : p.id === 'hollow_crown' ? 0.5 : 1.0
  }));

  function nearestPolityIdx(x, y) {
    if (isInsideGaramovDomain(x, y)) return 0; // garamov_domain hard-locked!
    if (x > 13000 && y > 5000) return 10; // hollow_crown
    if (x < 2750 && y > 2350 && y < 4400) return 7; // skeld maritime
    let best = 1;
    let bestDist = Infinity;
    for (let i = 1; i < polityCenters.length; i++) {
      const c = polityCenters[i];
      const d = Math.hypot(x - c.x, y - c.y) / c.weight;
      if (d < bestDist) {
        bestDist = d;
        best = c.idx;
      }
    }
    return best;
  }

  function inferTerrain(polityIdx, x, y, isLand) {
    if (!isLand) return 8; // Coastal Sea
    if (polityIdx === 0) return y < 2900 ? 1 : 2; // Garamov Domain Alpine / Pass
    if (polityIdx === 1) return y < 1800 ? 0 : 1; // Garam Tundra / Peaks
    if (polityIdx === 2) return (x > 7200 && x < 8100 && y > 4300 && y < 5000) ? 4 : 3; // Valedorn / Blackfen Marsh
    if (polityIdx === 3) return 2; // Ashen Highlands
    if (polityIdx === 4) return 7; // Eastern Steppe
    if (polityIdx === 5) return 1; // Avarran Peaks
    if (polityIdx === 6) return 6; // Ordel River Valley
    if (polityIdx === 7) return 8; // Skeld Coast
    if (polityIdx === 8) return 5; // Thornwald Forest
    if (polityIdx === 9) return 3; // Veyrmark Plains
    return 9; // Hollow Crown / Elyrath Ruins
  }

  // Exact class quotas matching Module 3.2:
  // 19,500 habitable, 1,800 corridors, 1,200 impassable, 1,500 sea/river = 24,000
  const HABITABLE_END = 19500;
  const CORRIDOR_END = 21300;
  const IMPASSABLE_END = 22500;

  // Stratify across a 200 × 120 jittered Voronoi grid (= 24,000 exact cells)
  const COLS = 200;
  const ROWS = 120;
  const cellW = WORLD_WIDTH / COLS;
  const cellH = WORLD_HEIGHT / ROWS;

  let habCount = 0;
  let corCount = 0;
  let impCount = 0;
  let watCount = 0;

  for (let i = 0; i < TOTAL_LOCATIONS; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const x = Math.min(WORLD_WIDTH - 1, Math.max(0, Math.floor((col + 0.18 + rng() * 0.64) * cellW)));
    const y = Math.min(WORLD_HEIGHT - 1, Math.max(0, Math.floor((row + 0.18 + rng() * 0.64) * cellH)));

    const land = isLandCoordinate(x, y);
    const pIdx = land ? nearestPolityIdx(x, y) : 7;
    const terrain = inferTerrain(pIdx, x, y, land);

    let cls;
    if (!land && watCount < 1500) {
      cls = LOCATION_CLASS.WATER;
      watCount++;
    } else if (i >= IMPASSABLE_END && watCount < 1500) {
      cls = LOCATION_CLASS.WATER;
      watCount++;
    } else if ((terrain === 1 || y < 1450) && impCount < 1200 && rng() < 0.28) {
      cls = LOCATION_CLASS.IMPASSABLE;
      impCount++;
    } else if (corCount < 1800 && rng() < 0.1) {
      cls = LOCATION_CLASS.CORRIDOR;
      corCount++;
    } else if (habCount < HABITABLE_END) {
      cls = LOCATION_CLASS.HABITABLE;
      habCount++;
    } else if (corCount < (CORRIDOR_END - HABITABLE_END)) {
      cls = LOCATION_CLASS.CORRIDOR;
      corCount++;
    } else if (impCount < (IMPASSABLE_END - CORRIDOR_END)) {
      cls = LOCATION_CLASS.IMPASSABLE;
      impCount++;
    } else {
      cls = LOCATION_CLASS.WATER;
      watCount++;
    }

    locX[i] = x;
    locY[i] = y;
    locPolity[i] = pIdx;
    locRegion[i] = (pIdx * 6 + Math.floor(rng() * 6)) % 68;
    locCounty[i] = (locRegion[i] * 6 + Math.floor(rng() * 6)) % 420;
    locClass[i] = cls;
    locTerrain[i] = terrain;
    locPop[i] = cls === LOCATION_CLASS.HABITABLE
      ? (pIdx === 0 ? Math.floor(120 + rng() * 480) : Math.floor(450 + rng() * 2400))
      : cls === LOCATION_CLASS.CORRIDOR
        ? Math.floor(30 + rng() * 140)
        : 0;
    locDev[i] = cls === LOCATION_CLASS.HABITABLE ? Math.floor(12 + rng() * 65) : 5;
    locSupply[i] = cls === LOCATION_CLASS.HABITABLE ? Math.floor(45 + rng() * 110) : cls === LOCATION_CLASS.CORRIDOR ? 35 : 10;
    locUnrest[i] = pIdx === 2 ? Math.floor(18 + rng() * 28) : Math.floor(4 + rng() * 16);
    locWeather[i] = y < 2900 ? (rng() < 0.45 ? 2 : 0) : (rng() < 0.14 ? 1 : 0);

    const cx = Math.min(CHUNKS_X - 1, Math.floor(x / CHUNK_SIZE));
    const cy = Math.min(CHUNKS_Y - 1, Math.floor(y / CHUNK_SIZE));
    chunkBuckets[cy * CHUNKS_X + cx].push(i);
  }

  // Embed Tier A Canonical Anchor Settlements into the first slots for deterministic O(1) resolution
  const settlementByLocId = new Map();
  const locIdBySettlementId = new Map();
  CANON_SETTLEMENTS.forEach((s, idx) => {
    const pIdx = Math.max(0, POLITIES.findIndex(p => p.id === s.polityId));
    locX[idx] = s.x;
    locY[idx] = s.y;
    locPolity[idx] = pIdx;
    locClass[idx] = LOCATION_CLASS.HABITABLE;
    locPop[idx] = s.population;
    locDev[idx] = s.tier === 'capital' ? 92 : s.tier === 'city' ? 76 : 58;
    locSupply[idx] = s.tier === 'capital' ? 220 : 150;
    settlementByLocId.set(idx, s);
    locIdBySettlementId.set(s.id, idx);

    const cx = Math.min(CHUNKS_X - 1, Math.floor(s.x / CHUNK_SIZE));
    const cy = Math.min(CHUNKS_Y - 1, Math.floor(s.y / CHUNK_SIZE));
    const bucket = chunkBuckets[cy * CHUNKS_X + cx];
    if (!bucket.includes(idx)) bucket.push(idx);
  });

  // Convert chunk buckets to compact Uint32Arrays for zero-GC iteration
  const chunks = chunkBuckets.map(arr => Uint32Array.from(arr));
  const garamovSurvey = buildGaramovSurveyPerimeter();

  const estimatedBytes =
    locX.byteLength + locY.byteLength + locPolity.byteLength + locRegion.byteLength +
    locCounty.byteLength + locClass.byteLength + locTerrain.byteLength + locPop.byteLength +
    locDev.byteLength + locSupply.byteLength + locUnrest.byteLength + locWeather.byteLength;

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    chunkSize: CHUNK_SIZE,
    chunksX: CHUNKS_X,
    chunksY: CHUNKS_Y,
    totalLocations: TOTAL_LOCATIONS,
    hierarchy: { polities: POLITIES.length, regions: 68, counties: 420, locations: TOTAL_LOCATIONS },
    counts: { habitable: habCount, corridors: corCount, impassable: impCount, water: watCount },
    estimatedBytes,
    locX, locY, locPolity, locRegion, locCounty, locClass, locTerrain,
    locPop, locDev, locSupply, locUnrest, locWeather,
    chunks,
    settlementByLocId,
    locIdBySettlementId,
    garamovSurvey,
    describeLocation(locId) {
      if (locId < 0 || locId >= TOTAL_LOCATIONS) return null;
      const anchor = settlementByLocId.get(locId);
      const polity = POLITIES[locPolity[locId]] || POLITIES[0];
      if (anchor) {
        return {
          locId,
          isCanonical: true,
          settlementId: anchor.id,
          name: anchor.name,
          subtitle: anchor.subtitle,
          polityName: polity.name,
          polityId: polity.id,
          terrain: TERRAIN_TYPES[locTerrain[locId]],
          population: locPop[locId],
          supplyLimit: locSupply[locId],
          unrest: locUnrest[locId],
          development: locDev[locId],
          x: locX[locId],
          y: locY[locId],
          closedFrontier: !!anchor.closedFrontier
        };
      }
      const clsNames = ['Barony', 'Waystation Corridor', 'High Peak', 'Sea Lane'];
      const prefix = polity.id === 'garamov_domain'
        ? DOMAIN_SURVEY_REGISTRY.villages[locId % DOMAIN_SURVEY_REGISTRY.villages.length] + ' Reach'
        : `${polity.shortName} ${clsNames[locClass[locId]]} #${locId + 1}`;
      return {
        locId,
        isCanonical: false,
        settlementId: null,
        name: prefix,
        subtitle: `Region ${locRegion[locId] + 1} · County ${locCounty[locId] + 1}`,
        polityName: polity.name,
        polityId: polity.id,
        terrain: TERRAIN_TYPES[locTerrain[locId]],
        population: locPop[locId],
        supplyLimit: locSupply[locId],
        unrest: locUnrest[locId],
        development: locDev[locId],
        x: locX[locId],
        y: locY[locId],
        closedFrontier: polity.id === 'garamov_domain'
      };
    }
  };
}
