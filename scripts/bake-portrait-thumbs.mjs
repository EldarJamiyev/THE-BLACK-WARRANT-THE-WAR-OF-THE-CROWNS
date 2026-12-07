/**
 * Offline Portrait & Scene WebP Baker (scripts/bake-portrait-thumbs.mjs)
 * Bakes crisp 160x160 top-weighted (50% 18%) WebP thumbnails for all 58 character
 * portraits into assets/art/thumbs/*.webp using headless Chromium Canvas2D,
 * plus compressed WebP variants for all 19 location & faction JPG plates.
 * Cross-platform (Linux & Windows) on Node 20+; preserves all 77 canonical JPG files untouched.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const CHAR_DIR = path.join(ROOT_DIR, 'assets', 'art', 'characters');
const LOC_DIR = path.join(ROOT_DIR, 'assets', 'art', 'locations');
const FAC_DIR = path.join(ROOT_DIR, 'assets', 'art', 'factions');
const THUMBS_DIR = path.join(ROOT_DIR, 'assets', 'art', 'thumbs');
fs.mkdirSync(THUMBS_DIR, { recursive: true });

export function findChromiumBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const playwrightBases = [
    path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'),
    '/ms-playwright',
    path.join(os.homedir(), '.cache', 'ms-playwright')
  ].filter(Boolean);

  for (const base of playwrightBases) {
    if (!fs.existsSync(base)) continue;
    const dirs = fs.readdirSync(base)
      .filter(d => d.startsWith('chromium-') || d.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse();
    for (const d of dirs) {
      const candidates = [
        path.join(base, d, 'chrome-win64', 'chrome.exe'),
        path.join(base, d, 'chrome-linux', 'chrome'),
        path.join(base, d, 'chrome-linux64', 'chrome'),
        path.join(base, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
        path.join(base, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }

  const systemCandidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No headless Chromium binary found across CHROME_PATH, ms-playwright, or standard system paths.');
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

function bakeSceneWebpsWithFfmpeg() {
  const r = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (r.status !== 0) return 0;
  let baked = 0;
  for (const dir of [LOC_DIR, FAC_DIR]) {
    for (const file of fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.jpg'))) {
      const src = path.join(dir, file);
      const dst = path.join(dir, file.replace(/\.jpg$/i, '.webp'));
      const res = spawnSync('ffmpeg', [
        '-y', '-v', 'error', '-i', src,
        '-vf', "scale='min(1280,iw)':-2",
        '-c:v', 'libwebp', '-q:v', '82', dst
      ], { stdio: 'ignore' });
      if (res.status === 0 && fs.existsSync(dst)) baked++;
    }
  }
  return baked;
}

async function main() {
  const charFiles = fs.readdirSync(CHAR_DIR).filter(f => f.toLowerCase().endsWith('.jpg'));
  if (!charFiles.length) throw new Error(`No character JPGs found in ${CHAR_DIR}`);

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
      '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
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
    for (const file of charFiles) {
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
    const sceneBaked = bakeSceneWebpsWithFfmpeg();
    console.log(`✓ Baked ${baked} crisp 160x160 portrait WebP thumbnails -> assets/art/thumbs/`);
    if (sceneBaked > 0) {
      console.log(`✓ Baked ${sceneBaked} scene WebP plates -> assets/art/{locations,factions}/`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chromeProc?.kill(); } catch {}
    try { serverProc?.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('bake-portrait-thumbs.mjs')) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
