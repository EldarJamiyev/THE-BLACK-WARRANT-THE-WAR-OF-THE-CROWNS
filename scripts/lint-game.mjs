import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const dirs = ['game', 'scripts', 'tests'];
let checked = 0;
let failed = 0;

for (const dir of dirs) {
  if (!fs.existsSync(dir)) continue;
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.js') && !entry.endsWith('.mjs')) continue;
    const full = path.join(dir, entry);
    const res = spawnSync(process.execPath, ['--check', full], { encoding: 'utf8' });
    checked++;
    if (res.status !== 0) {
      console.error(`SYNTAX ERROR in ${full}:\n${res.stderr || res.stdout}`);
      failed++;
    }
  }
}

const serverCheck = spawnSync(process.execPath, ['--check', 'server.mjs'], { encoding: 'utf8' });
checked++;
if (serverCheck.status !== 0) {
  console.error(`SYNTAX ERROR in server.mjs:\n${serverCheck.stderr || serverCheck.stdout}`);
  failed++;
}

if (failed > 0) {
  console.error(`Lint failed: ${failed} of ${checked} files had syntax errors.`);
  process.exit(1);
}
console.log(`✓ All ${checked} JavaScript/ES6 modules passed strict syntax check.`);
