#!/usr/bin/env node
/** Launch one Blender 5.3 bake without shell-quoting the Windows executable path. */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blender = process.env.BLENDER_EXE || 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const pipeline = path.join(ROOT, 'scripts', 'universal_8k_pipeline.py');
const args = process.argv.slice(2);
const separator = args[0] === '--' ? args.slice(1) : args;
const result = spawnSync(blender, ['--background', '--python-exit-code', '1', '--python', pipeline, '--', ...separator], {
  cwd: ROOT,
  env: { ...process.env, ALLOW_LAN: '0', ALLOW_LOCAL_LLM: '0' },
  stdio: 'inherit',
});
if (result.error) {
  console.error(`Blender bake could not start: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
