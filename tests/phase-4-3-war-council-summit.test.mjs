import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  resolvePresentCouncilAdvisers,
  generateCouncilCrossRebuttals,
  arbitrateWarCouncilDecree,
  evaluateGreatGatheringEligibility,
  buildGreatGatheringSummitState,
  castGreatGatheringRollCall
} from '../game/war-council-engine.js';
import { getPersistentNpcMemory } from '../game/persistent-npc-memory.js';
import { renderWarCouncilHTML, renderGreatGatheringSummitHTML } from '../game/ui-modals.js';

test('Phase 4.3.1 — Multi-Round War Council enforces presence gating, cross-rebuttals & Round 3 Sovereign Arbitration memory writes', () => {
  const sim = new GameSimulation();
  const presentAtKeep = resolvePresentCouncilAdvisers(sim.state, ['aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'odran_voss', 'vane_garamov']);
  assert.equal(presentAtKeep.length, 5);
  assert.ok(presentAtKeep.some(a => a.id === 'vane_garamov' && a.title.includes('No Office')));

  // Moving away from Blackthorne Keep excludes household elder Vane (epistemic presence gate)
  sim.state.logistics.playerParty.locationId = 'frostgate';
  const presentAtFrostgate = resolvePresentCouncilAdvisers(sim.state, ['aliya_jamiyeva', 'cedric_ravenshield', 'vane_garamov']);
  assert.equal(presentAtFrostgate.some(a => a.id === 'vane_garamov'), false);
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';

  const round1 = [
    { characterId: 'aliya_jamiyeva', name: 'Grand Duchess Aliya Jamiyeva', title: 'Grand Duchess', mode: 'OFFLINE_FALLBACK', reply: 'Protect winter granaries.' },
    { characterId: 'cedric_ravenshield', name: 'Cedric Ravenshield', title: 'Black Banner Commander', mode: 'OFFLINE_FALLBACK', reply: 'Stage 24h vanguard at Frostgate.' },
    { characterId: 'serella_garamov', name: 'Lady Serella Garamov', title: 'Keeper of the Register', mode: 'OFFLINE_FALLBACK', reply: 'Inspect written Compact seals.' },
    { characterId: 'odran_voss', name: 'Odran Voss', title: 'Cipher Master', mode: 'OFFLINE_FALLBACK', reply: 'Verify the 31 watch stations first.' }
  ];
  const rebuttals = generateCouncilCrossRebuttals(sim.state, 'Should we stage the 24h muster before winter grain arrives?', round1);
  assert.ok(rebuttals.length >= 3, `Expected >= 3 adviser cross-rebuttals, got ${rebuttals.length}`);
  assert.ok(rebuttals.some(r => r.speakerId === 'aliya_jamiyeva' && r.targetId === 'cedric_ravenshield'));

  const arb = arbitrateWarCouncilDecree(sim, { responses: round1, rebuttals }, {
    stanceId: 'archive_and_evidence',
    decreeText: 'Hold the 200 central cadre on watch while securing Frostgate grain convoys first.'
  });
  assert.equal(arb.ok, true);
  assert.ok(arb.memoryWrites.includes('aliya_jamiyeva'));
  assert.ok(arb.memoryWrites.includes('cedric_ravenshield'));
  assert.ok(getPersistentNpcMemory(sim.state, 'aliya_jamiyeva').relationshipCampaignMemory.some(m => m.topic === 'war_council_decree'));

  const html = renderWarCouncilHTML({ question: 'Winter posture', responses: round1, rebuttals, arbitration: arb }, false);
  assert.ok(html.includes('data-testid="war-council-rebuttals"'));
  assert.ok(html.includes('data-testid="war-council-arbitration"'));
});

test('Phase 4.3.2 — Great Gathering Summit enforces Day 1 summons gate & strict 4-of-7 Elector recognition', () => {
  const sim = new GameSimulation();
  // Day 1: Summons have not yet arrived at Blackthorne Keep
  const day1Gate = evaluateGreatGatheringEligibility(sim.state);
  assert.equal(day1Gate.canConveneFormalRollCall, false);
  const blocked = castGreatGatheringRollCall(sim, { stanceId: 'sovereign_law' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockedByEpistemicGate, true);

  // Day 5: Interregnum Summons arrived; roll call opens
  sim.state.meta.totalDaysElapsed = 4;
  const summitBefore = buildGreatGatheringSummitState(sim.state);
  assert.equal(summitBefore.totalSeats, 7);
  assert.equal(summitBefore.quorumRequired, 4);
  assert.equal(summitBefore.seats.length, 7);

  // Pledge 4 of 7 Electors cleanly with >= 70% support and >= 70% legitimacy
  for (let i = 0; i < 4; i++) {
    sim.state.politics.electors[i].eldarSupport = 76;
    sim.state.politics.electors[i].leaning = 'eldar_garamov';
    sim.state.politics.electors[i].backing = 'eldar';
  }
  const rollCall = castGreatGatheringRollCall(sim, { stanceId: 'sovereign_law' });
  assert.equal(rollCall.ok, true);
  assert.equal(rollCall.recognized, true);
  assert.ok(rollCall.summit.authenticatedVotes >= 4);

  const html = renderGreatGatheringSummitHTML(rollCall.summit, rollCall);
  assert.ok(html.includes('data-testid="great-gathering-summit"'));
  assert.ok(html.includes('HIGH THRONE QUORUM ACHIEVED'));
});
