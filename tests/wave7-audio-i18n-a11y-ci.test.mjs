import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { audio } from '../game/audio.js';
import { voiceNarrator } from '../game/voice-narrator.js';
import {
  setLocale,
  formatNumber,
  formatCanonicalNumber,
  t,
  auditMissingKeys
} from '../game/i18n.js';
import { EN_MESSAGES } from '../game/locales/en.js';
import { TR_MESSAGES } from '../game/locales/tr.js';

const ROOT = process.cwd();

test('Wave 7 — Audio engine ref-counted ducking and live volume/mute sync across ambience, SFX & external voice', () => {
  const prevMuted = audio.muted;
  const prevVols = { ...audio.volumes };
  try {
    audio.duckUnderVoice(false, 0, { forceReset: true });
    assert.equal(audio.isDucked, false);

    // Overlapping voice calls increment ref count; releasing one keeps ducking active
    audio.duckUnderVoice(true, 0);
    audio.duckUnderVoice(true, 0);
    assert.equal(audio.isDucked, true);
    audio.duckUnderVoice(false, 0);
    assert.equal(audio.isDucked, true, 'Ducking must stay active while second voice ref remains');
    audio.duckUnderVoice(false, 0);
    assert.equal(audio.isDucked, false, 'Ducking releases once ref count reaches zero');

    // Force-reset via stopAllVoices clears nested duck refs cleanly
    audio.duckUnderVoice(true, 0);
    audio.duckUnderVoice(true, 0);
    audio.stopAllVoices({ resetDuck: true });
    assert.equal(audio.isDucked, false);

    // Live volume/mute sync reaches activeAmbienceEl, activeSfxElements, and external voice sync callback
    const fakeAmb = { muted: false, volume: 1 };
    const fakeSfx = { muted: false, volume: 1 };
    let syncedVoiceVol = null;
    let syncedVoiceMuted = null;
    const extToken = Symbol('test-voice');

    audio.activeAmbienceEl = fakeAmb;
    audio.activeSfxElements.add(fakeSfx);
    audio.registerExternalVoice(extToken, () => {}, (vol, muted) => {
      syncedVoiceVol = vol;
      syncedVoiceMuted = muted;
    });

    audio.muted = false;
    audio.setVolume('master', 0.5);
    audio.setVolume('ambience', 0.4);
    audio.setVolume('sfx', 0.6);
    audio.setVolume('voice', 0.8);

    assert.ok(Math.abs(fakeAmb.volume - 0.2) < 1e-6);
    assert.ok(Math.abs(fakeSfx.volume - 0.3) < 1e-6);
    assert.ok(Math.abs(syncedVoiceVol - 0.4) < 1e-6);
    assert.equal(syncedVoiceMuted, false);

    audio.muted = true;
    audio.syncBusGains();
    assert.equal(fakeAmb.muted, true);
    assert.equal(fakeSfx.muted, true);
    assert.equal(syncedVoiceMuted, true);
    assert.equal(syncedVoiceVol, 0);

    audio.unregisterExternalVoice(extToken);
    audio.activeSfxElements.delete(fakeSfx);
    audio.activeAmbienceEl = null;
  } finally {
    audio.muted = prevMuted;
    audio.volumes = prevVols;
    audio.duckUnderVoice(false, 0, { forceReset: true });
  }
});

test('Wave 7 — VoiceNarrator external stop increments playSeq & clears queue, and supports IPv6 / bw-token LAN TTS', () => {
  const src = fs.readFileSync(path.join(ROOT, 'game/voice-narrator.js'), 'utf8');
  assert.match(src, /_canUseServerTts\(\)/, 'Expected _canUseServerTts helper');
  assert.match(src, /host === '::1' \|\| host === '\[::1\]'/, 'Expected IPv6 loopback TTS support');
  assert.match(src, /voiceschanged/, 'Expected voiceschanged listener for async browser voices');
  // Verify both external stop callbacks increment playSeq and clear queue to prevent interruption loops
  const seqClears = src.match(/this\.playSeq\+\+;\s*this\.queue = \[\];/g) || [];
  assert.ok(seqClears.length >= 3, `Expected playSeq++ & queue clear in stop() and both external stop hooks, got ${seqClears.length}`);
  assert.equal(typeof voiceNarrator._canUseServerTts, 'function');
});

test('Wave 7 — i18n en/tr 100% parity, Turkish 1,025 Card count, Deep Reach/Frontier keys & tr-TR formatNumber', () => {
  const audit = auditMissingKeys();
  assert.equal(audit.ok, true);
  assert.equal(TR_MESSAGES['ui.dock.encyclopedia'], '1,025 Kart ve Sanat');
  assert.ok(EN_MESSAGES['ui.drawer.underworld'] && TR_MESSAGES['ui.drawer.underworld']);
  assert.ok(EN_MESSAGES['ui.drawer.frontier'] && TR_MESSAGES['ui.drawer.frontier']);
  assert.ok(EN_MESSAGES['ui.seat.command_chamber'] && TR_MESSAGES['ui.seat.command_chamber']);

  try {
    setLocale('tr');
    assert.equal(t('ui.dock.encyclopedia'), '1,025 Kart ve Sanat');
    assert.equal(formatCanonicalNumber(38500), '38,500', 'Canonical number must stay pinned to en-US');
    const trFmt = formatNumber(38500);
    assert.equal(trFmt, new Intl.NumberFormat('tr-TR').format(38500), 'Display formatNumber must respect tr-TR');
  } finally {
    setLocale('en');
  }
});

test('Wave 7 — WCAG AA dialog aria-modal coverage across all HTML/JS surfaces and keyboard Tab focus trap', () => {
  const files = ['game.html', 'showcase.html', 'game/ui-modals.js', 'game/ui-book-reader.js'];
  let dialogCount = 0;
  for (const rel of files) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const matches = content.match(/<[^>]*role="dialog"[^>]*>/g) || [];
    for (const tag of matches) {
      dialogCount++;
      assert.match(tag, /aria-modal="true"/, `Dialog missing aria-modal="true" in ${rel}: ${tag.slice(0, 120)}`);
    }
  }
  assert.ok(dialogCount >= 18, `Expected >= 18 dialogs audited, found ${dialogCount}`);

  const mainSrc = fs.readFileSync(path.join(ROOT, 'game/main.js'), 'utf8');
  assert.match(mainSrc, /if \(e\.key === 'Tab'\)/, 'Expected shared Tab focus trap in game/main.js');
  assert.match(mainSrc, /_lastFocusedBeforePause/, 'Expected focus restoration on pause modal close');
});

test('Wave 7 — CI workflows enforce verify:3d + package:static and governance skills stay aligned with AGENTS.md', () => {
  const deployYml = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy-pages.yml'), 'utf8');
  const canonYml = fs.readFileSync(path.join(ROOT, '.github/workflows/validate-world-canon.yml'), 'utf8');
  assert.match(deployYml, /npm run verify:3d/);
  assert.match(deployYml, /npm run package:static/);
  assert.match(canonYml, /npm run verify:3d/);
  assert.match(canonYml, /npm run package:static/);

  const standards = fs.readFileSync(path.join(ROOT, '.agents/rules/project-standards.md'), 'utf8');
  const router = fs.readFileSync(path.join(ROOT, '.agents/skills/black-warrant-router/skill-router.mjs'), 'utf8');
  assert.doesNotMatch(standards, /Mandatory Cloud-3D/);
  assert.doesNotMatch(router, /238 original artworks/);
  assert.doesNotMatch(router, /Mandatory Cloud-3D/);
  assert.doesNotMatch(router, /generate_cloud_3d\.mjs', 'assets\/models_3d/);

  // P1-1 perf & profile guard: terrain-baker per-cell fast path & map-renderer effective profile check
  const bakerSrc = fs.readFileSync(path.join(ROOT, 'game/terrain-baker.js'), 'utf8');
  assert.doesNotMatch(bakerSrc, /let uniform = !hasAnyDelta;/);
  const mapSrc = fs.readFileSync(path.join(ROOT, 'game/map-renderer.js'), 'utf8');
  assert.doesNotMatch(mapSrc, /this\.graphicsProfile\?\.id/);
});
