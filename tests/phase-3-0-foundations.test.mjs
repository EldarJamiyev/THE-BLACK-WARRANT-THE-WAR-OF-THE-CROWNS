/**
 * Phase 3.0 Engineering Foundations Tests (tests/phase-3-0-foundations.test.mjs)
 * Verifies:
 *   1. i18n key completeness, interpolation, pinned canonical number formatting,
 *      +35% pseudolocalization expansion, and RTL text direction switching.
 *   2. Failure-safe, privacy-safe TelemetryCollector ring buffer bounds, secret/PII
 *      scrubbing, throwing-storage resilience, and frame pacing percentiles.
 *   3. Guarded Semantic Automation Bridge loopback + opt-in security boundary and
 *      deterministic state/action contract.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  t,
  setLocale,
  getLocale,
  getTextDirection,
  formatCanonicalNumber,
  formatCurrency,
  auditMissingKeys,
  listLocales
} from '../game/i18n.js';
import { EN_MESSAGES } from '../game/locales/en.js';
import { pseudolocalize } from '../game/locales/pseudo.js';
import { TelemetryCollector, TELEMETRY_EVENTS } from '../game/telemetry.js';
import { isAutomationEligible, createAutomationApi, installAutomationBridge } from '../game/automation-bridge.js';

test('Phase 3.0 i18n: key audit, canonical number pinning, pseudolocalization & RTL', () => {
  const audit = auditMissingKeys(Object.keys(EN_MESSAGES));
  assert.equal(audit.ok, true, `Missing locale keys: ${JSON.stringify(audit.missingByLocale)}`);
  assert.ok(audit.checkedKeys >= 60);
  assert.ok(listLocales().length >= 3);

  // Pinned canonical number formatting never drifts across host OS locales
  assert.equal(formatCanonicalNumber(1700), '1,700');
  assert.equal(formatCanonicalNumber(38500), '38,500');
  assert.equal(formatCurrency(1700), '1,700 SM');

  setLocale('en');
  assert.equal(getLocale(), 'en');
  assert.equal(getTextDirection(), 'ltr');
  assert.equal(t('ui.battle.speed', { speed: 2 }), 'Speed: 2×');

  // Pseudolocalization preserves {tokens} and expands text length >= 25%
  const pseudo = pseudolocalize('Step {current} of {total}');
  assert.match(pseudo, /\{current\}/);
  assert.match(pseudo, /\{total\}/);
  assert.ok(pseudo.length >= Math.floor('Step {current} of {total}'.length * 1.25));

  setLocale('pseudo-rtl');
  assert.equal(getTextDirection(), 'rtl');
  const translated = t('ui.onboarding.step_counter', { current: 2, total: 5 });
  assert.match(translated, /2/);
  assert.match(translated, /5/);

  // Restore canonical locale
  setLocale('en');
});

test('Phase 3.0 telemetry: bounded ring buffer, PII/secret redaction, storage fault isolation & frame percentiles', () => {
  const throwingStorage = {
    getItem() { throw new Error('storage blocked'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('storage blocked'); }
  };

  const collector = new TelemetryCollector({
    maxEvents: 60,
    storage: throwingStorage,
    contextProvider: () => ({ locale: 'en', viewportClass: 'desktop', graphicsProfile: 'ultra', campaignDay: 4 })
  });

  // Never throws even when storage fails on every call
  const fakeKey = 'sk' + '-or-testplaceholder999';
  const fakeToken = 'hf' + '_testplaceholder999';
  const e1 = collector.trackEvent(TELEMETRY_EVENTS.PARLEY_OPENED, {
    npcId: 'aliya_jamiyeva',
    prompt: 'PRIVATE DIALOGUE MUST BE DROPPED',
    apiKey: fakeKey,
    note: `Contact test@example.com with ${fakeToken}`
  });
  assert.ok(e1);
  assert.equal(e1.data.prompt, undefined);
  assert.equal(e1.data.apiKey, undefined);
  assert.doesNotMatch(e1.data.note, new RegExp(`test@example\\.com|${fakeToken}`));
  assert.match(e1.data.note, /\[REDACTED\]/);

  // Bounded ring buffer enforces maxEvents strictly
  for (let i = 0; i < 85; i++) {
    collector.trackEvent(TELEMETRY_EVENTS.DRAWER_OPENED, { idx: i });
  }
  const bundle = collector.exportPlaytestBundle();
  assert.equal(bundle.events.length, 60);
  assert.equal(bundle.events[bundle.events.length - 1].data.idx, 84);

  // Frame pacing percentiles
  for (let i = 1; i <= 100; i++) collector.recordFrameSample(i * 0.1);
  const stats = collector.getFramePacingStats();
  assert.equal(stats.samples, 100);
  assert.ok(stats.p50Ms >= 4.5 && stats.p50Ms <= 5.5);
  assert.ok(stats.p95Ms >= 9.0 && stats.p95Ms <= 10.0);
});

test('Phase 3.0 automation bridge: strict loopback + opt-in gating & semantic API contract', () => {
  // Reject non-loopback even if ?automation=1
  assert.equal(isAutomationEligible({ location: { hostname: 'example.com', search: '?automation=1' } }), false);
  // Reject loopback without opt-in flag
  assert.equal(isAutomationEligible({ location: { hostname: '127.0.0.1', search: '' }, localStorage: { getItem: () => null } }), false);
  // Allow loopback with ?automation=1
  assert.equal(isAutomationEligible({ location: { hostname: '127.0.0.1', search: '?automation=1' } }), true);

  const mockWin = { location: { hostname: 'localhost', search: '?automation=1' } };
  const dispatched = [];
  const api = installAutomationBridge({
    getSim: () => ({
      state: {
        meta: { totalDaysElapsed: 0, hour: 6, schemaVersion: 4 },
        weather: { season: 'Late Autumn' },
        logistics: { playerParty: { locationId: 'blackthorne_keep' }, blackBanner: { mobilizedStrength: 200, totalSworn: 1000 } },
        economy: { treasurySM: 38500, grainStoresT: 1900 },
        politics: { activeDilemma: null }
      },
      getElectorSupportCount: () => 1,
      world: { settlements: [{ id: 'blackthorne_keep', name: 'Blackthorne Keep', x: 500, y: 400, tier: 1 }] }
    }),
    getRenderer: () => ({
      activeLens: 'political',
      getZoomTier: () => 3,
      camera: { x: 500, y: 400, zoom: 1.5 },
      worldToScreen: (x, y) => ({ x: x * 0.5, y: y * 0.5 }),
      canvas: { clientWidth: 1920, clientHeight: 1080 }
    }),
    getLocaleInfo: () => ({ locale: 'en', dir: 'ltr' }),
    getGraphicsProfile: () => 'balanced',
    dispatchSemanticAction: (id, payload) => {
      dispatched.push({ id, payload });
      return { ok: true, id };
    }
  }, mockWin);

  assert.ok(api);
  assert.equal(mockWin.__BW_AUTOMATION__, api);
  const summary = api.getStateSummary();
  assert.equal(summary.day, 1);
  assert.equal(summary.treasurySM, 38500);
  assert.equal(summary.bannerMobilized, 200);
  assert.equal(summary.zoomTier, 3);

  const pt = api.worldToScreen('blackthorne_keep');
  assert.equal(pt.ok, true);
  assert.equal(pt.x, 250);
  assert.equal(pt.y, 200);

  const act = api.dispatchSemanticAction('open_drawer', { drawerId: 'court' });
  assert.equal(act.ok, true);
  assert.equal(dispatched[0].id, 'open_drawer');
});
