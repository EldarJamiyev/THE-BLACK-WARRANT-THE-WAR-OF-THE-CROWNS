/**
 * Mounts the Seven Rival Living Empires animated coats of arms & custom heraldic
 * badge emblems into game.html's primary landing <header class="title-topbar">
 * and wires the searchable Historical Codex & Political Glossary Drawer detailing
 * the Seven Electors (4 of 7 quorum) and House Garamov's Closed Frontier Writs.
 *
 * Pure ES6, zero runtime dependencies.
 */

import { POLITIES, SEVEN_ELECTORS } from '../canon-data.js';
import { CHRONICLE_SURVEY_SECTORS } from '../chronicle-book.js';
import { escapeHtmlText, highlightMatchingText } from '../lore-glossary-utils.js';
import {
  RIVAL_EMPIRE_CRESTS,
  renderRivalEmpireCoatOfArmsSvg,
  renderRivalEmpireBadgeSvg,
  buildHistoricalCodexEntries,
  filterAndHighlightCodexEntries,
  formatCodexEntryText
} from '../heraldry-codex-utils.js';

export function initTitleHeraldryAndCodex(app = null) {
  if (typeof document === 'undefined') return null;

  const barEl = document.getElementById('titleRivalEmpiresBar');
  const tooltipEl = document.getElementById('titleCrestTooltip');
  const openBtn = document.getElementById('titleOpenHistoricalCodexBtn');
  const closeBtn = document.getElementById('titleCloseHistoricalCodexBtn');
  const backdropEl = document.getElementById('titleCodexBackdrop');
  const drawerEl = document.getElementById('titleHistoricalCodexDrawer');
  const searchInput = document.getElementById('titleCodexSearchInput');
  const clearBtn = document.getElementById('titleCodexClearBtn');
  const tabsEl = document.getElementById('titleCodexCatTabs');
  const listEl = document.getElementById('titleCodexEntryList');
  const readerEl = document.getElementById('titleCodexReaderPane');
  const countEl = document.getElementById('titleCodexResultCount');

  if (!barEl && !drawerEl) return null;

  const codexRecords = buildHistoricalCodexEntries({
    electors: SEVEN_ELECTORS,
    surveySectors: CHRONICLE_SURVEY_SECTORS,
    polities: POLITIES
  });

  // 1. Mount all 7 rival empires animated coats of arms + custom badge medallions
  if (barEl) {
    barEl.innerHTML = RIVAL_EMPIRE_CRESTS.map((spec) => `
      <button type="button"
        class="title-rival-crest-btn"
        data-rival-empire="${escapeHtmlText(spec.id)}"
        style="--faction-color:${escapeHtmlText(spec.palette?.gem || '#d4b36e')};--faction-glow:${escapeHtmlText(spec.palette?.accent || '#f2d58b')}"
        aria-label="${escapeHtmlText(spec.name)} — ${escapeHtmlText(spec.emblemTitle)} coat of arms and ${escapeHtmlText(spec.badgeTitle)} (${escapeHtmlText(spec.capital)})">
        <span class="title-rival-coa-wrap">
          ${renderRivalEmpireCoatOfArmsSvg(spec)}
          <span class="title-rival-badge-pin" title="${escapeHtmlText(spec.badgeTitle)}">${renderRivalEmpireBadgeSvg(spec)}</span>
        </span>
        <span class="title-rival-name">${escapeHtmlText(spec.shortName)}</span>
      </button>
    `).join('');

    const showTip = (btn) => {
      const spec = RIVAL_EMPIRE_CRESTS.find(c => c.id === btn.dataset.rivalEmpire);
      if (!spec || !tooltipEl) return;
      tooltipEl.innerHTML = `
        <div class="title-crest-tip-head">
          <strong>${escapeHtmlText(spec.name)}</strong>
          <span>${escapeHtmlText(spec.badgeTitle)}</span>
        </div>
        <div class="title-crest-tip-meta">
          <span><b>Capital:</b> ${escapeHtmlText(spec.capital)}</span>
          <span><b>Ruler:</b> ${escapeHtmlText(spec.ruler)}</span>
          <span><b>Host:</b> ${escapeHtmlText(spec.strengthLabel)}</span>
        </div>
        <p class="title-crest-tip-blazon"><em>${escapeHtmlText(spec.blazon)}</em> — “${escapeHtmlText(spec.motto)}”</p>
        <p class="title-crest-tip-desc">${escapeHtmlText(spec.summary)}</p>
        <div class="title-crest-tip-hint">Click crest to inspect in Historical Codex ▸</div>
      `;
      tooltipEl.classList.add('visible');
      tooltipEl.setAttribute('aria-hidden', 'false');
      const rect = btn.getBoundingClientRect();
      const tipW = tooltipEl.offsetWidth || 340;
      const tipH = tooltipEl.offsetHeight || 165;
      const left = Math.max(10, Math.min(window.innerWidth - tipW - 10, rect.left + rect.width / 2 - tipW / 2));
      const top = rect.bottom + 8 + tipH <= window.innerHeight - 10 ? rect.bottom + 8 : Math.max(10, rect.top - tipH - 8);
      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    };

    const hideTip = () => {
      if (!tooltipEl) return;
      tooltipEl.classList.remove('visible');
      tooltipEl.setAttribute('aria-hidden', 'true');
    };

    barEl.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('.title-rival-crest-btn');
      if (btn) showTip(btn);
    });
    barEl.addEventListener('pointerout', (e) => {
      const btn = e.target.closest('.title-rival-crest-btn');
      if (btn && (!e.relatedTarget || !btn.contains(e.relatedTarget))) hideTip();
    });
    barEl.addEventListener('focusin', (e) => {
      const btn = e.target.closest('.title-rival-crest-btn');
      if (btn) showTip(btn);
    });
    barEl.addEventListener('focusout', (e) => {
      const btn = e.target.closest('.title-rival-crest-btn');
      if (btn && (!e.relatedTarget || !btn.contains(e.relatedTarget))) hideTip();
    });
    barEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.title-rival-crest-btn');
      if (!btn) return;
      hideTip();
      const spec = RIVAL_EMPIRE_CRESTS.find(c => c.id === btn.dataset.rivalEmpire);
      setOpen(true, { category: 'all', query: spec ? spec.capital : '' });
    });
  }

  // 2. Searchable Historical Codex & Political Glossary Drawer
  let isOpen = false;
  let activeCategory = 'all';
  let activeQuery = '';
  let selectedId = codexRecords[0]?.id || null;

  function renderReader(entry) {
    if (!readerEl) return;
    if (!entry) {
      readerEl.innerHTML = `<div class="title-codex-empty">No matching codex records. Try “Elector”, “565.0 km”, “Frostgate”, “P-116”, or “Black Warrant”.</div>`;
      return;
    }
    const q = activeQuery.trim();
    const titleHtml = highlightMatchingText(entry.title, q).html;
    const subHtml = highlightMatchingText(entry.subtitle || '', q).html;
    const summaryHtml = highlightMatchingText(entry.summary || '', q).html;
    const bodyHtml = highlightMatchingText(entry.body || '', q).html;
    const kvHtml = (entry.metaPairs || []).map(([k, v]) => `
      <div>
        <span>${escapeHtmlText(k)}</span>
        <strong>${highlightMatchingText(v, q).html}</strong>
      </div>
    `).join('');

    readerEl.innerHTML = `
      <div class="title-codex-reader-code">${escapeHtmlText(entry.code)} · ${escapeHtmlText(entry.categoryLabel)}</div>
      <h3>${titleHtml}</h3>
      <div class="title-codex-reader-sub">${subHtml}</div>
      <p class="title-codex-reader-summary">${summaryHtml}</p>
      ${kvHtml ? `<div class="title-codex-kv">${kvHtml}</div>` : ''}
      <p class="title-codex-reader-body">${bodyHtml}</p>
      <div class="title-codex-reader-actions">
        <button type="button" id="titleCodexExportBtn" class="title-chip-btn">⬇ Export Entry (.txt)</button>
        ${entry.locationId ? `<button type="button" id="titleCodexInspectMapBtn" class="title-chip-btn title-chip-codex">Inspect Seat in 2D Campaign ▸</button>` : ''}
      </div>
    `;

    document.getElementById('titleCodexExportBtn')?.addEventListener('click', () => {
      const text = formatCodexEntryText(entry);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entry.id}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    document.getElementById('titleCodexInspectMapBtn')?.addEventListener('click', () => {
      setOpen(false);
      if (app && typeof app.startCampaign === 'function') {
        app.startCampaign();
        if (entry.locationId && typeof app.focusLocation === 'function') {
          setTimeout(() => app.focusLocation(entry.locationId), 200);
        }
      } else {
        window.location.href = `./game.html?autostart=1&focus=${encodeURIComponent(entry.locationId)}`;
      }
    });
  }

  function render() {
    if (!listEl || !countEl) return;
    const filtered = filterAndHighlightCodexEntries(codexRecords, {
      category: activeCategory,
      query: activeQuery
    });
    if (clearBtn) clearBtn.hidden = activeQuery.trim().length === 0;
    const totalHighlights = filtered.reduce((sum, item) => sum + item.matchCount, 0);
    countEl.textContent = activeQuery.trim()
      ? `${filtered.length} of ${codexRecords.length} codex records matched (${totalHighlights} highlights)`
      : `${filtered.length} of ${codexRecords.length} canonical records · Seven Electors & Closed Frontier Writs`;

    if (!filtered.some(item => item.id === selectedId)) {
      selectedId = filtered[0]?.id || null;
    }

    if (!filtered.length) {
      listEl.innerHTML = `<div class="title-codex-empty">No matching codex records.</div>`;
      renderReader(null);
      return;
    }

    listEl.innerHTML = filtered.map((item) => `
      <button type="button"
        class="title-codex-item"
        role="option"
        data-codex-id="${escapeHtmlText(item.id)}"
        aria-selected="${item.id === selectedId ? 'true' : 'false'}">
        <span class="title-codex-item-code">${escapeHtmlText(item.code)}</span>
        <span class="title-codex-item-title">${item.highlightedTitleHtml}</span>
        <span class="title-codex-item-snippet">${item.highlightedExcerptHtml}</span>
      </button>
    `).join('');

    const current = filtered.find(item => item.id === selectedId) || filtered[0];
    renderReader(current);
  }

  function setCategory(cat) {
    activeCategory = String(cat || 'all');
    tabsEl?.querySelectorAll('.title-codex-tab').forEach((tab) => {
      tab.setAttribute('aria-selected', tab.dataset.codexCat === activeCategory ? 'true' : 'false');
    });
    render();
  }

  function setOpen(nextOpen, opts = {}) {
    isOpen = Boolean(nextOpen);
    if (opts.category) setCategory(opts.category);
    if (typeof opts.query === 'string' && searchInput) {
      activeQuery = opts.query;
      searchInput.value = opts.query;
    }
    drawerEl?.classList.toggle('open', isOpen);
    backdropEl?.classList.toggle('open', isOpen);
    drawerEl?.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    backdropEl?.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    openBtn?.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      render();
      searchInput?.focus();
    }
  }

  openBtn?.addEventListener('click', () => setOpen(!isOpen));
  closeBtn?.addEventListener('click', () => setOpen(false));
  backdropEl?.addEventListener('click', () => setOpen(false));
  searchInput?.addEventListener('input', () => {
    activeQuery = searchInput.value;
    render();
  });
  clearBtn?.addEventListener('click', () => {
    activeQuery = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    render();
  });
  tabsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.title-codex-tab');
    if (!btn) return;
    setCategory(btn.dataset.codexCat || 'all');
  });
  listEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.title-codex-item');
    if (!btn) return;
    selectedId = btn.dataset.codexId;
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      setOpen(false);
      openBtn?.focus();
    }
  });

  const api = {
    open: (opts) => setOpen(true, opts || {}),
    close: () => setOpen(false),
    search: (q) => {
      activeQuery = String(q || '');
      if (searchInput) searchInput.value = activeQuery;
      render();
    },
    setCategory,
    getState: () => ({
      open: isOpen,
      category: activeCategory,
      query: activeQuery,
      selectedId,
      totalRecords: codexRecords.length,
      rivalCrestCount: RIVAL_EMPIRE_CRESTS.length
    })
  };

  window.__BW_HISTORICAL_CODEX__ = api;
  render();
  return api;
}
