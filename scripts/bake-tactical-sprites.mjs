/**
 * Phase 3.3 Grounded 2D Tactical Unit Sprite-Sheet Baker (scripts/bake-tactical-sprites.mjs)
 * Produces 6 austere northern medieval troop archetype SVG sprite sheets (each containing
 * 6 animation frames: idle, march, shieldwall, attack, wounded, routed) + assets/sprites/units/manifest.json.
 * Strictly Pure-2D, zero runtime npm dependencies, zero fantasy glow.
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('assets/sprites/units');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STATES = ['idle', 'march', 'shieldwall', 'attack', 'wounded', 'routed'];

const ARCHETYPES = [
  { id: 'black_banner', name: 'Black Banner Sworn Cadre', armor: '#1c2028', trim: '#d4b36e', cloak: '#11151d', weapon: 'longsword_shield', mount: false },
  { id: 'domain_wardens', name: 'Domain Permanent Wardens', armor: '#2e3540', trim: '#aeb8c7', cloak: '#243038', weapon: 'halberd', mount: false },
  { id: 'steppe_horse_archers', name: 'Steppe Horse Archers', armor: '#4a3d2f', trim: '#c79e54', cloak: '#5a432d', weapon: 'recurve_bow', mount: true },
  { id: 'avarran_lancers', name: 'Avarran Pass-Knights', armor: '#3b424c', trim: '#c4cdd9', cloak: '#2d3a4b', weapon: 'lance', mount: true },
  { id: 'ordel_pikemen', name: 'Ordel River Pikemen', armor: '#2f3d44', trim: '#92b3bf', cloak: '#1e323c', weapon: 'pike', mount: false },
  { id: 'thornwald_vanguard', name: 'Thornwald Heavy Infantry', armor: '#363b30', trim: '#b4a57c', cloak: '#233322', weapon: 'axe_shield', mount: false }
];

function renderFrame(arch, state, fx) {
  const cx = fx + 32;
  const bob = state === 'march' ? -2 : state === 'attack' ? -1 : state === 'wounded' ? 4 : 0;
  const lean = state === 'attack' ? 4 : state === 'routed' ? -5 : 0;
  const opacity = state === 'wounded' ? '0.82' : '1';
  const shieldShift = state === 'shieldwall' ? -4 : 0;
  const weaponRot = state === 'attack' ? 35 : state === 'shieldwall' ? -10 : state === 'routed' ? -45 : 0;

  const horseSvg = arch.mount
    ? `<ellipse cx="${cx}" cy="46" rx="18" ry="8" fill="#3a2f26" stroke="#18120d" stroke-width="1.4"/>
       <circle cx="${cx + 15}" cy="40" r="4.5" fill="#3a2f26" stroke="#18120d" stroke-width="1.2"/>`
    : `<ellipse cx="${cx}" cy="54" rx="11" ry="3.2" fill="rgba(0,0,0,0.38)"/>`;

  const weaponSvg = arch.weapon === 'pike' || arch.weapon === 'halberd' || arch.weapon === 'lance'
    ? `<line x1="${cx + 8 + lean}" y1="${42 + bob}" x2="${cx + 18 + lean}" y2="${10 + bob}" stroke="#cfd6e0" stroke-width="2" transform="rotate(${weaponRot} ${cx + 8} ${34})"/>`
    : arch.weapon === 'recurve_bow'
      ? `<path d="M ${cx + 10} ${20 + bob} Q ${cx + 18} ${32 + bob} ${cx + 10} ${44 + bob}" fill="none" stroke="#c79e54" stroke-width="2"/>`
      : `<line x1="${cx + 9 + lean}" y1="${38 + bob}" x2="${cx + 19 + lean}" y2="${18 + bob}" stroke="#dce2ea" stroke-width="2.2" transform="rotate(${weaponRot} ${cx + 9} ${34})"/>`;

  const shieldSvg = (arch.weapon.includes('shield') || state === 'shieldwall')
    ? `<path d="M ${cx - 12 + shieldShift} ${26 + bob} L ${cx - 2 + shieldShift} ${26 + bob} L ${cx - 2 + shieldShift} ${39 + bob} L ${cx - 7 + shieldShift} ${45 + bob} L ${cx - 12 + shieldShift} ${39 + bob} Z" fill="${arch.armor}" stroke="${arch.trim}" stroke-width="1.6"/>`
    : '';

  return `<g opacity="${opacity}">
    ${horseSvg}
    <path d="M ${cx - 9} ${28 + bob} L ${cx + 9} ${28 + bob} L ${cx + 11} ${49 + bob} L ${cx - 11} ${49 + bob} Z" fill="${arch.cloak}" stroke="#0b0d12" stroke-width="1.2"/>
    <rect x="${cx - 7 + lean}" y="${25 + bob}" width="14" height="17" rx="3" fill="${arch.armor}" stroke="${arch.trim}" stroke-width="1.3"/>
    <circle cx="${cx + lean}" cy="${18 + bob}" r="6.2" fill="${arch.armor}" stroke="${arch.trim}" stroke-width="1.4"/>
    <line x1="${cx - 4 + lean}" y1="${18 + bob}" x2="${cx + 4 + lean}" y2="${18 + bob}" stroke="#080a0f" stroke-width="1.8"/>
    ${shieldSvg}
    ${weaponSvg}
  </g>`;
}

const manifest = {
  version: '3.3.0',
  frameWidth: 64,
  frameHeight: 64,
  states: STATES,
  units: {}
};

for (const arch of ARCHETYPES) {
  const frames = STATES.map((st, idx) => renderFrame(arch, st, idx * 64)).join('\n');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${STATES.length * 64}" height="64" viewBox="0 0 ${STATES.length * 64} 64">\n${frames}\n</svg>\n`;
  const fname = `${arch.id}.svg`;
  fs.writeFileSync(path.join(OUT_DIR, fname), svg, 'utf8');
  manifest.units[arch.id] = {
    id: arch.id,
    name: arch.name,
    spriteSheet: `assets/sprites/units/${fname}`,
    frameWidth: 64,
    frameHeight: 64,
    frames: STATES.length,
    states: STATES
  };
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`Baked ${ARCHETYPES.length} grounded 6-state 2D tactical unit sprite sheets -> assets/sprites/units/`);
