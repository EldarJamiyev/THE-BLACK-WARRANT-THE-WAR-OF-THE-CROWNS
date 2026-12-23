#!/usr/bin/env node
/**
 * Automated 8K Blender 3D Asset Verification Gate (`npm run verify:3d`)
 *
 * Verifies every registered .glb in assets/models_3d/manifest.json:
 *   - Exists on disk with valid binary `glTF` header
 *   - qaPass === true, 0 NaN vertices, valid UVs, non-blank albedo bake
 *   - Master bake resolution >= 4096 (8192 for hero/architecture)
 *   - Runtime GLB size <= 20 MB (GitHub & browser streaming safe)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'assets', 'models_3d', 'manifest.json');

const errors = [];
const pass = (m) => console.log(`✓ ${m}`);
const fail = (m) => {
  console.error(`✖ ${m}`);
  errors.push(m);
};

if (!fs.existsSync(MANIFEST)) {
  fail('Required runtime 3D manifest is missing: assets/models_3d/manifest.json.');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const entries = Object.entries(data.models || {});
if (entries.length === 0) {
  fail('assets/models_3d/manifest.json exists but contains 0 models.');
}
const requiredIds = ['blackthorne_keep', 'widows_notch', 'black_pine', 'basalt_pillar', 'frontier_cairn', 'watch_brazier_heather'];
for (const id of requiredIds) if (!data.models?.[id]) fail(`Required runtime model is missing from manifest: ${id}.`);

for (const [id, rec] of entries) {
  const abs = path.resolve(ROOT, rec.path || '');
  if (abs !== ROOT && !abs.startsWith(`${ROOT}${path.sep}`)) {
    fail(`[${id}] Runtime path escapes repository root: ${rec.path}`);
    continue;
  }
  if (!fs.existsSync(abs)) {
    fail(`[${id}] Missing GLB file: ${rec.path}`);
    continue;
  }
  const rawBuf = fs.readFileSync(abs);
  if (rawBuf.length < 20 || rawBuf.subarray(0, 4).toString('ascii') !== 'glTF') {
    fail(`[${id}] Invalid GLB magic header: ${rawBuf.subarray(0, 4).toString('ascii')}`);
    continue;
  }
  const chunkLen = rawBuf.readUInt32LE(12);
  const chunkType = rawBuf.subarray(16, 20).toString('ascii');
  if (chunkType !== 'JSON' || 20 + chunkLen > rawBuf.length) {
    fail(`[${id}] Invalid GLB JSON chunk header`);
    continue;
  }
  let gltfJson = null;
  try {
    gltfJson = JSON.parse(rawBuf.subarray(20, 20 + chunkLen).toString('utf8'));
  } catch (err) {
    fail(`[${id}] Failed to parse GLB JSON chunk: ${err.message}`);
    continue;
  }
  const exts = Array.isArray(gltfJson.extensionsUsed) ? gltfJson.extensionsUsed : [];
  if (!exts.includes('KHR_draco_mesh_compression')) {
    fail(`[${id}] Missing KHR_draco_mesh_compression in GLB extensionsUsed`);
  }
  if (!Array.isArray(gltfJson.meshes) || gltfJson.meshes.length === 0) {
    fail(`[${id}] GLB contains 0 meshes`);
  }
  if (!Array.isArray(gltfJson.materials) || gltfJson.materials.length === 0) {
    fail(`[${id}] GLB contains 0 PBR materials`);
  }
  const hasOcc = Array.isArray(gltfJson.materials) && gltfJson.materials.some(mat => Boolean(mat?.occlusionTexture));
  if (!hasOcc) {
    fail(`[${id}] GLB missing glTF occlusionTexture (aoMap)`);
  }
  const sizeMB = rawBuf.length / (1024 * 1024);
  if (sizeMB > 20) fail(`[${id}] Exceeds 20 MB budget (${sizeMB.toFixed(2)} MB)`);
  if (rec.qaPass !== true) fail(`[${id}] qaPass is not true`);
  if (rec.nanVertices !== 0) fail(`[${id}] nanVertices=${rec.nanVertices} (must be 0)`);
  if (rec.hasUvs !== true) fail(`[${id}] Missing UV map`);
  if (Number(rec.groundedDeltaZ ?? 0) > 0.06) fail(`[${id}] groundedDeltaZ=${rec.groundedDeltaZ} (> 0.06 m)`);
  if (Number(rec.masterBakeRes || 0) !== 8192) fail(`[${id}] masterBakeRes=${rec.masterBakeRes} (must be 8192)`);
  if (Number(rec.albedoStdDev || 0) <= 0.008) fail(`[${id}] albedoStdDev=${rec.albedoStdDev} (blank bake risk)`);
  if (!rec.sourceProvider) fail(`[${id}] Missing sourceProvider provenance.`);
  pass(`[${id}] ${rec.triangles} tris | Draco=${exts.includes('KHR_draco_mesh_compression') ? 'ON' : 'OFF'} | AO=${hasOcc ? 'ON' : 'OFF'} | master ${rec.masterBakeRes}px -> web ${rec.webTextureRes}px | ${sizeMB.toFixed(2)} MB | QA PASS`);
}

if (errors.length > 0) {
  console.error(`\n✖ 3D Asset Verification Gate FAILED (${errors.length} error(s)).`);
  process.exit(1);
}
console.log(`\n✓ 3D Asset Verification Gate PASSED (${entries.length}/${entries.length} models verified).`);
