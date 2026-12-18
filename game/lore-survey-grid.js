/**
 * Interactive Survey Mini-Grid Preview for the Lore Reader (game/lore-survey-grid.js)
 * Computes a deterministic 7x7 grid of surveyed survey cells, canonical border pillars
 * (P-001..P-121), watch stations (WS-01..WS-31), and neighbouring seats around any
 * active settlement using the repository's canonical geography and Great Survey anchors.
 */

import { CANON_ANCHORS, CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { CHRONICLE_SURVEY_SECTORS } from './chronicle-book.js';

const WORLD_W = 16000;
const WORLD_H = 9600;
const KM_PER_PX = 0.24;
const CELL_STEP_PX = 185; // ~44.4 km per regional survey cell (or 18 km in tight Domain survey scale)

const TERRAIN_META = Object.freeze({
  mountain_keep: { label: 'Mountain Bastion', fill: '#353e4e', stroke: '#7b8aa1' },
  mountain_pass: { label: 'Alpine Pass', fill: '#40485a', stroke: '#9aa7bc' },
  highland_vale: { label: 'Highland Vale', fill: '#33463c', stroke: '#6c8d7b' },
  river_valley: { label: 'River Crossing', fill: '#284552', stroke: '#6899ad' },
  forest_march: { label: 'Timber & March', fill: '#283f2e', stroke: '#61876b' },
  steppe_plain: { label: 'Open Steppe', fill: '#4c442d', stroke: '#9c8b5e' },
  coastal_bay: { label: 'Coastal Reach', fill: '#203b52', stroke: '#5d8eb5' },
  frontier_ridge: { label: 'Surveyed Ridge', fill: '#453932', stroke: '#b28e5c' }
});

const GARAMOV_DOMAIN_IDS = new Set(
  CANON_SETTLEMENTS.filter(s => (s.polityId || s.polity) === 'garamov_domain').map(s => s.id)
);

function escHtml(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function deterministicHash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function compassBearing(dx, dy) {
  if (dx === 0 && dy === 0) return 'Center';
  const deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  if (deg >= 337.5 || deg < 22.5) return 'East';
  if (deg < 67.5) return 'Southeast';
  if (deg < 112.5) return 'South';
  if (deg < 157.5) return 'Southwest';
  if (deg < 202.5) return 'West';
  if (deg < 247.5) return 'Northwest';
  if (deg < 292.5) return 'North';
  return 'Northeast';
}

function inferCellTerrain(settlement, dx, dy, hash) {
  const baseTerrain = String(settlement?.terrain || '').toLowerCase();
  if (dx === 0 && dy === 0) {
    if (baseTerrain.includes('mountain') || baseTerrain.includes('glacier') || baseTerrain.includes('cliff')) return 'mountain_keep';
    if (baseTerrain.includes('coast') || baseTerrain.includes('island') || baseTerrain.includes('port')) return 'coastal_bay';
    if (baseTerrain.includes('river') || baseTerrain.includes('bridge')) return 'river_valley';
    if (baseTerrain.includes('steppe') || baseTerrain.includes('plain')) return 'steppe_plain';
    if (baseTerrain.includes('forest') || baseTerrain.includes('wood')) return 'forest_march';
    return 'highland_vale';
  }
  if (GARAMOV_DOMAIN_IDS.has(settlement?.id)) {
    const ring = Math.max(Math.abs(dx), Math.abs(dy));
    if (ring === 3) return 'frontier_ridge';
    if (dy < 0 && ring >= 2) return 'mountain_pass';
    if (dy > 0 && Math.abs(dx) <= 1) return 'river_valley';
    return hash % 3 === 0 ? 'forest_march' : 'highland_vale';
  }
  if (baseTerrain.includes('coast') || baseTerrain.includes('island')) {
    return (dx < 0 || dy > 1) ? 'coastal_bay' : 'highland_vale';
  }
  if (baseTerrain.includes('steppe')) return hash % 4 === 0 ? 'frontier_ridge' : 'steppe_plain';
  if (baseTerrain.includes('forest')) return hash % 3 === 0 ? 'river_valley' : 'forest_march';
  const pool = ['highland_vale', 'mountain_pass', 'river_valley', 'forest_march', 'frontier_ridge'];
  return pool[hash % pool.length];
}

export function resolveActiveSettlementForLoreEntry(entry, settlements = CANON_SETTLEMENTS) {
  const list = Array.isArray(settlements) && settlements.length ? settlements : CANON_SETTLEMENTS;
  const byId = new Map(list.map(s => [s.id, s]));

  if (entry?.locationId && byId.has(entry.locationId)) {
    return byId.get(entry.locationId);
  }
  if (entry?.polityId) {
    const pol = POLITIES.find(p => p.id === entry.polityId);
    if (pol?.capitalId && byId.has(pol.capitalId)) return byId.get(pol.capitalId);
    const firstInPol = list.find(s => (s.polityId || s.polity) === entry.polityId);
    if (firstInPol) return firstInPol;
  }
  const blob = `${entry?.title || ''} ${entry?.summary || ''} ${entry?.body || ''}`.toLowerCase();
  if (blob.trim()) {
    for (const s of list) {
      const name = String(s.name || '').toLowerCase();
      if (name.length >= 5 && blob.includes(name)) return s;
    }
  }
  return byId.get('blackthorne_keep') || list[0];
}

export function buildSurveyMiniGridModel(settlementId, options = {}) {
  const settlements = Array.isArray(options.settlements) && options.settlements.length
    ? options.settlements
    : CANON_SETTLEMENTS;
  const settlement = settlements.find(s => s.id === settlementId)
    || settlements.find(s => s.id === 'blackthorne_keep')
    || settlements[0];
  const gridSize = 7;
  const half = Math.floor(gridSize / 2); // 3
  const isGaramovDomain = GARAMOV_DOMAIN_IDS.has(settlement.id) || (settlement.polityId || settlement.polity) === 'garamov_domain';
  const cellStepPx = isGaramovDomain ? 95 : CELL_STEP_PX;
  const cellKm = Number((cellStepPx * KM_PER_PX).toFixed(1));

  const baseCol = Math.max(10, Math.round((Number(settlement.x || 4200) / WORLD_W) * 180));
  const baseRow = Math.max(10, Math.round((Number(settlement.y || 2400) / WORLD_H) * 110));

  // Map nearby canonical settlements onto cells when they fall within the 7x7 regional window
  const nearbySettlements = [];
  const settlementByRel = new Map();
  for (const other of settlements) {
    if (other.id === settlement.id) continue;
    const rawDx = Number(other.x || 0) - Number(settlement.x || 0);
    const rawDy = Number(other.y || 0) - Number(settlement.y || 0);
    const distKm = Math.round(Math.hypot(rawDx, rawDy) * KM_PER_PX);
    const gx = Math.round(rawDx / cellStepPx);
    const gy = Math.round(rawDy / cellStepPx);
    if (Math.abs(gx) <= half && Math.abs(gy) <= half && !(gx === 0 && gy === 0)) {
      const key = `${gx},${gy}`;
      if (!settlementByRel.has(key)) {
        const item = { id: other.id, name: other.name, polity: other.polityId || other.polity, gx, gy, distKm, bearing: compassBearing(gx, gy) };
        settlementByRel.set(key, item);
        nearbySettlements.push(item);
      }
    }
  }
  nearbySettlements.sort((a, b) => a.distKm - b.distKm);

  // Place canonical border pillars (P-001..P-121 for Garamov Domain, or imperial frontier milestones)
  // deterministically along perimeter cells around the active settlement.
  const sectors = Array.isArray(CHRONICLE_SURVEY_SECTORS) && CHRONICLE_SURVEY_SECTORS.length
    ? CHRONICLE_SURVEY_SECTORS
    : [{ code: 'Sector I', name: 'North Frostwall', pillars: 'P-001–P-024' }];

  const perimeterCoords = [
    [-2, -3], [0, -3], [2, -3],
    [3, -2], [3, 0], [3, 2],
    [2, 3], [0, 3], [-2, 3],
    [-3, 2], [-3, 0], [-3, -2]
  ];
  const seedOffset = deterministicHash(settlement.id) % 109;
  const pillars = [];
  const pillarByRel = new Map();
  perimeterCoords.forEach(([gx, gy], idx) => {
    const pillarTotal = CANON_ANCHORS.principalPillars || 121;
    const watchTotal = CANON_ANCHORS.watchStations || 31;
    const pillarNum = isGaramovDomain
      ? ((seedOffset + idx * 10) % pillarTotal) + 1
      : ((seedOffset + idx * 7) % 88) + 1;
    const code = isGaramovDomain
      ? `P-${String(pillarNum).padStart(3, '0')}`
      : `BM-${String(pillarNum).padStart(2, '0')}`;
    const watchStation = isGaramovDomain && idx % 2 === 0
      ? `WS-${String(((seedOffset + idx * 3) % watchTotal) + 1).padStart(2, '0')}`
      : null;
    const sector = sectors[idx % sectors.length];
    const cairnCount = 2 + ((seedOffset + idx) % 4);
    const pillar = {
      code,
      kind: isGaramovDomain ? 'Great Survey Border Pillar' : 'Regional Frontier Marker',
      watchStation,
      cairnCount,
      sectorLabel: isGaramovDomain ? (sector?.name || sector?.title || `Survey Sector ${(idx % 7) + 1}`) : `${settlement.name} Perimeter`,
      gx,
      gy,
      distKm: Math.round(Math.hypot(gx, gy) * cellKm),
      bearing: compassBearing(gx, gy)
    };
    pillarByRel.set(`${gx},${gy}`, pillar);
    pillars.push(pillar);
  });

  const cells = [];
  for (let gy = -half; gy <= half; gy++) {
    for (let gx = -half; gx <= half; gx++) {
      const col = baseCol + gx;
      const row = baseRow + gy;
      const key = `${gx},${gy}`;
      const h = deterministicHash(`${settlement.id}:${col}:${row}`);
      const terrain = inferCellTerrain(settlement, gx, gy, h);
      const tMeta = TERRAIN_META[terrain] || TERRAIN_META.highland_vale;
      const isCenter = gx === 0 && gy === 0;
      const pillar = pillarByRel.get(key) || null;
      const nearbySeat = settlementByRel.get(key) || null;
      const ring = Math.max(Math.abs(gx), Math.abs(gy));
      const surveyStatus = isCenter
        ? 'Active Settlement Seat'
        : pillar
          ? (isGaramovDomain ? 'Closed-Frontier Pillar Line' : 'Imperial Boundary Line')
          : nearbySeat
            ? 'Surveyed Neighbour Seat'
            : ring <= 1
              ? 'Inner Garrison Survey Cell'
              : 'Outer Surveyed Cell';
      const elevationM = isGaramovDomain
        ? Math.round(1450 + ring * 340 + (h % 620))
        : Math.round(180 + ring * 110 + (h % 480));

      cells.push({
        key,
        gx,
        gy,
        col,
        row,
        cellId: `SC-${String(col).padStart(3, '0')}-${String(row).padStart(3, '0')}`,
        terrain,
        terrainLabel: tMeta.label,
        fill: tMeta.fill,
        stroke: tMeta.stroke,
        elevationM,
        distKm: Math.round(Math.hypot(gx, gy) * cellKm),
        bearing: compassBearing(gx, gy),
        isCenter,
        pillar,
        nearbySeat,
        surveyStatus
      });
    }
  }

  return {
    settlement,
    isGaramovDomain,
    gridSize,
    cellKm,
    cells,
    pillars,
    nearbySettlements,
    surveyMeta: {
      totalPillars: CANON_ANCHORS.principalPillars,
      totalCairns: CANON_ANCHORS.subsidiaryCairns,
      watchStations: CANON_ANCHORS.watchStations,
      perimeterKm: CANON_ANCHORS.domainFrontierKm,
      areaKm2: CANON_ANCHORS.domainAreaKm2
    }
  };
}

export function renderSurveyMiniGridHTML(model, selectedKey = '0,0', settlementOptions = CANON_SETTLEMENTS) {
  if (!model || !model.settlement) return '';
  const activeCell = model.cells.find(c => c.key === selectedKey)
    || model.cells.find(c => c.isCenter)
    || model.cells[0];
  const pol = POLITIES.find(p => p.id === (model.settlement.polityId || model.settlement.polity));
  const quickSeats = (Array.isArray(settlementOptions) ? settlementOptions : CANON_SETTLEMENTS).slice(0, 24);
  if (!quickSeats.some(s => s.id === model.settlement.id)) {
    quickSeats.unshift(model.settlement);
  }

  const cellsHtml = model.cells.map(cell => {
    const isSel = cell.key === activeCell.key;
    const classes = [
      'survey-cell-btn',
      cell.isCenter ? 'is-center' : '',
      cell.pillar ? 'has-pillar' : '',
      cell.nearbySeat ? 'has-seat' : '',
      isSel ? 'is-selected' : ''
    ].filter(Boolean).join(' ');
    const badge = cell.isCenter
      ? '★'
      : cell.pillar
        ? '▲'
        : cell.nearbySeat
          ? '◆'
          : '·';
    const shortTag = cell.isCenter
      ? 'SEAT'
      : cell.pillar
        ? cell.pillar.code
        : cell.nearbySeat
          ? cell.nearbySeat.name.slice(0, 6)
          : `${cell.col},${cell.row}`;
    const ariaLabel = cell.isCenter
      ? `${model.settlement.name} active settlement cell ${cell.cellId}`
      : cell.pillar
        ? `Border pillar ${cell.pillar.code} (${cell.bearing}, ${cell.distKm} km) in cell ${cell.cellId}`
        : cell.nearbySeat
          ? `Nearby seat ${cell.nearbySeat.name} (${cell.distKm} km) in cell ${cell.cellId}`
          : `Survey cell ${cell.cellId}, ${cell.terrainLabel}, ${cell.distKm} km ${cell.bearing}`;

    return `<button type="button" class="${classes}" data-survey-cell="${escHtml(cell.key)}" aria-pressed="${isSel ? 'true' : 'false'}" aria-label="${escHtml(ariaLabel)}" style="--cell-fill:${cell.fill};--cell-stroke:${cell.stroke}" title="${escHtml(ariaLabel)}">` +
      `<span class="survey-cell-icon" aria-hidden="true">${badge}</span>` +
      `<span class="survey-cell-tag">${escHtml(shortTag)}</span>` +
    `</button>`;
  }).join('');

  return `
    <section class="lore-survey-card" data-testid="lore-survey-minigrid" aria-label="Interactive survey cells and border pillars mini-grid">
      <div class="lore-survey-head">
        <div>
          <div class="lore-survey-kicker">${model.isGaramovDomain ? 'GREAT GARAMOV SURVEY · CLOSED FRONTIER GRID' : 'CONTINENTAL SURVEY MINI-GRID'}</div>
          <h5 class="lore-survey-title">${escHtml(model.settlement.name)} · ${model.cells.length} Survey Cells &amp; ${model.pillars.length} Border Pillars</h5>
        </div>
        <label class="lore-survey-seat-picker">
          <span class="sr-only">Active settlement for survey mini-grid</span>
          <select class="lore-survey-select" data-survey-seat-select="1" aria-label="Select active settlement for survey mini-grid">
            ${quickSeats.map(s => `<option value="${escHtml(s.id)}" ${s.id === model.settlement.id ? 'selected' : ''}>${escHtml(s.name)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="lore-survey-layout">
        <div class="lore-survey-grid-wrap">
          <div class="lore-survey-grid" role="grid" aria-label="7 by 7 surveyed cells around ${escHtml(model.settlement.name)}">
            ${cellsHtml}
          </div>
          <div class="lore-survey-legend">
            <span><strong class="leg-seat">★</strong> Active Seat</span>
            <span><strong class="leg-pillar">▲</strong> Border Pillar (${model.isGaramovDomain ? 'P-001–P-121' : 'Frontier'})</span>
            <span><strong class="leg-nearby">◆</strong> Nearby Seat</span>
            <span>~${model.cellKm} km / cell</span>
          </div>
        </div>
        <div class="lore-survey-inspector" id="loreSurveyInspector" data-testid="lore-survey-inspector" aria-live="polite">
          <div class="survey-insp-code">${escHtml(activeCell.cellId)} · ${escHtml(activeCell.surveyStatus)}</div>
          <strong>${activeCell.isCenter ? escHtml(model.settlement.name) : activeCell.pillar ? `${escHtml(activeCell.pillar.code)} · ${escHtml(activeCell.pillar.kind)}` : activeCell.nearbySeat ? escHtml(activeCell.nearbySeat.name) : escHtml(activeCell.terrainLabel)}</strong>
          <div class="survey-insp-rows">
            <div><span>Terrain &amp; Elevation</span><b>${escHtml(activeCell.terrainLabel)} · ${activeCell.elevationM.toLocaleString('en-US')} m</b></div>
            <div><span>Bearing &amp; Range</span><b>${activeCell.isCenter ? `Seat Origin (${escHtml(pol?.shortName || 'Realm')})` : `${activeCell.distKm} km ${escHtml(activeCell.bearing)}`}</b></div>
            ${activeCell.pillar ? `<div><span>Survey Marker</span><b>${escHtml(activeCell.pillar.sectorLabel)} · ${activeCell.pillar.cairnCount} cairns${activeCell.pillar.watchStation ? ` · ${escHtml(activeCell.pillar.watchStation)}` : ''}</b></div>` : ''}
            ${activeCell.nearbySeat ? `<div><span>Linked Seat</span><b>${escHtml(activeCell.nearbySeat.name)} (${activeCell.nearbySeat.distKm} km)</b></div>` : ''}
          </div>
          <div class="survey-insp-foot">
            ${model.isGaramovDomain
              ? `Domain Survey Anchor: ${model.surveyMeta.areaKm2.toLocaleString('en-US')} km² · ${model.surveyMeta.perimeterKm} km frontier · ${model.surveyMeta.totalPillars} pillars · ${model.surveyMeta.totalCairns} cairns · ${model.surveyMeta.watchStations} watch stations.`
              : `Regional survey centered on ${escHtml(model.settlement.name)} (${escHtml(pol?.name || 'Continental Realm')}). Select any cell or ▲ marker to inspect coordinates.`}
          </div>
        </div>
      </div>
    </section>
  `;
}
