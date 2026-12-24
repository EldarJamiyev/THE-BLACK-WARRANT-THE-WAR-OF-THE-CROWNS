import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, AUTONOMOUS_AGENT_PROFILES, SUPPLEMENTAL_COGNITIVE_NPCS, getAuthoritativeCharacter, getCharacterCapabilities, getFullCharacterProfile } from '../game/npc-dossiers.js';
import { PERSISTENT_PRINCIPAL_IDS, createInitialPersistentNpcMemories } from '../game/persistent-npc-memory.js';
import { INITIAL_DIRECTED_EDGES } from '../game/living-realm.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { selectLocationDossier, selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import { TITLE_REPUTATION_REGISTRY } from '../game/title-reputation-registry.js';
import {
  MONOLITH_COMMANDER_ID, LEIF_HALVORSSON_CHARACTER,
  createInitialMonolithCommandState, applyMonolithCommandOrder,
  tickMonolithCommandDaily, getMonolithDispatchTravelDays,
  validateMonolithCommandState
} from '../game/monolith-command.js';

test('the Monolith command baseline separates network, sector, garrison and supply constraints', () => {
  const state = createInitialMonolithCommandState();
  assert.equal(MONOLITH_COMMANDER_ID, 'leif_halvorsson');
  assert.equal(LEIF_HALVORSSON_CHARACTER.name, 'Leif Halvorsson');
  assert.equal(state.commanderId, 'leif_halvorsson');
  assert.equal(state.network.networkMiles, 300);
  assert.equal(state.network.directCommandSectorMiles, 40);
  assert.equal(state.network.localAgricultureSurplusT, 0);
  assert.equal(state.network.nearestRiverDepotTransitDays, 18);
  assert.equal(state.garrison.authorized, 3200);
  assert.equal(state.garrison.onLine, 3200);
  assert.equal(state.payroll.arrearsDays, 60);
  assert.equal(validateMonolithCommandState(state).ok, true);
});

test('dispatch travel is finite and delayed by blizzard conditions', () => {
  assert.equal(getMonolithDispatchTravelDays(1, {}), 9);
  assert.equal(getMonolithDispatchTravelDays(6, {}), 14);
  assert.equal(getMonolithDispatchTravelDays(1, { isBlizzard: true }), 26);
});

test('Rovan or Hadran may request a recall, but only Leif decides after physical arrival', () => {
  const state = createInitialMonolithCommandState();
  const denied = applyMonolithCommandOrder(state, 'request_southern_recall', { issuerId: 'eldar_garamov', day: 1 });
  assert.equal(denied.ok, false);
  const requested = applyMonolithCommandOrder(state, 'request_southern_recall', { issuerId: 'rovan_iii', day: 1, weather: { isBlizzard: true } });
  assert.equal(requested.ok, true);
  assert.equal(state.pendingDispatches[0].daysRemaining, 26);
  for (let day = 1; day <= 26; day++) tickMonolithCommandDaily(state, { day });
  assert.equal(state.garrison.onLine, 3200);
  assert.equal(state.pendingDecisions[0].status, 'awaiting_commander');
  const accepted = applyMonolithCommandOrder(state, 'comply_with_southern_recall', { issuerId: 'leif_halvorsson', day: 27 });
  assert.equal(accepted.ok, true);
  assert.equal(state.garrison.onLine, 2400);
  assert.equal(state.garrison.rotationIntegrityPct, 75);
});

test('a 2,400-person watch records exposure after thirty days without inventing casualties', () => {
  const state = createInitialMonolithCommandState();
  applyMonolithCommandOrder(state, 'request_southern_recall', { issuerId: 'hadran_keld', day: 1 });
  for (let day = 1; day <= 9; day++) tickMonolithCommandDaily(state, { day });
  applyMonolithCommandOrder(state, 'comply_with_southern_recall', { issuerId: 'leif_halvorsson', day: 10 });
  for (let day = 11; day <= 39; day++) tickMonolithCommandDaily(state, { day });
  assert.equal(state.garrison.frostbiteCasualtyRiskMultiplier, 1);
  const events = tickMonolithCommandDaily(state, { day: 40 });
  assert.equal(state.garrison.frostbiteCasualtyRiskMultiplier, 3);
  assert.ok(events.some(message => /tripled recorded frostbite-casualty risk/i.test(message)));
});

test('local orders preserve distinct timber, civilian, feud and payroll consequences', () => {
  const state = createInitialMonolithCommandState();
  assert.equal(applyMonolithCommandOrder(state, 'reinforce_eastern_watch', { issuerId: 'leif_halvorsson', day: 1 }).ok, true);
  assert.equal(state.resources.foresterTension, 6);
  assert.equal(state.resources.charcoalOutputPct, 97);
  applyMonolithCommandOrder(state, 'raid_border_clans_for_cattle', { issuerId: 'leif_halvorsson', day: 2 });
  applyMonolithCommandOrder(state, 'burn_outlying_hay', { issuerId: 'leif_halvorsson', day: 3 });
  applyMonolithCommandOrder(state, 'issue_pay_scrip', { issuerId: 'leif_halvorsson', day: 4 });
  assert.equal(state.resources.borderClanFeudLevel, 1);
  assert.equal(state.resources.civilianTrustDelta, -12);
  assert.equal(state.payroll.scripBatchesIssued, 1);
  assert.equal(state.payroll.officialTender, false);
});

test('a 600-person escort leaves 2,600 men on the line and exposes key passes', () => {
  const state = createInitialMonolithCommandState();
  const result = applyMonolithCommandOrder(state, 'escort_southern_supply', { issuerId: 'leif_halvorsson', day: 1 });
  assert.equal(result.ok, true);
  assert.equal(state.garrison.onLine, 2600);
  assert.equal(state.garrison.keyPassesBlind, true);
  applyMonolithCommandOrder(state, 'restore_detachments', { issuerId: 'leif_halvorsson', day: 2 });
  assert.equal(state.garrison.onLine, 3200);
  assert.equal(state.garrison.keyPassesBlind, false);
});

test('Domain grain requires Eldar request, Aliya reserve review, actual stores and an 18-day journey', () => {
  const state = createInitialMonolithCommandState();
  const economy = { grainStoresT: 1900 };
  const result = applyMonolithCommandOrder(state, 'request_domain_grain', {
    issuerId: 'eldar_garamov', day: 1, tonnes: 120, economy
  });
  assert.equal(result.ok, true);
  assert.equal(economy.grainStoresT, 1900, 'Eldar’s request must not deduct grain before Aliya reviews it.');
  assert.equal(state.pendingDecisions[0].status, 'awaiting_civil_regent');
  const approvalEvents = tickMonolithCommandDaily(state, { day: 2, economy });
  assert.ok(approvalEvents.some(message => /Aliya countersigned 120 tonnes/i.test(message)));
  assert.equal(economy.grainStoresT, 1780);
  assert.equal(state.pendingDecisions[0].status, 'countersigned_and_dispatched');
  assert.equal(state.pendingDispatches[0].daysRemaining, 18);
  for (let day = 3; day <= 19; day++) tickMonolithCommandDaily(state, { day, economy });
  assert.equal(state.resources.receivedGrainT, 0);
  tickMonolithCommandDaily(state, { day: 20, economy });
  assert.equal(state.resources.receivedGrainT, 120);
});

test('Aliya refuses a release that breaches the protected 150-tonne Domain reserve', () => {
  const state = createInitialMonolithCommandState();
  const economy = { grainStoresT: 200 };
  assert.equal(applyMonolithCommandOrder(state, 'request_domain_grain', { issuerId:'eldar_garamov', day:1, tonnes:100, economy }).ok, true);
  const events = tickMonolithCommandDaily(state, { day:2, economy });
  assert.ok(events.some(message => /Aliya refused/i.test(message)));
  assert.equal(state.pendingDecisions[0].status, 'refused');
  assert.equal(economy.grainStoresT, 200);
  assert.equal(state.pendingDispatches.length, 0);
});

test('winter transitions record transport pressure rather than spawning free supplies', () => {
  const state = createInitialMonolithCommandState();
  assert.ok(tickMonolithCommandDaily(state, { day: 1, isWinter: true }).some(message => /desertion pressure/i.test(message)));
  tickMonolithCommandDaily(state, { day: 2, isWinter: false });
  assert.equal(state.environment.horseLosses, 1);
  assert.equal(state.environment.roadConditionPct, 95);
});


test('Leif is discoverable through the supplemental cognitive, autonomous, memory and literary systems without inflating the 139-character core', () => {
  const character = getAuthoritativeCharacter('leif_halvorsson');
  assert.equal(character.name, 'Leif Halvorsson');
  assert.ok(SUPPLEMENTAL_COGNITIVE_NPCS.some(item => item.id === 'leif_halvorsson'));
  assert.equal(ALL_COGNITIVE_NPCS.length, 139);
  assert.equal(AUTONOMOUS_AGENT_PROFILES.length, 65);
  assert.ok(AUTONOMOUS_AGENT_PROFILES.some(item => item.id === 'leif_halvorsson'));
  assert.equal(getCharacterCapabilities('leif_halvorsson').registryTier, 'supplemental_canonical_officer');
  assert.equal(getFullCharacterProfile(character).dailySchedule.length, 4);
  assert.ok(PERSISTENT_PRINCIPAL_IDS.includes('leif_halvorsson'));
  assert.ok(createInitialPersistentNpcMemories().leif_halvorsson);
  assert.ok(getCharacterLiteraryProfile('leif_halvorsson'));
  assert.ok(getExpandedCharacterJourney('leif_halvorsson'));
  const hasEdge = (fromId, toId, bondType) => INITIAL_DIRECTED_EDGES.some(edge =>
    edge.fromId === fromId && edge.toId === toId && edge.bondType === bondType
  );
  assert.ok(hasEdge('leif_halvorsson', 'hadran_keld', 'commissioned_command'));
  assert.ok(hasEdge('leif_halvorsson', 'valric_thornwall', 'jurisdictional_friction'));
  assert.ok(hasEdge('leif_halvorsson', 'roderan_garamov', 'unspoken_life_debt'));
  assert.ok(hasEdge('leif_halvorsson', 'eldar_garamov', 'inherited_debt_not_fealty'));
});

test('the Monolith location dossier exposes Leif and the saved live command ledger', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  assert.equal(sim.state.monolithCommand.garrison.onLine, 3200);
  assert.ok(sim.state.persistentNpcMemories.leif_halvorsson);
  const dossier = selectLocationDossier(sim, 'the_monolith');
  assert.equal(dossier.garrison, 3200);
  assert.equal(dossier.operationalCommand.commanderName, 'Leif Halvorsson');
  assert.equal(dossier.operationalCommand.networkMiles, 300);
  assert.equal(dossier.operationalCommand.directCommandSectorMiles, 40);
  assert.ok(selectSettlementPresence(sim, 'the_monolith').present.some(item => item.id === 'leif_halvorsson'));
  assert.ok(CANON_SETTLEMENTS.find(item => item.id === 'the_monolith').presentCharacters.includes('leif_halvorsson'));

  const titles = TITLE_REPUTATION_REGISTRY.find(item => item.id === 'lord_commander_monolith');
  assert.equal(titles.holderId, 'leif_halvorsson');
  assert.equal(titles.status, 'established');

  const snapshot = sim.toJSON();
  const restored = new GameSimulation({ seed: 17 });
  restored.importSnapshot(snapshot);
  assert.equal(restored.state.monolithCommand.garrison.authorized, 3200);
  assert.equal(restored.state.monolithCommand.commanderId, 'leif_halvorsson');
  assert.ok(restored.state.persistentNpcMemories.leif_halvorsson);

  const legacySnapshot = { ...snapshot };
  delete legacySnapshot.monolithCommand;
  const migrated = new GameSimulation({ seed: 18 });
  migrated.importSnapshot(legacySnapshot);
  assert.equal(migrated.state.monolithCommand.garrison.onLine, 3200);
});
