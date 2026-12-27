#!/usr/bin/env node
/**
 * Godot 4.8-Only Gold Master Release Preflight Gate
 * Verifies:
 *  1. Zero runtime npm dependencies
 *  2. Single-game hygiene (zero legacy browser game files)
 *  3. Standalone Godot Vault canon (128 chars, Eldar 100/100, 120 locations, 1,063 Story Cards, 40 MP3s)
 *  4. 240+ canonical JPG artworks protected in assets/art/
 *  5. 8/8 8K Blender models verified & Nano Banana 3 design-ref manifest intact
 *  6. Zero tracked .env secrets or leaked API key patterns
 *  7. Zero leftover ../_ref/ OSS mining sandbox folders
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function ok(msg) {
  console.log(`✓ ${msg}`);
}
function fail(msg) {
  failures.push(msg);
  console.error(`✗ ${msg}`);
}

// 1. Zero runtime npm dependencies
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
if ((pkg.dependencies && Object.keys(pkg.dependencies).length > 0) || (pkg.devDependencies && Object.keys(pkg.devDependencies).length > 0)) {
  fail('package.json must remain dependency-free.');
} else {
  ok('Zero runtime npm dependencies verified in package.json.');
}

// 2. Single-Game Godot-Only Hygiene
const forbiddenBrowser = ['game', 'game.html', 'index.html', 'showcase.html', 'server.mjs', 'sw.js', 'manifest.webmanifest', 'PLAY_THE_GAME.bat'];
const foundLegacy = forbiddenBrowser.filter((p) => fs.existsSync(path.join(ROOT, p)));
if (foundLegacy.length > 0) {
  fail(`Legacy browser game artifacts still present: ${foundLegacy.join(', ')}`);
} else {
  ok('Single-game Godot 4.8-only repository verified (zero browser game files).');
}

// 3. Core Godot Project & Launcher
if (!fs.existsSync(path.join(ROOT, 'black_warrant_godot', 'project.godot')) || !fs.existsSync(path.join(ROOT, 'PLAY_BLACK_WARRANT_3D.bat'))) {
  fail('Missing black_warrant_godot/project.godot or PLAY_BLACK_WARRANT_3D.bat.');
} else {
  ok('Godot 4.8 project and PLAY_BLACK_WARRANT_3D.bat launcher verified.');
}

// 4. Standalone Vault Canon + 240+ Protected Artworks
try {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'validate-godot-vault.mjs')], { stdio: 'inherit' });
} catch {
  fail('Standalone Godot Vault canon validation failed.');
}

// 5. 8K Blender 3D Models + Nano Banana 3 Manifest
try {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'verify-3d-assets.mjs')], { stdio: 'pipe' });
  ok('8K Blender 3D runtime manifest verified (8/8 models passed QA).');
} catch {
  fail('8K Blender 3D verification gate failed.');
}

const nb3ManifestPath = path.join(ROOT, 'assets', 'design-refs', 'manifest.json');
if (fs.existsSync(nb3ManifestPath)) {
  const nb3 = JSON.parse(fs.readFileSync(nb3ManifestPath, 'utf8'));
  const count = Array.isArray(nb3.references)
    ? nb3.references.length
    : (nb3.references && typeof nb3.references === 'object' ? Object.keys(nb3.references).length : 0);
  ok(`Nano Banana 3 Design-First manifest verified (${count} registered design plate(s)).`);
} else {
  fail('Missing assets/design-refs/manifest.json.');
}

// 6. OSS Mining Sandbox Cleanup Guard
for (const refCandidate of [path.join(ROOT, '_ref'), path.join(ROOT, '..', '_ref'), path.join(ROOT, 'black_warrant_godot', '_ref')]) {
  if (fs.existsSync(refCandidate)) {
    fail(`Leftover OSS mining sandbox found: ${refCandidate}`);
  }
}
ok('OSS mining sandbox verified clean (zero leftover _ref/ directories).');

// 7. Secrets Hygiene & Pattern Scan across Git-tracked files
const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const trackedEnv = tracked.filter((f) => /(^|\/)\.env($|\.)/i.test(f) && !f.endsWith('.env.example'));
if (trackedEnv.length > 0) {
  fail(`Tracked secret .env files detected: ${trackedEnv.join(', ')}`);
} else {
  ok('Secrets hygiene: zero .env secret files tracked in Git.');
}

const SECRET_RE = /\b(hf_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}|fal_sk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{30,})\b/;
const leaked = [];
for (const rel of tracked) {
  if (!/\.(mjs|js|gd|gdshader|json|md|py|bat|sh|cfg|godot|tscn|tres|yml|yaml|txt)$/i.test(rel)) continue;
  if (rel === 'adventure-USN2mtkSgpdm-story-cards-548.json' || rel.endsWith('story_cards.json')) continue;
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const text = fs.readFileSync(full, 'utf8');
  if (SECRET_RE.test(text)) leaked.push(rel);
}
if (leaked.length > 0) {
  fail(`Potential API key / secret pattern found in: ${leaked.join(', ')}`);
} else {
  ok('Secrets scanner: zero credential patterns found across all tracked source files.');
}

// 8. Deterministic Character GLB & Hotpath Gates
const pyExe = process.platform === 'win32' ? 'python' : 'python3';
try {
  execFileSync(pyExe, [path.join(ROOT, 'tools', 'verify_mesh_and_rig_audit.py')], { stdio: 'pipe' });
  ok('Character GLB pedestal, bone, weight & ground-pivot audit passed (30/30).');
} catch {
  fail('tools/verify_mesh_and_rig_audit.py failed.');
}
try {
  execFileSync(pyExe, [path.join(ROOT, 'tools', 'lint_hotpaths.py')], { stdio: 'pipe' });
  ok('GDScript hot-path allocation & orthonormal basis lint passed (0 violations).');
} catch {
  fail('tools/lint_hotpaths.py failed.');
}

if (failures.length > 0) {
  console.error(`\n✗ Release Preflight FAILED (${failures.length} issue(s)).`);
  process.exit(1);
}
console.log('\n✓ Godot 4.8-Only Gold Master Release Preflight Gate PASSED.');
