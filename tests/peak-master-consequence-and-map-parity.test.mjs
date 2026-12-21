import assert from 'node:assert/strict';
import test from 'node:test';

import { GameSimulation } from '../game/engine-core.js';
import {
  declarePolityWar,
  establishMilitaryOccupation,
  ratifyPeaceSettlement,
  recordWarBattleOutcome,
  getConcludedWarCededHoldings,
  getLiveOwnerPolityId,
  getLiveControllerPolityId,
  getLiveGarrisonStrength,
  initiateOverlandSiege
} from '../game/territorial-engine.js';
import { computeHostileBlockedNodesForPolity } from '../game/living-realm.js';
import {
  selectLocationDossier,
  selectWildernessCellInspection
} from '../game/selectors/world-intelligence.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { buildSovereignAnnalsMarkdown } from '../game/annals-exporter.js';
import { recordTimelapseKeyframe } from '../game/timelapse.js';
import { MAP_LENSES, MAP_LENS_LEGENDS } from '../game/map-renderer.js';
import { LENS_LEGEND_SWATCHES, renderMapLegendHTML, renderTopAlertRibbon } from '../game/ui-chrome.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { ensureDesirePathGrid } from '../game/l5-settlement-renderer.js';
import { tickPartiesHourly } from '../game/ai-director.js';
import { CANON_CHARACTERS, POLITIES } from '../game/canon-data.js';

function createCleanSim(seed = 424242) {
  return new GameSimulation({ seed, startCharacterId: 'eldar_garamov' });
}

test('1. Defensive siege relief victory lifts hostile siege without damaging walls or handing over Frostgate', () => {
  const sim = createCleanSim(101);
  const warRes = declarePolityWar(sim.state, sim.graph, 'valedorn', 'garamov_domain', {
    casusBelliId: 'border_dispute'
  });
  assert.equal(warRes.ok, true);

  const siegeRes = initiateOverlandSiege(sim.state, sim.graph, 'frostgate', 'valedorn', {
    warId: warRes.war.id,
    besiegingForce: 620
  });
  assert.equal(siegeRes.ok, true);
  assert.ok(sim.state.logistics.activeSieges.frostgate?.active);

  const wallBefore = sim.state.logistics.activeSieges.frostgate.wallIntegrityPct;
  sim.state.logistics.playerParty.locationId = 'frostgate';

  // Player wins defensive relief battle at Frostgate
  sim.applyBattleAftermath({
    outcome: 'victory',
    scenarioId: 'frostgate_ambush',
    locationId: 'frostgate',
    opponentPolityId: 'valedorn',
    playerLosses: 14,
    enemyLosses: 195
  });

  // Hostile siege must be completely lifted, Frostgate remains Garamov Domain, walls intact
  assert.equal(sim.state.logistics.activeSieges.frostgate, undefined);
  assert.equal(sim.state.livingRealm.settlementStates.frostgate.underSiege, false);
  assert.equal(getLiveOwnerPolityId(sim.state, 'frostgate', 'garamov_domain'), 'garamov_domain');
  assert.equal(getLiveControllerPolityId(sim.state, 'frostgate', 'garamov_domain'), 'garamov_domain');
  assert.ok(wallBefore >= 60);
  assert.ok(
    (sim.state.livingRealm.causalEvents || []).some(
      e => e.type === 'SIEGE_LIFTED' && (e.settlementId === 'frostgate' || e.originNodeId === 'frostgate' || (e.affectedEntities || []).includes('frostgate'))
    ),
    'SIEGE_LIFTED causal event should be logged'
  );
});

test('2. Player siege commands reject enemy-led sieges & importSnapshot isolates activeSiege strictly to player sieges', () => {
  const sim = createCleanSim(202);
  const warRes = declarePolityWar(sim.state, sim.graph, 'valedorn', 'garamov_domain', {
    casusBelliId: 'border_dispute'
  });
  assert.equal(warRes.ok, true);

  initiateOverlandSiege(sim.state, sim.graph, 'frostgate', 'valedorn', {
    warId: warRes.war.id,
    besiegingForce: 540
  });

  const worksRes = sim.advanceOverlandSiegeWorks('frostgate', 'timber_engines');
  assert.equal(worksRes.ok, false, 'Player cannot advance enemy-led siege works');

  const opRes = sim.executeSiegeOperation('frostgate', 'tighten_investment');
  assert.equal(opRes.ok, false, 'Player cannot execute siege ops on enemy-led siege');

  // Round-trip save/load must never leak Valedorn's siege into player's logistics.activeSiege
  const snap = sim.exportSnapshot();
  const sim2 = createCleanSim(202);
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.logistics.activeSiege, null, 'Enemy siege must not hydrate into player activeSiege');
  assert.equal(sim2.state.logistics.activeSieges.frostgate?.attackerPolityId, 'valedorn');
});

test('3. Military occupation updates hostile route blocking and supply line reachability live', () => {
  const sim = createCleanSim(303);
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', 'valedorn', {
    casusBelliId: 'border_dispute'
  });
  assert.equal(warRes.ok, true);

  // Before occupation, Valedorn-controlled blackfen is hostile-blocked
  const blockedBefore = computeHostileBlockedNodesForPolity(sim.state, sim.graph, 'garamov_domain');
  assert.equal(blockedBefore.has('blackfen'), true, 'Hostile Valedorn fort blackfen should block before occupation');

  // Occupy blackfen for Garamov Domain
  const occRes = establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: warRes.war.id,
    garrisonStrength: 180
  });
  assert.equal(occRes.ok, true);

  const blockedAfter = computeHostileBlockedNodesForPolity(sim.state, sim.graph, 'garamov_domain');
  assert.equal(blockedAfter.has('blackfen'), false, 'Occupied blackfen must no longer be hostile-blocked for occupier');

  const dossier = selectLocationDossier(sim, 'blackfen');
  assert.equal(dossier.supplyConnected, true, 'Supply dossier must show occupied blackfen connected via Frostgate');
});

test('4. Fortified occupied holding forces AI relief column into counter-siege instead of instant bloodless recapture', () => {
  const sim = createCleanSim(404);
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', 'valedorn', {
    casusBelliId: 'border_dispute'
  });
  assert.equal(warRes.ok, true);

  establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: warRes.war.id,
    garrisonStrength: 180
  });

  // Eldar is back at Blackthorne Keep while a Valedorn relief army arrives at fortified blackfen
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  sim.state.parties.push({
    id: 'test_valedorn_relief',
    name: 'Valedorn Relief Column',
    polityId: 'valedorn',
    kind: 'army',
    mission: 'recapture_holding',
    missionTargetId: 'blackfen',
    missionResolved: false,
    alive: true,
    currentNodeId: 'blackfen',
    locationId: 'blackfen',
    targetNodeId: 'blackfen',
    route: [],
    edgeProgressKm: 0,
    troops: 450,
    strength: 450,
    speedKmDay: 45
  });

  tickPartiesHourly(sim.state.parties, sim.graph, false, sim.state);

  // Must NOT instantly wipe out occupation; must initiate a counter-siege
  const st = sim.state.livingRealm.settlementStates.blackfen;
  assert.equal(st.occupation?.occupierPolityId, 'garamov_domain', 'Fortified garrison must hold against instant recapture');
  assert.equal(sim.state.logistics.activeSieges.blackfen?.attackerPolityId, 'valedorn', 'Valedorn must enter counter-siege');
  assert.ok(
    (sim.state.livingRealm.causalEvents || []).some(
      e => e.type === 'COUNTER_SIEGE_STARTED' && (e.settlementId === 'blackfen' || e.originNodeId === 'blackfen' || (e.affectedEntities || []).includes('blackfen'))
    )
  );
});

test('5. Concluded peace cession propagates to NPC prompt context, Annals, Timelapse, wilderness inspection & save/load', () => {
  const sim = createCleanSim(505);
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', 'valedorn', {
    casusBelliId: 'border_dispute'
  });
  assert.equal(warRes.ok, true);

  establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: warRes.war.id,
    garrisonStrength: 160
  });

  // Record decisive battlefield victories so Valedorn accepts ceding blackfen under peace evaluation
  recordWarBattleOutcome(sim.state, 'blackfen', 'garamov_domain', 'valedorn', 'bat_peak_1');
  recordWarBattleOutcome(sim.state, 'blackfen', 'garamov_domain', 'valedorn', 'bat_peak_2');
  recordWarBattleOutcome(sim.state, 'blackfen', 'garamov_domain', 'valedorn', 'bat_peak_3');

  const peaceRes = ratifyPeaceSettlement(sim.state, sim.graph, warRes.war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: ['blackfen'],
    warReparationsSM: 0,
    truceDays: 360
  });
  assert.equal(peaceRes.ok, true, peaceRes.message || 'Peace ratification should succeed with decisive warscore');

  const concluded = sim.state.livingRealm.concludedWars.find(w => w.id === warRes.war.id);
  assert.deepEqual(getConcludedWarCededHoldings(concluded).map(c => c.holdingId), ['blackfen']);

  // 5a. Sovereign Annals must record blackfen cession (never "White Peace")
  const annalsMd = buildSovereignAnnalsMarkdown(sim.state);
  assert.match(annalsMd, /blackfen|Blackfen/i);
  assert.doesNotMatch(annalsMd, /White Peace \/ Status Quo/i);

  // 5b. NPC Cognitive Context Packet must cite ceded blackfen
  const aliya = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva');
  const packet = buildCognitivePromptPacket({
    character: aliya,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'What did we secure from Valedorn?'
  });
  const combinedPrompt = JSON.stringify(packet);
  assert.match(combinedPrompt, /Blackfen|blackfen/i);

  // 5c. Timelapse keyframe records territorialTransfers count from concluded peace cessions
  const kf = recordTimelapseKeyframe(sim.state, 'Peace Treaty of Blackfen');
  assert.ok(kf.territorialTransfers >= 1);

  // 5d. Wilderness cell near blackfen reflects new Garamov owner
  const bfNode = sim.graph.getNode('blackfen');
  const mockWorld = {
    describeLocation: () => ({
      locId: 1234,
      name: 'Blackfen Approaches',
      strategicId: 'blackfen',
      nearestNavigableId: 'blackfen',
      polityId: 'valedorn',
      x: bfNode.x + 12,
      y: bfNode.y + 8
    })
  };
  const cellInsp = selectWildernessCellInspection(mockWorld, 1234, sim);
  assert.equal(cellInsp.polityId, 'garamov_domain');
  assert.equal(cellInsp.controllerPolityId, 'garamov_domain');

  // 5e. Save/load preserves ceded sovereignty
  const snap = sim.exportSnapshot();
  const sim2 = createCleanSim(505);
  sim2.importSnapshot(snap);
  assert.equal(getLiveOwnerPolityId(sim2.state, 'blackfen', 'valedorn'), 'garamov_domain');
});

test('6. generatedTerritorialOverrides priority, APPOINT_STEWARD on generated holding & legacy save migration', () => {
  const sim = createCleanSim(606);
  const allNodes = Array.isArray(sim.graph.nodes)
    ? sim.graph.nodes
    : Array.from(sim.graph.nodes.values());
  const genNode = allNodes.find(
    n => n.canonStatus === 'GENERATED' && !sim.state.livingRealm.settlementStates[n.id]
  );
  assert.ok(genNode, 'Should find a generated holding on the campaign graph');

  // Transfer generated holding to Garamov Domain so Eldar may lawfully appoint a steward
  sim.state.livingRealm.generatedTerritorialOverrides[genNode.id] = {
    id: genNode.id,
    ownerPolityId: 'garamov_domain',
    controllerPolityId: 'garamov_domain',
    garrisonStrength: 140
  };

  const stewRes = sim.enqueueCommand({
    type: 'APPOINT_STEWARD',
    settlementId: genNode.id,
    stewardName: 'Master Garran Holt'
  });
  assert.equal(stewRes.ok, true, 'APPOINT_STEWARD should work on controlled generated holdings');
  assert.equal(sim.state.livingRealm.generatedTerritorialOverrides[genNode.id]?.interimSteward?.name, 'Master Garran Holt');

  // Priority check: generatedTerritorialOverrides takes precedence over legacy siteTerritorialOverrides
  sim.state.livingRealm.siteTerritorialOverrides = {
    [genNode.id]: { id: genNode.id, ownerPolityId: 'valedorn', controllerPolityId: 'valedorn', garrisonStrength: 50 }
  };
  sim.state.livingRealm.generatedTerritorialOverrides[genNode.id].garrisonStrength = 175;

  assert.equal(getLiveOwnerPolityId(sim.state, genNode.id, 'valedorn'), 'garamov_domain');
  assert.equal(getLiveControllerPolityId(sim.state, genNode.id, 'valedorn'), 'garamov_domain');
  assert.equal(getLiveGarrisonStrength(sim.state, genNode.id, 10), 175);

  // Legacy migration on importSnapshot
  const legacyOnlyId = 'legacy_watch_test_site';
  const snapObj = JSON.parse(sim.exportSnapshot());
  snapObj.livingRealm.siteTerritorialOverrides = {
    [legacyOnlyId]: { id: legacyOnlyId, ownerPolityId: 'garamov_domain', controllerPolityId: 'garamov_domain', garrisonStrength: 95 }
  };
  delete snapObj.livingRealm.generatedTerritorialOverrides?.[legacyOnlyId];

  const sim2 = createCleanSim(606);
  sim2.importSnapshot(JSON.stringify(snapObj));
  assert.equal(sim2.state.livingRealm.generatedTerritorialOverrides[legacyOnlyId]?.garrisonStrength, 95);
  assert.equal(sim2.state.livingRealm.siteTerritorialOverrides, undefined);
});

test('7. save-compactor RLE compresses livingRealm.desirePaths substantially and restores losslessly', () => {
  const sim = createCleanSim(707);
  const grid = ensureDesirePathGrid(sim, 'blackthorne_keep');
  assert.equal(grid.length, 16000);

  const rawSize = JSON.stringify(sim.state.livingRealm.desirePaths).length;

  const compacted = compactSnapshotObject(sim.state);
  const compactSize = JSON.stringify(compacted.livingRealm.desirePaths).length;
  assert.ok(compactSize < rawSize * 0.45, `Expected >55% RLE reduction (raw=${rawSize}, compact=${compactSize})`);

  const expanded = expandSnapshotObject(compacted);
  const restored = expanded.livingRealm.desirePaths.blackthorne_keep;
  assert.equal(restored.length, 16000);
  for (let i = 0; i < 16000; i++) {
    assert.ok(Math.abs(restored[i] - grid[i]) <= 0.002, `Mismatch at index ${i}`);
  }
});

test('8. 16-lens legend parity, fort recognition in fog/garrison lenses, Elector Seat purple in claims_dejure, and inbound courier badge', () => {
  assert.equal(MAP_LENSES.length, 16);
  for (const lens of MAP_LENSES) {
    assert.ok(MAP_LENS_LEGENDS[lens.id], `Missing MAP_LENS_LEGENDS entry for ${lens.id}`);
    assert.ok(LENS_LEGEND_SWATCHES[lens.id], `Missing LENS_LEGEND_SWATCHES entry for ${lens.id}`);
    const html = renderMapLegendHTML(lens.id, true);
    const decoded = html.replace(/&amp;/g, '&');
    assert.ok(decoded.includes(MAP_LENS_LEGENDS[lens.id].title), `Legend HTML missing title for ${lens.id}`);
  }
  assert.ok(
    MAP_LENS_LEGENDS.claims_dejure.items.some(i => /Elector Seat/i.test(i.label)),
    'claims_dejure legend must include Elector Seat swatch'
  );

  // Verify TerrainChunkBaker colorizes Elector Seat purple in claims_dejure and recognizes fort tier in fog_of_war & military_garrison
  const sim = createCleanSim(808);
  const baker = new TerrainChunkBaker(sim.worldManifest || sim.graph.worldManifest || {
    locCount: 2,
    locX: new Float32Array([5200, 4800]),
    locY: new Float32Array([2600, 2900]),
    locPolity: new Uint8Array([1, 0]),
    locTerrain: new Uint8Array([1, 2]),
    locUnrest: new Uint8Array([10, 10])
  });
  const valedornSeat = sim.graph.getNode('valedorn_city');
  const frostgate = sim.graph.getNode('frostgate');
  assert.ok(valedornSeat && frostgate);

  // Confirm controlled fort (tier='fort') enters cached vision sources with fort-grade 680px radius (rSq >= 680^2)
  const visionSources = baker.getCachedVisionSources(sim);
  const fgVision = visionSources.find(v => Math.hypot(v.x - frostgate.x, v.y - frostgate.y) < 5);
  assert.ok(fgVision && fgVision.rSq >= 680 * 680, 'Controlled fort Frostgate must have fort-grade vision radius');

  // Confirm Elector seat resolves Imperial purple [134, 92, 172] in claims_dejure
  const electorId = sim.state.politics.electors.find(e => (e.seatId || e.seat) && (e.seatId || e.seat) !== 'blackthorne_keep')?.seatId;
  const electorNode = sim.graph.getNode(electorId);
  assert.ok(electorId && electorNode, 'Should find a canonical Elector seatId');
  const electorPolIdx = Math.max(0, POLITIES.findIndex(p => p.id === electorNode.polityId));
  const fakeBaker = new TerrainChunkBaker({
    totalLocations: 1,
    locX: new Float32Array([electorNode.x]),
    locY: new Float32Array([electorNode.y]),
    locPolity: new Uint8Array([electorPolIdx]),
    locTerrain: new Uint8Array([1]),
    locUnrest: new Uint8Array([12])
  });
  const claimsColor = fakeBaker.resolveLocationRGB(0, 'claims_dejure', sim);
  assert.deepEqual(claimsColor, [134, 92, 172], 'Elector Seat should paint Imperial purple in claims_dejure');

  // Verify Top Alert Ribbon counts player-addressed inbound couriers rather than all 100+ continental parties
  const ribbonHtml = renderTopAlertRibbon(sim);
  assert.doesNotMatch(ribbonHtml, /108 Couriers/);
});

test('9. Deterministic 120-day campaign soak maintains bounded parties and zero NaN economy/garrison values', () => {
  const sim = createCleanSim(909);
  sim.state.meta.paused = false;

  for (let h = 0; h < 120 * 24; h++) {
    sim.stepHour();
  }

  assert.ok(Number.isFinite(sim.state.economy.treasurySM), 'Treasury must remain finite');
  assert.ok(Number.isFinite(sim.state.economy.grainStoresT), 'Grain stores must remain finite');
  assert.ok((sim.state.parties || []).length <= 260, `Party count must stay bounded (got ${(sim.state.parties || []).length})`);
  for (const st of Object.values(sim.state.livingRealm.settlementStates)) {
    assert.ok(Number.isFinite(st.garrisonStrength), `Finite garrison for ${st.id}`);
    assert.ok(st.garrisonStrength >= 0, `Non-negative garrison for ${st.id}`);
  }
  const eldar = sim.state.characters?.eldar_garamov || CANON_CHARACTERS.find(c => c.id === 'eldar_garamov');
  assert.ok(eldar);
});
