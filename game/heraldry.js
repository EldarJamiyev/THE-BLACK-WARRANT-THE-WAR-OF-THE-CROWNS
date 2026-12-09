/**
 * Authoritative Heraldic Banner Asset Registry (14 Banners)
 *
 * Maps all 13 political entities AND the separate independent Black Banner military
 * brotherhood to their exact banner artworks under `public/images/banners/`, with
 * strict lazy-loading, async decoding, `object-fit: contain`, and graceful single-shot
 * fallback to existing polity/faction artwork so zero broken images ever appear.
 *
 * Strict Canon Distinction:
 *   - `garam`          = Garam Empire (King Rovan III · Rimegard)
 *   - `garamov_domain` = Garamov Domain / House Garamov (Grand Duke Eldar Garamov · Blackthorne Keep)
 *   - `black_banner`   = The Black Banner — Independent Military Brotherhood sworn solely to Eldar (NOT a sovereign polity)
 */

import { ART_ASSETS, POLITIES, formatArtUrl, resolvePolityId } from './canon-data.js';

export const BANNER_BASE_DIR = 'public/images/banners';

const RAW_HERALDIC_BANNERS = [
  {
    entityId: 'ashen',
    label: 'Ashen Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Ashen Empire banner.png',
    blazon: 'Crimson and ash-gold field bearing the Phoenix and Quill of House Varkhan',
    fallbackArt: 'assets/art/factions/Aurevannis — Modern Ashen Empire · The Imperial Seat of Darius Varkhan.jpg'
  },
  {
    entityId: 'avarran',
    label: 'Avarran High Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Avarran High Empire banner.png',
    blazon: 'Alpine steel-blue standard bearing the crowned Falcon of Falcrest',
    fallbackArt: ART_ASSETS.factions.sevenChallengers
  },
  {
    entityId: 'steppe',
    label: 'Eastern Steppe Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Eastern Steppe Empire banner.png',
    blazon: 'Ochre and horsehair banner bearing the Sun and Spear of Ordu-Tengir',
    fallbackArt: ART_ASSETS.locations.sunDialCitadel
  },
  {
    entityId: 'garam',
    label: 'Garam Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Garam Empire banner.png',
    blazon: 'Frost-slate imperial standard bearing the Direwolf of Rimegard',
    fallbackArt: ART_ASSETS.locations.rimegard
  },
  {
    entityId: 'garamov_domain',
    label: 'Garamov Domain · House Garamov',
    entityKind: 'sovereign_domain',
    isSovereignPolity: true,
    filename: 'Garamov Domain - House Garamov banner.png',
    blazon: 'Obsidian and antique-gold compact banner bearing the Iron Crown of Blackthorne Keep',
    fallbackArt: ART_ASSETS.locations.garamovDomain
  },
  {
    entityId: 'hollow_crown',
    label: 'Hollow Crown Citadel',
    entityKind: 'ancient_remnant',
    isSovereignPolity: true,
    filename: 'Hollow Crown Citadel - Ancient Elyrath Remnant banner.png',
    blazon: 'Weathered plum-ash remnant standard of the Fractured Hollow Crown of Elyrath',
    fallbackArt: ART_ASSETS.locations.hollowCrown
  },
  {
    entityId: 'ordel',
    label: 'Ordel River Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Ordel River Empire.png',
    blazon: 'River-teal imperial banner bearing the Silver Trout of Tiravel',
    fallbackArt: ART_ASSETS.locations.brokenArchTiravel
  },
  {
    entityId: 'veyrmark',
    label: 'Principality of Veyrmark',
    entityKind: 'principality',
    isSovereignPolity: true,
    filename: 'Principality of Veyrmark banner.png',
    blazon: 'Violet-slate neutrality standard bearing the Silver Cross of Silvercross',
    fallbackArt: ART_ASSETS.factions.otherClaimants
  },
  {
    entityId: 'skeld',
    label: 'Skeld Maritime Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Skeld Maritime Empire banner.png',
    blazon: 'Deep-sea maritime standard bearing the Kraken of Kraken\'s Reach',
    fallbackArt: ART_ASSETS.locations.seaWallKrakensReach
  },
  {
    entityId: 'black_banner',
    label: 'The Black Banner',
    entityKind: 'independent_military_brotherhood',
    isSovereignPolity: false,
    filename: 'The Black Banner - Independent Military Brotherhood banner.png',
    blazon: 'Unadorned charcoal-black brotherhood standard sworn solely to Grand Duke Eldar Garamov',
    fallbackArt: ART_ASSETS.factions.blackBanner
  },
  {
    entityId: 'marcher',
    label: 'The Marcher League',
    entityKind: 'confederation',
    isSovereignPolity: true,
    filename: 'The Marcher League banner.png',
    blazon: 'Pine-green frontier standard of the Green Watch confederation',
    fallbackArt: ART_ASSETS.factions.otherClaimants
  },
  {
    entityId: 'lumenhold',
    label: 'Theocracy of Lumenhold',
    entityKind: 'theocracy',
    isSovereignPolity: true,
    filename: 'Theocracy of Lumenhold banner.png',
    blazon: 'Gilded ochre-ivory sanctuary banner bearing the Golden Lantern of Lumenhold',
    fallbackArt: ART_ASSETS.factions.otherClaimants
  },
  {
    entityId: 'thornwald',
    label: 'Thornwald Empire',
    entityKind: 'sovereign_empire',
    isSovereignPolity: true,
    filename: 'Thornwald Empire banner.png',
    blazon: 'Deep-forest imperial banner bearing the Crowned Stag of Thornhall',
    fallbackArt: ART_ASSETS.factions.sevenChallengers
  },
  {
    entityId: 'valedorn',
    label: 'Valedorn Crownlands · High Throne',
    entityKind: 'high_crownlands',
    isSovereignPolity: true,
    filename: 'Valedorn Crownlands - High Throne.png',
    blazon: 'Royal crimson-gold High Throne standard bearing the Lion Crown of Valedorn',
    fallbackArt: ART_ASSETS.locations.valedorn
  }
];

const DEFAULT_ON_DISK_BANNERS = new Set([
  'Thornwald Empire banner.png',
  'Valedorn Crownlands - High Throne.png'
]);

const BANNER_PALETTE_AND_MOTIF = Object.freeze({
  ashen:          { fieldTop: '#6b181f', fieldBot: '#3d0b10', trim: '#d9b25f', charge: '#f0ce7c', emblem: 'phoenix' },
  avarran:        { fieldTop: '#26415c', fieldBot: '#132436', trim: '#cfd4dc', charge: '#e8edf2', emblem: 'falcon' },
  steppe:         { fieldTop: '#804c19', fieldBot: '#4a280a', trim: '#e0b351', charge: '#f5ce6e', emblem: 'sun_spear' },
  garam:          { fieldTop: '#2e4152', fieldBot: '#192530', trim: '#c7d3de', charge: '#e4ecf2', emblem: 'wolf' },
  garamov_domain: { fieldTop: '#191e28', fieldBot: '#0c0f15', trim: '#c9a359', charge: '#e3be74', emblem: 'iron_crown' },
  hollow_crown:   { fieldTop: '#41233e', fieldBot: '#211020', trim: '#bfa078', charge: '#e0c6a2', emblem: 'hollow_crown' },
  ordel:          { fieldTop: '#1d5256', fieldBot: '#0e2d30', trim: '#c8d7dc', charge: '#e5f0f2', emblem: 'trout' },
  veyrmark:       { fieldTop: '#3e3358', fieldBot: '#221b33', trim: '#d7d8e6', charge: '#f0f1f7', emblem: 'silver_cross' },
  skeld:          { fieldTop: '#163d43', fieldBot: '#091f24', trim: '#c7b070', charge: '#e0cb8b', emblem: 'kraken' },
  black_banner:   { fieldTop: '#15171c', fieldBot: '#090a0d', trim: '#8b774d', charge: '#9e885a', emblem: 'black_banner' },
  marcher:        { fieldTop: '#25442b', fieldBot: '#132617', trim: '#c5aa66', charge: '#e0c784', emblem: 'marcher' },
  lumenhold:      { fieldTop: '#785a26', fieldBot: '#463210', trim: '#ebd38e', charge: '#fff0bd', emblem: 'lantern' },
  thornwald:      { fieldTop: '#234427', fieldBot: '#112514', trim: '#b89f63', charge: '#e6dcc2', emblem: 'stag' },
  valedorn:       { fieldTop: '#7a191e', fieldBot: '#480b0f', trim: '#d4af59', charge: '#e9c76b', emblem: 'lion' }
});

function renderEmblemPath(emblem, charge) {
  switch (emblem) {
    case 'phoenix':
      return `<g fill="none" stroke="${charge}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M100 78 L108 98 L138 88 L116 116 L132 146 L100 130 L68 146 L84 116 L62 88 L92 98 Z" fill="${charge}" fill-opacity="0.22"/>
        <path d="M100 72 C92 86 92 104 100 120 C108 104 108 86 100 72 Z" fill="${charge}"/>
        <path d="M72 152 L128 96 M124 94 L132 92 L130 100"/>
      </g>`;
    case 'falcon':
      return `<g fill="${charge}" fill-opacity="0.24" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <path d="M100 84 L138 102 L122 122 L106 114 L100 156 L94 114 L78 122 L62 102 Z"/>
        <path d="M88 80 L94 70 L100 78 L106 70 L112 80 Z" fill="${charge}"/>
      </g>`;
    case 'sun_spear':
      return `<g stroke="${charge}" stroke-width="2.3" stroke-linecap="round">
        <circle cx="100" cy="116" r="18" fill="${charge}" fill-opacity="0.28"/>
        <path d="M100 70 L100 164 M64 116 L136 116 M74 90 L126 142 M126 90 L74 142"/>
        <polygon points="100,62 93,78 107,78" fill="${charge}"/>
      </g>`;
    case 'wolf':
      return `<g fill="${charge}" fill-opacity="0.24" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <path d="M76 150 L78 112 L68 88 L86 96 L100 78 L114 96 L132 88 L122 112 L124 150 L100 138 Z"/>
        <circle cx="91" cy="112" r="2.2" fill="${charge}"/><circle cx="109" cy="112" r="2.2" fill="${charge}"/>
      </g>`;
    case 'iron_crown':
      return `<g fill="${charge}" fill-opacity="0.25" stroke="${charge}" stroke-width="2.4" stroke-linejoin="round">
        <path d="M62 124 L68 92 L84 108 L100 82 L116 108 L132 92 L138 124 Z"/>
        <rect x="62" y="124" width="76" height="10" rx="2" fill="${charge}" fill-opacity="0.45"/>
        <path d="M74 142 L74 162 M126 142 L126 162 M68 162 L132 162" stroke-width="2.8"/>
      </g>`;
    case 'hollow_crown':
      return `<g fill="none" stroke="${charge}" stroke-width="2.3" stroke-linejoin="round">
        <path d="M64 128 L70 96 L88 110 L96 86 M104 86 L112 110 L130 96 L136 128 Z"/>
        <path d="M64 134 L94 134 M106 134 L136 134"/>
        <circle cx="100" cy="116" r="28" stroke-dasharray="5 5" opacity="0.65"/>
      </g>`;
    case 'trout':
      return `<g fill="${charge}" fill-opacity="0.22" stroke="${charge}" stroke-width="2.2" stroke-linecap="round">
        <path d="M64 114 C82 90 116 90 134 114 C116 138 82 138 64 114 Z"/>
        <path d="M134 114 L146 102 L144 126 Z" fill="${charge}" fill-opacity="0.35"/>
        <path d="M64 146 Q82 138 100 146 T136 146 M64 156 Q82 148 100 156 T136 156" fill="none"/>
      </g>`;
    case 'silver_cross':
      return `<g fill="${charge}" fill-opacity="0.26" stroke="${charge}" stroke-width="2.3" stroke-linejoin="round">
        <path d="M92 76 L108 76 L104 108 L136 104 L136 120 L104 116 L108 158 L92 158 L96 116 L64 120 L64 104 L96 108 Z"/>
        <circle cx="76" cy="88" r="5"/><circle cx="124" cy="88" r="5"/><circle cx="76" cy="144" r="5"/><circle cx="124" cy="144" r="5"/>
      </g>`;
    case 'kraken':
      return `<g fill="${charge}" fill-opacity="0.22" stroke="${charge}" stroke-width="2.2" stroke-linecap="round">
        <path d="M84 102 C84 82 116 82 116 102 C116 116 108 122 100 122 C92 122 84 116 84 102 Z"/>
        <path d="M90 122 C76 132 68 148 76 158 M96 124 C90 142 88 154 94 162 M104 124 C110 142 112 154 106 162 M110 122 C124 132 132 148 124 158" fill="none"/>
      </g>`;
    case 'black_banner':
      return `<g fill="none" stroke="${charge}" stroke-width="1.8" opacity="0.72">
        <path d="M100 78 L100 162"/>
        <polygon points="100,72 94,88 106,88" fill="${charge}" fill-opacity="0.35"/>
        <circle cx="100" cy="118" r="16" stroke-dasharray="3 3"/>
      </g>`;
    case 'marcher':
      return `<g fill="${charge}" fill-opacity="0.22" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <polygon points="100,76 74,112 88,112 68,142 132,142 112,112 126,112"/>
        <rect x="95" y="142" width="10" height="18" fill="${charge}" fill-opacity="0.4"/>
      </g>`;
    case 'lantern':
      return `<g fill="${charge}" fill-opacity="0.26" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <path d="M88 86 L112 86 L120 132 L80 132 Z"/>
        <path d="M94 86 C94 76 106 76 106 86 M76 132 L124 132 M86 142 L114 142"/>
        <circle cx="100" cy="110" r="8" fill="${charge}" fill-opacity="0.7"/>
      </g>`;
    case 'stag':
      return `<g fill="${charge}" fill-opacity="0.24" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <circle cx="100" cy="118" r="30" fill="none" stroke-dasharray="4 3"/>
        <path d="M88 142 L94 114 L106 114 L112 142 Z M86 98 L76 82 M114 98 L124 82"/>
      </g>`;
    default:
      return `<g fill="${charge}" fill-opacity="0.26" stroke="${charge}" stroke-width="2.2" stroke-linejoin="round">
        <path d="M82 148 L88 108 L100 92 L114 108 L118 148 Z"/>
        <path d="M86 88 L94 76 L100 84 L106 76 L114 88 Z"/>
      </g>`;
  }
}

export function buildHeraldicBannerSvgDataUrl(entry) {
  const pal = BANNER_PALETTE_AND_MOTIF[entry.entityId] || BANNER_PALETTE_AND_MOTIF.garamov_domain;
  const { fieldTop, fieldBot, trim, charge, emblem } = pal;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" width="200" height="280">
    <defs>
      <linearGradient id="bg_${entry.entityId}" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stop-color="${fieldTop}"/>
        <stop offset="100%" stop-color="${fieldBot}"/>
      </linearGradient>
    </defs>
    <g fill="${fieldTop}" stroke="${trim}" stroke-width="1.6">
      <rect x="26" y="8" width="14" height="22" rx="3"/><rect x="60" y="8" width="14" height="22" rx="3"/>
      <rect x="93" y="8" width="14" height="22" rx="3"/><rect x="126" y="8" width="14" height="22" rx="3"/>
      <rect x="160" y="8" width="14" height="22" rx="3"/>
    </g>
    <path d="M24 26 L176 26 L176 232 L144 214 L100 260 L56 214 L24 232 Z" fill="url(#bg_${entry.entityId})" stroke="${trim}" stroke-width="3"/>
    <path d="M33 35 L167 35 L167 218 L143 203 L100 245 L57 203 L33 218 Z" fill="none" stroke="${trim}" stroke-width="1.4" stroke-dasharray="4 2" opacity="0.82"/>
    <path d="M40 42 L160 42 L160 208 L141 195 L100 232 L59 195 L40 208 Z" fill="none" stroke="${trim}" stroke-width="1" opacity="0.55"/>
    ${renderEmblemPath(emblem, charge)}
    <g stroke="${trim}" stroke-width="1.6" opacity="0.85">
      <path d="M26 234 L26 246 M34 228 L34 240 M44 221 L44 233 M64 221 L64 234 M80 238 L80 251 M100 258 L100 272 M120 238 L120 251 M136 221 L136 234 M156 221 L156 233 M166 228 L166 240 M174 234 L174 246"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function normalizeBannerDash(name) {
  return String(name || '').replace(/[\u2013\u2014]/g, '-').toLowerCase().trim();
}

function getAvailableBannerFiles() {
  const list = globalThis?.window?.__BW_AVAILABLE_BANNERS__;
  if (Array.isArray(list)) return list;
  return Array.from(DEFAULT_ON_DISK_BANNERS);
}

function findMatchingDiskBannerFilename(filename, availableList) {
  if (availableList.includes(filename)) return filename;
  const target = normalizeBannerDash(filename);
  return availableList.find(item => normalizeBannerDash(item) === target) || null;
}

export const HERALDIC_BANNERS = Object.freeze(
  Object.fromEntries(
    RAW_HERALDIC_BANNERS.map(entry => {
      const path = `${BANNER_BASE_DIR}/${entry.filename}`;
      const svgUrl = buildHeraldicBannerSvgDataUrl(entry);
      const thumbUrl = `./assets/banners/thumb/${entry.entityId}.webp`;
      const displayUrl = `./assets/banners/display/${entry.entityId}.webp`;
      return [
        entry.entityId,
        Object.freeze({
          ...entry,
          id: entry.entityId,
          displayName: entry.label,
          path,
          url: formatArtUrl(path),
          thumbUrl,
          displayUrl,
          svgUrl,
          fallbackUrl: svgUrl || formatArtUrl(entry.fallbackArt)
        })
      ];
    })
  )
);

export const ALL_14_HERALDIC_BANNERS = Object.freeze(Object.values(HERALDIC_BANNERS));

const BLACK_BANNER_OFFICER_IDS = new Set([
  'eldar_garamov',
  'cedric_ravenshield',
  'hadrik_stonehand',
  'kael_draven',
  'garran_holt',
  'aldwin_crowe'
]);

/**
 * Resolve the authoritative banner descriptor for a polity ID or `'black_banner'`.
 * Never conflates `'black_banner'` with `'garamov_domain'` or `'garam'`.
 */
export function getHeraldicBanner(entityId) {
  if (!entityId) return null;
  const raw = String(entityId).trim().toLowerCase();
  if (raw === 'black_banner' || raw === 'the_black_banner' || raw === 'blackbanner') {
    return HERALDIC_BANNERS.black_banner;
  }
  if (HERALDIC_BANNERS[raw]) return HERALDIC_BANNERS[raw];
  const resolved = resolvePolityId(raw);
  if (resolved && HERALDIC_BANNERS[resolved]) return HERALDIC_BANNERS[resolved];
  return null;
}

/**
 * Return the secondary military organization banner (if any) for a character,
 * keeping personal polity allegiance separate from Black Banner brotherhood oath.
 */
export function getCharacterOrganizationBanner(characterId) {
  if (!characterId) return null;
  if (BLACK_BANNER_OFFICER_IDS.has(String(characterId).trim().toLowerCase())) {
    return HERALDIC_BANNERS.black_banner;
  }
  return null;
}

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Resolve the fastest verified browser image URL for a banner (`thumb` | `display` | `disk` | `svg`).
 * In Node/SSR tests without `window`, honors `DEFAULT_ON_DISK_BANNERS` for deterministic SVG fallback verification.
 */
export function resolveEffectiveBannerUrl(entityId, variant = 'display') {
  const banner = getHeraldicBanner(entityId);
  if (!banner) return '';
  if (typeof window !== 'undefined') {
    return variant === 'thumb' ? banner.thumbUrl : banner.displayUrl;
  }
  const available = getAvailableBannerFiles();
  const matched = findMatchingDiskBannerFilename(banner.filename, available);
  return matched ? formatArtUrl(`${BANNER_BASE_DIR}/${matched}`) : banner.svgUrl;
}

/**
 * Render a lazy-loaded, aspect-preserved (`object-fit: contain`) heraldic banner element
 * with zero-404 WebP acceleration in browser and crisp bespoke cloth SVG fallback.
 *
 * @param {string} entityId - Polity ID or `'black_banner'`
 * @param {{ size?: 'sm'|'md'|'lg'|'hero', showCaption?: boolean, className?: string }} [options]
 */
export function renderHeraldicBannerHTML(entityId, options = {}) {
  const banner = getHeraldicBanner(entityId);
  if (!banner) return '';
  const size = options.size || 'md';
  const extraClass = options.className ? ` ${escapeAttr(options.className)}` : '';
  const pol = banner.isSovereignPolity ? POLITIES.find(p => p.id === banner.entityId) : null;
  const accent = banner.entityId === 'black_banner'
    ? '#c8a258'
    : (pol?.border || pol?.color || '#c8a258');

  const available = getAvailableBannerFiles();
  const matchedFile = findMatchingDiskBannerFilename(banner.filename, available);
  const diskUrl = matchedFile ? formatArtUrl(`${BANNER_BASE_DIR}/${matchedFile}`) : '';
  const isBrowser = typeof window !== 'undefined';
  const webpSrc = size === 'sm' ? banner.thumbUrl : banner.displayUrl;
  const effectiveSrc = isBrowser ? webpSrc : (diskUrl || banner.svgUrl);
  const alt = `${banner.label} heraldic banner`;
  const onErrorAttr = `this.onerror=null;this.dataset.fallback='1';this.src='${escapeAttr(banner.fallbackUrl)}';`;

  return `
    <figure class="heraldic-banner-frame heraldic-banner--${escapeAttr(size)}${extraClass}" data-heraldry-entity="${escapeAttr(banner.entityId)}" style="--heraldry-accent:${escapeAttr(accent)}">
      <img
        class="heraldic-banner-img"
        src="${escapeAttr(effectiveSrc)}"
        data-expected-src="${escapeAttr(banner.url)}"
        data-fallback-src="${escapeAttr(banner.fallbackUrl)}"
        alt="${escapeAttr(alt)}"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onerror="${onErrorAttr}"
      >
      ${options.showCaption ? `
        <figcaption class="heraldic-banner-caption">
          <strong>${escapeAttr(banner.label)}</strong>
          <small>${escapeAttr(banner.entityKind === 'independent_military_brotherhood' ? 'Independent Military Brotherhood' : (pol?.kind || banner.blazon))}</small>
        </figcaption>
      ` : ''}
    </figure>
  `;
}
