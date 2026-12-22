/**
 * Pure-2D L5 Living Settlement Mode (game/l5-settlement-renderer.js)
 *
 * Strictly Pure-2D HTML5 CanvasRenderingContext2D + OffscreenCanvas (< 4 ms frame budget).
 * Zero Three.js, zero WebGL, zero external dependencies.
 * Powered 100% by the single authoritative GameSimulation:
 *   - Real named NPCs queried live from selectSettlementPresence(sim, settlementId)
 *   - Hourly/daily schedules across authentic architectural districts
 *   - Live winter grain stores, Goldmere wagons & Black Banner muster density
 *   - Emergent organic foot-traffic desire paths worn into an OffscreenCanvas buffer
 *   - Optional offline Blender 5.3 Cycles AgX baked 2D architectural base plates
 */

import { formatArtUrl, resolveCharacterIllustratedArt } from './canon-data.js';
import { selectSettlementPresence, selectSettlementCondition } from './selectors/world-intelligence.js';
import { selectTerritorialStatus } from './territorial-engine.js';

export const L5_SUPPORTED_SETTLEMENTS = Object.freeze(['blackthorne_keep', 'frostgate']);

export function isPartyAtLivingGrounds(party, settlementId) {
  if (!party || party.locationId !== settlementId) return false;
  // locationId remains the last reached node while the party travels along an edge.
  return !(party.route?.length > 1 && Number(party.edgeProgressKm) > 0);
}

const WEAR_W = 160;
const WEAR_H = 100;
const LOGICAL_W = 1280;
const LOGICAL_H = 800;

export const L5_SETTLEMENT_LAYOUTS = Object.freeze({
  blackthorne_keep: Object.freeze({
    id: 'blackthorne_keep',
    name: 'Blackthorne Keep',
    platePath: './assets/plates/l5/blackthorne_keep_l5.png',
    groundBase: '#27231e',
    stoneTint: '#3b352d',
    districts: Object.freeze([
      { id: 'great_hall', label: "Great Hall & Sovereign Steps", tab: 'lords_hall', x: 640, y: 145, w: 330, h: 125, color: '#4d4133' },
      { id: 'rose_garden', label: "Aliya's Rose Conservatory", tab: 'lords_hall', x: 215, y: 205, w: 240, h: 145, color: '#2b3e2d' },
      { id: 'private_chambers', label: 'Eldar & Aliya’s Private Chambers', tab: 'lords_hall', x: 215, y: 405, w: 240, h: 120, color: '#3d302d' },
      { id: 'granary_vaults', label: 'Winter Granary & Vaults', tab: 'market', x: 215, y: 615, w: 245, h: 145, color: '#463b2a' },
      { id: 'barracks_yard', label: 'Black Banner Drill Square', tab: 'garrison', x: 1055, y: 255, w: 255, h: 190, color: '#3b322b' },
      { id: 'smithy_works', label: 'Armoury & Fief Forge', tab: 'smithy', x: 1055, y: 565, w: 250, h: 150, color: '#412f28' },
      { id: 'family_vault', label: 'Garamov Family Vault · Restricted', tab: 'history', x: 640, y: 545, w: 245, h: 115, color: '#3a332d' },
      { id: 'gatehouse', label: 'Blackthorne Gatehouse & Watch', tab: 'war_table', x: 640, y: 710, w: 310, h: 105, color: '#3d3730' }
    ]),
    spawnPoint: { x: 640, y: 365 }
  }),
  frostgate: Object.freeze({
    id: 'frostgate',
    name: 'Frostgate Citadel',
    platePath: './assets/plates/l5/frostgate_l5.png',
    groundBase: '#24292e',
    stoneTint: '#3a4148',
    districts: Object.freeze([
      { id: 'command_hall', label: "Warden's Pass Keep", tab: 'lords_hall', x: 640, y: 170, w: 310, h: 130, color: '#41474f' },
      { id: 'exchange_yard', label: 'Goldmere Grain Exchange Yard', tab: 'market', x: 245, y: 410, w: 270, h: 205, color: '#463d2d' },
      { id: 'ramparts', label: 'Closed-Frontier Ramparts', tab: 'garrison', x: 1035, y: 380, w: 255, h: 215, color: '#394049' },
      { id: 'courier_stables', label: '55 km/day Courier Stables', tab: 'history', x: 265, y: 660, w: 245, h: 120, color: '#3e3429' },
      { id: 'south_gate', label: 'South Pass Writ Checkpoint', tab: 'war_table', x: 640, y: 705, w: 330, h: 110, color: '#3b4147' }
    ]),
    spawnPoint: { x: 640, y: 425 }
  })
});

const CHARACTER_DISTRICT_PREFS = Object.freeze({
  eldar_garamov: ['great_hall', 'barracks_yard', 'gatehouse', 'rose_garden', 'family_vault', 'private_chambers', 'command_hall', 'ramparts', 'south_gate'],
  aliya_jamiyeva: ['rose_garden', 'great_hall', 'granary_vaults', 'private_chambers', 'command_hall', 'exchange_yard'],
  cedric_ravenshield: ['barracks_yard', 'gatehouse', 'great_hall', 'command_hall', 'ramparts', 'south_gate'],
  serella_garamov: ['great_hall', 'rose_garden', 'granary_vaults', 'family_vault', 'command_hall'],
  cassian_garamov: ['gatehouse', 'great_hall', 'exchange_yard', 'south_gate', 'command_hall'],
  vane_garamov: ['great_hall', 'rose_garden', 'barracks_yard', 'ramparts', 'command_hall'],
  garran_holt: ['granary_vaults', 'great_hall', 'smithy_works', 'exchange_yard', 'command_hall'],
  odran_voss: ['gatehouse', 'courier_stables', 'great_hall', 'south_gate', 'command_hall'],
  lucien_veyne: ['great_hall', 'granary_vaults', 'gatehouse', 'command_hall', 'exchange_yard'],
  kael_draven: ['barracks_yard', 'ramparts', 'gatehouse', 'south_gate'],
  aldwin_crowe: ['barracks_yard', 'gatehouse', 'south_gate', 'ramparts', 'command_hall'],
  captain_torren: ['barracks_yard', 'smithy_works', 'ramparts', 'command_hall'],
  seraphine_ashford: ['barracks_yard', 'great_hall', 'rose_garden', 'ramparts', 'command_hall'],
  hadrik_stonehand: ['smithy_works', 'granary_vaults', 'gatehouse', 'ramparts', 'exchange_yard'],
  harlan_wycliffe: ['granary_vaults', 'exchange_yard', 'great_hall', 'south_gate'],
  ysabet_marlowe: ['great_hall', 'rose_garden', 'granary_vaults', 'command_hall'],
  mistress_elowen: ['rose_garden', 'granary_vaults', 'great_hall', 'exchange_yard'],
  eveline_rosenthal: ['great_hall', 'rose_garden', 'command_hall'],
  darian_garamov: ['great_hall', 'barracks_yard', 'command_hall', 'ramparts'],
  malcolm_greymark: ['gatehouse', 'barracks_yard', 'great_hall', 'south_gate', 'ramparts'],
  hugh_fenmere: ['granary_vaults', 'great_hall', 'exchange_yard'],
  alistair_penrose: ['great_hall', 'gatehouse', 'command_hall', 'courier_stables'],
  roland_ashcombe: ['gatehouse', 'great_hall', 'rose_garden', 'south_gate'],
  benedict_crownhall: ['granary_vaults', 'great_hall', 'exchange_yard'],
  corvin_steelwright: ['smithy_works', 'barracks_yard', 'ramparts'],
  garrick_morn: ['gatehouse', 'barracks_yard', 'great_hall', 'south_gate', 'ramparts'],
  oswin_fletcher: ['barracks_yard', 'gatehouse', 'ramparts'],
  edric_stoneward: ['smithy_works', 'barracks_yard', 'ramparts'],
  roderic_vale: ['barracks_yard', 'gatehouse', 'ramparts'],
  gareth_blackthorn: ['barracks_yard', 'smithy_works', 'ramparts'],
  halric_voss: ['great_hall', 'barracks_yard', 'courier_stables', 'command_hall'],
  brynn_calder: ['great_hall', 'barracks_yard', 'command_hall', 'ramparts'],
  torren_reed: ['gatehouse', 'barracks_yard', 'south_gate', 'courier_stables'],
  evelyne_marcell: ['great_hall', 'rose_garden', 'command_hall'],
  beatrice_fenwick: ['great_hall', 'rose_garden', 'command_hall'],
  nella_reed: ['great_hall', 'rose_garden', 'exchange_yard'],
  ysoria_vale: ['great_hall', 'rose_garden', 'command_hall']
});

export function computeL5LogisticsMetrics(sim, settlementId) {
  const sid = L5_SETTLEMENT_LAYOUTS[settlementId] ? settlementId : 'blackthorne_keep';
  const state = sim?.state || {};
  const eco = state.economy || {};
  const bb = state.logistics?.blackBanner || {};
  const isPlayerHere = isPartyAtLivingGrounds(state.logistics?.playerParty, sid);
  const terr = state ? selectTerritorialStatus(state, sid, sim?.graph) : null;
  const lrSeat = state.livingRealm?.settlementStates?.[sid] || null;
  const cond = sim ? selectSettlementCondition(sim, sid) : null;
  const visitingParties = (state.parties || []).filter(p =>
    p && !p.isPlayer && p.id !== 'player_party' && isPartyAtLivingGrounds(p, sid)
  );
  const tradeRoutesTouching = (eco.tradeRoutes || []).filter(r =>
    r && r.active !== false && (r.from === sid || r.to === sid || (Array.isArray(r.path) && r.path.includes(sid)))
  );
  const liveGarrison = Math.max(0, Math.round(terr?.garrisonStrength ?? lrSeat?.garrisonStrength ?? 120));

  if (sid === 'frostgate') {
    const tradeIntegrity = Math.max(0, Math.min(100, Math.round(lrSeat?.tradeIntegrity ?? 78)));
    const foodBalance = Number(lrSeat?.foodBalance ?? 0);
    const activeConvoys = visitingParties.filter(p => /merchant|caravan|convoy|supply|trade/i.test(`${p.kind || ''} ${p.role || ''} ${p.name || ''}`)).length;
    const wagonCount = Math.max(1, Math.min(8, Math.round(tradeIntegrity / 22) + Math.min(2, tradeRoutesTouching.length) + Math.min(2, activeConvoys)));
    const patrolCount = isPlayerHere
      ? Math.max(3, Math.min(12, Math.round((liveGarrison + (bb.mobilizedStrength || 200)) / 90)))
      : Math.max(2, Math.min(8, Math.round(liveGarrison / 75)));
    return {
      settlementId: sid,
      isPlayerHere,
      wagonCount,
      patrolCount,
      garrisonStrength: liveGarrison,
      tradeIntegrity,
      foodBalance,
      visitingPartiesCount: visitingParties.length,
      toolbarSummary: `Pass Garrison ${liveGarrison.toLocaleString()} · Goldmere Exchange ${tradeIntegrity}% · ${visitingParties.length} visiting band${visitingParties.length === 1 ? '' : 's'}`,
      logisticsLabel: `Pass Convoys ${wagonCount} · Rampart Patrols ${patrolCount} · Garrison ${liveGarrison.toLocaleString()} · Exchange ${tradeIntegrity}%`,
      conditionLabel: cond?.label || 'Frontier Watch'
    };
  }

  const grainT = Math.max(0, Math.round(eco.grainStoresT ?? 1900));
  const wagonCount = Math.max(1, Math.min(8, Math.round(grainT / 320) + Math.min(2, visitingParties.length)));
  const patrolCount = isPlayerHere
    ? Math.max(2, Math.min(12, Math.round((bb.mobilizedStrength || 200) / 60)))
    : Math.max(2, Math.min(6, Math.round(liveGarrison / 80)));
  return {
    settlementId: sid,
    isPlayerHere,
    wagonCount,
    patrolCount,
    garrisonStrength: liveGarrison,
    grainStoresT: grainT,
    visitingPartiesCount: visitingParties.length,
    toolbarSummary: `Grain ${grainT.toLocaleString()} t · Banner ${bb.mobilizedStrength || 200} active / ${(bb.totalSworn || 1000).toLocaleString()} sworn · Keep Garrison ${liveGarrison.toLocaleString()}`,
    logisticsLabel: `Grain Wagons ${wagonCount} · ${isPlayerHere ? 'Black Banner Patrols' : 'Keep Watch Patrols'} ${patrolCount} · Garrison ${liveGarrison.toLocaleString()}`,
    conditionLabel: cond?.label || 'Steady'
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

export function ensureDesirePathGrid(sim, settlementId) {
  if (!sim?.state) return new Float32Array(WEAR_W * WEAR_H);
  if (!sim.state.livingRealm) sim.state.livingRealm = {};
  if (!sim.state.livingRealm.desirePaths) sim.state.livingRealm.desirePaths = {};
  let stored = sim.state.livingRealm.desirePaths[settlementId];
  if (!Array.isArray(stored) || stored.length !== WEAR_W * WEAR_H) {
    stored = new Array(WEAR_W * WEAR_H).fill(0);
    // Seed gentle historical baseline wear along main Keep corridors on Day 1
    const layout = L5_SETTLEMENT_LAYOUTS[settlementId] || L5_SETTLEMENT_LAYOUTS.blackthorne_keep;
    const hub = layout.spawnPoint;
    for (const d of layout.districts) {
      stampLineWear(stored, hub.x, hub.y, d.x, d.y, 0.22);
    }
    sim.state.livingRealm.desirePaths[settlementId] = stored;
  }
  return stored;
}

function stampLineWear(grid, x0, y0, x1, y1, amount) {
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wx = x0 + (x1 - x0) * t;
    const wy = y0 + (y1 - y0) * t;
    stampWearPoint(grid, wx, wy, amount);
  }
}

function stampWearPoint(grid, worldX, worldY, amount = 0.04) {
  const gx = Math.floor((worldX / LOGICAL_W) * WEAR_W);
  const gy = Math.floor((worldY / LOGICAL_H) * WEAR_H);
  for (let dy = -1; dy <= 1; dy++) {
    const ny = gy + dy;
    if (ny < 0 || ny >= WEAR_H) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const nx = gx + dx;
      if (nx < 0 || nx >= WEAR_W) continue;
      const falloff = (dx === 0 && dy === 0) ? 1.0 : 0.45;
      const idx = ny * WEAR_W + nx;
      grid[idx] = Math.min(1, (grid[idx] || 0) + amount * falloff);
    }
  }
}

export function tickDesirePathDaily(state, settlementIds = L5_SUPPORTED_SETTLEMENTS, { initializeIfMissing = false } = {}) {
  if (!state) return;
  if (!initializeIfMissing && (!state.livingRealm?.desirePaths || Object.keys(state.livingRealm.desirePaths).length === 0)) {
    return;
  }
  if (!state.livingRealm) state.livingRealm = {};
  if (!state.livingRealm.desirePaths) state.livingRealm.desirePaths = {};
  const isWinter = Boolean(state.weather?.isWinter);
  const decay = isWinter ? 0.965 : 0.985;
  const grainT = Number(state.economy?.grainStoresT ?? 1900);
  const activeBanner = Number(state.logistics?.blackBanner?.mobilizedStrength ?? 200);

  for (const sid of settlementIds) {
    const layout = L5_SETTLEMENT_LAYOUTS[sid];
    if (!layout) continue;
    let grid = state.livingRealm.desirePaths[sid];
    if (!Array.isArray(grid) || grid.length !== WEAR_W * WEAR_H) {
      if (!initializeIfMissing) continue;
      grid = new Array(WEAR_W * WEAR_H).fill(0);
      const hub = layout.spawnPoint;
      for (const d of layout.districts) {
        if (sid === 'blackthorne_keep' && d.id === 'gatehouse') {
          stampLineWear(grid, hub.x, hub.y, 445, 560, 0.2);
          stampLineWear(grid, 445, 560, d.x, d.y, 0.2);
        } else {
          stampLineWear(grid, hub.x, hub.y, d.x, d.y, 0.22);
        }
      }
      state.livingRealm.desirePaths[sid] = grid;
    }
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] > 0.005) grid[i] = Math.max(0, grid[i] * decay);
    }
    const gate = layout.districts.find(d => d.tab === 'war_table') || layout.districts[0];
    const market = layout.districts.find(d => d.tab === 'market') || layout.districts[0];
    const garrison = layout.districts.find(d => d.tab === 'garrison') || layout.districts[0];
    const seatState = state.livingRealm?.settlementStates?.[sid];
    const tradeIntensity = sid === 'frostgate'
      ? Math.max(0.015, Math.min(0.08, ((seatState?.tradeIntegrity ?? 75) / 100) * 0.06))
      : Math.max(0.015, Math.min(0.08, (grainT / 2600) * 0.055));
    const patrolIntensity = Math.max(0.015, Math.min(0.08, ((seatState?.garrisonStrength ?? activeBanner) / 600) * 0.05));
    stampLineWear(grid, gate.x, gate.y, market.x, market.y, tradeIntensity);
    stampLineWear(grid, gate.x, gate.y, garrison.x, garrison.y, patrolIntensity);
  }
}

export class L5LivingSettlementController {
  constructor(canvas, sim, settlementId, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = sim;
    this.settlementId = L5_SETTLEMENT_LAYOUTS[settlementId] ? settlementId : 'blackthorne_keep';
    this.layout = L5_SETTLEMENT_LAYOUTS[this.settlementId];
    this.callbacks = callbacks;

    this.showDesirePaths = true;
    this.showAllActors = false;
    this.expandedDistrictId = null;
    this._wardExpanderRects = [];
    this.running = false;
    this.rafId = null;
    this.lastFrameTs = 0;
    this.lastFrameMs = 0;
    this.animTimeSec = 0;
    this._lastWearBuildMs = 0;
    this._cachedSnapMs = -1;
    this._cachedSnap = null;
    this.lastSyncedDay = Number(sim?.state?.meta?.totalDaysElapsed ?? 0);

    this.playerPos = { ...this.layout.spawnPoint };
    this.playerTarget = null;
    this.keysHeld = new Set();
    this.hoveredEntity = null;

    this.npcActors = new Map();
    this.portraitCache = new Map();
    this.plateImg = null;
    this.plateLoaded = false;

    this.wearGrid = ensureDesirePathGrid(sim, this.settlementId);
    this.wearDirty = true;
    this.wearCanvas = (typeof OffscreenCanvas !== 'undefined')
      ? new OffscreenCanvas(WEAR_W, WEAR_H)
      : (typeof document !== 'undefined'
        ? (() => {
            const c = document.createElement('canvas');
            c.width = WEAR_W;
            c.height = WEAR_H;
            return c;
          })()
        : null);
    this.wearCtx = this.wearCanvas?.getContext?.('2d') || null;
    this._wearImageData = this.wearCtx ? this.wearCtx.createImageData(WEAR_W, WEAR_H) : null;

    this._loadArchitecturalPlate();
    this.syncActorsFromSimulation();
    this._bindEvents();
  }

  _loadArchitecturalPlate() {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      this.plateImg = img;
      this.plateLoaded = true;
    };
    img.onerror = () => {
      this.plateLoaded = false;
    };
    img.src = this.layout.platePath;
  }

  _getPortraitImage(charObj) {
    const id = charObj.id;
    if (this.portraitCache.has(id)) return this.portraitCache.get(id);
    if (typeof Image === 'undefined') return null;
    const src = formatArtUrl(resolveCharacterIllustratedArt(charObj));
    const img = new Image();
    const entry = { img, loaded: false };
    img.onload = () => { entry.loaded = true; };
    img.src = src;
    this.portraitCache.set(id, entry);
    return entry;
  }

  _pickDistrictForCharacter(charObj, hourOfDay) {
    const prefs = CHARACTER_DISTRICT_PREFS[charObj.id];
    const validIds = new Set(this.layout.districts.map(d => d.id));
    let filtered = (prefs || []).filter(id => validIds.has(id));
    if (!filtered.length) {
      const descriptor = `${charObj.role || ''} ${charObj.title || ''} ${charObj.kind || ''} ${charObj.faction || ''}`.toLowerCase();
      let rolePrefs = [];
      if (/merchant|caravan|convoy|trader|factor|guild|steward|quartermaster|grain|market/.test(descriptor)) {
        rolePrefs = ['exchange_yard', 'granary_vaults', 'south_gate', 'gatehouse'];
      } else if (/courier|scout|envoy|herald|diplomat|messenger|rider/.test(descriptor)) {
        rolePrefs = ['courier_stables', 'south_gate', 'command_hall', 'gatehouse'];
      } else if (/warden|captain|commander|marshal|guard|soldier|army|patrol|knight|garrison|banner/.test(descriptor)) {
        rolePrefs = ['command_hall', 'ramparts', 'barracks_yard', 'south_gate', 'gatehouse'];
      } else if (/smith|forge|armour|engineer|mason|carpenter/.test(descriptor)) {
        rolePrefs = ['smithy_works', 'ramparts', 'exchange_yard'];
      } else if (/lady|lord|duke|duchess|noble|regent|counsel|chancellor/.test(descriptor)) {
        rolePrefs = ['command_hall', 'great_hall', 'rose_garden'];
      }
      filtered = rolePrefs.filter(id => validIds.has(id));
    }
    const pool = filtered.length ? filtered : this.layout.districts.map(d => d.id);
    const seed = hashString(charObj.id);
    const slot = Math.floor((hourOfDay + (seed % 6)) / 6) % pool.length;
    const targetId = pool[slot];
    return this.layout.districts.find(d => d.id === targetId) || this.layout.districts[0];
  }

  syncActorsFromSimulation() {
    const presence = selectSettlementPresence(this.sim, this.settlementId);
    const activePeople = [
      ...presence.innerCircle,
      ...presence.officersAndCourt,
      ...presence.visiting,
      ...presence.localAuthorities
    ];
    const existingIds = new Set(activePeople.map(p => p.id));
    // Project live arriving/stationed campaign parties (caravans, couriers, envoys, allied columns) into the L5 courtyard
    const stationedParties = (this.sim?.state?.parties || []).filter(party =>
      party && !party.isPlayer && party.id !== 'player_party' && isPartyAtLivingGrounds(party, this.settlementId)
    );
    for (const party of stationedParties) {
      const vid = `party_visitor:${party.id}`;
      if (existingIds.has(vid)) continue;
      if (party.leaderId && existingIds.has(party.leaderId)) continue;
      existingIds.add(vid);
      activePeople.push({
        id: vid,
        name: party.name || party.label || 'Visiting Column',
        title: `${party.kind || party.role || 'Band'} · ${Math.round(party.strength || party.troops || 0)} men`,
        role: party.kind || party.role || 'visitor',
        faction: party.polityId || party.faction || '',
        isPartyVisitor: true,
        partyId: party.id,
        art: party.portrait || null
      });
    }

    const presentIds = new Set(activePeople.map(p => p.id));
    for (const existingId of this.npcActors.keys()) {
      if (!presentIds.has(existingId)) {
        this.npcActors.delete(existingId);
      }
    }

    const hour = Number(this.sim?.state?.meta?.hourOfDay ?? 6);
    const byDistrict = new Map();
    for (const p of activePeople) {
      if (p.id === 'eldar_garamov') {
        this._getPortraitImage(p);
        continue;
      }
      const district = this._pickDistrictForCharacter(p, hour);
      const list = byDistrict.get(district.id) || [];
      list.push({ p, district });
      byDistrict.set(district.id, list);
    }

    const priorityOrder = [
      'aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov',
      'garran_holt', 'odran_voss', 'lucien_veyne', 'kael_draven', 'aldwin_crowe',
      'vane_garamov', 'seraphine_ashford', 'hadrik_stonehand', 'captain_torren',
      'harlan_wycliffe', 'ysabet_marlowe', 'mistress_elowen'
    ];
    const rankOf = (id) => {
      const idx = priorityOrder.indexOf(id);
      return idx >= 0 ? idx : 999;
    };

    for (const group of byDistrict.values()) {
      group.sort((a, b) => {
        const ra = rankOf(a.p.id);
        const rb = rankOf(b.p.id);
        return ra !== rb ? ra - rb : a.p.id.localeCompare(b.p.id);
      });
      const count = group.length;
      const d = group[0].district;
      const innerLeft = d.x - d.w * 0.5 + 34;
      const innerRight = d.x + d.w * 0.5 - 34;
      const innerTop = d.y - d.h * 0.5 + 52;
      const innerBottom = d.y + d.h * 0.5 - 26;
      const availW = Math.max(80, innerRight - innerLeft);
      const availH = Math.max(46, innerBottom - innerTop);
      const maxCols = Math.max(2, Math.min(4, Math.floor(availW / 66) + 1));
      const cols = Math.min(maxCols, Math.max(1, count));
      const rows = Math.max(1, Math.ceil(count / cols));
      const colSpacing = cols > 1 ? Math.min(82, availW / (cols - 1)) : 0;
      const rowSpacing = rows > 1 ? Math.max(40, Math.min(54, availH / (rows - 1))) : 0;

      group.forEach(({ p, district }, idx) => {
        const h = hashString(p.id);
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const rowCols = Math.min(cols, count - row * cols);
        const rowSpan = (rowCols - 1) * colSpacing;
        const offsetX = rowCols > 1 ? (-rowSpan * 0.5 + col * colSpacing) : 0;
        const targetX = Math.max(76, Math.min(LOGICAL_W - 76, district.x + offsetX));
        const targetY = Math.max(84, Math.min(LOGICAL_H - 64, innerTop + row * rowSpacing));
        const prev = this.npcActors.get(p.id);
        if (prev) {
          prev.character = p;
          prev.district = district;
          prev.wardRank = idx;
          prev.targetX = targetX;
          prev.targetY = targetY;
        } else {
          this.npcActors.set(p.id, {
            id: p.id,
            character: p,
            district,
            wardRank: idx,
            x: targetX,
            y: targetY,
            targetX,
            targetY,
            speed: 26 + (h % 12),
            pauseSec: 2.0 + (h % 4) * 0.7
          });
        }
        this._getPortraitImage(p);
      });
    }
    return activePeople.length;
  }

  _isActorVisible(actor) {
    if (this.showAllActors) return true;
    if (this.expandedDistrictId && actor.district?.id === this.expandedDistrictId) return true;
    const cap = actor.district?.id === 'great_hall' ? 3 : 2;
    return (actor.wardRank ?? 0) < cap;
  }

  toggleShowAllActors() {
    this.showAllActors = !this.showAllActors;
    if (this.showAllActors) this.expandedDistrictId = null;
    return this.showAllActors;
  }

  _canvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.5 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  _hitTest(x, y) {
    for (const badge of (this._wardExpanderRects || [])) {
      if (x >= badge.x && x <= badge.x + badge.w && y >= badge.y && y <= badge.y + badge.h) {
        return { kind: 'ward_expander', district: badge.district, hiddenCount: badge.hiddenCount };
      }
    }
    const actorsReversed = Array.from(this.npcActors.values()).reverse();
    for (const actor of actorsReversed) {
      if (!this._isActorVisible(actor)) continue;
      if (Math.hypot(actor.x - x, actor.y - y) <= 24) {
        return { kind: 'npc', actor };
      }
    }
    const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
    if (isPlayerHere && Math.hypot(this.playerPos.x - x, this.playerPos.y - y) <= 28) {
      return { kind: 'eldar' };
    }
    for (const d of this.layout.districts) {
      if (x >= d.x - d.w / 2 && x <= d.x + d.w / 2 && y >= d.y - d.h / 2 && y <= d.y + d.h / 2) {
        return { kind: 'district', district: d };
      }
    }
    return null;
  }

  _bindEvents() {
    this._onPointerMove = (e) => {
      const pt = this._canvasCoords(e);
      this.hoveredEntity = this._hitTest(pt.x, pt.y);
      this.canvas.style.cursor = this.hoveredEntity ? 'pointer' : 'crosshair';
      const hud = document.getElementById('l5HoverHud');
      if (hud) {
        if (!this.hoveredEntity) {
          hud.textContent = '';
          hud.classList.remove('show');
        } else if (this.hoveredEntity.kind === 'ward_expander') {
          const d = this.hoveredEntity.district;
          const isExp = this.expandedDistrictId === d.id;
          hud.textContent = isExp
            ? `Collapse ${d.label} to key figures`
            : `Expand ${d.label} (+${this.hoveredEntity.hiddenCount} additional court figures)`;
          hud.classList.add('show');
        } else if (this.hoveredEntity.kind === 'npc') {
          const c = this.hoveredEntity.actor.character;
          const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
          hud.textContent = c.isPartyVisitor
            ? `${c.name} (${c.title || 'Visiting Party'}) · ${this.hoveredEntity.actor.district.label}`
            : `${c.name} (${c.title || 'Household'}) · ${this.hoveredEntity.actor.district.label} — ${isPlayerHere ? 'Click to Parley' : 'Click to Send Dispatch'}`;
          hud.classList.add('show');
        } else if (this.hoveredEntity.kind === 'eldar') {
          hud.textContent = `Eldar Garamov · Grand Duke of House Garamov — Click to Convene War Council`;
          hud.classList.add('show');
        } else if (this.hoveredEntity.kind === 'district') {
          const d = this.hoveredEntity.district;
          const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
          hud.textContent = isPlayerHere
            ? `${d.label} — Click to walk here (Double-click to open district panel)`
            : `${d.label} — Click to open district panel (Regency Observation)`;
          hud.classList.add('show');
        }
      }
    };

    this._onClick = (e) => {
      const pt = this._canvasCoords(e);
      const hit = this._hitTest(pt.x, pt.y);
      const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
      if (hit?.kind === 'ward_expander') {
        this.expandedDistrictId = this.expandedDistrictId === hit.district.id ? null : hit.district.id;
        return;
      }
      if (hit?.kind === 'npc') {
        if (hit.actor.character?.isPartyVisitor) {
          this.callbacks.onSelectDistrictTab?.(hit.actor.district.tab || 'war_table', hit.actor.district.label);
          return;
        }
        this.callbacks.onOpenParley?.(hit.actor.id, hit.actor.district.label, { remoteCourier: !isPlayerHere });
        return;
      }
      if (hit?.kind === 'eldar') {
        this.callbacks.onOpenCouncil?.();
        return;
      }
      if (!isPlayerHere) {
        if (hit?.kind === 'district' && hit.district.tab) {
          this.callbacks.onSelectDistrictTab?.(hit.district.tab, hit.district.label);
        }
        return; // Eldar is physically away on campaign — single-click inspects district instead of ghost walking
      }
      this.playerTarget = { x: Math.max(60, Math.min(LOGICAL_W - 60, pt.x)), y: Math.max(70, Math.min(LOGICAL_H - 60, pt.y)) };
    };

    this._onDblClick = (e) => {
      const pt = this._canvasCoords(e);
      const hit = this._hitTest(pt.x, pt.y);
      if (hit?.kind === 'district' && hit.district.tab) {
        this.callbacks.onSelectDistrictTab?.(hit.district.tab, hit.district.label);
      }
    };

    this._onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
      if (!isPlayerHere) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keysHeld.add(k);
        this.playerTarget = null;
      }
    };
    this._onKeyUp = (e) => {
      this.keysHeld.delete(e.key.toLowerCase());
    };
    this._onBlur = () => {
      this.keysHeld.clear();
    };

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('click', this._onClick);
    this.canvas.addEventListener('dblclick', this._onDblClick);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  centerOnEldar() {
    this.playerPos = { ...this.layout.spawnPoint };
    this.playerTarget = null;
  }

  toggleDesirePaths() {
    this.showDesirePaths = !this.showDesirePaths;
    return this.showDesirePaths;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrameTs = performance.now();
    this._lastDrawTs = 0;
    const tick = (ts) => {
      if (!this.running) return;
      if (this._lastDrawTs && (ts - this._lastDrawTs) < 32) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this._lastDrawTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;
      const t0 = performance.now();
      this.step(dt);
      this.render();
      this.lastFrameMs = performance.now() - t0;
      const perfEl = document.getElementById('l5PerfBadge');
      if (perfEl && Math.floor(ts / 500) !== Math.floor((ts - dt * 1000) / 500)) {
        const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
        const totalPresent = this.npcActors.size + (isPlayerHere ? 1 : 0);
        perfEl.textContent = `Pure-2D Living Grounds · ${totalPresent} Figures`;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.canvas?.removeEventListener('pointermove', this._onPointerMove);
    this.canvas?.removeEventListener('click', this._onClick);
    this.canvas?.removeEventListener('dblclick', this._onDblClick);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  step(dt) {
    this.animTimeSec += dt;
    const currentDay = Number(this.sim?.state?.meta?.totalDaysElapsed ?? 0);
    if (currentDay !== this.lastSyncedDay) {
      this.lastSyncedDay = currentDay;
      this.wearGrid = ensureDesirePathGrid(this.sim, this.settlementId);
      this.wearDirty = true;
      this.syncActorsFromSimulation();
    }
    // 1. Update Eldar movement (WASD or click-to-walk) strictly when physically stationed at this settlement
    const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
    const speed = 135;
    if (isPlayerHere) {
      let vx = 0;
      let vy = 0;
      if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) vy -= 1;
      if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) vy += 1;
      if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) vx -= 1;
      if (this.keysHeld.has('d') || this.keysHeld.has('arrowright')) vx += 1;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        this.playerPos.x = Math.max(55, Math.min(LOGICAL_W - 55, this.playerPos.x + (vx / len) * speed * dt));
        this.playerPos.y = Math.max(65, Math.min(LOGICAL_H - 55, this.playerPos.y + (vy / len) * speed * dt));
        stampWearPoint(this.wearGrid, this.playerPos.x, this.playerPos.y, 0.018);
        this.wearDirty = true;
      } else if (this.playerTarget) {
        const dx = this.playerTarget.x - this.playerPos.x;
        const dy = this.playerTarget.y - this.playerPos.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 4) {
          this.playerTarget = null;
        } else {
          this.playerPos.x += (dx / dist) * speed * dt;
          this.playerPos.y += (dy / dist) * speed * dt;
          stampWearPoint(this.wearGrid, this.playerPos.x, this.playerPos.y, 0.016);
          this.wearDirty = true;
        }
      }
    } else {
      this.playerTarget = null;
      this.keysHeld.clear();
    }

    // 2. Step live NPCs gently along deterministic scheduled courtyard patrol/errand arcs
    const simHours = Number(this.sim?.state?.meta?.totalHoursElapsed || 0);
    for (const actor of this.npcActors.values()) {
      if (actor.pauseSec > 0) {
        actor.pauseSec -= dt;
        continue;
      }
      const dx = actor.targetX - actor.x;
      const dy = actor.targetY - actor.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        actor.stepSeq = (actor.stepSeq || 0) + 1;
        actor.pauseSec = 2.5 + ((hashString(actor.id) % 5) * 0.6);
        // Deterministic local stroll inside their scheduled district (no wall-clock performance.now drift)
        const angle = (((hashString(actor.id) + simHours * 31 + actor.stepSeq * 53) % 360) * Math.PI) / 180;
        const d = actor.district;
        const minY = d.y - d.h * 0.5 + 48;
        const maxY = d.y + d.h * 0.5 - 24;
        const midY = (minY + maxY) * 0.5;
        actor.targetX = Math.max(d.x - d.w * 0.34, Math.min(d.x + d.w * 0.34, d.x + Math.cos(angle) * (d.w * 0.24)));
        actor.targetY = Math.max(minY, Math.min(maxY, midY + Math.sin(angle) * Math.max(12, (maxY - minY) * 0.38)));
      } else {
        actor.x += (dx / dist) * actor.speed * dt;
        actor.y += (dy / dist) * actor.speed * dt;
        stampWearPoint(this.wearGrid, actor.x, actor.y, 0.004);
        this.wearDirty = true;
      }
    }
  }

  _rebuildWearCanvas(force = false) {
    if (!this.wearDirty || !this.wearCtx) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && this._lastWearBuildMs && (nowMs - this._lastWearBuildMs) < 350) return;
    this._lastWearBuildMs = nowMs;
    this.wearDirty = false;
    const isWinter = Boolean(this.sim?.state?.weather?.isWinter);
    const img = this._wearImageData || (this._wearImageData = this.wearCtx.createImageData(WEAR_W, WEAR_H));
    const data = img.data;
    for (let i = 0; i < this.wearGrid.length; i++) {
      const v = this.wearGrid[i] || 0;
      const off = i * 4;
      if (v <= 0.02) {
        data[off + 3] = 0;
        continue;
      }
      // Trodden packed footpaths in snow vs warm worn earth/cobble in autumn
      data[off] = isWinter ? 150 : 168;
      data[off + 1] = isWinter ? 142 : 138;
      data[off + 2] = isWinter ? 130 : 96;
      data[off + 3] = Math.min(185, Math.round(v * 175));
    }
    this.wearCtx.putImageData(img, 0, 0);
  }

  _getRenderSnapshot() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const hoursKey = Number(this.sim?.state?.meta?.totalHoursElapsed ?? 0);
    if (this._cachedSnap && this._cachedSnap.hoursKey === hoursKey && (nowMs - this._cachedSnapMs) < 400) {
      return this._cachedSnap;
    }
    this._cachedSnapMs = nowMs;
    this._cachedSnap = {
      hoursKey,
      cond: selectSettlementCondition(this.sim, this.settlementId),
      terr: this.sim?.state ? selectTerritorialStatus(this.sim.state, this.settlementId, this.sim.graph) : null,
      metrics: computeL5LogisticsMetrics(this.sim, this.settlementId),
      isPlayerHere: isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId)
    };
    return this._cachedSnap;
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const isWinter = Boolean(this.sim?.state?.weather?.isWinter);
    const snap = this._getRenderSnapshot();
    const cond = snap.cond;

    // 1. Base Architectural Ground Plate (Blender 5.3 Cycles AgX 2D plate or crisp Pure-2D stonework)
    if (this.plateLoaded && this.plateImg) {
      ctx.drawImage(this.plateImg, 0, 0, LOGICAL_W, LOGICAL_H);
      ctx.fillStyle = isWinter ? 'rgba(205, 220, 238, 0.14)' : 'rgba(18, 13, 9, 0.22)';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    } else {
      ctx.fillStyle = isWinter ? '#2c333b' : this.layout.groundBase;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      // Outer stone curtain wall perimeter
      ctx.strokeStyle = '#6b5c48';
      ctx.lineWidth = 18;
      ctx.strokeRect(24, 24, LOGICAL_W - 48, LOGICAL_H - 48);
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.26)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, LOGICAL_W - 72, LOGICAL_H - 72);
      // Central bailey stone compass paving
      ctx.save();
      ctx.fillStyle = isWinter ? 'rgba(210, 224, 236, 0.08)' : 'rgba(182, 152, 108, 0.07)';
      ctx.beginPath();
      ctx.arc(640, 415, 115, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Emergent Organic Foot-Traffic Desire Paths (OffscreenCanvas)
    if (this.showDesirePaths && this.wearCanvas) {
      this._rebuildWearCanvas();
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.wearCanvas, 0, 0, LOGICAL_W, LOGICAL_H);
      ctx.restore();
    }

    // 2B. Perimeter-routed Courtyard Bailey Lanes (avoids cutting across restricted Family Vault)
    ctx.save();
    const hub = this.layout.spawnPoint;
    const strokeBaileyPath = (pts) => {
      if (pts.length < 2) return;
      ctx.strokeStyle = isWinter ? 'rgba(205, 218, 232, 0.22)' : 'rgba(218, 190, 132, 0.22)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    // Central courtyard ring
    ctx.strokeStyle = isWinter ? 'rgba(205, 218, 232, 0.20)' : 'rgba(218, 190, 132, 0.20)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 62, 0, Math.PI * 2);
    ctx.stroke();
    for (const d of this.layout.districts) {
      if (this.settlementId === 'blackthorne_keep' && d.id === 'gatehouse') {
        // Route gatehouse approach cleanly around the west and east flanks of the Family Vault
        strokeBaileyPath([[hub.x - 44, hub.y + 42], [445, 560], [d.x - 56, d.y - d.h * 0.5]]);
        strokeBaileyPath([[hub.x + 44, hub.y + 42], [835, 560], [d.x + 56, d.y - d.h * 0.5]]);
        continue;
      }
      if (this.settlementId === 'blackthorne_keep' && d.id === 'family_vault') {
        strokeBaileyPath([[hub.x, hub.y + 62], [d.x, d.y - d.h * 0.5]]);
        continue;
      }
      const dx = d.x - hub.x;
      const dy = d.y - hub.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sx = hub.x + (dx / dist) * 62;
      const sy = hub.y + (dy / dist) * 62;
      const ex = d.x - (dx / dist) * Math.min(d.w, d.h) * 0.38;
      const ey = d.y - (dy / dist) * Math.min(d.w, d.h) * 0.38;
      strokeBaileyPath([[sx, sy], [ex, ey]]);
    }
    ctx.restore();

    // 3. Architectural Districts, Crisp Framed Headers & Interactive +N Ward Expanders
    this._wardExpanderRects = [];
    const districtTotals = new Map();
    const districtVisible = new Map();
    for (const actor of this.npcActors.values()) {
      const did = actor.district?.id;
      if (!did) continue;
      districtTotals.set(did, (districtTotals.get(did) || 0) + 1);
      if (this._isActorVisible(actor)) {
        districtVisible.set(did, (districtVisible.get(did) || 0) + 1);
      }
    }

    for (const d of this.layout.districts) {
      const isHover = this.hoveredEntity?.kind === 'district' && this.hoveredEntity.district.id === d.id;
      const isExpanded = this.expandedDistrictId === d.id;
      const left = d.x - d.w / 2;
      const top = d.y - d.h / 2;
      ctx.save();
      ctx.fillStyle = d.color;
      ctx.globalAlpha = this.plateLoaded ? (isHover || isExpanded ? 0.50 : 0.30) : (isHover || isExpanded ? 0.92 : 0.80);
      ctx.fillRect(left, top, d.w, d.h);
      ctx.globalAlpha = 1;
      // Double-bevel architectural stone wall framing
      ctx.strokeStyle = 'rgba(10, 8, 6, 0.72)';
      ctx.lineWidth = 4;
      ctx.strokeRect(left, top, d.w, d.h);
      ctx.strokeStyle = isHover || isExpanded ? '#f8dc8c' : 'rgba(212, 179, 110, 0.68)';
      ctx.lineWidth = isHover || isExpanded ? 2.4 : 1.5;
      ctx.strokeRect(left + 1.5, top + 1.5, d.w - 3, d.h - 3);

      // High-contrast Ward Header Bar
      const totalInWard = districtTotals.get(d.id) || 0;
      const visibleInWard = districtVisible.get(d.id) || 0;
      const hiddenCount = Math.max(0, totalInWard - visibleInWard);
      const hasExpander = !this.showAllActors && (hiddenCount > 0 || isExpanded);
      const expW = hasExpander ? 62 : 0;
      const hdrW = Math.max(110, d.w - 14 - (hasExpander ? expW + 6 : 0));

      ctx.fillStyle = 'rgba(13, 10, 8, 0.92)';
      ctx.fillRect(left + 7, top + 7, hdrW, 24);
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(left + 7, top + 7, hdrW, 24);

      ctx.fillStyle = isHover || isExpanded ? '#fff3cc' : '#ecd295';
      ctx.font = '700 11.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.label, left + 13, top + 19, hdrW - 12);

      if (hasExpander) {
        const bx = left + d.w - 7 - expW;
        const by = top + 7;
        const isBadgeHover = this.hoveredEntity?.kind === 'ward_expander' && this.hoveredEntity.district.id === d.id;
        ctx.fillStyle = isExpanded ? 'rgba(92, 66, 28, 0.96)' : (isBadgeHover ? 'rgba(116, 84, 34, 0.96)' : 'rgba(26, 20, 14, 0.94)');
        ctx.fillRect(bx, by, expW, 24);
        ctx.strokeStyle = isBadgeHover || isExpanded ? '#fce29a' : '#c6a25c';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, expW, 24);
        ctx.fillStyle = '#fce7af';
        ctx.font = '700 10.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isExpanded ? '− Fold' : `+${hiddenCount} more`, bx + expW * 0.5, by + 12.5);
        this._wardExpanderRects.push({ x: bx, y: by, w: expW, h: 24, district: d, hiddenCount });
      }
      ctx.restore();
    }

    // 4. Live Economy, Military Logistics & Territorial Siege/Occupation State (Per-Settlement + Animated)
    const isPlayerHere = snap.isPlayerHere;
    const terr = snap.terr;
    const metrics = snap.metrics;
    const grainDist = this.layout.districts.find(d => d.tab === 'market') || this.layout.districts[0];
    const gateDist = this.layout.districts.find(d => d.tab === 'war_table') || this.layout.districts[0];
    const milDist = this.layout.districts.find(d => d.tab === 'garrison') || this.layout.districts[0];
    const simPhase = (this.animTimeSec * 0.045) + ((Number(this.sim?.state?.meta?.totalHoursElapsed || 0) % 24) / 24);

    // Animated supply convoys looping smoothly between Gatehouse/South Pass and Granary/Exchange Yard
    const wagonWaypoints = this.settlementId === 'frostgate'
      ? [[gateDist.x - 45, gateDist.y - 34], [435, 595], [grainDist.x + 25, grainDist.y + 42], [grainDist.x - 40, grainDist.y + 18], [410, 560]]
      : [[gateDist.x - 56, gateDist.y - 42], [435, 585], [grainDist.x + 95, grainDist.y + 10], [grainDist.x + 95, grainDist.y - 38], [450, 505]];
    const sampleClosedLoop = (pts, u) => {
      const n = pts.length;
      const f = ((u % 1) + 1) % 1 * n;
      const i0 = Math.floor(f) % n;
      const i1 = (i0 + 1) % n;
      const t = f - Math.floor(f);
      const x = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * t;
      const y = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * t;
      const ang = Math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0]);
      return { x, y, ang };
    };
    for (let i = 0; i < metrics.wagonCount; i++) {
      const pos = sampleClosedLoop(wagonWaypoints, simPhase + (i / Math.max(1, metrics.wagonCount)));
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.ang);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-13, -5, 28, 13);
      ctx.fillStyle = '#7e5a32';
      ctx.fillRect(-14, -7, 28, 14);
      ctx.fillStyle = this.settlementId === 'frostgate' ? '#dfd3b2' : '#d9bc7a';
      ctx.fillRect(-10, -4.5, 20, 9);
      ctx.strokeStyle = '#251a10';
      ctx.lineWidth = 1;
      ctx.strokeRect(-14, -7, 28, 14);
      ctx.restore();
    }

    // Animated garrison sentry patrols walking ramparts / drill square & gatehouse watch circuit
    const patrolWaypoints = this.settlementId === 'frostgate'
      ? [[milDist.x - 65, milDist.y - 40], [milDist.x + 65, milDist.y - 40], [milDist.x + 65, milDist.y + 65], [845, 565], [gateDist.x + 65, gateDist.y - 34], [815, 495]]
      : [[milDist.x - 75, milDist.y - 32], [milDist.x + 70, milDist.y - 32], [milDist.x + 70, milDist.y + 62], [855, 535], [gateDist.x + 65, gateDist.y - 36], [820, 465]];
    for (let i = 0; i < metrics.patrolCount; i++) {
      const pPos = sampleClosedLoop(patrolWaypoints, simPhase * 0.8 + (i / Math.max(1, metrics.patrolCount)));
      ctx.save();
      ctx.beginPath();
      ctx.arc(pPos.x, pPos.y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = terr?.isOccupied ? '#782226' : (isPlayerHere ? '#18181c' : '#2f353c');
      ctx.fill();
      ctx.strokeStyle = terr?.isOccupied ? '#f4b098' : '#d4b36e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Live siege smoke / occupation heraldry banner inside L5 grounds (dynamically measured to prevent overflow)
    if (terr?.underSiege || terr?.isOccupied) {
      ctx.save();
      if (terr.underSiege) {
        ctx.fillStyle = 'rgba(42, 34, 30, 0.34)';
        for (let k = 0; k < 5; k++) {
          const sx = 140 + k * 230;
          const sy = 95 + (k % 2) * 38;
          ctx.beginPath();
          ctx.arc(sx, sy, 36 + (k % 3) * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.font = '700 11px Georgia, serif';
      const warBannerText = terr.underSiege
        ? `⚔ UNDER ACTIVE SIEGE · DAY ${terr.activeSiege?.daysElapsed ?? 0} · WALLS ${terr.activeSiege?.wallIntegrityPct ?? 90}%`
        : `⚑ OCCUPIED BY ${String(terr.occupierName || 'HOSTILE FORCE').toUpperCase()} (LEGAL OWNER: ${String(terr.legalOwnerName || '').toUpperCase()})`;
      const bannerW = Math.min(LOGICAL_W - 28, Math.max(280, Math.ceil(ctx.measureText(warBannerText).width) + 28));
      ctx.fillStyle = 'rgba(128, 26, 28, 0.92)';
      ctx.fillRect(14, 46, bannerW, 24);
      ctx.strokeStyle = '#f4b098';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(14, 46, bannerW, 24);
      ctx.fillStyle = '#fff1e8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(warBannerText, 24, 58, bannerW - 20);
      ctx.restore();
    }

    // 5. Real Scheduled Named NPCs (Spaced per-ward key figures + expandable +N clusters)
    for (const actor of this.npcActors.values()) {
      if (!this._isActorVisible(actor)) continue;
      const isHover = this.hoveredEntity?.kind === 'npc' && this.hoveredEntity.actor.id === actor.id;
      this._drawCharacterToken(ctx, actor.x, actor.y, actor.character, isHover, false);
    }

    // 6. Eldar Garamov Player Token (only when physically present at this settlement)
    if (isPlayerHere) {
      const isHover = this.hoveredEntity?.kind === 'eldar';
      if (this.playerTarget) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 211, 132, 0.7)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.playerPos.x, this.playerPos.y);
        ctx.lineTo(this.playerTarget.x, this.playerTarget.y);
        ctx.stroke();
        ctx.restore();
      }
      this._drawCharacterToken(ctx, this.playerPos.x, this.playerPos.y, {
        id: 'eldar_garamov',
        name: 'Eldar Garamov',
        art: './assets/art/characters/eldar-garamov.jpg'
      }, isHover, true);
    }

    // 7. Settlement Atmospheric Condition & Physical Presence Badge (dynamically measured)
    ctx.save();
    ctx.font = '600 11px Georgia, serif';
    const presenceText = isPlayerHere
      ? `${this.layout.name} · ${cond?.label || metrics.conditionLabel} · ${isWinter ? 'Winter Frost' : 'Late Autumn'}`
      : `${this.layout.name} · Regency Observation (Eldar away at ${String(this.sim?.state?.logistics?.playerParty?.locationId || 'field').replace(/_/g, ' ')})`;
    const badgeW = Math.min(LOGICAL_W - 28, Math.max(310, Math.ceil(ctx.measureText(presenceText).width) + 28));
    ctx.fillStyle = 'rgba(13, 10, 8, 0.88)';
    ctx.fillRect(14, 14, badgeW, 26);
    ctx.strokeStyle = isPlayerHere ? 'rgba(212, 179, 110, 0.45)' : 'rgba(214, 148, 72, 0.72)';
    ctx.strokeRect(14, 14, badgeW, 26);
    ctx.fillStyle = isPlayerHere ? '#f2e4c7' : '#f8d58a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(presenceText, 22, 27, badgeW - 18);
    ctx.restore();
  }

  _drawCharacterToken(ctx, x, y, charObj, isHover, isEldar) {
    const r = isEldar ? 21 : 17;
    ctx.save();
    // Soft ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x, y + r - 1, r * 0.9, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Circular clipped portrait token
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const cached = this._getPortraitImage(charObj);
    if (cached?.loaded) {
      ctx.drawImage(cached.img, x - r, y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = isEldar ? '#3b2b16' : '#26211c';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.strokeStyle = isEldar ? '#f8d884' : (isHover ? '#fff2cc' : '#c6a25c');
    ctx.lineWidth = isEldar ? 3 : (isHover ? 2.5 : 1.75);
    ctx.stroke();

    // Name pill
    const shortName = String(charObj.name || '').split(' ').slice(0, 2).join(' ');
    ctx.font = isEldar ? '700 10.5px Georgia, serif' : '600 10px Georgia, serif';
    const tw = ctx.measureText(shortName).width + 10;
    ctx.fillStyle = isEldar ? 'rgba(28, 19, 10, 0.92)' : 'rgba(14, 12, 10, 0.82)';
    ctx.fillRect(x - tw / 2, y + r + 3, tw, 15);
    ctx.fillStyle = isEldar ? '#f8db92' : '#efe3cc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortName, x, y + r + 10.5);
    ctx.restore();
  }
}
