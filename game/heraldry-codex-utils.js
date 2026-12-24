/**
 * Pure utilities for the Main Landing Page Header (Seven Rival Empires custom
 * heraldic badge emblems & animated coat-of-arms crests) and the Searchable
 * Historical Codex & Political Glossary Drawer (Seven Electors & House Garamov's
 * Closed Frontier Writs).
 *
 * Pure ES6, strictly 2D SVG/HTML helpers, zero runtime dependencies.
 */

import { TITLE_REPUTATION_REGISTRY } from './title-reputation-registry.js';
import {
  escapeHtmlText,
  highlightMatchingText,
  buildHighlightedExcerpt,
  matchesFullTextQuery
} from './lore-glossary-utils.js';

/**
 * Canonical heraldic specifications for all Seven Rival Living Empires
 * beneath the Continental Compact (Aurevannis is always Ashen Empire capital).
 */
export const RIVAL_EMPIRE_CRESTS = Object.freeze([
  {
    id: 'garam',
    polityId: 'garam',
    name: 'Garam Empire',
    shortName: 'Garam',
    capital: 'Rimegard',
    ruler: 'King Rovan III',
    emblemTitle: 'Direwolf',
    badgeTitle: 'Iron Wolf-Helm Badge',
    motto: 'Winter Keeps the Oath',
    blazon: 'Azure-Slate & Frost-Silver · Crowned Direwolf Rampant',
    strengthLabel: '26,000–32,000 Troops',
    summary: 'Northern frost-kingdom of Rimegard; austere heavy infantry and sworn winter shieldwalls watching both Valedorn and the closed mountain gates of House Garamov.',
    palette: Object.freeze({
      primary: '#192536',
      secondary: '#263a54',
      accent: '#d9e5f0',
      trim: '#d8b76c',
      gem: '#7aa9d6'
    }),
    coatChargeSvg: `
      <path d="M32 23 L41 29 L39 42 L32 49 L25 42 L23 29 Z" fill="#dbe6f2" stroke="#101822" stroke-width="1.2"/>
      <path d="M25.5 28.5 L23.5 22 L29 25.5 M38.5 28.5 L40.5 22 L35 25.5" fill="#f3dfae" stroke="#101822" stroke-width="0.9" stroke-linejoin="round"/>
      <polygon points="28.5,33.5 30.8,34.5 28.5,35.8" fill="#162231"/>
      <polygon points="35.5,33.5 33.2,34.5 35.5,35.8" fill="#162231"/>
      <path d="M29 41 L32 44.5 L35 41" fill="none" stroke="#162231" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M25 51 Q32 54.5 39 51" fill="none" stroke="#d8b76c" stroke-width="1.3" stroke-linecap="round"/>
    `.trim(),
    badgeEmblemSvg: `
      <polygon points="14,5.5 19.5,9.5 18.2,18.2 14,22.2 9.8,18.2 8.5,9.5" fill="#dbe6f2"/>
      <path d="M10.5 9 L9.4 5.2 L12.5 7.4 M17.5 9 L18.6 5.2 L15.5 7.4" stroke="#f3dfae" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="12.2" cy="12.5" r="0.9" fill="#192536"/><circle cx="15.8" cy="12.5" r="0.9" fill="#192536"/>
    `.trim()
  },
  {
    id: 'ashen',
    polityId: 'ashen',
    name: 'Ashen Empire',
    shortName: 'Ashen',
    capital: 'Aurevannis',
    ruler: 'Emperor Darius Varkhan',
    emblemTitle: 'Phoenix & Quill',
    badgeTitle: 'Aurevannis Quill-Laurel Badge',
    motto: 'Measure, Forge, Endure',
    blazon: 'Imperial Crimson & Gilt · Rising Phoenix Crossed by a Scholar’s Quill',
    strengthLabel: '46,000 Imperial Legion',
    summary: 'Seated at Aurevannis under Emperor Darius Varkhan; marries meticulous imperial archives, salaried quartermasters, and formidable siege foundries.',
    palette: Object.freeze({
      primary: '#4f151b',
      secondary: '#76212a',
      accent: '#f5c76b',
      trim: '#e6c478',
      gem: '#e0604c'
    }),
    coatChargeSvg: `
      <path d="M32 22 C37.5 25.5 43.5 31.5 40.5 39 C37 35.5 34.5 41 32 49 C29.5 41 27 35.5 23.5 39 C20.5 31.5 26.5 25.5 32 22 Z" fill="#f5c76b" stroke="#360c11" stroke-width="1.1"/>
      <path d="M22 33 C25 30 28 31 30 34 M42 33 C39 30 36 31 34 34" fill="none" stroke="#fff0c9" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="22.5" y1="47.5" x2="42.5" y2="26.5" stroke="#fff3d6" stroke-width="1.9" stroke-linecap="round"/>
      <polygon points="43.5,25.2 40.8,30.2 38.6,28" fill="#fff3d6"/>
    `.trim(),
    badgeEmblemSvg: `
      <path d="M14 5.5 C17.5 8 20.5 11.8 18.8 16.5 C16.6 14.5 15.2 17.5 14 22 C12.8 17.5 11.4 14.5 9.2 16.5 C7.5 11.8 10.5 8 14 5.5 Z" fill="#f5c76b"/>
      <line x1="9" y1="20.5" x2="19.5" y2="9.5" stroke="#fff3d6" stroke-width="1.6" stroke-linecap="round"/>
    `.trim()
  },
  {
    id: 'steppe',
    polityId: 'steppe',
    name: 'Eastern Steppe Empire',
    shortName: 'Steppe',
    capital: 'Ordu-Tengir',
    ruler: 'Great Khan Arslan Temur',
    emblemTitle: 'Sun & Spear',
    badgeTitle: 'Solar Tug-Standard Badge',
    motto: 'No Wall Holds the Wind',
    blazon: 'Burnished Ochre & Bronze · Radiant Steppe Sun Pierced by a War-Spear',
    strengthLabel: '19,000 Steppe Cavalry',
    summary: 'Confederated mobile clans radiating from seasonal Ordu-Tengir; supreme mounted archery, remount herds, and sweeping plain-road mobility.',
    palette: Object.freeze({
      primary: '#4a3110',
      secondary: '#724c19',
      accent: '#f5d276',
      trim: '#ecc979',
      gem: '#f0a642'
    }),
    coatChargeSvg: `
      <circle cx="32" cy="36" r="8.2" fill="#f5d276" stroke="#3c260b" stroke-width="1.1"/>
      <path d="M32 23.5 V26 M32 46 V48.5 M19.5 36 H22 M42 36 H44.5 M23.2 27.2 L25 29 M39 43 L40.8 44.8 M40.8 27.2 L39 29 M25 43 L23.2 44.8" stroke="#ffeab0" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="20.5" y1="48" x2="43.5" y2="24" stroke="#fff2d2" stroke-width="2" stroke-linecap="round"/>
      <polygon points="45.2,22.2 43.2,28.8 39,24.6" fill="#fff2d2"/>
    `.trim(),
    badgeEmblemSvg: `
      <circle cx="14" cy="14.5" r="4.6" fill="#f5d276" stroke="#fff0be" stroke-width="0.9"/>
      <line x1="7.5" y1="21" x2="20.5" y2="8" stroke="#fff3d4" stroke-width="1.6" stroke-linecap="round"/>
      <polygon points="21.5,7 20.2,11.2 17.4,8.4" fill="#fff3d4"/>
    `.trim()
  },
  {
    id: 'avarran',
    polityId: 'avarran',
    name: 'Avarran High Empire',
    shortName: 'Avarra',
    capital: 'Falcrest',
    ruler: 'Empress Yseld of Falcrest',
    emblemTitle: 'Falcon',
    badgeTitle: 'High-Pass Pinion Badge',
    motto: 'Above the Snowline',
    blazon: 'Granite Slate & Steel · Stooping Silver Falcon Above Mountain Chevrons',
    strengthLabel: '21,000 Mountain Troops',
    summary: 'Highland pass-fortresses anchored at Falcrest; unmatched defensive command of narrow alpine defiles and feudal pass-lord redoubts.',
    palette: Object.freeze({
      primary: '#262b38',
      secondary: '#3c4559',
      accent: '#ebe0c6',
      trim: '#d6bc82',
      gem: '#a3b4cc'
    }),
    coatChargeSvg: `
      <path d="M19 46 L27 36 L32 41 L37 35 L45 46 Z" fill="#1a1f29" stroke="#9aaac2" stroke-width="1"/>
      <path d="M32 22.5 L44 29.5 L37.5 33.5 L40 44.5 L32 39 L24 44.5 L26.5 33.5 L20 29.5 Z" fill="#ebe0c6" stroke="#181c24" stroke-width="1.1"/>
      <circle cx="32" cy="29" r="1.4" fill="#181c24"/>
    `.trim(),
    badgeEmblemSvg: `
      <path d="M14 6 L21.5 11.2 L17.4 13.6 L19 21 L14 17.5 L9 21 L10.6 13.6 L6.5 11.2 Z" fill="#ebe0c6"/>
    `.trim()
  },
  {
    id: 'ordel',
    polityId: 'ordel',
    name: 'Ordel River Empire',
    shortName: 'Ordel',
    capital: 'Tiravel',
    ruler: 'Archon-King Corvin Ordel',
    emblemTitle: 'Silver Trout',
    badgeTitle: 'Five-Mouths Key Badge',
    motto: 'Water Shapes the Crown',
    blazon: 'Deep River-Teal & Silver · Leaping Silver Trout Over Twin Golden Waves',
    strengthLabel: '24,000 River Levies',
    summary: 'Prosperous alluvial river empire ruled from Tiravel; dominates barge trade, bridge tolls, and fertile floodplains across the Five-Mouths.',
    palette: Object.freeze({
      primary: '#143630',
      secondary: '#1f544a',
      accent: '#bfe8de',
      trim: '#d9bc74',
      gem: '#5cc2aa'
    }),
    coatChargeSvg: `
      <path d="M20 35 C25 27 36 27 44 34 C36 42 25 42 20 35 Z" fill="#bfe8de" stroke="#0d2621" stroke-width="1.1"/>
      <polygon points="20.5,35 16,30.5 16,39.5" fill="#bfe8de" stroke="#0d2621" stroke-width="0.9"/>
      <circle cx="38.5" cy="33.5" r="1.3" fill="#0d2621"/>
      <path d="M19 44 Q25.5 40.5 32 44 T45 44" fill="none" stroke="#e5c87e" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M21 48.5 Q26.5 45.5 32 48.5 T43 48.5" fill="none" stroke="#8ed6c6" stroke-width="1.3" stroke-linecap="round"/>
    `.trim(),
    badgeEmblemSvg: `
      <path d="M7.5 13.5 C10.8 9 17 9 21 13.2 C17 17.5 10.8 17.5 7.5 13.5 Z" fill="#bfe8de"/>
      <polygon points="8,13.5 5.2,10.8 5.2,16.2" fill="#bfe8de"/>
      <path d="M7 19.5 Q14 17 21 19.5" fill="none" stroke="#e5c87e" stroke-width="1.4" stroke-linecap="round"/>
    `.trim()
  },
  {
    id: 'skeld',
    polityId: 'skeld',
    name: 'Skeld Maritime Empire',
    shortName: 'Skeld',
    capital: 'Kraken’s Reach',
    ruler: 'High Admiral-Queen Ysra Hald',
    emblemTitle: 'Kraken',
    badgeTitle: 'Sea-Wolf Anchor Badge',
    motto: 'Salt Pays No Tribute',
    blazon: 'Abyssal Navy & Sea-Silver · Crowned Kraken Over Crossed Boarding Harpoons',
    strengthLabel: '19,000 + 65 Warships',
    summary: 'Western archipelago thalassocracy commanding sea lanes, convoy escort squadrons, and 55–75 ocean-going warships from Kraken’s Reach.',
    palette: Object.freeze({
      primary: '#102138',
      secondary: '#1b385c',
      accent: '#9eceec',
      trim: '#d6ba78',
      gem: '#5ca9df'
    }),
    coatChargeSvg: `
      <ellipse cx="32" cy="30" rx="6.6" ry="7.4" fill="#9eceec" stroke="#0b1728" stroke-width="1.1"/>
      <circle cx="29.6" cy="30.5" r="1.2" fill="#0b1728"/><circle cx="34.4" cy="30.5" r="1.2" fill="#0b1728"/>
      <path d="M27 35.5 C23 41 20.5 45 22.5 49 M29.5 36.8 C27.5 42.5 26.8 46.5 28 50 M32 37.2 V50.5 M34.5 36.8 C36.5 42.5 37.2 46.5 36 50 M37 35.5 C41 41 43.5 45 41.5 49" fill="none" stroke="#9eceec" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M26 24.5 L29 21.5 L32 23.5 L35 21.5 L38 24.5" fill="none" stroke="#f0d38b" stroke-width="1.4" stroke-linecap="round"/>
    `.trim(),
    badgeEmblemSvg: `
      <ellipse cx="14" cy="11.2" rx="4.2" ry="4.6" fill="#9eceec"/>
      <path d="M10.8 14.5 C8.5 18 7.5 20.5 8.8 22.2 M14 15.8 V22.8 M17.2 14.5 C19.5 18 20.5 20.5 19.2 22.2" fill="none" stroke="#9eceec" stroke-width="1.6" stroke-linecap="round"/>
    `.trim()
  },
  {
    id: 'thornwald',
    polityId: 'thornwald',
    name: 'Thornwald Empire',
    shortName: 'Thornwald',
    capital: 'Thornhall',
    ruler: 'Empress Maelin Thornhart',
    emblemTitle: 'Stag',
    badgeTitle: 'Crowned Antler Badge',
    motto: 'Deep Roots Break Iron',
    blazon: 'Deep Forest-Green & Gold · Twelve-Point Golden Stag Head & Oak Wreath',
    strengthLabel: '27,000 Forest Rangers',
    summary: 'Vast timber-and-hearth empire ruled from Thornhall; unmatched woodland ambushes, longbow rangers, and fierce guest-right forest clans.',
    palette: Object.freeze({
      primary: '#18301c',
      secondary: '#264d2d',
      accent: '#e6d7ae',
      trim: '#d8be7c',
      gem: '#6db56e'
    }),
    coatChargeSvg: `
      <path d="M32 32.5 L36.5 39 L32 49.5 L27.5 39 Z" fill="#e6d7ae" stroke="#102113" stroke-width="1.1"/>
      <path d="M28.5 33 C23 29.5 21 25 23.5 21.5 M25.5 29 L20.5 27 M24.5 25 L20.5 22.5 M35.5 33 C41 29.5 43 25 40.5 21.5 M38.5 29 L43.5 27 M39.5 25 L43.5 22.5" fill="none" stroke="#f5dfa2" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="30.2" cy="38.5" r="1" fill="#102113"/><circle cx="33.8" cy="38.5" r="1" fill="#102113"/>
    `.trim(),
    badgeEmblemSvg: `
      <path d="M14 13 L16.8 17.2 L14 22.5 L11.2 17.2 Z" fill="#e6d7ae"/>
      <path d="M12 13.5 C8.8 11.5 7.8 9 9.2 6.8 M10 11 L7.2 9.8 M16 13.5 C19.2 11.5 20.2 9 18.8 6.8 M18 11 L20.8 9.8" fill="none" stroke="#f5dfa2" stroke-width="1.4" stroke-linecap="round"/>
    `.trim()
  }
]);

/**
 * Render an animated medieval coat-of-arms SVG escutcheon with imperial coronet,
 * heraldic mantling, quartered field, and custom empire charge.
 */
export function renderRivalEmpireCoatOfArmsSvg(spec) {
  const p = spec?.palette || {};
  const primary = escapeHtmlText(p.primary || '#1c2433');
  const secondary = escapeHtmlText(p.secondary || '#2c3b52');
  const trim = escapeHtmlText(p.trim || '#d8b76c');
  const gem = escapeHtmlText(p.gem || '#f0d38b');
  const charge = spec?.coatChargeSvg || '<polygon points="32,26 39,36 32,46 25,36" fill="#e6c478"/>';
  return `
    <svg class="rival-coa-svg" viewBox="0 0 64 76" aria-hidden="true">
      <!-- Heraldic Mantling -->
      <path d="M12 22 C6 28 7 40 12 46 C9 41 11 33 15 29 Z" fill="${secondary}" stroke="${trim}" stroke-width="0.9" opacity="0.82"/>
      <path d="M52 22 C58 28 57 40 52 46 C55 41 53 33 49 29 Z" fill="${secondary}" stroke="${trim}" stroke-width="0.9" opacity="0.82"/>
      <!-- Imperial Coronet -->
      <path d="M20 15.5 L22 7.5 L27.2 11.8 L32 5 L36.8 11.8 L42 7.5 L44 15.5 Z" fill="${trim}" stroke="#120f0b" stroke-width="0.9" stroke-linejoin="round"/>
      <rect x="20" y="15.5" width="24" height="3.2" rx="1.2" fill="#f4dfa8" stroke="#120f0b" stroke-width="0.7"/>
      <circle cx="32" cy="17.1" r="1.15" fill="${gem}"/>
      <circle cx="25.5" cy="17.1" r="0.95" fill="${primary}"/>
      <circle cx="38.5" cy="17.1" r="0.95" fill="${primary}"/>
      <!-- Heater Escutcheon Shield -->
      <path d="M13 20 H51 V44 C51 56.5 42.5 65.5 32 71 C21.5 65.5 13 56.5 13 44 Z" fill="${primary}" stroke="${trim}" stroke-width="2"/>
      <!-- Quartered Heraldic Field -->
      <path d="M16 23 H32 V44 H16 Z" fill="${secondary}" opacity="0.56"/>
      <path d="M32 44 H48 C48 53.5 41 61 32 66.2 Z" fill="${secondary}" opacity="0.56"/>
      <path d="M16 23 H48 V44 C48 54.4 40.8 62.2 32 67.1 C23.2 62.2 16 54.4 16 44 Z" fill="none" stroke="${trim}" stroke-width="0.9" opacity="0.72"/>
      <!-- Animated Crest Shimmer Band -->
      <path class="rival-coa-sheen" d="M15 21 L29 21 L18 59 L14 52 Z" fill="#ffffff" opacity="0.1"/>
      <!-- Central Imperial Charge -->
      <g class="rival-coa-charge">${charge}</g>
    </svg>
  `.trim();
}

/**
 * Render a compact custom heraldic badge emblem medallion SVG for each rival empire.
 */
export function renderRivalEmpireBadgeSvg(spec) {
  const p = spec?.palette || {};
  const primary = escapeHtmlText(p.primary || '#1c2433');
  const secondary = escapeHtmlText(p.secondary || '#2c3b52');
  const trim = escapeHtmlText(p.trim || '#d8b76c');
  const emblem = spec?.badgeEmblemSvg || '<circle cx="14" cy="14" r="5" fill="#e6c478"/>';
  return `
    <svg class="rival-badge-svg" viewBox="0 0 28 28" aria-hidden="true">
      <polygon points="14,1.5 22.8,5.2 26.5,14 22.8,22.8 14,26.5 5.2,22.8 1.5,14 5.2,5.2" fill="${primary}" stroke="${trim}" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="9.6" fill="${secondary}" opacity="0.62" stroke="${trim}" stroke-width="0.7"/>
      ${emblem}
    </svg>
  `.trim();
}

const ELECTOR_DOSSIER_NOTES = Object.freeze({
  church_first_light: {
    blazon: 'Ivory & Gold · Radiant First-Light Lantern',
    constitutionalRole: 'Spiritual Elector and custodian of coronation vows in Valedorn’s Cathedral of First Light.',
    dossier: 'Pontiff-King Aurelian IX guards canonical legitimacy without wielding supernatural magic. Church support hinges on lawful succession, protection of pilgrimage roads, and restraint from sacrilege or wanton civil destruction.'
  },
  western_houses: {
    blazon: 'Crimson & Silver · Twin Lion-Ramparts',
    constitutionalRole: 'Voice of the landed western baronage and knightly tenures stretching toward the coastal plains.',
    dossier: 'Lord Cedric Ashbourne leads conservative landed magnates who fear both imperial encroachment from Aurevannis and radical urban concessions in Valedorn’s lower wards.'
  },
  northern_marches: {
    blazon: 'Pine & Granite · Stone Watchtower & Three Shields',
    constitutionalRole: 'Elector of the northern frontier marches guarding mountain passes, flood-dikes, and the Monolith.',
    dossier: 'Marquess Valric Thornwall holds the warmest Day 1 affinity toward Grand Duke Eldar Garamov (64% starting support) due to shared winter defence, border discipline, and mutual distrust of court intrigue.'
  },
  goldmere_elector: {
    blazon: 'Harvest Gold · Bound Sheaf & Weigh-Tower',
    constitutionalRole: 'Custodian of the continental granary ledgers and audited winter food shipments.',
    dossier: 'Countess Elsbeth of Goldmere weighs claimants by grain contracts, road security, and honest silver coinage. Her supply convoys determine whether northern fortresses outlast late-winter scarcity.'
  },
  veyrmark_elector: {
    blazon: 'Imperial Indigo · Silver Cross & Chancery Scales',
    constitutionalRole: 'Keeper of the Veyrmark Neutrality Statute, Continental Compact ledgers, and wartime Occupation Law.',
    dossier: 'Grand Duke Othmar of Silvercross refuses secret factional bargains that violate sealed treaties. Veyrmark’s electoral vote follows strict adherence to lawful occupation rules and ratified peace conferences.'
  },
  ironvale_elector: {
    blazon: 'Forged Iron · Glowing Anvil & Crossed Picks',
    constitutionalRole: 'Electoral mining barony governing anthracite coal, smelted steel, and heavy fortress iron.',
    dossier: 'Lord Oswin Ironholt balances House Garamov’s long-standing steel and plate contracts against Valedorn customs tariffs. Reliable trade corridors and frontier stability win Ironvale’s counter-seal.'
  },
  chartered_cities: {
    blazon: 'Guild Gold · Twin Keys & Ledger Scales',
    constitutionalRole: 'Collective vote of Valedorn’s guild halls, weighhouses, customs courts, and chartered burgesses.',
    dossier: 'Magister Lysa Quill speaks for urban merchants, bankers, and dock-ward councils who demand predictable silver minting, open river bridges, and protection from arbitrary wartime requisitions.'
  }
});

/**
 * Build structured, full-text searchable Historical Codex & Political Glossary entries
 * covering (1) the Seven Electors & 4-of-7 Conclave Quorum, (2) House Garamov's Closed
 * Frontier Writs (18,240 km², 565.0 km across 7 sectors, 121 pillars, 387 cairns, 31
 * watch stations, 14 gateways, Written Entry Warrant & Frostgate protocol), and
 * (3) the Political & Constitutional Glossary.
 */
export function buildHistoricalCodexEntries({ electors = [], surveySectors = [], polities = [] } = {}) {
  const entries = [];
  const electorList = Array.isArray(electors) ? electors : [];
  const sectorList = Array.isArray(surveySectors) ? surveySectors : [];
  const polityMap = new Map((Array.isArray(polities) ? polities : []).map(p => [p.id, p]));

  // 1. SEVEN ELECTORS — Conclave Statute + all 7 Electoral Seats
  entries.push({
    id: 'codex_electors_quorum_statute',
    category: 'electors',
    categoryLabel: 'Seven Electors',
    code: 'CONCLAVE STATUTE',
    title: 'Electoral Conclave of the High Throne (4 of 7 Quorum)',
    subtitle: 'Valedorn Lion Square · Interregnum Succession Law',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    summary: 'No claimant gains lawful continental recognition as High Sovereign until at least four of the Seven Electors affix their counter-seals in Valedorn.',
    body: [
      'When King Aldric III dies on Campaign Day 1 (Late Autumn · 06:00 Dawn Watch), the Lion Crown of Valedorn enters formal Interregnum. Under the Continental Compact, military force or capital occupation alone cannot confer valid title to the High Throne.',
      'A claimant must secure at least 4 of 7 sworn Electoral votes ratified before the Conclave in Lion Square and attested at the Cathedral of First Light. Grand Duke Eldar Garamov begins Campaign Day 1 at Blackthorne Keep—not at Valedorn—and enters the succession crisis with 200 active Black Banner veterans on duty while awaiting courier dispatches from the capital.'
    ].join('\n\n'),
    metaPairs: [
      ['Quorum Required', '4 of 7 Sworn Electors'],
      ['Conclave Seat', 'Valedorn · Lion Square & Cathedral of First Light'],
      ['Day 1 Opening', 'Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)'],
      ['Eldar Starting Seat', 'Blackthorne Keep (Not Automatically at Valedorn)']
    ]
  });

  electorList.forEach((el, index) => {
    const notes = ELECTOR_DOSSIER_NOTES[el.id] || {};
    const leaningLabel = el.leaning === 'undecided'
      ? 'Undecided (Swing Elector)'
      : String(el.leaning || 'undecided').replace(/_/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
    entries.push({
      id: `codex_elector_${el.id}`,
      category: 'electors',
      categoryLabel: 'Seven Electors',
      code: `ELECTOR ${index + 1}/7`,
      title: el.name,
      subtitle: `${el.holder} · Starting Eldar Support ${el.eldarSupport}%`,
      polityId: el.seatId === 'lumenhold' ? 'lumenhold' : el.seatId === 'silvercross' ? 'veyrmark' : el.seatId === 'the_monolith' ? 'marcher' : 'valedorn',
      locationId: el.seatId || 'valedorn_city',
      summary: notes.constitutionalRole || `${el.holder} casts one of the seven decisive votes for the High Throne of Valedorn.`,
      body: [
        notes.dossier || `${el.holder} holds the electoral charter of ${el.name}.`,
        `Registered Holder: ${el.holder}. Day 1 Conclave Posture: ${leaningLabel}. Initial support for Grand Duke Eldar Garamov stands at ${el.eldarSupport}%. Securing 4 of 7 Electors is required to ratify High Throne recognition under the Continental Compact.`
      ].join('\n\n'),
      metaPairs: [
        ['Electoral Seat', `${index + 1} of 7`],
        ['Current Holder', el.holder],
        ['Day 1 Leaning', leaningLabel],
        ['Eldar Support', `${el.eldarSupport}%`],
        ['Heraldic Blazon', notes.blazon || 'Compact Electoral Seal']
      ]
    });
  });

  // 2. HOUSE GARAMOV CLOSED FRONTIER WRITS
  const totalKm = sectorList.length
    ? Math.round(sectorList.reduce((acc, s) => acc + Number(s.lengthKm || 0), 0) * 10) / 10
    : 565.0;
  const totalPillars = sectorList.length
    ? sectorList.reduce((acc, s) => acc + Number(s.pillarCount || 0), 0)
    : 121;
  const totalCairns = sectorList.length
    ? sectorList.reduce((acc, s) => acc + Number(s.cairnCount || 0), 0)
    : 387;

  const sectorLines = sectorList.length
    ? sectorList.map((s, idx) => `${idx + 1}. ${s.sector} — ${Number(s.lengthKm).toFixed(1)} km · Pillars ${s.pillars} (${s.pillarCount}) · Cairns ${s.cairns} (${s.cairnCount}) · ${s.notes}`).join('\n')
    : '1. Crown of Night (126.4 km) · 2. Graveglass Wall (81.6 km) · 3. Frostwall (105.2 km) · 4. Frostgate Watershed (62.8 km) · 5. Blackfang Ridge (74.3 km) · 6. Wolf’s Teeth (53.6 km) · 7. Widow’s Wall (61.1 km)';

  entries.push({
    id: 'codex_writ_great_survey',
    category: 'frontier_writs',
    categoryLabel: 'Closed Frontier Writs',
    code: 'WRIT I · CADASTRE',
    title: 'Great Survey of the Garamov Domain (18,240 km² · 565.0 km)',
    subtitle: '121 Boundary Pillars · 387 Cairns · 31 Watch Stations · 31,600 Residents',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    summary: 'Authoritative border cadastre fixing House Garamov’s 18,240 km² sovereign enclave and 565.0 km closed mountain perimeter across 7 surveyed sectors.',
    body: [
      `House Garamov holds legally recognized enclave sovereignty over 18,240 km² sheltering 31,600 residents across 10 census strata (5 towns, 18 villages, 12 hamlets), walled by a ${totalKm.toFixed(1)} km Closed Frontier anchored by ${totalPillars} carved stone boundary pillars (P-001–P-121), ${totalCairns} trail cairns, 7 forts, 31 watch stations, and 14 gateways (G-01–G-14).`,
      `Complete Seven-Sector Survey Roll:\n${sectorLines}`
    ].join('\n\n'),
    metaPairs: [
      ['Surveyed Area', '18,240 km² (31,600 Residents · 10 POP Strata)'],
      ['Closed Perimeter', `${totalKm.toFixed(1)} km across 7 Mountain Sectors`],
      ['Boundary Markers', `${totalPillars} Pillars (P-001–P-121) · ${totalCairns} Cairns`],
      ['Fortifications', '7 Forts · 31 Watch Stations · 14 Gateways']
    ]
  });

  entries.push({
    id: 'codex_writ_entry_warrant',
    category: 'frontier_writs',
    categoryLabel: 'Closed Frontier Writs',
    code: 'WRIT II · ENTRY LAW',
    title: 'Written Entry Warrant & Frostgate Exchange Protocol',
    subtitle: 'Frostgate Watershed · P-068–P-080 · Sovereign Border Exclusion',
    polityId: 'garamov_domain',
    locationId: 'frostgate',
    summary: 'No foreign sovereign, imperial marshal, or Garam levy may cross the 565.0 km boundary without Grand Duke Eldar Garamov’s written entry warrant.',
    body: [
      'Under the Closed Frontier Writ, unescorted foreign crossing of any Garamov boundary pillar (P-001–P-121) constitutes a formal breach of Compact enclave sovereignty. Even King Rovan III of the Garam Empire and envoys of the Lion Crown must present a counter-sealed Written Entry Warrant signed by Grand Duke Eldar Garamov—or by Grand Duchess Aliya Jamiyeva under the Standing Regency Writ.',
      'All routine diplomacy and trade are quarantined outside the inner passes: foreign ambassadors are received at Frostgate Outer Hall, while grain, salt, anthracite, and timber shipments clear inspection and customs weighing at Frostgate Exchange Yard.'
    ].join('\n\n'),
    metaPairs: [
      ['Legal Authority', 'Written Entry Warrant Signed by House Garamov'],
      ['Diplomatic Venue', 'Frostgate Outer Hall (Outside Inner Perimeter)'],
      ['Trade Clearing', 'Frostgate Exchange Yard (Audited Weighhouse)'],
      ['Sector Anchor', 'Frostgate Watershed (62.8 km · P-068–P-080 · 42 Cairns)']
    ]
  });

  entries.push({
    id: 'codex_writ_widows_notch',
    category: 'frontier_writs',
    categoryLabel: 'Closed Frontier Writs',
    code: 'WRIT III · SEAL ORDER',
    title: 'Closure Writ of Widow’s Notch Track (19 km · Pillar P-116)',
    subtitle: 'Widow’s Wall (61.1 km) · Permanently Sealed Western Pass',
    polityId: 'garamov_domain',
    locationId: 'widows_notch',
    summary: 'Permanently seals the 19 km Widow’s Notch mountain track along Widow’s Wall following the First Incursion and the Age-24 relief battle at Pillar P-116.',
    body: [
      'Running 61.1 km along the western cliffs from Pillar P-108 to Pillar P-121 (37 cairns), Widow’s Wall guards the choked 19 km Widow’s Notch Track facing the unmapped scree beyond the northern culverts. After five relay stations vanished during the First Confirmed Incursion prior to Eldar Garamov’s birth, House Garamov masonry-choked the track under permanent Closure Writ.',
      'When Eldar was twenty-four, two Black Banner field companies relieved Widow’s Notch Sealfort at Pillar P-116 and rescued fourteen Wardens. Traffic along Widow’s Notch remains strictly forbidden to caravans and foreign scouts alike.'
    ].join('\n\n'),
    metaPairs: [
      ['Sector Length', '61.1 km (Widow’s Wall · P-108–P-121 · 37 Cairns)'],
      ['Sealed Track', 'Widow’s Notch Track (19 km · Permanently Closed)'],
      ['Key Marker', 'Pillar P-116 & Widow’s Notch Sealfort'],
      ['Garrison Rule', 'Shoot-on-Sight Unauthorized Entry Beyond Outer Cairns']
    ]
  });

  entries.push({
    id: 'codex_writ_black_warrant_regency',
    category: 'frontier_writs',
    categoryLabel: 'Closed Frontier Writs',
    code: 'WRIT IV · REGENCY',
    title: 'The Black Warrant, Standing Regency Writ & Banner Charter',
    subtitle: 'House Garamov Autonomy · 200 Active / 1,000 Sworn Black Banner',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    summary: 'Separates House Garamov from the Garam Empire, vests 14-day civil regency in Aliya Jamiyeva, and places Black Banner operational continuity under Cedric Ravenshield.',
    body: [
      'The Black Warrant establishes House Garamov’s autonomous northern sovereignty beneath Night’s Crown (5,460 m), legally distinct from both King Rovan III’s Garam Empire and ordinary feudal vassalage. The 1,000-strong Black Banner Brotherhood (200 active central cadre on Day 1 at Blackthorne Keep plus five 160-strong field companies) is an independent sworn order—never an imperial regiment.',
      'To prevent decapitation chaos during winter campaigns or Valedorn summons, the Standing Regency Writ vests automatic civil authority in Grand Duchess Aliya Jamiyeva if Grand Duke Eldar Garamov is incapacitated or unreachable for 14 days, while the Command Continuity Charter empowers Second-in-Command Cedric Ravenshield to preserve Black Banner deployment discipline without altering hereditary succession.'
    ].join('\n\n'),
    metaPairs: [
      ['Civil Regency', 'Grand Duchess Aliya Jamiyeva (14-Day Trigger)'],
      ['Banner Continuity', 'Cedric Ravenshield (Command Continuity Charter)'],
      ['Day 1 Force', '200 Active Black Banner · 1,000 Sworn · 700 Wardens'],
      ['Peak Elevation', 'Night’s Crown (5,460 m · Crown of Night Sector)']
    ]
  });

  // Add individual sector survey cards so searching any sector name or pillar code gives direct hits
  sectorList.forEach((sec, idx) => {
    entries.push({
      id: `codex_sector_${idx + 1}`,
      category: 'frontier_writs',
      categoryLabel: 'Closed Frontier Writs',
      code: `SECTOR ${idx + 1}/7`,
      title: `Frontier Sector ${idx + 1}: ${sec.sector} (${Number(sec.lengthKm).toFixed(1)} km)`,
      subtitle: `Pillars ${sec.pillars} · Cairns ${sec.cairns}`,
      polityId: 'garamov_domain',
      locationId: sec.sector.toLowerCase().includes('frostgate') ? 'frostgate' : sec.sector.toLowerCase().includes('widow') ? 'widows_notch' : 'blackthorne_keep',
      summary: `${Number(sec.lengthKm).toFixed(1)} km Closed Frontier sector marked by ${sec.pillarCount} carved pillars (${sec.pillars}) and ${sec.cairnCount} stone cairns (${sec.cairns}).`,
      body: `Surveyed as Sector ${idx + 1} of 7 in the Great Survey of the Garamov Domain (total 565.0 km perimeter, 18,240 km² area). Terrain & Garrison Brief: ${sec.notes}. All patrol logs, winter snow-marker repairs, and warrant inspections along ${sec.pillars} report to Blackthorne Keep’s frontier chancery.`,
      metaPairs: [
        ['Sector Span', `${Number(sec.lengthKm).toFixed(1)} km of 565.0 km Total`],
        ['Boundary Pillars', `${sec.pillars} (${sec.pillarCount} Pillars)`],
        ['Stone Cairns', `${sec.cairns} (${sec.cairnCount} Cairns)`],
        ['Strategic Notes', sec.notes]
      ]
    });
  });

  // 3. POLITICAL & CONSTITUTIONAL GLOSSARY
  const livingEmpireList = RIVAL_EMPIRE_CRESTS.map(c => {
    const pol = polityMap.get(c.polityId);
    const cap = pol?.capitalName || c.capital;
    return `${c.name} (${cap} · ${c.emblemTitle})`;
  }).join('; ');

  const glossaryTerms = [
    {
      id: 'codex_gloss_continental_compact',
      code: 'CONSTITUTIONAL LAW',
      title: 'The Continental Compact',
      subtitle: 'Supreme Treaty Framework Beneath the Lion Crown',
      polityId: 'valedorn',
      locationId: 'valedorn_city',
      summary: 'Multilateral treaty uniting the High Throne of Valedorn, the Seven Living Empires, and protected enclaves such as House Garamov under sealed reciprocal law.',
      body: `The Continental Compact binds the Seven Living Empires—${livingEmpireList}—alongside protected Compact polities without abolishing their local crowns or legal registries. Its core statutes include the Interregnum Protocol, the Veyrmark Neutrality Statute, the Oath of Safe Conduct, and the Continental Law of Occupation.`,
      metaPairs: [
        ['High Capital', 'Valedorn (Lion Crown)'],
        ['Member Empires', '7 Living Empires + Sovereign Compact Enclaves'],
        ['Archival Guardian', 'Silvercross Chancery (Veyrmark)']
      ]
    },
    {
      id: 'codex_gloss_occupation_law',
      code: 'WAR & DIPLOMACY',
      title: 'Law of Occupation vs. Legal Sovereignty',
      subtitle: 'Silvercross Statute · No Unilateral Annexation',
      polityId: 'veyrmark',
      locationId: 'silvercross',
      summary: 'Distinguishes temporary wartime military occupation (controllerId) from permanent legal ownership (legalOwnerId), requiring a ratified Peace Settlement to transfer title.',
      body: 'In both canon law and campaign state, seizing a castle or town after a siege establishes temporary military occupation: the occupier gains forward supply access and pays garrison upkeep, while permanent civic charters remain blocked and legal ownership stays with the original realm. Only a formally ratified Peace Settlement transfers legal sovereignty, reverts non-ceded holdings, and enforces a binding truce.',
      metaPairs: [
        ['Temporary Control', 'Military Occupation (Diagonal Map Hatching)'],
        ['Permanent Transfer', 'Ratified Peace Conference Required'],
        ['Non-Ceded Holdings', 'Automatically Revert at Peace Ratification']
      ]
    },
    {
      id: 'codex_gloss_interregnum',
      code: 'SUCCESSION LAW',
      title: 'Interregnum Protocol & Dawn Watch Vacancy',
      subtitle: 'Campaign Day 1 · Late Autumn · 06:00',
      polityId: 'valedorn',
      locationId: 'valedorn_city',
      summary: 'Governs continental authority between the death of King Aldric III and the ratification of a successor by 4 of 7 Electors.',
      body: 'Upon King Aldric III’s death at Dawn Watch on Campaign Day 1, the Act of Continuing Offices preserves customs courts, tax rolls, and frontier truces while five principal claimants contest the Lion Crown. No edicts of imperial war or dispossession bind Compact realms until 4 of 7 Electors seal the coronation writ.',
      metaPairs: [
        ['Trigger Event', 'Death of King Aldric III (Day 1 · 06:00)'],
        ['Interim Rule', 'Act of Continuing Offices'],
        ['Resolution', '4 of 7 Electoral Votes in Lion Square']
      ]
    },
    {
      id: 'codex_gloss_three_hands',
      code: 'GARAMOV PRECEDENT',
      title: 'The Three Hands Precedent & First Garamov Compact',
      subtitle: 'House Garamov · Seven Hearths · Garam Crown',
      polityId: 'garamov_domain',
      locationId: 'blackthorne_keep',
      summary: 'Founding constitutional settlement tying hereditary stewardship of House Garamov to open courts, audited winter grain vaults, and High Court confirmation.',
      body: 'Sealed by Maelor Garamov, Ysara Venn of the Seven Hearths, and Lord Chancellor Odran Vaust, the First Garamov Compact affirms that bloodline creates a claim while audited stewardship and High Court verification confer lawful rule. After Roderan Garamov’s execution, the mountain communities and Seven Hearths gave Eldar a public mandate as Provisional Warden at twenty; the Second Garamov Compact formally recognised his Grand Dukedom at twenty-five.',
      metaPairs: [
        ['Founding Seals', 'Maelor Garamov · Seven Hearths · Garam Crown'],
        ['Public Obligations', 'Audited Granaries · Open Courts · Maintained Roads']
      ]
    },
    {
      id: 'codex_gloss_courier_fog',
      code: 'INTELLIGENCE & LOGISTICS',
      title: 'Physical Courier Law & Non-Omniscient Intelligence',
      subtitle: 'Distance, Mountain Passes & Sealed Dispatches',
      polityId: 'garamov_domain',
      locationId: 'blackthorne_keep',
      summary: 'No court or commander possesses instant continental omniscience; news, warrants, and battle outcomes travel strictly by physical riders, ships, and beacon chains.',
      body: 'Across 1,080 strategic sites and 24,000 survey cells, information moves at horse-and-galley speed. Distant sovereigns in Aurevannis, Ordu-Tengir, or Kraken’s Reach cannot react to a northern siege or Dawn Watch event until a real courier completes the journey or a formal proclamation arrives—making border watchtowers, pass custody, and courier intercepts decisive instruments of statecraft.',
      metaPairs: [
        ['Information Speed', 'Mounted Couriers · Signal Beacons · Packet Ships'],
        ['Strategic Consequence', 'Non-Omniscient NPC Reasoning & Fog of War']
      ]
    },
    {
      id: 'codex_gloss_seven_seals',
      code: 'HISTORICAL ARCHIVE',
      title: 'The Seven Seals of Vhalzareth (Divided Custody)',
      subtitle: 'Elyrath Coalition Covenant · Non-Supernatural Safeguard',
      polityId: 'hollow_crown',
      locationId: 'hollow_crown_citadel',
      summary: 'Pragmatic covenant dividing ancient First Empire road-charts, water-galleries, and pass keys among seven rival realms after the fall of Elyrath.',
      body: 'Forged three nights after the fall of Elyrath, the Seven Seals are not magical enchantments—they are masonry-choked passes, divided archive ledgers, and reciprocal legal restraints designed so no single future emperor could reconstruct Vhalzareth’s winter supply engine alone. Rumours along Widow’s Wall tie the Hollow Crown Remnant to parts of that ancient infrastructure.',
      metaPairs: [
        ['Nature of Seals', 'Physical Masonry, Divided Charts & Legal Compacts'],
        ['Strict Distinction', 'Elyrath / Hollow Crown ≠ Modern Ashen Empire (Aurevannis)']
      ]
    }
  ];

  for (const title of TITLE_REPUTATION_REGISTRY) {
    const holder = title.holderName ? ` · ${title.holderName}` : '';
    entries.push({
      id: `codex_title_${title.id}`,
      code: String(title.kind || 'title').replace(/_/g, ' ').toUpperCase(),
      title: title.label,
      subtitle: `${title.status.replace(/_/g, ' ')}${holder}`,
      polityId: ['leif_halvorsson', 'hadran_keld', 'rovan_iii', 'valric_thornwall'].includes(title.holderId) ? 'garam' : null,
      locationId: title.holderId === 'leif_halvorsson' ? 'the_monolith' : null,
      summary: title.basis,
      body: `${title.basis} Status rule: ${title.rule}`,
      metaPairs: [['Status', title.status], ['Category', title.kind]],
      category: 'glossary',
      categoryLabel: 'Titles & Reputation'
    });
  }

  for (const term of glossaryTerms) {
    entries.push({
      ...term,
      category: 'glossary',
      categoryLabel: 'Political Glossary'
    });
  }

  return entries.map(item => ({
    ...item,
    searchBlob: [
      item.code,
      item.title,
      item.subtitle,
      item.categoryLabel,
      item.summary,
      item.body,
      ...(item.metaPairs || []).flat()
    ].filter(Boolean).join(' ').toLowerCase()
  }));
}

/**
 * Filter codex entries by category ('all' | 'electors' | 'frontier_writs' | 'glossary')
 * and full-text query, returning entries annotated with highlighted HTML title/excerpt
 * and match counts.
 */
export function filterAndHighlightCodexEntries(entries = [], { category = 'all', query = '' } = {}) {
  const list = Array.isArray(entries) ? entries : [];
  const cat = String(category || 'all');
  const q = String(query || '').trim();
  const matched = list.filter(item => {
    if (cat !== 'all' && item.category !== cat) return false;
    return matchesFullTextQuery(item.searchBlob, q);
  });
  return matched.map(item => {
    const titleHl = highlightMatchingText(item.title, q);
    const excerptHl = buildHighlightedExcerpt(`${item.summary} ${item.body}`, q, 150);
    return {
      ...item,
      highlightedTitleHtml: titleHl.html,
      highlightedExcerptHtml: excerptHl.html,
      matchCount: titleHl.matchCount + excerptHl.matchCount
    };
  });
}

/**
 * Format a single codex entry as plain text suitable for export or clipboard copy.
 */
export function formatCodexEntryText(entry) {
  if (!entry) return '';
  const lines = [
    `THE BLACK WARRANT: THE WAR OF THE CROWNS — HISTORICAL CODEX`,
    `${entry.code || 'RECORD'} · ${entry.categoryLabel || 'Archive'}`,
    `${entry.title}`,
    entry.subtitle ? `${entry.subtitle}` : '',
    '------------------------------------------------------------',
    entry.summary || '',
    '',
    entry.body || ''
  ];
  if (Array.isArray(entry.metaPairs) && entry.metaPairs.length) {
    lines.push('', 'KEY RECORD ATTRIBUTES:');
    for (const [k, v] of entry.metaPairs) {
      lines.push(`- ${k}: ${v}`);
    }
  }
  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}
