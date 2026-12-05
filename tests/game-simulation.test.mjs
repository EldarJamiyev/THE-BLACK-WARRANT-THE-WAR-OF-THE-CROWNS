import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ART_ASSETS,
  CANON_ANCHORS,
  STORY_CARDS,
  POLITIES,
  CANON_SETTLEMENTS,
  COMMODITIES
} from '../game/canon-data.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CHUNKS_X,
  CHUNKS_Y,
  TOTAL_LOCATIONS,
  generateWorldScaleManifest
} from '../game/world-scale-manifest.js';
import { ProvinceGraph, ROUTE_EDGES } from '../game/province-graph.js';
import {
  createInitialLogisticsState,
  orderBlackBannerMuster,
  tickLogisticsHourly,
  tickLogisticsDaily,
  switchOutfit,
  computeMarchSpeedKmDay
} from '../game/logistics.js';
import {
  createInitialEconomyState,
  getTotalDomainPopulation
} from '../game/economy.js';
import { GameSimulation } from '../game/engine-core.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';

test('1. Organized Artwork Manifest & 18 Local JPG Files Exist', () => {
  const manifest = JSON.parse(fs.readFileSync('assets/art/manifest.json', 'utf8'));
  const entries = [
    ...Object.values(manifest.characters || {}),
    ...Object.values(manifest.locations || {}),
    ...Object.values(manifest.factions || {})
  ];
  assert.equal(entries.length, 18, 'Expected exactly 18 organized JPG artworks');
  for (const item of entries) {
    assert.ok(fs.existsSync(item.path), `Missing artwork file: ${item.path}`);
    assert.ok(item.path.startsWith('assets/art/'), `Artwork must live inside assets/art/: ${item.path}`);
  }
  const assetPaths = [
    ...Object.values(ART_ASSETS.characters),
    ...Object.values(ART_ASSETS.locations),
    ...Object.values(ART_ASSETS.factions)
  ];
  assert.equal(assetPaths.length, 18);
  for (const rel of assetPaths) {
    const clean = rel.replace(/^\.\//, '');
    assert.ok(fs.existsSync(clean), `ART_ASSETS entry missing on disk: ${clean}`);
  }
});

test('2. Verified Canon Hard-Locks (Story Cards, Day 1 Start, Survey, POPs, Commodities)', () => {
  assert.equal(STORY_CARDS.length, 10, 'Exactly 10 canonical Story Cards');
  assert.equal(CANON_ANCHORS.domainAreaKm2, 18240);
  assert.equal(CANON_ANCHORS.domainFrontierKm, 565);
  assert.equal(CANON_ANCHORS.domainResidents, 31600);
  assert.equal(CANON_ANCHORS.blackBannerSworn, 1000);
  assert.equal(CANON_ANCHORS.electorRecognitionThreshold, 4);
  assert.equal(CANON_ANCHORS.electorTotal, 7);

  // Day 1 starts at Blackthorne Keep, NEVER automatically at Valedorn
  const sim = new GameSimulation();
  assert.equal(sim.state.logistics.playerParty.locationId, 'blackthorne_keep');
  const openingQuest = sim.state.quests.find(q => q.id === 'q_opening_couriers');
  assert.equal(openingQuest.status, 'active', 'Day 1 starts before Valedorn courier arrives');

  // Exact 31,600 POP sum across 10 strata
  const econ = createInitialEconomyState();
  assert.equal(econ.pops.length, 10);
  assert.equal(getTotalDomainPopulation(econ), 31600);
  assert.equal(econ.treasurySM, 38500);
  assert.equal(econ.grainStoresT, 1900);

  // 36 commodities (18 raw + 18 crafted)
  assert.equal(COMMODITIES.raw.length, 18);
  assert.equal(COMMODITIES.crafted.length, 18);

  // Seven living empires + Valedorn + Garamov Domain + eastern polities
  assert.ok(POLITIES.length >= 10);
  assert.ok(CANON_SETTLEMENTS.length >= 20);
});

test('3. 24,000-Location TypedArray World Manifest (< 5 MB RAM, 512 Spatial Chunks)', () => {
  const world = generateWorldScaleManifest(8420914);
  assert.equal(world.width, WORLD_WIDTH);
  assert.equal(world.height, WORLD_HEIGHT);
  assert.equal(world.totalLocations, TOTAL_LOCATIONS);
  assert.equal(world.totalLocations, 24000);
  assert.equal(world.chunks.length, CHUNKS_X * CHUNKS_Y);
  assert.equal(world.chunks.length, 512);
  assert.ok(world.estimatedBytes < 5_000_000, `Expected < 5 MB TypedArray RAM, got ${world.estimatedBytes}`);
  assert.equal(world.garamovSurvey.vertices.length, 121, '121 principal boundary pillars');
  assert.equal(world.garamovSurvey.watchStations.length, 31, '31 watch stations (11 signal towers + 20 seasonal posts)');
});

test('4. A* Route Graph Enforces Closed-Frontier Law & Sealed Widow\'s Notch Track', () => {
  const graph = new ProvinceGraph();

  // Unauthorized Garam Imperial force CANNOT route into Blackthorne Keep
  const blocked = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: false,
    forceViolation: false
  });
  assert.equal(blocked, null, 'Unauthorized foreign party must be blocked by Closed-Frontier Law');

  // Permitted envoy CAN route into Blackthorne Keep without violation
  const permitted = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: true,
    forceViolation: false
  });
  assert.ok(permitted && permitted.path.length >= 2);
  assert.equal(permitted.violatesClosedFrontier, false);

  // Forced incursion is flagged as a Closed-Frontier violation
  const incursion = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: false,
    forceViolation: true
  });
  assert.ok(incursion && incursion.path.length >= 2);
  assert.equal(incursion.violatesClosedFrontier, true);

  // Widow's Notch Track is permanently condemned/sealed
  const sealedEdges = ROUTE_EDGES.filter(e => e.sealed);
  assert.ok(sealedEdges.length >= 1, 'Condemned Widow\'s Notch Track must exist and be sealed');
});

test('5. Logistics: Black Banner 24h/72h/7d Muster Timers, March Physics & 3-Outfit Paper-Doll', () => {
  const logistics = createInitialLogisticsState();
  const economy = createInitialEconomyState();

  // 24h muster reaches 420 mobilized
  orderBlackBannerMuster(logistics, '24h');
  for (let h = 0; h < 24; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 420);

  // 72h muster reaches 650 mobilized
  orderBlackBannerMuster(logistics, '72h');
  for (let h = 0; h < 72; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 650);

  // 7d muster reaches 800 mobilized
  orderBlackBannerMuster(logistics, '7d');
  for (let h = 0; h < 168; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 800);

  // Daily consumption draws grain & fodder
  const grainBefore = economy.grainStoresT;
  tickLogisticsDaily(logistics, economy, true, true);
  assert.ok(economy.grainStoresT < grainBefore, 'Daily army tick must consume grain');

  // Winter mountain speed is slower than clear lowland speed
  const clearSpeed = computeMarchSpeedKmDay(logistics, false, false);
  const winterMtnSpeed = computeMarchSpeedKmDay(logistics, true, true);
  assert.ok(winterMtnSpeed < clearSpeed, 'Winter alpine march must be slower than clear lowland march');

  // 3-Outfit Paper-Doll switching
  switchOutfit(logistics, 'court_regalia');
  assert.equal(logistics.equipment.activeOutfit, 'court_regalia');
  switchOutfit(logistics, 'winter_cloak');
  assert.equal(logistics.equipment.activeOutfit, 'winter_cloak');
  switchOutfit(logistics, 'war_harness');
  assert.equal(logistics.equipment.activeOutfit, 'war_harness');
});

test('6. Pure-2D Tactical War-Table: Terrain, Orders & Encircled Starvation Debuff', () => {
  const battle = new TacticalBattleEngine({
    scenarioId: 'blackfen_bridge',
    playerStrength: 420,
    enemyEncircled: true
  });

  // Tile codes: 1 = deep_mud, 3 = stone_bridge
  let hasBridge = false;
  let hasMud = false;
  for (let i = 0; i < battle.terrain.length; i++) {
    if (battle.terrain[i] === 3) hasBridge = true;
    if (battle.terrain[i] === 1) hasMud = true;
  }
  assert.ok(hasBridge && hasMud, 'Blackfen Causeway must have stone bridge (3) and marsh mud (1) tiles');

  battle.startBattle();
  battle.selectDivision(1);
  battle.issueOrder('F5'); // Shieldwall
  battle.selectDivision(0);
  battle.issueOrder('F3'); // Charge

  // Run up to 120 simulated seconds at fixed 0.05s dt
  for (let i = 0; i < 2400 && battle.phase === 'active'; i++) {
    battle.step(0.05);
  }
  assert.ok(battle.phase === 'victory' || battle.phase === 'defeat', `Battle should resolve cleanly, got ${battle.phase}`);
  assert.equal(battle.phase, 'victory', 'Black Banner should decisively defeat an encircled force on Blackfen Causeway');
  assert.ok(battle.aftermath && typeof battle.aftermath.playerLosses === 'number');
});

test('7. Cognitive NPC Anti-Loop Topic Registry & Story Card #2 Confrontation', () => {
  const sim = new GameSimulation();
  const rp = new RoleplayEngine(sim);

  const parley = rp.openParley('aliya_jamiyeva');
  assert.equal(parley.availableTopics.length, 5);

  // Resolving a topic permanently removes it from availableTopics (anti-loop guarantee)
  const res = rp.resolveStanceChoice('aliya_jamiyeva', 'topic_compact', 'sovereign_law');
  assert.equal(res.remainingTopics.length, 4);
  assert.ok(!res.remainingTopics.some(t => t.id === 'topic_compact'));

  // Present Story Card #2 (Great Garamov Survey)
  const ev1 = rp.presentEvidenceCard('aliya_jamiyeva', 2);
  assert.ok(ev1 && !ev1.alreadyPresented);
  assert.ok(ev1.reply.includes('565-kilometre') || ev1.reply.includes('121-pillar'));

  // Duplicate presentation returns alreadyPresented: true instead of farming infinite standing
  const ev2 = rp.presentEvidenceCard('aliya_jamiyeva', 2);
  assert.equal(ev2.alreadyPresented, true);
});

test('8. Headless 365-Day Simulation Stress Test (8,760 Hourly Ticks + Snapshot Round-Trip)', () => {
  const sim = new GameSimulation({ seed: 8420914 });

  // Activate Aliya auto-grain & Cedric auto-patrol delegation
  sim.enqueueCommand({ type: 'TOGGLE_DELEGATION', key: 'aliyaAutoGrain', value: true });
  sim.enqueueCommand({ type: 'TOGGLE_DELEGATION', key: 'cedricAutoPatrol', value: true });
  sim.flushCommandQueue();

  // Run 365 full days (8,760 hourly ticks)
  for (let h = 0; h < 365 * 24; h++) {
    sim.stepHour();
  }

  assert.equal(sim.state.meta.totalDaysElapsed, 365, '365 full days elapsed');
  assert.ok(sim.state.chronicleLog.length > 5, 'Autonomous world events and couriers logged over 365 days');
  assert.ok(Number.isFinite(sim.state.economy.treasurySM), 'Treasury must remain finite');
  assert.ok(Number.isFinite(sim.state.economy.grainStoresT), 'Grain stores must remain finite');
  assert.ok(Number.isFinite(sim.state.morality.stress), 'Stress must remain finite');

  const totalPop = getTotalDomainPopulation(sim.state.economy);
  assert.ok(Number.isFinite(totalPop) && totalPop > 20000 && totalPop < 50000, `POPs stayed bounded: ${totalPop}`);

  // Snapshot export/import exact round-trip
  const exported = sim.exportSnapshot();
  const restored = new GameSimulation();
  restored.importSnapshot(exported);
  assert.equal(restored.state.meta.totalDaysElapsed, sim.state.meta.totalDaysElapsed);
  assert.equal(restored.state.economy.treasurySM, sim.state.economy.treasurySM);
  assert.equal(restored.state.chronicleLog.length, sim.state.chronicleLog.length);
});
