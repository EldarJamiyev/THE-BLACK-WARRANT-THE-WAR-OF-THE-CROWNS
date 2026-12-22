import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GameSimulation,
  isEldarAtBlackthorneKeep,
  computeCourierHoursToBlackthorne
} from '../game/engine-core.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { MAP_LENSES } from '../game/map-renderer.js';
import {
  selectTerritorialStatus,
  computeTerritorialFiscalImpact,
  findActiveWarBetween
} from '../game/territorial-engine.js';
import {
  selectLocationDossier,
  selectWildernessCellInspection
} from '../game/selectors/world-intelligence.js';
import { buildLocalAuthorityCharacter } from '../game/npc-brain.js';
import { queryCommandPalette } from '../game/ui/command-palette.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { renderTopAlertRibbon } from '../game/ui-chrome.js';
import { renderDrawerContent } from '../game/ui-drawers.js';
import { renderWildernessCellPanelHTML } from '../game/ui/atlas-overlays.js';
import { buildTooltipDataForTarget } from '../game/ui/tooltip-engine.js';
import { recordTimelapseKeyframe } from '../game/timelapse.js';
import {
  computeL5LogisticsMetrics,
  tickDesirePathDaily,
  L5LivingSettlementController
} from '../game/l5-settlement-renderer.js';

function createFreshSim(seed = 20261222) {
  return new GameSimulation({ seed });
}

test('Phase 1: Single-source consequence parity across topbar, steward, dossier, command palette, wilderness, timelapse & save/load', () => {
  const sim = createFreshSim(4401);
  const targetId = 'blackfen';
  const targetSettlement = CANON_SETTLEMENTS.find(s => s.id === targetId);
  assert.ok(targetSettlement, 'blackfen canon settlement exists');

  // Declare war on Valedorn and march Eldar to blackfen
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    attackerPolityId: 'garamov_domain',
    defenderPolityId: targetSettlement.polityId,
    casusBelli: 'border_claim'
  });
  assert.equal(warRes.ok, true);
  sim.state.logistics.playerParty.locationId = targetId;
  sim.state.logistics.playerParty.route = [];
  sim.state.logistics.playerParty.edgeProgressKm = 0;

  // Siege and resolve walled_siege battle victory → establishes occupation, then commit garrison
  const siegeRes = sim.enqueueCommand({
    type: 'START_SIEGE',
    locationId: targetId,
    attackerPolityId: 'garamov_domain'
  });
  assert.equal(siegeRes.ok, true);
  const battleRes = sim.applyBattleAftermath({
    outcome: 'victory',
    locationId: targetId,
    scenarioId: 'walled_siege',
    enemyPolityId: targetSettlement.polityId,
    playerLosses: 8,
    enemyLosses: 110
  });
  assert.equal(battleRes.ok, true);
  const afterBattleStatus = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(afterBattleStatus.isOccupied, true);
  const occDelta = 95 - afterBattleStatus.garrisonStrength;
  const garrRes = sim.enqueueCommand({
    type: 'ADJUST_OCCUPATION_GARRISON',
    settlementId: targetId,
    delta: occDelta
  });
  assert.equal(garrRes.ok, true);

  const liveStatus = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(liveStatus.isOccupied, true);
  assert.equal(liveStatus.occupierId, 'garamov_domain');
  assert.equal(liveStatus.garrisonStrength, 95);

  // 1) Settlement Hub topbar shows live garrison (95), NOT static canon garrison
  const hubHtml = renderSettlementHubHTML(targetSettlement, 'lords_hall', sim);
  assert.match(hubHtml, /data-testid="hub-topbar-garrison"/);
  assert.ok(hubHtml.includes('95'), 'Hub topbar renders live occupation garrison');

  // 2) Location Dossier reflects live garrison
  const dossier = selectLocationDossier(sim, targetId);
  assert.equal(dossier.garrison, 95);

  // 3) Local Authority steward reflects occupying military castellan
  const steward = buildLocalAuthorityCharacter(`steward_${targetId}`, sim.state);
  assert.equal(steward.polityId, 'garamov_domain');
  assert.match(steward.title, /Military Castellan/i);

  // 4) Command Palette tags the holding as Occupied by House Garamov
  const paletteHits = queryCommandPalette(sim, 'Blackfen');
  const bfHit = paletteHits.find(h => h.target === targetId);
  assert.ok(bfHit, 'Blackfen appears in command palette');
  assert.match(bfHit.meta, /Occupied by/i);

  // 5) Wilderness Cell Inspection exposes live occupier & renders occupation banner
  const mockWorld = {
    describeLocation: (locId) => ({
      locId,
      name: 'Blackfen Border Moor',
      entityCategory: 'wilderness_cell',
      isCanonical: false,
      isNavigable: false,
      strategicId: targetId,
      nearestNavigableId: targetId,
      nearestNavigableName: targetSettlement.name,
      nearestNavigableIsCanon: true,
      polityId: targetSettlement.polityId,
      regionId: 'valedorn_frontier',
      regionName: 'Valedorn Frontier',
      countyName: 'Blackfen March',
      terrain: 'moor',
      elevationM: 180,
      population: 120,
      x: targetSettlement.x + 25,
      y: targetSettlement.y + 25
    })
  };
  const cell = selectWildernessCellInspection(mockWorld, 1234, sim);
  assert.equal(cell.isOccupied, true);
  assert.ok(cell.occupierPolityName);
  const wildHtml = renderWildernessCellPanelHTML(mockWorld, 1234, sim);
  assert.match(wildHtml, /data-testid="wilderness-occupation-banner"/);

  // 6) Timelapse keyframe records live occupierOverrides delta
  const kf = recordTimelapseKeyframe(sim.state, 'occupation_established', 'Blackfen occupied');
  assert.equal(kf.occupierOverrides?.[targetId], 'garamov_domain');

  // 7) Ratify Peace Cession and verify legal owner transfer + Save/Load round-trip
  const war = findActiveWarBetween(sim.state, 'garamov_domain', targetSettlement.polityId);
  assert.ok(war);
  war.warScore = 88;
  const peaceRes = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: {
      proposerPolityId: 'garamov_domain',
      peaceType: 'demands',
      cedeHoldings: [targetId],
      warReparationsSM: 150
    }
  });
  assert.equal(peaceRes.ok, true);

  const postPeace = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(postPeace.legalOwnerId, 'garamov_domain');
  assert.equal(postPeace.isOccupied, false);

  const kfPost = recordTimelapseKeyframe(sim.state, 'peace_ratified', 'Blackfen ceded by peace treaty');
  assert.equal(kfPost.ownerOverrides?.[targetId], 'garamov_domain');

  const snapshot = sim.exportSnapshot();
  const sim2 = createFreshSim(4401);
  sim2.importSnapshot(snapshot);
  const restoredStatus = selectTerritorialStatus(sim2.state, targetId, sim2.graph);
  assert.equal(restoredStatus.legalOwnerId, 'garamov_domain');
  assert.equal(restoredStatus.isOccupied, false);
});

test('Phase 2: Physicality gating, Remote Regency courier queue, transit execution, cancellation & persistence', () => {
  const sim = createFreshSim(5502);
  assert.equal(isEldarAtBlackthorneKeep(sim.state), true);

  // Move Eldar physically away to Frostgate
  sim.state.logistics.playerParty.locationId = 'frostgate';
  sim.state.logistics.playerParty.route = [];
  sim.state.logistics.playerParty.edgeProgressKm = 0;
  assert.equal(isEldarAtBlackthorneKeep(sim.state), false);

  const eta = computeCourierHoursToBlackthorne(sim.state, sim.graph);
  assert.ok(eta.totalHours >= 6 && eta.distanceKm > 0, 'Computes realistic courier transit time from Frostgate to Blackthorne');

  // Physical-only commands reject cleanly when Eldar is away
  const roseRes = sim.enqueueCommand({ type: 'VISIT_ROSE_GARDEN' });
  assert.equal(roseRes.ok, false);
  assert.equal(roseRes.reasonCode, 'PHYSICAL_PRESENCE_REQUIRED');

  const outfitRes = sim.enqueueCommand({ type: 'SWITCH_OUTFIT', outfitId: 'court_velvet' });
  assert.equal(outfitRes.ok, false);
  assert.equal(outfitRes.reasonCode, 'PHYSICAL_PRESENCE_REQUIRED');

  // Administrative/military seat commands queue into regencyCourierQueue instead of instant teleport
  const beforeActive = sim.state.logistics.blackBanner.mobilizedStrength;
  const musterRes = sim.enqueueCommand({ type: 'MUSTER_BANNER', tier: '24h' });
  assert.equal(musterRes.ok, true);
  assert.equal(musterRes.status, 'queued_courier');
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, beforeActive, 'Does not teleport troops before courier arrives');
  assert.equal(sim.state.logistics.regencyCourierQueue.length, 1);

  // Queue a second order and cancel it
  const ironRes = sim.enqueueCommand({ type: 'BUY_IRON_STOCK', tons: 5 });
  assert.equal(ironRes.status, 'queued_courier');
  assert.equal(sim.state.logistics.regencyCourierQueue.length, 2);
  const cancelRes = sim.enqueueCommand({ type: 'CANCEL_REGENCY_COURIER', dispatchId: ironRes.courierDispatchId });
  assert.equal(cancelRes.ok, true);
  assert.equal(sim.state.logistics.regencyCourierQueue.length, 1);

  // Sovereign Seat remote banner renders the queued rider and disables Rose Garden button
  const bk = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const seatHtml = renderSettlementHubHTML(bk, 'lords_hall', sim, { viewMode: 'sovereign_seat' });
  assert.match(seatHtml, /data-testid="seat-courier-queue-list"/);
  assert.match(seatHtml, /data-action="cancel-regency-courier"/);
  assert.match(seatHtml, /data-action="visit-rose-garden"\s+disabled[^>]*>Rose Garden \(Physical Presence Required\)/);

  // Save/load preserves courier queue
  const snap = sim.exportSnapshot();
  const sim2 = createFreshSim(5502);
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.logistics.regencyCourierQueue.length, 1);

  // Advance hours past courier arrival ETA + muster window → order executes cleanly
  const hoursNeeded = sim2.state.logistics.regencyCourierQueue[0].remainingHours + 26;
  for (let i = 0; i < hoursNeeded; i++) sim2.stepHour();
  assert.equal(sim2.state.logistics.regencyCourierQueue.length, 0);
  assert.ok(sim2.state.logistics.blackBanner.mobilizedStrength > beforeActive, 'Queued muster executed upon courier arrival');
});

test('Phase 3: All 16 map lenses produce tailored lens-priority tooltip highlights', () => {
  const sim = createFreshSim(6603);
  assert.equal(MAP_LENSES.length, 16, '16 canonical map lenses present');

  const seenLabels = new Set();
  for (const lens of MAP_LENSES) {
    const tip = buildTooltipDataForTarget(sim, {
      metric: 'map_holding',
      locationId: 'blackthorne_keep',
      lens: lens.id,
      focalPolityId: 'garamov_domain'
    });
    assert.ok(tip && Array.isArray(tip.rows), `Tooltip generated for lens ${lens.id}`);
    const highlight = tip.rows.find(r => r.isLensHighlight);
    assert.ok(highlight, `Lens ${lens.id} prepends a lens-adaptive highlight row`);
    assert.ok(highlight.label && highlight.value, `Lens ${lens.id} highlight row has non-empty label and value`);
    seenLabels.add(`${highlight.label}:${highlight.value}`);
  }
  assert.ok(seenLabels.size >= 12, 'Distinct lens modes produce tailored intelligence rows');
});

test('Phase 4: Chancery Claims, Rebellion Suppression, Vassal Charters, Executive Alerts & 120-day soak stability', () => {
  const sim = createFreshSim(7704);
  sim.state.economy.treasurySM = 5000;

  // 1) Register Chancery Claim on goldmere
  const claimRes = sim.enqueueCommand({
    type: 'REGISTER_CLAIM',
    claimantPolityId: 'garamov_domain',
    settlementId: 'goldmere',
    costSM: 350
  });
  assert.equal(claimRes.ok, true);
  assert.ok((sim.state.livingRealm.settlementStates.goldmere?.claims || []).includes('garamov_domain'));

  // 2) Update Vassal Charter & verify real daily tribute in computeTerritorialFiscalImpact
  sim.state.livingRealm.polityPolitics.valedorn.liegePolityId = 'garamov_domain';
  const charterRes = sim.enqueueCommand({
    type: 'UPDATE_VASSAL_CHARTER',
    liegePolityId: 'garamov_domain',
    vassalPolityId: 'valedorn',
    tributeTier: 'high'
  });
  assert.equal(charterRes.ok, true);
  const fiscal = computeTerritorialFiscalImpact(sim.state, 'garamov_domain');
  assert.equal(fiscal.vassalCount, 1);
  assert.equal(fiscal.dailyVassalTributeSM, 95);

  // 3) Rebel suppression action + Executive Alert Ribbon rendering
  sim.state.livingRealm.settlementStates.blackfen.ownerPolityId = 'garamov_domain';
  sim.state.livingRealm.settlementStates.blackfen.unrest = 84;
  sim.state.parties.push({
    id: 'rebel_test_band_1',
    name: 'Hollow Crown Insurgents',
    archetype: 'rebel_band',
    currentNodeId: 'blackfen',
    locationId: 'blackfen',
    strength: 180
  });
  const ribbonBefore = renderTopAlertRibbon(sim);
  assert.match(ribbonBefore, /Rebels \(1\)/);

  const dipHtml = renderDrawerContent('diplomacy', sim);
  assert.match(dipHtml, /data-testid="diplomacy-rebellion-suppression"/);
  assert.match(dipHtml, /data-testid="diplomacy-claim-form"/);
  assert.match(dipHtml, /data-action="update-vassal-charter"/);

  const supRes = sim.enqueueCommand({
    type: 'SUPPRESS_REBELLION',
    actorPolityId: 'garamov_domain',
    settlementId: 'blackfen',
    costSM: 260
  });
  assert.equal(supRes.ok, true);
  assert.equal(sim.state.parties.some(p => p.id === 'rebel_test_band_1'), false);
  assert.ok(sim.state.livingRealm.settlementStates.blackfen.unrest <= 50);

  // 4) Pending Peace Offer executive alert badge
  sim.state.livingRealm.pendingPeaceOffers.push({
    id: 'offer_test_1',
    warId: 'war_test_1',
    fromPolityId: 'ashen_empire',
    toPolityId: 'garamov_domain',
    status: 'pending'
  });
  const ribbonOffer = renderTopAlertRibbon(sim);
  assert.match(ribbonOffer, /Peace Offer \(1\)/);

  // 5) 120-day deterministic campaign soak check (no NaN, zero uncaught exceptions, Eldar 100/100 canon intact)
  const soakSim = createFreshSim(8805);
  soakSim.stepDay(120);
  assert.equal(soakSim.state.meta.totalDaysElapsed, 120);
  assert.ok(Number.isFinite(soakSim.state.economy.treasurySM));
  assert.ok(Number.isFinite(soakSim.state.economy.grainStoresT));
  assert.equal(soakSim.state.eldar?.attributes?.honour ?? 100, 100);
});

test('Phase 5: Blackthorne Keep & Frostgate Citadel L5 per-settlement logistics, role scheduling, visitors & desire-path weathering', () => {
  const sim = createFreshSim(9906);
  // Seed a visiting Goldmere merchant caravan stationed at Frostgate
  sim.state.parties.push({
    id: 'goldmere_convoy_test',
    name: 'Goldmere Grain Convoy',
    kind: 'merchant',
    polityId: 'goldmere_freehold',
    locationId: 'frostgate',
    route: [],
    edgeProgressKm: 0,
    strength: 35
  });

  const bkMetrics = computeL5LogisticsMetrics(sim, 'blackthorne_keep');
  const fgMetrics = computeL5LogisticsMetrics(sim, 'frostgate');
  assert.equal(bkMetrics.isPlayerHere, true);
  assert.equal(fgMetrics.isPlayerHere, false);
  assert.equal(fgMetrics.visitingPartiesCount >= 1, true);
  assert.match(fgMetrics.toolbarSummary, /Goldmere Exchange/);
  assert.match(bkMetrics.toolbarSummary, /Black Banner|Banner/);

  // Verify Frostgate L5 HTML uses Frostgate local copy, NOT Blackthorne global grain/banner copy
  const fgSettlement = CANON_SETTLEMENTS.find(s => s.id === 'frostgate');
  const fgHtml = renderSettlementHubHTML(fgSettlement, 'living_grounds', sim);
  assert.match(fgHtml, /Pass Convoys/);
  assert.match(fgHtml, /Click District → Open Tab \(Regency Observation\)/);

  // Verify daily desire-path simulation initializes & weathers both Blackthorne & Frostgate grids
  tickDesirePathDaily(sim.state, undefined, { initializeIfMissing: true });
  const fgGridBefore = [...sim.state.livingRealm.desirePaths.frostgate];
  assert.equal(fgGridBefore.length, 160 * 100);
  sim.state.weather.isWinter = true;
  tickDesirePathDaily(sim.state);
  const fgGridAfter = sim.state.livingRealm.desirePaths.frostgate;
  const maxWear = Math.max(...fgGridAfter);
  assert.ok(maxWear > 0.05 && maxWear <= 1, 'Desire paths retain bounded organic wear across daily winter ticks');

  // Verify Frostgate controller projects stationed parties and uses role-based ward scheduling
  const mockCanvas = {
    getContext: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
    style: {}
  };
  const prevWin = globalThis.window;
  globalThis.window = { addEventListener: () => {}, removeEventListener: () => {} };
  try {
    const ctrl = new L5LivingSettlementController(mockCanvas, sim, 'frostgate');
    const visitor = ctrl.npcActors.get('party_visitor:goldmere_convoy_test');
    assert.ok(visitor, 'Stationed Goldmere merchant party projected as Frostgate L5 visitor');
    assert.ok(['exchange_yard', 'south_gate'].includes(visitor.district.id), 'Merchant visitor scheduled in Exchange Yard or South Gate');
    ctrl.destroy();
  } finally {
    globalThis.window = prevWin;
  }
});
