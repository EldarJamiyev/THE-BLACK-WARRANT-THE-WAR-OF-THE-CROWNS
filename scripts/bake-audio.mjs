/**
 * Stage A Build-Time Voice Acting & Medieval Soundscape Baker (scripts/bake-audio.mjs)
 *
 * Reads ELEVENLABS_API_KEY (+ ELEVENLABS_BACKUP_KEY) and FREESOUND_API_KEY from
 * local .env.local / .env (never hardcoded, never committed) to pre-bake 100% static
 * offline MP3 audio into assets/audio/{voices,sfx,ambience}/ + assets/audio/manifest.json.
 * Automatically detects and replaces any stub RIFF/WAV files or duplicate hashes/sizes
 * with distinct acoustic synthesis encoded to real MPEG Layer III MP3 via ffmpeg.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

function hasFfmpeg() {
  try {
    const r = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return r.status === 0;
  } catch {
    return false;
  }
}

function isRealMp3File(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.size < 1024) return false;
  const fd = fs.openSync(filePath, 'r');
  const head = Buffer.alloc(16);
  fs.readSync(fd, head, 0, 16, 0);
  fs.closeSync(fd);
  if (head.subarray(0, 4).toString('ascii') === 'RIFF') return false;
  if (head.subarray(0, 3).toString('ascii') === 'ID3') return true;
  return head[0] === 0xff && (head[1] & 0xe0) === 0xe0;
}

function fileSha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function normalizeAudioToMp3(rawBuf, outPath, useFfmpeg) {
  if (!useFfmpeg) {
    throw new Error(`ffmpeg with libmp3lame is required to encode real MP3 audio for ${outPath}`);
  }
  const tmpIn = `${outPath}.raw.tmp`;
  fs.writeFileSync(tmpIn, rawBuf);
  const res = spawnSync('ffmpeg', [
    '-y', '-v', 'error', '-i', tmpIn,
    '-c:a', 'libmp3lame', '-ar', '22050', '-ac', '1', '-b:a', '64k',
    outPath
  ], { encoding: 'utf8' });
  try { fs.unlinkSync(tmpIn); } catch {}
  if (res.status !== 0 || !isRealMp3File(outPath)) {
    throw new Error(`ffmpeg MP3 encoding failed for ${outPath}: ${res.stderr || res.stdout}`);
  }
}

function loadLocalEnv() {
  const env = {};
  for (const file of ['.env.local', '.env']) {
    if (fs.existsSync(file)) {
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
        const idx = trimmed.indexOf('=');
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (key && val && !env[key]) env[key] = val;
      }
    }
  }
  return env;
}

/**
 * Deterministic multi-mode acoustic PCM synthesis (fed directly to ffmpeg libmp3lame).
 */
function synthesizeAcousticClip({ durationSec = 1.2, baseFreq = 180, mode = 'horn', seed = 1, lineText = '' }) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  let rng = (seed * 7919 + 17) >>> 0 || 1;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return (rng / 4294967295) * 2 - 1;
  };

  let lp = 0;
  let bp = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const progress = t / durationSec;
    const fadeIn = Math.min(1, t / 0.045);
    const fadeOut = Math.min(1, (durationSec - t) / 0.09);
    const env = fadeIn * fadeOut;
    let sample = 0;

    if (mode === 'wind_blizzard') {
      // High-altitude alpine howling wind with snow gusts
      const n = rand();
      lp = lp * 0.91 + n * 0.09;
      bp = bp * 0.85 + (lp - bp) * 0.15;
      const howl = Math.sin(2 * Math.PI * (baseFreq + 55 * Math.sin(t * 1.4)) * t) * 0.14;
      const gust = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.85 + 0.4));
      sample = (lp * 0.62 + bp * 0.45 + howl) * gust * env * 0.72;
    } else if (mode === 'marsh_water') {
      // Damp Blackfen reeds, rippling marsh water, low mist drone
      const n = rand();
      lp = lp * 0.965 + n * 0.035;
      const droplet = Math.sin(2 * Math.PI * (baseFreq * 2.1 + 90 * Math.sin(t * 7.2)) * t) * Math.max(0, Math.sin(t * 5.3 + seed)) * 0.16;
      const reedRustle = (n - lp) * 0.12 * (0.4 + 0.6 * Math.sin(t * 3.1));
      sample = (lp * 0.52 + droplet + reedRustle) * env * 0.68;
    } else if (mode === 'hearth_fire' || mode === 'ambience') {
      const n = rand();
      lp = lp * 0.95 + n * 0.05;
      const crackle = Math.abs(n) > 0.94 ? n * 0.45 : 0;
      const warmth = Math.sin(2 * Math.PI * baseFreq * 0.5 * t) * 0.18;
      sample = (lp * 0.5 + crackle + warmth) * env * 0.65;
    } else if (mode === 'hooves') {
      // Four-beat cobbled cadence of courier riders
      const cycle = (t * 4.4) % 1;
      const strike = cycle < 0.18 ? Math.exp(-cycle * 28) : 0;
      const dblCycle = ((t * 4.4) + 0.22) % 1;
      const dblStrike = dblCycle < 0.14 ? Math.exp(-dblCycle * 34) * 0.72 : 0;
      const thud = (strike + dblStrike) * (Math.sin(2 * Math.PI * baseFreq * t) * 0.6 + rand() * 0.4);
      sample = thud * env * 0.85;
    } else if (mode === 'parchment') {
      // Multi-burst dry vellum unfold rustle
      const burst = 0.35 + 0.65 * Math.abs(Math.sin(t * 11.5 + seed));
      const n = rand();
      lp = lp * 0.68 + n * 0.32;
      const crisp = (n - lp) * 0.85;
      sample = crisp * burst * env * 0.75;
    } else if (mode === 'wax_seal') {
      // Heavy wooden signet impact followed by wax settle
      const thud = Math.sin(2 * Math.PI * baseFreq * (1 - progress * 0.35) * t) * Math.exp(-t * 14);
      const click = (t > 0.08 && t < 0.22) ? rand() * Math.exp(-(t - 0.08) * 32) * 0.45 : 0;
      sample = (thud * 0.78 + click) * env * 0.85;
    } else if (mode === 'clash') {
      const n = rand() * Math.exp(-t * 9);
      const ring = Math.sin(2 * Math.PI * baseFreq * t) * Math.exp(-t * 5) +
                   Math.sin(2 * Math.PI * (baseFreq * 1.47) * t) * Math.exp(-t * 7) * 0.5;
      sample = (n * 0.52 + ring * 0.48) * env;
    } else if (mode === 'voice') {
      // Distinct per-character / per-line formant-filtered spoken cadence
      const charCount = Math.max(12, lineText.length);
      const charIdx = Math.min(charCount - 1, Math.floor(progress * charCount));
      const code = lineText ? lineText.charCodeAt(charIdx) : (65 + seed);
      const pitchContour = 1 + 0.08 * Math.sin(t * (4.2 + (seed % 5) * 0.6)) - 0.07 * progress + ((code % 7) - 3) * 0.012;
      const f0 = baseFreq * pitchContour;
      const glottal =
        Math.sin(2 * Math.PI * f0 * t) * 0.48 +
        Math.sin(2 * Math.PI * f0 * 2 * t) * 0.27 +
        Math.sin(2 * Math.PI * f0 * 3 * t) * 0.14 +
        Math.sin(2 * Math.PI * f0 * 4 * t) * 0.07;
      const wordPace = 7.5 + (seed % 4) * 1.3;
      const syllableEnv = 0.25 + 0.75 * Math.max(0, Math.sin(t * wordPace + (code % 5)));
      const breath = rand() * 0.04;
      sample = (glottal * syllableEnv + breath) * env * 0.62;
    } else {
      // War-horn / deep mountain brass harmonic chord with echo tail
      const vibrato = 1 + 0.012 * Math.sin(t * 5.2);
      const swell = Math.min(1, t / 0.14) * Math.exp(-Math.max(0, t - 0.35) * 1.4);
      sample = (
        Math.sin(2 * Math.PI * baseFreq * vibrato * t) * 0.52 +
        Math.sin(2 * Math.PI * (baseFreq * 1.498) * vibrato * t) * 0.30 +
        Math.sin(2 * Math.PI * (baseFreq * 2.0) * vibrato * t) * 0.18
      ) * swell * fadeOut * 0.74;
    }

    const pcm = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
    buf.writeInt16LE(pcm, 44 + i * 2);
  }
  return buf;
}

async function tryElevenLabsTTS(keys, voiceId, text) {
  for (const apiKey of keys) {
    if (!apiKey) continue;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.65, similarity_boost: 0.78 }
        }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (resp.ok) {
        const ab = await resp.arrayBuffer();
        if (ab.byteLength > 512) return Buffer.from(ab);
      }
    } catch {
      // Try backup key or fall through to acoustic fallback
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function tryFreesoundDownload(apiKey, query) {
  if (!apiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const searchUrl = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(query)}&filter=duration:[0.3 TO 12]&fields=id,name,previews&page_size=1&token=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(searchUrl, { signal: controller.signal });
    if (resp.ok) {
      const data = await resp.json();
      const first = data?.results?.[0];
      const mp3Url = first?.previews?.['preview-lq-mp3'] || first?.previews?.['preview-hq-mp3'];
      if (mp3Url) {
        const audioResp = await fetch(mp3Url, { signal: controller.signal });
        if (audioResp.ok) {
          const ab = await audioResp.arrayBuffer();
          if (ab.byteLength > 512) {
            clearTimeout(timer);
            return Buffer.from(ab);
          }
        }
      }
    }
  } catch {
    // Graceful fallback to deterministic acoustic synthesis
  } finally {
    clearTimeout(timer);
  }
  return null;
}

const VOICE_LINES = [
  { id: 'eldar-greeting', voiceId: 'JBFqnCBsd6RMkjVDRZzb', text: 'The Black Warrant stands. No crown crosses our frontier without a signed writ.', baseFreq: 112, durationSec: 1.95 },
  { id: 'aliya-greeting', voiceId: 'EXAVITQu4vr4xnSDxMaL', text: 'The winter granaries and the Great Seal are accounted for, Eldar.', baseFreq: 210, durationSec: 1.70 },
  { id: 'rovan-greeting', voiceId: 'N2lVS1w4EtoT3dr4eOWO', text: 'Rimegard watches the northern passes, Cousin. Winter tests every compact.', baseFreq: 124, durationSec: 1.85 },
  { id: 'isolde-greeting', voiceId: 'XB0fDUnXU5powFXDhCwa', text: 'Valedorn holds the High Throne. Let the Seven Electors weigh the realm.', baseFreq: 226, durationSec: 1.88 },
  { id: 'darius-greeting', voiceId: 'onwK4e9ZLuTAKqWW03F9', text: 'From Aurevannis, the Ashen legions measure empires by steel and road.', baseFreq: 105, durationSec: 1.82 },
  { id: 'cedric-greeting', voiceId: 'TxGEqnHWrfWFTfGW9XjX', text: 'Two hundred central cadre stand ready at the Bastion, Grand Duke.', baseFreq: 131, durationSec: 1.62 },
  { id: 'courier-frostgate', voiceId: 'TxGEqnHWrfWFTfGW9XjX', text: 'My Lord! A sworn rider has reached the Frostgate Outer Hall!', baseFreq: 152, durationSec: 1.44 },
  { id: 'order-shieldwall', voiceId: 'JBFqnCBsd6RMkjVDRZzb', text: 'Lock shields! Hold the line!', baseFreq: 118, durationSec: 0.96 },
  { id: 'order-volley', voiceId: 'JBFqnCBsd6RMkjVDRZzb', text: 'Frostbows—draw and loose!', baseFreq: 122, durationSec: 1.05 },
  { id: 'order-charge', voiceId: 'JBFqnCBsd6RMkjVDRZzb', text: 'Sound the horn! Black Banner—advance!', baseFreq: 115, durationSec: 1.24 },
  { id: 'order-retreat', voiceId: 'JBFqnCBsd6RMkjVDRZzb', text: 'Reform ranks! Fall back in good order!', baseFreq: 110, durationSec: 1.32 }
];

const AMBIENCE_TRACKS = [
  { id: 'mountain-blizzard', query: 'cold mountain wind snow howling', mode: 'wind_blizzard', durationSec: 2.65, baseFreq: 142 },
  { id: 'blackfen-marsh', query: 'rain marsh water wind reeds', mode: 'marsh_water', durationSec: 3.15, baseFreq: 174 },
  { id: 'great-hall-hearth', query: 'fireplace crackling hearth fire', mode: 'hearth_fire', durationSec: 2.40, baseFreq: 120 }
];

const SFX_TRACKS = [
  { id: 'wax-seal', query: 'stamp paper thud wax seal', mode: 'wax_seal', durationSec: 0.48, baseFreq: 132 },
  { id: 'parchment-unfold', query: 'paper scroll rustle page turn', mode: 'parchment', durationSec: 0.62, baseFreq: 340 },
  { id: 'war-horn', query: 'medieval war horn brass low', mode: 'horn', durationSec: 1.55, baseFreq: 146 },
  { id: 'marching-hooves', query: 'horses hooves march dirt', mode: 'hooves', durationSec: 1.12, baseFreq: 108 },
  { id: 'crossbow-volley', query: 'bow arrow whoosh release', mode: 'clash', durationSec: 0.68, baseFreq: 420 },
  { id: 'shieldwall-clash', query: 'sword shield metal impact medieval', mode: 'clash', durationSec: 0.78, baseFreq: 520 }
];

async function main() {
  const env = loadLocalEnv();
  const force = process.argv.includes('--force');
  const ffmpegAvailable = hasFfmpeg();
  if (!ffmpegAvailable) {
    throw new Error('ffmpeg is required so every asset in assets/audio/ is encoded as valid MPEG Layer III MP3.');
  }

  const elevenKeys = [
    env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_API_KEY,
    env.ELEVENLABS_BACKUP_KEY || process.env.ELEVENLABS_BACKUP_KEY
  ].filter(Boolean);
  const freesoundKey = env.FREESOUND_API_KEY || process.env.FREESOUND_API_KEY || null;

  fs.mkdirSync('assets/audio/voices', { recursive: true });
  fs.mkdirSync('assets/audio/ambience', { recursive: true });
  fs.mkdirSync('assets/audio/sfx', { recursive: true });

  const prevManifest = fs.existsSync('assets/audio/manifest.json')
    ? JSON.parse(fs.readFileSync('assets/audio/manifest.json', 'utf8'))
    : {};

  // Track duplicates across existing files so cloned/stub MP3s get re-baked cleanly
  const seenHashes = new Set();
  const seenSizes = new Set();

  const manifest = {
    version: '3.2.0',
    ffmpegNormalized: ffmpegAvailable,
    voices: {},
    ambience: {},
    sfx: {}
  };

  for (let i = 0; i < VOICE_LINES.length; i++) {
    const v = VOICE_LINES[i];
    const relPath = `assets/audio/voices/${v.id}.mp3`;
    const prevSource = prevManifest?.voices?.[v.id]?.source || 'cached_baked_audio';
    const validExisting = isRealMp3File(relPath);
    const existingHash = validExisting ? fileSha256(relPath) : null;
    const existingSize = validExisting ? fs.statSync(relPath).size : 0;
    const isDuplicate = validExisting && (seenHashes.has(existingHash) || seenSizes.has(existingSize));

    let source = prevSource;
    if (force || !validExisting || isDuplicate) {
      let buf = await tryElevenLabsTTS(elevenKeys, v.voiceId, v.text);
      source = buf ? 'elevenlabs_tts_baked' : 'acoustic_formant_mp3_baked';
      if (!buf) {
        buf = synthesizeAcousticClip({
          durationSec: v.durationSec,
          baseFreq: v.baseFreq,
          mode: 'voice',
          seed: i + 11,
          lineText: v.text
        });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    seenHashes.add(fileSha256(relPath));
    seenSizes.add(fs.statSync(relPath).size);
    manifest.voices[v.id] = { id: v.id, path: relPath, line: v.text, source };
  }

  for (let i = 0; i < AMBIENCE_TRACKS.length; i++) {
    const a = AMBIENCE_TRACKS[i];
    const relPath = `assets/audio/ambience/${a.id}.mp3`;
    const prevSource = prevManifest?.ambience?.[a.id]?.source || 'cached_baked_audio';
    const validExisting = isRealMp3File(relPath);
    const existingHash = validExisting ? fileSha256(relPath) : null;
    const existingSize = validExisting ? fs.statSync(relPath).size : 0;
    const isDuplicate = validExisting && (seenHashes.has(existingHash) || seenSizes.has(existingSize));

    let source = prevSource;
    if (force || !validExisting || isDuplicate) {
      let buf = await tryFreesoundDownload(freesoundKey, a.query);
      source = buf ? 'freesound_cc_baked' : 'acoustic_ambience_mp3_baked';
      if (!buf) {
        buf = synthesizeAcousticClip({
          durationSec: a.durationSec,
          baseFreq: a.baseFreq,
          mode: a.mode,
          seed: i + 101
        });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    seenHashes.add(fileSha256(relPath));
    seenSizes.add(fs.statSync(relPath).size);
    manifest.ambience[a.id] = { id: a.id, path: relPath, source };
  }

  for (let i = 0; i < SFX_TRACKS.length; i++) {
    const s = SFX_TRACKS[i];
    const relPath = `assets/audio/sfx/${s.id}.mp3`;
    const prevSource = prevManifest?.sfx?.[s.id]?.source || 'cached_baked_audio';
    const validExisting = isRealMp3File(relPath);
    const existingHash = validExisting ? fileSha256(relPath) : null;
    const existingSize = validExisting ? fs.statSync(relPath).size : 0;
    const isDuplicate = validExisting && (seenHashes.has(existingHash) || seenSizes.has(existingSize));

    let source = prevSource;
    if (force || !validExisting || isDuplicate) {
      let buf = await tryFreesoundDownload(freesoundKey, s.query);
      source = buf ? 'freesound_cc_baked' : 'acoustic_foley_mp3_baked';
      if (!buf) {
        buf = synthesizeAcousticClip({
          durationSec: s.durationSec,
          baseFreq: s.baseFreq,
          mode: s.mode,
          seed: i + 201
        });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    seenHashes.add(fileSha256(relPath));
    seenSizes.add(fs.statSync(relPath).size);
    manifest.sfx[s.id] = { id: s.id, path: relPath, source };
  }

  fs.writeFileSync('assets/audio/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(`✓ Baked ${Object.keys(manifest.voices).length} voice lines into assets/audio/voices/`);
  console.log(`✓ Baked ${Object.keys(manifest.ambience).length} ambience loops into assets/audio/ambience/`);
  console.log(`✓ Baked ${Object.keys(manifest.sfx).length} medieval foley SFX into assets/audio/sfx/`);
}

main();
