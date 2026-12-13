/**
 * Zero-Dependency Visual Quality Rubric Capture Harness (scripts/capture-visual-rubric.mjs)
 *
 * Captures the 8 deterministic canonical states (S1–S8) defined in docs/VISUAL_QUALITY_RUBRIC.md
 * via headless Chromium CDP + window.__BW_AUTOMATION__ for blind same-state before/after reviews.
 *
 * Usage:
 *   node scripts/capture-visual-rubric.mjs [profile=balanced] [outDir]
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = process.cwd();
const PROFILE = String(process.argv[2] || process.env.RUBRIC_PROFILE || 'balanced').toLowerCase();
const OUT_DIR = path.resolve(process.argv[3] || process.env.RUBRIC_OUT_DIR || path.join(os.tmpdir(), `bw-rubric-${PROFILE}`));
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChromium() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function waitForPort(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await fetchJson(url);
      return true;
    } catch {
      await sleep(250);
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class SimpleCDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params?.exceptionDetails;
        this.consoleErrors.push(d?.exception?.description || d?.text || 'Uncaught exception');
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  async evalJS(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return res?.result?.value;
  }

  async screenshot(filePath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
  }

  close() {
    try { this.ws.close(); } catch {}
  }
}

async function main() {
  const chromeBin = findChromium();
  if (!chromeBin) {
    console.error('No Chromium/Chrome/Edge binary found for visual rubric capture.');
    process.exit(1);
  }
  const serverPort = 3297;
  const cdpPort = 9397;
  const server = spawn(process.execPath, ['server.mjs'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(serverPort), ALLOW_LAN: '0' },
    stdio: 'ignore'
  });

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-rubric-chrome-'));
  const chrome = spawn(chromeBin, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1920,1080',
    'about:blank'
  ], { stdio: 'ignore' });

  const report = { profile: PROFILE, outDir: OUT_DIR, captured: [], metrics: {}, errors: [] };
  try {
    await waitForPort(`http://127.0.0.1:${serverPort}/api/cognitive-status`);
    await waitForPort(`http://127.0.0.1:${cdpPort}/json/version`);
    const targets = await fetchJson(`http://127.0.0.1:${cdpPort}/json/list`);
    const pageTarget = targets.find(t => t.type === 'page') || targets[0];
    const cdp = new SimpleCDP(pageTarget.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

    const capture = async (name) => {
      await sleep(700);
      const outFile = path.join(OUT_DIR, `${name}.png`);
      await cdp.screenshot(outFile);
      report.captured.push(outFile);
      console.log(`Captured ${name}.png`);
    };

    // S1: Title Screen
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${serverPort}/game.html?automation=1` });
    await sleep(2000);
    await capture('S1_title');

    // Start Day 1 campaign & set target graphics profile
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('start_campaign')`);
    await sleep(1600);
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('set_graphics_profile', { profile: ${JSON.stringify(PROFILE)} })`);
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('focus_settlement', { settlementId: 'blackthorne_keep' })`);
    await capture('S2_day1_blackthorne_L3');

    // S3: Continental L1 Political
    await cdp.evalJS(`document.getElementById('btnFitWorld')?.click(); window.__BW_AUTOMATION__?.dispatchSemanticAction('select_lens', { lensId: 'political' });`);
    await capture('S3_continental_L1_political');

    // S4: Regional L2 Parchment Atlas
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('select_lens', { lensId: 'parchment_atlas' }); document.querySelector('[data-zoom-tier="2"]')?.click();`);
    await capture('S4_parchment_lens_L2');

    // S5: Parley & Evidence Stage
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('open_parley', { characterId: 'aliya_jamiyeva' });`);
    await capture('S5_parley_evidence_stage');

    // S6: High Throne & 7 Electors Drawer
    await cdp.evalJS(`document.getElementById('modalBackdrop')?.classList.remove('open'); window.__BW_AUTOMATION__?.dispatchSemanticAction('open_drawer', { drawerId: 'diplomacy' });`);
    await capture('S6_diplomacy_electors');

    // S7: Pure-2D Tactical War-Table (Blackfen Causeway)
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('close_drawer'); window.__BW_AUTOMATION__?.dispatchSemanticAction('start_tactical_scenario', { scenarioId: 'blackfen_bridge' });`);
    await capture('S7_tactical_blackfen_combat');

    // S9: Settlement Hub (Blackthorne Keep)
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('close_battle'); document.querySelector('[data-action="enter-current-settlement"]')?.click();`);
    await capture('S9_settlement_hub');

    // S10: Illuminated Open Book Character Dossier (Eldar Garamov)
    await cdp.evalJS(`document.getElementById('modalBackdrop')?.classList.remove('open'); document.getElementById('sovereignMedallion')?.click();`);
    await capture('S10_character_dossier');

    // S11: Tactile 3-Column Sovereign Audio Mixer
    await cdp.evalJS(`document.getElementById('modalBackdrop')?.classList.remove('open'); document.getElementById('btnAudioMixer')?.click();`);
    await capture('S11_audio_mixer');

    // Collect desktop summary & frame metrics
    await cdp.evalJS(`document.getElementById('modalBackdrop')?.classList.remove('open');`);
    report.metrics.desktop = await cdp.evalJS(`window.__BW_AUTOMATION__?.getStateSummary()`);
    report.metrics.desktopA11y = await cdp.evalJS(`window.__BW_AUTOMATION__?.getDOMAccessibilitySnapshot()`);

    // S8: Mobile Portrait (390x844)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(600);
    await cdp.evalJS(`window.__BW_AUTOMATION__?.dispatchSemanticAction('open_drawer', { drawerId: 'court' });`);
    await capture('S8_mobile_390x844_drawer');
    report.metrics.mobileA11y = await cdp.evalJS(`window.__BW_AUTOMATION__?.getDOMAccessibilitySnapshot()`);

    report.errors = cdp.consoleErrors;
    cdp.close();
    fs.writeFileSync(path.join(OUT_DIR, 'rubric-capture-report.json'), JSON.stringify(report, null, 2));
    console.log(`Visual rubric capture complete: ${report.captured.length} states -> ${OUT_DIR}`);
    if (report.errors.length > 0) {
      console.error('Console/Runtime errors detected:', report.errors);
      process.exitCode = 1;
    }
  } finally {
    try { chrome.kill(); } catch {}
    try { server.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
