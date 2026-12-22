/**
 * Module 1B (v2.1): Full 1,015-Card Extended Story Card Bridge & Survey Index
 * Ingests and indexes all 1,015 Story Cards from adventure-USN2mtkSgpdm-story-cards-548.json
 * alongside the 10 Constitutional Core Story Cards (Precedence Tier 1, 1,025 total).
 * Works 100% statically in browsers (GitHub Pages) and in headless Node tests.
 */

import { STORY_CARDS, CANON_EXTENDED_STORY_CARD_COUNT } from './canon-data.js';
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
  all: 'All 1,015',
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

function classifyCardClearance(raw, category, surveyCode, title = '', keys = '', type = '') {
  if (raw?.isSpoiler === true) return 'restricted_secret';
  const secText = `${title} ${keys} ${type}`.toLowerCase();
  if (/\b(veiled court|cassian|seven seals|assassination|poison|conspiracy|secret|blackmail|smuggler|cipher)\b/.test(secText)) {
    return 'restricted_secret';
  }
  if (category === 'pillar' || /\b(garamov survey|watch station|infirmary|garrison|frontier pillar|cairn|blackthorne keep)\b/.test(secText)) {
    return 'domain_internal';
  }
  return 'public_canon';
}

function tokenizeCardTerms(text = '') {
  const parts = String(text || '').toLowerCase().match(/[a-z0-9]{3,}|[pg]-\d{2,3}/g) || [];
  return [...new Set(parts)];
}

export class StoryCardBridge {
  constructor() {
    this.coreCards = STORY_CARDS;
    this.normalizedCoreCards = STORY_CARDS.map(c => Object.freeze({
      id: `CORE-${c.id}`,
      index: c.id,
      title: c.title,
      keys: `${c.title} ${c.evidenceTag || ''} ${c.type || ''}`,
      value: c.text || c.summary,
      entry: c.text || c.summary,
      summary: c.summary,
      type: c.type || 'Core Canon',
      description: c.summary,
      excerpt: c.summary,
      category: 'core',
      source: 'core_canon',
      clearanceTier: 'public_canon',
      isSpoiler: false,
      isPinned: true,
      showInStoryCards: true,
      surveyCode: `CORE-${c.id}`,
      searchText: `${c.title} ${c.evidenceTag || ''} ${c.type || ''} ${c.summary || ''} ${c.text || ''}`.toLowerCase()
    }));
    this.extendedCards = [];
    this.politicalRegisterCards = POLITICAL_ARCHIVE_CARDS.map((raw, idx) => Object.freeze({
      id: raw.id || `POL-${idx + 1}`,
      index: 2000 + idx,
      title: raw.title,
      keys: raw.keys || raw.title,
      value: raw.entry,
      entry: raw.entry,
      type: raw.type || 'Political Register',
      description: raw.summary || raw.entry,
      excerpt: raw.summary || raw.entry,
      category: 'polity',
      source: 'political_register',
      clearanceTier: 'public_canon',
      isSpoiler: false,
      isPinned: false,
      showInStoryCards: true,
      surveyCode: null,
      searchText: `${raw.title} ${raw.keys || ''} ${raw.type || ''} ${raw.entry}`.toLowerCase()
    }));
    this.bySurveyCode = new Map();
    this.byId = new Map();
    this.tokenIndex = new Map();
    this.indexedCardCount = 0;
    this.loaded = false;
    this._loadingPromise = null;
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

  isCardAuthorizedForSpeaker(card, clearance = null) {
    if (!card) return false;
    if (!clearance || clearance.ignoreClearance) return true;
    const tier = card.clearanceTier || 'public_canon';
    if (tier === 'public_canon') return true;
    const attachedIds = clearance.attachedCardIds;
    if (attachedIds && attachedIds.has && attachedIds.has(card.id)) return true;

    const polityId = String(clearance.polityId || '').toLowerCase();
    const spyOnGaramov = Number(clearance.spyOnGaramov || 0);
    if (tier === 'domain_internal') {
      return polityId === 'garamov_domain' || spyOnGaramov >= 45;
    }

    // restricted_secret
    const knownSecretsText = String(clearance.knownSecretsText || '').toLowerCase();
    if (!knownSecretsText) return false;
    const keyTokens = tokenizeCardTerms(`${card.title} ${card.keys}`).filter(t => t.length >= 5);
    return keyTokens.some(tok => knownSecretsText.includes(tok));
  }

  getGroundedCanonSnippet(characterName = '', topicOrPrompt = '', clearance = null) {
    const query = `${characterName || ''} ${topicOrPrompt || ''}`.trim();
    const matches = this.getCardsForEntity(query, 8, clearance);
    const coreMatches = matches.filter(c => c.source === 'core_canon');
    const extMatches = matches.filter(c => c.source !== 'core_canon');
    const selected = [];
    if (coreMatches.length > 0 && extMatches.length > 0) {
      selected.push(coreMatches[0], extMatches[0]);
      if (extMatches[1]) selected.push(extMatches[1]);
    } else {
      selected.push(...matches.slice(0, 2));
    }
    const cardSnippets = selected.length > 0
      ? selected.map(c => `${c.title}: ${getCardExcerpt(c, query, 220)}`)
      : this.coreCards.slice(0, 2).map(c => `${c.title}: ${getCardExcerpt(c.summary || '', query, 200)}`);
    const bookSnippets = getChronicleContextForEntity(characterName, topicOrPrompt, 2, clearance);
    return [...cardSnippets, ...bookSnippets];
  }

  _indexCardTokens(card, poolSlot) {
    const terms = tokenizeCardTerms(`${card.title} ${card.keys} ${card.type} ${card.surveyCode || ''}`);
    for (const tok of terms) {
      let bucket = this.tokenIndex.get(tok);
      if (!bucket) {
        bucket = [];
        this.tokenIndex.set(tok, bucket);
      }
      bucket.push(poolSlot);
    }
  }

  buildInvertedIndexSync() {
    this.tokenIndex.clear();
    const pool = [...this.extendedCards, ...this.politicalRegisterCards];
    for (let i = 0; i < pool.length; i++) {
      this._indexCardTokens(pool[i], i);
    }
    this.indexedCardCount = pool.length;
  }

  scheduleIdleInvertedIndex(chunkSize = 90) {
    this.tokenIndex.clear();
    this.indexedCardCount = 0;
    const pool = [...this.extendedCards, ...this.politicalRegisterCards];
    let cursor = 0;
    const pump = (deadline) => {
      const start = performance.now();
      while (cursor < pool.length) {
        const end = Math.min(pool.length, cursor + chunkSize);
        for (; cursor < end; cursor++) {
          this._indexCardTokens(pool[cursor], cursor);
        }
        this.indexedCardCount = cursor;
        if (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 4) break;
        if (performance.now() - start > 8) break;
      }
      if (cursor < pool.length) {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(pump, { timeout: 200 });
        else setTimeout(() => pump(null), 16);
      }
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(pump, { timeout: 200 });
    else this.buildInvertedIndexSync();
  }

  /**
   * Ingest an array of raw story cards from adventure-USN2mtkSgpdm-story-cards-548.json.
   */
  loadExtendedCards(rawArray = [], options = {}) {
    return this.ingestArray(rawArray, options);
  }

  ingestArray(rawArray = [], options = {}) {
    if (!Array.isArray(rawArray)) return 0;
    this.extendedCards = [];
    this.bySurveyCode.clear();
    this.byId.clear();

    for (let i = 0; i < rawArray.length; i++) {
      const raw = rawArray[i] || {};
      const title = String(raw.title || raw.keys || `Extended Card #${i + 1}`).trim();
      const entry = String(raw.value || raw.entry || raw.description || '').trim();
      const keys = String(raw.keys || title).trim();
      const type = String(raw.type || 'Lore Archive').trim();
      const description = String(raw.description || getCardExcerpt(entry, '', 180)).trim();
      const surveyCode = extractSurveyCode(title, keys, entry);
      const category = classifyCardCategory(raw, surveyCode);
      const clearanceTier = classifyCardClearance(raw, category, surveyCode, title, keys, type);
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
        clearanceTier,
        isSpoiler: Boolean(raw.isSpoiler),
        isPinned: Boolean(raw.isPinned),
        showInStoryCards: raw.showInStoryCards !== false,
        surveyCode,
        searchText: `${title} ${keys} ${type} ${entry}`.toLowerCase()
      });

      this.extendedCards.push(card);
      this.byId.set(card.id, card);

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
    if (options.deferIndex && typeof requestIdleCallback === 'function') {
      this.scheduleIdleInvertedIndex();
    } else {
      this.buildInvertedIndexSync();
    }
    return this.extendedCards.length;
  }

  /**
   * Load the 1,009-card JSON from a static relative URL in the browser (or Node fallback).
   * Idempotent and concurrency-safe: once the 1,009-card archive is loaded, subsequent calls
   * return immediately without re-fetching or rebuilding the inverted index.
   */
  async loadFromStaticJSON(url = './adventure-USN2mtkSgpdm-story-cards-548.json', options = {}) {
    return this.loadFromUrl(url, options);
  }

  async loadFromUrl(url = './adventure-USN2mtkSgpdm-story-cards-548.json', options = {}) {
    if (!options.forceReload && this.loaded && this.extendedCards.length === CANON_EXTENDED_STORY_CARD_COUNT) {
      return this.extendedCards.length;
    }
    if (this._loadingPromise && !options.forceReload) {
      return this._loadingPromise;
    }
    this._loadingPromise = (async () => {
      try {
        if (typeof fetch === 'function') {
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            return this.ingestArray(data, options);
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
          return this.ingestArray(raw, options);
        }
      } catch {
        // Static browser environment without Node fs
      }
      return this.extendedCards.length;
    })();
    try {
      return await this._loadingPromise;
    } finally {
      this._loadingPromise = null;
    }
  }

  getCardById(cardId) {
    if (!cardId) return null;
    const norm = String(cardId).trim().toUpperCase();
    return this.byId.get(norm) || this.normalizedCoreCards.find(c => c.id === norm) || null;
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
  getCardsForEntity(entityNameOrQuery, limit = 8, clearance = null) {
    if (!entityNameOrQuery) return [];
    const q = String(entityNameOrQuery).trim().toLowerCase();
    if (!q) return [];
    const tokens = tokenizeCardTerms(q);

    const indexedPool = [...this.extendedCards, ...this.politicalRegisterCards];
    let candidateSlots = null;
    if (this.tokenIndex.size > 0 && this.indexedCardCount >= indexedPool.length && tokens.length > 0) {
      const slotSet = new Set();
      for (const tok of tokens) {
        const list = this.tokenIndex.get(tok);
        if (list) {
          for (let i = 0; i < list.length; i++) slotSet.add(list[i]);
        }
      }
      if (slotSet.size > 0) candidateSlots = slotSet;
    }

    const scored = [];
    const scanSlot = (card) => {
      if (clearance && !this.isCardAuthorizedForSpeaker(card, clearance)) return;
      let score = 0;
      const titleLower = card.title.toLowerCase();
      const keysLower = card.keys.toLowerCase();
      if (titleLower.includes(q)) score += 10;
      if (keysLower.includes(q)) score += 8;
      if (card.searchText.includes(q)) {
        score += card.source === 'core_canon' ? 28 : 4;
      }
      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 3;
        else if (keysLower.includes(tok)) score += 2;
        else if (card.searchText.includes(tok)) score += 1;
      }
      if (score > 0) scored.push({ card, score });
    };

    for (const coreCard of this.normalizedCoreCards) {
      scanSlot(coreCard);
    }

    if (candidateSlots) {
      for (const slot of candidateSlots) {
        const card = indexedPool[slot];
        if (card) scanSlot(card);
      }
    }
    if (scored.length < limit) {
      const seenIds = new Set(scored.map(s => s.card.id));
      for (const card of indexedPool) {
        if (!seenIds.has(card.id)) scanSlot(card);
      }
    }

    scored.sort((a, b) => b.score - a.score || a.card.index - b.card.index);
    return scored.slice(0, limit).map(s => s.card);
  }

  /**
   * Strict, false-positive-free Story Card matching for Location & Character Dossiers.
   * Uses exact word-boundary phrase matching on canonical names, survey codes, and aliases.
   * Never attaches speculative or fabricated cards to generated (non-canonical) locations.
   */
  getVerifiedCardsForEntity({
    entityType = 'character',
    id = '',
    name = '',
    aliases = [],
    isCanonical = true,
    limit = Number.MAX_SAFE_INTEGER,
    clearance = null,
    surveyCodes = []
  } = {}) {
    if (entityType === 'location' && isCanonical === false) return [];
    const rawName = String(name || '').trim();
    if (!rawName) return [];

    const HONORIFIC_RE = /^(grand duke|lord marshal|lord-commander|lady|lord|king|queen|emperor|empress|khagan|archon|marshal|captain|master|commander|arch-chronicler|sir|ser|prince|princess)\s+/i;
    const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const makeBoundaryRx = (phrase) => new RegExp(`(?<![a-z0-9])${escapeRx(phrase)}(?![a-z0-9])`, 'i');

    const phraseSet = new Set();
    const addPhrase = (p) => {
      const clean = String(p || '').trim().replace(/\s+/g, ' ');
      if (clean.length >= 4) phraseSet.add(clean);
    };
    addPhrase(rawName);
    const stripped = rawName.replace(HONORIFIC_RE, '').trim();
    if (stripped.length >= 5 && stripped.toLowerCase() !== rawName.toLowerCase()) {
      addPhrase(stripped);
    }
    for (const al of (aliases || [])) {
      const clean = String(al || '').trim();
      if (clean.length >= 5 && !/^(surveyed|strategic|holding|settlement|town|village|fort|castle|keep|citadel)$/i.test(clean)) {
        addPhrase(clean);
      }
    }

    const phrases = [...phraseSet].map(text => ({
      text,
      lower: text.toLowerCase(),
      isMultiWord: text.includes(' '),
      rx: makeBoundaryRx(text)
    }));
    const normId = String(id || '').trim().toLowerCase();
    const normalizedSurveyCodes = new Set(
      (Array.isArray(surveyCodes) ? surveyCodes : [surveyCodes])
        .filter(Boolean)
        .map(code => String(code).trim().toLowerCase())
    );

    const pool = [
      ...this.coreCards.map(c => ({
        id: `CORE-${c.id}`,
        index: c.id,
        title: c.title,
        keys: c.title,
        entry: c.text || c.summary,
        excerpt: getCardExcerpt({ entry: c.text || c.summary || '' }, rawName, 420),
        type: c.type || 'Core Canon',
        category: 'core',
        source: 'core_canon',
        clearanceTier: 'public_canon',
        surveyCode: `CORE-${c.id}`
      })),
      ...this.extendedCards,
      ...this.politicalRegisterCards
    ];

    const scored = [];
    const seenTitles = new Set();
    for (const card of pool) {
      if (clearance && !this.isCardAuthorizedForSpeaker(card, clearance)) continue;
      const title = String(card.title || '');
      const keys = String(card.keys || '');
      const entry = String(card.entry || card.value || card.summary || '');
      let score = 0;

      for (const p of phrases) {
        const titleHit = p.rx.test(title);
        const keysHit = p.rx.test(keys);
        if (titleHit) score += p.isMultiWord ? 28 : 22;
        if (keysHit) score += p.isMultiWord ? 18 : 14;
        if (p.isMultiWord && p.rx.test(entry)) score += 8;
        else if (!p.isMultiWord && p.text.length >= 7 && p.rx.test(entry) && (titleHit || keysHit || card.source === 'core_canon')) {
          score += 6;
        }
      }
      if (normId && card.surveyCode && card.surveyCode.toLowerCase() === normId) {
        score += 25;
      }
      if (card.surveyCode && normalizedSurveyCodes.has(String(card.surveyCode).toLowerCase())) {
        score += 60;
      }

      const minThreshold = phrases.some(p => p.isMultiWord) ? 8 : 12;
      if (score >= minThreshold) {
        const dedupeKey = title.toLowerCase();
        if (seenTitles.has(dedupeKey)) continue;
        seenTitles.add(dedupeKey);
        scored.push({ card, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || (a.card.index || 0) - (b.card.index || 0));
    return scored.slice(0, limit).map(({ card }) => ({
      id: card.id,
      title: card.title,
      type: card.type || 'Lore Archive',
      category: card.category || 'lore',
      source: card.source || 'extended_archive',
      surveyCode: card.surveyCode || null,
      excerpt: getCardExcerpt(card, rawName, 260),
      entry: card.entry || card.value || ''
    }));
  }

  /**
   * Search across the 1,009 extended Story Cards (and optionally the 10 Core Cards).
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
      const tokens = tokenizeCardTerms(q);
      const exactPool = [];
      if (this.tokenIndex.size > 0 && this.indexedCardCount >= this.extendedCards.length && tokens.length === 1 && cat === 'all') {
        const list = this.tokenIndex.get(tokens[0]);
        if (list) {
          for (let i = 0; i < list.length; i++) {
            const c = this.extendedCards[list[i]];
            if (c) exactPool.push(c);
          }
        }
      }
      const scanTarget = exactPool.length >= Math.min(limit, 8) ? exactPool : pool;
      const scored = [];
      for (const c of scanTarget) {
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
