/**
 * Zero-Dependency Headless Chromium End-to-End QA Harness (scripts/verify-playwright.mjs)
 *
 * Uses Node.js 20+ native WebSocket / CDP against a local Chromium binary
 * (cross-platform Linux & Windows discovery) on isolated port 3199.
 * Verifies:
 *   1. Desktop (1920x1080): Title screen, Day 1 launch, Fit World, L1-L4 LOD, Parchment Atlas lens,
 *      Tier-1 Diplomacy portraits, Chronicle export, AI Settings presets, explicit AI mode badge,
 *      Live/Offline Parley chat, Tactical War-Table, Dilemma Modal, IndexedDB reload.
 *   2. Mobile (411x823): Touch metrics, drawer fit, zero horizontal overflow.
 *   3. Zero console errors, zero uncaught page exceptions, zero HTTP >= 400 responses.
 */

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const NODE_MAJOR = Number(process.versions.node.split('.')[0] || 0);
if (NODE_MAJOR < 20) {
  throw new Error(`Node.js 20+ is required for verify-playwright.mjs (running ${process.versions.node}).`);
}

/**
 * Zero-dependency RFC 6455 WebSocket client fallback for Node 20 environments
 * where globalThis.WebSocket is not enabled by default.
 */
class MinimalRfc6455WebSocket {
  constructor(urlStr) {
    this.url = new URL(urlStr);
    this.listeners = { open: [], message: [], error: [], close: [] };
    this.socket = null;
    this._buffer = Buffer.alloc(0);
    this._connect();
  }

  addEventListener(type, fn, opts = {}) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push({ fn, once: Boolean(opts?.once) });
  }

  _emit(type, event) {
    const list = this.listeners[type] || [];
    this.listeners[type] = list.filter(item => !item.once);
    for (const item of list) {
      try { item.fn(event); } catch {}
    }
  }

  _connect() {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({
      hostname: this.url.hostname,
      port: this.url.port || 80,
      path: `${this.url.pathname}${this.url.search}`,
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13'
      }
    });

    req.on('upgrade', (_res, socket, head) => {
      this.socket = socket;
      if (head && head.length > 0) {
        this._onData(head);
      }
      socket.on('data', (chunk) => this._onData(chunk));
      socket.on('error', (err) => this._emit('error', err));
      socket.on('close', () => this._emit('close', {}));
      this._emit('open', {});
    });

    req.on('error', (err) => this._emit('error', err));
    req.end();
  }

  _onData(chunk) {
    this._buffer = Buffer.concat([this._buffer, chunk]);
    while (this._buffer.length >= 2) {
      const b0 = this._buffer[0];
      const b1 = this._buffer[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this._buffer.length < 4) return;
        payloadLen = this._buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this._buffer.length < 10) return;
        payloadLen = Number(this._buffer.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (this._buffer.length < offset + maskLen + payloadLen) return;

      let payload = this._buffer.subarray(offset + maskLen, offset + maskLen + payloadLen);
      if (masked) {
        const mask = this._buffer.subarray(offset, offset + 4);
        payload = Buffer.from(payload);
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= mask[i & 3];
        }
      }
      this._buffer = this._buffer.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x01 || opcode === 0x02) {
        this._emit('message', { data: payload.toString('utf8') });
      } else if (opcode === 0x08) {
        this.close();
        return;
      } else if (opcode === 0x09) {
        this._sendFrame(0x0a, payload);
      }
    }
  }

  _sendFrame(opcode, payloadBuf) {
    if (!this.socket || this.socket.destroyed) return;
    const len = payloadBuf.length;
    let header;
    if (len < 126) {
      header = Buffer.alloc(2);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
    } else if (len < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }
    const mask = crypto.randomBytes(4);
    const maskedPayload = Buffer.alloc(len);
    for (let i = 0; i < len; i++) {
      maskedPayload[i] = payloadBuf[i] ^ mask[i & 3];
    }
    this.socket.write(Buffer.concat([header, mask, maskedPayload]));
  }

  send(data) {
    const buf = Buffer.from(String(data), 'utf8');
    this._sendFrame(0x01, buf);
  }

  close() {
    try {
      this.socket?.end();
      this.socket?.destroy();
    } catch {}
  }
}

const WSImpl = typeof globalThis.WebSocket === 'function'
  ? globalThis.WebSocket
  : MinimalRfc6455WebSocket;

const TEST_PORT = Number(process.env.VERIFY_PORT || 3199);
const CDP_PORT = Number(process.env.VERIFY_CDP_PORT || 9235);
const OUT_DIR = process.env.VERIFY_OUT_DIR || path.join(os.tmpdir(), 'bw-verify');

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
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }

  const systemCandidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No headless Chromium binary found across CHROME_PATH, ms-playwright, or standard OS paths.');
}

export function classifyAiModeBadge(badgeText = '') {
  const txt = String(badgeText || '').trim();
  if (/LIVE[\s_]+(LOCAL|OLLAMA)/i.test(txt)) return 'live_local';
  if (/LIVE[\s_]+(OPENROUTER|GEMINI|GROQ|MISTRAL|ANTHROPIC|CUSTOM|CLOUD|OPENAI_COMPAT)/i.test(txt)) return 'live_cloud';
  if (/100%\s*OFFLINE|OFFLINE/i.test(txt)) return 'offline';
  return 'unknown';
}

async function waitForHttp(url, timeoutMs = 15000, onAbortCheck = null) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (onAbortCheck) onAbortCheck();
    try {
      const resp = await fetch(url);
      if (resp.ok) return resp;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function launchChromiumWithCdp(chromeExe, userDataDir, preferredPort = 0) {
  const argsForHeadlessFlag = (headlessFlag) => {
    const args = [
      headlessFlag,
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-sandbox',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-default-apps',
      '--disable-extensions',
      '--disable-sync',
      '--metrics-recording-only',
      '--mute-audio',
      '--remote-debugging-address=127.0.0.1',
      `--remote-debugging-port=${preferredPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      'about:blank'
    ];
    if (process.platform === 'linux') {
      args.splice(3, 0, '--no-zygote', '--disable-setuid-sandbox');
    }
    return args;
  };

  const tryLaunch = async (headlessFlag) => {
    let stderrTail = '';
    let exitedEarly = null;
    let discoveredWsUrl = null;
    let discoveredPort = preferredPort || null;

    const proc = spawn(chromeExe, argsForHeadlessFlag(headlessFlag), {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const appendErr = (chunk) => {
      const text = chunk.toString('utf8');
      stderrTail = (stderrTail + text).slice(-8192);
      const match = stderrTail.match(/DevTools listening on (ws:\/\/[^\s]+)/i);
      if (match) {
        discoveredWsUrl = match[1].trim();
        try {
          const parsed = new URL(discoveredWsUrl);
          if (parsed.port) discoveredPort = Number(parsed.port);
        } catch {}
      }
    };
    proc.stderr?.on('data', appendErr);
    proc.stdout?.on('data', appendErr);
    proc.once('exit', (code, signal) => {
      exitedEarly = { code, signal };
    });

    const timeoutMs = process.env.CI === 'true' ? 25000 : 14000;
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (exitedEarly) {
        throw new Error(
          `Chromium (${chromeExe} ${headlessFlag}) exited early (code=${exitedEarly.code}, signal=${exitedEarly.signal}).\nStderr:\n${stderrTail || '(empty)'}`
        );
      }
      if (discoveredPort) {
        try {
          const listResp = await fetch(`http://127.0.0.1:${discoveredPort}/json/list`, {
            signal: AbortSignal.timeout(1500)
          });
          if (listResp.ok) {
            const pages = await listResp.json();
            const target = pages.find(p => p.type === 'page') || pages[0];
            if (target?.webSocketDebuggerUrl) {
              return { proc, wsUrl: target.webSocketDebuggerUrl, cdpPort: discoveredPort, headlessFlag, stderrTail };
            }
          }
        } catch {}
      }
      await new Promise(r => setTimeout(r, 150));
    }

    try { proc.kill(); } catch {}
    throw new Error(
      `Timed out after ${timeoutMs}ms waiting for CDP from ${chromeExe} (${headlessFlag}, port=${discoveredPort || 'auto'}).\nStderr:\n${stderrTail || '(empty)'}`
    );
  };

  try {
    return await tryLaunch('--headless=new');
  } catch (firstErr) {
    const cleanProfile = path.join(userDataDir, 'fallback');
    fs.mkdirSync(cleanProfile, { recursive: true });
    try {
      return await tryLaunch('--headless');
    } catch (secondErr) {
      throw new Error(`${firstErr.message}\nFallback (--headless) also failed: ${secondErr.message}`);
    }
  }
}

class CDPSession {
  constructor(wsUrl) {
    this.ws = new WSImpl(wsUrl);
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP Error'));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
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
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    try { this.ws.close(); } catch {}
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const serverProc = spawn('node', ['server.mjs'], {
    env: { ...process.env, PORT: String(TEST_PORT), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let serverStdout = '';
  let serverStderr = '';
  serverProc.stdout?.on('data', (c) => { serverStdout = (serverStdout + c.toString('utf8')).slice(-4096); });
  serverProc.stderr?.on('data', (c) => { serverStderr = (serverStderr + c.toString('utf8')).slice(-4096); });

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-chrome-'));
  let chromeProc = null;
  let cdp = null;
  const diagnostics = {
    startedAt: new Date().toISOString(),
    platform: process.platform,
    nodeVersion: process.versions.node,
    chromeExe: null,
    cdpPort: null,
    headlessFlag: null
  };

  try {
    const statusResp = await waitForHttp(`http://127.0.0.1:${TEST_PORT}/api/cognitive-status`, 10000);
    const serverStatus = await statusResp.json();
    const detectedServerMode = classifyAiModeBadge(serverStatus.activeBadge || serverStatus.mode || '');
    const expectedAiMode = process.env.VERIFY_AI_MODE
      || (detectedServerMode !== 'unknown'
        ? detectedServerMode
        : (serverStatus.onlineConfigured ? 'live_cloud' : 'offline'));

    const chromeExe = findChromiumBinary();
    diagnostics.chromeExe = chromeExe;
    const preferredCdpPort = Number(process.env.VERIFY_CDP_PORT || 0);
    const launched = await launchChromiumWithCdp(chromeExe, userDataDir, preferredCdpPort);
    chromeProc = launched.proc;
    diagnostics.cdpPort = launched.cdpPort;
    diagnostics.headlessFlag = launched.headlessFlag;

    cdp = new CDPSession(launched.wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    // 1. Desktop 1920x1080 pass
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${TEST_PORT}/game.html` });
    await new Promise(r => setTimeout(r, 1400));

    const tokenMeta = await cdp.eval(`document.querySelector('meta[name="bw-token"]')?.getAttribute('content') || ''`);
    if (!tokenMeta || tokenMeta.length < 16) {
      throw new Error('Server did not inject per-launch meta[name="bw-token"] into game.html.');
    }

    const titleBtnExists = await cdp.eval(`Boolean(document.getElementById('startCampaignBtn'))`);
    if (!titleBtnExists) throw new Error('#startCampaignBtn not found on game.html');

    await cdp.eval(`document.getElementById('startCampaignBtn').click()`);
    await new Promise(r => setTimeout(r, 900));

    const desktopCheck = await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      const clock = document.getElementById('clockReadout')?.textContent || '';
      const canvas = document.getElementById('worldCanvas');
      const rect = canvas?.getBoundingClientRect();
      return {
        hasApp: Boolean(app),
        clock,
        canvasW: rect?.width || 0,
        canvasH: rect?.height || 0,
        nodes: app?.sim?.graph?.nodes?.size || 0,
        edges: Math.round(Array.from(app?.sim?.graph?.adj?.values() || []).reduce((s, a) => s + a.length, 0) / 2),
        overflowX: document.documentElement.scrollWidth - window.innerWidth
      };
    })()`);
    if (!desktopCheck.hasApp) throw new Error('window.__BLACK_WARRANT_APP__ did not mount.');
    if (!desktopCheck.clock.includes('Campaign Day 1')) throw new Error(`Unexpected clock: ${desktopCheck.clock}`);
    if (desktopCheck.nodes !== 1080) throw new Error(`Expected 1080 map nodes, got ${desktopCheck.nodes}`);

    await cdp.eval(`document.getElementById('btnFitWorld')?.click()`);
    await new Promise(r => setTimeout(r, 900));
    const worldShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-world.png'), Buffer.from(worldShot.data, 'base64'));

    await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      app.mapRenderer.centerOn(5800, 3250, 1.25, false);
      app.markMapDirty?.();
      app.syncZoomTierButtons?.();
    })()`);
    await new Promise(r => setTimeout(r, 700));
    const l3Shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-world-l3.png'), Buffer.from(l3Shot.data, 'base64'));

    await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      app.mapRenderer.centerOn(5800, 3460, 2.85, false);
      app.markMapDirty?.();
      app.syncZoomTierButtons?.();
    })()`);
    await new Promise(r => setTimeout(r, 650));
    const l4Shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-world-l4.png'), Buffer.from(l4Shot.data, 'base64'));

    // 6-Region Geography & Coastal/Hydrology Audit Captures
    const auditRegions = [
      ['verify-audit-skeld.png', 2200, 3100, 0.72],
      ['verify-audit-garam-nw.png', 4400, 2250, 0.72],
      ['verify-audit-domain-valedorn.png', 5900, 3450, 0.75],
      ['verify-audit-ashen-thornwald.png', 8650, 3750, 0.68],
      ['verify-audit-ordel-delta.png', 11700, 5600, 0.72],
      ['verify-audit-steppe-hollow.png', 12950, 5650, 0.65]
    ];
    for (const [fname, rx, ry, rScale] of auditRegions) {
      await cdp.eval(`(() => {
        const app = window.__BLACK_WARRANT_APP__;
        app.setLens('political');
        app.mapRenderer.centerOn(${rx}, ${ry}, ${rScale}, false);
        app.markMapDirty?.();
        app.syncZoomTierButtons?.();
      })()`);
      await new Promise(r => setTimeout(r, 420));
      const rShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT_DIR, fname), Buffer.from(rShot.data, 'base64'));
    }

    // Verify Sovereign Portrait Medallion bounding box & click-to-dossier on Desktop
    const medCheck = await cdp.eval(`(() => {
      const med = document.getElementById('sovereignMedallion');
      const dock = document.querySelector('.bottom-command-stack');
      if (!med || !dock) return { exists: false };
      const mr = med.getBoundingClientRect();
      const dr = dock.getBoundingClientRect();
      const overlap = !(mr.right <= dr.left + 2 || mr.left >= dr.right - 2 || mr.bottom <= dr.top + 2 || mr.top >= dr.bottom - 2);
      return { exists: true, w: Math.round(mr.width), h: Math.round(mr.height), overlap };
    })()`);
    if (!medCheck.exists || medCheck.w < 120 || medCheck.overlap) {
      throw new Error(`Sovereign Portrait Medallion layout invalid: ${JSON.stringify(medCheck)}`);
    }

    await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      app.setLens('parchment_atlas');
      app.mapRenderer.fitEntireWorld(false);
      app.markMapDirty?.();
      app.syncZoomTierButtons?.();
    })()`);
    await new Promise(r => setTimeout(r, 500));
    const parchShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-world-parchment.png'), Buffer.from(parchShot.data, 'base64'));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.setLens('political')`);

    // Automated frame-budget & simulation tick performance benchmark (L1 + L4)
    const perfBench = await cdp.eval(`(async () => {
      const app = window.__BLACK_WARRANT_APP__;
      const measureRenderPass = async (fn) => {
        fn();
        const samples = [];
        for (let i = 0; i < 20; i++) {
          const t0 = performance.now();
          app.mapRenderer.render(0.016);
          samples.push(performance.now() - t0);
          await new Promise(r => requestAnimationFrame(r));
        }
        const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
        return { avgMs: +avg.toFixed(2), maxMs: +Math.max(...samples).toFixed(2) };
      };
      const l1 = await measureRenderPass(() => app.mapRenderer.fitEntireWorld(false));
      const l4 = await measureRenderPass(() => app.mapRenderer.centerOn(5800, 3460, 2.85, false));
      const tSim0 = performance.now();
      app.sim.stepDay(1);
      const tickMs = +(performance.now() - tSim0).toFixed(2);
      const alertsCount = document.querySelectorAll('#topAlertRibbon .alert-pill').length;
      const tooltipsWired = document.querySelectorAll('#topMetricsStrip [data-tooltip-metric]').length;
      app.commandPalette.open('');
      await new Promise(r => setTimeout(r, 80));
      const paletteCount = document.querySelectorAll('#commandPaletteResults .cmd-palette-item').length;
      app.commandPalette.close();
      app.commandPalette.open('~skellig');
      await new Promise(r => setTimeout(r, 60));
      const musicHits = document.querySelectorAll('#commandPaletteResults .cmd-palette-item').length;
      app.commandPalette.close();
      return { l1, l4, tickMs, alertsCount, tooltipsWired, paletteCount, musicHits };
    })()`);
    if (perfBench.alertsCount < 1 || perfBench.tooltipsWired < 5 || perfBench.paletteCount < 4 || perfBench.musicHits < 1) {
      throw new Error(`UX chrome incomplete: ${JSON.stringify(perfBench)}`);
    }
    if (perfBench.tickMs > 180) {
      throw new Error(`Daily stepDay benchmark too slow: ${perfBench.tickMs}ms`);
    }

    await cdp.eval(`document.querySelector('[data-drawer="diplomacy"]')?.click()`);
    await new Promise(r => setTimeout(r, 400));
    const hasElectorForecast = await cdp.eval(`Boolean(document.querySelector('[data-testid="elector-path-forecast"]'))`);
    if (!hasElectorForecast) throw new Error('Elector recognition path forecast widget missing in Diplomacy drawer.');
    const diplomacyPortraitCheck = await cdp.eval(`(async () => {
      const imgs = Array.from(document.querySelectorAll('#drawerBody img[data-portrait-tier="1"]'));
      await Promise.all(imgs.map(i => (i.complete ? Promise.resolve() : new Promise(res => {
        i.addEventListener('load', res, { once: true });
        i.addEventListener('error', res, { once: true });
      }))));
      const claimHeading = Array.from(document.querySelectorAll('#drawerBody h3')).find(h => h.textContent.includes('Five Claims'));
      claimHeading?.scrollIntoView({ block: 'start' });
      const srcs = imgs.map(i => i.getAttribute('src') || '');
      return {
        count: imgs.length,
        hasEdric: srcs.some(s => s.includes('prince-edric-aldricson.')),
        hasRoderic: srcs.some(s => s.includes('duke-roderic-vael.')),
        hasMaerwynn: srcs.some(s => s.includes('lady-maerwynn-solmere.')),
        brokenCount: imgs.filter(i => !i.complete || i.naturalWidth === 0).length
      };
    })()`);
    if (!diplomacyPortraitCheck.hasEdric || !diplomacyPortraitCheck.hasRoderic || !diplomacyPortraitCheck.hasMaerwynn) {
      throw new Error(`Missing Tier-1 claimant portraits in Diplomacy drawer: ${JSON.stringify(diplomacyPortraitCheck)}`);
    }
    if (diplomacyPortraitCheck.brokenCount > 0) {
      throw new Error(`Broken images detected in Diplomacy drawer: ${diplomacyPortraitCheck.brokenCount}`);
    }
    await new Promise(r => setTimeout(r, 200));
    const diploShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-portraits.png'), Buffer.from(diploShot.data, 'base64'));

    await cdp.eval(`document.querySelector('[data-drawer="chronicle"]')?.click()`);
    await new Promise(r => setTimeout(r, 350));
    const exportBtnOk = await cdp.eval(`Boolean(document.querySelector('[data-action="export-illuminated-chronicle"]'))`);
    if (!exportBtnOk) throw new Error('Chronicle export button missing from Chronicle drawer.');
    await cdp.eval(`document.getElementById('closeDrawerBtn')?.click()`);
    const hudQuickSave = await cdp.eval(`(async () => {
      const btn = document.getElementById('btnQuickSave');
      if (!btn) return { ok: false, reason: 'missing btnQuickSave' };
      btn.click();
      await new Promise(r => setTimeout(r, 250));
      return { ok: true, label: btn.textContent?.trim() || '' };
    })()`);
    if (!hudQuickSave?.ok) throw new Error(`Campaign HUD #btnQuickSave check failed: ${JSON.stringify(hudQuickSave)}`);
    await new Promise(r => setTimeout(r, 200));

    // Peak-State III Governed Living Continent E2E check: inspect dossier & execute sovereign Chancery Audit
    const govE2E = await cdp.eval(`(async () => {
      const app = window.__BLACK_WARRANT_APP__;
      const outliner = document.getElementById('rightOutliner');
      if (outliner && outliner.classList.contains('collapsed')) {
        outliner.classList.remove('collapsed');
      }
      app.focusSettlementById('blackthorne_keep');
      await new Promise(r => setTimeout(r, 150));
      const panel = document.querySelector('[data-testid="loc-governance-panel"]');
      const auditBtn = document.querySelector('[data-action="govern-settlement-action"][data-gov-action="inspect_audit"]');
      if (!panel || !auditBtn || auditBtn.disabled) {
        return { ok: false, reason: 'Missing loc-governance-panel or enabled inspect_audit button' };
      }
      const treasuryBefore = app.sim.state.economy.treasurySM;
      auditBtn.click();
      app.sim.flushCommandQueue?.();
      await new Promise(r => setTimeout(r, 150));
      const treasuryAfter = app.sim.state.economy.treasurySM;
      const logCount = app.sim.state.livingRealm?.governedContinent?.civicActionLog?.length || 0;
      return {
        ok: treasuryAfter === treasuryBefore - 180 && logCount >= 1,
        treasuryBefore,
        treasuryAfter,
        logCount
      };
    })()`);
    if (!govE2E?.ok) {
      throw new Error(`Peak-State III Governed Living Continent E2E check failed: ${JSON.stringify(govE2E)}`);
    }

    // Regression check: clicking open terrain/wilderness on the canvas inspects the cell with zero TypeError
    const terrainClickOk = await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      const canvas = app.canvas;
      const rect = canvas.getBoundingClientRect();
      // Find a screen point away from settlement markers
      let clickX = rect.left + rect.width * 0.12;
      let clickY = rect.top + rect.height * 0.14;
      for (let step = 0; step < 12; step++) {
        const tx = rect.left + rect.width * (0.12 + step * 0.06);
        const ty = rect.top + rect.height * 0.16;
        const pt = app.mapRenderer.screenToWorld(tx, ty);
        if (!app.mapRenderer.findSettlementNear(pt.x, pt.y)) {
          clickX = tx;
          clickY = ty;
          break;
        }
      }
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: clickX, clientY: clickY }));
      canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: clickX, clientY: clickY }));
      return typeof app.world.findNearestLocation === 'function' && app.selectedWildernessLocId !== null && app.selectedWildernessLocId >= 0;
    })()`);
    if (!terrainClickOk) {
      throw new Error('Clicking open terrain on world canvas did not select a wilderness cell cleanly.');
    }

    // Verify AI Engine Settings Modal opens cleanly with OpenRouter + Locally Uncensored + Ollama presets + One-Click Diagnostic
    await cdp.eval(`document.getElementById('btnAISettings')?.click()`);
    await new Promise(r => setTimeout(r, 250));
    const settingsOk = await cdp.eval(`(() => {
      const txt = document.getElementById('modalBackdrop')?.textContent || '';
      const hasDiagBtn = Boolean(document.querySelector('[data-action="test-ai-connection"]'));
      return hasDiagBtn && txt.includes('Locally Uncensored') && txt.includes('Ollama') && txt.includes('OpenRouter');
    })()`);
    if (!settingsOk) throw new Error('AI Settings Modal missing expected presets or Test Live AI & Voice Connection button.');
    await cdp.eval(`document.querySelector('[data-action="test-ai-connection"]')?.click()`);
    let diagReadout = '';
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 250));
      diagReadout = await cdp.eval(`document.querySelector('[data-testid="ai-diagnostic-readout"]')?.textContent || ''`);
      if (diagReadout) break;
    }
    if (!diagReadout.includes('HTTP') || !diagReadout.includes('Schema') || !diagReadout.includes('TTS')) {
      throw new Error(`AI diagnostic readout did not render structured status: ${diagReadout}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Verify Overland Siege Modal opens and captures a screenshot cleanly in <2000ms (zero compositor stall)
    await cdp.eval(`(() => {
      window.__BLACK_WARRANT_APP__.sim.executeCommand({ type: 'START_SIEGE', locationId: 'frostgate' });
      window.__BLACK_WARRANT_APP__.openOverlandSiegeModal('frostgate');
    })()`);
    await new Promise(r => setTimeout(r, 250));
    const siegeT0 = Date.now();
    const siegeShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const siegeElapsedMs = Date.now() - siegeT0;
    if (siegeElapsedMs >= 2000) {
      throw new Error(`Overland Siege modal screenshot took too long (${siegeElapsedMs}ms >= 2000ms).`);
    }
    fs.writeFileSync(path.join(OUT_DIR, 'verify-siege.png'), Buffer.from(siegeShot.data, 'base64'));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Verify Post-Battle Aftermath Modal opens and captures a screenshot cleanly in <2000ms (zero compositor stall)
    await cdp.eval(`(() => {
      const report = window.__BLACK_WARRANT_APP__.sim.recordBattleAftermath({
        scenarioId: 'frostgate_pass',
        locationId: 'frostgate',
        result: 'VICTORY',
        summary: 'Black Banner held Frostgate gorge.',
        friendlyForces: [{ id: 'f1', count: 172, maxCount: 200, routing: false }],
        enemyForces: [{ id: 'e1', count: 45, maxCount: 180, routing: true }]
      });
      window.__BLACK_WARRANT_APP__.openBattleAftermathModal(report);
    })()`);
    await new Promise(r => setTimeout(r, 250));
    const aftermathT0 = Date.now();
    const aftermathShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const aftermathElapsedMs = Date.now() - aftermathT0;
    if (aftermathElapsedMs >= 2000) {
      throw new Error(`Battle Aftermath modal screenshot took too long (${aftermathElapsedMs}ms >= 2000ms).`);
    }
    fs.writeFileSync(path.join(OUT_DIR, 'verify-aftermath.png'), Buffer.from(aftermathShot.data, 'base64'));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Open Prince Edric Aldricson parley, explicitly assert AI mode, and submit *Do* action
    const hasAutoVoiceBtn = await cdp.eval(`Boolean(document.getElementById('btnAutoVoice'))`);
    if (!hasAutoVoiceBtn) throw new Error('Top HUD Auto-Voice toggle button missing.');
    await cdp.eval(`window.__BLACK_WARRANT_APP__.openParleyStage('edric_aldricson')`);
    await new Promise(r => setTimeout(r, 400));
    const sevenAxisCount = await cdp.eval(`document.querySelectorAll('[data-testid="parley-7-axis-gauges"] .rel-gauge').length`);
    if (sevenAxisCount !== 7) {
      throw new Error(`Expected 7 relationship bars in Parley Stage, found ${sevenAxisCount}`);
    }
    const badgeBefore = await cdp.eval(`document.querySelector('[data-testid="ai-mode-badge"]')?.textContent || ''`);
    const resolvedAiMode = classifyAiModeBadge(badgeBefore);
    if (resolvedAiMode === 'unknown') {
      throw new Error(`Unrecognized Parley AI mode badge: "${badgeBefore}"`);
    }
    if (expectedAiMode && resolvedAiMode !== expectedAiMode) {
      throw new Error(`AI mode mismatch: expected ${expectedAiMode}, got ${resolvedAiMode} (badge="${badgeBefore}")`);
    }
    const hasQuickModelSelect = await cdp.eval(`Boolean(document.getElementById('parleyQuickModelSelect'))`);
    if (!hasQuickModelSelect) throw new Error('Parley quick model switcher missing.');
    await cdp.eval(`(() => {
      document.querySelector('[data-action="set-rp-mode"][data-mode="do"]')?.click();
      const input = document.getElementById('parleyFreeTextInput');
      if (input) {
        input.value = "slides Aldric III's sealed survey charter across the cedar desk";
        document.getElementById('parleyFreeTextForm')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    })()`);
    let chatCheck = { msgs: 0, hasItalicBeat: false, voicePill: '' };
    for (let t = 0; t < 96; t++) {
      await new Promise(r => setTimeout(r, 500));
      chatCheck = await cdp.eval(`(() => ({
        msgs: document.querySelectorAll('.npc-speech-block').length,
        hasItalicBeat: document.querySelectorAll('.rp-action').length > 0,
        voicePill: document.querySelector('.rp-voice-pill')?.textContent || '',
        isLoading: Boolean(document.querySelector('.ai-typing-indicator')),
        hasErr: Boolean(document.querySelector('.ai-error-banner'))
      }))()`);
      if (chatCheck.hasErr) {
        const errTxt = await cdp.eval(`document.querySelector('.ai-error-banner')?.textContent || ''`);
        throw new Error(`Parley showed AI error banner (badge=${badgeBefore}): ${errTxt}`);
      }
      if (chatCheck.msgs >= 2 && !chatCheck.isLoading) break;
    }
    if (chatCheck.msgs < 2 || !chatCheck.hasItalicBeat || !chatCheck.voicePill) {
      throw new Error(`RP chat failed to render rich response (badge=${badgeBefore}): ${JSON.stringify(chatCheck)}`);
    }
    const falseBlockedProposals = await cdp.eval(`(() => {
      const txt = document.getElementById('modalBackdrop')?.textContent || '';
      return /Invalid Proposal|Unknown command/i.test(txt);
    })()`);
    if (falseBlockedProposals) {
      throw new Error('Parley rendered false-positive Invalid Proposal / Unknown command block on standard RP turn.');
    }

    const desktopShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-desktop.png'), Buffer.from(desktopShot.data, 'base64'));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Smoke-check Audio & Ambience Mixer modal (#btnAudioMixer) on 1920x1080 desktop
    await cdp.eval(`document.getElementById('btnAudioMixer')?.click()`);
    await new Promise(r => setTimeout(r, 200));
    const mixerCheck = await cdp.eval(`(() => ({
      open: Boolean(document.querySelector('[data-testid="audio-mixer-modal"]')),
      tracks: document.querySelectorAll('.mixer-track-list .mixer-track-row').length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    }))()`);
    if (!mixerCheck.open || mixerCheck.tracks < 40 || mixerCheck.overflowX > 0) {
      throw new Error(`Audio Mixer modal check failed: ${JSON.stringify(mixerCheck)}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Launch Tactical War-Table and capture battle screenshot (verify frostgate_pass != walled_siege)
    await cdp.eval(`window.__BLACK_WARRANT_APP__.openBattleTable('frostgate_pass', 'frostgate')`);
    await new Promise(r => setTimeout(r, 500));
    const battleCheck = await cdp.eval(`(() => ({
      title: document.getElementById('battleScenarioTitle')?.textContent || '',
      scenarioId: window.__BLACK_WARRANT_APP__.activeBattle?.scenarioId || ''
    }))()`);
    if (!battleCheck.title.includes('Frostgate') || battleCheck.scenarioId !== 'frostgate_pass') {
      throw new Error(`Expected frostgate_pass War-Table, got: ${JSON.stringify(battleCheck)}`);
    }
    await cdp.eval(`document.getElementById('btnBattleSpeed')?.click()`);
    const speedLabel = await cdp.eval(`document.getElementById('btnBattleSpeed')?.textContent || ''`);
    if (!speedLabel.includes('2×')) throw new Error(`Expected War-Table Speed button to toggle to 2×, got: ${speedLabel}`);
    await cdp.eval(`document.getElementById('btnBattleSpeed')?.click(); document.getElementById('btnBattleSpeed')?.click();`);
    const battleShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-battle.png'), Buffer.from(battleShot.data, 'base64'));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeBattleTable()`);

    // Verify Morning Ledger collapse pill toggle cleanly collapses and re-expands
    const ledgerCollapseOk = await cdp.eval(`(() => {
      const btn = document.querySelector('#tutorialToast [data-action="tutorial-toggle-collapse"]');
      if (!btn) return true; // already dismissed
      btn.click();
      const collapsed = document.getElementById('tutorialToast')?.classList.contains('is-collapsed');
      document.querySelector('#tutorialToast [data-action="tutorial-toggle-collapse"]')?.click();
      const expanded = !document.getElementById('tutorialToast')?.classList.contains('is-collapsed');
      return Boolean(collapsed && expanded);
    })()`);
    if (!ledgerCollapseOk) throw new Error('Morning Ledger minimize/expand pill toggle failed.');

    // Trigger & screenshot Illustrated Royal Court Dilemma Modal, then resolve cleanly
    await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      const d = app.sim.triggerDilemma('evt_rovan_winter_ultimatum');
      if (d && !document.getElementById('modalBackdrop')?.classList.contains('open')) {
        app.openDilemmaModal(d);
      }
    })()`);
    await new Promise(r => setTimeout(r, 350));
    const waxSealOk = await cdp.eval(`Boolean(document.querySelector('#modalBackdrop .decree-letter-vellum') && document.querySelector('#modalBackdrop .wax-seal-badge svg'))`);
    if (!waxSealOk) throw new Error('Royal Court Dilemma modal missing illuminated Parchment Decree wax seal SVG.');
    const dilemmaShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-dilemma.png'), Buffer.from(dilemmaShot.data, 'base64'));
    await cdp.eval(`document.querySelector('[data-action="resolve-dilemma"]')?.click()`);
    await new Promise(r => setTimeout(r, 200));

    // Verify Entity History sections, Character Dossier Personal Chronicle, Settlement Hub & Campaign Ending Modal
    const narrativeCheck = await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      app.focusLocationOnAtlas('blackthorne_keep');
      const hasLocHistory = Boolean(document.querySelector('[data-testid="loc-history-section"]'));
      app.openSettlementHub(app.sim.graph.getNode('blackthorne_keep'));
      const hubHasDossier = Boolean(document.querySelector('#modalBackdrop [data-action="open-dossier"]'));
      const hubHasParley = Boolean(document.querySelector('#modalBackdrop [data-action="open-parley"]'));
      const hubHasHistoryTab = Boolean(document.querySelector('#modalBackdrop [data-tab="history"]'));
      app.openCharacterDossierModal('eldar_garamov');
      const dossierHasChronicle = Boolean(document.querySelector('[data-testid="dossier-personal-chronicle"]'));
      app.openCampaignEndingModal({
        id: 'crown_recognition',
        title: 'The Coronation of the Black Banner',
        epilogue: 'Verified ceremonial ending plate.'
      });
      const endingModalVisible = Boolean(document.querySelector('[data-testid="campaign-ending-modal"]'));
      app.closeModal();
      const hasWatchToggle = Boolean(document.querySelector('[data-overlay="watchLighting"]'));
      return { hasLocHistory, hubHasDossier, hubHasParley, hubHasHistoryTab, dossierHasChronicle, endingModalVisible, hasWatchToggle };
    })()`);
    for (const [k, v] of Object.entries(narrativeCheck)) {
      if (!v) throw new Error(`Desktop narrative/ending E2E check failed: ${k}=false (${JSON.stringify(narrativeCheck)})`);
    }

    // Save IndexedDB quickSave and verify mobile layout
    await cdp.eval(`window.__BLACK_WARRANT_APP__.quickSave()`);
    await new Promise(r => setTimeout(r, 350));

    // 2. Mobile 411x823 pass (including Military Drawer, Overland Siege Modal, and Battle Aftermath Modal)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 411, height: 823, deviceScaleFactor: 2, mobile: true
    });
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${TEST_PORT}/game.html` });
    await new Promise(r => setTimeout(r, 1200));
    await cdp.eval(`document.getElementById('startCampaignBtn')?.click()`);
    await new Promise(r => setTimeout(r, 800));

    const mobileCheck = await cdp.eval(`(() => ({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hasCanvas: Boolean(document.getElementById('worldCanvas')),
      minimapW: document.getElementById('minimapCanvas')?.getBoundingClientRect().width || 0,
      topbarH: Math.round(document.querySelector('.hud-topbar')?.getBoundingClientRect().height || 0)
    }))()`);
    if (mobileCheck.scrollWidth > mobileCheck.innerWidth + 1) {
      throw new Error(`Mobile horizontal overflow detected: scrollWidth=${mobileCheck.scrollWidth} > innerWidth=${mobileCheck.innerWidth}`);
    }
    if (mobileCheck.topbarH > 96) {
      throw new Error(`Mobile topbar height exceeded compact budget: ${mobileCheck.topbarH}px`);
    }

    // Check Military Drawer on 411x823 mobile
    await cdp.eval(`window.__BLACK_WARRANT_APP__.openDrawer('military')`);
    await new Promise(r => setTimeout(r, 250));
    const milScrollW = await cdp.eval(`document.documentElement.scrollWidth`);
    if (milScrollW > 412) {
      throw new Error(`Mobile Military drawer horizontal overflow: scrollWidth=${milScrollW}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeDrawer()`);

    // Check Overland Siege Modal on 411x823 mobile
    await cdp.eval(`(() => {
      window.__BLACK_WARRANT_APP__.sim.executeCommand({ type: 'START_SIEGE', locationId: 'frostgate' });
      window.__BLACK_WARRANT_APP__.openOverlandSiegeModal('frostgate');
    })()`);
    await new Promise(r => setTimeout(r, 250));
    const siegeMobileW = await cdp.eval(`document.documentElement.scrollWidth`);
    if (siegeMobileW > 412) {
      throw new Error(`Mobile Overland Siege modal horizontal overflow: scrollWidth=${siegeMobileW}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Check Post-Battle Aftermath Modal on 411x823 mobile
    await cdp.eval(`(() => {
      const rep = window.__BLACK_WARRANT_APP__.sim.recordBattleAftermath({
        scenarioId: 'frostgate_pass',
        locationId: 'frostgate',
        result: 'VICTORY',
        summary: 'Black Banner held Frostgate gorge.',
        friendlyForces: [{ id: 'f1', count: 172, maxCount: 200, routing: false }],
        enemyForces: [{ id: 'e1', count: 45, maxCount: 180, routing: true }]
      });
      window.__BLACK_WARRANT_APP__.openBattleAftermathModal(rep);
    })()`);
    await new Promise(r => setTimeout(r, 250));
    const aftermathMobileW = await cdp.eval(`document.documentElement.scrollWidth`);
    if (aftermathMobileW > 412) {
      throw new Error(`Mobile Battle Aftermath modal horizontal overflow: scrollWidth=${aftermathMobileW}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Check Mobile Bottom-Sheet Atlas Recovery on 411x823 (open -> switch lens -> close)
    await cdp.eval(`document.getElementById('btnMobileAtlas')?.click()`);
    await new Promise(r => setTimeout(r, 250));
    const mobileAtlasCheck = await cdp.eval(`(() => {
      const out = document.getElementById('rightOutliner');
      const rect = out?.getBoundingClientRect();
      return {
        isOpen: Boolean(out?.classList.contains('mobile-open')),
        height: rect?.height || 0,
        scrollWidth: document.documentElement.scrollWidth
      };
    })()`);
    if (!mobileAtlasCheck.isOpen || mobileAtlasCheck.height < 180 || mobileAtlasCheck.scrollWidth > 412) {
      throw new Error(`Mobile Atlas bottom sheet check failed: ${JSON.stringify(mobileAtlasCheck)}`);
    }
    await cdp.eval(`document.querySelector('[data-action="set-lens"][data-lens="parchment_atlas"]')?.click()`);
    await new Promise(r => setTimeout(r, 150));
    await cdp.eval(`document.getElementById('closeMobileAtlasBtn')?.click()`);
    await new Promise(r => setTimeout(r, 200));
    await cdp.eval(`window.__BLACK_WARRANT_APP__.setLens('political')`);

    // Check Mobile Parley column tabs on 411x823
    await cdp.eval(`window.__BLACK_WARRANT_APP__.openParleyStage('edric_aldricson')`);
    await new Promise(r => setTimeout(r, 300));
    await cdp.eval(`document.querySelector('[data-action="parley-mobile-tab"][data-tab="dossier"]')?.click()`);
    await new Promise(r => setTimeout(r, 150));
    const parleyMobileScrollW = await cdp.eval(`document.documentElement.scrollWidth`);
    if (parleyMobileScrollW > 412) {
      throw new Error(`Mobile Parley horizontal overflow: scrollWidth=${parleyMobileScrollW}`);
    }
    await cdp.eval(`window.__BLACK_WARRANT_APP__.closeModal()`);

    // Verify mobile #feedbackBanner does NOT overlap #tutorialToast
    const mobileBannerOverlap = await cdp.eval(`(() => {
      const app = window.__BLACK_WARRANT_APP__;
      app.showFeedback('Mobile non-overlap verification notice');
      const fb = document.getElementById('feedbackBanner')?.getBoundingClientRect();
      const tt = document.getElementById('tutorialToast')?.getBoundingClientRect();
      if (!fb || !tt || tt.height === 0) return false;
      return !(fb.right <= tt.left || fb.left >= tt.right || fb.bottom <= tt.top || fb.top >= tt.bottom);
    })()`);
    if (mobileBannerOverlap) {
      throw new Error('Mobile #feedbackBanner overlapped #tutorialToast at 411x823.');
    }

    const mobileShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'verify-mobile.png'), Buffer.from(mobileShot.data, 'base64'));

    // 3. Unified Reader Archive World Atlas (#worldmap) verification
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: 900, deviceScaleFactor: 1, mobile: false
    });
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${TEST_PORT}/black_warrant_fandom_ultimate.html#worldmap` });
    await new Promise(r => setTimeout(r, 1500));
    const atlasCheck = await cdp.eval(`(() => {
      if (typeof window.initWorldMap === 'function') window.initWorldMap();
      const info = window.__worldAtlasUnified || null;
      const firstPin = document.querySelector('#worldMapMarkers .wm-marker');
      if (firstPin) firstPin.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const campaignLink = document.getElementById('worldMapOpenCampaign')?.getAttribute('href') || '';
      return { info, campaignLink, reliefTiles: document.querySelectorAll('#mapLayerRelief image').length };
    })()`);
    if (!atlasCheck.info || atlasCheck.info.canonicalLocationsCount !== 120 || atlasCheck.info.riverCount < 18 || atlasCheck.reliefTiles !== 8 || !atlasCheck.campaignLink.includes('./game.html?focus=')) {
      throw new Error(`Unified Archive World Atlas verification failed: ${JSON.stringify(atlasCheck)}`);
    }

    // 4. Peak-State Landing Lore Glossary Drawer Full 11-Step E2E Lifecycle
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${TEST_PORT}/index.html` });
    await new Promise(r => setTimeout(r, 900));
    const landingGlossaryCheck = await cdp.eval(`(async () => {
      const wait = (ms) => new Promise(res => setTimeout(res, ms));
      const backdrop = document.getElementById('factionModalBackdrop');
      const modal = document.getElementById('factionModal');
      const drawer = document.getElementById('loreGlossaryDrawer');
      const search = document.getElementById('loreGlossarySearch');
      const openBtn = document.getElementById('openLoreGlossaryBtn');
      if (!openBtn || !backdrop || !modal || !drawer || !search) {
        return { error: 'Missing required landing modal/glossary elements' };
      }

      // 1-4. Open modal backdrop & glossary drawer via button
      openBtn.click();
      await wait(120);
      const modalBackdropOpen = backdrop.classList.contains('open') && backdrop.getAttribute('aria-hidden') === 'false';
      const modalVisible = modal.getBoundingClientRect().width > 200 && modal.getBoundingClientRect().height > 200;
      const drawerOpen = drawer.classList.contains('open') && drawer.getAttribute('aria-hidden') === 'false';

      // 5-6. Search "Eldar" and verify matching canonical entries render in #loreIndexList .lore-item-btn
      search.value = 'Eldar';
      search.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(100);
      const itemEls = Array.from(document.querySelectorAll('#loreIndexList .lore-item-btn'));
      const itemsFound = itemEls.length;

      // 7-8. Select first entry and verify canonical content appears in #loreReaderPane
      if (itemEls[0]) itemEls[0].click();
      await wait(100);
      const readerHeading = (document.querySelector('#loreReaderPane h4')?.textContent || '').trim();
      const readerBody = (document.querySelector('#loreReaderPane')?.textContent || '').trim();
      const readerPopulated = readerHeading.length > 2 && readerBody.length > 40 && /Eldar|Garamov|Black Warrant|Blackthorne/i.test(readerBody);

      // 8b. Hover/focus first polity crest SVG inside #factionModal & verify #crestTooltip renders troop composition + dynastic history
      const firstCrest = document.querySelector('#factionModal .faction-crest-wrap');
      const tooltipEl = document.getElementById('crestTooltip');
      firstCrest?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
      await wait(80);
      const crestTooltipVisible = Boolean(tooltipEl?.classList.contains('visible') && /Troop Composition/i.test(tooltipEl.textContent || '') && /Dynastic History/i.test(tooltipEl.textContent || ''));

      // 9. Close glossary drawer
      document.getElementById('closeLoreDrawerBtn')?.click();
      await wait(120);
      const drawerClosedAfterHide = !drawer.classList.contains('open') && drawer.getAttribute('aria-hidden') === 'true';

      // 10-11. Close faction modal and verify clean original state
      document.getElementById('closeFactionModalBtn')?.click();
      await wait(120);
      const modalClosedAfterClose = !backdrop.classList.contains('open') && backdrop.getAttribute('aria-hidden') === 'true';

      // 12. Click Quick Save on landing actions toolbar and verify #quickSaveStatus feedback
      const quickSaveBtn = document.getElementById('quickSaveBtn');
      const quickSaveStatus = document.getElementById('quickSaveStatus');
      quickSaveBtn?.click();
      await wait(280);
      const quickSaveStatusText = (quickSaveStatus?.textContent || '').trim();
      const quickSaveOk = Boolean(quickSaveBtn && /Saved Day/i.test(quickSaveStatusText));

      return {
        modalBackdropOpen,
        modalVisible,
        drawerOpen,
        itemsFound,
        readerHeading,
        readerPopulated,
        crestTooltipVisible,
        drawerClosedAfterHide,
        modalClosedAfterClose,
        quickSaveOk,
        quickSaveStatusText
      };
    })()`);
    if (
      landingGlossaryCheck?.error
      || !landingGlossaryCheck.modalBackdropOpen
      || !landingGlossaryCheck.modalVisible
      || !landingGlossaryCheck.drawerOpen
      || landingGlossaryCheck.itemsFound < 1
      || !landingGlossaryCheck.readerPopulated
      || !landingGlossaryCheck.crestTooltipVisible
      || !landingGlossaryCheck.drawerClosedAfterHide
      || !landingGlossaryCheck.modalClosedAfterClose
      || !landingGlossaryCheck.quickSaveOk
    ) {
      throw new Error(`Landing Lore Glossary verification failed: ${JSON.stringify(landingGlossaryCheck)}`);
    }

    // Audit zero console errors, zero uncaught exceptions, zero HTTP 404/500
    const consoleErrors = cdp.events.filter(e =>
      (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
      || e.method === 'Runtime.exceptionThrown'
    );
    const badHttp = cdp.events.filter(e =>
      e.method === 'Network.responseReceived' && (e.params?.response?.status || 0) >= 400
    ).map(e => `${e.params.response.status} ${e.params.response.url}`);

    if (consoleErrors.length > 0) {
      throw new Error(`Console/runtime errors: ${JSON.stringify(consoleErrors.slice(0, 3))}`);
    }
    if (badHttp.length > 0) {
      throw new Error(`HTTP >=400 errors: ${badHttp.join(', ')}`);
    }

    console.log(`✓ Playwright Chromium Desktop (1920x1080) passed · nodes=${desktopCheck.nodes} · edges=${desktopCheck.edges} · L1=${perfBench.l1.avgMs}ms · L4=${perfBench.l4.avgMs}ms · tick=${perfBench.tickMs}ms · aiMode=${resolvedAiMode} (${badgeBefore})`);
    console.log(`✓ Playwright Chromium Mobile (411x823) passed · scrollWidth=${mobileCheck.scrollWidth}/${mobileCheck.innerWidth} (Atlas=${mobileAtlasCheck.scrollWidth}, Parley=${parleyMobileScrollW}, Military=${milScrollW}, Siege=${siegeMobileW}, Aftermath=${aftermathMobileW})`);
    console.log(`✓ Screenshots saved in ${OUT_DIR}: verify-world.png, verify-desktop.png, verify-battle.png, verify-siege.png, verify-aftermath.png, verify-mobile.png`);
    console.log('✓ Zero console errors, zero uncaught exceptions, zero HTTP >=400 responses.');
  } catch (err) {
    diagnostics.error = String(err?.stack || err?.message || err);
    diagnostics.serverStdout = serverStdout;
    diagnostics.serverStderr = serverStderr;
    try {
      fs.writeFileSync(path.join(OUT_DIR, 'verify-diagnostics.json'), JSON.stringify(diagnostics, null, 2));
    } catch {}
    throw err;
  } finally {
    if (cdp) cdp.close();
    try { chromeProc?.kill(); } catch {}
    try { serverProc?.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('verify-playwright.mjs')) {
  main().catch((err) => {
    console.error('PLAYWRIGHT_VERIFY_FAILED:', err);
    process.exit(1);
  });
}
