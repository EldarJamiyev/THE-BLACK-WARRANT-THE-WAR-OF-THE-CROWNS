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
  assert.match(py, /_bake_albedo_via_emit/);
  assert.match(py, /ratio = max\(0\.005/);
  assert.match(py, /--export-master-glb/);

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

test('Poly Haven acquisition supports 8K-to-1K PBR maps, provenance, and repository-relative caches', () => {
  const py = fs.readFileSync(path.join(ROOT, 'scripts/fetch-cc0-pbr.py'), 'utf8');
  for (const id of ['stone_wall', 'roof_slates_02', 'rock_06', 'bark_brown_02', 'cobblestone_floor_08']) assert.ok(py.includes(id));
  for (const resolution of ['8k', '4k', '2k', '1k']) assert.ok(py.includes(resolution));
  for (const map of ['diff', 'nor_gl', 'rough', 'ao', 'metal', 'arm', 'disp']) assert.ok(py.includes(`"${map}"`));
  assert.match(py, /TheBlackWarrant-LocalBlenderStudio/);
  assert.match(py, /image_is_readable/);
  assert.doesNotMatch(py, /C:\\\\Users\\\\eldar|antigravity/i);
  const lib = fs.readFileSync(path.join(ROOT, 'scripts/blender_studio_lib.py'), 'utf8');
  assert.match(lib, /apply_geometric_displacement/);
  assert.match(lib, /ScannedGeometricDisplacement/);
  const verify = fs.readFileSync(path.join(ROOT, 'scripts/verify-3d-assets.mjs'), 'utf8');
  assert.match(verify, /Required runtime 3D manifest is missing/);
  assert.match(verify, /Required runtime model is missing from manifest/);
});

test('Sketchfab acquisition uses authenticated Data and Download API v3 with safe archive extraction', () => {
  const fetcher = fs.readFileSync(path.join(ROOT, 'scripts/fetch-sketchfab-models.mjs'), 'utf8');
  assert.match(fetcher, /api\.sketchfab\.com\/v3/);
  assert.match(fetcher, /\$\{API\}\/models\//);
  assert.match(fetcher, /Authorization: `Token \$\{token\}`/);
  assert.match(fetcher, /\/download/);
  assert.match(fetcher, /allowedLicense/);
  assert.match(fetcher, /extract-sketchfab-archive\.py/);
  const extractor = fs.readFileSync(path.join(ROOT, 'scripts/extract-sketchfab-archive.py'), 'utf8');
  assert.match(extractor, /Unsafe archive member/);
  assert.match(extractor, /referenced dependencies/i);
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
    assert.ok(rec.sourceProvider, `${id} must record sourceProvider provenance`);
    if (['blackthorne_keep', 'widows_notch'].includes(id)) assert.equal(rec.masterBakeRes, 8192, `${id} hero must have an 8K master`);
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

test('Wave 5: WebGL2 3D Stage & Seat Diorama enforce context-loss recovery, Draco/texture disposal, terrain grounding & monotonic mount token', () => {
  const stageSrc = fs.readFileSync(path.join(ROOT, 'game/scene3d/blackthorne-stage-3d.js'), 'utf8');
  assert.match(stageSrc, /export function sampleShowcaseTerrainHeight\(/);
  assert.match(stageSrc, /webglcontextlost/);
  assert.match(stageSrc, /webglcontextrestored/);
  assert.match(stageSrc, /this\.dracoLoader\?\.dispose\?\.\(\)/);
  assert.match(stageSrc, /disposeMaterialAndTextures/);
  assert.match(stageSrc, /this\.modelsSucceeded > 0/);
  assert.match(stageSrc, /PMREMGenerator/);

  const dioramaSrc = fs.readFileSync(path.join(ROOT, 'game/scene3d/sovereign-seat-diorama-3d.js'), 'utf8');
  assert.match(dioramaSrc, /webglcontextlost/);
  assert.match(dioramaSrc, /this\.renderer\.shadowMap\.enabled = true/);
  assert.match(dioramaSrc, /depthWrite: false/);
  assert.match(dioramaSrc, /this\.dracoLoader\?\.dispose\?\.\(\)/);
  assert.match(dioramaSrc, /disposeMaterialAndTextures/);

  const mainSrc = fs.readFileSync(path.join(ROOT, 'game/main.js'), 'utf8');
  assert.match(mainSrc, /_dioramaMountToken/);
});

test('Wave 6: All 6 3D assets are 8192px master-baked with Poly Haven CC0 foliage/cairn, PID lock, glTF Occlusion & GLB JSON verification', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/models_3d/manifest.json'), 'utf8'));
  for (const [id, rec] of Object.entries(manifest.models)) {
    assert.equal(rec.masterBakeRes, 8192, `${id} must be 8192px master-baked`);
    assert.equal(rec.qaPass, true, `${id} must pass QA`);
    assert.ok(rec.groundedDeltaZ <= 0.06, `${id} must be grounded at Z=0`);
  }
  assert.equal(manifest.models.black_pine.sourceProvider, 'polyhaven-cc0');
  assert.equal(manifest.models.frontier_cairn.sourceProvider, 'polyhaven-cc0');

  const pySrc = fs.readFileSync(path.join(ROOT, 'scripts/universal_8k_pipeline.py'), 'utf8');
  assert.match(pySrc, /def _is_pid_alive\(/);
  assert.match(pySrc, /glTF Material Output/);
  assert.match(pySrc, /--pick-mesh/);
  assert.match(pySrc, /_release_baked_image/);

  const verifySrc = fs.readFileSync(path.join(ROOT, 'scripts/verify-3d-assets.mjs'), 'utf8');
  assert.match(verifySrc, /KHR_draco_mesh_compression/);
  assert.match(verifySrc, /occlusionTexture/);
  assert.match(verifySrc, /masterBakeRes \|\| 0\) !== 8192/);
});

test('Track A Evolution: Frontier Landmark 3D Dioramas (Frostgate/Greybridge/Widow\'s Notch) & Deep Reach 5-Stratum 3D Cross-Section preserve Pure-2D fallback and GPU disposal', async () => {
  const frontierSrc = fs.readFileSync(path.join(ROOT, 'game/scene3d/frontier-landmark-diorama-3d.js'), 'utf8');
  assert.match(frontierSrc, /export class FrontierLandmarkDiorama3D/);
  assert.match(frontierSrc, /export class DeepReachCrossSection3D/);
  assert.match(frontierSrc, /webglcontextlost/);
  assert.match(frontierSrc, /disposeMaterialAndTextures/);
  assert.match(frontierSrc, /PMREMGenerator/);
  assert.match(frontierSrc, /frostgate:/);
  assert.match(frontierSrc, /greybridge:/);
  assert.match(frontierSrc, /widows_notch:/);

  const { GameSimulation } = await import('../game/engine-core.js');
  const { CANON_SETTLEMENTS } = await import('../game/canon-data.js');
  const { renderSettlementHubHTML } = await import('../game/ui-modals.js');
  const { renderDeepReachDrawerHTML } = await import('../game/ui/deep-reach-drawer.js');

  const sim = new GameSimulation({ seed: 20261226 });
  for (const id of ['frostgate', 'greybridge', 'widows_notch']) {
    const seat = CANON_SETTLEMENTS.find(s => s.id === id);
    assert.ok(seat, `Missing canonical frontier seat ${id}`);
    const html = renderSettlementHubHTML(seat, 'diorama_3d', sim);
    assert.match(html, /landmark-diorama-3d-shell/);
    assert.match(html, /seatDiorama3dCanvas/);
  }
  const drHtml = renderDeepReachDrawerHTML(sim);
  assert.match(drHtml, /btn-deep-reach-3d-toggle/);
  assert.match(drHtml, /deep-reach-3d-canvas/);
});
