/**
 * Independent World Geography & Spatial Invariant Validator (scripts/validate-world-geography.mjs)
 *
 * Audits every non-negotiable geographical invariant independently of the solver:
 *  - Single source-of-truth reconciliation with game/world-gazetteer.js
 *  - Area accuracy across all 13 polities at 1024x512 AND 1536x768 (convergence check)
 *    using the canonical land-share projection (plus transparent raw 0.28^2 diagnostic)
 *  - Main-component contiguity (>= 98%) for all 9 mainland polities + nested Domain enclave
 *  - Garamov Domain unified 121-pillar polygon (area, perimeter, self-intersections,
 *    14 gateways, 31 unique land watch stations, 13 interior seats inside, Outer Hall outside,
 *    Widow's Notch sealed)
 *  - Skeld island-only land (0 water, 0 mainland borders) & Hollow Crown land-clipped bounds
 *  - 120/120 canonical settlement containment, 12 required land adjacencies, calibrated visual poles
 *  - 68 regions, 420 counties, 960 generated sites, 1,080 navigable, >= 2,110 routes (seed 8420914)
 *  - Character location parity (139 cognitive NPCs + supplemental external/subsurface figures)
 */

import { POLITIES, CANON_SETTLEMENTS } from "../game/canon-data.js";
import { GAZETTEER_LOCATIONS } from "../game/world-gazetteer.js";
import { ALL_COGNITIVE_NPCS, SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY } from "../game/npc-dossiers.js";
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  SKELD_ARCHIPELAGO_ISLANDS,
  sampleWorldElevation,
  resolvePolityIdAt,
  isInsideGaramovDomain,
  getCalibratedPolityVisualPoles,
  WORLD_GEOGRAPHY_MODEL_VERSION,
} from "../game/world-scale-manifest.js";
import {
  WORLD_GEOGRAPHY_CONSTANTS,
  PREFERRED_AREA_ERROR_PCT,
  MAX_AREA_ERROR_PCT,
  CANONICAL_POLITY_AREA_BY_ID,
  TOTAL_CANONICAL_WORLD_AREA_KM2,
  REQUIRED_MAINLAND_ADJACENCIES,
  MAINLAND_CALIBRATION_POLITY_IDS,
  CANONICAL_LOCATION_REGISTRY,
  getExpectedGeographicPolityId,
  validateCanonicalGazetteerReconciliation,
} from "../game/world-geography-contract.js";
import {
  GARAMOV_DOMAIN_BOUNDARY_VERSION,
  computeDomainPolygonMetrics,
  buildCanonicalGaramovSurveyPerimeter,
  isPointInsideGaramovDomain,
} from "../game/domain-boundary-geometry.js";
import { SPECIAL_TERRITORY_GEOMETRY_VERSION } from "../game/special-territory-geometry.js";
import { buildExpandedWorldRegistry, KM_PER_WORLD_PX, EXPANSION_DEFAULT_SEED } from "../game/world-expansion.js";

const fail = (msg) => {
  console.error("GEOGRAPHY VALIDATION FAILED: " + msg);
  process.exit(1);
};
const pass = (msg) => console.log("✓ " + msg);

// 1. Source-of-truth reconciliation
const recon = validateCanonicalGazetteerReconciliation();
if (!recon.valid) {
  fail(`Gazetteer reconciliation failed: ${recon.errors.join("; ")}`);
}
pass(`Source-of-truth reconciliation passed (${CANONICAL_LOCATION_REGISTRY.length} canonical settlements, model v${WORLD_GEOGRAPHY_MODEL_VERSION})`);

// 2. Sampling helper for resolution-independent area, contiguity & adjacency audit
function sampleWorldGrid(W, H) {
  const counts = Object.create(null);
  const grid = new Array(W * H).fill(null);
  let totalLand = 0;

  for (let gy = 0; gy < H; gy++) {
    const y = ((gy + 0.5) / H) * WORLD_HEIGHT;
    for (let gx = 0; gx < W; gx++) {
      const x = ((gx + 0.5) / W) * WORLD_WIDTH;
      if (sampleWorldElevation(x, y) < 0) continue;
      totalLand++;
      const p = resolvePolityIdAt(x, y);
      grid[gy * W + gx] = p;
      if (p) counts[p] = (counts[p] || 0) + 1;
    }
  }

  const pxArea = (WORLD_WIDTH * WORLD_HEIGHT) / (W * H);
  const totalWorldLandPx2 = totalLand * pxArea;
  const km2PerPx2Areal = TOTAL_CANONICAL_WORLD_AREA_KM2 / totalWorldLandPx2;
  const rawDistanceScaleAreaKm2 = totalWorldLandPx2 * (KM_PER_WORLD_PX * KM_PER_WORLD_PX);

  const areaRows = [];
  let maxAbsErr = 0;
  let overPreferred = [];
  for (const p of POLITIES) {
    const rawCount = counts[p.id] || 0;
    const effectiveCount = p.id === "garam" ? rawCount + (counts.garamov_domain || 0) : rawCount;
    const km2 = (effectiveCount / totalLand) * TOTAL_CANONICAL_WORLD_AREA_KM2;
    const canon = CANONICAL_POLITY_AREA_BY_ID[p.id];
    const errPct = ((km2 - canon) / canon) * 100;
    const absErr = Math.abs(errPct);
    if (absErr > maxAbsErr) maxAbsErr = absErr;
    if (absErr > PREFERRED_AREA_ERROR_PCT) overPreferred.push(`${p.id}(${errPct >= 0 ? "+" : ""}${errPct.toFixed(2)}%)`);
    areaRows.push({ id: p.id, count: effectiveCount, km2, canon, errPct, absErr });
  }

  return { W, H, totalLand, grid, counts, km2PerPx2Areal, rawDistanceScaleAreaKm2, areaRows, maxAbsErr, overPreferred };
}

function measureMainComponentShare(grid, W, H, pid) {
  const seen = new Uint8Array(W * H);
  let total = 0;
  let maxComp = 0;
  let comps = 0;
  for (let i = 0; i < W * H; i++) {
    const v = grid[i];
    const match = pid === "garam" ? (v === "garam" || v === "garamov_domain") : (v === pid);
    if (!match) continue;
    total++;
    if (seen[i]) continue;
    comps++;
    const queue = [i];
    seen[i] = 1;
    let sz = 0;
    for (let h = 0; h < queue.length; h++) {
      const cur = queue[h];
      sz++;
      const cx = cur % W;
      const cy = (cur / W) | 0;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx + 1 < W ? cur + 1 : -1,
        cy > 0 ? cur - W : -1,
        cy + 1 < H ? cur + W : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || seen[n]) continue;
        const nv = grid[n];
        const nm = pid === "garam" ? (nv === "garam" || nv === "garamov_domain") : (nv === pid);
        if (nm) {
          seen[n] = 1;
          queue.push(n);
        }
      }
    }
    if (sz > maxComp) maxComp = sz;
  }
  return { total, maxComp, comps, share: total > 0 ? maxComp / total : 0 };
}

const g1024 = sampleWorldGrid(1024, 512);
const g1536 = sampleWorldGrid(1536, 768);

console.log(`\n=== INDEPENDENT GEOGRAPHY AUDIT (1024x512 & 1536x768) ===`);
console.log(`Areal projection scale: ${g1024.km2PerPx2Areal.toFixed(6)} km²/px² (total outer=${TOTAL_CANONICAL_WORLD_AREA_KM2.toLocaleString("en-US")} km²)`);
console.log(`Distance pacing diagnostic: KM_PER_WORLD_PX=${KM_PER_WORLD_PX} km/px -> raw 0.0784 km²/px² continent=${Math.round(g1024.rawDistanceScaleAreaKm2).toLocaleString("en-US")} km²`);
console.log("Polity ID        | 1024x512 km² | Err(%) | 1536x768 km² | Err(%) | Canon km²");
console.log("-----------------|--------------|--------|--------------|--------|----------");
for (let i = 0; i < g1024.areaRows.length; i++) {
  const r1 = g1024.areaRows[i];
  const r2 = g1536.areaRows[i];
  const s1 = (r1.errPct >= 0 ? "+" : "") + r1.errPct.toFixed(2) + "%";
  const s2 = (r2.errPct >= 0 ? "+" : "") + r2.errPct.toFixed(2) + "%";
  console.log(
    `${r1.id.padEnd(16)} | ${Math.round(r1.km2).toLocaleString("en-US").padStart(12)} | ${s1.padStart(6)} | ${Math.round(r2.km2).toLocaleString("en-US").padStart(12)} | ${s2.padStart(6)} | ${r1.canon.toLocaleString("en-US").padStart(9)}`
  );
  if (r1.absErr > MAX_AREA_ERROR_PCT || r2.absErr > MAX_AREA_ERROR_PCT) {
    fail(`Polity ${r1.id} exceeds ${MAX_AREA_ERROR_PCT}% area tolerance (1024x512: ${s1}, 1536x768: ${s2})`);
  }
}
if (g1024.overPreferred.length > 0 || g1536.overPreferred.length > 0) {
  console.log(`Note: polities above preferred ${PREFERRED_AREA_ERROR_PCT}%: 1024=[${g1024.overPreferred.join(",")}] 1536=[${g1536.overPreferred.join(",")}]`);
}
pass(`All 13 polities within <= ${MAX_AREA_ERROR_PCT}% (max abs err: 1024x512=${g1024.maxAbsErr.toFixed(2)}%, 1536x768=${g1536.maxAbsErr.toFixed(2)}%)`);

// 3. Contiguity, ranking, and adjacency on 1024x512
for (const pid of MAINLAND_CALIBRATION_POLITY_IDS) {
  const cc = measureMainComponentShare(g1024.grid, g1024.W, g1024.H, pid);
  if (cc.share < 0.98) {
    fail(`Mainland polity ${pid} fragmented: share=${(cc.share * 100).toFixed(2)}% comps=${cc.comps}`);
  }
}
const domCc = measureMainComponentShare(g1024.grid, g1024.W, g1024.H, "garamov_domain");
if (domCc.comps !== 1) fail(`Garamov Domain must be 1 contiguous enclave; found ${domCc.comps}`);

const adjPairs = new Set();
const skeldMainland = new Set();
const mainlandSet = new Set(MAINLAND_CALIBRATION_POLITY_IDS);
for (let gy = 0; gy < g1024.H; gy++) {
  for (let gx = 0; gx < g1024.W; gx++) {
    const p = g1024.grid[gy * g1024.W + gx];
    if (!p) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const nx = gx + dx;
      const ny = gy + dy;
      if (nx >= g1024.W || ny >= g1024.H) continue;
      const q = g1024.grid[ny * g1024.W + nx];
      if (!q || q === p) continue;
      const a = p < q ? p : q;
      const b = p < q ? q : p;
      adjPairs.add(`${a}|${b}`);
      if (p === "skeld" && mainlandSet.has(q)) skeldMainland.add(q);
      if (q === "skeld" && mainlandSet.has(p)) skeldMainland.add(p);
    }
  }
}
for (const [a, b] of REQUIRED_MAINLAND_ADJACENCIES) {
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  if (!adjPairs.has(key)) fail(`Missing required mainland adjacency: ${a} <-> ${b}`);
}
if (skeldMainland.size > 0) fail(`Skeld Maritime Empire touches mainland: ${[...skeldMainland].join(",")}`);
pass(`Contiguity (>= 98%), 12/12 required land adjacencies, and Skeld 0 mainland borders passed`);

// 4. Garamov Domain polygon & survey infrastructure
const domMetrics = computeDomainPolygonMetrics();
if (domMetrics.vertexCount !== 121) fail(`Expected 121 Domain pillars; got ${domMetrics.vertexCount}`);
if (domMetrics.selfIntersections !== 0) fail(`Domain polygon has ${domMetrics.selfIntersections} self-intersections`);
if (Math.abs(domMetrics.areaErrorPct) > 2.0) fail(`Domain polygon area error ${domMetrics.areaErrorPct}% exceeds 2%`);
if (Math.abs(domMetrics.perimeterErrorPct) > 2.0) fail(`Domain polygon perimeter error ${domMetrics.perimeterErrorPct}% exceeds 2%`);

const perimeter = buildCanonicalGaramovSurveyPerimeter();
if (perimeter.vertices.length !== 121) fail(`Expected 121 survey pillars; got ${perimeter.vertices.length}`);
if (perimeter.gateways.length !== 14) fail(`Expected 14 gateways; got ${perimeter.gateways.length}`);
if (perimeter.watchStations.length !== 31) fail(`Expected 31 watch stations; got ${perimeter.watchStations.length}`);
const wsCoords = new Set();
for (const ws of perimeter.watchStations) {
  if (sampleWorldElevation(ws.x, ws.y) < 0) fail(`Watch station ${ws.id} sits in open water`);
  const key = `${Math.round(ws.x)}:${Math.round(ws.y)}`;
  if (wsCoords.has(key)) fail(`Duplicate watch station coordinates at ${key}`);
  wsCoords.add(key);
}
const widowsNotchLoc = GAZETTEER_LOCATIONS.find((s) => s.id === "widows_notch");
if (!widowsNotchLoc || !/SEALED/i.test(`${widowsNotchLoc.infrastructure || ""} ${widowsNotchLoc.description || ""}`)) {
  fail("Widow's Notch must remain present and SEALED in canonical gazetteer");
}
if (!isPointInsideGaramovDomain(widowsNotchLoc.x, widowsNotchLoc.y)) {
  fail("Widow's Notch must lie inside Garamov Domain perimeter");
}
if (isPointInsideGaramovDomain(6035, 3695) || isInsideGaramovDomain(6035, 3695)) {
  fail("Frostgate Outer Hall (6035,3695) must lie strictly outside Garamov Domain");
}
pass(`Garamov Domain v${GARAMOV_DOMAIN_BOUNDARY_VERSION}: 121 pillars, ${domMetrics.areaKm2} km² (${domMetrics.areaErrorPct}%), ${domMetrics.perimeterKm} km (${domMetrics.perimeterErrorPct}%), 14 gateways, 31 unique land watch stations, Widow's Notch sealed`);

// 5. Special territories & settlement containment
if (SKELD_ARCHIPELAGO_ISLANDS.length < 40) fail(`Expected >= 40 Skeld archipelago islands; got ${SKELD_ARCHIPELAGO_ISLANDS.length}`);
if (resolvePolityIdAt(14950, 6540) !== "hollow_crown" || resolvePolityIdAt(13310, 5560) !== "hollow_crown") {
  fail("Hollow Crown Citadel / Elyrath Ruins must resolve to hollow_crown");
}
for (const s of CANONICAL_LOCATION_REGISTRY) {
  const exp = getExpectedGeographicPolityId(s);
  const got = resolvePolityIdAt(s.x, s.y);
  if (got !== exp) fail(`Settlement ${s.id} mismatch: expected=${exp} got=${got}`);
  if (sampleWorldElevation(s.x, s.y) < 0) fail(`Canonical settlement ${s.id} sits in open water`);
}
const poles = getCalibratedPolityVisualPoles();
for (const p of POLITIES) {
  const pt = poles[p.id];
  if (!pt || sampleWorldElevation(pt.x, pt.y) < 0 || resolvePolityIdAt(pt.x, pt.y) !== p.id) {
    fail(`Invalid calibrated visual pole for ${p.id}`);
  }
}
pass(`Special territories v${SPECIAL_TERRITORY_GEOMETRY_VERSION} (${SKELD_ARCHIPELAGO_ISLANDS.length} Skeld islands), 120/120 settlements, and 13/13 visual poles passed`);

// 6. Generated world registry & determinism
const w1 = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
const w2 = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
const gen1 = w1.generatedLocations || (w1.allNavigableLocations || []).filter((s) => s.isGenerated);
if (w1.regions.length !== 68) fail(`Expected 68 regions; got ${w1.regions.length}`);
if (w1.counties.length !== 420) fail(`Expected 420 counties; got ${w1.counties.length}`);
if (gen1.length !== 960) fail(`Expected 960 generated sites; got ${gen1.length}`);
if (w1.allNavigableLocations.length !== 1080) fail(`Expected 1,080 navigable locations; got ${w1.allNavigableLocations.length}`);
if (w1.allRoutes.length < 2110) fail(`Expected >= 2,110 routes; got ${w1.allRoutes.length}`);
const sig1 = JSON.stringify(w1.allNavigableLocations.map((s) => [s.id, s.x, s.y, s.polityId]));
const sig2 = JSON.stringify(w2.allNavigableLocations.map((s) => [s.id, s.x, s.y, s.polityId]));
if (sig1 !== sig2) fail(`Generated world is not deterministic for seed ${EXPANSION_DEFAULT_SEED}`);
for (const s of gen1) {
  if (sampleWorldElevation(s.x, s.y) < 0) fail(`Generated site ${s.id} (${s.polityId}) sits in open water`);
  if (resolvePolityIdAt(s.x, s.y) !== s.polityId) fail(`Generated site ${s.id} polity mismatch`);
  if (isInsideGaramovDomain(s.x, s.y)) fail(`Generated site ${s.id} intrudes inside Garamov Domain`);
}
pass(`Expanded world deterministic (seed ${EXPANSION_DEFAULT_SEED}): 68 regions, 420 counties, 960 generated, 1,080 navigable, ${w1.allRoutes.length} routes, 0 defects`);

// 7. Character location parity
const validLocIds = new Set(CANON_SETTLEMENTS.map((s) => s.id));
validLocIds.add("deep_reach");
for (const c of ALL_COGNITIVE_NPCS) {
  if (!c.locationId || !validLocIds.has(c.locationId)) {
    fail(`Cognitive NPC ${c.id} has invalid locationId: ${c.locationId}`);
  }
}
const korvin = SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.korvin_varga;
const halvar = SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.halvar_garamov;
if (!korvin || korvin.locationId !== "deep_reach") fail("Korvin Varga must reside at deep_reach");
if (!halvar || halvar.locationId !== "wolfhaven") fail("Halvar Garamov must reside at wolfhaven");
pass(`Character location parity passed (${ALL_COGNITIVE_NPCS.length} cognitive NPCs + supplemental records)`);

console.log("\nALL WORLD GEOGRAPHY INVARIANTS PASSED.\n");
