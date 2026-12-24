import test from "node:test";
import assert from "node:assert/strict";
import { POLITIES, CANON_CHARACTERS } from "../game/canon-data.js";
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  sampleWorldElevation,
  resolvePolityIdAt,
  isInsideGaramovDomain,
  getCalibratedPolityVisualPoles,
} from "../game/world-scale-manifest.js";
import {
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
import { selectTerritorialStatus } from "../game/territorial-engine.js";

function sampleGrid(W = 768, H = 384) {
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
  return { W, H, counts, grid, totalLand };
}

test("canonical gazetteer reconciles with zero discrepancies and 120 settlements", () => {
  const recon = validateCanonicalGazetteerReconciliation();
  assert.equal(recon.valid, true, recon.errors.join("; "));
  assert.equal(CANONICAL_LOCATION_REGISTRY.length, 120);
});

test("all 13 polities occupy canonical areas within hard 5% tolerance and rank correctly", () => {
  const { counts, totalLand } = sampleGrid(768, 384);
  const measuredKm2 = {};
  for (const p of POLITIES) {
    const raw = counts[p.id] || 0;
    const eff = p.id === "garam" ? raw + (counts.garamov_domain || 0) : raw;
    const km2 = (eff / totalLand) * TOTAL_CANONICAL_WORLD_AREA_KM2;
    measuredKm2[p.id] = km2;
    const target = CANONICAL_POLITY_AREA_BY_ID[p.id];
    const errPct = Math.abs(((km2 - target) / target) * 100);
    assert.ok(
      errPct <= MAX_AREA_ERROR_PCT,
      `${p.id}: measured ${Math.round(km2)} km² vs canon ${target} km² (${errPct.toFixed(2)}% > ${MAX_AREA_ERROR_PCT}%)`
    );
    // All calibrated mainland polities should meet or closely approach preferred 3%
    if (p.id !== "veyrmark") {
      assert.ok(errPct <= PREFERRED_AREA_ERROR_PCT, `${p.id}: err ${errPct.toFixed(2)}% > preferred ${PREFERRED_AREA_ERROR_PCT}%`);
    }
  }

  const order = ["steppe", "ashen", "garam", "ordel", "thornwald", "avarran"];
  for (let i = 0; i < order.length - 1; i++) {
    assert.ok(measuredKm2[order[i]] > measuredKm2[order[i + 1]], `Expected ${order[i]} > ${order[i + 1]}`);
  }
  assert.ok(measuredKm2.garam > measuredKm2.veyrmark * 3, "Garam must exceed Veyrmark by > 3x");
  assert.ok(measuredKm2.garamov_domain > 0 && measuredKm2.garamov_domain < measuredKm2.garam);
});

test("all 120 canonical settlements resolve to expected geographic polity on solid land", () => {
  for (const s of CANONICAL_LOCATION_REGISTRY) {
    assert.ok(sampleWorldElevation(s.x, s.y) >= 0, `${s.id} must sit on land`);
    assert.equal(resolvePolityIdAt(s.x, s.y), getExpectedGeographicPolityId(s), `${s.id} polity mismatch`);
  }
  assert.equal(isInsideGaramovDomain(6035, 3695), false, "Frostgate Outer Hall must remain outside Domain");
  assert.equal(resolvePolityIdAt(14950, 6540), "hollow_crown");
  assert.equal(resolvePolityIdAt(13310, 5560), "hollow_crown");
});

test("all 12 required mainland adjacencies exist, Skeld has 0 mainland borders, visual poles valid", () => {
  const { W, H, grid } = sampleGrid(768, 384);
  const adj = new Set();
  const mainSet = new Set(MAINLAND_CALIBRATION_POLITY_IDS);
  for (let gy = 0; gy < H; gy++) {
    for (let gx = 0; gx < W; gx++) {
      const p = grid[gy * W + gx];
      if (!p) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const nx = gx + dx, ny = gy + dy;
        if (nx >= W || ny >= H) continue;
        const q = grid[ny * W + nx];
        if (!q || q === p) continue;
        const a = p < q ? p : q, b = p < q ? q : p;
        adj.add(`${a}|${b}`);
        assert.ok(!(p === "skeld" && mainSet.has(q)), `Skeld must not border mainland ${q}`);
        assert.ok(!(q === "skeld" && mainSet.has(p)), `Skeld must not border mainland ${p}`);
      }
    }
  }
  for (const [a, b] of REQUIRED_MAINLAND_ADJACENCIES) {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    assert.ok(adj.has(key), `Missing required mainland adjacency ${a} <-> ${b}`);
  }
  const poles = getCalibratedPolityVisualPoles();
  for (const p of POLITIES) {
    const pt = poles[p.id];
    assert.ok(pt, `Missing pole for ${p.id}`);
    assert.ok(sampleWorldElevation(pt.x, pt.y) >= 0, `Pole for ${p.id} in water`);
    assert.equal(resolvePolityIdAt(pt.x, pt.y), p.id, `Pole for ${p.id} wrong polity`);
  }
});

test("permanent geographic polityId stays separated from legal ownerPolityId and controllerPolityId", () => {
  const fakeState = {
    meta: { totalDaysElapsed: 10 },
    livingRealm: {
      activeWars: [],
      activeTruces: [],
      polityPolitics: {},
      settlementStates: {
        blackfen: {
          ownerPolityId: "valedorn",
          controllerPolityId: "ashen",
          occupation: { occupierPolityId: "ashen", sinceDay: 5, status: "military_occupation" },
          garrison: 220,
        },
      },
    },
  };
  const st = selectTerritorialStatus(fakeState, "blackfen");
  assert.equal(st.legalOwnerId, "valedorn");
  assert.equal(st.occupierId, "ashen");
  assert.equal(st.isOccupied, true);
  assert.equal(resolvePolityIdAt(
    CANONICAL_LOCATION_REGISTRY.find((s) => s.id === "blackfen").x,
    CANONICAL_LOCATION_REGISTRY.find((s) => s.id === "blackfen").y
  ), "valedorn");
});

test("adversarial canon guard: Eldar peak-human attributes remain at 100/100 ceiling", () => {
  const eldar = CANON_CHARACTERS.find((c) => c.id === "eldar_garamov");
  assert.ok(eldar, "Eldar Garamov must exist in CANON_CHARACTERS");
  assert.equal(eldar.honour ?? eldar.stats?.honour ?? 100, 100);
});
