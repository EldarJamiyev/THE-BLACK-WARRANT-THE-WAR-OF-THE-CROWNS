#!/usr/bin/env node
/**
 * Standalone Canonical Vault & Eldar Garamov 100/100 Peak-Human Validator
 * Validates black_warrant_godot/data/*.json, world/*.png, and every referenced asset path.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'black_warrant_godot', 'data');
const WORLD_DIR = path.join(ROOT, 'black_warrant_godot', 'world');

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function readJson(rel) {
  const full = path.join(DATA_DIR, rel);
  if (!fs.existsSync(full)) fail(`Missing Godot Vault file: ${rel}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

const charsDoc = readJson('characters.json');
const locsDoc = readJson('locations.json');
const cardsDoc = readJson('story_cards.json');
const songsDoc = readJson('songs.json');

const chars = Array.isArray(charsDoc.characters) ? charsDoc.characters : [];
const settlements = Array.isArray(locsDoc.settlements) ? locsDoc.settlements : [];
const polities = Array.isArray(locsDoc.polities) ? locsDoc.polities : [];
const cards = Array.isArray(cardsDoc.cards) ? cardsDoc.cards : [];
const tracks = Array.isArray(songsDoc.songs) ? songsDoc.songs : (Array.isArray(songsDoc.tracks) ? songsDoc.tracks : []);

if (chars.length < 128) fail(`Expected >= 128 characters, found ${chars.length}`);
if (settlements.length < 120) fail(`Expected >= 120 settlements, found ${settlements.length}`);
if (polities.length < 13) fail(`Expected >= 13 polities, found ${polities.length}`);
if (cards.length < 1031) fail(`Expected >= 1031 Story Cards, found ${cards.length}`);
if (tracks.length < 40) fail(`Expected >= 40 MP3 tracks, found ${tracks.length}`);

// Verify Eldar Garamov 100/100 Peak-Human Canon
const eldar = chars.find((c) => c.id === 'eldar_garamov' || /eldar garamov/i.test(c.name || ''));
if (!eldar) fail('Eldar Garamov missing from characters.json');
const stats = eldar.stats || {};
for (const key of ['honour', 'command', 'martial', 'diplomacy', 'resolve']) {
  if (Number(stats[key]) !== 100) {
    fail(`Eldar Garamov canon violation: stats.${key} = ${stats[key]} (must be 100)`);
  }
}

// Verify world raster maps exist
for (const mapFile of ['heightmap.png', 'polity_map.png', 'river_map.png']) {
  const full = path.join(WORLD_DIR, mapFile);
  if (!fs.existsSync(full) || fs.statSync(full).size < 1024) {
    fail(`Missing or empty world raster: black_warrant_godot/world/${mapFile}`);
  }
}

// Audit every asset path referenced across all 4 JSON files
const missing = [];
const browserLegacyRefs = [];
for (const fileName of ['characters.json', 'locations.json', 'story_cards.json', 'songs.json']) {
  const raw = fs.readFileSync(path.join(DATA_DIR, fileName), 'utf8');
  for (const m of raw.matchAll(/"(assets\/[^"]+)"/g)) {
    const rel = m[1];
    if (/^assets\/(showcase|map-plates|sprites)\//.test(rel)) {
      browserLegacyRefs.push(`${fileName}:${rel}`);
    }
    if (!fs.existsSync(path.join(ROOT, rel))) {
      missing.push(`${fileName}:${rel}`);
    }
  }
}

if (missing.length > 0) {
  fail(`Missing ${missing.length} asset(s) referenced by Godot Vault: ${missing.slice(0, 8).join(', ')}`);
}
if (browserLegacyRefs.length > 0) {
  console.warn(`! Note: ${browserLegacyRefs.length} Vault reference(s) point to browser-legacy asset dirs: ${browserLegacyRefs.slice(0, 8).join(', ')}`);
}

// Protect 240 canonical JPG artworks (recursive walk inside assets/art/)
function countJpgs(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) total += countJpgs(p);
    else if (/\.(jpe?g)$/i.test(ent.name)) total += 1;
  }
  return total;
}
const jpgCount = countJpgs(path.join(ROOT, 'assets', 'art'));
if (jpgCount < 240) {
  fail(`Canonical artwork protection breach: found ${jpgCount} JPGs in assets/art/ (expected >= 240)`);
}

console.log(
  `✓ Godot Vault verified: ${chars.length} chars (Eldar 100/100), ${settlements.length} settlements, ${polities.length} polities, ${cards.length} Story Cards, ${tracks.length} MP3s, ${jpgCount} canonical JPGs.`
);
