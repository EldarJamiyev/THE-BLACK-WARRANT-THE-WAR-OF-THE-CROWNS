/**
 * Phase 3.7 AAA Pure-2D Visual Profiles & Adaptive Frame-Budget Governor Tests
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { GRAPHICS_PROFILES, WorldMapRenderer } from '../game/map-renderer.js';

test('Phase 3.7: Low/Balanced/Ultra graphics profiles & Auto adaptive frame governor', () => {
  assert.ok(GRAPHICS_PROFILES.low.maxDpr < GRAPHICS_PROFILES.balanced.maxDpr);
  assert.ok(GRAPHICS_PROFILES.balanced.maxDpr < GRAPHICS_PROFILES.ultra.maxDpr);
  assert.equal(GRAPHICS_PROFILES.low.enableContactShadows, false);
  assert.equal(GRAPHICS_PROFILES.ultra.enableContactShadows, true);
  assert.ok(GRAPHICS_PROFILES.low.maxWeatherParticles <= 40);
  assert.ok(GRAPHICS_PROFILES.ultra.maxWeatherParticles >= 200);

  // Verify adaptive governor step-down & step-up on a lightweight mock renderer prototype
  const mock = Object.create(WorldMapRenderer.prototype);
  mock.graphicsProfileMode = 'auto';
  mock.effectiveGraphicsProfileId = 'ultra';
  mock._frameWindow = new Float32Array(60);
  mock._frameWindowIdx = 0;
  mock._frameWindowFilled = false;

  // Sustained slow frames (16ms) step ultra -> balanced -> low
  for (let i = 0; i < 60; i++) mock.recordRenderTimingAndGovern(16.0);
  assert.equal(mock.effectiveGraphicsProfileId, 'balanced');

  for (let i = 0; i < 60; i++) mock.recordRenderTimingAndGovern(16.0);
  assert.equal(mock.effectiveGraphicsProfileId, 'low');

  // Sustained fast frames (2.2ms) recover low -> balanced
  for (let i = 0; i < 60; i++) mock.recordRenderTimingAndGovern(2.2);
  assert.equal(mock.effectiveGraphicsProfileId, 'balanced');

  // Explicit manual profile overrides auto
  mock.setGraphicsProfile('ultra');
  assert.equal(mock.getEffectiveGraphicsProfile().id, 'ultra');
});
