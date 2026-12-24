#!/usr/bin/env node
/**
 * Headless Godot 4.8 Release Export Helper (Rule #20)
 * Automates Windows release export once Godot 4.8 export templates are installed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJ_DIR = path.join(ROOT, 'black_warrant_godot');
const OUT_DIR = path.join(ROOT, 'build', 'windows');

const GODOT_CANDIDATES = [
  process.env.GODOT_BIN,
  'C:\\Users\\eldar\\Downloads\\Godot_v4.8\\Godot_v4.8-stable_win64_console.exe',
  path.join(process.env.USERPROFILE || '', 'Downloads', 'Godot_v4.8', 'Godot_v4.8-stable_win64_console.exe'),
  'godot',
].filter(Boolean);

function findGodot() {
  for (const bin of GODOT_CANDIDATES) {
    if (bin === 'godot' || fs.existsSync(bin)) return bin;
  }
  throw new Error('Godot 4.8 console executable not found. Set GODOT_BIN.');
}

const godotBin = findGodot();
const presetsPath = path.join(PROJ_DIR, 'export_presets.cfg');
if (!fs.existsSync(presetsPath)) {
  console.log('[Export CI] Running headless --check-only validation (no export_presets.cfg configured yet)...');
  execFileSync(godotBin, ['--headless', '--path', PROJ_DIR, '--quit'], { stdio: 'inherit' });
  console.log('[Export CI] Headless pre-flight passed. Add Windows Desktop export preset in Godot Editor to package .exe.');
  process.exit(0);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const outExe = path.join(OUT_DIR, 'TheBlackWarrant3D.exe');
console.log(`[Export CI] Exporting Windows release to ${outExe}...`);
execFileSync(godotBin, ['--headless', '--path', PROJ_DIR, '--export-release', 'Windows Desktop', outExe], {
  stdio: 'inherit',
});
console.log('[Export CI] Release export succeeded.');
