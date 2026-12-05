/**
 * Module 6 & Stage 5: Unified 3-Zone HUD, 12 Paradox Statecraft Drawers,
 * Bannerlord RPG Command Dock, Zero-3D Settlement Hub Overlay,
 * 3-Column Literary CRPG Dialogue Stage, and Pure-2D Tactical War-Table Controls.
 */

import {
  ART_ASSETS,
  CANON_ANCHORS,
  CANON_SETTLEMENTS,
  CANON_CHARACTERS,
  DOMAIN_SURVEY_REGISTRY,
  POLITIES,
  STORY_CARDS,
  COMMODITIES,
  getCharacterPortraitMarkup
} from './canon-data.js';
import { OUTFITS } from './logistics.js';
import { BUILDING_CATALOG, getTotalDomainPopulation } from './economy.js';
import { MAP_LENSES } from './map-renderer.js';
import { SCENARIOS } from './tactical-battle.js';

function esc(v) {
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

export const BOTTOM_DOCK = [
  { id: 'character',    key: 'C',  label: 'Character' },
  { id: 'inventory',    key: 'I',  label: '3-Outfits' },
  { id: 'military',     key: 'P',  label: 'Black Banner' },
  { id: 'chronicle',    key: 'J',  label: 'Chronicle' },
  { id: 'encyclopedia', key: 'N',  label: '10 Cards & Atlas' },
  { id: 'diplomacy',    key: 'L',  label: 'Electors' },
  { id: 'camp',         key: 'M',  label: 'Camp' },
  { id: 'saves',        key: 'F5', label: 'Save / Export' }
];

export function renderTopMetrics(sim) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const electorsFor = sim.getElectorSupportCount();
  const grainClass = s.economy.grainStoresT < 900 ? 'warn' : 'good';
  return `
    <div class="hud-metric">
      <small>Treasury</small>
      <strong class="gold">${Math.round(s.economy.treasurySM).toLocaleString()} SM</strong>
    </div>
    <div class="hud-metric">
      <small>Winter Grain</small>
      <strong class="${grainClass}">${Math.round(s.economy.grainStoresT).toLocaleString()} t</strong>
    </div>
    <div class="hud-metric">
      <small>Black Banner</small>
      <strong>${bb.mobilizedStrength} / ${bb.totalSworn}</strong>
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
    title: mapRenderer.getZoomTier().name,
    detail: `Scale ${mapRenderer.scale.toFixed(2)}× · 24,000 locations indexed`
  });

  return items.map(it => `
    <div class="timer-item">
      <strong>${esc(it.title)}</strong>
      <small>${esc(it.detail)}</small>
    </div>
  `).join('');
}

/**
 * Render content for any of the 12 Paradox Statecraft Drawers + Bannerlord RPG Drawers.
 */
export function renderDrawerContent(drawerId, sim, saveList = []) {
  const s = sim.state;
  const eco = s.economy;
  const log = s.logistics;
  const bb = log.blackBanner;

  if (drawerId === 'court') {
    const council = ['aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov', 'garran_holt', 'hadrik_stonehand']
      .map(id => CANON_CHARACTERS.find(c => c.id === id))
      .filter(Boolean);
    return `
      <div class="drawer-section">
        <h3>Sovereign Council at Blackthorne Keep</h3>
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-muted)">Select any adviser or officer for a 3-column literary parley with Story Card evidence.</p>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${council.map(c => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px;background:#10141d;border:1px solid var(--border-hairline);border-radius:5px">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <div style="width:42px;height:42px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">
                  ${getCharacterPortraitMarkup(c, 'portrait-thumb')}
                </div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:13px;color:var(--gold-bright)">${esc(c.name)}</strong>
                  <small style="display:block;font-size:11px;color:var(--ink-muted)">${esc(c.title)}</small>
                </div>
              </div>
              <button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${c.id}">Parley</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>Anti-Tedium Delegation</h3>
        <div class="action-row">
          <button type="button" class="cmd-btn ${eco.delegations.aliyaAutoGrain ? 'gold' : ''}" data-action="toggle-delegation" data-key="aliyaAutoGrain">
            Aliya Auto-Grain Imports: ${eco.delegations.aliyaAutoGrain ? 'ON' : 'OFF'}
          </button>
          <button type="button" class="cmd-btn ${eco.delegations.cedricAutoPatrol ? 'gold' : ''}" data-action="toggle-delegation" data-key="cedricAutoPatrol">
            Cedric Auto-Frontier Patrols: ${eco.delegations.cedricAutoPatrol ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    `;
  }

  if (drawerId === 'realm') {
    return `
      <div class="drawer-section">
        <h3>Surveyed Garamov Domain (Great Survey Canon)</h3>
        <div class="kv-row"><span>Surveyed Area</span><strong>${CANON_ANCHORS.domainAreaKm2.toLocaleString()} km²</strong></div>
        <div class="kv-row"><span>Closed Frontier Perimeter</span><strong>${CANON_ANCHORS.domainFrontierKm.toFixed(1)} km (7 sectors)</strong></div>
        <div class="kv-row"><span>Boundary Markers</span><strong>${CANON_ANCHORS.principalPillars} Pillars · ${CANON_ANCHORS.subsidiaryCairns} Cairns</strong></div>
        <div class="kv-row"><span>Highest Summit</span><strong>Night's Crown (${CANON_ANCHORS.nightsCrownMeters.toLocaleString()} m)</strong></div>
        <div class="kv-row"><span>Settlements</span><strong>5 Towns · 18 Villages · 12 Hamlets</strong></div>
        <div class="kv-row"><span>Defences</span><strong>7 Forts · 31 Watch Stations</strong></div>
        <div class="kv-row"><span>Active Roads / Condemned</span><strong>8 Roads (488 km) · Widow's Notch Sealed</strong></div>
      </div>
      <div class="drawer-section">
        <h3>Closed-Frontier Entry Permits</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">No outsider—including King Rovan III—may lawfully cross Frostgate or Greybridge without Eldar's signed writ.</p>
        <div class="action-row">
          ${['garam', 'valedorn', 'ashen', 'veyrmark'].map(pid => {
            const pol = POLITIES.find(p => p.id === pid);
            const active = s.politics.domainPermits.includes(pid);
            return `<button type="button" class="cmd-btn ${active ? 'gold' : ''}" data-action="toggle-permit" data-id="${pid}">
              ${esc(pol.shortName)}: ${active ? 'Permit Granted' : 'Border Closed'}
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>Domain High Court Docket</h3>
        ${s.politics.highCourtCases.map(k => `
          <div style="padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:8px">
            <strong style="display:block;color:var(--gold-bright);font-size:13px">${esc(k.title)}</strong>
            <p style="margin:4px 0 8px;font-size:12px;color:var(--ink-muted)">${esc(k.summary)}</p>
            ${k.resolved
              ? `<small style="color:var(--emerald)">Sealed Ruling: ${esc(k.ruling)}</small>`
              : `<div class="action-row">${k.choices.map(ch => `
                  <button type="button" class="cmd-btn" data-action="resolve-case" data-case="${k.id}" data-choice="${ch.id}">${esc(ch.label)}</button>
                `).join('')}</div>`
            }
          </div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'dynasty') {
    return `
      <div class="drawer-section">
        <h3>House Garamov — Sovereign House</h3>
        <img src="./${ART_ASSETS.characters.eldarAliya}" alt="Eldar and Aliya of House Garamov" referrerPolicy="no-referrer" style="width:100%;height:150px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:10px">
        <div class="kv-row"><span>Grand Duke</span><strong>Eldar Garamov</strong></div>
        <div class="kv-row"><span>Grand Duchess & First Civil Regent</span><strong>Aliya Jamiyeva (Bond ${s.politics.aliyaBond}/100)</strong></div>
        <div class="kv-row"><span>Standing Regency Writ</span><strong>Active (14-Day Absence / Incapacity)</strong></div>
        <div class="kv-row"><span>Banner Defensive Custody</span><strong>Cedric Ravenshield (60-Day Charter)</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="visit-rose-garden">Walk in Aliya's Rose Garden (-18 Stress)</button>
          <button type="button" class="cmd-btn" data-action="open-parley" data-id="aliya_jamiyeva">Parley with Aliya</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Canonical Succession Order</h3>
        <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--ink-muted)">
          ${s.politics.successionOrder.map(line => `<li style="margin:4px 0"><span style="color:var(--ink)">${esc(line)}</span></li>`).join('')}
        </ol>
      </div>
    `;
  }

  if (drawerId === 'pops') {
    const total = getTotalDomainPopulation(eco);
    return `
      <div class="drawer-section">
        <h3>Garamov Domain Census (${total.toLocaleString()} Residents · 10 POP Strata)</h3>
        ${eco.pops.map(p => `
          <div class="kv-row">
            <span>${esc(p.name)}</span>
            <strong>${p.count.toLocaleString()} · Sat ${p.satisfaction}%</strong>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'budget') {
    const annualNet = eco.annualReceiptsSM - eco.annualSpendingSM;
    return `
      <div class="drawer-section">
        <h3>Garamov Silver Mark (SM) Treasury</h3>
        <div class="kv-row"><span>Cash Reserve</span><strong style="color:var(--gold-bright)">${Math.round(eco.treasurySM).toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Representative Annual Receipts</span><strong>${eco.annualReceiptsSM.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Representative Annual Spending</span><strong>${eco.annualSpendingSM.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Annual Balance</span><strong style="color:${annualNet >= 0 ? 'var(--emerald)' : '#e27b7e'}">${annualNet >= 0 ? '+' : ''}${annualNet.toLocaleString()} SM/yr</strong></div>
        <div class="kv-row"><span>Hearth & Land Assessment</span><strong>${eco.taxRatePct}% (Standard 8–12%)</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="set-tax" data-rate="8">Low Tax (8%)</button>
          <button type="button" class="cmd-btn gold" data-action="set-tax" data-rate="10">Compact Standard (10%)</button>
          <button type="button" class="cmd-btn" data-action="set-tax" data-rate="12">High Levy (12%)</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Annual Expenditure Ledger</h3>
        <div class="kv-row"><span>Black Banner Pay & Family Compact</span><strong>${eco.spendingBreakdown.blackBanner.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Domain Wardens & 7 Fort Garrisons</span><strong>${eco.spendingBreakdown.domainForces.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Roads, Bridges & 9 Mines</span><strong>${eco.spendingBreakdown.roadsMines.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Grain Imports & Winter Reserves</span><strong>${eco.spendingBreakdown.importsReserves.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Civil Courts, Relief & Archives</span><strong>${(eco.spendingBreakdown.civilCourts + eco.spendingBreakdown.archivesDiplomacy).toLocaleString()} SM</strong></div>
      </div>
    `;
  }

  if (drawerId === 'production') {
    return `
      <div class="drawer-section">
        <h3>9 Mines & 2 Quarries (Surveyed Assets)</h3>
        ${DOMAIN_SURVEY_REGISTRY.mines.map(m => `
          <div class="kv-row"><span>${esc(m.name)} (${esc(m.output)})</span><strong>${esc(m.status)}</strong></div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>36 Grounded Commodities (Live Market Prices)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px">
          ${[...COMMODITIES.raw.slice(0, 10), ...COMMODITIES.crafted.slice(0, 10)].map(c => `
            <div style="padding:5px 7px;background:#10141d;border:1px solid rgba(255,255,255,0.06);border-radius:4px;display:flex;justify-content:space-between">
              <span>${esc(c.name)}</span>
              <strong class="tabular">${eco.prices[c.id]} SM</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'trade') {
    return `
      <div class="drawer-section">
        <h3>Winter Granary & Frostgate Exchange Yard</h3>
        <div class="kv-row"><span>Grain Stores / Capacity</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
        <div class="kv-row"><span>Annual Domain Grain Need</span><strong>5,800 – 6,800 t</strong></div>
        <div class="kv-row"><span>Fodder Stores (Herds & Mounts)</span><strong>${Math.round(eco.fodderStoresT).toLocaleString()} t</strong></div>
        <div class="kv-row"><span>Goldmere Grain Spot Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
        <div class="kv-row"><span>Ironvale Smelted Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
        <div class="kv-row"><span>Open-Season Road Throughput</span><strong>${eco.roadCartCapacityDay} carts/day</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Import 350 t Grain (${(350 * eco.marketHistory.goldmereGrainPrice).toLocaleString()} SM)</button>
          <button type="button" class="cmd-btn" data-action="import-grain" data-tonnes="700">Emergency 700 t Convoy</button>
        </div>
      </div>
    `;
  }

  if (drawerId === 'construction') {
    return `
      <div class="drawer-section">
        <h3>Active Construction Queue (${eco.constructionQueue.length})</h3>
        ${eco.constructionQueue.length
          ? eco.constructionQueue.map(q => `<div class="kv-row"><span>${esc(q.name)}</span><strong>${q.daysRemaining}d left</strong></div>`).join('')
          : '<p style="margin:0;font-size:12px;color:var(--ink-muted)">No active charters under construction.</p>'}
      </div>
      <div class="drawer-section">
        <h3>Domain Works & Charter Projects</h3>
        ${BUILDING_CATALOG.map(b => {
          const done = eco.buildingsCompleted.includes(b.name);
          const queued = eco.constructionQueue.some(q => q.id === b.id);
          return `
            <div style="padding:9px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <strong style="font-size:13px;color:var(--gold-bright)">${esc(b.name)}</strong>
                <span class="tabular" style="font-size:12px">${b.costSM.toLocaleString()} SM · ${b.buildDays}d</span>
              </div>
              <small style="display:block;color:var(--ink-muted);margin:3px 0 7px">${esc(b.effect)}</small>
              ${done
                ? '<small style="color:var(--emerald)">Completed & Operational</small>'
                : queued
                  ? '<small style="color:var(--gold)">Under Construction</small>'
                  : `<button type="button" class="cmd-btn gold" data-action="queue-building" data-id="${b.id}">Commission Work</button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (drawerId === 'diplomacy') {
    const votes = sim.getElectorSupportCount();
    return `
      <div class="drawer-section">
        <h3>The Seven Electors of the High Throne (${votes} / 4 Needed)</h3>
        <img src="./${ART_ASSETS.factions.otherClaimants}" alt="Five Claims, One Throne" referrerPolicy="no-referrer" style="width:100%;height:125px;object-fit:cover;border-radius:5px;border:1px solid var(--border-hairline);margin-bottom:8px">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Four of Seven Elector votes confer formal Recognition at Valedorn. Electors are distinct from the seven imperial rulers.</p>
        ${s.politics.electors.map(e => `
          <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:12px;color:var(--gold-bright)">${esc(e.name)}</strong>
              <span class="tabular" style="font-size:11px;color:${e.leaning === 'eldar_garamov' ? 'var(--emerald)' : 'var(--ink-muted)'}">
                ${e.leaning === 'eldar_garamov' ? 'BACKS ELDAR' : esc(e.leaning.replace(/_/g, ' '))} (${e.eldarSupport}%)
              </span>
            </div>
            <small style="display:block;color:var(--ink-muted);margin:2px 0 6px">${esc(e.holder)}</small>
            <div class="action-row" style="margin-top:0">
              <button type="button" class="cmd-btn" data-action="court-elector" data-id="${e.id}">Send Embassy (1,200 SM)</button>
              <button type="button" class="cmd-btn" data-action="open-parley" data-id="${e.characterId}">Parley</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'intrigue') {
    return `
      <div class="drawer-section">
        <h3>Espionage, Ciphers & Leverage Hooks</h3>
        ${s.roguery.spyNetworks.map(n => `
          <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
            <div class="kv-row"><span>${esc(n.name)}</span><strong>${n.strength}%</strong></div>
            <button type="button" class="cmd-btn" data-action="spy-op" data-id="${n.targetId}">Expand Cipher Ring (800 SM)</button>
          </div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>Recorded Secrets & Hooks</h3>
        ${s.roguery.hooks.map(h => `
          <div class="timer-item"><strong>${esc(h.target)} (${esc(h.strength)} Hook)</strong><small>${esc(h.detail)}</small></div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'military') {
    return `
      <div class="drawer-section">
        <h3>The Black Banner (Independent Brotherhood · 1,000 Sworn)</h3>
        <img src="./${ART_ASSETS.factions.blackBanner}" alt="The Black Banner" referrerPolicy="no-referrer" style="width:100%;height:125px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:8px">
        <div class="kv-row"><span>Mobilized Field Strength</span><strong style="color:var(--gold-bright)">${bb.mobilizedStrength} / ${bb.fieldBillets} field (+200 cadre)</strong></div>
        <div class="kv-row"><span>Readiness Status</span><strong>${bb.musterHoursRemaining > 0 ? `${bb.musterStage} (${bb.musterHoursRemaining}h left)` : bb.musterStage}</strong></div>
        <div class="kv-row"><span>Campaign Mounts / Carts</span><strong>${bb.mounts} horses · ${bb.baggageCarts} carts</strong></div>
        <div class="kv-row"><span>Field Rations / Fodder</span><strong>${bb.carriedGrainT.toFixed(1)} t · ${bb.carriedFodderT.toFixed(1)} t</strong></div>
        <div class="kv-row"><span>Morale / Wounded</span><strong>${bb.morale}% · ${bb.wounded}</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">24h Vanguard (420)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Force (650)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7d Full Field (800)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="stand_down">Stand Down</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Domain Permanent Security (Separate from Banner & Garam)</h3>
        <div class="kv-row"><span>Permanent Wardens & Fort Garrisons</span><strong>${log.domainForces.permanentSecurity}</strong></div>
        <div class="kv-row"><span>Emergency Reservists Called</span><strong>${log.domainForces.reservistsCalled} / ${log.domainForces.reservistsMax} (${log.domainForces.reservistDaysActive}d)</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="1200">Call 1,200 Reservists</button>
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="0">Dismiss Reservists</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Pure-2D Tactical War-Table (1600 × 1000)</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Test Black Banner doctrine across overland battlefields with Heraldic/NATO counters, F1–F9 orders, and encirclement math.</p>
        <div class="action-row">
          ${Object.values(SCENARIOS).map(sc => `
            <button type="button" class="cmd-btn gold" data-action="launch-battle" data-scenario="${sc.id}">${esc(sc.title.split('—')[0].trim())}</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'character') {
    const m = s.morality;
    return `
      <div class="drawer-section">
        <h3>Eldar Garamov — 4-Axis Morality & Stress</h3>
        <div class="kv-row"><span>Public Epithet</span><strong style="color:var(--gold-bright)">${esc(sim.getPublicEpithet())}</strong></div>
        <div class="kv-row"><span>Honour / Chivalry</span><strong>${m.honour > 0 ? '+' : ''}${m.honour}</strong></div>
        <div class="kv-row"><span>Compact Legality</span><strong>${m.legality > 0 ? '+' : ''}${m.legality}</strong></div>
        <div class="kv-row"><span>Dread / Deterrence</span><strong>${m.dread > 0 ? '+' : ''}${m.dread}</strong></div>
        <div class="kv-row"><span>Mercy / Severity</span><strong>${m.mercy > 0 ? '+' : ''}${m.mercy}</strong></div>
        <div class="kv-row"><span>Campaign Stress</span><strong>${m.stress} / 100</strong></div>
      </div>
      <div class="drawer-section">
        <h3>1,000-Node Mastery Matrix (10 Disciplines × 100 Ranks)</h3>
        ${s.skills.disciplines.map(d => `
          <div class="kv-row"><span>${esc(d.name)}</span><strong>Rank ${d.rank} / ${d.max}</strong></div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>Earned Dynamic Traits</h3>
        ${s.skills.earnedTraits.map(t => `
          <div class="timer-item"><strong>${esc(t.name)} (Rank ${t.rank})</strong><small>${esc(t.effect)}</small></div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'inventory') {
    const activeId = log.equipment.activeOutfit;
    return `
      <div class="drawer-section">
        <h3>3-Outfit Sovereign Paper-Doll Loadout</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Switch outfits for combat, royal courts (+15% Elector standing), or Night's Crown winter marches (-50% cold attrition).</p>
        ${Object.values(OUTFITS).map(o => `
          <div style="padding:10px;background:#10141c;border:1px solid ${activeId === o.id ? 'var(--gold-bright)' : 'var(--border-hairline)'};border-radius:5px;margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:var(--gold-bright);font-size:13px">${esc(o.name)}</strong>
              <span class="tabular" style="font-size:12px">Condition ${Math.round(log.equipment.durability[o.id])}%</span>
            </div>
            <small style="display:block;color:var(--ink-muted);margin:4px 0 8px">${esc(o.description)}</small>
            <button type="button" class="cmd-btn ${activeId === o.id ? 'gold' : ''}" data-action="switch-outfit" data-id="${o.id}">
              ${activeId === o.id ? 'Currently Equipped' : 'Equip ' + esc(o.shortName)}
            </button>
          </div>
        `).join('')}
        <button type="button" class="cmd-btn" data-action="repair-equipment">Repair Active Outfit at Ironvale Forge</button>
      </div>
    `;
  }

  if (drawerId === 'encyclopedia') {
    return `
      <div class="drawer-section">
        <h3>10 Verified Core Story Cards</h3>
        ${STORY_CARDS.map(c => `
          <div style="padding:9px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
            <strong style="display:block;color:var(--gold-bright);font-size:12px">#${c.id}. ${esc(c.title)}</strong>
            <small style="display:block;color:var(--gold);font-size:11px;margin:2px 0">${esc(c.evidenceTag)}</small>
            <p style="margin:4px 0 0;font-size:12px;color:var(--ink-muted)">${esc(c.summary)}</p>
          </div>
        `).join('')}
        <a href="./black_warrant_fandom_ultimate.html" class="cmd-btn" style="display:inline-block;text-decoration:none;margin-top:4px">Open Full Lore Archive ↗</a>
      </div>
    `;
  }

  if (drawerId === 'saves') {
    return `
      <div class="drawer-section">
        <h3>Offline IndexedDB Saves (5 Manual Slots + Autosave)</h3>
        <div class="action-row" style="margin-bottom:10px">
          ${['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'].map((slot, i) => `
            <button type="button" class="cmd-btn gold" data-action="save-slot" data-slot="${slot}">Save Slot ${i + 1}</button>
          `).join('')}
        </div>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="export-save">Export JSON File</button>
          <label class="cmd-btn" style="cursor:pointer">
            Import JSON File
            <input type="file" id="importSaveInput" accept=".json" style="display:none">
          </label>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Saved Chronicles (${saveList.length})</h3>
        ${saveList.length
          ? saveList.map(rec => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px;background:#10141c;border:1px solid var(--border-hairline);border-radius:4px;margin-bottom:6px">
                <div>
                  <strong style="display:block;font-size:12px;color:var(--gold-bright)">${esc(rec.label || rec.slotId)}</strong>
                  <small style="font-size:11px;color:var(--ink-muted)">${esc((rec.savedAt || '').slice(0, 19).replace('T', ' '))}</small>
                </div>
                <button type="button" class="cmd-btn" data-action="load-slot" data-slot="${rec.slotId}">Load</button>
              </div>
            `).join('')
          : '<p style="margin:0;font-size:12px;color:var(--ink-muted)">No saved slots yet. Press F5 or click Save Slot 1 above.</p>'}
      </div>
    `;
  }

  // Default: Chronicle, Quests & Offline Free-Text Decree Composer
  return `
    <div class="drawer-section">
      <h3>Free-Text Sovereign Decree Composer (Offline)</h3>
      <p style="margin:0 0 6px;font-size:12px;color:var(--ink-muted)">Issue custom orders directly onto the live map (e.g., "Muster 800 Banner", "Import grain from Goldmere", "March to Frostgate", "Seal the border").</p>
      <form id="decreeForm" style="display:flex;gap:6px">
        <input id="decreeInput" type="text" placeholder="Draft sovereign decree…" aria-label="Sovereign decree" style="flex:1;padding:7px 9px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:13px">
        <button type="submit" class="cmd-btn gold">Seal</button>
      </form>
    </div>
    <div class="drawer-section">
      <h3>Active Campaign Objectives</h3>
      ${s.quests.map(q => `
        <div class="timer-item" style="margin-bottom:6px">
          <strong style="color:${q.status === 'completed' ? 'var(--emerald)' : 'var(--gold-bright)'}">
            ${q.status === 'completed' ? '✓ ' : ''}${esc(q.title)}
          </strong>
          <small>${esc(q.summary)}</small>
        </div>
      `).join('')}
    </div>
    <div class="drawer-section">
      <h3>Campaign Chronicle Ledger</h3>
      <div style="display:flex;flex-direction:column;gap:5px">
        ${s.chronicleLog.slice(0, 18).map(entry => `
          <div style="font-size:12px;padding:6px 8px;background:#10141c;border:1px solid rgba(255,255,255,0.06);border-radius:4px">
            <span class="tabular" style="color:var(--gold)">Day ${entry.day} · ${esc(entry.category)}</span>
            <div style="color:var(--ink);margin-top:2px">${esc(entry.text)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Render Zero-3D Settlement Hub Overlay showcasing real JPG artwork,
 * top-right clickable portrait strip, and left district submenus.
 */
export function renderSettlementHubHTML(settlement, activeTab, sim) {
  const pol = POLITIES.find(p => p.id === settlement.polityId) || POLITIES[0];
  const people = (settlement.presentCharacters || [])
    .map(id => CANON_CHARACTERS.find(c => c.id === id))
    .filter(Boolean);

  const tabs = [
    { id: 'lords_hall', label: "Lord's Hall & Governance" },
    { id: 'garrison', label: 'Garrison & Muster' },
    { id: 'market', label: 'Market & Winter Granary' },
    { id: 'smithy', label: 'Smithy & 3-Outfit Forge' },
    { id: 'construction', label: 'Fief Construction' },
    { id: 'war_table', label: 'Tactical Skirmish Drill' }
  ];

  const isPlayerHere = sim.state.logistics.playerParty.locationId === settlement.id;
  let tabBody = '';
  if (activeTab === 'lords_hall') {
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">${esc(settlement.name)} — ${esc(settlement.kind)}</h3>
      <p style="margin:0 0 14px;color:#d6cfc0">${esc(settlement.description)}</p>
      <div class="kv-row"><span>Sovereign Polity</span><strong>${esc(pol.name)}</strong></div>
      <div class="kv-row"><span>Resident Population</span><strong>${settlement.population.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Garrison Strength</span><strong>${settlement.garrison.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Fortification Level</span><strong>Tier ${settlement.fortLevel} / 5</strong></div>
      <div class="kv-row"><span>Frontier Legal Status</span><strong>${settlement.closedFrontier ? 'Closed Frontier (Eldar Writ Required)' : 'Continental Corridor'}</strong></div>
      <div class="action-row" style="margin-top:14px">
        ${isPlayerHere
          ? '<button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="garrison">Stationed Here · Garrison & Muster</button>'
          : `<button type="button" class="cmd-btn gold" data-action="march-here" data-id="${settlement.id}">Order Eldar to March Here</button>`}
        ${settlement.id === 'blackthorne_keep'
          ? '<button type="button" class="cmd-btn" data-action="visit-rose-garden">Visit Aliya\'s Rose Garden</button>'
          : ''}
      </div>
    `;
  } else if (activeTab === 'garrison') {
    const bb = sim.state.logistics.blackBanner;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Garrison & Black Banner Muster</h3>
      <div class="kv-row"><span>Settlement Garrison</span><strong>${settlement.garrison.toLocaleString()} troops</strong></div>
      <div class="kv-row"><span>Black Banner Ready Field Force</span><strong>${bb.mobilizedStrength} / ${bb.fieldBillets}</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">Sound 24h Horn (420)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Muster (650)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7-Day Full Muster (800)</button>
      </div>
    `;
  } else if (activeTab === 'market') {
    const eco = sim.state.economy;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Market & Grain Exchange</h3>
      <div class="kv-row"><span>Domain Winter Grain Reserve</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
      <div class="kv-row"><span>Goldmere Grain Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
      <div class="kv-row"><span>Ironvale Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Purchase 350 t Grain Convoy</button>
      </div>
    `;
  } else if (activeTab === 'smithy') {
    tabBody = renderDrawerContent('inventory', sim);
  } else if (activeTab === 'construction') {
    tabBody = renderDrawerContent('construction', sim);
  } else {
    const scenId = settlement.id === 'blackfen' ? 'blackfen_bridge'
      : settlement.id === 'frostgate' || settlement.id === 'blackthorne_keep' ? 'frostgate_pass'
        : settlement.id === 'valedorn_city' ? 'valedorn_field' : 'walled_siege';
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Tactical War-Table Readiness</h3>
      <p style="color:var(--ink-muted)">Launch a pure-2D 1600×1000 top-down tactical engagement matched to ${esc(settlement.name)}'s terrain.</p>
      <button type="button" class="cmd-btn gold" data-action="launch-battle" data-scenario="${scenId}">Open Pure-2D War-Table</button>
    `;
  }

  return `
    <div class="settlement-hub" role="dialog" aria-label="${esc(settlement.name)}">
      <div class="settlement-hero">
        <img src="./${settlement.art || ART_ASSETS.locations.blackthorneKeep}" alt="${esc(settlement.name)}" referrerPolicy="no-referrer">
        <div class="settlement-hero-content">
          <div class="settlement-hero-top">
            <div class="portrait-strip">
              ${people.map(p => `
                <button type="button" class="portrait-chip" data-action="open-parley" data-id="${p.id}" aria-label="Parley with ${esc(p.name)}">
                  ${getCharacterPortraitMarkup(p, 'portrait-chip-img')}
                  <span>${esc(p.name.split(' ')[0])}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close settlement">Close [Esc]</button>
          </div>
          <div>
            <h2 style="margin:0;font-family:var(--font-display);font-size:24px;color:var(--gold-bright)">${esc(settlement.name)}</h2>
            <small style="color:#d6cfc0">${esc(settlement.subtitle)} · ${esc(pol.name)}</small>
          </div>
        </div>
      </div>
      <div class="settlement-body">
        <nav class="settlement-menu" aria-label="Settlement districts">
          ${tabs.map(t => `
            <button type="button" class="${activeTab === t.id ? 'active' : ''}" data-action="settlement-tab" data-tab="${t.id}">${esc(t.label)}</button>
          `).join('')}
        </nav>
        <div class="settlement-content">${tabBody}</div>
      </div>
    </div>
  `;
}

/**
 * Render 3-Column Literary CRPG Dialogue Stage (Suzerain / Pentiment style).
 */
export function renderDialogueStageHTML(parleyData, activeStanceId, transcript, thoughtInfo) {
  const { character, record, scene, interjection, stances, availableTopics, evidenceCards } = parleyData;

  return `
    <div class="dialogue-stage" role="dialog" aria-label="Parley with ${esc(character.name)}">
      <!-- LEFT COLUMN: Portrait, 3-Axis Relationship Gauges & Memories -->
      <aside class="dialogue-col-left">
        <div class="dialogue-portrait-frame">
          ${getCharacterPortraitMarkup(character, 'dialogue-portrait-img')}
        </div>
        <div>
          <h3 style="margin:0;font-family:var(--font-display);font-size:16px;color:var(--gold-bright)">${esc(character.name)}</h3>
          <small style="color:var(--ink-muted)">${esc(character.title)}</small>
        </div>
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Trust</span><strong class="tabular">${record.trust}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.trust}%;background:#57b278"></div></div>
        </div>
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Legal Standing</span><strong class="tabular">${record.standing}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.standing}%;background:#d4b36e"></div></div>
        </div>
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Deterrence</span><strong class="tabular">${record.deterrence}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.deterrence}%;background:#c26064"></div></div>
        </div>
        <button type="button" class="cmd-btn" data-action="read-intent" data-id="${character.id}">Read Inner Intent</button>
        ${thoughtInfo ? `
          <div style="padding:8px;background:#0e121a;border:1px solid var(--gold);border-radius:4px;font-size:12px">
            <strong style="display:block;color:var(--gold-bright);margin-bottom:3px">Hidden Inner Thought</strong>
            <em>"${esc(thoughtInfo.thought)}"</em>
            <small style="display:block;color:var(--ink-muted);margin-top:4px">${esc(thoughtInfo.vectorSummary)}</small>
          </div>
        ` : ''}
        <div>
          <strong style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:5px">Recorded Memories</strong>
          ${record.memories.slice(0, 4).map(m => `<div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px">• ${esc(m)}</div>`).join('')}
        </div>
      </aside>

      <!-- CENTER COLUMN: Novel Prose, Companion Interjection, 5 Stances & Non-Looping Topics -->
      <section class="dialogue-col-center">
        <div class="dialogue-prose-scroll">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span style="font-family:var(--font-display);font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:var(--gold)">Sovereign Parley Stage</span>
            <button type="button" class="cmd-btn" data-action="close-modal">Conclude Parley [Esc]</button>
          </div>
          <p class="scene-narration">${esc(scene)}</p>
          ${transcript.map(entry => `
            <blockquote class="npc-speech-block">${esc(entry)}</blockquote>
          `).join('')}
          ${interjection ? `
            <div class="companion-interjection">
              <strong>${esc(interjection.speaker)} whispers:</strong> ${esc(interjection.note)}
            </div>
          ` : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--border-hairline);padding-top:12px">
          <div>
            <span style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:6px">Choose Roleplay Stance</span>
            <div class="stance-bar">
              ${stances.map(st => `
                <button type="button" class="stance-btn ${activeStanceId === st.id ? 'active' : ''}" data-action="pick-stance" data-stance="${st.id}" title="${esc(st.desc)}">
                  ${esc(st.label)}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="topic-list">
            ${availableTopics.length
              ? availableTopics.map(t => `
                  <button type="button" class="topic-choice-btn" data-action="speak-topic" data-char="${character.id}" data-topic="${t.id}">
                    ${esc(t.label)}
                  </button>
                `).join('')
              : '<div style="padding:10px;color:var(--ink-muted);font-size:13px">All open council topics with this figure have been settled on the record (Anti-Loop Registry active). Present Story Card evidence on the right or conclude the parley.</div>'
            }
          </div>
        </div>
      </section>

      <!-- RIGHT COLUMN: Interactive Evidence & 10-Story-Card Table -->
      <aside class="dialogue-col-right">
        <strong style="font-family:var(--font-display);font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:var(--gold)">Evidence & Story Card Table</strong>
        <small style="color:var(--ink-muted);font-size:11px;margin-bottom:4px">Present authenticated records mid-parley to enforce Compact law or challenge claims.</small>
        ${evidenceCards.map(card => `
          <button type="button" class="evidence-card-btn" data-action="present-evidence" data-char="${character.id}" data-card="${card.id}">
            <strong>Card #${card.id} · ${esc(card.evidenceTag)}</strong>
            <small>${esc(card.summary.slice(0, 92))}…</small>
          </button>
        `).join('')}
      </aside>
    </div>
  `;
}

export function renderMapLensesHTML(activeLens) {
  return MAP_LENSES.map(l => `
    <button type="button" class="lens-btn ${activeLens === l.id ? 'active' : ''}" data-action="set-lens" data-lens="${l.id}">
      ${l.key ? `<span class="tabular" style="color:var(--gold)">[${l.key}]</span> ` : ''}${esc(l.label)}
    </button>
  `).join('');
}
