import test from "node:test";
import assert from "node:assert/strict";
import {
  SPECIAL_TERRITORY_GEOMETRY_VERSION,
  SKELD_ARCHIPELAGO_BOUNDS,
  HOLLOW_CROWN_TERRITORY_BOUNDS,
  isHollowCrownTerritory,
} from "../game/special-territory-geometry.js";
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  SKELD_ARCHIPELAGO_ISLANDS,
  sampleWorldElevation,
  resolvePolityIdAt,
  isSkeldMaritimeZone,
  isHollowCrownIsland,
} from "../game/world-scale-manifest.js";
import { MAINLAND_CALIBRATION_POLITY_IDS } from "../game/world-geography-contract.js";

test("Skeld archipelago is island-only land (>= 40 islands), zero open water counted, zero mainland borders", () => {
  assert.equal(SPECIAL_TERRITORY_GEOMETRY_VERSION, "2.0.0");
  assert.ok(SKELD_ARCHIPELAGO_ISLANDS.length >= 40, `Expected >= 40 Skeld islands; got ${SKELD_ARCHIPELAGO_ISLANDS.length}`);

  // Confirm water samples inside Skeld maritime bounding box never resolve to skeld
  let waterResolvedToSkeld = 0;
  let skeldLandSamples = 0;
  for (let y = SKELD_ARCHIPELAGO_BOUNDS.minY; y <= SKELD_ARCHIPELAGO_BOUNDS.maxY; y += 64) {
    for (let x = SKELD_ARCHIPELAGO_BOUNDS.minX; x <= SKELD_ARCHIPELAGO_BOUNDS.maxX; x += 64) {
      const elev = sampleWorldElevation(x, y);
      const pid = resolvePolityIdAt(x, y);
      if (elev < 0 && pid === "skeld") waterResolvedToSkeld++;
      if (elev >= 0 && pid === "skeld") skeldLandSamples++;
    }
  }
  assert.equal(waterResolvedToSkeld, 0, "Open ocean inside Skeld bounds must never count as skeld territory");
  assert.ok(skeldLandSamples > 50, "Skeld archipelago must yield substantial land samples");
  assert.equal(isSkeldMaritimeZone(800, 3400), true);

  // Confirm zero mainland borders on coarse check
  const W = 512, H = 256;
  const mainSet = new Set(MAINLAND_CALIBRATION_POLITY_IDS);
  const grid = new Array(W * H).fill(null);
  for (let gy = 0; gy < H; gy++) {
    const y = ((gy + 0.5) / H) * WORLD_HEIGHT;
    for (let gx = 0; gx < W; gx++) {
      const x = ((gx + 0.5) / W) * WORLD_WIDTH;
      if (sampleWorldElevation(x, y) >= 0) grid[gy * W + gx] = resolvePolityIdAt(x, y);
    }
  }
  for (let gy = 0; gy < H; gy++) {
    for (let gx = 0; gx < W; gx++) {
      const p = grid[gy * W + gx];
      if (!p) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const nx = gx + dx, ny = gy + dy;
        if (nx >= W || ny >= H) continue;
        const q = grid[ny * W + nx];
        if (!q || q === p) continue;
        assert.ok(!(p === "skeld" && mainSet.has(q)), `Skeld must not share a mainland land border with ${q}`);
        assert.ok(!(q === "skeld" && mainSet.has(p)), `Skeld must not share a mainland land border with ${p}`);
      }
    }
  }
});

test("Hollow Crown uses two-lobe land-clipped bounds (Citadel island + Elyrath shore), never lumenhold", () => {
  assert.equal(resolvePolityIdAt(14950, 6540), "hollow_crown");
  assert.equal(resolvePolityIdAt(13310, 5560), "hollow_crown");
  assert.equal(isHollowCrownIsland(14950, 6540), true);
  assert.equal(isHollowCrownTerritory(14950, 6540, sampleWorldElevation), true);
  assert.equal(isHollowCrownTerritory(13310, 5560, sampleWorldElevation), true);

  let waterResolvedToHollow = 0;
  for (let y = HOLLOW_CROWN_TERRITORY_BOUNDS.minY; y <= HOLLOW_CROWN_TERRITORY_BOUNDS.maxY; y += 64) {
    for (let x = HOLLOW_CROWN_TERRITORY_BOUNDS.minX; x <= HOLLOW_CROWN_TERRITORY_BOUNDS.maxX; x += 64) {
      if (sampleWorldElevation(x, y) < 0 && resolvePolityIdAt(x, y) === "hollow_crown") {
        waterResolvedToHollow++;
      }
    }
  }
  assert.equal(waterResolvedToHollow, 0, "Open ocean inside Hollow Crown bounds must never resolve to hollow_crown");
});
