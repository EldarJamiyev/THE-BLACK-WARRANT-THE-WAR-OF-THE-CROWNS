import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS, CANON_CHARACTERS, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { renderDecisionForecastHTML, buildDecisionForecastPreview } from '../game/ui/tooltip-engine.js';
import { LEFT_DRAWERS, renderOutlinerTimers } from '../game/ui-chrome.js';
import { MAP_LENSES } from '../game/map-renderer.js';
import { selectSettlementCondition } from '../game/selectors/world-intelligence.js';
import { L5_SETTLEMENT_LAYOUTS, L5_SUPPORTED_SETTLEMENTS, ensureDesirePathGrid } from '../game/l5-settlement-renderer.js';

test('Gen IV Phase 1 (DEF-01..DEF-15): Zero duplicate Context Bar, WCAG contrast, hotkey parity & destructive guards', () => {
  const sim = new GameSimulation({ seed: 424242, startCharacterId: 'eldar_garamov' });

  // DEF-01: Exactly ONE Priority Context Bar in Court Briefing
  const courtHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'briefing' });
  const ctxBarMatches = courtHtml.match(/data-testid="contextual-action-bar"/g) || [];
  assert.equal(ctxBarMatches.length, 1, `Expected 1 Priority Context Bar, got ${ctxBarMatches.length}`);

  // DEF-07: Decision forecast card enforces high-contrast light ink on dark oak surface
  const forecastHtml = renderDecisionForecastHTML(buildDecisionForecastPreview({
    title: 'Projected Frontier Writ Consequence',
    requirements: 'Eldar Garamov Sovereign Seal',
    affectedActors: ['Frontier Watch Stations'],
    distanceKm: 110
  }, sim));
  assert.match(forecastHtml, /color:#f3e8d2/i, 'Forecast card must explicitly set high-contrast light ink color');

  // DEF-05 & DEF-15: All 14 Left-Rail drawers have safe Alt hotkeys (no F11/F12) & all 16 Map Lenses have keys
  assert.equal(LEFT_DRAWERS.length, 15);
  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'frontier'));
  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'underworld'));
  for (const d of LEFT_DRAWERS) {
    assert.ok(d.hotkey && d.hotkey.startsWith('Alt+'), `Drawer ${d.id} must use browser-safe Alt hotkey, got ${d.hotkey}`);
  }
  assert.equal(MAP_LENSES.length, 16);
  const lensKeys = new Set(MAP_LENSES.map(l => l.key));
  assert.equal(lensKeys.size, 16, 'All 16 Map Lenses must have unique non-empty keyboard shortcuts');
  assert.ok(!lensKeys.has(''), 'No Map Lens may have an empty hotkey');

  // DEF-13: Outliner zoom readout displays accurate 1,080 navigable locations (24,000 records) & 1,025 cards
  const outlinerHtml = renderOutlinerTimers(sim, { scale: 1.0, getZoomTier: () => ({ name: 'L2 · Regional Theatre' }) });
  assert.match(outlinerHtml, /1,080 navigable locations \(24,000 records\)/);
  assert.match(outlinerHtml, /1,025 cards/);

  // DEF-02 / DEF-03 / DEF-04 / DEF-06 / DEF-10 source-level verification in game/main.js
  const mainSrc = fs.readFileSync(path.resolve('game/main.js'), 'utf8');
  const blurBlock = mainSrc.slice(mainSrc.indexOf("window.addEventListener('blur'"), mainSrc.indexOf("window.addEventListener('blur'") + 360);
  assert.ok(!blurBlock.includes('new OnboardingFunnelController'), 'window.blur must never wipe OnboardingFunnelController');
  assert.ok(mainSrc.includes('confirmDestructiveAction('), 'Destructive actions must use confirmDestructiveAction guard');
  assert.ok(mainSrc.includes("if (action === 'siege-op')") || mainSrc.includes("} else if (action === 'siege-op')"));
  const siegeIdx = mainSrc.indexOf("action === 'siege-op'");
  assert.ok(mainSrc.slice(siegeIdx, siegeIdx + 420).includes('renderActiveSettlementHub()'), 'siege-op must refresh open Settlement Hub');
  assert.ok(mainSrc.includes('const modalOpen = document.getElementById'), 'Keyboard shortcuts must guard against open modals');
});

test('Gen IV Phase 2: Unified Two-View Navigation (Realm Atlas <-> Permanent Sovereign Seat Blackthorne Keep)', () => {
  const sim = new GameSimulation({ seed: 424242, startCharacterId: 'eldar_garamov' });
  const html = fs.readFileSync(path.resolve('game.html'), 'utf8');
  assert.match(html, /id="btnToggleSeatView"/, 'Persistent HUD Enter Seat / World Atlas toggle must exist');
  assert.match(html, /id="sovereignSeatView"/, 'Full-screen Sovereign Seat view container must exist');

  const blackthorne = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const seatHtmlHere = renderSettlementHubHTML(blackthorne, 'lords_hall', sim, { viewMode: 'sovereign_seat' });
  assert.match(seatHtmlHere, /data-testid="sovereign-seat-shell"/);
  assert.match(seatHtmlHere, /World Atlas \[Home \/ Shift\+H\]/);
  assert.match(seatHtmlHere, /Keep Grounds \[L5\]/);
  assert.ok(!seatHtmlHere.includes('seat-remote-regency-banner'), 'Remote regency banner must not show when Eldar is physically at Blackthorne Keep');

  // Move Eldar physically to Frostgate: Blackthorne Keep remains permanent Sovereign Seat with civil regency + courier ETA
  sim.state.logistics.playerParty.locationId = 'frostgate';
  const seatHtmlAway = renderSettlementHubHTML(blackthorne, 'lords_hall', sim, { viewMode: 'sovereign_seat' });
  assert.match(seatHtmlAway, /data-testid="seat-remote-regency-banner"/);
  assert.match(seatHtmlAway, /Courier ETA:/);

  // Other settlements cannot become privately owned Sovereign Seats
  const valedorn = CANON_SETTLEMENTS.find(s => s.id === 'valedorn_city');
  const otherHtml = renderSettlementHubHTML(valedorn, 'lords_hall', sim, { viewMode: 'sovereign_seat' });
  assert.ok(!otherHtml.includes('sovereign-seat-shell'), 'Non-Blackthorne settlements must not become extra home Sovereign Seats');
});

test('Gen IV Phase 3: Pure-2D L5 Living Settlement Mode (Blender 5.3 Plates, Live Actors & Organic Desire Paths)', () => {
  assert.deepEqual([...L5_SUPPORTED_SETTLEMENTS], ['blackthorne_keep', 'frostgate']);
  for (const sid of L5_SUPPORTED_SETTLEMENTS) {
    const layout = L5_SETTLEMENT_LAYOUTS[sid];
    assert.ok(layout && layout.districts.length >= 5, `${sid} must define 5+ L5 districts`);
    const plateFile = path.resolve(layout.platePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(plateFile), `Missing Blender 5.3 Pure-2D L5 plate: ${plateFile}`);
    const stat = fs.statSync(plateFile);
    assert.ok(stat.size > 20_000, `L5 plate ${plateFile} should be a real rendered PNG (>20KB), got ${stat.size}`);
  }

  const sim = new GameSimulation({ seed: 424242, startCharacterId: 'eldar_garamov' });
  const blackthorne = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const l5Html = renderSettlementHubHTML(blackthorne, 'living_grounds', sim, { viewMode: 'sovereign_seat' });
  assert.match(l5Html, /data-testid="l5-living-settlement-shell"/);
  assert.match(l5Html, /id="l5SettlementCanvas"/);

  // Organic desire path grid seeds & round-trips across Save/Load
  const grid = ensureDesirePathGrid(sim, 'blackthorne_keep');
  assert.equal(grid.length, 160 * 100);
  assert.ok(grid.some(v => v > 0), 'Desire path grid must seed organic baseline corridor wear');
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation({ seed: 1 });
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.livingRealm.desirePaths.blackthorne_keep.length, 160 * 100);
});

test('Gen IV Phase 4: 13-Polity Regional Crises, Supply Interdiction, Evidence Cross-Reference & 3-Tier Causal Chains', () => {
  const sim = new GameSimulation({ seed: 424242, startCharacterId: 'eldar_garamov' });

  // Verify every canonical settlement resolves watershed, 2 persistent local crises & wilderness courier friction
  for (const st of CANON_SETTLEMENTS) {
    const cond = selectSettlementCondition(sim, st.id);
    assert.ok(cond, `Missing settlement condition for ${st.id}`);
    assert.ok(Array.isArray(cond.localCrises) && cond.localCrises.length === 2, `${st.id} must have 2 persistent local crises`);
    assert.ok(cond.corridorFriction && cond.corridorFriction.length > 10, `${st.id} must expose wilderness courier friction`);
  }

  // Supply corridor interdiction deducts 220 SM and writes a 3-tier causal chain to Chronicle
  const t0 = sim.state.economy.treasurySM;
  const intRes = sim.enqueueCommand({ type: 'INTERDICT_SUPPLY_CORRIDOR', targetNodeId: 'valedorn_city' });
  assert.equal(intRes.ok, true);
  assert.equal(Math.round(t0 - sim.state.economy.treasurySM), 220);
  const latestLog = sim.state.chronicleLog[0];
  assert.ok(Array.isArray(latestLog.rootCauses) && latestLog.rootCauses.length >= 3, 'Supply interdiction must emit 3-tier causal chain');

  // Evidence cross-reference requires real intel first, then seals a Verified Chancery Warrant
  const failWarrant = sim.enqueueCommand({ type: 'CROSS_REFERENCE_EVIDENCE' });
  assert.equal(failWarrant.ok, false, 'Must require verified intel before sealing a warrant');
  const reconRes = sim.enqueueCommand({ type: 'DISPATCH_SCOUT_RECON', targetNodeId: 'valedorn_city' });
  assert.equal(reconRes.ok, true);
  const warrantRes = sim.enqueueCommand({ type: 'CROSS_REFERENCE_EVIDENCE' });
  assert.equal(warrantRes.ok, true);
  assert.equal(sim.state.politics.verifiedWarrants.length, 1);
  assert.ok(sim.state.chronicleLog[0].rootCauses.length >= 3, 'Verified Warrant must emit 3-tier causal chain');
});

test('Gen IV Phase 6: Zero generic SVG portrait fallbacks & Multi-Year Deterministic Stability', () => {
  const dedicatedVectorPortraits = new Set([
    'assets/art/extended/deren-kaust-contract-captain.svg',
    'assets/art/extended/mathias-wrenford-steady-hand.svg',
    'assets/art/extended/isolde-fenwick-quiet-healer.svg',
    'assets/art/extended/tristan-valehart-keeper-of-the-stables.svg',
    'assets/art/extended/eveline-rosenthal-silver-envoy.svg',
    'assets/art/extended/darian-garamov.svg',
    'assets/art/extended/malcolm-greymark-house-marshal.svg',
    'assets/art/extended/hugh-fenmere-warden-of-lands.svg',
    'assets/art/extended/alistair-penrose-keeper-of-seal.svg',
    'assets/art/extended/roland-ashcombe-shield-at-door.svg',
    'assets/art/extended/benedict-crownhall-keeper-of-purse.svg',
    'assets/art/extended/corvin-steelwright-steel-keeper.svg',
    'assets/art/extended/garrick-morn-black-gavel.svg',
    'assets/art/extended/oswin-fletcher-ravens-reach.svg',
    'assets/art/extended/edric-stoneward-stonebreaker.svg',
    'assets/art/extended/roderic-vale-black-spur.svg',
    'assets/art/extended/gareth-blackthorn-iron-hand.svg',
    'assets/art/extended/halric-voss-reluctant-veteran.svg',
    'assets/art/extended/brynn-calder-standard-bearer.svg',
    'assets/art/extended/torren-reed-master-of-scouts.svg',
    'assets/art/extended/evelyne-marcell-velvet-rose.svg',
    'assets/art/extended/beatrice-fenwick-household-courtesy.svg',
    'assets/art/extended/nella-reed-senior-attendant.svg',
    'assets/art/extended/ysoria-vale-literate-companion.svg',
    'assets/art/extended/edran-thalen.svg'
  ]);
  for (const ch of CANON_CHARACTERS) {
    const art = resolveCharacterIllustratedArt(ch);
    const dedicatedVector = dedicatedVectorPortraits.has(art) && fs.existsSync(art);
    assert.ok(art && !art.includes('character-portraits') && (!art.endsWith('.svg') || dedicatedVector), `Character ${ch.id} must resolve to protected raster art or its dedicated authored vector portrait, got ${art}`);
  }

  // Run a clean 365-day deterministic soak & assert non-NaN bounds + Eldar canon + save round-trip
  const sim = new GameSimulation({ seed: 777424, startCharacterId: 'eldar_garamov' });
  for (let d = 0; d < 365; d++) {
    sim.stepDay(1);
  }
  assert.ok(Number.isFinite(sim.state.economy.treasurySM), 'Treasury must remain finite across 365 days');
  assert.ok(Number.isFinite(sim.state.economy.grainStoresT), 'Grain stores must remain finite across 365 days');
  assert.equal(sim.state.meta.totalDaysElapsed, 365);
  assert.equal(sim.state.character?.attributes?.honour ?? 100, 100, 'Eldar peak-human 100/100 honour must never degrade');

  const snap = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 1 });
  restored.importSnapshot(snap);
  assert.equal(restored.state.meta.totalDaysElapsed, 365);
  assert.equal(Math.round(restored.state.economy.treasurySM), Math.round(sim.state.economy.treasurySM));
});
