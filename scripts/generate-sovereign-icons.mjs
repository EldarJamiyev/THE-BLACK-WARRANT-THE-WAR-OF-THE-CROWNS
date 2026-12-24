#!/usr/bin/env node
/**
 * Generates 14 bespoke 28x28 uniform-stroke (1.6px) antique-brass heraldic SVG icons
 * for The Northern Sovereign Interface in black_warrant_godot/assets/icons/sovereign/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'black_warrant_godot', 'assets', 'icons', 'sovereign');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STROKE = '#D6BC84';
const ACCENT = '#B49354';

const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="${STROKE}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">\n${body}\n</svg>\n`;

const ICONS = {
  // Royal heraldic heater shield with central cross-bar
  war_table: `  <path d="M14 3 L23 6.2 V13.6 C23 19.2 19.1 23 14 25 C8.9 23 5 19.2 5 13.6 V6.2 Z"/>
  <path d="M14 3 V24.5" stroke="${ACCENT}"/>
  <path d="M5.5 11.5 H22.5" stroke="${ACCENT}"/>
  <circle cx="14" cy="11.5" r="1.6" fill="${STROKE}"/>`,

  // Sovereign Crown & territory band
  realm: `  <path d="M4.5 19.5 L6.5 9.5 L11 13.5 L14 6.5 L17 13.5 L21.5 9.5 L23.5 19.5 Z"/>
  <path d="M5 22.5 H23"/>
  <circle cx="14" cy="5.5" r="1" fill="${STROKE}"/>`,

  // Royal Wax Seal & Ribbon
  court: `  <circle cx="14" cy="11.5" r="6.5"/>
  <circle cx="14" cy="11.5" r="3.4" stroke="${ACCENT}"/>
  <path d="M10.5 17 L9 24.5 L14 22 L19 24.5 L17.5 17"/>`,

  // Crossed Longswords (The Host)
  host: `  <path d="M6 22 L21.5 6.5 L22.5 5.5 L21.5 6.5"/>
  <path d="M22 22 L6.5 6.5 L5.5 5.5 L6.5 6.5"/>
  <path d="M8.5 16.5 L11.5 19.5"/>
  <path d="M19.5 16.5 L16.5 19.5"/>
  <path d="M5.5 22.5 L7.5 20.5"/>
  <path d="M22.5 22.5 L20.5 20.5"/>`,

  // Sealed Diplomatic Dispatch Scroll
  diplomacy: `  <rect x="4.5" y="7" width="19" height="14" rx="1.5"/>
  <path d="M5 8 L14 14.8 L23 8"/>
  <circle cx="14" cy="15" r="2.2" fill="#792F32" stroke="${STROKE}"/>`,

  // Minted Silver Mark Coin & Ledger
  treasury: `  <circle cx="14" cy="14" r="9"/>
  <circle cx="14" cy="14" r="6.2" stroke="${ACCENT}"/>
  <path d="M14 9.5 V18.5"/>
  <path d="M11.5 11.8 C11.5 10.6 16.5 10.6 16.5 12.2 C16.5 13.8 11.5 13.8 11.5 15.6 C11.5 17.2 16.5 17.2 16.5 16"/>`,

  // Northern Winter Grain Sheaf
  supply: `  <path d="M14 24 V5"/>
  <path d="M14 9 C10.5 8.5 9 6.5 9.5 4.5 C11.5 5 13.2 6.8 14 9 Z"/>
  <path d="M14 9 C17.5 8.5 19 6.5 18.5 4.5 C16.5 5 14.8 6.8 14 9 Z"/>
  <path d="M14 14.5 C10 14 8.5 12 9 9.8 C11.2 10.3 13 12 14 14.5 Z"/>
  <path d="M14 14.5 C18 14 19.5 12 19 9.8 C16.8 10.3 15 12 14 14.5 Z"/>
  <path d="M10.5 19.5 H17.5" stroke="${ACCENT}"/>`,

  // Engraved Noble Bust
  characters: `  <circle cx="14" cy="9.5" r="4"/>
  <path d="M6.5 23 C6.5 18.2 9.8 15.5 14 15.5 C18.2 15.5 21.5 18.2 21.5 23"/>
  <path d="M10.5 16.5 L14 19.5 L17.5 16.5" stroke="${ACCENT}"/>`,

  // Quill & Illuminated Folio (Grand Archive)
  chronicle: `  <path d="M6 5 H18.5 C20.5 5 22 6.5 22 8.5 V23 H8.5 C7 23 6 22 6 20.5 Z"/>
  <path d="M9.5 10 H18.5" stroke="${ACCENT}"/>
  <path d="M9.5 14 H18.5" stroke="${ACCENT}"/>
  <path d="M9.5 18 H15.5" stroke="${ACCENT}"/>`,

  // Cartographer's Compass Rose
  atlas: `  <circle cx="14" cy="14" r="9.5"/>
  <polygon points="14,5.5 16.2,12 22.5,14 16.2,16 14,22.5 11.8,16 5.5,14 11.8,12" stroke="${STROKE}"/>
  <circle cx="14" cy="14" r="1.4" fill="${STROKE}"/>`,

  // Fortress Battlement & Great Hall Arch (Walk Blackthorne Keep)
  keep: `  <path d="M5 23 V9 H8 V11.5 H11.5 V9 H16.5 V11.5 H20 V9 H23 V23 Z"/>
  <path d="M11 23 V17.5 C11 15.6 12.3 14.5 14 14.5 C15.7 14.5 17 15.6 17 17.5 V23"/>
  <path d="M3.5 23 H24.5"/>`,

  // Astrolabe Gear (Settings)
  settings: `  <circle cx="14" cy="14" r="4"/>
  <circle cx="14" cy="14" r="8.2" stroke="${ACCENT}"/>
  <path d="M14 3.5 V6 M14 22 V24.5 M3.5 14 H6 M22 14 H24.5 M6.8 6.8 L8.5 8.5 M19.5 19.5 L21.2 21.2 M21.2 6.8 L19.5 8.5 M8.5 19.5 L6.8 21.2"/>`,

  // Wax Signet Stamp (Save Chronicle)
  save: `  <path d="M11 5.5 C11 4.2 17 4.2 17 5.5 C17 8 15.5 9.5 15.5 12.5 L20.5 16.5 V19.5 H7.5 V16.5 L12.5 12.5 C12.5 9.5 11 8 11 5.5 Z"/>
  <path d="M6.5 22.5 H21.5" stroke="${ACCENT}"/>`,

  // Hunting Horn / Soundtrack
  audio: `  <path d="M5.5 16.5 C5.5 12 9 9.5 13 9.5 C17 9.5 19.5 12 19.5 15.5 C19.5 19 16.5 21 13.5 21 C11 21 9.5 19.5 9.5 17.5"/>
  <path d="M19 13 L23.5 9.5 V18.5 L19 15"/>`,
};

for (const [name, body] of Object.entries(ICONS)) {
  fs.writeFileSync(path.join(OUT_DIR, `${name}.svg`), wrap(body), 'utf8');
}
console.log(`✓ Generated ${Object.keys(ICONS).length} antique-brass SVG icons in black_warrant_godot/assets/icons/sovereign/`);
