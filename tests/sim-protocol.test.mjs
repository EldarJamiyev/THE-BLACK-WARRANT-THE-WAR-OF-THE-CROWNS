/**
 * Headless Simulation IPC & JSON-RPC 2.0 Protocol Tests (tests/sim-protocol.test.mjs)
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SIM_PROTOCOL_VERSION,
  SUPPORTED_RPC_METHODS,
  createSimProtocolDispatcher
} from '../game/sim-protocol.js';

test('Sim Protocol JSON-RPC 2.0: ping, metadata, map state, commands, stepping & snapshot round-trip', () => {
  const rpc = createSimProtocolDispatcher({ seed: 20261224 });

  const ping = rpc.dispatch({ jsonrpc: '2.0', id: 1, method: 'ping' });
  assert.equal(ping.id, 1);
  assert.equal(ping.result.ok, true);
  assert.equal(ping.result.protocolVersion, SIM_PROTOCOL_VERSION);
  assert.equal(ping.result.domFree, true);
  assert.equal(ping.result.zeroRuntimeDeps, true);

  const meta = rpc.dispatch({ jsonrpc: '2.0', id: 2, method: 'getProtocolMeta' });
  assert.deepEqual(meta.result.methods, [...SUPPORTED_RPC_METHODS]);
  assert.equal(meta.result.storyCardsTotal, 1025);
  assert.equal(meta.result.canonicalSettlements, 120);

  const mapState = rpc.dispatch({ jsonrpc: '2.0', id: 3, method: 'selectMapState' });
  assert.equal(mapState.result.settlements.length, 120);
  const bt = mapState.result.settlements.find((s) => s.id === 'blackthorne_keep');
  assert.ok(bt);
  assert.equal(bt.ownerPolityId, 'garamov_domain');
  assert.equal(bt.controllerPolityId, 'garamov_domain');
  assert.equal(bt.isOccupied, false);

  // Execute a canonical command (Academy enrollment) and step 7 days via JSON-RPC
  const enroll = rpc.dispatch({
    jsonrpc: '2.0',
    id: 4,
    method: 'enqueueCommand',
    params: { command: { type: 'ENROLL_ACADEMY_CANDIDATE', name: 'Talen Fen' } }
  });
  assert.equal(enroll.result.ok, true);
  assert.equal(enroll.result.summary.academy.candidates, 1);

  const stepped = rpc.dispatch({ jsonrpc: '2.0', id: 5, method: 'stepDay', params: { days: 7 } });
  assert.equal(stepped.result.day, 8);
  assert.equal(stepped.result.totalDaysElapsed, 7);

  // Export and import into a completely separate dispatcher — checksum must match bit-for-bit
  const exported = rpc.dispatch({ jsonrpc: '2.0', id: 6, method: 'exportSnapshot' });
  assert.ok(exported.result.byteLength > 1000);

  const rpc2 = createSimProtocolDispatcher({ seed: 999 });
  const imported = rpc2.dispatch({
    jsonrpc: '2.0',
    id: 7,
    method: 'importSnapshot',
    params: { snapshot: exported.result.snapshot }
  });
  assert.equal(imported.result.ok, true);
  assert.equal(imported.result.summary.checksum8, exported.result.checksum8);
  assert.equal(imported.result.summary.academy.candidates, 1);
});

test('Sim Protocol NDJSON line framing & strict input bounds / error handling', () => {
  const rpc = createSimProtocolDispatcher({ seed: 20261225 });

  const lineOut = rpc.dispatchNdjsonLine(JSON.stringify({ jsonrpc: '2.0', id: 'nd1', method: 'getStateSummary' }));
  const parsed = JSON.parse(lineOut);
  assert.equal(parsed.id, 'nd1');
  assert.equal(parsed.result.day, 1);
  assert.equal(parsed.result.playerLocationId, 'blackthorne_keep');

  // Parse error
  const badJson = JSON.parse(rpc.dispatchNdjsonLine('{not-valid-json'));
  assert.equal(badJson.error.code, -32700);

  // Unknown method
  const unknown = rpc.dispatch({ jsonrpc: '2.0', id: 9, method: 'rmRfRoot' });
  assert.equal(unknown.error.code, -32601);

  // Out-of-bounds stepDay rejected (DoS guard)
  const tooManyDays = rpc.dispatch({ jsonrpc: '2.0', id: 10, method: 'stepDay', params: { days: 9999 } });
  assert.equal(tooManyDays.error.code, -32602);
});
