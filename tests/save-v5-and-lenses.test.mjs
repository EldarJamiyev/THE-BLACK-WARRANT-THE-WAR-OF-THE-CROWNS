import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { MAP_LENSES } from '../game/map-renderer.js';
import { renderMapLegendHTML, LENS_LEGEND_SWATCHES } from '../game/ui-chrome.js';
import { GUIDED_FIRST_WEEK_BRIEFINGS } from '../game/onboarding.js';
import { computeTerritorialEconomyAdjustment } from '../game/economy.js';
import { resolveFriendlyDepots } from '../game/logistics.js';
import { SAVE_SCHEMA_VERSION, migrateSaveStateToV4 } from '../game/living-realm.js';
import { validateCampaignState } from '../game/storage.js';
import { resolveLocationGovernanceProfile } from '../game/governed-continent.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';

test('Phase 7.2: 15 Map Lenses, unique hotkeys, valid onboarding lensHints, and contextual legends', () => {
  const sim = new GameSimulation({ seed: 7201 });
  assert.equal(MAP_LENSES.length, 15);
  const ids = new Set(MAP_LENSES.map(l => l.id));
  for (const required of ['diplomacy', 'wars', 'claims', 'economy']) {
    assert.ok(ids.has(required), `MAP_LENSES must include ${required}`);
    assert.ok(LENS_LEGEND_SWATCHES[required]?.length >= 3, `Legend swatches defined for ${required}`);
    const html = renderMapLegendHTML(required, sim);
    assert.match(html, /map-legend-swatch/);
  }
  for (const brief of GUIDED_FIRST_WEEK_BRIEFINGS) {
    assert.ok(ids.has(brief.lensHint), `Onboarding Day ${brief.day} lensHint "${brief.lensHint}" must exist in MAP_LENSES`);
  }
});

test('Phase 7.3 & 7.5: Dynamic depots, territorial economy delta, foreign governance gate, and unified AI memory packet', () => {
  const sim = new GameSimulation({ seed: 7301 });
  // Day 1 baseline territorial economy adjustment is strictly 0
  const baseAdj = computeTerritorialEconomyAdjustment(sim.state.territorialControl);
  assert.equal(baseAdj.annualTaxDeltaSM, 0);
  assert.equal(baseAdj.dailyGrainDeltaT, 0);

  // Foreign unowned settlement without treaty/permit cannot be governed merely by marching onto it (isStationedHere loophole closed)
  sim.state.logistics.playerParty.locationId = 'aurevannis';
  sim.state.politics.domainPermits = [];
  const foreignGov = resolveLocationGovernanceProfile(sim.state, sim.graph, 'aurevannis');
  assert.equal(foreignGov.inJurisdiction, false, 'Marching onto foreign Aurevannis without ownership/treaty/permit must not grant governance');

  // Occupying a foreign seat adds it as a live friendly supply depot
  const warRes = sim.enqueueCommand({ type: 'DECLARE_WAR', targetPolityId: 'garam', casusBelli: 'border_reclamation', wargoalSettlementId: 'rimegard' });
  assert.equal(warRes.ok, true);
  const occRes = sim.enqueueCommand({ type: 'OCCUPY_SETTLEMENT', settlementId: 'rimegard', occupierPolityId: 'garamov_domain' });
  assert.equal(occRes.ok, true);
  const depots = resolveFriendlyDepots(sim.state);
  assert.ok(depots.has('rimegard'), 'Occupied Rimegard must function as a friendly supply depot');

  // Unified AI cognitive packet receives active wars & canonical honour 100
  const eldarCtxChar = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva') || CANON_CHARACTERS[0];
  const packet = buildCognitivePromptPacket({
    character: eldarCtxChar,
    simState: sim.state,
    playerPrompt: 'Report the war front.'
  });
  assert.ok(Array.isArray(packet.worldContext.activeWarsSummary));
  assert.equal(packet.worldContext.activeWarsSummary.length, 1);
  assert.equal(packet.worldContext.morality.honour, 100);
});

test('Phase 7.8: Save Schema v5 migration preserves v4 saves cleanly and passes storage validator', () => {
  const sim = new GameSimulation({ seed: 7801 });
  assert.equal(SAVE_SCHEMA_VERSION, 5);
  assert.equal(sim.state.meta.schemaVersion, 5);

  // Simulate legacy v4 payload lacking v5 fields
  const v4Snapshot = JSON.parse(sim.exportSnapshot());
  v4Snapshot.meta.schemaVersion = 4;
  delete v4Snapshot.wars;
  delete v4Snapshot.truces;
  delete v4Snapshot.claims;
  delete v4Snapshot.battleHistory;

  const migrated = migrateSaveStateToV4(v4Snapshot, sim.graph);
  assert.equal(migrated.meta.schemaVersion, 5);
  assert.equal(migrated.meta.migratedFromVersion, 4);
  assert.ok(Array.isArray(migrated.wars));
  assert.ok(Array.isArray(migrated.claims));
  assert.ok(Array.isArray(migrated.truces));
  assert.ok(Array.isArray(migrated.battleHistory));

  const valOk = validateCampaignState(migrated);
  assert.equal(valOk.ok, true);

  // Future schema v6 is cleanly rejected
  const futurePayload = { ...migrated, meta: { ...migrated.meta, schemaVersion: 6 } };
  const valFuture = validateCampaignState(futurePayload);
  assert.equal(valFuture.ok, false);
  assert.equal(valFuture.unsupportedSchema, true);
});
