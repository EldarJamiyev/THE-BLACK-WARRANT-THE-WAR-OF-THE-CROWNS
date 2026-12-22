/**
 * Phase 4.7 — Pure-2D Historical Campaign Timelapse Replay (game/timelapse.js)
 *
 * Captures compact, bounded (max 730 keyframes, < 120 KB serialized) campaign snapshots
 * on weekly ticks and major turning points, and renders an interactive Pure-2D Canvas2D
 * historical replay scrubber (Play / Pause / 1x-10x / Timeline Slider).
 */

import { CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { getConcludedWarCededHoldings } from './territorial-engine.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './world-scale-manifest.js';

export const MAX_TIMELAPSE_KEYFRAMES = 730;

export function createInitialTimelapseState() {
  return {
    version: 1,
    lastRecordedDay: 0,
    keyframes: [
      {
        day: 1,
        season: 'Late Autumn',
        treasurySM: 38500,
        grainStoresT: 1900,
        mobilizedStrength: 200,
        electorVotes: 1,
        playerLocId: 'blackthorne_keep',
        turningPoint: 'opening',
        caption: 'Day 1 · Dawn Watch at Blackthorne Keep (565.0 km frontier sealed).'
      }
    ]
  };
}

export function ensureTimelapseState(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.timelapse || typeof state.timelapse !== 'object' || !Array.isArray(state.timelapse.keyframes)) {
    state.timelapse = createInitialTimelapseState();
  }
  if (state.timelapse.keyframes.length > MAX_TIMELAPSE_KEYFRAMES) {
    state.timelapse.keyframes = state.timelapse.keyframes.slice(-MAX_TIMELAPSE_KEYFRAMES);
  }
  return state.timelapse;
}

/**
 * Append a compact historical keyframe on weekly intervals or explicit turning points.
 */
export function recordTimelapseKeyframe(state, turningPoint = null, captionOverride = null) {
  const tl = ensureTimelapseState(state);
  if (!tl) return null;
  const day = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  if (!turningPoint && (day - (tl.lastRecordedDay || 0)) < 7) {
    return null;
  }

  const electors = state.politics?.electors || [];
  const electorVotes = electors.filter(e => e.leaning === 'eldar_garamov' || e.backing === 'eldar').length;
  const playerLocId = state.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const locObj = CANON_SETTLEMENTS.find(s => s.id === playerLocId);
  const season = String(state.weather?.season || 'Late Autumn');

  const lrSeats = state.livingRealm?.settlementStates;
  const seatCtrl = (lrSeats && Object.keys(lrSeats).length > 0)
    ? lrSeats
    : (state.territorialControl?.settlements || {});
  const controlledHoldings = Object.values(seatCtrl).filter(
    r => r && (r.occupation?.occupierPolityId || r.occupierPolityId || r.controllerPolityId || r.ownerPolityId || r.sovereignPolityId) === 'garamov_domain'
  ).length;
  const activeWars = (state.livingRealm?.activeWars || state.wars || []).filter(w => w && (!w.status || w.status === 'active')).length;
  const liveOccupationsCount = Object.values(lrSeats || {}).filter(
    r => r && r.occupation?.occupierPolityId && r.occupation.occupierPolityId !== r.ownerPolityId
  ).length;
  const concludedCessionsCount = (state.livingRealm?.concludedWars || []).reduce(
    (sum, cw) => sum + getConcludedWarCededHoldings(cw).length,
    0
  );
  const territorialTransfers = Math.max(
    (state.territorialControl?.territorialTransfers || []).length,
    liveOccupationsCount + concludedCessionsCount
  );

  const ownerOverrides = {};
  const occupierOverrides = {};
  if (lrSeats && typeof lrSeats === 'object') {
    for (const s of CANON_SETTLEMENTS) {
      const st = lrSeats[s.id];
      if (!st) continue;
      if (st.ownerPolityId && st.ownerPolityId !== s.polityId) {
        ownerOverrides[s.id] = st.ownerPolityId;
      }
      const occPol = st.occupation?.occupierPolityId || null;
      if (occPol && occPol !== (st.ownerPolityId || s.polityId)) {
        occupierOverrides[s.id] = occPol;
      }
    }
  }

  const kf = {
    day,
    season,
    treasurySM: Math.round(Number(state.economy?.treasurySM || 0)),
    grainStoresT: Math.round(Number(state.economy?.grainStoresT || 0)),
    mobilizedStrength: Math.round(Number(state.logistics?.blackBanner?.mobilizedStrength || 200)),
    electorVotes,
    playerLocId
  };
  if (Object.keys(ownerOverrides).length > 0) kf.ownerOverrides = ownerOverrides;
  if (Object.keys(occupierOverrides).length > 0) kf.occupierOverrides = occupierOverrides;
  if (controlledHoldings !== 14 || turningPoint) kf.controlledHoldings = controlledHoldings;
  if (activeWars > 0) kf.activeWars = activeWars;
  if (territorialTransfers > 0) kf.territorialTransfers = territorialTransfers;
  if (turningPoint) {
    kf.turningPoint = turningPoint;
    kf.caption = String(
      captionOverride ||
      `Day ${day} (${season}) · ${locObj?.name || playerLocId} · ${electorVotes}/7 Electors${activeWars ? ` · ${activeWars} War(s)` : ''}`
    ).slice(0, 120);
  }

  // Deduplicate same-day weekly frames while preserving distinct turning points
  const last = tl.keyframes[tl.keyframes.length - 1];
  if (last && last.day === day && !turningPoint) {
    tl.keyframes[tl.keyframes.length - 1] = kf;
  } else {
    tl.keyframes.push(kf);
  }
  if (tl.keyframes.length > MAX_TIMELAPSE_KEYFRAMES) {
    tl.keyframes.splice(0, tl.keyframes.length - MAX_TIMELAPSE_KEYFRAMES);
  }
  tl.lastRecordedDay = day;
  return kf;
}

const SETTLEMENT_POS_BY_ID = new Map(CANON_SETTLEMENTS.map(s => [s.id, { x: s.x, y: s.y, name: s.name, polityId: s.polityId, tier: s.tier }]));

/**
 * Pure-2D Canvas2D Timelapse Map Renderer.
 * Renders the continent parchment plane, settlement anchors, Eldar's historical path trail,
 * turning-point beacons, and animated date/telemetry header for the active keyframe index.
 */
export function renderTimelapseCanvasFrame(ctx, width, height, keyframes = [], frameIndex = 0) {
  if (!ctx || !width || !height) return;
  const list = Array.isArray(keyframes) && keyframes.length ? keyframes : createInitialTimelapseState().keyframes;
  const idx = Math.max(0, Math.min(list.length - 1, Math.floor(frameIndex)));
  const active = list[idx];

  const padX = 28;
  const padTop = 44;
  const padBot = 46;
  const drawW = Math.max(100, width - padX * 2);
  const drawH = Math.max(80, height - padTop - padBot);
  const toX = (wx) => padX + (Math.max(0, Math.min(WORLD_WIDTH, wx)) / WORLD_WIDTH) * drawW;
  const toY = (wy) => padTop + (Math.max(0, Math.min(WORLD_HEIGHT, wy)) / WORLD_HEIGHT) * drawH;

  // Parchment & ink dark cartographic background
  ctx.fillStyle = '#0d1119';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(212, 179, 110, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(padX - 6, padTop - 6, drawW + 12, drawH + 12);

  // Seasonal subtle sky/snow wash
  if (String(active.season || '').includes('Winter')) {
    ctx.fillStyle = 'rgba(195, 218, 240, 0.08)';
    ctx.fillRect(padX - 5, padTop - 5, drawW + 10, drawH * 0.55);
  }

  // Settlement anchor dots colored by live historical polity ownership (+ occupation ring)
  const polColors = new Map(POLITIES.map(p => [p.id, p.color || '#9a8f7a']));
  const ownerMap = active.ownerOverrides || {};
  const occMap = active.occupierOverrides || {};
  for (const s of CANON_SETTLEMENTS) {
    const sx = toX(s.x);
    const sy = toY(s.y);
    const liveOwnerId = ownerMap[s.id] || s.polityId;
    const occPolId = occMap[s.id] || null;
    ctx.fillStyle = polColors.get(liveOwnerId) || '#9a8f7a';
    const r = s.tier === 'capital' || s.id === 'blackthorne_keep' ? 3.2 : 1.7;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (occPolId) {
      ctx.strokeStyle = polColors.get(occPolId) || '#e26064';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 1.8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Draw historical campaign trail up to active frameIndex
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.82)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= idx; i++) {
    const pos = SETTLEMENT_POS_BY_ID.get(list[i].playerLocId) || SETTLEMENT_POS_BY_ID.get('blackthorne_keep');
    if (!pos) continue;
    const px = toX(pos.x);
    const py = toY(pos.y);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();

  // Turning-point markers
  for (let i = 0; i <= idx; i++) {
    const kf = list[i];
    if (!kf.turningPoint || kf.turningPoint === 'weekly') continue;
    const pos = SETTLEMENT_POS_BY_ID.get(kf.playerLocId) || SETTLEMENT_POS_BY_ID.get('blackthorne_keep');
    if (!pos) continue;
    ctx.fillStyle = kf.turningPoint === 'battle' ? '#e25a5e' : '#e5c67e';
    ctx.beginPath();
    ctx.arc(toX(pos.x), toY(pos.y), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Current sovereign position ring
  const curPos = SETTLEMENT_POS_BY_ID.get(active.playerLocId) || SETTLEMENT_POS_BY_ID.get('blackthorne_keep');
  if (curPos) {
    const cx = toX(curPos.x);
    const cy = toY(curPos.y);
    ctx.strokeStyle = '#f5dc93';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Header & Footer Chronicle caption
  ctx.fillStyle = '#e5c67e';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText(`CAMPAIGN DAY ${active.day} · ${String(active.season || '').toUpperCase()}`, padX, 24);
  ctx.fillStyle = '#c8bfa8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Treasury ${active.treasurySM.toLocaleString('en-US')} SM · Granary ${active.grainStoresT.toLocaleString('en-US')} t · Black Banner ${active.mobilizedStrength} · Electors ${active.electorVotes}/7`, padX + 245, 24);
  const locName = curPos?.name || active.playerLocId || 'Blackthorne Keep';
  const captionText = active.caption || `Day ${active.day} (${active.season || 'Late Autumn'}) · ${locName} · ${active.electorVotes}/7 Electors · ${active.grainStoresT.toLocaleString('en-US')} t Grain`;
  ctx.fillStyle = '#ede5d2';
  ctx.fillText(captionText, padX, height - 18);
}
