/**
 * Module 1B (v2.0): Full 548-Card Extended Story Card Bridge & Survey Index
 * Ingests and indexes all 548 Story Cards from adventure-USN2mtkSgpdm-story-cards-548.json
 * alongside the 10 Constitutional Core Story Cards (Precedence Tier 1).
 * Works 100% statically in browsers (GitHub Pages) and in headless Node tests.
 */

import { STORY_CARDS } from './canon-data.js';
import { getChronicleContextForEntity } from './chronicle-book.js';
import { POLITICAL_ARCHIVE_CARDS } from './political-registry.js';

export const OVERSIZED_CARD_THRESHOLD = 4000;
export const DEFAULT_CARD_CHUNK_CHARS = 3500;
export const DEFAULT_CARD_EXCERPT_CHARS = 1200;

/**
 * Cleanly splits oversized Story Card text (>4,000 chars, e.g. Eldar's 26k dossier)
 * along paragraph, sentence, or word boundaries without mid-word truncation.
 */
export function chunkCardText(text = '', maxChunkChars = DEFAULT_CARD_CHUNK_CHARS) {
  const clean = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  if (clean.length <= maxChunkChars) return [clean];

  const paragraphs = clean.split(/\n{2,}/);
  const chunks = [];
  let current = '';

  const pushPart = (part) => {
    if (!part) return;
    if (!current) {
      current = part;
    } else if (current.length + 2 + part.length <= maxChunkChars) {
      current = `${current}\n\n${part}`;
    } else {
      chunks.push(current.trim());
      current = part;
    }
  };

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) continue;
    if (para.length <= maxChunkChars) {
      pushPart(para);
      continue;
    }
    // Split oversized single paragraph by sentences, then spaces
    const sentences = para.match(/[^.!?]+(?:[.!?]+|$)/g) || [para];
    let seg = '';
    for (const rawSent of sentences) {
      const sent = rawSent.trim();
      if (!sent) continue;
      if (sent.length > maxChunkChars) {
        if (seg) {
          pushPart(seg);
          seg = '';
        }
        let rest = sent;
        while (rest.length > maxChunkChars) {
          let cut = rest.lastIndexOf(' ', maxChunkChars);
          if (cut < Math.floor(maxChunkChars * 0.5)) cut = maxChunkChars;
          pushPart(rest.slice(0, cut).trim());
          rest = rest.slice(cut).trim();
        }
        if (rest) seg = rest;
      } else if (!seg) {
        seg = sent;
      } else if (seg.length + 1 + sent.length <= maxChunkChars) {
        seg = `${seg} ${sent}`;
      } else {
        pushPart(seg);
        seg = sent;
      }
    }
    if (seg) pushPart(seg);
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/**
 * Selects the most query-relevant chunk of a card and excerpts cleanly up to maxChars.
 */
export function getCardExcerpt(cardOrText, query = '', maxChars = DEFAULT_CARD_EXCERPT_CHARS) {
  const rawText = typeof cardOrText === 'string'
    ? cardOrText
    : String(cardOrText?.entry || cardOrText?.value || cardOrText?.summary || '');
  const clean = rawText.trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;

  const chunks = Array.isArray(cardOrText?.chunks) && cardOrText.chunks.length > 0
    ? cardOrText.chunks
    : chunkCardText(clean, Math.max(maxChars, 1400));

  let chosen = chunks[0] || clean;
  const tokens = String(query || '').toLowerCase().split(/\s+/).filter(t => t.length >= 3);
  if (tokens.length > 0 && chunks.length > 1) {
    let bestScore = -1;
    for (const chunk of chunks) {
      const lower = chunk.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (lower.includes(tok)) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        chosen = chunk;
      }
    }
  }

  if (chosen.length <= maxChars) return chosen;
  const slice = chosen.slice(0, maxChars);
  const sentenceBreak = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('\n'));
  const cut = sentenceBreak >= Math.floor(maxChars * 0.55)
    ? sentenceBreak + 1
    : Math.max(slice.lastIndexOf(' '), Math.floor(maxChars * 0.75));
  return `${chosen.slice(0, cut).trim()}…`;
}

export const STORY_CARD_CATEGORY_LABELS = Object.freeze({
  all: 'All 548',
  pillar: '121 Pillars (P-001–P-121)',
  gateway: 'Gateways & Crossings (G-01–G-14)',
  survey: 'Survey Ledgers & Sheets',
  character: 'Rulers, Champions & Court',
  settlement: 'Towns, Forts & Landmarks',
  polity: 'Empires, Compact & Law'
});

function extractSurveyCode(title = '', keys = '', value = '') {
  const combined = `${title} ${keys}`;
  const pillarMatch = combined.match(/\b(P-\d{3})\b/i);
  if (pillarMatch) return pillarMatch[1].toUpperCase();
  const gateMatch = combined.match(/\b(G-\d{2})\b/i) || value.match(/\b(G-\d{2})\b/i);
  if (gateMatch) return gateMatch[1].toUpperCase();
  const scMatch = combined.match(/\b(SC-\d{3})\b/i);
  if (scMatch) return scMatch[1].toUpperCase();
  return null;
}

function classifyCardCategory(raw, surveyCode) {
  const t = `${raw.title || ''} ${raw.type || ''} ${raw.keys || ''}`.toLowerCase();
  if (surveyCode && surveyCode.startsWith('P-')) return 'pillar';
  if (surveyCode && surveyCode.startsWith('G-')) return 'gateway';
  if (t.includes('pillar p-') || t.includes('boundary pillar')) return 'pillar';
  if (t.includes('gateway') || t.includes('crossing') || t.includes('g-0') || t.includes('g-1')) return 'gateway';
  if (t.includes('ledger') || t.includes('sheet') || t.includes('survey') || t.includes('cairn') || t.includes('register')) return 'survey';
  if (
    t.includes('character') ||
    t.includes('ruler') ||
    t.includes('challenger') ||
    t.includes('champion') ||
    t.includes('elector') ||
    t.includes('king ') ||
    t.includes('queen ') ||
    t.includes('emperor ') ||
    t.includes('khagan ') ||
    t.includes('lady ') ||
    t.includes('lord ') ||
    t.includes('captain ') ||
    t.includes('marshal ') ||
    t.includes('master ')
  ) {
    return 'character';
  }
  if (
    t.includes('town') ||
    t.includes('village') ||
    t.includes('hamlet') ||
    t.includes('fort') ||
    t.includes('keep') ||
    t.includes('watch') ||
    t.includes('mine') ||
    t.includes('quarry') ||
    t.includes('road') ||
    t.includes('citadel')
  ) {
    return 'settlement';
  }
  return 'polity';
}

export class StoryCardBridge {
  constructor() {
    this.coreCards = STORY_CARDS;
    this.extendedCards = [];
    this.politicalRegisterCards = POLITICAL_ARCHIVE_CARDS.map((raw, idx) => Object.freeze({
      id: raw.id || `POL-${idx + 1}`,
      index: 1000 + idx,
      title: raw.title,
      keys: raw.keys || raw.title,
      value: raw.entry,
      entry: raw.entry,
      type: raw.type || 'Political Register',
      description: raw.summary || raw.entry,
      excerpt: raw.summary || raw.entry,
      category: 'polity',
      source: 'political_register',
      surveyCode: null,
      searchText: `${raw.title} ${raw.keys || ''} ${raw.type || ''} ${raw.entry}`.toLowerCase()
    }));
    this.bySurveyCode = new Map();
    this.loaded = false;
  }

  get cards() {
    return this.extendedCards;
  }

  get coreCount() {
    return this.coreCards.length;
  }

  get extendedCount() {
    return this.extendedCards.length;
  }

  get totalCount() {
    return this.coreCards.length + this.extendedCards.length;
  }

  getGroundedCanonSnippet(characterName = '', topicOrPrompt = '') {
    const query = `${characterName || ''} ${topicOrPrompt || ''}`.trim();
    const matches = this.getCardsForEntity(query, 2);
    const cardSnippets = matches.length > 0
      ? matches.map(c => `${c.title}: ${getCardExcerpt(c, query, 220)}`)
      : this.coreCards.slice(0, 2).map(c => `${c.title}: ${getCardExcerpt(c.summary || '', query, 200)}`);
    const bookSnippets = getChronicleContextForEntity(characterName, topicOrPrompt, 2);
    return [...cardSnippets, ...bookSnippets];
  }

  /**
   * Ingest an array of raw story cards from adventure-USN2mtkSgpdm-story-cards-548.json.
   */
  ingestArray(rawArray = []) {
    if (!Array.isArray(rawArray)) return 0;
    this.extendedCards = [];
    this.bySurveyCode.clear();

    for (let i = 0; i < rawArray.length; i++) {
      const raw = rawArray[i] || {};
      const title = String(raw.title || raw.keys || `Extended Card #${i + 1}`).trim();
      const entry = String(raw.value || raw.entry || raw.description || '').trim();
      const keys = String(raw.keys || title).trim();
      const type = String(raw.type || 'Lore Archive').trim();
      const description = String(raw.description || getCardExcerpt(entry, '', 180)).trim();
      const surveyCode = extractSurveyCode(title, keys, entry);
      const category = classifyCardCategory(raw, surveyCode);
      const isOversized = entry.length > OVERSIZED_CARD_THRESHOLD;
      const chunks = Object.freeze(isOversized ? chunkCardText(entry, DEFAULT_CARD_CHUNK_CHARS) : [entry]);
      const excerpt = getCardExcerpt({ entry, chunks }, '', 420);

      const card = Object.freeze({
        id: `SC-${String(i + 1).padStart(3, '0')}`,
        index: i + 1,
        title,
        keys,
        value: entry,
        entry,
        type,
        description,
        excerpt,
        isOversized,
        chunks,
        category,
        surveyCode,
        searchText: `${title} ${keys} ${type} ${entry}`.toLowerCase()
      });

      this.extendedCards.push(card);

      if (surveyCode && !this.bySurveyCode.has(surveyCode)) {
        this.bySurveyCode.set(surveyCode, card);
      }
      // Also index any G-01..G-14 or P-001..P-121 mentioned in title or keys
      const allCodes = `${title} ${keys}`.match(/\b([PG]-\d{2,3})\b/gi) || [];
      for (const code of allCodes) {
        const up = code.toUpperCase();
        if (!this.bySurveyCode.has(up)) {
          this.bySurveyCode.set(up, card);
        }
      }
    }

    this.loaded = this.extendedCards.length > 0;
    return this.extendedCards.length;
  }

  /**
   * Load the 548-card JSON from a static relative URL in the browser (or Node fallback).
   */
  async loadFromStaticJSON(url = './adventure-USN2mtkSgpdm-story-cards-548.json') {
    return this.loadFromUrl(url);
  }

  async loadFromUrl(url = './adventure-USN2mtkSgpdm-story-cards-548.json') {
    if (this.loaded && this.extendedCards.length === 548) {
      return this.extendedCards.length;
    }
    try {
      if (typeof fetch === 'function') {
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          return this.ingestArray(data);
        }
      }
    } catch {
      // Fall through to Node fs fallback when running in local test environment
    }
    try {
      const fs = await import('node:fs');
      const cleanPath = url.replace(/^\.\//, '');
      if (fs.existsSync(cleanPath)) {
        const raw = JSON.parse(fs.readFileSync(cleanPath, 'utf8'));
        return this.ingestArray(raw);
      }
    } catch {
      // Static browser environment without Node fs
    }
    return this.extendedCards.length;
  }

  /**
   * Look up a Principal Boundary Pillar (P-001..P-121) or Frontier Gateway (G-01..G-14).
   */
  getSurveyMarkerCard(code) {
    if (!code) return null;
    const norm = String(code).trim().toUpperCase();
    if (this.bySurveyCode.has(norm)) {
      return this.bySurveyCode.get(norm);
    }
    const lower = norm.toLowerCase();
    return this.extendedCards.find(c => c.searchText.includes(lower)) || null;
  }

  /**
   * Retrieve relevant Story Cards for a character, settlement, or polity name.
   */
  getCardsForEntity(entityNameOrQuery, limit = 8) {
    if (!entityNameOrQuery) return [];
    const q = String(entityNameOrQuery).trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(t => t.length >= 3);

    const scored = [];
    const pool = [...this.extendedCards, ...this.politicalRegisterCards];
    for (const card of pool) {
      let score = 0;
      const titleLower = card.title.toLowerCase();
      const keysLower = card.keys.toLowerCase();
      if (titleLower.includes(q)) score += 10;
      if (keysLower.includes(q)) score += 8;
      if (card.searchText.includes(q)) score += 4;
      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 3;
        else if (keysLower.includes(tok)) score += 2;
        else if (card.searchText.includes(tok)) score += 1;
      }
      if (score > 0) {
        scored.push({ card, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.card.index - b.card.index);
    return scored.slice(0, limit).map(s => s.card);
  }

  /**
   * Search across the 548 extended Story Cards (and optionally the 10 Core Cards).
   */
  searchCards({ query = '', category = 'all', includeCore = false, limit = 55 } = {}) {
    const q = String(query || '').trim().toLowerCase();
    const cat = String(category || 'all').toLowerCase();

    let pool = this.extendedCards;
    if (cat !== 'all') {
      pool = pool.filter(c => c.category === cat);
    }

    let results;
    if (!q) {
      results = pool.slice(0, limit);
    } else {
      const scored = [];
      for (const c of pool) {
        let score = 0;
        if (c.surveyCode && c.surveyCode.toLowerCase() === q) score += 20;
        if (c.title.toLowerCase().includes(q)) score += 10;
        if (c.keys.toLowerCase().includes(q)) score += 6;
        if (c.searchText.includes(q)) score += 2;
        if (score > 0) scored.push({ card: c, score });
      }
      scored.sort((a, b) => b.score - a.score || a.card.index - b.card.index);
      results = scored.slice(0, limit).map(s => s.card);
    }

    if (includeCore) {
      const coreNormalized = this.coreCards
        .filter(c => !q || `${c.title} ${c.summary} ${c.evidenceTag}`.toLowerCase().includes(q))
        .map(c => ({
          id: `CORE-${c.id}`,
          index: c.id,
          title: c.title,
          keys: c.title,
          value: c.summary,
          entry: c.summary,
          type: c.type,
          description: c.summary,
          category: 'core',
          surveyCode: `CORE-${c.id}`
        }));
      return [...coreNormalized, ...results].slice(0, limit);
    }

    return results;
  }

  getCategoryCounts() {
    const counts = {
      all: this.extendedCards.length,
      pillar: 0,
      gateway: 0,
      survey: 0,
      character: 0,
      settlement: 0,
      polity: 0
    };
    for (const c of this.extendedCards) {
      if (counts[c.category] !== undefined) {
        counts[c.category]++;
      }
    }
    return counts;
  }
}

export const storyCardBridge = new StoryCardBridge();
