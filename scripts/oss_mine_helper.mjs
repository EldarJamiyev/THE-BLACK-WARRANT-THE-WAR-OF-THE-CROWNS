#!/usr/bin/env node
/**
 * Safe Open-Source GitHub & CC0 Asset Miner (oss-github-miner)
 * - Clones ONLY with --depth 1 into ../_ref/<slug> completely OUTSIDE res://
 * - Enforces strict MIT / Apache-2.0 / BSD-2/3 / CC0 / Unlicense gate (HARD ABORT on GPL/LGPL/AGPL)
 * - Extracts minimal files, updates black_warrant_godot/THIRD_PARTY_LICENSES.md & ADDONS.md
 * - Deletes ../_ref/ cleanly on finish (or via --purge)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF_ROOT = path.resolve(ROOT, '..', '_ref');
const GODOT_ROOT = path.join(ROOT, 'black_warrant_godot');
const LICENSES_MD = path.join(GODOT_ROOT, 'THIRD_PARTY_LICENSES.md');
const ADDONS_MD = path.join(GODOT_ROOT, 'ADDONS.md');

const FORBIDDEN_LICENSE_RE = /\b(GNU GENERAL PUBLIC LICENSE|GNU LESSER GENERAL PUBLIC|GNU AFFERO|AGPL|LGPL|GPLv[23]|GPL-[23])\b/i;
const ALLOWED_LICENSE_RE = /\b(MIT License|Permission is hereby granted, free of charge|Apache License|Version 2\.0|BSD [23]-Clause|Redistribution and use in source and binary forms|CC0 1\.0|Creative Commons Zero|Unlicense|public domain)\b/i;

function die(msg) {
  console.error(`✗ [OSS Miner] ${msg}`);
  process.exit(1);
}

function purgeRef() {
  if (fs.existsSync(REF_ROOT)) {
    fs.rmSync(REF_ROOT, { recursive: true, force: true });
    console.log(`✓ [OSS Miner] Purged sandbox ${REF_ROOT}`);
  }
}

function inspectLicense(repoDir) {
  const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING', 'README.md'];
  let combined = '';
  for (const name of candidates) {
    const p = path.join(repoDir, name);
    if (fs.existsSync(p)) {
      combined += '\n' + fs.readFileSync(p, 'utf8').slice(0, 8000);
    }
  }
  if (FORBIDDEN_LICENSE_RE.test(combined)) {
    return { ok: false, reason: 'GPL/LGPL/AGPL license detected — HARD ABORT.' };
  }
  if (!ALLOWED_LICENSE_RE.test(combined)) {
    return { ok: false, reason: 'No recognized MIT/Apache-2.0/BSD/CC0/Unlicense statement found.' };
  }
  if (/CC0|Creative Commons Zero|public domain/i.test(combined)) return { ok: true, license: 'CC0-1.0' };
  if (/Apache License/i.test(combined)) return { ok: true, license: 'Apache-2.0' };
  if (/BSD/i.test(combined)) return { ok: true, license: 'BSD' };
  return { ok: true, license: 'MIT' };
}

function copyDirClean(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === '.git' || ent.name === '.github' || ent.name === 'test' || ent.name === 'demo' || ent.name === 'examples') continue;
    const sp = path.join(src, ent.name);
    const dp = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDirClean(sp, dp);
    else fs.copyFileSync(sp, dp);
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--purge') out.purge = true;
    else if (a.startsWith('--') && i + 1 < argv.length) {
      out[a.slice(2)] = argv[++i];
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.purge) {
  purgeRef();
  process.exit(0);
}

const { url, slug, extract, dest, name, godot4 } = args;
if (!url || !slug || !extract || !dest) {
  die('Usage: node scripts/oss_mine_helper.mjs --url <git_url> --slug <id> --extract <rel_in_repo> --dest <rel_in_project> [--name "Label"] [--godot4 true]');
}

fs.mkdirSync(REF_ROOT, { recursive: true });
const repoDir = path.join(REF_ROOT, slug);
if (fs.existsSync(repoDir)) fs.rmSync(repoDir, { recursive: true, force: true });

console.log(`[OSS Miner] Shallow-cloning ${url} into ${repoDir}...`);
execFileSync('git', ['clone', '--depth', '1', url, repoDir], { stdio: 'inherit' });

const lic = inspectLicense(repoDir);
if (!lic.ok) {
  fs.rmSync(repoDir, { recursive: true, force: true });
  die(`License gate FAILED for ${slug}: ${lic.reason}`);
}
console.log(`✓ [OSS Miner] License verified: ${lic.license}`);

if (godot4 === 'true') {
  const pg = path.join(repoDir, 'project.godot');
  if (fs.existsSync(pg)) {
    const raw = fs.readFileSync(pg, 'utf8');
    if (!/config\/features=PackedStringArray\("4\./.test(raw) && !/config_version=5/.test(raw)) {
      fs.rmSync(repoDir, { recursive: true, force: true });
      die(`Godot 4.x gate FAILED for ${slug}: project.godot is not Godot 4.x.`);
    }
    console.log(`✓ [OSS Miner] Godot 4.x compatibility verified.`);
  }
}

const commitHash = execFileSync('git', ['-C', repoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const srcPath = path.join(repoDir, extract);
if (!fs.existsSync(srcPath)) {
  fs.rmSync(repoDir, { recursive: true, force: true });
  die(`Extract path not found inside repo: ${extract}`);
}

const dstPath = path.resolve(ROOT, dest);
if (fs.statSync(srcPath).isDirectory()) {
  if (fs.existsSync(dstPath)) fs.rmSync(dstPath, { recursive: true, force: true });
  copyDirClean(srcPath, dstPath);
} else {
  fs.mkdirSync(path.dirname(dstPath), { recursive: true });
  fs.copyFileSync(srcPath, dstPath);
}
console.log(`✓ [OSS Miner] Extracted ${extract} -> ${dest}`);

// Append attribution to THIRD_PARTY_LICENSES.md if not already present
const label = name || slug;
const licLine = `- **${label}** (\`${dest}\`, commit \`${commitHash}\`) — **${lic.license}** (${url})`;
if (fs.existsSync(LICENSES_MD)) {
  const cur = fs.readFileSync(LICENSES_MD, 'utf8');
  if (!cur.includes(url)) {
    fs.appendFileSync(LICENSES_MD, `\n${licLine}\n`);
  }
}
if (dest.includes('black_warrant_godot/addons/') && fs.existsSync(ADDONS_MD)) {
  const cur = fs.readFileSync(ADDONS_MD, 'utf8');
  if (!cur.includes(commitHash)) {
    fs.appendFileSync(ADDONS_MD, `\n| ${label} | \`res://${dest.replace(/^black_warrant_godot\//, '')}\` | ${lic.license} | \`${url}\` (\`${commitHash}\`) | Installed |\n`);
  }
}

// Always clean up cloned repo immediately
fs.rmSync(repoDir, { recursive: true, force: true });
if (fs.existsSync(REF_ROOT) && fs.readdirSync(REF_ROOT).length === 0) {
  fs.rmdirSync(REF_ROOT);
}
console.log(`✓ [OSS Miner] Completed ${label} (${lic.license}) and purged sandbox.`);
