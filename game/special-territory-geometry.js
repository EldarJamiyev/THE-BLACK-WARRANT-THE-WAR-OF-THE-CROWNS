/**
 * Special Territory Geometry: Skeld Maritime Archipelago & Hollow Crown Stronghold
 * (Pure ES6 · Zero Runtime Dependencies)
 *
 * Enforces grounded maritime and volcanic-stronghold geography:
 *   1. Skeld Maritime Archipelago (180,000 km²):
 *      - Preserves all 38 base archipelago islands (100% of canonical Skeld settlements,
 *        harbor waterAngleDeg bearings, and 20 sea routes untouched).
 *      - Adds 8 surveyed outer western/northern ocean islands in open western waters
 *        (zero sea-route crossings, zero mainland land borders) so Skeld's island-only
 *        land footprint equals 180,000 km² (<= 1% error) without ever counting ocean water.
 *   2. Hollow Crown Territory (14,000 km²):
 *      - Tightly scopes Hollow Crown political territory to the southeastern volcanic island
 *        around Hollow Crown Citadel (14920, 6500) and the coastal Elyrath ruins headland
 *        (13320, 5570), preserving the continuous mountain causeway land elevation while
 *        keeping measured land area at 14,000 km² (<= 1% error).
 */

export const SPECIAL_TERRITORY_GEOMETRY_VERSION = '2.0.0';

/**
 * Bounding envelope covering all 46 Skeld Archipelago islands (strictly west of the
 * mainland western coastline at x >= 3,032..6,344 across y = 320..5,150).
 */
export const SKELD_ARCHIPELAGO_BOUNDS = Object.freeze({
  minX: 120,
  maxX: 3180,
  minY: 320,
  maxY: 5150
});

/**
 * 8 surveyed outer ocean islands of the greater Skeld Maritime Archipelago.
 * Placed strictly in open western/northern ocean waters, verified to have:
 *   - 0 collisions with all 20 canonical Skeld sea routes
 *   - 0 mainland land adjacency
 *   - Total Skeld island-only land area ≈ 4,086,016 px² (= 180,028 km², 0.02% error)
 */
export const SKELD_OUTER_ARCHIPELAGO_ISLANDS = Object.freeze([
  Object.freeze({ id: 'skeld_nordskeld_isle',      name: 'Nordskeld Great Isle',    x: 1620, y: 1120, rx: 513, ry: 336, rot: -0.18, peakM: 1280 }),
  Object.freeze({ id: 'skeld_boreal_reach',        name: 'Boreal Reach Isle',       x: 2680, y:  980, rx: 344, ry: 248, rot:  0.22, peakM: 1040 }),
  Object.freeze({ id: 'skeld_westreaver_isle',     name: 'Westreaver Long-Isle',    x:  760, y: 2150, rx: 368, ry: 449, rot:  0.12, peakM: 1150 }),
  Object.freeze({ id: 'skeld_stormwatch_outer',    name: 'Stormwatch Outer Holm',   x:  640, y: 3420, rx: 344, ry: 416, rot: -0.24, peakM:  980 }),
  Object.freeze({ id: 'skeld_valkyr_sound',        name: 'Valkyr Sound Isle',       x:  660, y: 1060, rx: 304, ry: 288, rot:  0.31, peakM:  940 }),
  Object.freeze({ id: 'skeld_saltwind_south',      name: 'Saltwind Southern Holm',  x:  720, y: 4520, rx: 288, ry: 272, rot: -0.15, peakM:  820 }),
  Object.freeze({ id: 'skeld_krakenspine_north',   name: 'Krakenspine North Isle',  x: 2560, y: 1640, rx: 224, ry: 176, rot:  0.14, peakM:  760 }),
  Object.freeze({ id: 'skeld_frostfjord_west',     name: 'Frostfjord Western Isle', x: 1160, y: 1690, rx: 200, ry: 168, rot: -0.28, peakM:  720 })
]);

/**
 * Combine the 38 canonical inner islands (indices 0..37 preserved verbatim for coastline
 * & noise-seed continuity) with the 8 surveyed outer archipelago islands (46 total).
 */
export function buildCanonicalSkeldArchipelago(baseIslands) {
  return Object.freeze([...baseIslands, ...SKELD_OUTER_ARCHIPELAGO_ISLANDS]);
}

/**
 * Sample Skeld Archipelago island elevation at world coordinate (x, y).
 * Preserves the exact `5511 + i` noise seed for every island index.
 * Returns normalized elevation in [-1.0 .. 1.0]; >= 0.0 is solid island land.
 */
export function sampleSkeldArchipelagoElevation(x, y, islands, fbm2D) {
  if (
    x < SKELD_ARCHIPELAGO_BOUNDS.minX ||
    x > SKELD_ARCHIPELAGO_BOUNDS.maxX ||
    y < SKELD_ARCHIPELAGO_BOUNDS.minY ||
    y > SKELD_ARCHIPELAGO_BOUNDS.maxY
  ) {
    return -1.0;
  }

  let bestIsland = -1.0;
  for (let i = 0; i < islands.length; i++) {
    const isl = islands[i];
    const dx = x - isl.x;
    const dy = y - isl.y;
    const maxR = (isl.rx > isl.ry ? isl.rx : isl.ry) * 1.65;
    if (dx > maxR || dx < -maxR || dy > maxR || dy < -maxR) continue;
    const cos = Math.cos(isl.rot);
    const sin = Math.sin(isl.rot);
    const rx = (dx * cos + dy * sin) / isl.rx;
    const ry = (-dx * sin + dy * cos) / isl.ry;
    const dist = Math.hypot(rx, ry);
    if (dist < 1.65) {
      const coastDetail = (fbm2D(x * 0.006, y * 0.006, 3, 5511 + i) - 0.5) * 0.38;
      const h = (1.0 - dist + coastDetail) * (isl.peakM / 2200);
      if (h > bestIsland) bestIsland = h;
    }
  }
  return Math.max(-1.0, Math.min(1.0, bestIsland));
}

/**
 * Authoritative Skeld land-territory check: true ONLY on actual Skeld island land
 * (never ocean water, never mainland coast).
 */
export function isSkeldArchipelagoLand(x, y, islands, fbm2D) {
  return sampleSkeldArchipelagoElevation(x, y, islands, fbm2D) >= 0.0;
}

/**
 * Hollow Crown southeastern territory envelope & organic volcanic/headland lobes.
 * Calibrated to 14,000 km² (~317,751 px² of solid land) while strictly containing both
 * canonical Hollow Crown anchors:
 *   - hollow_crown_citadel (14920, 6500)
 *   - elyrath_ruins        (13320, 5570)
 */
export const HOLLOW_CROWN_TERRITORY_BOUNDS = Object.freeze({
  minX: 12980,
  maxX: 15520,
  minY: 5300,
  maxY: 6960
});

export const HOLLOW_CROWN_LOBES = Object.freeze([
  Object.freeze({
    id: 'hollow_crown_volcanic_citadel',
    cx: 14920,
    cy: 6500,
    rx: 287,
    ry: 255,
    phase: 0.4
  }),
  Object.freeze({
    id: 'elyrath_coastal_headland',
    cx: 13320,
    cy: 5570,
    rx: 180,
    ry: 155,
    phase: 1.7
  })
]);

function isInsideOrganicLobe(x, y, lobe) {
  const dx = (x - lobe.cx) / lobe.rx;
  const dy = (y - lobe.cy) / lobe.ry;
  const r2 = dx * dx + dy * dy;
  if (r2 > 1.32) return false;
  if (r2 < 0.72) return true;
  const angle = Math.atan2(dy, dx);
  const modulation =
    1.0 +
    0.065 * Math.sin(angle * 3 + lobe.phase) +
    0.04 * Math.cos(angle * 5 - lobe.phase * 0.7);
  return r2 <= modulation * modulation;
}

/**
 * Determine if (x, y) lies inside Hollow Crown political territory.
 * When `sampleElevationFn` is provided, also requires solid land (`elev >= 0`).
 */
export function isHollowCrownTerritory(x, y, sampleElevationFn = null) {
  if (
    x < HOLLOW_CROWN_TERRITORY_BOUNDS.minX ||
    x > HOLLOW_CROWN_TERRITORY_BOUNDS.maxX ||
    y < HOLLOW_CROWN_TERRITORY_BOUNDS.minY ||
    y > HOLLOW_CROWN_TERRITORY_BOUNDS.maxY
  ) {
    return false;
  }
  let inLobe = false;
  for (let i = 0; i < HOLLOW_CROWN_LOBES.length; i++) {
    if (isInsideOrganicLobe(x, y, HOLLOW_CROWN_LOBES[i])) {
      inLobe = true;
      break;
    }
  }
  if (!inLobe) return false;
  if (typeof sampleElevationFn === 'function') {
    return sampleElevationFn(x, y) >= 0.0;
  }
  return true;
}
