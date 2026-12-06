/**
 * Offline DEM & Mask Exporter for Blender 5.3 4K Studio Terrain Baking.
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

// Precompute squared distance to closest point on river segments for valley carving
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
for (const r of MAJOR_RIVERS) {
  for (let i = 0; i < r.points.length - 1; i++) {
    const a = r.points[i];
    const b = r.points[i + 1];
    const w = (a.w + b.w) * 0.5;
    riverSegs.push({
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      w,
      minX: Math.min(a.x, b.x) - 260,
      maxX: Math.max(a.x, b.x) + 260,
      minY: Math.min(a.y, b.y) - 260,
      maxY: Math.max(a.y, b.y) + 260
    });
  }
}

for (let py = 0; py < H; py++) {
  const wy = ((py + 0.5) / H) * WORLD_HEIGHT;
  for (let px = 0; px < W; px++) {
    const wx = ((px + 0.5) / W) * WORLD_WIDTH;
    const idx = py * W + px;
    let elev = sampleWorldElevation(wx, wy);
    const moist = sampleWorldMoisture(wx, wy);

    // River proximity carving (smooth valley canyon)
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
      const valleyR = 55 + bestW * 7.5;
      if (dist < valleyR) {
        const t = 1 - dist / valleyR;
        riverFactor = Math.min(1, t * t);
        elev = Math.max(-0.015, elev - t * 0.09);
      }
    }

    // Lookup nearest terrain/polity roughly from world grid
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

fs.writeFileSync(path.join(OUT_DIR, 'world-dem-2048x1024.f32'), Buffer.from(demFloat.buffer));
fs.writeFileSync(path.join(OUT_DIR, 'world-masks-2048x1024.rgba'), Buffer.from(maskRGBA.buffer));
console.log(`Exported ${W}x${H} DEM (${demFloat.byteLength} B) + masks (${maskRGBA.byteLength} B) -> ${OUT_DIR}`);
