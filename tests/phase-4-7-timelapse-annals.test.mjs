import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  MAX_TIMELAPSE_KEYFRAMES,
  recordTimelapseKeyframe,
  ensureTimelapseState
} from '../game/timelapse.js';
import {
  formatCampaignSeedCode,
  parseCampaignSeedCode,
  SOVEREIGN_START_BRIEFINGS,
  buildSovereignAnnalsMarkdown,
  buildSovereignAnnalsHTML
} from '../game/annals-exporter.js';
import { renderTimelapseModalHTML } from '../game/ui-modals.js';

test('Phase 4.7.1 — Bounded Pure-2D Campaign Timelapse captures weekly & turning-point keyframes under size cap', () => {
  const sim = new GameSimulation();
  const tl = ensureTimelapseState(sim.state);
  assert.equal(tl.keyframes.length, 1);

  for (let d = 7; d <= 800 * 7; d += 7) {
    sim.state.meta.totalDaysElapsed = d;
    recordTimelapseKeyframe(sim.state);
  }
  assert.equal(tl.keyframes.length, MAX_TIMELAPSE_KEYFRAMES, 'Keyframes must stay bounded at 730');
  const bytes = Buffer.byteLength(JSON.stringify(tl), 'utf8');
  assert.ok(bytes < 120 * 1024, `Serialized timelapse (${bytes} B) should stay strictly under 120 KB`);

  const modalHtml = renderTimelapseModalHTML(tl);
  assert.ok(modalHtml.includes('data-testid="timelapse-modal"'));
  assert.ok(modalHtml.includes('id="timelapseCanvas"'));
});

test('Phase 4.7.2 — Shareable campaign seeds round-trip deterministically and Sovereign Annals export clean HTML & Markdown', () => {
  assert.equal(formatCampaignSeedCode(424242), 'BW-424242');
  assert.equal(parseCampaignSeedCode('BW-424242'), 424242);
  assert.equal(parseCampaignSeedCode('bw-091919'), 91919);
  assert.equal(parseCampaignSeedCode('BW-919191'), 919191);
  assert.equal(parseCampaignSeedCode('GARAMOV'), parseCampaignSeedCode('garamov'));

  assert.equal(Object.keys(SOVEREIGN_START_BRIEFINGS).length, 5);
  assert.ok(SOVEREIGN_START_BRIEFINGS.eldar_garamov.summary.includes('18,240 km²'));

  const sim = new GameSimulation({ seed: 424242 });
  const md = buildSovereignAnnalsMarkdown(sim.state);
  assert.ok(md.includes('THE BLACK WARRANT: THE WAR OF THE CROWNS'));
  assert.ok(md.includes('BW-424242'));
  assert.ok(md.includes('Seven Electors'));

  const html = buildSovereignAnnalsHTML(sim.state);
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('data-annals-seed="BW-424242"'));
  assert.ok(html.includes('Sovereign Chronicle'));
});
