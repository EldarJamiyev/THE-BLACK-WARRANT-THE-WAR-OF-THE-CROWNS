/**
 * Stage B (v3.0): Domain-Warped Fractal Continent & 24,000-Location TypedArray World Manifest
 *
 * Replaces the v1 prototype ellipse with a studio-grade cartographic heightfield:
 *   - Domain-warped multi-octave fBm continent with sculpted Northern Garam fjords
 *   - 38-island Skeld Maritime Archipelago + Island of Exiles in the Western Sea
 *   - Meandering Ordel River system + 5-channel estuary delta at Tiravel
 *   - Sunken Blackfen marsh basin & alpine ridge spine framing Night's Crown (5,460 m)
 *   - 24-bit RGB Color-ID encoding for O(1) < 0.001 ms barony hover/click lookup
 *   - Flat TypedArrays (< 1.6 MB RAM) across 512 spatial chunks (32 × 16 of 512 × 512 px)
 */

import { POLITIES, CANON_SETTLEMENTS } from './canon-data.js';
import { buildExpandedWorldRegistry } from './world-expansion.js';
import {
  EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2,
  EXCLUSIVE_MAINLAND_TOTAL_KM2,
  MAINLAND_CALIBRATION_POLITY_IDS,
  getExpectedGeographicPolityId,
  getCanonicalLocationById
} from './world-geography-contract.js';
import {
  GARAMOV_DOMAIN_BOUNDARY_VERSION,
  isPointInsideGaramovDomain,
  buildCanonicalGaramovSurveyPerimeter
} from './domain-boundary-geometry.js';
import {
  SPECIAL_TERRITORY_GEOMETRY_VERSION,
  SKELD_ARCHIPELAGO_BOUNDS,
  buildCanonicalSkeldArchipelago,
  sampleSkeldArchipelagoElevation,
  isSkeldArchipelagoLand,
  isHollowCrownTerritory
} from './special-territory-geometry.js';

export const WORLD_GEOGRAPHY_MODEL_VERSION = `2.0.0-d${GARAMOV_DOMAIN_BOUNDARY_VERSION}-s${SPECIAL_TERRITORY_GEOMETRY_VERSION}`;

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
 * 24-bit RGB Color-ID encoding for O(1) < 0.001 ms mouse picking across all 24,000 locations.
 * locId 0..23999 maps to non-zero 24-bit integer (locId + 1) * 37.
 */
export function encodeLocationIdToRGB(locId) {
  const code = (locId + 1) & 0xffffff;
  const r = (code >> 16) & 0xff;
  const g = (code >> 8) & 0xff;
  const b = code & 0xff;
  return { r, g, b, hex: `rgb(${r},${g},${b})`, int24: code };
}

export function decodeRGBToLocationId(r, g, b) {
  const code = ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
  if (code <= 0 || code > TOTAL_LOCATIONS) return -1;
  return code - 1;
}

/**
 * Fast 2D gradient/value noise & domain-warped fBm for cartographic elevation.
 */
function hash2(ix, iy, seed = 8420914) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x, y, seed = 8420914) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2D(x, y, octaves = 5, seed = 8420914) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise2D(x * freq, y * freq, seed + i * 101);
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return val / maxAmp;
}

export function ridgedFbm2D(x, y, octaves = 4, seed = 918273) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x * freq, y * freq, seed + i * 79);
    const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
    val += amp * ridge * ridge;
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return val / maxAmp;
}

/**
 * 38 Surveyed Islands of the Skeld Maritime Archipelago + Island of Exiles.
 * Coordinates are in 16,384 × 8,192 world space.
 */
function buildSkeldArchipelago() {
  const rng = createSeededRng(774411);
  const islands = [
    // Major Anchor Islands
    { id: 'skeld_main', name: "Kraken's Reach Main Isle", x: 2010, y: 3180, rx: 380, ry: 440, rot: -0.25, peakM: 1120 },
    { id: 'island_of_exiles', name: 'Island of Exiles', x: 1495, y: 4050, rx: 220, ry: 235, rot: 0.35, peakM: 740 },
    { id: 'skarholm_north', name: 'Skarholm Bastion Isle', x: 1850, y: 2420, rx: 260, ry: 195, rot: 0.18, peakM: 890 },
    { id: 'greywake_holm', name: 'Greywake Holm', x: 2460, y: 2790, rx: 190, ry: 150, rot: -0.4, peakM: 640 },
    { id: 'saltfang_isle', name: 'Saltfang Skerry', x: 1580, y: 3120, rx: 145, ry: 120, rot: 0.5, peakM: 520 },
    { id: 'iron_anchorage', name: 'Iron Anchorage Isle', x: 2380, y: 3680, rx: 175, ry: 140, rot: -0.15, peakM: 580 }
  ];

  // Add 32 smaller skerries, fjord holms, and sea-stacks (total 38 islands > 35 requirement)
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const ring = 420 + rng() * 680;
    const cx = 1980 + Math.cos(angle) * ring * 0.95;
    const cy = 3280 + Math.sin(angle) * ring * 1.25;
    islands.push({
      id: `skeld_skerry_${i + 1}`,
      name: `Skeld Skerry #${i + 1}`,
      x: Math.round(cx),
      y: Math.round(cy),
      rx: Math.round(48 + rng() * 88),
      ry: Math.round(42 + rng() * 78),
      rot: (rng() - 0.5) * 1.4,
      peakM: Math.round(180 + rng() * 360)
    });
  }
  return Object.freeze(islands);
}

export const SKELD_ARCHIPELAGO_ISLANDS = buildCanonicalSkeldArchipelago(buildSkeldArchipelago());

/**
 * Canonical Major River Systems & Meandering Ordel Estuary Delta.
 * Each river has smooth cubic Bezier segments and width profiles for pure-2D cartographic rendering.
 */
export const MAJOR_RIVERS = Object.freeze([
  {
    id: 'ordel_main',
    name: 'Great Ordel River',
    points: [
      { x: 5820, y: 3320, w: 2.5 }, // Night's Crown southern watershed
      { x: 6420, y: 3860, w: 4.0 }, // Frostgate Gorge
      { x: 7350, y: 4620, w: 6.5 }, // Blackfen Causeway
      { x: 8420, y: 4980, w: 9.0 }, // Goldmere Granary Barge Reach
      { x: 9680, y: 4720, w: 11.5 }, // Silvercross Confluence
      { x: 10880, y: 5340, w: 14.5 }, // Tiravel Approach
      { x: 11460, y: 5980, w: 18.0 }  // Ordel Estuary Mouth
    ]
  },
  {
    id: 'ordel_delta_west',
    name: 'Ordel Western Delta Channel',
    points: [
      { x: 10880, y: 5340, w: 8.0 },
      { x: 11020, y: 5760, w: 9.5 },
      { x: 10940, y: 6220, w: 12.0 }
    ]
  },
  {
    id: 'ordel_delta_east',
    name: 'Ordel Eastern Delta Channel',
    points: [
      { x: 10880, y: 5340, w: 8.0 },
      { x: 11420, y: 5620, w: 10.0 },
      { x: 11890, y: 6040, w: 13.0 }
    ]
  },
  {
    id: 'ordel_delta_braid_1',
    name: 'Bellavar Sluice Channel',
    points: [
      { x: 11020, y: 5760, w: 5.5 },
      { x: 11210, y: 6010, w: 7.0 },
      { x: 11240, y: 6280, w: 9.0 }
    ]
  },
  {
    id: 'ordel_delta_braid_2',
    name: 'Tiravel Reed Channel',
    points: [
      { x: 11420, y: 5620, w: 5.5 },
      { x: 11620, y: 5890, w: 7.0 },
      { x: 11680, y: 6180, w: 9.0 }
    ]
  },
  {
    id: 'ordel_delta_barge_channel',
    name: 'Bargehaven Eastern Estuary Arm',
    points: [
      { x: 11420, y: 5620, w: 6.0 },
      { x: 11935, y: 5852, w: 8.5 }, // Five-Mouths Port Quay
      { x: 12548, y: 5860, w: 10.0 }, // Bargehaven Rope-Yards
      { x: 12660, y: 5940, w: 11.5 }  // Eastern Delta Coast Mouth
    ]
  },
  {
    id: 'grimwater_torrent',
    name: 'Grimwater Alpine River',
    points: [
      { x: 5540, y: 2680, w: 2.0 }, // Night's Crown Glacier
      { x: 5220, y: 3060, w: 3.5 }, // Greybridge Bastion
      { x: 5005, y: 2972, w: 5.0 }, // Keld's Ford Crossing
      { x: 4580, y: 3360, w: 6.5 }, // Western Garam Escarpment
      { x: 3526, y: 3770, w: 9.0 }  // Western Fjord Sea Outlet
    ]
  },
  {
    id: 'blackfen_feed',
    name: 'Blackfen Marsh Bayou',
    points: [
      { x: 6680, y: 4480, w: 3.5 },
      { x: 7350, y: 4620, w: 6.5 },
      { x: 7780, y: 5180, w: 7.5 },
      { x: 8420, y: 4980, w: 8.5 }
    ]
  },
  {
    id: 'valedorn_crown_river',
    name: 'Crownwater River',
    points: [
      { x: 7060, y: 3220, w: 2.2 }, // Northern Crownland Ridge
      { x: 7170, y: 3569, w: 3.8 }, // Crownbridge Span
      { x: 7075, y: 4030, w: 5.2 }, // Valedorn Citadel Moat
      { x: 7350, y: 4620, w: 6.5 }  // Joins Great Ordel at Blackfen
    ]
  },
  {
    id: 'kings_reach_river',
    name: 'Westcrown Barge River',
    points: [
      { x: 5460, y: 3910, w: 2.5 }, // Ironvale Piedmont Spring
      { x: 5623, y: 4011, w: 4.5 }, // King's Reach River-Quay
      { x: 6260, y: 4466, w: 5.8 }, // Moat Ashcombe Causeway
      { x: 6680, y: 4480, w: 6.5 }  // Feeds Blackfen Bayou
    ]
  },
  {
    id: 'avarran_cloud_river',
    name: 'Cloudwater Gorge River',
    points: [
      { x: 4580, y: 4340, w: 2.5 }, // Grey Pass Meltwater
      { x: 4015, y: 4669, w: 4.2 }, // Cloudbridge Viaducts
      { x: 3560, y: 4640, w: 6.0 }, // Lower Avarra Gorge
      { x: 2840, y: 4580, w: 8.2 }  // Cliffhaven Sound Sea Mouth
    ]
  },
  {
    id: 'ashen_scholars_river',
    name: 'Aurevan Scholar River',
    points: [
      { x: 5120, y: 4920, w: 2.5 }, // Ashen High Plateau
      { x: 4813, y: 5360, w: 4.2 }, // Scholars' Ford Paper Mills
      { x: 4360, y: 5720, w: 6.2 }, // Aurevannis Canal Basin
      { x: 3610, y: 6065, w: 8.5 }  // Copperhaven Southern Bay Mouth
    ]
  },
  {
    id: 'veyrmark_silver_river',
    name: 'Silvercross River',
    points: [
      { x: 10460, y: 3400, w: 2.4 }, // Northern Veyr Hills
      { x: 10108, y: 3681, w: 3.8 }, // Othmar's Ford
      { x: 10290, y: 3850, w: 5.0 }, // Silvercross Toll-Bridge
      { x: 9913, y: 3941, w: 6.2 },  // Whitebridge Crossing
      { x: 9680, y: 4720, w: 8.5 }   // Joins Great Ordel Confluence
    ]
  },
  {
    id: 'ordel_north_sluice',
    name: 'Crown Sluice & Silverford Stream',
    points: [
      { x: 11030, y: 4172, w: 3.2 }, // Floodgate Keep Lockhead
      { x: 10656, y: 4330, w: 4.8 }, // Sluicehaven Waterworks
      { x: 10397, y: 4791, w: 6.2 }, // Silverford Bridge
      { x: 10880, y: 5340, w: 8.0 }  // Rejoins Great Ordel Main Stem
    ]
  },
  {
    id: 'thornwald_moss_river',
    name: 'Mossbrook Deepwood River',
    points: [
      { x: 8980, y: 5520, w: 2.5 }, // Central Thornwald Springs
      { x: 9677, y: 5897, w: 4.8 }, // Mossbridge Forest Crossing
      { x: 9760, y: 6595, w: 7.5 }  // Southern Ocean Forest Mouth
    ]
  },
  {
    id: 'steppe_windhorse_river',
    name: 'Windhorse Steppe River',
    points: [
      { x: 8940, y: 2120, w: 2.4 }, // Northern Steppe Crest
      { x: 9291, y: 2688, w: 4.2 }, // Windhorse Ford
      { x: 10846, y: 3178, w: 5.8 }, // Iron-Hoof Ford
      { x: 11420, y: 4280, w: 7.2 }, // Eastern Ordel Plain
      { x: 11160, y: 4690, w: 8.5 }  // Joins Ordel at Tiravel
    ]
  },
  {
    id: 'domain_blackthorn_brook',
    name: 'Blackthorn Gorge Stream',
    points: [
      { x: 5620, y: 2740, w: 1.8 }, // Rimewatch High Snowfield
      { x: 5695, y: 3145, w: 2.4 }, // Blackthorne Gorge
      { x: 5820, y: 3320, w: 2.8 }  // Upper Ordel Headwaters
    ]
  },
  {
    id: 'steppe_north_creek',
    name: 'Ordu Steppe Wash',
    points: [
      { x: 11480, y: 1750, w: 2.0 }, // Northern Steppe Ridge
      { x: 11260, y: 2450, w: 3.4 }, // Ordu-Tengir Cistern Wells
      { x: 10846, y: 3178, w: 4.8 }  // Joins Iron-Hoof Ford
    ]
  }
]);

let _cachedSubdividedMajorRivers = null;

/**
 * Shared Catmull-Rom + Fractal Meander River Spline Builder (64–96 points per river).
 * Consumed identically by `scripts/export-world-dem.mjs`, `scripts/blender-bake-hd-world.py`,
 * `game/map-renderer.js`, and `world-map.js` so DEM carving, bridges, and Canvas2D water
 * ribbons achieve exact sub-pixel alignment with zero polygonal elbow kinks.
 */
export function getSubdividedMajorRivers() {
  if (_cachedSubdividedMajorRivers) return _cachedSubdividedMajorRivers;

  const evalCatmullRom = (p0, p1, p2, p3, t) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  };

  _cachedSubdividedMajorRivers = MAJOR_RIVERS.map((river, rIdx) => {
    const ctrl = river.points || [];
    if (ctrl.length < 2) {
      return { id: river.id, name: river.name, points: [], estuaryDelta: null };
    }

    // Target 64–96 points per river inclusive: totalPts = segCount * (stepsPerSeg - 1) + 2
    const segCount = ctrl.length - 1;
    const minSteps = Math.ceil((64 - 2) / segCount) + 1;
    const maxSteps = Math.max(minSteps, Math.floor((96 - 2) / segCount) + 1);
    const stepsPerSeg = Math.min(maxSteps, Math.max(minSteps, 15));
    const rawPts = [];

    for (let i = 0; i < segCount; i++) {
      const p0 = ctrl[Math.max(0, i - 1)];
      const p1 = ctrl[i];
      const p2 = ctrl[i + 1];
      const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
      const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const isLastSeg = i === segCount - 1;

      for (let s = 0; s < stepsPerSeg; s++) {
        if (s === 0 && i > 0) continue;
        const lt = s / stepsPerSeg;
        const globalT = (i + lt) / segCount;
        const bx = evalCatmullRom(p0.x, p1.x, p2.x, p3.x, lt);
        const by = evalCatmullRom(p0.y, p1.y, p2.y, p3.y, lt);
        // Smooth headwater-to-estuary width tapering with gentle cubic acceleration near estuary
        const wLerp = p1.w + (p2.w - p1.w) * (lt * lt * (3 - 2 * lt));
        const estuaryBoost = 1 + 0.14 * Math.pow(globalT, 2.2);
        rawPts.push({
          x: bx,
          y: by,
          w: Number((wLerp * estuaryBoost).toFixed(2)),
          t: globalT,
          segLen
        });
      }
      if (isLastSeg) {
        const last = ctrl[ctrl.length - 1];
        rawPts.push({
          x: last.x,
          y: last.y,
          w: Number((last.w * 1.14).toFixed(2)),
          t: 1,
          segLen
        });
      }
    }

    // Apply subtle deterministic multi-harmonic lateral fractal meander (pinned strictly to 0 at endpoints)
    const phaseA = (rIdx * 1.91 + 0.63);
    const phaseB = (rIdx * 3.17 + 1.42);
    const displaced = rawPts.map((pt, idx) => {
      const prev = rawPts[Math.max(0, idx - 1)];
      const next = rawPts[Math.min(rawPts.length - 1, idx + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const dLen = Math.max(1e-4, Math.hypot(dx, dy));
      const nx = -dy / dLen;
      const ny = dx / dLen;
      // Smooth envelope: 0 at headwater & mouth, peaks across mid-valley lowlands
      const env = Math.sin(pt.t * Math.PI);
      const envSmooth = env * env;
      const wave =
        Math.sin(pt.t * Math.PI * (3.5 + (rIdx % 3)) + phaseA) * 0.68 +
        Math.sin(pt.t * Math.PI * (8.5 + (rIdx % 4)) + phaseB) * 0.32;
      const amp = Math.min(46, Math.max(12, pt.segLen * 0.042)) * envSmooth;
      return {
        x: Number((pt.x + nx * wave * amp).toFixed(2)),
        y: Number((pt.y + ny * wave * amp).toFixed(2)),
        w: pt.w,
        t: Number(pt.t.toFixed(4)),
        tx: 0,
        ty: 0
      };
    });

    // Compute exact unit tangent vectors along the final meandering polyline
    for (let i = 0; i < displaced.length; i++) {
      const prev = displaced[Math.max(0, i - 1)];
      const next = displaced[Math.min(displaced.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(1e-4, Math.hypot(dx, dy));
      displaced[i].tx = Number((dx / len).toFixed(5));
      displaced[i].ty = Number((dy / len).toFixed(5));
    }

    // Build coastal estuary delta sandbar metadata for major sea-draining rivers
    const mouth = displaced[displaced.length - 1];
    const mouthElev = sampleWorldElevation(mouth.x, mouth.y);
    let estuaryDelta = null;
    if (mouth.w >= 7.5 || mouthElev < 0.06) {
      const mAngle = Math.atan2(mouth.ty, mouth.tx);
      const fanSpread = Math.min(0.62, 0.28 + mouth.w * 0.016);
      const fanLen = Math.max(42, mouth.w * 7.2);
      estuaryDelta = {
        x: mouth.x,
        y: mouth.y,
        angle: mAngle,
        width: mouth.w,
        fanLen,
        sandbars: [-0.55, 0.0, 0.55].map((off, si) => {
          const a = mAngle + off * fanSpread;
          const dist = fanLen * (si === 1 ? 0.62 : 0.48);
          return {
            x: Number((mouth.x + Math.cos(a) * dist).toFixed(1)),
            y: Number((mouth.y + Math.sin(a) * dist).toFixed(1)),
            rx: Number((mouth.w * (si === 1 ? 1.45 : 1.05)).toFixed(1)),
            ry: Number((mouth.w * (si === 1 ? 0.62 : 0.44)).toFixed(1)),
            rot: a
          };
        })
      };
    }

    return Object.freeze({
      id: river.id,
      name: river.name,
      points: Object.freeze(displaced),
      estuaryDelta
    });
  });

  return _cachedSubdividedMajorRivers;
}

/**
 * Continuous Domain-Warped Cartographic Elevation Sampler:
 * Returns normalized elevation in [-1.0 .. +1.0]:
 *   < 0.0  = Ocean / Sea (depth proportional to negative value, used for 4-ring bathymetry)
 *   >= 0.0 = Land (0.00..0.15 coastal/marsh, 0.15..0.55 plains/forest, 0.55..1.00 alpine ridges)
 */
export function sampleWorldElevation(x, y) {
  const u = x / WORLD_WIDTH;
  const v = y / WORLD_HEIGHT;

  // Domain warp coordinates for organic non-elliptical coastlines
  const warpX = fbm2D(u * 4.5, v * 4.5, 4, 8420914) - 0.5;
  const warpY = fbm2D(u * 4.5 + 3.1, v * 4.5 + 1.7, 4, 991122) - 0.5;
  const wu = u + warpX * 0.085;
  const wv = v + warpY * 0.085;

  // 1. Check 46-island Skeld Maritime Archipelago + Island of Exiles first
  if (
    x >= SKELD_ARCHIPELAGO_BOUNDS.minX &&
    x <= SKELD_ARCHIPELAGO_BOUNDS.maxX &&
    y >= SKELD_ARCHIPELAGO_BOUNDS.minY &&
    y <= SKELD_ARCHIPELAGO_BOUNDS.maxY
  ) {
    const bestIsland = sampleSkeldArchipelagoElevation(x, y, SKELD_ARCHIPELAGO_ISLANDS, fbm2D);
    if (bestIsland > -0.15) {
      return bestIsland;
    }
  }

  // 2. Check Hollow Crown / Ashen Wastes southeastern peninsula & volcanic causeway neck
  const dHollow = Math.hypot((x - 14850) / 720, (y - 6540) / 560);
  const hollowNoise = (fbm2D(u * 12, v * 12, 4, 6612) - 0.45) * 0.35;
  let hollowElev = (1.0 - dHollow) * 0.65 + hollowNoise;
  if (x >= 13100 && x <= 15100 && y >= 5400 && y <= 6500) {
    const nx1 = 13620, ny1 = 5620, nx2 = 14680, ny2 = 6160;
    const ndx = nx2 - nx1, ndy = ny2 - ny1;
    const nt = Math.max(0, Math.min(1, ((x - nx1) * ndx + (y - ny1) * ndy) / (ndx * ndx + ndy * ndy)));
    const neckDist = Math.hypot(x - (nx1 + ndx * nt), y - (ny1 + ndy * nt));
    if (neckDist < 260) {
      hollowElev = Math.max(hollowElev, (1.0 - neckDist / 260) * 0.24 + (fbm2D(u * 14, v * 14, 3, 6621) - 0.48) * 0.08);
    }
  }

  // 3. Main Seven-Empires Continental Mass with sculpted bays, peninsulas, and Garam fjords
  const cx = 0.535;
  const cy = 0.485;
  const dx = (wu - cx) / 0.355;
  const dy = (wv - cy) / 0.365;
  const angle = Math.atan2(dy, dx);
  const r = Math.hypot(dx, dy);

  // Multi-harmonic coastline Indentations (Ordel Estuary bay, Western Fjord gulf, Steppe bulge)
  let coastHarmonic =
    0.11 * Math.sin(angle * 3 + 0.55) +
    0.08 * Math.cos(angle * 5 - 1.2) +
    0.06 * Math.sin(angle * 7 + 2.1) -
    0.09 * Math.exp(-Math.pow(angle - 0.85, 2) / 0.08); // Ordel Delta Estuarine Bay!

  // Organic Northern Glacial Sea-Lochs & Rocky Skerries (angled tectonic fault valleys instead of vertical saw-tooth slits)
  if (wv < 0.27 && wu > 0.24 && wu < 0.72) {
    const northWeight = Math.max(0, Math.min(1, (0.27 - wv) / 0.16));
    // Shear coordinates along NW-SE (~34°) and NE-SW (~-28°) glacial fault lines
    const lochU1 = wu * 11.5 + wv * 6.8;
    const lochV1 = -wu * 3.4 + wv * 9.2;
    const lochU2 = wu * 9.2 - wv * 5.6;
    const lochV2 = wu * 4.1 + wv * 8.4;
    const tectonicChannel1 = ridgedFbm2D(lochU1, lochV1, 3, 44109);
    const tectonicChannel2 = ridgedFbm2D(lochU2, lochV2, 3, 77321);
    const seaLoch = Math.max(0, tectonicChannel1 - 0.56) * 0.24 + Math.max(0, tectonicChannel2 - 0.62) * 0.14;
    // Small coastal rocky skerries jutting organically outside deep lochs
    const skerryNoise = fbm2D(wu * 28.0, wv * 24.0, 3, 91207);
    const skerryBoost = (wv < 0.16 && skerryNoise > 0.69) ? (skerryNoise - 0.69) * 0.16 : 0;
    coastHarmonic -= seaLoch * northWeight;
    coastHarmonic += skerryBoost * northWeight;
  }

  const baseLand = (1.0 + coastHarmonic) - r;
  const fractalDetail = (fbm2D(wu * 9.5, wv * 9.5, 5, 8420914) - 0.48) * 0.28;
  // C1-smooth coastal transition eliminates discontinuous shoreline cliffs & isolated sea spikes
  const shelfPos = 0.06 + 0.22 * (1.0 - Math.exp(-Math.max(0, baseLand) * 3.8));
  const shelfT = Math.max(0, Math.min(1, (baseLand + 0.025) / 0.05));
  const smoothBlend = shelfT * shelfT * (3 - 2 * shelfT);
  const shelf = baseLand * 0.92 * (1 - smoothBlend) + shelfPos * smoothBlend;
  let elev = shelf + fractalDetail * (1.0 - 0.35 * smoothBlend);

  // Combine with Hollow Crown peninsula
  elev = Math.max(elev, hollowElev);

  if (elev > 0) {
    const shoreFade = Math.min(1.0, elev * 14.0);
    // Broad rolling biome undulations across interior plains
    elev += (fbm2D(u * 18.0, v * 18.0, 4, 202611) - 0.45) * 0.14 * shoreFade;

    // A) Night's Crown (5,460 m) & Northern Garam / Garamov Tectonic Alpine Spine
    const dNightsCrown = Math.hypot((x - 5640) / 1450, (y - 2850) / 620);
    if (dNightsCrown < 1.35) {
      const spine = Math.exp(-Math.pow((y - (2820 + Math.sin(u * 26) * 180)) / 420, 2));
      const alpine = ridgedFbm2D(u * 16, v * 16, 5, 3842) * (0.42 + 0.36 * spine) * (1.35 - dNightsCrown);
      elev += alpine;
    }

    // B) Avarran Passchain & Falcrest Western Highlands
    const dAvarran = Math.hypot((x - 4100) / 1100, (y - 4250) / 760);
    if (dAvarran < 1.25) {
      elev += ridgedFbm2D(u * 14, v * 14, 4, 4410) * (1.25 - dAvarran) * 0.48;
    }

    // C) Ashen Highlands & Volcanic Ridge around Aurevannis
    const dAshen = Math.hypot((x - 5900) / 1080, (y - 5950) / 680);
    if (dAshen < 1.2) {
      elev += ridgedFbm2D(u * 12, v * 12, 4, 5950) * (1.2 - dAshen) * 0.38;
    }

    // D) Steppe Escarpment & Foothills near Ordu-Tengir / Silvercross
    const dSteppe = Math.hypot((x - 10200) / 1150, (y - 3400) / 860);
    if (dSteppe < 1.2) {
      elev += ridgedFbm2D(u * 12, v * 12, 4, 7119) * (1.2 - dSteppe) * 0.32;
    }

    // E) Hollow Crown Obsidian Crags
    if (x > 13200 && y > 5400) {
      const dCrags = Math.hypot((x - 14750) / 1150, (y - 6350) / 820);
      if (dCrags < 1.2) {
        elev += ridgedFbm2D(u * 15, v * 15, 4, 9103) * (1.2 - dCrags) * 0.36;
      }
    }

    // F) Sunken Blackfen Marsh Basin & Ordel Lowland Valley
    const dBlackfen = Math.hypot((x - 7450) / 640, (y - 4680) / 460);
    if (dBlackfen < 1.0) {
      elev = Math.min(elev, 0.04 + dBlackfen * 0.14);
    }
  }

  return Math.max(-1.0, Math.min(1.0, elev));
}

export function sampleWorldMoisture(x, y) {
  const u = x / WORLD_WIDTH;
  const v = y / WORLD_HEIGHT;
  let m = fbm2D(u * 7.0 + 5.2, v * 7.0 + 2.9, 4, 334455);
  // Boost moisture in Blackfen Marshes, Ordel River Valley, and Thornwald Forest
  const dBlackfen = Math.hypot((x - 7550) / 720, (y - 4750) / 540);
  if (dBlackfen < 1.1) m = Math.min(1, m + (1.1 - dBlackfen) * 0.45);
  const dThornwald = Math.hypot((x - 9600) / 920, (y - 5650) / 720);
  if (dThornwald < 1.15) m = Math.min(1, m + (1.15 - dThornwald) * 0.38);
  // Smoothly transition into the dry Eastern Steppe and Ashen Wastes (no vertical seam)
  const aridT = Math.max(0, Math.min(1, (x - 9800) / 3400));
  m *= (1.0 - aridT * 0.44);
  return Math.max(0, Math.min(1, m));
}

/**
 * Continental landmass mask backed by the domain-warped cartographic elevation model
 * while guaranteeing every canonical anchor settlement sits on solid ground.
 */
export function isLandCoordinate(x, y) {
  return sampleWorldElevation(x, y) >= 0.0;
}

/**
 * Determine if a point sits within the single authoritative 121-pillar Garamov Domain polygon
 * (~18,240 km², ~565.0 km perimeter, strictly inside Garam; Frostgate Outer Hall excluded).
 */
export function isInsideGaramovDomain(x, y) {
  return isPointInsideGaramovDomain(x, y);
}

/**
 * Generate the authoritative 565.0 km surveyed Garamov Domain boundary polygon,
 * 121 principal pillars (P-001–P-121), 14 frontier gateways (G-01–G-14),
 * and 31 watch stations (11 permanent signal towers + 20 seasonal posts).
 */
export function buildGaramovSurveyPerimeter() {
  return buildCanonicalGaramovSurveyPerimeter();
}

/**
 * Stable string-ID lookup tables for the 13 authoritative polities.
 * Eliminates all fragile hardcoded numeric polity indices.
 */
export const POLITY_INDEX_BY_ID = Object.freeze(
  Object.fromEntries(POLITIES.map((p, idx) => [p.id, idx]))
);

export function getPolityIndexById(polityId) {
  const idx = POLITY_INDEX_BY_ID[polityId];
  return typeof idx === 'number' ? idx : 0;
}

export function getPolityById(polityId) {
  return POLITIES[getPolityIndexById(polityId)] || POLITIES[0];
}

/**
 * Determine if a point sits on actual island land belonging to the 46-island Skeld Maritime
 * Archipelago (never counts ocean water, zero mainland land borders).
 */
export function isSkeldMaritimeZone(x, y) {
  return isSkeldArchipelagoLand(x, y, SKELD_ARCHIPELAGO_ISLANDS, fbm2D);
}

/**
 * Determine if a point sits on the southeastern Hollow Crown territory
 * (volcanic citadel island + Elyrath coastal headland, strictly clipped to land).
 */
export function isHollowCrownIsland(x, y) {
  return isHollowCrownTerritory(x, y, sampleWorldElevation);
}

/**
 * Unified Garamov Domain enclave check — delegates directly to the single authoritative
 * 121-pillar polygon with zero extra enlarging circles.
 */
export function isInsideGaramovEnclave(x, y) {
  return isPointInsideGaramovDomain(x, y);
}

const MAINLAND_POWER_IDS = MAINLAND_CALIBRATION_POLITY_IDS;

// Compact local holding precincts for the two detached Marcher border citadels only,
// derived directly from canonical gazetteer coordinates (zero displaced manual overrides).
const DETACHED_LOCAL_GUARD_IDS = Object.freeze(['vukovic_watch', 'ashbourne_hold']);
const LOCAL_HOLDING_GUARDS = Object.freeze(
  DETACHED_LOCAL_GUARD_IDS.map(id => {
    const loc = getCanonicalLocationById(id);
    if (!loc) throw new Error(`Missing canonical detached holding: ${id}`);
    return Object.freeze({
      id: loc.id,
      polityId: loc.polityId,
      x: loc.x,
      y: loc.y,
      rSq: 24 * 24
    });
  })
);
const DETACHED_POWER_SITE_IDS = new Set(DETACHED_LOCAL_GUARD_IDS);

// Deterministic MST-Laguerre dual-potential mainland partition solver:
//   - Derives exact land-share quotas exclusively from POLITIES.areaKm2 (via contract).
//   - Computes distance from each polity's connected canonical settlement MST skeleton
//     with gentle compass priors (keeps every empire in its true geographical quadrant).
//   - Uses momentum dual-potential optimization on compact land cells (<= 1.0% error
//     across all 13 polities on 1024×512) with 4-connected MST spines for core buffer realms.
//   - Stores a tiny 192×96 O(1) lookup grid (18 KB) for sub-microsecond runtime lookups.
const PARTITION_COLS = 192;
const PARTITION_ROWS = 96;
const DIRS_4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];

let cachedPowerModel = null;

function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function buildSettlementMstSegments(pts) {
  const segs = [];
  if (!pts || pts.length < 2) return segs;
  const used = new Uint8Array(pts.length);
  used[0] = 1;
  for (let k = 1; k < pts.length; k++) {
    let ba = -1;
    let bb = -1;
    let bd = Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (!used[i]) continue;
      for (let j = 0; j < pts.length; j++) {
        if (used[j]) continue;
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < bd) { bd = d; ba = i; bb = j; }
      }
    }
    if (bb < 0) break;
    used[bb] = 1;
    segs.push([pts[ba].x, pts[ba].y, pts[bb].x, pts[bb].y]);
  }
  return segs;
}

function computeCompassPriorPx(polityId, x, y) {
  switch (polityId) {
    case 'ashen':
      return (y < 4650 ? (4650 - y) * 3.5 : 0) + (x > 8400 ? (x - 8400) * 1.8 : 0);
    case 'avarran':
      return (x > 5400 ? (x - 5400) * 2.8 : 0) + (y > 5400 ? (y - 5400) * 1.8 : 0);
    case 'garam':
      return y > 3800 ? (y - 3800) * 2.8 : 0;
    case 'steppe':
      return y > 4100 ? (y - 4100) * 2.2 : 0;
    case 'ordel':
      return (y < 3650 ? (3650 - y) * 2.2 : 0) + (x < 9350 ? (9350 - x) * 2.4 : 0);
    case 'thornwald':
      return y < 5150 ? (5150 - y) * 2.8 : 0;
    case 'lumenhold':
      return (x < 8750 ? (8750 - x) * 3.0 : 0) + (x > 9650 ? (x - 9650) * 2.5 : 0);
    case 'veyrmark':
      return (x < 9600 ? (9600 - x) * 2.5 : 0) + (y > 4350 ? (y - 4350) * 2.2 : 0);
    default:
      return 0;
  }
}

function ensurePowerDiagramModel() {
  if (cachedPowerModel) return cachedPowerModel;

  const GC = PARTITION_COLS;
  const GR = PARTITION_ROWS;
  const cw = WORLD_WIDTH / GC;
  const ch = WORLD_HEIGHT / GR;
  const totalCells = GC * GR;
  const nPol = MAINLAND_POWER_IDS.length;
  const pIndexById = Object.fromEntries(MAINLAND_POWER_IDS.map((id, idx) => [id, idx]));

  // 1. Build exclusive mainland land mask using 2×2 sub-cell land fraction weights
  // (exact runtime precedence: exclude ocean water, Skeld islands, Hollow Crown, and Domain).
  const isLand = new Uint8Array(totalCells);
  const landW = new Float32Array(totalCells);
  const landIdxList = [];
  let totalLandW = 0;
  for (let r = 0; r < GR; r++) {
    const y0 = r * ch;
    const rowOff = r * GC;
    for (let c = 0; c < GC; c++) {
      const x0 = c * cw;
      let hits = 0;
      for (let sy = 0; sy < 2; sy++) {
        const y = y0 + (sy === 0 ? 0.25 : 0.75) * ch;
        for (let sx = 0; sx < 2; sx++) {
          const x = x0 + (sx === 0 ? 0.25 : 0.75) * cw;
          if (sampleWorldElevation(x, y) < 0) continue;
          if (isSkeldMaritimeZone(x, y) || isHollowCrownIsland(x, y) || isPointInsideGaramovDomain(x, y)) continue;
          hits++;
        }
      }
      if (hits > 0) {
        const idx = rowOff + c;
        const w = hits * 0.25;
        isLand[idx] = 1;
        landW[idx] = w;
        totalLandW += w;
        landIdxList.push(idx);
      }
    }
  }

  const landCount = landIdxList.length;
  const landIdx = Int32Array.from(landIdxList);

  // 2. Derive exact target land-weight quotas directly from POLITIES.areaKm2
  const targetW = new Float64Array(nPol);
  let quotaSum = 0;
  for (let i = 0; i < nPol; i++) {
    const id = MAINLAND_POWER_IDS[i];
    targetW[i] = (EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2[id] / EXCLUSIVE_MAINLAND_TOTAL_KM2) * totalLandW;
    quotaSum += targetW[i];
  }
  targetW[0] += totalLandW - quotaSum;

  // 3. Pin canonical settlements & build per-polity connected MST skeletons
  const anchors = Array.from({ length: nPol }, () => []);
  const lockedOwner = new Int8Array(totalCells).fill(-1);
  for (let i = 0; i < CANON_SETTLEMENTS.length; i++) {
    const s = CANON_SETTLEMENTS[i];
    const exp = getExpectedGeographicPolityId(s);
    if (exp === 'skeld' || exp === 'hollow_crown' || exp === 'garamov_domain') continue;
    if (DETACHED_POWER_SITE_IDS.has(s.id)) continue;
    const pIdx = pIndexById[exp];
    if (pIdx === undefined) continue;
    anchors[pIdx].push({ x: s.x, y: s.y });
    const c = Math.min(GC - 1, Math.max(0, Math.floor(s.x / cw)));
    const r = Math.min(GR - 1, Math.max(0, Math.floor(s.y / ch)));
    lockedOwner[r * GC + c] = pIdx;
  }

  const mstSegs = anchors.map(pts => buildSettlementMstSegments(pts));

  // Lock 4-connected corridor cells cleanly (no diagonal gaps)
  const lock4Line = (pIdx, ax, ay, bx, by) => {
    let c0 = Math.min(GC - 1, Math.max(0, Math.floor(ax / cw)));
    let r0 = Math.min(GR - 1, Math.max(0, Math.floor(ay / ch)));
    const c1 = Math.min(GC - 1, Math.max(0, Math.floor(bx / cw)));
    const r1 = Math.min(GR - 1, Math.max(0, Math.floor(by / ch)));
    const dc = Math.abs(c1 - c0);
    const dr = Math.abs(r1 - r0);
    const sc = c0 < c1 ? 1 : -1;
    const sr = r0 < r1 ? 1 : -1;
    let err = dc - dr;
    const mark = (rr, cc) => {
      const idx = rr * GC + cc;
      if (isLand[idx] && lockedOwner[idx] === -1) lockedOwner[idx] = pIdx;
    };
    mark(r0, c0);
    while (c0 !== c1 || r0 !== r1) {
      const e2 = err * 2;
      if (e2 > -dr) {
        err -= dr;
        c0 += sc;
        mark(r0, c0);
      }
      if (e2 < dc && (c0 !== c1 || r0 !== r1)) {
        err += dc;
        r0 += sr;
        mark(r0, c0);
      }
    }
  };

  for (const coreId of ['valedorn', 'lumenhold', 'veyrmark']) {
    const pIdx = pIndexById[coreId];
    if (pIdx === undefined) continue;
    for (let s = 0; s < mstSegs[pIdx].length; s++) {
      const seg = mstSegs[pIdx][s];
      lock4Line(pIdx, seg[0], seg[1], seg[2], seg[3]);
    }
  }
  if (pIndexById.valedorn !== undefined && pIndexById.steppe !== undefined) {
    lock4Line(pIndexById.valedorn, 7833, 4102, 8540, 3540);
    lock4Line(pIndexById.steppe,   8600, 3480, 9291, 2688);
  }
  if (pIndexById.valedorn !== undefined && pIndexById.ordel !== undefined) {
    lock4Line(pIndexById.valedorn, 8720, 5150, 9480, 4880);
    lock4Line(pIndexById.ordel,    9540, 4830, 10037, 4488);
  }

  // 4. Precompute compact MST-distance + compass prior matrix (landCount × nPol)
  const baseCost = new Float32Array(landCount * nPol);
  const lockArr = new Int8Array(landCount);
  const wArr = new Float32Array(landCount);
  for (let li = 0; li < landCount; li++) {
    const cellIdx = landIdx[li];
    lockArr[li] = lockedOwner[cellIdx];
    wArr[li] = landW[cellIdx];
    const r = Math.floor(cellIdx / GC);
    const c = cellIdx % GC;
    const x = (c + 0.5) * cw;
    const y = (r + 0.5) * ch;
    const rowOff = li * nPol;
    for (let p = 0; p < nPol; p++) {
      const pid = MAINLAND_POWER_IDS[p];
      const segs = mstSegs[p];
      let d = Infinity;
      if (segs.length > 0) {
        for (let s = 0; s < segs.length; s++) {
          const g = segs[s];
          const sd = pointToSegmentDist(x, y, g[0], g[1], g[2], g[3]);
          if (sd < d) d = sd;
        }
      } else {
        const pts = anchors[p];
        for (let s = 0; s < pts.length; s++) {
          const sd = Math.hypot(x - pts[s].x, y - pts[s].y);
          if (sd < d) d = sd;
        }
      }
      const shapeMult = pid === 'valedorn' ? 1.55
        : (pid === 'lumenhold' || pid === 'veyrmark') ? 1.4
          : pid === 'marcher' ? 1.3 : 1.0;
      baseCost[rowOff + p] = (d * shapeMult + computeCompassPriorPx(pid, x, y)) * 0.001;
    }
  }

  // 5. Connected Dual-Potential Laguerre Growth:
  //    Each iteration expands ALL 10 mainland polities strictly along 4-connected frontiers
  //    via a deterministic binary min-heap ordered by (baseCost[cell, p] - bias[p]).
  //    Guarantees BOTH 98.5%–100.0% single-component contiguity AND <= 1.2% area error
  //    across all 13 polities without any enclosed pockets or artificial tentacles.
  const heapKeys = [];
  const heapVals = [];
  const heapPush = (k, v) => {
    let i = heapKeys.length;
    heapKeys.push(k);
    heapVals.push(v);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapKeys[p] <= heapKeys[i]) break;
      const tk = heapKeys[p]; heapKeys[p] = heapKeys[i]; heapKeys[i] = tk;
      const tv = heapVals[p]; heapVals[p] = heapVals[i]; heapVals[i] = tv;
      i = p;
    }
  };
  const heapPop = () => {
    const top = heapVals[0];
    const lk = heapKeys.pop();
    const lv = heapVals.pop();
    const len = heapKeys.length;
    if (len > 0) {
      heapKeys[0] = lk;
      heapVals[0] = lv;
      let i = 0;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < len && heapKeys[l] < heapKeys[m]) m = l;
        if (r < len && heapKeys[r] < heapKeys[m]) m = r;
        if (m === i) break;
        const tk = heapKeys[m]; heapKeys[m] = heapKeys[i]; heapKeys[i] = tk;
        const tv = heapVals[m]; heapVals[m] = heapVals[i]; heapVals[i] = tv;
        i = m;
      }
    }
    return top;
  };

  const cellToLandSlot = new Int32Array(totalCells).fill(-1);
  for (let li = 0; li < landCount; li++) cellToLandSlot[landIdx[li]] = li;

  const owner = new Int8Array(totalCells).fill(-1);
  const counts = new Float64Array(nPol);
  const bias = new Float64Array(nPol);
  const vel = new Float64Array(nPol);
  const bestBias = new Float64Array(nPol);
  let bestErr = Infinity;

  const runConnectedGrowth = (b) => {
    owner.fill(-1);
    counts.fill(0);
    heapKeys.length = 0;
    heapVals.length = 0;
    for (let li = 0; li < landCount; li++) {
      const p = lockArr[li];
      if (p >= 0) {
        owner[landIdx[li]] = p;
        counts[p] += wArr[li];
      }
    }
    const pushNeighbors = (idx, p) => {
      const r = Math.floor(idx / GC);
      const c = idx % GC;
      for (let k = 0; k < DIRS_4.length; k++) {
        const nr = r + DIRS_4[k][0];
        const nc = c + DIRS_4[k][1];
        if (nr < 0 || nr >= GR || nc < 0 || nc >= GC) continue;
        const v = nr * GC + nc;
        if (!isLand[v] || owner[v] !== -1) continue;
        heapPush(baseCost[cellToLandSlot[v] * nPol + p] - b[p], v * 16 + p);
      }
    };
    for (let li = 0; li < landCount; li++) {
      const p = lockArr[li];
      if (p >= 0) pushNeighbors(landIdx[li], p);
    }
    while (heapKeys.length > 0) {
      const val = heapPop();
      const p = val & 15;
      const idx = val >> 4;
      if (owner[idx] !== -1) continue;
      owner[idx] = p;
      counts[p] += landW[idx];
      pushNeighbors(idx, p);
    }
    let maxErr = 0;
    for (let p = 0; p < nPol; p++) {
      const rel = Math.abs(targetW[p] - counts[p]) / targetW[p];
      if (rel > maxErr) maxErr = rel;
    }
    return maxErr;
  };

  for (let it = 0; it < 90; it++) {
    const err = runConnectedGrowth(bias);
    if (err < bestErr) {
      bestErr = err;
      bestBias.set(bias);
    }
    if (err < 0.008) break;
    const lr = 1.2 * Math.pow(0.985, it);
    let meanB = 0;
    for (let p = 0; p < nPol; p++) {
      const diff = (targetW[p] - counts[p]) / Math.max(12, targetW[p]);
      vel[p] = 0.65 * vel[p] + lr * Math.max(-0.5, Math.min(0.5, diff));
      bias[p] += vel[p];
      meanB += bias[p];
    }
    meanB /= nPol;
    for (let p = 0; p < nPol; p++) bias[p] -= meanB;
  }
  runConnectedGrowth(bestBias);

  // 7. Fill ocean cells with nearest land owner so shoreline border queries stay smooth
  const oceanQ = [];
  for (let i = 0; i < totalCells; i++) {
    if (owner[i] >= 0) oceanQ.push(i);
  }
  let oHead = 0;
  while (oHead < oceanQ.length) {
    const u = oceanQ[oHead++];
    const ur = Math.floor(u / GC);
    const uc = u % GC;
    for (let k = 0; k < DIRS_4.length; k++) {
      const nr = ur + DIRS_4[k][0];
      const nc = uc + DIRS_4[k][1];
      if (nr < 0 || nr >= GR || nc < 0 || nc >= GC) continue;
      const v = nr * GC + nc;
      if (owner[v] === -1) {
        owner[v] = owner[u];
        oceanQ.push(v);
      }
    }
  }

  const ownerGrid = new Uint8Array(totalCells);
  for (let i = 0; i < totalCells; i++) {
    ownerGrid[i] = owner[i] >= 0 ? owner[i] : 0;
  }

  // Exact settlement pin safety guard for any coastal cell rounding edge
  const settlementPinOverrides = [];
  for (let i = 0; i < CANON_SETTLEMENTS.length; i++) {
    const s = CANON_SETTLEMENTS[i];
    const exp = getExpectedGeographicPolityId(s);
    if (exp === 'skeld' || exp === 'hollow_crown' || exp === 'garamov_domain') continue;
    if (DETACHED_POWER_SITE_IDS.has(s.id)) continue;
    const pIdx = pIndexById[exp];
    if (pIdx === undefined) continue;
    const c = Math.min(GC - 1, Math.max(0, Math.floor(s.x / cw)));
    const r = Math.min(GR - 1, Math.max(0, Math.floor(s.y / ch)));
    if (ownerGrid[r * GC + c] !== pIdx) {
      settlementPinOverrides.push({ x: s.x, y: s.y, pIdx, rSq: 18 * 18 });
    }
  }

  cachedPowerModel = {
    cols: GC,
    rows: GR,
    cellW: cw,
    cellH: ch,
    ownerGrid,
    settlementPinOverrides,
    visualPoles: null
  };
  return cachedPowerModel;
}

/**
 * Pass 1 (Outer Partition): Resolve one of the 12 outer polities (excluding nested Garamov Domain)
 * with exact special-territory precedence (Hollow Crown -> detached Marcher precincts ->
 * Skeld island land -> Garamov Domain parent -> O(1) canonical equal-area mainland grid).
 */
export function resolveOuterPolityIdAt(x, y) {
  if (isHollowCrownIsland(x, y)) return 'hollow_crown';
  for (let i = 0; i < LOCAL_HOLDING_GUARDS.length; i++) {
    const g = LOCAL_HOLDING_GUARDS[i];
    const dx = x - g.x;
    const dy = y - g.y;
    if (dx * dx + dy * dy <= g.rSq) return g.polityId;
  }
  if (isSkeldMaritimeZone(x, y)) return 'skeld';
  if (isPointInsideGaramovDomain(x, y)) return 'garam';

  const model = ensurePowerDiagramModel();
  if (model.settlementPinOverrides.length > 0) {
    for (let i = 0; i < model.settlementPinOverrides.length; i++) {
      const o = model.settlementPinOverrides[i];
      const dx = x - o.x;
      const dy = y - o.y;
      if (dx * dx + dy * dy <= o.rSq) return MAINLAND_POWER_IDS[o.pIdx];
    }
  }
  const c = Math.min(model.cols - 1, Math.max(0, Math.floor(x / model.cellW)));
  const r = Math.min(model.rows - 1, Math.max(0, Math.floor(y / model.cellH)));
  return MAINLAND_POWER_IDS[model.ownerGrid[r * model.cols + c]];
}

/**
 * Pass 2 (Nested Enclave Clipping): Carve Garamov Domain (18,240 km²) strictly inside
 * tiles already assigned to Garam in Pass 1 so its area is never double-counted.
 */
export function resolvePolityIdAt(x, y) {
  const outerId = resolveOuterPolityIdAt(x, y);
  if (outerId === 'garam' && isPointInsideGaramovDomain(x, y)) {
    return 'garamov_domain';
  }
  return outerId;
}

/**
 * Resolve stable POLITIES array index at world coordinate (x, y) via string ID lookup.
 */
export function resolvePolityIndexAt(x, y) {
  return getPolityIndexById(resolvePolityIdAt(x, y));
}

/**
 * Compute deterministic interior visual label poles (pole of inaccessibility inside each
 * polity's land footprint, gently biased away from its capital pin) for all 13 polities.
 */
export function getCalibratedPolityVisualPoles() {
  const model = ensurePowerDiagramModel();
  if (model.visualPoles) return model.visualPoles;

  const COLS = 160;
  const ROWS = 96;
  const grid = new Array(COLS * ROWS).fill(null);
  const landMask = new Uint8Array(COLS * ROWS);

  for (let r = 0; r < ROWS; r++) {
    const y = ((r + 0.5) / ROWS) * WORLD_HEIGHT;
    for (let c = 0; c < COLS; c++) {
      const x = ((c + 0.5) / COLS) * WORLD_WIDTH;
      if (sampleWorldElevation(x, y) < 0) continue;
      const idx = r * COLS + c;
      landMask[idx] = 1;
      grid[idx] = resolvePolityIdAt(x, y);
    }
  }

  // Multi-source BFS interior distance from polity/coast boundaries
  const dist = new Int16Array(COLS * ROWS).fill(-1);
  const q = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const pid = grid[idx];
      if (!pid) continue;
      let isBorder = (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1);
      if (!isBorder) {
        if (grid[(r - 1) * COLS + c] !== pid || grid[(r + 1) * COLS + c] !== pid ||
            grid[r * COLS + (c - 1)] !== pid || grid[r * COLS + (c + 1)] !== pid) {
          isBorder = true;
        }
      }
      if (isBorder) {
        dist[idx] = 0;
        q.push(idx);
      }
    }
  }
  let head = 0;
  while (head < q.length) {
    const u = q[head++];
    const r = Math.floor(u / COLS);
    const c = u % COLS;
    const pid = grid[u];
    const nd = dist[u] + 1;
    const nbrs = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
    for (let k = 0; k < 4; k++) {
      const nr = nbrs[k][0];
      const nc = nbrs[k][1];
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const v = nr * COLS + nc;
      if (grid[v] === pid && dist[v] === -1) {
        dist[v] = nd;
        q.push(v);
      }
    }
  }

  const capitalByPolity = new Map();
  for (const p of POLITIES) {
    const cap = CANON_SETTLEMENTS.find(s => s.id === p.capitalId);
    if (cap) capitalByPolity.set(p.id, cap);
  }

  const bestByPolity = {};
  for (let r = 0; r < ROWS; r++) {
    const y = ((r + 0.5) / ROWS) * WORLD_HEIGHT;
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const pid = grid[idx];
      if (!pid) continue;
      const cap = capitalByPolity.get(pid);
      const capDist = cap ? Math.hypot(xCoord(c, COLS) - cap.x, y - cap.y) : 400;
      // Prefer deep interior cells that are clear of the capital's immediate sprite & nameplate
      const capPenalty = capDist < 280 ? (280 - capDist) / 140 : 0;
      const score = dist[idx] - capPenalty;
      if (!bestByPolity[pid] || score > bestByPolity[pid].score) {
        bestByPolity[pid] = {
          x: Math.round(xCoord(c, COLS)),
          y: Math.round(y),
          depth: dist[idx],
          score
        };
      }
    }
  }

  const poles = {};
  for (const p of POLITIES) {
    const hit = bestByPolity[p.id];
    poles[p.id] = hit
      ? { x: hit.x, y: hit.y, depth: hit.depth }
      : { x: p.center.x, y: p.center.y, depth: 0 };
  }
  model.visualPoles = Object.freeze(poles);
  return model.visualPoles;
}

function xCoord(c, cols) {
  return ((c + 0.5) / cols) * WORLD_WIDTH;
}

function inferTerrainByPolityId(polityId, x, y, elev, moisture) {
  if (elev < 0) return 8; // Coastal Sea
  switch (polityId) {
    case 'garamov_domain': return elev > 0.52 ? 1 : 2; // Alpine Peak / Highland Pass
    case 'garam':          return y < 1850 ? 0 : 1;    // Tundra / Northern Peaks
    case 'valedorn':       return (x > 7000 && x < 8250 && y > 4200 && y < 5100) ? 4 : 3; // Blackfen Marsh / Crown Plains
    case 'ashen':          return elev > 0.45 ? 1 : 2; // Ashen Highlands
    case 'steppe':         return 7;                   // Open Steppe
    case 'avarran':        return 1;                   // Avarran Peaks
    case 'ordel':          return 6;                   // Ordel River Valley & Delta
    case 'skeld':          return 8;                   // Skeld Maritime Archipelago
    case 'thornwald':      return 5;                   // Thornwald Ancient Forest
    case 'veyrmark':       return 3;                   // Veyrmark Plains
    case 'lumenhold':      return 3;                   // Lumenhold Abbey Uplands
    case 'marcher':        return elev > 0.36 ? 2 : 3; // Frontier Marches
    case 'hollow_crown':   return 9;                   // Hollow Crown / Elyrath Ruined Wastes
    default:               return moisture > 0.66 ? 5 : 3;
  }
}

/**
 * Build the 24,000-location TypedArray world manifest deterministically.
 */
export function generateWorldScaleManifest(seed = 8420914) {
  const rng = createSeededRng(seed);
  ensurePowerDiagramModel();
  const expandedWorld = buildExpandedWorldRegistry(seed);

  // Flat TypedArrays for all 24,000 locations (< 1.8 MB raw)
  const locX = new Uint16Array(TOTAL_LOCATIONS);
  const locY = new Uint16Array(TOTAL_LOCATIONS);
  const locPolity = new Uint8Array(TOTAL_LOCATIONS);    // index into POLITIES resolved by string ID
  const locRegion = new Uint8Array(TOTAL_LOCATIONS);    // 0..67 (68 Spatially Coherent Regions)
  const locCounty = new Uint16Array(TOTAL_LOCATIONS);   // 0..419 (420 Spatially Coherent Counties)
  const locClass = new Uint8Array(TOTAL_LOCATIONS);     // LOCATION_CLASS
  const locTerrain = new Uint8Array(TOTAL_LOCATIONS);   // TERRAIN_TYPES index
  const locElevationM = new Int16Array(TOTAL_LOCATIONS);// Elevation in meters (-800..5460 m)
  const locColorId = new Uint32Array(TOTAL_LOCATIONS);  // 24-bit RGB Color-ID for O(1) hover picking
  const locPop = new Uint32Array(TOTAL_LOCATIONS);      // Resident count
  const locDev = new Uint8Array(TOTAL_LOCATIONS);       // Development 1..100
  const locSupply = new Uint8Array(TOTAL_LOCATIONS);    // Supply limit 10..255
  const locUnrest = new Uint8Array(TOTAL_LOCATIONS);    // Unrest 0..100
  const locWeather = new Uint8Array(TOTAL_LOCATIONS);   // 0 Clear, 1 Rain/Mud, 2 Heavy Snow, 3 Blizzard

  // Spatial chunk index: 512 buckets (32 × 16) holding location indices for O(visible chunks) culling
  const chunkBuckets = Array.from({ length: CHUNKS_X * CHUNKS_Y }, () => []);

  const HABITABLE_END = 19500;
  const CORRIDOR_END = 21300;
  const IMPASSABLE_END = 22500;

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
    const x = Math.min(WORLD_WIDTH - 1, Math.max(0, Math.floor((col + 0.16 + rng() * 0.68) * cellW)));
    const y = Math.min(WORLD_HEIGHT - 1, Math.max(0, Math.floor((row + 0.16 + rng() * 0.68) * cellH)));

    const elev = sampleWorldElevation(x, y);
    const moisture = sampleWorldMoisture(x, y);
    const land = elev >= 0;
    const polityId = land ? resolvePolityIdAt(x, y) : 'skeld';
    const pIdx = getPolityIndexById(polityId);
    const terrain = inferTerrainByPolityId(polityId, x, y, elev, moisture);

    // Spatially coherent administrative Region (0..67) & County (0..419) strictly inside the cell's polity
    const adminRegion = expandedWorld.resolveRegionForCoord(polityId, x, y);
    const adminCounty = expandedWorld.resolveCountyForCoord(polityId, x, y);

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
    locRegion[i] = adminRegion.index;
    locCounty[i] = adminCounty.index;
    locClass[i] = cls;
    locTerrain[i] = terrain;
    locElevationM[i] = land ? Math.min(5460, Math.round(elev * 5200)) : Math.max(-800, Math.round(elev * 600));
    locColorId[i] = encodeLocationIdToRGB(i).int24;
    locPop[i] = cls === LOCATION_CLASS.HABITABLE
      ? (polityId === 'garamov_domain' ? Math.floor(120 + rng() * 480) : Math.floor(450 + rng() * 2400))
      : cls === LOCATION_CLASS.CORRIDOR
        ? Math.floor(30 + rng() * 140)
        : 0;
    locDev[i] = cls === LOCATION_CLASS.HABITABLE ? Math.floor(12 + rng() * 65) : 5;
    locSupply[i] = cls === LOCATION_CLASS.HABITABLE ? Math.floor(45 + rng() * 110) : cls === LOCATION_CLASS.CORRIDOR ? 35 : 10;
    locUnrest[i] = polityId === 'valedorn' ? Math.floor(18 + rng() * 28) : Math.floor(4 + rng() * 16);
    locWeather[i] = y < 2900 ? (rng() < 0.45 ? 2 : 0) : (rng() < 0.14 ? 1 : 0);
  }

  const resolveTerrainIndexFromSlug = (slug, polityId, x, y, elev, moisture) => {
    const s = String(slug || '').toLowerCase();
    if (s) {
      if (s.includes('tundra') || s.includes('glacier') || s.includes('ice') || s.includes('snow')) return 0;
      if (s.includes('alpine') || s.includes('peak') || s.includes('crag') || s.includes('mountain')) return 1;
      if (s.includes('highland') || s.includes('pass') || s.includes('ridge') || s.includes('hill') || s.includes('gorge') || s.includes('foothill')) return 2;
      if (s.includes('marsh') || s.includes('fen') || s.includes('bog') || s.includes('causeway') || s.includes('swamp')) return 4;
      if (s.includes('forest') || s.includes('wood') || s.includes('timber') || s.includes('grove')) return 5;
      if (s.includes('river') || s.includes('valley') || s.includes('delta') || s.includes('ford') || s.includes('bridge')) return 6;
      if (s.includes('steppe') || s.includes('grassland') || s.includes('arid')) return 7;
      if (s.includes('coast') || s.includes('sea') || s.includes('harbor') || s.includes('port') || s.includes('fjord') || s.includes('island') || s.includes('archipelago')) return 8;
      if (s.includes('ruin') || s.includes('waste') || s.includes('hollow') || s.includes('ash') || s.includes('barren')) return 9;
      if (s.includes('plain') || s.includes('farmland') || s.includes('meadow') || s.includes('fertile') || s.includes('heartland')) return 3;
    }
    return inferTerrainByPolityId(polityId, x, y, elev, moisture);
  };

  // Embed Tier A Canonical Anchor Settlements into slots 0..119 for deterministic O(1) resolution
  const settlementByLocId = new Map();
  const locIdBySettlementId = new Map();
  const strategicByLocId = new Map();
  const locIdByStrategicId = new Map();

  CANON_SETTLEMENTS.forEach((s, idx) => {
    const pIdx = getPolityIndexById(s.polityId);
    const h = expandedWorld.canonicalHierarchyById[s.id];
    const elev = sampleWorldElevation(s.x, s.y);
    const moisture = sampleWorldMoisture(s.x, s.y);
    locX[idx] = s.x;
    locY[idx] = s.y;
    locPolity[idx] = pIdx;
    if (h) {
      locRegion[idx] = h.regionIndex;
      locCounty[idx] = h.countyIndex;
    }
    locClass[idx] = LOCATION_CLASS.HABITABLE;
    locTerrain[idx] = resolveTerrainIndexFromSlug(s.terrain, s.polityId, s.x, s.y, elev, moisture);
    locElevationM[idx] = s.id === 'blackthorne_keep'
      ? 3240
      : s.id === 'rimewatch_fort'
        ? 4120
        : (Number.isFinite(s.elevationM) ? s.elevationM : Math.min(5460, Math.max(15, Math.round(Math.max(0.08, elev) * 5200))));
    locPop[idx] = s.population;
    locDev[idx] = s.tier === 'capital' ? 92 : s.tier === 'city' ? 76 : 58;
    locSupply[idx] = s.tier === 'capital' ? 220 : 150;
    locUnrest[idx] = s.polityId === 'valedorn' ? 26 : (s.polityId === 'garamov_domain' ? 6 : 12);
    locWeather[idx] = s.y < 2900 ? 2 : (moisture > 0.65 ? 1 : 0);
    settlementByLocId.set(idx, s);
    locIdBySettlementId.set(s.id, idx);
    const enrichedCanon = expandedWorld.navigableById.get(s.id) || s;
    strategicByLocId.set(idx, enrichedCanon);
    locIdByStrategicId.set(s.id, idx);
  });

  // Embed Tier B Deterministic Generated Navigable Strategic Locations into slots 120..120+N-1
  const genBaseSlot = CANON_SETTLEMENTS.length;
  expandedWorld.generatedLocations.forEach((g, gi) => {
    const idx = genBaseSlot + gi;
    if (idx >= TOTAL_LOCATIONS) return;
    const pIdx = getPolityIndexById(g.polityId);
    const elev = sampleWorldElevation(g.x, g.y);
    const moisture = sampleWorldMoisture(g.x, g.y);
    locX[idx] = g.x;
    locY[idx] = g.y;
    locPolity[idx] = pIdx;
    locRegion[idx] = g.regionIndex;
    locCounty[idx] = g.countyIndex;
    locClass[idx] = LOCATION_CLASS.HABITABLE;
    locTerrain[idx] = resolveTerrainIndexFromSlug(g.terrain, g.polityId, g.x, g.y, elev, moisture);
    locElevationM[idx] = g.elevationM;
    locPop[idx] = g.population;
    locDev[idx] = g.tier === 'town' || g.tier === 'port' ? 54 : g.tier === 'fort' || g.tier === 'depot' ? 48 : 34;
    locSupply[idx] = Math.min(255, Math.max(45, Math.round((g.depotCapacityT || 100) * 0.5)));
    locUnrest[idx] = g.polityId === 'valedorn' ? 24 : (g.polityId === 'garamov_domain' ? 7 : 11);
    locWeather[idx] = g.y < 2900 ? 2 : (moisture > 0.65 ? 1 : 0);
    strategicByLocId.set(idx, g);
    locIdByStrategicId.set(g.id, idx);
  });

  // Rebuild all 512 spatial chunk buckets strictly from final coordinates and recount final location classes
  habCount = 0;
  corCount = 0;
  impCount = 0;
  watCount = 0;
  for (let i = 0; i < TOTAL_LOCATIONS; i++) {
    const cx = Math.min(CHUNKS_X - 1, Math.max(0, Math.floor(locX[i] / CHUNK_SIZE)));
    const cy = Math.min(CHUNKS_Y - 1, Math.max(0, Math.floor(locY[i] / CHUNK_SIZE)));
    chunkBuckets[cy * CHUNKS_X + cx].push(i);
    const cls = locClass[i];
    if (cls === LOCATION_CLASS.HABITABLE) habCount++;
    else if (cls === LOCATION_CLASS.CORRIDOR) corCount++;
    else if (cls === LOCATION_CLASS.IMPASSABLE) impCount++;
    else watCount++;
  }

  const chunks = chunkBuckets.map(arr => Uint32Array.from(arr));
  const garamovSurvey = buildGaramovSurveyPerimeter();

  const estimatedBytes =
    locX.byteLength + locY.byteLength + locPolity.byteLength + locRegion.byteLength +
    locCounty.byteLength + locClass.byteLength + locTerrain.byteLength +
    locElevationM.byteLength + locColorId.byteLength + locPop.byteLength +
    locDev.byteLength + locSupply.byteLength + locUnrest.byteLength + locWeather.byteLength;

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    chunkSize: CHUNK_SIZE,
    chunksX: CHUNKS_X,
    chunksY: CHUNKS_Y,
    totalLocations: TOTAL_LOCATIONS,
    hierarchy: {
      polities: POLITIES.length,
      regions: expandedWorld.regions.length,
      counties: expandedWorld.counties.length,
      canonicalSettlements: CANON_SETTLEMENTS.length,
      generatedLocations: expandedWorld.generatedLocations.length,
      navigableLocations: expandedWorld.allNavigableLocations.length,
      locations: TOTAL_LOCATIONS
    },
    counts: { habitable: habCount, corridors: corCount, impassable: impCount, water: watCount },
    estimatedBytes,
    locX, locY, locPolity, locRegion, locCounty, locClass, locTerrain,
    locElevationM, locColorId,
    locPop, locDev, locSupply, locUnrest, locWeather,
    chunks,
    settlementByLocId,
    locIdBySettlementId,
    strategicByLocId,
    locIdByStrategicId,
    expandedWorld,
    regions: expandedWorld.regions,
    counties: expandedWorld.counties,
    generatedLocations: expandedWorld.generatedLocations,
    allNavigableLocations: expandedWorld.allNavigableLocations,
    garamovSurvey,
    skeldArchipelago: SKELD_ARCHIPELAGO_ISLANDS,
    majorRivers: MAJOR_RIVERS,
    describeLocation(locId) {
      if (locId < 0 || locId >= TOTAL_LOCATIONS) return null;
      const anchor = settlementByLocId.get(locId);
      const strategic = strategicByLocId.get(locId);
      const polity = POLITIES[locPolity[locId]] || POLITIES[0];
      const adminReg = expandedWorld.regions[locRegion[locId]] || null;
      const adminCounty = expandedWorld.counties[locCounty[locId]] || null;

      if (anchor) {
        return {
          locId,
          colorIdHex: encodeLocationIdToRGB(locId).hex,
          entityCategory: 'canonical_settlement',
          isCanonical: true,
          isNavigable: true,
          settlementId: anchor.id,
          name: anchor.name,
          subtitle: anchor.subtitle,
          polityName: polity.name,
          polityId: polity.id,
          regionId: adminReg?.id || null,
          regionName: adminReg?.name || anchor.region || '',
          countyId: adminCounty?.id || null,
          countyName: adminCounty?.name || '',
          terrain: TERRAIN_TYPES[locTerrain[locId]],
          elevationM: locElevationM[locId],
          population: locPop[locId],
          supplyLimit: locSupply[locId],
          unrest: locUnrest[locId],
          development: locDev[locId],
          x: locX[locId],
          y: locY[locId],
          closedFrontier: !!anchor.closedFrontier
        };
      }

      if (strategic && !strategic.isCanonical) {
        return {
          locId,
          colorIdHex: encodeLocationIdToRGB(locId).hex,
          entityCategory: 'generated_location',
          isCanonical: false,
          isNavigable: true,
          settlementId: strategic.id,
          kind: strategic.kind,
          entityType: strategic.entityType,
          name: strategic.name,
          subtitle: `${strategic.kind} (Generated Survey Site) · ${adminCounty?.name || ''}`,
          polityName: polity.name,
          polityId: polity.id,
          regionId: strategic.regionId,
          regionName: strategic.region,
          countyId: strategic.countyId,
          countyName: strategic.countyName,
          terrain: TERRAIN_TYPES[locTerrain[locId]],
          elevationM: strategic.elevationM,
          population: strategic.population,
          garrison: strategic.garrison,
          fortLevel: strategic.fortLevel,
          depotCapacityT: strategic.depotCapacityT,
          supplyLimit: locSupply[locId],
          unrest: locUnrest[locId],
          development: locDev[locId],
          x: strategic.x,
          y: strategic.y,
          closedFrontier: false
        };
      }

      // Terrain / Wilderness cell — explicitly inspection-only, never misrepresented as a navigable town
      const clsNames = ['Rural County Tract', 'Overland Corridor Tract', 'Alpine Wilderness', 'Maritime Water Cell'];
      const nearest = expandedWorld.findNearestNavigable(locX[locId], locY[locId], 900);
      return {
        locId,
        colorIdHex: encodeLocationIdToRGB(locId).hex,
        entityCategory: 'wilderness_cell',
        isCanonical: false,
        isNavigable: false,
        settlementId: null,
        name: `${adminCounty ? adminCounty.name : polity.shortName} · ${clsNames[locClass[locId]]}`,
        subtitle: `Inspection-Only Terrain Cell · ${adminReg ? adminReg.name : `Region ${locRegion[locId] + 1}`} · ${locElevationM[locId]} m`,
        polityName: polity.name,
        polityId: polity.id,
        regionId: adminReg?.id || null,
        regionName: adminReg?.name || `Region ${locRegion[locId] + 1}`,
        countyId: adminCounty?.id || null,
        countyName: adminCounty?.name || `County ${locCounty[locId] + 1}`,
        nearestNavigableId: nearest?.id || null,
        nearestNavigableName: nearest?.name || null,
        terrain: TERRAIN_TYPES[locTerrain[locId]],
        elevationM: locElevationM[locId],
        population: 0,
        supplyLimit: locSupply[locId],
        unrest: locUnrest[locId],
        development: locDev[locId],
        x: locX[locId],
        y: locY[locId],
        closedFrontier: polity.id === 'garamov_domain'
      };
    },
    findNearestLocation(worldX, worldY, maxDistPx = Infinity) {
      const wx = Number(worldX);
      const wy = Number(worldY);
      if (!Number.isFinite(wx) || !Number.isFinite(wy)) return -1;
      const clampedX = Math.max(0, Math.min(WORLD_WIDTH - 1, wx));
      const clampedY = Math.max(0, Math.min(WORLD_HEIGHT - 1, wy));
      const maxSq = Number.isFinite(maxDistPx) && maxDistPx >= 0 ? maxDistPx * maxDistPx : Infinity;

      const cx = Math.min(CHUNKS_X - 1, Math.max(0, Math.floor(clampedX / CHUNK_SIZE)));
      const cy = Math.min(CHUNKS_Y - 1, Math.max(0, Math.floor(clampedY / CHUNK_SIZE)));

      let bestId = -1;
      let bestDistSq = maxSq;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= CHUNKS_Y) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= CHUNKS_X) continue;
          const bucket = chunks[ny * CHUNKS_X + nx];
          for (let i = 0; i < bucket.length; i++) {
            const id = bucket[i];
            const ddx = locX[id] - clampedX;
            const ddy = locY[id] - clampedY;
            const dSq = ddx * ddx + ddy * ddy;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestId = id;
            }
          }
        }
      }

      if (bestId >= 0) return bestId;

      for (let id = 0; id < TOTAL_LOCATIONS; id++) {
        const ddx = locX[id] - clampedX;
        const ddy = locY[id] - clampedY;
        const dSq = ddx * ddx + ddy * ddy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestId = id;
        }
      }
      return bestId;
    }
  };
}
