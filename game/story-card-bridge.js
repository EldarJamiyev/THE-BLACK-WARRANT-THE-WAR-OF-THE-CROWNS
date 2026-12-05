/**
 * Full 548-Card Story Card Ingestion & Constitutional Precedence Bridge
 * Loads all 548 Story Cards from ./adventure-USN2mtkSgpdm-story-cards-548.json
 * (100% static GitHub Pages compatible) while preserving the 10 Core Story Cards
 * as Constitutional Precedence for canonical anchor enforcement.
 */

import { STORY_CARDS } from './canon-data.js';

export const STORY_CARD_CATEGORY_LABELS = Object.freeze([
  { id: 'all',          label: 'All Records (548)' },
  { id: 'core_10',      label: '10 Core Constitutional' },
  { id: 'characters',   label: 'Characters & Cast' },
  { id: 'survey',       label: 'Great Survey (P-001–121 & G-01–14)' },
  { id: 'settlements',  label: 'Towns, Villages, Hamlets & Estates' },
  { id: 'forts_watch',  label: 'Forts, Peaks, Watch Stations & Crossings' },
  { id: 'economy_roads',label: 'Mines, Quarries, Roads & Institutions' },
  { id: 'politics_law', label: 'Empires, Laws, Treaties & Events' }
]);

function normalizeText(v) {
  return String(v == null ? '' : v)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function classifyStoryCardCategory(card) {
  const type = String(card?.type || '').toLowerCase();
  const title = String(card?.title || '').toLowerCase();
  if (
    type.includes('character') || type.includes('ruler') || type.includes('champion') ||
    type.includes('wife') || type.includes('companion') || type.includes('antagonist') ||
    type.includes('noblewoman') || type.includes('supporting_cast')
  ) {
    return 'characters';
  }
  if (
    type.includes('survey') || type.includes('cairn') || type.includes('boundary sector') ||
    type.includes('register') || /^p-\d{3}/.test(title) || /^g-\d{2}/.test(title)
  ) {
    return 'survey';
  }
  if (
    type.includes('settlement') || type.includes('village') || type.includes('hamlet') ||
    type.includes('estate') || type.includes('administrative district') || type === 'location' ||
    type === 'main location' || type === 'terrain gazetteer'
  ) {
    return 'settlements';
  }
  if (
    type.includes('fortress') || type.includes('watch station') || type.includes('mountain peak') ||
    type.includes('crossing') || type.includes('stronghold')
  ) {
    return 'forts_watch';
  }
  if (
    type.includes('mine') || type.includes('quarry') || type.includes('road') ||
    type.includes('institution') || type.includes('weapon') || type.includes('equipment')
  ) {
    return 'economy_roads';
  }
  return 'politics_law';
}

export class StoryCardBridge {
  constructor() {
    this.coreCards = STORY_CARDS.map(c => ({
      ...c,
      isCoreConstitutional: true,
      category: 'core_10',
      searchBlob: normalizeText(`${c.title} ${c.type} ${c.evidenceTag} ${c.summary} ${c.text}`)
    }));
    this.cards = [];
    this.byCategory = new Map();
    this.bySurveyCode = new Map();
    this.loaded = false;
    this.loadError = null;
  }

  /**
   * Populate the bridge from a parsed array of the 548 Story Cards JSON.
   */
  ingestArray(rawCards) {
    const arr = Array.isArray(rawCards) ? rawCards : [];
    this.cards = [];
    this.byCategory.clear();
    this.bySurveyCode.clear();

    for (let i = 0; i < arr.length; i++) {
      const raw = arr[i] || {};
      const title = String(raw.title || `Record #${i + 1}`).trim();
      const type = String(raw.type || 'world_lore').trim();
      const value = String(raw.value || '').trim();
      const keys = String(raw.keys || '').trim();
      const description = String(raw.description || '').trim();
      const category = classifyStoryCardCategory({ title, type });

      const rec = {
        index: i + 1,
        id: `sc548_${i + 1}`,
        title,
        type,
        category,
        keys,
        value,
        description,
        isSpoiler: Boolean(raw.isSpoiler),
        isPinned: Boolean(raw.isPinned),
        searchBlob: normalizeText(`${title} ${type} ${keys} ${value} ${description}`)
      };

      this.cards.push(rec);
      if (!this.byCategory.has(category)) this.byCategory.set(category, []);
      this.byCategory.get(category).push(rec);

      // Index survey pillars (P-001..P-121) and district sheets (G-01..G-14)
      const codeMatch = title.match(/\b(P-\d{3}|G-\d{2})\b/i);
      if (codeMatch) {
        this.bySurveyCode.set(codeMatch[1].toUpperCase(), rec);
      }
    }

    this.loaded = this.cards.length > 0;
    return this.cards.length;
  }

  /**
   * Browser-safe static fetch for GitHub Pages and local dev server.
   */
  async loadFromStaticJSON(url = './adventure-USN2mtkSgpdm-story-cards-548.json') {
    if (this.loaded) return this.cards.length;
    try {
      const resp = await fetch(url, { cache: 'default' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const arr = Array.isArray(data) ? data : (data.storyCards || data.cards || []);
      return this.ingestArray(arr);
    } catch (err) {
      this.loadError = err?.message || 'Unable to fetch 548 Story Cards JSON';
      return 0;
    }
  }

  getCounts() {
    const counts = {
      total: this.cards.length,
      core_10: this.coreCards.length,
      surveyPillars: 0,
      surveySheets: 0
    };
    for (const [cat, list] of this.byCategory.entries()) {
      counts[cat] = list.length;
    }
    for (const key of this.bySurveyCode.keys()) {
      if (key.startsWith('P-')) counts.surveyPillars++;
      else if (key.startsWith('G-')) counts.surveySheets++;
    }
    return counts;
  }

  getSurveyRecord(code) {
    return this.bySurveyCode.get(String(code || '').toUpperCase().trim()) || null;
  }

  /**
   * Search across all 548 Story Cards + 10 Core Constitutional Cards.
   */
  search(query = '', category = 'all', limit = 40) {
    if (category === 'core_10') {
      const terms = normalizeText(query).split(' ').filter(Boolean);
      const list = terms.length
        ? this.coreCards.filter(c => terms.every(t => c.searchBlob.includes(t)))
        : this.coreCards;
      return list.slice(0, limit);
    }

    const pool = category === 'all'
      ? this.cards
      : (this.byCategory.get(category) || []);

    const terms = normalizeText(query).split(' ').filter(Boolean);
    if (!terms.length) return pool.slice(0, limit);

    const scored = [];
    for (let i = 0; i < pool.length; i++) {
      const rec = pool[i];
      let matchedAll = true;
      let score = 0;
      const normTitle = normalizeText(rec.title);
      for (let t = 0; t < terms.length; t++) {
        const term = terms[t];
        if (!rec.searchBlob.includes(term)) {
          matchedAll = false;
          break;
        }
        if (normTitle.includes(term)) score += 10;
        if (normalizeText(rec.keys).includes(term)) score += 4;
        score += 1;
      }
      if (matchedAll) scored.push({ rec, score });
    }
    scored.sort((a, b) => b.score - a.score || a.rec.index - b.rec.index);
    return scored.slice(0, limit).map(x => x.rec);
  }

  /**
   * Retrieve all relevant Story Cards for a character, settlement, or faction name.
   */
  getCardsForEntity(entityName, limit = 6) {
    const clean = String(entityName || '').split('—')[0].split('(')[0].trim();
    if (!clean) return [];
    return this.search(clean, 'all', limit);
  }

  /**
   * Build concise grounded canon context snippets for the Cognitive Dialogue Bridge.
   */
  getGroundedCanonSnippet(characterName, topicText = '') {
    const charCards = this.getCardsForEntity(characterName, 2);
    const topicCards = topicText ? this.search(topicText, 'all', 2) : [];
    const seen = new Set();
    const merged = [];
    for (const c of [...charCards, ...topicCards]) {
      if (!c || seen.has(c.id)) continue;
      seen.add(c.id);
      merged.push(`${c.title}: ${c.value.slice(0, 220)}`);
    }
    return merged;
  }
}

export const storyCardBridge = new StoryCardBridge();
