import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  declarePolityWar,
  establishMilitaryOccupation,
  evaluatePeaceSettlement,
  ratifyPeaceSettlement,
  suppressRebellionAtHolding,
  isRebelOccupation,
  getHoldingDevastationPct,
  selectTerritorialStatus
} from '../game/territorial-engine.js';
import { selectLocationDossier } from '../game/selectors/world-intelligence.js';
import { renderLocationDossierPanelHTML } from '../game/ui/atlas-overlays.js';
import { renderPeaceConferenceModalHTML } from '../game/ui-modals.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';

test('D-01 & D-05: Dossier architectureDefences.garrison uses live garrison and devastation helper reconciles field drift', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  const targetId = 'blackfen';
  const st = sim.state.livingRealm.settlementStates[targetId];
  st.garrisonStrength = 137;
  st.devastation = 28;
  delete st.devastationPct;

  const dossier = selectLocationDossier(sim, targetId);
  assert.equal(dossier.garrison, 137);
  assert.equal(dossier.storySections.architectureDefences.garrison, 137);
  assert.equal(getHoldingDevastationPct(st), 28);

  st.devastationPct = 42;
  assert.equal(getHoldingDevastationPct(st), 42);
});

test('D-02: Non-hollow_crown rebel seizure is detected, exposed in UI, suppressed, and persists cleanly', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  const targetId = 'frostgate';
  const st = sim.state.livingRealm.settlementStates[targetId];
  st.ownerPolityId = 'garamov_domain';
  sim.state.economy.treasurySM = 2000;

  const occ = establishMilitaryOccupation(sim.state, sim.graph, targetId, 'steppe', {
    method: 'rebel_seizure',
    isRebel: true,
    rebelName: 'Frostgate Separatist Band',
    rebelOriginPolityId: 'garamov_domain'
  });
  assert.equal(occ.ok, true);
  assert.equal(isRebelOccupation(st.occupation), true);

  const html = renderLocationDossierPanelHTML(sim, targetId);
  assert.match(html, /data-action="suppress-rebellion"/);

  const sup = suppressRebellionAtHolding(sim.state, sim.graph, targetId, 'garamov_domain', { costSM: 260 });
  assert.equal(sup.ok, true);
  assert.equal(sup.liberated, true);
  assert.equal(selectTerritorialStatus(sim.state, targetId, sim.graph).isOccupied, false);
});

test('D-03: Supply lens respects occupierPolityId identically to live control', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  const targetId = 'blackfen';
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', 'valedorn', {
    casusBelli: 'border_claim',
    warGoals: [targetId]
  });
  assert.equal(warRes.ok, true);
  const occRes = establishMilitaryOccupation(sim.state, sim.graph, targetId, 'garamov_domain', {
    method: 'assault',
    warId: warRes.war.id
  });
  assert.equal(occRes.ok, true);

  const bfIdx = CANON_SETTLEMENTS.findIndex(s => s.id === targetId);
  assert.ok(bfIdx >= 0);

  const baker = new TerrainChunkBaker({
    locTerrain: new Uint8Array([1]),
    locPolity: new Uint8Array([1]),
    locX: new Float32Array([0]),
    locY: new Float32Array([0]),
    locUnrest: new Uint8Array([10])
  });
  baker.ensureLocToCanonMap = () => Int16Array.from([bfIdx]);
  baker.getCachedSupplyReach = () => ({ depots: new Set(), reachableKm: new Map(), maxReachKm: 600 });
  baker.resolveDynamicPolityForLoc = () => ({ ownerIdx: 2, occIdx: 0, canonIdx: bfIdx, genOverride: null });
  // Simulate stale controllerPolityId disagreeing with live occupation.occupierPolityId
  sim.state.livingRealm.settlementStates[targetId].controllerPolityId = 'valedorn';
  const rgb = baker.resolveLocationRGB(0, 'supply', sim);
  // Friendly green tint [74, 148, 98] proves occupation.occupierPolityId takes precedence over stale controllerPolityId
  assert.deepEqual(rgb, [74, 148, 98]);

  const status = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(status.controllerId, 'garamov_domain');
  assert.equal(status.occupierId, 'garamov_domain');
  assert.equal(status.legalOwnerId, 'valedorn');
});

test('D-04: Peace Conference exposes allied occupations, regional holdings, and losing-war concessions symmetrically', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', 'valedorn', {
    casusBelli: 'border_claim',
    warGoals: ['blackfen']
  });
  assert.equal(warRes.ok, true);
  const war = warRes.war;
  // Add an ally (garam) to attacker side and occupy a holding by ally + a player holding by enemy
  if (!war.attackers.includes('garam')) war.attackers.push('garam');
  establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garam', {
    method: 'assault',
    warId: war.id
  });
  establishMilitaryOccupation(sim.state, sim.graph, 'frostgate', 'valedorn', {
    method: 'assault',
    warId: war.id
  });

  // Add a generated holding override occupied by player
  const genNode = Array.from(sim.graph.nodes.values()).find(n => n.isCanonical === false && n.polityId === 'valedorn');
  assert.ok(genNode, 'Expected at least one regional Valedorn holding');
  establishMilitaryOccupation(sim.state, sim.graph, genNode.id, 'garamov_domain', {
    method: 'assault',
    warId: war.id
  });

  const modalHtml = renderPeaceConferenceModalHTML(sim, war.id, { cedeHoldings: ['blackfen', genNode.id], concedeHoldings: ['frostgate'] });
  assert.match(modalHtml, /ALLY OCC\./);
  assert.match(modalHtml, /REGIONAL/);
  assert.match(modalHtml, /peace-concessions-section/);
  assert.match(modalHtml, /Concede Frostgate/);
  assert.match(modalHtml, /peace-preview-delta/);

  const evalRes = evaluatePeaceSettlement(sim.state, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: [genNode.id],
    concedeHoldings: ['frostgate']
  });
  assert.equal(evalRes.ok, true);
  assert.ok(evalRes.factors.some(f => /Territorial Concessions Offered/i.test(f.label)));

  const ratRes = ratifyPeaceSettlement(sim.state, sim.graph, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: [genNode.id],
    concedeHoldings: ['frostgate'],
    forceAccept: true
  });
  assert.equal(ratRes.ok, true);
  assert.equal(ratRes.concededDetails.length, 1);
  assert.equal(ratRes.cededDetails.length, 1);
  assert.equal(selectTerritorialStatus(sim.state, genNode.id, sim.graph).legalOwnerId, 'garamov_domain');
  assert.equal(selectTerritorialStatus(sim.state, 'frostgate', sim.graph).legalOwnerId, 'valedorn');
  assert.equal(selectTerritorialStatus(sim.state, 'blackfen', sim.graph).isOccupied, false);
});
