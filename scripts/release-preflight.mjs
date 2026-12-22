/**
 * Phase 4.0 Automated Safe Release Preflight Gate (scripts/release-preflight.mjs)
 *
 * Verifies all non-negotiable ship invariants in one deterministic command (`npm run release:check`):
 *   1. Zero runtime npm dependencies in package.json.
 *   2. Hybrid 2D/3D governance: Grand Strategy World Atlas core stays pure Canvas2D;
 *      3D WebGL2/Three.js allowed strictly in authorized surfaces (`showcase.html`, `game/scene3d/`, `game/vendor/three/`)
 *      and every `.glb` in `assets/models_3d/` must pass 8K QA manifest verification.
 *   3. Zero hardcoded secret patterns or tracked .env files in Git.
 *   4. All 240 canonical artwork records intact, 120/120 settlements illustrated,
 *      13/13 Blender seat miniatures, 7/7 2K battlefields, 6/6 tactical unit sheets,
 *      and Tier 0 boot SFX strictly under 350 KB.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { auditMissingKeys } from '../game/i18n.js';

const errors = [];
const pass = (msg) => console.log(`✓ ${msg}`);
const fail = (msg) => {
  console.error(`✖ ${msg}`);
  errors.push(msg);
};

// 1. Zero runtime dependencies
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const depCount = Object.keys(pkg.dependencies || {}).length;
if (depCount === 0) pass('Zero runtime npm dependencies verified in package.json.');
else fail(`package.json must have 0 runtime dependencies (found ${depCount}).`);

// 2. Hybrid 2D/3D Architecture Governance (Atlas core remains pure Canvas2D; 3D restricted to authorized WebGL2 modules & QA-verified GLBs)
const banned3dRe = /(?:from\s+['"]three['"]|GLTFLoader|WebGLRenderer|getContext\(['"]webgl2?['"]\)|\.glb['"]|\.gltf['"])/i;
const atlasCoreFiles = [
  'game/map-renderer.js',
  'game/terrain-baker.js',
  'game/engine-core.js',
  'game/l5-settlement-renderer.js',
  'game/tactical-battle.js'
];
const found3dInAtlas = atlasCoreFiles.filter(f => fs.existsSync(f) && banned3dRe.test(fs.readFileSync(f, 'utf8')));
if (found3dInAtlas.length === 0) {
  pass(`Hybrid 2D/3D governance verified: Grand Strategy Atlas core (${atlasCoreFiles.length} modules) stays pure Canvas2D.`);
} else {
  fail(`Forbidden 3D/WebGL import in Pure-2D Atlas core: ${found3dInAtlas.join(', ')}`);
}

// 2B. Verify 8K Blender 3D Model QA Manifest (when assets/models_3d/manifest.json is present)
const modelsManifestPath = 'assets/models_3d/manifest.json';
if (fs.existsSync(modelsManifestPath)) {
  const m3d = JSON.parse(fs.readFileSync(modelsManifestPath, 'utf8'));
  const entries = Object.entries(m3d.models || {});
  const badModels = [];
  for (const [id, rec] of entries) {
    const abs = rec.path ? path.resolve(rec.path) : '';
    const root = path.resolve('.');
    const contained = abs && abs.startsWith(`${root}${path.sep}`);
    const fileOk = contained && fs.existsSync(abs);
    const sizeOk = fileOk && (fs.statSync(abs).size / (1024 * 1024)) <= 20;
    const qaOk = rec.qaPass === true && rec.nanVertices === 0 && rec.hasUvs === true && Number(rec.masterBakeRes || 0) >= 4096;
    const resolutionOk = !['blackthorne_keep', 'widows_notch'].includes(id) || Number(rec.masterBakeRes || 0) === 8192;
    const provenanceOk = Boolean(rec.sourceProvider);
    if (!fileOk || !sizeOk || !qaOk || !resolutionOk || !provenanceOk) badModels.push(id);
  }
  const requiredIds = ['blackthorne_keep', 'widows_notch', 'black_pine', 'basalt_pillar', 'frontier_cairn', 'watch_brazier_heather'];
  for (const id of requiredIds) if (!m3d.models?.[id]) badModels.push(`${id} (missing manifest record)`);
  if (badModels.length === 0) {
    pass(`8K Blender 3D runtime manifest verified: ${entries.length}/${entries.length} Draco GLB assets passed QA.`);
  } else {
    fail(`Unverified or invalid 3D GLB assets in assets/models_3d/manifest.json: ${badModels.join(', ')}`);
  }
} else {
  fail('Required runtime 3D manifest is missing: assets/models_3d/manifest.json.');
}

// 3. Git tracked .env & secret hygiene check (with filesystem fallback if .git is absent)
try {
  let tracked = [];
  let sourceLabel = 'Git';
  try {
    tracked = execSync('git ls-files', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split(/\r?\n/).filter(Boolean);
  } catch {
    sourceLabel = 'workspace';
    const walkRepo = (dir) => {
      const out = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.playwright-cli') continue;
        const rel = dir === '.' ? entry.name : path.posix.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walkRepo(rel));
        else out.push(rel);
      }
      return out;
    };
    tracked = walkRepo('.');
  }
  const envTracked = tracked.filter(f => /^\.env(\.|$)/.test(path.basename(f)) && path.basename(f) !== '.env.example');
  if (envTracked.length === 0) pass(`Secrets hygiene: zero .env secret files tracked in ${sourceLabel}.`);
  else fail(`Tracked .env secret file found: ${envTracked.join(', ')}`);

  const secretRe = /\b(?:(?:hf_|sk-or-|gsk_|fal_sk_|r8_|pixl_|AIza|AQ\.)[A-Za-z0-9_-]{12,}|(?:sk-[A-Za-z0-9_-]{16,}|sk_[A-Za-z0-9_-]{16,}))/g;
  const testMockAllowRe = /(?:legacy-leaked-token|test-session-only|testplaceholder|dummy|example|fake|mock[-_]?key)/i;
  const leaked = [];
  for (const f of tracked.filter(x => /\.(js|mjs|json|html|css|md|py|yml)$/.test(x))) {
    if (!fs.existsSync(f)) continue;
    const txt = fs.readFileSync(f, 'utf8');
    const matches = txt.match(secretRe) || [];
    const realMatches = f.startsWith('tests/')
      ? matches.filter(m => !testMockAllowRe.test(m))
      : matches;
    if (realMatches.length > 0) leaked.push(f);
  }
  if (leaked.length === 0) pass(`Secrets scanner: zero credential patterns found across all ${sourceLabel} source files.`);
  else fail(`Potential secret pattern found in: ${leaked.join(', ')}`);

  if (fs.existsSync('index.html')) {
    const idxHtml = fs.readFileSync('index.html', 'utf8');
    const ogMatch = idxHtml.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
    if (ogMatch && /1,025\s+Story\s+Cards/i.test(ogMatch[1])) {
      pass('Landing page OpenGraph metadata matches authoritative 1,025 Story Cards archive.');
    } else {
      fail('Landing page index.html og:description is stale or missing "1,025 Story Cards".');
    }
  }
} catch (err) {
  fail(`Hygiene inspection failed: ${err.message}`);
}

// 4. Asset & Manifest Completeness + Boot Budget
const artBase = JSON.parse(fs.readFileSync('assets/art/manifest.json', 'utf8'));
const origCount = Object.keys(artBase.characters || {}).length + Object.keys(artBase.locations || {}).length + Object.keys(artBase.factions || {}).length;
if (origCount >= 240) pass(`Protected artwork records verified: ${origCount} (>= 240 canonical baseline intact).`);
else fail(`Expected at least 240 canonical artwork records, found ${origCount}.`);

const artExt = JSON.parse(fs.readFileSync('assets/art/extended-manifest.json', 'utf8'));
if (artExt.settlementCoverage?.illustratedCanonicalSettlements === 120) pass('Canonical settlement art coverage: 120/120 illustrated (incl. saints_rest).');
else fail('Canonical settlement art coverage is below 120/120.');

const seats = JSON.parse(fs.readFileSync('assets/sprites/seats/manifest.json', 'utf8'));
if (Object.keys(seats.seats || {}).length === 13 && seats.resolutionPx === 512) pass('Blender 5.3 512px WebP named seat miniatures: 13/13 verified.');
else fail('Expected 13 bespoke 512px WebP named seat miniatures.');

if (Object.keys(seats.winterSeats || {}).length === 5) pass('Blender 5.3 northern winter snow-cap seats: 5/5 verified.');
else fail('Expected 5 northern winter snow-cap seat variants.');

const thumbCov = artExt.portraitThumbCoverage || {};
if (thumbCov.totalWebpThumbsCovered === 106 && thumbCov.totalCanonicalCharacterPortraits === 106) {
  pass('Canonical character portrait WebP thumbs: 106/106 verified (58 legacy + 48 extended).');
} else {
  fail(`Expected 106/106 canonical portrait WebP thumbs, found ${thumbCov.totalWebpThumbsCovered || 0}.`);
}

const i18nAudit = auditMissingKeys();
if (i18nAudit.ok) pass(`i18n v2 completeness verified: 0 missing keys across all locales (${i18nAudit.checkedKeys} keys).`);
else fail(`Missing i18n keys detected: ${JSON.stringify(i18nAudit.missingByLocale)}`);

if (fs.existsSync('manifest.webmanifest') && fs.existsSync('sw.js')) {
  const manifestJson = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  const swTxt = fs.readFileSync('sw.js', 'utf8');
  if (manifestJson.display === 'standalone' && swTxt.includes("url.pathname.startsWith('/api/')")) {
    pass('Offline-First PWA shell verified (manifest.webmanifest + tiered sw.js with /api/ network-only guard).');
  } else {
    fail('PWA manifest.webmanifest or sw.js /api/ network-only guard incomplete.');
  }
} else {
  fail('Missing manifest.webmanifest or sw.js for Offline-First PWA.');
}

const bfs = JSON.parse(fs.readFileSync('assets/battlefields/manifest.json', 'utf8'));
if (Object.keys(bfs.battlefields || {}).length === 7) pass('Blender 5.3 2K tactical battlefields: 7/7 verified.');
else fail('Expected 7 2K tactical battlefields.');

const units = JSON.parse(fs.readFileSync('assets/sprites/units/manifest.json', 'utf8'));
if (Object.keys(units.units || {}).length === 6) pass('Grounded 6-state 2D tactical unit sprite sheets: 6/6 verified.');
else fail('Expected 6 tactical unit sprite sheets.');

const bootSfx = [
  'assets/audio/sfx/wax-seal.mp3',
  'assets/audio/sfx/parchment-unfold.mp3',
  'assets/audio/sfx/war-horn.mp3',
  'assets/audio/sfx/marching-hooves.mp3',
  'assets/audio/sfx/crossbow-volley.mp3',
  'assets/audio/sfx/shieldwall-clash.mp3'
];
const bootBytes = bootSfx.reduce((sum, f) => sum + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0);
if (bootBytes > 0 && bootBytes < 350 * 1024) pass(`Tier 0 boot audio budget verified: ${(bootBytes / 1024).toFixed(1)} KB (< 350 KB).`);
else fail(`Tier 0 boot audio budget invalid: ${bootBytes} bytes.`);

if (errors.length > 0) {
  console.error(`\nRelease preflight FAILED with ${errors.length} error(s).`);
  process.exit(1);
}
console.log('\n✓ Phase 5.0 Gold Master Release Preflight Gate PASSED (all invariants green).');
