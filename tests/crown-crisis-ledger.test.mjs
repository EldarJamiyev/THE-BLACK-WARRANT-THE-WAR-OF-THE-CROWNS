import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import {
  buildCrownCrisisLedgerModel,
  renderRoyalCourtDashboardHTML
} from '../game/ui/court-dashboard.js';
import { AUTHORED_EVENT_EXPANSION } from '../game/authored-event-expansion.js';
import { resolveDynamicDilemmaEvent } from '../game/events-deck.js';

test('Crown Crisis Ledger exposes all seven parallel situation tracks from live campaign state', () => {
  const sim = new GameSimulation({ seed: 20261214 });
  const model = buildCrownCrisisLedgerModel(sim);
  assert.equal(model.tracks.length, 7);
  assert.deepEqual(model.tracks.map(track => track.id), [
    'fallen_king',
    'sealed_letter',
    'seven_electors',
    'veiled_court',
    'peoples_rising',
    'war_of_crowns',
    'final_settlement'
  ]);
  for (const track of model.tracks) {
    assert.ok(track.title.length > 4);
    assert.ok(track.status.length > 3);
    assert.ok(track.happening.length > 15);
    assert.ok(track.stake.length > 15);
    assert.ok(track.ignored.length > 15);
    assert.ok(track.actions.length >= 3);
  }
  assert.equal(model.campaignDay, 1);
  assert.equal(model.currentEnding, null);
});

test('Crown Crisis Ledger reads inquiry, electoral, and ending state without manufacturing completion', () => {
  const sim = new GameSimulation({ seed: 20261215 });
  sim.state.politics.sealsInquiry = {
    evidenceTags: ['seals_evidence_dispatch_register'],
    resolution: null
  };
  sim.state.politics.electors = sim.state.politics.electors.map((elector, index) => ({
    ...elector,
    leaning: index < 4 ? 'eldar_garamov' : 'undecided'
  }));
  const beforeEnding = buildCrownCrisisLedgerModel(sim);
  assert.match(beforeEnding.tracks[0].status, /Evidence under review/);
  assert.match(beforeEnding.tracks[2].status, /Support threshold reached/);
  assert.equal(beforeEnding.tracks[6].status, 'Not yet settled');

  sim.state.meta.ending = { id: 'test_recorded_ending', title: 'Recorded Campaign Outcome' };
  const afterEnding = buildCrownCrisisLedgerModel(sim);
  assert.equal(afterEnding.tracks[6].status, 'Campaign ending recorded');
  assert.equal(afterEnding.currentEnding, 'Recorded Campaign Outcome');
});

test('Crown Crisis Ledger renders the player-facing four questions and existing navigation actions', () => {
  const sim = new GameSimulation({ seed: 20261216 });
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'campaign' });
  assert.match(html, /data-testid="campaign-crisis-ledger"/);
  assert.match(html, /The Fallen King/);
  assert.match(html, /The Sealed Letter/);
  assert.match(html, /The Seven Electors/);
  assert.match(html, /The Veiled Court/);
  assert.match(html, /The People’s Rising/);
  assert.match(html, /The War of the Crowns/);
  assert.match(html, /The Final Settlement/);
  assert.match(html, /What is happening\?/);
  assert.match(html, /What is at stake\?/);
  assert.match(html, /If ignored:/);
  assert.match(html, /data-action="open-drawer" data-drawer="diplomacy"/);
  assert.match(html, /data-action="open-war-council"/);
});

test('Crown Crisis Ledger exposes real autonomous decisions by Aliya, Serella and Cedric', () => {
  const sim = new GameSimulation({ seed: 20261217 });
  const agent = sim.state.livingRealm.npcAgents.aliya_jamiyeva;
  agent.lastAction = 'CIVIC_RELIEF_GRANT: directed local grain relief';
  agent.lastActionType = 'CIVIC_RELIEF_GRANT';
  agent.lastActionDay = 4;
  agent.actionHistory = [{ actionType: 'CIVIC_RELIEF_GRANT', day: 4, score: 88 }];
  const model = buildCrownCrisisLedgerModel(sim);
  const aliya = model.autonomousHousehold.find(person => person.id === 'aliya_jamiyeva');
  assert.equal(aliya.lastActionDay, 4);
  assert.equal(aliya.lastActionType, 'CIVIC_RELIEF_GRANT');
  assert.match(aliya.lastAction, /local grain relief/);
  assert.deepEqual(aliya.actionHistory, [{ actionType: 'CIVIC_RELIEF_GRANT', day: 4 }]);
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'campaign' });
  assert.match(html, /Independent House &amp; Command Actions/);
  assert.match(html, /data-testid="autonomous-action-aliya_jamiyeva"/);
  assert.match(html, /CIVIC_RELIEF_GRANT/);
});


test('Crown Crisis Ledger exposes the existing Darius Varkhan three-stage diplomatic chain', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  const chain = AUTHORED_EVENT_EXPANSION
    .filter(event => event.chainId === 'aurevannis_customs_passage')
    .sort((a, b) => a.stage - b.stage);
  assert.equal(chain.length, 3);
  assert.deepEqual(chain.map(event => event.stage), [1, 2, 3]);
  assert.deepEqual(chain.map(event => event.choices.length), [3, 3, 3]);

  const initial = buildCrownCrisisLedgerModel(sim).diplomaticSequence;
  assert.equal(initial.length, 3);
  assert.match(initial[0].status, /^Opens on Day /);
  assert.match(initial[1].status, /Locked/);
  assert.match(initial[2].status, /Locked/);

  const firstChoice = chain[0].choices[1];
  sim.state.politics.activeDilemma = chain[0];
  const firstResolution = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: chain[0].id,
    choiceId: firstChoice.id
  });
  assert.equal(firstResolution.ok, true);
  assert.equal(sim.state.politics.authoredEventOutcomes.aurevannis_customs_passage['1'].choiceLabel, firstChoice.label);

  const stageTwo = resolveDynamicDilemmaEvent(chain[1], sim.state);
  assert.ok(stageTwo.summary.includes(firstChoice.label));
  assert.match(stageTwo.summary, /Recorded world outcome/);
  const secondChoice = stageTwo.choices[2];
  sim.state.politics.activeDilemma = stageTwo;
  const secondResolution = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: stageTwo.id,
    choiceId: secondChoice.id
  });
  assert.equal(secondResolution.ok, true);
  assert.equal(sim.state.politics.authoredEventOutcomes.aurevannis_customs_passage['2'].choiceLabel, secondChoice.label);

  const stageThree = resolveDynamicDilemmaEvent(chain[2], sim.state);
  assert.ok(stageThree.summary.includes(secondChoice.label));
  sim.state.politics.activeDilemma = stageThree;
  const finalChoice = stageThree.choices[0];
  const finalResolution = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: stageThree.id,
    choiceId: finalChoice.id
  });
  assert.equal(finalResolution.ok, true);
  assert.equal(sim.state.politics.authoredEventOutcomes.aurevannis_customs_passage['3'].choiceLabel, finalChoice.label);
  assert.equal(sim.state.politics.storyFlags.flag_authored_aurevannis_customs_passage_complete, true);

  const finalModel = buildCrownCrisisLedgerModel(sim);
  assert.equal(finalModel.diplomaticSequence.filter(stage => stage.resolved).length, 3);
  assert.match(finalModel.diplomaticSequence[0].status, /Resolved/);
  assert.match(finalModel.diplomaticSequence[2].status, /Resolved/);
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'campaign' });
  assert.match(html, /Aurevannis Customs Passage/);
  assert.match(html, /data-testid="aurevannis-chain-stage-1"/);
  assert.match(html, /data-testid="aurevannis-chain-stage-2"/);
  assert.match(html, /data-testid="aurevannis-chain-stage-3"/);
  assert.match(html, /Recorded decision:/);
});


test('Crown Crisis Ledger surfaces actual governance records for all 120 canonical settlements', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  const model = buildCrownCrisisLedgerModel(sim);
  assert.equal(model.regionalPressure.canonicalSeats, 120);
  assert.ok(Array.isArray(model.regionalPressure.activeCrises));
  assert.ok(Array.isArray(model.regionalPressure.strainedSettlements));
  for (const crisis of model.regionalPressure.activeCrises) {
    assert.ok(crisis.locationId);
    assert.ok(crisis.locationName);
    assert.ok(crisis.title);
    assert.ok(Number.isFinite(crisis.severity));
  }
  for (const seat of model.regionalPressure.strainedSettlements) {
    assert.ok(seat.id);
    assert.ok(seat.name);
    assert.ok(Number.isFinite(seat.avgInstitutionHealthPct));
  }
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab: 'campaign' });
  assert.match(html, /data-testid="campaign-regional-pressure"/);
  assert.match(html, /120 canonical seats/);
  assert.match(html, /data-action="focus-location"/);
});
