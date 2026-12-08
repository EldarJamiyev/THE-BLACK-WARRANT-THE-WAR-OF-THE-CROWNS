/**
 * Priority 4 — Living World Atlas Layers & Clickable Location Dossier Panel (Sprint 5)
 *
 * Modular, toggleable map overlay controls and a crisp Location Dossier side panel
 * driven strictly by real Sprint 4 simulation state and surveyed canon geography.
 */

import { esc } from '../ui-chrome.js';
import { selectAtlasLayerState, selectLocationDossier } from '../selectors/world-intelligence.js';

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

  return `
    <div class="location-dossier-card" data-testid="location-dossier-panel">
      <div class="loc-dossier-head">
        <div style="min-width:0">
          <div class="intel-meta-line">
            <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(loc.polityId)}">${esc(loc.polityName)}</button>
            <span aria-hidden="true">·</span>
            <span>${esc(loc.kind)}</span>
          </div>
          <h4 class="loc-dossier-title">${esc(loc.name)}</h4>
        </div>
        <button type="button" class="cmd-btn gold" style="padding:4px 8px;font-size:11px" data-action="open-settlement-hub" data-id="${esc(loc.id)}">Enter Seat</button>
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
