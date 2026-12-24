import test from "node:test";
import assert from "node:assert/strict";
import {
  GARAMOV_DOMAIN_BOUNDARY_VERSION,
  GARAMOV_DOMAIN_POLYGON,
  computeDomainPolygonMetrics,
  countDomainPolygonSelfIntersections,
  buildCanonicalGaramovSurveyPerimeter,
  isPointInsideGaramovDomain,
} from "../game/domain-boundary-geometry.js";
import { sampleWorldElevation, isInsideGaramovDomain, resolvePolityIdAt } from "../game/world-scale-manifest.js";
import { CANONICAL_LOCATION_REGISTRY } from "../game/world-geography-contract.js";
import { GAZETTEER_LOCATIONS } from "../game/world-gazetteer.js";

test("Garamov Domain polygon has 121 pillars, zero self-intersections, and matches 18,240 km² / 565 km", () => {
  assert.equal(GARAMOV_DOMAIN_BOUNDARY_VERSION, "2.0.0");
  assert.equal(GARAMOV_DOMAIN_POLYGON.length, 121);
  assert.equal(countDomainPolygonSelfIntersections(), 0);
  const metrics = computeDomainPolygonMetrics();
  assert.equal(metrics.vertexCount, 121);
  assert.ok(Math.abs(metrics.areaErrorPct) <= 1.0, `Domain area error ${metrics.areaErrorPct}% > 1%`);
  assert.ok(Math.abs(metrics.perimeterErrorPct) <= 1.0, `Domain perimeter error ${metrics.perimeterErrorPct}% > 1%`);
});

test("Domain survey perimeter has 14 gateways, 31 unique land watch stations, and sealed Widow's Notch", () => {
  const perimeter = buildCanonicalGaramovSurveyPerimeter();
  assert.equal(perimeter.vertices.length, 121);
  assert.equal(perimeter.gateways.length, 14);
  assert.equal(perimeter.watchStations.length, 31);

  const seenCoords = new Set();
  for (const ws of perimeter.watchStations) {
    assert.ok(sampleWorldElevation(ws.x, ws.y) >= 0, `Watch station ${ws.id} sits in open water`);
    const key = `${Math.round(ws.x)}:${Math.round(ws.y)}`;
    assert.equal(seenCoords.has(key), false, `Duplicate watch station coordinate at ${key}`);
    seenCoords.add(key);
  }

  const widowsNotch = GAZETTEER_LOCATIONS.find((s) => s.id === "widows_notch");
  assert.ok(widowsNotch, "Widow's Notch must remain in canonical gazetteer");
  assert.match(`${widowsNotch.infrastructure || ""} ${widowsNotch.description || ""}`, /SEALED/i);
  assert.equal(isPointInsideGaramovDomain(widowsNotch.x, widowsNotch.y), true);
});

test("13 interior settlements lie strictly inside Domain; Frostgate Outer Hall lies strictly outside", () => {
  const interior = CANONICAL_LOCATION_REGISTRY.filter((s) => s.polityId === "garamov_domain" && s.id !== "frostgate_outer_hall");
  assert.equal(interior.length, 13, `Expected 13 interior Domain settlements; got ${interior.length}`);
  for (const s of interior) {
    assert.equal(isPointInsideGaramovDomain(s.x, s.y), true, `${s.id} must be inside Domain polygon`);
    assert.equal(isInsideGaramovDomain(s.x, s.y), true, `${s.id} must be inside world-scale Domain check`);
    assert.equal(resolvePolityIdAt(s.x, s.y), "garamov_domain", `${s.id} must resolve to garamov_domain`);
  }

  const outerHall = CANONICAL_LOCATION_REGISTRY.find((s) => s.id === "frostgate_outer_hall");
  assert.ok(outerHall, "frostgate_outer_hall must exist");
  assert.equal(outerHall.polityId, "garamov_domain", "Jurisdiction remains garamov_domain");
  assert.equal(isPointInsideGaramovDomain(outerHall.x, outerHall.y), false, "Outer Hall must be physically outside polygon");
  assert.equal(isInsideGaramovDomain(outerHall.x, outerHall.y), false, "Outer Hall must be physically outside Domain");
  assert.equal(resolvePolityIdAt(outerHall.x, outerHall.y), "garam", "Outer Hall geographic territory must resolve to garam");
});
