/**
 * Offline DEM & Mask Exporter for Blender 5.3 4K Studio Terrain Baking (v4).
 * Features:
 *   - Smooth quadratic meandering river spline subdivision matching game/map-renderer.js
 *   - Full dynamic-range [0..1] rotated-octave alpine ridges & piedmont hills (Night's Crown,
 *     Avarran, Ashen, Steppe, Garam Fjords, Hollow Crown Obsidian Crags)
 *   - Explicit forest canopy & dry steppe/ashen biome masks without vertical seams
 * Writes compact binary heightmap + biome masks into scratch/.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  MAJOR_RIVERS,
  sampleWorldElevation,
  sampleWorldMoisture,
  generateWorldScaleManifest
} from '../game/world-scale-manifest.js';

const W = Number(process.argv[2]) || 2048;
const H = Number(process.argv[3]) || 1024;
const OUT_DIR = process.argv[4] || 'C:/Users/eldar/.gemini/antigravity/brain/96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3/scratch';
fs.mkdirSync(OUT_DIR, { recursive: true });

const world = generateWorldScaleManifest(8420914);
const demFloat = new Float32Array(W * H);
const maskRGBA = new Uint8Array(W * H * 4);

function hash2(ix, iy, seed = 4201) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x, y, seed = 4201) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const ROT_MATS = [
  [0.866, -0.500,  0.500, 0.866],
  [0.642,  0.766, -0.766, 0.642],
  [0.951, -0.309,  0.309, 0.951],
  [0.422,  0.906, -0.906, 0.422],
  [0.788, -0.615,  0.615, 0.788],
  [0.544,  0.838, -0.838, 0.544]
];

function organicFbm(x, y, octaves = 5, seed = 7731) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const [c, s, ns, cc] = ROT_MATS[i % ROT_MATS.length];
    const rx = (x * c + y * s) * freq;
    const ry = (x * ns + y * cc) * freq;
    val += amp * smoothNoise(rx, ry, seed + i * 137);
    norm += amp;
    amp *= 0.5;
    freq *= 2.09;
  }
  return val / norm;
}

function organicRidged(x, y, octaves = 6, seed = 9917) {
  let sum = 0;
  let amp = 0.52;
  let freq = 1.0;
  let weight = 1.0;
  let norm = 0;
  const wx = x + (organicFbm(x * 0.55, y * 0.55, 3, seed + 11) - 0.5) * 1.65;
  const wy = y + (organicFbm(x * 0.55 + 4.3, y * 0.55 + 2.1, 3, seed + 29) - 0.5) * 1.65;
  for (let i = 0; i < octaves; i++) {
    const [c, s, ns, cc] = ROT_MATS[i % ROT_MATS.length];
    const rx = (wx * c + wy * s) * freq;
    const ry = (wx * ns + wy * cc) * freq;
    const n = smoothNoise(rx, ry, seed + i * 193);
    let signal = 1.0 - Math.abs(n * 2.0 - 1.0);
    signal = Math.pow(Math.max(0, signal), 1.45) * weight;
    weight = Math.max(0.28, Math.min(1.0, signal * 1.75));
    sum += signal * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.15;
  }
  // Normalize & boost contrast into full [0..1] ridge crest range
  return Math.max(0.0, Math.min(1.0, (sum / norm - 0.14) * 1.55));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegmentSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

const riverSegs = [];
const SUBDIV = 16;
for (const r of MAJOR_RIVERS) {
  const pts = r.points;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const sign = i % 2 === 0 ? 1 : -1;
    const cpx = (p0.x + p1.x) * 0.5 + (p1.y - p0.y) * (sign * 0.14);
    const cpy = (p0.y + p1.y) * 0.5 - (p1.x - p0.x) * (sign * 0.14);

    let prevX = p0.x;
    let prevY = p0.y;
    let prevW = p0.w;
    for (let s = 1; s <= SUBDIV; s++) {
      const t = s / SUBDIV;
      const it = 1 - t;
      const nx = it * it * p0.x + 2 * it * t * cpx + t * t * p1.x;
      const ny = it * it * p0.y + 2 * it * t * cpy + t * t * p1.y;
      const nw = p0.w + (p1.w - p0.w) * t;
      const w = (prevW + nw) * 0.5;
      riverSegs.push({
        x1: prevX, y1: prevY, x2: nx, y2: ny, w,
        minX: Math.min(prevX, nx) - 180,
        maxX: Math.max(prevX, nx) + 180,
        minY: Math.min(prevY, ny) - 180,
        maxY: Math.max(prevY, ny) + 180
      });
      prevX = nx;
      prevY = ny;
      prevW = nw;
    }
  }
}

for (let py = 0; py < H; py++) {
  const wy = ((py + 0.5) / H) * WORLD_HEIGHT;
  const v = wy / WORLD_HEIGHT;
  for (let px = 0; px < W; px++) {
    const wx = ((px + 0.5) / W) * WORLD_WIDTH;
    const u = wx / WORLD_WIDTH;
    const idx = py * W + px;

    const canonRaw = sampleWorldElevation(wx, wy);
    const moist = sampleWorldMoisture(wx, wy);

    // Give Hollow Crown obsidian island jagged dark-volcanic peninsula fingers & coves
    let canonElev = canonRaw;
    if (wx > 13400 && wy > 5300) {
      const hx = (wx - 14850) / 720;
      const hy = (wy - 6540) / 560;
      const hdist = Math.hypot(hx, hy);
      if (hdist < 1.5) {
        const hang = Math.atan2(hy, hx);
        const jagged = (Math.sin(hang * 5 + 0.8) * 0.14 + Math.cos(hang * 9 - 1.1) * 0.09 + (organicFbm(u * 24, v * 24, 3, 9109) - 0.5) * 0.24);
        canonElev = canonRaw + jagged * Math.max(0, 1.3 - hdist);
      }
    }

    let elev = canonElev;
    let steppeDryness = 0.0;
    let forestCanopy = 0.0;

    if (canonElev < 0.0) {
      // Smooth global northern fjord & open-sea bathymetry fade (eliminates vertical streaks at top edge)
      const oceanNoise = (organicFbm(u * 12, v * 12, 3, 5591) - 0.5) * 0.045;
      const fjordMask = smoothstep(-0.002, -0.085, canonElev);
      const radialOcean = -Math.max(0.08, Math.min(0.75, Math.hypot((wx - 8200) / 7600, (wy - 3950) / 3750) - 0.35));
      elev = Math.min(-0.004, canonElev * (1 - fjordMask * 0.85) + radialOcean * (fjordMask * 0.85) + oceanNoise * 0.35);
    } else {
      const coastFade = smoothstep(0.0, 0.095, canonElev);
      // Varied piedmont rolling hills across interior continent (never flat play-doh)
      const hillFbm = organicFbm(u * 14.0, v * 14.0, 5, 1901);
      const interiorRolling = 0.06 + Math.pow(hillFbm, 1.2) * 0.28 + organicRidged(u * 8.0, v * 8.0, 3, 8821) * 0.12;

      let mountainAdd = 0.0;

      // 1) Night's Crown (5,460 m) & Northern Garam / Garamov Tectonic Alpine Spine
      const curveY = 2820 + Math.sin(u * 19.0) * 240 + (organicFbm(u * 6.5, v * 6.5, 3, 211) - 0.5) * 320;
      const dNight = Math.hypot((wx - 5640) / 1850, (wy - curveY) / 780);
      if (dNight < 1.35) {
        const fall = Math.pow(Math.max(0, 1 - dNight / 1.35), 1.25);
        mountainAdd = Math.max(mountainAdd, (0.28 + organicRidged(u * 11.5, v * 11.5, 6, 3842) * 0.88) * fall);
      }

      // 2) Garam Northern Fjord Spine (craggy coastal highlands north-west & north-east of Rimegard)
      const dGaramHigh = Math.hypot((wx - 4450) / 1350, (wy - 2100) / 620);
      if (dGaramHigh < 1.2) {
        const fall = Math.pow(Math.max(0, 1 - dGaramHigh / 1.2), 1.35);
        mountainAdd = Math.max(mountainAdd, (0.18 + organicRidged(u * 12.0, v * 12.0, 5, 2901) * 0.68) * fall);
      }

      // 3) Avarran Passchain & Falcrest Western Highlands
      const dAvarran = Math.hypot((wx - 4050) / 1280, (wy - 4250) / 900);
      if (dAvarran < 1.3) {
        const fall = Math.pow(Math.max(0, 1 - dAvarran / 1.3), 1.3);
        mountainAdd = Math.max(mountainAdd, (0.20 + organicRidged(u * 10.5, v * 10.5, 5, 4410) * 0.68) * fall);
      }

      // 4) Ashen Highlands & Volcanic Ridge around Aurevannis
      const dAshen = Math.hypot((wx - 5850) / 1250, (wy - 5900) / 780);
      if (dAshen < 1.25) {
        const fall = Math.pow(Math.max(0, 1 - dAshen / 1.25), 1.3);
        mountainAdd = Math.max(mountainAdd, (0.18 + organicRidged(u * 10.0, v * 10.0, 5, 5950) * 0.62) * fall);
      }

      // 5) Khazarian Steppe Escarpment & Hills
      const dSteppe = Math.hypot((wx - 10100) / 1380, (wy - 3350) / 960);
      if (dSteppe < 1.25) {
        const fall = Math.pow(Math.max(0, 1 - dSteppe / 1.25), 1.35);
        mountainAdd = Math.max(mountainAdd, (0.14 + organicRidged(u * 9.5, v * 9.5, 5, 7119) * 0.54) * fall);
      }

      // 6) Hollow Crown Obsidian Crags
      const dCrags = Math.hypot((wx - 14750) / 1080, (wy - 6400) / 780);
      if (dCrags < 1.2) {
        const fall = Math.pow(Math.max(0, 1 - dCrags / 1.2), 1.2);
        mountainAdd = Math.max(mountainAdd, (0.22 + organicRidged(u * 11.5, v * 11.5, 6, 9103) * 0.72) * fall);
      }

      const sculpted = interiorRolling + mountainAdd * 0.92;
      elev = Math.min(1.0, canonElev * (1 - coastFade) + sculpted * coastFade);

      // Smooth organic Blackfen Marsh depression (no sharp circular bowl rim!)
      const blackfenJitter = (organicFbm(u * 16.0, v * 16.0, 3, 4567) - 0.5) * 0.35;
      const dBlackfen = Math.hypot((wx - 7450) / 760, (wy - 4680) / 560) + blackfenJitter;
      if (dBlackfen < 1.1) {
        const marshBlend = 1.0 - smoothstep(0.25, 1.1, dBlackfen);
        elev = elev * (1.0 - marshBlend * 0.72) + (0.04 + organicFbm(u * 20, v * 20, 3, 771) * 0.04) * (marshBlend * 0.72);
      }

      // Rich continuous biome weights for Blender shader
      const forestPatch = organicFbm(u * 22.0, v * 22.0, 4, 6102);
      const thornwaldBoost = Math.max(0, 1 - Math.hypot((wx - 9200) / 1850, (wy - 5750) / 1200));
      const garamForestBoost = Math.max(0, 1 - Math.hypot((wx - 4900) / 1600, (wy - 3600) / 1100)) * 0.55;
      const altGate = 1.0 - smoothstep(0.32, 0.58, elev);
      forestCanopy = Math.max(0, Math.min(1, ((moist - 0.36) * 1.45 + thornwaldBoost * 0.55 + garamForestBoost) * smoothstep(0.32, 0.72, forestPatch + 0.18) * altGate));

      const eastDry = smoothstep(9400, 13400, wx) * (1.0 - thornwaldBoost * 0.75);
      const ashenDry = Math.max(0, 1 - Math.hypot((wx - 5000) / 1650, (wy - 5800) / 1100)) * 0.65;
      steppeDryness = Math.max(0, Math.min(1, Math.max(eastDry, ashenDry) * (1.0 - forestCanopy * 0.6)));
    }

    let riverFactor = 0;
    if (elev >= -0.02) {
      let bestDist = Infinity;
      let bestW = 4;
      for (let s = 0; s < riverSegs.length; s++) {
        const seg = riverSegs[s];
        if (wx < seg.minX || wx > seg.maxX || wy < seg.minY || wy > seg.maxY) continue;
        const dSq = distToSegmentSq(wx, wy, seg.x1, seg.y1, seg.x2, seg.y2);
        if (dSq < bestDist) {
          bestDist = dSq;
          bestW = seg.w;
        }
      }
      const dist = Math.sqrt(bestDist);
      const valleyR = 32 + bestW * 5.6;
      if (dist < valleyR) {
        const t = 1 - dist / valleyR;
        const peakAtten = Math.max(0.15, 1.0 - Math.max(0, elev - 0.35) * 1.35);
        riverFactor = Math.min(1, t * t * peakAtten);
        elev = Math.max(-0.008, elev - t * 0.068 * peakAtten);
      }
    }

    demFloat[idx] = elev;
    const mOff = idx * 4;
    maskRGBA[mOff] = Math.round(Math.max(0, Math.min(255, moist * 255)));
    maskRGBA[mOff + 1] = Math.round(riverFactor * 255);
    maskRGBA[mOff + 2] = Math.round(steppeDryness * 255);
    maskRGBA[mOff + 3] = Math.round(forestCanopy * 255);
  }
}

// Multi-pass thermal/hydraulic micro-erosion (carves crisp gullies & valley floors while keeping alpine peaks sharp)
let bufA = new Float32Array(demFloat);
let bufB = new Float32Array(demFloat);
for (let pass = 0; pass < 4; pass++) {
  const talus = 0.012;
  for (let py = 1; py < H - 1; py++) {
    const row = py * W;
    for (let px = 1; px < W - 1; px++) {
      const idx = row + px;
      const h = bufA[idx];
      if (h <= 0.025) {
        bufB[idx] = h;
        continue;
      }
      const n1 = bufA[idx - 1], n2 = bufA[idx + 1], n3 = bufA[idx - W], n4 = bufA[idx + W];
      const avg = (n1 + n2 + n3 + n4) * 0.25;
      const minN = Math.min(n1, n2, n3, n4);
      const slope = h - minN;
      // Gently diffuse scree slopes exceeding talus threshold + soften 1px noise
      const erode = slope > talus ? (slope - talus) * 0.22 : 0;
      bufB[idx] = h * 0.88 + avg * 0.12 - erode;
    }
  }
  bufA.set(bufB);
}
demFloat.set(bufA);

// Fast 2-pass Chamfer Euclidean-like Coastal Distance Field (0..127 sea distance -> 128 shoreline -> 255 deep inland)
const INF = 1e6;
const seaDist = new Float32Array(W * H);
const landDist = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) {
  const land = demFloat[i] >= 0;
  seaDist[i] = land ? 0 : INF;
  landDist[i] = land ? INF : 0;
}
const chamfer = (arr) => {
  for (let y = 1; y < H - 1; y++) {
    const r = y * W;
    for (let x = 1; x < W - 1; x++) {
      const i = r + x;
      let v = arr[i];
      if (v === 0) continue;
      v = Math.min(v, arr[i - 1] + 1.0, arr[i - W] + 1.0, arr[i - W - 1] + 1.414, arr[i - W + 1] + 1.414);
      arr[i] = v;
    }
  }
  for (let y = H - 2; y >= 1; y--) {
    const r = y * W;
    for (let x = W - 2; x >= 1; x--) {
      const i = r + x;
      let v = arr[i];
      if (v === 0) continue;
      v = Math.min(v, arr[i + 1] + 1.0, arr[i + W] + 1.0, arr[i + W + 1] + 1.414, arr[i + W - 1] + 1.414);
      arr[i] = v;
    }
  }
};
chamfer(seaDist);
chamfer(landDist);

const coastU8 = new Uint8Array(W * H);
const maxShelfPx = 56.0;
for (let i = 0; i < W * H; i++) {
  if (demFloat[i] < 0) {
    const t = Math.max(0, Math.min(1, seaDist[i] / maxShelfPx));
    coastU8[i] = Math.max(0, Math.min(127, Math.round(127 - t * 127)));
  } else {
    const t = Math.max(0, Math.min(1, landDist[i] / maxShelfPx));
    coastU8[i] = Math.max(128, Math.min(255, Math.round(128 + t * 127)));
  }
}

const demOutName = `world-dem-${W}x${H}.f32`;
const maskOutName = `world-masks-${W}x${H}.rgba`;
const coastOutName = `world-coast-${W}x${H}.u8`;
fs.writeFileSync(path.join(OUT_DIR, demOutName), Buffer.from(demFloat.buffer));
fs.writeFileSync(path.join(OUT_DIR, maskOutName), Buffer.from(maskRGBA.buffer));
fs.writeFileSync(path.join(OUT_DIR, coastOutName), Buffer.from(coastU8.buffer));
console.log(`Exported v5 sculpted+eroded+coastal ${W}x${H} DEM (${demFloat.byteLength} B) -> ${OUT_DIR}`);
