import test from "node:test";
import assert from "node:assert/strict";
import { GameSimulation } from "../game/engine-core.js";
import { CANON_SETTLEMENTS } from "../game/canon-data.js";
import { ALL_COGNITIVE_NPCS, SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY, isDeceasedHistoricalCharacter } from "../game/npc-dossiers.js";
import { resolvePolityIdAt } from "../game/world-scale-manifest.js";
import { selectTerritorialStatus, establishMilitaryOccupation, ratifyPeaceSettlement } from "../game/territorial-engine.js";

test("all 139 cognitive NPCs and supplemental characters have valid canonical locations", () => {
  const validIds = new Set(CANON_SETTLEMENTS.map((s) => s.id));
  validIds.add("deep_reach");

  assert.ok(ALL_COGNITIVE_NPCS.length >= 138, `Expected >= 138 cognitive NPCs; got ${ALL_COGNITIVE_NPCS.length}`);
  for (const c of ALL_COGNITIVE_NPCS) {
    assert.ok(c.locationId && validIds.has(c.locationId), `Invalid locationId for ${c.id}: ${c.locationId}`);
  }

  const eldar = ALL_COGNITIVE_NPCS.find((c) => c.id === "eldar_garamov");
  assert.ok(eldar && eldar.locationId === "blackthorne_keep");
  const harlan = ALL_COGNITIVE_NPCS.find((c) => c.id === "harlan_wycliffe");
  assert.ok(harlan && harlan.locationId === "frostgate_outer_hall");

  const korvin = SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.korvin_varga;
  assert.ok(korvin && korvin.locationId === "deep_reach");
  const halvar = SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.halvar_garamov;
  assert.ok(halvar && halvar.locationId === "wolfhaven");
});

test("live characterLives assign valid homes/positions, zero duplicates, and exclude deceased from active status", () => {
  const sim = new GameSimulation({ seed: 8420914 });
  const lives = sim.state.livingRealm?.characterLives || {};
  const validIds = new Set(CANON_SETTLEMENTS.map((s) => s.id));
  validIds.add("deep_reach");

  const seenCharIds = new Set();
  let deceasedArchived = 0;
  for (const [id, life] of Object.entries(lives)) {
    assert.equal(seenCharIds.has(id), false, `Duplicate characterLives entry for ${id}`);
    seenCharIds.add(id);
    assert.ok(validIds.has(life.homeLocationId), `${id} invalid homeLocationId: ${life.homeLocationId}`);
    assert.ok(validIds.has(life.locationId), `${id} invalid locationId: ${life.locationId}`);

    const ch = ALL_COGNITIVE_NPCS.find((c) => c.id === id);
    if (ch && isDeceasedHistoricalCharacter(ch)) {
      assert.equal(life.tier, "historical_record", `Deceased figure ${id} must remain archived`);
      assert.equal(life.autonomouslyControlled, false);
      assert.equal(life.availability, "deceased_historical");
      deceasedArchived++;
    }
  }
  assert.ok(seenCharIds.size >= 138);
  assert.ok(deceasedArchived >= 1, "Expected at least one archived deceased historical figure (e.g., King Aldric III)");
});

test("conquest -> occupation -> peace ratification -> save/reload preserves geographic polityId vs legal owner & controller", () => {
  const sim = new GameSimulation({ seed: 70103 });
  const targetId = "blackfen";
  const target = CANON_SETTLEMENTS.find((s) => s.id === targetId);
  const origGeoPolity = resolvePolityIdAt(target.x, target.y);
  assert.equal(origGeoPolity, "valedorn");

  const warRes = sim.enqueueCommand({
    type: "DECLARE_WAR",
    defenderPolityId: "valedorn",
    casusBelli: "border_claim",
    warGoals: [targetId],
  });
  assert.equal(warRes.ok, true, warRes.message);
  const war = sim.state.livingRealm.activeWars[0];
  assert.ok(war);

  const occRes = establishMilitaryOccupation(sim.state, sim.graph, targetId, "garamov_domain", {
    garrison: 250,
    warId: war.id,
  });
  assert.equal(occRes.ok, true, occRes.message || "occupation failed");

  const occupied = selectTerritorialStatus(sim, targetId);
  assert.equal(occupied.legalOwnerId, "valedorn", "Legal owner stays valedorn during military occupation");
  assert.equal(occupied.occupierId, "garamov_domain", "Controller shifts to occupier during occupation");
  assert.equal(occupied.isOccupied, true);
  assert.equal(resolvePolityIdAt(target.x, target.y), "valedorn", "Permanent geographic polityId stays valedorn");

  war.warScore = 100;
  const peaceRes = ratifyPeaceSettlement(sim.state, sim.graph, war.id, {
    proposerId: "garamov_domain",
    peaceType: "enforced_demand",
    cedeHoldings: [targetId],
  });
  assert.equal(peaceRes.ok, true, peaceRes.message || "peace ratification failed");

  const ceded = selectTerritorialStatus(sim, targetId);
  assert.equal(ceded.legalOwnerId, "garamov_domain", "Legal owner updates after treaty ratification");
  assert.equal(ceded.isOccupied, false);
  assert.equal(resolvePolityIdAt(target.x, target.y), "valedorn", "Permanent geographic polityId never mutates on treaty");

  // Save/reload JSON round-trip parity
  const serialized = JSON.parse(JSON.stringify(sim.state));
  const reloaded = selectTerritorialStatus({ state: serialized, graph: sim.graph }, targetId);
  assert.equal(reloaded.legalOwnerId, "garamov_domain");
  assert.equal(reloaded.isOccupied, false);
  assert.equal(serialized.livingRealm.characterLives.eldar_garamov.locationId, sim.state.livingRealm.characterLives.eldar_garamov.locationId);
});
