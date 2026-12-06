/**
 * Offline Portrait Thumbnail Baker (scripts/bake-portrait-thumbs.mjs)
 * Bakes crisp 160x160 top-weighted (50% 18%) WebP thumbnails for all canonical character
 * portraits into assets/art/thumbs/*.webp using headless Chromium Canvas2D (zero dependencies).
 * Preserves all 52 canonical JPG files untouched.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC_DIR = path.join(ROOT_DIR, 'assets', 'art', 'characters');
const THUMBS_DIR = path.join(ROOT_DIR, 'assets', 'art', 'thumbs');
fs.mkdirSync(THUMBS_DIR, { recursive: true });

function findChromiumBinary() {
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(base)) {
    const dirs = fs.readdirSync(base).filter(d => d.startsWith('chromium-')).sort().reverse();
    for (const d of dirs) {
      const exe = path.join(base, d, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  if (fs.existsSync(edge)) return edge;
  throw new Error('No headless Chromium binary found.');
}

async function waitForHttp(url, timeoutMs = 10000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return r;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CDPSession {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0;
    this.pending = new Map();
  }
  async connect() {
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

async function main() {
  const files = fs.readdirSync(SRC_DIR).filter(f => f.toLowerCase().endsWith('.jpg'));
  if (!files.length) throw new Error(`No character JPGs found in ${SRC_DIR}`);

  const serverProc = spawn('node', ['server.mjs'], {
    env: { ...process.env, PORT: '3198', HOST: '127.0.0.1' },
    stdio: 'ignore'
  });
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-thumbs-'));
  let chromeProc = null;
  let cdp = null;

  try {
    await waitForHttp('http://127.0.0.1:3198/game.html', 8000);
    chromeProc = spawn(findChromiumBinary(), [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--remote-debugging-port=9236', `--user-data-dir=${userDataDir}`, 'about:blank'
    ], { stdio: 'ignore' });

    const listResp = await waitForHttp('http://127.0.0.1:9236/json/list', 8000);
    const pages = await listResp.json();
    const target = pages.find(p => p.type === 'page') || pages[0];
    cdp = new CDPSession(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:3198/game.html' });
    await new Promise(r => setTimeout(r, 700));

    let baked = 0;
    for (const file of files) {
      const slug = file.replace(/\.jpg$/i, '');
      const dataUrl = await cdp.eval(`(async () => {
        const img = new Image();
        img.src = './assets/art/characters/${file}';
        await img.decode();
        const size = 160;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const crop = Math.min(iw, ih);
        const sx = Math.max(0, (iw - crop) * 0.5);
        const sy = Math.max(0, (ih - crop) * 0.18);
        ctx.drawImage(img, sx, sy, crop, crop, 0, 0, size, size);
        return c.toDataURL('image/webp', 0.88);
      })()`);
      const base64 = dataUrl.split(',')[1];
      fs.writeFileSync(path.join(THUMBS_DIR, `${slug}.webp`), Buffer.from(base64, 'base64'));
      baked++;
    }
    console.log(`✓ Baked ${baked} crisp 160x160 portrait WebP thumbnails -> assets/art/thumbs/`);
  } finally {
    if (cdp) cdp.close();
    try { chromeProc?.kill(); } catch {}
    try { serverProc?.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
