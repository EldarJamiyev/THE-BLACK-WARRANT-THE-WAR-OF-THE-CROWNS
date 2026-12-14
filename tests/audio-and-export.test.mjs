import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AUDIO_PACK,
  DEFAULT_AUDIO_VOLUMES,
  SOUNDTRACK_ALL,
  SOUNDSCAPE_LAYER_SPECS,
  MultiChannelAudioEngine,
  dbToGain,
  normalizeEnvironmentalAtmosphereId,
  normalizeSoundscapePreset,
  resolveBiomeAmbience,
  resolveContextualMusicTrack
} from '../game/audio.js';
import { GameSimulation } from '../game/engine-core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Audio pack manifest resolves every authored voice, ambience and SFX to a real MP3 asset', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/audio/manifest.json'), 'utf8'));
  let resolvedCount = 0;

  for (const category of ['voices', 'ambience', 'sfx']) {
    const entries = Object.entries(AUDIO_PACK[category] || {});
    assert.ok(entries.length > 0, `AUDIO_PACK.${category} must not be empty`);

    for (const [id, authoredPath] of entries) {
      const relativePath = path.posix.normalize(authoredPath.replace(/^\.\//, ''));
      const assetPath = path.resolve(ROOT, relativePath);
      const record = manifest[category]?.[id];

      assert.ok(record, `Missing ${category} manifest record for ${id}`);
      assert.equal(record.path, relativePath, `Manifest path mismatch for ${id}`);
      assert.ok(fs.existsSync(assetPath), `Missing authored audio asset: ${relativePath}`);
      const asset = fs.readFileSync(assetPath);
      assert.ok(asset.length > 512, `Audio asset is unexpectedly small: ${relativePath}`);

      const hasId3Tag = asset.subarray(0, 3).toString('ascii') === 'ID3';
      let hasMpegFrame = false;
      for (let i = 0; i < Math.min(asset.length - 1, 4096); i++) {
        if (asset[i] === 0xff && (asset[i + 1] & 0xe0) === 0xe0) {
          hasMpegFrame = true;
          break;
        }
      }
      assert.ok(hasId3Tag || hasMpegFrame, `No ID3 tag or MPEG frame sync found in ${relativePath}`);
      resolvedCount++;
    }
  }

  const manifestCount = ['voices', 'ambience', 'sfx']
    .reduce((sum, category) => sum + Object.keys(manifest[category] || {}).length, 0);
  assert.equal(resolvedCount, manifestCount, 'AUDIO_PACK and the baked audio manifest must cover the same catalog');
  assert.equal(resolvedCount, 20, 'The authored offline audio pack contains 20 assets');
});

test('Audio gain conversion and contextual ambience routing return authored values', () => {
  assert.equal(dbToGain(0), 1);
  assert.ok(Math.abs(dbToGain(-6) - 0.5011872336) < 1e-9);
  assert.equal(normalizeEnvironmentalAtmosphereId('mountain-blizzard'), 'mountain_wind_snow');
  assert.equal(normalizeEnvironmentalAtmosphereId('blackfen-marsh'), 'marsh_rain_water');
  assert.equal(normalizeEnvironmentalAtmosphereId('great-hall-hearth'), 'great_hall_hearth_air');
  assert.equal(normalizeEnvironmentalAtmosphereId('steppe-gale'), 'steppe_gale_dust');
  assert.equal(resolveBiomeAmbience({ scene: 'high_court_council' }), 'great_hall_hearth_air');
  assert.equal(resolveBiomeAmbience({ locationId: 'blackfen_marsh' }), 'marsh_rain_water');
  assert.equal(resolveBiomeAmbience({ polityId: 'ashen_empire' }), 'steppe_gale_dust');
  assert.equal(resolveBiomeAmbience({ season: 'Deep Winter' }), 'mountain_wind_snow');
});

test('Contextual music resolver selects real catalog tracks and avoids recently played winter tracks', () => {
  assert.ok(SOUNDTRACK_ALL.length >= 16);
  assert.equal(new Set(SOUNDTRACK_ALL.map(track => track.id)).size, SOUNDTRACK_ALL.length);
  assert.equal(resolveContextualMusicTrack({ trackId: 'winterwolf' }).id, 'winterwolf');

  const winterTrack = resolveContextualMusicTrack({ isWinter: true }, ['winterwolf']);
  assert.ok(['winterwolf', 'wardruna_lyfjaberg'].includes(winterTrack.id));
  assert.ok(SOUNDTRACK_ALL.some(track => track.id === winterTrack.id));
});

test('Mixer updates clamp channel volume and soundscape layer values to supported ranges', () => {
  const mixer = new MultiChannelAudioEngine();
  assert.deepEqual(mixer.volumes, DEFAULT_AUDIO_VOLUMES);

  const volumes = mixer.setVolume('music', 1.4);
  assert.equal(volumes.music, 1);
  assert.equal(mixer.setVolume('voice', -0.5).voice, 0);
  const beforeUnknownChannel = { ...mixer.volumes };
  assert.deepEqual(mixer.setVolume('unknown-channel', 0.25), beforeUnknownChannel);

  assert.ok(SOUNDSCAPE_LAYER_SPECS.length > 0);
  assert.equal(normalizeSoundscapePreset('battle ambience'), 'battle-drums');
  assert.equal(mixer.setSoundscapePreset('battle-drums'), 'battle-drums');

  const layers = mixer.setSoundscapeLayer('wind', { volume: 2, frequency: 2000 });
  assert.equal(layers.wind.volume, 1);
  assert.equal(layers.wind.frequency, 900);
  const reset = mixer.resetSoundscapeLayers('tavern');
  assert.equal(reset.chatter.volume, 0.74);
  assert.equal(mixer.getSoundscapePreset(), 'battle-drums');
});

test('Chronicle HTML export includes campaign sections and escapes untrusted journal text', () => {
  const simulation = new GameSimulation({ seed: 424242 });
  simulation.state.chronicleLog.push({
    day: 1,
    watch: 'Dawn Watch',
    category: 'Court record',
    text: 'Eldar & <script>alert("not executable")</script>'
  });

  const html = simulation.buildIlluminatedChronicleExport();
  assert.match(html, /The Blackthorne Illuminated Chronicle/);
  assert.match(html, /Book I Pre-War Historical Annals/);
  assert.match(html, /Great Garamov Survey Baseline/);
  assert.ok(html.includes('Eldar &amp; &lt;script&gt;alert("not executable")&lt;/script&gt;'));
  assert.ok(!html.includes('<script>alert("not executable")</script>'));
});

test('Campaign snapshot export preserves saved property order and remains parseable', () => {
  const first = new GameSimulation({ seed: 919191 });
  const second = new GameSimulation({ seed: 919191 });
  first.state.meta.serializationOrderProbe = { zeta: 2, alpha: 1 };
  second.state.meta.serializationOrderProbe = { alpha: 1, zeta: 2 };

  const firstSnapshot = first.exportSnapshot();
  const secondSnapshot = second.exportSnapshot();
  const firstProbe = firstSnapshot.indexOf('"serializationOrderProbe":{');
  const secondProbe = secondSnapshot.indexOf('"serializationOrderProbe":{');

  assert.notEqual(firstSnapshot, secondSnapshot, 'Export must not reorder source state properties');
  assert.ok(firstSnapshot.indexOf('"zeta":2', firstProbe) < firstSnapshot.indexOf('"alpha":1', firstProbe));
  assert.ok(secondSnapshot.indexOf('"alpha":1', secondProbe) < secondSnapshot.indexOf('"zeta":2', secondProbe));
  assert.deepEqual(JSON.parse(firstSnapshot), first.state);
  assert.deepEqual(JSON.parse(secondSnapshot), second.state);
});
