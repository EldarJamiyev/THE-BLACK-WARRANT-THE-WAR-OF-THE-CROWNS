#!/usr/bin/env node
/** Generate the six local Blender raw meshes. Baking remains a separate sequential command. */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blender = process.env.BLENDER_EXE || 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const generator = path.join(ROOT, 'scripts', 'generate_studio_hero_raws.py');
const result = spawnSync(blender, ['--background', '--python-exit-code', '1', '--python', generator], {
  cwd: ROOT,
  env: { ...process.env, ALLOW_LAN: '0', ALLOW_LOCAL_LLM: '0' },
  stdio: 'inherit',
});
if (result.error) {
  console.error(`Local Blender generation could not start: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
