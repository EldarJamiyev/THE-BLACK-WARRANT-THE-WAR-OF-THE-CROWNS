#!/usr/bin/env node
/**
 * Zero-Dependency Static Web Distribution Packager (Generation II — Phase 6.3)
 *
 * Packages a self-contained static web bundle into `dist/` suitable for
 * GitHub Pages, itch.io, or zero-terminal local static serving—strictly excluding
 * `.env`, secrets, node_modules, scratch files, and server-only keys.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const INCLUDE_FILES = [
  'index.html',
  'game.html',
  'showcase.html',
  'black_warrant_fandom_ultimate.html',
  'manifest.webmanifest',
  'sw.js',
  'archive-experience.js',
  'fandom-lore.css',
  'fandom-lore.js',
  'fandom-lore-data.js',
  'chronicle-tools.js',
  'chronicle-tools.css',
  'world-map.js',
  'world-map.css',
  'adventure-USN2mtkSgpdm-story-cards-548.json',
  'ELDAR_GARAMOV_CANON.md',
  'WORLD_ATLAS_SEVEN_EMPIRES.md',
  'favicon.ico'
];

const INCLUDE_DIRS = [
  'game',
  'assets',
  'public',
  'manuscript',
  'docs'
];

export function extractSwPrecacheUrls(swPath = path.join(ROOT, 'sw.js')) {
  if (!fs.existsSync(swPath)) return [];
  const src = fs.readFileSync(swPath, 'utf8');
  const match = /const\s+PRECACHE_URLS\s*=\s*\[([\s\S]*?)\];/.exec(src);
  if (!match) return [];
  const urls = [];
  const itemRe = /['"]([^'"]+)['"]/g;
  let m;
  while ((m = itemRe.exec(match[1])) !== null) {
    urls.push(m[1]);
  }
  return urls;
}

export function verifyDistPrecacheIntegrity(distDir = DIST, swPath = path.join(ROOT, 'sw.js')) {
  const urls = extractSwPrecacheUrls(swPath);
  const missing = [];
  for (const rawUrl of urls) {
    const cleanRel = rawUrl.replace(/^\.\//, '').split(/[?#]/)[0];
    const targetPath = path.join(distDir, cleanRel);
    if (!fs.existsSync(targetPath)) {
      missing.push(rawUrl);
    }
  }
  return { ok: missing.length === 0, total: urls.length, missing };
}

const EXCLUDED_DIST_PREFIXES = Object.freeze([
  'assets/studio_8k_master',
  'scratch'
]);

const EXCLUDED_DIST_EXT_RE = /\.(?:blend1?|psd|tmp)$/i;

export function isExcludedFromStaticDist(relPosix = '') {
  const norm = String(relPosix || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!norm) return false;
  const base = path.posix.basename(norm);
  if (base.startsWith('.env') || base === '.git' || base === 'node_modules') return true;
  if (EXCLUDED_DIST_EXT_RE.test(base)) return true;
  for (const prefix of EXCLUDED_DIST_PREFIXES) {
    if (norm === prefix || norm.startsWith(`${prefix}/`)) return true;
  }
  return false;
}

function copyRecursive(src, dest, relPosix = '') {
  if (isExcludedFromStaticDist(relPosix)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      const childRel = relPosix ? `${relPosix}/${name}` : name;
      if (isExcludedFromStaticDist(childRel)) continue;
      copyRecursive(path.join(src, name), path.join(dest, name), childRel);
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

export function buildStaticDist() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  let filesCopied = 0;

  for (const rel of INCLUDE_FILES) {
    const src = path.join(ROOT, rel);
    if (fs.existsSync(src)) {
      copyRecursive(src, path.join(DIST, rel), rel);
      filesCopied++;
    }
  }
  for (const rel of INCLUDE_DIRS) {
    const src = path.join(ROOT, rel);
    if (fs.existsSync(src)) {
      copyRecursive(src, path.join(DIST, rel), rel);
      filesCopied++;
    }
  }
  const integrity = verifyDistPrecacheIntegrity(DIST, path.join(ROOT, 'sw.js'));
  if (!integrity.ok) {
    throw new Error(`Static dist precache integrity failed (${integrity.missing.length} missing): ${integrity.missing.slice(0, 5).join(', ')}`);
  }
  return { distDir: DIST, topEntriesCopied: filesCopied, precacheVerified: integrity.total };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = buildStaticDist();
  console.log(`Static web distribution bundle built at ${res.distDir} (${res.topEntriesCopied} root entries, ${res.precacheVerified}/${res.precacheVerified} sw.js precache assets verified).`);
}
