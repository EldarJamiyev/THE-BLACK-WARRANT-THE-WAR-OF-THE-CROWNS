#!/usr/bin/env node
/**
 * Godot-Only Repository Script Linter
 * Syntax-checks all Node.js .mjs/.js tooling scripts and verifies relative imports.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['scripts', '.agents/skills'];
const SKIP_DIRS = new Set(['node_modules', '.git', '.godot', 'scratch', '_ref']);

function collectScripts(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) collectScripts(full, out);
    else if (/\.(mjs|js)$/i.test(ent.name)) out.push(full);
  }
  return out;
}

const files = [];
for (const rel of SCAN_DIRS) collectScripts(path.join(ROOT, rel), files);

let checkedImports = 0;
const errors = [];

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${path.relative(ROOT, file)}: ${err.stderr?.toString() || err.message}`);
    continue;
  }
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/(?:import|export)\s+[^'"]*from\s+['"](\.[^'"]+)['"]/g)) {
    checkedImports += 1;
    const target = path.resolve(path.dirname(file), m[1]);
    if (!fs.existsSync(target) && !fs.existsSync(`${target}.mjs`) && !fs.existsSync(`${target}.js`)) {
      errors.push(`Broken relative import in ${path.relative(ROOT, file)} -> ${m[1]}`);
    }
  }
}

if (errors.length > 0) {
  console.error('✗ Lint failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`✓ Lint passed: ${files.length} JS/MJS tooling scripts, ${checkedImports} relative imports, 0 errors.`);
