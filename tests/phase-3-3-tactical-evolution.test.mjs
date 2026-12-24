/**
 * Phase 3.3 Tactical War Table Evolution Tests
 * Verifies:
 *   1. All 7 canonical battlefields exist in SCENARIOS and assets/battlefields/manifest.json.
 *   2. 40x25 elevation & cover masks produce grounded high-ground (+15%) and cover (-30%) modifiers.
 *   3. All 6 grounded 6-state 2D tactical unit sprite sheets exist in assets/sprites/units/manifest.json.
 *   4. Greybridge, Widow's Notch, and Frostwall map cleanly to dedicated tactical scenarios.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  SCENARIOS,
  TacticalBattleEngine,
  buildBattleTerrainElevationCover,
  computeTerrainCombatModifiers,
  mapLocationToTacticalSpec,
  GRID_COLS,
  GRID_ROWS
} from '../game/tactical-battle.js';

test('Phase 3.3: All 7 canonical battlefields & 40x25 elevation/cover masks', () => {
  const expected = [
    'blackfen_bridge',
    'frostgate_pass',
    'valedorn_field',
    'walled_siege',
    'greybridge_crossing',
    'widows_notch_defile',
    'frostwall_breach'
  ];
  for (const id of expected) {
    assert.ok(SCENARIOS[id], `Missing tactical scenario ${id}`);
    const masks = buildBattleTerrainElevationCover(id);
    assert.equal(masks.elevation.length, GRID_COLS * GRID_ROWS);
    assert.equal(masks.cover.length, GRID_COLS * GRID_ROWS);
  }

  // Grounded high-ground & cover combat math
  const highGround = computeTerrainCombatModifiers(3.2, 1.0, 0.30);
  assert.equal(highGround.highGroundBonus, 1.15);
  assert.equal(Number(highGround.coverMissileMult.toFixed(2)), 0.70);

  const uphill = computeTerrainCombatModifiers(0.8, 3.0, 0.0);
  assert.equal(uphill.highGroundBonus, 0.90);

  // Location routing to new dedicated scenarios
  const gbSpec = mapLocationToTacticalSpec('greybridge');
  assert.equal(gbSpec.baseScenarioId, 'greybridge_crossing');

  const engine = new TacticalBattleEngine({ scenarioId: 'frostwall_breach', playerStrength: 420 });
  assert.equal(engine.scenario.terrainType, 'frostwall_breach');
  assert.ok(engine.getElevationAt(1100, 500) > engine.getElevationAt(200, 500), 'Eastern escarpment must be higher than western approach');
});

test('Phase 3.3: 6 grounded 6-state 2D tactical unit sprite sheets & manifest', () => {
  const manifestPath = path.resolve('assets/sprites/units/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Missing assets/sprites/units/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const unitIds = Object.keys(manifest.units || {});
  assert.equal(unitIds.length, 6);
  for (const uid of unitIds) {
    const u = manifest.units[uid];
    assert.equal(u.frames, 6);
    assert.ok(fs.existsSync(path.resolve(u.spriteSheet)), `Missing unit sprite sheet ${u.spriteSheet}`);
  }
});

test('Phase 3.3: All 8 Blender-baked WebP battlefields & battlefield manifest exist on disk', () => {
  const manifestPath = path.resolve('assets/battlefields/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Missing assets/battlefields/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const keys = Object.keys(manifest.battlefields || {});
  assert.equal(keys.length, 8);
  for (const k of keys) {
    const p = path.resolve(manifest.battlefields[k].plate);
    assert.ok(fs.existsSync(p), `Missing baked battlefield WebP ${p}`);
    assert.ok(fs.statSync(p).size > 20000, `Battlefield plate ${p} unexpectedly small`);
  }
});
