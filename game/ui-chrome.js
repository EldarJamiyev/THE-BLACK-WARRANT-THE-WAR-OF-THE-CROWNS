/**
 * UI Chrome: Top Sovereign Metrics, Left 12-Tab Statecraft Rail,
 * Bottom Bannerlord Command Dock, Outliner Timers, and 2-Column Icon-Badge Map Lenses.
 */

import { MAP_LENSES } from './map-renderer.js';
import { storyCardBridge } from './story-card-bridge.js';
import { renderHeraldicBannerHTML } from './heraldry.js';

export function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export const LEFT_DRAWERS = [
  { id: 'court',        icon: '♛', label: 'Court & Council',        hotkey: 'Shift+1' },
  { id: 'realm',        icon: '⚖', label: 'Realm, Laws & Estates',  hotkey: 'Shift+2' },
  { id: 'dynasty',      icon: '♜', label: 'Dynasty & Regency',      hotkey: 'Shift+3' },
  { id: 'pops',         icon: '❖', label: 'POPs & Census (31,600)', hotkey: 'Shift+4' },
  { id: 'budget',       icon: '¤', label: 'Budget & Minting',       hotkey: 'Shift+5' },
  { id: 'production',   icon: '⚒', label: 'Production & 36 Goods',  hotkey: 'Shift+6' },
  { id: 'trade',        icon: '⇄', label: 'Trade & Caravans',       hotkey: 'Shift+7' },
  { id: 'construction', icon: '⌂', label: 'Fief Construction',      hotkey: 'Shift+8' },
  { id: 'diplomacy',    icon: '✦', label: 'High Throne & Electors', hotkey: 'Shift+9' },
  { id: 'intrigue',     icon: '◈', label: 'Intelligence & Roguery', hotkey: 'Shift+0' },
  { id: 'military',     icon: '⚔', label: 'Black Banner & Logistics', hotkey: 'F11' },
  { id: 'chronicle',    icon: '▤', label: 'Chronicle & Decrees',    hotkey: 'F12' }
];

export function renderLeftRailHTML(sim, activeDrawerId = null) {
  const s = sim?.state || {};
  const openCases = (s.politics?.highCourtCases || []).filter(c => !c.resolved).length;
  const activeBuilds = (s.economy?.constructionQueue || []).length;
  const musterActive = (s.logistics?.blackBanner?.musterHoursRemaining || 0) > 0 ? '!' : 0;
  const activeHooks = (s.roguery?.hooks || []).length;
  const unreadAlerts = (s.alerts || []).filter(a => !a.read).length;
  const badges = {
    court: openCases,
    construction: activeBuilds,
    military: musterActive,
    intrigue: activeHooks,
    diplomacy: unreadAlerts > 0 ? unreadAlerts : 0
  };
  return LEFT_DRAWERS.map(d => {
    const b = badges[d.id];
    const badgeHtml = b ? `<span class="rail-badge">${esc(b)}</span>` : '';
    return `
      <button type="button" class="rail-btn ${activeDrawerId === d.id ? 'active' : ''}" data-drawer="${d.id}" data-tooltip="${esc(d.label)} (${esc(d.hotkey)})" title="${esc(d.label)} (${esc(d.hotkey)})" aria-label="${esc(d.label)}">
        ${d.icon}${badgeHtml}
      </button>
    `;
  }).join('');
}

export const BOTTOM_DOCK = [
  { id: 'character',    key: 'C',  label: '1,000 Skills' },
  { id: 'inventory',    key: 'I',  label: '3-Outfits' },
  { id: 'military',     key: 'P',  label: 'Black Banner' },
  { id: 'chronicle',    key: 'J',  label: 'Chronicle' },
  { id: 'encyclopedia', key: 'N',  label: '548 Cards & Art' },
  { id: 'diplomacy',    key: 'L',  label: 'Electors' },
  { id: 'camp',         key: 'M',  label: 'Camp' },
  { id: 'saves',        key: 'F5', label: 'Save / Export' }
];

export function renderTopMetrics(sim) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const electorsFor = sim.getElectorSupportCount();
  const grain = Math.round(s.economy.grainStoresT);
  const dailyBurn = 12 + (bb.mobilizedStrength || 200) * 0.015;
  const grainWeeks = Math.max(0, Math.round((grain / Math.max(1, dailyBurn)) / 7));
  const grainClass = grain < 900 ? 'warn' : 'good';
  return `
    <div class="hud-metric">
      <small>Treasury</small>
      <strong class="gold">${Math.round(s.economy.treasurySM).toLocaleString()} SM</strong>
    </div>
    <div class="hud-metric">
      <small>Winter Grain</small>
      <strong class="${grainClass}">${grain.toLocaleString()} t (${grainWeeks}w)</strong>
    </div>
    <div class="hud-metric hud-metric--banner">
      <small>Black Banner</small>
      <div class="hud-metric-inline">
        ${renderHeraldicBannerHTML('black_banner', { size: 'sm', className: 'hud-mini-banner' })}
        <strong>${bb.mobilizedStrength} / ${bb.totalSworn}</strong>
      </div>
    </div>
    <div class="hud-metric">
      <small>Electors</small>
      <strong class="${electorsFor >= 4 ? 'good' : 'gold'}">${electorsFor} / 7</strong>
    </div>
    <div class="hud-metric">
      <small>Epithet</small>
      <strong>${esc(sim.getPublicEpithet())}</strong>
    </div>
  `;
}

export function renderOutlinerTimers(sim, mapRenderer) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const items = [];

  if (bb.musterHoursRemaining > 0) {
    items.push({
      title: `Black Banner Muster (${bb.musterStage})`,
      detail: `${bb.mobilizedStrength} → ${bb.targetMuster} sworn · ${bb.musterHoursRemaining}h left`
    });
  } else {
    items.push({
      title: `Black Banner (${bb.musterStage})`,
      detail: `${bb.mobilizedStrength} / ${bb.totalSworn} active (200 central cadre)`
    });
  }
  for (const c of s.economy.constructionQueue) {
    items.push({
      title: `Building: ${c.name}`,
      detail: `${c.daysRemaining} / ${c.totalDays} days remaining`
    });
  }
  const activeCouriers = s.parties.filter(p => p.archetype === 'courier' && !p.payloadDelivered);
  for (const co of activeCouriers) {
    items.push({
      title: co.name,
      detail: `En route at ${co.speedKmDay} km/day toward ${sim.graph.getNode(co.targetNodeId)?.name || 'Frontier'}`
    });
  }
  if (s.economy.pendingGrainImportsT > 1) {
    items.push({
      title: 'Goldmere Grain Convoy',
      detail: `${Math.round(s.economy.pendingGrainImportsT)} t clearing Frostgate Yard`
    });
  }
  items.push({
    title: `Weather: ${s.weather.season}`,
    detail: s.weather.activeAlert
  });
  items.push({
    id: 'zoom',
    title: mapRenderer.getZoomTier().name,
    detail: `Scale ${mapRenderer.scale.toFixed(2)}× · 24,000 locations · ${storyCardBridge.extendedCount || 548} cards`
  });

  return items.map(it => `
    <div class="timer-item" ${it.id === 'zoom' ? 'data-testid="outliner-zoom-readout"' : ''}>
      <strong>${esc(it.title)}</strong>
      <small>${esc(it.detail)}</small>
    </div>
  `).join('');
}

const LENS_META = {
  political:       { icon: '♛', short: 'Political',  desc: 'Sovereign borders and realm allegiance' },
  parchment_atlas: { icon: '◫', short: 'Parchment',  desc: 'Illuminated vellum cartographic atlas' },
  locations_24k:   { icon: '❖', short: '24k Locs',   desc: '24,000 Continental baronies and holdings' },
  frontier_writs:  { icon: '⛨', short: 'Writs',      desc: '565.0 km Closed Frontier pillars and watchtowers' },
  trade:           { icon: '⇄', short: 'Trade',      desc: 'Continental grain, iron, and barge routes' },
  supply:          { icon: '⚑', short: 'Supply',     desc: 'Winter logistics corridors and depots' },
  pops_unrest:     { icon: '◈', short: 'Unrest',     desc: 'Domain and regional population stability' },
  electors:        { icon: '✦', short: 'Electors',   desc: 'High Throne Elector seats and leanings' },
  terrain:         { icon: '⛰', short: 'Terrain',    desc: 'Elevation contours, passes, and fens' },
  weather:         { icon: '☁', short: 'Weather',    desc: 'Late Autumn frost, rain, and snow fronts' },
  fog_of_war:      { icon: '◐', short: 'Fog',        desc: 'Courier visibility and watchtower sightlines' }
};

export function renderMapLensesHTML(activeLens) {
  return MAP_LENSES.map(l => {
    const meta = LENS_META[l.id] || { icon: '◆', short: l.label, desc: l.label };
    const tooltip = `${l.label}${l.key ? ` [${l.key}]` : ''} — ${meta.desc}`;
    return `
      <button type="button" class="lens-btn ${activeLens === l.id ? 'active' : ''}" data-action="set-lens" data-lens="${l.id}" title="${esc(tooltip)}" aria-label="${esc(tooltip)}">
        <span class="lens-icon" aria-hidden="true">${meta.icon}</span>
        <span class="lens-name">${esc(meta.short)}</span>
        ${l.key ? `<kbd class="lens-key">${esc(l.key)}</kbd>` : ''}
      </button>
    `;
  }).join('');
}
