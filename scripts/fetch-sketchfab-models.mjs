#!/usr/bin/env node
/** Search or download only authorized Sketchfab CC0/CC-BY geometry through Data API v3. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.resolve(process.env.BW_SKETCHFAB_CACHE || path.join(ROOT, 'scratch', 'sketchfab'));
const API = 'https://api.sketchfab.com/v3';
const USER_AGENT = 'TheBlackWarrant-LocalBlenderStudio/1.0 (asset license and provenance audit)';

function loadToken() {
  if (process.env.SKETCHFAB_API_KEY) return process.env.SKETCHFAB_API_KEY.trim();
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return '';
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*SKETCHFAB_API_KEY\s*=\s*(.*?)\s*$/);
    if (match) return match[1].replace(/^['"]|['"]$/g, '');
  }
  return '';
}
const token = loadToken();
if (!token) {
  console.error('SKETCHFAB_API_KEY is not configured; set it in .env or the process environment.');
  process.exit(2);
}

async function api(url) {
  const response = await fetch(url, { headers: { Authorization: `Token ${token}`, 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Sketchfab API HTTP ${response.status} for ${new URL(url).pathname}`);
  return response;
}
function normalizedLicense(model) {
  const raw = model.license?.slug || model.license?.name || model.license?.label || model.license || '';
  const value = String(raw).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (value === 'cc-attribution') return 'cc-by';
  if (value === 'cc0' || value === 'cc-zero') return 'cc0';
  return value;
}
function attribution(model) {
  const nameSlug = String(model.name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'model';
  const license = normalizedLicense(model);
  return {
    uid: model.uid,
    title: model.name,
    author: model.user?.displayName || model.user?.username || model.author || 'Unknown',
    authorUrl: model.user?.profileUrl || model.user?.profile_url || null,
    modelUrl: model.viewerUrl || model.viewer_url || `https://sketchfab.com/3d-models/${nameSlug}-${model.uid}`,
    license,
    licenseLabel: model.license?.label || model.license?.name || normalizedLicense(model),
    licenseUrl: (model.license?.url || (license === 'cc0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : license === 'cc-by' ? 'https://creativecommons.org/licenses/by/4.0/' : null))?.replace(/^http:/, 'https:'),
  };
}
function explicitlyDownloadable(model) {
  return model.isDownloadable === true || model.is_downloadable === true || model.downloadable === true;
}
function allowedLicense(model) {
  const slug = normalizedLicense(model);
  return slug === 'cc0' || slug === 'by' || slug === 'cc-by' || slug === 'creative-commons-attribution';
}

const args = process.argv.slice(2);
const downloadIndex = args.indexOf('--download');
if (downloadIndex >= 0) {
  const uid = args[downloadIndex + 1];
  if (!uid || !/^[a-zA-Z0-9-]+$/.test(uid)) throw new Error('Provide a valid Sketchfab model UID after --download.');
  const detailResponse = await api(`${API}/models/${encodeURIComponent(uid)}`);
  const detail = await detailResponse.json();
  if (!explicitlyDownloadable(detail)) throw new Error(`Model ${uid} is not marked downloadable by Sketchfab.`);
  if (!allowedLicense(detail)) throw new Error(`Model ${uid} has an unsupported license (${normalizedLicense(detail) || 'unknown'}).`);
  const downloadResponse = await api(`${API}/models/${encodeURIComponent(uid)}/download`);
  const links = await downloadResponse.json();
  const packageInfo = links.gltf || links.glb;
  if (!packageInfo?.url) throw new Error(`Sketchfab Download API returned no glTF/GLB archive for ${uid}.`);
  const archiveResponse = await fetch(packageInfo.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!archiveResponse.ok) throw new Error(`Sketchfab archive download HTTP ${archiveResponse.status}.`);
  const bytes = Buffer.from(await archiveResponse.arrayBuffer());
  if (bytes.length < 1024 || bytes.subarray(0, 2).toString('ascii') !== 'PK') throw new Error('Sketchfab model package was not a valid ZIP archive.');
  const modelDir = path.join(CACHE, uid);
  const archivePath = path.join(modelDir, 'source.zip');
  fs.mkdirSync(modelDir, { recursive: true });
  fs.writeFileSync(archivePath, bytes);
  const extracted = path.join(modelDir, 'extracted');
  const extract = spawnSync(process.env.PYTHON || 'python', [path.join(ROOT, 'scripts', 'extract-sketchfab-archive.py'), archivePath, extracted], { cwd: ROOT, encoding: 'utf8' });
  if (extract.status !== 0) throw new Error(`Archive validation/extraction failed: ${(extract.stderr || extract.stdout || '').trim()}`);
  const files = JSON.parse(extract.stdout).models;
  const record = { ...attribution(detail), archive: path.relative(ROOT, archivePath).split(path.sep).join('/'), extracted: path.relative(ROOT, extracted).split(path.sep).join('/'), models: files, archiveBytes: bytes.length };
  fs.writeFileSync(path.join(modelDir, 'source.json'), `${JSON.stringify(record, null, 2)}\n`);
  console.log(JSON.stringify(record, null, 2));
  process.exit(0);
}

const queryIndex = args.indexOf('--search');
const query = queryIndex >= 0 ? (args[queryIndex + 1] || 'medieval castle fortress') : 'medieval castle fortress';
const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
const endpoint = new URL(`${API}/search`);
endpoint.searchParams.set('type', 'models');
endpoint.searchParams.set('q', query);
endpoint.searchParams.set('downloadable', 'true');
endpoint.searchParams.set('count', '40');
const response = await api(endpoint.toString());
const payload = await response.json();
const searchResults = payload.results || [];
const candidates = searchResults.filter((m) => explicitlyDownloadable(m) && allowedLicense(m)).map((m) => {
  const item = attribution(m);
  const text = `${item.title} ${m.description || ''} ${(m.tags || []).map((t) => typeof t === 'string' ? t : t.name).join(' ')}`.toLowerCase();
  const relevance = terms.reduce((score, term) => score + (text.includes(term) ? 1 : 0), 0);
  return { ...item, downloadable: true, vertices: m.vertexCount ?? m.vertex_count ?? null, faces: m.faceCount ?? m.face_count ?? null, relevance, thumbnail: m.thumbnails?.images?.[0]?.url || null };
}).filter((m) => m.relevance > 0).sort((a, b) => (a.license === 'cc0' ? 0 : 1) - (b.license === 'cc0' ? 0 : 1) || b.relevance - a.relevance || (a.faces ?? Infinity) - (b.faces ?? Infinity));
const result = {
  query,
  searchResultCount: searchResults.length,
  candidateCount: candidates.length,
  rejectedSamples: candidates.length ? [] : searchResults.slice(0, 5).map((m) => ({
    uid: m.uid,
    title: m.name,
    license: m.license,
    isDownloadable: m.isDownloadable,
    is_downloadable: m.is_downloadable,
    downloadable: m.downloadable,
  })),
  candidates: candidates.slice(0, 20),
};
if (args.includes('--compact')) {
  result.candidates = result.candidates.map(({ uid, title, author, modelUrl, license, licenseLabel, vertices, faces, relevance }) => ({ uid, title, author, modelUrl, license, licenseLabel, vertices, faces, relevance }));
  result.rejectedSamples = [];
}
console.log(JSON.stringify(result, null, 2));
