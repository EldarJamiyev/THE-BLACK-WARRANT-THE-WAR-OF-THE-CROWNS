/**
 * Pure utilities for the #loreGlossaryDrawer (1,025 Story Cards + Legal Appendices,
 * full-text search highlighting, excerpts, and direct bookmarking) and .realm-strip
 * animated heraldic banner crests + interactive tooltip inspection for all minor
 * baronies and knightly orders.
 *
 * Pure ES6, zero runtime dependencies.
 */

export const LORE_BOOKMARKS_STORAGE_KEY = 'bw_lore_bookmarks_v1';

export function escapeHtmlText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Split a user search string into deduplicated, longest-first search terms.
 */
export function tokenizeSearchQuery(query = '') {
  const raw = String(query || '').trim();
  if (!raw) return [];
  const words = raw
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length >= 2);
  const terms = new Set();
  if (raw.length >= 2) terms.add(raw);
  for (const w of words) terms.add(w);
  if (terms.size === 0 && raw.length === 1) terms.add(raw);
  return [...terms].sort((a, b) => b.length - a.length);
}

/**
 * Safely escape text and wrap every case-insensitive full-text match with
 * <mark class="lore-hl">...</mark>. Returns { html, matchCount }.
 */
export function highlightMatchingText(text, query = '') {
  const src = String(text ?? '');
  const terms = tokenizeSearchQuery(query);
  if (!src || !terms.length) {
    return { html: escapeHtmlText(src), matchCount: 0 };
  }
  const pattern = new RegExp(terms.map(escapeRegExp).join('|'), 'gi');
  let matchCount = 0;
  let lastIndex = 0;
  let out = '';
  let match;
  while ((match = pattern.exec(src)) !== null) {
    if (match[0].length === 0) {
      pattern.lastIndex += 1;
      continue;
    }
    out += escapeHtmlText(src.slice(lastIndex, match.index));
    out += `<mark class="lore-hl">${escapeHtmlText(match[0])}</mark>`;
    lastIndex = match.index + match[0].length;
    matchCount += 1;
  }
  out += escapeHtmlText(src.slice(lastIndex));
  return { html: out, matchCount };
}

/**
 * Build a centered, highlighted context snippet around the first query match in a long text.
 */
export function buildHighlightedExcerpt(text, query = '', maxChars = 175) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return { html: '', matchCount: 0 };
  const terms = tokenizeSearchQuery(query);
  if (!terms.length) {
    const clipped = clean.length > maxChars ? `${clean.slice(0, maxChars - 1).trimEnd()}…` : clean;
    return { html: escapeHtmlText(clipped), matchCount: 0 };
  }
  const lower = clean.toLowerCase();
  let hitIdx = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t.toLowerCase());
    if (idx !== -1 && (hitIdx === -1 || idx < hitIdx)) {
      hitIdx = idx;
    }
  }
  let snippet = clean;
  if (clean.length > maxChars) {
    if (hitIdx === -1) {
      snippet = `${clean.slice(0, maxChars - 1).trimEnd()}…`;
    } else {
      const lead = Math.floor(maxChars * 0.34);
      const start = Math.max(0, hitIdx - lead);
      const end = Math.min(clean.length, start + maxChars);
      snippet = `${start > 0 ? '…' : ''}${clean.slice(start, end).trim()}${end < clean.length ? '…' : ''}`;
    }
  }
  return highlightMatchingText(snippet, query);
}

/**
 * Match a glossary entry against a multi-term full-text query (every word must appear).
 */
export function matchesFullTextQuery(searchBlob = '', query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const blob = String(searchBlob || '').toLowerCase();
  if (blob.includes(q)) return true;
  const words = q.split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every(w => blob.includes(w));
}

function resolveDefaultStorage(storage) {
  if (storage && typeof storage.getItem === 'function') return storage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage && typeof globalThis.localStorage.getItem === 'function') {
    return globalThis.localStorage;
  }
  return null;
}

export function loadLoreBookmarks(storage = null) {
  const store = resolveDefaultStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(LORE_BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter(id => typeof id === 'string' && id.trim().length > 0))];
  } catch {
    return [];
  }
}

export function saveLoreBookmarks(bookmarkIds = [], storage = null) {
  const clean = [...new Set((Array.isArray(bookmarkIds) ? bookmarkIds : []).filter(id => typeof id === 'string' && id.trim().length > 0))];
  const store = resolveDefaultStorage(storage);
  if (store && typeof store.setItem === 'function') {
    try {
      store.setItem(LORE_BOOKMARKS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota / privacy-mode failures silently
    }
  }
  return clean;
}

export function toggleLoreBookmark(bookmarkIds = [], entryId = '', storage = null) {
  const id = String(entryId || '').trim();
  const current = Array.isArray(bookmarkIds) ? [...bookmarkIds] : [];
  if (!id) return { bookmarks: current, bookmarked: false };
  const idx = current.indexOf(id);
  let bookmarked;
  if (idx >= 0) {
    current.splice(idx, 1);
    bookmarked = false;
  } else {
    current.unshift(id);
    bookmarked = true;
  }
  const saved = saveLoreBookmarks(current, storage);
  return { bookmarks: saved, bookmarked };
}

/**
 * Build canonical Legal Appendices grounded directly in the Continental Compact,
 * Law of the Seven Electors, and the Great Survey of the Garamov Domain.
 */
export function buildLegalAppendices(sevenElectors = [], surveySectors = []) {
  const electorList = (Array.isArray(sevenElectors) ? sevenElectors : [])
    .map((e, i) => `${i + 1}. ${e.name} — ${e.holder || e.seat || 'Electoral Seat'}`)
    .join('; ');
  const sectorSummary = (Array.isArray(surveySectors) ? surveySectors : [])
    .map(s => `${s.sector}: ${s.lengthKm} km (${s.pillars}, ${s.cairnCount} cairns — ${s.notes})`)
    .join(' | ');

  const records = [
    {
      id: 'legal_appendix_i_compact',
      code: 'APPENDIX I',
      title: 'Appendix I — The Continental Compact & Charter of Crowns',
      category: 'legal_appendices',
      tag: 'Legal Appendix I · Supreme Constitutional Treaty',
      polityId: 'valedorn',
      summary: 'Supreme continental pact binding the High Throne of Valedorn, the Seven Living Empires, and existing sovereign Compact enclaves.',
      body: 'The Continental Compact establishes the legal order beneath the Lion Crown of Valedorn without abolishing the local sovereignty of the Seven Living Empires (Garam, Ashen, Eastern Steppe, Avarra, Ordel, Skeld, Thornwald) or existing protected domains such as House Garamov. Its binding instruments include the First Coronation Charter, the Interregnum Protocol, the Act of Continuing Offices, the Covenant of Vassalage, the Oath of Safe Conduct, the Veyrmark Neutrality Statute, and the Continental Law of Occupation. Treaties require formal sealing, funded enforcement, and lawful ratification; battlefield advantage alone never erases legal liability.',
      metaPairs: [
        ['Classification', 'Constitutional Charter'],
        ['Repository Seat', 'Valedorn High Chancery & Silvercross Archive'],
        ['Signatory Realms', '7 Living Empires + Autonomous Compact Domains'],
        ['Enforcement', 'Electoral Conclave & Reciprocal Seal Law']
      ]
    },
    {
      id: 'legal_appendix_ii_survey',
      code: 'APPENDIX II',
      title: 'Appendix II — Great Survey of the Garamov Domain (18,240 km²)',
      category: 'legal_appendices',
      tag: 'Legal Appendix II · Closed-Frontier Cadastre',
      polityId: 'garamov_domain',
      locationId: 'blackthorne_keep',
      summary: 'Official surveyed perimeter of 565.0 km across 7 mountain sectors, marked by 121 carved boundary pillars, 387 stone cairns, 7 forts, and 31 watch stations.',
      body: `The Great Survey fixes House Garamov's sovereign jurisdiction at exactly 18,240 km² supporting 31,600 residents across ten census strata, walled by a 565.0 km Closed Frontier where no foreign monarch, imperial marshal, or Garam levy may cross without Grand Duke Eldar Garamov's written entry warrant. Foreign envoys are received at Frostgate Outer Hall and commerce clears through Frostgate Exchange Yard; Widow's Notch Track (19 km) remains permanently sealed. Surveyed Sectors: ${sectorSummary || 'Crown of Night (126.4 km), Graveglass Wall (81.6 km), Frostwall (105.2 km), Frostgate Watershed (62.8 km), Blackfang Ridge (74.3 km), Wolf’s Teeth (53.6 km), Widow’s Wall (61.1 km).'}.`,
      metaPairs: [
        ['Surveyed Area', '18,240 km²'],
        ['Closed Perimeter', '565.0 km (7 Sectors)'],
        ['Boundary Markers', '121 Pillars (P-001–P-121) · 387 Cairns'],
        ['Fortified Works', '7 Forts · 31 Watch Stations · 14 Gateways']
      ]
    },
    {
      id: 'legal_appendix_iii_electors',
      code: 'APPENDIX III',
      title: 'Appendix III — Constitutional Statute of the Seven Electors (4 of 7)',
      category: 'legal_appendices',
      tag: 'Legal Appendix III · Succession & Electoral Law',
      polityId: 'valedorn',
      locationId: 'valedorn_city',
      summary: 'Formal recognition to the High Throne of All Crowns requires at least four of seven sworn Electoral votes ratified in Valedorn’s Lion Square.',
      body: `Upon a vacancy of the Lion Crown—such as King Aldric III's death on Campaign Day 1 at Dawn Watch (06:00)—no claimant holds lawful continental authority until at least four of the Seven Electors affix their counter-seals under the Interregnum Protocol. Registered Electoral Seats: ${electorList || 'Church of First Light, Western Houses, Northern Marches, Goldmere, Veyrmark, Ironvale, and Valedorn Chartered Cities'}. Eldar Garamov begins Campaign Day 1 at Blackthorne Keep, not at Valedorn, and must weigh electoral legality alongside frontier survival.`,
      metaPairs: [
        ['Quorum Threshold', '4 of 7 Electors Required'],
        ['Conclave Venue', 'Lion Square & Cathedral of First Light, Valedorn'],
        ['Active Claimants', '5 Principal Claimants (Day 1 Interregnum)'],
        ['Legal Principle', 'Consent & Ratification Over Mere Occupation']
      ]
    },
    {
      id: 'legal_appendix_iv_black_warrant',
      code: 'APPENDIX IV',
      title: 'Appendix IV — The Black Warrant, Standing Regency Writ & Continuity Charter',
      category: 'legal_appendices',
      tag: 'Legal Appendix IV · House Garamov Statutes',
      polityId: 'garamov_domain',
      locationId: 'blackthorne_keep',
      summary: 'Governs House Garamov’s sovereign autonomy, Aliya Jamiyeva’s 14-day Standing Civil Regency, and Cedric Ravenshield’s Command Continuity Charter.',
      body: 'The Black Warrant certifies House Garamov’s ancient Compact autonomy inside the northern mountains—distinct from both the Garam Empire of King Rovan III and ordinary feudal vassalage. The Standing Regency Writ vests uninterrupted civil regency in Grand Duchess Aliya Jamiyeva upon Grand Duke Eldar Garamov’s defined incapacity or fourteen days unreachable, preserving treasury accounts, granary rationing, and border writs. The parallel Command Continuity Charter places temporary operational custody of the 1,000-strong Black Banner Brotherhood (200 active central cadre at Blackthorne Keep plus five 160-person field companies) under Second-in-Command Cedric Ravenshield without altering sovereign succession.',
      metaPairs: [
        ['Civil Regency Trigger', '14 Days Unreachable or Defined Incapacity'],
        ['Standing Regent', 'Grand Duchess Aliya Jamiyeva'],
        ['Banner Custody', 'Cedric Ravenshield (Command Continuity Charter)'],
        ['Sworn Cadre', '200 Active · 1,000 Total Sworn Black Banner']
      ]
    },
    {
      id: 'legal_appendix_v_occupation',
      code: 'APPENDIX V',
      title: 'Appendix V — Continental Law of Occupation & Ratified Peace Cessions',
      category: 'legal_appendices',
      tag: 'Legal Appendix V · Wartime & Diplomatic Code',
      polityId: 'veyrmark',
      locationId: 'silvercross',
      summary: 'Separates temporary military occupation from permanent legal sovereignty, blocking unilateral annexation prior to a sealed Peace Conference.',
      body: 'Under the Law of Occupation archived at Silvercross Chancery, seizing a fortress or town in war confers temporary military control and forward supply access, never permanent legal title. While a holding remains under military occupation, the occupier must fund garrison upkeep and cannot enact permanent civic charters or abolish local estates. Sovereign legal ownership transfers strictly once upon a formally ratified Peace Settlement signed by the belligerents, establishing a binding truce window and updating Continental Compact registries.',
      metaPairs: [
        ['Temporary Control', 'Military Occupation Only (No Auto-Annexation)'],
        ['Title Transfer', 'Ratified Peace Settlement Required'],
        ['Civic Restriction', 'Permanent Charters Blocked During Occupation'],
        ['Custodian Chancery', 'Grand Duchy of Veyrmark (Silvercross)']
      ]
    },
    {
      id: 'legal_appendix_vi_three_hands',
      code: 'APPENDIX VI',
      title: 'Appendix VI — First Garamov Compact & The Three Hands Precedent',
      category: 'legal_appendices',
      tag: 'Legal Appendix VI · Founding Jurisprudence',
      polityId: 'garamov_domain',
      summary: 'Reciprocal founding settlement sealed by Maelor Garamov, Ysara Venn of the Seven Hearths, and Lord Chancellor Odran Vaust.',
      body: 'The First Garamov Compact established that hereditary stewardship of the Garamov Domain is inseparable from open courts, audited winter grain stores, and maintained mountain roads. Confirmed during the First Vacancy through the Dynastic Register without civil war, the precedent holds that bloodline supplies a claim, the Compact defines lawful boundaries, and High Court verification affirms continuity—a standard applied during Eldar Garamov’s restoration: the communities and Seven Hearths gave him a public mandate as Provisional Warden at twenty, and the Second Garamov Compact formally recognised his Grand Dukedom at twenty-five.',
      metaPairs: [
        ['Founding Seals', 'House Garamov · Seven Hearths · Garam Crown'],
        ['Succession Ledger', 'Domain Dynastic Register & High Court Seal'],
        ['Core Mandate', 'Measured Grain · Open Courts · Maintained Roads'],
        ['Precedent', 'Inheritance Bounded by Reciprocal Law']
      ]
    }
  ];

  return records.map(r => ({
    ...r,
    subtitle: `${r.code} · ${r.tag.replace(/^Legal Appendix [IVX]+ · /, '')}`,
    isLegalAppendix: true,
    searchBlob: `${r.code} ${r.title} ${r.tag} ${r.summary} ${r.body} ${(r.metaPairs || []).map(p => p.join(' ')).join(' ')}`.toLowerCase()
  }));
}

function inferPolityIdFromCardText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (/blackthorne|garamov|black banner|frostgate|night.?s crown|widow.?s notch/.test(lower)) return 'garamov_domain';
  if (/aurevannis|varkhan|ashen empire|quillspire/.test(lower)) return 'ashen';
  if (/rimegard|rovan|monolith|garam empire/.test(lower)) return 'garam';
  if (/ordu-tengir|temur|steppe|khagan/.test(lower)) return 'steppe';
  if (/falcrest|avarr|yseld/.test(lower)) return 'avarran';
  if (/tiravel|ordel|five-mouths|trout/.test(lower)) return 'ordel';
  if (/kraken|skeld|ysra hald|sea-wolf/.test(lower)) return 'skeld';
  if (/thornhall|thornwald|maelin/.test(lower)) return 'thornwald';
  if (/silvercross|veyrmark|othmar/.test(lower)) return 'veyrmark';
  if (/lumenhold|aurelian|first light/.test(lower)) return 'lumenhold';
  if (/marcher|vukovi|thornwall|grey pennon/.test(lower)) return 'marcher';
  if (/hollow crown|elyrath|vhalzareth|pale marshal/.test(lower)) return 'hollow_crown';
  return 'valedorn';
}

/**
 * Normalize all 10 Core Story Cards + 1,015 Extended Story Cards (= 1,025 Story Cards)
 * into fast-searchable glossary records for #loreGlossaryDrawer.
 */
export function normalizeAllStoryCardsForGlossary(coreCards = [], extendedCards = []) {
  const out = [];
  for (const sc of (Array.isArray(coreCards) ? coreCards : [])) {
    const code = `CORE-${String(sc.id).padStart(2, '0')}`;
    const body = String(sc.text || sc.summary || '');
    const summary = String(sc.summary || body.slice(0, 180));
    const polityId = inferPolityIdFromCardText(`${sc.slug || ''} ${sc.title || ''} ${summary}`);
    out.push({
      id: `card_${sc.id}`,
      cardCode: code,
      isStoryCard: true,
      isCoreCard: true,
      title: sc.title,
      category: 'story_cards',
      tag: `Core Story Card ${sc.id}/10 · ${sc.type || 'canon'}`,
      polityId,
      art: sc.art || null,
      summary,
      body,
      subtitle: `${code} · ${sc.evidenceTag || sc.type || 'Core Canon'}`,
      metaPairs: [
        ['Card Index', `${code} (Core Constitutional Card)`],
        ['Category', sc.type || 'canon'],
        ['Evidence Tag', sc.evidenceTag || 'Primary Canon'],
        ['Archive Pool', '10 Core + 1,015 Extended (1,025 Total)']
      ],
      searchBlob: `${code} ${sc.title || ''} ${sc.slug || ''} ${sc.type || ''} ${sc.evidenceTag || ''} ${summary} ${body}`.toLowerCase()
    });
  }

  for (let i = 0; i < (Array.isArray(extendedCards) ? extendedCards.length : 0); i++) {
    const raw = extendedCards[i];
    if (!raw) continue;
    const code = raw.id || `SC-${String(i + 1).padStart(4, '0')}`;
    const title = String(raw.title || `Story Card ${code}`).trim();
    const type = String(raw.type || raw.category || 'lore').trim();
    const keys = String(raw.keys || '').trim();
    const body = String(raw.entry || raw.text || raw.description || '').trim();
    const summary = body.length > 165 ? `${body.slice(0, 162).trimEnd()}…` : body;
    const polityId = inferPolityIdFromCardText(`${title} ${keys} ${summary}`);
    out.push({
      id: `sc_${code.toLowerCase()}`,
      cardCode: code,
      isStoryCard: true,
      isCoreCard: false,
      title,
      category: 'story_cards',
      tag: `Story Card ${code} · ${type}`,
      polityId,
      art: null,
      summary,
      body,
      subtitle: `${code} · ${type}${keys ? ` · ${keys.split(',').slice(0, 2).join(', ')}` : ''}`,
      metaPairs: [
        ['Card Index', `${code} (Extended Story Card)`],
        ['Type', type],
        ['Keywords', keys || 'Canonical Archive Record'],
        ['Archive Pool', '1,025 Verified Story Cards']
      ],
      searchBlob: `${code} ${title} ${type} ${keys} ${body}`.toLowerCase()
    });
  }
  return out;
}

/**
 * Canonical roster of ALL remaining minor baronies, sovereign enclaves, electoral baronies,
 * and knightly/military orders to render with animated medieval heraldic banners & interactive
 * tooltip inspection inside `.realm-strip`.
 */
export const MINOR_BARONIES_AND_ORDERS = Object.freeze([
  {
    id: 'garamov_domain',
    name: 'Garamov Domain',
    shortTitle: 'Black Warrant',
    subtitle: 'Sovereign Enclave · Night’s Crown',
    kind: 'Sovereign Enclave',
    polityId: 'garamov_domain',
    factionTriggerId: 'garamov_domain',
    loreEntryId: 'pol_garamov_domain',
    seatName: 'Blackthorne Keep',
    leaderName: 'Grand Duke Eldar Garamov',
    heraldicBlazon: 'Sable & Gold · Crowned Wolf & Boundary Pillar',
    field: '#141720',
    fieldInner: '#212736',
    trim: '#e4c57f',
    hasSkirmishBannerIcon: true,
    troopMoralePct: 94,
    weeklyUpkeepSM: 1269,
    troopComposition: '200 active Black Banner central cadre at Blackthorne Keep (1,000 total sworn) + 700 Domain garrison wardens guarding 121 pillars & 31 watch stations.',
    dynasticHistory: 'House Garamov governs 18,240 km² and a 565.0 km closed frontier independently under the First Compact and Black Warrant; Grand Duchess Aliya Jamiyeva holds the Standing Regency Writ.',
    chargeSvg: '<path d="M18 13.5 L23 17.5 L21.8 25 L18 29.2 L14.2 25 L13 17.5 Z" fill="#e4c57f"/><path d="M18 16.5 V26.2 M15.2 20.5 H20.8" stroke="#141720" stroke-width="1.5" stroke-linecap="round"/>'
  },
  {
    id: 'black_banner_brotherhood',
    name: 'The Black Banner',
    shortTitle: 'Black Banner',
    subtitle: 'Knightly Order · 1,000 Sworn',
    kind: 'Independent Knightly Order',
    polityId: 'garamov_domain',
    factionTriggerId: 'garamov_domain',
    loreEntryId: 'term_black_banner',
    seatName: 'Blackthorne Ward & Five Field Posts',
    leaderName: 'Grand Duke Eldar Garamov · 2IC Cedric Ravenshield',
    heraldicBlazon: 'Jet Sable · Crossed Longswords & Steel Raven',
    field: '#0f1218',
    fieldInner: '#1b202b',
    trim: '#d9c28a',
    troopComposition: '1,000 sworn veterans: 200-man central cadre at Blackthorne Keep plus five 160-man field companies (420 in 24h · 650 in 72h · 800 in 7d).',
    dynasticHistory: 'Independent military brotherhood bound strictly by sworn personal oath and the Command Continuity Charter—never part of King Rovan III’s Garam Imperial Army.',
    chargeSvg: '<line x1="12.5" y1="28.5" x2="23.5" y2="14.5" stroke="#e8ecf2" stroke-width="1.65" stroke-linecap="round"/><line x1="23.5" y1="28.5" x2="12.5" y2="14.5" stroke="#e8ecf2" stroke-width="1.65" stroke-linecap="round"/><path d="M18 14 L21 18.5 L18 22.5 L15 18.5 Z" fill="#d4b36e"/>'
  },
  {
    id: 'veyrmark',
    name: 'Grand Duchy of Veyrmark',
    shortTitle: 'Silver Cross',
    subtitle: 'Veyrmark · Neutrality Chancery',
    kind: 'Electoral Grand Duchy',
    polityId: 'veyrmark',
    factionTriggerId: null,
    loreEntryId: 'pol_veyrmark',
    seatName: 'Silvercross',
    leaderName: 'Grand Duke Othmar & Duchess Helena',
    heraldicBlazon: 'Imperial Indigo · Silver Cross & Chancery Scales',
    field: '#1d2640',
    fieldInner: '#2c3a60',
    trim: '#dce5f0',
    troopComposition: '5,000–8,000 neutral bridge-wardens, vault pikemen & silver-charter escorts protecting the Silvercross Banking Guild.',
    dynasticHistory: 'Custodian of the Veyrmark Neutrality Statute and Continental treaty ledgers; holds one of the Seven Electoral votes and settles wartime occupation law.',
    chargeSvg: '<path d="M18 13.5 V29.5 M11.5 20.5 H24.5" stroke="#e6eef7" stroke-width="2.6" stroke-linecap="round"/><circle cx="18" cy="20.5" r="2.2" fill="#e4c57f"/>'
  },
  {
    id: 'lumenhold',
    name: 'Church of First Light',
    shortTitle: 'Sun-Lantern',
    subtitle: 'Lumenhold · Prelacy & Wardens',
    kind: 'Knightly Prelacy & Elector',
    polityId: 'lumenhold',
    factionTriggerId: null,
    loreEntryId: 'pol_lumenhold',
    seatName: 'Lumenhold Cathedral',
    leaderName: 'Pontiff-King Aurelian IX',
    heraldicBlazon: 'Ivory & Gold · Radiant First-Light Lantern',
    field: '#382a14',
    fieldInner: '#56411d',
    trim: '#f7dfa0',
    troopComposition: '2,000–4,000 Lantern Guard temple knights, reliquary halberdiers & ecclesiastical envoys defending pilgrimage roads.',
    dynasticHistory: 'Spiritual Elector seat of the Continental Compact; governs canon coronation oaths in Valedorn’s Cathedral of First Light without possessing supernatural magic.',
    chargeSvg: '<polygon points="18,13 22,19 20.8,26.5 15.2,26.5 14,19" fill="#f7dfa0" stroke="#fff4d1" stroke-width="0.9"/><line x1="18" y1="16" x2="18" y2="24" stroke="#56411d" stroke-width="1.3"/><line x1="12" y1="20" x2="24" y2="20" stroke="#f7dfa0" stroke-width="1.1"/>'
  },
  {
    id: 'marcher',
    name: 'Marcher League Baronies',
    shortTitle: 'Watchtower',
    subtitle: 'Marcher League · Border Barons',
    kind: 'Frontier Barony Confederation',
    polityId: 'marcher',
    factionTriggerId: null,
    loreEntryId: 'pol_marcher',
    seatName: 'The Monolith & Thornwall Marches',
    leaderName: 'Marquess Valric Thornwall & Voivode Dragomir Vuković',
    heraldicBlazon: 'Forest Pine · Stone Watchtower & Three Shields',
    field: '#1c3326',
    fieldInner: '#294c39',
    trim: '#d6be82',
    troopComposition: '6,500 veteran border horse, river-skiff levies & toll-castle garrisons under Commander Sorin Blackwater across 64,000 km².',
    dynasticHistory: 'Tripartite confederation of frontier baronies (Thornwall, Vuković, Ashbourne) formed to guard flood-dikes, border passes, and Northern Marches electoral independence.',
    chargeSvg: '<rect x="14.5" y="16" width="7" height="12.5" fill="#d9d2c2" stroke="#1c3326" stroke-width="0.8"/><path d="M13 16 V13.5 H15.5 V15 H17 V13.5 H19 V15 H20.5 V13.5 H23 V16 Z" fill="#e4c57f"/><rect x="16.8" y="23" width="2.4" height="5.5" fill="#1c3326"/>'
  },
  {
    id: 'hollow_crown',
    name: 'Hollow Crown Remnant',
    shortTitle: 'Sundered Crown',
    subtitle: 'Hollow Crown · Elyrath Watch',
    kind: 'Ancient Remnant Barony',
    polityId: 'hollow_crown',
    factionTriggerId: null,
    loreEntryId: 'pol_hollow_crown',
    seatName: 'Hollow Crown Citadel',
    leaderName: 'The Pale Marshal (Unverified Remnant)',
    heraldicBlazon: 'Ash Slate · Split Iron Circlet',
    field: '#242228',
    fieldInner: '#36333d',
    trim: '#b8b1c4',
    troopComposition: 'Silent gorge raiders & entrenched mountain garrison detachments operating along choked culverts beyond the sealed Widow’s Notch Track.',
    dynasticHistory: 'Remnant hold tied in conflicting chronicles to Vhalzareth’s First Empire (Elyrath) and the Seven Seals—strictly distinct from Darius Varkhan’s modern Ashen Empire.',
    chargeSvg: '<path d="M11.5 24 L13 16.5 L16.2 20 L17.3 15.5 M18.7 15.5 L19.8 20 L23 16.5 L24.5 24 Z" fill="none" stroke="#d5cee0" stroke-width="1.6" stroke-linejoin="round"/><line x1="12" y1="26.5" x2="24" y2="26.5" stroke="#a69db5" stroke-width="1.5"/>'
  },
  {
    id: 'house_ironholt',
    name: 'Barony of Ironvale',
    shortTitle: 'Iron Anvil',
    subtitle: 'House Ironholt · Forge Elector',
    kind: 'Electoral Mining Barony',
    polityId: 'valedorn',
    factionTriggerId: null,
    loreEntryId: 'loc_ironvale',
    seatName: 'Ironvale',
    leaderName: 'Lord Oswin Ironholt',
    heraldicBlazon: 'Forged Iron · Glowing Anvil & Crossed Picks',
    field: '#2b2522',
    fieldInner: '#433833',
    trim: '#e2a35d',
    troopComposition: '3,200 armored forge-wardens, tunnel sappers & contract smithing levies supplying Black Warrant plate and siege iron.',
    dynasticHistory: 'Holds one of the Seven Electoral votes for the High Throne; Ironvale’s anthracite and smelted-steel contracts tie House Ironholt closely to Blackthorne Keep’s winter survival.',
    chargeSvg: '<path d="M11.5 18.5 H24.5 L22.2 22 H19.8 V26 H22.5 V28 H13.5 V26 H16.2 V22 H13.8 Z" fill="#cfd6de"/><circle cx="18" cy="15.2" r="2" fill="#f09b4a"/>'
  },
  {
    id: 'house_goldmere',
    name: 'Barony of Goldmere',
    shortTitle: 'Golden Sheaf',
    subtitle: 'House Goldmere · Granary Elector',
    kind: 'Comital Granary Barony',
    polityId: 'valedorn',
    factionTriggerId: null,
    loreEntryId: 'loc_goldmere',
    seatName: 'Goldmere',
    leaderName: 'Countess Elsbeth of Goldmere',
    heraldicBlazon: 'Harvest Ochre · Bound Wheat Sheaf & Weigh-Tower',
    field: '#3d3012',
    fieldInner: '#5d491c',
    trim: '#f3d47d',
    troopComposition: '3,800 convoy outriders, granary watchmen & walled weighhouse levies securing the continental breadbasket.',
    dynasticHistory: 'Holds an independent Electoral seat; Countess Elsbeth’s grain-weighing ledgers govern whether northern Monolith convoys and Blackthorne Keep survive late-winter famine.',
    chargeSvg: '<path d="M18 13.5 V28.5 M14.5 15.5 C16.5 19.5 16.5 23.5 14.5 27.5 M21.5 15.5 C19.5 19.5 19.5 23.5 21.5 27.5" fill="none" stroke="#f5dc8c" stroke-width="1.6" stroke-linecap="round"/><rect x="14.5" y="20.2" width="7" height="2.2" rx="0.8" fill="#d4a03c"/>'
  },
  {
    id: 'grey_pennon_company',
    name: 'The Grey Pennon',
    shortTitle: 'Grey Pennon',
    subtitle: 'Free Knightly Order · Contract',
    kind: 'Free Military Company',
    polityId: 'marcher',
    factionTriggerId: null,
    loreEntryId: 'char_berric_kest',
    seatName: 'Thornwall Keep (Contract Quarters)',
    leaderName: 'Captain Berric Kest',
    heraldicBlazon: 'Storm Ash · Forked Grey Pennon & Halberd',
    field: '#2a3038',
    fieldInner: '#3f4854',
    trim: '#c9d2dc',
    troopComposition: 'Contracted veteran foot, crossbowmen & mounted scouts whose field strength strictly reflects verified advance pay, supply, and return clauses.',
    dynasticHistory: 'Independent professional order led by Captain Berric Kest; refuses unverified musters and enforces written wage and winter-quarter liabilities against defaulting lords.',
    chargeSvg: '<line x1="14" y1="13" x2="14" y2="29" stroke="#e4c57f" stroke-width="1.6" stroke-linecap="round"/><path d="M14.8 14.5 L24.8 17.5 L21 20 L24.8 22.5 L14.8 24.5 Z" fill="#cfd8e0"/>'
  },
  {
    id: 'house_vael',
    name: 'Ducal Barony of Vael',
    shortTitle: 'Iron Pike',
    subtitle: 'House Vael · Order Barons',
    kind: 'Ducal Claimant Barony',
    polityId: 'valedorn',
    factionTriggerId: 'valedorn',
    loreEntryId: 'char_roderic_vael',
    seatName: 'Valedorn Central Cantonments',
    leaderName: 'Duke Roderic Vael',
    heraldicBlazon: 'Crimson & Iron · Three Upright Pikes',
    field: '#3e181e',
    fieldInner: '#5b232c',
    trim: '#e4b87a',
    troopComposition: 'Disciplined pike regiments, garrison constables & hardline order-baron retainers demanding centralized crown authority.',
    dynasticHistory: 'One of five claimants in the Day 1 Lion Crown Interregnum; Duke Roderic Vael backs strict military order against merchant syndicates and the People’s Rising.',
    chargeSvg: '<line x1="13.5" y1="28.5" x2="13.5" y2="15" stroke="#e5ebf0" stroke-width="1.4"/><line x1="18" y1="28.5" x2="18" y2="13.5" stroke="#f5d58c" stroke-width="1.6"/><line x1="22.5" y1="28.5" x2="22.5" y2="15" stroke="#e5ebf0" stroke-width="1.4"/><polygon points="18,11.8 19.6,15 16.4,15" fill="#f5d58c"/>'
  },
  {
    id: 'house_solmere',
    name: 'Barony of Solmere',
    shortTitle: 'Sealed Laurel',
    subtitle: 'House Solmere · Elder Chancery',
    kind: 'Elder Crownland Barony',
    polityId: 'valedorn',
    factionTriggerId: 'valedorn',
    loreEntryId: 'char_maerwynn_solmere',
    seatName: 'Valedorn High Archive Quarter',
    leaderName: 'Lady Maerwynn Solmere',
    heraldicBlazon: 'Deep Plum · Wax Seal & Silver Laurel',
    field: '#2d1c33',
    fieldInner: '#442b4d',
    trim: '#e6ca8a',
    troopComposition: '2,400 estate guards, archive wardens & legal-charter household retinues allied with constitutionalist crownland barons.',
    dynasticHistory: 'Elder noble bloodline asserting constitutional succession through documented Compact precedent and quiet electoral jurisprudence in Valedorn.',
    chargeSvg: '<circle cx="18" cy="21" r="4.6" fill="#b84a4a" stroke="#f1d38c" stroke-width="1.3"/><path d="M13 26 C11.5 22 12 17 15 14.5 M23 26 C24.5 22 24 17 21 14.5" fill="none" stroke="#e2d9c5" stroke-width="1.2" stroke-linecap="round"/>'
  },
  {
    id: 'house_oakhart_timber_guild',
    name: 'Barony of Oakhart',
    shortTitle: 'Oak & Axe',
    subtitle: 'House Oakhart · Forest March',
    kind: 'Woodland March Barony',
    polityId: 'thornwald',
    factionTriggerId: 'thornwald',
    loreEntryId: 'pol_thornwald',
    seatName: 'Oakhart Marches & Timber Roads',
    leaderName: 'Lord Brennan Oakhart & Mistress Rowena Briar',
    heraldicBlazon: 'Deep Moss · Crowned Oak & Warden Bow',
    field: '#192e1b',
    fieldInner: '#27492a',
    trim: '#c9d99a',
    troopComposition: '5,200 border foresters, longbow rangers & wayhouse wardens protecting Thornwald’s timber syndicates and guest-right roads.',
    dynasticHistory: 'Joint Forest Moot charter uniting Lord Brennan Oakhart’s frontier barony with Mistress Rowena Briar’s timber guilds beneath Empress Maelin Thornhart.',
    chargeSvg: '<circle cx="18" cy="18.2" r="4.6" fill="#7fb56c" stroke="#e4d292" stroke-width="1"/><rect x="16.8" y="22.4" width="2.4" height="6" fill="#c9a567"/><path d="M14.5 28.4 H21.5" stroke="#e4d292" stroke-width="1.2" stroke-linecap="round"/>'
  }
]);

/**
 * Authoritative Garamov Domain troop morale & weekly military upkeep readout.
 * Reconciles with game/logistics.js (Day 1 Black Banner morale 94%) and
 * game/economy.js (40,000 SM/yr Black Banner + 26,000 SM/yr Domain Security = 1,269 SM/wk,
 * plus 12 SM/yr per mobilized emergency reservist), and dynamically reflects a saved
 * campaign state when provided.
 */
export function resolveGaramovDomainBannerStats(savedState = null) {
  const hasSavedMorale = Number.isFinite(Number(savedState?.logistics?.blackBanner?.morale));
  const troopMoralePct = hasSavedMorale
    ? Math.max(0, Math.min(100, Math.round(Number(savedState.logistics.blackBanner.morale))))
    : 94;

  const moraleBand = troopMoralePct >= 90
    ? 'Resolute'
    : troopMoralePct >= 75
      ? 'Steady'
      : troopMoralePct >= 55
        ? 'Strained'
        : 'Shaken';

  const moraleState = troopMoralePct >= 80
    ? 'high'
    : troopMoralePct >= 55
      ? 'warn'
      : 'critical';

  const spend = savedState?.economy?.spendingBreakdown || {};
  const blackBannerAnnualSM = Number.isFinite(Number(spend.blackBanner)) ? Math.max(0, Number(spend.blackBanner)) : 40000;
  const domainForcesAnnualSM = Number.isFinite(Number(spend.domainForces)) ? Math.max(0, Number(spend.domainForces)) : 26000;
  const reservistsCalled = Number.isFinite(Number(savedState?.logistics?.domainForces?.reservistsCalled))
    ? Math.max(0, Math.round(Number(savedState.logistics.domainForces.reservistsCalled)))
    : 0;
  const reservistAnnualSM = reservistsCalled * 12;

  const blackBannerWeeklySM = Math.round(blackBannerAnnualSM / 52);
  const domainForcesWeeklySM = Math.round(domainForcesAnnualSM / 52);
  const reservistWeeklySM = Math.round(reservistAnnualSM / 52);
  const weeklyUpkeepSM = Math.round((blackBannerAnnualSM + domainForcesAnnualSM + reservistAnnualSM) / 52);

  const hasSavedState = Boolean(hasSavedMorale || Number.isFinite(Number(spend.blackBanner)));
  const dayNum = hasSavedState ? Math.max(1, Math.round(Number(savedState?.meta?.totalDaysElapsed || 0)) + 1) : 1;

  const breakdownParts = [
    `${blackBannerWeeklySM.toLocaleString('en-US')} Banner`,
    `${domainForcesWeeklySM.toLocaleString('en-US')} Garrison`
  ];
  if (reservistWeeklySM > 0) {
    breakdownParts.push(`${reservistWeeklySM.toLocaleString('en-US')} Reservists`);
  }

  return {
    troopMoralePct,
    moraleBand,
    moraleState,
    troopMoraleLabel: `${troopMoralePct}% · ${moraleBand}`,
    blackBannerWeeklySM,
    domainForcesWeeklySM,
    reservistWeeklySM,
    weeklyUpkeepSM,
    weeklyUpkeepLabel: `${weeklyUpkeepSM.toLocaleString('en-US')} SM/wk`,
    weeklyUpkeepBreakdown: breakdownParts.join(' · '),
    sourceLabel: hasSavedState ? `Live Autosave · Day ${dayNum}` : 'Day 1 Canon Baseline'
  };
}

/**
 * Render an inline heraldic skirmish banner icon SVG (crossed blades + swallowtail
 * Black Banner war-pennon) for the Garamov Domain realm card in `.realm-strip`.
 */
export function renderSkirmishBannerIconSvg(spec = null) {
  const trim = escapeHtmlText(spec?.trim || '#e4c57f');
  const field = escapeHtmlText(spec?.field || '#141720');
  return `
    <svg class="realm-skirmish-banner-icon" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <circle cx="14" cy="14" r="12.6" fill="#0d111a" stroke="${trim}" stroke-opacity="0.72" stroke-width="1.15"/>
      <g class="skirmish-blade-left">
        <line x1="6.8" y1="21.2" x2="19.8" y2="7.4" stroke="#dde5ef" stroke-width="1.65" stroke-linecap="round"/>
        <line x1="7.8" y1="17.1" x2="11.4" y2="20.7" stroke="${trim}" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <g class="skirmish-blade-right">
        <line x1="21.2" y1="21.2" x2="8.2" y2="7.4" stroke="#c8d4e3" stroke-width="1.65" stroke-linecap="round"/>
        <line x1="20.2" y1="17.1" x2="16.6" y2="20.7" stroke="${trim}" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <g class="skirmish-pennon-cloth">
        <line x1="11.2" y1="5.2" x2="11.2" y2="22.8" stroke="${trim}" stroke-width="1.5" stroke-linecap="round"/>
        <polygon points="11.2,4 12.7,6.3 11.2,7.3 9.7,6.3" fill="#f7e7be"/>
        <path d="M11.6 7.4 L22.2 9.4 L19.1 12.1 L22.2 14.8 L11.6 16.6 Z" fill="${field}" stroke="${trim}" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M12.4 9.5 L19.6 10.7 L17.4 12.1 L19.6 13.5 L12.4 14.6 Z" fill="#9a2f32" opacity="0.82"/>
        <polygon points="15.4,10.7 16.8,12.1 15.4,13.5 14,12.1" fill="#f5de9c"/>
      </g>
    </svg>
  `.trim();
}

/**
 * Render an animated medieval hanging banner SVG crest for a minor barony or knightly order.
 */
export function renderMinorBannerSvg(spec) {
  const field = escapeHtmlText(spec?.field || '#1b202b');
  const fieldInner = escapeHtmlText(spec?.fieldInner || '#273042');
  const trim = escapeHtmlText(spec?.trim || '#d4b36e');
  const charge = spec?.chargeSvg || '<polygon points="18,14 23,21 18,28 13,21" fill="#e4c57f"/>';
  return `
    <svg class="realm-banner-svg realm-banner-svg--minor" viewBox="0 0 36 48" aria-hidden="true">
      <line x1="18" y1="2" x2="18" y2="9" stroke="${trim}" stroke-width="1.8" stroke-linecap="round"/>
      <polygon points="18,1 20.5,4.5 18,6 15.5,4.5" fill="#f1dfb2"/>
      <line x1="5" y1="7" x2="31" y2="7" stroke="${trim}" stroke-width="2" stroke-linecap="round"/>
      <path d="M7 8 H29 V43 L18 35 L7 43 Z" fill="${field}" stroke="${trim}" stroke-width="1.25"/>
      <path d="M10 10 H26 V37 L18 31 L10 37 Z" fill="${fieldInner}" opacity="0.76"/>
      ${charge}
    </svg>
  `.trim();
}

/**
 * Resolve rich interactive tooltip inspection metadata for any button in `.realm-strip`
 * (covers both the 8 major empires and all 12 minor baronies & knightly orders).
 */
export function buildRealmStripTooltipData(id, { polityById = new Map(), factionLore = {}, crestCharges = {}, savedState = null } = {}) {
  const minor = MINOR_BARONIES_AND_ORDERS.find(m => m.id === id);
  if (minor) {
    const militaryStats = minor.id === 'garamov_domain'
      ? resolveGaramovDomainBannerStats(savedState)
      : null;
    return {
      id: minor.id,
      name: minor.name,
      kind: minor.kind,
      blazon: minor.heraldicBlazon,
      seat: minor.seatName,
      leader: minor.leaderName,
      troopComposition: minor.troopComposition,
      dynasticHistory: minor.dynasticHistory,
      ...(militaryStats ? { militaryStats } : {}),
      actionHint: minor.factionTriggerId
        ? 'Click to open full Faction Dossier'
        : 'Click to inspect canonical entry in Lore Glossary'
    };
  }
  const pol = polityById.get(id);
  if (!pol) return null;
  const crest = crestCharges[id] || {};
  const lore = factionLore[id] || {};
  return {
    id: pol.id,
    name: pol.name,
    kind: pol.kind || 'Imperial Polity',
    blazon: crest.label || pol.emblem || pol.name,
    seat: pol.capitalName || 'Imperial Seat',
    leader: pol.rulerName || 'Sovereign',
    troopComposition: crest.troopComposition || `${lore.strengthLabel || `${Number(pol.standingArmy || 0).toLocaleString()} troops`} standing host.`,
    dynasticHistory: crest.dynasticHistory || lore.history || `${pol.rulerName} rules ${pol.name} from ${pol.capitalName}.`,
    actionHint: 'Click to inspect military bonuses, timeline & side-by-side comparison'
  };
}
