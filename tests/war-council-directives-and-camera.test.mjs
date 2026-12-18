import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { WORLD_WIDTH, WORLD_HEIGHT } from '../game/world-scale-manifest.js';
import { computeClampedCamera } from '../game/map-renderer.js';
import { GameSimulation } from '../game/engine-core.js';
import {
  ALLIED_VASSAL_COMMANDERS,
  STRATEGIC_MILITARY_DIRECTIVES,
  buildWarCouncilCommandView
} from '../game/war-council-engine.js';
import {
  computeAuthoritativeStateFingerprint,
  migrateSaveStateToV4
} from '../game/living-realm.js';

test('computeClampedCamera strictly bounds viewport edges inside world boundaries', () => {
  const viewW = 1280;
  const viewH = 720;
  const scale = 1.0;

  const topLeft = computeClampedCamera({
    camX: -500,
    camY: -400,
    scale,
    viewportWidth: viewW,
    viewportHeight: viewH
  });
  assert.equal(topLeft.camX, 640);
  assert.equal(topLeft.camY, 360);

  const bottomRight = computeClampedCamera({
    camX: WORLD_WIDTH + 999,
    camY: WORLD_HEIGHT + 999,
    scale,
    viewportWidth: viewW,
    viewportHeight: viewH
  });
  assert.equal(bottomRight.camX, WORLD_WIDTH - 640);
  assert.equal(bottomRight.camY, WORLD_HEIGHT - 360);

  const zoomedOut = computeClampedCamera({
    camX: 0,
    camY: 0,
    scale: 0.05,
    viewportWidth: viewW,
    viewportHeight: viewH
  });
  assert.equal(zoomedOut.camX, WORLD_WIDTH * 0.5);
  assert.equal(zoomedOut.camY, WORLD_HEIGHT * 0.5);
});

test('War Council summons allied vassal commanders, enforces war-legality, and advances travel ETA cleanly', () => {
  const sim = new GameSimulation();
  assert.ok(ALLIED_VASSAL_COMMANDERS.length >= 8);
  assert.ok(STRATEGIC_MILITARY_DIRECTIVES.length >= 6);

  // Immediate summons (Cedric Ravenshield at Blackthorne Keep)
  const resCedric = sim.enqueueCommand({
    type: 'SUMMON_VASSAL_COMMANDER',
    commanderId: 'cedric_ravenshield'
  });
  assert.equal(resCedric.ok, true);
  let view = buildWarCouncilCommandView(sim.state);
  const cedric = view.commanders.find(c => c.id === 'cedric_ravenshield');
  assert.equal(cedric.status, 'present');
  assert.equal(cedric.troops, 420);

  // Delayed summons (Sorin Blackwater from Blackfen Causeway, ETA 3 days = 72 hourly ticks)
  const treasuryBefore = sim.state.economy.treasurySM;
  const resSorin = sim.enqueueCommand({
    type: 'SUMMON_VASSAL_COMMANDER',
    commanderId: 'sorin_blackwater'
  });
  assert.equal(resSorin.ok, true);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore - 240);

  view = buildWarCouncilCommandView(sim.state);
  let sorin = view.commanders.find(c => c.id === 'sorin_blackwater');
  assert.equal(sorin.status, 'en_route');
  assert.equal(sorin.etaRemainingDays, 3);

  // Advance 3 campaign days (72 hours)
  for (let h = 0; h < 72; h++) {
    sim.stepHour();
  }
  view = buildWarCouncilCommandView(sim.state);
  sorin = view.commanders.find(c => c.id === 'sorin_blackwater');
  assert.equal(sorin.status, 'present');
  assert.equal(sorin.etaRemainingDays, 0);

  // Declare formal war against Garam Empire and verify Valric Thornwall cannot be summoned while at war
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    targetPolityId: 'garam',
    casusBelli: 'border_claim'
  });
  assert.equal(warRes.ok, true);
  const blockedValric = sim.enqueueCommand({
    type: 'SUMMON_VASSAL_COMMANDER',
    commanderId: 'valric_thornwall'
  });
  assert.equal(blockedValric.ok, false);
});

test('War Council issues strategic military directives with treasury cost, grain bonus, and expiry', () => {
  const sim = new GameSimulation();
  const treasuryBefore = sim.state.economy.treasurySM;
  const grainBefore = sim.state.economy.grainStoresT;

  const res = sim.enqueueCommand({
    type: 'ISSUE_MILITARY_DIRECTIVE',
    directiveId: 'grain_convoy_escort'
  });
  assert.equal(res.ok, true);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore - 220);
  assert.equal(sim.state.economy.grainStoresT, grainBefore + 45);

  // Duplicate active directive is rejected cleanly
  const dup = sim.enqueueCommand({
    type: 'ISSUE_MILITARY_DIRECTIVE',
    directiveId: 'grain_convoy_escort'
  });
  assert.equal(dup.ok, false);

  // Advance 14 days (336 hours) to verify deterministic expiration
  for (let h = 0; h < 14 * 24; h++) {
    sim.stepHour();
  }
  const view = buildWarCouncilCommandView(sim.state);
  const dir = view.directives.find(d => d.id === 'grain_convoy_escort');
  assert.equal(dir.active, false);
  assert.equal(dir.canIssue, true);
});

test('Day-1 snapshot round-trip and legacy save migration preserve War Council & politics hash parity', () => {
  const sim = new GameSimulation();
  const fpOriginal = computeAuthoritativeStateFingerprint(sim.state);

  const snapshotJson = sim.exportSnapshot();
  const clone = new GameSimulation();
  clone.importSnapshot(snapshotJson);
  const fpClone = computeAuthoritativeStateFingerprint(clone.state);
  assert.equal(fpClone.checksum8, fpOriginal.checksum8);
  assert.deepEqual(fpClone.domains, fpOriginal.domains);

  // Issue a War Council order, export/re-import, and verify state survival
  sim.enqueueCommand({ type: 'SUMMON_VASSAL_COMMANDER', commanderId: 'togrul_garamov' });
  sim.enqueueCommand({ type: 'ISSUE_MILITARY_DIRECTIVE', directiveId: 'frontier_watch_patrol' });
  const activeSnap = sim.exportSnapshot();
  const restored = new GameSimulation();
  restored.importSnapshot(activeSnap);
  const restoredView = buildWarCouncilCommandView(restored.state);
  assert.equal(restoredView.commanders.find(c => c.id === 'togrul_garamov').status, 'en_route');
  assert.equal(restoredView.directives.find(d => d.id === 'frontier_watch_patrol').active, true);

  // Verify legacy snapshot migration hydrates missing livingRealm.warCouncil cleanly
  const rawLegacy = sim.toJSON();
  delete rawLegacy.livingRealm.warCouncil;
  const migrated = migrateSaveStateToV4(rawLegacy);
  assert.ok(migrated.livingRealm.warCouncil);
  assert.deepEqual(migrated.livingRealm.warCouncil.summonedCommanders, {});
});

test('UI & CSS contracts wire War Council modals, faction color-shift keyframes, and reduced-motion fallbacks', () => {
  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const gameHtml = readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  const gameCss = readFileSync(new URL('../game/game.css', import.meta.url), 'utf8');
  const uiModals = readFileSync(new URL('../game/ui-modals.js', import.meta.url), 'utf8');
  const titleCodex = readFileSync(new URL('../game/ui/title-heraldry-codex.js', import.meta.url), 'utf8');
  const legacyWarEngine = readFileSync(new URL('../game/territorial-war-engine.js', import.meta.url), 'utf8');

  assert.match(indexHtml, /@keyframes sigilFactionPulse/);
  assert.match(indexHtml, /@keyframes crestFactionPulse/);
  assert.match(indexHtml, /id="openWarCouncilModalBtn"/);
  assert.match(indexHtml, /id="warCouncilModalBackdrop"/);
  assert.match(indexHtml, /id="warCouncilModal"/);
  assert.match(indexHtml, /prefers-reduced-motion:reduce/);

  assert.match(gameHtml, /id="btnOpenWarCouncil"/);
  assert.match(gameHtml, /data-action="open-war-council"/);
  assert.match(gameCss, /@keyframes titleSigilSpectrumPulse/);
  assert.match(gameCss, /@keyframes crestFactionColorShift/);
  assert.match(gameCss, /\.wc-command-deck/);
  assert.match(titleCodex, /--faction-color:/);

  assert.match(uiModals, /data-testid="war-council-command-deck"/);
  assert.match(uiModals, /data-action="summon-vassal-commander"/);
  assert.match(uiModals, /data-action="issue-military-directive"/);
  assert.match(legacyWarEngine, /@deprecated/);
});
