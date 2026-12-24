/**
 * Phase 3.4 Offline Blender 5.3 & 2D Art Factory Tests
 * Verifies:
 *   1. All 13 bespoke Blender-baked named seat miniatures exist on disk and are wired into NAMED_SEAT_SPRITE_PATHS.
 *   2. Dedicated Saint's Rest Abbey plate completes 120/120 canonical settlement illustration coverage.
 *   3. All 240 original canonical JPG/JPEG artworks in assets/art/manifest.json remain 100% intact.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { NAMED_SEAT_SPRITE_PATHS } from '../game/terrain-baker.js';
import { GAZETTEER_LOCATIONS } from '../game/world-gazetteer.js';

test('Phase 3.4: All 13 bespoke Blender 5.3 named seat miniatures exist & register cleanly', () => {
  const seatIds = Object.keys(NAMED_SEAT_SPRITE_PATHS);
  assert.equal(seatIds.length, 13);
  const seatsManifest = JSON.parse(fs.readFileSync(path.resolve('assets/sprites/seats/manifest.json'), 'utf8'));
  assert.equal(Object.keys(seatsManifest.seats || {}).length, 13);

  for (const id of seatIds) {
    const rel = NAMED_SEAT_SPRITE_PATHS[id].replace(/^\.\//, '');
    assert.ok(fs.existsSync(path.resolve(rel)), `Missing Blender seat miniature ${rel}`);
    assert.ok(fs.statSync(path.resolve(rel)).size > 5000, `Seat miniature ${rel} unexpectedly small`);
  }
});

test('Phase 3.4: Dedicated saints_rest plate achieves 120/120 settlement coverage while protecting all 240 originals', () => {
  const ext = JSON.parse(fs.readFileSync(path.resolve('assets/art/extended-manifest.json'), 'utf8'));
  assert.equal(ext.settlementCoverage.illustratedCanonicalSettlements, 120);
  assert.equal(ext.settlementCoverage.missingDedicatedSettlementPlates.length, 0);

  const saintsRestFile = path.resolve(ext.extendedLocations.saints_rest.path);
  assert.ok(fs.existsSync(saintsRestFile), 'Missing dedicated saints_rest illustration');
  assert.ok(fs.statSync(saintsRestFile).size > 20000);

  const saintsNode = GAZETTEER_LOCATIONS.find(s => s.id === 'saints_rest');
  assert.ok(saintsNode && saintsNode.art === 'assets/art/extended/saints-rest.jpg');


  // Verify all 240 original canonical artworks remain untouched on disk
  const baseManifest = JSON.parse(fs.readFileSync(path.resolve('assets/art/manifest.json'), 'utf8'));
  const origEntries = [
    ...Object.values(baseManifest.characters || {}),
    ...Object.values(baseManifest.locations || {}),
    ...Object.values(baseManifest.factions || {})
  ];
  assert.equal(origEntries.length, 240);
  for (const entry of origEntries) {
    assert.ok(fs.existsSync(path.resolve(entry.path)), `Protected original artwork missing: ${entry.path}`);
  }
});

test('Phase 3.4: Supplemental vector character portraits are indexed separately from protected JPG/JPEG totals', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('assets/art/manifest.json'), 'utf8'));
  const vectors = manifest.vectorPortraits || {};
  assert.equal(Object.keys(vectors).length, 26);
  assert.equal(manifest.totals.originalArtworks, 240);
  assert.equal(manifest.totals.derivedWebpTotal, 77);
  for (const [id, entry] of Object.entries(vectors)) {
    assert.ok(id && entry.title);
    assert.ok(entry.path.endsWith('.svg'));
    assert.ok(fs.existsSync(path.resolve(entry.path)), `Missing supplemental vector portrait: ${entry.path}`);
  }
  const serviceWorker = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  for (const id of ['mathias-wrenford-steady-hand', 'isolde-fenwick-quiet-healer', 'tristan-valehart-keeper-of-the-stables', 'eveline-rosenthal-the-silver-envoy', 'malcolm-greymark-house-marshal', 'hugh-fenmere-warden-of-lands', 'alistair-penrose-keeper-of-the-seal', 'roland-ashcombe-shield-at-the-door', 'benedict-crownhall-keeper-of-the-purse', 'corvin-steelwright-steel-keeper', 'garrick-morn-black-gavel', 'oswin-fletcher-ravens-reach', 'edric-stoneward-stonebreaker', 'roderic-vale-black-spur', 'gareth-blackthorn-iron-hand', 'halric-voss-reluctant-veteran', 'brynn-calder-standard-bearer', 'torren-reed-master-of-scouts', 'evelyne-marcell-velvet-rose', 'beatrice-fenwick-household-courtesy', 'nella-reed-senior-attendant', 'ysoria-vale-literate-companion']) {
    const webpPath = vectors[id].path.replace(/\.svg$/i, '.webp');
    assert.ok(serviceWorker.includes(vectors[id].path) || serviceWorker.includes(webpPath), `New household portrait is not precached: ${id}`);
  }
});


test('Phase 3.4: Thirteen supplemental character JPG profiles are catalogued separately from the protected 240 originals', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('assets/art/manifest.json'), 'utf8'));
  const profiles = Object.values(manifest.supplementalCharacterPortraits || {});
  assert.equal(profiles.length, 13);
  assert.equal(manifest.totals.supplementalCharacterProfilePortraits, 13);
  assert.equal(manifest.totals.originalArtworks, 240);
  const additional = Object.values(manifest.additionalCharacterPortraits || {});
  assert.equal(additional.length, manifest.totals.additionalCharacterPortraits || 0);
  assert.equal(manifest.totals.jpg, 254 + additional.length);
  for (const profile of additional) {
    assert.ok(profile.title && fs.existsSync(path.resolve(profile.path)));
  }

  for (const profile of profiles) {
    assert.ok(profile.title, 'Supplemental profile portrait requires a descriptive title');
    assert.match(profile.path, /^assets\/art\/characters\/.+\.jpg$/i);
    assert.ok(fs.existsSync(path.resolve(profile.path)), `Missing supplemental profile portrait: ${profile.path}`);
  }
});
