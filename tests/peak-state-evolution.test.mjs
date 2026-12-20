import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS, POLITY_STEWARD_PORTRAITS, EXTENDED_CHARACTER_PORTRAITS, getCharacterPortraitMarkup, getPortraitTier } from '../game/canon-data.js';
import { LANDMARK_SEAT_SPRITE_PATHS } from '../game/terrain-baker.js';
import { ALL_COGNITIVE_NPCS, isDeceasedHistoricalCharacter } from '../game/npc-dossiers.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import {
  selectSettlementPresence,
  selectSettlementCondition,
  selectCourierAndIntelligenceLedger,
  selectContextualActionBar,
  selectCharacterDossier
} from '../game/selectors/world-intelligence.js';
import { renderSettlementHubHTML, renderDialogueStageHTML, renderWritDrafterHTML, renderAISettingsModalHTML } from '../game/ui-modals.js';
import { renderDrawerContent } from '../game/ui-drawers.js';
import { VANE_GARAMOV_CHARACTER } from '../game/persistent-npc-memory.js';
import { evaluateProactiveAudiences, runOffScreenRivalCoalitionPass } from '../game/living-realm.js';
import { audio } from '../game/audio.js';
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

test('Phase 1 — Universal Character Presence: 40 Day-1 Blackthorne figures, 120/120 inhabited seats, dynamic travel & local stewards', () => {
  const sim = new GameSimulation({ seed: 20261215 });

  // Blackthorne Keep surfaces all 40 Day-1 living figures
  const btPresence = selectSettlementPresence(sim, 'blackthorne_keep');
  assert.equal(btPresence.totalPresentCount, 40);
  for (const id of [
    'eldar_garamov', 'aliya_jamiyeva', 'vane_garamov', 'cedric_ravenshield',
    'serella_garamov', 'togrul_garamov', 'cassian_garamov', 'garran_holt', 'lucien_veyne',
    'odran_voss', 'kael_draven', 'aldwin_crowe', 'ysabet_marlowe',
    'mistress_elowen', 'seraphine_ashford', 'halric_sorne', 'tavian_rusk',
    'mathias_wrenford', 'isolde_fenwick', 'tristan_valehart',
    'eveline_rosenthal', 'darian_garamov', 'malcolm_greymark', 'hugh_fenmere', 'alistair_penrose', 'roland_ashcombe', 'benedict_crownhall', 'corvin_steelwright', 'garrick_morn', 'oswin_fletcher', 'edric_stoneward', 'roderic_vale', 'gareth_blackthorn', 'halric_voss', 'brynn_calder', 'torren_reed', 'evelyne_marcell', 'beatrice_fenwick', 'nella_reed', 'ysoria_vale'
  ]) {
    assert.ok(btPresence.present.some(p => p.id === id), `Blackthorne Keep must present ${id}`);
  }
  const btHtml = renderSettlementHubHTML(CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep'), 'lords_hall', sim);
  assert.match(btHtml, /40 Figures at Blackthorne Keep/);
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

test('Generation II — Vane Portrait, 4 Chronicle Vignettes, 4 Blender 5.3 Landmarks, HUD Forecasts, Operational Sieges, Counter-Intel, Captive Law & Regional Audio', () => {
  const sim = new GameSimulation({ seed: 20261220 });

  // 1. Vane Garamov portrait asset & wiring
  assert.equal(VANE_GARAMOV_CHARACTER.art, EXTENDED_CHARACTER_PORTRAITS.vane_garamov);
  assert.ok(fs.existsSync(new URL('../' + VANE_GARAMOV_CHARACTER.art, import.meta.url)));
  const btHtml = renderSettlementHubHTML(CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep'), 'lords_hall', sim);
  assert.ok(btHtml.includes(encodeURI(VANE_GARAMOV_CHARACTER.art).replace(/'/g, '%27')) || btHtml.includes(VANE_GARAMOV_CHARACTER.art));

  // 2. All 4 Nano Banana 3 Chronicle vignettes exist & render in Crown Crisis Ledger
  for (const f of ['the-fallen-king.jpg', 'the-seven-electors.jpg', 'the-veiled-court.jpg', 'the-war-of-crowns.jpg']) {
    assert.ok(fs.existsSync(new URL(`../assets/art/chronicle/${f}`, import.meta.url)), `Missing chronicle vignette ${f}`);
  }
  const campaignHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'campaign' });
  assert.match(campaignHtml, /the-fallen-king\.jpg/);
  assert.match(campaignHtml, /the-seven-electors\.jpg/);

  // 3. All 4 Blender 5.3 Cycles AgX landmark WebP miniatures + manifest exist on disk
  for (const f of ['greybridge-arch.webp', 'ironvein-redoubt.webp', 'goldmere-granary.webp', 'widows-notch-sealfort.webp', 'manifest.json']) {
    assert.ok(fs.existsSync(new URL(`../assets/sprites/seats/landmarks/${f}`, import.meta.url)), `Missing Blender landmark ${f}`);
  }

  // 4. Last-mile HUD & PWA wiring: officer command buttons, Audience Bell, forecast previews, friction console, sw.js precache
  const html = fs.readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  assert.match(html, /id="btnAudienceBell"/);
  assert.match(html, /data-officer-cmd="cedric_shieldwall_lock"/);
  assert.match(html, /data-officer-cmd="torren_ordered_withdrawal"/);
  assert.match(renderWritDrafterHTML(sim), /decision-forecast-preview/);
  assert.match(renderDrawerContent('trade', sim), /decision-forecast-preview/);
  assert.match(renderDrawerContent('military', sim), /decision-forecast-preview/);
  assert.match(renderAISettingsModalHTML(), /btn-export-playtest-telemetry/);
  const swText = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(swText.includes("'./" + VANE_GARAMOV_CHARACTER.art + "'"), 'Service worker must precache Vane\'s current official portrait');
  assert.match(swText, /steppe-open-plains\.jpg/);
  assert.match(swText, /skeld-coastal-harbour\.jpg/);

  // 5. Operational Siege Theatre -> Tighten Investment -> Intercept Relief -> Negotiated Surrender -> Captive Jurisprudence
  sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] });
  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  const invRes = sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'tighten_investment' });
  assert.equal(invRes.ok, true);
  const relRes = sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'intercept_relief' });
  assert.equal(relRes.ok, true);
  sim.state.logistics.activeSieges.blackfen.defenderGranaryDays = 6;
  const surRes = sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'negotiate_surrender' });
  assert.equal(surRes.ok, true);
  assert.ok(sim.state.logistics.captivesHeld >= 12);
  new CognitiveNPCBrain(sim.state);
  const jurRes = sim.enqueueCommand({ type: 'ADJUDICATE_CAPTIVES', ruling: 'parole_under_oath' });
  assert.equal(jurRes.ok, true);
  assert.equal(sim.state.logistics.captivesHeld, 0);

  // 6. Odran Voss Scout Recon & Plant False Intelligence Counter-Intel
  const reconRes = sim.enqueueCommand({ type: 'DISPATCH_SCOUT_RECON', targetNodeId: 'valedorn_city' });
  assert.equal(reconRes.ok, true);
  assert.equal(sim.state.intelligence.verifiedRecon.valedorn_city.status, 'CONFIRMED');
  const baitRes = sim.enqueueCommand({ type: 'PLANT_FALSE_INTELLIGENCE', targetPolityId: 'valedorn' });
  assert.equal(baitRes.ok, true);
  assert.ok(sim.state.politics.cassianInquiry.collectedEvidence.length >= 1);

  // 7. Off-screen rival coalition plotting & Regional Soundscape crossfade resolver
  sim.state.meta.totalDaysElapsed = 9; // Day 10
  sim.state.politics.electors[0].leaning = 'eldar_garamov';
  sim.state.politics.electors[1].leaning = 'eldar_garamov';
  const coal = runOffScreenRivalCoalitionPass(sim.state);
  assert.equal(coal?.id, 'coalition_iron_lion');
  assert.equal(audio.resolveRegionAmbienceId('skeld', 'harbour_coast', 'hub'), 'marsh_rain_water');
  assert.equal(audio.resolveRegionAmbienceId('steppe', 'open_steppe', 'map'), 'steppe_gale_dust');
  assert.equal(audio.resolveRegionAmbienceId('garamov_domain', 'mountain_pass', 'map'), 'mountain_wind_snow');
});

test('Generation III — Zero assets/character-portraits in Gameplay, 100% Manhwa Portrait Coverage, 8 Blender 5.3 Landmarks on Map, Officer Pips & Morale Shock', () => {
  const sim = new GameSimulation({ seed: 20261221 });

  // 1. Every extended portrait & all 13 polity steward portraits exist on disk
  for (const [k, rel] of Object.entries({ ...EXTENDED_CHARACTER_PORTRAITS, ...POLITY_STEWARD_PORTRAITS })) {
    assert.ok(fs.existsSync(new URL(`../${rel}`, import.meta.url)), `Missing Tier-1 portrait for ${k}: ${rel}`);
  }

  // 2. Render ALL 120 Settlement Hubs and ALL 119 Character portraits: ZERO occurrences of assets/character-portraits/*.svg!
  for (const s of CANON_SETTLEMENTS) {
    const hubHtml = renderSettlementHubHTML(s, 'lords_hall', sim);
    assert.ok(!hubHtml.includes('character-portraits'), `Settlement hub ${s.id} must never reference assets/character-portraits`);
  }
  for (const c of ALL_COGNITIVE_NPCS) {
    const markup = getCharacterPortraitMarkup(c);
    assert.equal(getPortraitTier(c), 1, `${c.id} must resolve to Tier 1`);
    assert.ok(!markup.includes('character-portraits'), `${c.id} must never reference assets/character-portraits`);
  }
  // Local civic authority for previously empty seat resolves to Tier-1 illustrated art
  const gbSteward = new CognitiveNPCBrain(sim.state).getCharacter('steward_greybridge');
  assert.equal(getPortraitTier(gbSteward), 1);
  assert.ok(!getCharacterPortraitMarkup(gbSteward).includes('character-portraits'));

  // 3. All 8 Blender 5.3 Cycles AgX landmarks exist on disk, are mapped in LANDMARK_SEAT_SPRITE_PATHS, and precached in sw.js
  assert.equal(Object.keys(LANDMARK_SEAT_SPRITE_PATHS).length, 8);
  const swText = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const [sid, rel] of Object.entries(LANDMARK_SEAT_SPRITE_PATHS)) {
    const cleanRel = rel.replace(/^\.\//, '');
    assert.ok(fs.existsSync(new URL(`../${cleanRel}`, import.meta.url)), `Missing Blender 5.3 landmark ${sid}: ${cleanRel}`);
    assert.ok(swText.includes(cleanRel), `sw.js must precache Blender landmark ${cleanRel}`);
  }

  // 4. Officer portrait pips on Battle HUD + Flank/Officer-Fall Morale Shock mitigated by Aldwin's Flank Screen
  const html = fs.readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  assert.match(html, /officer-cmd-pip/);
  assert.match(html, /captain-torren\.jpg/);

  const engine = new TacticalBattleEngine({ scenarioId: 'thornwald_deep_forest' });
  engine.phase = 'active';
  engine.paused = false;
  const target = engine.units.find(u => u.side === 'player');
  const beforeMorale = target.morale;
  const shock = engine.applyFlankAndOfficerShock(target, true);
  assert.equal(shock.mitigated, false);
  assert.ok(target.morale < beforeMorale);
  engine.triggerOfficerCommand('aldwin_flank_screen');
  const mitigatedShock = engine.applyFlankAndOfficerShock(target, true);
  assert.equal(mitigatedShock.mitigated, true);
});
