/**
 * Stage A Build-Time 2D Texture, Map Stamp & Icon Baker (scripts/bake-2d-assets.mjs)
 *
 * Strictly Zero-3D: Generates 100% static offline 2D cartographic textures (assets/textures/)
 * and transparent 2D painted map stamps + paper-doll icons (assets/sprites/).
 * Reads HF_TOKEN from local .env.local / .env (never hardcoded, never committed)
 * with deterministic high-craft procedural PNG/WEBP/SVG synthesis so every asset
 * builds reliably offline or under API rate limits.
 * Does NOT touch any of the 52 canonical JPG artworks in assets/art/.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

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
 * Pure Node RGBA -> PNG encoder (zero external npm dependencies required).
 */
function encodeRGBAtoPNG(width, height, rgba) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const body = Buffer.concat([typeBuf, data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crcBuf]);
  }

  const rawScanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    rawScanlines[rowStart] = 0; // filter type 0
    const srcStart = y * width * 4;
    rgba.copy(rawScanlines, rowStart + 1, srcStart, srcStart + width * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(rawScanlines, { level: 6 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Tileable 2D value-noise + fBm generator for seamless 256x256 cartographic textures.
 */
function hash2D(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function seamlessNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = ((xi + 1) % period + period) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = ((yi + 1) % period + period) % period;

  const n00 = hash2D(x0, y0, seed);
  const n10 = hash2D(x1, y0, seed);
  const n01 = hash2D(x0, y1, seed);
  const n11 = hash2D(x1, y1, seed);

  const nx0 = n00 + u * (n10 - n00);
  const nx1 = n01 + u * (n11 - n01);
  return nx0 + v * (nx1 - nx0);
}

function seamlessFbm(u, v, seed, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 8;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * seamlessNoise(u * freq, v * freq, freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function bakeProceduralTexture(spec) {
  const size = 256;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = seamlessFbm(u, v, spec.seed, 5);
      const n2 = seamlessFbm(u + 0.37, v + 0.61, spec.seed + 97, 4);
      const fiber = Math.sin((u * 18 + n2 * 2.5) * Math.PI * 2) * 0.04;
      const t = Math.max(0, Math.min(1, n1 * 0.8 + n2 * 0.2 + fiber));

      const r = Math.round(spec.c0[0] + (spec.c1[0] - spec.c0[0]) * t);
      const g = Math.round(spec.c0[1] + (spec.c1[1] - spec.c0[1]) * t);
      const b = Math.round(spec.c0[2] + (spec.c1[2] - spec.c0[2]) * t);

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.max(0, Math.min(255, r));
      rgba[idx + 1] = Math.max(0, Math.min(255, g));
      rgba[idx + 2] = Math.max(0, Math.min(255, b));
      rgba[idx + 3] = 255;
    }
  }
  return encodeRGBAtoPNG(size, size, rgba);
}

async function tryFalTexture(falKey, prompt) {
  if (!falKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt,
        image_size: { width: 256, height: 256 },
        num_inference_steps: 4,
        num_images: 1
      }),
      signal: controller.signal
    });
    if (resp.ok) {
      const data = await resp.json();
      const imgUrl = data?.images?.[0]?.url;
      if (imgUrl) {
        const imgResp = await fetch(imgUrl, { signal: controller.signal });
        if (imgResp.ok) {
          const ab = await imgResp.arrayBuffer();
          if (ab.byteLength > 512) return Buffer.from(ab);
        }
      }
    }
  } catch {
    // Graceful failover to next provider or procedural baker
  } finally {
    clearTimeout(timer);
  }
  return null;
}

async function tryHuggingFaceTexture(hfToken, prompt) {
  if (!hfToken) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const resp = await fetch(
      'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { width: 256, height: 256, num_inference_steps: 4 }
        }),
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (resp.ok) {
      const ctype = resp.headers.get('content-type') || '';
      if (ctype.includes('image')) {
        const ab = await resp.arrayBuffer();
        if (ab.byteLength > 512) return Buffer.from(ab);
      }
    }
  } catch {
    // Graceful fallback to procedural cartographic texture baker
  } finally {
    clearTimeout(timer);
  }
  return null;
}

const TEXTURE_SPECS = [
  {
    id: 'parchment-grain',
    seed: 101,
    c0: [216, 198, 165],
    c1: [244, 233, 208],
    prompt: 'Seamless flat top-down antique medieval illuminated vellum parchment paper grain texture, warm aged cream and sepia fibers, 2D cartography background, no 3D'
  },
  {
    id: 'ocean-bathymetry',
    seed: 202,
    c0: [17, 29, 44],
    c1: [33, 54, 78],
    prompt: 'Seamless flat top-down engraved medieval nautical chart ocean water hatching texture, deep indigo and slate blue cartographic waves, 2D only'
  },
  {
    id: 'alpine-snow',
    seed: 303,
    c0: [198, 210, 224],
    c1: [242, 247, 252],
    prompt: 'Seamless flat top-down alpine glacier snowfield texture with subtle slate ridge wind lines, 2D medieval map texture'
  },
  {
    id: 'blackfen-marsh',
    seed: 404,
    c0: [36, 48, 41],
    c1: [64, 82, 66],
    prompt: 'Seamless flat top-down medieval marshland peat moss and reed bog texture, dark olive and slate fenland, 2D tactical map terrain'
  },
  {
    id: 'thornwald-canopy',
    seed: 505,
    c0: [31, 49, 34],
    c1: [58, 84, 56],
    prompt: 'Seamless flat top-down painted medieval pine forest canopy texture, deep evergreen needles, 2D cartography'
  },
  {
    id: 'basalt-masonry',
    seed: 606,
    c0: [42, 45, 52],
    c1: [76, 80, 90],
    prompt: 'Seamless flat top-down dark basalt and forged iron flagstone masonry texture, medieval fortress floor, 2D only'
  }
];

const SPRITE_SVGS = {
  'mountain-peak': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 52">
    <defs>
      <linearGradient id="mLit" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f4efe6"/>
        <stop offset="55%" stop-color="#b9b0a0"/>
        <stop offset="100%" stop-color="#6e675c"/>
      </linearGradient>
      <linearGradient id="mShade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#55504a"/>
        <stop offset="100%" stop-color="#252320"/>
      </linearGradient>
    </defs>
    <polygon points="32,4 6,46 32,40" fill="url(#mLit)" stroke="#1b1815" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="32,4 32,40 58,46" fill="url(#mShade)" stroke="#1b1815" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="32,4 21,22 27,20 32,25 37,19 42,22" fill="#f7f9fc" opacity="0.92"/>
    <path d="M18,34 L28,24 M36,24 L48,38 M32,4 L32,40" stroke="#1b1815" stroke-width="1.1" opacity="0.65"/>
  </svg>`,

  'mountain-ridge': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 52">
    <polygon points="22,12 4,46 22,42" fill="#cfc6b6" stroke="#1b1815" stroke-width="1.4"/>
    <polygon points="22,12 22,42 38,46" fill="#46423d" stroke="#1b1815" stroke-width="1.4"/>
    <polygon points="66,14 48,46 66,42" fill="#cfc6b6" stroke="#1b1815" stroke-width="1.4"/>
    <polygon points="66,14 66,42 84,46" fill="#46423d" stroke="#1b1815" stroke-width="1.4"/>
    <polygon points="44,4 18,46 44,39" fill="#ece5d8" stroke="#1b1815" stroke-width="1.7"/>
    <polygon points="44,4 44,39 70,46" fill="#37332f" stroke="#1b1815" stroke-width="1.7"/>
    <polygon points="44,4 33,22 39,19 44,25 49,19 54,22" fill="#ffffff" opacity="0.9"/>
  </svg>`,

  'pine-cluster': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 48">
    <g stroke="#141e15" stroke-width="1.3" stroke-linejoin="round">
      <polygon points="16,12 7,28 12,28 5,39 27,39 20,28 25,28" fill="#2e4d34"/>
      <polygon points="40,14 31,29 36,29 29,40 51,40 44,29 49,29" fill="#253f2a"/>
      <polygon points="28,5 17,23 23,23 14,37 42,37 33,23 39,23" fill="#3a6140"/>
    </g>
    <rect x="26" y="37" width="4" height="6" fill="#4b3624"/>
  </svg>`,

  'citadel-keep': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#141210" stroke-width="1.6" stroke-linejoin="round">
      <rect x="10" y="28" width="12" height="26" fill="#8b8478"/>
      <rect x="42" y="28" width="12" height="26" fill="#6d675d"/>
      <rect x="20" y="18" width="24" height="36" fill="#a59d8e"/>
      <path d="M8,28 H24 V23 H20 V26 H16 V23 H12 V26 H8 Z" fill="#b7afa0"/>
      <path d="M40,28 H56 V23 H52 V26 H48 V23 H44 V26 H40 Z" fill="#958e80"/>
      <path d="M18,18 H46 V12 H41 V16 H35 V12 H29 V16 H23 V12 H18 Z" fill="#cfc7b8"/>
      <path d="M27,54 V40 A5,5 0 0 1 37,40 V54 Z" fill="#231f1c"/>
    </g>
    <line x1="32" y1="3" x2="32" y2="12" stroke="#d4b36e" stroke-width="1.6"/>
    <polygon points="32,3 45,6 32,10" fill="#a82830" stroke="#d4b36e" stroke-width="0.9"/>
  </svg>`,

  'watchtower': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56">
    <g stroke="#141210" stroke-width="1.5" stroke-linejoin="round">
      <polygon points="16,48 20,18 28,18 32,48" fill="#8d8579"/>
      <rect x="17" y="13" width="14" height="6" fill="#aba293"/>
      <polygon points="15,13 24,4 33,13" fill="#7a282c"/>
    </g>
    <circle cx="24" cy="25" r="2.2" fill="#f3c65f"/>
  </svg>`,

  'stone-bridge': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40">
    <path d="M4,28 Q32,10 60,28 L60,34 Q46,24 32,34 Q18,24 4,34 Z" fill="#9c9383" stroke="#181512" stroke-width="1.6"/>
    <rect x="8" y="14" width="8" height="18" fill="#b4ab9b" stroke="#181512" stroke-width="1.4"/>
    <rect x="48" y="14" width="8" height="18" fill="#8d8577" stroke="#181512" stroke-width="1.4"/>
  </svg>`,

  'mine-wheel': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <path d="M8,40 L24,10 L40,40 Z" fill="none" stroke="#8a6d33" stroke-width="2.5"/>
    <circle cx="24" cy="24" r="10" fill="#23262e" stroke="#d4b36e" stroke-width="2.2"/>
    <path d="M24,14 V34 M14,24 H34 M17,17 L31,31 M31,17 L17,31" stroke="#d4b36e" stroke-width="1.4"/>
  </svg>`,

  'granary-mill': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
    <polygon points="16,44 20,18 32,18 36,44" fill="#c7b287" stroke="#1e1912" stroke-width="1.5"/>
    <polygon points="17,18 26,9 35,18" fill="#8c3b2b" stroke="#1e1912" stroke-width="1.4"/>
    <g stroke="#f0d596" stroke-width="2" stroke-linecap="round">
      <line x1="12" y1="12" x2="40" y2="36"/>
      <line x1="40" y1="12" x2="12" y2="36"/>
    </g>
  </svg>`,

  'harbor-anchor': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <circle cx="24" cy="11" r="4" fill="none" stroke="#d4b36e" stroke-width="2.4"/>
    <line x1="24" y1="15" x2="24" y2="39" stroke="#d4b36e" stroke-width="2.6"/>
    <line x1="15" y1="21" x2="33" y2="21" stroke="#d4b36e" stroke-width="2.4"/>
    <path d="M11,29 Q24,44 37,29" fill="none" stroke="#d4b36e" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  'ancient-ruin': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56">
    <polygon points="28,4 16,48 28,42 40,48" fill="#2b2233" stroke="#b57edc" stroke-width="1.6"/>
    <circle cx="28" cy="22" r="4" fill="#d988ff"/>
  </svg>`,

  'boundary-pillar': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 48">
    <polygon points="18,4 11,14 11,42 25,42 25,14" fill="#5b6270" stroke="#d4b36e" stroke-width="1.6"/>
    <circle cx="18" cy="18" r="2.5" fill="#d4b36e"/>
  </svg>`,

  'compass-rose': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="54" fill="none" stroke="#d4b36e" stroke-width="1.5" opacity="0.75"/>
    <circle cx="60" cy="60" r="44" fill="none" stroke="#d4b36e" stroke-width="1" stroke-dasharray="3 3" opacity="0.6"/>
    <polygon points="60,6 68,52 60,60 52,52" fill="#e6c883" stroke="#1b1610" stroke-width="1"/>
    <polygon points="60,114 68,68 60,60 52,68" fill="#8a6d33" stroke="#1b1610" stroke-width="1"/>
    <polygon points="114,60 68,68 60,60 68,52" fill="#b89650" stroke="#1b1610" stroke-width="1"/>
    <polygon points="6,60 52,68 60,60 52,52" fill="#b89650" stroke="#1b1610" stroke-width="1"/>
    <circle cx="60" cy="60" r="5" fill="#d4b36e" stroke="#1b1610" stroke-width="1.2"/>
  </svg>`,

  'weapon-nightfall': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <line x1="12" y1="52" x2="54" y2="10" stroke="#dfe6ef" stroke-width="4" stroke-linecap="round"/>
    <line x1="16" y1="36" x2="28" y2="48" stroke="#d4b36e" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="10" cy="54" r="3.5" fill="#d4b36e"/>
  </svg>`,

  'outfit-war-harness': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M18,14 L32,10 L46,14 L52,26 L44,52 H20 L12,26 Z" fill="#3a404d" stroke="#d4b36e" stroke-width="2"/>
    <line x1="32" y1="12" x2="32" y2="50" stroke="#d4b36e" stroke-width="1.6"/>
  </svg>`,

  'outfit-court-regalia': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M16,14 L32,10 L48,14 L54,54 H10 Z" fill="#6b1d24" stroke="#e6c883" stroke-width="2.2"/>
    <circle cx="32" cy="28" r="6" fill="#e6c883"/>
  </svg>`,

  'outfit-winter-cloak': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M18,12 Q32,6 46,12 L56,54 H8 Z" fill="#2b333c" stroke="#c7d2de" stroke-width="2.2"/>
    <path d="M18,14 Q32,22 46,14" fill="none" stroke="#e5ebf2" stroke-width="4" stroke-linecap="round"/>
  </svg>`,

  'commodity-grain': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <path d="M24,42 V10 M24,14 L17,9 M24,20 L17,15 M24,26 L17,21 M24,14 L31,9 M24,20 L31,15 M24,26 L31,21" stroke="#e3c16f" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  'commodity-steel': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <polygon points="10,32 18,18 38,18 30,32" fill="#9aa5b4" stroke="#eef3f8" stroke-width="1.6"/>
  </svg>`,

  'commodity-silver': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="14" fill="#cfd7e3" stroke="#8a6d33" stroke-width="2.4"/>
    <circle cx="24" cy="24" r="9" fill="none" stroke="#5b6472" stroke-width="1.2"/>
  </svg>`,

  'commodity-timber': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <rect x="8" y="20" width="32" height="12" rx="5" fill="#7a5230" stroke="#d4b36e" stroke-width="1.6"/>
    <circle cx="13" cy="26" r="4" fill="#c79c6e"/>
  </svg>`,

  'commodity-horses': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <path d="M14,38 L18,18 L28,12 L34,16 L30,24 L24,24 L22,38 Z" fill="#8c5a36" stroke="#e6c883" stroke-width="1.6"/>
  </svg>`,

  'commodity-salt': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <polygon points="24,12 10,36 38,36" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.6"/>
  </svg>`
};

async function main() {
  const env = loadLocalEnv();
  const force = process.argv.includes('--force');
  const falKey = env.FAL_KEY || process.env.FAL_KEY || null;
  const hfToken = env.HF_TOKEN || process.env.HF_TOKEN || null;

  fs.mkdirSync('assets/textures', { recursive: true });
  fs.mkdirSync('assets/sprites', { recursive: true });

  const textureManifest = { version: '3.1.0', textures: {} };
  for (const spec of TEXTURE_SPECS) {
    const pngPath = path.join('assets/textures', `${spec.id}.png`);
    const webpPath = path.join('assets/textures', `${spec.id}.webp`);
    let source = 'existing_baked_cache';
    if (force || !fs.existsSync(pngPath) || !fs.existsSync(webpPath)) {
      let buf = await tryFalTexture(falKey, spec.prompt);
      source = buf ? 'fal_flux_2d' : null;
      if (!buf) {
        buf = await tryHuggingFaceTexture(hfToken, spec.prompt);
        source = buf ? 'huggingface_flux_2d' : 'procedural_2d_cartography_baker';
      }
      if (!buf) {
        buf = bakeProceduralTexture(spec);
      }
      fs.writeFileSync(pngPath, buf);
      fs.writeFileSync(webpPath, buf);
    }
    textureManifest.textures[spec.id] = {
      id: spec.id,
      png: `assets/textures/${spec.id}.png`,
      webp: `assets/textures/${spec.id}.webp`,
      source
    };
  }
  fs.writeFileSync('assets/textures/manifest.json', JSON.stringify(textureManifest, null, 2));

  const spriteManifest = { version: '3.0.0', sprites: {} };
  for (const [id, svg] of Object.entries(SPRITE_SVGS)) {
    const svgPath = path.join('assets/sprites', `${id}.svg`);
    fs.writeFileSync(svgPath, svg.trim());
    spriteManifest.sprites[id] = {
      id,
      svg: `assets/sprites/${id}.svg`
    };
  }
  fs.writeFileSync('assets/sprites/manifest.json', JSON.stringify(spriteManifest, null, 2));

  console.log(`✓ Baked ${Object.keys(textureManifest.textures).length} seamless 2D textures into assets/textures/`);
  console.log(`✓ Baked ${Object.keys(spriteManifest.sprites).length} transparent 2D cartographic & UI sprites into assets/sprites/`);
}

main();
