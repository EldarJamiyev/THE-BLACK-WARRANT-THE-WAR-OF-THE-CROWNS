/**
 * Headless Simulation IPC & JSON-RPC 2.0 Protocol (game/sim-protocol.js)
 *
 * Renderer-agnostic, DOM-free, zero-dependency protocol over the authoritative
 * GameSimulation kernel. Enables:
 *   1. Loopback HTTP JSON-RPC (`POST /api/sim/rpc` on 127.0.0.1 with X-BW-Token)
 *   2. Stdio / socket NDJSON line framing for external renderers (e.g., Godot 4.x spike)
 *   3. Automated multi-client deterministic parity verification
 */

import { GameSimulation } from './engine-core.js';
import { CANON_SETTLEMENTS, CANON_TOTAL_STORY_CARD_COUNT } from './canon-data.js';
import { computeAuthoritativeStateFingerprint } from './living-realm.js';
import { selectTerritorialStatus } from './territorial-engine.js';

export const SIM_PROTOCOL_VERSION = '1.0.0';

export const SUPPORTED_RPC_METHODS = Object.freeze([
  'ping',
  'getProtocolMeta',
  'getStateSummary',
  'selectMapState',
  'enqueueCommand',
  'stepHour',
  'stepDay',
  'exportSnapshot',
  'importSnapshot'
]);

const MAX_STEP_HOURS = 720;
const MAX_STEP_DAYS = 90;

function makeRpcResult(id, result) {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function makeRpcError(id, code, message, data = undefined) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  return { jsonrpc: '2.0', id: id ?? null, error: err };
}

export function buildStateSummaryPacket(sim) {
  const s = sim.state;
  const fp = computeAuthoritativeStateFingerprint(s);
  const bb = s.logistics?.blackBanner || {};
  const pp = s.logistics?.playerParty || {};
  const dr = s.deepReach || {};
  const academy = s.academy || {};
  return {
    protocolVersion: SIM_PROTOCOL_VERSION,
    seed: s.meta?.seed ?? 0,
    schemaVersion: s.meta?.schemaVersion ?? 5,
    totalHoursElapsed: s.meta?.totalHoursElapsed ?? 0,
    totalDaysElapsed: s.meta?.totalDaysElapsed ?? 0,
    day: (s.meta?.totalDaysElapsed ?? 0) + 1,
    clock: { ...(s.clock || {}) },
    season: s.weather?.season || 'Late Autumn',
    isWinter: Boolean(s.weather?.isWinter),
    playerPolityId: s.meta?.playerPolityId || 'garamov_domain',
    playerLocationId: pp.locationId || 'blackthorne_keep',
    treasurySM: Math.round(Number(s.economy?.treasurySM || 0)),
    debtSM: Math.round(Number(s.economy?.debtSM || 0)),
    grainStoresT: Number(Number(s.economy?.grainStoresT || 0).toFixed(2)),
    blackBanner: {
      mobilizedStrength: bb.mobilizedStrength ?? 200,
      totalSworn: bb.totalSworn ?? 1000,
      permanentDeaths: bb.permanentDeaths ?? 0,
      morale: bb.morale ?? 92
    },
    academy: {
      candidates: Array.isArray(academy.candidates) ? academy.candidates.length : 0,
      graduates: Array.isArray(academy.graduates) ? academy.graduates.length : 0,
      annualTrainingSM: Number(s.economy?.annualAcademyTrainingSM || 0)
    },
    deepReach: {
      knownNodes: Array.isArray(dr.knownNodeIds) ? dr.knownNodeIds.length : 0,
      structuralIntegrityPct: Math.round(Number(dr.infrastructure?.structuralIntegrityPct ?? 88)),
      extractionActive: Boolean(dr.operations?.extractionActive)
    },
    electorSupport: typeof sim.getElectorSupportCount === 'function' ? sim.getElectorSupportCount() : 1,
    territorialRevision: s.livingRealm?.territorialRevision ?? 1,
    checksum8: fp.checksum8
  };
}

export function buildMapStatePacket(sim) {
  const s = sim.state;
  const fp = computeAuthoritativeStateFingerprint(s);
  const pp = s.logistics?.playerParty || {};
  const settlements = CANON_SETTLEMENTS.map((seat) => {
    const terr = selectTerritorialStatus(s, seat.id, sim.graph);
    const st = s.livingRealm?.settlementStates?.[seat.id] || {};
    return {
      id: seat.id,
      name: seat.name,
      x: seat.x,
      y: seat.y,
      tier: seat.tier || 'town',
      ownerPolityId: terr?.legalOwnerId || seat.polityId,
      controllerPolityId: terr?.controllerId || terr?.legalOwnerId || seat.polityId,
      isOccupied: Boolean(terr?.isOccupied),
      occupierId: terr?.occupierId || null,
      underSiege: Boolean(terr?.underSiege || st.underSiege),
      garrison: Number(st.garrison ?? seat.garrison ?? 0)
    };
  });
  const activeWars = Object.values(s.livingRealm?.wars || {})
    .filter((w) => w && w.active)
    .map((w) => ({
      id: w.id,
      attackerPolityId: w.attackerPolityId,
      defenderPolityId: w.defenderPolityId,
      warscore: Number(w.warscore || 0),
      startedDay: Number(w.startedDay || 1)
    }));
  const activeSieges = Object.values(s.logistics?.activeSieges || {})
    .filter((sg) => sg && sg.active)
    .map((sg) => ({
      settlementId: sg.settlementId,
      attackerPolityId: sg.attackerPolityId,
      progressPct: Number(sg.progressPct || 0)
    }));
  return {
    protocolVersion: SIM_PROTOCOL_VERSION,
    day: (s.meta?.totalDaysElapsed ?? 0) + 1,
    hour: s.clock?.hour ?? 6,
    season: s.weather?.season || 'Late Autumn',
    isWinter: Boolean(s.weather?.isWinter),
    territorialRevision: s.livingRealm?.territorialRevision ?? 1,
    playerParty: {
      locationId: pp.locationId || 'blackthorne_keep',
      x: pp.x ?? 0,
      y: pp.y ?? 0,
      inSupply: pp.inSupply !== false
    },
    settlements,
    activeWars,
    activeSieges,
    checksum8: fp.checksum8
  };
}

export function createSimProtocolDispatcher(simOrOptions = {}) {
  let sim = simOrOptions instanceof GameSimulation
    ? simOrOptions
    : new GameSimulation(simOrOptions || {});

  function dispatch(request) {
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return makeRpcError(null, -32600, 'Invalid Request: expected JSON-RPC object.');
    }
    const id = Object.hasOwn(request, 'id') ? request.id : null;
    const method = typeof request.method === 'string' ? request.method.trim() : '';
    const params = (request.params && typeof request.params === 'object' && !Array.isArray(request.params))
      ? request.params
      : {};

    if (!method) {
      return makeRpcError(id, -32600, 'Invalid Request: missing method.');
    }

    switch (method) {
      case 'ping':
        return makeRpcResult(id, {
          ok: true,
          service: 'the-black-warrant-sim-kernel',
          protocolVersion: SIM_PROTOCOL_VERSION,
          domFree: true,
          zeroRuntimeDeps: true
        });

      case 'getProtocolMeta':
        return makeRpcResult(id, {
          protocolVersion: SIM_PROTOCOL_VERSION,
          methods: [...SUPPORTED_RPC_METHODS],
          storyCardsTotal: CANON_TOTAL_STORY_CARD_COUNT,
          canonicalSettlements: CANON_SETTLEMENTS.length,
          maxStepHours: MAX_STEP_HOURS,
          maxStepDays: MAX_STEP_DAYS
        });

      case 'getStateSummary':
        return makeRpcResult(id, buildStateSummaryPacket(sim));

      case 'selectMapState':
        return makeRpcResult(id, buildMapStatePacket(sim));

      case 'enqueueCommand': {
        const cmd = params.command && typeof params.command === 'object' ? params.command : params;
        if (!cmd || typeof cmd.type !== 'string' || !cmd.type.trim()) {
          return makeRpcError(id, -32602, 'Invalid params: command.type string is required.');
        }
        const ok = Boolean(sim.executeCommand(cmd));
        const summary = buildStateSummaryPacket(sim);
        return makeRpcResult(id, {
          ok,
          commandType: cmd.type,
          feedback: sim.lastFeedback || '',
          day: summary.day,
          checksum8: summary.checksum8,
          summary
        });
      }

      case 'stepHour': {
        const rawHours = params.hours === undefined ? 1 : Number(params.hours);
        if (!Number.isInteger(rawHours) || rawHours < 1 || rawHours > MAX_STEP_HOURS) {
          return makeRpcError(id, -32602, `Invalid params: hours must be an integer between 1 and ${MAX_STEP_HOURS}.`);
        }
        for (let i = 0; i < rawHours; i++) sim.stepHour();
        return makeRpcResult(id, buildStateSummaryPacket(sim));
      }

      case 'stepDay': {
        const rawDays = params.days === undefined ? 1 : Number(params.days);
        if (!Number.isInteger(rawDays) || rawDays < 1 || rawDays > MAX_STEP_DAYS) {
          return makeRpcError(id, -32602, `Invalid params: days must be an integer between 1 and ${MAX_STEP_DAYS}.`);
        }
        for (let d = 0; d < rawDays; d++) {
          for (let h = 0; h < 24; h++) sim.stepHour();
        }
        return makeRpcResult(id, buildStateSummaryPacket(sim));
      }

      case 'exportSnapshot': {
        const snapshot = sim.exportSnapshot();
        const fp = computeAuthoritativeStateFingerprint(sim.state);
        return makeRpcResult(id, {
          protocolVersion: SIM_PROTOCOL_VERSION,
          schemaVersion: sim.state.meta?.schemaVersion ?? 5,
          checksum8: fp.checksum8,
          byteLength: snapshot.length,
          snapshot
        });
      }

      case 'importSnapshot': {
        const payload = params.snapshot;
        if (!payload || (typeof payload !== 'string' && typeof payload !== 'object')) {
          return makeRpcError(id, -32602, 'Invalid params: snapshot string or object is required.');
        }
        const loaded = Boolean(sim.loadFromSnapshot(payload));
        if (!loaded) {
          return makeRpcError(id, -32001, 'Snapshot failed validation or hydration.');
        }
        return makeRpcResult(id, {
          ok: true,
          summary: buildStateSummaryPacket(sim)
        });
      }

      default:
        return makeRpcError(id, -32601, `Method not found: ${method}`);
    }
  }

  function dispatchNdjsonLine(line) {
    const raw = String(line || '').trim();
    if (!raw) return null;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return JSON.stringify(makeRpcError(null, -32700, 'Parse error: malformed JSON line.'));
    }
    return JSON.stringify(dispatch(parsed));
  }

  return {
    dispatch,
    dispatchNdjsonLine,
    getSim: () => sim,
    setSim: (nextSim) => {
      if (nextSim instanceof GameSimulation) sim = nextSim;
    }
  };
}
