import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  TREATY_CLAUSE_CATALOG,
  evaluateTreatyAcceptance,
  sealBilateralTreaty,
  breachTreaty
} from '../game/treaty-engine.js';
import { renderTreatyDrafterHTML } from '../game/ui-modals.js';

test('Phase 4.4.1 — Multi-Clause Treaty Drafter computes transparent acceptance math, enforces canon guardrails & persists treaties', () => {
  const sim = new GameSimulation();
  assert.equal(Object.keys(TREATY_CLAUSE_CATALOG).length, 7);

  // Canon guardrail 1: Condemned Widow's Notch cannot be granted in a transit writ
  const badTransit = evaluateTreatyAcceptance(sim.state, 'valedorn', [
    { id: 'frontier_transit_writ', params: { corridor: 'widows_notch' } }
  ]);
  assert.equal(badTransit.ok, false);
  assert.equal(badTransit.blockedByCanon, true);

  // Canon guardrail 2: Marriage contract cannot touch Aliya or House Garamov kin
  const badMarriage = evaluateTreatyAcceptance(sim.state, 'garam', [
    { id: 'dynastic_marriage_contract', params: { brideOrGroomId: 'aliya_jamiyeva' } }
  ]);
  assert.equal(badMarriage.ok, false);
  assert.equal(badMarriage.blockedByCanon, true);

  // Valid multi-clause treaty with Valedorn
  const evalOk = evaluateTreatyAcceptance(sim.state, 'valedorn', ['grain_import_quota', 'customs_toll_schedule', 'frontier_transit_writ']);
  assert.equal(evalOk.ok, true);
  assert.equal(evalOk.willAccept, true);
  assert.ok(evalOk.factors.length >= 4);

  const beforePending = sim.state.economy.pendingGrainImportsT || 0;
  const sealed = sealBilateralTreaty(sim.state, 'valedorn', ['grain_import_quota', 'customs_toll_schedule']);
  assert.equal(sealed.ok, true);
  assert.equal(sim.state.politics.activeTreaties.length, 1);
  assert.ok((sim.state.economy.pendingGrainImportsT || 0) > beforePending);

  // Modal renders acceptance breakdown cleanly
  const html = renderTreatyDrafterHTML(sim, { targetPolityId: 'valedorn', clauses: ['grain_import_quota'] });
  assert.ok(html.includes('data-testid="treaty-drafter-modal"'));
  assert.ok(html.includes('data-testid="treaty-acceptance-breakdown"'));

  // Breach incurs real legality penalty
  const legBefore = sim.state.morality.legality;
  const br = breachTreaty(sim.state, sealed.treaty.id, 'Border violation');
  assert.equal(br.ok, true);
  assert.equal(sim.state.morality.legality, legBefore - 8);
});

test('Phase 4.4.2 — Domain Engineering (Greybridge, 31 Watch Stations) & Odran Cipher Sweep execute causally and persist', () => {
  const sim = new GameSimulation();
  const cash0 = sim.state.economy.treasurySM;

  sim.executeCommand({ type: 'REPAIR_GREYBRIDGE' });
  assert.equal(sim.state.politics.greybridgeRepaired, true);
  assert.equal(sim.state.economy.treasurySM, cash0 - 1400);

  sim.executeCommand({ type: 'FORTIFY_WATCH_STATION' });
  assert.equal(sim.state.politics.watchStationsFortified, 1);

  sim.executeCommand({ type: 'RUN_CIPHER_SWEEP' });
  assert.equal(sim.state.politics.lastCipherSweepDay, 1);

  // Round-trip save/load preserves all Phase 4.4 fields deterministically
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation();
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.politics.greybridgeRepaired, true);
  assert.equal(sim2.state.politics.watchStationsFortified, 1);
  assert.equal(sim2.state.politics.lastCipherSweepDay, 1);
});


test('Phase 4.4.3 — Sparse world-expansion road wear uses the same percentage scale as pathfinding', () => {
  const graph = new GameSimulation({ seed: 4_404 }).graph;
  const edge = { from:'alpha', to:'bravo', distanceKm:100, tier:'road' };
  const fractionalWear = graph.computeEdgeStepCost(edge, { roadConditions:{ 'alpha::bravo':0.65 } });
  const percentageWear = graph.computeEdgeStepCost(edge, { roadConditions:{ 'alpha::bravo':65 } });
  const pristine = graph.computeEdgeStepCost(edge, { roadConditions:{ 'alpha::bravo':1 } });
  assert.equal(fractionalWear, 122.75, '65% road condition must apply the documented 1.2275 damage multiplier');
  assert.equal(fractionalWear, percentageWear, 'fractional world-expansion data and percentage road data must be equivalent');
  assert.equal(pristine, 100, 'a stored 1.0 condition is a pristine 100% road, not 1%');
});
