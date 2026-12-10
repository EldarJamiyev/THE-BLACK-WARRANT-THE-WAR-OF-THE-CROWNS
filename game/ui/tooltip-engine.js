/**
 * CK3-Style Nested Hover-Lock Tooltip Engine
 * Explains live economy, grain supply, Black Banner readiness, Electors, and Canon terms inline
 * without pulling the player away from the Canvas2D campaign map.
 */

import { STORY_CARDS, POLITIES } from '../canon-data.js';
import { compute30DayForecast } from '../economy.js';
import { storyCardBridge } from '../story-card-bridge.js';
import { esc } from '../ui-chrome.js';

const CANON_TERM_DEFINITIONS = {
  garamov_compact: {
    title: 'Garamov Sovereign Compact',
    tag: 'Constitutional Law · Story Card #1',
    summary: 'House Garamov governs an autonomous, surveyed sanctuary of 18,240 km² behind a 565.0 km Closed Frontier. Imperial collectors and outlanders require an explicit writ from Eldar.',
    cardQuery: 'Garamov Compact',
    targetDrawer: 'realm'
  },
  closed_frontier_rule: {
    title: 'Closed-Frontier Rule (565.0 km)',
    tag: 'Survey Law · 121 Pillars · 31 Watch Stations',
    summary: 'No foreign patrol, envoy, or tax bailiff may cross the 121 granite boundary pillars without stamped authorization. Unauthorized entry triggers frontier interception.',
    cardQuery: 'Closed-Frontier',
    targetDrawer: 'diplomacy'
  },
  seven_electors: {
    title: 'Law of the Seven Electors',
    tag: 'High Throne Succession · 4 of 7 Quorum',
    summary: 'At least four of the seven Electors of Valedorn must pledge their Seal in lawful quorum for a High Sovereign to be crowned without civil war.',
    cardQuery: 'Seven Electors',
    targetDrawer: 'diplomacy'
  },
  black_banner: {
    title: 'The Black Banner (1,000 Sworn)',
    tag: 'Cadre Doctrine · 200 Active / 420 / 650 / 800',
    summary: 'Distinct from the 700 permanent Domain security garrison. Only 200 central cadre hold readiness at Blackthorne Keep on Day 1; deeper call-ups stage over 24h, 72h, and 7d.',
    cardQuery: 'Black Banner',
    targetDrawer: 'military'
  },
  honour_without_vanity: {
    title: 'Honour Without Vanity',
    tag: 'House Garamov Motto',
    summary: 'Strength measured in stewardship, iron endurance, and lawful oaths rather than southern court pageantry in Aurevannis or Valedorn.',
    cardQuery: 'Honour without vanity',
    targetDrawer: 'chronicle'
  },
  standing_regency: {
    title: 'Standing Regency Writ (14-Day Threshold)',
    tag: 'Dynastic Law · Grand Duchess Aliya Jamiyeva',
    summary: 'If Eldar marches beyond reach of the Garamov Domain for 14 consecutive days, full civil regency and granary protection pass lawfully to Grand Duchess Aliya.',
    cardQuery: 'Aliya',
    targetDrawer: 'dynasty'
  }
};

export function buildTooltipDataForTarget(sim, spec = {}) {
  if (!sim?.state) return null;
  const s = sim.state;
  const bb = s.logistics?.blackBanner || {};
  const eco = s.economy || {};
  const metric = spec.metric || '';
  const canonTerm = spec.canonTerm || '';

  const isWinter = /winter|freeze/i.test(s.weather?.season || '') || Boolean(s.weather?.winterActive);

  if (metric === 'treasury') {
    const forecast = compute30DayForecast(s.economy, s.logistics, isWinter);
    const projectedNet30d = Math.round((forecast.dailyCashDeltaSM || 0) * 30);
    const activeRes = s.logistics?.reservists?.activeCalled || 0;
    const laborPenalty = eco.reservistLaborPenaltySM || 0;
    const netCls = projectedNet30d >= 0 ? 'good' : 'warn';
    return {
      title: 'Sovereign Treasury & Receipts',
      badge: `${Math.round(eco.treasurySM || 0).toLocaleString()} SM`,
      rows: [
        { label: 'Annual Baseline', value: `${(eco.annualReceiptsSM || 137000).toLocaleString()} in / ${(eco.annualExpendituresSM || 132000).toLocaleString()} out` },
        { label: '30-Day Net Forecast', value: `${projectedNet30d >= 0 ? '+' : ''}${projectedNet30d.toLocaleString()} SM`, cls: netCls },
        { label: '30-Day Projected Balance', value: `${Math.round(forecast.projectedTreasury30d || 0).toLocaleString()} SM` },
        { label: 'Reservist Labor Trade-off', value: activeRes > 0 ? `-${Math.round(laborPenalty)} SM/wk (${activeRes} called)` : '0 called (mines full staff)' }
      ],
      links: [
        { label: 'Garamov Compact', canonTerm: 'garamov_compact' }
      ],
      action: { label: 'Open Budget & Forecast', action: 'open-drawer', target: 'budget' }
    };
  }

  if (metric === 'grain') {
    const forecast = compute30DayForecast(s.economy, s.logistics, isWinter);
    const stores = Math.round(eco.grainStoresT || 0);
    const dailyBurn = forecast.grossDailyGrainBurnT || (12 + (bb.mobilizedStrength || 200) * 0.015);
    const daysLeft = forecast.daysUntilGrainDeficit ?? Math.round(stores / Math.max(1, dailyBurn));
    const route = s.livingRealm?.tradeRoutes?.find(r => r.id === 'route_goldmere_frostgate');
    const ratio = Math.round((route?.currentFlowRatio ?? 1) * 100);
    return {
      title: 'Winter Granary & Supply Chain',
      badge: `${stores.toLocaleString()} t`,
      rows: [
        { label: 'Daily Domain & Banner Burn', value: `${dailyBurn.toFixed(1)} t / day (~${daysLeft} days)` },
        { label: '30-Day Projected Stores', value: `${Math.round(forecast.projectedGrain30d || 0).toLocaleString()} t`, cls: (forecast.projectedGrain30d || 0) < 800 ? 'warn' : 'good' },
        { label: 'Pending Goldmere Convoy', value: `${Math.round(eco.pendingGrainImportsT || 0)} t clearing Frostgate` },
        { label: 'Goldmere Corridor Flow', value: `${ratio}% capacity (${forecast.effectiveCartsDay} carts/d)`, cls: ratio < 70 ? 'warn' : 'good' }
      ],
      links: [
        { label: 'Closed-Frontier Rule', canonTerm: 'closed_frontier_rule' }
      ],
      action: { label: 'Open Trade & Caravans', action: 'open-drawer', target: 'trade' }
    };
  }

  if (metric === 'banner') {
    const eq = s.logistics?.equipment || {};
    return {
      title: 'Black Banner Operational Readiness',
      badge: `${bb.mobilizedStrength || 200} / ${bb.totalSworn || 1000}`,
      rows: [
        { label: 'Muster Horizon', value: bb.musterHoursRemaining > 0 ? `${bb.musterStage} (${bb.mobilizedStrength} → ${bb.targetMuster}, ${bb.musterHoursRemaining}h)` : `${bb.musterStage} (Steady)` },
        { label: 'Domain Security (Separate)', value: `${s.logistics?.domainSecurity?.permanentStrength || 700} permanent watch` },
        { label: 'Field Fatigue & Gear', value: `${Math.round(s.logistics?.playerParty?.fatigue || 0)}% fatigue · ${Math.round(eq.durabilityPct ?? 100)}% gear` },
        { label: 'Ironvale Repair Stock', value: `${(eq.ironRepairStockT ?? 12).toFixed(1)} t wrought iron` }
      ],
      links: [
        { label: 'Black Banner Doctrine', canonTerm: 'black_banner' },
        { label: 'Standing Regency', canonTerm: 'standing_regency' }
      ],
      action: { label: 'Manage Banner & Logistics', action: 'open-drawer', target: 'military' }
    };
  }

  if (metric === 'electors') {
    const pledged = (s.politics?.electors || []).filter(e => e.leaning === 'eldar_garamov');
    const undecided = (s.politics?.electors || []).filter(e => !e.leaning || e.leaning === 'undecided');
    const forCount = sim.getElectorSupportCount();
    return {
      title: 'Seven Electors Quorum',
      badge: `${forCount} / 7 Pledged`,
      rows: [
        { label: 'Coronation Quorum', value: '4 of 7 Electors Required', cls: forCount >= 4 ? 'good' : 'gold' },
        { label: 'Pledged to House Garamov', value: pledged.length ? pledged.map(e => e.name).join(', ') : 'None yet' },
        { label: 'Swinging / Undecided', value: `${undecided.length} seats open to negotiation` }
      ],
      links: [
        { label: 'Law of the Seven Electors', canonTerm: 'seven_electors' }
      ],
      action: { label: 'Inspect Elector Breakdowns', action: 'open-drawer', target: 'diplomacy' }
    };
  }

  if (metric === 'epithet') {
    const m = s.morality || {};
    return {
      title: `Sovereign Bearing: ${sim.getPublicEpithet()}`,
      badge: `${Math.round(m.honour || 0)} Honour`,
      rows: [
        { label: 'Honour / Law / Dread', value: `${Math.round(m.honour || 0)} Honour · ${Math.round(m.legality || 0)} Legality · ${Math.round(m.dread || 0)} Dread` },
        { label: 'Dynastic Regency', value: s.dynasty?.regency?.inEffect ? 'Aliya Active Regency' : `Eldar Personal Rule (${s.dynasty?.regency?.daysAwayFromDomain || 0}/14d away)` }
      ],
      links: [
        { label: 'Honour Without Vanity', canonTerm: 'honour_without_vanity' },
        { label: 'Standing Regency', canonTerm: 'standing_regency' }
      ],
      action: { label: 'Open Chronicle & Decrees', action: 'open-drawer', target: 'chronicle' }
    };
  }

  if (canonTerm) {
    const known = CANON_TERM_DEFINITIONS[canonTerm];
    if (known) {
      return {
        title: known.title,
        badge: known.tag,
        summary: known.summary,
        action: { label: 'Search Story Card Archive', action: 'open-canon-search', query: known.cardQuery }
      };
    }
    const card = STORY_CARDS.find(c => c.id === canonTerm) ||
      storyCardBridge.searchCards(canonTerm, { limit: 1 })[0];
    if (card) {
      return {
        title: card.title,
        badge: card.type || 'Canon Story Card',
        summary: String(card.entry || '').slice(0, 220) + (String(card.entry || '').length > 220 ? '…' : ''),
        action: { label: 'Open in Story Card Archive', action: 'open-canon-search', query: card.title }
      };
    }
    const polity = Array.isArray(POLITIES) ? POLITIES.find(p => p.id === canonTerm) : POLITIES?.[canonTerm];
    if (polity) {
      return {
        title: polity.name,
        badge: 'Continental Polity',
        summary: polity.summary || `${polity.name} — active realm among the Thirteen Polities.`
      };
    }
  }

  return null;
}

export function renderTooltipHTML(data) {
  if (!data) return '';
  return `
    <div class="ck-tt-head">
      <strong>${esc(data.title)}</strong>
      ${data.badge ? `<span class="ck-tt-badge">${esc(data.badge)}</span>` : ''}
    </div>
    ${data.summary ? `<p class="ck-tt-summary">${esc(data.summary)}</p>` : ''}
    ${Array.isArray(data.rows) && data.rows.length ? `
      <div class="ck-tt-rows">
        ${data.rows.map(r => `
          <div class="ck-tt-row">
            <span>${esc(r.label)}</span>
            <strong class="${r.cls || ''}">${esc(r.value)}</strong>
          </div>
        `).join('')}
      </div>
    ` : ''}
    ${Array.isArray(data.links) && data.links.length ? `
      <div class="ck-tt-links">
        <span>Canon:</span>
        ${data.links.map(l => `<button type="button" class="ck-tt-link" data-canon-term="${esc(l.canonTerm)}">${esc(l.label)}</button>`).join('')}
      </div>
    ` : ''}
    ${data.action ? `
      <div class="ck-tt-footer">
        <button type="button" class="ck-tt-action" data-tt-action="${esc(data.action.action)}" data-tt-target="${esc(data.action.target || '')}" data-tt-query="${esc(data.action.query || '')}">
          ${esc(data.action.label)} →
        </button>
        <small class="ck-tt-hint">Hold 0.35s to lock</small>
      </div>
    ` : ''}
  `;
}

export function initTooltipEngine(getApp) {
  if (typeof document === 'undefined') {
    return { show() {}, hide() {}, destroy() {} };
  }

  let box = document.getElementById('ckTooltipContainer');
  if (!box) {
    box = document.createElement('div');
    box.id = 'ckTooltipContainer';
    box.className = 'ck-tooltip';
    box.setAttribute('role', 'tooltip');
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
  }

  let currentTrigger = null;
  let hoverTimer = null;
  let lockTimer = null;
  let locked = false;

  const clearTimers = () => {
    if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
  };

  const hide = (force = false) => {
    if (locked && !force) return;
    clearTimers();
    locked = false;
    currentTrigger = null;
    box.classList.remove('visible', 'locked');
    box.setAttribute('aria-hidden', 'true');
  };

  const positionNear = (rect) => {
    const pad = 10;
    const bw = Math.min(340, window.innerWidth - 20);
    let left = Math.max(pad, Math.min(rect.left, window.innerWidth - bw - pad));
    let top = rect.bottom + 8;
    const estH = box.offsetHeight || 190;
    if (top + estH > window.innerHeight - 16) {
      top = Math.max(pad, rect.top - estH - 8);
    }
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  };

  const showForElement = (triggerEl) => {
    const app = getApp?.();
    const sim = app?.sim;
    if (!sim || !triggerEl) return;
    const data = buildTooltipDataForTarget(sim, {
      metric: triggerEl.dataset.tooltipMetric || '',
      canonTerm: triggerEl.dataset.canonTerm || ''
    });
    if (!data) return;

    currentTrigger = triggerEl;
    box.innerHTML = renderTooltipHTML(data);
    box.classList.add('visible');
    box.setAttribute('aria-hidden', 'false');
    positionNear(triggerEl.getBoundingClientRect());

    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      if (currentTrigger === triggerEl) {
        locked = true;
        box.classList.add('locked');
      }
    }, 350);
  };

  const onPointerOver = (e) => {
    const inBox = e.target.closest?.('#ckTooltipContainer');
    if (inBox) return;
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (!trigger) return;
    if (trigger === currentTrigger) return;
    clearTimers();
    locked = false;
    box.classList.remove('locked');
    hoverTimer = setTimeout(() => showForElement(trigger), 110);
  };

  const onPointerOut = (e) => {
    const related = e.relatedTarget;
    if (related && (related.closest?.('#ckTooltipContainer') || related.closest?.('[data-tooltip-metric], [data-canon-term]') === currentTrigger)) {
      return;
    }
    if (!locked) {
      clearTimers();
      setTimeout(() => {
        if (!box.matches(':hover') && !locked) hide(true);
      }, 90);
    }
  };

  const onBoxClick = (e) => {
    const canonLink = e.target.closest?.('[data-canon-term]');
    if (canonLink && box.contains(canonLink)) {
      e.preventDefault();
      e.stopPropagation();
      const app = getApp?.();
      const data = buildTooltipDataForTarget(app?.sim, { canonTerm: canonLink.dataset.canonTerm });
      if (data) {
        locked = true;
        box.innerHTML = renderTooltipHTML(data);
        box.classList.add('visible', 'locked');
      }
      return;
    }
    const actionBtn = e.target.closest?.('[data-tt-action]');
    if (!actionBtn) return;
    e.preventDefault();
    const app = getApp?.();
    const act = actionBtn.dataset.ttAction;
    const target = actionBtn.dataset.ttTarget;
    const query = actionBtn.dataset.ttQuery;
    hide(true);
    if (!app) return;
    if (act === 'open-drawer' && target) {
      app.openDrawer(target);
    } else if (act === 'open-canon-search') {
      if (app.uiFilters) app.uiFilters.cardQuery = query || '';
      app.openDrawer('encyclopedia');
    }
  };

  const onDocClick = (e) => {
    const inBox = e.target.closest?.('#ckTooltipContainer');
    if (inBox) return;
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (trigger) {
      if (trigger === currentTrigger && box.classList.contains('visible')) {
        locked = true;
        box.classList.add('locked');
      } else {
        clearTimers();
        showForElement(trigger);
        locked = true;
        box.classList.add('locked');
      }
      return;
    }
    hide(true);
  };

  const onFocusIn = (e) => {
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (!trigger) return;
    clearTimers();
    showForElement(trigger);
  };

  const onFocusOut = (e) => {
    const related = e.relatedTarget;
    if (related && (related.closest?.('#ckTooltipContainer') || related.closest?.('[data-tooltip-metric], [data-canon-term]') === currentTrigger)) {
      return;
    }
    if (!locked) {
      hide(true);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && box.classList.contains('visible')) {
      hide(true);
    }
  };

  document.addEventListener('mouseover', onPointerOver);
  document.addEventListener('mouseout', onPointerOut);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', onFocusOut);
  document.addEventListener('keydown', onKeyDown);
  box.addEventListener('click', onBoxClick);
  document.addEventListener('pointerdown', onDocClick);

  return {
    show: showForElement,
    hide,
    destroy() {
      clearTimers();
      document.removeEventListener('mouseover', onPointerOver);
      document.removeEventListener('mouseout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      box.removeEventListener('click', onBoxClick);
      document.removeEventListener('pointerdown', onDocClick);
    }
  };
}
