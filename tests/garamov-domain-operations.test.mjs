import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { AUTHORED_EVENT_EXPANSION } from '../game/authored-event-expansion.js';
import { getGaramovDomainOperations } from '../game/garamov-domain-operations.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';

const CASES = [
  { arc:'seven_hearths_petition_charter', stream:'civic', counter:'auditedContributionSchedules', characterId:'aveline_dorr' },
  { arc:'garamov_high_court_independence', stream:'court', counter:'customaryClaimsReviewed', characterId:'halric_sorne' },
  { arc:'ironvein_safe_production_compact', stream:'industry', counter:'galleryInspections', characterId:'dorrik_vask' },
  { arc:'rusk_returning_line', stream:'field', counter:'fieldRollVerifications', characterId:'tavian_rusk' }
];

test('institutional arc choices write bounded, attributed decision records to their correct Domain streams', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  for (const item of CASES) {
    const event = AUTHORED_EVENT_EXPANSION.find(entry => entry.chainId === item.arc && entry.stage === 1);
    assert.ok(event, 'missing institutional stage one: ' + item.arc);
    const choice = event.choices[0];
    assert.equal(choice.effects.domainOperationDelta?.stream, item.stream);
    assert.equal(choice.effects.domainOperationDelta?.characterId, item.characterId);
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id });
    assert.equal(result.ok, true, 'decision must resolve: ' + item.arc);
  }

  const ledger = getGaramovDomainOperations(sim.state);
  for (const item of CASES) {
    assert.equal(ledger.streams[item.stream][item.counter], 1, item.counter + ' should be recorded once');
    const record = ledger.history.find(entry => entry.stream === item.stream);
    assert.ok(record, 'missing history record for ' + item.stream);
    assert.equal(record.characterId, item.characterId);
  }
  assert.equal(ledger.history.length, 4);
  assert.ok(ledger.history.every(record => record.day >= 1 && record.title && record.choiceLabel && record.summary));
});

test('institutional decision ledger survives compacted save/load and is visible in Royal Court', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  const event = AUTHORED_EVENT_EXPANSION.find(entry => entry.chainId === 'rusk_returning_line' && entry.stage === 1);
  const choice = event.choices[0];
  sim.state.politics.activeDilemma = event;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
  assert.equal(sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id }).ok, true);

  const before = getGaramovDomainOperations(sim.state);
  const restored = expandSnapshotObject(compactSnapshotObject(sim.state));
  assert.deepEqual(getGaramovDomainOperations(restored), before);

  const html = renderRoyalCourtDashboardHTML(sim, { courtTab:'realm_intel' });
  assert.match(html, /garamov-domain-operations/);
  assert.match(html, /Tavian Rusk/);
  assert.match(html, /Field-roll verifications: 1/);
  assert.match(html, /Latest institutional consequences/);
});
