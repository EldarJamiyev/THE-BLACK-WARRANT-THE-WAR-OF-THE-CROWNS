/**
 * Offline CC0 Micro-PBR Texture Baker (scripts/bake-micro-textures.mjs)
 *
 * Synthesizes 7 seamless 512x512 WebP micro-detail overlays (combining real Poly Haven CC0
 * Albedo + Normal directional micro-relief) into `assets/textures/micro/` so Canvas2D zoom
 * tiers L2.5-L4 render razor-sharp stone, cobbles, alpine snow, forest canopy, marsh mud,
 * meadow turf, and steppe sand at 1:1 pixel sharpness (zero blur at 4.5x zoom).
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { findChromiumBinary } from './verify-playwright.mjs';

const SCRATCH_DIR = process.env.BW_SCRATCH_DIR
  || 'C:/Users/eldar/.gemini/antigravity/brain/96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3/scratch';
const CACHE_TEX_DIR = path.join(SCRATCH_DIR, 'pbr-cache', 'textures');
const OUT_DIR = path.join(process.cwd(), 'assets', 'textures', 'micro');
fs.mkdirSync(OUT_DIR, { recursive: true });

const JOBS = [
  { id: 'alpine-rock',     src: 'aerial_rocks_02',   contrast: 1.25, sat: 0.72, normalMix: 0.34, q: 0.86 },
  { id: 'meadow-grass',    src: 'aerial_grass_rock', contrast: 1.15, sat: 0.85, normalMix: 0.24, q: 0.86 },
  { id: 'forest-floor',    src: 'forrest_ground_01', contrast: 1.20, sat: 0.82, normalMix: 0.28, q: 0.86 },
  { id: 'marsh-mud',       src: 'aerial_mud_1',      contrast: 1.18, sat: 0.78, normalMix: 0.26, q: 0.86 },
  { id: 'steppe-sand',     src: 'coast_sand_01',     contrast: 1.15, sat: 0.88, normalMix: 0.26, q: 0.86 },
  { id: 'alpine-snow',     src: 'snow_02',           contrast: 1.12, sat: 0.45, normalMix: 0.30, q: 0.86 },
  { id: 'imperial-cobble', src: 'cobblestone_04',    contrast: 1.28, sat: 0.76, normalMix: 0.40, q: 0.88 }
];

const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body></body></html>');
    return;
  }
  const rel = decodeURIComponent(req.url.replace(/^\/+/, ''));
  const full = path.resolve(CACHE_TEX_DIR, rel);
  if (full.startsWith(path.resolve(CACHE_TEX_DIR)) && fs.existsSync(full)) {
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': ext === '.png' ? 'image/png' : 'image/jpeg' });
    fs.createReadStream(full).pipe(res);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const cdpPort = 9245;
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-micro-bake-'));
const chrome = spawn(findChromiumBinary(), [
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
  const ws = new globalThis.WebSocket(await getWsTarget());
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

  for (const job of JOBS) {
    const diffPath = fs.existsSync(path.join(CACHE_TEX_DIR, job.src, 'diffuse.jpg'))
      ? `${job.src}/diffuse.jpg`
      : `${job.src}/diffuse.png`;
    const normPath = fs.existsSync(path.join(CACHE_TEX_DIR, job.src, 'normal.jpg'))
      ? `${job.src}/normal.jpg`
      : (fs.existsSync(path.join(CACHE_TEX_DIR, job.src, 'normal.png')) ? `${job.src}/normal.png` : '');

    const expr = `(async () => {
      const load = (u) => new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = '/' + u;
      });
      const diff = await load(${JSON.stringify(diffPath)});
      const norm = ${normPath ? `await load(${JSON.stringify(normPath)})` : 'null'};
      const S = 512;
      const c = document.createElement('canvas');
      c.width = S; c.height = S;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(diff, 0, 0, S, S);
      const dData = ctx.getImageData(0, 0, S, S);
      let nData = null;
      if (norm) {
        ctx.drawImage(norm, 0, 0, S, S);
        nData = ctx.getImageData(0, 0, S, S);
      }
      const out = dData.data;
      const nd = nData ? nData.data : null;
      const contrast = ${job.contrast};
      const sat = ${job.sat};
      const nMix = ${job.normalMix};
      // Bake subtle NW (315 deg) relief directly from NormalGL map into seamless micro-texture
      for (let i = 0; i < out.length; i += 4) {
        let r = out[i], g = out[i + 1], b = out[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat;
        if (nd) {
          const nx = (nd[i] / 255) * 2 - 1;
          const ny = (nd[i + 1] / 255) * 2 - 1;
          const nwLight = (-nx * 0.7071 + ny * 0.7071) * nMix;
          const factor = 1 + nwLight;
          r *= factor; g *= factor; b *= factor;
        }
        r = (r - 128) * contrast + 128;
        g = (g - 128) * contrast + 128;
        b = (b - 128) * contrast + 128;
        out[i] = Math.max(0, Math.min(255, r));
        out[i + 1] = Math.max(0, Math.min(255, g));
        out[i + 2] = Math.max(0, Math.min(255, b));
      }
      ctx.putImageData(dData, 0, 0);
      return c.toDataURL('image/webp', ${job.q});
    })()`;

    const res = await sendCdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const dataUrl = res?.result?.value;
    if (!dataUrl) throw new Error(`Failed baking micro texture ${job.id}`);
    const outPath = path.join(OUT_DIR, `${job.id}.webp`);
    fs.writeFileSync(outPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log(`Baked micro-texture ${job.id}.webp (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
  }
  ws.close();
} finally {
  chrome.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
