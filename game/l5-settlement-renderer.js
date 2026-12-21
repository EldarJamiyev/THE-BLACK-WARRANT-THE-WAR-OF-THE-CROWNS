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
      { id: 'great_hall', label: "Great Hall & Sovereign Steps", tab: 'lords_hall', x: 640, y: 175, w: 340, h: 135, color: '#4d4133' },
      { id: 'rose_garden', label: "Aliya's Rose Conservatory", tab: 'lords_hall', x: 215, y: 290, w: 230, h: 170, color: '#2b3e2d' },
      { id: 'barracks_yard', label: 'Black Banner Drill Square', tab: 'garrison', x: 1030, y: 315, w: 260, h: 200, color: '#3b322b' },
      { id: 'granary_vaults', label: 'Winter Granary & Vaults', tab: 'market', x: 245, y: 585, w: 250, h: 155, color: '#463b2a' },
      { id: 'smithy_works', label: 'Armoury & Fief Forge', tab: 'smithy', x: 1020, y: 605, w: 235, h: 145, color: '#412f28' },
      { id: 'gatehouse', label: 'Blackthorne Gatehouse & Watch', tab: 'war_table', x: 640, y: 710, w: 310, h: 105, color: '#3d3730' },
      { id: 'family_vault', label: 'Garamov Family Vault · Restricted', tab: 'history', x: 640, y: 570, w: 245, h: 125, color: '#3a332d' },
      { id: 'private_chambers', label: 'Eldar & Aliya’s Private Chambers', tab: 'lords_hall', x: 760, y: 320, w: 250, h: 125, color: '#3d302d' }
    ]),
    spawnPoint: { x: 640, y: 390 }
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
  eldar_garamov: ['great_hall', 'barracks_yard', 'gatehouse', 'rose_garden', 'family_vault', 'private_chambers'],
  aliya_jamiyeva: ['rose_garden', 'great_hall', 'granary_vaults', 'private_chambers'],
  cedric_ravenshield: ['barracks_yard', 'gatehouse', 'great_hall'],
  serella_garamov: ['great_hall', 'rose_garden', 'granary_vaults', 'family_vault'],
  cassian_garamov: ['gatehouse', 'great_hall', 'exchange_yard'],
  vane_garamov: ['great_hall', 'rose_garden', 'barracks_yard'],
  garran_holt: ['granary_vaults', 'great_hall', 'smithy_works'],
  odran_voss: ['gatehouse', 'courier_stables', 'great_hall'],
  lucien_veyne: ['great_hall', 'granary_vaults', 'gatehouse'],
  kael_draven: ['barracks_yard', 'ramparts', 'gatehouse'],
  aldwin_crowe: ['barracks_yard', 'gatehouse', 'south_gate'],
  captain_torren: ['barracks_yard', 'smithy_works', 'ramparts'],
  seraphine_ashford: ['barracks_yard', 'great_hall', 'rose_garden'],
  hadrik_stonehand: ['smithy_works', 'granary_vaults', 'gatehouse'],
  harlan_wycliffe: ['granary_vaults', 'exchange_yard', 'great_hall'],
  ysabet_marlowe: ['great_hall', 'rose_garden', 'granary_vaults'],
  mistress_elowen: ['rose_garden', 'granary_vaults', 'great_hall'],
  eveline_rosenthal: ['great_hall', 'rose_garden'],
  darian_garamov: ['great_hall', 'barracks_yard'],
  malcolm_greymark: ['gatehouse', 'barracks_yard', 'great_hall'],
  hugh_fenmere: ['granary_vaults', 'great_hall'],
  alistair_penrose: ['great_hall', 'gatehouse'],
  roland_ashcombe: ['gatehouse', 'great_hall', 'rose_garden'],
  benedict_crownhall: ['granary_vaults', 'great_hall'],
  corvin_steelwright: ['smithy_works', 'barracks_yard'],
  garrick_morn: ['gatehouse', 'barracks_yard', 'great_hall'],
  oswin_fletcher: ['barracks_yard', 'gatehouse'],
  edric_stoneward: ['smithy_works', 'barracks_yard'],
  roderic_vale: ['barracks_yard', 'gatehouse'],
  gareth_blackthorn: ['barracks_yard', 'smithy_works'],
  halric_voss: ['great_hall', 'barracks_yard'],
  brynn_calder: ['great_hall', 'barracks_yard'],
  torren_reed: ['gatehouse', 'barracks_yard'],
  evelyne_marcell: ['great_hall', 'rose_garden'],
  beatrice_fenwick: ['great_hall', 'rose_garden'],
  nella_reed: ['great_hall', 'rose_garden'],
  ysoria_vale: ['great_hall', 'rose_garden']
});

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
      : (() => {
          const c = document.createElement('canvas');
          c.width = WEAR_W;
          c.height = WEAR_H;
          return c;
        })();
    this.wearCtx = this.wearCanvas.getContext('2d');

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
    const filtered = (prefs || []).filter(id => validIds.has(id));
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
    for (const actor of this.npcActors.values()) {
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
          hud.textContent = `${c.name} (${c.title || 'Household'}) · ${this.hoveredEntity.actor.district.label} — Click to Parley`;
          hud.classList.add('show');
        } else if (this.hoveredEntity.kind === 'eldar') {
          hud.textContent = `Eldar Garamov · Grand Duke of House Garamov — Click to Convene War Council`;
          hud.classList.add('show');
        } else if (this.hoveredEntity.kind === 'district') {
          const d = this.hoveredEntity.district;
          hud.textContent = `${d.label} — Click to walk here (Double-click to open district panel)`;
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
        this.callbacks.onOpenParley?.(hit.actor.id, hit.actor.district.label, { remoteCourier: !isPlayerHere });
        return;
      }
      if (hit?.kind === 'eldar') {
        this.callbacks.onOpenCouncil?.();
        return;
      }
      if (!isPlayerHere) return; // Eldar is physically away on campaign — prevent ghost walking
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

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('click', this._onClick);
    this.canvas.addEventListener('dblclick', this._onDblClick);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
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
    const tick = (ts) => {
      if (!this.running) return;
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
  }

  step(dt) {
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

  _rebuildWearCanvas() {
    if (!this.wearDirty || !this.wearCtx) return;
    this.wearDirty = false;
    const isWinter = Boolean(this.sim?.state?.weather?.isWinter);
    const img = this.wearCtx.createImageData(WEAR_W, WEAR_H);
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

  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const isWinter = Boolean(this.sim?.state?.weather?.isWinter);
    const eco = this.sim?.state?.economy || {};
    const bb = this.sim?.state?.logistics?.blackBanner || {};
    const cond = selectSettlementCondition(this.sim, this.settlementId);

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
    if (this.showDesirePaths) {
      this._rebuildWearCanvas();
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.wearCanvas, 0, 0, LOGICAL_W, LOGICAL_H);
      ctx.restore();
    }

    // 2B. Paved Courtyard Bailey Lanes connecting Sovereign Square to every architectural ward
    ctx.save();
    const hub = this.layout.spawnPoint;
    for (const d of this.layout.districts) {
      ctx.strokeStyle = isWinter ? 'rgba(205, 218, 232, 0.22)' : 'rgba(218, 190, 132, 0.22)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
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

    // 4. Live Economy, Military Logistics & Territorial Siege/Occupation State
    const isPlayerHere = isPartyAtLivingGrounds(this.sim?.state?.logistics?.playerParty, this.settlementId);
    const terr = this.sim?.state ? selectTerritorialStatus(this.sim.state, this.settlementId, this.sim.graph) : null;
    const grainWagons = Math.max(1, Math.min(8, Math.round((eco.grainStoresT || 1900) / 320)));
    const grainDist = this.layout.districts.find(d => d.tab === 'market') || this.layout.districts[0];
    for (let i = 0; i < grainWagons; i++) {
      const wx = grainDist.x - 85 + (i % 4) * 52;
      const wy = grainDist.y + 18 + Math.floor(i / 4) * 34;
      ctx.fillStyle = '#7e5a32';
      ctx.fillRect(wx - 14, wy - 7, 28, 14);
      ctx.fillStyle = '#d9bc7a';
      ctx.fillRect(wx - 10, wy - 4, 20, 8);
      ctx.strokeStyle = '#251a10';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx - 14, wy - 7, 28, 14);
    }

    // Honest courtyard troop presence: full Black Banner drill ranks ONLY when Eldar & field cadre are present;
    // otherwise permanent local Keep Watch garrison only!
    const activePatrolCount = isPlayerHere
      ? Math.max(2, Math.min(12, Math.round((bb.mobilizedStrength || 200) / 60)))
      : Math.max(2, Math.min(4, Math.round((terr?.garrisonStrength || 120) / 80)));
    const milDist = this.layout.districts.find(d => d.tab === 'garrison') || this.layout.districts[0];
    for (let i = 0; i < activePatrolCount; i++) {
      const gx = milDist.x - 75 + (i % 4) * 46;
      const gy = milDist.y + 12 + Math.floor(i / 4) * 32;
      ctx.beginPath();
      ctx.arc(gx, gy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = terr?.isOccupied ? '#782226' : (isPlayerHere ? '#18181c' : '#2f353c');
      ctx.fill();
      ctx.strokeStyle = terr?.isOccupied ? '#f4b098' : '#d4b36e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Live siege smoke / occupation heraldry banner inside L5 grounds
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
      ctx.fillStyle = 'rgba(128, 26, 28, 0.90)';
      ctx.fillRect(14, 46, 390, 24);
      ctx.strokeStyle = '#f4b098';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(14, 46, 390, 24);
      ctx.fillStyle = '#fff1e8';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const warBannerText = terr.underSiege
        ? `⚔ UNDER ACTIVE SIEGE · DAY ${terr.activeSiege?.daysElapsed ?? 0} · WALLS ${terr.activeSiege?.wallIntegrityPct ?? 90}%`
        : `⚑ OCCUPIED BY ${String(terr.occupierName || 'HOSTILE FORCE').toUpperCase()} (LEGAL OWNER: ${String(terr.legalOwnerName || '').toUpperCase()})`;
      ctx.fillText(warBannerText, 24, 58);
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

    // 7. Settlement Atmospheric Condition & Physical Presence Badge
    ctx.save();
    const badgeW = isPlayerHere ? 360 : 500;
    ctx.fillStyle = 'rgba(13, 10, 8, 0.86)';
    ctx.fillRect(14, 14, badgeW, 26);
    ctx.strokeStyle = isPlayerHere ? 'rgba(212, 179, 110, 0.45)' : 'rgba(214, 148, 72, 0.72)';
    ctx.strokeRect(14, 14, badgeW, 26);
    ctx.fillStyle = isPlayerHere ? '#f2e4c7' : '#f8d58a';
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const presenceText = isPlayerHere
      ? `${this.layout.name} · ${cond?.label || 'Prosperous Hub'} · ${isWinter ? 'Winter Frost' : 'Late Autumn'}`
      : `${this.layout.name} · Regency Observation (Eldar away at ${String(this.sim?.state?.logistics?.playerParty?.locationId || 'field').replace(/_/g, ' ')})`;
    ctx.fillText(presenceText, 22, 27);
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
