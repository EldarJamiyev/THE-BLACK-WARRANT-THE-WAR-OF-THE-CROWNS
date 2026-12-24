import test from 'node:test';
import assert from 'node:assert/strict';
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

test('Domain grain requires Eldar, Aliya countersign, actual stores and an 18-day journey', () => {
  const state = createInitialMonolithCommandState();
  const economy = { grainStoresT: 1900 };
  assert.equal(applyMonolithCommandOrder(state, 'dispatch_grain_to_monolith', {
    issuerId: 'eldar_garamov', day: 1, tonnes: 120, economy
  }).ok, false);
  const result = applyMonolithCommandOrder(state, 'dispatch_grain_to_monolith', {
    issuerId: 'eldar_garamov', authorizedBy: 'aliya_jamiyeva', day: 1, tonnes: 120, economy
  });
  assert.equal(result.ok, true);
  assert.equal(economy.grainStoresT, 1780);
  for (let day = 1; day <= 17; day++) tickMonolithCommandDaily(state, { day });
  assert.equal(state.resources.receivedGrainT, 0);
  tickMonolithCommandDaily(state, { day: 18 });
  assert.equal(state.resources.receivedGrainT, 120);
});

test('winter transitions record transport pressure rather than spawning free supplies', () => {
  const state = createInitialMonolithCommandState();
  assert.ok(tickMonolithCommandDaily(state, { day: 1, isWinter: true }).some(message => /desertion pressure/i.test(message)));
  tickMonolithCommandDaily(state, { day: 2, isWinter: false });
  assert.equal(state.environment.horseLosses, 1);
  assert.equal(state.environment.roadConditionPct, 95);
});
