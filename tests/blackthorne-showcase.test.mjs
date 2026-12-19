import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { audio } from '../game/audio.js';
import { FRONTIER_PROP_SPRITE_PATHS } from '../game/terrain-baker.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('All 6-stage Blackthorne showcase references, Blender renders & highland frontier props exist on disk', () => {
  const requiredFiles = [
    'showcase.html',
    'game/showcase.css',
    'game/blackthorne-showcase.js',
    'assets/showcase/refs/blackthorne-ref-west.jpg',
    'assets/showcase/refs/blackthorne-ref-east.jpg',
    'assets/showcase/refs/blackthorne-ref-front.jpg',
    'assets/showcase/refs/blackthorne-ref-rear.jpg',
    'assets/showcase/blackthorne-hero-lit.webp',
    'assets/showcase/blackthorne-hero-unlit.webp',
    'assets/showcase/blackthorne-turntable-24.webp',
    'assets/showcase/great-hall-cockpit-frame.png',
    'assets/showcase/widows-notch-ruin.webp',
    'assets/sprites/props/frontier/black-pine-bough.webp',
    'assets/sprites/props/frontier/basalt-boundary-pillar.webp',
    'assets/sprites/props/frontier/frontier-cairn-cluster.webp',
    'assets/sprites/props/frontier/watch-brazier-heather.webp',
  ];

  for (const rel of requiredFiles) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing showcase/frontier asset: ${rel}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 1024, `Asset suspiciously small (${stat.size}B): ${rel}`);
  }

  for (const key of ['frontier-pine', 'frontier-pillar', 'frontier-cairn', 'frontier-brazier', 'widows-notch-ruin']) {
    assert.ok(FRONTIER_PROP_SPRITE_PATHS[key], `FRONTIER_PROP_SPRITE_PATHS missing ${key}`);
  }
});

test('Showcase HTML & Hybrid 2D/3D engine preserve zero-npm-dependency invariants and portal links', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(Object.keys(pkg.dependencies || {}).length, 0, 'package.json must keep 0 runtime npm dependencies');

  const stage3dSrc = fs.readFileSync(path.join(ROOT, 'game/scene3d/blackthorne-stage-3d.js'), 'utf8');
  assert.match(stage3dSrc, /\.\.\/vendor\/three\/three\.module\.min\.js/, 'Must load self-hosted Three.js ESM');
  assert.match(stage3dSrc, /blackthorne-keep\.glb/, 'Must load 8K-baked Blackthorne Keep GLB');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const gameHtml = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.mjs'), 'utf8');
  const distSrc = fs.readFileSync(path.join(ROOT, 'scripts/package-static-dist.mjs'), 'utf8');
  assert.match(indexHtml, /href="\.\/showcase\.html"/);
  assert.match(gameHtml, /href="\.\/showcase\.html"/);
  assert.match(serverSrc, /'showcase\.html'/);
  assert.match(distSrc, /'showcase\.html'/);
});

test('Audio engine supports smooth interior/exterior acoustic crossfade mode safely', () => {
  assert.equal(typeof audio.setInteriorAcousticMode, 'function');
  assert.equal(audio.setInteriorAcousticMode(true), true);
  assert.equal(audio.interiorAcousticMode, true);
  assert.equal(audio.setInteriorAcousticMode(false), false);
  assert.equal(audio.interiorAcousticMode, false);
});

test('Sovereign Seat Command Chamber [E] renders live simulation instruments & Signal Brazier switch', () => {
  const sim = new GameSimulation();
  const blackthorne = CANON_SETTLEMENTS.find((s) => s.id === 'blackthorne_keep');
  assert.ok(blackthorne);

  const htmlLit = renderSettlementHubHTML(blackthorne, 'command_chamber', sim, { viewMode: 'sovereign_seat' });
  assert.match(htmlLit, /data-testid="command-chamber-cockpit"/);
  assert.match(htmlLit, /great-hall-cockpit-frame\.png/);
  assert.match(htmlLit, /data-action="toggle-watch-beacons"/);
  assert.match(htmlLit, /Beacons Lit/);
  assert.match(htmlLit, /Day 1 · 06:00/);

  sim.state.livingRealm = { ...(sim.state.livingRealm || {}), watchBeaconsLit: false };
  const htmlDark = renderSettlementHubHTML(blackthorne, 'command_chamber', sim, { viewMode: 'sovereign_seat' });
  assert.match(htmlDark, /Beacons Dark/);
  assert.match(htmlDark, /blackthorne-hero-unlit\.webp/);
});
