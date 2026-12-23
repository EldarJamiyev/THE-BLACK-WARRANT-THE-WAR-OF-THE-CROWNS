import { esc } from '../ui-chrome.js';
import { renderCourtPresenceHTML } from './court-presence.js';
import { selectSettlementPresence } from '../selectors/world-intelligence.js';
import { getCharacterPortraitMarkup } from '../canon-data.js';
import {
  KORVIN_VARGA_CHARACTER, DEEP_REACH_NODES, DEEP_REACH_WORK_ORGANIZATIONS,
  DEEP_REACH_FIVE_MEASURES, DEEP_REACH_TACTICAL_RULES,
  ensureDeepReachState
} from '../deep-reach.js';

const pct = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const fmt = value => Math.max(0, Number(value) || 0).toLocaleString();

export function renderDeepReachDrawerHTML(sim) {
  const root = sim?.state || {};
  const state = ensureDeepReachState(root.deepReach);
  const korvinPortrait = getCharacterPortraitMarkup(KORVIN_VARGA_CHARACTER, 'portrait-dossier');
  const courtPresence = selectSettlementPresence(sim, 'deep_reach');
  const courtFiguresHtml = renderCourtPresenceHTML(courtPresence, { variant: 'deep-reach', locationName: 'Deep Reach' });
  const layerRows = state.layers.map((layer, index) => `
    <div class="dr-layer">
      <div class="dr-layer-head"><b>${esc(layer.name)}</b><span>${pct(layer.surveyPct)}% surveyed</span></div>
      <div class="dr-track"><i style="width:${pct(layer.surveyPct)}%"></i></div>
      <p>${esc(layer.purpose)}</p>
      <small>${fmt(layer.areaEquivalentKm2)} km² cumulative stratum-equivalent · ${esc(layer.condition)}</small>
    </div>`).join('');
  const nodeRows = DEEP_REACH_NODES.map(node => {
    const rec = state.nodes[node.id] || {};
    const discovered = state.knownNodeIds.includes(node.id);
    return `<div class="dr-node"><b>${esc(discovered ? node.name : (rec.status === 'rumoured' ? 'Rumoured sector' : 'Unsurveyed sector'))}</b><span>${esc(String(rec.status || node.initialStatus).toUpperCase())}</span><p>${esc(discovered ? node.description : 'Location and condition are not established by the current survey.')}</p></div>`;
  }).join('');
  const measures = DEEP_REACH_FIVE_MEASURES.map(item => `<div class="dr-item"><b>${esc(item.title)}</b><p>${esc(item.remit)}</p></div>`).join('');
  const workOrganizations = DEEP_REACH_WORK_ORGANIZATIONS.map(item => `<div class="dr-item"><b>${esc(item.name)}</b><p>${esc(item.function)}</p></div>`).join('');
  const stock = Object.entries(state.economy.stockKg).map(([id, amount]) => `<tr><td>${esc(id.replace(/_/g, ' '))}</td><td>${Number(amount || 0).toFixed(2)} kg</td><td>${fmt(state.economy.geologicalReserveKg[id] || 0)} kg</td></tr>`).join('');
  const reports = state.intelligence.reports.slice(0, 4).map(item => `<div class="dr-item"><b>${esc(item.subject)}</b><p>${esc(item.status.toUpperCase())} · ${pct(item.confidencePct)}% · Day ${fmt(item.day)}. ${esc(item.note)}</p></div>`).join('') || '<p class="dr-muted">No commissioned reports. The archive does not reveal foreign plans without evidence.</p>';
  const events = state.lastEvents.slice(-4).map(item => `<li>${esc(item)}</li>`).join('') || '<li>No recent incidents recorded.</li>';
  const party = root.logistics?.playerParty || {};
  const unsupplied = party.inSupply === false || Number(party.daysWithoutSupply || 0) > 0;
  const resumeBlocked = state.infrastructure.structuralIntegrityPct < 65 || state.infrastructure.waterControlPct < 60 || state.infrastructure.airQualityPct < 60;
  const extractOrder = state.operations.extractionActive ? 'suspend_extraction' : 'resume_extraction';
  const extractLabel = state.operations.extractionActive ? 'Suspend extraction' : 'Resume extraction';
  const buttons = [
    ['audit_ledgers', 'Commission Ledgerhouse audit', false, '1,500 internal SM'],
    ['survey_next_sector', 'Survey next sector', false, '2,800 internal SM'],
    ['repair_waterworks', 'Repair waterworks', state.economy.repairMaterialsUnits < 1, '2,200 SM + one repair unit'],
    ['commission_intelligence', 'Commission intelligence review', false, '3,500 internal SM'],
    [extractOrder, extractLabel, !state.operations.extractionActive && resumeBlocked, 'Sovereign order'],
    ['authorize_relief', 'Authorize emergency Banner relief', !unsupplied, '2.5 t · out-of-supply only']
  ].map(([order, label, disabled, cost]) => `<button class="cmd-btn" type="button" data-action="deep-reach-order" data-order="${order}" ${disabled ? 'disabled aria-disabled="true"' : ''}><span>${esc(label)}</span><small>${esc(cost)}</small></button>`).join('');
  const known = state.knownNodeIds.length;
  const tactical = DEEP_REACH_TACTICAL_RULES;
  return `
  <style>
    .dr-shell{display:grid;gap:12px;color:var(--bw-ink-light,#f2ebdc)}
    .dr-hero{padding:16px;background:linear-gradient(135deg,var(--bw-obsidian-900,#120f0d),var(--bw-espresso-800,#1a1512) 65%,var(--bw-obsidian-950,#0c0a09));border:1px solid var(--bw-gold-400,#c69f58);border-radius:8px}
    .dr-kicker{color:var(--bw-gold-300,#e2c27d);font-size:10px;letter-spacing:2px;text-transform:uppercase;font-weight:700}
    .dr-title{font:24px var(--font-display,Georgia,serif);margin:5px 0;color:var(--bw-gold-200,#f1dfb2)}
    .dr-sub,.dr-muted{color:var(--bw-ink-light-muted,#c2b6a1);font-size:11.5px;line-height:1.5}
    .dr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}
    .dr-stat,.dr-panel{background:var(--bw-espresso-800,#1a1512);border:1px solid rgba(198,159,88,0.3);border-radius:7px;padding:11px}
    .dr-stat b{display:block;color:var(--bw-gold-200,#f1dfb2);font-size:17px;font-variant-numeric:tabular-nums}
    .dr-stat span{display:block;color:var(--bw-ink-light-muted,#c2b6a1);font-size:9.5px;text-transform:uppercase;letter-spacing:.6px;margin-top:3px}
    .dr-panel h3{margin:0 0 9px;color:var(--bw-gold-200,#f1dfb2);font:16px var(--font-display,Georgia,serif)}
    .dr-identity{display:grid;grid-template-columns:minmax(112px,156px) minmax(0,1fr);gap:12px;align-items:start;margin-bottom:12px}
    .dr-portrait{aspect-ratio:3/4;overflow:hidden;border:1.5px solid var(--bw-gold-400,#c69f58);border-radius:6px;background:var(--bw-obsidian-950,#0c0a09);box-shadow:0 4px 13px rgba(0,0,0,.35)}
    .dr-portrait img{display:block;width:100%;height:100%;object-fit:cover}
    .dr-identity-copy{min-width:0}
    .dr-presence-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
    .dr-presence-head span{color:var(--bw-ink-light-muted,#c2b6a1);font-size:9.5px;text-transform:uppercase;letter-spacing:.6px}
    .dr-presence-card{display:grid;grid-template-columns:86px minmax(0,1fr);gap:10px;align-items:start;background:var(--bw-obsidian-900,#120f0d);border:1px solid rgba(198,159,88,0.34);border-radius:6px;padding:9px}
    .dr-presence-portrait{width:86px;height:122px;box-sizing:border-box;overflow:hidden;background:var(--bw-obsidian-950,#0c0a09);border:1px solid var(--bw-gold-400,#c69f58);border-radius:5px}
    .dr-presence-portrait img{display:block;width:100%;height:100%;object-fit:cover}
    .dr-presence-copy{min-width:0;display:grid;gap:3px}
    .dr-presence-copy>b{color:var(--bw-gold-200,#f1dfb2);font:15px var(--font-display,Georgia,serif)}
    .dr-presence-copy>span{color:var(--bw-gold-400,#c69f58);font-size:10px}
    .dr-presence-copy>p{margin:2px 0 5px;color:var(--bw-ink-light-muted,#c2b6a1);font-size:10.5px;line-height:1.45}
    .dr-presence-actions{display:flex;gap:6px;flex-wrap:wrap}
    @media(max-width:520px){.dr-identity{grid-template-columns:94px minmax(0,1fr);gap:9px}}
    .dr-note{border-left:3px solid var(--bw-gold-400,#c69f58);background:var(--bw-parchment-grad,linear-gradient(180deg,#f6ecd9,#ebdcb9));padding:9px 11px;color:var(--bw-ink-dark,#241910);border-radius:0 5px 5px 0;font-size:11.5px;line-height:1.5;font-weight:500}
    .dr-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px}
    .dr-layer,.dr-node,.dr-item{background:var(--bw-obsidian-900,#120f0d);border:1px solid rgba(198,159,88,0.24);border-radius:5px;padding:9px;margin-bottom:6px}
    .dr-layer-head{display:flex;justify-content:space-between;gap:8px;color:var(--bw-gold-200,#f1dfb2);font-size:12px}
    .dr-layer-head span,.dr-node span{color:var(--bw-gold-400,#c69f58);font-size:9.5px;letter-spacing:.6px}
    .dr-track{height:5px;background:rgba(198,159,88,0.18);margin:6px 0;border-radius:6px;overflow:hidden}.dr-track i{display:block;height:100%;background:linear-gradient(90deg,var(--bw-crimson-600,#7b1d22),var(--bw-gold-400,#c69f58))}
    .dr-layer p,.dr-node p,.dr-item p{margin:4px 0;color:var(--bw-ink-light-muted,#c2b6a1);font-size:10.5px;line-height:1.45}
    .dr-layer small{color:var(--bw-ink-light-faint,#928574);font-size:9.5px}
    .dr-node b,.dr-item b{font-size:11.5px;color:var(--bw-gold-200,#f1dfb2)}
    .dr-node{display:grid;grid-template-columns:1fr auto;gap:2px 8px}.dr-node p{grid-column:1/-1}
    .dr-orders{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:7px}
    .dr-orders button{display:flex;justify-content:space-between;gap:8px;text-align:left}.dr-orders button small{font-size:9.5px;color:var(--bw-gold-300,#e2c27d);white-space:nowrap}.dr-orders button:disabled{opacity:.42;cursor:not-allowed}
    .dr-table{width:100%;border-collapse:collapse;font-size:10.5px}.dr-table th,.dr-table td{border-bottom:1px solid rgba(198,159,88,0.22);padding:7px;text-align:left}.dr-table th{color:var(--bw-gold-300,#e2c27d)}.dr-table td{color:var(--bw-ink-light,#f2ebdc)}
    .dr-events{margin:0;padding-left:18px;color:var(--bw-ink-light-muted,#c2b6a1);font-size:10.5px;line-height:1.6}
  </style>
  <div class="dr-shell" data-testid="deep-reach-drawer">
    <section class="dr-hero">
      <div class="dr-kicker">Sovereign-Delegated Service · Restricted Operations Register</div>
      <h2 class="dr-title">THE DEEP REACH</h2>
      <div class="dr-kicker">Subsurface Works & Logistics</div>
      <p class="dr-sub">A compartmentalized subsurface engineering, survey, industrial and logistics service beneath and beyond the northern mountain system. Korvin Varga administers operations; Eldar Garamov retains ultimate sovereign authority.</p>
      <div class="dr-note">91,200 km² is the cumulative network-equivalent across five strata, not a continuous open cavern or new surface territory. No surface entrance is registered inside the Domain. Widow’s Notch remains sealed.</div>
    </section>
    <section class="dr-panel" data-testid="deep-reach-court-presence" aria-label="Court and figures present">
      <div class="dr-presence-head">
        <h3>COURT &amp; FIGURES PRESENT</h3>
        <span>${courtPresence.totalPresentCount} figure${courtPresence.totalPresentCount === 1 ? '' : 's'} stationed here</span>
      </div>
      ${courtFiguresHtml || '<p class="dr-muted">No named figures are currently stationed inside the Deep Reach.</p>'}
    </section>
    <div class="dr-grid">
      <div class="dr-stat"><b>91,200 km²</b><span>Five-stratum equivalent</span></div>
      <div class="dr-stat"><b>3,400 km</b><span>Mapped arterial galleries</span></div>
      <div class="dr-stat"><b>${known}/${DEEP_REACH_NODES.length}</b><span>Known network nodes</span></div>
      <div class="dr-stat"><b>${fmt(state.workforce.estimatedAssignedWorkforce)}</b><span>Assigned workforce · not census</span></div>
      <div class="dr-stat"><b>${fmt(state.economy.liquidReserveSM)} SM</b><span>Internal liquid reserve</span></div>
      <div class="dr-stat"><b>${pct(state.infrastructure.structuralIntegrityPct)}%</b><span>Structural integrity</span></div>
    </div>
    <section class="dr-panel">
      <div class="dr-identity" data-testid="korvin-varga-portrait">
        <div class="dr-portrait">${korvinPortrait}</div>
        <div class="dr-identity-copy">
          <div class="dr-kicker">Subsurface steward · Accountable to the Sovereign</div>
          <h3>Korvin Varga — “The Frost-Ledger”</h3>
          <p class="dr-sub">Age 49 at campaign opening · Former Ironvale Chief Sub-Surface Cartographer · Subsurface steward of the Deep Reach.</p>
          <p class="dr-sub">He administers the network; Eldar Garamov retains ultimate sovereign authority.</p>
        </div>
      </div>
      <div class="dr-two">
        <div class="dr-item"><b>Authority</b><p>Eldar Garamov → Korvin Varga → Five Measures → Sector Wardens → engineering, survey, waterworks and contract crews. Korvin cannot command the Black Banner, Domain forces or sovereign institutions.</p></div>
        <div class="dr-item"><b>Doctrine</b><p>Records before claims; verified routes before movement; finite reserves before promises. Korvin has the most complete modern survey, not a complete map.</p></div>
      </div>
      <div class="dr-grid">
        <div class="dr-stat"><b>82</b><span>Trust toward Eldar</span></div>
        <div class="dr-stat"><b>99</b><span>Respect toward Eldar</span></div>
        <div class="dr-stat"><b>95</b><span>Loyalty toward Eldar</span></div>
        <div class="dr-stat"><b>22</b><span>Affection toward Eldar</span></div>
      </div>
    </section>
    <section class="dr-panel" data-testid="deep-reach-five-strata-panel">
      <div class="dr-presence-head" style="margin-bottom:8px">
        <h3 style="margin:0">Five Strata · Separate Underground Cartography</h3>
        <button type="button" class="cmd-btn gold" data-action="toggle-deep-reach-3d" data-testid="btn-deep-reach-3d-toggle">⛏ 3D Stratum Cutaway [WebGL2]</button>
      </div>
      <div id="deepReach3dWrap" data-testid="deep-reach-3d-wrap" hidden style="margin-bottom:10px;border:1px solid #65533b;border-radius:6px;overflow:hidden;background:#0c0b0a">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#181512;border-bottom:1px solid #3c3226;font-size:11px;color:#c9b48a">
          <small id="deepReach3dStatus">Initializing 5-Stratum Engineering Cross-Section…</small>
          <button type="button" class="cmd-btn" style="padding:2px 7px;font-size:10px" data-action="toggle-deep-reach-3d">Pure-2D Ledger</button>
        </div>
        <div style="height:280px;position:relative">
          <canvas id="deepReach3dCanvas" data-testid="deep-reach-3d-canvas" style="width:100%;height:100%;display:block" aria-label="Interactive 3D Five-Stratum Deep Reach Engineering Cross-Section"></canvas>
        </div>
      </div>
      ${layerRows}
      <p class="dr-muted">This is a separate underground layer, not part of the surface province graph. Surveyed corridors, uncertain branches and sealed works remain distinct.</p>
    </section>
    <section class="dr-panel">
      <h3>Surface and Sovereign Safeguards</h3>
      <div class="dr-grid">
        <div class="dr-stat"><b>0</b><span>Entrances inside Domain</span></div>
        <div class="dr-stat"><b>2</b><span>Recorded external approaches</span></div>
        <div class="dr-stat"><b>SEALED</b><span>Widow’s Notch</span></div>
        <div class="dr-stat"><b>0</b><span>New surface settlements</span></div>
      </div>
      <p class="dr-muted">External approaches have no assigned surface coordinates or new surface routes. Existing boundary, population, settlement and military counts remain unchanged.</p>
    </section>
    <section class="dr-panel">
      <h3>Sovereign Orders</h3>
      <p class="dr-muted">Orders are issued by Eldar. Each operation consumes internal funds or finite reserves and leaves a record. Emergency relief is available only to a confirmed out-of-supply field party.</p>
      <div class="dr-orders">${buttons}</div>
    </section>
    <div class="dr-two">
      <section class="dr-panel"><h3>Known and Restricted Sites</h3>${nodeRows}</section>
      <section class="dr-panel"><h3>The Five Measures</h3>${measures}</section>
    </div>
    <section class="dr-panel">
      <h3>Work Organizations and Safety</h3>
      <div class="dr-two">${workOrganizations}</div>
      <p class="dr-note">All work is governed by recorded service terms, transparent compensation, age-appropriate labour protections, safe-work inspections and a documented grievance route. The Five Measures preserve original records and report accidents, disputed pay and unsafe orders for review. Korvin is accountable for the conduct of the service under his administration.</p>
    </section>
    <section class="dr-panel">
      <h3>Internal Mineral Ledger</h3>
      <p class="dr-muted">Stocks and funds are held internally and are not public Domain treasury receipts. Geological reserves are finite. Skeld pearls are imported merchandise, never a locally mined resource.</p>
      <table class="dr-table"><thead><tr><th>Commodity</th><th>Available stock</th><th>Geological reserve</th></tr></thead><tbody>${stock}</tbody></table>
      <div class="dr-grid" style="margin-top:8px">
        <div class="dr-stat"><b>${fmt(state.economy.assetReserveValuationSM)} SM</b><span>Asset valuation · not liquid coin</span></div>
        <div class="dr-stat"><b>${fmt(state.economy.totalSalesSM)} SM</b><span>Cumulative internal sales</span></div>
        <div class="dr-stat"><b>${Number(state.economy.emergencyRationsT || 0).toFixed(1)} t</b><span>Emergency grain reserve</span></div>
        <div class="dr-stat"><b>${fmt(state.economy.repairMaterialsUnits)}</b><span>Repair-material units</span></div>
      </div>
    </section>
    <section class="dr-panel">
      <h3>Wartime Support · Bounded and Physical</h3>
      <div class="dr-two">
        <div class="dr-item"><b>Underground doctrine</b><p>Small infantry detachments, restricted visibility, finite carried supplies and environmental readiness. Cavalry, artillery, shieldwall, square and ordinary heavy formations are not available in the underground theatre.</p></div>
        <div class="dr-item"><b>Surface-war limits</b><p>The Reach may preserve limited stores, support an unsupplied field party and commission intelligence reviews. It cannot change province ownership, create troops or resolve a siege by itself.</p></div>
      </div>
      <p class="dr-muted">Recommended detachment: ${tactical.recommendedDetachmentMin}–${tactical.recommendedDetachmentMax}. Base visibility: ${tactical.visibilityBasePct}%. Physical hazards: ${esc(tactical.hazardModel.join(', '))}.</p>
    </section>
    <section class="dr-panel"><h3>Intelligence Reports</h3>${reports}</section>
    <section class="dr-panel"><h3>Recent Ledger Events</h3><ul class="dr-events">${events}</ul></section>
    <section class="dr-panel">
      <h3>Campaign Threads</h3>
      <div class="dr-two">${state.campaignArcs.map(arc => `<div class="dr-item"><b>${esc(arc.title)}</b><p>${esc(arc.stage.toUpperCase())} · ${esc(arc.summary)}</p></div>`).join('')}</div>
    </section>
  </div>`;
}
