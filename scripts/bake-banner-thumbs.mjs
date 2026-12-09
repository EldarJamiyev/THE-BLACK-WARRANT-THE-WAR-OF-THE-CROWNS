/**
 * Offline Zero-Dependency Heraldic Banner Derivative Baker (scripts/bake-banner-thumbs.mjs)
 *
 * Reads the canonical 1752x2336 RGBA PNG banners from `public/images/banners/`
 * (without modifying or deleting them) and produces fast browser-ready RGBA WebP
 * derivatives under `assets/banners/`:
 *   - `assets/banners/thumb/<entityId>.webp`   (150x200, ~10 KB each for Map, War-Table, HUD)
 *   - `assets/banners/display/<entityId>.webp` (480x640, ~45 KB each for Hubs, Parley, Chronicle)
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { findChromiumBinary } from './verify-playwright.mjs';
import { ALL_14_HERALDIC_BANNERS } from '../game/heraldry.js';

const ROOT_DIR = process.cwd();
const BANNER_DIR = path.join(ROOT_DIR, 'public', 'images', 'banners');
const OUT_THUMB_DIR = path.join(ROOT_DIR, 'assets', 'banners', 'thumb');
const OUT_DISPLAY_DIR = path.join(ROOT_DIR, 'assets', 'banners', 'display');

fs.mkdirSync(OUT_THUMB_DIR, { recursive: true });
fs.mkdirSync(OUT_DISPLAY_DIR, { recursive: true });

function normalizeName(name) {
  return String(name || '').replace(/[\u2013\u2014]/g, '-').toLowerCase().trim();
}

function resolveDiskFile(filename, diskFiles) {
  if (diskFiles.includes(filename)) return filename;
  const targetNorm = normalizeName(filename);
  return diskFiles.find(f => normalizeName(f) === targetNorm) || null;
}

const diskFiles = fs.existsSync(BANNER_DIR)
  ? fs.readdirSync(BANNER_DIR).filter(f => f.toLowerCase().endsWith('.png'))
  : [];

const jobs = [];
for (const b of ALL_14_HERALDIC_BANNERS) {
  const actualFile = resolveDiskFile(b.filename, diskFiles);
  if (!actualFile) {
    throw new Error(`Missing on-disk banner PNG for ${b.entityId}: ${b.filename}`);
  }
  jobs.push({
    entityId: b.entityId,
    url: `/banners/${encodeURIComponent(actualFile)}`
  });
}

// Temporary local server serving public/images/banners cleanly
const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><canvas id="c"></canvas></body></html>');
    return;
  }
  if (req.url.startsWith('/banners/')) {
    const file = decodeURIComponent(req.url.slice('/banners/'.length));
    const full = path.join(BANNER_DIR, path.basename(file));
    if (fs.existsSync(full)) {
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(full).pipe(res);
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const cdpPort = 9244;
const chromeBin = findChromiumBinary();
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-banner-bake-'));

const chrome = spawn(chromeBin, [
  '--headless=new',
  `--remote-debugging-port=${cdpPort}`,
  `--user-data-dir=${userDataDir}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  `http://127.0.0.1:${port}/`
], { stdio: 'ignore' });

async function getWsTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for headless Chromium CDP');
}

try {
  const wsUrl = await getWsTarget();
  const ws = new globalThis.WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let seq = 0;
  const sendCdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const onMsg = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id === id) {
        ws.removeEventListener('message', onMsg);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await sendCdp('Runtime.enable');

  for (const job of jobs) {
    const expr = `(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(job.url)};
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      const make = (w, h, q) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d', { alpha: true });
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        return c.toDataURL('image/webp', q);
      };
      return {
        thumb: make(150, 200, 0.88),
        display: make(480, 640, 0.90)
      };
    })()`;

    const res = await sendCdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const val = res?.result?.value;
    if (!val?.thumb || !val?.display) {
      throw new Error(`Failed baking banner ${job.entityId}`);
    }
    const writeB64 = (dataUrl, outPath) => {
      const b64 = dataUrl.split(',')[1];
      fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    };
    const tPath = path.join(OUT_THUMB_DIR, `${job.entityId}.webp`);
    const dPath = path.join(OUT_DISPLAY_DIR, `${job.entityId}.webp`);
    writeB64(val.thumb, tPath);
    writeB64(val.display, dPath);
    console.log(`Baked ${job.entityId}: thumb=${(fs.statSync(tPath).size/1024).toFixed(1)}KB, display=${(fs.statSync(dPath).size/1024).toFixed(1)}KB`);
  }

  ws.close();
} finally {
  chrome.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
