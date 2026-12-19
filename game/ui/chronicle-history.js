/**
 * Expanded Entity Chronicle & Archival History View
 * Connects character dossiers, location dossiers, and Book I chapters without truncating records.
 */

import { CHRONICLE_BOOK_CHAPTERS } from '../chronicle-book.js';
import { esc } from '../ui-chrome.js';

function normalizeTerms(entityName = '', aliases = []) {
  const raw = [entityName, ...(Array.isArray(aliases) ? aliases : [])]
    .map(v => String(v || '').trim())
    .filter(v => v.length >= 3);
  return [...new Set(raw)];
}

export function getRelatedChronicleChapters(entityName = '', aliases = [], limit = Number.MAX_SAFE_INTEGER) {
  const terms = normalizeTerms(entityName, aliases).map(t => t.toLowerCase());
  if (!terms.length) return [];

  const scored = [];
  for (const ch of CHRONICLE_BOOK_CHAPTERS) {
    const entitiesText = Array.isArray(ch.entities) ? ch.entities.join(' ').toLowerCase() : '';
    const titleText = `${ch.title || ''} ${ch.epigraph || ''}`.toLowerCase();
    const bodyText = Array.isArray(ch.paragraphs) ? ch.paragraphs.join(' ').toLowerCase() : '';

    let score = 0;
    for (const term of terms) {
      if (entitiesText.includes(term)) score += 6;
      if (titleText.includes(term)) score += 4;
      if (bodyText.includes(term)) score += 1;
    }
    if (score > 0) scored.push({ ch, score });
  }

  scored.sort((a, b) => (b.score - a.score) || ((a.ch.number || 0) - (b.ch.number || 0)));
  return scored.slice(0, Math.max(1, limit)).map(item => item.ch);
}

function splitArchivalParagraphs(card) {
  const raw = String(card?.entry || card?.text || card?.summary || card?.excerpt || '').trim();
  if (!raw) return [];
  return raw.split(/\n{2,}|\r?\n(?=[A-Z0-9*—-])/).map(p => p.trim()).filter(Boolean);
}

/**
 * Render the complete generated narrative in the open dossier reading flow.
 * Entity data remains plain text until escaped here.
 */
export function renderNarrativeSectionsHTML(narrative, testId = 'expanded-dossier-narrative') {
  if (!narrative || !Array.isArray(narrative.sections) || !narrative.sections.length) return '';
  return `
    <div class="dossier-expanded-narrative" data-testid="${esc(testId)}">
      <div class="dossier-expanded-narrative-head">
        <strong>${esc(narrative.title || 'Expanded Narrative')}</strong>
        <span class="intel-rel-tag">${esc(narrative.statusLabel || 'Narrative Expansion')}</span>
        ${narrative.wordCount ? `<span class="intel-meta-inline tabular">${Number(narrative.wordCount).toLocaleString()} words</span>` : ''}
      </div>
      ${narrative.note ? `<p class="intel-note dossier-narrative-note">${esc(narrative.note)}</p>` : ''}
      ${narrative.sections.map(section => `
        <section class="dossier-narrative-section">
          <div class="intel-subhead">${esc(section.heading || 'Further Reading')}</div>
          ${(Array.isArray(section.paragraphs) ? section.paragraphs : []).filter(Boolean).map(paragraph => `<p class="dossier-prose">${esc(paragraph)}</p>`).join('')}
        </section>
      `).join('')}
    </div>
  `;
}

export function renderEntityChronicleHistoryHTML({
  entityName = '',
  aliases = [],
  cards = [],
  emptyMessage = 'No archived Story Cards are linked directly to this record yet.',
  emptyTestId = '',
  expandRecords = false
} = {}) {
  const chapters = getRelatedChronicleChapters(entityName, aliases);
  const safeCards = Array.isArray(cards) ? cards.filter(Boolean) : [];
  const emptyAttr = emptyTestId ? ` data-testid="${esc(emptyTestId)}"` : '';

  if (!chapters.length && !safeCards.length) {
    return `<div class="entity-chronicle-history"><p class="intel-empty chronicle-archive-empty"${emptyAttr}>${esc(emptyMessage)}</p></div>`;
  }

  return `
    <div class="entity-chronicle-history">
      ${chapters.length ? `
        <div class="chronicle-related-chapters">
          <strong>Book I Narrative Chapters (${chapters.length})</strong>
          <div class="chronicle-related-chapter-list">
            ${chapters.map(ch => `
              <button type="button" class="cmd-btn" data-action="open-chronicle-chapter" data-chapter="${esc(ch.number)}">
                ${esc(ch.numeral)} · ${esc(ch.title)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${safeCards.length ? `
        <div class="chronicle-archive-records">
          <div class="chronicle-archive-heading">
            <span>Verified Story Card Archive</span>
            <span class="tabular">${safeCards.length} ${safeCards.length === 1 ? 'record' : 'records'}</span>
          </div>
          ${safeCards.map(card => {
            const paragraphs = splitArchivalParagraphs(card);
            const excerpt = String(card.excerpt || '').trim() || (paragraphs[0] ? paragraphs[0].slice(0, 220) : '');
            const sourceLabel = card.source === 'core_story_cards'
              ? 'Core Story Cards (10)'
              : (card.source === 'extended_archive' ? 'Extended Archive (1,000)' : (card.source || 'Canonical Archive'));
            return `
              <article class="chronicle-archive-card">
                <div class="chronicle-archive-card-head">
                  <strong>${esc(card.title || card.id || 'Archival Record')}</strong>
                  ${card.type ? `<span class="intel-rel-tag">${esc(card.type)}</span>` : ''}
                </div>
                <div class="chronicle-archive-source">${esc(sourceLabel)}${card.id ? ` · #${esc(card.id)}` : ''}</div>
                ${excerpt ? `<div class="chronicle-archive-excerpt">${esc(excerpt)}</div>` : ''}
                ${paragraphs.length ? `
                  <details class="chronicle-full-record"${expandRecords ? ' open' : ''}>
                    <summary>${expandRecords ? 'Collapse complete archival record' : 'Read complete archival record'}</summary>
                    <div class="chronicle-full-record-body">
                      ${paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
                    </div>
                  </details>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>
      ` : `<p class="intel-empty chronicle-archive-empty"${emptyAttr}>${esc(emptyMessage)}</p>`}
    </div>
  `;
}
