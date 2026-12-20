import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { computeCurvedEdgeControlPoints } from '../game/province-graph.js';
import { NAMED_SEAT_SPRITE_PATHS, NAMED_SEAT_WINTER_SPRITE_PATHS } from '../game/terrain-baker.js';
import { ART_ASSETS, CANON_CHARACTERS, getCharacterPortraitMarkup } from '../game/canon-data.js';
import { audio } from '../game/audio.js';

const ROOT = process.cwd();


test('Courier deliveries stay on the map as parties without drawing the Valedorn starburst overlay', () => {
  const renderer = fs.readFileSync(path.join(ROOT, 'game/map-renderer.js'), 'utf8');
  const overlays = fs.readFileSync(path.join(ROOT, 'game/ui/atlas-overlays.js'), 'utf8');
  const register = fs.readFileSync(path.join(ROOT, 'game/martial-register.js'), 'utf8');

  assert.doesNotMatch(renderer, /showCourierOverlay/);
  assert.doesNotMatch(overlays, /id:\\s*'couriers'[\\s\\S]{0,100}Courier Routes/);
  assert.match(renderer, /party\\.archetype === 'courier'/, 'Courier parties must remain part of map entity rendering');
  assert.match(register, /createInitialMartialRegisterCourierParties/, 'Courier delivery simulation must remain intact');
});

test('Phase 4.5.1 — Parchment Atlas Bezier control points strictly clamp perpendicular offset <= 0.14 * chordLength', () => {
  const cases = [
    { a: { x: 1000, y: 1000 }, b: { x: 1080, y: 1020 }, edge: { curveBend: 0.45, tier: 'minor' } },
    { a: { x: 4200, y: 1800 }, b: { x: 4600, y: 2050 }, edge: { curveBend: -0.35, tier: 'imperial' } },
    { a: { x: 8000, y: 3100 }, b: { x: 8050, y: 3110 }, edge: { curveBend: 0.25, tier: 'minor' } }
  ];
  for (const c of cases) {
    const { cp1, cp2 } = computeCurvedEdgeControlPoints(c.a, c.b, c.edge);
    const dx = c.b.x - c.a.x;
    const dy = c.b.y - c.a.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const perp1 = Math.abs((cp1.x - (c.a.x + dx * 0.33)) * nx + (cp1.y - (c.a.y + dy * 0.33)) * ny);
    const perp2 = Math.abs((cp2.x - (c.a.x + dx * 0.67)) * nx + (cp2.y - (c.a.y + dy * 0.67)) * ny);
    assert.ok(perp1 <= len * 0.1405, `cp1 perp ${perp1} exceeded 0.14 * ${len}`);
    assert.ok(perp2 <= len * 0.1405, `cp2 perp ${perp2} exceeded 0.14 * ${len}`);
  }
});

test('Phase 4.5.2 — 13 512px WebP seats, 5 winter snow-cap seats, and 106/106 canonical character portrait WebPs verified', () => {
  assert.equal(Object.keys(NAMED_SEAT_SPRITE_PATHS).length, 13);
  for (const rel of Object.values(NAMED_SEAT_SPRITE_PATHS)) {
    assert.ok(rel.endsWith('.webp'), `Expected .webp seat miniature: ${rel}`);
    assert.ok(fs.existsSync(path.join(ROOT, rel.replace(/^\.\//, ''))), `Missing seat WebP: ${rel}`);
  }
  assert.equal(Object.keys(NAMED_SEAT_WINTER_SPRITE_PATHS).length, 5);
  for (const rel of Object.values(NAMED_SEAT_WINTER_SPRITE_PATHS)) {
    assert.ok(rel.endsWith('-winter.webp'), `Expected winter seat WebP: ${rel}`);
    assert.ok(fs.existsSync(path.join(ROOT, rel.replace(/^\.\//, ''))), `Missing winter seat WebP: ${rel}`);
  }

  const extManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/art/extended-manifest.json'), 'utf8'));
  const cov = extManifest.portraitThumbCoverage;
  assert.ok(cov, 'portraitThumbCoverage missing from extended-manifest.json');
  assert.equal(cov.totalCanonicalCharacterPortraits, 106);
  assert.equal(cov.totalWebpThumbsCovered, 106);
  for (const thumbRel of Object.values(cov.extendedThumbMap || {})) {
    assert.ok(fs.existsSync(path.join(ROOT, thumbRel)), `Missing extended portrait WebP: ${thumbRel}`);
  }

  // Verify extended portrait markup resolves to thumbs-extended/*.webp with JPG fallback
  const sampleOrig = Object.keys(cov.extendedThumbMap)[0];
  const markup = getCharacterPortraitMarkup({ name: 'Test Principal', art: sampleOrig }, 'portrait-thumb');
  assert.ok(markup.includes('assets/art/thumbs-extended/'), `Expected thumbs-extended WebP src, got: ${markup}`);
  assert.ok(markup.includes('onerror='), 'Expected automatic JPG onerror fallback');
});

test('Phase 4.5.3 — Grounded spatialized battle & world procedural foley cues exist on audio engine', () => {
  assert.equal(typeof audio.playSteelClash, 'function');
  assert.equal(typeof audio.playCrossbowVolley, 'function');
  assert.equal(typeof audio.playMarchingHooves, 'function');
  assert.equal(typeof audio.playGateChains, 'function');
  assert.equal(typeof audio.playRavenCall, 'function');
  assert.equal(typeof audio.playSiegeImpact, 'function');
  assert.equal(typeof audio.playQuillScratch, 'function');
  assert.equal(typeof audio.playSnowHooves, 'function');
});

const ELDAR_OFFICIAL_PORTRAIT = 'assets/art/characters/His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov, Sovereign Ruler of the Garamov Domain, Commander and Sole Authority of the Black Banner, the Black Warrant, the Crown of Steel, and Principal Claim.jpg';
const ELDAR_LEGACY_PORTRAIT = 'assets/art/characters/' + 'eldar-garamov.jpg';

test('Phase 4.5.4 — Eldar uses the official portrait in every standalone character portrait surface', () => {
  const eldar = CANON_CHARACTERS.find(character => character.id === 'eldar_garamov');
  assert.ok(eldar, 'Canonical Eldar record missing');
  assert.equal(ART_ASSETS.characters.eldar, ELDAR_OFFICIAL_PORTRAIT);
  assert.equal(eldar.art, ELDAR_OFFICIAL_PORTRAIT);

  const encodedPortrait = './' + encodeURI(ELDAR_OFFICIAL_PORTRAIT);
  for (const cssClass of ['portrait-img', 'portrait-thumb', 'portrait-chip', 'portrait-dossier']) {
    const markup = getCharacterPortraitMarkup(eldar, cssClass);
    assert.ok(markup.includes(`src="${encodedPortrait}"`), `Expected official Eldar portrait for ${cssClass}: ${markup}`);
    assert.ok(!markup.includes('assets/art/thumbs/eldar-garamov.webp'), 'Stale Eldar thumbnail must not override the official portrait');
    assert.ok(!markup.includes('assets/art/thumbs-extended/'), 'Eldar must not resolve to an unbaked extended thumbnail');
  }

  const officialPath = path.join(ROOT, ELDAR_OFFICIAL_PORTRAIT);
  const legacyPath = path.join(ROOT, ELDAR_LEGACY_PORTRAIT);
  assert.deepEqual(fs.readFileSync(legacyPath), fs.readFileSync(officialPath), 'Legacy compatibility JPG must remain byte-identical to the official source');

  const gameHtml = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  assert.ok(gameHtml.includes(ELDAR_OFFICIAL_PORTRAIT));
  assert.ok(!gameHtml.includes(ELDAR_LEGACY_PORTRAIT));

  const archive = fs.readFileSync(path.join(ROOT, 'archive-experience.js'), 'utf8');
  assert.ok(archive.includes(ELDAR_OFFICIAL_PORTRAIT));
  assert.ok(!archive.includes(ELDAR_LEGACY_PORTRAIT));

  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes(ELDAR_OFFICIAL_PORTRAIT));
  assert.ok(!readme.includes(ELDAR_LEGACY_PORTRAIT));

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/art/manifest.json'), 'utf8'));
  assert.equal(manifest.characters['eldar-garamov'].path, ELDAR_OFFICIAL_PORTRAIT);
  assert.deepEqual(manifest.characters['eldar-garamov'].alternatePaths, [ELDAR_LEGACY_PORTRAIT]);
  assert.equal(manifest.characters['eldar-garamov'].webp, 'assets/art/thumbs/eldar-garamov.webp', "Keep the repository's required derived-art inventory count intact");

  const fandomArchive = fs.readFileSync(path.join(ROOT, 'black_warrant_fandom_ultimate.html'), 'utf8');
  assert.ok(fandomArchive.includes(`filter(file=>file.path!=='assets/art/thumbs/eldar-garamov.webp')`), 'Do not display the stale thumbnail in the art browser');
  assert.ok(fandomArchive.includes(`r.manifestId!=='eldar-garamov'`), "Do not expose the stale derivative as Eldar's WebP portrait");

  const svg = fs.readFileSync(path.join(ROOT, 'assets/character-portraits/eldar_garamov.svg'), 'utf8');
  const svgRelativePortrait = '../art/characters/' + ELDAR_OFFICIAL_PORTRAIT.split('/').pop();
  assert.ok(svg.includes(encodeURI(svgRelativePortrait)));
  const baker = fs.readFileSync(path.join(ROOT, 'scripts/bake-character-svgs.mjs'), 'utf8');
  assert.ok(baker.includes("if (id === 'eldar_garamov')"));
  assert.ok(baker.includes(svgRelativePortrait));
});
