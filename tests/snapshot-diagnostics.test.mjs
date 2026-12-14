import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { computeAuthoritativeStateFingerprint } from '../game/living-realm.js';

function rawOneDaySnapshot() {
  const simulation = new GameSimulation({ seed: 424242 });
  for (let hour = 0; hour < 24; hour++) simulation.stepHour();
  return JSON.parse(simulation.exportSnapshot());
}

function restore(snapshot) {
  const simulation = new GameSimulation({ seed: snapshot.meta.seed });
  simulation.importSnapshot(snapshot);
  return simulation;
}

function normalizedSnapshot() {
  // Import once to apply the same schema hydration and reconciliation used by
  // a real load. Metadata produced from this normalized live state is valid.
  const firstLoad = restore(rawOneDaySnapshot());
  return JSON.parse(firstLoad.exportSnapshot());
}

test('Snapshot import preserves valid checksum and domain diagnostics on normalized save state', () => {
  const snapshot = normalizedSnapshot();
  const storedChecksum = snapshot.meta.lastDailyChecksum;
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);

  const restored = restore(snapshot);
  assert.equal(restored.state.meta.lastDailyChecksum, storedChecksum);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs a stale daily checksum without rewriting valid domain fingerprints', () => {
  const snapshot = normalizedSnapshot();
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);
  snapshot.meta.lastDailyChecksum = 'stale-checksum';

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs stale domain fingerprints without rewriting a valid checksum', () => {
  const snapshot = normalizedSnapshot();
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
  const snapshot = normalizedSnapshot();
  delete snapshot.meta.lastDailyChecksum;
  delete snapshot.meta.lastDomainFingerprints;

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
});
