import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEEP_REACH_AREA_EQUIVALENT_KM2, DEEP_REACH_LAYERS, DEEP_REACH_WORK_ORGANIZATIONS, DEEP_REACH_CAMPAIGN_ARCS, DEEP_REACH_TACTICAL_RULES,
  DEEP_REACH_MAP_LOCATION, isDeepReachMapLocationHit,
  KORVIN_VARGA_CHARACTER, createInitialDeepReachState, ensureDeepReachState, validateDeepReachState,
  findDeepReachRoute, tickDeepReachDaily, applyDeepReachOrder, getDeepReachWarSupport
} from '../game/deep-reach.js';
import { POLITICAL_ARCHIVE_CARDS } from '../game/political-registry.js';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS, formatArtUrl, getCharacterPortraitMarkup, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import { renderDeepReachDrawerHTML } from '../game/ui/deep-reach-drawer.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { getAuthoritativeCharacter, ALL_COGNITIVE_NPCS } from '../game/npc-dossiers.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { mapDeepReachTacticalSpec } from '../game/tactical-battle.js';

test('the Deep Reach is a lawful subsurface service, not a criminal underworld', () => {
  assert.equal(KORVIN_VARGA_CHARACTER.role, 'subsurface_steward');
  assert.equal(KORVIN_VARGA_CHARACTER.title, 'The Frost-Ledger · Steward of the Deep Reach');
  const source = JSON.stringify({ character: KORVIN_VARGA_CHARACTER });
  assert.doesNotMatch(source.toLowerCase(), /criminal|smuggl|assassin/);
  assert.ok(DEEP_REACH_LAYERS.some(layer => /water|engineering|service|works/i.test(layer.purpose)));
});

test('Deep Reach runtime and political archive contain only lawful service organizations', () => {
  const definitions = JSON.stringify({
    groups: DEEP_REACH_WORK_ORGANIZATIONS,
    arcs: DEEP_REACH_CAMPAIGN_ARCS,
    korvin: KORVIN_VARGA_CHARACTER
  });
  assert.doesNotMatch(definitions.toLowerCase(), /criminal|smuggl|assassin|contract-violence|quiet knives|debt crews|underworld/);
  assert.ok(DEEP_REACH_WORK_ORGANIZATIONS.some(item => item.id === 'survey_wardens'));
  assert.ok(DEEP_REACH_WORK_ORGANIZATIONS.some(item => item.id === 'wage_crews'));
  const archive = POLITICAL_ARCHIVE_CARDS.filter(card => card.id.startsWith('pol_deep_reach_') || card.id === 'pol_korvin_varga');
  assert.ok(archive.length >= 15);
  assert.doesNotMatch(JSON.stringify(archive).toLowerCase(), /criminal|smuggl|assassin|contract-violence|quiet knives|debt crews|underworld/);
});

test('five strata total 91,200 km² network-equivalent without surface expansion', () => {
  assert.equal(DEEP_REACH_LAYERS.length, 5);
  assert.equal(DEEP_REACH_LAYERS.reduce((sum, layer) => sum + layer.areaEquivalentKm2, 0), 91_200);
  const state = createInitialDeepReachState();
  assert.equal(state.areaEquivalentKm2, DEEP_REACH_AREA_EQUIVALENT_KM2);
  assert.equal(state.surfaceAccess.domainEntrances, 0);
  assert.equal(state.surfaceAccess.widowNotchReopened, false);
  assert.equal(state.surfaceAccess.surfaceSettlementCountAdded, 0);
  assert.equal(state.surfaceAccess.surfaceProvinceCountAdded, 0);
  assert.equal(state.workforce.civilianPopulationAddedToDomainCensus, 0);
  assert.deepEqual(validateDeepReachState(state).errors, []);
});

test('legacy Deep Reach saves migrate old station and imported-stock keys without quantity loss', () => {
  const state = createInitialDeepReachState();
  state.nodes.quiet_knives_chambers = { status: 'discovered', discoveredDay: 12, confidencePct: 70 };
  delete state.nodes.survey_wardens_station;
  state.knownNodeIds.push('quiet_knives_chambers');
  state.economy.stockKg.laundered_skeld_pearls = 7;
  delete state.economy.stockKg.imported_skeld_pearls;
  state.economy.geologicalReserveKg.laundered_skeld_pearls = 0;
  delete state.economy.geologicalReserveKg.imported_skeld_pearls;
  ensureDeepReachState(state);
  assert.deepEqual(state.nodes.survey_wardens_station, { status: 'discovered', discoveredDay: 12, confidencePct: 70 });
  assert.ok(!Object.hasOwn(state.nodes, 'quiet_knives_chambers'));
  assert.ok(state.knownNodeIds.includes('survey_wardens_station'));
  assert.ok(!state.knownNodeIds.includes('quiet_knives_chambers'));
  assert.equal(state.economy.stockKg.imported_skeld_pearls, 7);
  assert.ok(!Object.hasOwn(state.economy.stockKg, 'laundered_skeld_pearls'));
});

test('known-route search excludes restricted, unverified and sealed galleries by default', () => {
  const state = createInitialDeepReachState();
  const route = findDeepReachRoute('broken_crown_archive', 'iron_veins_foundry', { knownNodeIds: state.knownNodeIds });
  assert.deepEqual(route.path, ['broken_crown_archive', 'black_flumes_transfer', 'sunken_veins_mine_7', 'iron_veins_foundry']);
  assert.equal(route.distanceKm, 52);
  assert.equal(findDeepReachRoute('iron_veins_foundry', 'last_ledger', { knownNodeIds: state.knownNodeIds }), null);
  assert.equal(findDeepReachRoute('last_ledger', 'crownless_lower_works', { knownNodeIds: ['last_ledger', 'crownless_lower_works'], includeRestricted: true }), null);
});

test('daily mining and sales consume finite reserves and remain separate from public Domain treasury', () => {
  const state = createInitialDeepReachState();
  const publicEconomy = { treasurySM: 38_500, grainStoresT: 1_900 };
  const initialPublic = { ...publicEconomy };
  const initialLiquid = state.economy.liquidReserveSM;
  const events = tickDeepReachDaily(state, { day: 1, season: 'Late Autumn', isWinter: false });
  assert.ok(state.economy.liquidReserveSM !== initialLiquid);
  assert.deepEqual(publicEconomy, initialPublic);
  assert.ok(state.economy.geologicalReserveKg.uncut_rubies < 2_400);
  assert.equal(events.length, 0);
  assert.equal(tickDeepReachDaily(state, { day: 1 }).length, 0, 'same-day pulse must be idempotent');
  assert.equal(getDeepReachWarSupport(state).available, true);
});

test('sovereign orders require Eldar and apply bounded internal changes', () => {
  const state = createInitialDeepReachState();
  const denied = applyDeepReachOrder(state, 'audit_ledgers', { playerCharacterId: 'korvin_varga', day: 1 });
  assert.equal(denied.ok, false);
  const before = state.economy.liquidReserveSM;
  const audit = applyDeepReachOrder(state, 'audit_ledgers', { playerCharacterId: 'eldar_garamov', day: 1 });
  assert.equal(audit.ok, true);
  assert.equal(state.survey.auditsCompleted, 1);
  assert.equal(state.economy.liquidReserveSM, before - 1_500);
  const survey = applyDeepReachOrder(state, 'survey_next_sector', { playerCharacterId: 'eldar_garamov', day: 2 });
  assert.equal(survey.ok, true);
  assert.equal(state.survey.completedSectors.length, 1);
});

test('waterworks repair and extraction safety gates use physical thresholds', () => {
  const state = createInitialDeepReachState();
  const repair = applyDeepReachOrder(state, 'repair_waterworks', { playerCharacterId: 'eldar_garamov', day: 1 });
  assert.equal(repair.ok, true);
  assert.equal(state.infrastructure.waterControlPct, 91);
  assert.equal(applyDeepReachOrder(state, 'suspend_extraction', { playerCharacterId: 'eldar_garamov', day: 2 }).ok, true);
  state.infrastructure.structuralIntegrityPct = 42;
  state.infrastructure.waterControlPct = 40;
  const blocked = applyDeepReachOrder(state, 'resume_extraction', { playerCharacterId: 'eldar_garamov', day: 3 });
  assert.equal(blocked.ok, false);
  assert.equal(state.operations.extractionActive, false);
});

test('emergency ration transfer is finite, out-of-supply only and cooldown-limited', () => {
  const state = createInitialDeepReachState();
  const logistics = {
    playerParty: { inSupply: false, daysWithoutSupply: 2 },
    blackBanner: { carriedGrainT: 10 }
  };
  const relief = applyDeepReachOrder(state, 'authorize_relief', { playerCharacterId: 'eldar_garamov', day: 1, logistics });
  assert.equal(relief.ok, true);
  assert.equal(logistics.blackBanner.carriedGrainT, 12.5);
  assert.equal(state.economy.emergencyRationsT, 15.5);
  assert.equal(applyDeepReachOrder(state, 'authorize_relief', { playerCharacterId: 'eldar_garamov', day: 2, logistics }).ok, false);
  const supplied = { playerParty: { inSupply: true, daysWithoutSupply: 0 }, blackBanner: { carriedGrainT: 10 } };
  assert.equal(applyDeepReachOrder(state, 'authorize_relief', { playerCharacterId: 'eldar_garamov', day: 35, logistics: supplied }).ok, false);
});

test('Korvin Varga uses the supplied Frost-Ledger JPG in his live Deep Reach profile', () => {
  const expectedArt = 'assets/art/characters/KORVIN VARGA — “THE FROST-LEDGER”.jpg';
  assert.equal(resolveCharacterIllustratedArt(KORVIN_VARGA_CHARACTER), expectedArt);
  const markup = getCharacterPortraitMarkup(KORVIN_VARGA_CHARACTER, 'portrait-dossier');
  const imageUrl = formatArtUrl(expectedArt);
  assert.ok(markup.includes(`data-full-art="${imageUrl}"`));
  assert.ok(markup.includes(`src="${imageUrl}"`));

  const sim = new GameSimulation();
  const drawer = renderDeepReachDrawerHTML(sim);
  assert.doesNotMatch(drawer.toLowerCase(), /criminal|smuggl|assassin|underworld/);
  assert.match(drawer, /data-testid="korvin-varga-portrait"/);
  assert.ok(drawer.includes(`data-full-art="${imageUrl}"`));
  assert.ok(drawer.includes(`src="${imageUrl}"`));
});

test('Korvin resolves through supplemental character, cognitive memory and literary profile systems', () => {
  assert.equal(KORVIN_VARGA_CHARACTER.name, 'Korvin Varga');
  assert.equal(KORVIN_VARGA_CHARACTER.title, 'The Frost-Ledger · Steward of the Deep Reach');
  assert.ok(!ALL_COGNITIVE_NPCS.some(character => character.id === 'korvin_varga'));
  assert.equal(ALL_COGNITIVE_NPCS.length, 119);
  assert.equal(getAuthoritativeCharacter('korvin_varga').name, 'Korvin Varga');
  assert.equal(getCharacterLiteraryProfile('korvin_varga').characterId, 'korvin_varga');
  const sim = new GameSimulation();
  const brain = new CognitiveNPCBrain(sim.state);
  assert.equal(brain.getCharacter('korvin_varga').name, 'Korvin Varga');
  assert.equal(brain.getRecord('korvin_varga').loyalty, 95);
});

test('Deep Reach is a clickable subsurface map destination with Korvin in its Court & Figures Present panel', () => {
  assert.equal(DEEP_REACH_MAP_LOCATION.id, 'deep_reach');
  assert.equal(DEEP_REACH_MAP_LOCATION.polityId, 'garamov_domain');
  assert.equal(DEEP_REACH_MAP_LOCATION.mapAnchorOnly, true);
  assert.equal(DEEP_REACH_MAP_LOCATION.isSurfaceSettlement, false);
  assert.equal(DEEP_REACH_MAP_LOCATION.isNavigableSurfaceLocation, false);
  assert.equal(KORVIN_VARGA_CHARACTER.locationId, 'deep_reach');
  assert.equal(isDeepReachMapLocationHit(DEEP_REACH_MAP_LOCATION.x, DEEP_REACH_MAP_LOCATION.y, 1), true);
  assert.equal(isDeepReachMapLocationHit(DEEP_REACH_MAP_LOCATION.x + 90, DEEP_REACH_MAP_LOCATION.y, 1), true, 'visible regional nameplate must also be clickable');
  assert.equal(isDeepReachMapLocationHit(100, 100, 1), false);

  const sim = new GameSimulation();
  assert.equal(sim.graph.getNode('deep_reach'), null, 'the underground layer must not become an overland route node');
  assert.equal(CANON_SETTLEMENTS.some(location => location.id === 'deep_reach'), false, 'the marker must not inflate surface settlement counts');

  const presence = selectSettlementPresence(sim, 'deep_reach');
  assert.equal(presence.settlementId, 'deep_reach');
  assert.equal(presence.totalPresentCount, 1);
  assert.equal(presence.innerCircle[0].id, 'korvin_varga');
  assert.equal(presence.innerCircle[0].presenceStatus, 'present');
  assert.equal(selectSettlementPresence(sim, 'blackthorne_keep').present.some(person => person.id === 'korvin_varga'), false);

  const drawer = renderDeepReachDrawerHTML(sim);
  assert.match(drawer, /COURT &amp; FIGURES PRESENT/);
  assert.match(drawer, /data-character-id="korvin_varga"/);
  assert.match(drawer, /data-action="open-dossier" data-id="korvin_varga"/);
  assert.match(drawer, /data-action="open-parley" data-id="korvin_varga"/);
});

test('campaign command queue initializes, records and executes sovereign Deep Reach orders', () => {
  const sim = new GameSimulation();
  assert.ok(sim.state.deepReach);
  const treasury = sim.state.economy.treasurySM;
  const result = sim.enqueueCommand({ type: 'DEEP_REACH_ORDER', order: 'audit_ledgers' });
  assert.equal(result.ok, true);
  assert.equal(sim.state.deepReach.survey.auditsCompleted, 1);
  assert.equal(sim.state.economy.treasurySM, treasury);
  assert.ok(sim.state.chronicleLog.some(entry => entry.category === 'Deep Reach'));
  assert.deepEqual(sim.validateInvariants().errors, []);
});

test('Deep Reach state survives export/load and continues from the saved daily ledger', () => {
  const simA = new GameSimulation({ seed: 20261218 });
  const authorized = simA.enqueueCommand({ type: 'DEEP_REACH_ORDER', order: 'audit_ledgers' });
  assert.equal(authorized.ok, true);
  simA.stepDay(3);
  const before = JSON.parse(JSON.stringify(simA.state.deepReach));
  const snapshot = simA.exportSnapshot();
  const simB = new GameSimulation({ seed: 20261218 });
  assert.ok(simB.loadFromSnapshot(snapshot));
  assert.deepEqual(simB.state.deepReach, before);
  simA.stepDay(1);
  simB.stepDay(1);
  assert.deepEqual(simB.state.deepReach, simA.state.deepReach);
});

test('underground tactical specification is separate and disables surface formations', () => {
  const spec = mapDeepReachTacticalSpec('sunken_veins_mine_7');
  assert.equal(spec.isUnderground, true);
  assert.equal(spec.rules.cavalryAllowed, false);
  assert.equal(spec.rules.artilleryAllowed, false);
  assert.equal(DEEP_REACH_TACTICAL_RULES.shieldwallAllowed, false);
  assert.equal(mapDeepReachTacticalSpec('widows_notch'), null);
});
