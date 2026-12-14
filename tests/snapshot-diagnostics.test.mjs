import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { computeAuthoritativeStateFingerprint } from '../game/living-realm.js';

function oneDaySnapshot() {
  const simulation = new GameSimulation({ seed: 424242 });
  for (let hour = 0; hour < 24; hour++) simulation.stepHour();
  return JSON.parse(simulation.exportSnapshot());
}

function restore(snapshot) {
  const simulation = new GameSimulation({ seed: snapshot.meta.seed });
  simulation.importSnapshot(snapshot);
  return simulation;
}

test('Snapshot import preserves valid checksum and domain diagnostic metadata', () => {
  const snapshot = oneDaySnapshot();
  const storedChecksum = snapshot.meta.lastDailyChecksum;
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);

  assert.equal(typeof storedChecksum, 'string');
  assert.equal(storedChecksum.length, 8);
  assert.ok(storedDomains && typeof storedDomains === 'object');

  const restored = restore(snapshot);
  assert.equal(restored.state.meta.lastDailyChecksum, storedChecksum);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs a stale daily checksum without rewriting valid domain fingerprints', () => {
  const snapshot = oneDaySnapshot();
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);
  snapshot.meta.lastDailyChecksum = '00000000';

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs stale domain fingerprints without rewriting a valid checksum', () => {
  const snapshot = oneDaySnapshot();
  const storedChecksum = snapshot.meta.lastDailyChecksum;
  snapshot.meta.lastDomainFingerprints = {
    ...snapshot.meta.lastDomainFingerprints,
    economy: 'stale-domain-fingerprint'
  };

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, storedChecksum);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
});

test('Snapshot import reconstructs absent diagnostic metadata after migration and reconciliation', () => {
  const snapshot = oneDaySnapshot();
  delete snapshot.meta.lastDailyChecksum;
  delete snapshot.meta.lastDomainFingerprints;

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
});
