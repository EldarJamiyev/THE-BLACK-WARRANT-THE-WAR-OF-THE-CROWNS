/**
 * World Geography Single Source of Truth Contract (Pure ES6 · Zero Runtime Dependencies)
 *
 * Authoritative bridge reconciling:
 *   - POLITIES (game/canon-data.js) — single source of canonical polity areaKm2 & identity
 *   - CANON_SETTLEMENTS (game/canon-data.js) — Campaign Day 1 operational settlements (120)
 *   - GAZETTEER_LOCATIONS & GAZETTEER_ROUTES (game/world-gazetteer.js) — canonical gazetteer (120)
 *   - DOMAIN_SURVEY_REGISTRY & CANON_ANCHORS (game/canon-data.js) — Great Garamov Survey constants
 *
 * Ownership Semantics (strictly separated):
 *   1. `polityId`           — Permanent canonical/geographic polity of a coordinate or holding
 *   2. `ownerPolityId`      — Current legal/sovereign owner (changes only via ratified treaty/edict)
 *   3. `controllerPolityId` — Current military occupier/controller (changes via siege/conquest)
 */

import {
  POLITIES,
  CANON_SETTLEMENTS,
  CANON_ANCHORS,
  DOMAIN_SURVEY_REGISTRY
} from './canon-data.js';
import { GAZETTEER_LOCATIONS, GAZETTEER_ROUTES } from './world-gazetteer.js';

export const WORLD_GEOGRAPHY_CONSTANTS = Object.freeze({
  worldWidth: 16384,
  worldHeight: 8192,
  kmPerPixel: 0.28,
  km2PerPixel2: 0.28 * 0.28, // 0.0784 km² per pixel² at route-pacing scale
  canonicalLocationCount: 120,
  generatedLocationCount: 960,
  navigableLocationCount: 1080,
  regionCount: 68,
  countyCount: 420,
  validatedRouteMin: 2110,
  validatedRouteBaseline: 2357,
  majorRiverCount: 18,
  defaultExpansionSeed: 8420914,
  domainAreaKm2: CANON_ANCHORS.domainAreaKm2,           // 18,240 km²
  domainPerimeterKm: CANON_ANCHORS.domainFrontierKm,    // 565.0 km
  domainPillarCount: CANON_ANCHORS.principalPillars,    // 121
  domainGatewayCount: 14,
  domainWatchStationCount: CANON_ANCHORS.watchStations, // 31 (11 signal towers + 20 seasonal posts)
  domainSectorCount: CANON_ANCHORS.domainSectors,       // 7
  totalCanonicalOuterAreaKm2: 2761000,
  exclusiveMainlandAreaKm2: 2548760
});

export const PREFERRED_AREA_ERROR_PCT = 3.0;
export const MAX_AREA_ERROR_PCT = 5.0;

/**
 * Authoritative territory classification for all 13 polities.
 * Distinguishes:
 *   - mainland_power_diagram (10 polities calibrated on mainland land mass)
 *   - nested_domain          (Garamov Domain, nested strictly inside Garam; never double-counted)
 *   - maritime_archipelago   (Skeld, island-only archipelago with 0 mainland borders)
 *   - special_stronghold     (Hollow Crown, SE volcanic island + Elyrath coastal headland)
 */
export const TERRITORY_CLASSIFICATION = Object.freeze({
  garamov_domain: Object.freeze({
    id: 'garamov_domain',
    kind: 'nested_domain',
    parentPolityId: 'garam',
    includedInMainlandCalibration: false,
    countedInOuterWorldSum: false,
    maritimeOnly: false
  }),
  garam: Object.freeze({
    id: 'garam',
    kind: 'mainland_power_diagram',
    nestedChildPolityId: 'garamov_domain',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  valedorn: Object.freeze({
    id: 'valedorn',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  ashen: Object.freeze({
    id: 'ashen',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  steppe: Object.freeze({
    id: 'steppe',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  avarran: Object.freeze({
    id: 'avarran',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  ordel: Object.freeze({
    id: 'ordel',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  skeld: Object.freeze({
    id: 'skeld',
    kind: 'maritime_archipelago',
    includedInMainlandCalibration: false,
    countedInOuterWorldSum: true,
    maritimeOnly: true
  }),
  thornwald: Object.freeze({
    id: 'thornwald',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  veyrmark: Object.freeze({
    id: 'veyrmark',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  lumenhold: Object.freeze({
    id: 'lumenhold',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  marcher: Object.freeze({
    id: 'marcher',
    kind: 'mainland_power_diagram',
    includedInMainlandCalibration: true,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  }),
  hollow_crown: Object.freeze({
    id: 'hollow_crown',
    kind: 'special_stronghold',
    includedInMainlandCalibration: false,
    countedInOuterWorldSum: true,
    maritimeOnly: false
  })
});

export const REQUIRED_MAINLAND_ADJACENCIES = Object.freeze([
  ['garam', 'avarran'],
  ['garam', 'valedorn'],
  ['garam', 'steppe'],
  ['avarran', 'valedorn'],
  ['avarran', 'ashen'],
  ['valedorn', 'ashen'],
  ['valedorn', 'steppe'],
  ['valedorn', 'ordel'],
  ['valedorn', 'thornwald'],
  ['ashen', 'thornwald'],
  ['steppe', 'ordel'],
  ['ordel', 'thornwald']
]);

/**
 * Canonical polity areas derived directly from POLITIES (zero duplicated manual constants).
 */
export const CANONICAL_POLITY_AREA_BY_ID = Object.freeze(
  Object.fromEntries(POLITIES.map(p => [p.id, Number(p.areaKm2) || 0]))
);

/**
 * Total canonical outer-world land area (2,761,000 km²).
 * Garam's 420,000 km² includes the nested 18,240 km² Garamov Domain (never double-counted).
 */
export const TOTAL_CANONICAL_WORLD_AREA_KM2 = POLITIES.reduce((sum, p) => {
  const cls = TERRITORY_CLASSIFICATION[p.id];
  return cls && cls.countedInOuterWorldSum ? sum + (Number(p.areaKm2) || 0) : sum;
}, 0);

/**
 * Exclusive mainland calibration targets derived directly from POLITIES:
 *   - garam exclusive mainland = POLITIES.garam.areaKm2 - POLITIES.garamov_domain.areaKm2 (401,760 km²)
 *   - other 9 mainland polities = POLITIES[id].areaKm2
 *   - excludes skeld, hollow_crown, and nested garamov_domain
 * Sum = 2,548,760 km².
 */
export const EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2 = Object.freeze(
  Object.fromEntries(
    POLITIES
      .filter(p => TERRITORY_CLASSIFICATION[p.id]?.includedInMainlandCalibration)
      .map(p => {
        const cls = TERRITORY_CLASSIFICATION[p.id];
        const nestedDeduction = cls.nestedChildPolityId
          ? (CANONICAL_POLITY_AREA_BY_ID[cls.nestedChildPolityId] || 0)
          : 0;
        return [p.id, (Number(p.areaKm2) || 0) - nestedDeduction];
      })
  )
);

export const MAINLAND_CALIBRATION_POLITY_IDS = Object.freeze(
  Object.keys(EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2)
);

export const EXCLUSIVE_MAINLAND_TOTAL_KM2 = MAINLAND_CALIBRATION_POLITY_IDS.reduce(
  (sum, id) => sum + EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2[id],
  0
);

/**
 * Resolve the expected geographic polity returned by `resolvePolityIdAt(x, y)` for a canonical location.
 * Frostgate Outer Hall is legally administered by House Garamov (`polityId: 'garamov_domain'`)
 * yet canonically situated OUTSIDE the 565.0 km surveyed Domain boundary on the Garam approach.
 */
export function getExpectedGeographicPolityId(location) {
  if (!location) return null;
  if (location.polityId === 'garamov_domain' && location.isOutsideBoundary === true) {
    return 'garam';
  }
  return location.polityId;
}

/**
 * Normalized 120-location canonical registry reconciling CANON_SETTLEMENTS and GAZETTEER_LOCATIONS.
 * Preserves Campaign Day 1 operational baselines (`operationalPopulation`, `operationalGarrison`)
 * alongside explicit gazetteer reference baselines (`gazetteerPopulation`, `gazetteerGarrison`)
 * so Blackthorne Keep (4,400/240 operational vs 650/420 fortress-proper) and Second Founding
 * gazetteer baselines remain transparent and reconciled without mutating canonical coordinates.
 */
function buildNormalizedCanonicalRegistry() {
  const gazById = new Map(GAZETTEER_LOCATIONS.map(g => [g.id, g]));
  const canonById = new Map(CANON_SETTLEMENTS.map(s => [s.id, s]));
  const orderedIds = GAZETTEER_LOCATIONS.map(g => g.id);

  const list = orderedIds.map((id, index) => {
    const g = gazById.get(id);
    const c = canonById.get(id) || g;
    const isOutsideBoundary = Boolean(g.isOutsideBoundary);
    const isDomainInterior = Boolean(g.isDomainInterior);
    const closedFrontier = Boolean(g.closedFrontier);
    const sealed = Boolean(g.sealed);

    return Object.freeze({
      index,
      id,
      masterId: g.masterId || c.masterId || `loc_${id}`,
      name: c.name || g.name,
      gazetteerName: g.name,
      subtitle: c.subtitle || g.subtitle || '',
      polityId: g.polityId,
      expectedGeographicPolityId: getExpectedGeographicPolityId(g),
      region: g.region || c.region || '',
      tier: c.tier || g.tier,
      gazetteerTier: g.tier,
      kind: c.kind || g.kind,
      x: g.x,
      y: g.y,
      operationalPopulation: c.population,
      operationalGarrison: c.garrison,
      gazetteerPopulation: g.population,
      gazetteerGarrison: g.garrison,
      fortLevel: c.fortLevel ?? g.fortLevel,
      terrain: c.terrain || g.terrain,
      gazetteerTerrain: g.terrain,
      waterAngleDeg: g.waterAngleDeg ?? c.waterAngleDeg ?? null,
      isDomainInterior,
      isOutsideBoundary,
      closedFrontier,
      isCrossing: Boolean(g.isCrossing || c.isCrossing),
      sealed,
      canonStatus: g.canonStatus || 'CANON',
      isTierAAnchor: index < 23 || CANON_SETTLEMENTS.slice(0, 23).some(s => s.id === id)
    });
  });

  return Object.freeze(list);
}

export const CANONICAL_LOCATION_REGISTRY = buildNormalizedCanonicalRegistry();

export const CANONICAL_LOCATION_BY_ID = Object.freeze(
  Object.fromEntries(CANONICAL_LOCATION_REGISTRY.map(loc => [loc.id, loc]))
);

export function getCanonicalLocationById(id) {
  return CANONICAL_LOCATION_BY_ID[id] || null;
}

export function getCanonicalPolityAreaKm2(polityId) {
  return CANONICAL_POLITY_AREA_BY_ID[polityId] ?? null;
}

export function getTerritoryClassification(polityId) {
  return TERRITORY_CLASSIFICATION[polityId] || null;
}

/**
 * Validate reconciliation invariants between POLITIES, CANON_SETTLEMENTS, and GAZETTEER_LOCATIONS.
 */
export function validateCanonicalGazetteerReconciliation() {
  const errors = [];
  const warnings = [];

  if (POLITIES.length !== 13) {
    errors.push(`Expected 13 POLITIES, found ${POLITIES.length}`);
  }
  if (TOTAL_CANONICAL_WORLD_AREA_KM2 !== WORLD_GEOGRAPHY_CONSTANTS.totalCanonicalOuterAreaKm2) {
    errors.push(
      `Total canonical outer area mismatch: expected ${WORLD_GEOGRAPHY_CONSTANTS.totalCanonicalOuterAreaKm2}, got ${TOTAL_CANONICAL_WORLD_AREA_KM2}`
    );
  }
  if (EXCLUSIVE_MAINLAND_TOTAL_KM2 !== WORLD_GEOGRAPHY_CONSTANTS.exclusiveMainlandAreaKm2) {
    errors.push(
      `Exclusive mainland area sum mismatch: expected ${WORLD_GEOGRAPHY_CONSTANTS.exclusiveMainlandAreaKm2}, got ${EXCLUSIVE_MAINLAND_TOTAL_KM2}`
    );
  }
  if (GAZETTEER_LOCATIONS.length !== WORLD_GEOGRAPHY_CONSTANTS.canonicalLocationCount) {
    errors.push(`Expected 120 GAZETTEER_LOCATIONS, found ${GAZETTEER_LOCATIONS.length}`);
  }
  if (CANON_SETTLEMENTS.length !== WORLD_GEOGRAPHY_CONSTANTS.canonicalLocationCount) {
    errors.push(`Expected 120 CANON_SETTLEMENTS, found ${CANON_SETTLEMENTS.length}`);
  }

  const gazById = new Map(GAZETTEER_LOCATIONS.map(g => [g.id, g]));
  const canonById = new Map(CANON_SETTLEMENTS.map(s => [s.id, s]));

  for (const g of GAZETTEER_LOCATIONS) {
    const c = canonById.get(g.id);
    if (!c) {
      errors.push(`Gazetteer location missing from CANON_SETTLEMENTS: ${g.id}`);
      continue;
    }
    if (c.x !== g.x || c.y !== g.y) {
      errors.push(`Coordinate drift on ${g.id}: CANON_SETTLEMENTS=(${c.x},${c.y}) vs GAZETTEER=(${g.x},${g.y})`);
    }
    if (c.polityId !== g.polityId) {
      errors.push(`Polity drift on ${g.id}: CANON_SETTLEMENTS=${c.polityId} vs GAZETTEER=${g.polityId}`);
    }
    if (Boolean(c.isDomainInterior) !== Boolean(g.isDomainInterior)) {
      errors.push(`isDomainInterior mismatch on ${g.id}`);
    }
    if (Boolean(c.isOutsideBoundary) !== Boolean(g.isOutsideBoundary)) {
      errors.push(`isOutsideBoundary mismatch on ${g.id}`);
    }
    if (Boolean(c.sealed) !== Boolean(g.sealed)) {
      errors.push(`sealed flag mismatch on ${g.id}`);
    }
  }
  for (const c of CANON_SETTLEMENTS) {
    if (!gazById.has(c.id)) {
      errors.push(`CANON_SETTLEMENTS entry missing from GAZETTEER_LOCATIONS: ${c.id}`);
    }
  }

  // Verify Blackthorne Keep Day 1 operational baseline & explicit Keep/Ward reconciliation
  const bkCanon = canonById.get('blackthorne_keep');
  const bkGaz = gazById.get('blackthorne_keep');
  const bwGaz = gazById.get('blackthorne_ward');
  if (!bkCanon || bkCanon.population !== 4400 || bkCanon.garrison !== 240) {
    errors.push('Blackthorne Keep Day 1 operational baseline (4,400 pop / 240 garrison) was altered');
  }
  if (!bkGaz || bkGaz.population !== 650 || bkGaz.garrison !== 420) {
    warnings.push('Blackthorne Keep gazetteer fortress-proper baseline differs from 650/420');
  }
  if (!bwGaz || bwGaz.population !== 4400) {
    warnings.push('Blackthorne Ward gazetteer baseline differs from 4,400');
  }

  // Verify Widow's Notch stays sealed
  const wn = gazById.get('widows_notch');
  if (!wn || wn.sealed !== true || wn.isDomainInterior !== true) {
    errors.push("Widow's Notch must remain sealed and inside Garamov Domain");
  }
  const hasSealedWnRoute = GAZETTEER_ROUTES.some(
    r => (r.from === 'widows_notch' || r.to === 'widows_notch') && r.sealed === true
  );
  if (!hasSealedWnRoute) {
    errors.push("Widow's Notch must retain its sealed canonical route");
  }

  // Verify Domain survey registry counts
  if (DOMAIN_SURVEY_REGISTRY.sectors.length !== WORLD_GEOGRAPHY_CONSTANTS.domainSectorCount) {
    errors.push(`Expected 7 Domain survey sectors, got ${DOMAIN_SURVEY_REGISTRY.sectors.length}`);
  }
  const totalWatch =
    DOMAIN_SURVEY_REGISTRY.watchStations.signalTowers.length +
    DOMAIN_SURVEY_REGISTRY.watchStations.seasonalPosts.length;
  if (totalWatch !== WORLD_GEOGRAPHY_CONSTANTS.domainWatchStationCount) {
    errors.push(`Expected 31 Domain watch stations, got ${totalWatch}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    canonicalCount: CANONICAL_LOCATION_REGISTRY.length,
    totalCanonicalOuterAreaKm2: TOTAL_CANONICAL_WORLD_AREA_KM2,
    exclusiveMainlandAreaKm2: EXCLUSIVE_MAINLAND_TOTAL_KM2
  };
}

/**
 * Audit a map of measured polity areas (km²) against canonical POLITIES targets.
 */
export function auditPolityAreaTable(measuredKm2ByPolityId, options = {}) {
  const preferredPct = Number.isFinite(options.preferredPct) ? options.preferredPct : PREFERRED_AREA_ERROR_PCT;
  const maxPct = Number.isFinite(options.maxPct) ? options.maxPct : MAX_AREA_ERROR_PCT;

  const rows = POLITIES.map(p => {
    const canonKm2 = Number(p.areaKm2) || 0;
    const measuredKm2 = Number(measuredKm2ByPolityId?.[p.id]) || 0;
    const diffKm2 = measuredKm2 - canonKm2;
    const errorPct = canonKm2 > 0 ? (diffKm2 / canonKm2) * 100 : 0;
    const absErrorPct = Math.abs(errorPct);
    const status = absErrorPct <= preferredPct ? 'PASS' : absErrorPct <= maxPct ? 'PASS_WITHIN_MAX' : 'FAIL';
    return {
      polityId: p.id,
      name: p.name,
      classification: TERRITORY_CLASSIFICATION[p.id]?.kind || 'unknown',
      canonKm2,
      measuredKm2: Math.round(measuredKm2),
      diffKm2: Math.round(diffKm2),
      errorPct: Number(errorPct.toFixed(2)),
      absErrorPct: Number(absErrorPct.toFixed(2)),
      status
    };
  });

  const maxObservedErrorPct = rows.reduce((m, r) => Math.max(m, r.absErrorPct), 0);
  const failed = rows.filter(r => r.status === 'FAIL');
  const outsidePreferred = rows.filter(r => r.absErrorPct > preferredPct);

  return {
    valid: failed.length === 0,
    withinPreferred: outsidePreferred.length === 0,
    preferredPct,
    maxPct,
    maxObservedErrorPct: Number(maxObservedErrorPct.toFixed(2)),
    failed,
    outsidePreferred,
    rows
  };
}
