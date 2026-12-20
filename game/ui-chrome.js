/**
 * UI Chrome: Top Sovereign Metrics, Left 12-Tab Statecraft Rail,
 * Bottom Bannerlord Command Dock, Outliner Timers, and 2-Column Icon-Badge Map Lenses.
 */

import { MAP_LENSES } from './map-renderer.js';
import { storyCardBridge } from './story-card-bridge.js';
import { renderHeraldicBannerHTML } from './heraldry.js';
import { compute30DayForecast, computeSupplyWarningTier } from './economy.js';
import { computeTerritorialFiscalImpact } from './territorial-engine.js';
import { t, formatCanonicalNumber } from './i18n.js';

export function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export const LEFT_DRAWERS = [
  { id: 'court',        group: 'governance', icon: '♛', label: 'Court & Council',        hotkey: 'Alt+1' },
  { id: 'realm',        group: 'governance', icon: '⚖', label: 'Realm, Laws & Estates',  hotkey: 'Alt+2' },
  { id: 'dynasty',      group: 'governance', icon: '♜', label: 'Dynasty & Regency',      hotkey: 'Alt+3' },
  { id: 'diplomacy',    group: 'governance', icon: '✦', label: 'High Throne & Electors', hotkey: 'Alt+9' },
  { id: 'pops',         group: 'domain',     icon: '❖', label: 'POPs & Census (31,600)', hotkey: 'Alt+4' },
  { id: 'budget',       group: 'domain',     icon: '¤', label: 'Budget & Minting',       hotkey: 'Alt+5' },
  { id: 'production',   group: 'domain',     icon: '⚒', label: 'Production & 36 Goods',  hotkey: 'Alt+6' },
  { id: 'trade',        group: 'domain',     icon: '⇄', label: 'Trade & Caravans',       hotkey: 'Alt+7' },
  { id: 'construction', group: 'domain',     icon: '⌂', label: 'Fief Construction',      hotkey: 'Alt+8' },
  { id: 'intrigue',     group: 'operations', icon: '◈', label: 'Intelligence & Roguery', hotkey: 'Alt+0' },
  { id: 'military',     group: 'operations', icon: '⚔', label: 'Black Banner & Logistics', hotkey: 'Alt+-' },
  { id: 'chronicle',    group: 'operations', icon: '▤', label: 'Chronicle & Decrees',    hotkey: 'Alt+=' },
  { id: 'underworld',   group: 'operations', icon: '⛏', label: 'The Deep Reach',             hotkey: 'Alt+R' },
  { id: 'frontier',     group: 'operations', icon: '❄', label: 'Blackfrost & Frontier',      hotkey: 'Alt+G' }
];

export function renderLeftRailHTML(sim, activeDrawerId = null) {
  const s = sim?.state || {};
  const openCases = (s.politics?.highCourtCases || []).filter(c => !c.resolved).length;
  const activeBuilds = (s.economy?.constructionQueue || []).length;
  const musterActive = (s.logistics?.blackBanner?.musterHoursRemaining || 0) > 0 ? '!' : 0;
  const openAnomalies = (s.intelligence?.anomalies || []).filter(a => a.detectedByOdran && a.status === 'flagged').length;
  const activeHooks = (s.roguery?.hooks || []).length + openAnomalies;
  const unreadAlerts = (s.alerts || []).filter(a => !a.read).length;
  const badges = {
    court: openCases,
    construction: activeBuilds,
    military: musterActive,
    intrigue: activeHooks,
    diplomacy: unreadAlerts > 0 ? unreadAlerts : 0
  };
  const railSubtitles = {
    court: 'Briefing & Council',
    realm: 'Laws & Compact',
    dynasty: 'House & Regency',
    diplomacy: `${sim?.getElectorSupportCount?.() ?? 1}/7 Electors`,
    pops: 'Census: 31,600',
    budget: 'Treasury & Mint',
    production: '36 Commodities',
    trade: 'Grain & Convoys',
    construction: 'Works & Forts',
    intrigue: 'Ciphers & Watch',
    military: `${s.logistics?.blackBanner?.mobilizedStrength ?? 200}/1,000 Sworn`,
    chronicle: 'Annals & Cards',
    underworld: 'Korvin Varga · Frost-Ledger',
    frontier: `${s.blackfrost?.condition || 'Weather watch'} · ${s.blackfrost?.watchNetwork?.reportingStations ?? 31}/31 reports`
  };
  let lastGroup = null;
  const headerHtml = `<div class="rail-section-banner" aria-hidden="true"><span>DOMINION &amp; COURT</span></div>`;
  return headerHtml + LEFT_DRAWERS.map(d => {
    const divider = (lastGroup && lastGroup !== d.group)
      ? `<div class="rail-divider" role="separator" data-group="${esc(d.group)}"></div>`
      : '';
    lastGroup = d.group;
    const b = badges[d.id];
    const badgeHtml = b ? `<span class="rail-badge">${esc(b)}</span>` : '';
    const isActive = activeDrawerId === d.id;
    const localizedLabel = t(`ui.drawer.${d.id}`, null, d.label);
    const shortTitle = localizedLabel.split('(')[0].trim();
    const sub = railSubtitles[d.id] || '';
    return `${divider}
      <button type="button" class="rail-btn ${isActive ? 'active' : ''}" data-drawer="${d.id}" data-bw-id="drawer-btn-${d.id}" data-testid="drawer-btn-${d.id}" data-group="${esc(d.group)}" data-tooltip="${esc(localizedLabel)} (${esc(d.hotkey)})" title="${esc(localizedLabel)} (${esc(d.hotkey)})" aria-label="${esc(localizedLabel)}">
        <span class="rail-btn-icon" aria-hidden="true">${d.icon}</span>
        <span class="rail-btn-copy">
          <span class="rail-btn-title">${esc(shortTitle)}</span>
          ${sub ? `<span class="rail-btn-sub">${esc(sub)}</span>` : ''}
        </span>
        ${isActive ? '<span class="artisan-wax-seal rail-wax-seal" aria-hidden="true">✦</span>' : ''}
        ${badgeHtml}
      </button>
    `;
  }).join('');
}

export const BOTTOM_DOCK = [
  { id: 'character',    key: 'C',  label: '1,000 Skills' },
  { id: 'inventory',    key: 'I',  label: '3-Outfits' },
  { id: 'military',     key: 'P',  label: 'Black Banner' },
  { id: 'chronicle',    key: 'J',  label: 'Chronicle' },
  { id: 'encyclopedia', key: 'N',  label: '1,025 Cards & Art' },
  { id: 'diplomacy',    key: 'L',  label: 'Electors' },
  { id: 'camp',         key: 'M',  label: 'Camp' },
  { id: 'saves',        key: 'F5', label: 'Save / Export' }
];

export function renderTopMetrics(sim) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const electorsFor = sim.getElectorSupportCount();
  const grain = Math.round(s.economy.grainStoresT);
  const forecast = compute30DayForecast(s.economy, s.logistics, Boolean(s.weather?.isWinter), computeTerritorialFiscalImpact(s, 'garamov_domain'));
  const grainWeeks = forecast.daysUntilGrainDeficit !== null
    ? Math.max(0, Math.round(forecast.daysUntilGrainDeficit / 7))
    : Math.max(0, Math.round((grain / Math.max(1, forecast.grossDailyGrainBurnT || 17)) / 7));
  const grainClass = grain < 900 ? 'warn' : 'good';
  const treasuryClass = s.economy.treasurySM < 4000 ? 'warn' : 'gold';
  return `
    <button type="button" class="hud-metric hud-metric--interactive" data-bw-id="metric-treasury" data-action="open-drawer-metric" data-drawer-target="budget" data-tooltip-metric="treasury" aria-label="Treasury details">
      <small>${esc(t('ui.topbar.treasury', null, 'Treasury'))}</small>
      <strong class="${treasuryClass}">${formatCanonicalNumber(Math.round(s.economy.treasurySM))} SM</strong>
    </button>
    <button type="button" class="hud-metric hud-metric--interactive" data-bw-id="metric-grain" data-action="open-drawer-metric" data-drawer-target="trade" data-tooltip-metric="grain" aria-label="Winter Grain details">
      <small>${esc(t('ui.topbar.winter_grain', null, 'Winter Grain'))}</small>
      <strong class="${grainClass}">${formatCanonicalNumber(grain)} t (${grainWeeks}w)</strong>
    </button>
    <button type="button" class="hud-metric hud-metric--banner hud-metric--interactive" data-bw-id="metric-banner" data-action="open-drawer-metric" data-drawer-target="military" data-tooltip-metric="banner" aria-label="Black Banner readiness">
      <small>${esc(t('ui.topbar.black_banner', null, 'Black Banner'))}</small>
      <div class="hud-metric-inline">
        ${renderHeraldicBannerHTML('black_banner', { size: 'sm', className: 'hud-mini-banner' })}
        <strong>${bb.mobilizedStrength} / ${bb.totalSworn}</strong>
      </div>
    </button>
    <button type="button" class="hud-metric hud-metric--interactive" data-bw-id="metric-electors" data-action="open-drawer-metric" data-drawer-target="diplomacy" data-tooltip-metric="electors" aria-label="Elector quorum breakdown">
      <small>${esc(t('ui.topbar.electors', null, 'Electors'))}</small>
      <strong class="${electorsFor >= 4 ? 'good' : 'gold'}">${electorsFor} / 7</strong>
    </button>
    <button type="button" class="hud-metric hud-metric--interactive" data-bw-id="metric-epithet" data-action="open-drawer-metric" data-drawer-target="chronicle" data-tooltip-metric="epithet" aria-label="Epithet and Chronicle">
      <small>${esc(t('ui.topbar.epithet', null, 'Epithet'))}</small>
      <strong>${esc(sim.getPublicEpithet())}</strong>
    </button>
  `;
}

export function renderTopAlertRibbon(sim) {
  if (!sim?.state) return '';
  const s = sim.state;
  const pills = [];

  if (s.politics?.activeDilemma) {
    pills.push({
      severity: 'critical',
      icon: '⚑',
      label: `Royal Writ: ${s.politics.activeDilemma.title}`,
      action: 'focus-dilemma',
      dilemmaId: s.politics.activeDilemma.id
    });
  }

  const grain = Math.round(s.economy?.grainStoresT || 0);
  const forecast = compute30DayForecast(s.economy, s.logistics, Boolean(s.weather?.isWinter), computeTerritorialFiscalImpact(s, 'garamov_domain'));
  const supplyWarn = computeSupplyWarningTier(s.economy, s.logistics, Boolean(s.weather?.isWinter));
  const grainDays = forecast.daysUntilGrainDeficit !== null
    ? Math.max(0, Math.round(forecast.daysUntilGrainDeficit))
    : Math.max(0, Math.round(grain / Math.max(1, forecast.grossDailyGrainBurnT || 17)));
  if (supplyWarn.tier !== 'nominal') {
    const labelByTier = {
      attrition_0d: 'Supply Exhausted (0d)',
      alert_5d: `Supply Alert (${supplyWarn.daysToGrainShortage ?? grainDays}d)`,
      advisory_14d: `Supply Advisory (${supplyWarn.daysToGrainShortage ?? grainDays}d)`
    };
    pills.push({
      severity: supplyWarn.tier === 'advisory_14d' ? 'warn' : 'critical',
      icon: supplyWarn.tier === 'attrition_0d' ? '⚠' : '✦',
      label: labelByTier[supplyWarn.tier] || `Grain ${grainDays}d`,
      action: 'open-drawer-metric',
      drawerTarget: 'trade',
      extraClass: supplyWarn.tier === 'attrition_0d' ? 'alert-pill--pulse' : ''
    });
  } else if (grainDays <= 35) {
    pills.push({
      severity: grainDays <= 18 ? 'critical' : 'warn',
      icon: '✦',
      label: `Grain ${grainDays}d`,
      action: 'open-drawer-metric',
      drawerTarget: 'trade'
    });
  }

  const anomaly = (s.intelligence?.anomalies || []).find(a => a.detectedByOdran && a.status === 'flagged');
  if (anomaly) {
    pills.push({
      severity: 'warn',
      icon: '◈',
      label: `Odran Lead: ${anomaly.cipherHash}`,
      action: 'open-drawer-metric',
      drawerTarget: 'intrigue'
    });
  }

  if (s.dynasty?.regency?.inEffect) {
    pills.push({
      severity: 'gold',
      icon: '♜',
      label: 'Aliya Regency Active',
      action: 'open-drawer-metric',
      drawerTarget: 'dynasty'
    });
  }

  const couriers = (s.parties || []).filter(p => p.archetype === 'courier' && !p.payloadDelivered);
  if (couriers.length > 0) {
    pills.push({
      severity: 'info',
      icon: '✉',
      label: `${couriers.length} Courier${couriers.length > 1 ? 's' : ''}`,
      action: 'focus-node',
      nodeTarget: couriers[0].currentNodeId || 'frostgate'
    });
  }

  const sieges = Object.values(s.logistics?.activeSieges || {}).filter(sg => sg && sg.active !== false);
  if (sieges.length > 0) {
    const sg = sieges[0];
    const locId = sg.settlementId || sg.locationId || '';
    const locName = sg.settlementName || sg.locationName || sim.graph?.getNode?.(locId)?.name || locId;
    pills.push({
      severity: 'critical',
      icon: '⚔',
      label: `Siege: ${locName}`,
      action: 'open-siege',
      nodeTarget: locId
    });
  }

  if (!pills.length) {
    pills.push({
      severity: 'calm',
      icon: '⚖',
      label: 'Frontier Quiet · 565 km Sealed',
      action: 'open-drawer-metric',
      drawerTarget: 'realm'
    });
  }

  return pills.slice(0, 4).map(p => `
    <button type="button" class="alert-pill alert-pill--${esc(p.severity)}${p.extraClass ? ` ${esc(p.extraClass)}` : ''}" data-action="alert-jump"
      data-jump-kind="${esc(p.action)}"
      data-drawer-target="${esc(p.drawerTarget || '')}"
      data-node-target="${esc(p.nodeTarget || '')}"
      data-dilemma-id="${esc(p.dilemmaId || '')}"
      title="${esc(p.label)}">
      <span aria-hidden="true">${p.icon}</span>
      <span>${esc(p.label)}</span>
    </button>
  `).join('');
}

export function renderSelectedForceStripHTML(sim) {
  if (!sim?.state) return '';
  const party = sim.state.logistics?.playerParty || {};
  const bb = sim.state.logistics?.blackBanner || {};
  const loc = sim.graph?.getNode(party.locationId) || { name: 'Blackthorne Keep' };
  const outfitNames = { dress_of_office: 'Regalia', campaign_steel: 'Campaign Steel', cloak_and_wool: 'Frost Wool' };
  const outfitLabel = outfitNames[party.activeOutfit] || 'Campaign Steel';
  const fatigue = Math.round(party.fatigue || 0);
  return `
    <div class="selected-force-pill" title="Selected Field Command — ${esc(loc.name)}">
      <span class="sfp-title"><strong>Eldar</strong> · ${esc(loc.name)}</span>
      <span class="sfp-stats tabular">${bb.mobilizedStrength || 200} Banner · ${outfitLabel} · Fat ${fatigue}%</span>
      <button type="button" class="rp-mini-btn" data-action="enter-current-settlement" title="Inspect active location">Keep/Hall</button>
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
    detail: `Scale ${mapRenderer.scale.toFixed(2)}× · 1,080 navigable locations (24,000 records) · ${formatCanonicalNumber((storyCardBridge.coreCount || 10) + (storyCardBridge.extendedCount || 1000))} cards`
  });

  return items.map(it => `
    <div class="timer-item" ${it.id === 'zoom' ? 'data-testid="outliner-zoom-readout"' : ''}>
      <strong>${esc(it.title)}</strong>
      <small>${esc(it.detail)}</small>
    </div>
  `).join('');
}

const LENS_META = {
  political:       { icon: '♛', short: 'Political',  desc: 'Sovereign borders, annexations, and realm allegiance' },
  parchment_atlas: { icon: '◫', short: 'Parchment',  desc: 'Illuminated vellum cartographic atlas' },
  diplomacy:       { icon: '⚖', short: 'Diplomacy',  desc: 'Treaties, truces, frontier permits, and hostile courts' },
  wars:            { icon: '⚔', short: 'Wars',       desc: 'Active belligerents, sieges, and diagonal occupation zones' },
  wars_occupation: { icon: '⚔', short: 'Wars & Occ.', desc: 'Active wars, diagonal military occupation stripes, and truce windows' },
  claims:          { icon: '☩', short: 'Claims',     desc: 'Fabricated claims, casus belli, and Elector seats' },
  claims_dejure:   { icon: '☩', short: 'Claims',     desc: 'De-jure claims, casus belli targets, and Elector seats' },
  economy:         { icon: '◈', short: 'Economy',    desc: 'Tax prosperity, trade hubs, and war devastation' },
  locations_24k:   { icon: '❖', short: '24k Locs',   desc: '24,000 Continental baronies and holdings' },
  frontier_writs:  { icon: '⛨', short: 'Writs',      desc: '565.0 km Closed Frontier pillars and watchtowers' },
  trade:           { icon: '⇄', short: 'Trade',      desc: 'Continental grain, iron, and barge routes' },
  supply:          { icon: '⚑', short: 'Supply',     desc: 'Winter logistics corridors and friendly depots' },
  pops_unrest:     { icon: '▲', short: 'Unrest',     desc: 'Domain and regional population stability' },
  electors:        { icon: '✦', short: 'Electors',   desc: 'High Throne Elector seats and live leanings' },
  terrain:         { icon: '⛰', short: 'Terrain',    desc: 'Elevation contours, passes, and fens' },
  weather:         { icon: '☁', short: 'Weather',    desc: 'Seasonal frost, rain, and winter snow fronts' },
  fog_of_war:      { icon: '◐', short: 'Fog',        desc: 'Courier visibility and watchtower sightlines' },
  economy_wealth:  { icon: '◈', short: 'Economy',    desc: 'Imperial wealth centres, tax cores, and war devastation' },
  military_garrison:{ icon: '🛡', short: 'Military',  desc: 'Fortified citadels, garrisons, and active siege fronts' }
};

export const LENS_LEGEND_SWATCHES = Object.freeze({
  political: [
    { color: '#d4b36e', label: 'Sovereign Realm Borders' },
    { color: 'repeating-linear-gradient(135deg,#c94a4a 0 4px,#2b3446 4px 8px)', label: 'Military Occupation' }
  ],
  parchment_atlas: [
    { color: '#d8c49a', label: 'Illuminated Vellum Polities' },
    { color: 'repeating-linear-gradient(135deg,#a9403e 0 4px,#d8c49a 4px 8px)', label: 'Occupied Territory' }
  ],
  diplomacy: [
    { color: '#d6ae58', label: 'Garamov Domain' },
    { color: '#3ea66c', label: 'Treaty / Pact' },
    { color: '#4a94ae', label: 'Active Truce' },
    { color: '#c4363a', label: 'At War' },
    { color: '#b86234', label: 'Hostile Court' }
  ],
  wars: [
    { color: '#da4040', label: 'Occupied Holding' },
    { color: '#c0363a', label: 'Player War Enemy' },
    { color: '#ce8038', label: 'AI Continental War' },
    { color: '#48769c', label: 'Truce Window' }
  ],
  wars_occupation: [
    { color: 'repeating-linear-gradient(135deg,#da4040 0 4px,#2b3446 4px 8px)', label: 'Military Occupation' },
    { color: '#c0363a', label: 'Player War Enemy' },
    { color: '#ce8038', label: 'AI Continental War' },
    { color: '#48769c', label: 'Truce Window' }
  ],
  claims: [
    { color: '#dc9836', label: 'Claim / Casus Belli' },
    { color: '#865cac', label: 'Elector Seat' },
    { color: '#9e6c42', label: 'Disputed Frontier' },
    { color: '#b69454', label: 'Domain Core' }
  ],
  claims_dejure: [
    { color: '#dc9836', label: 'Claim / Casus Belli' },
    { color: '#865cac', label: 'Elector Seat' },
    { color: '#9e6c42', label: 'Disputed Frontier' },
    { color: '#b69454', label: 'Domain Core' }
  ],
  economy: [
    { color: '#4aa872', label: 'Domain Tax Core' },
    { color: '#cca64a', label: 'Imperial Trade Hub' },
    { color: '#b26a38', label: 'Raided / Damaged' },
    { color: '#9e3a38', label: 'War-Devastated' }
  ],
  frontier_writs: [
    { color: '#d4b36e', label: 'Closed Frontier (565 km)' },
    { color: '#449866', label: 'Sealed Passage Permit' },
    { color: '#303642', label: 'Unpermitted Realm' }
  ],
  supply: [
    { color: '#3e9460', label: 'High Supply Depot' },
    { color: '#a88640', label: 'Strained Corridor' },
    { color: '#a23e3e', label: 'Attrition / Cut Off' }
  ],
  pops_unrest: [
    { color: '#3a8060', label: 'Calm (<18%)' },
    { color: '#ac7e38', label: 'Restive (18–35%)' },
    { color: '#ae3a3a', label: 'Rebellious (>35%)' }
  ],
  electors: [
    { color: '#e0b852', label: 'Backs Eldar (Quorum 4/7)' },
    { color: '#b68644', label: 'Uncommitted Elector' },
    { color: '#a8485c', label: 'Rival Claimant Seat' }
  ],
  trade: [
    { color: '#bc9244', label: 'Major Grain & Ore Hub' },
    { color: '#303a48', label: 'Secondary Market' }
  ],
  terrain: [
    { color: '#8ea088', label: 'Plains & Valleys' },
    { color: '#6b7268', label: 'Highland Crags' },
    { color: '#d8e4ec', label: 'Alpine Snow Peaks' }
  ],
  weather: [
    { color: '#52704c', label: 'Clear / Autumn' },
    { color: '#4c7292', label: 'Rain & Mud' },
    { color: '#9cc6e0', label: 'Winter Frost / Snow' }
  ],
  fog_of_war: [
    { color: '#d4b36e', label: 'Watchtower / Scout Sight' },
    { color: '#141923', label: 'Unverified Hearsay' }
  ],
  locations_24k: [
    { color: '#d4b36e', label: '1,080 Navigable · 24k Baronies' }
  ],
  economy_wealth: [
    { color: '#d4ae48', label: 'Imperial Wealth Centre' },
    { color: '#449866', label: 'Domain Tax Core' },
    { color: '#b0823a', label: 'Strained Frontier' },
    { color: '#a83634', label: 'Occupied / Devastated' }
  ],
  military_garrison: [
    { color: '#d0aa4c', label: 'Garamov Stronghold' },
    { color: '#5486c6', label: 'Major Foreign Citadel' },
    { color: '#4a9284', label: 'Regional Garrison' },
    { color: '#d6443e', label: 'Active Siege' }
  ]
});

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

export function renderMapLegendHTML(activeLens, sim) {
  const meta = LENS_META[activeLens] || LENS_META.political;
  const swatches = LENS_LEGEND_SWATCHES[activeLens] || LENS_LEGEND_SWATCHES.political;
  const lrWars = sim?.state?.livingRealm?.activeWars;
  const warList = Array.isArray(lrWars) ? lrWars : (sim?.state?.wars || []);
  const activeWars = warList.filter(w => w && (!w.status || w.status === 'active')).length;
  const lrSeats = sim?.state?.livingRealm?.settlementStates;
  const occupiedCount = lrSeats && Object.keys(lrSeats).length > 0
    ? Object.values(lrSeats).filter(r => r && r.occupation && r.occupation.occupierPolityId && r.occupation.occupierPolityId !== r.ownerPolityId).length
    : Object.values(sim?.state?.territorialControl?.settlements || {})
      .filter(r => r && r.occupierPolityId && r.occupierPolityId !== r.sovereignPolityId).length;
  const statusChip = (activeLens === 'wars' || activeLens === 'wars_occupation')
    ? `<span class="legend-live-chip">${activeWars} War${activeWars === 1 ? '' : 's'} · ${occupiedCount} Occupied</span>`
    : activeLens === 'electors'
      ? `<span class="legend-live-chip">${sim?.getElectorSupportCount?.() ?? 0}/7 Quorum</span>`
      : '';
  return `
    <div class="map-legend-head">
      <span class="map-legend-title">${meta.icon} ${esc(meta.short)} Lens</span>
      ${statusChip}
    </div>
    <div class="map-legend-items">
      ${swatches.map(sw => `
        <span class="map-legend-item">
          <i class="map-legend-swatch" style="background:${sw.color}"></i>
          <span>${esc(sw.label)}</span>
        </span>
      `).join('')}
    </div>
  `;
}
