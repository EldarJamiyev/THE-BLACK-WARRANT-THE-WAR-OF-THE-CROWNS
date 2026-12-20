import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { validateCampaignState } from '../game/storage.js';
import { SAVE_SCHEMA_VERSION, migrateSaveStateToV4, runMilitaryLogisticsPass } from '../game/living-realm.js';
import { MAP_LENSES, MAP_LENS_LEGENDS } from '../game/map-renderer.js';
import { GUIDED_FIRST_WEEK_BRIEFINGS } from '../game/onboarding.js';
import { resolveFriendlyDepots, tickLogisticsDaily } from '../game/logistics.js';
import {
  computeTerritorialFiscalImpact,
  getDynamicSupplyDepotsForPolity,
  establishMilitaryOccupation,
  selectTerritorialStatus
} from '../game/territorial-engine.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { CANON_SETTLEMENTS, POLITIES } from '../game/canon-data.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { isPartyAtLivingGrounds } from '../game/l5-settlement-renderer.js';

test('Living grounds allow local interaction only at a reached settlement', () => {
  const party = { locationId: 'blackthorne_keep', route: ['blackthorne_keep', 'frostgate'], edgeProgressKm: 0 };
  assert.equal(isPartyAtLivingGrounds(party, 'blackthorne_keep'), true);
  party.edgeProgressKm = 0.5;
  assert.equal(isPartyAtLivingGrounds(party, 'blackthorne_keep'), false);
  assert.equal(isPartyAtLivingGrounds(party, 'frostgate'), false);
  Object.assign(party, { locationId: 'frostgate', route: [], edgeProgressKm: 0 });
  assert.equal(isPartyAtLivingGrounds(party, 'frostgate'), true);
});

test('Settlement header follows legal ownership and labels temporary control', () => {
  const sim = new GameSimulation({ seed: 710 });
  const holding = sim.state.livingRealm.settlementStates.blackfen;
  const site = CANON_SETTLEMENTS.find(s => s.id === 'blackfen');
  const owner = POLITIES.find(p => p.id === 'valedorn').name;
  const occupier = POLITIES.find(p => p.id === 'garamov_domain').name;
  holding.controllerPolityId = 'garamov_domain';
  holding.occupation = { occupierPolityId: 'garamov_domain' };
  const header = () => renderSettlementHubHTML(site, 'lords_hall', sim).split('artisan-hub-3col')[0];
  assert.ok(header().includes(`${owner} · Occupied by ${occupier}`));
  holding.ownerPolityId = 'garamov_domain';
  holding.occupation = null;
  assert.ok(header().includes(`<small>${occupier}</small>`));
  assert.ok(!header().includes('Occupied by'));
});

test('Lost or besieged home depots cannot provide phantom supply', () => {
  const sim = new GameSimulation({ seed: 709 });
  const state = sim.state;
  state.politics.domainPermits = [];
  state.livingRealm.diplomaticPacts = [];
  for (const holding of Object.values(state.livingRealm.settlementStates)) {
    if (holding.ownerPolityId !== 'garamov_domain') continue;
    holding.controllerPolityId = 'ashen';
    holding.occupation = { occupierPolityId: 'ashen', legalOwnerId: 'garamov_domain' };
  }
  assert.equal(getDynamicSupplyDepotsForPolity(state, 'garamov_domain').size, 0);
  assert.equal(resolveFriendlyDepots(state, 'garamov_domain').size, 0);
  state.logistics.playerParty.locationId = 'blackthorne_keep';
  state.logistics.playerParty.route = [];
  state.logistics.blackBanner.carriedGrainT = 2;
  const grainBefore = state.economy.grainStoresT;
  tickLogisticsDaily(state.logistics, state.economy, false, false, {}, state);
  assert.ok(state.logistics.blackBanner.carriedGrainT <= 2);
  assert.equal(state.economy.grainStoresT, grainBefore);
  runMilitaryLogisticsPass(state, sim.graph);
  assert.equal(state.logistics.playerParty.supplyLineIntact, false);
});

test('Canonical 16 Map Lenses expose unique IDs, hotkeys, legends, and valid onboarding hints', () => {
  const ids = MAP_LENSES.map(l => l.id);
  const keys = MAP_LENSES.map(l => l.key);

  assert.equal(MAP_LENSES.length, 16, 'Expected exactly 16 authoritative MAP_LENSES');
  assert.equal(new Set(ids).size, 16, 'MAP_LENSES IDs must be unique');
  assert.equal(new Set(keys).size, 16, 'MAP_LENSES hotkeys must be unique');

  for (const required of ['political', 'parchment_atlas', 'wars_occupation', 'diplomacy', 'claims_dejure', 'frontier_writs', 'trade', 'supply', 'pops_unrest', 'electors', 'terrain', 'weather', 'fog_of_war', 'economy_wealth', 'military_garrison']) {
    assert.ok(ids.includes(required), `Missing canonical lens: ${required}`);
  }
  for (const lens of MAP_LENSES) {
    assert.ok(MAP_LENS_LEGENDS[lens.id], `Missing MAP_LENS_LEGENDS entry for ${lens.id}`);
    assert.ok(Array.isArray(MAP_LENS_LEGENDS[lens.id].items) && MAP_LENS_LEGENDS[lens.id].items.length > 0, `Empty legend items for ${lens.id}`);
  }
  for (const briefing of GUIDED_FIRST_WEEK_BRIEFINGS) {
    assert.ok(ids.includes(briefing.lensHint), `Day ${briefing.day} onboarding lensHint "${briefing.lensHint}" must exist in MAP_LENSES`);
  }
});

test('Save Schema v5 migration upgrades legacy snapshots, rejects future v6, and enforces livingRealm precedence', () => {
  assert.equal(SAVE_SCHEMA_VERSION, 5);
  const sim = new GameSimulation({ seed: 505 });
  const fresh = sim.toJSON();
  assert.equal(fresh.meta.schemaVersion, 5);

  const legacyV4 = structuredClone(fresh);
  legacyV4.meta.schemaVersion = 4;
  const migrated = migrateSaveStateToV4(legacyV4, sim.graph);
  assert.equal(migrated.meta.schemaVersion, 5);
  assert.ok(migrated.livingRealm?.settlementStates?.blackthorne_keep);

  const validCheck = validateCampaignState(migrated);
  assert.equal(validCheck.ok, true);

  // Conflicting legacy territorialControl vs livingRealm must obey livingRealm authority
  const conflictSnap = structuredClone(fresh);
  conflictSnap.livingRealm.settlementStates.blackfen.ownerPolityId = 'valedorn';
  conflictSnap.livingRealm.settlementStates.blackfen.controllerPolityId = 'garamov_domain';
  conflictSnap.livingRealm.settlementStates.blackfen.occupation = {
    active: true,
    occupierPolityId: 'garamov_domain',
    legalOwnerId: 'valedorn',
    occupiedDay: 4
  };
  conflictSnap.territorialControl = {
    settlements: {
      blackfen: { sovereignPolityId: 'ashen', occupierPolityId: null }
    }
  };
  const resolvedDepots = resolveFriendlyDepots(conflictSnap, 'garamov_domain');
  assert.ok(resolvedDepots.has('blackfen'), 'livingRealm.settlementStates must take precedence over stale legacy territorialControl');

  // Future schema version v6 must be rejected cleanly
  const futureV6 = structuredClone(fresh);
  futureV6.meta.schemaVersion = 6;
  const v6Check = validateCampaignState(futureV6);
  assert.equal(v6Check.ok, false);
  assert.throws(() => sim.importSnapshot(futureV6), /Unsupported save schema version/i);
});

test('Live occupation feeds territorial fiscal impact, depot resupply, and AI war summary', () => {
  const sim = new GameSimulation({ seed: 707 });
  const baseFiscal = computeTerritorialFiscalImpact(sim.state, 'garamov_domain');

  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: ['blackfen']
  });
  assert.equal(warRes.ok, true);
  const war = sim.state.livingRealm.activeWars.find(w => w.defenders.includes('valedorn'));

  const occ = establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: war.id,
    garrisonCommitted: 60
  });
  assert.equal(occ.ok, true);

  const view = selectTerritorialStatus(sim, 'blackfen');
  assert.equal(view.legalOwnerId, 'valedorn');
  assert.equal(view.controllerId, 'garamov_domain');
  assert.equal(view.isOccupied, true);

  const afterFiscal = computeTerritorialFiscalImpact(sim.state, 'garamov_domain');
  assert.ok(afterFiscal.occupiedHoldings > baseFiscal.occupiedHoldings);

  // Confirm live depots and tickLogisticsDaily honor occupied holding as forward depot
  const depots = resolveFriendlyDepots(sim.state, 'garamov_domain');
  assert.ok(depots.has('blackfen'), 'Occupied blackfen must resolve as forward depot for garamov_domain');

  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.state.logistics.playerParty.route = [];
  sim.state.logistics.blackBanner.carriedGrainT = 5;
  sim.state.economy.grainStoresT = 1000;
  tickLogisticsDaily(sim.state.logistics, sim.state.economy, false, false, {}, sim.state);
  assert.ok(sim.state.logistics.blackBanner.carriedGrainT > 10, 'tickLogisticsDaily must resupply from live occupied depot');

  // Cognitive prompt packet reflects live active war
  const isolde = sim.state.characters?.isolde_valemont || { id: 'isolde_valemont', name: 'Queen Isolde', polityId: 'valedorn', locationId: 'valedorn_city' };
  const packet = buildCognitivePromptPacket({
    character: isolde,
    simState: sim.state,
    graph: sim.graph,
    playerMessage: 'What are your terms?'
  });
  assert.ok(
    Array.isArray(packet.worldContext.activeWarsSummary)
    && packet.worldContext.activeWarsSummary.some(w => w.defender === 'valedorn' || w.attacker === 'valedorn'),
    'AI packet must surface live war state with Valedorn'
  );
});
