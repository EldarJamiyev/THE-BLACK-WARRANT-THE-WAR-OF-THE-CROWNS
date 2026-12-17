import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { POLITIES } from '../game/canon-data.js';
import {
  compareRealms,
  resolveGeographicAreaKm2,
  resolveTreasuryRevenue
} from '../game/faction-dossier-utils.js';
import { saveGameSlot, loadLatestAutosave } from '../game/storage.js';
import { GameSimulation } from '../game/engine-core.js';

const ROOT = process.cwd();
const byId = new Map(POLITIES.map((p) => [p.id, p]));

function createMockLocalStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(k); },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    get length() { return map.size; },
    _raw: map
  };
}

test('resolveGeographicAreaKm2 & resolveTreasuryRevenue preserve canonical Garamov Domain and Seven Empires benchmarks', () => {
  const domain = byId.get('garamov_domain');
  const ashen = byId.get('ashen');
  const steppe = byId.get('steppe');
  const ordel = byId.get('ordel');

  assert.equal(resolveGeographicAreaKm2(domain), 18240, 'Garamov Domain area must remain canonical 18,240 km²');
  assert.equal(resolveGeographicAreaKm2(ashen), 500000);
  assert.equal(resolveGeographicAreaKm2(steppe), 650000);

  const domainFiscal = resolveTreasuryRevenue(domain);
  const ashenFiscal = resolveTreasuryRevenue(ashen);
  const ordelFiscal = resolveTreasuryRevenue(ordel);

  assert.equal(domainFiscal.treasurySM, 38500);
  assert.ok(domainFiscal.annualRevenueSM > 0 && domainFiscal.monthlyRevenueSM > 0);
  assert.ok(ashenFiscal.annualRevenueSM > ordelFiscal.annualRevenueSM, 'Ashen Empire annual revenue exceeds Ordel');
  assert.ok(ordelFiscal.annualRevenueSM > domainFiscal.annualRevenueSM, 'Ordel River Empire annual revenue exceeds compact Garamov Domain');
});

test('compareRealms computes standing troops, treasury revenue, and geographic area deltas & leaders across any two empires', () => {
  const ashen = byId.get('ashen');
  const steppe = byId.get('steppe');
  const cmp = compareRealms(ashen, steppe);

  assert.ok(cmp);
  assert.equal(cmp.sameRealm, false);
  assert.equal(cmp.metrics.length, 3);

  const troops = cmp.metrics.find((m) => m.id === 'standing_troops');
  const revenue = cmp.metrics.find((m) => m.id === 'treasury_revenue');
  const area = cmp.metrics.find((m) => m.id === 'geographic_area');

  assert.equal(troops.leftValue, 46000);
  assert.equal(troops.rightValue, 19000);
  assert.equal(troops.leader, 'left');
  assert.equal(troops.absDelta, 27000);
  assert.equal(troops.leftPct, 100);
  assert.ok(troops.rightPct > 0 && troops.rightPct < 100);

  assert.equal(revenue.leader, 'left');
  assert.ok(revenue.leftValue > revenue.rightValue);
  assert.ok(revenue.leftReserveSM === 680000 && revenue.rightReserveSM === 310000);

  assert.equal(area.leftValue, 500000);
  assert.equal(area.rightValue, 650000);
  assert.equal(area.leader, 'right', 'Eastern Steppe Empire leads Ashen Empire in geographic area');
  assert.equal(area.absDelta, 150000);

  assert.deepEqual(cmp.leftLeads, ['Standing Troops', 'Treasury Revenue']);
  assert.deepEqual(cmp.rightLeads, ['Geographic Area']);
});

test('compareRealms handles same-realm parity cleanly and preserves symmetry when swapped', () => {
  const garam = byId.get('garam');
  const valedorn = byId.get('valedorn');

  const same = compareRealms(garam, garam);
  assert.equal(same.sameRealm, true);
  for (const m of same.metrics) {
    assert.equal(m.leader, 'tie');
    assert.equal(m.delta, 0);
  }

  const ab = compareRealms(garam, valedorn);
  const ba = compareRealms(valedorn, garam);
  for (let i = 0; i < ab.metrics.length; i++) {
    assert.equal(ab.metrics[i].delta, -ba.metrics[i].delta);
    assert.equal(ab.metrics[i].absDelta, ba.metrics[i].absDelta);
  }
});

test('loadLatestAutosave restores latest campaign autosave state from localStorage and rejects corruption cleanly', async () => {
  const store = createMockLocalStorage();

  // Empty localStorage returns null
  const empty = await loadLatestAutosave(store);
  assert.equal(empty, null);

  // Save Day 1 state with distinctive treasury & day marker
  const sim = new GameSimulation({ seed: 424242 });
  sim.state.meta.totalDaysElapsed = 4;
  sim.state.economy.treasurySM = 41250;
  const saved = await saveGameSlot('autosave', 'Autosave · Day 5', sim.exportSnapshot(), store);
  assert.equal(saved.ok, true);
  assert.equal(saved.backend, 'localStorage');
  assert.ok(store.getItem('bw_save_autosave'), 'Autosave must be stored under bw_save_autosave in localStorage');

  // Mutate simulation away from saved state, then restore via loadLatestAutosave
  sim.state.meta.totalDaysElapsed = 12;
  sim.state.economy.treasurySM = 1000;

  const loaded = await loadLatestAutosave(store);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.backend, 'localStorage');
  sim.importSnapshot(loaded.data);
  assert.equal(sim.state.meta.totalDaysElapsed, 4, 'Quick Load restores saved campaign day');
  assert.equal(Math.round(sim.state.economy.treasurySM), 41250, 'Quick Load restores saved treasury');

  // Corrupt JSON fails cleanly without throwing
  store.setItem('bw_save_autosave', '{bad_json');
  const corrupt = await loadLatestAutosave(store);
  assert.equal(corrupt.ok, false);
  assert.equal(corrupt.corrupt, true);
});

test('UI wiring exposes Side-by-Side Realm Comparison in faction modal and Quick Load beside Quick Save', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const gameHtml = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(ROOT, 'game/main.js'), 'utf8');
  const paletteJs = fs.readFileSync(path.join(ROOT, 'game/ui/command-palette.js'), 'utf8');

  assert.ok(indexHtml.includes('id="toggleCompareRealmsBtn"'), 'Faction modal must expose #toggleCompareRealmsBtn');
  assert.ok(indexHtml.includes('id="compareLeftSelect"'), 'Comparison view must expose #compareLeftSelect');
  assert.ok(indexHtml.includes('id="compareRightSelect"'), 'Comparison view must expose #compareRightSelect');
  assert.ok(indexHtml.includes('id="swapCompareRealmsBtn"'), 'Comparison view must expose #swapCompareRealmsBtn');
  assert.ok(indexHtml.includes('id="quickLoadBtn"'), 'Landing page must expose #quickLoadBtn beside #quickSaveBtn');
  assert.ok(
    indexHtml.indexOf('id="quickSaveBtn"') < indexHtml.indexOf('id="quickLoadBtn"'),
    '#quickLoadBtn must sit directly beside #quickSaveBtn'
  );

  assert.ok(gameHtml.includes('id="btnQuickLoad"'), 'Campaign topbar must expose #btnQuickLoad beside #btnQuickSave');
  assert.ok(
    gameHtml.indexOf('id="btnQuickSave"') < gameHtml.indexOf('id="btnQuickLoad"'),
    '#btnQuickLoad must sit directly beside #btnQuickSave'
  );
  assert.ok(mainJs.includes('async quickLoad()'), 'BlackWarrantApp must implement async quickLoad()');
  assert.ok(mainJs.includes("params.get('quickload') === '1'"), 'game.html must honor ?quickload=1 restore parameter');
  assert.ok(mainJs.includes("e.key === 'F9'"), 'F9 hotkey must invoke quickLoad()');
  assert.ok(paletteJs.includes("action: 'quick-load'"), 'Command palette must expose Quick Load action');
});
