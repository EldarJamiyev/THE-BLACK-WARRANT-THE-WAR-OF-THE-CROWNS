#!/usr/bin/env node
/**
 * Generates ornate heraldic SVG ornaments for The Northern Sovereign Interface Collector's Polish:
 * - garamov_crest.svg (Crimson & Hammered Gold Heater Shield)
 * - eagle_watermark.svg (Subtle Double-Headed Eagle Watermark for Aged Vellum)
 * - wax_seal.svg (Embossed Wax Crimson Seal)
 * - slider_knob.svg (Circular Hammered-Brass Slider Knob)
 * - roman_1.svg .. roman_5.svg (Octagonal Brass Roman Numeral Medallions I-V)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'black_warrant_godot', 'assets', 'icons', 'sovereign');
fs.mkdirSync(OUT, { recursive: true });

const FILES = {
  'garamov_crest.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="54" viewBox="0 0 48 54">
  <path d="M24 3 L43 9.5 V25.5 C43 37.5 34.8 46.2 24 51 C13.2 46.2 5 37.5 5 25.5 V9.5 Z" fill="#6F2326" stroke="#C8A862" stroke-width="2.6"/>
  <path d="M24 6.5 L39.5 12 V25.2 C39.5 35.2 32.8 42.6 24 46.8 C15.2 42.6 8.5 35.2 8.5 25.2 V12 Z" fill="none" stroke="#E5CC8A" stroke-width="1"/>
  <g fill="#DFC27D" stroke="#421416" stroke-width="0.6">
    <path d="M24 14 L27 19 L34 17 L30 24 L36 27 L28 29 L31 37 L24 33 L17 37 L20 29 L12 27 L18 24 L14 17 L21 19 Z"/>
    <circle cx="20.5" cy="14.5" r="2.2"/>
    <circle cx="27.5" cy="14.5" r="2.2"/>
    <path d="M21 10.5 L24 8.5 L27 10.5 L25.8 12.2 H22.2 Z"/>
  </g>
</svg>\n`,

  'eagle_watermark.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <g fill="#B09868" fill-opacity="0.16" stroke="#9B8254" stroke-opacity="0.22" stroke-width="2">
    <path d="M120 42 L134 68 L178 52 L162 96 L208 112 L166 134 L182 184 L138 158 L120 198 L102 158 L58 184 L74 134 L32 112 L78 96 L62 52 L106 68 Z"/>
    <path d="M98 46 C92 34 80 34 74 44 C82 48 92 52 102 58 Z"/>
    <path d="M142 46 C148 34 160 34 166 44 C158 48 148 52 138 58 Z"/>
    <path d="M104 26 L120 14 L136 26 L130 36 H110 Z"/>
    <circle cx="120" cy="116" r="20" fill="#E8DEC8" fill-opacity="0.45"/>
    <path d="M112 108 H128 V124 L120 130 L112 124 Z"/>
  </g>
</svg>\n`,

  'wax_seal.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="15.5" fill="#7D2629" stroke="#C8A862" stroke-width="1.6"/>
  <circle cx="18" cy="18" r="11.5" fill="#631C1F" stroke="#A6484B" stroke-width="1.2"/>
  <path d="M18 10 L21 15 L25 14 L22 19 L25 24 L18 21.5 L11 24 L14 19 L11 14 L15 15 Z" fill="#B8565A"/>
</svg>\n`,

  'slider_knob.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22">
  <defs>
    <radialGradient id="g" cx="38%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#F2DFA9"/>
      <stop offset="55%" stop-color="#C29E56"/>
      <stop offset="100%" stop-color="#6B5124"/>
    </radialGradient>
  </defs>
  <circle cx="11" cy="11" r="9.5" fill="url(#g)" stroke="#231910" stroke-width="1.6"/>
  <circle cx="11" cy="11" r="4.5" fill="none" stroke="#F6E6B8" stroke-opacity="0.55" stroke-width="1"/>
</svg>\n`,
};

const ROMANS = ['I', 'II', 'III', 'IV', 'V'];
ROMANS.forEach((num, idx) => {
  FILES[`roman_${idx + 1}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44">
  <polygon points="14,3 30,3 41,14 41,30 30,41 14,41 3,30 3,14" fill="#5A462C" stroke="#C7A660" stroke-width="2.2"/>
  <polygon points="15.8,6.5 28.2,6.5 37.5,15.8 37.5,28.2 28.2,37.5 15.8,37.5 6.5,28.2 6.5,15.8" fill="#3B2E1E" stroke="#DFC37E" stroke-width="1"/>
  <text x="22" y="28" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="18" fill="#EFE0B8">${num}</text>
</svg>\n`;
});

for (const [name, svg] of Object.entries(FILES)) {
  fs.writeFileSync(path.join(OUT, name), svg, 'utf8');
}
console.log(`✓ Generated ${Object.keys(FILES).length} ornate heraldic SVG craft assets.`);
