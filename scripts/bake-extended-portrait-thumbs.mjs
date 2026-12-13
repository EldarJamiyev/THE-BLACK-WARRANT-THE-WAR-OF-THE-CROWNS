/**
 * Phase 4.5 Node.js wrapper for scripts/blender-bake-portrait-thumbs.py
 * Runs headless Blender 5.3 to ensure 106/106 canonical character portraits have derived 160x160 WebP thumbs.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BLENDER_CANDIDATES = [
  process.env.BLENDER_BIN,
  'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe',
  'blender'
].filter(Boolean);

const blenderBin = BLENDER_CANDIDATES.find(p => p === 'blender' || fs.existsSync(p)) || 'blender';
const scriptPath = path.resolve('scripts/blender-bake-portrait-thumbs.py');

execFileSync(blenderBin, ['--background', '--python', scriptPath], { stdio: 'inherit' });
