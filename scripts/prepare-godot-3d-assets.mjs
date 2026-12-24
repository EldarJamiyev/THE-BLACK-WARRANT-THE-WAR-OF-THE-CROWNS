#!/usr/bin/env node
/**
 * Converts our 8 canonical Draco-compressed 8K Blender GLBs in assets/models_3d/
 * into Godot 4.8-native non-Draco Vulkan GLBs in black_warrant_godot/assets_3d/
 * using strictly ONE sequential Blender 5.3 process.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'assets', 'models_3d');
const DST_DIR = path.join(ROOT, 'black_warrant_godot', 'assets_3d');

const MODELS = [
  'blackthorne-keep',
  'frostgate-redoubt',
  'greybridge-crossing',
  'widows-notch',
  'black-pine',
  'basalt-pillar',
  'frontier-cairn',
  'watch-brazier-heather',
];

const BLENDER_CANDIDATES = [
  process.env.BLENDER_BIN,
  'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.3\\blender.exe',
  'blender',
].filter(Boolean);

function findBlender() {
  for (const bin of BLENDER_CANDIDATES) {
    if (bin === 'blender') return bin;
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('Blender 5.3 not found. Set BLENDER_BIN or install Blender 5.3.');
}

fs.mkdirSync(DST_DIR, { recursive: true });
const pending = MODELS.filter((id) => {
  const src = path.join(SRC_DIR, `${id}.glb`);
  const dst = path.join(DST_DIR, `${id}.glb`);
  return fs.existsSync(src) && !fs.existsSync(dst);
});

if (pending.length === 0) {
  console.log('[Godot 3D Assets] All 8 Vulkan-native GLBs are already ready.');
  process.exit(0);
}

const blenderBin = findBlender();
const pyExpr = [
  'import bpy, os, sys',
  'argv = sys.argv[sys.argv.index("--") + 1:]',
  'src_dir, dst_dir, ids = argv[0], argv[1], argv[2].split(",")',
  'for mid in ids:',
  '    src = os.path.join(src_dir, mid + ".glb")',
  '    dst = os.path.join(dst_dir, mid + ".glb")',
  '    bpy.ops.wm.read_factory_settings(use_empty=True)',
  '    bpy.ops.import_scene.gltf(filepath=src)',
  '    bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_draco_mesh_compression_enable=False)',
  '    print("[Godot 3D Assets] Exported:", mid)',
].join('\n');

console.log(`[Godot 3D Assets] Converting ${pending.length} GLB(s) sequentially via Blender...`);
execFileSync(blenderBin, ['--background', '--python-expr', pyExpr, '--', SRC_DIR, DST_DIR, pending.join(',')], {
  stdio: 'inherit',
});
console.log('[Godot 3D Assets] Complete.');
