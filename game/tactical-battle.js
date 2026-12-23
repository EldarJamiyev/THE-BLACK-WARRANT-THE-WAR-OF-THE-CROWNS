/**
 * Module 4.3 & Stage 5: Next-Generation Pure-2D Painted Tactical War-Table (1600 × 1000 px)
 * Strictly 2D Canvas (zero 3D, zero WebGL). 1 pixel = 1 meter; 40 × 25 physics grid kept INVISIBLE.
 *
 * Next-Gen v2.0 War-Table Overhaul (Replacing the v1 MS Paint Grid):
 *   - Pre-baked 1600×1000 Painted Organic Biome Canvas per scenario:
 *       * Blackfen Causeway: Meandering dark-teal river with foam ripples, organic contoured marsh
 *         mud shoals with reed clusters, flagstone bridge with Twin Basalt Watchtowers.
 *       * Frostgate Pass: Layered alpine hypsometric cliff terraces, snow-dusted scree boulders,
 *         and stone watch beacons.
 *       * Valedorn Field: Rolling meadow contours, copse tree canopies with soft 2D drop shadows.
 *       * Walled Siege: Detailed overhead stone curtain wall, crenellated towers, sapper trench,
 *         and breachable gatehouses.
 *   - Micro-Soldier Formation Rendering: Each company renders individual shield/helmet soldier pips
 *     inside the formation block that physically rearrange between Shieldwall, Loose, Square, and Close order,
 *     plus 1-click 2D NATO military symbol counter toggle.
 *   - Parabolic dashed crossbow/bow volley arcs, floating combat telemetry callouts, rear Supply Wagon,
 *     Backspace Tactical Radar, F1–F9 Mount & Blade controls, and -45% Encircled Starvation Debuff.
 */

import { CANON_SETTLEMENTS, POLITIES, formatArtUrl, resolveLocationId } from './canon-data.js';
import { TOGRUL_GARAMOV_CANON, TOGRUL_GARAMOV_PORTRAIT } from './togrul-garamov-canon.js';
import { resolveEffectiveBannerUrl } from './heraldry.js';
import { getPeakWorldPresence } from './eldar-sovereign-canon.js';
import { DEEP_REACH_NODES, DEEP_REACH_TACTICAL_RULES } from './deep-reach.js';
import {
  captureTacticalReplayFrame,
  buildUnitReplayRoster,
  MAX_REPLAY_FRAMES,
  REPLAY_SAMPLE_INTERVAL_SEC
} from './battle-replay.js';

export const BATTLE_W = 1600;
export const BATTLE_H = 1000;
export const TILE_PX = 40;
export const GRID_COLS = 40;
export const GRID_ROWS = 25;

export const FORMATIONS = Object.freeze({
  close:      { id: 'close',      label: 'Close Order', w: 56, h: 28, speedMult: 1.0,  defenseMult: 1.1,  chargeMult: 1.15, flankExposureMult: 1.0 },
  shieldwall: { id: 'shieldwall', label: 'Shieldwall',  w: 88, h: 18, speedMult: 0.58, defenseMult: 1.65, chargeMult: 0.7,  flankExposureMult: 1.25 },
  loose:      { id: 'loose',      label: 'Loose Order', w: 72, h: 36, speedMult: 1.12, defenseMult: 0.9,  rangedDodge: 0.45, chargeMult: 0.85, flankExposureMult: 1.15 },
  square:     { id: 'square',     label: 'Square',      w: 40, h: 40, speedMult: 0.45, defenseMult: 1.55, antiCav: 1.85, chargeMult: 0.5,  flankExposureMult: 0.55 }
});

export const SCENARIOS = Object.freeze({
  blackfen_bridge: {
    id: 'blackfen_bridge',
    title: 'Blackfen Causeway & Stone Bridge',
    subtitle: 'Marsh bottleneck between Twin Basalt Watchtowers · Deep Mud flanks',
    terrainType: 'blackfen_bridge',
    enemyName: 'Contested Crown Vanguard (Encircled Supply)',
    enemyEncircled: true,
    enemyCountScale: 1.8
  },
  frostgate_pass: {
    id: 'frostgate_pass',
    title: 'Frostgate Pass — Closed-Frontier Defence',
    subtitle: 'Alpine cliff bottleneck below Frostgate Citadel · Snow-choked ridge',
    terrainType: 'frostgate_pass',
    enemyName: 'Unauthorized Frontier Incursion Column',
    enemyEncircled: false,
    enemyCountScale: 1.5
  },
  valedorn_field: {
    id: 'valedorn_field',
    title: 'Plains Before Valedorn',
    subtitle: 'Open Crownlands meadow · Cavalry flanking & shieldwall engagement',
    terrainType: 'valedorn_field',
    enemyName: 'Iron Duke Roderic Vael\'s Pike Host',
    enemyEncircled: false,
    enemyCountScale: 1.7
  },
  walled_siege: {
    id: 'walled_siege',
    title: 'Breach of the Outer Curtain Wall',
    subtitle: 'Stone rampart breach & sapping trench · High-attrition assault',
    terrainType: 'walled_siege',
    enemyName: 'Citadel Garrison & Rampart Crossbowmen',
    enemyEncircled: true,
    enemyCountScale: 1.4
  },
  greybridge_crossing: {
    id: 'greybridge_crossing',
    title: 'Greybridge Western Crossing',
    subtitle: 'Vital glacial-river arch bridge & oak repair scaffolding · Western Domain supply artery',
    terrainType: 'greybridge_crossing',
    enemyName: 'Western Sabotage & Raiding Column',
    enemyEncircled: false,
    enemyCountScale: 1.55
  },
  widows_notch_defile: {
    id: 'widows_notch_defile',
    title: "Widow's Notch Condemned Defile",
    subtitle: 'Scarred black-slate gorge & sealed sealfort choke · Hazardous scree cliffs',
    terrainType: 'widows_notch_defile',
    enemyName: 'Hostile Pass-Breakers (Unmarked Banner)',
    enemyEncircled: false,
    enemyCountScale: 1.65
  },
  frostwall_breach: {
    id: 'frostwall_breach',
    title: 'Frostwall High Escarpment',
    subtitle: 'Snow-loaded alpine saddle & palisaded watch ridge · Severe high-ground terrain',
    terrainType: 'frostwall_breach',
    enemyName: 'Northern Ridge Assault Host',
    enemyEncircled: false,
    enemyCountScale: 1.6
  },
  steppe_open_plains: {
    id: 'steppe_open_plains',
    title: 'Steppe Open Plains — Ordu Tengir Expanse',
    subtitle: 'Wind-swept dry grass ridges & caravan track · High-mobility horse-archer ground',
    terrainType: 'steppe_open_plains',
    platePath: 'assets/art/tactical/steppe-open-plains.jpg',
    enemyName: 'Steppe Khanate Outrider Tumens',
    enemyEncircled: false,
    enemyCountScale: 1.65
  },
  thornwald_deep_forest: {
    id: 'thornwald_deep_forest',
    title: 'Thornwald Deep Forest Ambush',
    subtitle: 'Dense northern pine canopy flanking a muddy corduroy supply road · Heavy cover',
    terrainType: 'thornwald_deep_forest',
    platePath: 'assets/art/tactical/thornwald-deep-forest.jpg',
    enemyName: 'Thornwald Heavy Vanguard & Woodland Skirmishers',
    enemyEncircled: false,
    enemyCountScale: 1.55
  },
  skeld_coastal_harbour: {
    id: 'skeld_coastal_harbour',
    title: 'Skeld Coastal & Harbour Landing',
    subtitle: 'Cold northern sea, pebble shoals & weathered stone quays · Chokepoint piers',
    terrainType: 'skeld_coastal_harbour',
    platePath: 'assets/art/tactical/skeld-coastal-harbour.jpg',
    enemyName: 'Skeld Sea-Clan Landing Reavers',
    enemyEncircled: false,
    enemyCountScale: 1.6
  }
});

export const UNIT_ARCHETYPE_DOCTRINES = Object.freeze({
  black_banner: { id: 'black_banner', label: 'Black Banner Heavy Cadre', role: 'shock_discipline', defenseBonus: 1.18, moraleFloor: 35, speedMult: 1.0 },
  domain_wardens: { id: 'domain_wardens', label: 'Domain Frontier Wardens', role: 'crossbow_anchor', rangeBonus: 1.15, defenseBonus: 1.08, speedMult: 0.96 },
  steppe_horse_archers: { id: 'steppe_horse_archers', label: 'Steppe Horse Archers', role: 'mobile_skirmish', speedMult: 1.32, rangeBonus: 1.12, armorPenalty: 0.82 },
  avarran_lancers: { id: 'avarran_lancers', label: 'Avarran Heavy Knights', role: 'heavy_shock', chargeBonus: 1.35, speedMult: 1.18, forestPenalty: 0.72 },
  thornwald_vanguard: { id: 'thornwald_vanguard', label: 'Thornwald Heavy Infantry', role: 'forest_shieldwall', forestBonus: 1.22, defenseBonus: 1.14, speedMult: 0.92 },
  skeld_raiders: { id: 'skeld_raiders', label: 'Skeld Marine Raiders', role: 'amphibious_assault', beachBonus: 1.18, attackBonus: 1.12, moraleFloor: 24 }
});

export const OFFICER_BATTLEFIELD_COMMANDS = Object.freeze({
  cedric_shieldwall_lock: {
    id: 'cedric_shieldwall_lock',
    officerId: 'cedric_ravenshield',
    officerName: 'Cedric Ravenshield',
    label: 'Lock the Shieldwall',
    cooldownSec: 28,
    maxUses: 2,
    summary: 'Braces all Black Banner ranks (+45% defense & anti-shock cohesion for 10s; grounded martial discipline).'
  },
  kael_rally_horns: {
    id: 'kael_rally_horns',
    officerId: 'kael_draven',
    officerName: 'Ser Kael Draven',
    label: 'Sound Black Banner Horns',
    cooldownSec: 24,
    maxUses: 2,
    summary: 'Rallies wavering companies (+20 morale, steadies shaken flanks).'
  },
  aldwin_flank_screen: {
    id: 'aldwin_flank_screen',
    officerId: 'aldwin_crowe',
    officerName: 'Ser Aldwin Crowe',
    label: 'Screen the Flank',
    cooldownSec: 26,
    maxUses: 2,
    summary: 'Hardens flank angles against cavalry charges (+30% flank defense & braced counter-spears for 9s).'
  },
  torren_ordered_withdrawal: {
    id: 'torren_ordered_withdrawal',
    officerId: 'torren_blackbanner',
    officerName: 'Captain Torren',
    label: 'Disciplined Withdrawal',
    cooldownSec: 30,
    maxUses: 1,
    summary: 'Orders a clean, shield-covered pullback (+18% disengage speed without rout morale penalty).'
  }
});

/**
 * Generate the 40 × 25 terrain physics grid (kept strictly invisible in v2.0).
 * Tile codes: 0=ground, 1=deep_mud (0.48× speed), 2=river/water (impassable), 3=stone_bridge, 4=cliff/wall (impassable), 5=forest/cover
 */
export function buildBattleTerrain(terrainType, siegeContext = null) {
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  const centralBreachOpen = Boolean(siegeContext && Number(siegeContext.wallIntegrityPct ?? 100) < 55);
  const gabionsBuilt = Boolean(siegeContext && Number(siegeContext.timberSiegeWorksPct ?? 0) >= 60);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      let tile = 0;
      if (terrainType === 'blackfen_bridge') {
        if (c >= 18 && c <= 21) {
          tile = (r >= 10 && r <= 14) ? 3 : 2;
        } else if ((c >= 15 && c <= 17) || (c >= 22 && c <= 24)) {
          tile = (r >= 9 && r <= 15) ? 0 : 1;
        } else if (r < 4 || r > 20) {
          tile = 1;
        }
      } else if (terrainType === 'frostgate_pass') {
        if (r <= 4 || r >= 20) tile = 4;
        else if ((c >= 16 && c <= 23) && (r <= 7 || r >= 17)) tile = 4;
        else if (r === 5 || r === 19) tile = 1;
      } else if (terrainType === 'walled_siege') {
        const inNorthBreach = r >= 7 && r <= 9;
        const inSouthBreach = r >= 15 && r <= 17;
        const inCenterBreach = centralBreachOpen && r >= 11 && r <= 13;
        if (c === 24 && !inNorthBreach && !inSouthBreach && !inCenterBreach) tile = 4;
        else if (c === 22 && r >= 5 && r <= 19) tile = 1;
        else if (gabionsBuilt && c === 20 && r >= 8 && r <= 16) tile = 5;
      } else if (terrainType === 'greybridge_crossing') {
        if (c >= 17 && c <= 22) {
          tile = (r >= 10 && r <= 14) ? 3 : 2;
        } else if ((c === 16 || c === 23) && (r < 9 || r > 15)) {
          tile = 1;
        } else if (r <= 4 && c >= 10 && c <= 14) {
          tile = 5;
        }
      } else if (terrainType === 'widows_notch_defile') {
        if (r <= 5 || r >= 19) tile = 4;
        else if (c >= 20 && c <= 23 && (r <= 8 || r >= 16)) tile = 4;
        else if (r === 6 || r === 18) tile = 1;
      } else if (terrainType === 'frostwall_breach') {
        if (c >= 22 && c <= 24 && (r <= 8 || r >= 16)) tile = 4;
        else if (r <= 3 || r >= 21) tile = 5;
        else if (c >= 19 && c <= 21) tile = 1;
      } else if (terrainType === 'steppe_open_plains') {
        // Wide open cavalry steppe with shallow winding gravel creek & sparse scrub ridges
        if (c === Math.round(21 + Math.sin(r * 0.35) * 2) && (r < 9 || r > 15)) tile = 1;
        else if ((r <= 2 || r >= 22) && c >= 10 && c <= 30) tile = 5;
      } else if (terrainType === 'thornwald_deep_forest') {
        // Dense flanking northern timber with central muddy corduroy road (rows 10..14)
        if (r <= 7 || r >= 17) tile = 5;
        else if ((r === 8 || r === 9 || r === 15 || r === 16) && (c % 3 !== 0)) tile = 5;
        else if (r >= 10 && r <= 14 && (c >= 16 && c <= 24)) tile = 1;
      } else if (terrainType === 'skeld_coastal_harbour') {
        // Cold northern sea on left (cols 0..9), stone piers at rows 7..9 & 15..17, pebble shoals (cols 10..13)
        if (c <= 9) {
          tile = ((r >= 7 && r <= 9) || (r >= 15 && r <= 17)) && c >= 4 ? 3 : 2;
        } else if (c >= 10 && c <= 13) {
          tile = ((r >= 7 && r <= 9) || (r >= 15 && r <= 17)) ? 3 : 1;
        } else if (c >= 27 && (r <= 5 || r >= 19)) {
          tile = 4;
        }
      } else {
        if ((c >= 14 && c <= 17 && r >= 4 && r <= 7) || (c >= 22 && c <= 25 && r >= 17 && r <= 20)) tile = 5;
      }
      grid[r * GRID_COLS + c] = tile;
    }
  }
  return grid;
}

/**
 * Deterministic 40 × 25 elevation (0..4) & cover (0..0.45) masks aligned with Blender battlefield geometry.
 */
export function buildBattleTerrainElevationCover(terrainType) {
  const elevation = new Float32Array(GRID_COLS * GRID_ROWS);
  const cover = new Float32Array(GRID_COLS * GRID_ROWS);
  const grid = buildBattleTerrain(terrainType);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      const tile = grid[idx];
      let elev = 1.0;
      let cov = 0.0;
      if (terrainType === 'frostwall_breach') {
        elev = c >= 22 ? 3.2 : (c >= 18 ? 2.0 : 0.8);
      } else if (terrainType === 'frostgate_pass' || terrainType === 'widows_notch_defile') {
        elev = (r <= 7 || r >= 17) ? 3.0 : (c >= 22 ? 2.1 : 1.0);
      } else if (terrainType === 'walled_siege') {
        elev = c >= 24 ? 3.4 : 1.0;
      } else if (terrainType === 'greybridge_crossing' || terrainType === 'blackfen_bridge') {
        elev = tile === 2 ? 0.0 : (tile === 3 ? 1.6 : 1.1);
      } else if (terrainType === 'skeld_coastal_harbour') {
        elev = tile === 2 ? 0.0 : (c >= 24 ? 2.4 : (tile === 3 ? 1.5 : 0.7));
      } else if (terrainType === 'thornwald_deep_forest') {
        elev = (r <= 7 || r >= 17) ? 1.8 : 0.9;
      } else if (terrainType === 'steppe_open_plains') {
        elev = 1.0 + 0.55 * Math.cos((c - 20) * 0.14);
      } else {
        elev = 1.0 + 0.4 * Math.sin(c * 0.25) * Math.cos(r * 0.25);
      }
      if (tile === 5) cov = 0.30; // Forest / gabion cover (-30% incoming missile damage)
      else if (tile === 3) cov = 0.15; // Bridge parapet partial cover
      else if (terrainType === 'walled_siege' && c >= 24) cov = 0.35; // Rampart merlons
      elevation[idx] = Number(elev.toFixed(2));
      cover[idx] = Number(cov.toFixed(2));
    }
  }
  return { elevation, cover };
}

export const UNIT_SPRITE_STATES = Object.freeze([
  'idle',
  'march',
  'shieldwall',
  'attack',
  'wounded',
  'routed'
]);

/**
 * Resolve a tactical division's baked 6-state unit sprite sheet archetype.
 */
export function resolveUnitSpriteArchetype(unit, polityId = 'black_banner') {
  if (!unit) return 'black_banner';
  if (unit.side === 'player') {
    return unit.type === 'archers' ? 'domain_wardens' : 'black_banner';
  }
  const pol = String(polityId || '').toLowerCase();
  if (pol === 'steppe' || unit.type === 'archers') return 'steppe_horse_archers';
  if (pol === 'avarran' || unit.type === 'cavalry') return 'avarran_lancers';
  if (pol === 'ordel' || unit.type === 'infantry') return 'ordel_pikemen';
  if (pol === 'thornwald' || pol === 'garam' || unit.type === 'heavy_infantry') return 'thornwald_vanguard';
  return 'ordel_pikemen';
}

/**
 * Resolve the active frame index [0..5] in the 384x64 (6x64px) unit sprite sheet.
 */
export function resolveUnitSpriteState(unit) {
  if (!unit) return { state: 'idle', frameIndex: 0 };
  if (unit.routed || unit.men <= 0) return { state: 'routed', frameIndex: 5 };
  const hpRatio = unit.maxMen > 0 ? unit.men / unit.maxMen : 1;
  if ((unit.hitFlash || 0) > 0 || hpRatio < 0.42) return { state: 'wounded', frameIndex: 4 };
  if ((unit.attackCooldown || 0) > 0.35 || (unit.rangedCooldown || 0) > 1.35) return { state: 'attack', frameIndex: 3 };
  if (unit.formation === 'shieldwall' || (unit.bracedSec || 0) > 0) return { state: 'shieldwall', frameIndex: 2 };
  const moving = Math.hypot((unit.targetX ?? unit.x) - unit.x, (unit.targetY ?? unit.y) - unit.y) > 8;
  if (moving) return { state: 'march', frameIndex: 1 };
  return { state: 'idle', frameIndex: 0 };
}

/**
 * Compute grounded high-ground & cover combat modifiers (strictly non-supernatural).
 */
export function computeTerrainCombatModifiers(attackerElev = 1.0, targetElev = 1.0, targetCover = 0.0) {
  const delta = Number(attackerElev) - Number(targetElev);
  const highGroundBonus = delta >= 0.75 ? 1.15 : (delta <= -0.75 ? 0.90 : 1.0);
  const coverMissileMult = Math.max(0.55, 1.0 - Math.max(0, Math.min(0.45, Number(targetCover) || 0)));
  return {
    highGroundBonus,
    coverMissileMult,
    meleeDamageMult: highGroundBonus,
    missileDamageMult: Number((highGroundBonus * coverMissileMult).toFixed(4)),
    highGround: highGroundBonus > 1.0,
    coverActive: coverMissileMult < 1.0
  };
}

export const TERRAIN_TO_SCENARIO_ID = Object.freeze({
  blackfen_bridge: 'blackfen_bridge',
  bridge_crossing: 'blackfen_bridge',
  valley_river: 'blackfen_bridge',
  river_crossing: 'blackfen_bridge',
  swamp_crossing: 'blackfen_bridge',
  port_harbor: 'skeld_coastal_harbour',
  harbour_coast: 'skeld_coastal_harbour',
  coastal_city: 'skeld_coastal_harbour',
  sea_isle: 'skeld_coastal_harbour',
  steppe: 'steppe_open_plains',
  open_steppe: 'steppe_open_plains',
  grassland: 'steppe_open_plains',
  plains: 'steppe_open_plains',
  forest: 'thornwald_deep_forest',
  deep_forest: 'thornwald_deep_forest',
  timber_road: 'thornwald_deep_forest',
  woodland: 'thornwald_deep_forest',
  mountain_pass: 'frostgate_pass',
  cliff_pass: 'frostgate_pass',
  glacier_peak: 'frostgate_pass',
  mountain_keep: 'frostgate_pass',
  highland_mines: 'frostgate_pass',
  walled_city: 'walled_siege',
  winter_fort: 'walled_siege',
  winter_city: 'walled_siege',
  capital_citadel: 'walled_siege',
  imperial_city: 'walled_siege',
  fortress: 'walled_siege',
  hill_fort: 'walled_siege'
});

const GENERIC_THEATRE_SUBTITLES = Object.freeze({
  frostgate_pass: 'Highland Cliff Approach',
  blackfen_bridge: 'River Causeway & Crossing',
  valedorn_field: 'Open Continental Field',
  greybridge_crossing: 'Stone Bridgehead',
  widows_notch_defile: 'Mountain Defile Ambush',
  frostwall_breach: 'Fortified Mountain Breach',
  skeld_coastal_harbour: 'Coastal Harbour Quay',
  steppe_open_plains: 'Open Steppe Plain',
  thornwald_deep_forest: 'Deep Woodland Approach',
  walled_siege: 'Outer Curtain Wall Assault'
});

/**
 * Resolve any canonical 120-node world settlement into a geography-matched pure-2D War-Table spec.
 */
export function mapLocationToTacticalSpec(locationId, fallbackScenarioId = 'blackfen_bridge') {
  const canonicalId = locationId ? resolveLocationId(locationId) : null;
  const settlement = canonicalId ? CANON_SETTLEMENTS.find(s => s.id === canonicalId) : null;
  const preset = SCENARIOS[fallbackScenarioId] || SCENARIOS.blackfen_bridge;
  if (!settlement) {
    return { ...preset, locationId: null, settlementName: preset.title, terrain: preset.terrainType };
  }
  const terrainKey = String(settlement.terrain || '').toLowerCase();
  const isFortifiedCitadel = settlement.id === 'hollow_crown_citadel'
    || (settlement.fortLevel || 1) >= 4
    || terrainKey.includes('citadel')
    || terrainKey.includes('keep')
    || terrainKey.includes('wall');
  const baseId = settlement.id === 'frostgate'
    ? 'frostgate_pass'
    : settlement.id === 'blackfen'
      ? 'blackfen_bridge'
      : settlement.id === 'valedorn_city'
        ? 'valedorn_field'
        : settlement.id === 'greybridge'
          ? 'greybridge_crossing'
          : settlement.id === 'widows_notch' || settlement.id === 'widows_notch_sealfort'
            ? 'widows_notch_defile'
            : settlement.id === 'frostwall' || settlement.id === 'blackfang_ridge'
              ? 'frostwall_breach'
              : settlement.id === 'hollow_crown_citadel'
                ? 'walled_siege'
                : (TERRAIN_TO_SCENARIO_ID[terrainKey]
                  || (terrainKey.includes('harb') || terrainKey.includes('coast') || terrainKey.includes('sea') || terrainKey.includes('port') ? 'skeld_coastal_harbour'
                  : terrainKey.includes('steppe') || terrainKey.includes('grass') ? 'steppe_open_plains'
                  : terrainKey.includes('forest') || terrainKey.includes('timber') || terrainKey.includes('wood') ? 'thornwald_deep_forest'
                  : terrainKey.includes('bridge') || terrainKey.includes('river') || terrainKey.includes('swamp') || terrainKey.includes('marsh') ? 'blackfen_bridge'
                  : isFortifiedCitadel ? 'walled_siege'
                  : terrainKey.includes('mount') || terrainKey.includes('pass') || terrainKey.includes('glacier') || terrainKey.includes('cliff') ? 'frostgate_pass'
                  : 'valedorn_field'));
  const base = SCENARIOS[baseId] || preset;
  const fortScale = 1 + Math.max(0, (settlement.fortLevel || 1) - 2) * 0.08;
  const isExactNamedVenue = (settlement.id === 'frostgate' && base.id === 'frostgate_pass')
    || (settlement.id === 'blackfen' && base.id === 'blackfen_bridge')
    || (settlement.id === 'greybridge' && base.id === 'greybridge_crossing')
    || (settlement.id === 'valedorn_city' && base.id === 'valedorn_field')
    || (settlement.id === 'widows_notch' && base.id === 'widows_notch_defile')
    || (settlement.id === 'frostwall' && base.id === 'frostwall_breach');
  const theatreSubtitle = settlement.id === 'hollow_crown_citadel'
    ? 'Arid Basalt Crag & Obsidian Walls'
    : (isExactNamedVenue
      ? base.title.split('—')[0].trim()
      : (GENERIC_THEATRE_SUBTITLES[base.id] || 'Fortified Approaches'));
  return {
    ...base,
    id: `${base.id}@${settlement.id}`,
    baseScenarioId: base.id,
    locationId: settlement.id,
    settlementName: settlement.name,
    platePath: settlement.id === 'hollow_crown_citadel' ? './assets/battlefields/hollow-crown-crag.webp' : (base.platePath || null),
    title: `${settlement.name} — ${theatreSubtitle}`,
    subtitle: `${settlement.subtitle} (${String(settlement.terrain || '').replace(/_/g, ' ')})`,
    enemyName: `${settlement.name} Hostile Column`,
    enemyEncircled: Boolean(settlement.closedFrontier || base.enemyEncircled),
    enemyCountScale: Math.round((base.enemyCountScale * fortScale) * 100) / 100
  };
}

const battleOptionsTitle = value => typeof value === 'string' && value.trim().length > 0;

export const FIXED_STEP_DT = 0.01;
/**
 * Resolve named-champion participation from explicit campaign state.
 * Without a snapshot, only the established Frostgate Pass attachment is assumed.
 */
export function resolveTogrulBattleAvailability(snapshot = null, defaultPresent = false) {
  const state = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const present = state.present === undefined ? Boolean(defaultPresent) : state.present === true;
  const medicallyFit = state.medicallyFit !== false
    && state.medicalRestrictionActive !== true
    && !(Number(state.recoveryDaysRemaining) > 0);
  const equipped = state.equipped !== false
    && state.weaponServiceable !== false
    && state.armourServiceable !== false;
  const assigned = state.assigned === undefined ? Boolean(defaultPresent) : state.assigned === true;
  const checks = Object.freeze({ present, medicallyFit, equipped, assigned });
  const reasons = [];
  if (!present) reasons.push('not physically present at this battle');
  if (!medicallyFit) reasons.push('not medically cleared for combat');
  if (!equipped) reasons.push('required armour or weapon is unavailable or unserviceable');
  if (!assigned) reasons.push('not assigned to this operation');
  return Object.freeze({ available: Object.values(checks).every(Boolean), checks, reasons: Object.freeze(reasons) });
}

const FIXED_STEP_MICROS = 10000; // 10ms = 0.01s exact integer microseconds
let nextTacticalBattleSequence = 1;

/**
 * Resolve whether Toğrul is physically available to accompany this field force.
 * Presence is based on the live Living Realm location and availability; scripted
 * scenarios may explicitly establish either presence or absence.
 */
export function resolveTogrulBattlePresence({
  life = null,
  partyLocationId = null,
  partyInTransit = false,
  explicitlyPresent = null
} = {}) {
  if (typeof explicitlyPresent === 'boolean') return explicitlyPresent;
  if (!life || !partyLocationId || partyInTransit) return false;
  const availability = String(life.availability || 'available').toLowerCase();
  const travelStatus = String(life.travelStatus || 'stationary').toLowerCase();
  const unavailable = new Set([
    'unavailable', 'unavailable_travel', 'deceased_historical', 'archived', 'away',
    'medical_recovery', 'resting', 'in_transit', 'traveling', 'travelling'
  ]);
  return life.locationId === partyLocationId
    && !unavailable.has(availability)
    && !unavailable.has(travelStatus);
}

export class TacticalBattleEngine {
  constructor(options = {}) {
    this.battleSequence = Number.isFinite(options.battleSequence)
      ? Number(options.battleSequence)
      : nextTacticalBattleSequence++;
    // A generic battle never silently grants Toğrul's specialist bonus.
    this.togrulPresent = options.togrulPresent === true;
    this.customBattleId = options.battleId || null;
    this._accumulatedMicros = 0;
    this.fixedStepsExecuted = 0;

    const resolvedSpec = options.locationId
      ? mapLocationToTacticalSpec(options.locationId, options.scenarioId || 'blackfen_bridge')
      : (SCENARIOS[options.scenarioId] || SCENARIOS.blackfen_bridge);
    const explicitScenario = (options.scenarioId && SCENARIOS[options.scenarioId]) ? SCENARIOS[options.scenarioId] : null;
    if (explicitScenario && options.scenarioId !== 'walled_siege') {
      // Honor explicit non-siege scenarioId (e.g. 'frostgate_pass') even when siegeContext or a walled locationId is provided
      this.scenario = {
        ...resolvedSpec,
        ...explicitScenario,
        id: options.locationId ? `${explicitScenario.id}@${resolvedSpec.locationId || options.locationId}` : explicitScenario.id,
        baseScenarioId: explicitScenario.id,
        terrainType: explicitScenario.terrainType,
        locationId: resolvedSpec.locationId || options.locationId || null,
        settlementName: resolvedSpec.settlementName || explicitScenario.title
      };
    } else if (options.scenarioId === 'walled_siege' || (!explicitScenario && options.siegeContext)) {
      this.scenario = { ...SCENARIOS.walled_siege, ...resolvedSpec, terrainType: 'walled_siege', baseScenarioId: 'walled_siege' };
    } else {
      this.scenario = resolvedSpec;
    }
    const suppliedTogrulReadiness = options.togrulReadiness && typeof options.togrulReadiness === 'object'
      ? {
          ...options.togrulReadiness,
          present: this.togrulPresent && options.togrulReadiness.present !== false
        }
      : options.togrulReadiness;
    this.togrulBattleAvailability = resolveTogrulBattleAvailability(suppliedTogrulReadiness, this.togrulPresent);
    if (battleOptionsTitle(options.battleTitle)) this.scenario.title = options.battleTitle;
    if (battleOptionsTitle(options.battleSubtitle)) this.scenario.subtitle = options.battleSubtitle;
    if (options.enemyName) this.scenario.enemyName = options.enemyName;
    if (Number.isFinite(Number(options.enemyCountScale))) {
      this.scenario.enemyCountScale = Math.max(1, Math.min(4, Number(options.enemyCountScale)));
    }
    this.battleEnemyName = options.enemyName || null;
    this.enemyCommanderName = options.enemyCommanderName || null;
    const defaultEnemyComposition = { infantry: 0.34, heavyInfantry: 0.28, cavalry: 0.18, archers: 0.20 };
    const requestedEnemyComposition = options.enemyComposition && typeof options.enemyComposition === 'object'
      ? options.enemyComposition
      : defaultEnemyComposition;
    const enemyCompositionTotal = ['infantry', 'heavyInfantry', 'cavalry', 'archers']
      .reduce((sum, key) => sum + Math.max(0, Number(requestedEnemyComposition[key]) || 0), 0);
    this.enemyComposition = enemyCompositionTotal > 0
      ? Object.fromEntries(['infantry', 'heavyInfantry', 'cavalry', 'archers'].map(key => [
        key,
        Math.max(0, Number(requestedEnemyComposition[key]) || 0) / enemyCompositionTotal
      ]))
      : defaultEnemyComposition;
    this.campaignId = options.campaignId || null;
    this.campaignStage = Number.isInteger(Number(options.campaignStage)) ? Number(options.campaignStage) : null;
    this.campaignCaptureOnDefeat = Boolean(options.campaignCaptureOnDefeat);
    this.campaignCaptureOnVictory = Boolean(options.campaignCaptureOnVictory);
    this.scenarioId = this.scenario.baseScenarioId || this.scenario.terrainType || this.scenario.id;
    this.locationId = this.scenario.locationId || options.locationId || null;
    this.skillModifiers = options.skillModifiers || {};
    this.commanderAttributes = options.commanderAttributes && typeof options.commanderAttributes === 'object'
      ? options.commanderAttributes
      : null;
    // Explicit playerStrength (including 0) must be respected; only default to 420 when omitted.
    const rawStrength = options.playerStrength;
    this.playerStrength = (rawStrength === undefined || rawStrength === null || !Number.isFinite(Number(rawStrength)))
      ? 420
      : Math.max(0, Math.round(Number(rawStrength)));
    this.enemyEncircled = options.enemyEncircled ?? this.scenario.enemyEncircled;
    const weatherCondition = options.campaignContext?.weather?.condition || 'Clear';
    const derivedWindPenalty = options.campaignContext?.weather?.windPenalty !== undefined
      ? Number(options.campaignContext.weather.windPenalty)
      : (/blizzard|gale|storm/i.test(weatherCondition) ? 0.25 : /snow|rain|squall/i.test(weatherCondition) ? 0.12 : 0);

    this.campaignContext = {
      operationalFatigue: Math.max(0, Math.min(100, Number(options.campaignContext?.operationalFatigue ?? 0))),
      equipmentDurability: Math.max(0, Math.min(100, Number(options.campaignContext?.equipmentDurability ?? 98))),
      activeOutfit: options.campaignContext?.activeOutfit || 'winter_cloak',
      daysWithoutSupply: Math.max(0, Number(options.campaignContext?.daysWithoutSupply ?? 0)),
      carriedGrainT: Number(options.campaignContext?.carriedGrainT ?? 22),
      arrowsStock: Number(options.campaignContext?.arrowsStock ?? 18000),
      weather: {
        season: options.campaignContext?.weather?.season || 'Late Autumn',
        isWinter: Boolean(options.campaignContext?.weather?.isWinter),
        condition: weatherCondition,
        windPenalty: Math.max(0, Math.min(0.6, Number(derivedWindPenalty) || 0))
      }
    };
    this.arrowsFiredPlayer = 0;
    this.arrowsFiredEnemy = 0;
    this.casualtiesByUnitId = {};
    this.casualtiesByRole = { infantry: 0, heavy_infantry: 0, cavalry: 0, archers: 0 };
    this.siegeContext = options.siegeContext ? {
      wallIntegrityPct: Math.max(0, Math.min(100, Number(options.siegeContext.wallIntegrityPct ?? 100))),
      defenderGranaryDays: Math.max(0, Number(options.siegeContext.defenderGranaryDays ?? 14)),
      timberSiegeWorksPct: Math.max(0, Math.min(100, Number(options.siegeContext.timberSiegeWorksPct ?? 0))),
      defenderMoralePct: Math.max(10, Math.min(100, Number(options.siegeContext.defenderMoralePct ?? 85))),
      daysElapsed: Math.max(0, Number(options.siegeContext.daysElapsed ?? 0)),
      centralBreachOpen: Number(options.siegeContext.wallIntegrityPct ?? 100) < 55,
      gabionCoverActive: Number(options.siegeContext.timberSiegeWorksPct ?? 0) >= 60,
      starvingDefenders: Number(options.siegeContext.defenderGranaryDays ?? 14) <= 3
    } : null;
    this.terrain = buildBattleTerrain(this.scenario.terrainType, this.siegeContext);

    this.phase = 'deployment';
    this.paused = false;
    this.showRadar = false;
    this.useNatoSymbols = false;
    this.unitSpriteLookup = typeof options.unitSpriteLookup === 'function' ? options.unitSpriteLookup : null;
    this._terrainCalloutCooldown = {};
    this.selectedDivision = 0;
    this.selectedUnitIds = null;
    this.marqueeRect = null;
    this.hoverPoint = null;
    this.speedMult = 1;
    this.elapsedSec = 0;
    this.hitstop = 0;
    this.shakeTrauma = 0;
    this.battlePlateImg = options.battlePlateImg || null;
    this.togrulChampionPortrait = null;
    if (this.togrulBattleAvailability.available && typeof Image !== 'undefined') {
      const portrait = new Image();
      portrait.src = formatArtUrl(TOGRUL_GARAMOV_PORTRAIT);
      this.togrulChampionPortrait = portrait;
    }
    if (!this.battlePlateImg && this.scenario?.platePath && typeof Image !== 'undefined') {
      const img = new Image();
      img.src = this.scenario.platePath;
      this.battlePlateImg = img;
    }
    this.officerCommandCooldowns = {};
    this.officerCommandUses = {};
    this.playerPolityId = options.playerPolityId || 'black_banner';
    const settleObj = this.locationId
      ? CANON_SETTLEMENTS.find(s => s.id === resolveLocationId(this.locationId))
      : null;
    this.enemyPolityId = options.enemyPolityId
      || (settleObj && settleObj.polityId !== 'garamov_domain' ? settleObj.polityId : null)
      || (this.scenario.terrainType === 'frostgate_pass' ? 'garam' : 'valedorn');
    this.playerForcePresenceProfile = getPeakWorldPresence(this.playerPolityId);
    this.locationPresenceProfile = settleObj?.presenceProfileId ? getPeakWorldPresence(settleObj.presenceProfileId) : null;
    this.locationPresenceSummary = settleObj?.presenceSummary || null;
    this.bannerCache = new Map();
    this.onBannerLoad = options.onBannerLoad || null;
    this.onSoundEvent = options.onSoundEvent || null;
    this._lastSoundAt = { volley: 0, clash: 0, charge: 0 };
    if (typeof Image !== 'undefined') {
      this._loadBannerThumb(this.playerPolityId);
      this._loadBannerThumb('garamov_domain');
      this._loadBannerThumb(this.enemyPolityId);
    }
    this.abilities = {
      rally:  { id: 'rally',  key: 'Q', label: 'Banner Rally',    cd: 0, maxCd: 18 },
      brace:  { id: 'brace',  key: 'W', label: 'Ironwatch Brace', cd: 0, maxCd: 20 },
      volley: { id: 'volley', key: 'E', label: 'Bolt Storm',      cd: 0, maxCd: 15 },
      wedge:  { id: 'wedge',  key: 'R', label: 'Lancer Wedge',    cd: 0, maxCd: 22 }
    };
    if (this.scenario.terrainType === 'walled_siege' && Number(this.siegeContext?.timberSiegeWorksPct ?? 0) >= 40) {
      this.abilities.sapper_charge = {
        id: 'sapper_charge',
        key: 'T',
        label: 'Sapper Charge',
        cd: 0,
        maxCd: 26
      };
    }
    this.battleMarks = [];

    this.supplyWagon = { x: 180, y: 500, stockLeft: 4800 };

    // Zero-GC pooled particle ring buffer (parabolic arrows, sparks, mud plumes, floating callouts)
    this.particlePool = Array.from({ length: 180 }, () => ({
      active: false, x: 0, y: 0, sx: 0, sy: 0, tx: 0, ty: 0, vx: 0, vy: 0,
      life: 0, maxLife: 1, color: '#f1dfb2', kind: 'spark', text: ''
    }));
    this.particleHead = 0;

    // Pre-baked painted organic 2D battlefield canvas (zero visible grid squares!)
    this.backdropCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.backdropCanvas) {
      this.backdropCanvas.width = BATTLE_W;
      this.backdropCanvas.height = BATTLE_H;
      this.bakePaintedBattlefield();
    }

    this.units = this.spawnInitialForces();
    const siegeNotes = [];
    if (this.siegeContext?.centralBreachOpen) siegeNotes.push(`Curtain wall integrity ${this.siegeContext.wallIntegrityPct}%: 3rd central breach opened!`);
    if (this.siegeContext?.starvingDefenders) siegeNotes.push(`Defender granary at ${this.siegeContext.defenderGranaryDays}d: -30% starving garrison morale.`);
    if (this.siegeContext?.gabionCoverActive) siegeNotes.push(`Timber siege-works ${this.siegeContext.timberSiegeWorksPct}%: sapper gabions grant +25% missile cover.`);
    if (this.abilities.sapper_charge) siegeNotes.push('5th Siege Order unlocked: [T] Sapper Charge / Breaching Ram.');
    this.battleLog = [
      `Deployment Phase at ${this.scenario.title}. Click to position divisions on the west flank or press Start Engagement.`,
      ...this.units.filter(unit => unit.namedChampionId === TOGRUL_GARAMOV_CANON.id).map(() => `Toğrul Garamov · The Black Thorn is attached to 2nd Nightfall Breach: +8% assault, +4% defence and +4 starting morale. Unit manpower is unchanged.`),
      ...(!this.togrulBattleAvailability.available ? [`Toğrul Garamov is not attached: ${this.togrulBattleAvailability.reasons.join('; ')}. The formation retains normal statistics and soldier strength.`] : []),
      ...siegeNotes,
      ...(this.enemyCommanderName ? [`Enemy field command: ${this.enemyCommanderName}.`] : []),
      this.enemyEncircled
        ? 'Intelligence confirmed: enemy road line cut! Enemy host suffers -45% encircled starvation penalty & shaken morale.'
        : 'Enemy supply lines remain open. Hold terrain bottlenecks and preserve flank cohesion.'
    ];
    this.aftermath = null;
    this._replayFrames = [captureTacticalReplayFrame(this.units, 0, BATTLE_W, BATTLE_H)];
    this._replayEvents = [
      { t: 0, kind: 'deploy', label: `Deployment at ${this.scenario.title}`, nx: 0.22, ny: 0.50 }
    ];
    this._lastReplaySampleSec = 0;
  }

  /**
   * Paint an organic, non-grid 1600×1000 2D War-Table canvas matched to the scenario biome.
   */
  bakePaintedBattlefield() {
    const bctx = this.backdropCanvas.getContext('2d');
    const type = this.scenario.terrainType;

    // 1. Base NW-lit ground gradient
    const bg = bctx.createLinearGradient(0, 0, BATTLE_W, BATTLE_H);
    if (type === 'frostgate_pass') {
      bg.addColorStop(0, '#363e47');
      bg.addColorStop(0.5, '#2b323a');
      bg.addColorStop(1, '#222830');
    } else if (type === 'blackfen_bridge') {
      bg.addColorStop(0, '#273026');
      bg.addColorStop(0.5, '#212920');
      bg.addColorStop(1, '#1a2119');
    } else {
      bg.addColorStop(0, '#2e3829');
      bg.addColorStop(0.5, '#262f22');
      bg.addColorStop(1, '#1d241a');
    }
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, BATTLE_W, BATTLE_H);

    // Layered organic topographic elevation contour lines & atmospheric grain (zero rectangular grid lines!)
    for (let i = 0; i < 65; i++) {
      const cx = ((i * 271) % BATTLE_W);
      const cy = ((i * 193) % BATTLE_H);
      const rx = 90 + (i % 5) * 35;
      const ry = 55 + (i % 4) * 25;
      bctx.fillStyle = (i % 2 === 0) ? 'rgba(235, 224, 194, 0.025)' : 'rgba(10, 12, 16, 0.06)';
      bctx.beginPath();
      bctx.ellipse(cx, cy, rx, ry, (i % 7) * 0.4, 0, Math.PI * 2);
      bctx.fill();
      if (i % 3 === 0) {
        bctx.strokeStyle = 'rgba(218, 202, 164, 0.045)';
        bctx.lineWidth = 1.1;
        bctx.stroke();
      }
    }

    if (type === 'blackfen_bridge') {
      // Organic contoured marsh mud banks along north/south & river margins
      bctx.fillStyle = 'rgba(34, 27, 20, 0.78)';
      bctx.beginPath();
      bctx.ellipse(800, 70, 780, 135, 0, 0, Math.PI * 2);
      bctx.ellipse(800, 930, 780, 135, 0, 0, Math.PI * 2);
      bctx.ellipse(660, 260, 140, 180, 0.2, 0, Math.PI * 2);
      bctx.ellipse(940, 260, 140, 180, -0.2, 0, Math.PI * 2);
      bctx.ellipse(660, 740, 140, 180, -0.2, 0, Math.PI * 2);
      bctx.ellipse(940, 740, 140, 180, 0.2, 0, Math.PI * 2);
      bctx.fill();

      // Marsh reed tufts inside mud shoals
      bctx.strokeStyle = 'rgba(116, 132, 88, 0.45)';
      bctx.lineWidth = 1.5;
      for (let i = 0; i < 48; i++) {
        const rx = 560 + ((i * 83) % 480);
        const ry = (i % 2 === 0) ? 70 + ((i * 47) % 280) : 640 + ((i * 53) % 290);
        bctx.beginPath();
        bctx.moveTo(rx, ry); bctx.lineTo(rx - 4, ry - 11);
        bctx.moveTo(rx, ry); bctx.lineTo(rx + 2, ry - 13);
        bctx.moveTo(rx, ry); bctx.lineTo(rx + 6, ry - 9);
        bctx.stroke();
      }

      // Meandering Blackfen River channel with bank foam & deep slate water
      bctx.fillStyle = '#142b34';
      bctx.beginPath();
      bctx.moveTo(710, 0);
      bctx.bezierCurveTo(735, 320, 695, 680, 725, 1000);
      bctx.lineTo(885, 1000);
      bctx.bezierCurveTo(855, 680, 895, 320, 870, 0);
      bctx.closePath();
      bctx.fill();

      // Riverbank foam & water current lines
      bctx.strokeStyle = 'rgba(148, 198, 212, 0.28)';
      bctx.lineWidth = 3;
      for (const offset of [725, 765, 835, 872]) {
        bctx.beginPath();
        bctx.moveTo(offset, 0);
        bctx.bezierCurveTo(offset + 20, 320, offset - 18, 680, offset + 10, 1000);
        bctx.stroke();
      }

      // Paved Causeway Road leading to the Stone Bridge
      bctx.fillStyle = '#4e4a40';
      bctx.fillRect(0, 425, BATTLE_W, 150);
      bctx.strokeStyle = 'rgba(212, 179, 110, 0.26)';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(0, 425); bctx.lineTo(BATTLE_W, 425);
      bctx.moveTo(0, 575); bctx.lineTo(BATTLE_W, 575);
      bctx.stroke();

      // Blackfen Flagstone Stone Bridge (cols 18..21, rows 10..14 => x: 700..900, y: 400..600)
      bctx.fillStyle = '#6c6658';
      bctx.strokeStyle = '#b9ad94';
      bctx.lineWidth = 4;
      bctx.fillRect(700, 400, 200, 200);
      bctx.strokeRect(700, 400, 200, 200);

      // Flagstone masonry joints & heavy stone parapets
      bctx.strokeStyle = 'rgba(28, 26, 22, 0.45)';
      bctx.lineWidth = 1.4;
      for (let bx = 720; bx < 900; bx += 28) {
        bctx.beginPath();
        bctx.moveTo(bx, 406); bctx.lineTo(bx, 594);
        bctx.stroke();
      }
      // Twin Basalt Watchtowers flanking the stone bridge!
      for (const [tx, ty] of [[694, 392], [694, 608]]) {
        bctx.fillStyle = '#252932';
        bctx.strokeStyle = '#d4b36e';
        bctx.lineWidth = 2.5;
        bctx.beginPath();
        bctx.arc(tx, ty, 24, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();
        bctx.fillStyle = '#e5ca87';
        bctx.beginPath();
        bctx.arc(tx, ty, 6, 0, Math.PI * 2);
        bctx.fill();
      }
    } else if (type === 'frostgate_pass') {
      // Alpine mountain pass highway
      bctx.fillStyle = '#4c5056';
      bctx.fillRect(0, 320, BATTLE_W, 360);

      // Layered hypsometric alpine cliff walls north & south narrowing the central gorge
      const drawCliffMass = (polys) => {
        for (let layer = 0; layer < polys.length; layer++) {
          bctx.fillStyle = layer === 0 ? '#40454e' : layer === 1 ? '#505661' : '#676e7a';
          bctx.strokeStyle = '#1c2026';
          bctx.lineWidth = 3;
          bctx.beginPath();
          const pts = polys[layer];
          bctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) bctx.lineTo(pts[i][0], pts[i][1]);
          bctx.closePath();
          bctx.fill();
          bctx.stroke();
        }
      };
      drawCliffMass([
        [[0, 0], [1600, 0], [1600, 210], [960, 320], [640, 320], [0, 210]],
        [[0, 0], [1600, 0], [1600, 145], [930, 250], [670, 250], [0, 145]],
        [[180, 0], [1420, 0], [1340, 95], [900, 180], [700, 180], [260, 95]]
      ]);
      drawCliffMass([
        [[0, 1000], [1600, 1000], [1600, 790], [960, 680], [640, 680], [0, 790]],
        [[0, 1000], [1600, 1000], [1600, 855], [930, 750], [670, 750], [0, 855]],
        [[180, 1000], [1420, 1000], [1340, 905], [900, 820], [700, 820], [260, 905]]
      ]);

      // Alpine scree boulders & NW-lit snowdrifts along cliff ridges
      bctx.fillStyle = 'rgba(222, 232, 242, 0.22)';
      for (let i = 0; i < 24; i++) {
        const bx = 90 + ((i * 137) % 1420);
        const by = i % 2 === 0 ? (95 + (i % 5) * 32) : (720 + (i % 5) * 42);
        bctx.beginPath();
        bctx.ellipse(bx, by, 14 + (i % 3) * 8, 6 + (i % 2) * 3, (i % 4) * 0.4, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.fillStyle = '#5c6370';
      for (let i = 0; i < 18; i++) {
        const rx = 120 + ((i * 199) % 1360);
        const ry = i % 2 === 0 ? 290 + (i % 4) * 12 : 695 - (i % 4) * 10;
        bctx.beginPath();
        bctx.arc(rx, ry, 5 + (i % 4) * 2, 0, Math.PI * 2);
        bctx.fill();
      }
    } else if (type === 'walled_siege') {
      // Sapping trench & outer curtain wall with two (or three when walls < 55%) rubble breaches
      bctx.fillStyle = 'rgba(26, 22, 18, 0.72)';
      bctx.fillRect(872, 195, 42, 610);

      // Sapper gabion cover line (+25% missile cover) when timber siege-works >= 60%
      if (this.siegeContext?.gabionCoverActive) {
        bctx.fillStyle = '#6c4d2f';
        bctx.strokeStyle = '#2d1e12';
        bctx.lineWidth = 2;
        for (let gy = 325; gy <= 665; gy += 36) {
          bctx.fillRect(796, gy, 24, 24);
          bctx.strokeRect(796, gy, 24, 24);
        }
      }

      // Curtain wall segments at col 24 (x = 960)
      const centralOpen = Boolean(this.siegeContext?.centralBreachOpen);
      const wallSegments = centralOpen
        ? [[0, 280], [400, 440], [560, 600], [720, 1000]]
        : [[0, 280], [400, 600], [720, 1000]];
      for (const [y0, y1] of wallSegments) {
        bctx.fillStyle = '#555a64';
        bctx.strokeStyle = '#1b1e24';
        bctx.lineWidth = 3;
        bctx.fillRect(942, y0, 44, y1 - y0);
        bctx.strokeRect(942, y0, 44, y1 - y0);
        // Crenellations
        bctx.fillStyle = '#737985';
        for (let cy = y0 + 10; cy < y1 - 16; cy += 28) {
          bctx.fillRect(938, cy, 14, 16);
        }
      }
      // Rubble breaches (including 3rd central breach when wallIntegrityPct < 55%)
      const breachYs = centralOpen ? [340, 500, 660] : [340, 660];
      for (const by of breachYs) {
        bctx.fillStyle = '#686257';
        for (let k = 0; k < 14; k++) {
          bctx.beginPath();
          bctx.arc(955 + (k % 4) * 10 - 15, by + (k % 5) * 14 - 28, 11, 0, Math.PI * 2);
          bctx.fill();
        }
      }
    } else {
      // Valedorn open meadow with painted woodland copses (soft drop shadows + layered canopies)
      const copses = [
        [620, 220, 95], [580, 250, 70], [660, 255, 75],
        [940, 740, 95], [900, 770, 75], [980, 760, 75]
      ];
      for (const [cx, cy, r] of copses) {
        bctx.fillStyle = 'rgba(10, 14, 12, 0.38)';
        bctx.beginPath();
        bctx.arc(cx + 12, cy + 12, r, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = '#1f3a27';
        bctx.strokeStyle = '#33593d';
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.arc(cx, cy, r, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();
      }
    }

    // Dark prestige war-table perimeter vignette + double engraved brass frame border
    const vig = bctx.createRadialGradient(
      BATTLE_W * 0.5, BATTLE_H * 0.5, BATTLE_H * 0.36,
      BATTLE_W * 0.5, BATTLE_H * 0.5, BATTLE_W * 0.62
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(6, 8, 12, 0.36)');
    bctx.fillStyle = vig;
    bctx.fillRect(0, 0, BATTLE_W, BATTLE_H);

    bctx.strokeStyle = 'rgba(212, 179, 110, 0.42)';
    bctx.lineWidth = 4;
    bctx.strokeRect(6, 6, BATTLE_W - 12, BATTLE_H - 12);
    bctx.strokeStyle = 'rgba(212, 179, 110, 0.16)';
    bctx.lineWidth = 1.5;
    bctx.strokeRect(14, 14, BATTLE_W - 28, BATTLE_H - 28);
  }

  spawnInitialForces() {
    const s = this.playerStrength;
    const inf1 = s <= 0 ? 0 : Math.round(s * 0.30);
    const inf2 = s <= 0 ? 0 : Math.round(s * 0.28);
    const cav  = s <= 0 ? 0 : Math.round(s * 0.20);
    const arch = s <= 0 ? 0 : Math.max(0, s - inf1 - inf2 - cav);

    const mods = this.skillModifiers || {};
    const cc = this.campaignContext || {};
    const fatigue = cc.operationalFatigue ?? 0;
    const durability = cc.equipmentDurability ?? 100;
    const hungryDays = cc.daysWithoutSupply ?? 0;
    const winterStorm = Boolean(cc.weather?.isWinter);
    const outfit = cc.activeOutfit || 'winter_cloak';

    const kitArmorMult = 0.78 + 0.22 * (durability / 100);
    const outfitDefBonus = outfit === 'war_harness' ? 1.12 : 1.0;
    const outfitSpdBonus = outfit === 'war_harness' ? 0.94 : 1.0;
    const winterPen = (winterStorm && outfit !== 'winter_cloak') ? 1.0 : 0.35;
    const winterSpeedMult = winterStorm ? (1 - 0.08 * winterPen) : 1.0;

    const startStamina = Math.max(42, Math.min(100, Math.round(100 - fatigue * 0.55 - (winterStorm ? 6 * winterPen : 0))));
    const supplyMoralePenalty = Math.min(24, hungryDays * 4);
    const fatigueSpeedMult = fatigue > 50 ? Math.max(0.85, 1 - (fatigue - 50) * 0.003) : 1.0;

    const atkMult = 1 + Math.min(0.30, (mods.personalProwess || 0) * 0.012) + (outfit === 'war_harness' ? 0.08 : 0);
    const defMult = (1 + Math.min(0.35, (mods.tacticalDefensePct || 0) / 100)) * kitArmorMult * outfitDefBonus;
    const spdMult = (1 + Math.min(0.25, (mods.marchSpeedPct || 0) / 100)) * outfitSpdBonus * winterSpeedMult * fatigueSpeedMult;
    // Eldar's peak leadership/composure/courage steadies the line modestly; this
    // does not prevent casualties, fatigue, equipment wear or supply attrition.
    const commanderMoraleBonus = this.commanderAttributes
      ? Math.min(3, Math.max(0, Math.round((Number(this.commanderAttributes.leadership || 0)
        + Number(this.commanderAttributes.composure || 0)
        + Number(this.commanderAttributes.courage || 0)) / 100)))
      : 0;
    const moraleBonus = Math.min(12, Math.round((mods.bannerMoralePct || 0) * 0.45))
      + commanderMoraleBonus - supplyMoralePenalty;
    const arrowsAvailable = Math.max(0, Number(cc.arrowsStock ?? 18000));
    const startAmmo = arrowsAvailable <= 0
      ? 0
      : Math.max(4, Math.round((hungryDays > 0 ? 19 : 24) * Math.min(1, arrowsAvailable / 6000)));

    const gabionDefMult = this.siegeContext?.gabionCoverActive ? 1.25 : 1.0;
    const playerUnits = [
      this.makeUnit({
        id: 'p_1', side: 'player', division: 1, name: '1st Ironwatch Shieldwall',
        type: 'infantry', men: inf1, x: 420, y: 430, facing: 0,
        formation: 'shieldwall', attack: Math.round(26 * atkMult), defense: Math.round(30 * defMult * gabionDefMult), speed: Math.round(58 * spdMult), morale: Math.max(36, Math.min(100, 96 + moraleBonus)), stamina: startStamina
      }),
      this.makeUnit({
        id: 'p_2', side: 'player', division: 2, name: this.togrulBattleAvailability.available ? '2nd Nightfall Breach · Toğrul Garamov attached' : '2nd Nightfall Breach',
        type: 'heavy_infantry', men: inf2, x: 420, y: 570, facing: 0,
        ...(this.togrulBattleAvailability.available ? { namedChampionId: TOGRUL_GARAMOV_CANON.id, namedChampionPortrait: TOGRUL_GARAMOV_PORTRAIT, namedChampionRosterExcluded: true } : {}),
        formation: 'close', attack: Math.round(32 * atkMult), defense: Math.round(26 * defMult * gabionDefMult), speed: Math.round(56 * spdMult), morale: Math.max(36, Math.min(100, 96 + moraleBonus)), stamina: startStamina
      }),
      this.makeUnit({
        id: 'p_3', side: 'player', division: 3, name: '3rd Ravenshield Lancers',
        type: 'cavalry', men: cav, x: 340, y: 310, facing: 0,
        formation: 'close', attack: Math.round(34 * atkMult), defense: Math.round(20 * defMult), speed: Math.round(108 * spdMult), morale: Math.max(34, Math.min(100, 94 + moraleBonus)), stamina: startStamina
      }),
      this.makeUnit({
        id: 'p_4', side: 'player', division: 4, name: '4th Frostbow Archers',
        type: 'archers', men: arch, x: 290, y: 500, facing: 0,
        formation: 'loose', attack: Math.round(24 * atkMult), defense: Math.round(12 * defMult * gabionDefMult), speed: Math.round(62 * spdMult), morale: Math.max(34, Math.min(100, 92 + moraleBonus)), stamina: startStamina, ammo: startAmmo, maxAmmo: 24, fireAtWill: true
      })
    ];

    const enemyBase = Math.round(s * (this.scenario.enemyCountScale || 1.6));
    const enemyInfantry = Math.round(enemyBase * this.enemyComposition.infantry);
    const enemyHeavy = Math.round(enemyBase * this.enemyComposition.heavyInfantry);
    const enemyCavalry = Math.round(enemyBase * this.enemyComposition.cavalry);
    const enemyArchers = Math.max(0, enemyBase - enemyInfantry - enemyHeavy - enemyCavalry);
    const supplyMult = this.enemyEncircled ? 0.55 : 1.0;
    const baseEnemyMorale = this.enemyEncircled ? 56 : 84;
    const starvingMult = this.siegeContext?.starvingDefenders ? 0.70 : 1.0;
    const siegeMoraleBlend = this.siegeContext?.defenderMoralePct != null
      ? Math.min(baseEnemyMorale, Math.round(this.siegeContext.defenderMoralePct))
      : baseEnemyMorale;
    const startMorale = Math.max(24, Math.round(siegeMoraleBlend * starvingMult));

    const enemyPrefix = this.battleEnemyName ? `${this.battleEnemyName} · ` : 'Enemy ';
    const enemyUnits = [
      this.makeUnit({
        id: 'e_1', side: 'enemy', division: 1, name: `${enemyPrefix}Spear Frontline`,
        type: 'infantry', policy: 'shield_front', men: enemyInfantry, x: 1120, y: 450, facing: Math.PI,
        formation: 'shieldwall', attack: Math.round(16 * supplyMult), defense: Math.round(18 * supplyMult), speed: 48, morale: startMorale, stamina: (this.enemyEncircled || this.siegeContext?.starvingDefenders) ? 64 : 95
      }),
      this.makeUnit({
        id: 'e_2', side: 'enemy', division: 2, name: `${enemyPrefix}Assault Column`,
        type: 'heavy_infantry', policy: 'charger', men: enemyHeavy, x: 1120, y: 565, facing: Math.PI,
        formation: 'close', attack: Math.round(19 * supplyMult), defense: Math.round(15 * supplyMult), speed: 50, morale: startMorale, stamina: (this.enemyEncircled || this.siegeContext?.starvingDefenders) ? 62 : 95
      }),
      this.makeUnit({
        id: 'e_3', side: 'enemy', division: 3, name: `${enemyPrefix}Outrider Flankers`,
        type: 'cavalry', policy: 'flanker', men: enemyCavalry, x: 1200, y: 290, facing: Math.PI,
        formation: 'close', attack: Math.round(20 * supplyMult), defense: Math.round(13 * supplyMult), speed: 94, morale: Math.max(20, startMorale - 4), stamina: (this.enemyEncircled || this.siegeContext?.starvingDefenders) ? 60 : 95
      }),
      this.makeUnit({
        id: 'e_4', side: 'enemy', division: 4, name: `${enemyPrefix}Crossbow Skirmishers`,
        type: 'archers', policy: 'kiter', men: enemyArchers, x: 1260, y: 505, facing: Math.PI,
        formation: 'loose', attack: Math.round(15 * supplyMult), defense: Math.round(9 * supplyMult), speed: 54, morale: Math.max(20, startMorale - 6), stamina: (this.enemyEncircled || this.siegeContext?.starvingDefenders) ? 62 : 95, ammo: 18, maxAmmo: 18, fireAtWill: true
      })
    ];

    return [...playerUnits, ...enemyUnits];
  }

  makeUnit(cfg) {
    const isTogrulAttachment = cfg.namedChampionId === TOGRUL_GARAMOV_CANON.id;
    const contribution = isTogrulAttachment ? TOGRUL_GARAMOV_CANON.militaryRole.formationContribution : null;
    const attack = Number(cfg.attack) || 0;
    const defense = Number(cfg.defense) || 0;
    const morale = Number(cfg.morale) || 0;
    return {
      ...cfg,
      attack: contribution ? Math.round(attack * (1 + contribution.attackBonusPct / 100)) : attack,
      defense: contribution ? Math.round(defense * (1 + contribution.defenseBonusPct / 100)) : defense,
      morale: contribution ? Math.min(100, morale + contribution.moraleBonus) : morale,
      namedChampionContribution: contribution ? { ...contribution } : null,
      maxMen: cfg.men,
      order: 'hold',
      targetX: cfg.x,
      targetY: cfg.y,
      routed: false,
      koTimer: 0,
      hitFlash: 0,
      attackCooldown: 0,
      rangedCooldown: 0,
      fireAtWill: cfg.fireAtWill ?? false,
      ammo: cfg.ammo ?? 0,
      maxAmmo: cfg.maxAmmo ?? 0
    };
  }

  startBattle() {
    if (this.phase !== 'deployment') return;
    this.phase = 'active';
    this.paused = false;
    this._replayFrames = [captureTacticalReplayFrame(this.units, 0, BATTLE_W, BATTLE_H)];
    this._lastReplaySampleSec = 0;
    this.battleLog.unshift('War-horns sound! Battle engaged — use 0–4 to pick divisions and F1–F9 for orders.');
  }

  selectDivision(divNum) {
    this.selectedDivision = divNum;
    this.selectedUnitIds = null;
  }

  setBattleSpeed(mult) {
    const allowed = [0.5, 1, 2];
    const num = Number(mult);
    this.speedMult = allowed.includes(num) ? num : 1;
    return this.speedMult;
  }

  _getSelectedPlayerUnits() {
    return this.units.filter(u => {
      if (u.side !== 'player' || u.routed || u.men <= 0) return false;
      if (this.selectedUnitIds && this.selectedUnitIds.size > 0) {
        return this.selectedUnitIds.has(u.id);
      }
      return this.selectedDivision === 0 || u.division === this.selectedDivision;
    });
  }

  selectUnitsInBox(x0, y0, x1, y1) {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const picked = this.units.filter(u => u.side === 'player' && !u.routed && u.men > 0 && u.x >= minX && u.x <= maxX && u.y >= minY && u.y <= maxY);
    if (picked.length > 0) {
      this.selectedUnitIds = new Set(picked.map(u => u.id));
      this.selectedDivision = picked.length === 1 ? picked[0].division : 0;
      return picked.length;
    }
    return 0;
  }

  trySelectUnitAt(worldX, worldY) {
    for (const u of this.units) {
      if (u.side !== 'player' || u.routed || u.men <= 0) continue;
      if (Math.hypot(u.x - worldX, u.y - worldY) <= 38) {
        this.selectedDivision = u.division;
        this.selectedUnitIds = new Set([u.id]);
        return u;
      }
    }
    return null;
  }

  issueOrder(orderKey) {
    const targets = this._getSelectedPlayerUnits();
    if (!targets.length) return null;

    let desc = '';
    for (const u of targets) {
      if (orderKey === 'F1') { u.order = 'hold'; u.targetX = u.x; u.targetY = u.y; desc = 'Hold Position'; }
      else if (orderKey === 'F2') { u.order = 'follow'; desc = 'Follow Commander (Advance Center)'; }
      else if (orderKey === 'F3') { u.order = 'charge'; desc = 'Charge!'; }
      else if (orderKey === 'F4') { u.order = 'retreat'; u.targetX = 180; u.targetY = u.y; desc = 'Tactical Fall Back to Supply Wagon'; }
      else if (orderKey === 'F5') { u.formation = 'shieldwall'; desc = 'Form Shieldwall (+65% Defence)'; }
      else if (orderKey === 'F6') { u.formation = 'loose'; desc = 'Spread to Loose Order (-45% Arrow Damage)'; }
      else if (orderKey === 'F7') { u.formation = 'square'; desc = 'Form Anti-Cavalry Square'; }
      else if (orderKey === 'F8') { u.fireAtWill = true; desc = 'Fire at Will'; }
      else if (orderKey === 'F9') { u.fireAtWill = false; desc = 'Hold Fire (Conserve Bolts)'; }
    }
    const divLabel = this.selectedDivision === 0 ? 'All Divisions' : `Division ${this.selectedDivision}`;
    const line = `${divLabel}: ${desc}`;
    this.battleLog.unshift(line);
    if (this.battleLog.length > 20) this.battleLog.length = 20;
    return line;
  }

  isPassable(x, y) {
    if (x < 40 || x > BATTLE_W - 40 || y < 40 || y > BATTLE_H - 40) return false;
    const tile = this.getTileAt(x, y);
    return tile !== 2 && tile !== 4;
  }

  findNearestPassableY(x, desiredY) {
    const clampedY = Math.max(60, Math.min(BATTLE_H - 60, desiredY));
    if (this.isPassable(x, clampedY)) return clampedY;
    for (let offset = 20; offset <= 420; offset += 20) {
      if (this.isPassable(x, clampedY - offset)) return clampedY - offset;
      if (this.isPassable(x, clampedY + offset)) return clampedY + offset;
    }
    return BATTLE_H * 0.5;
  }

  moveSelectedTo(worldX, worldY) {
    const clampedX = Math.max(60, Math.min(BATTLE_W - 60, worldX));
    const clampedY = Math.max(60, Math.min(BATTLE_H - 60, worldY));
    const targets = this._getSelectedPlayerUnits();
    targets.forEach((u, idx) => {
      const offsetY = (idx - (targets.length - 1) / 2) * 76;
      const desiredY = Math.max(60, Math.min(BATTLE_H - 60, clampedY + offsetY));
      if (this.phase === 'deployment') {
        const nx = Math.max(60, Math.min(620, clampedX));
        const ny = this.findNearestPassableY(nx, desiredY);
        u.x = nx;
        u.y = ny;
        u.targetX = u.x;
        u.targetY = u.y;
      } else {
        u.order = 'hold';
        u.targetX = clampedX;
        u.targetY = this.findNearestPassableY(clampedX, desiredY);
      }
    });
  }

  getTileAt(x, y) {
    const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / TILE_PX)));
    const r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / TILE_PX)));
    return this.terrain[r * GRID_COLS + c];
  }

  getElevationAt(x, y) {
    if (!this._terrainMasks) {
      this._terrainMasks = buildBattleTerrainElevationCover(this.scenario.terrainType);
    }
    const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / TILE_PX)));
    const r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / TILE_PX)));
    return this._terrainMasks.elevation[r * GRID_COLS + c];
  }

  getCoverAt(x, y) {
    if (!this._terrainMasks) {
      this._terrainMasks = buildBattleTerrainElevationCover(this.scenario.terrainType);
    }
    const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / TILE_PX)));
    const r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / TILE_PX)));
    return this._terrainMasks.cover[r * GRID_COLS + c];
  }

  setBackdropImage(img) {
    this.battlePlateImg = img || null;
  }

  setUnitSpriteLookup(fn) {
    this.unitSpriteLookup = typeof fn === 'function' ? fn : null;
  }

  triggerOfficerCommand(commandId) {
    if (this.phase !== 'active' || this.paused) return { ok: false, reason: 'Battle is not active.' };
    const spec = OFFICER_BATTLEFIELD_COMMANDS[commandId];
    if (!spec) return { ok: false, reason: `Unknown officer command "${commandId}".` };
    const used = this.officerCommandUses[commandId] || 0;
    if (used >= spec.maxUses) return { ok: false, reason: `${spec.officerName}'s command charges are exhausted.` };
    const cd = this.officerCommandCooldowns[commandId] || 0;
    if (cd > 0.01) return { ok: false, reason: `Cooling down (${Math.ceil(cd)}s).` };
    const players = this.units.filter(u => u.side === 'player' && u.men > 0 && !u.routed);
    if (!players.length) return { ok: false, reason: 'No active player units remain.' };

    this.officerCommandUses[commandId] = used + 1;
    this.officerCommandCooldowns[commandId] = spec.cooldownSec;

    if (commandId === 'cedric_shieldwall_lock') {
      for (const u of players) {
        u.formation = 'shieldwall';
        u.bracedSec = Math.max(u.bracedSec || 0, 10.0);
        this.spawnParticle(u.x, u.y - 24, 0, -20, '#9ec9f2', 0.9, 'callout', { text: 'CEDRIC: SHIELDWALL' });
      }
      this.battleLog.unshift(`${spec.officerName} locks the shieldwall (+45% Defense for 10s).`);
    } else if (commandId === 'kael_rally_horns') {
      for (const u of players) {
        u.morale = Math.min(100, (u.morale || 70) + 20);
        this.spawnParticle(u.x, u.y - 24, 0, -24, '#f5d284', 0.9, 'callout', { text: 'KAEL: +20 MORALE' });
      }
      this.battleLog.unshift(`${spec.officerName} sounds the Black Banner horns (+20 Morale).`);
    } else if (commandId === 'aldwin_flank_screen') {
      for (const u of players) {
        u.bracedSec = Math.max(u.bracedSec || 0, 9.0);
        u.flankGuardSec = 9.0;
        this.spawnParticle(u.x, u.y - 24, 0, -20, '#b5e3c2', 0.9, 'callout', { text: 'ALDWIN: FLANK GUARD' });
      }
      this.battleLog.unshift(`${spec.officerName} sets a flank screen (+30% flank defense for 9s).`);
    } else if (commandId === 'torren_ordered_withdrawal') {
      for (const u of players) {
        u.withdrawOrderSec = 8.0;
        u.morale = Math.min(100, (u.morale || 70) + 8);
        this.spawnParticle(u.x, u.y - 24, 0, -20, '#dfd4b8', 0.9, 'callout', { text: 'ORDERED PULLBACK' });
      }
      this.battleLog.unshift(`${spec.officerName} executes a disciplined shield-covered withdrawal.`);
    }
    return { ok: true, command: spec, remainingUses: spec.maxUses - this.officerCommandUses[commandId] };
  }

  /**
   * Generation III — Grounded Officer-Fall & Flank-Break Morale Shock.
   * When a formation drops below 30% strength or suffers an unscreened flank strike,
   * nearby non-braced allied companies absorb morale shock unless shielded by Aldwin's Flank Screen.
   */
  applyFlankAndOfficerShock(targetUnit, isFlanked = false) {
    if (!targetUnit || targetUnit.routed) return { shockedCount: 0, mitigated: false };
    if (isFlanked && (targetUnit.flankGuardSec || 0) > 0) {
      return { shockedCount: 0, mitigated: true, reason: 'Aldwin Flank Screen absorbed the shock.' };
    }
    const lowStrength = targetUnit.maxMen > 0 && (targetUnit.men / targetUnit.maxMen) < 0.30;
    if (!isFlanked && !lowStrength) return { shockedCount: 0, mitigated: false };

    const shockDelta = isFlanked ? 14 : 10;
    targetUnit.morale = Math.max(0, (targetUnit.morale ?? 70) - shockDelta);
    let shockedCount = 1;
    for (const ally of this.units) {
      if (!ally || ally === targetUnit || ally.side !== targetUnit.side || ally.routed || ally.men <= 0) continue;
      const dist = Math.hypot((ally.x || 0) - (targetUnit.x || 0), (ally.y || 0) - (targetUnit.y || 0));
      if (dist <= 220 && (ally.bracedSec || 0) <= 0) {
        ally.morale = Math.max(0, (ally.morale ?? 70) - Math.round(shockDelta * 0.55));
        shockedCount++;
      }
    }
    this.battleLog.unshift(
      isFlanked
        ? `Flank shock struck ${targetUnit.name || 'formation'} (-${shockDelta} morale across ${shockedCount} unit(s))!`
        : `Heavy officer casualties shook ${targetUnit.name || 'formation'} (-${shockDelta} morale)!`
    );
    return { shockedCount, mitigated: false, shockDelta };
  }

  getAbilityStates() {
    return Object.values(this.abilities).map(a => ({ ...a, ready: a.cd <= 0.01 }));
  }

  triggerAbility(abilityId) {
    if (this.phase !== 'active' || this.paused) return false;
    const ab = this.abilities[abilityId];
    if (!ab || ab.cd > 0.01) return false;
    const players = this.units.filter(u => u.side === 'player' && u.men > 0 && !u.routed);
    if (!players.length) return false;
    ab.cd = ab.maxCd;

    if (abilityId === 'rally') {
      for (const u of players) {
        u.morale = Math.min(100, u.morale + 22);
        this.spawnParticle(u.x, u.y - 22, 0, -24, '#f5d284', 0.9, 'callout', { text: '+22 MORALE' });
      }
      this.battleLog.unshift('Black Banner Rally sounded! All divisions regain +22 Morale.');
    } else if (abilityId === 'brace') {
      for (const u of players) {
        u.bracedSec = 8.0;
        this.spawnParticle(u.x, u.y - 22, 0, -22, '#9ec9f2', 0.9, 'callout', { text: 'BRACED +45% DEF' });
      }
      this.battleLog.unshift('Ironwatch Brace ordered! Shieldwalls lock spears (+45% Defense for 8s).');
    } else if (abilityId === 'volley') {
      const enemies = this.units.filter(u => u.side === 'enemy' && u.men > 0 && !u.routed);
      for (const u of players) {
        if (u.type === 'archers' && enemies.length && u.ammo > 0) {
          u.rangedCooldown = 0;
          const target = enemies.reduce((best, e) =>
            Math.hypot(e.x - u.x, e.y - u.y) < Math.hypot(best.x - u.x, best.y - u.y) ? e : best, enemies[0]);
          const kills = Math.max(2, Math.round(u.men * 0.075 * (u.attack / Math.max(8, target.defense))));
          this.applyCasualties(target, kills, true);
          u.ammo = Math.max(0, u.ammo - 1);
          this.arrowsFiredPlayer = (this.arrowsFiredPlayer || 0) + Math.max(1, Math.round(u.men));
          this.spawnParticle(u.x, u.y, 0, 0, '#ffe49e', 0.65, 'volley_arc', { sx: u.x, sy: u.y, tx: target.x, ty: target.y });
          this.spawnParticle(u.x, u.y - 24, 0, -22, '#ffe49e', 0.9, 'callout', { text: 'BOLT STORM!' });
        }
      }
      this.battleLog.unshift('Frostbow Bolt Storm loosed at maximum draw!');
    } else if (abilityId === 'wedge') {
      for (const u of players) {
        u.wedgeSec = 7.0;
        this.spawnParticle(u.x, u.y - 22, 0, -24, '#e8a472', 0.9, 'callout', { text: 'WEDGE CHARGE!' });
      }
      this.shakeTrauma = Math.min(0.65, this.shakeTrauma + 0.18);
      this.battleLog.unshift('Ravenshield Wedge ordered! Charge speed & shock impact surged for 7s.');
    } else if (abilityId === 'sapper_charge') {
      // Open the central curtain wall breach immediately and shock wall defenders
      if (this.terrain && this.scenario.terrainType === 'walled_siege') {
        for (let r = 11; r <= 13; r++) {
          this.terrain[r * GRID_COLS + 24] = 0;
        }
        if (this.siegeContext) this.siegeContext.centralBreachOpen = true;
        if (this.backdropCanvas) this.bakePaintedBattlefield();
      }
      const enemies = this.units.filter(u => u.side === 'enemy' && u.men > 0 && !u.routed);
      for (const e of enemies) {
        if (Math.hypot(e.x - 960, e.y - 500) <= 320) {
          const blastKills = Math.max(3, Math.round(e.men * 0.12));
          this.applyCasualties(e, blastKills, true);
          e.morale = Math.max(10, e.morale - 18);
          this.spawnParticle(e.x, e.y - 22, 0, -24, '#f29f6d', 0.95, 'callout', { text: 'BREACH SHOCK -18' });
        }
      }
      for (let k = 0; k < 14; k++) {
        this.spawnParticle(960, 500, (Math.cos(k * 0.45) * 140), (Math.sin(k * 0.45) * 140), '#f4b56a', 0.75, 'spark');
      }
      this.shakeTrauma = Math.min(0.85, this.shakeTrauma + 0.35);
      this.battleLog.unshift('5th Sappers detonated breaching charges along the central curtain wall — breach open & defenders shaken!');
    }
    return true;
  }

  spawnParticle(x, y, vx, vy, color, maxLife = 0.45, kind = 'spark', extra = {}) {
    const p = this.particlePool[this.particleHead];
    this.particleHead = (this.particleHead + 1) % this.particlePool.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.sx = extra.sx ?? x;
    p.sy = extra.sy ?? y;
    p.tx = extra.tx ?? x;
    p.ty = extra.ty ?? y;
    p.vx = vx;
    p.vy = vy;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = kind;
    p.text = extra.text || '';
  }

  step(rawDt) {
    const clampedDt = Math.min(0.25, Math.max(0, Number(rawDt) || 0)) * (this.speedMult || 1);
    if (clampedDt <= 0) return;
    this._accumulatedMicros = (this._accumulatedMicros || 0) + Math.round(clampedDt * 1000000);
    while (this._accumulatedMicros >= FIXED_STEP_MICROS) {
      this._accumulatedMicros -= FIXED_STEP_MICROS;
      this._stepFixed(FIXED_STEP_DT);
      if (this.phase === 'victory' || this.phase === 'defeat') {
        break;
      }
    }
  }

  _stepFixed(dt) {
    // Pause & non-active phase freeze: never drain cooldowns, buffs, or elapsed ticks while paused!
    if (this.phase !== 'active' || this.paused) return;

    this.fixedStepsExecuted = (this.fixedStepsExecuted || 0) + 1;

    // Deterministic, zero-GC ambient battlefield particles (snow drift, fen mist, siege brazier embers/smoke, dust)
    if (this.fixedStepsExecuted % 4 === 0) {
      const terr = this.scenario?.terrainType || 'open_field';
      const step = this.fixedStepsExecuted;
      const rx = ((step * 397) % 1520) + 40;
      const ry = ((step * 613) % 920) + 40;
      if (terr === 'frostgate_pass' || terr === 'mountain_pass' || this.campaignContext?.weather?.isWinter) {
        this.spawnParticle(rx, (ry % 480) + 10, 48, 34, 'rgba(226, 236, 248, 0.52)', 2.4, 'snow');
      } else if (terr === 'blackfen_bridge' || terr === 'marsh_river') {
        this.spawnParticle(720 + ((step * 79) % 160), ry, 10, -7, 'rgba(182, 206, 202, 0.30)', 2.6, 'mist');
      } else if (terr === 'walled_siege') {
        const braziers = [[260, 210], [260, 790], [960, 340], [960, 660]];
        const [bx, by] = braziers[(step >> 2) % braziers.length];
        this.spawnParticle(bx + Math.sin(step) * 8, by, -8 + Math.cos(step) * 6, -34, 'rgba(248, 162, 72, 0.72)', 1.05, 'ember');
        if (step % 8 === 0) {
          this.spawnParticle(bx, by - 6, -12, -22, 'rgba(62, 58, 54, 0.36)', 2.1, 'smoke');
        }
      } else if (step % 8 === 0) {
        this.spawnParticle(rx, ry, 24, -4, 'rgba(218, 202, 162, 0.28)', 2.2, 'dust');
      }
    }

    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
    for (const p of this.particlePool) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }
    for (const ab of Object.values(this.abilities)) {
      if (ab.cd > 0) ab.cd = Math.max(0, ab.cd - dt);
    }
    for (const u of this.units) {
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
      if (u.bracedSec > 0) u.bracedSec = Math.max(0, u.bracedSec - dt);
      if (u.wedgeSec > 0) u.wedgeSec = Math.max(0, u.wedgeSec - dt);
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    this.elapsedSec = Math.round((this.elapsedSec + dt) * 10000) / 10000;

    for (const u of this.units) {
      if (u.men <= 0) continue;
      if (u.routed) {
        const fleeX = u.side === 'player' ? 40 : BATTLE_W - 40;
        const dx = fleeX - u.x;
        const stepX = Math.max(40, Math.min(BATTLE_W - 40, u.x + Math.sign(dx) * u.speed * 1.15 * dt));
        if (this.isPassable(stepX, u.y)) {
          u.x = stepX;
        }
        u.facing = u.side === 'player' ? Math.PI : 0;
        continue;
      }

      if (u.side === 'player' && u.maxAmmo > 0 && u.ammo <= Math.floor(u.maxAmmo * 0.5) && this.supplyWagon.stockLeft > 0) {
        if (Math.hypot(u.x - this.supplyWagon.x, u.y - this.supplyWagon.y) < 130) {
          const missingVolleys = Math.max(1, u.maxAmmo - u.ammo);
          const arrowsPerVolley = Math.max(10, Math.min(80, Math.round(u.men || 25)));
          const neededArrows = missingVolleys * arrowsPerVolley;
          const drawnArrows = Math.min(this.supplyWagon.stockLeft, neededArrows);
          const volleysRestored = Math.max(1, Math.min(missingVolleys, Math.ceil(drawnArrows / arrowsPerVolley)));
          u.ammo = Math.min(u.maxAmmo, u.ammo + volleysRestored);
          this.supplyWagon.stockLeft = Math.max(0, this.supplyWagon.stockLeft - drawnArrows);
          this.battleLog.unshift(`${u.name} restocked ${drawnArrows} arrows (+${volleysRestored} volleys) at the Rear Supply Wagon.`);
        }
      }

      const enemies = this.units.filter(o => o.side !== u.side && o.men > 0 && !o.routed);
      if (!enemies.length) continue;

      let nearest = enemies[0];
      let nearestDist = Math.hypot(nearest.x - u.x, nearest.y - u.y);
      for (let i = 1; i < enemies.length; i++) {
        const d = Math.hypot(enemies[i].x - u.x, enemies[i].y - u.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = enemies[i];
        }
      }

      let goalX = u.targetX;
      let goalY = u.targetY;
      if (u.side === 'enemy') {
        const tType = this.scenario.terrainType;
        if (u.policy === 'kiter') {
          if (nearestDist < 230) {
            goalX = Math.min(BATTLE_W - 80, u.x + 140);
            goalY = this.findNearestPassableY(goalX, u.y);
          } else if (nearestDist > 380) {
            goalX = Math.min(BATTLE_W - 80, nearest.x + 280);
            goalY = this.findNearestPassableY(goalX, nearest.y);
          } else {
            goalX = u.x;
            goalY = u.y;
          }
        } else if (u.policy === 'flanker') {
          // On river/bridge or narrow pass maps, cross chokepoint before sweeping onto exposed player archers
          const exposedArchers = enemies.find(e => e.type === 'archers') || nearest;
          if (tType === 'blackfen_bridge' && u.x > 740) {
            goalX = 720;
            goalY = 500;
          } else if (tType === 'walled_siege' && u.x > 960) {
            goalX = 920;
            goalY = u.y < 500 ? 340 : 660;
          } else {
            const flankTarget = exposedArchers;
            const flankDist = Math.hypot(flankTarget.x - u.x, flankTarget.y - u.y);
            const rawFlankY = flankTarget.y < 500 ? Math.min(860, flankTarget.y + 180) : Math.max(140, flankTarget.y - 180);
            goalX = flankDist > 210 ? Math.max(80, flankTarget.x - 40) : flankTarget.x;
            goalY = flankDist > 210 ? this.findNearestPassableY(goalX, rawFlankY) : flankTarget.y;
          }
        } else if (u.policy === 'shield_front') {
          // Adapt formation to counter charging cavalry when threatened, and hold pass/bridgeheads cleanly
          const closeCav = enemies.find(e => e.type === 'cavalry' && Math.hypot(e.x - u.x, e.y - u.y) < 135);
          u.formation = closeCav ? 'square' : 'shieldwall';
          if (tType === 'frostgate_pass' && u.x > 880 && nearest.x < 700) {
            goalX = 820;
            goalY = Math.max(360, Math.min(640, nearest.y));
          } else if (tType === 'blackfen_bridge' && u.x > 800 && nearest.x < 680) {
            goalX = 780;
            goalY = 500;
          } else {
            goalX = Math.max(660, nearest.x + 20);
            goalY = this.findNearestPassableY(goalX, nearest.y);
          }
        } else {
          goalX = nearest.x;
          goalY = nearest.y;
        }
      } else {
        if (u.order === 'charge') {
          goalX = nearest.x;
          goalY = nearest.y;
        } else if (u.order === 'follow') {
          goalX = 790;
          goalY = 480 + (u.division - 2) * 58;
        }
      }

      const dx = goalX - u.x;
      const dy = goalY - u.y;
      const dist = Math.hypot(dx, dy);
      const form = FORMATIONS[u.formation] || FORMATIONS.close;
      const curTile = this.getTileAt(u.x, u.y);
      const terrainSpeedMult = curTile === 1 ? 0.48 : curTile === 3 ? 0.95 : curTile === 5 ? 0.78 : 1.0;

      if (dist > 6) {
        const wedgeSpeedMult = u.wedgeSec > 0 ? 1.45 : 1.0;
        const vx = (dx / dist) * u.speed * form.speedMult * terrainSpeedMult * wedgeSpeedMult;
        const vy = (dy / dist) * u.speed * form.speedMult * terrainSpeedMult * wedgeSpeedMult;
        const nextX = Math.max(40, Math.min(BATTLE_W - 40, u.x + vx * dt));
        const nextY = Math.max(40, Math.min(BATTLE_H - 40, u.y + vy * dt));
        if (this.isPassable(nextX, nextY)) {
          u.x = nextX;
          u.y = nextY;
          u.facing = Math.atan2(vy, vx);
          u.stamina = Math.max(15, u.stamina - dt * 1.1);
          if ((u.type === 'cavalry' || u.wedgeSec > 0) && Math.floor(this.elapsedSec * 12) % 3 === 0) {
            this.spawnParticle(u.x - Math.cos(u.facing) * 18, u.y - Math.sin(u.facing) * 18, -vx * 0.15, -vy * 0.15, 'rgba(186, 174, 146, 0.45)', 0.45, 'dust');
          }
        } else {
          const steerY = this.scenario.terrainType === 'walled_siege'
            ? (u.y < 500 ? 340 : 660)
            : 500;
          const candY = Math.max(40, Math.min(BATTLE_H - 40, u.y + Math.sign(steerY - u.y) * u.speed * 0.7 * dt));
          if (this.isPassable(u.x, candY)) {
            u.y = candY;
          }
        }
      } else {
        u.facing = Math.atan2(nearest.y - u.y, nearest.x - u.x);
        u.stamina = Math.min(100, u.stamina + dt * 2.5);
      }

      // Parabolic Ranged Volley (respects loose-order dodge, woodland cover tile 5, weather windPenalty, and bridge elevation)
      if (u.rangedCooldown > 0) u.rangedCooldown -= dt;
      const windPen = Number(this.campaignContext?.weather?.windPenalty ?? 0);
      const bridgeElevRangeMult = curTile === 3 ? 1.08 : 1.0;
      const effectiveMissileRange = Math.round(420 * Math.max(0.65, 1 - windPen * 0.35) * bridgeElevRangeMult);
      if (u.type === 'archers' && u.fireAtWill && u.ammo > 0 && nearestDist <= effectiveMissileRange && nearestDist > 55 && u.rangedCooldown <= 0) {
        u.rangedCooldown = 2.1;
        u.ammo = Math.max(0, u.ammo - 1);
        if (u.side === 'player') {
          this.arrowsFiredPlayer = (this.arrowsFiredPlayer || 0) + Math.max(1, Math.round(u.men));
        } else {
          this.arrowsFiredEnemy = (this.arrowsFiredEnemy || 0) + Math.max(1, Math.round(u.men));
        }
        const targetForm = FORMATIONS[nearest.formation] || FORMATIONS.close;
        const dodge = targetForm.rangedDodge || 0;
        const terrainMods = computeTerrainCombatModifiers(
          this.getElevationAt(u.x, u.y),
          this.getElevationAt(nearest.x, nearest.y),
          this.getCoverAt(nearest.x, nearest.y)
        );
        const windAccMult = Math.max(0.55, 1 - windPen * 0.45);
        const staminaAccMult = 0.75 + 0.25 * ((u.stamina ?? 100) / 100);
        const rawKills = Math.max(1, Math.round((u.men * 0.045 * (u.attack / Math.max(8, nearest.defense))) * (1 - dodge) * terrainMods.missileDamageMult * windAccMult * staminaAccMult));
        this.applyCasualties(nearest, rawKills, u.side === 'player');
        const nowSec = this.elapsedSec || 0;
        if (terrainMods.highGround && (nowSec - (this._terrainCalloutCooldown[u.id] ?? -9)) >= 3.0) {
          this._terrainCalloutCooldown[u.id] = nowSec;
          this.spawnParticle(u.x, u.y - 34, 0, -22, '#f3d284', 0.85, 'callout', { text: 'HIGH GROUND +15%' });
        } else if (terrainMods.coverActive && (nowSec - (this._terrainCalloutCooldown[nearest.id] ?? -9)) >= 3.0) {
          this._terrainCalloutCooldown[nearest.id] = nowSec;
          this.spawnParticle(nearest.x, nearest.y - 34, 0, -22, '#8ed3a8', 0.85, 'callout', { text: 'COVER -30%' });
        }
        this.emitBattleSound('volley', u.x);
        this.spawnParticle(u.x, u.y, 0, 0, '#f3e1b6', 0.55, 'volley_arc', {
          sx: u.x, sy: u.y, tx: nearest.x, ty: nearest.y
        });
        if (this.battleMarks.length < 80) {
          const markSeed = this.battleMarks.length * 37 + Math.round(u.x) * 13 + Math.round(nearest.y) * 7 + Math.round(this.elapsedSec * 10);
          const jx = (((markSeed * 1103515245 + 12345) & 0x7fffffff) % 100) / 100 - 0.5;
          const jy = (((markSeed * 214013 + 2531011) & 0x7fffffff) % 100) / 100 - 0.5;
          this.battleMarks.push({ x: nearest.x + jx * 32, y: nearest.y + jy * 24, angle: Math.atan2(nearest.y - u.y, nearest.x - u.x) });
        }
      }

      // Melee Clash (directional Flanking & Rear-Attack Morale Shock + Cavalry Charge + Bridge/Mud/Formation Flank Exposure)
      if (u.attackCooldown > 0) u.attackCooldown -= dt;
      if (nearestDist <= 56 && u.attackCooldown <= 0) {
        u.attackCooldown = 0.85;
        const myForm = FORMATIONS[u.formation] || FORMATIONS.close;
        const enForm = FORMATIONS[nearest.formation] || FORMATIONS.close;
        const staminaMult = 0.65 + 0.35 * (u.stamina / 100);
        const antiCavBonus = (nearest.type === 'cavalry' && myForm.antiCav) ? myForm.antiCav : 1.0;
        const cavChargeBonus = (u.type === 'cavalry' && dist > 10 && nearest.formation !== 'square' && !(nearest.bracedSec > 0)) ? 1.25 : 1.0;
        const wedgeAtk = u.wedgeSec > 0 ? 1.35 : 1.0;
        const bracedDef = nearest.bracedSec > 0 ? (1.45 * (u.type === 'cavalry' ? 1.35 : 1.0)) : 1.0;
        const targetTile = this.getTileAt(nearest.x, nearest.y);
        const targetTerrainDef = targetTile === 1 ? 0.82 : (targetTile === 3 ? (nearest.formation === 'shieldwall' ? 1.18 : 1.10) : 1.0);

        // Flanking check: compare attacker position angle against defender's facing vector, modulated by enForm.flankExposureMult
        const angToAtk = Math.atan2(u.y - nearest.y, u.x - nearest.x);
        const facingDot = Math.cos(angToAtk - nearest.facing);
        const flankExp = Number(enForm.flankExposureMult ?? 1.0);
        let flankMult = 1.0;
        let extraMoraleShock = 0;
        if (facingDot < -0.55) {
          flankMult = 1 + 0.85 * flankExp;
          extraMoraleShock = Math.round(10 * flankExp);
          this.spawnParticle(nearest.x, nearest.y - 36, 0, -24, '#f5c278', 0.8, 'callout', { text: 'REAR SHOCK!' });
        } else if (facingDot < 0.25) {
          flankMult = 1 + 0.40 * flankExp;
          extraMoraleShock = Math.round(5 * flankExp);
          this.spawnParticle(nearest.x, nearest.y - 34, 0, -22, '#f1dfb2', 0.75, 'callout', { text: 'FLANKED!' });
        }

        const terrainMods = computeTerrainCombatModifiers(
          this.getElevationAt(u.x, u.y),
          this.getElevationAt(nearest.x, nearest.y),
          this.getCoverAt(nearest.x, nearest.y)
        );
        const effectiveAtk = u.attack * myForm.chargeMult * staminaMult * antiCavBonus * cavChargeBonus * wedgeAtk * flankMult * terrainMods.meleeDamageMult;
        const effectiveDef = Math.max(8, nearest.defense * enForm.defenseMult * bracedDef * targetTerrainDef);
        const kills = Math.max(1, Math.round((u.men * 0.048) * (effectiveAtk / effectiveDef)));
        this.applyCasualties(nearest, kills, u.side === 'player', extraMoraleShock);
        const nowMeleeSec = this.elapsedSec || 0;
        if (terrainMods.highGround && (nowMeleeSec - (this._terrainCalloutCooldown[u.id] ?? -9)) >= 3.0) {
          this._terrainCalloutCooldown[u.id] = nowMeleeSec;
          this.spawnParticle(u.x, u.y - 36, 0, -22, '#f3d284', 0.85, 'callout', { text: 'HIGH GROUND +15%' });
        }
        this.emitBattleSound(cavChargeBonus > 1.15 ? 'charge' : 'clash', (u.x + nearest.x) * 0.5);
        this.hitstop = 0.032;
        this.shakeTrauma = Math.min(0.65, this.shakeTrauma + 0.22);
        const mx = (u.x + nearest.x) * 0.5;
        const my = (u.y + nearest.y) * 0.5;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          this.spawnParticle(mx, my, Math.cos(a) * 95, Math.sin(a) * 95, '#e8c47a', 0.3, 'spark');
        }
      }
    }

    if ((this.elapsedSec - (this._lastReplaySampleSec || 0)) >= REPLAY_SAMPLE_INTERVAL_SEC && this._replayFrames.length < MAX_REPLAY_FRAMES - 1) {
      this._replayFrames.push(captureTacticalReplayFrame(this.units, this.elapsedSec, BATTLE_W, BATTLE_H));
      this._lastReplaySampleSec = this.elapsedSec;
    }

    const activePlayers = this.units.filter(u => u.side === 'player' && u.men > 0 && !u.routed);
    const activeEnemies = this.units.filter(u => u.side === 'enemy' && u.men > 0 && !u.routed);
    if (activeEnemies.length === 0) {
      this.finishBattle('victory');
    } else if (activePlayers.length === 0) {
      this.finishBattle('defeat');
    }
  }

  emitBattleSound(kind, xPos = BATTLE_W * 0.5) {
    if (typeof this.onSoundEvent !== 'function') return;
    const now = this.elapsedSec || 0;
    const prev = this._lastSoundAt[kind] ?? -9;
    const minInterval = kind === 'clash' ? 0.45 : kind === 'volley' ? 0.65 : 1.1;
    if (now - prev < minInterval) return;
    this._lastSoundAt[kind] = now;
    const pan = Math.max(-0.8, Math.min(0.8, (((Number(xPos) || BATTLE_W * 0.5) / BATTLE_W) * 2 - 1) * 0.8));
    try { this.onSoundEvent(kind, pan); } catch {}
  }

  applyCasualties(target, kills, byPlayer, extraMoraleShock = 0) {
    const actualKills = Math.min(target.men, Math.max(0, kills));
    target.men = Math.max(0, target.men - kills);
    target.hitFlash = 0.11;
    if (actualKills > 0) {
      this.casualtiesByUnitId[target.id] = (this.casualtiesByUnitId[target.id] || 0) + actualKills;
      if (target.side === 'player') {
        const roleKey = target.type || 'infantry';
        this.casualtiesByRole[roleKey] = (this.casualtiesByRole[roleKey] || 0) + actualKills;
      }
    }
    const lossFrac = kills / Math.max(1, target.maxMen);
    target.morale = Math.max(0, target.morale - lossFrac * 95 - (byPlayer ? 2.4 : 1.4) - extraMoraleShock);
    this.spawnParticle(target.x, target.y - 24, 0, -28, '#f0a8a8', 0.75, 'callout', { text: `-${kills}` });

    // Dynamic rout threshold [10..28] based on hunger, operational fatigue, bannerMoralePct, and enemy encirclement
    const cc = this.campaignContext || {};
    let routThreshold = 16;
    if (target.side === 'player') {
      const fatigueBump = (cc.operationalFatigue || 0) >= 60 ? 3 : 0;
      const hungerBump = Math.min(4, (cc.daysWithoutSupply || 0) * 1.5);
      const bannerSteadiness = Math.min(5, Math.round(((this.skillModifiers?.bannerMoralePct || 0)) * 0.25));
      routThreshold = Math.max(10, Math.min(28, Math.round(16 + fatigueBump + hungerBump - bannerSteadiness)));
    } else {
      const encircledBump = (this.enemyEncircled || this.siegeContext?.starvingDefenders) ? 6 : 0;
      routThreshold = Math.max(10, Math.min(28, 16 + encircledBump));
    }

    if (target.morale <= routThreshold && !target.routed && target.men > 0) {
      target.routed = true;
      this.battleLog.unshift(`${target.name} broke formation and routed!`);
      this.spawnParticle(target.x, target.y - 34, 0, -20, '#f5d284', 1.2, 'callout', { text: 'ROUTING!' });
      if (Array.isArray(this._replayEvents) && this._replayEvents.length < 24) {
        this._replayEvents.push({
          t: Number((this.elapsedSec || 0).toFixed(1)),
          kind: 'rout',
          label: `${target.name} broke formation and routed!`,
          nx: Number(Math.max(0, Math.min(1, target.x / BATTLE_W)).toFixed(3)),
          ny: Number(Math.max(0, Math.min(1, target.y / BATTLE_H)).toFixed(3))
        });
      }
    }
  }

  finishBattle(outcome) {
    const resolvedOutcome = String(outcome || '').trim().toLowerCase() === 'victory' ? 'victory' : 'defeat';
    this.phase = resolvedOutcome;
    const playerUnits = this.units.filter(u => u.side === 'player');
    const pRemaining = playerUnits.reduce((s, u) => s + Math.max(0, Math.round(u.men || 0)), 0);
    const pStart = playerUnits.reduce((s, u) => s + Math.max(0, Math.round(u.maxMen || 0)), 0);
    const eRemaining = this.units.filter(u => u.side === 'enemy').reduce((s, u) => s + Math.max(0, Math.round(u.men || 0)), 0);
    const eStart = this.units.filter(u => u.side === 'enemy').reduce((s, u) => s + Math.max(0, Math.round(u.maxMen || 0)), 0);
    const playerLosses = Math.max(0, pStart - pRemaining);
    const enemyLosses = Math.max(0, eStart - eRemaining);

    const triageBonus = Math.min(0.23, ((this.skillModifiers?.woundedRecoveryPct || 0) / 100) * 0.5);
    const recoverFrac = Math.min(0.88, 0.65 + triageBonus);
    const woundedRecoverable = playerLosses > 0 ? Math.min(playerLosses, Math.round(playerLosses * recoverFrac)) : 0;
    const fatalities = Math.max(0, playerLosses - woundedRecoverable);
    const scenarioId = this.scenario.baseScenarioId || this.scenario.id;

    // Prisoners can only be captured on victory from surviving/routed enemy troops still on the field
    const enemyEliteSurvivors = this.units
      .filter(u => u.side === 'enemy' && (u.men || 0) > 0 && (u.type === 'cavalry' || u.type === 'heavy_infantry' || u.isCommand || u.nobleRank))
      .reduce((s, u) => s + Math.max(0, Math.round(u.men || 0)), 0);
    const prisonersTaken = resolvedOutcome === 'victory' && eRemaining > 0
      ? Math.min(eRemaining, Math.round(eRemaining * 0.55))
      : 0;
    const nobleCaptives = resolvedOutcome === 'victory' && prisonersTaken > 0 && enemyEliteSurvivors > 0
      ? Math.min(prisonersTaken, Math.min(enemyEliteSurvivors, Math.max(1, Math.floor(enemyEliteSurvivors / 18))))
      : 0;
    const ransomValueSM = resolvedOutcome === 'victory' && prisonersTaken > 0
      ? (prisonersTaken * 10 + nobleCaptives * 60)
      : 0;

    const survivingPlayers = playerUnits.filter(u => (u.men || 0) > 0);
    const moraleBasis = survivingPlayers.length ? survivingPlayers : playerUnits;
    const endingMoraleAvg = moraleBasis.length
      ? Math.round(moraleBasis.reduce((s, u) => s + Math.max(0, Math.min(100, u.morale || 0)), 0) / moraleBasis.length)
      : 0;
    const arrowsUsed = Math.max(0, Math.round(this.arrowsFiredPlayer || 0));
    const lossFrac = playerLosses / Math.max(1, pStart);
    const equipmentWearPct = Math.min(18, Math.max(2, Math.round((resolvedOutcome === 'victory' ? 4 : 7) + lossFrac * 10)));
    const operationalFatigueDelta = Math.min(35, Math.max(6, Math.round((resolvedOutcome === 'victory' ? 12 : 20) + this.elapsedSec * 0.08)));
    const eldarWoundedSevere = Boolean(
      (resolvedOutcome === 'defeat' && playerLosses >= Math.max(20, Math.round(pStart * 0.35)))
      || (playerLosses >= Math.max(40, Math.round(pStart * 0.55)))
    );

    this.aftermath = {
      battleId: this.customBattleId || `battle_seq${this.battleSequence}_${scenarioId}_${this.locationId || 'field'}_${Math.round(this.elapsedSec * 10)}_${pRemaining}_${eRemaining}`,
      battleSequence: this.battleSequence,
      outcome: resolvedOutcome,
      scenarioId,
      enemyPolityId: this.enemyPolityId,
      enemyName: this.battleEnemyName || this.scenario.enemyName || null,
      enemyCommanderName: this.enemyCommanderName || null,
      campaignId: this.campaignId,
      campaignStage: this.campaignStage,
      campaignCaptureOnDefeat: this.campaignCaptureOnDefeat,
      campaignCaptureOnVictory: this.campaignCaptureOnVictory,
      locationId: this.locationId || null,
      title: this.scenario.title,
      elapsedSec: Math.round(this.elapsedSec),
      playerStart: pStart,
      playerRemaining: pRemaining,
      playerLosses,
      woundedRecoverable,
      fatalities,
      enemyStart: eStart,
      enemyRemaining: eRemaining,
      enemyEliteSurvivors,
      enemyLosses,
      prisonersTaken,
      prisonersCaptured: prisonersTaken,
      nobleCaptives,
      ransomValueSM,
      arrowsUsed,
      equipmentWearPct,
      operationalFatigueDelta,
      endingMoraleAvg,
      eldarWoundedSevere,
      unitCasualtiesByRole: { ...this.casualtiesByRole },
      tacticalReplay: {
        terrainType: this.scenario.terrainType || 'open_field',
        durationSec: Math.max(1, Number((this.elapsedSec || 1).toFixed(1))),
        roster: buildUnitReplayRoster(this.units, this.casualtiesByUnitId),
        events: [
          ...(Array.isArray(this._replayEvents) ? this._replayEvents : []),
          {
            t: Number(Math.max(1, this.elapsedSec || 1).toFixed(1)),
            kind: resolvedOutcome,
            label: `${resolvedOutcome === 'victory' ? 'Tactical Victory' : 'Withdrawal'} — ${playerLosses} Black Banner casualties (${fatalities} slain, ${woundedRecoverable} wounded) · ${enemyLosses} enemy casualties.`,
            nx: 0.50,
            ny: 0.50
          }
        ],
        frames: [
          ...(Array.isArray(this._replayFrames) ? this._replayFrames : []),
          captureTacticalReplayFrame(this.units, Math.max(0.5, this.elapsedSec || 0.5), BATTLE_W, BATTLE_H)
        ].slice(0, MAX_REPLAY_FRAMES)
      }
    };
  }

  /**
   * Render individual micro-soldier shield/helmet pips inside each company block.
   */
  drawMicroSoldiers(ctx, u, form, strokeBase) {
    const ratio = Math.max(0.15, u.men / Math.max(1, u.maxMen));
    const cols = u.formation === 'shieldwall' ? 10 : u.formation === 'square' ? 5 : 7;
    const rows = u.formation === 'shieldwall' ? 2 : u.formation === 'square' ? 5 : 3;
    const maxPips = Math.max(3, Math.round(cols * rows * ratio));
    const padX = 7;
    const padY = 5;
    const usableW = Math.max(10, form.w - padX * 2);
    const usableH = Math.max(6, form.h - padY * 2);

    let drawn = 0;
    for (let r = 0; r < rows && drawn < maxPips; r++) {
      for (let c = 0; c < cols && drawn < maxPips; c++) {
        const px = -usableW * 0.5 + (cols > 1 ? (c / (cols - 1)) * usableW : 0);
        const py = -usableH * 0.5 + (rows > 1 ? (r / (rows - 1)) * usableH : 0);
        // Shield rim + helmet pip
        ctx.fillStyle = strokeBase;
        ctx.beginPath();
        ctx.arc(px + 1.5, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = u.side === 'player' ? '#ece5d5' : '#f2c4c6';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
        drawn++;
      }
    }
  }

  /**
   * Pure-2D Canvas War-Table Renderer (zero 3D, zero WebGL, zero visible grid squares).
   */
  render(ctx, viewW, viewH) {
    ctx.save();
    const scaleX = viewW / BATTLE_W;
    const scaleY = viewH / BATTLE_H;
    const scale = Math.min(scaleX, scaleY);
    const offX = (viewW - BATTLE_W * scale) * 0.5;
    const offY = (viewH - BATTLE_H * scale) * 0.5;

    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(0, 0, viewW, viewH);

    const shake = this.shakeTrauma * this.shakeTrauma * 8;
    const sx = shake > 0.1 ? (Math.sin(this.elapsedSec * 90) * shake) : 0;
    const sy = shake > 0.1 ? (Math.cos(this.elapsedSec * 75) * shake) : 0;

    ctx.translate(offX + sx, offY + sy);
    ctx.scale(scale, scale);

    // 1. Draw 2K Blender PBR Battlefield Plate (or fallback painted canvas while loading)
    if (this.battlePlateImg && this.battlePlateImg.complete && this.battlePlateImg.naturalWidth > 0) {
      ctx.drawImage(this.battlePlateImg, 0, 0, BATTLE_W, BATTLE_H);
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.52)';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, BATTLE_W - 12, BATTLE_H - 12);
    } else if (this.backdropCanvas) {
      ctx.drawImage(this.backdropCanvas, 0, 0);
    }

    // 1b. Artisan Unrolled Parchment Vignette Border
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 214, 166, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, BATTLE_W - 28, BATTLE_H - 28);
    ctx.restore();

    // Persistent spent arrow shafts from volleys
    if (this.battleMarks.length) {
      ctx.strokeStyle = 'rgba(232, 218, 184, 0.34)';
      ctx.lineWidth = 1.4;
      for (const m of this.battleMarks) {
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - Math.cos(m.angle) * 10, m.y - Math.sin(m.angle) * 10);
        ctx.stroke();
      }
    }

    // Deployment zone banner during deployment
    if (this.phase === 'deployment') {
      ctx.fillStyle = 'rgba(212, 179, 110, 0.07)';
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.48)';
      ctx.setLineDash([10, 7]);
      ctx.lineWidth = 2;
      ctx.fillRect(80, 120, 560, 760);
      ctx.strokeRect(80, 120, 560, 760);
      ctx.setLineDash([]);
      ctx.font = '600 17px Georgia, serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 13, 19, 0.92)';
      ctx.strokeText('BLACK BANNER DEPLOYMENT ZONE (Click to reposition divisions)', 105, 152);
      ctx.fillStyle = '#f4dfaa';
      ctx.fillText('BLACK BANNER DEPLOYMENT ZONE (Click to reposition divisions)', 105, 152);
    }

    // 2. Top-Down Wooden Supply Wagon Silhouette (canvas tilt hoops, wheels & bolts stock)
    ctx.save();
    ctx.translate(this.supplyWagon.x, this.supplyWagon.y);
    // Ground contact shadow
    ctx.fillStyle = 'rgba(6, 8, 12, 0.48)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 30, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Four iron-rimmed wooden wheels
    ctx.fillStyle = '#241b12';
    ctx.strokeStyle = '#7c6a52';
    ctx.lineWidth = 1.4;
    for (const [wx, wy] of [[-18, -14], [14, -14], [-18, 11], [14, 11]]) {
      ctx.fillRect(wx, wy, 10, 3.5);
      ctx.strokeRect(wx, wy, 10, 3.5);
    }
    // Draft tongue & yoke facing east toward the battle line
    ctx.strokeStyle = '#6c4f31';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(36, 0);
    ctx.moveTo(33, -7);
    ctx.lineTo(33, 7);
    ctx.stroke();
    // Wagon timber bed & arched oiled-canvas tilt canopy
    ctx.fillStyle = '#523c24';
    ctx.strokeStyle = '#d4b36e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-24, -12, 48, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8baa0';
    ctx.beginPath();
    ctx.roundRect(-20, -9.5, 36, 19, 5);
    ctx.fill();
    // Canvas hoop ribs
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.55)';
    ctx.lineWidth = 1.4;
    for (const hx of [-12, -2, 8]) {
      ctx.beginPath();
      ctx.moveTo(hx, -9.5);
      ctx.lineTo(hx, 9.5);
      ctx.stroke();
    }
    // Ammo bolt badge beneath wagon
    ctx.fillStyle = 'rgba(11, 14, 20, 0.84)';
    ctx.strokeStyle = 'rgba(212, 179, 110, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-36, 17, 72, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1dfb2';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.supplyWagon.stockLeft} BOLTS`, 0, 25);
    ctx.restore();

    // Engagement Mode Badge (centered cleanly below campaign condition strip, zero plaque overlap)
    const modeLabel = this.scenario.terrainType === 'walled_siege'
      ? 'FORTRESS SIEGE ASSAULT'
      : this.scenario.terrainType === 'frostgate_pass'
        ? 'GORGE AMBUSH · FROSTGATE PASS'
        : this.scenario.terrainType === 'blackfen_bridge'
          ? 'BRIDGEHEAD CROSSING · BLACKFEN'
          : 'OPEN FIELD BATTLE · VALEDORN';
    ctx.save();
    ctx.fillStyle = 'rgba(11, 14, 21, 0.86)';
    ctx.strokeStyle = 'rgba(212, 179, 110, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(BATTLE_W * 0.5 - 142, 50, 284, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4dfaa';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(modeLabel, BATTLE_W * 0.5, 62);
    ctx.restore();

    // Top-Down Iron-Capped Timber Battering Ram Silhouette (Pent-Roof Shed + Ram Head)
    if (this.scenario.terrainType === 'walled_siege' && this.siegeContext && Number(this.siegeContext.timberSiegeWorksPct || 0) >= 40) {
      const ramX = this.siegeContext.centralBreachOpen ? 920 : 815;
      ctx.save();
      ctx.translate(ramX, 500);
      // Ground shadow
      ctx.fillStyle = 'rgba(6, 8, 12, 0.50)';
      ctx.beginPath();
      ctx.ellipse(4, 5, 42, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      // Four siege carriage wheels
      ctx.fillStyle = '#1f1812';
      ctx.strokeStyle = '#7e705c';
      ctx.lineWidth = 1.3;
      for (const [wx, wy] of [[-24, -17], [12, -17], [-24, 13], [12, 13]]) {
        ctx.fillRect(wx, wy, 12, 4);
        ctx.strokeRect(wx, wy, 12, 4);
      }
      // Heavy oak ram beam protruding forward + forged iron ram cap
      ctx.fillStyle = '#4e3520';
      ctx.strokeStyle = '#23170d';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-34, -4.5, 66, 9);
      ctx.strokeRect(-34, -4.5, 66, 9);
      ctx.fillStyle = '#9aa4b2';
      ctx.strokeStyle = '#d8dee6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(30, -7);
      ctx.lineTo(44, -4);
      ctx.lineTo(48, 0);
      ctx.lineTo(44, 4);
      ctx.lineTo(30, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sloped timber & hide-sheathed pent-roof shelter
      ctx.fillStyle = '#3d2c1c';
      ctx.strokeStyle = '#d4b36e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-28, -14, 56, 28, 3);
      ctx.fill();
      ctx.stroke();
      // Roof ridge beam & iron banding ribs
      ctx.strokeStyle = '#b99658';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.45)';
      ctx.lineWidth = 1.1;
      for (const rx of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.moveTo(rx, -13);
        ctx.lineTo(rx, 13);
        ctx.stroke();
      }
      ctx.fillStyle = '#f1dfb2';
      ctx.font = '700 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SIEGE RAM', 0, 26);
      ctx.restore();
    }

    // 3. Formation blocks (Micro-Soldier Heraldic Formations vs 2D NATO Military Symbols)
    for (const u of this.units) {
      if (u.men <= 0) continue;
      const form = FORMATIONS[u.formation] || FORMATIONS.close;
      const isSelected = u.side === 'player' && (
        this.selectedUnitIds && this.selectedUnitIds.size > 0
          ? this.selectedUnitIds.has(u.id)
          : (this.selectedDivision === 0 || this.selectedDivision === u.division)
      );

      if (isSelected && u.type === 'archers' && !u.routed) {
        const windPen = Number(this.campaignContext?.weather?.windPenalty ?? 0);
        const curTile = this.getTileAt(u.x, u.y);
        const effRange = Math.round(420 * Math.max(0.65, 1 - windPen * 0.35) * (curTile === 3 ? 1.08 : 1.0));
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 210, 132, 0.24)';
        ctx.fillStyle = 'rgba(245, 210, 132, 0.045)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.arc(u.x, u.y, effRange, u.facing - 0.65, u.facing + 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (u.side === 'player' && !u.routed && Math.hypot(u.targetX - u.x, u.targetY - u.y) > 12) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 208, 126, 0.68)';
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(u.targetX, u.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        const ang = Math.atan2(u.targetY - u.y, u.targetX - u.x);
        ctx.translate(u.targetX, u.targetY);
        ctx.rotate(ang);
        ctx.fillStyle = '#f4d07e';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 208, 126, 0.35)';
        ctx.strokeRect(-form.w * 0.5, -form.h * 0.5, form.w, form.h);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(u.x, u.y);

      if (isSelected) {
        ctx.strokeStyle = '#f1dfb2';
        ctx.lineWidth = 2;
        ctx.strokeRect(-form.w / 2 - 5, -form.h / 2 - 5, form.w + 10, form.h + 10);
      }

      ctx.save();
      ctx.rotate(u.facing);
      const fillBase = u.hitFlash > 0
        ? '#f5ead2'
        : u.routed
          ? '#4b4c52'
          : u.side === 'player' ? 'rgba(24, 30, 42, 0.92)' : 'rgba(84, 32, 36, 0.92)';
      const strokeBase = u.side === 'player' ? '#d4b36e' : '#df8c8f';

      ctx.fillStyle = fillBase;
      ctx.strokeStyle = strokeBase;
      ctx.lineWidth = 2.4;
      ctx.fillRect(-form.w / 2, -form.h / 2, form.w, form.h);
      ctx.strokeRect(-form.w / 2, -form.h / 2, form.w, form.h);

      // Directional facing wedge, flank-exposure arcs & fluttering swallowtail company pennant
      ctx.save();
      const arcR = Math.max(form.w, form.h) * 0.68;
      // Front fire/engagement arc
      ctx.fillStyle = u.side === 'player' ? 'rgba(212, 179, 110, 0.16)' : 'rgba(223, 140, 143, 0.14)';
      ctx.beginPath();
      ctx.moveTo(form.w / 2, 0);
      ctx.arc(form.w / 2, 0, form.w * 0.72, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();
      // Flank-exposure arcs (amber side arcs + crimson rear arc when selected or in close engagement)
      if (isSelected && !u.routed) {
        const flankMult = FORMATIONS[u.formation]?.flankExposureMult ?? 1.0;
        ctx.strokeStyle = flankMult > 1.0 ? 'rgba(240, 168, 72, 0.56)' : 'rgba(130, 195, 245, 0.46)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, arcR, Math.PI * 0.28, Math.PI * 0.72);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, arcR, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();
        // Exposed rear arc
        ctx.strokeStyle = 'rgba(224, 96, 96, 0.58)';
        ctx.beginPath();
        ctx.arc(0, 0, arcR, Math.PI * 0.78, Math.PI * 1.22);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Double-line directional facing chevron at front edge
      ctx.fillStyle = strokeBase;
      ctx.beginPath();
      ctx.moveTo(form.w / 2 + 10, 0);
      ctx.lineTo(form.w / 2 - 1, -6.5);
      ctx.lineTo(form.w / 2 + 2.5, 0);
      ctx.lineTo(form.w / 2 - 1, 6.5);
      ctx.closePath();
      ctx.fill();

      const wave = Math.sin(this.elapsedSec * 7.5 + u.division) * 3.2;
      const wave2 = Math.cos(this.elapsedSec * 5.2 + u.division * 1.4) * 2.1;
      const bImg = this._getBannerThumb(u.side === 'player' ? this.playerPolityId : this.enemyPolityId);
      if (bImg) {
        ctx.save();
        ctx.translate(0, -form.h * 0.5);
        ctx.rotate(wave * 0.015);
        ctx.strokeStyle = '#ebd38e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -26);
        ctx.stroke();
        ctx.drawImage(bImg, 1, -25, 16, 21);
        // Rippling swallowtail company pennant above crest
        ctx.fillStyle = u.side === 'player' ? '#d4b36e' : '#c9565a';
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.quadraticCurveTo(-8, -28 + wave * 0.45, -18, -25 + wave2);
        ctx.lineTo(-13, -21 + wave * 0.35);
        ctx.lineTo(-18, -18 + wave2);
        ctx.quadraticCurveTo(-8, -20 + wave * 0.35, 0, -20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = u.side === 'player' ? '#d4b36e' : '#b84a4e';
        ctx.beginPath();
        ctx.moveTo(0, -form.h / 2 - 2);
        ctx.quadraticCurveTo(-8, -form.h / 2 - 9 + wave * 0.5, -18, -form.h / 2 - 7 + wave2);
        ctx.lineTo(-12, -form.h / 2 - 2 + wave * 0.3);
        ctx.lineTo(-17, -form.h / 2 + 2 + wave2);
        ctx.closePath();
        ctx.fill();
      }

      if (u.bracedSec > 0) {
        ctx.strokeStyle = 'rgba(130, 195, 245, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(-form.w / 2 - 3, -form.h / 2 - 3, form.w + 6, form.h + 6);
      } else if (u.wedgeSec > 0) {
        ctx.strokeStyle = 'rgba(244, 178, 96, 0.84)';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(-form.w / 2 - 3, -form.h / 2 - 3, form.w + 6, form.h + 6);
      }

      if (this.useNatoSymbols) {
        ctx.strokeStyle = '#f2ead7';
        ctx.lineWidth = 1.9;
        if (u.type === 'infantry' || u.type === 'heavy_infantry') {
          ctx.beginPath();
          ctx.moveTo(-form.w / 2 + 4, -form.h / 2 + 3);
          ctx.lineTo(form.w / 2 - 4, form.h / 2 - 3);
          ctx.moveTo(form.w / 2 - 4, -form.h / 2 + 3);
          ctx.lineTo(-form.w / 2 + 4, form.h / 2 - 3);
          ctx.stroke();
        } else if (u.type === 'cavalry') {
          ctx.beginPath();
          ctx.moveTo(-form.w / 2 + 4, form.h / 2 - 3);
          ctx.lineTo(form.w / 2 - 4, -form.h / 2 + 3);
          ctx.stroke();
        } else if (u.type === 'archers') {
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(form.w, form.h) * 0.28, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const spriteArch = resolveUnitSpriteArchetype(u, u.side === 'player' ? this.playerPolityId : this.enemyPolityId);
        const spriteImg = this.unitSpriteLookup ? this.unitSpriteLookup(spriteArch) : null;
        if (spriteImg && spriteImg.complete && spriteImg.naturalWidth >= 384) {
          const { state, frameIndex } = resolveUnitSpriteState(u);
          const frameW = Math.max(64, Math.floor(spriteImg.naturalWidth / 6));
          const frameH = Math.max(64, spriteImg.naturalHeight || 64);
          const bob = (state === 'march' || state === 'attack') ? Math.sin(this.elapsedSec * 9.5 + u.division) * 1.8 : 0;
          const sprSize = Math.max(38, Math.min(form.w, form.h) * 1.12);
          ctx.save();
          ctx.rotate(-u.facing);
          ctx.drawImage(spriteImg, frameIndex * frameW, 0, frameW, frameH, -sprSize * 0.5, -sprSize * 0.5 + bob, sprSize, sprSize);
          ctx.restore();
        } else {
          this.drawMicroSoldiers(ctx, u, form, strokeBase);
        }
      }
      ctx.restore();

      // Dual stacked Morale + Stamina micro-bars & formation tag
      const barW = 58;
      ctx.fillStyle = '#0c0e12';
      ctx.fillRect(-barW / 2, -form.h / 2 - 18, barW, 9);
      ctx.fillStyle = u.morale > 40 ? '#57b278' : '#d65f5f';
      ctx.fillRect(-barW / 2, -form.h / 2 - 18, barW * (u.morale / 100), 4.5);
      ctx.fillStyle = u.stamina > 35 ? '#64b5d6' : '#d49a4c';
      ctx.fillRect(-barW / 2, -form.h / 2 - 13, barW * ((u.stamina ?? 100) / 100), 4);

      const formShort = u.formation === 'shieldwall' ? 'SHD' : u.formation === 'square' ? 'SQR' : u.formation === 'loose' ? 'LSE' : 'CLS';
      ctx.fillStyle = '#ece5d5';
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      const divTag = u.side === 'player' ? `[${u.division}:${formShort}] ` : `[${formShort}] `;
      ctx.fillText(`${divTag}${u.men}/${u.maxMen}`, 0, form.h / 2 + 16);
      if (u.routed) {
        ctx.fillStyle = '#f29c9c';
        ctx.fillText('ROUTED', 0, -form.h / 2 - 19);
      }
      ctx.restore();
    }

    // Toğrul's official portrait is shown beside the existing assault formation; this is one individual, not extra men.
    const togrulUnit = this.units.find(unit => unit.namedChampionId === TOGRUL_GARAMOV_CANON.id && unit.men > 0);
    if (togrulUnit && this.togrulChampionPortrait?.complete && this.togrulChampionPortrait.naturalWidth > 0) {
      const portraitW = 42;
      const portraitH = 58;
      const portraitX = Math.max(28, Math.min(BATTLE_W - portraitW - 28, togrulUnit.x + 42));
      const portraitY = Math.max(92, togrulUnit.y - portraitH - 32);
      ctx.save();
      ctx.fillStyle = 'rgba(10, 13, 19, 0.92)';
      ctx.strokeStyle = '#d4b36e';
      ctx.lineWidth = 2;
      ctx.fillRect(portraitX - 4, portraitY - 4, portraitW + 8, portraitH + 24);
      ctx.strokeRect(portraitX - 4, portraitY - 4, portraitW + 8, portraitH + 24);
      ctx.drawImage(this.togrulChampionPortrait, portraitX, portraitY, portraitW, portraitH);
      ctx.fillStyle = '#f4dfaa';
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TOĞRUL', portraitX + portraitW / 2, portraitY + portraitH + 12);
      ctx.restore();
    }

    // 4. Pooled Parabolic Volley Arcs, Sparks & Floating Callouts
    for (const p of this.particlePool) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.kind === 'volley_arc') {
        const prog = 1 - alpha;
        const cx = (p.sx + p.tx) * 0.5;
        const cy = Math.min(p.sy, p.ty) - 75;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.quadraticCurveTo(cx, cy, p.tx, p.ty);
        ctx.stroke();
        ctx.setLineDash([]);
        // Flying arrow head along arc
        const omt = 1 - prog;
        const ax = omt * omt * p.sx + 2 * omt * prog * cx + prog * prog * p.tx;
        const ay = omt * omt * p.sy + 2 * omt * prog * cy + prog * prog * p.ty;
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath();
        ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'callout') {
        ctx.font = '700 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'snow') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'mist' || p.kind === 'smoke') {
        const rad = p.kind === 'mist' ? 18 + (1 - alpha) * 14 : 7 + (1 - alpha) * 10;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        const rad = 3.5 + (1 - alpha) * 4.5;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ember') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2 * alpha + 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }
    ctx.globalAlpha = 1;

    // 5. Backspace Tactical Radar Overlay
    if (this.showRadar) {
      const rw = 320;
      const rh = 200;
      const rx = BATTLE_W - rw - 24;
      const ry = 24;
      ctx.fillStyle = 'rgba(13, 16, 22, 0.92)';
      ctx.strokeStyle = '#d4b36e';
      ctx.lineWidth = 2;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.fillStyle = '#d4b36e';
      ctx.font = '700 12px monospace';
      ctx.fillText('TACTICAL RADAR [BACKSPACE]', rx + 10, ry + 18);

      for (const u of this.units) {
        if (u.men <= 0) continue;
        const ux = rx + (u.x / BATTLE_W) * rw;
        const uy = ry + (u.y / BATTLE_H) * rh;
        ctx.fillStyle = u.side === 'player' ? '#ebd294' : '#df6c6f';
        ctx.fillRect(ux - 4, uy - 4, 8, 8);
      }
    }

    // 6. Opposing Battle Force Heraldic Crest Lockups (Left = Black Banner, Right = Opposing Host)
    this._drawBattleCrestOverlay(ctx);

    // 7. Hoverable Terrain Modifier Badges (High Ground +15%, Bog -35% Speed, Gabion Cover, Stone Bridge)
    this._drawTerrainModifierBadges(ctx);

    if (this.marqueeRect) {
      const mx0 = Math.min(this.marqueeRect.x0, this.marqueeRect.x1);
      const my0 = Math.min(this.marqueeRect.y0, this.marqueeRect.y1);
      const mw = Math.abs(this.marqueeRect.x1 - this.marqueeRect.x0);
      const mh = Math.abs(this.marqueeRect.y1 - this.marqueeRect.y0);
      ctx.fillStyle = 'rgba(244, 208, 126, 0.12)';
      ctx.strokeStyle = '#f4d07e';
      ctx.lineWidth = 2;
      ctx.fillRect(mx0, my0, mw, mh);
      ctx.strokeRect(mx0, my0, mw, mh);
    }

    ctx.restore();
  }

  setHoverPoint(wx, wy) {
    if (wx == null || wy == null || wx < 0 || wx > BATTLE_W || wy < 0 || wy > BATTLE_H) {
      const changed = this.hoverPoint !== null;
      this.hoverPoint = null;
      return changed;
    }
    const prevKey = this.hoverPoint ? `${Math.floor(this.hoverPoint.x / TILE_PX)},${Math.floor(this.hoverPoint.y / TILE_PX)}` : '';
    const nextKey = `${Math.floor(wx / TILE_PX)},${Math.floor(wy / TILE_PX)}`;
    this.hoverPoint = { x: wx, y: wy };
    return prevKey !== nextKey;
  }

  getTerrainModifierAt(wx, wy) {
    const tile = this.getTileAt(wx, wy);
    const tType = this.scenario?.terrainType || 'valedorn_field';
    if (tile === 1) {
      return {
        tile,
        badge: tType === 'walled_siege' ? 'Sapper Trench · -35% Speed' : 'Bog / Scree · -35% Speed',
        accent: '#d99a54'
      };
    }
    if (tile === 2) {
      return { tile, badge: 'Deep River · Impassable', accent: '#68b4d8' };
    }
    if (tile === 3) {
      return { tile, badge: 'High Ground / Stone Bridge · +15% Def & +8% Range', accent: '#e8c97a' };
    }
    if (tile === 4) {
      return {
        tile,
        badge: tType === 'walled_siege' ? 'Curtain Rampart · Impassable' : 'Alpine Cliff · Impassable',
        accent: '#b6a89c'
      };
    }
    if (tile === 5) {
      return {
        tile,
        badge: tType === 'walled_siege' ? 'Gabion Cover · -30% Missile Dmg' : 'Woodland Cover · -25% Missile Dmg',
        accent: '#78c28a'
      };
    }
    if (tType === 'frostgate_pass' && wy >= 300 && wy <= 700 && wx >= 560 && wx <= 1040) {
      return { tile, badge: 'High Ground Bottleneck · +15% Def', accent: '#e8c97a' };
    }
    return { tile: 0, badge: 'Firm Ground · Standard Footing', accent: '#b7ab94' };
  }

  _drawTerrainModifierBadges(ctx) {
    // Key scenario terrain pins during deployment so commanders immediately read tactical ground
    const tType = this.scenario?.terrainType || 'valedorn_field';
    const staticPins = tType === 'frostgate_pass'
      ? [
          { x: 800, y: 310, text: 'High Ground +15%', accent: '#e8c97a' },
          { x: 800, y: 780, text: 'Scree Bog -35% Speed', accent: '#d99a54' }
        ]
      : tType === 'blackfen_bridge'
        ? [
            { x: 800, y: 500, text: 'Stone Bridge +15%', accent: '#e8c97a' },
            { x: 640, y: 260, text: 'Bog -35% Speed', accent: '#d99a54' }
          ]
        : tType === 'walled_siege'
          ? [
              { x: 820, y: 420, text: 'Gabion Cover', accent: '#78c28a' },
              { x: 900, y: 660, text: 'Sapper Bog -35% Speed', accent: '#d99a54' }
            ]
          : [
              { x: 630, y: 240, text: 'Woodland Cover', accent: '#78c28a' },
              { x: 960, y: 740, text: 'High Ground +15%', accent: '#e8c97a' }
            ];

    ctx.save();
    ctx.font = '600 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (this.phase === 'deployment') {
      for (const pin of staticPins) {
        const parts = String(pin.text).split(/(?=[+\-])|(?=\s\()/);
        const title = (parts[0] || pin.text).trim().toUpperCase();
        const sub = parts.length > 1 ? parts.slice(1).join('').trim() : 'Tactical Ground';
        ctx.font = '700 11px Georgia, serif';
        const tw = ctx.measureText(title).width;
        ctx.font = '600 9.5px Georgia, serif';
        const sw = ctx.measureText(sub).width;
        const w = Math.max(148, Math.max(tw, sw) + 24);
        const h = 36;
        ctx.fillStyle = 'rgba(12, 9, 6, 0.48)';
        ctx.beginPath();
        ctx.roundRect(pin.x - w * 0.5 + 3, pin.y - h * 0.5 + 4, w, h, 4);
        ctx.fill();
        ctx.fillStyle = '#efe1be';
        ctx.strokeStyle = '#7e5d2c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pin.x - w * 0.5, pin.y - h * 0.5, w, h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2b1d10';
        ctx.font = '700 11px Georgia, serif';
        ctx.fillText(title, pin.x, pin.y - 6);
        ctx.fillStyle = '#5c3f1f';
        ctx.font = '600 9.5px Georgia, serif';
        ctx.fillText(sub, pin.x, pin.y + 8);
      }
      ctx.font = '600 10.5px monospace';
    }

    // Dynamic hover badge under cursor
    if (this.hoverPoint) {
      const mod = this.getTerrainModifierAt(this.hoverPoint.x, this.hoverPoint.y);
      const label = mod.badge;
      const bw = ctx.measureText(label).width + 20;
      const bx = Math.max(bw * 0.5 + 16, Math.min(BATTLE_W - bw * 0.5 - 16, this.hoverPoint.x));
      const by = Math.max(92, this.hoverPoint.y - 26);
      ctx.fillStyle = 'rgba(10, 13, 19, 0.90)';
      ctx.strokeStyle = mod.accent;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(bx - bw * 0.5, by - 12, bw, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mod.accent;
      ctx.fillText(label, bx, by);
    }
    ctx.restore();
  }

  _loadBannerThumb(entityId) {
    if (!entityId || typeof Image === 'undefined') return null;
    const key = String(entityId).trim().toLowerCase();
    if (this.bannerCache.has(key)) return this.bannerCache.get(key);
    const url = resolveEffectiveBannerUrl(key, 'thumb');
    if (!url) return null;
    const im = new Image();
    im.decoding = 'async';
    const rec = { img: im, loaded: false, failed: false };
    im.onload = () => {
      rec.loaded = true;
      if (typeof this.onBannerLoad === 'function') this.onBannerLoad();
    };
    im.onerror = () => { rec.failed = true; };
    im.src = url;
    this.bannerCache.set(key, rec);
    return rec;
  }

  _getBannerThumb(entityId) {
    const rec = this._loadBannerThumb(entityId);
    return rec && rec.loaded && !rec.failed && rec.img.naturalWidth > 0 ? rec.img : null;
  }

  _drawBattleCrestOverlay(ctx) {
    const pMen = this.units.filter(u => u.side === 'player').reduce((s, u) => s + Math.max(0, u.men), 0);
    const eMen = this.units.filter(u => u.side === 'enemy').reduce((s, u) => s + Math.max(0, u.men), 0);
    const enemyPol = POLITIES.find(p => p.id === this.enemyPolityId);
    const pBanner = this._getBannerThumb(this.playerPolityId);
    const eBanner = this._getBannerThumb(this.enemyPolityId);

    const drawPlaque = (x, y, alignRight, title, men, img, accent) => {
      const pw = 232;
      const ph = 52;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 14, 20, 0.84)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x, y, pw, ph, 6);
      ctx.fill();
      ctx.stroke();

      const imgX = alignRight ? (x + pw - 40) : (x + 8);
      if (img) ctx.drawImage(img, imgX, y + 5, 32, 42);

      ctx.textAlign = alignRight ? 'right' : 'left';
      const tx = alignRight ? (x + pw - 48) : (x + 48);
      ctx.fillStyle = '#f1dfb2';
      ctx.font = '700 12px Georgia, serif';
      ctx.fillText(title, tx, y + 21);
      ctx.fillStyle = '#d6cfc0';
      ctx.font = '600 12px monospace';
      ctx.fillText(`${men.toLocaleString()} effectives`, tx, y + 39);
      ctx.restore();
    };

    drawPlaque(22, 18, false, 'THE BLACK BANNER', pMen, pBanner, '#d4b36e');
    if (!this.showRadar) {
      drawPlaque(BATTLE_W - 254, 18, true, (enemyPol?.shortName || this.scenario.enemyName || 'HOSTILES').toUpperCase(), eMen, eBanner, enemyPol?.border || '#df6c6f');
    }

    // Center Campaign Condition Briefing Strip (connects live fatigue, durability, rations & winter weather)
    const cc = this.campaignContext;
    if (cc) {
      const stripW = 480;
      const stripX = (BATTLE_W - stripW) * 0.5;
      const lowKit = (cc.equipmentDurability ?? 100) < 55;
      const stripText = `Fatigue ${cc.operationalFatigue}% · Kit ${cc.equipmentDurability}%${lowKit ? ' (WORN)' : ''} · ${cc.daysWithoutSupply > 0 ? `${cc.daysWithoutSupply}d Hungry` : 'Full Rations'} · ${cc.weather?.season || 'Late Autumn'}`;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 14, 20, 0.86)';
      ctx.strokeStyle = lowKit || cc.daysWithoutSupply > 0 ? '#d97a6c' : 'rgba(212, 179, 110, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(stripX, 18, stripW, 28, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lowKit || cc.daysWithoutSupply > 0 ? '#f4b5aa' : '#e6d8b4';
      ctx.font = '600 11.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stripText, BATTLE_W * 0.5, 36);
      ctx.restore();
    }
  }
}

/**
 * Authoritative boundary contract normalizing and validating a TacticalBattleEngine result
 * or campaign battle aftermath payload before any campaign state mutation occurs.
 */
export function normalizeBattleAftermathResult(raw, options = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      reason: 'invalid_payload',
      message: 'Battle aftermath payload must be a non-null object.'
    };
  }

  let outcome = null;
  if (raw.outcome !== undefined && raw.outcome !== null) {
    const o = String(raw.outcome).trim().toLowerCase();
    if (o !== 'victory' && o !== 'defeat') {
      return {
        ok: false,
        reason: 'invalid_outcome',
        message: `Invalid battle outcome "${raw.outcome}". Expected "victory" or "defeat".`
      };
    }
    outcome = o;
  } else if (raw.result !== undefined && raw.result !== null) {
    const r = String(raw.result).trim().toLowerCase();
    if (r !== 'victory' && r !== 'defeat') {
      return {
        ok: false,
        reason: 'invalid_outcome',
        message: `Invalid battle result "${raw.result}". Expected "victory" or "defeat".`
      };
    }
    outcome = r;
  } else if (typeof raw.victory === 'boolean') {
    outcome = raw.victory ? 'victory' : 'defeat';
  } else {
    return {
      ok: false,
      reason: 'missing_outcome',
      message: 'Battle aftermath payload requires an explicit victory or defeat outcome.'
    };
  }

  const numericKeys = [
    'playerLosses',
    'playerCasualties',
    'woundedRecoverable',
    'playerWounded',
    'fatalities',
    'playerKilled',
    'playerStart',
    'playerRemaining',
    'playerSurvivors',
    'enemyLosses',
    'enemyCasualties',
    'enemyStart',
    'enemyRemaining',
    'enemyEliteSurvivors',
    'prisonersTaken',
    'prisonersCaptured',
    'enemyPrisoners',
    'nobleCaptives',
    'ransomValueSM'
  ];

  let hasAnyCombatMetric = Array.isArray(raw.friendlyForces) || Array.isArray(raw.enemyForces);
  for (const key of numericKeys) {
    if (raw[key] !== undefined && raw[key] !== null) {
      const val = Number(raw[key]);
      if (!Number.isFinite(val) || val < 0) {
        return {
          ok: false,
          reason: 'invalid_numeric_field',
          message: `Battle aftermath field "${key}" must be a finite non-negative number.`
        };
      }
      hasAnyCombatMetric = true;
    }
  }

  if (!hasAnyCombatMetric) {
    return {
      ok: false,
      reason: 'incomplete_payload',
      message: 'Battle aftermath payload is missing casualty and force metrics.'
    };
  }

  const hasExplicitPlayerLosses =
    (raw.playerLosses !== undefined && raw.playerLosses !== null) ||
    (raw.playerCasualties !== undefined && raw.playerCasualties !== null);
  const hasExplicitKilled =
    (raw.fatalities !== undefined && raw.fatalities !== null) ||
    (raw.playerKilled !== undefined && raw.playerKilled !== null);
  const hasExplicitWounded =
    (raw.woundedRecoverable !== undefined && raw.woundedRecoverable !== null) ||
    (raw.playerWounded !== undefined && raw.playerWounded !== null);

  const explicitKilled = hasExplicitKilled
    ? Math.round(Number(raw.fatalities ?? raw.playerKilled))
    : null;
  const explicitWounded = hasExplicitWounded
    ? Math.round(Number(raw.woundedRecoverable ?? raw.playerWounded))
    : null;

  let rawTotalPlayerLosses = 0;
  if (raw.playerLosses !== undefined && raw.playerLosses !== null) {
    rawTotalPlayerLosses = Math.round(Number(raw.playerLosses));
  } else if (raw.playerCasualties !== undefined && raw.playerCasualties !== null) {
    rawTotalPlayerLosses = Math.round(Number(raw.playerCasualties));
  } else if (explicitKilled !== null || explicitWounded !== null) {
    rawTotalPlayerLosses = (explicitKilled ?? 0) + (explicitWounded ?? 0);
  } else if (raw.playerStart !== undefined && raw.playerStart !== null && (raw.playerRemaining !== undefined || raw.playerSurvivors !== undefined)) {
    const pRem = Number(raw.playerRemaining ?? raw.playerSurvivors ?? 0);
    rawTotalPlayerLosses = Math.max(0, Math.round(Number(raw.playerStart) - pRem));
  } else if (Array.isArray(raw.friendlyForces) && raw.friendlyForces.length > 0) {
    rawTotalPlayerLosses = raw.friendlyForces.reduce(
      (sum, f) => sum + Math.max(0, Math.round((Number(f?.maxCount) || 0) - (Number(f?.count) || 0))),
      0
    );
  }

  if (hasExplicitPlayerLosses && explicitKilled !== null && explicitWounded !== null) {
    if (explicitKilled + explicitWounded > rawTotalPlayerLosses) {
      return {
        ok: false,
        reason: 'inconsistent_player_casualties',
        message: 'Fatalities plus recoverable wounded cannot exceed total player losses.'
      };
    }
  }

  let playerLosses = rawTotalPlayerLosses;
  let woundedRecoverable = 0;
  let fatalities = 0;

  if (explicitWounded !== null && explicitKilled !== null) {
    if (hasExplicitPlayerLosses && explicitKilled + explicitWounded < rawTotalPlayerLosses) {
      woundedRecoverable = Math.min(playerLosses, explicitWounded);
      fatalities = Math.max(0, playerLosses - woundedRecoverable);
    } else {
      woundedRecoverable = explicitWounded;
      fatalities = explicitKilled;
      playerLosses = Math.max(rawTotalPlayerLosses, woundedRecoverable + fatalities);
    }
  } else if (explicitWounded !== null) {
    woundedRecoverable = Math.min(playerLosses, explicitWounded);
    fatalities = Math.max(0, playerLosses - woundedRecoverable);
  } else if (explicitKilled !== null) {
    fatalities = Math.min(playerLosses, explicitKilled);
    woundedRecoverable = Math.max(0, playerLosses - fatalities);
  } else {
    woundedRecoverable = playerLosses > 0 ? Math.min(playerLosses, Math.round(playerLosses * 0.70)) : 0;
    fatalities = Math.max(0, playerLosses - woundedRecoverable);
  }

  let enemyLosses = 0;
  if (raw.enemyLosses !== undefined && raw.enemyLosses !== null) {
    enemyLosses = Math.round(Number(raw.enemyLosses));
  } else if (raw.enemyCasualties !== undefined && raw.enemyCasualties !== null) {
    enemyLosses = Math.round(Number(raw.enemyCasualties));
  } else if (raw.enemyStart !== undefined && raw.enemyStart !== null && raw.enemyRemaining !== undefined && raw.enemyRemaining !== null) {
    enemyLosses = Math.max(0, Math.round(Number(raw.enemyStart) - Number(raw.enemyRemaining)));
  } else if (Array.isArray(raw.enemyForces) && raw.enemyForces.length > 0) {
    enemyLosses = raw.enemyForces.reduce(
      (sum, f) => sum + Math.max(0, Math.round((Number(f?.maxCount) || 0) - (Number(f?.count) || 0))),
      0
    );
  }

  let enemyRemaining = null;
  if (raw.enemyRemaining !== undefined && raw.enemyRemaining !== null) {
    enemyRemaining = Math.round(Number(raw.enemyRemaining));
  } else if (Array.isArray(raw.enemyForces) && raw.enemyForces.length > 0) {
    enemyRemaining = raw.enemyForces.reduce(
      (sum, f) => sum + Math.max(0, Math.round(Number(f?.count) || 0)),
      0
    );
  }

  const hasExplicitPrisoners =
    (raw.prisonersTaken !== undefined && raw.prisonersTaken !== null) ||
    (raw.prisonersCaptured !== undefined && raw.prisonersCaptured !== null) ||
    (raw.enemyPrisoners !== undefined && raw.enemyPrisoners !== null);

  let prisonersCaptured = 0;
  if (outcome === 'victory') {
    if (hasExplicitPrisoners) {
      prisonersCaptured = Math.round(Number(raw.prisonersTaken ?? raw.prisonersCaptured ?? raw.enemyPrisoners));
    } else if (enemyRemaining !== null) {
      prisonersCaptured = enemyRemaining > 0 ? Math.min(enemyRemaining, Math.round(enemyRemaining * 0.55)) : 0;
    } else if (enemyLosses > 0) {
      prisonersCaptured = Math.round(enemyLosses * 0.25);
    }
    if (enemyRemaining !== null) {
      prisonersCaptured = Math.min(prisonersCaptured, enemyRemaining);
    }
    prisonersCaptured = Math.max(0, prisonersCaptured);
  } else {
    // Defeat never generates captured enemy prisoners
    prisonersCaptured = 0;
  }

  let nobleCaptives = 0;
  if (outcome === 'victory' && prisonersCaptured > 0) {
    if (raw.nobleCaptives !== undefined && raw.nobleCaptives !== null) {
      nobleCaptives = Math.min(prisonersCaptured, Math.max(0, Math.round(Number(raw.nobleCaptives))));
    } else if (raw.enemyEliteSurvivors !== undefined && raw.enemyEliteSurvivors !== null) {
      const eliteSurvivors = Math.max(0, Math.round(Number(raw.enemyEliteSurvivors)));
      nobleCaptives = eliteSurvivors > 0
        ? Math.min(prisonersCaptured, Math.min(eliteSurvivors, Math.max(1, Math.floor(eliteSurvivors / 18))))
        : 0;
    } else if (Array.isArray(raw.enemyForces) && raw.enemyForces.some(f => (Number(f?.count) || 0) > 0 && (f?.isCommand || f?.nobleRank || f?.type === 'cavalry' || f?.type === 'heavy_infantry'))) {
      const eliteSurvivors = raw.enemyForces
        .filter(f => (Number(f?.count) || 0) > 0 && (f?.isCommand || f?.nobleRank || f?.type === 'cavalry' || f?.type === 'heavy_infantry'))
        .reduce((sum, f) => sum + Math.round(Number(f.count) || 0), 0);
      nobleCaptives = eliteSurvivors > 0
        ? Math.min(prisonersCaptured, Math.min(eliteSurvivors, Math.max(1, Math.floor(eliteSurvivors / 18))))
        : 0;
    }
  }

  let ransomValueSM = 0;
  if (outcome === 'victory') {
    if (raw.ransomValueSM !== undefined && raw.ransomValueSM !== null) {
      ransomValueSM = Math.max(0, Math.round(Number(raw.ransomValueSM)));
    }
  }

  const playerRemaining = raw.playerRemaining !== undefined && raw.playerRemaining !== null
    ? Math.round(Number(raw.playerRemaining))
    : (raw.playerSurvivors !== undefined && raw.playerSurvivors !== null
      ? Math.round(Number(raw.playerSurvivors))
      : null);

  return {
    ok: true,
    aftermath: {
      battleId: raw.battleId ? String(raw.battleId) : null,
      battleSequence: raw.battleSequence !== undefined && raw.battleSequence !== null ? Number(raw.battleSequence) : null,
      outcome,
      scenarioId: raw.scenarioId ? String(raw.scenarioId) : 'field_skirmish',
      locationId: raw.locationId || options.defaultLocationId || null,
      title: String(raw.title || raw.battleTitle || raw.scenarioId || 'Field Engagement'),
      summary: raw.summary ? String(raw.summary) : null,
      elapsedSec: raw.elapsedSec !== undefined && raw.elapsedSec !== null ? Math.max(0, Math.round(Number(raw.elapsedSec))) : 0,
      playerStart: raw.playerStart !== undefined && raw.playerStart !== null ? Math.round(Number(raw.playerStart)) : null,
      playerRemaining,
      playerLosses,
      woundedRecoverable,
      fatalities,
      enemyStart: raw.enemyStart !== undefined && raw.enemyStart !== null ? Math.round(Number(raw.enemyStart)) : null,
      enemyRemaining,
      enemyLosses,
      prisonersTaken: prisonersCaptured,
      prisonersCaptured,
      nobleCaptives,
      ransomValueSM,
      arrowsUsed: raw.arrowsUsed !== undefined && raw.arrowsUsed !== null ? Math.max(0, Math.round(Number(raw.arrowsUsed))) : 0,
      equipmentWearPct: raw.equipmentWearPct !== undefined && raw.equipmentWearPct !== null ? Math.max(0, Math.round(Number(raw.equipmentWearPct))) : (outcome === 'victory' ? 4 : 7),
      operationalFatigueDelta: raw.operationalFatigueDelta !== undefined && raw.operationalFatigueDelta !== null ? Math.max(0, Math.round(Number(raw.operationalFatigueDelta))) : (outcome === 'victory' ? 12 : 20),
      endingMoraleAvg: raw.endingMoraleAvg !== undefined && raw.endingMoraleAvg !== null ? Math.max(0, Math.min(100, Math.round(Number(raw.endingMoraleAvg)))) : null,
      eldarWoundedSevere: Boolean(raw.eldarWoundedSevere),
      enemyPolityId: raw.enemyPolityId ? String(raw.enemyPolityId) : null,
      enemyName: raw.enemyName ? String(raw.enemyName) : null,
      enemyCommanderName: raw.enemyCommanderName ? String(raw.enemyCommanderName) : null,
      campaignId: raw.campaignId ? String(raw.campaignId) : null,
      campaignStage: raw.campaignStage !== undefined && raw.campaignStage !== null ? Number(raw.campaignStage) : null,
      campaignCaptureOnDefeat: Boolean(raw.campaignCaptureOnDefeat),
      campaignCaptureOnVictory: Boolean(raw.campaignCaptureOnVictory),
      unitCasualtiesByRole: (raw.unitCasualtiesByRole && typeof raw.unitCasualtiesByRole === 'object' && !Array.isArray(raw.unitCasualtiesByRole))
        ? { ...raw.unitCasualtiesByRole }
        : null
    }
  };
}


/**
 * Build a restricted tactical-theatre descriptor for a discovered Deep Reach node.
 * It is separate from the surface settlement and province route graph.
 */
export function mapDeepReachTacticalSpec(nodeId) {
  const node = DEEP_REACH_NODES.find(item => item.id === nodeId);
  if (!node) return null;
  return {
    id: 'deep_reach_gallery',
    locationId: node.id,
    title: node.name + ' — Subterranean Engagement',
    subtitle: 'Restricted sight lines · finite carried supplies · structural and environmental risk',
    terrainType: 'underground_gallery',
    isUnderground: true,
    enemyEncircled: false,
    enemyCountScale: 0.55,
    cavalryAllowed: false,
    artilleryAllowed: false,
    shieldwallAllowed: false,
    squareAllowed: false,
    rules: { ...DEEP_REACH_TACTICAL_RULES }
  };
}
