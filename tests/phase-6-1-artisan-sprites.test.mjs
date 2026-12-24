import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ARCH_SPRITE_PATHS,
  NAMED_SEAT_SPRITE_PATHS,
  NAMED_SEAT_WINTER_SPRITE_PATHS
} from '../game/terrain-baker.js';

const ROOT = process.cwd();

test('Phase 6.1 — All 17 extracted hand-inked architectural sprites are valid 512x512 RGBA PNGs', () => {
  const entries = Object.entries(ARCH_SPRITE_PATHS);
  assert.equal(entries.length, 17);
  for (const [key, rel] of entries) {
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing architectural sprite: ${rel}`);
    const buf = fs.readFileSync(abs);
    // PNG magic header + IHDR width/height = 512x512, color type 6 (RGBA)
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${key} is not a valid PNG`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const colorType = buf[25];
    assert.equal(width, 512, `${key} expected width 512, got ${width}`);
    assert.equal(height, 512, `${key} expected height 512, got ${height}`);
    assert.equal(colorType, 6, `${key} expected RGBA PNG color type 6, got ${colorType}`);
    assert.ok(buf.length > 20000, `${key} PNG unexpectedly tiny (${buf.length} bytes)`);
  }
});

test('Phase 6.1 — All 13 unified capital seats + 13 winter seats exist as 512px hand-inked WebPs', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/sprites/seats/manifest.json'), 'utf8'));
  assert.equal(manifest.style, 'hand-inked-artisan-2d');
  assert.equal(manifest.resolutionPx, 512);
  assert.equal(Object.keys(NAMED_SEAT_SPRITE_PATHS).length, 13);
  assert.equal(Object.keys(NAMED_SEAT_WINTER_SPRITE_PATHS).length, 13);

  for (const rel of [...Object.values(NAMED_SEAT_SPRITE_PATHS), ...Object.values(NAMED_SEAT_WINTER_SPRITE_PATHS)]) {
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing unified seat WebP: ${rel}`);
    const buf = fs.readFileSync(abs);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${rel} must be RIFF/WEBP`);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${rel} must be WEBP`);
  }
});
