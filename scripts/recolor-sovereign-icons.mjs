#!/usr/bin/env node
/**
 * Generates crisp uniform-stroke 28x28 hammered-brass (#C59B48) tactical & map-lens SVG icons
 * matching our Northern Sovereign Interface icon language (zero external runtime dependencies).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'black_warrant_godot', 'assets', 'icons', 'sovereign');
fs.mkdirSync(OUT_DIR, { recursive: true });

const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#C59B48" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;

const SVGS = {
  tac_hold: wrap(`<path d="M14 3L5 7v7c0 5.5 3.8 9.2 9 11 5.2-1.8 9-5.5 9-11V7l-9-4z"/><path d="M10 14h8M14 10v8"/>`),
  tac_shieldwall: wrap(`<path d="M4 6h6v10c0 3-3 5-3 5s-3-2-3-5V6z"/><path d="M11 5h6v11c0 3.5-3 6-3 6s-3-2.5-3-6V5z"/><path d="M18 6h6v10c0 3-3 5-3 5s-3-2-3-5V6z"/>`),
  tac_charge: wrap(`<path d="M5 23L21 7M16 6h6v6M5 7l16 16M11 22H5v-6"/>`),
  tac_volley: wrap(`<path d="M5 14h18M17 8l6 6-6 6M9 5c3 4 3 14 0 18"/>`),
  tac_rally: wrap(`<path d="M5 17c4 0 8-3 14-9l4 4c-6 6-9 10-9 11H5v-6z"/><path d="M21 5l2 2"/>`),
  tac_brace: wrap(`<path d="M14 3L6 7v7c0 5 3.5 8.5 8 10.5 4.5-2 8-5.5 8-10.5V7l-8-4z"/><path d="M14 7v12M9 12h10"/>`),
  tac_fire: wrap(`<path d="M14 3c3 4 6 7 6 12a6 6 0 1 1-12 0c0-3 2-6 4-8 0 2 1 3 2 3 0-3 0-5 0-7z"/>`),
  tac_lead: wrap(`<path d="M7 12a7 7 0 0 1 14 0v8l-7 4-7-4v-8z"/><path d="M14 9v10M10 13h8"/>`),
  tac_slowmo: wrap(`<path d="M8 4h12M8 24h12M9 4c0 5 5 7 5 10s-5 5-5 10M19 4c0 5-5 7-5 10s5 5 5 10"/>`),
  lens_terrain: wrap(`<path d="M3 22l7-12 5 7 4-5 6 10H3z"/>`),
  lens_political: wrap(`<path d="M4 19l2-10 5 4 3-7 3 7 5-4 2 10H4z"/><path d="M5 22h18"/>`),
  lens_parchment: wrap(`<path d="M7 5h14v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M9 10h10M9 14h8M9 18h6"/>`),
  lens_winter: wrap(`<path d="M14 3v22M4.5 8.5l19 11M23.5 8.5l-19 11"/><path d="M11 6l3 3 3-3M11 22l3-3 3 3"/>`),
};

for (const [slug, svg] of Object.entries(SVGS)) {
  fs.writeFileSync(path.join(OUT_DIR, `${slug}.svg`), svg, 'utf8');
}
console.log(`Generated ${Object.keys(SVGS).length} hammered-brass sovereign SVGs.`);
