/**
 * Rich Illuminated Character Portrait SVG Baker (scripts/bake-character-svgs.mjs)
 *
 * Replaces minimal ~1.4 KB fallback placeholders in assets/character-portraits/*.svg
 * with richly shaded multi-layered ~7.5-8.5 KB illuminated character portraits
 * across all 95 numbered + 42 named portrait files, ensuring Lady Evelia Rosethorne
 * (28.svg and evelia_rosethorne.svg) is canon-accurate and byte-synchronized.
 */

import fs from 'node:fs';
import path from 'node:path';
import { CANON_CHARACTERS, POLITIES } from '../game/canon-data.js';
import { FEMALE_CHARACTER_IDS, VOICE_PROFILES } from '../game/npc-dossiers.js';

const OUT_DIR = 'assets/character-portraits';
const ELDAR_OFFICIAL_PORTRAIT = '../art/characters/assets/art/characters/His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov, Sovereign Ruler of the Garamov Domain, Commander and Sole Authority of the Black Banner, the Black Warrant, the Crown of Steel, and Principal Claim.jpg';

const PALETTES = {
  garamov_domain: { bg1: '#0e161d', bg2: '#1a2833', halo: '#4c7185', cloth1: '#1d2d39', cloth2: '#121d26', trim: '#d5b26b', trimHi: '#f4dfad', gem: '#9e2b33', herald: 'wolf' },
  garam:          { bg1: '#101822', bg2: '#1d2b3c', halo: '#4b6c8d', cloth1: '#23364b', cloth2: '#141f2d', trim: '#cbd5e1', trimHi: '#f1f5f9', gem: '#4a85b5', herald: 'wolf' },
  valedorn:       { bg1: '#1d1417', bg2: '#331d24', halo: '#883a44', cloth1: '#591e28', cloth2: '#2d1016', trim: '#dfbc74', trimHi: '#fff0c4', gem: '#c92a3b', herald: 'lion' },
  ashen:          { bg1: '#1c1311', bg2: '#36211c', halo: '#9c4e2e', cloth1: '#4d261e', cloth2: '#26120e', trim: '#df8b52', trimHi: '#ffd0a6', gem: '#ea580c', herald: 'phoenix' },
  steppe:         { bg1: '#1d1810', bg2: '#3a2d1b', halo: '#997336', cloth1: '#5c411e', cloth2: '#2f2110', trim: '#eab354', trimHi: '#fde68a', gem: '#d97706', herald: 'sun' },
  avarran:        { bg1: '#121822', bg2: '#222f45', halo: '#4d6f9e', cloth1: '#2d4567', cloth2: '#172336', trim: '#d8dee9', trimHi: '#ffffff', gem: '#60a5fa', herald: 'falcon' },
  ordel:          { bg1: '#101e1c', bg2: '#1b3632', halo: '#3d7b73', cloth1: '#214d47', cloth2: '#112a27', trim: '#c7d2c8', trimHi: '#f0fdf4', gem: '#14b8a6', herald: 'wave' },
  skeld:          { bg1: '#101a20', bg2: '#1b303c', halo: '#3d6d82', cloth1: '#244556', cloth2: '#12242e', trim: '#b7c7cf', trimHi: '#e2e8f0', gem: '#38bdf8', herald: 'kraken' },
  thornwald:      { bg1: '#121b14', bg2: '#203324', halo: '#466f4b', cloth1: '#28452c', cloth2: '#152417', trim: '#c9b47a', trimHi: '#fef3c7', gem: '#65a30d', herald: 'stag' },
  veyrmark:       { bg1: '#191422', bg2: '#2d213f', halo: '#694e94', cloth1: '#412b63', cloth2: '#211533', trim: '#dcd6e8', trimHi: '#ffffff', gem: '#a78bfa', herald: 'cross' },
  lumenhold:      { bg1: '#1e1910', bg2: '#3a2f19', halo: '#9e7c33', cloth1: '#695220', cloth2: '#34280e', trim: '#f0c869', trimHi: '#fef9c3', gem: '#f59e0b', herald: 'lantern' },
  marcher:        { bg1: '#141b12', bg2: '#25341f', halo: '#587843', cloth1: '#354d26', cloth2: '#1c2914', trim: '#c8b473', trimHi: '#fef08a', gem: '#84cc16', herald: 'oak' },
  hollow_crown:   { bg1: '#131015', bg2: '#271d2c', halo: '#684561', cloth1: '#312333', cloth2: '#18101a', trim: '#9ca3af', trimHi: '#d1d5db', gem: '#be123c', herald: 'hollow' }
};

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function resolveCharacterMeta(key, existingAriaLabel = '') {
  const cleanKey = key.replace(/\.svg$/i, '');
  if (/^\d+$/.test(cleanKey)) {
    const num = Number(cleanKey);
    const exactMatch = CANON_CHARACTERS.find(c => String(c.portraitSvgId ?? c.cardId) === cleanKey);
    if (exactMatch) return { char: exactMatch, displayLabel: exactMatch.name, plateTag: `#${cleanKey.padStart(3, '0')}` };
    const cleanName = existingAriaLabel.replace(/^Heraldic portrait of\s*/i, '').replace(/\s*#\d+$/, '').trim();
    const byName = CANON_CHARACTERS.find(c => c.name.toLowerCase() === cleanName.toLowerCase())
      || CANON_CHARACTERS[(num - 1) % CANON_CHARACTERS.length];
    return { char: byName, displayLabel: cleanName || byName.name, plateTag: `#${cleanKey.padStart(3, '0')}` };
  }
  const byId = CANON_CHARACTERS.find(c => c.id === cleanKey);
  if (byId) return { char: byId, displayLabel: byId.name, plateTag: byId.house ? byId.house.slice(0, 18).toUpperCase() : 'GARAMOV' };
  const bySlug = CANON_CHARACTERS.find(c => c.id.replace(/_/g, '-') === cleanKey);
  if (bySlug) return { char: bySlug, displayLabel: bySlug.name, plateTag: 'CHRONICLE' };
  return { char: CANON_CHARACTERS[0], displayLabel: cleanKey, plateTag: 'ARCHIVE' };
}

function renderHeraldicWatermark(kind, stroke, glow) {
  switch (kind) {
    case 'wolf':
      return `<g opacity="0.16" stroke="${stroke}" stroke-width="1.3" fill="none">
        <path d="M90 22 L114 48 L128 36 L124 68 L138 82 L112 96 L90 120 L68 96 L42 82 L56 68 L52 36 L66 48 Z"/>
        <path d="M74 64 L84 70 L78 78 Z M106 64 L96 70 L102 78 Z M90 80 L84 94 L90 100 L96 94 Z"/>
      </g>`;
    case 'lion':
      return `<g opacity="0.17" stroke="${stroke}" stroke-width="1.3" fill="none">
        <circle cx="90" cy="74" r="44" stroke-dasharray="5 3"/>
        <path d="M62 42 L74 28 L90 36 L106 28 L118 42 L130 62 L120 88 L104 108 L90 116 L76 108 L60 88 L50 62 Z"/>
        <path d="M72 68 Q90 56 108 68 M78 86 Q90 96 102 86"/>
      </g>`;
    case 'phoenix':
      return `<g opacity="0.18" stroke="${stroke}" stroke-width="1.3" fill="none">
        <path d="M90 18 C108 38 136 42 146 64 C130 68 118 76 110 92 L90 122 L70 92 C62 76 50 68 34 64 C44 42 72 38 90 18 Z"/>
        <path d="M90 34 L100 58 L90 98 L80 58 Z M52 58 Q90 80 128 58"/>
      </g>`;
    case 'sun':
      return `<g opacity="0.17" stroke="${stroke}" stroke-width="1.3" fill="none">
        <circle cx="90" cy="72" r="28"/><circle cx="90" cy="72" r="42" stroke-dasharray="3 4"/>
        <path d="M90 16 V128 M34 72 H146 M50 32 L130 112 M130 32 L50 112"/>
      </g>`;
    case 'rose':
      return `<g opacity="0.18" stroke="${stroke}" stroke-width="1.2" fill="none">
        <circle cx="90" cy="74" r="40"/><circle cx="90" cy="74" r="26"/>
        <path d="M90 34 C110 46 116 68 90 90 C64 68 70 46 90 34 Z M52 74 C66 56 88 64 90 90 C92 64 114 56 128 74"/>
      </g>`;
    default:
      return `<g opacity="0.16" stroke="${stroke}" stroke-width="1.3" fill="none">
        <path d="M90 20 L132 48 V92 C132 118 112 132 90 142 C68 132 48 118 48 92 V48 Z"/>
        <path d="M90 30 L122 52 V90 C122 110 106 122 90 130 C74 122 58 110 58 90 V52 Z" stroke="${glow}"/>
        <path d="M90 36 V126 M60 76 H120"/>
      </g>`;
  }
}

export function generateRichIllustratedSVG(key, existingAriaLabel = '') {
  const { char, displayLabel, plateTag } = resolveCharacterMeta(key, existingAriaLabel);
  const id = char.id;
  if (id === 'eldar_garamov') {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg viewBox="0 0 180 220" width="360" height="440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Official portrait of Eldar Garamov">\n  <title>His Sovereign Highness, Eldar Garamov — Official Portrait</title>\n  <image href="${encodeURI(ELDAR_OFFICIAL_PORTRAIT)}" x="0" y="0" width="180" height="220" preserveAspectRatio="xMidYMid meet"/>\n</svg>\n`;
  }
  const isEvelia = id === 'evelia_rosethorne' || key === '28' || key === 'evelia_rosethorne';
  const isFemale = isEvelia || FEMALE_CHARACTER_IDS.has(id);
  const palBase = PALETTES[char.polityId] || PALETTES.garamov_domain;

  // Evelia Rosethorne custom rose-ivory-gold palette per Card #410
  const pal = isEvelia
    ? { bg1: '#171d29', bg2: '#292234', halo: '#c78ea1', cloth1: '#ede5dc', cloth2: '#cbbdb4', trim: '#e6a5b6', trimHi: '#fff4f6', gem: '#3b82f6', herald: 'rose' }
    : palBase;

  const h = hashStr(`${key}|${id}|${displayLabel}`);
  const uid = `p${(h % 999983).toString(36)}`;

  const skinTones = isEvelia
    ? [['#fae1d3', '#e5b7a3', '#c88c79']]
    : [
        ['#f3d2bc', '#d9a78b', '#a87259'],
        ['#ebc1a6', '#cc9676', '#9b644a'],
        ['#dfb091', '#be8666', '#8a563d'],
        ['#f8decb', '#e2b99f', '#b6856c'],
        ['#d19d7d', '#ad7657', '#7b4c33']
      ];
  const [skinHi, skinMid, skinSh] = skinTones[h % skinTones.length];

  const hairTones = isEvelia
    ? [['#f7df94', '#dfb452', '#a87d28']]
    : [
        ['#3a2d28', '#221815', '#100b09'],
        ['#543d2c', '#362317', '#1d120b'],
        ['#8e6e48', '#684c2e', '#402c18'],
        ['#c6bfba', '#98918c', '#635e5a'],
        ['#2c303a', '#181a20', '#0a0b0e'],
        ['#7a3529', '#532018', '#31110c'],
        ['#e6c87c', '#bfa04f', '#896d28']
      ];
  const [hairHi, hairMid, hairSh] = hairTones[(h >>> 3) % hairTones.length];

  const eyeColors = isEvelia
    ? ['#3d7bb8']
    : ['#3c6278', '#52704e', '#6f4e32', '#3a4654', '#7a5c2e', '#486c7a'];
  const eyeColor = eyeColors[(h >>> 6) % eyeColors.length];

  const titleRole = `${char.title || ''} ${char.role || ''}`.toLowerCase();
  const isSovereign = !isEvelia && /\b(king|queen|emperor|empress|khagan|grand duke|grand duchess|pontiff|prince|princess)\b/.test(titleRole);
  const isMartial = !isEvelia && /\b(marshal|captain|commander|warden|general|knight|champion|constable|second)\b/.test(titleRole);
  const isScholar = !isEvelia && /\b(chirurgeon|archivist|chronicler|whisper|jurist|chancellor|steward|engineer|herbalist)\b/.test(titleRole);
  const hasBeard = !isFemale && !isEvelia && ((h >>> 2) % 3 !== 0);

  const cheekBlush = isEvelia ? '#e88b98' : (isFemale ? '#d47c7e' : '#b8685c');
  const lipColor = isEvelia ? '#c76878' : (isFemale ? '#a8515c' : '#854c46');

  const hairlineY = isFemale ? 56 : 53;
  const shoulderW = isFemale ? 136 : 148;
  const shoulderLeft = 180 / 2 - shoulderW / 2;
  const shoulderRight = 180 / 2 + shoulderW / 2;
  const neckW = isFemale ? 20 : 25;

  const backHairPath = isFemale
    ? `M43 86 Q36 122 39 164 Q58 174 72 152 L108 152 Q122 174 141 164 Q144 122 137 86 Q130 34 90 32 Q50 34 43 86 Z`
    : `M46 84 Q42 110 49 130 L131 130 Q138 110 134 84 Q128 36 90 33 Q52 36 46 84 Z`;

  const frontHairPath = isEvelia
    ? `M50 86 Q45 52 72 37 Q90 30 108 37 Q135 52 130 86 Q123 64 108 55 Q92 64 72 56 Q58 64 50 86 Z`
    : isFemale
      ? `M48 88 Q44 50 74 36 Q92 29 110 36 Q136 52 132 88 Q121 63 102 56 Q88 66 72 56 Q56 66 48 88 Z`
      : `M49 82 Q44 50 70 35 Q90 28 112 36 Q136 52 131 82 Q123 58 106 52 Q90 58 72 50 Q56 58 49 82 Z`;

  const headGear = isEvelia
    ? `<g id="floral-ribbons">
        <path d="M52 72 Q90 48 128 72" fill="none" stroke="#f0a8b8" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="57" cy="68" r="5.5" fill="#d9526b" stroke="#fff0f3" stroke-width="0.9"/>
        <circle cx="57" cy="68" r="2.3" fill="#f7a1b3"/>
        <circle cx="123" cy="68" r="5.5" fill="#d9526b" stroke="#fff0f3" stroke-width="0.9"/>
        <circle cx="123" cy="68" r="2.3" fill="#f7a1b3"/>
        <path d="M51 74 Q45 96 48 120" fill="none" stroke="#f0a8b8" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M129 74 Q135 96 132 120" fill="none" stroke="#f0a8b8" stroke-width="2.2" stroke-linecap="round"/>
      </g>`
    : isSovereign
      ? `<g id="sovereign-crown">
          <path d="M53 49 L59 24 L73 37 L90 15 L107 37 L121 24 L127 49 Q90 42 53 49 Z" fill="url(#${uid}_trim)" stroke="${pal.bg1}" stroke-width="1.4"/>
          <path d="M55 48 Q90 42 125 48 L124 53 Q90 47 56 53 Z" fill="${pal.trimHi}" opacity="0.8"/>
          <circle cx="90" cy="37" r="3.4" fill="${pal.gem}" stroke="${pal.bg1}" stroke-width="0.9"/>
          <circle cx="71" cy="42" r="2.2" fill="${pal.gem}"/><circle cx="109" cy="42" r="2.2" fill="${pal.gem}"/>
        </g>`
      : isMartial
        ? `<g id="martial-circlet">
            <path d="M52 58 Q90 46 128 58 L126 63 Q90 52 54 63 Z" fill="url(#${uid}_metal)" stroke="${pal.trim}" stroke-width="1.1"/>
            <polygon points="90,46 95,55 90,63 85,55" fill="${pal.gem}" stroke="${pal.trimHi}" stroke-width="0.9"/>
          </g>`
        : isScholar
          ? `<g id="scholar-diadem">
              <path d="M54 57 Q90 48 126 57" fill="none" stroke="${pal.trim}" stroke-width="2.4"/>
              <circle cx="90" cy="52" r="2.8" fill="${pal.trimHi}"/>
            </g>`
          : `<g id="noble-fillet">
              <path d="M53 59 Q90 51 127 59" fill="none" stroke="${pal.trim}" stroke-opacity="0.7" stroke-width="1.7"/>
            </g>`;

  const attireLayer = isEvelia
    ? `<g id="evelia-attire">
        <path d="M${shoulderLeft} 220 L${shoulderLeft + 10} 166 Q44 148 70 144 L90 158 L110 144 Q136 148 ${shoulderRight - 10} 166 L${shoulderRight} 220 Z" fill="url(#${uid}_cloth)" stroke="#d99aaa" stroke-width="1.4"/>
        <path d="M40 168 Q65 186 90 186 Q115 186 140 168" fill="none" stroke="#e9a9b8" stroke-width="2.2"/>
        <path d="M52 154 L90 182 L128 154" fill="none" stroke="#c8d0dc" stroke-width="1.6"/>
        <path d="M68 148 Q90 168 112 148" fill="none" stroke="#dbe1ea" stroke-width="1.4"/>
        <circle cx="90" cy="161" r="4.2" fill="#e5e9f0" stroke="#9aa5b5" stroke-width="1"/>
        <circle cx="90" cy="161" r="1.8" fill="#5b8ec9"/>
        <circle cx="52" cy="182" r="4.5" fill="#d9526b" opacity="0.88"/><circle cx="128" cy="182" r="4.5" fill="#d9526b" opacity="0.88"/>
        <path d="M90 182 V216" stroke="#e6a5b6" stroke-opacity="0.7" stroke-width="1.5"/>
      </g>`
    : isMartial
      ? `<g id="martial-armour">
          <path d="M12 220 L22 162 Q48 139 71 136 L90 152 L109 136 Q132 139 158 162 L168 220 Z" fill="url(#${uid}_cloth)" stroke="${pal.trim}" stroke-width="1.6"/>
          <path d="M24 166 Q48 150 68 146 L58 194 L18 198 Z" fill="url(#${uid}_metal)" stroke="${pal.trim}" stroke-opacity="0.75" stroke-width="1.3"/>
          <path d="M156 166 Q132 150 112 146 L122 194 L162 198 Z" fill="url(#${uid}_metal)" stroke="${pal.trim}" stroke-opacity="0.75" stroke-width="1.3"/>
          <path d="M68 146 L90 176 L112 146" fill="none" stroke="${pal.trimHi}" stroke-width="2"/>
          <path d="M90 176 V218 M60 190 H120" fill="none" stroke="${pal.trim}" stroke-opacity="0.65" stroke-width="1.5"/>
          <circle cx="62" cy="154" r="4.2" fill="url(#${uid}_trim)" stroke="${pal.bg1}" stroke-width="1"/>
          <circle cx="118" cy="154" r="4.2" fill="url(#${uid}_trim)" stroke="${pal.bg1}" stroke-width="1"/>
        </g>`
      : `<g id="court-vestments">
          <path d="M${shoulderLeft} 220 L${shoulderLeft + 8} 166 Q46 142 70 139 L90 155 L110 139 Q134 142 ${shoulderRight - 8} 166 L${shoulderRight} 220 Z" fill="url(#${uid}_cloth)" stroke="${pal.trim}" stroke-width="1.5"/>
          <path d="M36 166 Q58 196 90 196 Q122 196 144 166" fill="none" stroke="url(#${uid}_trim)" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M62 145 L90 184 L118 145 M90 184 V218" fill="none" stroke="${pal.trim}" stroke-opacity="0.8" stroke-width="1.7"/>
          <polygon points="90,157 96,165 90,173 84,165" fill="${pal.gem}" stroke="${pal.trimHi}" stroke-width="1"/>
        </g>`;

  const beardLayer = hasBeard
    ? `<g id="facial-hair">
        <path d="M58 103 Q90 122 122 103 Q118 134 90 144 Q62 134 58 103 Z" fill="url(#${uid}_hair)" opacity="0.92"/>
        <path d="M71 112 Q90 119 109 112" fill="none" stroke="${skinSh}" stroke-opacity="0.45" stroke-width="1.5"/>
        <path d="M68 122 Q90 132 112 122" fill="none" stroke="${hairHi}" stroke-opacity="0.28" stroke-width="1.2"/>
      </g>`
    : '';

  const eyeY = isEvelia ? 91 : 90;
  const browY = isEvelia ? 82 : (isMartial ? 81 : 80);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 180 220" width="360" height="440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrated portrait of ${esc(displayLabel)}">
  <defs>
    <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${pal.bg2}"/>
      <stop offset="58%" stop-color="${pal.bg1}"/>
      <stop offset="100%" stop-color="#090c11"/>
    </linearGradient>
    <radialGradient id="${uid}_halo" cx="50%" cy="38%" r="48%">
      <stop offset="0%" stop-color="${pal.halo}" stop-opacity="0.58"/>
      <stop offset="55%" stop-color="${pal.halo}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${pal.bg1}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${skinHi}"/>
      <stop offset="55%" stop-color="${skinMid}"/>
      <stop offset="100%" stop-color="${skinSh}"/>
    </linearGradient>
    <linearGradient id="${uid}_hair" x1="0.25" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${hairHi}"/>
      <stop offset="50%" stop-color="${hairMid}"/>
      <stop offset="100%" stop-color="${hairSh}"/>
    </linearGradient>
    <linearGradient id="${uid}_cloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pal.cloth1}"/>
      <stop offset="100%" stop-color="${pal.cloth2}"/>
    </linearGradient>
    <linearGradient id="${uid}_trim" x1="0" y1="0" x2="1" y2="0.8">
      <stop offset="0%" stop-color="${pal.trimHi}"/>
      <stop offset="50%" stop-color="${pal.trim}"/>
      <stop offset="100%" stop-color="#8a6d36"/>
    </linearGradient>
    <linearGradient id="${uid}_metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9ca8b8"/>
      <stop offset="50%" stop-color="#5a6575"/>
      <stop offset="100%" stop-color="#2c333e"/>
    </linearGradient>
    <pattern id="${uid}_hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="${pal.trim}" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>

  <!-- Illuminated Backdrop & Heraldic Seal -->
  <rect width="180" height="220" fill="url(#${uid}_bg)"/>
  <rect width="180" height="220" fill="url(#${uid}_hatch)"/>
  <circle cx="90" cy="84" r="82" fill="url(#${uid}_halo)"/>
  <circle cx="90" cy="84" r="61" fill="none" stroke="${pal.trim}" stroke-opacity="0.22" stroke-width="1"/>
  <circle cx="90" cy="84" r="55" fill="none" stroke="${pal.trim}" stroke-opacity="0.12" stroke-dasharray="3 4" stroke-width="0.9"/>
  ${renderHeraldicWatermark(pal.herald, pal.trim, pal.halo)}

  <!-- Manuscript Border Filigree -->
  <rect x="7" y="7" width="166" height="206" rx="4" fill="none" stroke="${pal.trim}" stroke-opacity="0.52" stroke-width="1.3"/>
  <rect x="12" y="12" width="156" height="196" rx="2" fill="none" stroke="${pal.trim}" stroke-opacity="0.24" stroke-width="0.8"/>
  <path d="M12 28 L28 12 M168 28 L152 12 M12 192 L28 208 M168 192 L152 208" stroke="${pal.trim}" stroke-opacity="0.5" stroke-width="1.1"/>
  <circle cx="15" cy="15" r="2" fill="${pal.trim}" opacity="0.65"/>
  <circle cx="165" cy="15" r="2" fill="${pal.trim}" opacity="0.65"/>
  <circle cx="15" cy="205" r="2" fill="${pal.trim}" opacity="0.65"/>
  <circle cx="165" cy="205" r="2" fill="${pal.trim}" opacity="0.65"/>

  <!-- Back Hair Volume -->
  <path d="${backHairPath}" fill="url(#${uid}_hair)"/>

  <!-- Attire, Cloak, Collar & Jewellery -->
  ${attireLayer}

  <!-- Neck & Collarbone Chiaroscuro -->
  <path d="M${90 - neckW / 2 - 2} 118 L${90 - neckW / 2 - 4} 145 Q90 163 90 163 Q90 163 ${90 + neckW / 2 + 4} 145 L${90 + neckW / 2 + 2} 118 Z" fill="url(#${uid}_skin)"/>
  <path d="M${90 - neckW / 2} 124 Q90 139 ${90 + neckW / 2} 124 L${90 + neckW / 2 - 2} 134 Q90 144 ${90 - neckW / 2 + 2} 134 Z" fill="${skinSh}" opacity="0.48"/>

  <!-- Ears & Rim Highlights -->
  <ellipse cx="52" cy="94" rx="5.2" ry="9.5" fill="${skinMid}" stroke="${skinSh}" stroke-width="0.9"/>
  <ellipse cx="128" cy="94" rx="5.2" ry="9.5" fill="${skinMid}" stroke="${skinSh}" stroke-width="0.9"/>
  ${isFemale ? `<circle cx="52" cy="105" r="2.1" fill="${pal.trimHi}"/><circle cx="128" cy="105" r="2.1" fill="${pal.trimHi}"/>` : ''}

  <!-- Head & Jawline Silhouette -->
  <path d="M53 ${hairlineY + 12} Q50 93 56 112 Q64 134 90 139 Q116 134 124 112 Q130 93 127 ${hairlineY + 12} Q122 39 90 38 Q58 39 53 ${hairlineY + 12} Z" fill="url(#${uid}_skin)" stroke="${skinSh}" stroke-opacity="0.55" stroke-width="1.2"/>
  <path d="M58 96 Q59 116 74 128 Q62 118 56 97 Z" fill="${skinSh}" opacity="0.24"/>
  <path d="M122 96 Q121 116 106 128 Q118 118 124 97 Z" fill="${skinSh}" opacity="0.34"/>
  <ellipse cx="67" cy="103" rx="8.5" ry="4.5" fill="${cheekBlush}" opacity="${isEvelia ? '0.32' : '0.16'}"/>
  <ellipse cx="113" cy="103" rx="8.5" ry="4.5" fill="${cheekBlush}" opacity="${isEvelia ? '0.32' : '0.16'}"/>

  <!-- Sculpted Brows & Expressive Multi-Part Eyes -->
  <path d="M62 ${browY + 2} Q72 ${browY - 3} 82 ${browY + 2}" fill="none" stroke="${hairSh}" stroke-width="${isFemale ? '2.2' : '3.1'}" stroke-linecap="round"/>
  <path d="M98 ${browY + 2} Q108 ${browY - 3} 118 ${browY + 2}" fill="none" stroke="${hairSh}" stroke-width="${isFemale ? '2.2' : '3.1'}" stroke-linecap="round"/>

  <g id="eyes">
    <path d="M63 ${eyeY} Q73 ${eyeY - 5.2} 82 ${eyeY} Q73 ${eyeY + 4.4} 63 ${eyeY} Z" fill="#f7f2ec" stroke="${skinSh}" stroke-width="0.9"/>
    <circle cx="72.5" cy="${eyeY}" r="3.4" fill="${eyeColor}"/>
    <circle cx="72.5" cy="${eyeY}" r="1.65" fill="#121215"/>
    <circle cx="73.8" cy="${eyeY - 1.2}" r="1.05" fill="#ffffff" opacity="0.92"/>
    <path d="M63 ${eyeY} Q73 ${eyeY - 5.6} 82 ${eyeY}" fill="none" stroke="#1b1514" stroke-width="${isFemale ? '1.7' : '1.35'}" stroke-linecap="round"/>

    <path d="M98 ${eyeY} Q107 ${eyeY - 5.2} 117 ${eyeY} Q107 ${eyeY + 4.4} 98 ${eyeY} Z" fill="#f7f2ec" stroke="${skinSh}" stroke-width="0.9"/>
    <circle cx="107.5" cy="${eyeY}" r="3.4" fill="${eyeColor}"/>
    <circle cx="107.5" cy="${eyeY}" r="1.65" fill="#121215"/>
    <circle cx="108.8" cy="${eyeY - 1.2}" r="1.05" fill="#ffffff" opacity="0.92"/>
    <path d="M98 ${eyeY} Q107 ${eyeY - 5.6} 117 ${eyeY}" fill="none" stroke="#1b1514" stroke-width="${isFemale ? '1.7' : '1.35'}" stroke-linecap="round"/>
  </g>

  <!-- Nose, Philtrum & Lips -->
  <path d="M90 89 L86.5 104 Q90 107.5 94 104.5" fill="none" stroke="${skinSh}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M88 106 Q90 108 92 106" fill="none" stroke="${skinSh}" stroke-opacity="0.7" stroke-width="1.2"/>
  <path d="M79 116 Q85 113 90 115 Q95 113 101 116 Q90 122 79 116 Z" fill="${lipColor}" opacity="0.88"/>
  <path d="M79 116 Q90 ${isEvelia ? '118.5' : '117.5'} 101 116" fill="none" stroke="#4f2523" stroke-opacity="0.65" stroke-width="1.15" stroke-linecap="round"/>

  <!-- Facial Hair (appropriately gated) -->
  ${beardLayer}

  <!-- Foreground Hair Strands & Locks -->
  <path d="${frontHairPath}" fill="url(#${uid}_hair)" stroke="${hairSh}" stroke-opacity="0.45" stroke-width="0.9"/>
  <path d="M55 72 Q68 48 90 46 Q112 48 125 72" fill="none" stroke="${hairHi}" stroke-opacity="0.34" stroke-width="1.6"/>
  ${isEvelia ? `<path d="M47 88 Q41 124 44 156 M133 88 Q139 124 136 156" fill="none" stroke="${hairHi}" stroke-opacity="0.55" stroke-width="2.4" stroke-linecap="round"/>` : ''}

  <!-- Regalia / Crown / Circlet / Ribbons -->
  ${headGear}

  <!-- Lower Cartouche Plate -->
  <path d="M36 198 H144 L138 212 H42 Z" fill="${pal.bg1}" fill-opacity="0.92" stroke="${pal.trim}" stroke-opacity="0.7" stroke-width="1"/>
  <text x="90" y="207.5" text-anchor="middle" fill="${pal.trimHi}" font-family="Georgia,serif" font-size="7.2" letter-spacing="1.8">${esc(plateTag)}</text>
</svg>
`;
}

function main() {
  const files = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.svg')).sort();
  let updated = 0;
  let minBytes = Infinity;
  let maxBytes = 0;

  for (const file of files) {
    const full = path.join(OUT_DIR, file);
    const prev = fs.readFileSync(full, 'utf8');
    const aria = (prev.match(/aria-label="([^"]+)"/) || [])[1] || '';
    const svg = generateRichIllustratedSVG(file.replace(/\.svg$/i, ''), aria);
    fs.writeFileSync(full, svg, 'utf8');
    minBytes = Math.min(minBytes, Buffer.byteLength(svg, 'utf8'));
    maxBytes = Math.max(maxBytes, Buffer.byteLength(svg, 'utf8'));
    updated++;
  }

  // Ensure 28.svg and evelia_rosethorne.svg are strictly synchronized and canon-faithful
  const eveliaSvg = fs.readFileSync(path.join(OUT_DIR, 'evelia_rosethorne.svg'), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, '28.svg'), eveliaSvg, 'utf8');

  console.log(`✓ Baked ${updated} rich illuminated character SVG portraits into ${OUT_DIR}/ (${minBytes}–${maxBytes} bytes each; 28.svg synchronized with evelia_rosethorne.svg)`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('bake-character-svgs.mjs')) {
  main();
}
