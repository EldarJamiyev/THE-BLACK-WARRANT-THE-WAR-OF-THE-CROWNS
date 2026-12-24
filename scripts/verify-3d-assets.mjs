#!/usr/bin/env node
/**
 * Automated 8K Blender 3D Asset Verification Gate (`npm run verify:3d`)
 *
 * Single source of truth shared with `scripts/release-preflight.mjs`.
 * Verifies every registered .glb in assets/models_3d/manifest.json:
 *   - Exists on disk with valid binary `glTF` header, KHR_draco_mesh_compression & occlusionTexture
 *   - qaPass === true, 0 NaN vertices, valid UVs, non-blank albedo bake (albedoStdDev > 0.008)
 *   - Master bake resolution === 8192 across all registered assets
 *   - Grounding delta <= 0.05 m
 *   - Runtime GLB size budget: <= 8 MB hero/architecture (hard cap 20 MB), <= 5 MB foliage/props
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

export const REQUIRED_3D_MODEL_IDS = Object.freeze([
  'blackthorne_keep',
  'frostgate_redoubt',
  'greybridge_crossing',
  'widows_notch',
  'black_pine',
  'basalt_pillar',
  'frontier_cairn',
  'watch_brazier_heather'
]);

export const MODEL_SIZE_LIMITS_MB = Object.freeze({
  architecture: 8,
  hero: 8,
  interior: 8,
  character: 8,
  foliage: 5,
  prop: 5,
  hardCap: 20
});

export const MAX_GROUNDING_DELTA_Z = 0.05;

export function validate3dAssetsManifest(rootDir = ROOT) {
  const manifestPath = path.join(rootDir, 'assets', 'models_3d', 'manifest.json');
  const passed = [];
  const errors = [];

  if (!fs.existsSync(manifestPath)) {
    errors.push('Required runtime 3D manifest is missing: assets/models_3d/manifest.json.');
    return { ok: false, count: 0, passed, errors };
  }

  const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const entries = Object.entries(data.models || {});
  if (entries.length === 0) {
    errors.push('assets/models_3d/manifest.json exists but contains 0 models.');
  }
  for (const id of REQUIRED_3D_MODEL_IDS) {
    if (!data.models?.[id]) errors.push(`Required runtime model is missing from manifest: ${id}.`);
  }

  for (const [id, rec] of entries) {
    const abs = path.resolve(rootDir, rec.path || '');
    if (abs !== rootDir && !abs.startsWith(`${rootDir}${path.sep}`)) {
      errors.push(`[${id}] Runtime path escapes repository root: ${rec.path}`);
      continue;
    }
    if (!fs.existsSync(abs)) {
      errors.push(`[${id}] Missing GLB file: ${rec.path}`);
      continue;
    }
    const rawBuf = fs.readFileSync(abs);
    if (rawBuf.length < 20 || rawBuf.subarray(0, 4).toString('ascii') !== 'glTF') {
      errors.push(`[${id}] Invalid GLB magic header: ${rawBuf.subarray(0, 4).toString('ascii')}`);
      continue;
    }
    const chunkLen = rawBuf.readUInt32LE(12);
    const chunkType = rawBuf.subarray(16, 20).toString('ascii');
    if (chunkType !== 'JSON' || 20 + chunkLen > rawBuf.length) {
      errors.push(`[${id}] Invalid GLB JSON chunk header`);
      continue;
    }
    let gltfJson = null;
    try {
      gltfJson = JSON.parse(rawBuf.subarray(20, 20 + chunkLen).toString('utf8'));
    } catch (err) {
      errors.push(`[${id}] Failed to parse GLB JSON chunk: ${err.message}`);
      continue;
    }
    const exts = Array.isArray(gltfJson.extensionsUsed) ? gltfJson.extensionsUsed : [];
    if (!exts.includes('KHR_draco_mesh_compression')) {
      errors.push(`[${id}] Missing KHR_draco_mesh_compression in GLB extensionsUsed`);
    }
    if (!Array.isArray(gltfJson.meshes) || gltfJson.meshes.length === 0) {
      errors.push(`[${id}] GLB contains 0 meshes`);
    }
    if (!Array.isArray(gltfJson.materials) || gltfJson.materials.length === 0) {
      errors.push(`[${id}] GLB contains 0 PBR materials`);
    }
    const hasOcc = Array.isArray(gltfJson.materials) && gltfJson.materials.some(mat => Boolean(mat?.occlusionTexture));
    if (!hasOcc) {
      errors.push(`[${id}] GLB missing glTF occlusionTexture (aoMap)`);
    }
    const sizeMB = rawBuf.length / (1024 * 1024);
    const typeLimit = MODEL_SIZE_LIMITS_MB[rec.type] || MODEL_SIZE_LIMITS_MB.hardCap;
    if (sizeMB > MODEL_SIZE_LIMITS_MB.hardCap) {
      errors.push(`[${id}] Exceeds ${MODEL_SIZE_LIMITS_MB.hardCap} MB hard budget (${sizeMB.toFixed(2)} MB)`);
    } else if (sizeMB > typeLimit) {
      errors.push(`[${id}] Exceeds ${typeLimit} MB ${rec.type || 'model'} budget (${sizeMB.toFixed(2)} MB)`);
    }
    if (rec.qaPass !== true) errors.push(`[${id}] qaPass is not true`);
    if (rec.nanVertices !== 0) errors.push(`[${id}] nanVertices=${rec.nanVertices} (must be 0)`);
    if (rec.hasUvs !== true) errors.push(`[${id}] Missing UV map`);
    if (Number(rec.groundedDeltaZ ?? 0) > MAX_GROUNDING_DELTA_Z) {
      errors.push(`[${id}] groundedDeltaZ=${rec.groundedDeltaZ} (> ${MAX_GROUNDING_DELTA_Z} m)`);
    }
    if (Number(rec.masterBakeRes || 0) !== 8192) errors.push(`[${id}] masterBakeRes=${rec.masterBakeRes} (must be 8192)`);
    if (Number(rec.albedoStdDev || 0) <= 0.008) errors.push(`[${id}] albedoStdDev=${rec.albedoStdDev} (blank bake risk)`);
    if (!rec.sourceProvider) errors.push(`[${id}] Missing sourceProvider provenance.`);

    passed.push(`[${id}] ${rec.triangles} tris | Draco=${exts.includes('KHR_draco_mesh_compression') ? 'ON' : 'OFF'} | AO=${hasOcc ? 'ON' : 'OFF'} | master ${rec.masterBakeRes}px -> web ${rec.webTextureRes}px | ${sizeMB.toFixed(2)} MB | QA PASS`);
  }

  return { ok: errors.length === 0, count: entries.length, passed, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = validate3dAssetsManifest(ROOT);
  for (const msg of res.passed) console.log(`✓ ${msg}`);
  for (const err of res.errors) console.error(`✖ ${err}`);
  if (!res.ok) {
    console.error(`\n✖ 3D Asset Verification Gate FAILED (${res.errors.length} error(s)).`);
    process.exit(1);
  }
  console.log(`\n✓ 3D Asset Verification Gate PASSED (${res.count}/${res.count} models verified).`);
}
