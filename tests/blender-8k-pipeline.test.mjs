import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Local 8K Blender 5.3 pipeline enforces sequential lock, Dual-UV bake, Blender 5.3 APIs & QA exit 3', () => {
  const py = fs.readFileSync(path.join(ROOT, 'scripts/universal_8k_pipeline.py'), 'utf8');
  assert.match(py, /\.blender-8k\.lock/, 'Must enforce single-instance sequential Blender lockfile');
  assert.match(py, /use_clamp_overlap\s*=\s*True/, 'Must use Blender 5.3 Bevel use_clamp_overlap API');
  assert.match(py, /UVMap_8K_Bake/, 'Must perform non-destructive Dual-UV baking');
  assert.match(py, /foreach_get/, 'Must use numpy C-buffer foreach_get for 8K pixel checks');
  assert.match(py, /export_image_format="AUTO"/, 'Must use valid Blender 5.3 glTF image format enum');
  assert.match(py, /sys\.exit\(3\)/, 'Must exit with code 3 when --require-pass fails');

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.match(pkg.scripts['gen:3d'], /generate-local-3d\.mjs/);
  assert.doesNotMatch(pkg.scripts['gen:3d'], /cloud/i);
  assert.match(pkg.scripts['gen:3d:legacy:cloud'], /generate_cloud_3d\.mjs/);
  const localJs = fs.readFileSync(path.join(ROOT, 'scripts/generate-local-3d.mjs'), 'utf8');
  assert.match(localJs, /ALLOW_LAN: '0'/);
  assert.match(localJs, /ALLOW_LOCAL_LLM: '0'/);
  assert.doesNotMatch(localJs, /FAL_KEY|REPLICATE_API_TOKEN|HF_TOKEN|Blender MCP/);
  const skill = fs.readFileSync(path.join(ROOT, '.agents/skills/blender-studio/SKILL.md'), 'utf8');
  assert.match(skill, /Source priority/);
  assert.match(skill, /npm run fetch:pbr/);
  assert.match(skill, /CC-BY/);
  assert.doesNotMatch(skill, /FAL_KEY|REPLICATE_API_TOKEN|HF_TOKEN|Blender MCP/);
});
});

test('Self-hosted Three.js ESM + Draco WASM vendor bundle exists with zero npm runtime dependencies', () => {
  const requiredVendor = [
    'game/vendor/three/three.module.min.js',
    'game/vendor/three/GLTFLoader.js',
    'game/vendor/three/DRACOLoader.js',
    'game/vendor/three/OrbitControls.js',
    'game/vendor/three/draco/draco_decoder.wasm',
    'game/vendor/three/draco/draco_wasm_wrapper.js',
    'game/scene3d/blackthorne-stage-3d.js',
    'game/scene3d/sovereign-seat-diorama-3d.js',
  ];
  for (const rel of requiredVendor) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing vendor/3D runtime file: ${rel}`);
  }
});

test('All 6 sequentially baked Draco GLB models pass QA manifest verification & binary glTF headers', () => {
  const manifestPath = path.join(ROOT, 'assets/models_3d/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'assets/models_3d/manifest.json must exist');
  const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const expectedIds = [
    'blackthorne_keep',
    'widows_notch',
    'black_pine',
    'basalt_pillar',
    'frontier_cairn',
    'watch_brazier_heather',
  ];
  for (const id of expectedIds) {
    const rec = data.models?.[id];
    assert.ok(rec, `Missing model record in manifest.json: ${id}`);
    assert.equal(rec.qaPass, true, `${id} must have qaPass === true`);
    assert.equal(rec.nanVertices, 0, `${id} must have 0 NaN vertices`);
    assert.equal(rec.hasUvs, true, `${id} must have valid UV layer`);
    assert.ok(rec.albedoStdDev > 0.008, `${id} albedoStdDev must prove non-blank bake (${rec.albedoStdDev})`);
    assert.ok(rec.fileSizeMB <= 20, `${id} exceeds 20 MB GitHub budget`);
    const abs = path.resolve(ROOT, rec.path);
    assert.ok(fs.existsSync(abs), `Missing GLB file on disk: ${rec.path}`);
    const magic = fs.readFileSync(abs).subarray(0, 4).toString('ascii');
    assert.equal(magic, 'glTF', `${id} must have valid glTF binary header`);
  }
});

test('Sovereign Seat 3D Keep Diorama tab renders WebGL2 canvas & live Watch Beacon toggle', () => {
  const sim = new GameSimulation();
  const blackthorne = CANON_SETTLEMENTS.find((s) => s.id === 'blackthorne_keep');
  const html = renderSettlementHubHTML(blackthorne, 'diorama_3d', sim, { viewMode: 'sovereign_seat' });
  assert.match(html, /data-testid="seat-diorama-3d-shell"/);
  assert.match(html, /data-testid="seat-diorama-3d-canvas"/);
  assert.match(html, /data-action="toggle-watch-beacons"/);
});
