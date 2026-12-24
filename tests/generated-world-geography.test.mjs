import test from "node:test";
import assert from "node:assert/strict";
import { buildExpandedWorldRegistry, EXPANSION_DEFAULT_SEED } from "../game/world-expansion.js";
import { sampleWorldElevation, resolvePolityIdAt, isInsideGaramovDomain } from "../game/world-scale-manifest.js";

test("generated world registry produces exact canonical counts and is strictly deterministic", () => {
  const w1 = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
  const w2 = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
  assert.equal(EXPANSION_DEFAULT_SEED, 8420914);
  assert.equal(w1.regions.length, 68);
  assert.equal(w1.counties.length, 420);

  const gen1 = w1.generatedLocations || w1.allNavigableLocations.filter((s) => s.isGenerated);
  assert.equal(gen1.length, 960);
  assert.equal(w1.allNavigableLocations.length, 1080);
  assert.ok(w1.allRoutes.length >= 2110, `Expected >= 2,110 routes; got ${w1.allRoutes.length}`);

  const sig1 = w1.allNavigableLocations.map((s) => `${s.id}:${s.x}:${s.y}:${s.polityId}`).join("|");
  const sig2 = w2.allNavigableLocations.map((s) => `${s.id}:${s.x}:${s.y}:${s.polityId}`).join("|");
  assert.equal(sig1, sig2, "Repeated generation with seed 8420914 must be byte-identical");
});

test("every generated site sits on solid land, matches resolved polity, and respects Domain & special bounds", () => {
  const world = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
  const gen = world.generatedLocations || world.allNavigableLocations.filter((s) => s.isGenerated);

  let waterCount = 0;
  let polityMismatch = 0;
  let domainIntrusion = 0;
  let skeldWater = 0;
  let hollowMismatch = 0;

  for (const s of gen) {
    const elev = sampleWorldElevation(s.x, s.y);
    if (elev < 0) {
      waterCount++;
      if (s.polityId === "skeld") skeldWater++;
    }
    const resolved = resolvePolityIdAt(s.x, s.y);
    if (resolved !== s.polityId) polityMismatch++;
    if (isInsideGaramovDomain(s.x, s.y)) domainIntrusion++;
    if (s.polityId === "hollow_crown" && resolved !== "hollow_crown") hollowMismatch++;
  }

  assert.equal(waterCount, 0, `${waterCount} generated sites sit in open water`);
  assert.equal(polityMismatch, 0, `${polityMismatch} generated sites mismatch their resolved polity`);
  assert.equal(domainIntrusion, 0, `${domainIntrusion} generated sites intrude inside the closed Garamov Domain`);
  assert.equal(skeldWater, 0, `${skeldWater} Skeld sites sit in open water`);
  assert.equal(hollowMismatch, 0, `${hollowMismatch} Hollow Crown sites fall outside Hollow Crown bounds`);
});

test("all expanded routes reference valid navigable endpoints", () => {
  const world = buildExpandedWorldRegistry(EXPANSION_DEFAULT_SEED);
  const ids = new Set(world.allNavigableLocations.map((s) => s.id));
  for (const rt of world.allRoutes) {
    assert.ok(ids.has(rt.from), `Route missing 'from' endpoint: ${rt.from}`);
    assert.ok(ids.has(rt.to), `Route missing 'to' endpoint: ${rt.to}`);
    assert.notEqual(rt.from, rt.to, `Self-loop route on ${rt.from}`);
  }
});
