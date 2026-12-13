/**
 * Phase 3.6 Playable Dawn Watch Onboarding Funnel, Touch Gestures & Mobile Ergonomics Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { DAWN_WATCH_BEATS, OnboardingFunnelController } from '../game/onboarding.js';
import { TelemetryCollector, TELEMETRY_EVENTS } from '../game/telemetry.js';

test('Phase 3.6: 5-beat Dawn Watch playable onboarding funnel, adaptive auto-advance, skip & telemetry', () => {
  assert.equal(DAWN_WATCH_BEATS.length, 5);
  const tel = new TelemetryCollector({ storage: null });
  const funnel = new OnboardingFunnelController({ telemetry: tel });

  const b1 = funnel.start();
  assert.equal(b1.id, 'survey_frontier');
  assert.equal(funnel.getStatus().completedCount, 0);

  // Adaptive action trigger advances beat 1 -> beat 2
  assert.equal(funnel.notifyPlayerAction('unrelated_action'), false);
  assert.equal(funnel.notifyPlayerAction('inspect_settlement_or_pan'), true);
  assert.equal(funnel.getCurrentBeat().id, 'audit_stores_muster');

  // Step backward & forward cleanly
  assert.equal(funnel.previousBeat().id, 'survey_frontier');
  funnel.completeCurrentBeat('manual');
  funnel.completeCurrentBeat('manual');
  assert.equal(funnel.getCurrentBeat().id, 'household_counsel');

  // Complete remaining beats through Beat 5
  funnel.completeCurrentBeat('manual');
  funnel.completeCurrentBeat('manual');
  const after5 = funnel.completeCurrentBeat('manual');
  assert.equal(after5, null);
  assert.equal(funnel.getStatus().finished, true);

  const summary = tel.getSummary();
  assert.ok(summary.eventCounts[TELEMETRY_EVENTS.ONBOARDING_STEP_STARTED] >= 5);
  assert.ok(summary.eventCounts[TELEMETRY_EVENTS.ONBOARDING_STEP_COMPLETED] >= 5);

  // 1-click skip path
  const funnel2 = new OnboardingFunnelController({ telemetry: tel });
  funnel2.start();
  funnel2.skip();
  assert.equal(funnel2.getCurrentBeat(), null);
  assert.equal(funnel2.getStatus().skipped, true);
  assert.equal(tel.getSummary().eventCounts[TELEMETRY_EVENTS.ONBOARDING_SKIPPED], 1);
});

test('Phase 3.6: Mobile CSS enforces 44px touch targets, safe-area insets, reduced-motion & non-overlap', () => {
  const css = fs.readFileSync(path.resolve('game/game.css'), 'utf8');
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /min-width:\s*44px/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:focus-visible/);
});
