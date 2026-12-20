import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { WorldMapRenderer } from '../game/map-renderer.js';
import { CANON_SETTLEMENTS, POLITIES } from '../game/canon-data.js';

test('atlas caches follow the loaded realm even when its revision matches', () => {
  const sim = new GameSimulation({ seed: 91 });
  const baker = Object.create(TerrainChunkBaker.prototype);
  const renderer = Object.create(WorldMapRenderer.prototype);
  renderer.sim = sim;
  const originalRevision = sim.state.livingRealm.territorialRevision;
  const originalTables = baker.buildLivePolityTables(sim);
  const originalSupply = baker.getCachedSupplyReach(sim);
  const originalVision = baker.getCachedVisionSources(sim);
  const originalPoles = renderer.getDynamicPolityLabelPoles();

  const snapshot = structuredClone(sim.toJSON());
  snapshot.livingRealm.settlementStates.blackfen.ownerPolityId = 'garamov_domain';
  snapshot.livingRealm.settlementStates.blackfen.controllerPolityId = 'garamov_domain';
  sim.importSnapshot(snapshot);
  assert.equal(sim.state.livingRealm.territorialRevision, originalRevision);
  const freshBaker = Object.create(TerrainChunkBaker.prototype);
  const freshRenderer = Object.create(WorldMapRenderer.prototype);
  freshRenderer.sim = sim;
  const index = CANON_SETTLEMENTS.findIndex(s => s.id === 'blackfen');
  const tables = baker.buildLivePolityTables(sim);
  assert.notEqual(tables.ownerIdx[index], originalTables.ownerIdx[index]);
  assert.deepEqual(tables, freshBaker.buildLivePolityTables(sim));
  assert.notStrictEqual(baker.getCachedSupplyReach(sim), originalSupply);
  assert.notStrictEqual(baker.getCachedVisionSources(sim), originalVision);
  assert.notStrictEqual(renderer.getDynamicPolityLabelPoles(), originalPoles);
  assert.deepEqual(renderer.getDynamicPolityLabelPoles(), freshRenderer.getDynamicPolityLabelPoles());
});

test('military map colors use the current garrison strength', () => {
  const baker = Object.create(TerrainChunkBaker.prototype);
  const index = CANON_SETTLEMENTS.findIndex(s => s.id === 'blackfen');
  const owner = POLITIES.findIndex(p => p.id === 'valedorn');
  baker.world = { locTerrain: [], locX: [], locY: [], locUnrest: [] };
  baker.resolveDynamicPolityForLoc = () => ({ ownerIdx: owner, occIdx: -1, canonIdx: index });
  const holding = { garrisonStrength: 30 };
  const sim = { state: { livingRealm: { settlementStates: { blackfen: holding } } } };
  const low = baker.resolveLocationRGB(0, 'military_garrison', sim);
  holding.garrisonStrength = 600;
  assert.notDeepEqual(baker.resolveLocationRGB(0, 'military_garrison', sim), low);
});

test('lens cache keys follow daily values and same-day diplomatic changes', () => {
  const baker = Object.create(TerrainChunkBaker.prototype);
  const sim = {
    state: {
      meta: { totalDaysElapsed: 1 },
      livingRealm: { territorialRevision: 1, diplomaticPacts: [], polityPolitics: {}, activeTruces: [] }
    }
  };
  const economy = baker.getLensStateKey('economy_wealth', sim);
  const garrison = baker.getLensStateKey('military_garrison', sim);
  sim.state.meta.totalDaysElapsed++;
  assert.notEqual(baker.getLensStateKey('economy_wealth', sim), economy);
  assert.notEqual(baker.getLensStateKey('military_garrison', sim), garrison);
  const diplomacy = baker.getLensStateKey('diplomacy', sim);
  sim.state.livingRealm.diplomaticPacts.push({
    type: 'alliance', status: 'active', parties: ['garamov_domain', 'valedorn']
  });
  assert.notEqual(baker.getLensStateKey('diplomacy', sim), diplomacy);
});
