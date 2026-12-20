/**
 * Continental World Expansion Engine (Pure 2D · Deterministic · Zero Runtime Dependencies)
 *
 * Transforms the strategic world from 120 canonical settlements + 190 corridors into a
 * true continental theatre (~1,080 navigable strategic locations + ~1,800+ validated routes)
 * backed by a spatially coherent 4-tier administrative hierarchy:
 *
 *   Polity (13) → Administrative Region (68) → County (420) → Strategic Location / Holding (~1,080)
 *
 * Canon Preservation Guarantees:
 *   1. All 120 canonical settlements retain exact IDs, names, coordinates, population, and lore.
 *   2. Zero generated settlements are placed inside the 18,240 km² Garamov Domain enclave,
 *      preserving its exact canonical survey (31,600 residents, 5 urban centres, 18 villages,
 *      12 hamlets, 7 estates, 9 mines, 2 quarries, 565.0 km closed frontier).
 *   3. Every generated strategic location is explicitly marked `isCanonical: false`,
 *      `canonStatus: 'GENERATED'`, and `isNavigable: true`, with deterministic stable IDs.
 *   4. All 113 gazetteer region strings are reconciled to the 68 spatial administrative regions.
 *   5. No generated road edge ever penetrates `isDomainInterior` (Closed-Frontier Law preserved).
 */

import { POLITIES, CANON_SETTLEMENTS } from './canon-data.js';
import { GAZETTEER_ROUTES, GAZETTEER_ROUTE_NETWORKS } from './world-gazetteer.js';

const MINOR_PATH_NETWORK = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'borderland_minor_paths');
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  MAJOR_RIVERS,
  getSubdividedMajorRivers,
  createSeededRng,
  isLandCoordinate,
  sampleWorldElevation,
  sampleWorldMoisture,
  resolvePolityIdAt,
  isInsideGaramovEnclave,
  isSkeldMaritimeZone,
  isHollowCrownIsland
} from './world-scale-manifest.js';

const COASTAL_SUFFIX_RE = /^(anchorage|haven|landing|dock|quay|cove|fjord|boom|skerry|bay)$/i;
const RIVER_SUFFIX_RE = /^(ford|bridge|ferry|sluice|weir|crossing)$/i;
const SAFE_LAND_FALLBACK_SUFFIXES = Object.freeze(['stead', 'wick', 'watch', 'hold', 'vale', 'croft', 'crag', 'hall']);

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq <= 0.0001 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
}

export function nearestMajorRiverInfo(x, y) {
  let bestDist = Infinity;
  let riverId = null;
  let bestPt = null;
  const rivers = getSubdividedMajorRivers();
  for (let ri = 0; ri < rivers.length; ri++) {
    const pts = rivers[ri].points;
    if (!pts || pts.length < 2) continue;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0x = pts[i].x ?? pts[i][0];
      const p0y = pts[i].y ?? pts[i][1];
      const p1x = pts[i + 1].x ?? pts[i + 1][0];
      const p1y = pts[i + 1].y ?? pts[i + 1][1];
      const hit = closestPointOnSegment(x, y, p0x, p0y, p1x, p1y);
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        riverId = rivers[ri].id;
        bestPt = hit;
      }
    }
  }
  let rawDist = Infinity;
  for (let ri = 0; ri < MAJOR_RIVERS.length; ri++) {
    const pts = MAJOR_RIVERS[ri].points;
    if (!pts || pts.length < 2) continue;
    for (let i = 0; i < pts.length - 1; i++) {
      const hit = closestPointOnSegment(x, y, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      if (hit.dist < rawDist) rawDist = hit.dist;
    }
  }
  const riverAngleDeg = bestPt && bestDist > 0.5
    ? Math.round((Math.atan2(bestPt.y - y, bestPt.x - x) * 180) / Math.PI)
    : 0;
  return { dist: Math.max(bestDist, rawDist), subdividedDist: bestDist, rawDist, riverId, riverAngleDeg, closestPoint: bestPt };
}

/**
 * Pure geographic, architectural-footprint, and directional-hydrology validator
 * shared by scripts/validate-world-canon.mjs and regression tests.
 */
export function validateStrategicLocationGeography(s) {
  const errors = [];
  if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y)) {
    return { valid: false, errors: ['Missing valid numeric coordinates'] };
  }
  const isCanon = s.isCanonical !== false;
  const terr = String(s.terrain || '').toLowerCase();
  const nm = String(s.name || '').toLowerCase();

  // 1. Land anchor & architecture-aware 3x3 footprint
  if (!isLandCoordinate(s.x, s.y)) {
    errors.push(`Anchor (${s.x},${s.y}) sits in open water`);
  }
  const isWaterfront = Boolean(
    s.isPort ||
    s.tier === 'port' ||
    terr.includes('coastal') ||
    terr.includes('harb') ||
    terr.includes('sea_cliff') ||
    terr === 'port' ||
    terr === 'archipelago'
  );
  let landCount = 0;
  for (let dx = -18; dx <= 18; dx += 18) {
    for (let dy = -18; dy <= 18; dy += 18) {
      if (isLandCoordinate(s.x + dx, s.y + dy)) landCount++;
    }
  }
  const minSolid = isWaterfront ? 4 : 7;
  if (landCount < minSolid) {
    errors.push(`Weak architectural footprint (${landCount}/9 land samples; need >=${minSolid})`);
  }

  // 2. River & coastal port hydrology + directional water orientation
  const riverInfo = nearestMajorRiverInfo(s.x, s.y);
  const findNearestSeaDist = (maxR = 60) => {
    for (let r = 4; r <= maxR; r += 4) {
      for (let i = 0; i < 24; i++) {
        const th = (i / 24) * Math.PI * 2;
        if (!isLandCoordinate(s.x + Math.cos(th) * r, s.y + Math.sin(th) * r)) return r;
      }
    }
    return Infinity;
  };

  if (terr === 'river_port') {
    const maxRivPort = isCanon ? 60 : 34;
    if (riverInfo.dist > maxRivPort) {
      errors.push(`river_port too far from subdivided major river (${riverInfo.dist.toFixed(1)}px > ${maxRivPort}px)`);
    }
    if (s.waterAngleDeg != null && riverInfo.dist > 4) {
      let diff = Math.abs((((s.waterAngleDeg - riverInfo.riverAngleDeg) % 360) + 540) % 360 - 180);
      if (diff > 55) {
        errors.push(`river_port waterAngleDeg (${s.waterAngleDeg}°) misaligned with river channel (${riverInfo.riverAngleDeg}°)`);
      }
    }
  } else if (
    terr === 'coastal' || terr === 'coastal_port' || terr === 'harbour_coast' ||
    terr === 'port' || terr === 'harbor' || s.tier === 'port' ||
    (!isCanon && /(harbor|haven|quay|dockyard|landing|cove|sound)\b/.test(nm))
  ) {
    const maxSeaDist = isCanon ? 48 : 42;
    const maxRivDist = isCanon ? 48 : 34;
    const cd = findNearestSeaDist(maxSeaDist);
    if (cd > maxSeaDist && riverInfo.dist > maxRivDist) {
      errors.push(`Port/harbor missing adjacent sea (>${maxSeaDist}px) or river (${riverInfo.dist.toFixed(0)}px)`);
    }
    if (!isCanon && cd <= maxSeaDist) {
      const portElev = sampleWorldElevation(s.x, s.y);
      if (portElev > 0.13) {
        errors.push(`Coastal port sits on elevated inland ridge (elev=${portElev.toFixed(3)} > 0.13)`);
      }
    }
    if (s.waterAngleDeg != null && cd <= maxSeaDist) {
      let hitsSea = false;
      const baseRad = (s.waterAngleDeg * Math.PI) / 180;
      for (const offsetDeg of [0, -18, 18, -32, 32]) {
        const rad = baseRad + (offsetDeg * Math.PI) / 180;
        for (let dist = 8; dist <= 96; dist += 8) {
          if (sampleWorldElevation(s.x + Math.cos(rad) * dist, s.y + Math.sin(rad) * dist) < -0.005) {
            hitsSea = true;
            break;
          }
        }
        if (hitsSea) break;
      }
      if (!hitsSea) {
        errors.push(`Sea port waterAngleDeg (${s.waterAngleDeg}°) does not face open sea`);
      }
    }
  }

  // 3. Explicit river crossing / bridge / ford / ferry validation (both canonical AND generated)
  // Distinguishes true river spans/fords/ferries (must sit on a subdivided major river)
  // from canonical border/gorge/strait chokepoints whose tier='crossing' denotes a road/frontier transit point.
  const isPassOrStrait = terr === 'alpine_pass' || terr === 'cliff_pass' || terr === 'sea_cliff_fort' || /(pass|gap|notch|stair|gorge|light|inn)\b/.test(nm);
  const isRiverCrossingName = /(bridge|ford|ferry|sluice|weir)\b/.test(nm) || (!isCanon && /\bcrossing\b/.test(nm) && !isPassOrStrait);
  const isRiverCrossingTerrain = terr.includes('bridge') || terr.includes('river_crossing') || terr.includes('ford');
  const isGeneratedRiverCrossing = !isCanon && s.tier === 'crossing' && !isPassOrStrait;
  const isRiverCrossing = isRiverCrossingName || isRiverCrossingTerrain || isGeneratedRiverCrossing;
  if (isRiverCrossing) {
    const maxRiverDist = isCanon ? 85 : 34;
    if (riverInfo.dist > maxRiverDist) {
      errors.push(`River bridge/ford/crossing missing major river (${riverInfo.dist.toFixed(1)}px > ${maxRiverDist}px)`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    riverDistPx: riverInfo.dist,
    crossingClassification: isRiverCrossing ? 'river_crossing' : (s.tier === 'crossing' || s.isCrossing ? 'frontier_or_pass_crossing' : 'none')
  };
}

function getCoastalShoreInfo(x, y) {
  const radii = [12, 20, 28, 38];
  for (let ri = 0; ri < radii.length; ri++) {
    const rad = radii[ri];
    for (let k = 0; k < 20; k++) {
      const ang = (k / 20) * Math.PI * 2;
      const nx = x + Math.cos(ang) * rad;
      const ny = y + Math.sin(ang) * rad;
      if (nx < 0 || nx >= WORLD_WIDTH || ny < 0 || ny >= WORLD_HEIGHT) continue;
      if (sampleWorldElevation(nx, ny) < -0.005) {
        return { isSeaCoast: true, waterDistPx: rad, waterAngleDeg: Math.round((ang * 180) / Math.PI) };
      }
    }
  }
  return { isSeaCoast: false, waterDistPx: Infinity, waterAngleDeg: null };
}

function hasSolidLandFootprint(x, y, halfBox = 28) {
  for (let dx = -halfBox; dx <= halfBox; dx += halfBox) {
    for (let dy = -halfBox; dy <= halfBox; dy += halfBox) {
      if (sampleWorldElevation(x + dx, y + dy) < 0.005) return false;
    }
  }
  return true;
}

export const EXPANSION_DEFAULT_SEED = 8420914;
export const KM_PER_WORLD_PX = 0.28; // Calibrated continental scale (~4,580 km E–W × ~2,290 km N–S)

// Exact 68-region allocation across the 13 authoritative polities (sum = 68)
const REGION_QUOTA_BY_POLITY = Object.freeze({
  steppe:         10,
  ashen:          10,
  garam:           8,
  ordel:           8,
  thornwald:       7,
  avarran:         6,
  skeld:           5,
  valedorn:        4,
  marcher:         3,
  veyrmark:        2,
  garamov_domain:  2, // North/South administrative sheets inside the 7-sector survey
  lumenhold:       1,
  hollow_crown:    2
});

// Exact 420-county allocation across the 13 polities (sum = 420)
const COUNTY_QUOTA_BY_POLITY = Object.freeze({
  steppe:         70,
  ashen:          68,
  garam:          54,
  ordel:          52,
  thornwald:      44,
  avarran:        38,
  skeld:          28,
  valedorn:       22,
  marcher:        16,
  veyrmark:       10,
  garamov_domain:  7, // Mirrors the 7 canonical Domain survey sectors
  lumenhold:       5,
  hollow_crown:    6
});

// Deterministic generated navigable strategic sites per outer polity (sum = 960; total navigable = 120 + 960 = 1,080)
// Garamov Domain is strictly 0 so canonical survey & 31,600 population register are never contradicted.
const GENERATED_SITE_QUOTA_BY_POLITY = Object.freeze({
  steppe:         170,
  ashen:          165,
  garam:          125,
  ordel:          125,
  thornwald:      105,
  avarran:         85,
  skeld:           65,
  valedorn:        42,
  marcher:         32,
  veyrmark:        20,
  lumenhold:       12,
  hollow_crown:    14,
  garamov_domain:   0
});

// Authentic polity-specific cultural naming roots & geographical descriptors
const POLITY_NAMING_PALETTE = Object.freeze({
  garam: {
    regionPrefixes: ['Frostmarch', 'Rimevale', 'Wolfcrag', 'Boreal', 'Icefang', 'Northpine', 'Sledgemoor', 'Stormfell'],
    roots: ['Rime', 'Frost', 'Keld', 'Wulf', 'Skar', 'Garr', 'Bram', 'Kold', 'Torn', 'Varn', 'Hald', 'Drak', 'Sled', 'Iron', 'Bore', 'Grim'],
    suffixes: ['wick', 'holm', 'ford', 'watch', 'stead', 'dale', 'crag', 'haven', 'hall', 'moor', 'fell', 'burn']
  },
  ashen: {
    regionPrefixes: ['Cindervale', 'Aurevan', 'Varkhan', 'Obsidian', 'Ashmark', 'Furnace', 'Porphyry', 'Sunscorch', 'Brimstone', 'Pyreland'],
    roots: ['Aure', 'Vark', 'Qadr', 'Sera', 'Cind', 'Pyre', 'Mahl', 'Khar', 'Vael', 'Oryn', 'Zhal', 'Tars', 'Solv', 'Brim', 'Osid', 'Kael'],
    suffixes: ['is', 'an', 'mere', 'gate', 'spire', 'bastion', 'works', 'hold', 'cistern', 'hearth', 'ridge', 'ford']
  },
  steppe: {
    regionPrefixes: ['Tengir', 'Khagan', 'Red-Grass', 'Windsteppe', 'Kurgan', 'Altan', 'Sable', 'Ordu', 'Khasar', 'Horseplain'],
    roots: ['Teng', 'Arsl', 'Khas', 'Tuma', 'Batu', 'Altan', 'Qara', 'Ordu', 'Syr', 'Kurg', 'Boz', 'Yurt', 'Noga', 'Zol', 'Kyp', 'Tash'],
    suffixes: ['camp', 'well', 'steppe', 'kurgan', 'pasture', 'crossing', 'post', 'ford', 'basin', 'bend', 'watch', 'stand']
  },
  ordel: {
    regionPrefixes: ['Tiravel', 'Sluiceland', 'Reeddelta', 'Bargeway', 'Ordelbank', 'Oarsreach', 'Millwater', 'Estuary'],
    roots: ['Tira', 'Orde', 'Bell', 'Rive', 'Dain', 'Vell', 'Sluic', 'Barg', 'Reed', 'Mire', 'Loch', 'Fenn', 'Oars', 'Trou', 'Weir', 'Cove'],
    suffixes: ['landing', 'sluice', 'ferry', 'dock', 'quay', 'reach', 'mill', 'bank', 'haven', 'marsh', 'ford', 'market']
  },
  thornwald: {
    regionPrefixes: ['Stagwood', 'Thornreach', 'Deepbough', 'Bramble', 'Hartvale', 'Elderbark', 'Mosscroft'],
    roots: ['Thorn', 'Mael', 'Hart', 'Bram', 'Alder', 'Oaken', 'Fern', 'Moss', 'Briar', 'Garr', 'Riven', 'Yew', 'Bark', 'Larch', 'Stag', 'Dell'],
    suffixes: ['glade', 'holt', 'hollow', 'stead', 'watch', 'bridge', 'mill', 'croft', 'chase', 'lodge', 'ford', 'clearing']
  },
  avarran: {
    regionPrefixes: ['Falcrest', 'Eyrie', 'Passchain', 'Highridge', 'Windspur', 'Skycrag'],
    roots: ['Falc', 'Ysel', 'Cael', 'Vard', 'Crag', 'Spur', 'Eyri', 'Avar', 'Ledge', 'Gale', 'Peak', 'Clif', 'Scaf', 'Ston', 'Hawk', 'Tor'],
    suffixes: ['eyrie', 'pass', 'watch', 'ledge', 'citadel', 'step', 'tower', 'bridge', 'switchback', 'bastion', 'hold', 'beacon']
  },
  skeld: {
    regionPrefixes: ['Krakenreach', 'Saltfang', 'Greywake', 'Skerrymarch', 'Ironfjord'],
    roots: ['Skel', 'Haak', 'Ysra', 'Krake', 'Salt', 'Wake', 'Reef', 'Sker', 'Fjord', 'Keel', 'Gale', 'Brin', 'Hald', 'Oar', 'Helm', 'Tide'],
    suffixes: ['anchorage', 'wick', 'holm', 'fjord', 'haven', 'skerry', 'light', 'landing', 'boom', 'quay', 'cove', 'watch']
  },
  valedorn: {
    regionPrefixes: ['Crownvale', 'Goldreach', 'Lionmarch', 'Blackfen'],
    roots: ['Vale', 'Aldr', 'Isol', 'Gold', 'Lions', 'Crown', 'Marl', 'Wycl', 'Edr', 'Solm', 'Rode', 'High', 'Rose', 'Fair', 'West', 'Bell'],
    suffixes: ['shire', 'ford', 'bridge', 'market', 'abbey', 'granary', 'cross', 'manor', 'stead', 'gate', 'watch', 'toll']
  },
  marcher: {
    regionPrefixes: ['Ashbourne March', 'Vukovic River-March', 'Thornwall Border'],
    roots: ['Ashb', 'Vuko', 'March', 'Bord', 'Wycl', 'Iron', 'Crag', 'Dusk', 'Pell', 'Hale', 'Vane', 'Marr'],
    suffixes: ['keep', 'watch', 'march', 'ward', 'bastion', 'bridge', 'post', 'ford', 'gate', 'beacon']
  },
  veyrmark: {
    regionPrefixes: ['Silvercross Vale', 'Neutral Scale-Reach'],
    roots: ['Silv', 'Othm', 'Veyr', 'Scal', 'Mint', 'Fair', 'Weig', 'Toll', 'Balan', 'Cross'],
    suffixes: ['cross', 'exchange', 'waystation', 'tollhouse', 'ford', 'hall', 'yard', 'stead']
  },
  lumenhold: {
    regionPrefixes: ['Lantern Uplands'],
    roots: ['Lume', 'Aure', 'Lant', 'Sanc', 'Vesp', 'Chant', 'Cens', 'Gild'],
    suffixes: ['abbey', 'priory', 'sanctuary', 'hermitage', 'chapel', 'glebe', 'cloister', 'hospitium']
  },
  hollow_crown: {
    regionPrefixes: ['Shattered Basin', 'Obsidian Shore'],
    roots: ['Elyr', 'Vhal', 'Pale', 'Shat', 'Cind', 'Mour', 'Blea', 'Obsi', 'Ashe', 'Ruin'],
    suffixes: ['cairn', 'vault', 'causeway', 'ruin', 'redoubt', 'pillar', 'chasm', 'watch']
  },
  garamov_domain: {
    regionPrefixes: ['Northern Alpine Survey', 'Southern Frostgate Survey'],
    roots: ['Black', 'Frost', 'Grim', 'Rime', 'Slate'],
    suffixes: ['vale', 'reach', 'sector']
  }
});

const SITE_KIND_SPECS = Object.freeze({
  town: {
    label: 'Market Town',
    tier: 'town',
    kind: 'Market Town',
    economicRole: 'trade_relay',
    fortRange: [1, 2],
    popRange: [1400, 4200],
    garrisonRange: [60, 180],
    depotCapacityT: 260,
    infrastructure: 'Regional Market Square, Toll Scales, Cart-Yard & Granary Cellar'
  },
  village: {
    label: 'Chartered Village',
    tier: 'village',
    kind: 'Village',
    economicRole: 'agricultural',
    fortRange: [0, 1],
    popRange: [280, 1150],
    garrisonRange: [12, 45],
    depotCapacityT: 90,
    infrastructure: 'Parish Mill, Communal Barn, Timber Well & Bailiff House'
  },
  fort: {
    label: 'Border Fort',
    tier: 'fort',
    kind: 'Fort',
    economicRole: 'frontier_fort',
    fortRange: [2, 3],
    popRange: [220, 780],
    garrisonRange: [110, 320],
    depotCapacityT: 210,
    infrastructure: 'Curtain Wall, Signal Brazier, Magazine Store & Garrison Barracks'
  },
  outpost: {
    label: 'Watch Outpost',
    tier: 'outpost',
    kind: 'Outpost',
    economicRole: 'frontier_fort',
    fortRange: [1, 2],
    popRange: [65, 220],
    garrisonRange: [35, 110],
    depotCapacityT: 75,
    infrastructure: 'Palisade Watchtower, Courier Stables & Dry-Ration Vault'
  },
  port: {
    label: 'Harbor Port',
    tier: 'port',
    kind: 'Port',
    economicRole: 'maritime',
    fortRange: [1, 2],
    popRange: [750, 2900],
    garrisonRange: [50, 165],
    depotCapacityT: 320,
    infrastructure: 'Stone Quay, Customs Warehouse, Careening Slip & Sea-Beacon'
  },
  crossing: {
    label: 'River / Pass Crossing',
    tier: 'crossing',
    kind: 'Crossing',
    economicRole: 'river_crossing',
    fortRange: [1, 2],
    popRange: [160, 620],
    garrisonRange: [45, 140],
    depotCapacityT: 120,
    infrastructure: 'Toll Gatehouse, Stone Bridgehead / Rope Ferry & Waybill Registry'
  },
  depot: {
    label: 'Supply Depot',
    tier: 'depot',
    kind: 'Supply Depot',
    economicRole: 'trade_relay',
    fortRange: [1, 2],
    popRange: [180, 560],
    garrisonRange: [55, 150],
    depotCapacityT: 420,
    infrastructure: 'Quartermaster Granary, Fodder Barns, Wagon Park & Wheelwright Forge'
  },
  mine_camp: {
    label: 'Mine & Quarry Works',
    tier: 'mine_camp',
    kind: 'Mine Works',
    economicRole: 'mining',
    fortRange: [1, 1],
    popRange: [260, 920],
    garrisonRange: [25, 85],
    depotCapacityT: 110,
    infrastructure: 'Ore Adits, Charcoal Smeltery, Timber Hoist & Assay House'
  },
  trade_post: {
    label: 'Caravan Waystation',
    tier: 'trade_post',
    kind: 'Trade Post',
    economicRole: 'trade_relay',
    fortRange: [1, 1],
    popRange: [140, 480],
    garrisonRange: [20, 70],
    depotCapacityT: 180,
    infrastructure: 'Caravanserai Courtyard, Cistern Well, Horse Remount Corral & Factor Ledger'
  }
});

function inferTerrainSlug(polityId, x, y, elev, moisture, coastInfo, riverDist, kindKey) {
  if (kindKey === 'port' && riverDist <= 34 && !coastInfo.isSeaCoast) return 'river_port';
  if (coastInfo.isSeaCoast && coastInfo.waterDistPx <= 38 && elev < 0.11) {
    return polityId === 'skeld' ? 'harbour_coast' : 'coastal_port';
  }
  if (elev > 0.50) return 'alpine_pass';
  if (polityId === 'skeld') return elev > 0.22 ? 'highland_mines' : 'sea_isle';
  if (polityId === 'steppe') return 'open_steppe';
  if (polityId === 'thornwald' || moisture > 0.68) return 'ancient_forest';
  if (polityId === 'ordel' || riverDist <= 64) return 'river_valley';
  if (polityId === 'hollow_crown') return 'ruined_wastes';
  if (polityId === 'avarran' || polityId === 'ashen') return elev > 0.34 ? 'highland_mines' : 'fertile_plains';
  if (polityId === 'garam') return y < 1850 ? 'tundra_steppe' : 'highland_pass';
  return 'fertile_plains';
}

function inferResources(kindKey, polityId, terrainSlug) {
  if (kindKey === 'port') return ['salt_fish', 'maritime_freight', 'timber'];
  if (kindKey === 'mine_camp') return polityId === 'ashen' ? ['iron_ore', 'coal', 'obsidian'] : ['iron_ore', 'slate', 'timber'];
  if (kindKey === 'depot') return ['grain_stores', 'fodder', 'cart_parts'];
  if (kindKey === 'fort' || kindKey === 'outpost') return ['garrison_stores', 'signal_oil'];
  if (kindKey === 'crossing') return ['toll_freight', 'waybills'];
  if (terrainSlug === 'open_steppe') return ['horses', 'wool', 'hides'];
  if (terrainSlug === 'ancient_forest') return ['timber', 'charcoal', 'game'];
  if (terrainSlug === 'river_valley') return ['grain', 'barge_freight', 'flax'];
  return ['grain', 'livestock', 'crafts'];
}

function chooseSiteKind(polityId, x, y, elev, moisture, coastInfo, riverDist, rng) {
  if (coastInfo.isSeaCoast && coastInfo.waterDistPx <= 38 && elev <= 0.11 && (polityId === 'skeld' || rng() < 0.48)) {
    return 'port';
  }
  if (!coastInfo.isSeaCoast && riverDist <= 32 && (polityId === 'ordel' || rng() < 0.35)) {
    return rng() < 0.5 ? 'port' : 'crossing';
  }
  if (!coastInfo.isSeaCoast && riverDist <= 34 && rng() < 0.42) {
    return 'crossing';
  }
  if (elev > 0.48) {
    return rng() < 0.45 ? 'mine_camp' : rng() < 0.72 ? 'fort' : 'outpost';
  }
  if (polityId === 'hollow_crown') {
    return rng() < 0.5 ? 'fort' : 'outpost';
  }
  if (polityId === 'marcher') {
    const r = rng();
    if (r < 0.34) return 'fort';
    if (r < 0.56) return 'outpost';
    if (r < 0.76 && riverDist <= 32) return 'crossing';
    return 'village';
  }
  if (polityId === 'steppe') {
    const r = rng();
    if (r < 0.38) return 'trade_post';
    if (r < 0.60) return 'village';
    if (r < 0.78) return 'depot';
    return 'outpost';
  }
  const r = rng();
  if (r < 0.34) return 'village';
  if (r < 0.50) return 'town';
  if (r < 0.62) return 'fort';
  if (r < 0.74) return 'depot';
  if (r < 0.86) return 'trade_post';
  if (r < 0.94) return 'mine_camp';
  return 'outpost';
}

function isNearCoast(x, y) {
  return getCoastalShoreInfo(x, y).isSeaCoast;
}

/**
 * Sample deterministic land coordinates grouped by polity across the continent.
 */
function sampleLandPointsByPolity() {
  const byPolity = Object.fromEntries(POLITIES.map(p => [p.id, []]));
  const COLS = 220;
  const ROWS = 110;
  const dx = WORLD_WIDTH / COLS;
  const dy = WORLD_HEIGHT / ROWS;

  for (let r = 0; r < ROWS; r++) {
    const y = Math.round((r + 0.5) * dy);
    for (let c = 0; c < COLS; c++) {
      const x = Math.round((c + 0.5) * dx);
      const elev = sampleWorldElevation(x, y);
      if (elev < 0.015) continue;
      const pid = resolvePolityIdAt(x, y);
      if (byPolity[pid]) {
        byPolity[pid].push({ x, y, elev });
      }
    }
  }
  return byPolity;
}

/**
 * Deterministic farthest-point k-means-like seed spread inside a polity's land samples
 * so Regions and Counties partition territory into genuinely contiguous spatial clusters.
 */
function pickSpatialCenters(points, count, prioritySeeds = [], rng) {
  if (!points.length) return [];
  const chosen = [];
  for (const s of prioritySeeds) {
    if (chosen.length >= count) break;
    chosen.push({ x: s.x, y: s.y, seedSettlement: s });
  }
  if (!chosen.length) {
    const first = points[Math.floor(rng() * points.length)];
    chosen.push({ x: first.x, y: first.y, seedSettlement: null });
  }

  // Farthest-point sampling for crisp spatial separation across the polity
  const stride = Math.max(1, Math.floor(points.length / 420));
  while (chosen.length < count) {
    let bestPt = null;
    let bestMinD2 = -1;
    for (let i = 0; i < points.length; i += stride) {
      const pt = points[i];
      let minD2 = Infinity;
      for (let j = 0; j < chosen.length; j++) {
        const d2 = (pt.x - chosen[j].x) ** 2 + (pt.y - chosen[j].y) ** 2;
        if (d2 < minD2) minD2 = d2;
      }
      if (minD2 > bestMinD2) {
        bestMinD2 = minD2;
        bestPt = pt;
      }
    }
    if (!bestPt) break;
    chosen.push({ x: bestPt.x, y: bestPt.y, seedSettlement: null });
  }
  return chosen;
}

/**
 * Compute straight-line calibrated distance in km, with minimum realistic corridor floor.
 */
export function computeCalibratedDistanceKm(a, b, tier = 'road') {
  const px = Math.hypot(a.x - b.x, a.y - b.y);
  const detour = tier === 'mountain' ? 1.28 : tier === 'river' ? 1.16 : tier === 'sea' ? 1.12 : 1.08;
  return Math.max(12, Math.round(px * KM_PER_WORLD_PX * detour));
}

function evalLocalEdgeCurve(a, b, edge, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const wps = edge?.waypoints;
  if (Array.isArray(wps) && wps.length > 0) {
    const segs = [];
    let sx = a.x;
    let sy = a.y;
    for (let i = 0; i < wps.length; i++) {
      const curr = wps[i];
      const next = i < wps.length - 1 ? wps[i + 1] : [b.x, b.y];
      const ex = i < wps.length - 1 ? (curr[0] + next[0]) * 0.5 : b.x;
      const ey = i < wps.length - 1 ? (curr[1] + next[1]) * 0.5 : b.y;
      segs.push({ sx, sy, cx: curr[0], cy: curr[1], ex, ey });
      sx = ex;
      sy = ey;
    }
    const scaled = clamped * segs.length;
    const idx = Math.min(segs.length - 1, Math.floor(scaled));
    const lt = Math.max(0, Math.min(1, scaled - idx));
    const s = segs[idx];
    const it = 1 - lt;
    return {
      x: it * it * s.sx + 2 * it * lt * s.cx + lt * lt * s.ex,
      y: it * it * s.sy + 2 * it * lt * s.cy + lt * lt * s.ey
    };
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const offset = len * (edge?.curveBend ?? 0);
  const cp1x = a.x + dx * 0.33 + nx * offset;
  const cp1y = a.y + dy * 0.33 + ny * offset;
  const cp2x = a.x + dx * 0.67 + nx * offset * 0.55;
  const cp2y = a.y + dy * 0.67 + ny * offset * 0.55;
  const u = 1 - clamped;
  const tt = clamped * clamped;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * clamped;
  return {
    x: uuu * a.x + 3 * uu * clamped * cp1x + 3 * u * tt * cp2x + ttt * b.x,
    y: uuu * a.y + 3 * uu * clamped * cp1y + 3 * u * tt * cp2y + ttt * b.y
  };
}

function countInteriorLandHits(a, b, waypoints = null, curveBend = 0) {
  let bad = 0;
  const edge = { waypoints, curveBend };
  for (let i = 1; i < 32; i++) {
    const pt = evalLocalEdgeCurve(a, b, edge, i / 32);
    if (Math.hypot(pt.x - a.x, pt.y - a.y) <= 34 || Math.hypot(pt.x - b.x, pt.y - b.y) <= 34) continue;
    if (sampleWorldElevation(pt.x, pt.y) >= 0.015) bad++;
  }
  return bad;
}

function classifyEdgeTerrain(a, b, polityA, polityB, curveBend = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const offset = len * curveBend;
  const cp1x = a.x + dx * 0.33 + nx * offset;
  const cp1y = a.y + dy * 0.33 + ny * offset;
  const cp2x = a.x + dx * 0.67 + nx * offset * 0.55;
  const cp2y = a.y + dy * 0.67 + ny * offset * 0.55;

  let waterSamples = 0;
  let landHitsOutsideHarbor = 0;
  let maxElev = -1;
  for (let i = 1; i <= 23; i++) {
    const t = i / 24;
    const u = 1 - t;
    const px = u * u * u * a.x + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * b.x;
    const py = u * u * u * a.y + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * b.y;
    const el = sampleWorldElevation(px, py);
    if (el < -0.008) waterSamples++;
    if (el >= 0.015 && Math.hypot(px - a.x, py - a.y) > 34 && Math.hypot(px - b.x, py - b.y) > 34) {
      landHitsOutsideHarbor++;
    }
    if (el > maxElev) maxElev = el;
  }

  if (waterSamples > 0) {
    const canMaritime = a.tier === 'port' || b.tier === 'port' || a.isPort || b.isPort || polityA === 'skeld' || polityB === 'skeld';
    if (canMaritime && landHitsOutsideHarbor === 0 && countInteriorLandHits(a, b, null, curveBend) === 0) {
      return { tier: 'sea', baseMovementCost: 0.92, winterPenalty: 1.48, capacity: 190 };
    }
    return null; // Never draw overland roads across water or sea lanes across dry land!
  }
  if (maxElev > 0.52) {
    return { tier: 'mountain', baseMovementCost: 1.45, winterPenalty: 1.82, capacity: 75 };
  }
  if (polityA === 'ordel' && polityB === 'ordel' && (a.tier === 'port' || b.tier === 'port' || a.terrain === 'river_port' || b.terrain === 'river_port' || a.tier === 'crossing' || b.tier === 'crossing')) {
    return { tier: 'river', baseMovementCost: 0.95, winterPenalty: 1.24, capacity: 210 };
  }
  return { tier: 'road', baseMovementCost: 1.15, winterPenalty: 1.32, capacity: 135 };
}

let cachedDefaultRegistry = null;

/**
 * Build the complete deterministic Expanded World Registry for a given campaign seed.
 * Cached for the default seed (8420914) so repeated reads across modules are O(1).
 */
export function buildExpandedWorldRegistry(seed = EXPANSION_DEFAULT_SEED) {
  if (seed === EXPANSION_DEFAULT_SEED && cachedDefaultRegistry) {
    return cachedDefaultRegistry;
  }

  const rng = createSeededRng(seed ^ 0x51a7c3);
  const landByPolity = sampleLandPointsByPolity();

  // 1. Build 68 spatially coherent Administrative Regions
  const regions = [];
  const regionsByPolity = Object.fromEntries(POLITIES.map(p => [p.id, []]));
  const regionById = new Map();
  let regionIndex = 0;

  for (const pol of POLITIES) {
    const quota = REGION_QUOTA_BY_POLITY[pol.id] || 1;
    const palette = POLITY_NAMING_PALETTE[pol.id] || POLITY_NAMING_PALETTE.valedorn;
    const polCanon = CANON_SETTLEMENTS
      .filter(s => s.polityId === pol.id)
      .sort((a, b) => (b.tier === 'capital' ? 100000 : b.population) - (a.tier === 'capital' ? 100000 : a.population));

    const centers = pickSpatialCenters(landByPolity[pol.id], quota, polCanon.slice(0, Math.min(quota, polCanon.length)), rng);
    for (let i = 0; i < quota; i++) {
      const c = centers[i] || { x: pol.center.x, y: pol.center.y, seedSettlement: polCanon[0] || null };
      const prefix = palette.regionPrefixes[i] || `${pol.shortName} Province ${i + 1}`;
      const regName = c.seedSettlement?.region
        ? c.seedSettlement.region
        : `${prefix} March`;
      const regObj = {
        index: regionIndex,
        id: `reg_${pol.id}_${String(i + 1).padStart(2, '0')}`,
        name: regName,
        polityId: pol.id,
        polityName: pol.name,
        capitalId: c.seedSettlement?.id || null,
        capitalName: c.seedSettlement?.name || `${prefix} Seat`,
        x: Math.round(c.x),
        y: Math.round(c.y),
        countyIds: [],
        canonicalSettlementIds: [],
        generatedLocationIds: [],
        specialization: pol.id === 'skeld' ? 'maritime'
          : pol.id === 'ordel' ? 'river_trade'
            : pol.id === 'steppe' ? 'pastoral_cavalry'
              : pol.id === 'ashen' ? 'foundry_imperial'
                : pol.id === 'thornwald' ? 'forestry_timber'
                  : pol.id === 'avarran' ? 'alpine_fortress'
                    : pol.id === 'garamov_domain' ? 'compact_frontier'
                      : 'mixed_agrarian'
      };
      regions.push(regObj);
      regionsByPolity[pol.id].push(regObj);
      regionById.set(regObj.id, regObj);
      regionIndex++;
    }
  }

  // Helper: nearest Region within same Polity
  const resolveRegionForCoord = (polityId, x, y) => {
    const list = regionsByPolity[polityId];
    if (!list || !list.length) return regions[0];
    let best = list[0];
    let bestD2 = Infinity;
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      const d2 = (x - r.x) ** 2 + (y - r.y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = r;
      }
    }
    return best;
  };

  // 2. Build 420 spatially coherent Counties partitioned inside each Polity's Regions
  const counties = [];
  const countiesByRegion = new Map(regions.map(r => [r.id, []]));
  const countyById = new Map();
  let countyIndex = 0;

  for (const pol of POLITIES) {
    const polQuota = COUNTY_QUOTA_BY_POLITY[pol.id] || 4;
    const polRegions = regionsByPolity[pol.id];
    const palette = POLITY_NAMING_PALETTE[pol.id] || POLITY_NAMING_PALETTE.valedorn;

    // Group polity land points by their assigned spatial region
    const ptsByReg = new Map(polRegions.map(r => [r.id, []]));
    for (const pt of landByPolity[pol.id]) {
      const reg = resolveRegionForCoord(pol.id, pt.x, pt.y);
      ptsByReg.get(reg.id).push(pt);
    }

    // Distribute polity's county quota proportionally across its regions (min 1 per region)
    const regQuotas = polRegions.map(() => 1);
    let remaining = Math.max(0, polQuota - polRegions.length);
    let rr = 0;
    while (remaining > 0) {
      regQuotas[rr % polRegions.length]++;
      remaining--;
      rr++;
    }

    for (let rIdx = 0; rIdx < polRegions.length; rIdx++) {
      const reg = polRegions[rIdx];
      const cq = regQuotas[rIdx];
      const regPts = ptsByReg.get(reg.id);
      const regCanon = CANON_SETTLEMENTS.filter(s => s.polityId === pol.id && resolveRegionForCoord(pol.id, s.x, s.y).id === reg.id);
      const centers = pickSpatialCenters(
        regPts.length ? regPts : landByPolity[pol.id],
        cq,
        regCanon.slice(0, Math.min(cq, regCanon.length)),
        rng
      );

      for (let ci = 0; ci < cq; ci++) {
        const c = centers[ci] || { x: reg.x, y: reg.y, seedSettlement: null };
        const root = palette.roots[(countyIndex + ci) % palette.roots.length];
        const suf = palette.suffixes[(countyIndex * 3 + ci) % palette.suffixes.length];
        const countyName = pol.id === 'garamov_domain'
          ? `Domain Survey Sector ${ci + 1 + rIdx * 4}`
          : (c.seedSettlement ? `${c.seedSettlement.name} Shire` : `${root}${suf} County`);
        const countyObj = {
          index: countyIndex,
          id: `cnt_${pol.id}_${String(countyIndex + 1).padStart(3, '0')}`,
          name: countyName,
          polityId: pol.id,
          regionId: reg.id,
          regionIndex: reg.index,
          regionName: reg.name,
          x: Math.round(c.x),
          y: Math.round(c.y),
          seatId: c.seedSettlement?.id || null
        };
        counties.push(countyObj);
        reg.countyIds.push(countyObj.id);
        countiesByRegion.get(reg.id).push(countyObj);
        countyById.set(countyObj.id, countyObj);
        countyIndex++;
      }
    }
  }

  const resolveCountyForCoord = (polityId, x, y) => {
    const reg = resolveRegionForCoord(polityId, x, y);
    const list = countiesByRegion.get(reg.id);
    if (!list || !list.length) return counties[0];
    let best = list[0];
    let bestD2 = Infinity;
    for (let i = 0; i < list.length; i++) {
      const ct = list[i];
      const d2 = (x - ct.x) ** 2 + (y - ct.y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = ct;
      }
    }
    return best;
  };

  // 3. Reconcile all 120 Canonical Settlements & 113 Gazetteer region strings into the 68-region hierarchy
  const gazetteerRegionToAdminRegionId = {};
  const canonicalHierarchyById = {};
  for (const s of CANON_SETTLEMENTS) {
    const reg = resolveRegionForCoord(s.polityId, s.x, s.y);
    const cnt = resolveCountyForCoord(s.polityId, s.x, s.y);
    reg.canonicalSettlementIds.push(s.id);
    if (!reg.capitalId) {
      reg.capitalId = s.id;
      reg.capitalName = s.name;
    }
    if (s.region) {
      gazetteerRegionToAdminRegionId[s.region] = reg.id;
    }
    canonicalHierarchyById[s.id] = {
      polityId: s.polityId,
      regionId: reg.id,
      regionIndex: reg.index,
      regionName: reg.name,
      gazetteerRegion: s.region || reg.name,
      countyId: cnt.id,
      countyIndex: cnt.index,
      countyName: cnt.name
    };
  }

  // 4. Generate ~960 Deterministic Non-Canonical Navigable Strategic Locations
  const existingCoords = CANON_SETTLEMENTS.map(s => ({ x: s.x, y: s.y }));
  const usedNames = new Set(CANON_SETTLEMENTS.map(s => s.name.toLowerCase()));
  const generatedLocations = [];
  const generatedById = new Map();

  for (const pol of POLITIES) {
    const quota = GENERATED_SITE_QUOTA_BY_POLITY[pol.id] || 0;
    if (quota <= 0) continue;

    const palette = POLITY_NAMING_PALETTE[pol.id] || POLITY_NAMING_PALETTE.valedorn;
    const pool = landByPolity[pol.id];
    if (!pool.length) continue;

    // Shuffle pool deterministically for balanced coverage
    const candidates = pool.slice();
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }

    // Population budget: generated holdings account for rural/secondary holdings within
    // ~24% of the outer polity's canonical population (never inflating or exceeding canon total)
    const popBudgetTotal = Math.round(pol.population * 0.24);
    let popAllocated = 0;

    // Minimum spacing adapts to polity area so compact realms (Lumenhold, Veyrmark, Skeld) stay well-populated
    let minSpacing = pol.areaKm2 < 80000 ? 68 : pol.areaKm2 < 260000 ? 105 : 138;
    let placedForPolity = 0;
    let pass = 0;

    while (placedForPolity < quota && pass < 3) {
      const spacingSq = minSpacing * minSpacing;
      for (let i = 0; i < candidates.length && placedForPolity < quota; i++) {
        const cand = candidates[i];
        // Slight deterministic jitter within sample cell while remaining on land and inside polity
        let jx = Math.min(WORLD_WIDTH - 20, Math.max(20, Math.round(cand.x + (rng() - 0.5) * 44)));
        let jy = Math.min(WORLD_HEIGHT - 20, Math.max(20, Math.round(cand.y + (rng() - 0.5) * 44)));
        let elev = sampleWorldElevation(jx, jy);
        if (elev < 0.028 || elev > 0.86) continue; // Solid land, below extreme impassable peaks
        if (!hasSolidLandFootprint(jx, jy, 24)) continue; // Prevent half-submerged cliff overhang
        if (isInsideGaramovEnclave(jx, jy)) continue; // Strict Garamov Domain canon sanctuary
        if (resolvePolityIdAt(jx, jy) !== pol.id) continue;

        const isSpaceFree = (tx, ty) => {
          for (let k = 0; k < existingCoords.length; k++) {
            const dx = tx - existingCoords[k].x;
            const dy = ty - existingCoords[k].y;
            if (dx * dx + dy * dy < spacingSq) return false;
          }
          return true;
        };
        if (!isSpaceFree(jx, jy)) continue;

        let moisture = sampleWorldMoisture(jx, jy);
        let coastInfo = getCoastalShoreInfo(jx, jy);
        let riverInfo = nearestMajorRiverInfo(jx, jy);
        let kindKey = chooseSiteKind(pol.id, jx, jy, elev, moisture, coastInfo, riverInfo.dist, rng);

        // Snap generated waterfront ports & river crossings cleanly onto true shorelines / riverbanks
        if (kindKey === 'port' && coastInfo.isSeaCoast) {
          let snapped = false;
          const baseRad = ((coastInfo.waterAngleDeg ?? 0) * Math.PI) / 180;
          for (const dAng of [0, -0.35, 0.35]) {
            const ang = baseRad + dAng;
            for (let step = 8; step <= 32; step += 8) {
              const sx = Math.min(WORLD_WIDTH - 20, Math.max(20, Math.round(jx + Math.cos(ang) * step)));
              const sy = Math.min(WORLD_HEIGHT - 20, Math.max(20, Math.round(jy + Math.sin(ang) * step)));
              const sel = sampleWorldElevation(sx, sy);
              if (sel < 0.015 || sel > 0.105) continue;
              if (!hasSolidLandFootprint(sx, sy, 18)) continue;
              if (isInsideGaramovEnclave(sx, sy) || resolvePolityIdAt(sx, sy) !== pol.id) continue;
              const sCoast = getCoastalShoreInfo(sx, sy);
              if (!sCoast.isSeaCoast || sCoast.waterDistPx > 28) continue;
              if (!isSpaceFree(sx, sy)) continue;
              jx = sx; jy = sy; elev = sel;
              moisture = sampleWorldMoisture(jx, jy);
              coastInfo = sCoast;
              riverInfo = nearestMajorRiverInfo(jx, jy);
              snapped = true;
              break;
            }
            if (snapped) break;
          }
          if (!coastInfo.isSeaCoast || coastInfo.waterDistPx > 38 || elev > 0.11) {
            kindKey = pol.id === 'skeld' ? 'village' : 'outpost';
          }
        } else if ((kindKey === 'crossing' || (kindKey === 'port' && !coastInfo.isSeaCoast)) && riverInfo.closestPoint) {
          if (riverInfo.dist > 22) {
            const ang = Math.atan2(riverInfo.closestPoint.y - jy, riverInfo.closestPoint.x - jx);
            const pull = Math.max(0, riverInfo.dist - 12);
            const sx = Math.min(WORLD_WIDTH - 20, Math.max(20, Math.round(jx + Math.cos(ang) * pull)));
            const sy = Math.min(WORLD_HEIGHT - 20, Math.max(20, Math.round(jy + Math.sin(ang) * pull)));
            const sel = sampleWorldElevation(sx, sy);
            if (
              sel >= 0.020 && sel <= 0.80 &&
              hasSolidLandFootprint(sx, sy, 20) &&
              !isInsideGaramovEnclave(sx, sy) &&
              resolvePolityIdAt(sx, sy) === pol.id &&
              isSpaceFree(sx, sy)
            ) {
              const sRiv = nearestMajorRiverInfo(sx, sy);
              if (sRiv.dist <= 30) {
                jx = sx; jy = sy; elev = sel;
                moisture = sampleWorldMoisture(jx, jy);
                coastInfo = getCoastalShoreInfo(jx, jy);
                riverInfo = sRiv;
              }
            }
          }
          if (riverInfo.dist > 34) {
            kindKey = pol.id === 'steppe' ? 'trade_post' : 'village';
          }
        }

        const spec = SITE_KIND_SPECS[kindKey];
        const reg = resolveRegionForCoord(pol.id, jx, jy);
        const cnt = resolveCountyForCoord(pol.id, jx, jy);
        const terrainSlug = inferTerrainSlug(pol.id, jx, jy, elev, moisture, coastInfo, riverInfo.dist, kindKey);

        // Geography-locked unique cultural name: never stick sea-port or river-ford suffixes on dry inland dirt!
        const allowedSuffixes = palette.suffixes.filter(sf => {
          if (COASTAL_SUFFIX_RE.test(sf)) return coastInfo.isSeaCoast && coastInfo.waterDistPx <= 38 && elev <= 0.11;
          if (RIVER_SUFFIX_RE.test(sf)) return riverInfo.dist <= 34;
          return true;
        });
        const suffixPool = allowedSuffixes.length ? allowedSuffixes : SAFE_LAND_FALLBACK_SUFFIXES;
        const r1 = palette.roots[(placedForPolity * 7 + pass * 3 + Math.floor(rng() * palette.roots.length)) % palette.roots.length];
        const s1 = suffixPool[(placedForPolity * 5 + Math.floor(rng() * suffixPool.length)) % suffixPool.length];
        let baseName = `${r1}${s1}`;
        baseName = baseName.charAt(0).toUpperCase() + baseName.slice(1);
        const qualifierList = ['North', 'South', 'East', 'West', 'Old', 'High', 'Low', 'Upper', 'Lower', 'New', 'Red', 'Grey', 'Black', 'White', 'Stone', 'Oak'];
        let finalName = baseName;
        let qAttempt = 0;
        while (usedNames.has(finalName.toLowerCase())) {
          const q = qualifierList[(placedForPolity + qAttempt) % qualifierList.length];
          finalName = qAttempt < qualifierList.length ? `${q} ${baseName}` : `${baseName} ${spec.label.split(' ')[0]} ${qAttempt}`;
          qAttempt++;
        }
        usedNames.add(finalName.toLowerCase());

        const rawPop = Math.round(spec.popRange[0] + rng() * (spec.popRange[1] - spec.popRange[0]));
        const remainingSites = Math.max(1, quota - placedForPolity);
        const maxPopHere = Math.max(80, Math.floor((popBudgetTotal - popAllocated) / remainingSites * 1.6));
        const population = Math.min(rawPop, maxPopHere);
        popAllocated += population;

        const fortLevel = Math.round(spec.fortRange[0] + rng() * (spec.fortRange[1] - spec.fortRange[0]));
        const garrison = Math.round(spec.garrisonRange[0] + rng() * (spec.garrisonRange[1] - spec.garrisonRange[0]));
        const seq = placedForPolity + 1;
        const id = `gen_${pol.id}_${kindKey}_${String(seq).padStart(3, '0')}`;
        const resources = inferResources(kindKey, pol.id, terrainSlug);
        const elevationM = Math.min(4600, Math.max(15, Math.round(elev * 5200)));

        const loc = {
          id,
          name: finalName,
          subtitle: `${spec.label} · ${cnt.name}`,
          polityId: pol.id,
          polityName: pol.name,
          region: reg.name,
          regionId: reg.id,
          regionIndex: reg.index,
          countyId: cnt.id,
          countyIndex: cnt.index,
          countyName: cnt.name,
          tier: spec.tier,
          kind: spec.kind,
          entityType: kindKey,
          economicRole: spec.economicRole,
          x: jx,
          y: jy,
          elevationM,
          population,
          garrison,
          fortLevel,
          depotCapacityT: spec.depotCapacityT,
          terrain: terrainSlug,
          waterAngleDeg: terrainSlug === 'river_port' ? riverInfo.riverAngleDeg : coastInfo.waterAngleDeg,
          isDomainInterior: false,
          isOutsideBoundary: true,
          closedFrontier: false,
          isCrossing: kindKey === 'crossing' || kindKey === 'port',
          isPort: kindKey === 'port',
          sealed: false,
          isCanonical: false,
          canonStatus: 'GENERATED',
          isNavigable: true,
          resources,
          infrastructure: spec.infrastructure,
          description: `${finalName} is a non-canonical ${spec.label.toLowerCase()} in ${cnt.name} (${reg.name}, ${pol.name}). Elevation ${elevationM} m; local infrastructure: ${spec.infrastructure}.`
        };

        generatedLocations.push(loc);
        generatedById.set(id, loc);
        reg.generatedLocationIds.push(id);
        existingCoords.push({ x: jx, y: jy });
        placedForPolity++;
      }
      minSpacing = Math.round(minSpacing * 0.74);
      pass++;
    }
  }

  // 5. Build All-Navigable Node Lookup (120 Canon + ~960 Generated)
  const allNavigableLocations = [];
  const navigableById = new Map();
  for (const s of CANON_SETTLEMENTS) {
    const h = canonicalHierarchyById[s.id];
    let waterAngleDeg = Number.isFinite(s.waterAngleDeg) ? s.waterAngleDeg : null;
    if (waterAngleDeg === null) {
      if (s.terrain === 'river_port') {
        waterAngleDeg = nearestMajorRiverInfo(s.x, s.y).riverAngleDeg;
      } else if (s.terrain === 'coastal_port') {
        waterAngleDeg = getCoastalShoreInfo(s.x, s.y).waterAngleDeg;
      }
    }
    const enriched = {
      ...s,
      waterAngleDeg,
      regionId: h.regionId,
      regionIndex: h.regionIndex,
      adminRegionName: h.regionName,
      countyId: h.countyId,
      countyIndex: h.countyIndex,
      countyName: h.countyName,
      isCanonical: true,
      isNavigable: true
    };
    allNavigableLocations.push(enriched);
    navigableById.set(s.id, enriched);
  }
  for (const g of generatedLocations) {
    allNavigableLocations.push(g);
    navigableById.set(g.id, g);
  }

  // 6. Generate Validated Local, Regional & Maritime Route Edges for Every Generated Location
  //    - Every generated node connects to 2–3 nearby valid hubs/neighbors (preferring same polity / canonical anchor).
  //    - NEVER creates an edge entering `isDomainInterior` (Closed-Frontier Law preserved!).
  //    - NEVER creates an overland road crossing open sea (only `port`/maritime nodes get `sea` edges).
  const generatedRoutes = [];
  const existingEdgeKeys = new Set();
  for (const e of GAZETTEER_ROUTES) {
    existingEdgeKeys.add(e.from < e.to ? `${e.from}::${e.to}` : `${e.to}::${e.from}`);
  }

  // Spatial bucket index over all navigable nodes (excluding domain interior) for fast neighbor search
  const CELL = 512;
  const gridBuckets = new Map();
  const nonDomainNav = allNavigableLocations.filter(n => !n.isDomainInterior);
  for (const n of nonDomainNav) {
    const key = `${Math.floor(n.x / CELL)},${Math.floor(n.y / CELL)}`;
    let arr = gridBuckets.get(key);
    if (!arr) { arr = []; gridBuckets.set(key, arr); }
    arr.push(n);
  }

  const getNearbyNodes = (node, maxRing = 3) => {
    const cx = Math.floor(node.x / CELL);
    const cy = Math.floor(node.y / CELL);
    const out = [];
    for (let ring = 0; ring <= maxRing; ring++) {
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.abs(dx) !== ring && Math.abs(dy) !== ring) continue;
          const arr = gridBuckets.get(`${cx + dx},${cy + dy}`);
          if (arr) {
            for (let i = 0; i < arr.length; i++) {
              if (arr[i].id !== node.id) out.push(arr[i]);
            }
          }
        }
      }
      if (out.length >= 16) break;
    }
    return out;
  };

  // 40px continental water grid for zero-land-crossing maritime A* + line-of-sight smoothing
  const WCELL = 40;
  const WGW = Math.ceil(WORLD_WIDTH / WCELL);
  const WGH = Math.ceil(WORLD_HEIGHT / WCELL);
  const waterGrid = new Uint8Array(WGW * WGH);
  for (let gy = 0; gy < WGH; gy++) {
    const wy = gy * WCELL + WCELL * 0.5;
    for (let gx = 0; gx < WGW; gx++) {
      const wx = gx * WCELL + WCELL * 0.5;
      const ok = sampleWorldElevation(wx, wy) < -0.010 &&
        sampleWorldElevation(wx - 14, wy) < -0.004 &&
        sampleWorldElevation(wx + 14, wy) < -0.004 &&
        sampleWorldElevation(wx, wy - 14) < -0.004 &&
        sampleWorldElevation(wx, wy + 14) < -0.004;
      waterGrid[gy * WGW + gx] = ok ? 1 : 0;
    }
  }

  const findNearestWaterCell = (x, y) => {
    const cx = Math.floor(x / WCELL);
    const cy = Math.floor(y / WCELL);
    let best = null;
    let bestD2 = Infinity;
    for (let r = 0; r <= 7; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = cx + dx;
          const gy = cy + dy;
          if (gx < 0 || gx >= WGW || gy < 0 || gy >= WGH) continue;
          if (waterGrid[gy * WGW + gx]) {
            const wx = gx * WCELL + WCELL * 0.5;
            const wy = gy * WCELL + WCELL * 0.5;
            const d2 = (wx - x) ** 2 + (wy - y) ** 2;
            if (d2 < bestD2) { bestD2 = d2; best = [gx, gy]; }
          }
        }
      }
      if (best) return best;
    }
    return null;
  };

  const losWater = (p0, p1) => {
    const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const steps = Math.max(8, Math.ceil(dist / 16));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const qx = p0[0] + (p1[0] - p0[0]) * t;
      const qy = p0[1] + (p1[1] - p0[1]) * t;
      if (sampleWorldElevation(qx, qy) >= -0.006) return false;
    }
    return true;
  };

  const gScore = new Float32Array(WGW * WGH);
  const parent = new Int32Array(WGW * WGH);
  const closed = new Uint8Array(WGW * WGH);
  const wDirs = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]];

  const findWaterRouteWaypoints = (a, b) => {
    if (countInteriorLandHits(a, b, null, 0) === 0) return [];
    const sc = findNearestWaterCell(a.x, a.y);
    const ec = findNearestWaterCell(b.x, b.y);
    if (!sc || !ec) return null;
    const startIdx = sc[1] * WGW + sc[0];
    const endIdx = ec[1] * WGW + ec[0];
    gScore.fill(Infinity);
    parent.fill(-1);
    closed.fill(0);
    gScore[startIdx] = 0;

    const heap = [{ idx: startIdx, f: Math.hypot(ec[0] - sc[0], ec[1] - sc[1]) }];
    const hPush = (n) => {
      heap.push(n);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].f <= heap[i].f) break;
        const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp;
        i = p;
      }
    };
    const hPop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        while (true) {
          let l = 2 * i + 1;
          let r = l + 1;
          let sm = i;
          if (l < heap.length && heap[l].f < heap[sm].f) sm = l;
          if (r < heap.length && heap[r].f < heap[sm].f) sm = r;
          if (sm === i) break;
          const tmp = heap[i]; heap[i] = heap[sm]; heap[sm] = tmp;
          i = sm;
        }
      }
      return top;
    };

    let found = false;
    let expanded = 0;
    while (heap.length && expanded < 28000) {
      const cur = hPop();
      if (cur.idx === endIdx) { found = true; break; }
      if (closed[cur.idx]) continue;
      closed[cur.idx] = 1;
      expanded++;
      const cx = cur.idx % WGW;
      const cy = (cur.idx / WGW) | 0;
      for (let di = 0; di < wDirs.length; di++) {
        const nx = cx + wDirs[di][0];
        const ny = cy + wDirs[di][1];
        if (nx < 0 || nx >= WGW || ny < 0 || ny >= WGH) continue;
        const ni = ny * WGW + nx;
        if (!waterGrid[ni] || closed[ni]) continue;
        const ng = gScore[cur.idx] + wDirs[di][2];
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          parent[ni] = cur.idx;
          hPush({ idx: ni, f: ng + Math.hypot(ec[0] - nx, ec[1] - ny) });
        }
      }
    }
    if (!found) return null;
    const raw = [];
    let c = endIdx;
    while (c !== -1) {
      raw.push([Math.round((c % WGW) * WCELL + WCELL * 0.5), Math.round(((c / WGW) | 0) * WCELL + WCELL * 0.5)]);
      c = parent[c];
    }
    raw.reverse();
    const pulled = [raw[0]];
    let idx = 0;
    while (idx < raw.length - 1) {
      let next = raw.length - 1;
      while (next > idx + 1 && !losWater(raw[idx], raw[next])) next--;
      pulled.push(raw[next]);
      idx = next;
    }
    if (countInteriorLandHits(a, b, pulled, 0) === 0) return pulled;
    // Fallback: denser raw waypoints so quadratic midpoint smoothing hugs narrow channels cleanly
    const dense = [];
    for (let i = 0; i < raw.length; i += 2) dense.push(raw[i]);
    if (dense[dense.length - 1] !== raw[raw.length - 1]) dense.push(raw[raw.length - 1]);
    if (countInteriorLandHits(a, b, dense, 0) === 0) return dense;
    if (countInteriorLandHits(a, b, raw, 0) === 0) return raw;
    return null;
  };

  let routeSeq = 1;
  const tryAddRoute = (a, b, forceMaritime = false) => {
    if (!a || !b || a.id === b.id) return false;
    if (a.isDomainInterior || b.isDomainInterior) return false; // Strict Closed-Frontier safeguard
    const key = a.id < b.id ? `${a.id}::${b.id}` : `${b.id}::${a.id}`;
    if (existingEdgeKeys.has(key)) return false;

    let chosenBend = ((routeSeq % 2 === 0 ? 1 : -1) * (0.08 + (routeSeq % 4) * 0.025));
    let terrainMeta = null;
    const candidateBends = [chosenBend, -chosenBend, 0.04, -0.04, 0.18, -0.18, 0.30, -0.30];
    for (let bi = 0; bi < candidateBends.length; bi++) {
      const m = classifyEdgeTerrain(a, b, a.polityId, b.polityId, candidateBends[bi]);
      if (m) {
        chosenBend = candidateBends[bi];
        terrainMeta = m;
        break;
      }
    }
    let waypoints = undefined;
    if (!terrainMeta) {
      const canMaritime = forceMaritime || a.tier === 'port' || b.tier === 'port' || a.isPort || b.isPort || a.polityId === 'skeld' || b.polityId === 'skeld';
      if (canMaritime) {
        const wps = findWaterRouteWaypoints(a, b);
        if (wps === null) return false; // Never emit an unverified sea route that cuts across dry land
        if (wps.length > 0) waypoints = wps;
        chosenBend = 0;
        terrainMeta = { tier: 'sea', baseMovementCost: 0.95, winterPenalty: 1.5, capacity: 165 };
      } else {
        return false;
      }
    }

    const distanceKm = computeCalibratedDistanceKm(a, b, terrainMeta.tier);
    const curveBend = chosenBend;
    const isMajorAnchor = (n) => Boolean(n.isCanonical || n.tier === 'town' || n.tier === 'fort' || n.tier === 'port' || n.tier === 'depot');
    const roadHierarchy = (isMajorAnchor(a) || isMajorAnchor(b) || terrainMeta.tier === 'sea' || terrainMeta.tier === 'river')
      ? 'regional'
      : 'local';
    existingEdgeKeys.add(key);
    generatedRoutes.push({
      id: `gen_edge_${String(routeSeq).padStart(4, '0')}`,
      from: a.id,
      to: b.id,
      roadName: `${a.name}–${b.name} ${terrainMeta.tier === 'sea' ? 'Sea Lane' : terrainMeta.tier === 'river' ? 'River Reach' : terrainMeta.tier === 'mountain' ? 'Pass Track' : roadHierarchy === 'regional' ? 'County Road' : 'Parish Track'}`,
      corridorType: terrainMeta.tier === 'sea' ? 'maritime_local' : terrainMeta.tier === 'river' ? 'river_local' : roadHierarchy === 'regional' ? 'regional_county' : 'local_parish',
      tier: terrainMeta.tier,
      roadHierarchy,
      ...(roadHierarchy === 'local' && terrainMeta.tier !== 'sea' && terrainMeta.tier !== 'river' && MINOR_PATH_NETWORK ? { routeNetworkIds: [MINOR_PATH_NETWORK.id], supportedRouteKinds: [...MINOR_PATH_NETWORK.routeKinds] } : {}),
      distanceKm,
      baseMovementCost: terrainMeta.baseMovementCost,
      winterPenalty: terrainMeta.winterPenalty,
      curveBend,
      ...(waypoints ? { waypoints } : {}),
      domainCrossing: false,
      requiresEntryWrit: false,
      sealed: false,
      isCanonical: false,
      supplyCapacityCartsPerDay: terrainMeta.capacity,
      roadCondition: 88,
      tollOwner: a.polityId === b.polityId ? a.polityId : null
    });
    routeSeq++;
    return true;
  };

  const degree = new Map();
  const bumpDeg = (a, b) => {
    degree.set(a, (degree.get(a) || 0) + 1);
    degree.set(b, (degree.get(b) || 0) + 1);
  };

  for (const g of generatedLocations) {
    const nearby = getNearbyNodes(g, 4);
    nearby.sort((u, v) => {
      const sameU = u.polityId === g.polityId ? 0.72 : 1.0;
      const sameV = v.polityId === g.polityId ? 0.72 : 1.0;
      const canonU = u.isCanonical ? 0.84 : 1.0;
      const canonV = v.isCanonical ? 0.84 : 1.0;
      const du = Math.hypot(u.x - g.x, u.y - g.y) * sameU * canonU;
      const dv = Math.hypot(v.x - g.x, v.y - g.y) * sameV * canonV;
      return du - dv;
    });

    const targetLinks = (g.tier === 'town' || g.tier === 'fort' || g.tier === 'port') ? 3 : 2;
    let added = 0;
    for (let i = 0; i < nearby.length && added < targetLinks; i++) {
      const cand = nearby[i];
      if ((degree.get(cand.id) || 0) >= 8 && !cand.isCanonical) continue;
      if (tryAddRoute(g, cand, false)) {
        bumpDeg(g.id, cand.id);
        added++;
      }
    }
    // Second pass relaxing degree cap if fewer than 2 connections were established
    if (added < 2 && nearby.length > 0) {
      for (let i = 0; i < nearby.length && added < 2; i++) {
        const cand = nearby[i];
        if (tryAddRoute(g, cand, added === 0)) {
          bumpDeg(g.id, cand.id);
          added++;
        }
      }
    }
    // Guarantee every generated node connects to at least 1 canonical/mainland anchor (using maritime ferry if on island)
    if (added === 0 && nearby.length > 0) {
      for (let i = 0; i < nearby.length && added === 0; i++) {
        if (tryAddRoute(g, nearby[i], true)) {
          bumpDeg(g.id, nearby[i].id);
          added++;
        }
      }
    }
  }

  // Guarantee full graph connectivity: bridge any isolated generated cluster to nearest canonical settlement
  const adjCheck = new Map(allNavigableLocations.map(n => [n.id, []]));
  for (const e of GAZETTEER_ROUTES) {
    if (e.sealed) continue;
    if (adjCheck.has(e.from) && adjCheck.has(e.to)) {
      adjCheck.get(e.from).push(e.to);
      adjCheck.get(e.to).push(e.from);
    }
  }
  for (const e of generatedRoutes) {
    adjCheck.get(e.from)?.push(e.to);
    adjCheck.get(e.to)?.push(e.from);
  }

  const visited = new Set(['valedorn_city']);
  const q = ['valedorn_city'];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    const nbrs = adjCheck.get(u) || [];
    for (let i = 0; i < nbrs.length; i++) {
      if (!visited.has(nbrs[i])) {
        visited.add(nbrs[i]);
        q.push(nbrs[i]);
      }
    }
  }

  const reachableList = [...visited].map(id => navigableById.get(id)).filter(n => n && !n.isDomainInterior);
  for (const g of generatedLocations) {
    if (visited.has(g.id)) continue;
    const sortedTargets = reachableList
      .map(r => ({ r, d2: (r.x - g.x) ** 2 + (r.y - g.y) ** 2 }))
      .sort((u, v) => u.d2 - v.d2);
    let bridged = null;
    for (let i = 0; i < Math.min(24, sortedTargets.length); i++) {
      const cand = sortedTargets[i].r;
      if (tryAddRoute(g, cand, true)) {
        bridged = cand;
        break;
      }
    }
    if (bridged) {
      // Flood-fill newly connected component
      adjCheck.get(g.id).push(bridged.id);
      adjCheck.get(bridged.id).push(g.id);
      const subQ = [g.id];
      visited.add(g.id);
      for (let h = 0; h < subQ.length; h++) {
        const u = subQ[h];
        const nu = navigableById.get(u);
        if (nu && !nu.isDomainInterior) reachableList.push(nu);
        for (const nb of (adjCheck.get(u) || [])) {
          if (!visited.has(nb)) {
            visited.add(nb);
            subQ.push(nb);
          }
        }
      }
    }
  }

  // 7. Compute initial per-region summary stats
  const regionStats = {};
  for (const reg of regions) {
    const canonPop = reg.canonicalSettlementIds.reduce((acc, id) => acc + (navigableById.get(id)?.population || 0), 0);
    const genPop = reg.generatedLocationIds.reduce((acc, id) => acc + (navigableById.get(id)?.population || 0), 0);
    const portCount = [...reg.canonicalSettlementIds, ...reg.generatedLocationIds]
      .filter(id => {
        const n = navigableById.get(id);
        return n && (n.isPort || n.tier === 'port' || String(n.terrain || '').includes('port') || String(n.terrain || '').includes('harb'));
      }).length;
    const fortCount = [...reg.canonicalSettlementIds, ...reg.generatedLocationIds]
      .filter(id => {
        const n = navigableById.get(id);
        return n && (n.tier === 'fort' || n.fortLevel >= 2);
      }).length;
    regionStats[reg.id] = {
      canonicalCount: reg.canonicalSettlementIds.length,
      generatedCount: reg.generatedLocationIds.length,
      totalLocations: reg.canonicalSettlementIds.length + reg.generatedLocationIds.length,
      canonicalPop: canonPop,
      generatedLocalPop: genPop,
      portCount,
      fortCount
    };
  }

  const registry = {
    seed,
    regions,
    regionById,
    regionsByPolity,
    regionStats,
    counties,
    countyById,
    countiesByRegion,
    gazetteerRegionToAdminRegionId,
    canonicalHierarchyById,
    generatedLocations,
    generatedById,
    allNavigableLocations,
    navigableById,
    generatedRoutes,
    allRoutes: [...GAZETTEER_ROUTES, ...generatedRoutes],
    counts: {
      polities: POLITIES.length,
      regions: regions.length,
      counties: counties.length,
      canonicalLocations: CANON_SETTLEMENTS.length,
      generatedLocations: generatedLocations.length,
      totalNavigableLocations: allNavigableLocations.length,
      canonicalRoutes: GAZETTEER_ROUTES.length,
      generatedRoutes: generatedRoutes.length,
      totalRoutes: GAZETTEER_ROUTES.length + generatedRoutes.length
    },
    resolveRegionForCoord,
    resolveCountyForCoord,
    getLocation(id) {
      return navigableById.get(id) || null;
    },
    findNearestNavigable(x, y, maxDistPx = Infinity, { allowDomainInterior = true } = {}) {
      let best = null;
      let bestD2 = maxDistPx * maxDistPx;
      for (let i = 0; i < allNavigableLocations.length; i++) {
        const n = allNavigableLocations[i];
        if (!allowDomainInterior && n.isDomainInterior) continue;
        const dx = n.x - x;
        const dy = n.y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = n;
        }
      }
      return best;
    }
  };

  if (seed === EXPANSION_DEFAULT_SEED) {
    cachedDefaultRegistry = registry;
  }
  return registry;
}

export function getDefaultExpandedWorld() {
  return buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
}

export function normalizeEdgeKey(a, b) {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Create initial deterministic regional geography & road-condition state
 * for all 68 Administrative Regions, 420 Counties, and 1,080 navigable sites.
 */
export function createInitialWorldExpansionState(seed = EXPANSION_DEFAULT_SEED, graph = null) {
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  const regionalStability = {};
  const regionalMarketAccess = {};

  for (const reg of expanded.regions) {
    const pol = POLITIES.find(p => p.id === reg.polityId);
    const stats = expanded.regionStats[reg.id] || { totalLocations: 1, portCount: 0, fortCount: 0 };
    const baseStab = reg.polityId === 'garamov_domain'
      ? 86
      : reg.polityId === 'valedorn'
        ? 64
        : reg.polityId === 'whispering_wastes'
          ? 48
          : pol?.tier === 'empire'
            ? 74
            : 71;
    const baseMarket = Math.min(96, Math.max(42,
      54 + Math.min(20, stats.totalLocations) + (stats.portCount > 0 ? 10 : 0) + (reg.polityId === 'garamov_domain' ? 6 : 0)
    ));
    regionalStability[reg.id] = baseStab;
    regionalMarketAccess[reg.id] = baseMarket;
  }

  return {
    version: 1,
    seed: Number(seed) || EXPANSION_DEFAULT_SEED,
    regionCount: expanded.counts.regions,
    countyCount: expanded.counts.counties,
    generatedLocationCount: expanded.counts.generatedLocations,
    totalNavigableLocations: expanded.counts.totalNavigableLocations,
    regionalStability,
    regionalMarketAccess,
    roadConditions: {},
    visitedGeneratedIds: []
  };
}

/**
 * Daily deterministic regional geography pulse:
 * Couples weather/winter, disrupted trade corridors, active sieges, and road wear
 * into live 68-region market access and regional stability metrics.
 */
export function tickRegionalGeographyDaily(state, graph = null) {
  if (!state) return;
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  if (!state.worldExpansion) {
    state.worldExpansion = createInitialWorldExpansionState(state.meta?.seed || EXPANSION_DEFAULT_SEED, graph);
  }
  const we = state.worldExpansion;
  const isWinter = Boolean(state.weather?.isWinter);
  const season = state.weather?.season || 'Late Autumn';
  const isDeepWinter = season === 'Deep Winter';
  const tradeRoutes = state.livingRealm?.tradeRoutes || [];
  const activeSieges = state.logistics?.activeSieges || {};

  // Build polity-level trade disruption index from live Sprint 4 trade corridors
  const polityTradeDisruption = new Map();
  for (const r of tradeRoutes) {
    const flow = Number(r.currentFlowRatio ?? 1);
    if (flow >= 0.92 && r.status === 'open') continue;
    const penalty = r.status === 'blockaded' ? 22 : r.status === 'disrupted' ? 14 : 6;
    const touchedPolities = new Set();
    for (const nodeId of (r.nodes || [])) {
      const node = graph?.getNode?.(nodeId) || expanded.getLocation(nodeId);
      if (node?.polityId) touchedPolities.add(node.polityId);
    }
    for (const pid of touchedPolities) {
      polityTradeDisruption.set(pid, Math.min(34, (polityTradeDisruption.get(pid) || 0) + penalty));
    }
  }

  // Regions with active sieges
  const besiegedRegions = new Set();
  for (const sid of Object.keys(activeSieges)) {
    const node = graph?.getNode?.(sid) || expanded.getLocation(sid);
    if (node) {
      const reg = node.regionId
        ? expanded.regionById.get(node.regionId)
        : expanded.resolveRegionForCoord(node.polityId, node.x, node.y);
      if (reg) besiegedRegions.add(reg.id);
    }
  }

  // Sparse road wear & seasonal maintenance recovery
  const roadConditions = we.roadConditions || (we.roadConditions = {});
  for (const [edgeKey, cond] of Object.entries(roadConditions)) {
    const cur = Number(cond);
    if (!Number.isFinite(cur)) {
      delete roadConditions[edgeKey];
      continue;
    }
    const next = isDeepWinter
      ? Math.max(0.65, cur - 0.01)
      : Math.min(1.0, cur + 0.025);
    if (next >= 0.995) {
      delete roadConditions[edgeKey];
    } else {
      roadConditions[edgeKey] = Math.round(next * 1000) / 1000;
    }
  }

  // Update all 68 regions deterministically (coupled to weather, trade disruptions, sieges, and 13-polity strategic AI)
  let marketSum = 0;
  const factionPostures = state.politics?.factionPostures || {};
  for (const reg of expanded.regions) {
    const stats = expanded.regionStats[reg.id] || { totalLocations: 1, portCount: 0 };
    const polPolit = state.livingRealm?.polityPolitics?.[reg.polityId];
    const posture = factionPostures[reg.polityId] || null;
    const baseMarket = Math.min(96, Math.max(44,
      54 + Math.min(20, stats.totalLocations) + (stats.portCount > 0 ? 10 : 0) + (reg.polityId === 'garamov_domain' ? 6 : 0)
    ));
    const winterDrag = isWinter && reg.centroidY < 3900 ? (isDeepWinter ? 9 : 4) : 0;
    const tradeDrag = polityTradeDisruption.get(reg.polityId) || 0;
    const siegeDrag = besiegedRegions.has(reg.id) ? 18 : 0;
    const grainShortageDrag = posture && Number.isFinite(posture.grainWeeks) && posture.grainWeeks < 9
      ? Math.round((9 - posture.grainWeeks) * 2.2)
      : 0;
    const postureMarketMod = posture && Number.isFinite(posture.marketModifier) ? posture.marketModifier : 0;
    const targetMarket = Math.max(18, Math.min(98, baseMarket - winterDrag - tradeDrag - siegeDrag - grainShortageDrag + postureMarketMod));

    const prevMarket = Number(we.regionalMarketAccess[reg.id] ?? baseMarket);
    const nextMarket = Math.round((prevMarket * 0.72 + targetMarket * 0.28) * 10) / 10;
    we.regionalMarketAccess[reg.id] = nextMarket;
    marketSum += nextMarket;

    const polLegit = polPolit?.legitimacy ?? (reg.polityId === 'garamov_domain' ? 84 : 70);
    const postureStabMod = posture && Number.isFinite(posture.stabilityModifier) ? posture.stabilityModifier : 0;
    const targetStab = Math.max(20, Math.min(96,
      polLegit * 0.62 + nextMarket * 0.38 - (besiegedRegions.has(reg.id) ? 14 : 0) - grainShortageDrag * 0.8 + postureStabMod
    ));
    const prevStab = Number(we.regionalStability[reg.id] ?? 72);
    we.regionalStability[reg.id] = Math.round((prevStab * 0.8 + targetStab * 0.2) * 10) / 10;
  }

  if (state.economy) {
    state.economy.regionalMarketAccessAvg = Math.round((marketSum / Math.max(1, expanded.regions.length)) * 10) / 10;
  }
}

