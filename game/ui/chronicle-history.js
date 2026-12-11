/**
 * Shared canonical history renderer for character and location dossiers.
 *
 * Renders full verified Story Card entries and direct Book I chapter links.
 * All lore is sourced from StoryCardBridge and chronicle-book.js; no lore is
 * generated, inferred, or fabricated by this presentation layer.
 */
import { CHRONICLE_BOOK_CHAPTERS } from '../chronicle-book.js';
import { esc } from '../ui-chrome.js';

function normalizeAnchor(value = '') {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function renderRecordParagraphs(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean)
    .map(paragraph => '<p>' + esc(paragraph).replace(/\n/g, '<br>') + '</p>')
    .join('');
}

/**
 * Find actual Book I chapters connected to this dossier subject. Explicit
 * entity/location anchors rank first; exact full-phrase prose mentions follow.
 */
export function getRelatedChronicleChapters(entityName = '', aliases = [], limit = 8) {
  const terms = [...new Set([entityName, ...(Array.isArray(aliases) ? aliases : [])]
    .map(normalizeAnchor)
    .filter(term => term.length >= 4))];
  if (!terms.length) return [];

  return CHRONICLE_BOOK_CHAPTERS.map(chapter => {
    const anchors = new Set([
      chapter.title,
      ...(chapter.entities || []),
      ...(chapter.locations || [])
    ].map(normalizeAnchor));
    const prose = ' ' + normalizeAnchor([
      chapter.title,
      chapter.epigraph,
      ...(chapter.paragraphs || [])
    ].join(' ')) + ' ';
    let score = 0;
    for (const term of terms) {
      if (anchors.has(term)) score += 20;
      else if (prose.includes(' ' + term + ' ')) score += 2;
    }
    return { chapter, score };
  })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.chapter.number - b.chapter.number)
    .slice(0, Math.max(0, Number(limit) || 8))
    .map(item => item.chapter);
}

/**
 * Render verified archive cards with full source text in expandable records,
 * plus direct links to relevant Book I chapters.
 */
export function renderEntityChronicleHistoryHTML({
  entityName = '',
  aliases = [],
  cards = [],
  emptyMessage = 'No verified archival Story Cards are linked directly to this record.'
} = {}) {
  const records = Array.isArray(cards) ? cards : [];
  const chapters = getRelatedChronicleChapters(entityName, aliases);

  const chapterHTML = chapters.length
    ? '<div class="chronicle-related-chapters" data-testid="chronicle-related-chapters">' +
      '<strong>Book I — Related Historical Chapters</strong>' +
      '<div class="chronicle-related-chapter-list">' +
      chapters.map(chapter =>
        '<button type="button" class="cmd-btn" data-action="open-chronicle-chapter" data-chapter="' +
        chapter.number + '">' + esc(chapter.numeral) + ' · ' + esc(chapter.title) + '</button>'
      ).join('') +
      '</div></div>'
    : '';

  const recordsHTML = records.length
    ? '<div class="chronicle-archive-records" data-testid="chronicle-archive-records">' +
      '<div class="chronicle-archive-heading">Verified Archive Records <span class="tabular">' +
      records.length + '</span></div>' +
      records.map(card => {
        const fullText = String(card.entry || card.value || card.summary || '').trim();
        const preview = String(card.excerpt || card.summary || fullText).trim();
        const hasExpandedRecord = Boolean(fullText && fullText !== preview && fullText.length > preview.length);
        const sourceLabel = card.source === 'core_canon'
          ? 'Core Canon'
          : card.source === 'political_register'
            ? 'Political Register'
            : card.source === 'extended_archive'
              ? 'Extended Story Card Archive'
              : (card.source || card.type || 'Verified Canon');
        const fullRecordHTML = hasExpandedRecord
          ? '<details class="chronicle-full-record"><summary>Read complete archival record <span class="tabular">(' +
            fullText.length.toLocaleString() + ' characters)</span></summary><div class="chronicle-full-record-body">' +
            renderRecordParagraphs(fullText) + '</div></details>'
          : (!preview && fullText
            ? '<div class="chronicle-full-record-body">' + renderRecordParagraphs(fullText) + '</div>'
            : '');
        return '<article class="chronicle-archive-card">' +
          '<div class="chronicle-archive-card-head"><strong>' + esc(card.title || 'Untitled Canon Record') +
          '</strong><span class="intel-meta-inline">' + esc(card.surveyCode || card.type || sourceLabel) + '</span></div>' +
          '<div class="chronicle-archive-source">' + esc(sourceLabel) + '</div>' +
          (preview ? '<div class="chronicle-archive-excerpt">' + esc(preview) + '</div>' : '') +
          fullRecordHTML + '</article>';
      }).join('') +
      '</div>'
    : '<div class="intel-empty chronicle-archive-empty" data-testid="chronicle-archive-empty">' +
      esc(emptyMessage) + '</div>';

  return '<div class="entity-chronicle-history" data-entity-name="' + esc(entityName) + '">' +
    chapterHTML + recordsHTML + '</div>';
}
