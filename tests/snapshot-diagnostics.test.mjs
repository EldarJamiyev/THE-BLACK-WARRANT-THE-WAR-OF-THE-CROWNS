import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  computeAuthoritativeStateFingerprint,
  computeDailyChecksumFromDomainFingerprints
} from '../game/living-realm.js';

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

function normalizedDailyBoundarySnapshot() {
  const simulation = new GameSimulation({ seed: 424242 });
  for (let hour = 0; hour < 18; hour++) simulation.stepHour();
  const firstLoad = restore(JSON.parse(simulation.exportSnapshot()));
  return JSON.parse(firstLoad.exportSnapshot());
}

function normalizedSnapshot() {
  // Apply actual schema hydration once so the fixture starts with a coherent
  // six-domain checkpoint pair in the same form used by a real loaded save.
  const firstLoad = restore(rawOneDaySnapshot());
  // Advance five real simulation hours after the daily boundary so the save
  // contains live state newer than its still-valid daily diagnostic checkpoint.
  for (let hour = 0; hour < 5; hour++) firstLoad.stepHour();
  return JSON.parse(firstLoad.exportSnapshot());
}

test('Snapshot import preserves a coherent valid daily checksum/domain checkpoint pair', () => {
  const snapshot = normalizedSnapshot();
  const storedChecksum = snapshot.meta.lastDailyChecksum;
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);

  // This fixture is five real hours beyond the daily boundary. Its metadata
  // still belongs to the last daily checkpoint and must remain unchanged.
  const restored = restore(snapshot);

  assert.equal(computeDailyChecksumFromDomainFingerprints(storedDomains), storedChecksum);
  assert.equal(restored.state.meta.lastDailyChecksum, storedChecksum);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs a stale daily aggregate checksum from valid stored domain hashes', () => {
  const snapshot = normalizedSnapshot();
  const storedDomains = structuredClone(snapshot.meta.lastDomainFingerprints);
  const expectedChecksum = computeDailyChecksumFromDomainFingerprints(storedDomains);
  snapshot.meta.lastDailyChecksum = '00000000';

  const restored = restore(snapshot);
  assert.equal(restored.state.meta.lastDailyChecksum, expectedChecksum);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, storedDomains);
});

test('Snapshot import repairs malformed/stale domain fingerprints and rebuilds a coherent pair', () => {
  const snapshot = normalizedSnapshot();
  snapshot.meta.lastDomainFingerprints = {
    ...snapshot.meta.lastDomainFingerprints,
    economy: 'stale-domain-fingerprint'
  };

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.equal(
    computeDailyChecksumFromDomainFingerprints(restored.state.meta.lastDomainFingerprints),
    restored.state.meta.lastDailyChecksum
  );
});

test('Snapshot import repairs a coherent-looking but stale domain set at the daily boundary', () => {
  const snapshot = normalizedDailyBoundarySnapshot();
  const staleDomains = {
    ...snapshot.meta.lastDomainFingerprints,
    economy: '0000000000000000'
  };
  snapshot.meta.lastDomainFingerprints = staleDomains;
  // Keep the aggregate internally consistent to ensure the boundary-state
  // comparison, rather than checksum-format validation, detects stale data.
  snapshot.meta.lastDailyChecksum = computeDailyChecksumFromDomainFingerprints(staleDomains);

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.clock.hour, 0);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
});

test('Snapshot import reconstructs absent diagnostic metadata after migration and reconciliation', () => {
  const snapshot = normalizedSnapshot();
  delete snapshot.meta.lastDailyChecksum;
  delete snapshot.meta.lastDomainFingerprints;

  const restored = restore(snapshot);
  const expected = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restored.state.meta.lastDailyChecksum, expected.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, expected.domains);
  assert.equal(
    computeDailyChecksumFromDomainFingerprints(restored.state.meta.lastDomainFingerprints),
    restored.state.meta.lastDailyChecksum
  );
});
