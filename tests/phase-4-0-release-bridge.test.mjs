/**
 * Phase 4.0 Persistence Backup Fortress, Loopback Simulation Bridge & Release Preflight Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

import { GameSimulation } from '../game/engine-core.js';
import { saveGameSlot, loadGameSlot, computePayloadDigest } from '../game/storage.js';

test('Phase 4.0: Atomic pre-overwrite last-good save backup & deterministic payload digest', async () => {
  const memMap = new Map();
  const mockStore = {
    getItem: (k) => (memMap.has(k) ? memMap.get(k) : null),
    setItem: (k, v) => memMap.set(k, String(v)),
    removeItem: (k) => memMap.delete(k)
  };

  const sim = new GameSimulation({ seed: 4001 });
  const snap1 = sim.exportSnapshot();
  const r1 = await saveGameSlot('autosave', 'Day 1 Save', snap1, mockStore);
  assert.equal(r1.ok, true);
  assert.equal(r1.payloadDigest, computePayloadDigest(snap1));

  // Advance 24h and overwrite autosave -> Day 1 save must be atomically preserved in bw_save_last_good
  for (let i = 0; i < 24; i++) sim.stepHour();
  const snap2 = sim.exportSnapshot();
  const r2 = await saveGameSlot('autosave', 'Day 2 Save', snap2, mockStore);
  assert.equal(r2.ok, true);
  assert.notEqual(r2.payloadDigest, r1.payloadDigest);

  const backupRaw = mockStore.getItem('bw_save_last_good');
  assert.ok(backupRaw, 'Pre-overwrite backup bw_save_last_good must exist');
  const backupRec = JSON.parse(backupRaw);
  assert.equal(backupRec.day, 1);

  const loaded = await loadGameSlot('autosave', mockStore);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.day, 2);
});

test('Phase 4.0: Release Preflight Gate passes all zero-dep, Pure-2D, secret & asset invariants', () => {
  const out = execSync('node scripts/release-preflight.mjs', { encoding: 'utf8' });
  assert.match(out, /Release Preflight Gate PASSED/);
});
