/**
 * Priority 5 — Searchable & Filterable World Chronicle Ledger (Sprint 5)
 *
 * Historical ledger backed solely by actual simulation events and canonical records.
 * Features:
 *  - Instant text search
 *  - Multi-facet filters: Empire/Polity, Character, Location, Category
 *    (Political, Military, Economic, Diplomatic, Personal), and Verification Status
 *    (Confirmed vs. Reported)
 *  - Causal upstream/downstream links and clickable entity cross-links
 *  - Preserves Book I Novel reader, Campaign Destiny progress, and Sovereign Decree form
 */

import { esc } from '../ui-chrome.js';
import { HISTORICAL_CAMPAIGN_REGISTER } from '../war-campaigns.js';
import { renderHeraldicBannerHTML } from '../heraldry.js';
import { MARTIAL_REGISTER_DOCUMENT, getMartialRegisterDeliverySummary } from '../martial-register.js';
import {
  selectFilteredChronicle,
  getCharacterById,
  getSettlementById,
  getPolityById
} from '../selectors/world-intelligence.js';

export function renderWorldChronicleDrawerHTML(sim, uiFilters = {}) {
  const s = sim.state;
  const filters = {
    query: uiFilters.chronicleQuery || '',
    polityId: uiFilters.chroniclePolity || 'all',
    characterId: uiFilters.chronicleCharacter || 'all',
    locationId: uiFilters.chronicleLocation || 'all',
    category: uiFilters.chronicleCategory || 'all',
    verificationStatus: uiFilters.chronicleVerification || 'all',
    highlightEventId: uiFilters.highlightEventId || null
  };

  const warCampaigns = Array.isArray(s.politics?.warCampaigns) ? s.politics.warCampaigns : [];
  const martialRegisterProgress = getMartialRegisterDeliverySummary(s.martialRegister);
  const historicalCampaignRecordsHTML = HISTORICAL_CAMPAIGN_REGISTER.length ? `
    <details class="intel-collapsible" data-testid="historical-campaign-register" style="margin-bottom:10px">
      <summary>
        <span>Pre-Campaign Historical Conflicts (${HISTORICAL_CAMPAIGN_REGISTER.length})</span>
        <span class="intel-meta-inline">Completed history · Not active wars</span>
      </summary>
      <div class="intel-collapsible-body">
        ${HISTORICAL_CAMPAIGN_REGISTER.map(record => `
          <section class="drawer-section" data-historical-campaign-id="${esc(record.id)}" style="margin:8px 0;padding:10px">
            <div class="intel-row-title" style="align-items:flex-start">
              <strong>${esc(record.name)}</strong>
              <span class="intel-rel-tag intel-rel-confirmed">COMPLETED · PRE-CAMPAIGN</span>
            </div>
            <p class="intel-note" style="margin:5px 0">${esc(record.era)} · ${esc(record.theatre)}</p>
            <p class="chronicle-entry-text" style="margin:5px 0">${esc(record.cause)}</p>
            <div class="kv-row"><span>Belligerents</span><strong>${esc(record.belligerents.join(' · '))}</strong></div>
            <div class="kv-row"><span>Command and witnesses</span><strong>${esc(record.leaders.join(' · '))}</strong></div>
            <div class="kv-row"><span>Foreign coalition</span><strong>${esc(record.opposingForce)}</strong></div>
            <div class="kv-row"><span>Domain deployment</span><strong>${esc(record.domainForce)}</strong></div>
            <div class="kv-row"><span>Domain defender breakdown</span><strong>${record.domainDefenderComposition.wardensAndBoundaryPatrols} Wardens/boundary patrols + ${record.domainDefenderComposition.fortGarrison} fort-garrison personnel (${record.domainDefenderComposition.total} total)</strong></div>
            <p class="intel-note" style="margin:6px 0">${esc(record.commandAndSupport)}</p>
            <p class="intel-note" style="margin:6px 0">Deep Reach operation: <strong>${esc(record.deepReachOperation.name)}</strong> · Commander: ${esc(record.deepReachOperation.commander)} · ${esc(record.deepReachOperation.scope)} · ${esc(record.deepReachOperation.limits)}</p>
            <div class="chronicle-causal-line">
              <strong>Provisional historical accounting · Pending roll verification</strong>
              <div>Enemy: ${record.outcome.enemyKilled.toLocaleString('en-US')} provisionally estimated dead + ${record.outcome.enemySurrendered.toLocaleString('en-US')} surrendered = ${record.outcome.enemyInitialStrength.toLocaleString('en-US')} original coalition.</div>
              <div>Black Banner: ${record.outcome.blackBannerMobilized} mobilized = ${record.outcome.blackBannerKilled} provisionally killed + ${record.outcome.blackBannerWounded} wounded + ${record.outcome.blackBannerNoKilledOrWoundedEntry} without a killed-or-wounded entry in this estimate.</div>
              <div>Domain defence: ${record.outcome.domainDefendersMobilized} deployed = ${record.outcome.domainDefendersKilled} provisionally killed + ${record.outcome.domainDefendersNotRecordedKilled} not recorded killed; Domain wounded remain unverified. No exact civilian death total is established.</div>
            </div>
            <p class="chronicle-entry-text" style="margin:6px 0">${esc(record.politicalSettlement)}</p>
            <div class="chronicle-causal-line">
              <strong>Continuity boundaries</strong>
              ${record.continuity.map(item => `<div>• ${esc(item)}</div>`).join('')}
            </div>
            <p class="intel-note" style="margin:6px 0">Full narrative: <span class="tabular">${esc(record.sourcePath)}</span></p>
          </section>
        `).join('')}
      </div>
    </details>
  ` : '';

  const campaignRecordsHTML = warCampaigns.length ? `
    <details class="intel-collapsible" open data-testid="war-campaign-register" style="margin-bottom:10px">
      <summary>
        <span>Wars &amp; Campaign Casualty Register (${warCampaigns.length})</span>
        <span class="intel-meta-inline">Stages · Battles · Losses · Occupation</span>
      </summary>
      <div class="intel-collapsible-body">
        ${warCampaigns.map(campaign => {
          const activeFormalWar = campaign.formalWarId
            ? s.livingRealm?.activeWars?.find(war => war.id === campaign.formalWarId && war.status === 'active')
            : null;
          const concludedFormalWar = campaign.formalWarId
            ? s.livingRealm?.concludedWars?.find(war => war.id === campaign.formalWarId)
            : null;
          const status = activeFormalWar
            ? 'FORMAL WAR ACTIVE'
            : concludedFormalWar
              ? 'FORMAL WAR CONCLUDED'
              : campaign.chapterStatus === 'reckoning_recorded'
                ? 'RECKONING RECORDED'
                : 'CAMPAIGN RECORD';
          return `
            <section class="drawer-section" data-campaign-id="${esc(campaign.id)}" style="margin:8px 0;padding:10px">
              <div class="intel-row-title" style="align-items:flex-start">
                <strong>${esc(campaign.name)}</strong>
                <span class="intel-rel-tag ${activeFormalWar ? 'intel-rel-reported' : 'intel-rel-confirmed'}">${esc(status)}</span>
              </div>
              <p class="intel-note" style="margin:5px 0">${esc(campaign.theatre || '')}</p>
              <p class="intel-note" style="margin:5px 0"><strong>Field force:</strong> ${esc(campaign.opposingForce || 'No field force recorded yet.')}</p>
              <p class="chronicle-entry-text" style="margin:5px 0">${esc(campaign.cause || '')}</p>
              <div class="kv-row"><span>Belligerents / parties</span><strong>${esc((campaign.belligerents || []).join(' · '))}</strong></div>
              <div class="kv-row"><span>Named leaders</span><strong>${esc((campaign.leaders || []).join(' · '))}</strong></div>
              <div class="kv-row"><span>Recorded stages</span><strong class="tabular">${(campaign.stageHistory || []).length} / 3</strong></div>
              <div class="kv-row"><span>Domain fatalities</span><strong class="tabular">${Math.round(campaign.totalDomainFatalities || 0)}</strong></div>
              <div class="kv-row"><span>Domain wounded</span><strong class="tabular">${Math.round(campaign.totalDomainWounded || 0)}</strong></div>
              <div class="kv-row"><span>Enemy losses</span><strong class="tabular">${Math.round(campaign.totalEnemyLosses || 0)}</strong></div>
              <div class="kv-row"><span>Resolved battles</span><strong class="tabular">${(campaign.battles || []).length}</strong></div>
              ${campaign.formalWarId ? `<div class="kv-row"><span>Formal war record</span><strong>${esc(campaign.formalWarId)}</strong></div>` : ''}
              ${campaign.resolutionChoice ? `<p class="chronicle-causal-line"><strong>Resolution:</strong> ${esc(campaign.resolutionChoice)}</p>` : ''}
              ${(campaign.stageHistory || []).length ? `
                <div class="chronicle-causal-line">
                  <strong>Campaign stages</strong>
                  ${campaign.stageHistory.map(stage => `<div>Day ${esc(stage.day)} · ${esc(stage.title)} — ${esc(stage.choiceLabel)}</div>`).join('')}
                </div>
              ` : ''}
              ${(campaign.battles || []).length ? `
                <div class="chronicle-causal-line">
                  <strong>Battle results</strong>
                  ${campaign.battles.map(battle => `
                    <div>
                      Day ${esc(battle.day)} · ${esc(battle.title)} · ${esc(String(battle.outcome || '').toUpperCase())}
                      — ${esc(battle.enemyCommanderName || battle.enemyName || battle.enemyPolityId || 'Recorded opposition')}
                      — ${esc(battle.locationId || 'Recorded theatre')}
                      — ${esc(battle.fatalities)} Domain dead, ${esc(battle.wounded)} wounded, ${esc(battle.enemyLosses)} enemy losses, ${esc(battle.prisonersCaptured)} prisoners.
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </section>
          `;
        }).join('')}
      </div>
    </details>
  ` : '';
  const feed = selectFilteredChronicle(sim, filters);
  const destiny = typeof sim.evaluateCampaignEndings === 'function'
    ? sim.evaluateCampaignEndings()
    : { currentEnding: s.meta.ending || null, progress: [] };

  const hasActiveFilters = Boolean(
    filters.query ||
    filters.polityId !== 'all' ||
    filters.characterId !== 'all' ||
    filters.locationId !== 'all' ||
    filters.category !== 'all' ||
    filters.verificationStatus !== 'all'
  );

  // Build visible Causal Domino Chains from recorded livingRealm.causalEvents
  const rawCausal = Array.isArray(s.livingRealm?.causalEvents) ? s.livingRealm.causalEvents : [];
  const causalById = new Map(rawCausal.map(e => [e.id, e]));
  const causalChains = [];
  for (let i = rawCausal.length - 1; i >= 0 && causalChains.length < 4; i--) {
    const leaf = rawCausal[i];
    if (!leaf?.causeEventId || !causalById.has(leaf.causeEventId)) continue;
    const chain = [leaf];
    let cur = leaf;
    const seen = new Set([leaf.id]);
    while (cur?.causeEventId && causalById.has(cur.causeEventId) && !seen.has(cur.causeEventId) && chain.length < 5) {
      cur = causalById.get(cur.causeEventId);
      seen.add(cur.id);
      chain.unshift(cur);
    }
    if (chain.length >= 2) causalChains.push(chain);
  }

  return `
    <section class="drawer-section" data-testid="official-martial-register" style="border:1px solid var(--border-hairline);padding:10px">
      <div class="intel-row-title" style="align-items:flex-start">
        <strong>${esc(MARTIAL_REGISTER_DOCUMENT.title)}</strong>
        <span class="intel-rel-tag intel-rel-confirmed">OFFICIAL · FIRST EDITION</span>
      </div>
      <p class="intel-note" style="margin:5px 0">Issued at Valedorn, the High Capital · ${esc(MARTIAL_REGISTER_DOCUMENT.institution)}</p>
      <div class="kv-row"><span>Courier distribution</span><strong class="tabular">${martialRegisterProgress.delivered} / ${martialRegisterProgress.total} delivered · ${martialRegisterProgress.inTransit} in transit</strong></div>
      <div class="kv-row"><span>Domain relay</span><strong>${esc(s.martialRegister?.domainHandoff?.status || 'Not recorded')}</strong></div>
      <div class="intel-entity-strip">
        <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="kerran_vale">Kerran Vale · Chief Registrar</button>
        <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="edwyn_marr">Edwyn Marr · High Justiciar</button>
      </div>
      <p class="intel-note">Kerran Vale authenticates custody and publication. High Justiciar Edwyn Marr confirms lawful registration under Valedorn High Law; that confirmation does not decide the technical ranking or convert comparative assessments into undocumented head-to-head results.</p>
      <details class="intel-collapsible" data-testid="official-martial-ranking">
        <summary><span>Read the official ranking · 11 names</span></summary>
        <div class="intel-collapsible-body">
          <table class="official-register-table">
            <thead><tr><th>Rank</th><th>Duelist</th><th>Affiliation</th></tr></thead>
            <tbody>
              ${MARTIAL_REGISTER_DOCUMENT.ranking.map(item => `
                <tr>
                  <td class="tabular">${item.rank}</td>
                  <td><strong>${esc(item.name)}</strong>${item.epithet ? `<small> · ${esc(item.epithet)}</small>` : ''}</td>
                  <td>${esc(item.affiliation)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <p class="intel-note">${esc(MARTIAL_REGISTER_DOCUMENT.assessment.limitation)}</p>
          <p class="intel-note">${esc(MARTIAL_REGISTER_DOCUMENT.distribution)}</p>
        </div>
      </details>
    </section>

    ${destiny.currentEnding ? `
      <div class="drawer-section" style="border-color:var(--gold-bright);background:rgba(212,179,110,0.12)">
        <h3 style="color:var(--gold-bright)">${esc(destiny.currentEnding.tier)} — ${esc(destiny.currentEnding.title)}</h3>
        <p style="margin:0 0 8px;font-size:12.5px;line-height:1.45">${esc(destiny.currentEnding.epilogue)}</p>
        ${destiny.legacyReport ? `
          <div style="margin:0 0 8px;padding:6px 8px;background:rgba(15,12,9,0.55);border-radius:4px;font-size:11px;line-height:1.45">
            <div><strong>High Throne:</strong> ${esc(destiny.legacyReport.highThroneVerdict)}</div>
            <div><strong>Garamov Domain:</strong> ${esc(destiny.legacyReport.domainVerdict)}</div>
            <div><strong>Black Banner:</strong> ${esc(destiny.legacyReport.blackBannerVerdict)}</div>
            <div><strong>Inquiries:</strong> ${esc(destiny.legacyReport.inquiryVerdict)}</div>
          </div>
        ` : ''}
        <div class="action-row" style="margin-top:0;gap:6px;flex-wrap:wrap">
          <button type="button" class="cmd-btn gold" data-action="export-illuminated-chronicle">Export Illuminated Chronicle (.html)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">Export War Record (.md)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-pdf">Export War Record (.pdf)</button>
        </div>
      </div>
    ` : ''}

    ${historicalCampaignRecordsHTML}
    ${campaignRecordsHTML}

    ${causalChains.length ? `
      <details class="intel-collapsible" open data-testid="chronicle-causal-chains" style="margin-bottom:10px">
        <summary>
          <span>Causal Domino Chains (${causalChains.length} Traced)</span>
          <span class="intel-meta-inline">Decision → Delta → Ripple</span>
        </summary>
        <div class="intel-collapsible-body">
          ${causalChains.map(chain => `
            <div class="intel-row-item" style="font-size:11.5px;line-height:1.45">
              ${chain.map((step, idx) => `
                <span>${idx > 0 ? ' <strong style="color:var(--gold)">→</strong> ' : ''}<strong style="color:${idx === 0 ? 'var(--gold-bright)' : '#e6dcc8'}">Day ${step.day ?? 1}:</strong> ${esc(step.title || step.summary || step.type || step.id)}</span>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </details>
    ` : ''}

    <div class="drawer-section">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <h3 style="margin:0">Causal Campaign Chronicle Ledger</h3>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="export-war-record-md">War Record (.md)</button>
          <button type="button" class="cmd-btn gold" style="padding:3px 8px;font-size:11px" data-action="export-war-record-pdf">War Record (.pdf)</button>
          <span class="intel-meta-inline tabular">${feed.available ? `${feed.matchedCount} of ${feed.totalCount} records` : 'Unavailable'}</span>
        </div>
      </div>

      <div class="chronicle-search-bar">
        <input id="chronicleSearchInput" type="search" value="${esc(filters.query)}" placeholder="Search events, decrees, causes, seats…" aria-label="Search World Chronicle">
        ${hasActiveFilters ? '<button type="button" class="cmd-btn" data-action="reset-chronicle-filters">Reset</button>' : ''}
      </div>

      <div class="chronicle-filter-grid">
        <select id="chronicleCategorySelect" aria-label="Filter by category">
          <option value="all" ${filters.category === 'all' ? 'selected' : ''}>Category: All</option>
          ${(feed.available ? feed.facets.categories : []).map(cat => `<option value="${esc(cat)}" ${filters.category === cat ? 'selected' : ''}>${esc(cat)}</option>`).join('')}
        </select>
        <select id="chronicleVerificationSelect" aria-label="Filter by verification status">
          <option value="all" ${filters.verificationStatus === 'all' ? 'selected' : ''}>Status: All</option>
          <option value="Confirmed" ${filters.verificationStatus === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
          <option value="Reported" ${filters.verificationStatus === 'Reported' ? 'selected' : ''}>Reported</option>
        </select>
        <select id="chroniclePolitySelect" aria-label="Filter by empire or polity">
          <option value="all" ${filters.polityId === 'all' ? 'selected' : ''}>Empire: All</option>
          ${(feed.available ? feed.facets.polities : []).map(p => `<option value="${esc(p.id)}" ${filters.polityId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
        <select id="chronicleCharacterSelect" aria-label="Filter by character">
          <option value="all" ${filters.characterId === 'all' ? 'selected' : ''}>Character: All</option>
          ${(feed.available ? feed.facets.characters : []).map(c => `<option value="${esc(c.id)}" ${filters.characterId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
        <select id="chronicleLocationSelect" aria-label="Filter by location" style="grid-column:span 2">
          <option value="all" ${filters.locationId === 'all' ? 'selected' : ''}>Location: All Surveyed Seats</option>
          ${(feed.available ? feed.facets.locations : []).map(l => `<option value="${esc(l.id)}" ${filters.locationId === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
        </select>
      </div>

      <div class="chronicle-ledger-list" data-testid="world-chronicle-list">
        ${feed.available && feed.entries.length ? feed.entries.slice(0, 40).map(ev => `
          <article class="chronicle-entry ${filters.highlightEventId === ev.id ? 'highlighted' : ''}" data-event-id="${esc(ev.id)}">
            <div class="intel-row-title" style="align-items:center">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
                ${ev.polityIds?.[0] ? renderHeraldicBannerHTML(ev.polityIds[0], { size: 'sm' }) : ''}
                <strong>${esc(ev.title)}</strong>
              </div>
              <span class="intel-rel-tag ${ev.verificationStatus === 'Confirmed' ? 'intel-rel-confirmed' : 'intel-rel-reported'}">${esc(ev.verificationStatus)}</span>
            </div>
            <div class="intel-meta-line tabular">
              <span>${esc(ev.dateLabel)}</span>
              <span aria-hidden="true">·</span>
              <span>${esc(ev.category)}</span>
            </div>
            <p class="chronicle-entry-text">${esc(ev.text)}</p>

            ${ev.causeEventId || (ev.rootCauses && ev.rootCauses.length) ? `
              <div class="chronicle-causal-line">
                ${ev.causeEventId
                  ? `<span>Upstream: <button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ev.causeEventId)}">${esc(ev.causeTitle || ev.causeEventId)}</button></span>`
                  : ''}
                ${ev.rootCauses?.length ? `<span>↳ Causal Chain: ${esc(ev.rootCauses.join(' → '))}</span>` : ''}
              </div>
            ` : ''}

            ${ev.downstreamIds?.length ? `
              <div class="chronicle-causal-line">
                <span>Downstream: ${ev.downstreamIds.slice(0, 2).map(did => `<button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(did)}">${esc(did)}</button>`).join(' · ')}</span>
              </div>
            ` : ''}

            ${(ev.characterIds.length || ev.locationIds.length || ev.polityIds.length) ? `
              <div class="intel-entity-strip">
                ${ev.characterIds.slice(0, 3).map(cid => {
                  const ch = getCharacterById(cid);
                  return ch ? `<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(cid)}">${esc(ch.name)}</button>` : '';
                }).join('')}
                ${ev.locationIds.slice(0, 3).map(lid => {
                  const loc = getSettlementById(lid);
                  return loc ? `<button type="button" class="intel-entity-btn" data-action="focus-location" data-id="${esc(lid)}">${esc(loc.name)}</button>` : '';
                }).join('')}
                ${ev.polityIds.slice(0, 2).map(pid => {
                  const pol = getPolityById(pid);
                  return pol ? `<button type="button" class="intel-entity-btn muted" data-action="focus-polity" data-id="${esc(pid)}">${esc(pol.name)}</button>` : '';
                }).join('')}
              </div>
            ` : ''}
          </article>
        `).join('') : '<div class="intel-empty">No Verified Reports match the selected filters.</div>'}
      </div>
    </div>

    <details class="intel-collapsible">
      <summary><span>Issue Sovereign Decree (Free-Text Parser)</span></summary>
      <div class="intel-collapsible-body">
        <p class="intel-note">Examples: "Muster 72h Black Banner", "Import 350 tonnes grain from Goldmere", "Deny Garam permit", "March to Frostgate".</p>
        <form id="decreeForm" class="decree-form">
          <input id="decreeInput" type="text" placeholder="Write sovereign decree…" aria-label="Sovereign decree">
          <button type="submit" class="cmd-btn gold">Seal</button>
        </form>
      </div>
    </details>

    <details class="intel-collapsible" data-testid="recent-notices-history">
      <summary><span>Recent Sovereign Notices (${(s.uiNotifications || []).length})</span></summary>
      <div class="intel-collapsible-body">
        ${(s.uiNotifications && s.uiNotifications.length)
          ? s.uiNotifications.slice(0, 15).map(n => `
              <div class="kv-row" style="align-items:center;gap:8px">
                <span class="tabular" style="color:var(--gold);flex-shrink:0">Day ${esc(n.day || 1)} · ${esc(n.category || 'Chronicle')}</span>
                <span style="text-align:right;color:var(--ink);flex:1">${esc(n.message)}</span>
                ${n.targetDrawer ? `<button type="button" class="intel-link" data-action="open-drawer" data-drawer="${esc(n.targetDrawer)}">Open →</button>` : ''}
              </div>
            `).join('')
          : '<p class="intel-note" style="margin:0">No notices recorded yet. Decrees, saves, and council actions appear here so you never miss feedback.</p>'}
      </div>
    </details>

    <details class="intel-collapsible">
      <summary><span>Book I Pre-War Novel &amp; Campaign Destiny (${destiny.progress.length} Paths)</span></summary>
      <div class="intel-collapsible-body">
        <div class="action-row" style="margin-top:0;margin-bottom:10px;flex-wrap:wrap">
          <button type="button" class="cmd-btn gold" data-action="open-chronicle-book" data-book-tab="novel">Read Book I (18 Chapters + Interlude)</button>
          <button type="button" class="cmd-btn" data-action="export-illuminated-chronicle">Export Chronicle (.html)</button>
          <button type="button" class="cmd-btn" data-action="export-battle-log-txt" data-testid="btn-export-battle-log-txt">Export Battle Log (.txt)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">Export War Record (.md)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-pdf">Export War Record (.pdf)</button>
        </div>
        ${destiny.progress.map(ep => `
          <div class="kv-row">
            <span>${esc(ep.title)}</span>
            <strong class="tabular">${esc(ep.status)}</strong>
          </div>
        `).join('')}
      </div>
    </details>
  `;
}
