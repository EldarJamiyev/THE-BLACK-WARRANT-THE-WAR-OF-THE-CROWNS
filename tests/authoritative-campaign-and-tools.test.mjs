import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import {
  selectTerritorialStatus,
  evaluatePeaceSettlement,
  getDynamicSupplyDepotsForPolity,
  computeTerritorialFiscalImpact
} from '../game/territorial-engine.js';
import { selectLocationDossier } from '../game/selectors/world-intelligence.js';
import { resolveLocationGovernanceProfile } from '../game/governed-continent.js';
import { buildTooltipDataForTarget } from '../game/ui/tooltip-engine.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { generateWorldScaleManifest } from '../game/world-scale-manifest.js';
import { CANON_ANCHORS, CANON_SETTLEMENTS, CANON_TOTAL_STORY_CARD_COUNT, STORY_CARDS } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS } from '../game/npc-dossiers.js';
import { ELDAR_PEAK_HUMAN_ATTRIBUTES } from '../game/eldar-sovereign-canon.js';
import { validateCampaignState, saveGameSlot, loadGameSlot } from '../game/storage.js';
import { computeAuthoritativeStateFingerprint, validateSimulationInvariants } from '../game/living-realm.js';
import {
  HERALDIC_STORAGE_KEY,
  HERALDIC_TINCTURES,
  HERALDIC_DIVISIONS,
  HERALDIC_EMBLEMS,
  sanitizeHexColor,
  getDefaultBannerConfigForFaction,
  normalizeBannerConfig,
  swapBannerColors,
  buildBlazonSummary,
  renderCustomHeraldicBannerSVG,
  loadBannerCustomizations,
  saveBannerCustomizations
} from '../game/heraldic-customizer.js';
import {
  resolveActiveSettlementForLoreEntry,
  buildSurveyMiniGridModel,
  renderSurveyMiniGridHTML
} from '../game/lore-survey-grid.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('Stage 1 Authoritative Territorial Simulation: 9-step end-to-end conquest, peace, checkpoints & adversarial resilience', async () => {
  const storage = createMockStorage();
  const sim = new GameSimulation({ seed: 91025 });

  // 1) Initial canonical state & Eldar peak-human invariant
  assert.equal(sim.state.clock.day, 1);
  assert.equal(sim.state.clock.hour, 6);
  assert.equal(sim.state.logistics.playerParty.locationId, 'blackthorne_keep');
  assert.equal(sim.state.logistics.blackBanner.centralCadre, 200);
  assert.equal(sim.state.logistics.blackBanner.totalSworn, 1000);
  assert.equal(CANON_ANCHORS.domainAreaKm2, 18240);
  assert.equal(CANON_ANCHORS.domainFrontierKm, 565);
  assert.equal(CANON_ANCHORS.principalPillars, 121);
  assert.equal(CANON_ANCHORS.subsidiaryCairns, 387);
  assert.equal(CANON_ANCHORS.watchStations, 31);
  for (const [k, v] of Object.entries(ELDAR_PEAK_HUMAN_ATTRIBUTES)) {
    assert.equal(v, 100, `Eldar peak-human attribute ${k} must remain 100`);
  }

  // Checkpoint 1 (Day 1) Save/Load Fingerprint Parity
  const fp1 = computeAuthoritativeStateFingerprint(sim.state);
  assert.equal(validateCampaignState(sim.state).ok, true);
  assert.equal(validateSimulationInvariants(sim.state).ok, true);
  const save1 = await saveGameSlot('auth_cp1', 'Day 1 Checkpoint', sim.exportSnapshot(), { storageOverride: storage });
  assert.equal(save1.ok, true);
  const loaded1 = await loadGameSlot('auth_cp1', { storageOverride: storage });
  assert.equal(loaded1.ok, true);
  const simRestored1 = new GameSimulation({ seed: 999 });
  simRestored1.importSnapshot(loaded1.data);
  assert.deepEqual(computeAuthoritativeStateFingerprint(simRestored1.state), fp1);

  // 2) War declaration & remote-siege rejection prior to marching
  const targetId = 'blackfen';
  assert.equal(sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId }).ok, false, 'Cannot siege before war or arrival');
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: [targetId]
  });
  assert.equal(warRes.ok, true);
  const war = sim.state.livingRealm.activeWars.find(w => w.defenders.includes('valedorn'));
  assert.ok(war && war.id);
  assert.equal(sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId }).ok, false, 'Cannot remote-siege before overland arrival');

  // 3) Real overland route march (579 km across 10 road legs) + carried supply consumption
  const initialGrainT = sim.state.logistics.blackBanner.carriedGrainT;
  const marchRes = sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: targetId });
  assert.equal(marchRes.ok, true, 'Route march from Blackthorne Keep to Blackfen must succeed');
  let marchedDays = 0;
  while (sim.state.logistics.playerParty.locationId !== targetId && marchedDays < 45) {
    sim.stepDay(1);
    marchedDays++;
  }
  assert.equal(sim.state.logistics.playerParty.locationId, targetId, 'Army must arrive organically at Blackfen');
  assert.ok(marchedDays >= 10 && marchedDays <= 45, `Expected multi-day march, took ${marchedDays} days`);
  assert.ok(sim.state.logistics.blackBanner.carriedGrainT < initialGrainT, 'Marching army must consume carried grain supplies');

  // Open lawful siege upon genuine arrival
  assert.equal(sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId }).ok, true);
  assert.equal(sim.state.livingRealm.settlementStates[targetId].underSiege, true);

  // 4) Battle resolution (defeat branch followed by victory branch)
  const defeatRes = sim.enqueueCommand({
    type: 'APPLY_BATTLE_AFTERMATH',
    aftermath: {
      battleId: 'auth_test_skirmish_defeat',
      scenarioId: 'blackfen_bridge',
      locationId: targetId,
      outcome: 'defeat',
      enemyLosses: 40,
      playerLosses: 18,
      prisonersCaptured: 0,
      nobleCaptives: 0,
      ransomValueSM: 0,
      title: 'Check at Blackfen Outer Causeway'
    }
  });
  assert.equal(defeatRes.ok, true, 'Defeat aftermath must apply cleanly without corrupting campaign state');

  const victoryRes = sim.enqueueCommand({
    type: 'APPLY_BATTLE_AFTERMATH',
    aftermath: {
      battleId: 'auth_test_victory_blackfen',
      scenarioId: 'blackfen_bridge',
      locationId: targetId,
      outcome: 'victory',
      enemyLosses: 240,
      playerLosses: 10,
      prisonersCaptured: 45,
      nobleCaptives: 2,
      ransomValueSM: 500,
      title: 'Decisive Victory at Blackfen Causeway'
    }
  });
  assert.equal(victoryRes.ok, true);

  // 5) Temporary military occupation (distinct from permanent legal ownership)
  sim.state.economy.treasurySM += 5000;
  sim.enqueueCommand({ type: 'ADVANCE_SIEGE_WORKS', settlementId: targetId, workType: 'heavy_trebuchets' });
  sim.enqueueCommand({ type: 'ADVANCE_SIEGE_WORKS', settlementId: targetId, workType: 'heavy_trebuchets' });
  const surRes = sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: targetId, operationType: 'negotiate_surrender' });
  assert.equal(surRes.ok, true);

  const occ = selectTerritorialStatus(sim, targetId);
  assert.equal(occ.legalOwnerId, 'valedorn');
  assert.equal(occ.controllerId, 'garamov_domain');
  assert.equal(occ.isOccupied, true);
  assert.equal(occ.underSiege, false);

  // Law of occupation governance, tooltip, dynamic depot, fiscal upkeep
  const occGov = resolveLocationGovernanceProfile(sim.state, sim.graph, targetId);
  assert.equal(occGov.actions.find(a => a.id === 'charter_institution').available, false);
  assert.match(buildTooltipDataForTarget(sim, { metric: 'map_holding', locationId: targetId }).badge, /OCCUPIED/i);
  assert.equal(getDynamicSupplyDepotsForPolity(sim.state, 'garamov_domain').has(targetId), true);
  assert.ok(computeTerritorialFiscalImpact(sim.state, 'garamov_domain').dailyOccupationUpkeepSM > 0);

  // Checkpoint 2 (During Occupation) Save/Load Parity
  const fp2 = computeAuthoritativeStateFingerprint(sim.state);
  const save2 = await saveGameSlot('auth_cp2', 'Occupation Checkpoint', sim.exportSnapshot(), { storageOverride: storage });
  assert.equal(save2.ok, true);
  const loaded2 = await loadGameSlot('auth_cp2', { storageOverride: storage });
  assert.equal(loaded2.ok, true);
  const simRestored2 = new GameSimulation({ seed: 111 });
  simRestored2.importSnapshot(loaded2.data);
  assert.deepEqual(computeAuthoritativeStateFingerprint(simRestored2.state), fp2);
  assert.equal(selectTerritorialStatus(simRestored2, targetId).isOccupied, true);

  // 6) Peace Conference: rejection on unreasonable overreach, then acceptance with legal transfer + reparations
  const overreach = evaluatePeaceSettlement(sim.state, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: [targetId, 'valedorn_city'],
    reparationsSM: 50000,
    truceDays: 360
  });
  assert.equal(overreach.willAccept, false, 'Demanding unheld Valedorn capital + huge reparations must be rejected');

  const fairPeace = evaluatePeaceSettlement(sim.state, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: [targetId],
    releaseCaptives: true,
    reparationsSM: 250,
    truceDays: 360
  });
  assert.equal(fairPeace.ok, true);
  assert.equal(fairPeace.willAccept, true, `Expected fair peace acceptance, got score ${fairPeace.totalScore}`);

  const peaceCmd = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: {
      proposerPolityId: 'garamov_domain',
      peaceType: 'negotiated',
      cedeHoldings: [targetId],
      releaseCaptives: true,
      reparationsSM: 250,
      truceDays: 360
    }
  });
  assert.equal(peaceCmd.ok, true);

  // 7) Permanent consequences across legal owner, TerrainChunkBaker, selectors, depots
  const postPeace = selectTerritorialStatus(sim, targetId);
  assert.equal(postPeace.legalOwnerId, 'garamov_domain');
  assert.equal(postPeace.controllerId, 'garamov_domain');
  assert.equal(postPeace.isOccupied, false);
  const postDossier = selectLocationDossier(sim, targetId);
  assert.equal(postDossier.polityId, 'garamov_domain');
  assert.equal(postDossier.isOccupied, false);

  const manifest = generateWorldScaleManifest(8420914);
  const baker = new TerrainChunkBaker(manifest);
  const livePolityTables = baker.buildLivePolityTables(sim);
  assert.equal(livePolityTables.hasAnyDelta, true, 'TerrainChunkBaker live political overlay must reflect permanent territorial cession');

  // Checkpoint 3 (Post-Peace Legal Ownership) Save/Load Parity
  const fp3 = computeAuthoritativeStateFingerprint(sim.state);
  const save3 = await saveGameSlot('auth_cp3', 'Post-Peace Checkpoint', sim.exportSnapshot(), { storageOverride: storage });
  assert.equal(save3.ok, true);
  const loaded3 = await loadGameSlot('auth_cp3', { storageOverride: storage });
  assert.equal(loaded3.ok, true);
  const simRestored3 = new GameSimulation({ seed: 222 });
  simRestored3.importSnapshot(loaded3.data);
  assert.deepEqual(computeAuthoritativeStateFingerprint(simRestored3.state), fp3);
  assert.equal(selectTerritorialStatus(simRestored3, targetId).legalOwnerId, 'garamov_domain');

  // 9) Adversarial progression: advance 15 days post-peace, confirm invariants remain intact & truce holds
  simRestored3.stepDay(15);
  assert.equal(validateCampaignState(simRestored3.state).ok, true);
  assert.equal(validateSimulationInvariants(simRestored3.state).ok, true);
});

test('Feature 1: Heraldic Banner Customizer tinctures, swaps, divisions, SVG generation & storage persistence', () => {
  assert.ok(HERALDIC_TINCTURES.length >= 12);
  assert.equal(HERALDIC_DIVISIONS.length, 5);
  assert.equal(HERALDIC_EMBLEMS.length, 12);
  assert.equal(sanitizeHexColor('#AbCdEf', '#000000'), '#abcdef');
  assert.equal(sanitizeHexColor('javascript:alert(1)', '#181d29'), '#181d29');

  const def = getDefaultBannerConfigForFaction('garamov_domain');
  assert.equal(def.emblemId, 'wolf');
  assert.equal(def.division, 'bordure');

  const swappedTrim = swapBannerColors(def, 'field_trim');
  assert.equal(swappedTrim.fieldColor, def.trimColor);
  assert.equal(swappedTrim.trimColor, def.fieldColor);

  const swappedCharge = swapBannerColors(def, 'field_charge');
  assert.equal(swappedCharge.fieldColor, def.chargeColor);
  assert.equal(swappedCharge.chargeColor, def.fieldColor);

  const customCfg = normalizeBannerConfig({
    fieldColor: '#8b2929',
    secondaryColor: '#0f131b',
    trimColor: '#d4b36e',
    chargeColor: '#f0e4c8',
    emblemId: 'phoenix',
    division: 'chevron'
  }, 'ashen');
  const blazon = buildBlazonSummary(customCfg, 'Ashen Empire');
  assert.match(blazon, /Ashen Empire/);
  assert.match(blazon, /Phoenix & Quill/);
  assert.match(blazon, /Chevron/);

  for (const div of HERALDIC_DIVISIONS) {
    const svg = renderCustomHeraldicBannerSVG({ ...customCfg, division: div.id }, { factionId: 'ashen', uid: `t_${div.id}` });
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
    assert.ok(svg.includes('#8b2929'));
    assert.ok(!svg.includes('CURRENT_CHARGE'), 'All charge color placeholders must be substituted');
  }

  const storage = createMockStorage();
  assert.equal(saveBannerCustomizations(storage, { ashen: customCfg }), true);
  const loaded = loadBannerCustomizations(storage);
  assert.deepEqual(loaded.ashen, customCfg);

  // Corrupted storage recovers gracefully
  storage.setItem(HERALDIC_STORAGE_KEY, '{broken_json');
  assert.deepEqual(loadBannerCustomizations(storage), {});
});

test('Feature 2: Interactive Lore Reader Survey Mini-Grid shows 49 surveyed cells & canonical border pillars', () => {
  const resolvedDirect = resolveActiveSettlementForLoreEntry({ locationId: 'frostgate', title: 'Frostgate' }, CANON_SETTLEMENTS);
  assert.equal(resolvedDirect.id, 'frostgate');

  const resolvedText = resolveActiveSettlementForLoreEntry({ title: 'Treaty of Aurevannis', body: 'Signed at Aurevannis.' }, CANON_SETTLEMENTS);
  assert.equal(resolvedText.id, 'aurevannis');

  const resolvedFallback = resolveActiveSettlementForLoreEntry({ title: 'General Compact Term' }, CANON_SETTLEMENTS);
  assert.equal(resolvedFallback.id, 'blackthorne_keep');

  const model = buildSurveyMiniGridModel('blackthorne_keep');
  assert.equal(model.isGaramovDomain, true);
  assert.equal(model.cells.length, 49, 'Mini-grid must contain 7x7 = 49 surveyed cells');
  assert.ok(model.pillars.length >= 6, 'Blackthorne Keep mini-grid must display canonical border pillars');
  assert.ok(model.pillars.every(p => /^P-\d{3}$/.test(p.code)), 'Garamov Domain pillars must use canonical P-001..P-121 codes');
  assert.equal(model.surveyMeta.totalPillars, 121);
  assert.equal(model.surveyMeta.totalCairns, 387);
  assert.equal(model.surveyMeta.watchStations, 31);

  const pillarCell = model.cells.find(c => c.pillar);
  assert.ok(pillarCell, 'At least one cell must hold a border pillar');
  const html = renderSurveyMiniGridHTML(model, pillarCell.key);
  assert.ok(html.includes('data-testid="lore-survey-minigrid"'));
  assert.ok(html.includes('data-survey-seat-select="1"'));
  assert.ok(html.includes(pillarCell.pillar.code));
  const cellMatches = html.match(/data-survey-cell="/g) || [];
  assert.equal(cellMatches.length, 49);

  // Non-Domain settlement renders regional frontier survey cleanly
  const regionalModel = buildSurveyMiniGridModel('aurevannis');
  assert.equal(regionalModel.isGaramovDomain, false);
  assert.equal(regionalModel.cells.length, 49);
  assert.ok(regionalModel.pillars.length >= 4);
});

test('Stage 6 Canon & HTML Reconciliation: 1,025 Story Cards, 116 cognitive NPCs, and landing page tool wiring', () => {
  const extendedCards = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  assert.equal(STORY_CARDS.length, 10);
  assert.equal(extendedCards.length, 1015);
  assert.equal(CANON_TOTAL_STORY_CARD_COUNT, 1025);
  assert.equal(ALL_COGNITIVE_NPCS.length, 116);

  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert.ok(indexHtml.includes('id="toggleBannerCustomizerBtn"'));
  assert.ok(indexHtml.includes('./game/heraldic-customizer.js'));
  assert.ok(indexHtml.includes('./game/lore-survey-grid.js'));
  assert.ok(indexHtml.includes('1,025 Story Cards'));
  assert.ok(indexHtml.includes('10 Core + 1,015 Story Cards'));

  const wikiHtml = fs.readFileSync('black_warrant_fandom_ultimate.html', 'utf8');
  assert.ok(wikiHtml.includes('extended.length===1015'));
  assert.ok(wikiHtml.includes('C.CANON_TOTAL_STORY_CARD_COUNT===1025'));
  assert.ok(wikiHtml.includes('N.ALL_COGNITIVE_NPCS.length===116'));

  const agentsMd = fs.readFileSync('AGENTS.md', 'utf8');
  assert.ok(agentsMd.includes('1,015') && agentsMd.includes('1,025'));

  const readmeMd = fs.readFileSync('README.md', 'utf8');
  assert.ok(readmeMd.includes('1%2C025%20STORY%20CARDS'));
  assert.ok(readmeMd.includes('116 registered profiles'));
});
