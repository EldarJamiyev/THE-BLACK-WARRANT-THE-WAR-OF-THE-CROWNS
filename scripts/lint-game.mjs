import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const dirs = ['game', 'scripts', 'tests', path.join('.agents', 'skills')];
const rootScripts = [
  'server.mjs',
  'sw.js',
  'world-map.js',
  'archive-experience.js',
  'chronicle-tools.js',
  'fandom-lore.js',
  'fandom-lore-data.js'
];
const htmlEntryFiles = [
  'index.html',
  'game.html',
  'showcase.html',
  'black_warrant_fandom_ultimate.html'
];

let checked = 0;
let inlineChecked = 0;
let importsChecked = 0;
let failed = 0;

function collectJsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsFiles(full));
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      out.push(full);
    }
  }
  return out;
}

function checkSyntax(filePath, label = filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  checked++;
  if (res.status !== 0) {
    console.error(`SYNTAX ERROR in ${label}:\n${res.stderr || res.stdout}`);
    failed++;
  }
}

const allJsFiles = [];
for (const dir of dirs) {
  for (const full of collectJsFiles(dir)) {
    allJsFiles.push(full);
    checkSyntax(full);
  }
}
for (const rootFile of rootScripts) {
  if (fs.existsSync(rootFile)) {
    allJsFiles.push(rootFile);
    checkSyntax(rootFile);
  }
}

// Check inline <script> blocks inside HTML entry points
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-lint-html-'));
try {
  const scriptTagRe = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const htmlFile of htmlEntryFiles) {
    if (!fs.existsSync(htmlFile)) continue;
    const html = fs.readFileSync(htmlFile, 'utf8');
    let match;
    let idx = 0;
    while ((match = scriptTagRe.exec(html)) !== null) {
      const attrs = match[1] || '';
      const body = match[2] || '';
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (/type\s*=\s*["'](?:application\/(?:ld\+)?json|importmap)["']/i.test(attrs)) continue;
      if (!body.trim()) continue;
      idx++;
      const isModule = /type\s*=\s*["']module["']/i.test(attrs);
      const tmpExt = isModule ? '.mjs' : '.cjs';
      const tmpPath = path.join(tmpDir, `${path.basename(htmlFile, '.html')}-inline-${idx}${tmpExt}`);
      fs.writeFileSync(tmpPath, body, 'utf8');
      const res = spawnSync(process.execPath, ['--check', tmpPath], { encoding: 'utf8' });
      inlineChecked++;
      if (res.status !== 0) {
        console.error(`INLINE SCRIPT SYNTAX ERROR in ${htmlFile} (<script> #${idx}):\n${res.stderr || res.stdout}`);
        failed++;
      }
    }
  }
} finally {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}

// Verify static relative ES module imports resolve to real files
const importRe = /^\s*(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\.\.?\/[^'"]+)['"]/gm;
const moduleScanFiles = [...collectJsFiles('game'), 'server.mjs'].filter(f => fs.existsSync(f));
for (const modFile of moduleScanFiles) {
  const src = fs.readFileSync(modFile, 'utf8');
  const dir = path.dirname(modFile);
  let m;
  while ((m = importRe.exec(src)) !== null) {
    const spec = m[1].split(/[?#]/)[0];
    const resolved = path.resolve(dir, spec);
    importsChecked++;
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      console.error(`BROKEN RELATIVE IMPORT in ${modFile}: "${spec}" -> ${resolved}`);
      failed++;
    }
  }
}

// Guard runtime browser code against unsafe dynamic code execution & HTML injection sinks
const dangerousSinkRe = /\b(?:eval\s*\(|new\s+Function\s*\(|document\.write(?:ln)?\s*\()/;
const unsafeJsProtoRe = /(?:href|src)\s*=\s*['"]\s*javascript:/i;
const runtimeBrowserFiles = [
  ...collectJsFiles('game'),
  ...rootScripts.filter(f => f !== 'server.mjs' && fs.existsSync(f))
];
for (const rf of runtimeBrowserFiles) {
  if (rf.replace(/\\/g, '/').startsWith('game/vendor/')) continue;
  const src = fs.readFileSync(rf, 'utf8');
  if (dangerousSinkRe.test(src)) {
    console.error(`FORBIDDEN DYNAMIC CODE / DOM SINK (eval/new Function/document.write) in ${rf}`);
    failed++;
  }
  if (unsafeJsProtoRe.test(src)) {
    console.error(`FORBIDDEN JAVASCRIPT: PROTOCOL SINK in ${rf}`);
    failed++;
  }
}

if (failed > 0) {
  console.error(`Lint failed with ${failed} error(s) across ${checked} scripts, ${inlineChecked} inline HTML scripts, and ${importsChecked} relative imports.`);
  process.exit(1);
}
console.log(`✓ Lint passed: ${checked} JS/MJS scripts, ${inlineChecked} inline HTML scripts, ${importsChecked} relative imports, 0 unsafe sinks.`);
