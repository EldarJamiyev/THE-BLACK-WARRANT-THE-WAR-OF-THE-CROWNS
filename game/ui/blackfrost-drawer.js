import {
  BLACKFROST_SECTORS, BLACKFROST_ROADS, BLACKFROST_CROSSINGS, BLACKFROST_FORTS,
  ensureBlackfrostState, getBlackfrostPhenomena
} from '../blackfrost-system.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const num = value => Math.round(Number(value) || 0).toLocaleString('en-US');
const label = value => String(value || 'unknown').replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase());
const severityColor = value => Number(value) >= 75 ? '#e28b78' : Number(value) >= 55 ? '#d9b46a' : '#93b8ba';

export function renderBlackfrostDrawerHTML(sim) {
  const root = sim?.state || {};
  const state = root.blackfrost = ensureBlackfrostState(root.blackfrost);
  const worst = BLACKFROST_SECTORS.find(item => item.id === state.worstSectorId) || BLACKFROST_SECTORS[0];
  const activeRoads = BLACKFROST_ROADS.filter(item => item.id !== 'widows_notch_track');
  const openRoads = activeRoads.filter(item => !['closed','seasonal_closed'].includes(state.roads[item.id].status)).length;
  const latest = state.history.slice(0,4);
  const phenomena = getBlackfrostPhenomena(state);
  return `
    <section class="drawer-section blackfrost-hero" data-testid="blackfrost-frontier-dashboard">
      <div class="blackfrost-kicker">GREAT SURVEY · FRONTIER & ENVIRONMENT COMMAND</div>
      <h3 class="blackfrost-title">THE BLACKFROST WATCH</h3>
      <p class="blackfrost-intro">A live operational picture of the seven surveyed mountain sectors. Weather is regional, reports may be delayed, and a route is not reopened merely because a storm has passed.</p>
      <div class="blackfrost-metrics">
        <div><strong>${num(state.overallSeverity)}/100</strong><span>Regional severity</span></div>
        <div><strong>${openRoads}/8</strong><span>Active roads currently passable</span></div>
        <div><strong>${state.watchNetwork.reportingStations}/31</strong><span>Reporting watch stations</span></div>
      </div>
      <div class="blackfrost-condition" style="--condition-ink:${severityColor(state.overallSeverity)}">
        <b>${esc(state.condition)}</b><span>Worst sector: ${esc(worst.name)}</span>
        ${state.activeBlackfrost ? '<strong>COMPOUND WEATHER EMERGENCY</strong>' : ''}
      </div>
      <p class="blackfrost-alert">${esc(root.weather?.activeAlert || 'Routine alpine observation continues.')}</p>
    </section>

    <section class="drawer-section">
      <h3>Seven surveyed sectors</h3>
      <p class="blackfrost-note">Distances total the established 565.0 km frontier. No new sectors or boundary markers are created.</p>
      ${BLACKFROST_SECTORS.map(meta => {
        const s = state.sectors[meta.id];
        return `<article class="blackfrost-row">
          <div class="blackfrost-row-head"><b>${esc(meta.name)}</b><span style="color:${severityColor(s.severityIndex)}">${esc(s.condition)} · ${num(s.severityIndex)}/100</span></div>
          <div class="blackfrost-bar"><i style="width:${s.severityIndex}%"></i></div>
          <p>${esc(meta.terrain)}</p>
          <small>${meta.lengthKm.toFixed(1)} km frontier · ${s.temperatureC.toFixed(1)}°C · Wind ${num(s.windKph)} km/h · Visibility ${s.visibilityKm.toFixed(1)} km · Snow ${s.snowDepthCm.toFixed(0)} cm · Reports: ${esc(s.communication)}</small>
        </article>`;
      }).join('')}
    </section>

    <section class="drawer-section">
      <h3>Current mountain phenomena</h3>
      ${phenomena.length ? phenomena.map(item => `<article class="blackfrost-row"><div class="blackfrost-row-head"><b>${esc(item.name)}</b><span>${esc(item.sector)}</span></div><p>${esc(item.description)}</p></article>`).join('') : '<p class="blackfrost-note">No named severe phenomenon is active. Regional weather observations continue independently in all seven sectors.</p>'}
    </section>

    <section class="drawer-section">
      <h3>Eight active roads · 488 km</h3>
      <p class="blackfrost-note">The nine-line register includes the separate 19 km condemned Widow's Notch Track; it is never counted as an active road.</p>
      ${activeRoads.map(meta => {
        const r = state.roads[meta.id];
        return `<article class="blackfrost-row">
          <div class="blackfrost-row-head"><b>${esc(meta.name)}</b><span>${esc(label(r.status))}</span></div>
          <small>${meta.lengthKm} km · ${esc(meta.route || meta.terrain)} · Surface ${num(r.serviceabilityPct)}% · Hazard ${num(r.hazardIndex)}/100</small>
          ${r.closureReason ? `<p class="blackfrost-road-reason">${esc(r.closureReason)}</p>` : ''}
          <div class="action-row"><button type="button" class="cmd-btn" data-action="blackfrost-order" data-order="dispatch_road_crews" data-road-id="${esc(meta.id)}">Dispatch roadwrights · 180 SM</button></div>
        </article>`;
      }).join('')}
      <article class="blackfrost-row blackfrost-sealed">
        <div class="blackfrost-row-head"><b>Widow's Notch Track</b><strong>PERMANENTLY SEALED</strong></div>
        <small>19 km · Condemned route · No repair, weather order or writ can reopen it.</small>
      </article>
    </section>

    <section class="drawer-section">
      <h3>Five controlled crossings</h3>
      ${BLACKFROST_CROSSINGS.map(meta => {
        const c = state.crossings[meta.id];
        return `<div class="kv-row"><span>${esc(meta.name)} · ${esc(meta.legalStatus)}</span><strong>${esc(label(c.status))}</strong></div>`;
      }).join('')}
    </section>

    <section class="drawer-section">
      <h3>Frontier watch · 31 stations</h3>
      <div class="kv-row"><span>Permanent signal towers</span><strong>11</strong></div>
      <div class="kv-row"><span>Seasonal posts and shelters</span><strong>20</strong></div>
      <div class="kv-row"><span>Current reports received</span><strong>${state.watchNetwork.reportingStations}/31</strong></div>
      <div class="kv-row"><span>Network readiness</span><strong>${state.watchNetwork.readinessPct}%</strong></div>
      <div class="kv-row"><span>Signal quality</span><strong>${esc(label(state.watchNetwork.signalQuality))}</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn" data-action="blackfrost-order" data-order="relieve_watch_network">Send measured watch relief · 220 SM</button>
        <button type="button" class="cmd-btn" data-action="blackfrost-order" data-order="heighten_frontier_readiness">Seven-fort readiness review · 260 SM</button>
        <button type="button" class="cmd-btn" data-action="blackfrost-order" data-order="inspect_and_publish">Inspect and publish road register · Free</button>
      </div>
    </section>

    <section class="drawer-section">
      <h3>Seven fortified complexes</h3>
      ${BLACKFROST_FORTS.map(fort => `<div class="kv-row"><span>${esc(fort.name)}</span><strong>${esc(fort.role)}</strong></div>`).join('')}
    </section>

    <section class="drawer-section">
      <h3>Chronicle · recent weather and road reports</h3>
      ${latest.length ? latest.map(item => `<article class="blackfrost-row"><b>${esc(item.title)}</b><p>${esc(item.text)}</p><small>Campaign Day ${num(item.day)}</small></article>`).join('') : '<p class="blackfrost-note">No exceptional weather report has yet been entered. Routine observations continue.</p>'}
    </section>
    <p class="blackfrost-footnote">The Blackfrost system is physical and fallible. It does not make the Domain invulnerable, create additional soldiers or alter the First Garamov Compact.</p>
  `;
}
