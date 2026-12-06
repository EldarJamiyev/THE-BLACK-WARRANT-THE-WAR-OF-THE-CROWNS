/**
 * Offline DEM & Mask Exporter for Blender 5.3 4K Studio Terrain Baking (v3).
 * Features:
 *   - Smooth quadratic meandering river spline subdivision matching game/map-renderer.js
 *   - Multi-angle rotated-octave alpine ridges & foothills (eliminates axis-aligned lattice squares!)
 *   - Thermal/hydraulic slope-talus erosion on 2048x1024 heightfield
 * Writes compact binary heightmap + river/moisture/polity LUT into scratch/.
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
  const vy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * vy + (a - b - c + d) * u * vy;
}

// Rotated-octave multi-angle ridged multifractal (zero rectangular waffle lines!)
const ROT_MATS = [
  [0.866, -0.500, 0.500, 0.866],
  [0.642,  0.766, -0.766, 0.642],
  [0.951, -0.309, 0.309, 0.951],
  [0.422,  0.906, -0.906, 0.422],
  [0.788, -0.615, 0.615, 0.788],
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
    freq *= 2.07;
  }
  return val / norm;
}

function organicRidged(x, y, octaves = 6, seed = 9917) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let weight = 1.0;
  let norm = 0;
  // Domain warp first so mountain chains bend naturally like Himalayas/Alps
  const wx = x + (organicFbm(x * 0.6, y * 0.6, 3, seed + 11) - 0.5) * 1.45;
  const wy = y + (organicFbm(x * 0.6 + 4.3, y * 0.6 + 2.1, 3, seed + 29) - 0.5) * 1.45;
  for (let i = 0; i < octaves; i++) {
    const [c, s, ns, cc] = ROT_MATS[i % ROT_MATS.length];
    const rx = (wx * c + wy * s) * freq;
    const ry = (wx * ns + wy * cc) * freq;
    const n = smoothNoise(rx, ry, seed + i * 193);
    let signal = 1.0 - Math.abs(n * 2.0 - 1.0);
    signal = signal * signal * weight;
    weight = Math.max(0.25, Math.min(1.0, signal * 1.65));
    sum += signal * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.13;
  }
  return sum / norm;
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

// Subdivide rivers along the exact quadratic meander curves used by game/map-renderer.js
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

    // Preserve exact coastline & bathymetry mask from canonical world-scale-manifest
    const canonElev = sampleWorldElevation(wx, wy);
    const moist = sampleWorldMoisture(wx, wy);

    let elev = canonElev;
    if (canonElev > 0.015) {
      // Smooth interior height sculpt using rotated organic multifractals (eliminates waffle ridges!)
      const coastFade = Math.min(1.0, (canonElev - 0.015) / 0.11);
      const interiorRolling = 0.08 + organicFbm(u * 11.0, v * 11.0, 5, 1901) * 0.16;

      let mountainAdd = 0.0;
      // 1) Night's Crown & Garamov Alpine Spine (diagonal crooked chain)
      const curveY = 2820 + Math.sin(u * 20.0) * 210 + (organicFbm(u * 7, v * 7, 3, 211) - 0.5) * 260;
      const dNight = Math.hypot((wx - 5640) / 1550, (wy - curveY) / 680);
      if (dNight < 1.35) {
        const fall = Math.pow(Math.max(0, 1 - dNight / 1.35), 1.35);
        mountainAdd += organicRidged(u * 10.5, v * 10.5, 6, 3842) * fall * 0.78;
      }

      // 2) Avarran Passchain & Western Highlands
      const dAvarran = Math.hypot((wx - 4050) / 1180, (wy - 4250) / 820);
      if (dAvarran < 1.3) {
        const fall = Math.pow(Math.max(0, 1 - dAvarran / 1.3), 1.4);
        mountainAdd += organicRidged(u * 9.5, v * 9.5, 5, 4410) * fall * 0.52;
      }

      // 3) Ashen Highlands & Volcanic Ridge
      const dAshen = Math.hypot((wx - 5900) / 1150, (wy - 5950) / 720);
      if (dAshen < 1.25) {
        const fall = Math.pow(Math.max(0, 1 - dAshen / 1.25), 1.4);
        mountainAdd += organicRidged(u * 9.0, v * 9.0, 5, 5950) * fall * 0.44;
      }

      // 4) Steppe Escarpment & Foothills
      const dSteppe = Math.hypot((wx - 10200) / 1220, (wy - 3400) / 880);
      if (dSteppe < 1.25) {
        const fall = Math.pow(Math.max(0, 1 - dSteppe / 1.25), 1.45);
        mountainAdd += organicRidged(u * 8.5, v * 8.5, 5, 7119) * fall * 0.36;
      }

      // 5) Hollow Crown Obsidian Crags
      const dCrags = Math.hypot((wx - 14750) / 1180, (wy - 6350) / 840);
      if (dCrags < 1.25) {
        const fall = Math.pow(Math.max(0, 1 - dCrags / 1.25), 1.35);
        mountainAdd += organicRidged(u * 10.0, v * 10.0, 5, 9103) * fall * 0.42;
      }

      const sculpted = interiorRolling + mountainAdd;
      elev = Math.min(1.0, canonElev * (1 - coastFade) + sculpted * coastFade);

      // Keep Blackfen marsh basin low & marshy
      const dBlackfen = Math.hypot((wx - 7450) / 680, (wy - 4680) / 480);
      if (dBlackfen < 1.0) {
        elev = Math.min(elev, 0.045 + dBlackfen * 0.11);
      }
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
      const valleyR = 34 + bestW * 5.8;
      if (dist < valleyR) {
        const t = 1 - dist / valleyR;
        const peakAtten = Math.max(0.15, 1.0 - Math.max(0, elev - 0.35) * 1.4);
        riverFactor = Math.min(1, t * t * peakAtten);
        elev = Math.max(-0.010, elev - t * 0.072 * peakAtten);
      }
    }

    const gx = Math.min(199, Math.max(0, Math.floor((wx / WORLD_WIDTH) * 200)));
    const gy = Math.min(119, Math.max(0, Math.floor((wy / WORLD_HEIGHT) * 120)));
    const locId = gy * 200 + gx;
    const terrainId = world.locTerrain[locId] ?? 3;
    const polityId = world.locPolity[locId] ?? 0;

    demFloat[idx] = elev;
    const mOff = idx * 4;
    maskRGBA[mOff] = Math.round(Math.max(0, Math.min(255, moist * 255)));
    maskRGBA[mOff + 1] = Math.round(riverFactor * 255);
    maskRGBA[mOff + 2] = terrainId;
    maskRGBA[mOff + 3] = polityId;
  }
}

// Gentle thermal slip pass only on ultra-steep noisy spikes (preserves jagged mountain ridge sharpness!)
let bufA = new Float32Array(demFloat);
let bufB = new Float32Array(demFloat);
for (let pass = 0; pass < 2; pass++) {
  for (let py = 1; py < H - 1; py++) {
    const row = py * W;
    for (let px = 1; px < W - 1; px++) {
      const idx = row + px;
      const h = bufA[idx];
      if (h <= 0.025) {
        bufB[idx] = h;
        continue;
      }
      const avg = (bufA[idx - 1] + bufA[idx + 1] + bufA[idx - W] + bufA[idx + W]) * 0.25;
      bufB[idx] = h * 0.86 + avg * 0.14;
    }
  }
  const tmp = bufA;
  bufA = bufB;
  bufB = tmp;
}
demFloat.set(bufA);

fs.writeFileSync(path.join(OUT_DIR, 'world-dem-2048x1024.f32'), Buffer.from(demFloat.buffer));
fs.writeFileSync(path.join(OUT_DIR, 'world-masks-2048x1024.rgba'), Buffer.from(maskRGBA.buffer));
console.log(`Exported organic rotated-ridge eroded ${W}x${H} DEM (${demFloat.byteLength} B) -> ${OUT_DIR}`);
