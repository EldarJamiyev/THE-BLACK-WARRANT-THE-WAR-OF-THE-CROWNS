/**
 * Dedicated Pure-2D ES6 Module: Post-Battle Tactical Replay Engine & Campaign Map Overlay
 *
 * Captures real unit movements, formation shifts, and casualty breakdowns from
 * TacticalBattleEngine battles, bridges historical/auto-resolved engagements from
 * campaign battle history, and renders an animated Pure-2D tactical replay directly
 * on the live 16,384 × 8,192 campaign map canvas anchored at the engagement theatre.
 *
 * Strictly pure-2D Canvas/SVG · Zero runtime dependencies · Preserves all canon anchors.
 */

import { CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { collectCampaignBattles } from './annals-exporter.js';

export const MAX_STORED_BATTLE_REPLAYS = 24;
export const MAX_REPLAY_FRAMES = 96;
export const REPLAY_SAMPLE_INTERVAL_SEC = 0.75;

const ROLE_LABELS = Object.freeze({
  infantry: 'Infantry / Shieldwall',
  heavy_infantry: 'Heavy Breach',
  cavalry: 'Lancers & Horse',
  archers: 'Frostbow Archers',
  militia: 'Garrison & Levy'
});

/**
 * Canonical historical / tactical reference battles so the Post-Battle Tactical
 * Replay Viewer is immediately inspectable on Campaign Day 1 before any live
 * field battle is fought, while clearly marked as archival reference records.
 */
export const HISTORICAL_REFERENCE_REPLAYS = Object.freeze([
  {
    id: 'ref_frostgate_red_thaw',
    isReference: true,
    day: 1,
    season: 'Late Autumn',
    title: 'Frostgate Pass — Red Thaw Tactical Reconstruction',
    subtitle: 'Archival Staff Study · War of the Broken Compact (Provisional Figures)',
    locationId: 'frostgate',
    locationName: 'Frostgate',
    terrainType: 'frostgate_pass',
    enemyPolityId: 'garam',
    enemyName: 'Northern Crown Vanguard (Historical)',
    enemyCommanderName: 'Royal Northern Field Commander',
    outcome: 'victory',
    durationSec: 42,
    playerStart: 650,
    playerRemaining: 572,
    playerLosses: 78,
    fatalities: 24,
    woundedRecoverable: 54,
    enemyStart: 1180,
    enemyRemaining: 540,
    enemyLosses: 640,
    prisonersCaptured: 148,
    nobleCaptives: 4,
    endingMoraleAvg: 89
  },
  {
    id: 'ref_blackfen_causeway_drill',
    isReference: true,
    day: 1,
    season: 'Late Autumn',
    title: 'Blackfen Causeway — Staff Wargame Projection',
    subtitle: 'Marsh Choke-Point Contingency · Black Banner Marshal Staff',
    locationId: 'blackfen',
    locationName: 'Blackfen',
    terrainType: 'blackfen_bridge',
    enemyPolityId: 'valedorn',
    enemyName: 'Valedorn Causeway Column (Contingency)',
    enemyCommanderName: 'Crownland Vanguard Marshal',
    outcome: 'victory',
    durationSec: 36,
    playerStart: 200,
    playerRemaining: 184,
    playerLosses: 16,
    fatalities: 5,
    woundedRecoverable: 11,
    enemyStart: 360,
    enemyRemaining: 145,
    enemyLosses: 215,
    prisonersCaptured: 62,
    nobleCaptives: 2,
    endingMoraleAvg: 92
  }
]);

function clamp01(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

function getPolityMeta(polityId) {
  if (!polityId) return { name: 'Hostile Force', color: '#a8444a' };
  const list = Array.isArray(POLITIES) ? POLITIES : Object.values(POLITIES || {});
  const found = list.find(p => p && p.id === polityId);
  return {
    name: found?.name || String(polityId).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    color: found?.color || '#a8444a'
  };
}

/**
 * Resolve a battle's authoritative campaign-map anchor coordinates `(worldX, worldY)`.
 */
export function resolveBattleWorldAnchor(locationId, graph = null) {
  const fallback = { locationId: 'blackthorne_keep', locationName: 'Blackthorne Keep', x: 6180, y: 2080 };
  if (!locationId) return fallback;

  const graphNode = graph?.getNode?.(locationId);
  if (graphNode && Number.isFinite(graphNode.x) && Number.isFinite(graphNode.y)) {
    return {
      locationId: graphNode.id,
      locationName: graphNode.name || locationId,
      x: graphNode.x,
      y: graphNode.y
    };
  }

  const canon = CANON_SETTLEMENTS.find(s => s.id === locationId || String(s.name || '').toLowerCase() === String(locationId).toLowerCase());
  if (canon && Number.isFinite(canon.x) && Number.isFinite(canon.y)) {
    return {
      locationId: canon.id,
      locationName: canon.name,
      x: canon.x,
      y: canon.y
    };
  }

  return fallback;
}

/**
 * Build a compact frame snapshot from a live TacticalBattleEngine instance.
 */
export function captureTacticalReplayFrame(units = [], elapsedSec = 0, battleW = 1600, battleH = 1000) {
  const safeW = Math.max(1, Number(battleW) || 1600);
  const safeH = Math.max(1, Number(battleH) || 1000);
  return {
    t: Number(Math.max(0, Number(elapsedSec) || 0).toFixed(2)),
    units: (units || []).map(u => ({
      id: String(u.id),
      side: u.side === 'player' ? 'player' : 'enemy',
      nx: Number(clamp01((Number(u.x) || 0) / safeW).toFixed(4)),
      ny: Number(clamp01((Number(u.y) || 0) / safeH).toFixed(4)),
      men: Math.max(0, Math.round(Number(u.men) || 0)),
      maxMen: Math.max(1, Math.round(Number(u.maxMen) || 1)),
      morale: Math.round(clamp(Number(u.morale) || 0, 0, 100)),
      formation: String(u.formation || 'line'),
      routed: Boolean(u.routed),
      engaged: Boolean(u.engaged)
    }))
  };
}

/**
 * Build per-unit final summaries from TacticalBattleEngine units + casualties map.
 */
export function buildUnitReplayRoster(units = [], casualtiesByUnitId = {}) {
  return (units || []).map(u => {
    const startMen = Math.max(1, Math.round(Number(u.maxMen) || 1));
    const endMen = Math.max(0, Math.round(Number(u.men) || 0));
    const losses = Math.max(0, Math.min(startMen, Number(casualtiesByUnitId[u.id] ?? (startMen - endMen))));
    return {
      id: String(u.id),
      name: String(u.name || u.id),
      side: u.side === 'player' ? 'player' : 'enemy',
      role: String(u.type || 'infantry'),
      roleLabel: ROLE_LABELS[u.type] || 'Division',
      startMen,
      endMen,
      losses,
      moraleEnd: Math.round(clamp(Number(u.morale) || 0, 0, 100)),
      routed: Boolean(u.routed)
    };
  });
}

/**
 * Build a deterministic tactical replay (frames, unit roster, phase events) for any
 * campaign battle record or historical reference that lacked frame-by-frame capture.
 */
export function buildSyntheticBattleReplay(battle = {}, graph = null) {
  const anchor = resolveBattleWorldAnchor(battle.locationId || battle.settlementId || battle.locationName, graph);
  const enemyMeta = getPolityMeta(battle.enemyPolityId || 'valedorn');
  const isVictory = String(battle.outcome || 'victory').toLowerCase().includes('vic');
  const durationSec = Math.max(18, Math.min(90, Number(battle.durationSec || battle.elapsedSec || 36)));

  const playerStart = Math.max(40, Math.round(Number(battle.playerStart || 200)));
  const playerLosses = Math.min(
    playerStart,
    Math.max(0, Math.round(Number(battle.playerLosses ?? battle.friendlyCasualties ?? Math.round(playerStart * (isVictory ? 0.12 : 0.38)))))
  );
  const playerRemaining = Math.max(0, playerStart - playerLosses);
  const fatalities = Math.min(playerLosses, Math.max(0, Math.round(Number(battle.fatalities ?? Math.round(playerLosses * 0.32)))));
  const woundedRecoverable = Math.max(0, playerLosses - fatalities);

  const enemyStart = Math.max(60, Math.round(Number(battle.enemyStart || Math.round(playerStart * 1.65))));
  const enemyLosses = Math.min(
    enemyStart,
    Math.max(0, Math.round(Number(battle.enemyLosses ?? battle.enemyCasualties ?? Math.round(enemyStart * (isVictory ? 0.56 : 0.22)))))
  );
  const enemyRemaining = Math.max(0, enemyStart - enemyLosses);

  // Split into 4 canonical Black Banner divisions & 4 opposing divisions
  const pShares = [
    { id: 'bb_shieldwall', name: '1st Ironwatch Shieldwall', role: 'infantry', share: 0.34, lossWeight: 0.38, y0: 0.44, y1: 0.46, x0: 0.18, x1: 0.48 },
    { id: 'bb_breach', name: '2nd Nightfall Breach', role: 'heavy_infantry', share: 0.28, lossWeight: 0.34, y0: 0.58, y1: 0.55, x0: 0.20, x1: 0.52 },
    { id: 'bb_lancers', name: '3rd Ravenshield Lancers', role: 'cavalry', share: 0.18, lossWeight: 0.18, y0: 0.22, y1: 0.30, x0: 0.15, x1: 0.66 },
    { id: 'bb_archers', name: '4th Frostbow Archers', role: 'archers', share: 0.20, lossWeight: 0.10, y0: 0.72, y1: 0.68, x0: 0.11, x1: 0.34 }
  ];

  const ePrefix = enemyMeta.name.split(' ')[0] || 'Hostile';
  const eShares = [
    { id: 'en_van', name: `${ePrefix} Vanguard Line`, role: 'infantry', share: 0.34, lossWeight: 0.36, y0: 0.45, y1: 0.47, x0: 0.80, x1: 0.54 },
    { id: 'en_guard', name: `${ePrefix} Heavy Foot`, role: 'heavy_infantry', share: 0.26, lossWeight: 0.28, y0: 0.60, y1: 0.57, x0: 0.82, x1: 0.57 },
    { id: 'en_horse', name: `${ePrefix} Outriders`, role: 'cavalry', share: 0.18, lossWeight: 0.22, y0: 0.24, y1: 0.34, x0: 0.84, x1: 0.64 },
    { id: 'en_arch', name: `${ePrefix} Crossbowmen`, role: 'archers', share: 0.22, lossWeight: 0.14, y0: 0.74, y1: 0.70, x0: 0.88, x1: 0.72 }
  ];

  const allocate = (specs, totalStart, totalLoss, side) => {
    let remStart = totalStart;
    let remLoss = totalLoss;
    return specs.map((sp, idx) => {
      const isLast = idx === specs.length - 1;
      const startMen = isLast ? Math.max(1, remStart) : Math.max(1, Math.round(totalStart * sp.share));
      remStart = Math.max(0, remStart - startMen);
      const rawLoss = isLast ? remLoss : Math.round(totalLoss * sp.lossWeight);
      const losses = clamp(rawLoss, 0, startMen);
      remLoss = Math.max(0, remLoss - losses);
      return {
        ...sp,
        side,
        roleLabel: ROLE_LABELS[sp.role] || 'Division',
        startMen,
        losses,
        endMen: Math.max(0, startMen - losses),
        moraleEnd: side === 'player'
          ? (isVictory ? 88 - idx * 3 : 28)
          : (isVictory ? Math.max(8, 22 - idx * 4) : 76),
        routed: side === 'enemy' ? isVictory && (idx === 0 || idx === 2 || losses / startMen > 0.45) : (!isVictory && idx === 0)
      };
    });
  };

  const pRoster = allocate(pShares, playerStart, playerLosses, 'player');
  const eRoster = allocate(eShares, enemyStart, enemyLosses, 'enemy');
  const allUnits = [...pRoster, ...eRoster];

  const frameCount = 25;
  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    const frac = i / (frameCount - 1);
    const t = Number((frac * durationSec).toFixed(2));
    // Combat intensity curve: approach (0..0.28), clash (0.28..0.75), decisive break (0.75..1)
    const moveT = clamp01(frac / 0.62);
    const smoothMove = moveT * moveT * (3 - 2 * moveT);
    const casualtyFrac = frac < 0.16 ? 0 : clamp01((frac - 0.16) / 0.78);
    const smoothCas = Math.pow(casualtyFrac, 1.15);

    const frameUnits = allUnits.map(u => {
      let nx = u.x0 + (u.x1 - u.x0) * smoothMove;
      let ny = u.y0 + (u.y1 - u.y0) * smoothMove;

      // Flanking arc for cavalry in mid-late battle
      if (u.role === 'cavalry') {
        const arc = Math.sin(frac * Math.PI) * 0.11;
        ny = clamp(ny - arc, 0.10, 0.90);
        if (frac > 0.62 && u.side === 'player' && isVictory) {
          const swing = clamp01((frac - 0.62) / 0.38);
          nx = u.x1 + swing * 0.09;
          ny = u.y1 + swing * 0.18;
        }
      }

      // Rout retreat drift in final phase
      const routedNow = u.routed && frac >= 0.74;
      if (routedNow) {
        const routProg = clamp01((frac - 0.74) / 0.26);
        nx = clamp(nx + (u.side === 'enemy' ? 0.22 : -0.18) * routProg, 0.05, 0.95);
        ny = clamp(ny + (u.side === 'enemy' ? -0.05 : 0.05) * routProg, 0.08, 0.92);
      }

      const lostSoFar = Math.round(u.losses * smoothCas);
      const men = Math.max(0, u.startMen - lostSoFar);
      const startMorale = u.side === 'player' ? 94 : 80;
      const morale = Math.round(startMorale + (u.moraleEnd - startMorale) * smoothCas);
      const engaged = frac >= 0.30 && frac <= 0.86 && !routedNow && men > 0 && u.role !== 'archers';

      return {
        id: u.id,
        side: u.side,
        nx: Number(clamp01(nx).toFixed(4)),
        ny: Number(clamp01(ny).toFixed(4)),
        men,
        maxMen: u.startMen,
        morale: clamp(morale, 0, 100),
        formation: u.role === 'infantry' ? 'shieldwall' : u.role === 'cavalry' ? 'wedge' : 'line',
        routed: routedNow,
        engaged
      };
    });

    frames.push({ t, units: frameUnits });
  }

  const events = [
    { t: 0, kind: 'deploy', label: `Deployment at ${anchor.locationName} — ${playerStart} Black Banner vs. ${enemyStart} ${enemyMeta.name}`, nx: 0.20, ny: 0.50 },
    { t: Number((durationSec * 0.22).toFixed(1)), kind: 'volley', label: '4th Frostbow Archers loose opening ranged volleys along the center corridor.', nx: 0.42, ny: 0.66 },
    { t: Number((durationSec * 0.42).toFixed(1)), kind: 'clash', label: '1st Ironwatch Shieldwall & 2nd Nightfall Breach lock main battle line.', nx: 0.51, ny: 0.50 },
    { t: Number((durationSec * 0.66).toFixed(1)), kind: 'flank', label: isVictory ? '3rd Ravenshield Lancers execute northern flank wedge into opposing rear.' : 'Opposing heavy column presses flank cohesion along the ridge.', nx: 0.64, ny: 0.32 },
    { t: Number((durationSec * 0.82).toFixed(1)), kind: 'rout', label: isVictory ? `${enemyMeta.name} center fractures; surviving companies break off.` : 'Black Banner sounds disciplined rearguard withdrawal.', nx: 0.62, ny: 0.48 },
    { t: durationSec, kind: isVictory ? 'victory' : 'defeat', label: `${isVictory ? 'Tactical Victory' : 'Orderly Withdrawal'} — ${playerLosses} Black Banner casualties (${fatalities} slain, ${woundedRecoverable} wounded) · ${enemyLosses} enemy casualties.`, nx: 0.52, ny: 0.50 }
  ];

  return {
    id: String(battle.id || battle.battleId || `replay_${anchor.locationId}_d${battle.day || 1}`),
    isReference: Boolean(battle.isReference),
    recordedLive: false,
    day: Math.max(1, Math.floor(Number(battle.day || 1))),
    season: String(battle.season || 'Late Autumn'),
    title: String(battle.title || `Engagement at ${anchor.locationName}`),
    subtitle: String(battle.subtitle || `${anchor.locationName} · ${enemyMeta.name}`),
    locationId: anchor.locationId,
    locationName: anchor.locationName,
    worldX: anchor.x,
    worldY: anchor.y,
    terrainType: String(battle.terrainType || 'open_field'),
    enemyPolityId: String(battle.enemyPolityId || 'valedorn'),
    enemyName: String(battle.enemyName || enemyMeta.name),
    enemyColor: enemyMeta.color,
    enemyCommanderName: String(battle.enemyCommanderName || battle.enemyCommander || 'Opposing Field Commander'),
    outcome: isVictory ? 'victory' : 'defeat',
    durationSec,
    summary: {
      playerStart,
      playerRemaining,
      playerLosses,
      fatalities,
      woundedRecoverable,
      enemyStart,
      enemyRemaining,
      enemyLosses,
      prisonersCaptured: Math.max(0, Math.round(Number(battle.prisonersCaptured ?? battle.captives ?? (isVictory ? Math.round(enemyRemaining * 0.4) : 0)))),
      nobleCaptives: Math.max(0, Math.round(Number(battle.nobleCaptives ?? (isVictory ? 1 : 0)))),
      endingMoraleAvg: Math.round(Number(battle.endingMoraleAvg ?? (isVictory ? 88 : 34)))
    },
    roster: allUnits.map(u => ({
      id: u.id,
      name: u.name,
      side: u.side,
      role: u.role,
      roleLabel: u.roleLabel,
      startMen: u.startMen,
      endMen: u.endMen,
      losses: u.losses,
      moraleEnd: u.moraleEnd,
      routed: u.routed
    })),
    events,
    frames
  };
}

/**
 * Ensure `state.battleReplays` array exists on any campaign state or migrated save.
 */
export function ensureBattleReplays(state) {
  if (!state || typeof state !== 'object') return [];
  if (!Array.isArray(state.battleReplays)) state.battleReplays = [];
  return state.battleReplays;
}

/**
 * Record a completed tactical battle's replay payload cleanly into authoritative campaign state.
 */
export function recordBattleReplay(state, aftermath, graph = null) {
  if (!state || !aftermath) return null;
  const list = ensureBattleReplays(state);
  const anchor = resolveBattleWorldAnchor(aftermath.locationId || state.logistics?.playerParty?.locationId, graph);
  const enemyMeta = getPolityMeta(aftermath.enemyPolityId || 'valedorn');
  const day = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const season = String(state.weather?.season || 'Late Autumn');
  const replayId = String(aftermath.battleId || aftermath.id || `replay_${anchor.locationId}_d${day}_${list.length + 1}`);

  const raw = aftermath.tacticalReplay;
  let replay;
  if (raw && Array.isArray(raw.frames) && raw.frames.length >= 2) {
    const durationSec = Math.max(1, Number(raw.durationSec || aftermath.elapsedSec || raw.frames[raw.frames.length - 1]?.t || 12));
    replay = {
      id: replayId,
      isReference: false,
      recordedLive: true,
      day,
      season,
      title: String(aftermath.title || `Engagement at ${anchor.locationName}`),
      subtitle: `Campaign Day ${day} · ${season} · ${anchor.locationName}`,
      locationId: anchor.locationId,
      locationName: anchor.locationName,
      worldX: anchor.x,
      worldY: anchor.y,
      terrainType: String(raw.terrainType || 'open_field'),
      enemyPolityId: String(aftermath.enemyPolityId || 'valedorn'),
      enemyName: String(aftermath.enemyName || enemyMeta.name),
      enemyColor: enemyMeta.color,
      enemyCommanderName: String(aftermath.enemyCommanderName || 'Hostile Field Commander'),
      outcome: aftermath.outcome === 'victory' ? 'victory' : 'defeat',
      durationSec: Number(durationSec.toFixed(1)),
      summary: {
        playerStart: Math.max(1, Math.round(Number(aftermath.playerStart || 200))),
        playerRemaining: Math.max(0, Math.round(Number(aftermath.playerRemaining || 0))),
        playerLosses: Math.max(0, Math.round(Number(aftermath.playerLosses || 0))),
        fatalities: Math.max(0, Math.round(Number(aftermath.fatalities || 0))),
        woundedRecoverable: Math.max(0, Math.round(Number(aftermath.woundedRecoverable ?? aftermath.woundedAdded ?? 0))),
        enemyStart: Math.max(1, Math.round(Number(aftermath.enemyStart || 1))),
        enemyRemaining: Math.max(0, Math.round(Number(aftermath.enemyRemaining || 0))),
        enemyLosses: Math.max(0, Math.round(Number(aftermath.enemyLosses || 0))),
        prisonersCaptured: Math.max(0, Math.round(Number(aftermath.prisonersCaptured ?? aftermath.prisonersTaken ?? 0))),
        nobleCaptives: Math.max(0, Math.round(Number(aftermath.nobleCaptives || 0))),
        endingMoraleAvg: Math.round(Number(aftermath.endingMoraleAvg ?? 0))
      },
      roster: Array.isArray(raw.roster) ? raw.roster.map(r => ({ ...r })) : [],
      events: Array.isArray(raw.events) ? raw.events.map(ev => ({ ...ev })) : [],
      frames: raw.frames.slice(0, MAX_REPLAY_FRAMES)
    };
  } else {
    replay = buildSyntheticBattleReplay({
      ...aftermath,
      id: replayId,
      day,
      season,
      locationId: anchor.locationId,
      locationName: anchor.locationName
    }, graph);
  }

  const existingIdx = list.findIndex(r => r && r.id === replay.id);
  if (existingIdx >= 0) list[existingIdx] = replay;
  else list.unshift(replay);
  if (list.length > MAX_STORED_BATTLE_REPLAYS) list.length = MAX_STORED_BATTLE_REPLAYS;
  return replay;
}

/**
 * Return all available replays for the Campaign Map Tactical Replay Viewer:
 *   1. Live recorded tactical battles (newest first)
 *   2. Reconstructed replays from campaign battle history
 *   3. Canonical archival reference replays (clearly marked as Reference)
 */
export function getAvailableBattleReplays(state = {}, graph = null) {
  const results = [];
  const seen = new Set();

  const stored = Array.isArray(state?.battleReplays) ? state.battleReplays : [];
  for (const r of stored) {
    if (!r || !r.id || seen.has(r.id)) continue;
    seen.add(r.id);
    results.push(r);
  }

  const historyBattles = collectCampaignBattles(state);
  for (let i = historyBattles.length - 1; i >= 0; i--) {
    const b = historyBattles[i];
    if (!b || seen.has(b.id)) continue;
    seen.add(b.id);
    results.push(buildSyntheticBattleReplay(b, graph));
  }

  for (const ref of HISTORICAL_REFERENCE_REPLAYS) {
    if (seen.has(ref.id)) continue;
    seen.add(ref.id);
    results.push(buildSyntheticBattleReplay(ref, graph));
  }

  return results;
}

/**
 * Interpolate unit positions, remaining strength, and real-time casualties at time `timeSec`.
 */
export function sampleReplayAtTime(replay, timeSec = 0) {
  if (!replay || !Array.isArray(replay.frames) || !replay.frames.length) {
    return {
      t: 0,
      progress: 0,
      units: [],
      trails: new Map(),
      activeEvents: [],
      latestEvent: null,
      playerCurrent: 0,
      playerLossesSoFar: 0,
      enemyCurrent: 0,
      enemyLossesSoFar: 0,
      byRole: []
    };
  }

  const frames = replay.frames;
  const duration = Math.max(0.01, Number(replay.durationSec || frames[frames.length - 1].t || 1));
  const clampedT = clamp(Number(timeSec) || 0, 0, duration);

  let hiIdx = 0;
  while (hiIdx < frames.length - 1 && frames[hiIdx].t < clampedT) {
    hiIdx++;
  }
  const loIdx = Math.max(0, hiIdx - 1);
  const fA = frames[loIdx];
  const fB = frames[hiIdx];
  const span = Math.max(0.0001, (fB.t || 0) - (fA.t || 0));
  const alpha = fA === fB ? 1 : clamp01((clampedT - (fA.t || 0)) / span);

  const rosterById = new Map((replay.roster || []).map(r => [r.id, r]));
  const unitsBById = new Map((fB.units || []).map(u => [u.id, u]));

  const units = (fA.units || []).map(uA => {
    const uB = unitsBById.get(uA.id) || uA;
    const meta = rosterById.get(uA.id) || {};
    const nx = uA.nx + (uB.nx - uA.nx) * alpha;
    const ny = uA.ny + (uB.ny - uA.ny) * alpha;
    const men = Math.round(uA.men + (uB.men - uA.men) * alpha);
    const maxMen = Math.max(1, Number(uA.maxMen || meta.startMen || 1));
    const morale = Math.round(uA.morale + (uB.morale - uA.morale) * alpha);
    const lossesSoFar = Math.max(0, maxMen - men);
    return {
      id: uA.id,
      name: meta.name || uA.id,
      side: uA.side,
      role: meta.role || 'infantry',
      roleLabel: meta.roleLabel || ROLE_LABELS[meta.role] || 'Division',
      nx,
      ny,
      men,
      maxMen,
      lossesSoFar,
      lossPct: Math.round((lossesSoFar / maxMen) * 100),
      morale,
      formation: alpha >= 0.5 ? uB.formation : uA.formation,
      routed: alpha >= 0.5 ? Boolean(uB.routed) : Boolean(uA.routed),
      engaged: Boolean(uA.engaged || uB.engaged)
    };
  });

  // Build movement trails from frame 0 up to current interpolated point
  const trails = new Map();
  for (const u of units) trails.set(u.id, []);
  for (let i = 0; i <= loIdx; i++) {
    const fr = frames[i];
    for (const fu of (fr.units || [])) {
      const arr = trails.get(fu.id);
      if (arr) arr.push({ nx: fu.nx, ny: fu.ny, routed: Boolean(fu.routed) });
    }
  }
  for (const u of units) {
    const arr = trails.get(u.id);
    if (arr) arr.push({ nx: u.nx, ny: u.ny, routed: u.routed });
  }

  let playerStart = 0;
  let playerCurrent = 0;
  let enemyStart = 0;
  let enemyCurrent = 0;
  const roleAgg = new Map();

  for (const u of units) {
    if (u.side === 'player') {
      playerStart += u.maxMen;
      playerCurrent += u.men;
    } else {
      enemyStart += u.maxMen;
      enemyCurrent += u.men;
    }
    const rKey = `${u.side}:${u.role}`;
    if (!roleAgg.has(rKey)) {
      roleAgg.set(rKey, {
        side: u.side,
        role: u.role,
        roleLabel: u.roleLabel,
        startMen: 0,
        currentMen: 0,
        lossesSoFar: 0
      });
    }
    const bucket = roleAgg.get(rKey);
    bucket.startMen += u.maxMen;
    bucket.currentMen += u.men;
    bucket.lossesSoFar += u.lossesSoFar;
  }

  const activeEvents = (replay.events || []).filter(ev => (Number(ev.t) || 0) <= clampedT + 0.05);
  const latestEvent = activeEvents.length ? activeEvents[activeEvents.length - 1] : null;

  return {
    t: clampedT,
    progress: clamp01(clampedT / duration),
    units,
    trails,
    activeEvents,
    latestEvent,
    playerStart,
    playerCurrent,
    playerLossesSoFar: Math.max(0, playerStart - playerCurrent),
    enemyStart,
    enemyCurrent,
    enemyLossesSoFar: Math.max(0, enemyStart - enemyCurrent),
    byRole: Array.from(roleAgg.values())
  };
}

/**
 * Project normalized battlefield coordinates (nx, ny in 0..1) into campaign-map
 * world coordinates around the battle's settlement anchor.
 */
export function projectReplayPointToWorld(replay, nx, ny, footprintW = 860, footprintH = 500) {
  const cx = Number(replay?.worldX ?? 6180);
  const cy = Number(replay?.worldY ?? 2080);
  return {
    x: cx + (clamp01(nx) - 0.5) * footprintW,
    y: cy + (clamp01(ny) - 0.5) * footprintH
  };
}

/**
 * Pure-2D Canvas Renderer: Draw the active Post-Battle Tactical Replay directly
 * onto the live Campaign Map in World Coordinate Space (16,384 × 8,192).
 */
export function renderBattleReplayOnCampaignMap(ctx, mapRenderer, replayOverlayState) {
  if (!ctx || !replayOverlayState?.active || !replayOverlayState?.replay) return;
  const { replay, timeSec = 0, showTrails = true, showVectors = true, showCasualtyMarkers = true } = replayOverlayState;
  const sample = sampleReplayAtTime(replay, timeSec);
  const footprintW = 860;
  const footprintH = 500;
  const scale = Math.max(0.18, mapRenderer?.scale || 0.9);
  const inv = 1 / scale;

  const cx = Number(replay.worldX ?? 6180);
  const cy = Number(replay.worldY ?? 2080);
  const x0 = cx - footprintW * 0.5;
  const y0 = cy - footprintH * 0.5;

  ctx.save();

  // 1. Tactical Engagement Theatre Frame on the Campaign Map
  ctx.fillStyle = 'rgba(18, 14, 10, 0.46)';
  ctx.strokeStyle = 'rgba(212, 179, 110, 0.85)';
  ctx.lineWidth = Math.max(2.2, 2.0 * inv);
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x0, y0, footprintW, footprintH, 14) : ctx.rect(x0, y0, footprintW, footprintH);
  ctx.fill();
  ctx.stroke();

  // Subtle brass corner brackets & tactical compass axis
  ctx.strokeStyle = 'rgba(212, 179, 110, 0.25)';
  ctx.lineWidth = Math.max(1.2, 1.0 * inv);
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(x0 + 24, cy);
  ctx.lineTo(x0 + footprintW - 24, cy);
  ctx.moveTo(cx, y0 + 24);
  ctx.lineTo(cx, y0 + footprintH - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // Theatre Banner Plaque at top of world box
  const plaqueH = Math.max(24, 22 * inv);
  ctx.fillStyle = 'rgba(20, 15, 11, 0.90)';
  ctx.strokeStyle = 'rgba(212, 179, 110, 0.72)';
  ctx.lineWidth = Math.max(1.4, 1.2 * inv);
  ctx.fillRect(x0 + 12, y0 - plaqueH - 8, Math.min(footprintW - 24, 480 * Math.max(0.75, inv * 0.7)), plaqueH);
  ctx.strokeRect(x0 + 12, y0 - plaqueH - 8, Math.min(footprintW - 24, 480 * Math.max(0.75, inv * 0.7)), plaqueH);
  ctx.fillStyle = '#f3d896';
  ctx.font = `700 ${Math.round(Math.max(12, 12 * inv))}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `TACTICAL REPLAY · ${replay.locationName.toUpperCase()} · ${sample.t.toFixed(1)}s / ${Number(replay.durationSec || 0).toFixed(0)}s`,
    x0 + 22,
    y0 - plaqueH * 0.5 - 8
  );

  // 2. Unit Movement Trails & Maneuver Arrows
  if (showTrails) {
    for (const u of sample.units) {
      const pts = sample.trails.get(u.id) || [];
      if (pts.length < 2) continue;
      ctx.save();
      ctx.beginPath();
      const p0 = projectReplayPointToWorld(replay, pts[0].nx, pts[0].ny, footprintW, footprintH);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i++) {
        const pi = projectReplayPointToWorld(replay, pts[i].nx, pts[i].ny, footprintW, footprintH);
        ctx.lineTo(pi.x, pi.y);
      }
      ctx.strokeStyle = u.side === 'player'
        ? (u.routed ? 'rgba(226, 167, 123, 0.75)' : 'rgba(232, 198, 122, 0.82)')
        : (u.routed ? 'rgba(226, 123, 126, 0.62)' : 'rgba(214, 92, 96, 0.78)');
      ctx.lineWidth = Math.max(2.6, 2.4 * inv);
      if (u.routed) ctx.setLineDash([8, 6]);
      else if (u.role === 'cavalry') ctx.setLineDash([14, 5]);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.setLineDash([]);

      // Origin marker pip
      ctx.fillStyle = u.side === 'player' ? 'rgba(232, 198, 122, 0.55)' : 'rgba(214, 92, 96, 0.55)';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, Math.max(3.5, 3 * inv), 0, Math.PI * 2);
      ctx.fill();

      // Advance arrowhead along latest movement vector
      if (showVectors && pts.length >= 2) {
        const prev = projectReplayPointToWorld(replay, pts[pts.length - 2].nx, pts[pts.length - 2].ny, footprintW, footprintH);
        const cur = projectReplayPointToWorld(replay, pts[pts.length - 1].nx, pts[pts.length - 1].ny, footprintW, footprintH);
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const ang = Math.atan2(dy, dx);
          const headLen = Math.max(10, 9 * inv);
          ctx.fillStyle = u.side === 'player' ? '#f3d896' : '#e88286';
          ctx.beginPath();
          ctx.moveTo(cur.x, cur.y);
          ctx.lineTo(cur.x - Math.cos(ang - 0.42) * headLen, cur.y - Math.sin(ang - 0.42) * headLen);
          ctx.lineTo(cur.x - Math.cos(ang + 0.42) * headLen, cur.y - Math.sin(ang + 0.42) * headLen);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 3. Active Phase Clash Rings (Volley / Clash / Flank / Rout)
  for (const ev of sample.activeEvents) {
    if (!ev || ev.kind === 'deploy') continue;
    const ep = projectReplayPointToWorld(replay, ev.nx ?? 0.5, ev.ny ?? 0.5, footprintW, footprintH);
    const age = Math.max(0, sample.t - (Number(ev.t) || 0));
    const pulse = 1 + Math.sin((mapRenderer?.animTime || 0) * 4) * 0.12;
    const ringR = Math.max(14, 16 * inv) * pulse;
    const fade = Math.max(0.28, 1 - age * 0.04);
    ctx.save();
    ctx.strokeStyle = ev.kind === 'rout'
      ? `rgba(245, 198, 108, ${fade})`
      : ev.kind === 'volley'
        ? `rgba(142, 200, 162, ${fade})`
        : `rgba(232, 108, 104, ${fade})`;
    ctx.lineWidth = Math.max(2.0, 2.0 * inv);
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Live Division Counters & Casualty Markers on Campaign Map
  const counterW = Math.max(28, 24 * inv);
  const counterH = Math.max(18, 15 * inv);
  for (const u of sample.units) {
    const pt = projectReplayPointToWorld(replay, u.nx, u.ny, footprintW, footprintH);
    const isPlayer = u.side === 'player';
    ctx.save();
    ctx.translate(pt.x, pt.y);

    // Engagement halo
    if (u.engaged) {
      ctx.strokeStyle = 'rgba(248, 188, 92, 0.72)';
      ctx.lineWidth = Math.max(2, 1.8 * inv);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(counterW, counterH) * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Counter body
    ctx.fillStyle = isPlayer
      ? (u.routed ? 'rgba(62, 42, 28, 0.92)' : 'rgba(24, 22, 20, 0.95)')
      : (u.routed ? 'rgba(72, 32, 34, 0.85)' : 'rgba(122, 34, 40, 0.95)');
    ctx.strokeStyle = isPlayer ? '#ecd088' : '#f2b0b2';
    ctx.lineWidth = Math.max(2.0, 1.8 * inv);
    ctx.fillRect(-counterW * 0.5, -counterH * 0.5, counterW, counterH);
    ctx.strokeRect(-counterW * 0.5, -counterH * 0.5, counterW, counterH);

    // NATO / Heraldic role glyph inside counter
    ctx.strokeStyle = isPlayer ? '#f6e4b8' : '#ffe3e4';
    ctx.lineWidth = Math.max(1.3, 1.2 * inv);
    if (u.role === 'cavalry') {
      ctx.beginPath();
      ctx.moveTo(-counterW * 0.42, counterH * 0.42);
      ctx.lineTo(counterW * 0.42, -counterH * 0.42);
      ctx.stroke();
    } else if (u.role === 'archers') {
      ctx.beginPath();
      ctx.moveTo(-counterW * 0.32, counterH * 0.34);
      ctx.lineTo(0, -counterH * 0.34);
      ctx.lineTo(counterW * 0.32, counterH * 0.34);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-counterW * 0.4, -counterH * 0.38);
      ctx.lineTo(counterW * 0.4, counterH * 0.38);
      ctx.moveTo(counterW * 0.4, -counterH * 0.38);
      ctx.lineTo(-counterW * 0.4, counterH * 0.38);
      ctx.stroke();
    }

    // Strength bar beneath counter
    const ratio = clamp01(u.men / Math.max(1, u.maxMen));
    const barY = counterH * 0.5 + Math.max(3, 2.5 * inv);
    const barH = Math.max(3.5, 3 * inv);
    ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
    ctx.fillRect(-counterW * 0.5, barY, counterW, barH);
    ctx.fillStyle = isPlayer ? '#69c48c' : '#e06d72';
    ctx.fillRect(-counterW * 0.5, barY, counterW * ratio, barH);

    // Division label & live casualty count with high-contrast oak backdrops
    const fontPx = Math.round(Math.max(10, 9.5 * inv));
    ctx.font = `600 ${fontPx}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    const shortTag = `${u.men}/${u.maxMen}`;
    const tagW = Math.max(counterW + 10, shortTag.length * (fontPx * 0.62) + 8);
    const tagH = fontPx + 4;
    const tagBottom = -counterH * 0.5 - Math.max(3, 2.5 * inv);
    ctx.fillStyle = 'rgba(16, 12, 9, 0.86)';
    ctx.fillRect(-tagW * 0.5, tagBottom - tagH, tagW, tagH);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isPlayer ? '#f6e7c2' : '#ffd2d4';
    ctx.fillText(shortTag, 0, tagBottom - tagH * 0.5);

    if (showCasualtyMarkers && u.lossesSoFar > 0) {
      const casText = u.routed ? `-${u.lossesSoFar} ROUT` : `-${u.lossesSoFar}`;
      const casW = Math.max(28, casText.length * (fontPx * 0.62) + 8);
      const casTop = barY + barH + Math.max(2, 2 * inv);
      ctx.fillStyle = 'rgba(20, 11, 11, 0.88)';
      ctx.fillRect(-casW * 0.5, casTop, casW, tagH);
      ctx.fillStyle = u.routed ? '#f5d284' : '#ff9ca0';
      ctx.fillText(casText, 0, casTop + tagH * 0.5);
    }

    ctx.restore();
  }

  ctx.restore();
}
