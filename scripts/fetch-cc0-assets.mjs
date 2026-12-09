/**
 * Offline CC0 Poly Haven Asset Fetcher (scripts/fetch-cc0-assets.mjs)
 *
 * Downloads free CC0 1K PBR texture maps (Diffuse, NormalGL, Roughness) + CC0 3D
 * landscape props into `scratch/pbr-cache/` so Blender 5.3 Cycles and the micro-PBR
 * baker can render authentic rock, snow, forest, meadow, bog, steppe, and cobblestone surfaces.
 */

import fs from 'node:fs';
import path from 'node:path';

const SCRATCH_DIR = process.env.BW_SCRATCH_DIR
  || 'C:/Users/eldar/.gemini/antigravity/brain/96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3/scratch';
const CACHE_DIR = path.join(SCRATCH_DIR, 'pbr-cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });

const TEXTURE_IDS = [
  'aerial_rocks_02',
  'aerial_grass_rock',
  'forrest_ground_01',
  'aerial_mud_1',
  'coast_sand_01',
  'snow_02',
  'cobblestone_04'
];

const MODEL_IDS = [
  'boulder_01',
  'fir_sapling',
  'pine_sapling_medium'
];

async function downloadFile(url, outPath) {
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1024) {
    return 'cached';
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
  return `${(buf.length / 1024).toFixed(0)} KB`;
}

for (const id of TEXTURE_IDS) {
  const dir = path.join(CACHE_DIR, 'textures', id);
  fs.mkdirSync(dir, { recursive: true });
  const metaRes = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!metaRes.ok) {
    console.warn(`Skipping texture ${id}: HTTP ${metaRes.status}`);
    continue;
  }
  const meta = await metaRes.json();
  const maps = [
    ['Diffuse', 'diffuse.jpg'],
    ['nor_gl', 'normal.jpg'],
    ['Rough', 'roughness.jpg']
  ];
  for (const [key, fname] of maps) {
    const entry = meta?.[key]?.['1k']?.jpg || meta?.[key]?.['1k']?.png;
    if (!entry?.url) continue;
    const ext = entry.url.endsWith('.png') ? '.png' : '.jpg';
    const outFile = fname.replace('.jpg', ext);
    const status = await downloadFile(entry.url, path.join(dir, outFile));
    console.log(`[tex] ${id}/${outFile}: ${status}`);
  }
}

for (const id of MODEL_IDS) {
  const dir = path.join(CACHE_DIR, 'models', id);
  fs.mkdirSync(dir, { recursive: true });
  const metaRes = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!metaRes.ok) {
    console.warn(`Skipping model ${id}: HTTP ${metaRes.status}`);
    continue;
  }
  const meta = await metaRes.json();
  const gltfEntry = meta?.gltf?.['1k']?.gltf;
  if (!gltfEntry?.url) continue;
  const gltfUrl = gltfEntry.url;
  await downloadFile(gltfUrl, path.join(dir, `${id}.gltf`));
  for (const [relPath, dep] of Object.entries(gltfEntry.include || {})) {
    const depOut = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(depOut), { recursive: true });
    if (dep?.url) await downloadFile(dep.url, depOut);
  }
  console.log(`[model] ${id}.gltf ready`);
}

console.log(`CC0 Poly Haven cache ready in ${CACHE_DIR}`);
