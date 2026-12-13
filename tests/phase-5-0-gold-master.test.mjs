import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();

test('Phase 5.0 — Offline-First PWA manifest.webmanifest and tiered sw.js satisfy security & caching invariants', () => {
  const manifestPath = path.join(ROOT, 'manifest.webmanifest');
  const swPath = path.join(ROOT, 'sw.js');
  assert.ok(fs.existsSync(manifestPath), 'Missing manifest.webmanifest');
  assert.ok(fs.existsSync(swPath), 'Missing sw.js');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#0b0e14');
  assert.equal(manifest.start_url, './game.html');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  const swTxt = fs.readFileSync(swPath, 'utf8');
  assert.ok(swTxt.includes("url.pathname.startsWith('/api/')"), 'sw.js must strictly exclude /api/* from caching');
  assert.match(swTxt, /bw-(?:gold-v5|artisan-v6)\.\d+\.\d+/, 'sw.js must carry versioned release cache key');
  assert.ok(swTxt.includes('./assets/audio/sfx/wax-seal.mp3'), 'sw.js must precache Tier 0 boot SFX');

  const html = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  assert.ok(html.includes('rel="manifest" href="./manifest.webmanifest"'), 'game.html must link manifest.webmanifest');
});

test('Phase 5.0 — Upgraded Gold Master Release Preflight Gate passes with 0 errors', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts/release-preflight.mjs')], { encoding: 'utf8' });
  assert.ok(out.includes('Phase 5.0 Gold Master Release Preflight Gate PASSED'));
  assert.ok(out.includes('106/106'));
  assert.ok(out.includes('Offline-First PWA shell verified'));
});
