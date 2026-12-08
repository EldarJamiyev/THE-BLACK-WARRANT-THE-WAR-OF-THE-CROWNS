/**
 * Priority 4 — Living World Atlas Layers & Clickable Location Dossier Panel (Sprint 5)
 *
 * Modular, toggleable map overlay controls and a crisp Location Dossier side panel
 * driven strictly by real Sprint 4 simulation state and surveyed canon geography.
 */

import { esc } from '../ui-chrome.js';
import { formatArtUrl } from '../canon-data.js';
import { selectAtlasLayerState, selectLocationDossier, selectLocationsBrowser } from '../selectors/world-intelligence.js';

export const DEFAULT_ATLAS_OVERLAYS = Object.freeze({
  settlements: true,
  frontiers: true,
  trade: true,
  couriers: true,
  flashpoints: true
});

export function renderAtlasOverlayControlsHTML(sim, overlays = DEFAULT_ATLAS_OVERLAYS) {
  const layerState = selectAtlasLayerState(sim);
  const c = layerState.available ? layerState.counts : {
    settlements: 0, fortifications: 0, activeTrade: 0, disruptedTrade: 0,
    couriers: 0, flashpoints: 0, disputedFrontiers: 0
  };

  const items = [
    {
      id: 'settlements',
      label: 'Cities & Forts',
      meta: `${c.settlements} (${c.fortifications} forts)`
    },
    {
      id: 'frontiers',
      label: 'Disputed Frontiers',
      meta: `${c.disputedFrontiers} zones`
    },
    {
      id: 'trade',
      label: 'Trade Corridors',
      meta: `${c.activeTrade} open · ${c.disruptedTrade} disrupted`
    },
    {
      id: 'couriers',
      label: 'Courier Routes',
      meta: `${c.couriers} active`
    },
    {
      id: 'flashpoints',
      label: 'Active Flashpoints',
      meta: `${c.flashpoints} strained`
    }
  ];

  return `
    <div class="atlas-overlay-list" role="group" aria-label="Living World Atlas Overlays">
      ${items.map(it => {
        const active = overlays[it.id] !== false;
        return `
          <button type="button" class="atlas-overlay-toggle ${active ? 'active' : ''}" data-action="toggle-atlas-overlay" data-overlay="${it.id}" aria-pressed="${active ? 'true' : 'false'}">
            <span class="atlas-overlay-name">${esc(it.label)}</span>
            <span class="atlas-overlay-meta tabular">${esc(it.meta)}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderLocationDossierPanelHTML(sim, locationId) {
  const loc = selectLocationDossier(sim, locationId);
  if (!loc.available) {
    return `<div class="intel-empty">${esc(loc.reason)}</div>`;
  }

  const cond = loc.conditions?.available !== false ? loc.conditions : null;
  const artSrc = loc.art ? formatArtUrl(loc.art) : '';

  return `
    <div class="location-dossier-card" data-testid="location-dossier-panel">
      ${artSrc ? `
        <div class="loc-dossier-plate">
          <img src="${esc(artSrc)}" alt="${esc(loc.name)}" referrerPolicy="no-referrer" decoding="async">
          <div class="loc-dossier-plate-cap">
            <span>${esc(loc.region || loc.polityName)}</span>
            ${loc.hasIllustratedPlate ? '<span class="loc-plate-tag">Illustrated Seat</span>' : ''}
          </div>
        </div>
      ` : ''}
      <div class="loc-dossier-head">
        <div style="min-width:0">
          <div class="intel-meta-line">
            <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(loc.polityId)}">${esc(loc.polityName)}</button>
            <span aria-hidden="true">·</span>
            <span>${esc(loc.kind)}</span>
          </div>
          <h4 class="loc-dossier-title">${esc(loc.name)}</h4>
          ${loc.subtitle ? `<small class="loc-dossier-sub">${esc(loc.subtitle)}</small>` : ''}
        </div>
        <button type="button" class="cmd-btn gold" style="padding:4px 8px;font-size:11px;flex-shrink:0" data-action="open-settlement-hub" data-id="${esc(loc.id)}">Enter Seat</button>
      </div>

      <div class="intel-section-actions" style="margin-bottom:8px">
        ${sim?.state?.logistics?.playerParty?.locationId !== loc.id
          ? `<button type="button" class="cmd-btn" data-action="march-to-settlement" data-id="${esc(loc.id)}">March Party Here</button>`
          : '<span class="intel-meta-inline" style="align-self:center;color:var(--gold-bright)">◆ Eldar Stationed Here</span>'}
        ${loc.activeSiege
          ? `<button type="button" class="cmd-btn danger" data-action="open-siege-modal" data-id="${esc(loc.id)}">Manage Siege</button>`
          : ''}
        ${loc.tradeCorridors.length
          ? `<button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="trade">Trade Ledger →</button>`
          : ''}
      </div>

      ${loc.description ? `<p class="loc-dossier-desc">${esc(loc.description)}</p>` : ''}
      ${loc.infrastructure ? `<div class="loc-dossier-infra"><strong>Key Works:</strong> ${esc(loc.infrastructure)}</div>` : ''}

      <div class="loc-kv-grid tabular">
        <div><small>Population</small><strong>${loc.population.toLocaleString()}</strong></div>
        <div><small>Fortification</small><strong>Tier ${loc.fortLevel} / 5</strong></div>
        <div><small>Garrison</small><strong>${loc.garrison.toLocaleString()}</strong></div>
        <div><small>Frontier</small><strong>${loc.closedFrontier ? 'Closed Writ' : 'Open Road'}</strong></div>
      </div>

      ${cond ? `
        <div class="intel-subhead">Local Conditions</div>
        <div class="kv-row"><span>Unrest / Scarcity</span><strong class="tabular" style="color:${cond.unrest >= 42 || cond.scarcityLevel >= 40 ? 'var(--crimson)' : 'var(--ink)'}">${cond.unrest}% · ${cond.scarcityLevel}%</strong></div>
        <div class="kv-row"><span>Readiness / Trade Integrity</span><strong class="tabular">${cond.garrisonReadiness}% · ${cond.tradeIntegrity}%</strong></div>
        ${cond.underSiege ? `<div class="kv-row"><span>Siege Status</span><strong style="color:var(--crimson)">UNDER SIEGE</strong></div>` : ''}
      ` : `<div class="intel-empty">${esc(loc.conditions.reason)}</div>`}

      ${loc.tradeCorridors.length ? `
        <div class="intel-subhead">Linked Trade Corridors</div>
        ${loc.tradeCorridors.map(tc => `
          <div class="kv-row">
            <span>${esc(tc.name)}</span>
            <strong class="tabular" style="color:${tc.status === 'open' ? 'var(--emerald)' : 'var(--crimson)'}">${esc(tc.status.toUpperCase())} · ${tc.flowPct}%</strong>
          </div>
        `).join('')}
      ` : ''}

      <div class="intel-subhead">Connected Roads &amp; Crossings (${loc.connections.length})</div>
      ${loc.connections.length ? `
        <div class="intel-entity-strip">
          ${loc.connections.slice(0, 6).map(cn => `
            <button type="button" class="intel-entity-btn" data-action="focus-location" data-id="${esc(cn.nodeId)}" title="${esc(cn.tier)} · ${cn.distanceKm} km${cn.sealed ? ' · Sealed' : ''}">
              ${esc(cn.name)} (${cn.distanceKm} km)${cn.sealed ? ' · Sealed' : ''}
            </button>
          `).join('')}
        </div>
      ` : '<div class="intel-empty">No surveyed road connections recorded.</div>'}

      <div class="intel-subhead">Forces &amp; Characters Present</div>
      ${loc.forces.map(f => `
        <div class="kv-row">
          <span>${esc(f.label)}</span>
          <strong class="tabular">${esc(f.strength)}</strong>
        </div>
      `).join('')}
      ${loc.presentCharacters.length ? `
        <div class="intel-entity-strip" style="margin-top:6px">
          ${loc.presentCharacters.map(ch => `
            <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(ch.id)}">${esc(ch.name)}</button>
          `).join('')}
        </div>
      ` : '<div class="intel-empty">No named court figures stationed here.</div>'}

      <div class="intel-subhead">Linked Chronicle Events</div>
      ${loc.linkedEvents.length ? loc.linkedEvents.slice(0, 3).map(ev => `
        <div class="intel-row-item">
          <div class="intel-row-title">
            <strong><button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ev.id)}">${esc(ev.title)}</button></strong>
            <span class="intel-meta-inline tabular">Day ${ev.day}</span>
          </div>
        </div>
      `).join('') : '<div class="intel-empty">No Verified Reports recorded for this seat.</div>'}
    </div>
  `;
}

export function renderLocationBrowserPanelHTML(sim, filters = {}, selectedId = null) {
  const illustratedOnly = filters.illustratedOnly !== false;
  const polityId = filters.polityId || 'all';
  const query = filters.query || '';
  const data = selectLocationsBrowser(sim, { query, polityId, illustratedOnly });
  if (!data.available) return '';

  return `
    <div class="location-browser-box" data-testid="location-browser-panel">
      <div class="loc-browser-head">
        <span class="title-field-label" style="margin:0">Canon Locations (${data.matchedCount} / ${illustratedOnly ? data.illustratedCount : data.totalCanonCount})</span>
        <button type="button" class="cmd-btn ${illustratedOnly ? 'gold' : ''}" style="padding:2px 7px;font-size:10px" data-action="toggle-location-browser-scope">
          ${illustratedOnly ? `${data.illustratedCount} Plates` : `All ${data.totalCanonCount}`}
        </button>
      </div>
      <div class="loc-browser-controls">
        <input id="locationBrowserSearch" type="search" value="${esc(query)}" placeholder="Filter by city, fort, region…" aria-label="Filter canonical locations">
        <select id="locationBrowserPolity" aria-label="Filter locations by empire">
          <option value="all" ${polityId === 'all' ? 'selected' : ''}>All Empires &amp; Realms</option>
          ${data.polities.map(p => `<option value="${esc(p.id)}" ${polityId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="loc-browser-list">
        ${data.locations.length ? data.locations.map(loc => {
          const isSel = selectedId === loc.id;
          const thumbSrc = loc.art ? formatArtUrl(loc.art) : '';
          return `
            <div class="loc-browser-row ${isSel ? 'selected' : ''}">
              <button type="button" class="loc-browser-pick" data-action="focus-location" data-id="${esc(loc.id)}" title="${esc(loc.plateTitle || loc.subtitle || loc.name)}">
                ${thumbSrc ? `<img class="loc-browser-thumb" src="${esc(thumbSrc)}" alt="${esc(loc.name)}" referrerPolicy="no-referrer" loading="lazy">` : ''}
                <div class="loc-browser-meta">
                  <strong>${esc(loc.name)}</strong>
                  <small>${esc(loc.polityShortName)} · ${esc(loc.kind)}</small>
                </div>
              </button>
              <button type="button" class="cmd-btn" style="padding:3px 6px;font-size:10px;flex-shrink:0" data-action="open-settlement-hub" data-id="${esc(loc.id)}" aria-label="Open ${esc(loc.name)}">Enter</button>
            </div>
          `;
        }).join('') : '<div class="intel-empty">No canonical locations match this filter.</div>'}
      </div>
    </div>
  `;
}

