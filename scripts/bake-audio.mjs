/**
 * Stage A Build-Time Voice Acting & Medieval Soundscape Baker (scripts/bake-audio.mjs)
 *
 * Reads ELEVENLABS_API_KEY (+ ELEVENLABS_BACKUP_KEY) and FREESOUND_API_KEY from
 * local .env.local / .env (never hardcoded, never committed) to pre-bake 100% static
 * offline audio into assets/audio/{voices,sfx,ambience}/ + assets/audio/manifest.json.
 * Includes a deterministic acoustic PCM/WAV fallback so every file is guaranteed
 * to exist and play cleanly offline with 0 HTTP 404s.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function hasFfmpeg() {
  try {
    const r = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return r.status === 0;
  } catch {
    return false;
  }
}

function normalizeAudioToMp3(rawBuf, outPath, useFfmpeg) {
  if (!useFfmpeg) {
    fs.writeFileSync(outPath, rawBuf);
    return;
  }
  const tmpIn = `${outPath}.raw.tmp`;
  fs.writeFileSync(tmpIn, rawBuf);
  const res = spawnSync('ffmpeg', [
    '-y', '-v', 'error', '-i', tmpIn,
    '-ar', '22050', '-ac', '1', '-b:a', '64k',
    outPath
  ], { stdio: 'ignore' });
  try { fs.unlinkSync(tmpIn); } catch {}
  if (res.status !== 0 || !fs.existsSync(outPath)) {
    fs.writeFileSync(outPath, rawBuf);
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
 * Pure Node 16-bit mono WAV encoder for acoustic fallback synthesis
 * (browsers decode RIFF/WAVE containers seamlessly via Audio / decodeAudioData regardless of extension).
 */
function synthesizeAcousticClip({ durationSec = 1.1, baseFreq = 180, mode = 'horn', seed = 1 }) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  let rng = seed || 1;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return (rng / 4294967295) * 2 - 1;
  };

  let lp = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t / 0.06) * Math.exp(-t * (1.8 / durationSec));
    let sample = 0;

    if (mode === 'wind' || mode === 'ambience') {
      const noise = rand();
      lp = lp * 0.94 + noise * 0.06;
      const swell = 0.6 + 0.4 * Math.sin(t * 2.2);
      sample = lp * swell * 0.55;
    } else if (mode === 'clash') {
      const noise = rand() * Math.exp(-t * 9);
      const ring = Math.sin(2 * Math.PI * baseFreq * t) * Math.exp(-t * 5) +
                   Math.sin(2 * Math.PI * (baseFreq * 1.47) * t) * Math.exp(-t * 7) * 0.5;
      sample = (noise * 0.55 + ring * 0.45) * env;
    } else if (mode === 'voice') {
      // Formant-filtered vocal cadence
      const f0 = baseFreq * (1 + 0.04 * Math.sin(t * 6.5));
      const glottal =
        Math.sin(2 * Math.PI * f0 * t) * 0.5 +
        Math.sin(2 * Math.PI * f0 * 2 * t) * 0.3 +
        Math.sin(2 * Math.PI * f0 * 3 * t) * 0.15 +
        Math.sin(2 * Math.PI * f0 * 4 * t) * 0.08;
      const syllableEnv = 0.55 + 0.45 * Math.sin(t * 14);
      sample = glottal * syllableEnv * env * 0.55;
    } else {
      // War-horn / brass harmonic chord
      sample = (
        Math.sin(2 * Math.PI * baseFreq * t) * 0.55 +
        Math.sin(2 * Math.PI * (baseFreq * 1.5) * t) * 0.28 +
        Math.sin(2 * Math.PI * (baseFreq * 2.0) * t) * 0.17
      ) * env * 0.65;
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
  {
    id: 'eldar-greeting',
    voiceId: 'JBFqnCBsd6RMkjVDRZzb', // George (deep resonant sovereign voice)
    text: 'The Black Warrant stands. No crown crosses our frontier without a signed writ.',
    baseFreq: 112
  },
  {
    id: 'aliya-greeting',
    voiceId: 'EXAVITQu4vr4xnSDxMaL', // Sarah (composed regal voice)
    text: 'The winter granaries and the Great Seal are accounted for, Eldar.',
    baseFreq: 210
  },
  {
    id: 'rovan-greeting',
    voiceId: 'N2lVS1w4EtoT3dr4eOWO', // Callum
    text: 'Rimegard watches the northern passes, Cousin. Winter tests every compact.',
    baseFreq: 124
  },
  {
    id: 'isolde-greeting',
    voiceId: 'XB0fDUnXU5powFXDhCwa', // Charlotte
    text: 'Valedorn holds the High Throne. Let the Seven Electors weigh the realm.',
    baseFreq: 225
  },
  {
    id: 'darius-greeting',
    voiceId: 'onwK4e9ZLuTAKqWW03F9', // Daniel
    text: 'From Aurevannis, the Ashen legions measure empires by steel and road.',
    baseFreq: 105
  },
  {
    id: 'cedric-greeting',
    voiceId: 'TxGEqnHWrfWFTfGW9XjX', // Josh
    text: 'Two hundred central cadre stand ready at the Bastion, Grand Duke.',
    baseFreq: 132
  },
  {
    id: 'courier-frostgate',
    voiceId: 'TxGEqnHWrfWFTfGW9XjX',
    text: 'My Lord! A sworn rider has reached the Frostgate Outer Hall!',
    baseFreq: 148
  },
  {
    id: 'order-shieldwall',
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    text: 'Lock shields! Hold the line!',
    baseFreq: 118
  },
  {
    id: 'order-volley',
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    text: 'Frostbows—draw and loose!',
    baseFreq: 122
  },
  {
    id: 'order-charge',
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    text: 'Sound the horn! Black Banner—advance!',
    baseFreq: 115
  },
  {
    id: 'order-retreat',
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    text: 'Reform ranks! Fall back in good order!',
    baseFreq: 110
  }
];

const AMBIENCE_TRACKS = [
  { id: 'mountain-blizzard', query: 'cold mountain wind snow howling', mode: 'wind', durationSec: 2.2, baseFreq: 140 },
  { id: 'blackfen-marsh', query: 'rain marsh water wind reeds', mode: 'ambience', durationSec: 2.2, baseFreq: 160 },
  { id: 'great-hall-hearth', query: 'fireplace crackling hearth fire', mode: 'ambience', durationSec: 2.2, baseFreq: 120 }
];

const SFX_TRACKS = [
  { id: 'wax-seal', query: 'stamp paper thud wax seal', mode: 'clash', durationSec: 0.45, baseFreq: 130 },
  { id: 'parchment-unfold', query: 'paper scroll rustle page turn', mode: 'wind', durationSec: 0.5, baseFreq: 320 },
  { id: 'war-horn', query: 'medieval war horn brass low', mode: 'horn', durationSec: 1.4, baseFreq: 146 },
  { id: 'marching-hooves', query: 'horses hooves march dirt', mode: 'clash', durationSec: 0.9, baseFreq: 110 },
  { id: 'crossbow-volley', query: 'bow arrow whoosh release', mode: 'clash', durationSec: 0.65, baseFreq: 420 },
  { id: 'shieldwall-clash', query: 'sword shield metal impact medieval', mode: 'clash', durationSec: 0.75, baseFreq: 520 }
];

async function main() {
  const env = loadLocalEnv();
  const force = process.argv.includes('--force');
  const ffmpegAvailable = hasFfmpeg();
  const elevenKeys = [
    env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_API_KEY,
    env.ELEVENLABS_BACKUP_KEY || process.env.ELEVENLABS_BACKUP_KEY
  ].filter(Boolean);
  const freesoundKey = env.FREESOUND_API_KEY || process.env.FREESOUND_API_KEY || null;

  fs.mkdirSync('assets/audio/voices', { recursive: true });
  fs.mkdirSync('assets/audio/ambience', { recursive: true });
  fs.mkdirSync('assets/audio/sfx', { recursive: true });

  const manifest = {
    version: '3.1.0',
    ffmpegNormalized: ffmpegAvailable,
    voices: {},
    ambience: {},
    sfx: {}
  };

  for (let i = 0; i < VOICE_LINES.length; i++) {
    const v = VOICE_LINES[i];
    const relPath = `assets/audio/voices/${v.id}.mp3`;
    let source = 'cached_baked_audio';
    if (force || !fs.existsSync(relPath) || fs.statSync(relPath).size < 1024) {
      let buf = await tryElevenLabsTTS(elevenKeys, v.voiceId, v.text);
      source = buf ? 'elevenlabs_tts_baked' : 'acoustic_formant_fallback';
      if (!buf) {
        buf = synthesizeAcousticClip({ durationSec: 1.2, baseFreq: v.baseFreq, mode: 'voice', seed: i + 11 });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    manifest.voices[v.id] = { id: v.id, path: relPath, line: v.text, source };
  }

  for (let i = 0; i < AMBIENCE_TRACKS.length; i++) {
    const a = AMBIENCE_TRACKS[i];
    const relPath = `assets/audio/ambience/${a.id}.mp3`;
    let source = 'cached_baked_audio';
    if (force || !fs.existsSync(relPath) || fs.statSync(relPath).size < 1024) {
      let buf = await tryFreesoundDownload(freesoundKey, a.query);
      source = buf ? 'freesound_cc_baked' : 'acoustic_ambience_fallback';
      if (!buf) {
        buf = synthesizeAcousticClip({ durationSec: a.durationSec, baseFreq: a.baseFreq, mode: a.mode, seed: i + 101 });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    manifest.ambience[a.id] = { id: a.id, path: relPath, source };
  }

  for (let i = 0; i < SFX_TRACKS.length; i++) {
    const s = SFX_TRACKS[i];
    const relPath = `assets/audio/sfx/${s.id}.mp3`;
    let source = 'cached_baked_audio';
    if (force || !fs.existsSync(relPath) || fs.statSync(relPath).size < 1024) {
      let buf = await tryFreesoundDownload(freesoundKey, s.query);
      source = buf ? 'freesound_cc_baked' : 'acoustic_foley_fallback';
      if (!buf) {
        buf = synthesizeAcousticClip({ durationSec: s.durationSec, baseFreq: s.baseFreq, mode: s.mode, seed: i + 201 });
      }
      normalizeAudioToMp3(buf, relPath, ffmpegAvailable);
    }
    manifest.sfx[s.id] = { id: s.id, path: relPath, source };
  }

  fs.writeFileSync('assets/audio/manifest.json', JSON.stringify(manifest, null, 2));
  console.log(`✓ Baked ${Object.keys(manifest.voices).length} voice lines into assets/audio/voices/`);
  console.log(`✓ Baked ${Object.keys(manifest.ambience).length} ambience loops into assets/audio/ambience/`);
  console.log(`✓ Baked ${Object.keys(manifest.sfx).length} medieval foley SFX into assets/audio/sfx/`);
}

main();
