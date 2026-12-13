import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  AUDIO_PACK,
  DEFAULT_AUDIO_VOLUMES,
  ENVIRONMENTAL_ATMOSPHERES,
  MultiChannelAudioEngine,
  SOUNDTRACK_ALL,
  dbToGain,
  normalizeEnvironmentalAtmosphereId
} from '../game/audio.js';
import { GameSimulation } from '../game/engine-core.js';
import { computeAuthoritativeStateFingerprint } from '../game/living-realm.js';
import {
  buildChronologicalWarRecordEntries,
  buildChronologicalWarRecordMarkdown,
  buildChronologicalWarRecordPDF
} from '../game/annals-exporter.js';

const ROOT = process.cwd();

test('Audio pack and every soundtrack entry resolve to non-empty repository assets', () => {
  const packedAssets = Object.values(AUDIO_PACK).flatMap(group => Object.values(group));
  const soundtrackAssets = SOUNDTRACK_ALL.map(track => track.path).filter(Boolean);
  const assetPaths = [...new Set([...packedAssets, ...soundtrackAssets])];

  assert.ok(packedAssets.length >= 20, 'Voice, ambience and SFX catalogue must remain populated');
  assert.ok(soundtrackAssets.length >= 30, 'The soundtrack catalogue must retain its extended library');
  assert.ok(assetPaths.length > 0, 'Audio asset catalogue must not be empty');

  for (const assetPath of assetPaths) {
    assert.equal(typeof assetPath, 'string', 'Audio asset path must be a string');
    assert.ok(assetPath.startsWith('./assets/'), `Expected repository-local audio path: ${assetPath}`);
    const absolutePath = path.resolve(ROOT, assetPath);
    assert.ok(fs.existsSync(absolutePath), `Missing referenced audio asset: ${assetPath}`);
    const stat = fs.statSync(absolutePath);
    assert.ok(stat.isFile(), `Audio asset must be a regular file: ${assetPath}`);
    assert.ok(stat.size > 0, `Audio asset must not be empty: ${assetPath}`);
  }
});

test('Audio gain conversion, atmosphere aliases and mixer volume bounds are deterministic', () => {
  assert.equal(dbToGain(0), 1);
  assert.ok(Math.abs(dbToGain(-6) - 0.5011872336) < 1e-9);
  assert.ok(dbToGain(6) > 1);

  assert.deepEqual(
    ENVIRONMENTAL_ATMOSPHERES.map(item => item.id),
    ['mountain_wind_snow', 'marsh_rain_water', 'great_hall_hearth_air', 'steppe_gale_dust']
  );
  assert.equal(normalizeEnvironmentalAtmosphereId('blackfen-marsh'), 'marsh_rain_water');
  assert.equal(normalizeEnvironmentalAtmosphereId('great-hall-hearth'), 'great_hall_hearth_air');
  assert.equal(normalizeEnvironmentalAtmosphereId('steppe-gale'), 'steppe_gale_dust');
  assert.equal(normalizeEnvironmentalAtmosphereId('off'), 'mountain_wind_snow');

  const engine = new MultiChannelAudioEngine();
  assert.deepEqual(Object.keys(engine.volumes).sort(), Object.keys(DEFAULT_AUDIO_VOLUMES).sort());
  assert.equal(engine.setVolume('music', 1.5).music, 1);
  assert.equal(engine.setVolume('master', -0.5).master, 0);
  assert.equal(engine.setVolume('voice', 0.35).voice, 0.35);
});

test('Chronological War Record merges opening, chronicle, battle and treaty entries in event order', () => {
  const sim = new GameSimulation({ seed: 73141 });
  sim.state.chronicleLog = [
    { day: 2, hour: 8, category: 'Diplomacy', title: 'Second Day Dispatch', text: 'The northern envoys arrive.' },
    { day: 1, hour: 7, category: 'Council', title: 'Morning Council', text: 'The council reviews the courier report.' }
  ];
  sim.state.battleAftermaths = [
    { day: 1, hour: 9, locationName: 'Rimegate', outcome: 'Held', playerLosses: 2, enemyLosses: 5, summary: 'The crossing remains secure.' }
  ];
  sim.state.politics.activeTreaties = [
    { signedDay: 1, expiresDay: 31, targetPolityName: 'Thornwald', status: 'active', clauses: [{ label: 'Mutual winter passage' }] }
  ];

  const entries = buildChronologicalWarRecordEntries(sim.state);
  assert.deepEqual(
    entries.map(entry => [entry.day, entry.hour]),
    [[1, 6], [1, 7], [1, 9], [1, 12], [2, 8]]
  );
  assert.match(entries[0].title, /Dawn Watch Opening/);
  assert.match(entries[2].title, /Rimegate — Held/);
  assert.match(entries[3].title, /Treaty Ratified — Thornwald/);

  const markdown = buildChronologicalWarRecordMarkdown(sim.state);
  assert.match(markdown, /Chronological War Record — Campaign Day 1/);
  assert.match(markdown, /Morning Council/);
  assert.match(markdown, /The northern envoys arrive/);
  assert.match(markdown, /Mutual winter passage/);
});

test('Chronological War Record PDF is a complete PDF 1.4 byte stream with campaign content', () => {
  const sim = new GameSimulation({ seed: 73141 });
  sim.state.chronicleLog = [
    { day: 1, hour: 10, category: 'Council', title: 'The Blackthorne Council', text: 'The sovereign records the first decision.' }
  ];

  const pdf = buildChronologicalWarRecordPDF(sim.state);
  assert.ok(pdf instanceof Uint8Array, 'PDF exporter must return binary bytes');
  const source = Buffer.from(pdf).toString('latin1');
  assert.ok(source.startsWith('%PDF-1.4\n'), 'PDF header must identify PDF 1.4');
  assert.match(source, /\/Type \/Catalog/);
  assert.match(source, /The Blackthorne Council/);
  assert.match(source, /xref\n0 /);
  assert.ok(source.endsWith('%%EOF\n'), 'PDF must terminate with the EOF marker');
});


test('Save snapshots refresh authoritative checksums and reload repairs stale checksum metadata', () => {
  const sim = new GameSimulation({ seed: 9042026 });
  sim.stepDay(90); // Match the stable persistence checkpoint exercised by the long-run harness.

  const sourceFingerprint = computeAuthoritativeStateFingerprint(sim.state);
  const snapshot = sim.exportSnapshot();
  const parsed = JSON.parse(snapshot);

  assert.equal(parsed.meta.lastDailyChecksum, sourceFingerprint.checksum8,
    'Serialized metadata must checksum the exact state at save time.');
  assert.deepEqual(parsed.meta.lastDomainFingerprints, sourceFingerprint.domains,
    'Serialized metadata must include the exact per-domain fingerprints.');
  assert.equal(sim.state.meta.lastDailyChecksum, sourceFingerprint.checksum8,
    'The live state and serialized save metadata must agree after export.');

  const restored = new GameSimulation({ seed: 9042026 });
  assert.ok(restored.loadFromSnapshot(snapshot));
  const restoredFingerprint = computeAuthoritativeStateFingerprint(restored.state);
  assert.equal(restoredFingerprint.fullHash, sourceFingerprint.fullHash);
  assert.equal(restored.state.meta.lastDailyChecksum, sourceFingerprint.checksum8);
  assert.deepEqual(restored.state.meta.lastDomainFingerprints, sourceFingerprint.domains);

  const stale = JSON.parse(snapshot);
  stale.meta.lastDailyChecksum = '00000000';
  stale.meta.lastDomainFingerprints = { stale: true };
  const repaired = new GameSimulation({ seed: 9042026 });
  assert.ok(repaired.loadFromSnapshot(JSON.stringify(stale)));
  const repairedFingerprint = computeAuthoritativeStateFingerprint(repaired.state);
  assert.equal(repaired.state.meta.lastDailyChecksum, repairedFingerprint.checksum8,
    'Load must replace stale persisted checksum metadata with the hydrated state fingerprint.');
  assert.deepEqual(repaired.state.meta.lastDomainFingerprints, repairedFingerprint.domains,
    'Load must rebuild the per-domain fingerprint metadata as well.');
});
