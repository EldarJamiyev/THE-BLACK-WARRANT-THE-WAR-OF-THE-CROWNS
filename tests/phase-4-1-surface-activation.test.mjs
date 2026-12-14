import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { UNIT_SPRITE_PATHS } from '../game/terrain-baker.js';
import {
  SCENARIOS,
  TacticalBattleEngine,
  computeTerrainCombatModifiers,
  resolveUnitSpriteArchetype,
  resolveUnitSpriteState
} from '../game/tactical-battle.js';
import { executeEmergencyGrainOrder, computeSupplyWarningTier } from '../game/economy.js';
import { GameSimulation } from '../game/engine-core.js';
import { renderTopAlertRibbon } from '../game/ui-chrome.js';
import { renderDrawerContent } from '../game/ui-drawers.js';
import { OnboardingFunnelController, DAWN_WATCH_BEATS } from '../game/onboarding.js';

const ROOT = process.cwd();

test('Phase 4.1.1 — All 6 unit sprite sheets exist on disk and map across all 6 combat states', () => {
  const keys = Object.keys(UNIT_SPRITE_PATHS);
  assert.equal(keys.length, 6);
  for (const rel of Object.values(UNIT_SPRITE_PATHS)) {
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing unit sprite sheet: ${rel}`);
  }
  assert.equal(resolveUnitSpriteArchetype({ side: 'player', type: 'heavy_infantry' }, 'black_banner'), 'black_banner');
  assert.equal(resolveUnitSpriteArchetype({ side: 'player', type: 'archers' }, 'black_banner'), 'domain_wardens');
  assert.equal(resolveUnitSpriteArchetype({ side: 'enemy', type: 'cavalry' }, 'avarran'), 'avarran_lancers');
  assert.equal(resolveUnitSpriteArchetype({ side: 'enemy', type: 'archers' }, 'steppe'), 'steppe_horse_archers');

  assert.equal(resolveUnitSpriteState({ x: 100, y: 100, targetX: 100, targetY: 100, men: 100, maxMen: 100 }).state, 'idle');
  assert.equal(resolveUnitSpriteState({ x: 100, y: 100, targetX: 200, targetY: 100, men: 100, maxMen: 100 }).state, 'march');
  assert.equal(resolveUnitSpriteState({ formation: 'shieldwall', men: 100, maxMen: 100 }).state, 'shieldwall');
  assert.equal(resolveUnitSpriteState({ attackCooldown: 0.7, men: 100, maxMen: 100 }).state, 'attack');
  assert.equal(resolveUnitSpriteState({ hitFlash: 0.2, men: 80, maxMen: 100 }).state, 'wounded');
  assert.equal(resolveUnitSpriteState({ routed: true, men: 40, maxMen: 100 }).state, 'routed');
});

test('Phase 4.1.1 — TacticalBattleEngine applies live terrain elevation/cover modifiers and supports all 10 battlefields', () => {
  assert.equal(Object.keys(SCENARIOS).length, 10);
  const modHigh = computeTerrainCombatModifiers(2.0, 1.0, 0.0);
  assert.equal(modHigh.highGroundBonus, 1.15);
  assert.equal(modHigh.meleeDamageMult, 1.15);
  assert.equal(modHigh.highGround, true);
  assert.equal(modHigh.coverActive, false);

  const modCover = computeTerrainCombatModifiers(1.0, 1.0, 0.30);
  assert.equal(modCover.coverMissileMult, 0.70);
  assert.equal(modCover.missileDamageMult, 0.70);
  assert.equal(modCover.coverActive, true);

  // Confirm live battle runs cleanly with unitSpriteLookup wired
  const battle = new TacticalBattleEngine({
    scenarioId: 'frostwall_breach',
    playerStrength: 420,
    unitSpriteLookup: () => null
  });
  assert.equal(battle.scenario.terrainType, 'frostwall_breach');
  battle.phase = 'active';
  battle.paused = false;
  for (let i = 0; i < 20; i++) battle.step(0.1);
  assert.ok(battle.elapsedSec > 1.5);
});

test('Phase 4.1.2 — 5-Beat Dawn Watch adaptive funnel advances cleanly across all 5 beats', () => {
  const funnel = new OnboardingFunnelController({ telemetry: { trackEvent() {} } });
  funnel.start();
  assert.equal(DAWN_WATCH_BEATS.length, 5);
  assert.equal(funnel.getCurrentBeat().id, 'survey_frontier');
  assert.equal(funnel.notifyPlayerAction('inspect_settlement_or_pan'), true);
  assert.equal(funnel.getCurrentBeat().id, 'audit_stores_muster');
  assert.equal(funnel.notifyPlayerAction('open_economy_or_military'), true);
  assert.equal(funnel.getCurrentBeat().id, 'household_counsel');
  assert.equal(funnel.notifyPlayerAction('open_parley'), true);
  assert.equal(funnel.getCurrentBeat().id, 'crossing_drill');
  assert.equal(funnel.notifyPlayerAction('open_battle_or_advance'), true);
  assert.equal(funnel.getCurrentBeat().id, 'seal_chronicle');
  assert.equal(funnel.notifyPlayerAction('quick_save'), true);
  assert.equal(funnel.finished, true);
});

test('Phase 4.1.3 — Emergency winter grain orders, Supply Warning banner, and Institutional Elector cards render cleanly', () => {
  const sim = new GameSimulation();
  sim.state.economy.grainStoresT = 80;
  sim.state.weather.isWinter = true;
  const warn = computeSupplyWarningTier(sim.state.economy, sim.state.logistics, true);
  assert.ok(['advisory_14d', 'alert_5d', 'attrition_0d'].includes(warn.tier), `Expected warning tier, got ${warn.tier}`);

  const ribbonHtml = renderTopAlertRibbon(sim);
  assert.ok(ribbonHtml.includes('Supply '), 'Top alert ribbon should surface supply warning tier');

  const tradeHtml = renderDrawerContent('trade', sim, [], {});
  assert.ok(tradeHtml.includes('data-testid="supply-warning-banner"'));
  assert.ok(tradeHtml.includes('Frostgate Exchange Charter'));
  assert.ok(tradeHtml.includes('Elsbeth River Barge'));
  assert.ok(tradeHtml.includes('Winter Herd Culling'));

  const dipHtml = renderDrawerContent('diplomacy', sim, [], {});
  const cardMatches = dipHtml.match(/data-testid="elector-institutional-card"/g) || [];
  assert.equal(cardMatches.length, 7, 'Diplomacy drawer should render all 7 institutional Elector cards');

  const cullRes = executeEmergencyGrainOrder(sim.state.economy, 'winter_herd_culling', sim.state);
  assert.equal(cullRes.ok, true);
  assert.ok(sim.state.economy.grainStoresT > 80);

  const beforePending = sim.state.economy.pendingGrainImportsT || 0;
  sim.executeCommand({ type: 'EMERGENCY_GRAIN_PROCUREMENT', mode: 'frostgate_exchange' });
  assert.ok((sim.state.economy.pendingGrainImportsT || 0) > beforePending);
});
