/**
 * UI Chrome: Top Sovereign Metrics, Left 12-Tab Statecraft Rail,
 * Bottom Bannerlord Command Dock, Outliner Timers, and 2-Column Icon-Badge Map Lenses.
 */

import { MAP_LENSES, MAP_LENS_LEGENDS } from './map-renderer.js';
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
  { id: 'court',        i18nKey: 'ui.drawer.court',        group: 'governance', icon: '♛', label: 'Court & Council',        hotkey: 'Alt+1' },
  { id: 'realm',        i18nKey: 'ui.drawer.realm',        group: 'governance', icon: '⚖', label: 'Realm, Laws & Estates',  hotkey: 'Alt+2' },
  { id: 'dynasty',      i18nKey: 'ui.drawer.dynasty',      group: 'governance', icon: '♜', label: 'Dynasty & Regency',      hotkey: 'Alt+3' },
  { id: 'diplomacy',    i18nKey: 'ui.drawer.diplomacy',    group: 'governance', icon: '✦', label: 'High Throne & Electors', hotkey: 'Alt+9' },
  { id: 'pops',         i18nKey: 'ui.drawer.pops',         group: 'domain',     icon: '❖', label: 'POPs & Census (31,600)', hotkey: 'Alt+4' },
  { id: 'budget',       i18nKey: 'ui.drawer.budget',       group: 'domain',     icon: '¤', label: 'Budget & Minting',       hotkey: 'Alt+5' },
  { id: 'production',   i18nKey: 'ui.drawer.production',   group: 'domain',     icon: '⚒', label: 'Production & 36 Goods',  hotkey: 'Alt+6' },
  { id: 'trade',        i18nKey: 'ui.drawer.trade',        group: 'domain',     icon: '⇄', label: 'Trade & Caravans',       hotkey: 'Alt+7' },
  { id: 'construction', i18nKey: 'ui.drawer.construction', group: 'domain',     icon: '⌂', label: 'Fief Construction',      hotkey: 'Alt+8' },
  { id: 'intrigue',     i18nKey: 'ui.drawer.intrigue',     group: 'operations', icon: '◈', label: 'Intelligence & Roguery', hotkey: 'Alt+0' },
  { id: 'academy',      i18nKey: 'ui.drawer.academy',      group: 'operations', icon: '⚒', label: 'Blackthorne Academy',    hotkey: 'Alt+Q' },
  { id: 'military',     i18nKey: 'ui.drawer.military',     group: 'operations', icon: '⚔', label: 'Black Banner & Logistics', hotkey: 'Alt+-' },
  { id: 'chronicle',    i18nKey: 'ui.drawer.chronicle',    group: 'operations', icon: '▤', label: 'Chronicle & Decrees',    hotkey: 'Alt+=' },
  { id: 'underworld',   i18nKey: 'ui.drawer.underworld',   group: 'operations', icon: '⛏', label: 'The Deep Reach',             hotkey: 'Alt+R' },
  { id: 'frontier',     i18nKey: 'ui.drawer.frontier',     group: 'operations', icon: '❄', label: 'Blackfrost & Frontier',      hotkey: 'Alt+G' }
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
    academy: `${(s.academy?.candidates || []).filter(c => c.status === 'training').length}/80 Candidates`,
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
  { id: 'character',    i18nKey: 'ui.dock.character',    key: 'C',  label: '1,000 Skills' },
  { id: 'inventory',    i18nKey: 'ui.dock.inventory',    key: 'I',  label: '3-Outfits' },
  { id: 'military',     i18nKey: 'ui.dock.military',     key: 'P',  label: 'Black Banner' },
  { id: 'chronicle',    i18nKey: 'ui.dock.chronicle',    key: 'J',  label: 'Chronicle' },
  { id: 'encyclopedia', i18nKey: 'ui.dock.encyclopedia', key: 'N',  label: '1,025 Cards & Art' },
  { id: 'diplomacy',    i18nKey: 'ui.dock.diplomacy',    key: 'L',  label: 'Electors' },
  { id: 'camp',         i18nKey: 'ui.dock.camp',         key: 'M',  label: 'Camp' },
  { id: 'saves',        i18nKey: 'ui.dock.saves',        key: 'F5', label: 'Save / Export' }
];

export function renderTopMetrics(sim) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const electorsFor = sim.getElectorSupportCount();
  const grain = Math.round(s.economy.grainStoresT);
  const forecast = compute30DayForecast(s.economy, s.logistics, Boolean(s.weather?.isWinter), computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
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
  const forecast = compute30DayForecast(s.economy, s.logistics, Boolean(s.weather?.isWinter), computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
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

  const pendingOffers = (s.livingRealm?.pendingPeaceOffers || []).filter(o => o && o.status === 'pending');
  if (pendingOffers.length > 0) {
    pills.push({
      severity: 'gold',
      icon: '✉',
      label: `Peace Offer (${pendingOffers.length})`,
      title: `${pendingOffers[0].offeringPolityName || 'Foreign Envoy'} delivered sealed peace terms — click to Accept, Counter-Offer, or Decline`,
      action: 'open-drawer-metric',
      drawerTarget: 'diplomacy',
      extraClass: 'alert-pill--pulse'
    });
  }

  const rebelParties = (s.parties || []).filter(p => p && p.archetype === 'rebel_band');
  const rebelOccupied = Object.values(s.livingRealm?.settlementStates || {}).filter(
    st => st && st.occupation?.occupierPolityId === 'hollow_crown'
  );
  if (rebelParties.length > 0 || rebelOccupied.length > 0) {
    const targetNode = rebelOccupied[0]?.id || rebelParties[0]?.currentNodeId || rebelParties[0]?.targetNodeId || 'blackthorne_keep';
    const totalThreat = rebelParties.length + rebelOccupied.length;
    pills.push({
      severity: 'critical',
      icon: '!',
      label: `Rebels (${totalThreat})`,
      title: `${rebelParties.length} active insurgent band(s) and ${rebelOccupied.length} rebel-seized holding(s) — click to inspect and suppress`,
      action: 'focus-node',
      nodeTarget: targetNode,
      extraClass: 'alert-pill--pulse'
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

  const criticalSuccession = Object.values(s.livingRealm?.polityPolitics || {}).find(
    pp => pp && (pp.successionRisk === 'critical' || (pp.polityId === 'garamov_domain' && (pp.conspiracyPressure || 0) >= 60))
  );
  if (criticalSuccession) {
    pills.push({
      severity: 'warn',
      icon: '♛',
      label: `Succession Crisis: ${criticalSuccession.name || criticalSuccession.polityId}`,
      title: `${criticalSuccession.name || criticalSuccession.polityId} faces acute succession instability — open Diplomacy ledger`,
      action: 'open-drawer-metric',
      drawerTarget: 'diplomacy'
    });
  }

  const allCouriers = (s.parties || []).filter(p => p.archetype === 'courier' && !p.payloadDelivered);
  const playerLoc = s.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const lrSeatsForCourier = s.livingRealm?.settlementStates || {};
  const inboundCouriers = allCouriers.filter(c => {
    const dest = c.targetNodeId || '';
    if (dest === 'blackthorne_keep' || dest === playerLoc) return true;
    const destSt = lrSeatsForCourier[dest];
    const destCtrl = destSt?.occupation?.occupierPolityId || destSt?.controllerPolityId || destSt?.ownerPolityId;
    if (destCtrl === 'garamov_domain') return true;
    return c.payload?.kind === 'ai_peace_offer' || c.payload?.kind === 'continental_peace_notice';
  });
  if (inboundCouriers.length > 0) {
    const regionalCount = Math.max(0, allCouriers.length - inboundCouriers.length);
    pills.push({
      severity: 'info',
      icon: '✉',
      label: `${inboundCouriers.length} Inbound`,
      title: `${inboundCouriers.length} courier dispatch${inboundCouriers.length === 1 ? '' : 'es'} bound for House Garamov${regionalCount ? ` (${regionalCount} regional riders on continental roads)` : ''}`,
      action: 'focus-node',
      nodeTarget: inboundCouriers[0].currentNodeId || 'frostgate'
    });
  } else if (allCouriers.length > 0) {
    pills.push({
      severity: 'info',
      icon: '✉',
      label: `${allCouriers.length} Road Riders`,
      title: `${allCouriers.length} continental couriers riding foreign roads (0 bound for Blackthorne Keep)`,
      action: 'focus-node',
      nodeTarget: allCouriers[0].currentNodeId || 'frostgate'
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
      title="${esc(p.title || p.label)}">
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
    detail: `Scale ${mapRenderer.scale.toFixed(2)}× · 1,080 navigable locations (24,000 records) · ${formatCanonicalNumber((storyCardBridge.coreCount || 10) + (storyCardBridge.extendedCount || 1015))} cards`
  });

  return items.map(it => `
    <div class="timer-item" ${it.id === 'zoom' ? 'data-testid="outliner-zoom-readout"' : ''}>
      <strong>${esc(it.title)}</strong>
      <small>${esc(it.detail)}</small>
    </div>
  `).join('');
}

const LENS_META = {
  political:        { icon: '♛', short: 'Political',  desc: 'Sovereign borders, annexations, and realm allegiance' },
  parchment_atlas:  { icon: '◫', short: 'Parchment',  desc: 'Illuminated vellum cartographic atlas' },
  diplomacy:        { icon: '⚖', short: 'Diplomacy',  desc: 'Treaties, truces, frontier permits, and hostile courts' },
  wars_occupation:  { icon: '⚔', short: 'Wars & Occ.', desc: 'Active wars, diagonal military occupation stripes, and truce windows' },
  claims_dejure:    { icon: '☩', short: 'Claims',     desc: 'De-jure claims, casus belli targets, and Elector seats' },
  locations_24k:    { icon: '❖', short: '24k Locs',   desc: '24,000 Continental baronies and holdings' },
  frontier_writs:   { icon: '⛨', short: 'Writs',      desc: '565.0 km Closed Frontier pillars and watchtowers' },
  trade:            { icon: '⇄', short: 'Trade',      desc: 'Continental grain, iron, and barge routes' },
  supply:           { icon: '⚑', short: 'Supply',     desc: 'Winter logistics corridors and friendly depots' },
  pops_unrest:      { icon: '▲', short: 'Unrest',     desc: 'Domain and regional population stability' },
  electors:         { icon: '✦', short: 'Electors',   desc: 'High Throne Elector seats and live leanings' },
  terrain:          { icon: '⛰', short: 'Terrain',    desc: 'Elevation contours, passes, and fens' },
  weather:          { icon: '☁', short: 'Weather',    desc: 'Seasonal frost, rain, and winter snow fronts' },
  fog_of_war:       { icon: '◐', short: 'Fog',        desc: 'Courier visibility and watchtower sightlines' },
  economy_wealth:   { icon: '◈', short: 'Economy',    desc: 'Imperial wealth centres, tax cores, and war devastation' },
  military_garrison:{ icon: '🛡', short: 'Military',  desc: 'Fortified citadels, garrisons, and active siege fronts' }
};

export const LENS_LEGEND_SWATCHES = Object.freeze(
  Object.fromEntries(
    Object.entries(MAP_LENS_LEGENDS).map(([lensId, leg]) => [
      lensId,
      (leg.items || []).map(it => ({
        color: it.pattern === 'striped'
          ? `repeating-linear-gradient(135deg,${it.color} 0 4px,#242c3c 4px 8px)`
          : it.color,
        label: it.label
      }))
    ])
  )
);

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
  const leg = MAP_LENS_LEGENDS[activeLens] || MAP_LENS_LEGENDS.political;
  const meta = LENS_META[activeLens] || LENS_META.political;
  const swatches = LENS_LEGEND_SWATCHES[activeLens] || LENS_LEGEND_SWATCHES.political;
  const warList = Array.isArray(sim?.state?.livingRealm?.activeWars) ? sim.state.livingRealm.activeWars : [];
  const activeWars = warList.filter(w => w && (!w.status || w.status === 'active')).length;
  const lrSeats = sim?.state?.livingRealm?.settlementStates || {};
  const occupiedCount = Object.values(lrSeats).filter(
    r => r && r.occupation && r.occupation.occupierPolityId && r.occupation.occupierPolityId !== r.ownerPolityId
  ).length;
  const statusChip = activeLens === 'wars_occupation'
    ? `<span class="legend-live-chip">${activeWars} War${activeWars === 1 ? '' : 's'} · ${occupiedCount} Occupied</span>`
    : activeLens === 'electors'
      ? `<span class="legend-live-chip">${sim?.getElectorSupportCount?.() ?? 0}/7 Quorum</span>`
      : '';
  return `
    <div class="map-legend-head">
      <span class="map-legend-title">${meta.icon} ${esc(leg.title || meta.short)}</span>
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
