import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, isDeceasedHistoricalCharacter } from '../game/npc-dossiers.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { evaluateProactiveAudiences } from '../game/living-realm.js';
import { synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import {
  selectSettlementPresence,
  selectSettlementCondition,
  selectCourierAndIntelligenceLedger,
  selectContextualActionBar,
  selectCharacterDossier
} from '../game/selectors/world-intelligence.js';
import { renderSettlementHubHTML, renderDialogueStageHTML } from '../game/ui-modals.js';
import { buildCrownCrisisLedgerModel, renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
import { renderWorldChronicleDrawerHTML } from '../game/ui/world-chronicle.js';
import { evaluateGreatGatheringBargains } from '../game/war-council-engine.js';
import {
  SCENARIOS,
  TERRAIN_TO_SCENARIO_ID,
  OFFICER_BATTLEFIELD_COMMANDS,
  UNIT_ARCHETYPE_DOCTRINES,
  TacticalBattleEngine,
  mapLocationToTacticalSpec
} from '../game/tactical-battle.js';
import { GUIDED_FIRST_WEEK_BRIEFINGS, getGuidedFirstWeekBriefing } from '../game/onboarding.js';
import { buildDecisionForecastPreview, renderDecisionForecastHTML } from '../game/ui/tooltip-engine.js';
import { TelemetryCollector, TELEMETRY_EVENTS } from '../game/telemetry.js';

test('Phase 0 — Canonical scale copy accurately reports 1,080 navigable locations (24,000 spatial records)', () => {
  const html = fs.readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  assert.match(html, /1,080 NAVIGABLE LOCATIONS \(24,000 SPATIAL RECORDS\)/);
  assert.doesNotMatch(html, /&middot;\s*24,000 LOCATIONS\s*&middot;/);
});

test('Phase 1 — Universal Character Presence: 14 Day-1 Blackthorne figures, 120/120 inhabited seats, dynamic travel & local stewards', () => {
  const sim = new GameSimulation({ seed: 20261215 });

  // Blackthorne Keep surfaces all 14 Day-1 living figures
  const btPresence = selectSettlementPresence(sim, 'blackthorne_keep');
  assert.equal(btPresence.totalPresentCount, 14);
  for (const id of [
    'eldar_garamov', 'aliya_jamiyeva', 'vane_garamov', 'cedric_ravenshield',
    'serella_garamov', 'cassian_garamov', 'garran_holt', 'lucien_veyne',
    'odran_voss', 'kael_draven', 'aldwin_crowe', 'ysabet_marlowe',
    'mistress_elowen', 'seraphine_ashford'
  ]) {
    assert.ok(btPresence.present.some(p => p.id === id), `Blackthorne Keep must present ${id}`);
  }
  const btHtml = renderSettlementHubHTML(CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep'), 'lords_hall', sim);
  assert.match(btHtml, /14 Figures at Blackthorne Keep/);
  assert.match(btHtml, /Lord Lucien Veyne/);
  assert.match(btHtml, /Master Odran Voss/);
  assert.match(btHtml, /Vane Garamov/);

  // Valedorn includes Evelia Rosethorne and keeps deceased monarchs out of living hall
  const valPresence = selectSettlementPresence(sim, 'valedorn_city');
  assert.ok(valPresence.present.some(p => p.id === 'evelia_rosethorne'));
  assert.ok(!valPresence.present.some(p => p.id === 'aldric_iii' || p.id === 'marielle_valemont'));
  assert.equal(valPresence.memorials.length, 2);

  // Every single canonical settlement (120/120) has >= 1 interactive living figure
  const emptySeats = CANON_SETTLEMENTS.filter(s => selectSettlementPresence(sim, s.id).totalPresentCount === 0);
  assert.equal(emptySeats.length, 0);

  // Every living canonical NPC + Vane Garamov appears in a canonical seat on Day 1
  const placed = new Set();
  for (const s of CANON_SETTLEMENTS) {
    for (const p of selectSettlementPresence(sim, s.id).present) placed.add(p.id);
  }
  const unplaced = ALL_COGNITIVE_NPCS.filter(c => !isDeceasedHistoricalCharacter(c) && !placed.has(c.id));
  assert.equal(unplaced.length, 0);
  assert.ok(placed.has('vane_garamov'));

  // Dynamic Eldar movement updates Blackthorne Keep & destination live
  sim.state.logistics.playerParty.locationId = 'frostgate';
  sim.state.logistics.playerParty.route = [];
  sim.state.meta.totalDaysElapsed += 1;
  const btAway = selectSettlementPresence(sim, 'blackthorne_keep');
  const fgArrived = selectSettlementPresence(sim, 'frostgate');
  assert.ok(!btAway.present.some(p => p.id === 'eldar_garamov'));
  assert.ok(btAway.inTransit.some(p => p.id === 'eldar_garamov'));
  assert.ok(fgArrived.present.some(p => p.id === 'eldar_garamov'));

  // Local civic authority Dossier & Cognitive Parley work seamlessly for previously empty hubs (Greybridge)
  const gbPresence = selectSettlementPresence(sim, 'greybridge');
  assert.ok(gbPresence.localAuthorities.length >= 1);
  const stewardId = gbPresence.localAuthorities[0].id;
  const stewardDossier = selectCharacterDossier(sim, stewardId);
  assert.equal(stewardDossier.available, true);
  assert.equal(stewardDossier.locationId, 'greybridge');
  const brain = new CognitiveNPCBrain(sim.state);
  const stewardChar = brain.getCharacter(stewardId);
  assert.equal(stewardChar.isLocalAuthority, true);
  const offlineReply = synthesizeOfflineDialogue({
    speaker: stewardChar,
    relation: brain.getRecord(stewardId),
    worldContext: { grainStoresT: 1900, blackBannerReady: 200, season: 'Late Autumn', day: 2 },
    stanceId: 'sovereign_law',
    playerPrompt: 'Report your granary and road status.'
  });
  assert.ok(offlineReply.reply_text.length > 40);
  assert.equal(offlineReply.reactionIntent, 'local_steward_report');
});

test('Phase 2 & 3 — Case Board, Great Gathering Bargains, 7 Constitutional Endings & Proactive Audiences', () => {
  const sim = new GameSimulation({ seed: 20261216 });
  const ledger = buildCrownCrisisLedgerModel(sim);
  assert.equal(ledger.caseBoard.length, 4);
  assert.equal(ledger.electorBargains.length, 7);

  const bargains = evaluateGreatGatheringBargains(sim.state);
  assert.equal(bargains.length, 7);
  assert.ok(bargains.every(b => b.demandTitle && b.breachRisk));

  // Verify non-coerced Kingmaker ending & Legacy Evaluator
  sim.state.politics.backedClaimantId = 'isolde_valemont';
  sim.state.livingRealm.diplomaticPacts = [
    { id: 'p1', status: 'active', type: 'compact_guarantee', parties: ['garamov_domain', 'valedorn'] },
    { id: 'p2', status: 'active', type: 'grain_tariff_compact', parties: ['garamov_domain', 'ordel'] },
    { id: 'p3', status: 'active', type: 'neutrality_guarantee', parties: ['garamov_domain', 'veyrmark'] }
  ];
  const destiny = sim.evaluateCampaignEndings();
  assert.equal(destiny.currentEnding?.id, 'kingmaker_compact');
  assert.ok(destiny.legacyReport?.highThroneVerdict);
  assert.equal(destiny.progress.length, 7);

  // Proactive NPC-initiated audience when resentment crosses threshold
  new CognitiveNPCBrain(sim.state);
  sim.state.npcMemories.elsbeth_goldmere.resentment = 64;
  const audiences = evaluateProactiveAudiences(sim.state);
  assert.ok(audiences.some(a => a.characterId === 'elsbeth_goldmere' && a.epistemicTag === 'WITNESSED'));
});

test('Phase 4 & 5 — Dynamic Settlement Conditions, Raven & Courier Ledger, Causal Domino Chains & Epistemic Parley Tags', () => {
  const sim = new GameSimulation({ seed: 20261217 });
  const cond = selectSettlementCondition(sim, 'blackthorne_keep');
  assert.ok(cond && cond.watershed && cond.localLaw && cond.merchantStockMult > 0);
  const ledger = selectCourierAndIntelligenceLedger(sim);
  assert.equal(ledger.available, true);
  assert.equal(ledger.effectiveSpeedKmDay, 55);

  // Inject linked causal chain and verify World Chronicle renders Causal Domino Chains
  sim.state.livingRealm.causalEvents = [
    { id: 'c_root', day: 2, title: 'Refused Foreign Grain Export' },
    { id: 'c_mid', day: 4, causeEventId: 'c_root', title: 'Oakhaven Grain Price Spike' },
    { id: 'c_leaf', day: 6, causeEventId: 'c_mid', title: 'Elector Trust -15 in Goldmere' }
  ];
  const chronHtml = renderWorldChronicleDrawerHTML(sim, {});
  assert.match(chronHtml, /data-testid="chronicle-causal-chains"/);
  assert.match(chronHtml, /Refused Foreign Grain Export/);

  // Parley stage surfaces explicit WITNESSED / HEARSAY negotiation memory chips
  const brain = new CognitiveNPCBrain(sim.state);
  const aliya = brain.getCharacter('aliya_jamiyeva');
  const parleyHtml = renderDialogueStageHTML({
    character: aliya,
    record: brain.getRecord('aliya_jamiyeva'),
    directedRelation: { trust: 92, respect: 94, loyalty: 95, affection: 96, rivalry: 4, activeModifiers: [{ label: 'Sworn Marriage & Regency Writ', value: 28 }] },
    epistemicView: { knownFacts: [{ summary: 'Winter granary tally stands at 1,900 t.' }], knownRumors: [{ summary: 'Southern envoy delayed at Blackfen', confidence: 0.6 }] },
    scene: { title: 'Upper Solar' },
    stances: [{ id: 'private_candor', label: 'Private Candor' }],
    availableTopics: [],
    evidenceCards: []
  }, 'private_candor', [], null, { sim });
  assert.match(parleyHtml, /data-testid="parley-negotiation-memory-tags"/);
  assert.match(parleyHtml, /WITNESSED/);
  assert.match(parleyHtml, /HEARSAY/);
});

test('Phase 6 & 7 — 3 New Nano Banana Tactical Plates, Officer Commands, Forecast Previews, Guided Week & Playtest Friction Telemetry', () => {
  // All 3 newly staged 2D tactical plates exist on disk and map in SCENARIOS / TERRAIN_TO_SCENARIO_ID
  for (const id of ['steppe_open_plains', 'thornwald_deep_forest', 'skeld_coastal_harbour']) {
    assert.ok(SCENARIOS[id], `Missing scenario ${id}`);
    assert.ok(fs.existsSync(new URL(`../${SCENARIOS[id].platePath}`, import.meta.url)), `Missing 2D plate file ${SCENARIOS[id].platePath}`);
  }
  assert.equal(TERRAIN_TO_SCENARIO_ID.port_harbor, 'skeld_coastal_harbour');
  assert.equal(TERRAIN_TO_SCENARIO_ID.steppe, 'steppe_open_plains');
  assert.equal(TERRAIN_TO_SCENARIO_ID.deep_forest, 'thornwald_deep_forest');
  assert.ok(Object.keys(OFFICER_BATTLEFIELD_COMMANDS).length >= 4);
  assert.ok(Object.keys(UNIT_ARCHETYPE_DOCTRINES).length >= 6);

  // Grounded officer command executes cleanly on TacticalBattleEngine
  const engine = new TacticalBattleEngine({ scenarioId: 'skeld_coastal_harbour' });
  engine.phase = 'active';
  engine.paused = false;
  const cmdRes = engine.triggerOfficerCommand('cedric_shieldwall_lock');
  assert.equal(cmdRes.ok, true);
  assert.equal(cmdRes.remainingUses, 1);

  // Guided first week, contextual action bar, and forecast preview
  const sim = new GameSimulation({ seed: 20261218 });
  assert.equal(GUIDED_FIRST_WEEK_BRIEFINGS.length, 7);
  assert.equal(getGuidedFirstWeekBriefing(4).advisorId, 'odran_voss');
  const ctxBar = selectContextualActionBar(sim, 'blackthorne_keep');
  assert.equal(ctxBar.recommended.length, 3);
  const courtHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'briefing' });
  assert.match(courtHtml, /data-testid="contextual-action-bar"/);
  assert.match(courtHtml, /data-testid="guided-first-week-briefing"/);

  const forecast = buildDecisionForecastPreview({ title: 'Dispatch Goldmere Grain Convoy', costSM: 4500, distanceKm: 220, affectedActors: ['Countess Elsbeth'] }, sim);
  assert.equal(forecast.affordable, true);
  assert.match(renderDecisionForecastHTML(forecast), /decision-forecast-preview/);

  // Friction telemetry report computes time-to-first-decision & onboarding completion
  const tc = new TelemetryCollector({ storage: null });
  tc.trackEvent(TELEMETRY_EVENTS.CAMPAIGN_START, { seed: 1 });
  tc.trackEvent(TELEMETRY_EVENTS.ONBOARDING_STEP_COMPLETED, { beatId: 'survey_frontier' });
  tc.trackEvent(TELEMETRY_EVENTS.DRAWER_OPENED, { drawer: 'court' });
  tc.trackEvent(TELEMETRY_EVENTS.PARLEY_OPENED, { characterId: 'aliya_jamiyeva' });
  tc.trackEvent(TELEMETRY_EVENTS.PRESENCE_CHARACTER_OPENED, { characterId: 'lucien_veyne' });
  const friction = tc.computePlaytestFrictionReport();
  assert.equal(friction.onboardingCompletedCount, 1);
  assert.equal(friction.presenceClicks, 1);
  assert.ok(friction.timeToFirstDecisionMs !== null && friction.timeToFirstDecisionMs >= 0);

  // Sanity check tactical location mapping
  const skeldSpec = mapLocationToTacticalSpec('krakens_reach');
  assert.equal(skeldSpec.terrainType, 'skeld_coastal_harbour');
});
