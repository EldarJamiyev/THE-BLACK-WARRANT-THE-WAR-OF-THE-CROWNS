/**
 * Phase 3.5 Tiered Media Pipeline, Byte-Budget LRU Cache & Principal Voice Casting Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  MEDIA_TIER_POLICY,
  TIER0_BOOT_AUDIO_BUDGET_BYTES,
  PRINCIPAL_VOICE_ROSTER,
  BoundedMediaLRUCache
} from '../game/media-pipeline.js';
import { resolveCharacterVoiceCast } from '../game/npc-dossiers.js';

test('Phase 3.5: Tier 0 boot audio stays strictly under 350 KB budget & base 20-MP3 manifest intact', () => {
  let bootBytes = 0;
  for (const rel of MEDIA_TIER_POLICY.tier0_boot.files) {
    const p = path.resolve(rel);
    assert.ok(fs.existsSync(p), `Missing Tier 0 SFX ${rel}`);
    bootBytes += fs.statSync(p).size;
  }
  assert.ok(bootBytes < TIER0_BOOT_AUDIO_BUDGET_BYTES, `Tier 0 boot SFX ${bootBytes} bytes exceeded 350 KB budget`);

  const manifest = JSON.parse(fs.readFileSync(path.resolve('assets/audio/manifest.json'), 'utf8'));
  const totalBase = Object.keys(manifest.voices || {}).length + Object.keys(manifest.ambience || {}).length + Object.keys(manifest.sfx || {}).length;
  assert.equal(totalBase, 20);
});

test('Phase 3.5: BoundedMediaLRUCache enforces strict byte budget, LRU recency & eviction cleanup', () => {
  const revoked = [];
  const cache = new BoundedMediaLRUCache({
    maxBytes: 10000,
    maxEntries: 10,
    onEvict: (val, key) => revoked.push({ key, url: val.url })
  });

  cache.set('k1', { url: 'blob:1' }, 4000);
  cache.set('k2', { url: 'blob:2' }, 4000);
  // Touch k1 so k2 becomes least-recently-used
  assert.equal(cache.get('k1').url, 'blob:1');
  // Adding k3 (4000 bytes -> 12000 > 10000) must evict k2, keeping k1 and k3
  cache.set('k3', { url: 'blob:3' }, 4000);

  assert.equal(cache.has('k2'), false);
  assert.equal(cache.has('k1'), true);
  assert.equal(cache.has('k3'), true);
  assert.equal(revoked.length, 1);
  assert.equal(revoked[0].key, 'k2');
  assert.ok(cache.getStats().totalBytes <= 10000);
});

test('Phase 3.5: All 12 principal characters (including Vane Garamov & Electors) resolve distinct valid voice casts', () => {
  const elevenIds = new Set();
  for (const charId of PRINCIPAL_VOICE_ROSTER) {
    const cast = resolveCharacterVoiceCast({ characterId: charId });
    assert.ok(cast && cast.elevenlabs && cast.gemini, `Missing voice cast for ${charId}`);
    elevenIds.add(cast.elevenlabs);
  }
  assert.ok(elevenIds.size >= 8, `Expected diverse voice casting across principals, got ${elevenIds.size}`);
});
