/** Fetch optional Poly Haven CC0 glTF geometry; PBR texture acquisition lives in fetch-cc0-pbr.py. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.resolve(process.env.BW_PBR_CACHE || path.join(ROOT, 'scratch', 'pbr-cache'));
const USER_AGENT = 'TheBlackWarrant-LocalBlenderStudio/2.0 (CC0 geometry acquisition)';
const MODEL_IDS = ['boulder_01', 'fir_sapling', 'pine_sapling_medium'];

function safePath(root, relative) {
  const target = path.resolve(root, relative);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) throw new Error(`Unsafe archive path: ${relative}`);
  return target;
}

async function getJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response.json();
}

async function download(url, destination) {
  if (!url.startsWith('https://')) throw new Error(`Refusing non-HTTPS URL: ${url}`);
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1024) throw new Error(`Downloaded file is too small: ${destination}`);
  const ext = path.extname(destination).toLowerCase();
  if (ext === '.gltf' && !bytes.toString('utf8', 0, 1).startsWith('{')) throw new Error(`Invalid glTF JSON: ${destination}`);
  if (ext === '.glb' && bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Invalid GLB header: ${destination}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, bytes);
  return bytes.length;
}

const manifest = { schemaVersion: 1, provider: 'Poly Haven', license: 'CC0', models: {} };
for (const id of MODEL_IDS) {
  const targetDir = path.join(CACHE, 'models', id);
  const entry = { assetId: id, license: 'CC0', sourceUrl: `https://polyhaven.com/a/${id}`, files: [] };
  try {
    const metadata = await getJson(`https://api.polyhaven.com/files/${id}`);
    const formats = metadata?.gltf;
    const selected = ['8k', '4k', '2k', '1k'].map((res) => [res, formats?.[res]?.gltf]).find(([, item]) => item?.url);
    if (!selected) throw new Error('No downloadable glTF package was listed');
    const [resolution, gltf] = selected;
    const ext = path.extname(new URL(gltf.url).pathname) || '.gltf';
    const modelPath = path.join(targetDir, `${id}${ext}`);
    const bytes = await download(gltf.url, modelPath);
    entry.files.push({ path: path.relative(CACHE, modelPath).split(path.sep).join('/'), url: gltf.url, bytes, resolution });
    for (const [relative, item] of Object.entries(gltf.include || {})) {
      const dest = safePath(targetDir, relative);
      const size = await download(item.url, dest);
      entry.files.push({ path: path.relative(CACHE, dest).split(path.sep).join('/'), url: item.url, bytes: size, resolution });
    }
    console.log(`${id}: ${entry.files.length} files (${resolution})`);
  } catch (error) {
    entry.error = error.message;
    console.warn(`${id}: ${error.message}`);
  }
  manifest.models[id] = entry;
}
fs.mkdirSync(CACHE, { recursive: true });
fs.writeFileSync(path.join(CACHE, 'polyhaven-models-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
