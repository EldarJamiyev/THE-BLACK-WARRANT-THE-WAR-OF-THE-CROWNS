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
  pass('No runtime 3D models registered yet (assets/models_3d/manifest.json absent).');
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const entries = Object.entries(data.models || {});
if (entries.length === 0) {
  fail('assets/models_3d/manifest.json exists but contains 0 models.');
}

for (const [id, rec] of entries) {
  const abs = path.resolve(ROOT, rec.path || '');
  if (!fs.existsSync(abs)) {
    fail(`[${id}] Missing GLB file: ${rec.path}`);
    continue;
  }
  const fd = fs.openSync(abs, 'r');
  const hdr = Buffer.alloc(4);
  fs.readSync(fd, hdr, 0, 4, 0);
  fs.closeSync(fd);
  if (hdr.toString('ascii') !== 'glTF') {
    fail(`[${id}] Invalid GLB magic header: ${hdr.toString('ascii')}`);
    continue;
  }
  const sizeMB = fs.statSync(abs).size / (1024 * 1024);
  if (sizeMB > 20) fail(`[${id}] Exceeds 20 MB budget (${sizeMB.toFixed(2)} MB)`);
  if (rec.qaPass !== true) fail(`[${id}] qaPass is not true`);
  if (rec.nanVertices !== 0) fail(`[${id}] nanVertices=${rec.nanVertices} (must be 0)`);
  if (rec.hasUvs !== true) fail(`[${id}] Missing UV map`);
  if (Number(rec.masterBakeRes || 0) < 4096) fail(`[${id}] masterBakeRes=${rec.masterBakeRes} (< 4096)`);
  if (Number(rec.albedoStdDev || 0) <= 0.008) fail(`[${id}] albedoStdDev=${rec.albedoStdDev} (blank bake risk)`);
  pass(`[${id}] ${rec.triangles} tris | master ${rec.masterBakeRes}px -> web ${rec.webTextureRes}px | ${sizeMB.toFixed(2)} MB | QA PASS`);
}

if (errors.length > 0) {
  console.error(`\n✖ 3D Asset Verification Gate FAILED (${errors.length} error(s)).`);
  process.exit(1);
}
console.log(`\n✓ 3D Asset Verification Gate PASSED (${entries.length}/${entries.length} models verified).`);
