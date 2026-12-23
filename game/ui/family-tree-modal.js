/**
 * Dedicated Pure-2D UI Component: Interactive Family Tree & Succession Line Modal
 *
 * Displays:
 *   1. Interactive Pure-2D SVG + HTML Genealogy Tree (House Garamov & Valedorn High Throne)
 *   2. Ordered Succession Line with Standing Regency Writ & 60-Day Custody status
 *   3. Claim Legitimacy Indicators (numeric % + explicit text tier + itemized factors)
 *   4. Marriage Pacts & Articles of the Two Hearths with real consenting-adult contract actions
 *      and strict canonical kin-lock / minor-protection guardrails.
 */

import { formatArtUrl } from '../canon-data.js';
import { esc } from '../ui-chrome.js';

const TREE_W = 920;
const TREE_H = 468;

function renderPortraitThumb(node) {
  if (node.art) {
    return `
      <span class="ft-portrait-wrap">
        <img src="${esc(formatArtUrl(node.art))}" alt="${esc(node.name)}" referrerpolicy="no-referrer" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='grid'">
        <span class="ft-portrait-fallback" style="display:none" aria-hidden="true">${esc(node.monogram || 'HG')}</span>
      </span>
    `;
  }
  return `
    <span class="ft-portrait-wrap">
      <span class="ft-portrait-fallback" aria-hidden="true">${esc(node.monogram || 'HG')}</span>
    </span>
  `;
}

function renderClaimBadgeText(claim) {
  const code = claim?.code || 'standing';
  return `<span class="ft-claim-tier is-${esc(code)}">${esc(claim?.tier || 'Standing')} · <strong class="tabular">${claim?.score ?? 0}%</strong></span>`;
}

function renderTreeEdgesSvg(nodes, edges) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const paths = [];
  const labels = [];
  for (const edge of edges) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue;
    let d;
    if (Math.abs(a.y - b.y) < 18) {
      d = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    } else {
      const midY = Math.round((a.y + b.y) * 0.5);
      d = `M ${a.x} ${a.y + 38} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y - 38}`;
    }
    const mx = Number.isFinite(edge.lx) ? edge.lx : Math.round((a.x + b.x) * 0.5);
    const my = Number.isFinite(edge.ly) ? edge.ly : (Math.abs(a.y - b.y) < 18 ? a.y - 14 : Math.round((a.y + b.y) * 0.5));
    paths.push(`
      <g class="ft-edge ft-edge-${esc(edge.kind)}">
        <path d="${d}" fill="none" />
      </g>
    `);
    if (edge.label) {
      const pillW = Math.max(54, Math.round(edge.label.length * 6.4 + 16));
      const pillH = 18;
      labels.push(`
        <g class="ft-edge-label ft-edge-${esc(edge.kind)}">
          <rect class="ft-edge-pill" x="${mx - pillW * 0.5}" y="${my - pillH * 0.5}" width="${pillW}" height="${pillH}" rx="4" />
          <text x="${mx}" y="${my + 3.5}" text-anchor="middle">${esc(edge.label)}</text>
        </g>
      `);
    }
  }
  return `
    <svg class="ft-svg-lines" viewBox="0 0 ${TREE_W} ${TREE_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      ${paths.join('')}
      ${labels.join('')}
    </svg>
  `;
}

function renderTreeNodesHTML(nodes, selectedNodeId) {
  return nodes.map(node => {
    const leftPct = ((node.x / TREE_W) * 100).toFixed(2);
    const topPct = ((node.y / TREE_H) * 100).toFixed(2);
    const isSelected = node.id === selectedNodeId;
    const score = node.claim?.score ?? 0;
    const code = node.claim?.code || 'standing';
    return `
      <button
        type="button"
        class="ft-node ${isSelected ? 'is-selected' : ''} ${!node.alive ? 'is-deceased' : ''} is-claim-${esc(code)}"
        style="left:${leftPct}%;top:${topPct}%"
        data-action="family-select-node"
        data-node-id="${esc(node.id)}"
        aria-pressed="${isSelected}"
        aria-label="${esc(node.name)} — ${esc(node.successionRank)}, Claim Legitimacy ${score} percent (${esc(node.claim?.tier || '')})"
      >
        <span class="ft-node-top">
          ${renderPortraitThumb(node)}
          <span class="ft-node-ident">
            <strong>${esc(node.shortName || node.name)}</strong>
            <span class="ft-node-meta">${esc(node.ageLabel)} · ${esc(node.successionRank)}</span>
          </span>
        </span>
        <span class="ft-node-claim-row">
          <span class="ft-claim-bar" aria-hidden="true"><span class="ft-claim-bar-fill is-${esc(code)}" style="width:${score}%"></span></span>
          <span class="ft-node-score tabular">${score}%</span>
        </span>
      </button>
    `;
  }).join('');
}

function renderInspectorHTML(node) {
  if (!node) return '';
  const code = node.claim?.code || 'standing';
  const score = node.claim?.score ?? 0;
  return `
    <aside class="ft-inspector" aria-label="Selected Dynast Details" data-testid="family-tree-inspector">
      <div class="ft-inspector-head">
        ${renderPortraitThumb(node)}
        <div class="ft-inspector-titles">
          <h3>${esc(node.name)}</h3>
          <p>${esc(node.title)}</p>
          <div class="ft-inspector-meta">
            <span>${esc(node.ageLabel)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(node.successionRank)}</span>
          </div>
        </div>
      </div>

      <div class="ft-legitimacy-box">
        <div class="ft-legitimacy-head">
          <span>Claim Legitimacy</span>
          ${renderClaimBadgeText(node.claim)}
        </div>
        <div class="ft-claim-bar is-lg" aria-hidden="true">
          <div class="ft-claim-bar-fill is-${esc(code)}" style="width:${score}%"></div>
        </div>
        <p class="ft-legitimacy-summary">${esc(node.claim?.summary || '')}</p>
      </div>

      <div class="ft-guardrail-note">
        <strong>Constitutional Standing</strong>
        <span>${esc(node.guardrail)}</span>
      </div>

      <div class="ft-factors-list">
        <h4>Legitimacy &amp; Succession Factors</h4>
        ${(node.claimFactors || []).map(f => `
          <div class="ft-factor-row">
            <span>${esc(f.label)}</span>
            <strong class="tabular">${esc(f.value)}</strong>
          </div>
        `).join('')}
      </div>

      <p class="ft-inspector-bio">${esc(node.notes)}</p>

      <div class="ft-inspector-actions">
        ${node.dossierAvailable ? `<button type="button" class="cmd-btn gold" data-action="family-open-dossier" data-id="${esc(node.id === 'eldar_throne_claim' ? 'eldar_garamov' : node.id)}">Open Full Dossier</button>` : ''}
        ${node.parleyAvailable ? `<button type="button" class="cmd-btn" data-action="family-open-parley" data-id="${esc(node.id)}">Open Parley</button>` : ''}
        ${node.historicalOnly ? '<span class="ft-claim-badge">READ-ONLY HISTORICAL ARCHIVE</span>' : `<button type="button" class="cmd-btn" data-action="family-switch-tab" data-tab="pacts">Inspect Marriage Pacts</button>`}
      </div>
    </aside>
  `;
}

function renderMarriagePactsHTML(model) {
  return `
    <div class="ft-pacts-layout" data-testid="family-marriage-pacts">
      <div class="ft-pacts-main">
        <div class="ft-section-head">
          <h3>House Garamov Marriage Pacts &amp; Consenting-Adult Charters</h3>
          <p>All dynastic alliances enforce canonical consent, adult age (&ge;18), and Garamov kin-lock protections.</p>
        </div>
        <div class="ft-pacts-grid">
          ${(model.marriagePacts || []).map(pact => `
            <article class="ft-pact-card is-status-${esc(pact.status)}">
              <div class="ft-pact-head">
                <div>
                  <h4>${esc(pact.partnerName)}</h4>
                  <div class="ft-pact-sub">
                    <span>${esc(pact.partnerHouse)}</span>
                    ${pact.age ? `<span aria-hidden="true">·</span><span>Age ${pact.age}</span>` : ''}
                  </div>
                </div>
                <span class="ft-pact-status">${esc(pact.statusLabel)}</span>
              </div>
              <div class="ft-pact-impact">${esc(pact.legitimacyImpact)}</div>
              <p class="ft-pact-terms">${esc(pact.terms)}</p>
              ${pact.blockedReason ? `<p class="ft-pact-guardrail">${esc(pact.blockedReason)}</p>` : ''}
              <div class="ft-pact-actions">
                ${pact.actionType === 'draft_contract'
                  ? `<button type="button" class="cmd-btn gold" data-action="family-draft-pact" data-id="${esc(pact.candidateId)}">${esc(pact.actionLabel)}</button>`
                  : pact.actionType === 'rose_garden'
                    ? `<button type="button" class="cmd-btn gold" data-action="family-rose-garden">${esc(pact.actionLabel)}</button>`
                    : pact.actionType === 'parley'
                      ? `<button type="button" class="cmd-btn" data-action="family-open-parley" data-id="${esc(pact.candidateId)}">${esc(pact.actionLabel)}</button>`
                      : pact.actionType === 'open_dynasty_drawer'
                        ? `<button type="button" class="cmd-btn" data-action="family-open-dynasty-drawer">${esc(pact.actionLabel)}</button>`
                        : `<span class="ft-pact-locked-label">${esc(pact.actionLabel)}</span>`
                }
              </div>
            </article>
          `).join('')}
        </div>
      </div>

      <aside class="ft-pacts-side">
        <section class="ft-side-block">
          <h3>Articles of the Two Hearths</h3>
          <p class="ft-side-sub">Status: <strong>${esc(String(model.twoHearths?.status || 'proposed').replace(/_/g, ' ').toUpperCase())}</strong></p>
          <ol class="ft-steps-list">
            ${(model.twoHearths?.steps || []).map(st => `
              <li class="${st.done ? 'is-done' : ''}">
                <span>${esc(st.label)}</span>
                <strong>${esc(st.detail)}</strong>
              </li>
            `).join('')}
          </ol>
          <button type="button" class="cmd-btn" data-action="family-open-dynasty-drawer" style="width:100%;margin-top:8px">Open Dynasty Drawer Controls</button>
        </section>

        <section class="ft-side-block">
          <h3>Confirmed Continental Marriage Alliances</h3>
          <div class="ft-continental-list">
            ${(model.continentalAlliances || []).map(al => `
              <div class="ft-continental-row">
                <strong>${esc(al.houseName)} ↔ ${esc(al.partnerHouse)}</strong>
                <span>${esc(String(al.status || 'confirmed').toUpperCase())}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </aside>
    </div>
  `;
}

/**
 * Render the complete Interactive Family Tree & Succession Line Modal HTML.
 */
export function renderFamilyTreeModalHTML(model, uiState = {}) {
  const lineageId = uiState.lineageId === 'valedorn' ? 'valedorn' : 'garamov';
  const activeTab = uiState.tab === 'pacts' ? 'pacts' : 'tree';
  const lineage = model.lineages?.[lineageId] || model.lineages?.garamov;
  const nodes = lineage?.nodes || [];
  const edges = lineage?.edges || [];
  const selectedNode = nodes.find(n => n.id === uiState.selectedNodeId)
    || nodes.find(n => n.id === 'eldar_garamov' || n.id === 'eldar_throne_claim')
    || nodes[0];

  return `
    <div class="ft-modal" role="dialog" aria-modal="true" aria-label="Interactive Family Tree and Succession Line" data-testid="family-tree-modal">
      <header class="ft-modal-head">
        <div>
          <div class="ft-head-kicker">
            <span>Campaign Day ${model.day}</span>
            <span aria-hidden="true">·</span>
            <span>Dynastic Legitimacy ${model.dynasticLegitimacy}%</span>
            <span aria-hidden="true">·</span>
            <span>House Cohesion ${model.familyCohesion}%</span>
            <span aria-hidden="true">·</span>
            <span>Electors ${model.eldarElectors} / 7</span>
          </div>
          <h2>Dynastic Family Tree &amp; Succession Register</h2>
        </div>
        <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close Family Tree Modal">Close [Esc]</button>
      </header>

      <div class="ft-toolbar">
        <div class="ft-segmented" role="tablist" aria-label="Dynastic View Mode">
          <button type="button" role="tab" class="cmd-btn ${activeTab === 'tree' ? 'gold' : ''}" data-action="family-switch-tab" data-tab="tree" aria-selected="${activeTab === 'tree'}">Family Tree &amp; Succession Line</button>
          <button type="button" role="tab" class="cmd-btn ${activeTab === 'pacts' ? 'gold' : ''}" data-action="family-switch-tab" data-tab="pacts" aria-selected="${activeTab === 'pacts'}">Marriage Pacts &amp; Two Hearths</button>
        </div>
        ${activeTab === 'tree' ? `
          <div class="ft-segmented" role="tablist" aria-label="Select Royal Lineage">
            <button type="button" role="tab" class="cmd-btn ${lineageId === 'garamov' ? 'gold' : ''}" data-action="family-switch-lineage" data-lineage="garamov" aria-selected="${lineageId === 'garamov'}">House Garamov</button>
            <button type="button" role="tab" class="cmd-btn ${lineageId === 'valedorn' ? 'gold' : ''}" data-action="family-switch-lineage" data-lineage="valedorn" aria-selected="${lineageId === 'valedorn'}">Valedorn High Throne (4/7)</button>
          </div>
        ` : ''}
      </div>

      <div class="ft-modal-body">
        ${activeTab === 'pacts' ? renderMarriagePactsHTML(model) : `
          <div class="ft-tree-layout">
            <div class="ft-canvas-column">
              <div class="ft-lineage-banner">
                <strong>${esc(lineage.label)}</strong>
                <span>${esc(lineage.subtitle)}</span>
              </div>

              <div class="ft-tree-stage" data-testid="family-tree-canvas">
                ${renderTreeEdgesSvg(nodes, edges)}
                ${renderTreeNodesHTML(nodes, selectedNode?.id)}
              </div>

              <div class="ft-legend" aria-label="Genealogy connection legend">
                <span><i class="ft-leg-line is-marriage"></i> Lawful Marriage</span>
                <span><i class="ft-leg-line is-descent"></i> Direct Succession</span>
                <span><i class="ft-leg-line is-natural"></i> Acknowledged Parentage</span>
                <span><i class="ft-leg-line is-pact"></i> Pact / Electoral Claim</span>
              </div>

              <section class="ft-succession-strip" aria-label="Ordered Succession Line" data-testid="family-succession-line">
                <div class="ft-succession-head">
                  <h3>Ordered Succession Line</h3>
                  <span class="ft-regency-inline">
                    Standing Civil Regent: <strong>${esc(model.regency.regentName)}</strong>
                    (${model.regency.inEffect ? 'ACTIVE' : `Standby · ${model.regency.daysAway}/${model.regency.thresholdDays}d away`})
                  </span>
                </div>
                <div class="ft-succession-cards">
                  ${(lineage.successionLine || []).map(slot => `
                    <button
                      type="button"
                      class="ft-succ-card ${selectedNode?.id === slot.id ? 'is-selected' : ''}"
                      data-action="family-select-node"
                      data-node-id="${esc(slot.id)}"
                    >
                      <span class="ft-succ-rank tabular">${slot.rank === 0 ? 'SOV' : `#${slot.rank}`}</span>
                      <span class="ft-succ-copy">
                        <strong>${esc(slot.name)}</strong>
                        <small>${esc(slot.status)}</small>
                      </span>
                      <span class="ft-succ-claim is-${esc(slot.claim?.code || 'standing')} tabular">${slot.claim?.score ?? 0}%</span>
                    </button>
                  `).join('')}
                </div>
              </section>
            </div>

            ${renderInspectorHTML(selectedNode)}
          </div>
        `}
      </div>
    </div>
  `;
}
