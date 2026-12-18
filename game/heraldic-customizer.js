/**
 * Pure-2D Heraldic Banner Customizer (game/heraldic-customizer.js)
 * Zero-dependency heraldic tincture palette, emblem charges, field divisions,
 * SVG preview renderer, and safe localStorage persistence for the Faction Selector Modal.
 */

export const HERALDIC_STORAGE_KEY = 'bw_heraldic_banner_customizer_v1';

export const HERALDIC_TINCTURES = Object.freeze([
  { id: 'obsidian', name: 'Obsidian Slate', hex: '#181d29' },
  { id: 'frost_steel', name: 'Frost Steel', hex: '#334866' },
  { id: 'crimson_ash', name: 'Crimson Ash', hex: '#8b2929' },
  { id: 'steppe_ochre', name: 'Steppe Ochre', hex: '#a87d34' },
  { id: 'alpine_azure', name: 'Alpine Azure', hex: '#284d7a' },
  { id: 'river_emerald', name: 'River Emerald', hex: '#235c4a' },
  { id: 'sea_indigo', name: 'Sea Indigo', hex: '#1d3c63' },
  { id: 'thorn_pine', name: 'Thornwald Pine', hex: '#244d33' },
  { id: 'lion_gold', name: 'Lion Gold', hex: '#d4b36e' },
  { id: 'silver_plate', name: 'Silver Plate', hex: '#dce4f2' },
  { id: 'ivory_bone', name: 'Ivory Parchment', hex: '#f0e4c8' },
  { id: 'wax_scarlet', name: 'Wax Scarlet', hex: '#b83c3c' },
  { id: 'iron_charcoal', name: 'Iron Charcoal', hex: '#0f131b' },
  { id: 'royal_burgundy', name: 'Valedorn Claret', hex: '#6e1f2d' }
]);

export const HERALDIC_DIVISIONS = Object.freeze([
  { id: 'solid', label: 'Solid Field' },
  { id: 'per_pale', label: 'Per Pale' },
  { id: 'per_fess', label: 'Per Fess' },
  { id: 'chevron', label: 'Chevron' },
  { id: 'bordure', label: 'Ornate Bordure' }
]);

export const HERALDIC_EMBLEMS = Object.freeze([
  {
    id: 'wolf',
    name: 'Blackthorne Wolf',
    houseHint: 'House Garamov',
    svg: '<path d="M60 40 L48 50 L44 43 L42 62 L51 74 L60 84 L69 74 L78 62 L76 43 L72 50 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.6" stroke-linejoin="round"/><circle cx="53" cy="59" r="2.2" fill="CURRENT_FIELD"/><circle cx="67" cy="59" r="2.2" fill="CURRENT_FIELD"/><path d="M55 70 L60 74 L65 70" fill="none" stroke="CURRENT_FIELD" stroke-width="1.8" stroke-linecap="round"/>'
  },
  {
    id: 'direwolf',
    name: 'Monolith Direwolf',
    houseHint: 'Garam Empire',
    svg: '<path d="M40 78 L46 44 L54 53 L60 39 L66 53 L74 44 L80 78 L60 88 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.6" stroke-linejoin="round"/><path d="M51 60 L56 62 L52 65 Z M69 60 L64 62 L68 65 Z" fill="CURRENT_FIELD"/><path d="M54 73 L60 77 L66 73" fill="none" stroke="CURRENT_FIELD" stroke-width="1.8" stroke-linecap="round"/>'
  },
  {
    id: 'phoenix',
    name: 'Phoenix & Quill',
    houseHint: 'Ashen Empire',
    svg: '<path d="M60 36 C54 44 49 52 38 56 C44 63 50 66 56 68 L52 86 L60 79 L68 86 L64 68 C70 66 76 63 82 56 C71 52 66 44 60 36 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5" stroke-linejoin="round"/><path d="M60 46 L60 75" stroke="CURRENT_FIELD" stroke-width="1.8" stroke-linecap="round"/>'
  },
  {
    id: 'sun_spear',
    name: 'Sun & Spear',
    houseHint: 'Eastern Steppe',
    svg: '<circle cx="60" cy="61" r="13" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5"/><path d="M60 33 L63 45 L57 45 Z M60 89 L60 74 M35 61 L44 61 M76 61 L85 61 M43 44 L49 50 M77 44 L71 50 M43 78 L49 72 M77 78 L71 72" stroke="CURRENT_CHARGE" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="61" r="5" fill="CURRENT_FIELD"/>'
  },
  {
    id: 'falcon',
    name: 'High-Pass Falcon',
    houseHint: 'Avarran Empire',
    svg: '<path d="M34 52 C44 46 53 47 60 54 C67 47 76 46 86 52 C78 60 70 63 65 65 L69 83 L60 77 L51 83 L55 65 C50 63 42 60 34 52 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5" stroke-linejoin="round"/><circle cx="60" cy="50" r="4" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.2"/>'
  },
  {
    id: 'trout',
    name: 'River Trout',
    houseHint: 'Ordel River Empire',
    svg: '<path d="M36 62 C44 49 62 46 75 56 L84 48 L82 62 L84 76 L75 68 C62 78 44 75 36 62 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5" stroke-linejoin="round"/><circle cx="47" cy="60" r="2.2" fill="CURRENT_FIELD"/><path d="M55 57 C59 60 59 64 55 67 M63 57 C67 60 67 64 63 67" fill="none" stroke="CURRENT_FIELD" stroke-width="1.6" stroke-linecap="round"/>'
  },
  {
    id: 'kraken',
    name: 'Deep-Sea Kraken',
    houseHint: 'Skeld Isles',
    svg: '<path d="M48 56 C48 43 72 43 72 56 C72 64 67 68 60 68 C53 68 48 64 48 56 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5"/><path d="M50 65 C43 72 41 79 44 85 M55 67 C52 75 51 81 53 87 M65 67 C68 75 69 81 67 87 M70 65 C77 72 79 79 76 85" fill="none" stroke="CURRENT_CHARGE" stroke-width="3" stroke-linecap="round"/><circle cx="55" cy="56" r="2.1" fill="CURRENT_FIELD"/><circle cx="65" cy="56" r="2.1" fill="CURRENT_FIELD"/>'
  },
  {
    id: 'stag',
    name: 'Thornwald Stag',
    houseHint: 'Thornwald Empire',
    svg: '<path d="M47 40 L51 50 L44 47 M73 40 L69 50 L76 47 M52 43 L55 53 M68 43 L65 53" fill="none" stroke="CURRENT_CHARGE" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 56 L60 51 L70 56 L67 74 L60 85 L53 74 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.5" stroke-linejoin="round"/><circle cx="56" cy="64" r="1.9" fill="CURRENT_FIELD"/><circle cx="64" cy="64" r="1.9" fill="CURRENT_FIELD"/>'
  },
  {
    id: 'lion_crown',
    name: 'Lion Crown',
    houseHint: 'High Throne of Valedorn',
    svg: '<path d="M38 74 L43 46 L52 58 L60 40 L68 58 L77 46 L82 74 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.6" stroke-linejoin="round"/><rect x="38" y="75" width="44" height="8" rx="2" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.4"/><circle cx="48" cy="79" r="1.8" fill="CURRENT_FIELD"/><circle cx="60" cy="79" r="2" fill="CURRENT_FIELD"/><circle cx="72" cy="79" r="1.8" fill="CURRENT_FIELD"/>'
  },
  {
    id: 'black_banner',
    name: 'Crossed Halberds',
    houseHint: 'The Black Banner',
    svg: '<path d="M41 85 L78 40 M79 85 L42 40" stroke="CURRENT_CHARGE" stroke-width="3.2" stroke-linecap="round"/><path d="M74 37 L85 43 L76 52 Z M46 37 L35 43 L44 52 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.2"/><rect x="54" y="55" width="12" height="16" rx="2" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.4"/>'
  },
  {
    id: 'scales',
    name: 'High Court Scales',
    houseHint: 'Garamov High Court',
    svg: '<path d="M60 39 L60 82 M42 49 L78 49 M48 82 L72 82" stroke="CURRENT_CHARGE" stroke-width="2.6" stroke-linecap="round"/><path d="M42 49 L36 65 L48 65 Z M78 49 L72 65 L84 65 Z" fill="none" stroke="CURRENT_CHARGE" stroke-width="1.8" stroke-linejoin="round"/><path d="M35 65 Q42 73 49 65 Z M71 65 Q78 73 85 65 Z" fill="CURRENT_CHARGE"/>'
  },
  {
    id: 'pillar',
    name: 'Survey Border Pillar',
    houseHint: '565 km Closed Frontier',
    svg: '<path d="M51 84 L54 45 L60 37 L66 45 L69 84 Z" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.6" stroke-linejoin="round"/><rect x="45" y="81" width="30" height="6" rx="1.5" fill="CURRENT_CHARGE" stroke="CURRENT_STROKE" stroke-width="1.3"/><path d="M56 54 L64 54 M56 62 L64 62 M56 70 L64 70" stroke="CURRENT_FIELD" stroke-width="1.8" stroke-linecap="round"/>'
  }
]);

const FACTION_DEFAULT_BANNERS = Object.freeze({
  garamov_domain: {
    fieldColor: '#181d29',
    secondaryColor: '#2c3547',
    trimColor: '#d4b36e',
    chargeColor: '#e9cf8f',
    emblemId: 'wolf',
    division: 'bordure'
  },
  garam: {
    fieldColor: '#253954',
    secondaryColor: '#162336',
    trimColor: '#c9d7ea',
    chargeColor: '#dce6f5',
    emblemId: 'direwolf',
    division: 'per_pale'
  },
  ashen: {
    fieldColor: '#6f1f22',
    secondaryColor: '#361317',
    trimColor: '#e0b768',
    chargeColor: '#f0cc7f',
    emblemId: 'phoenix',
    division: 'chevron'
  },
  steppe: {
    fieldColor: '#8f6425',
    secondaryColor: '#4c3214',
    trimColor: '#f0d592',
    chargeColor: '#fff0c4',
    emblemId: 'sun_spear',
    division: 'per_fess'
  },
  avarran: {
    fieldColor: '#26466d',
    secondaryColor: '#192f4a',
    trimColor: '#d5dfed',
    chargeColor: '#edf3fc',
    emblemId: 'falcon',
    division: 'chevron'
  },
  ordel: {
    fieldColor: '#1e5444',
    secondaryColor: '#13362c',
    trimColor: '#d8be7d',
    chargeColor: '#ece3c8',
    emblemId: 'trout',
    division: 'per_fess'
  },
  skeld: {
    fieldColor: '#1b395c',
    secondaryColor: '#0f2238',
    trimColor: '#9ec4e8',
    chargeColor: '#d7ebff',
    emblemId: 'kraken',
    division: 'per_pale'
  },
  thornwald: {
    fieldColor: '#214730',
    secondaryColor: '#132b1d',
    trimColor: '#d5b978',
    chargeColor: '#ebe0c0',
    emblemId: 'stag',
    division: 'bordure'
  },
  valedorn: {
    fieldColor: '#6e1f2d',
    secondaryColor: '#3e121a',
    trimColor: '#e4c171',
    chargeColor: '#fae09b',
    emblemId: 'lion_crown',
    division: 'bordure'
  }
});

const VALID_HEX_RE = /^#[0-9a-f]{6}$/i;
const VALID_EMBLEM_IDS = new Set(HERALDIC_EMBLEMS.map(e => e.id));
const VALID_DIVISION_IDS = new Set(HERALDIC_DIVISIONS.map(d => d.id));

export function sanitizeHexColor(value, fallback = '#181d29') {
  const raw = String(value || '').trim();
  return VALID_HEX_RE.test(raw) ? raw.toLowerCase() : fallback;
}

export function getDefaultBannerConfigForFaction(factionId) {
  const base = FACTION_DEFAULT_BANNERS[factionId] || FACTION_DEFAULT_BANNERS.garamov_domain;
  return { ...base };
}

export function normalizeBannerConfig(input, factionId = 'garamov_domain') {
  const def = getDefaultBannerConfigForFaction(factionId);
  if (!input || typeof input !== 'object') return def;
  return {
    fieldColor: sanitizeHexColor(input.fieldColor, def.fieldColor),
    secondaryColor: sanitizeHexColor(input.secondaryColor, def.secondaryColor),
    trimColor: sanitizeHexColor(input.trimColor, def.trimColor),
    chargeColor: sanitizeHexColor(input.chargeColor, def.chargeColor),
    emblemId: VALID_EMBLEM_IDS.has(input.emblemId) ? input.emblemId : def.emblemId,
    division: VALID_DIVISION_IDS.has(input.division) ? input.division : def.division
  };
}

export function swapBannerColors(config, mode = 'field_trim') {
  const c = normalizeBannerConfig(config);
  if (mode === 'field_charge') {
    return { ...c, fieldColor: c.chargeColor, chargeColor: c.fieldColor };
  }
  if (mode === 'field_secondary') {
    return { ...c, fieldColor: c.secondaryColor, secondaryColor: c.fieldColor };
  }
  return { ...c, fieldColor: c.trimColor, trimColor: c.fieldColor };
}

export function getTinctureLabel(hex) {
  const clean = sanitizeHexColor(hex, '').toLowerCase();
  const match = HERALDIC_TINCTURES.find(t => t.hex.toLowerCase() === clean);
  return match ? match.name : clean.toUpperCase();
}

export function buildBlazonSummary(config, factionName = 'House Garamov') {
  const c = normalizeBannerConfig(config);
  const emblem = HERALDIC_EMBLEMS.find(e => e.id === c.emblemId) || HERALDIC_EMBLEMS[0];
  const divLabel = HERALDIC_DIVISIONS.find(d => d.id === c.division)?.label || 'Solid Field';
  const fieldName = getTinctureLabel(c.fieldColor);
  const secName = getTinctureLabel(c.secondaryColor);
  const chargeName = getTinctureLabel(c.chargeColor);
  const trimName = getTinctureLabel(c.trimColor);
  const fieldDesc = c.division === 'solid'
    ? `${fieldName}`
    : `${divLabel} ${fieldName} & ${secName}`;
  return `${factionName}: ${fieldDesc}, bordered ${trimName}, charged with ${emblem.name} in ${chargeName}.`;
}

export function renderCustomHeraldicBannerSVG(config, options = {}) {
  const c = normalizeBannerConfig(config, options.factionId);
  const emblem = HERALDIC_EMBLEMS.find(e => e.id === c.emblemId) || HERALDIC_EMBLEMS[0];
  const uid = String(options.uid || `${c.emblemId}_${c.division}`).replace(/[^a-z0-9_-]/gi, '');
  const compact = Boolean(options.compact);
  const widthAttr = compact ? 'width="36" height="46"' : 'width="120" height="156"';
  const cls = options.className ? ` class="${String(options.className).replace(/[^a-z0-9 _-]/gi, '')}"` : '';

  let divisionOverlay = '';
  if (c.division === 'per_pale') {
    divisionOverlay = `<rect x="60" y="18" width="48" height="126" fill="${c.secondaryColor}" clip-path="url(#clip_${uid})"/>`;
  } else if (c.division === 'per_fess') {
    divisionOverlay = `<rect x="12" y="76" width="96" height="68" fill="${c.secondaryColor}" clip-path="url(#clip_${uid})"/>`;
  } else if (c.division === 'chevron') {
    divisionOverlay = `<path d="M12 104 L60 66 L108 104 L108 144 L12 144 Z" fill="${c.secondaryColor}" clip-path="url(#clip_${uid})"/>`;
  } else if (c.division === 'bordure') {
    divisionOverlay = `<path d="M24 27 H96 V100 L60 124 L24 100 Z" fill="none" stroke="${c.secondaryColor}" stroke-width="6" opacity="0.88"/>`;
  }

  const chargeMarkup = emblem.svg
    .replaceAll('CURRENT_CHARGE', c.chargeColor)
    .replaceAll('CURRENT_FIELD', c.fieldColor)
    .replaceAll('CURRENT_STROKE', '#0b0e14');

  return `<svg${cls} viewBox="0 0 120 156" ${widthAttr} role="img" aria-label="${emblem.name} heraldic banner">` +
    `<defs>` +
      `<clipPath id="clip_${uid}"><path d="M18 20 H102 V106 L60 138 L18 106 Z"/></clipPath>` +
      `<linearGradient id="sheen_${uid}" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>` +
        `<stop offset="48%" stop-color="#ffffff" stop-opacity="0.02"/>` +
        `<stop offset="100%" stop-color="#000000" stop-opacity="0.28"/>` +
      `</linearGradient>` +
    `</defs>` +
    `<rect x="10" y="11" width="100" height="6" rx="3" fill="${c.trimColor}" stroke="#0b0e14" stroke-width="1.2"/>` +
    `<circle cx="11" cy="14" r="4.2" fill="${c.trimColor}" stroke="#0b0e14" stroke-width="1.2"/>` +
    `<circle cx="109" cy="14" r="4.2" fill="${c.trimColor}" stroke="#0b0e14" stroke-width="1.2"/>` +
    `<path d="M18 20 H102 V106 L60 138 L18 106 Z" fill="${c.fieldColor}"/>` +
    divisionOverlay +
    `<path d="M18 20 H102 V106 L60 138 L18 106 Z" fill="url(#sheen_${uid})"/>` +
    `<path d="M18 20 H102 V106 L60 138 L18 106 Z" fill="none" stroke="${c.trimColor}" stroke-width="4.2" stroke-linejoin="round"/>` +
    `<path d="M23 25 H97 V103 L60 131 L23 103 Z" fill="none" stroke="${c.trimColor}" stroke-width="1" opacity="0.62"/>` +
    `<g transform="translate(0, 6)">${chargeMarkup}</g>` +
    `<path d="M52 136 L60 148 L68 136" fill="none" stroke="${c.trimColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
  `</svg>`;
}

export function loadBannerCustomizations(storage) {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    const raw = storage.getItem(HERALDIC_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    for (const [factionId, cfg] of Object.entries(parsed)) {
      if (cfg && typeof cfg === 'object') {
        out[factionId] = normalizeBannerConfig(cfg, factionId);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveBannerCustomizations(storage, map) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    const clean = {};
    for (const [factionId, cfg] of Object.entries(map || {})) {
      if (cfg && typeof cfg === 'object') {
        clean[factionId] = normalizeBannerConfig(cfg, factionId);
      }
    }
    storage.setItem(HERALDIC_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}
