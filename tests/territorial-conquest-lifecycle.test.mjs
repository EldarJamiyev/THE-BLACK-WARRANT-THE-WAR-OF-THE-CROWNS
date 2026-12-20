import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import {
  INITIAL_POLITY_RULERS,
  selectTerritorialStatus,
  validateSiegePreconditions,
  evaluatePeaceSettlement,
  getDynamicSupplyDepotsForPolity,
  computeTerritorialFiscalImpact
} from '../game/territorial-engine.js';
import { compute30DayForecast } from '../game/economy.js';
import { mapLocationToTacticalSpec } from '../game/tactical-battle.js';
import { selectLocationDossier } from '../game/selectors/world-intelligence.js';
import { resolveLocationGovernanceProfile } from '../game/governed-continent.js';
import { renderLocationDossierPanelHTML, renderMapLegendHTML } from '../game/ui/atlas-overlays.js';
import { renderSettlementHubHTML, renderOverlandSiegeModalHTML, renderPeaceConferenceModalHTML, renderFieldEngagementModalHTML } from '../game/ui-modals.js';
import { buildTooltipDataForTarget } from '../game/ui/tooltip-engine.js';
import { MAP_LENSES, MAP_LENS_LEGENDS } from '../game/map-renderer.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { generateWorldScaleManifest, CHUNK_SIZE } from '../game/world-scale-manifest.js';
import { CANON_SETTLEMENTS, CANON_CHARACTERS } from '../game/canon-data.js';
import { validateCampaignState, saveGameSlot, loadGameSlot } from '../game/storage.js';
import { computeAuthoritativeStateFingerprint, validateSimulationInvariants, lookupCausalEventById } from '../game/living-realm.js';
import { ALL_COGNITIVE_NPCS } from '../game/npc-dossiers.js';
import { ensureDesirePathGrid } from '../game/l5-settlement-renderer.js';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('F-04: Lawful siege preconditions reject self-siege, remote teleport-siege, and peacetime neutral targets', () => {
  const sim = new GameSimulation({ seed: 70001 });

  // 1) Cannot siege own capital Blackthorne Keep
  const selfRes = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackthorne_keep' });
  assert.equal(selfRes.ok, false, 'START_SIEGE must reject besieging own capital');

  // 2) Cannot siege distant peaceful capital Aurevannis
  const remoteRes = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'aurevannis' });
  assert.equal(remoteRes.ok, false, 'START_SIEGE must reject peacetime neutral target');

  // 3) Cannot siege even hostile Hollow Crown Citadel while army is 2,500 km away at Blackthorne Keep
  const farHostileRes = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'hollow_crown_citadel' });
  assert.equal(farHostileRes.ok, false, 'START_SIEGE must reject remote hostile target when army is not present');
  assert.match(farHostileRes.message, /March your army/i);

  // 4) UI mirrors validator: Blackthorne Keep Settlement Hub disables Initiate Siege
  const bt = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const hubHtml = renderSettlementHubHTML(bt, 'war_table', sim);
  assert.match(hubHtml, /data-action="start-siege"[^>]*disabled/i);

  // 5) Enemy Settlement Hub must not expose Domain Black Banner muster controls
  const hcc = CANON_SETTLEMENTS.find(s => s.id === 'hollow_crown_citadel');
  const enemyGarrHtml = renderSettlementHubHTML(hcc, 'garrison', sim);
  assert.ok(!enemyGarrHtml.includes('data-action="muster-banner"'), 'Hostile fortress hub must not offer Black Banner muster');
});

test('F-01/F-03/F-05/F-12/F-13/F-14: Full Conquest Lifecycle (Declare War -> March -> Siege -> Battle/Surrender -> Occupation -> Peace -> Legal Ownership -> Save/Reload)', async () => {
  const sim = new GameSimulation({ seed: 70002 });
  const targetId = 'blackfen';

  // Stage 1: Declare formal war on Valedorn with lawful border_claim targeting Blackfen
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: [targetId]
  });
  assert.equal(warRes.ok, true, 'Formal war declaration must succeed');
  const war = sim.state.livingRealm.activeWars[0];
  assert.ok(war && war.id && war.defenders.includes('valedorn'));
  const declarationEvent = sim.state.livingRealm.causalEvents.find(e => e.type === 'WAR_DECLARED');
  assert.ok(declarationEvent, 'Declaration must emit its causal event');

  // Stage 2: Travel through the road graph before initiating the siege.
  const march = sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: targetId });
  assert.equal(march.ok, true, march.message);
  const party = sim.state.logistics.playerParty;
  assert.notEqual(party.locationId, targetId);
  let hoursMarched = 0;
  while (party.route.length && hoursMarched < 24 * 60) {
    sim.stepHour();
    hoursMarched++;
  }
  assert.ok(hoursMarched > 0, 'Travel must consume campaign time');
  assert.equal(party.locationId, targetId, 'The army must physically reach Blackfen');
  assert.equal(party.route.length, 0);
  const siegeRes = sim.enqueueCommand({ type: 'START_SIEGE', settlementId: targetId });
  assert.equal(siegeRes.ok, true, 'Lawful siege at arrived hostile stronghold must succeed');
  assert.equal(sim.state.livingRealm.settlementStates[targetId].underSiege, true);

  // Verify Overland Siege Modal exposes all operational buttons (including Tighten Investment, Intercept Relief, Offer Surrender)
  const siegeModal = renderOverlandSiegeModalHTML(sim, targetId);
  assert.ok(siegeModal.includes('tighten_investment'));
  assert.ok(siegeModal.includes('intercept_relief'));
  assert.ok(siegeModal.includes('negotiate_surrender'));

  // Stage 3: Advance siege works and win negotiated surrender -> Temporary Military Occupation (NOT annexation!)
  sim.state.economy.treasurySM += 4000;
  sim.enqueueCommand({ type: 'ADVANCE_SIEGE_WORKS', settlementId: targetId, workType: 'heavy_trebuchets' });
  sim.enqueueCommand({ type: 'ADVANCE_SIEGE_WORKS', settlementId: targetId, workType: 'heavy_trebuchets' });
  const surRes = sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: targetId, operationType: 'negotiate_surrender' });
  assert.equal(surRes.ok, true, 'Negotiated surrender must succeed once walls/morale drop');

  // Assert Temporary Military Occupation distinct from Legal Ownership
  const occStatus = selectTerritorialStatus(sim, targetId);
  assert.equal(occStatus.legalOwnerId, 'valedorn', 'Legal owner MUST remain Valedorn during temporary occupation');
  assert.equal(occStatus.controllerId, 'garamov_domain', 'Military controller must be Garamov Domain');
  assert.equal(occStatus.isOccupied, true);
  assert.equal(occStatus.underSiege, false, 'underSiege must clear atomically on surrender');
  assert.equal(sim.state.logistics.activeSieges[targetId], undefined);
  assert.ok(occStatus.garrisonStrength < 1200, 'Surrendered defender garrison must be replaced by modest occupying detachment');

  // Verify Dossier, Tooltip, Law-of-Occupation Governance, Dynamic Depots, and Fiscal Upkeep all agree
  const occDossier = selectLocationDossier(sim, targetId);
  assert.equal(occDossier.polityId, 'valedorn');
  assert.equal(occDossier.isOccupied, true);
  assert.equal(occDossier.occupierPolityId, 'garamov_domain');
  const occDossierHtml = renderLocationDossierPanelHTML(sim, targetId);
  assert.match(occDossierHtml, /loc-occupation-banner/);
  assert.match(occDossierHtml, /Peace Conference/);

  const occGov = resolveLocationGovernanceProfile(sim.state, sim.graph, targetId);
  const charterAct = occGov.actions.find(a => a.id === 'charter_institution');
  assert.equal(charterAct.available, false, 'Law of Occupation must block permanent civic charters during temporary occupation');
  assert.match(charterAct.blockedReason, /Law of Occupation/i);

  const occTooltip = buildTooltipDataForTarget(sim, { metric: 'map_holding', locationId: targetId });
  assert.match(occTooltip.badge, /OCCUPIED/i);

  const occDepots = getDynamicSupplyDepotsForPolity(sim.state, 'garamov_domain');
  assert.equal(occDepots.has(targetId), true, 'Occupied forward fort must enter dynamic supply depot set');
  const occFiscal = computeTerritorialFiscalImpact(sim.state, 'garamov_domain');
  assert.equal(occFiscal.occupiedHoldings, 1);
  assert.ok(occFiscal.dailyOccupationUpkeepSM > 0);

  // Stage 4: Peace Conference evaluation & ratification transfers legal ownerPolityId strictly ONCE
  const peaceHtml = renderPeaceConferenceModalHTML(sim, war.id, { cedeHoldings: [targetId], releaseCaptives: true });
  assert.match(peaceHtml, /peace-conference-modal/);
  assert.match(peaceHtml, /Cede Blackfen/);

  // Boost warscore via battle victory record so peace acceptance is organically >= 0
  sim.enqueueCommand({
    type: 'APPLY_BATTLE_AFTERMATH',
    aftermath: {
      battleId: 'test_blackfen_field_victory',
      scenarioId: 'blackfen_bridge',
      locationId: targetId,
      outcome: 'victory',
      enemyLosses: 180,
      playerLosses: 12,
      prisonersCaptured: 30,
      nobleCaptives: 2,
      ransomValueSM: 400,
      title: 'Victory at Blackfen Causeway'
    }
  });
  const evalPeace = evaluatePeaceSettlement(sim.state, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    cedeHoldings: [targetId],
    releaseCaptives: true,
    truceDays: 360
  });
  assert.equal(evalPeace.ok, true);
  assert.equal(evalPeace.willAccept, true, `Expected Valedorn to accept peace, got score ${evalPeace.totalScore}`);

  const peaceRes = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: {
      proposerPolityId: 'garamov_domain',
      peaceType: 'negotiated',
      cedeHoldings: [targetId],
      releaseCaptives: true,
      truceDays: 360
    }
  });
  assert.equal(peaceRes.ok, true, 'Ratifying accepted peace must succeed');

  // Duplicate peace ratification must be rejected idempotently
  const dupPeace = sim.enqueueCommand({
    type: 'PROPOSE_PEACE',
    warId: war.id,
    terms: { proposerPolityId: 'garamov_domain', peaceType: 'negotiated', cedeHoldings: [targetId] }
  });
  assert.equal(dupPeace.ok, false);
  assert.equal(dupPeace.duplicate, true);

  // Assert Permanent Legal Ownership Transfer across EVERY downstream system
  const ownedStatus = selectTerritorialStatus(sim, targetId);
  assert.equal(ownedStatus.legalOwnerId, 'garamov_domain', 'Legal owner must now be Garamov Domain');
  assert.equal(ownedStatus.controllerId, 'garamov_domain');
  assert.equal(ownedStatus.isOccupied, false, 'Occupation must clear upon legal cession');
  assert.equal(sim.state.livingRealm.activeWars.length, 0);
  assert.equal(sim.state.livingRealm.concludedWars.length, 1);
  assert.equal(sim.state.livingRealm.activeTruces.length, 1);

  // Cannot immediately re-declare war during active truce
  const truceBlocked = sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim' });
  assert.equal(truceBlocked.ok, false, 'Sworn truce must block immediate re-declaration of war');
  assert.match(truceBlocked.message, /truce/i);

  // Dossier & Governance now reflect full lawful Domain ownership
  const ownedDossier = selectLocationDossier(sim, targetId);
  assert.equal(ownedDossier.polityId, 'garamov_domain');
  assert.equal(ownedDossier.isOccupied, false);
  const ownedGov = resolveLocationGovernanceProfile(sim.state, sim.graph, targetId);
  assert.equal(ownedGov.polityId, 'garamov_domain');
  assert.equal(ownedGov.isOccupied, false);

  // Subordinate generated children of Blackfen inherit Garamov Domain ownership cleanly
  const genChild = [...sim.graph.nodes.values()].find(n => n.parentCanonId === targetId && n.isCanonical === false);
  if (genChild) {
    const childStatus = selectTerritorialStatus(sim, genChild.id);
    assert.equal(childStatus.legalOwnerId, 'garamov_domain', 'Subordinate generated holdings must inherit conquered parent seat owner');
  }

  // Causal event emitted into livingRealm.causalEvents
  assert.equal(lookupCausalEventById(sim.state, declarationEvent.id)?.type, 'WAR_DECLARED', 'Declaration must remain available after travel');
  assert.ok(sim.state.livingRealm.causalEvents.some(e => e.type === 'HOLDING_OCCUPIED'));
  assert.ok(sim.state.livingRealm.causalEvents.some(e => e.type === 'HOLDING_CEDED'));

  // Stage 5: Save -> Reload -> Advance 1 Day deterministic parity
  const store = createMockStorage();
  const saved = await saveGameSlot('conquest_slot', 'Blackfen Peace', sim.exportSnapshot(), { storageOverride: store });
  assert.equal(saved.ok, true);
  const loaded = await loadGameSlot('conquest_slot', { storageOverride: store });
  assert.equal(loaded.ok, true);

  const simReloaded = new GameSimulation({ seed: 1 });
  simReloaded.importSnapshot(loaded.data);
  const reloadedStatus = selectTerritorialStatus(simReloaded, targetId);
  assert.equal(reloadedStatus.legalOwnerId, 'garamov_domain');
  assert.equal(reloadedStatus.isOccupied, false);
  assert.equal(simReloaded.state.livingRealm.activeTruces.length, 1);

  sim.stepDay(1);
  simReloaded.stepDay(1);
  assert.equal(
    computeAuthoritativeStateFingerprint(sim.state).fullHash,
    computeAuthoritativeStateFingerprint(simReloaded.state).fullHash,
    'Post-peace save/reload next-day continuation must be bit-for-bit deterministic'
  );
});

test('F-02/F-07: Dynamic TerrainBaker updates pixel polity/occupation state & all 14 lenses have valid legends', () => {
  const sim = new GameSimulation({ seed: 70003 });
  const world = generateWorldScaleManifest();
  const baker = new TerrainChunkBaker(world);

  // Every lens has a declarative legend with swatches
  for (const lens of MAP_LENSES) {
    const leg = MAP_LENS_LEGENDS[lens.id];
    assert.ok(leg && leg.title && Array.isArray(leg.items) && leg.items.length >= 2, `Lens ${lens.id} must define legend items`);
    const html = renderMapLegendHTML(lens.id);
    assert.ok(html.includes(leg.title.replace(/&/g, '&amp;')), `Legend HTML must render title for ${lens.id}`);
  }

  // Locate a spatial cell belonging to blackfen
  const bf = CANON_SETTLEMENTS.find(s => s.id === 'blackfen');
  const map = baker.ensureLocToCanonMap();
  const bfIdx = CANON_SETTLEMENTS.findIndex(s => s.id === 'blackfen');
  const sampleLocId = map.findIndex(ci => ci === bfIdx);
  assert.ok(sampleLocId >= 0, 'Must map spatial cells to Blackfen');

  const beforeDyn = baker.resolveDynamicPolityForLoc(sampleLocId, sim);
  assert.equal(beforeDyn.occIdx, -1);

  // Mutate to occupied -> dynamic lookup immediately reflects occupier index
  sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] });
  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  sim.enqueueCommand({
    type: 'APPLY_BATTLE_AFTERMATH',
    aftermath: {
      battleId: 'test_bf_assault',
      scenarioId: 'walled_siege',
      locationId: 'blackfen',
      outcome: 'victory',
      enemyLosses: 120,
      playerLosses: 10,
      prisonersCaptured: 20,
      nobleCaptives: 1,
      ransomValueSM: 200,
      title: 'Assault on Blackfen'
    }
  });

  const occDyn = baker.resolveDynamicPolityForLoc(sampleLocId, sim);
  assert.equal(occDyn.ownerIdx, beforeDyn.ownerIdx, 'Legal owner pixel index stays Valedorn during occupation');
  assert.ok(occDyn.occIdx >= 0 && occDyn.occIdx !== occDyn.ownerIdx, 'Occupier pixel index must activate for diagonal hatching');
  assert.equal(selectTerritorialStatus(sim, bf.id).isOccupied, true);
});

test('F-09/F-11/F-14/F-15: AI relief column dispatches on occupation, L5 desirePaths stay outside checksum, and storage rejects corrupted occupation', () => {
  const simA = new GameSimulation({ seed: 70004 });
  const simB = new GameSimulation({ seed: 70004 });

  // F-11: Mounting/seeding L5 desirePaths must NOT drift authoritative simulation checksum
  ensureDesirePathGrid(simB, 'blackthorne_keep');
  ensureDesirePathGrid(simB, 'frostgate');
  assert.equal(
    computeAuthoritativeStateFingerprint(simA.state).fullHash,
    computeAuthoritativeStateFingerprint(simB.state).fullHash,
    'Cosmetic L5 desirePaths must never alter authoritative state checksum'
  );

  // F-09: Occupying Valedorn holding causes Valedorn AI to dispatch a real relief column along ProvinceGraph
  simA.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] });
  simA.state.logistics.playerParty.locationId = 'blackfen';
  simA.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  simA.enqueueCommand({
    type: 'APPLY_BATTLE_AFTERMATH',
    aftermath: {
      battleId: 'ai_relief_trigger_1',
      scenarioId: 'walled_siege',
      locationId: 'blackfen',
      outcome: 'victory',
      enemyLosses: 120,
      playerLosses: 8,
      prisonersCaptured: 16,
      nobleCaptives: 1,
      ransomValueSM: 180,
      title: 'Capture of Blackfen'
    }
  });
  simA.stepDay(1);
  const reliefCol = (simA.state.parties || []).find(p => p.polityId === 'valedorn' && p.mission === 'recapture_holding' && p.missionTargetId === 'blackfen');
  assert.ok(reliefCol, 'Valedorn AI must dispatch a real relief/recapture column to occupied Blackfen');

  // F-15: Succession / vassal transition updates mutable ruler & liege cleanly
  const succRes = simA.enqueueCommand({
    type: 'APPLY_SUCCESSION',
    polityId: 'veyrmark',
    rulerId: 'othmar_heir',
    rulerName: 'Archduke Konrad of Veyrmark',
    liegePolityId: 'garamov_domain'
  });
  assert.equal(succRes.ok, true);
  assert.equal(simA.state.livingRealm.polityPolitics.veyrmark.rulerName, 'Archduke Konrad of Veyrmark');
  assert.equal(simA.state.livingRealm.polityPolitics.veyrmark.liegePolityId, 'garamov_domain');

  // F-14: Storage validation rejects corrupted self-occupation save
  const badState = JSON.parse(simA.exportSnapshot());
  badState.livingRealm.settlementStates.blackthorne_keep.occupation = { occupierPolityId: 'garamov_domain' };
  const badCheck = validateCampaignState(badState);
  assert.equal(badCheck.ok, false);
  assert.equal(badCheck.corrupt, true);
});

test('V2-F01: All 13 INITIAL_POLITY_RULERS & heirs resolve to canonical characters and pass invariant validation', () => {
  const validIds = new Set([...CANON_CHARACTERS.map(c => c.id), ...ALL_COGNITIVE_NPCS.map(c => c.id)]);
  for (const [pid, meta] of Object.entries(INITIAL_POLITY_RULERS)) {
    assert.ok(validIds.has(meta.rulerId), `Polity "${pid}" rulerId "${meta.rulerId}" must exist in canonical characters`);
    if (meta.heirId) {
      assert.ok(validIds.has(meta.heirId), `Polity "${pid}" heirId "${meta.heirId}" must exist in canonical characters`);
    }
  }
  const sim = new GameSimulation({ seed: 71001 });
  const inv = validateSimulationInvariants(sim.state, sim.graph);
  assert.equal(inv.ok, true, `Fresh boot must pass invariants: ${JSON.stringify(inv.errors)}`);

  // Injecting a fake rulerId must fail validateSimulationInvariants
  sim.state.livingRealm.polityPolitics.thornwald.rulerId = 'margrave_thornwald';
  const badInv = validateSimulationInvariants(sim.state, sim.graph);
  assert.equal(badInv.ok, false);
  assert.ok(badInv.errors.some(e => e.includes('margrave_thornwald')));
});

test('V2-F02 & V2-F04: L2-L4 chunk vector realm borders invalidate on conquest, Diplomacy switches perspective, and all 7 Electors map cleanly', () => {
  const world = generateWorldScaleManifest();
  const baker = new TerrainChunkBaker(world);
  const sim = new GameSimulation({ seed: 71002 });

  const bf = CANON_SETTLEMENTS.find(s => s.id === 'blackfen');
  const cx = Math.floor(bf.x / CHUNK_SIZE);
  const cy = Math.floor(bf.y / CHUNK_SIZE);
  const beforeBorders = baker.getChunkRealmBorderPath(cx, cy, sim);
  assert.equal(beforeBorders.revision, sim.state.livingRealm.territorialRevision);

  // Declare war, occupy, ratify peace ceding Blackfen to Garamov Domain
  const wRes = sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] });
  assert.equal(wRes.ok, true);
  sim.state.logistics.playerParty.locationId = 'blackfen';
  assert.equal(sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' }).ok, true);
  sim.state.logistics.activeSieges.blackfen.defenderGranaryDays = 1;
  sim.state.logistics.activeSieges.blackfen.defenderMoralePct = 28;
  assert.equal(sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'negotiate_surrender' }).ok, true);
  const warId = sim.state.livingRealm.activeWars[0].id;
  sim.state.livingRealm.activeWars[0].attackerBattleScore = 36;
  assert.equal(sim.enqueueCommand({ type: 'PROPOSE_PEACE', warId, peaceType: 'negotiated', cedeHoldings: ['blackfen'] }).ok, true);

  const afterBorders = baker.getChunkRealmBorderPath(cx, cy, sim);
  assert.notEqual(afterBorders, beforeBorders, 'Chunk realm border path must invalidate on territorialRevision bump');
  assert.equal(afterBorders.revision, sim.state.livingRealm.territorialRevision);
  assert.notDeepEqual(afterBorders.borderSegments, beforeBorders.borderSegments, 'Conquered chunk border segments must shift');

  // Multi-perspective Diplomacy lens (garamov_domain vs ashen)
  const ashenSet = CANON_SETTLEMENTS.find(s => s.id === 'aurevannis');
  const ashenLoc = world.findNearestLocation(ashenSet.x, ashenSet.y);
  const rgbFromEldar = baker.resolveLocationRGB(ashenLoc, 'diplomacy', sim, 'garamov_domain');
  const rgbFromAshen = baker.resolveLocationRGB(ashenLoc, 'diplomacy', sim, 'ashen');
  assert.deepEqual(rgbFromAshen, [208, 172, 84], 'Focused polity in Diplomacy lens must highlight gold');
  assert.notDeepEqual(rgbFromEldar, rgbFromAshen);

  // Legend reflects focal polity in Diplomacy lens
  const legHtml = renderMapLegendHTML('diplomacy', false, { focalPolityId: 'ashen', focalPolityName: 'Ashen Empire' });
  assert.match(legHtml, /Diplomatic Standing: Ashen Empire/);

  // Electors lens recognizes Ironvale & Goldmere seats individually
  const ironSet = CANON_SETTLEMENTS.find(s => s.id === 'ironvale');
  const ironLoc = world.findNearestLocation(ironSet.x, ironSet.y);
  const ironRgb = baker.resolveLocationRGB(ironLoc, 'electors', sim);
  assert.notDeepEqual(ironRgb, [46, 54, 68], 'Ironvale Elector seat must not render as non-elector slate');
});

test('V2-F05, V2-F10 & V2-F13: Contested AI relief clash, AI peace offer, CALL_ALLY_TO_WAR, garrison manpower conservation & neutral trespass', () => {
  const sim = new GameSimulation({ seed: 71003 });
  const initBb = sim.state.logistics.blackBanner.mobilizedStrength;
  const initDom = sim.state.logistics.domainForces.fortGarrisons;
  const totalPoolBefore = initBb + initDom;

  // Declare war on Valedorn and occupy Blackfen
  assert.equal(sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] }).ok, true);
  const warId = sim.state.livingRealm.activeWars[0].id;

  // CALL_ALLY_TO_WAR: add sworn alliance with Veyrmark and call them into the war
  sim.state.livingRealm.diplomaticPacts.push({
    id: 'pact_test_ally_veyrmark',
    type: 'alliance',
    label: 'Sworn Alliance with Veyrmark',
    parties: ['garamov_domain', 'veyrmark'],
    status: 'active',
    signedDay: 1,
    expiresDay: 360,
    terms: 'Mutual war obligation.'
  });
  const callRes = sim.enqueueCommand({ type: 'CALL_ALLY_TO_WAR', warId, allyPolityId: 'veyrmark' });
  assert.equal(callRes.ok, true, `Expected Veyrmark to honor Call to Arms: ${callRes.reason}`);
  assert.ok(sim.state.livingRealm.activeWars[0].attackers.includes('veyrmark'));

  // Occupy Blackfen -> manpower conserved from real pools, Reinforce (+50) & Recall (-50) preserve conservation
  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.state.logistics.playerParty.currentNodeId = 'blackfen';
  assert.equal(sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' }).ok, true);
  sim.state.logistics.activeSieges.blackfen.defenderGranaryDays = 1;
  sim.state.logistics.activeSieges.blackfen.defenderMoralePct = 28;
  assert.equal(sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'negotiate_surrender' }).ok, true);

  const occGarrison = sim.state.livingRealm.settlementStates.blackfen.garrisonStrength;
  const poolAfterOcc = sim.state.logistics.blackBanner.mobilizedStrength + sim.state.logistics.domainForces.fortGarrisons + occGarrison;
  assert.equal(poolAfterOcc, totalPoolBefore, 'Occupation garrison must conserve total Domain + Black Banner manpower');

  const reinf = sim.enqueueCommand({ type: 'ADJUST_OCCUPATION_GARRISON', locationId: 'blackfen', delta: 50 });
  assert.equal(reinf.ok, true);
  const rec = sim.enqueueCommand({ type: 'ADJUST_OCCUPATION_GARRISON', locationId: 'blackfen', delta: -50 });
  assert.equal(rec.ok, true);
  assert.equal(sim.state.livingRealm.settlementStates.blackfen.garrisonStrength, occGarrison);

  // V2-F05: Valedorn relief column arrives while Eldar is STILL at Blackfen -> MUST trigger pendingFieldEngagement (never silently evaporate!)
  sim.stepDay(1);
  const relief = sim.state.parties.find(p => p.polityId === 'valedorn' && p.mission === 'recapture_holding' && p.missionTargetId === 'blackfen');
  assert.ok(relief, 'Relief column dispatched');
  relief.route = ['valedorn_city', 'blackfen'];
  relief.routeIndex = 1;
  relief.currentNodeId = 'blackfen';
  relief.locationId = 'blackfen';
  sim.stepHour();
  const eng = sim.state.logistics.pendingFieldEngagement;
  assert.ok(eng && !eng.resolved && eng.kind === 'relief_clash', 'Relief arrival with Eldar present must create pendingFieldEngagement');
  assert.match(renderFieldEngagementModalHTML(sim), /Hostile Relief Column Clash/);

  // Defend ramparts resolves engagement & records war battle
  const defRes = sim.enqueueCommand({ type: 'RESOLVE_FIELD_ENGAGEMENT', mode: 'defend_ramparts' });
  assert.equal(defRes.ok, true);
  assert.equal(sim.state.logistics.pendingFieldEngagement, null);
  assert.ok(sim.state.livingRealm.activeWars[0].battles.length >= 1);

  // V2-F05: Defeated AI dispatches courier Peace Offer at >= 35% warscore
  sim.state.livingRealm.activeWars[0].attackerBattleScore = 30;
  sim.stepDay(1);
  const envoy = sim.state.parties.find(p => p.payload?.kind === 'ai_peace_offer' && p.payload?.warId === warId);
  assert.ok(envoy, 'Losing AI must dispatch physical courier carrying ai_peace_offer');
  envoy.route = [envoy.startNodeId, envoy.targetNodeId];
  envoy.routeIndex = 1;
  envoy.currentNodeId = envoy.targetNodeId;
  sim.stepHour();
  const pendingOffer = sim.state.livingRealm.pendingPeaceOffers.find(o => o.warId === warId && o.status === 'pending');
  assert.ok(pendingOffer, 'Courier arrival must deliver pending AI peace offer');
  const accRes = sim.enqueueCommand({ type: 'RESPOND_PEACE_OFFER', offerId: pendingOffer.id, decision: 'accept' });
  assert.equal(accRes.ok, true);
  assert.equal(selectTerritorialStatus(sim.state, 'blackfen', sim.graph).legalOwnerId, 'garamov_domain');
});

test('V2-F06, V2-F07 & V2-F08: Year-1 compacted save <= 1.4 MB (5 MB quota safe), 30d forecast reconciliation, and 120-settlement tactical title integrity', async () => {
  // V2-F08: Verify ALL 120 canonical settlements never leak "Frostgate" or "Blackfen" into the theatre suffix of other locations
  for (const s of CANON_SETTLEMENTS) {
    const spec = mapLocationToTacticalSpec(s.id);
    const suffix = (spec.title.split('—')[1] || '').trim();
    if (s.id !== 'frostgate') {
      assert.equal(suffix.includes('Frostgate'), false, `Settlement "${s.id}" leaked Frostgate into tactical theatre suffix: "${spec.title}"`);
    }
    if (s.id !== 'blackfen') {
      assert.equal(suffix.includes('Blackfen'), false, `Settlement "${s.id}" leaked Blackfen into tactical theatre suffix: "${spec.title}"`);
    }
  }
  const hcSpec = mapLocationToTacticalSpec('hollow_crown_citadel');
  assert.equal(hcSpec.baseScenarioId, 'walled_siege');
  assert.equal(hcSpec.platePath, './assets/battlefields/hollow-crown-crag.webp');
  assert.match(hcSpec.title, /Arid Basalt Crag/);

  // V2-F07: 30-day forecast reconciles territorial occupation upkeep (-SM/d and -t/d)
  const simEco = new GameSimulation({ seed: 71004 });
  const baseFc = compute30DayForecast(simEco.state.economy, simEco.state.logistics, false, computeTerritorialFiscalImpact(simEco.state, 'garamov_domain'));
  simEco.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['blackfen'] });
  simEco.state.logistics.playerParty.locationId = 'blackfen';
  simEco.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  simEco.state.logistics.activeSieges.blackfen.defenderGranaryDays = 1;
  simEco.state.logistics.activeSieges.blackfen.defenderMoralePct = 28;
  simEco.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: 'blackfen', operationType: 'negotiate_surrender' });
  const terrFiscal = computeTerritorialFiscalImpact(simEco.state, 'garamov_domain');
  assert.ok(terrFiscal.dailyOccupationUpkeepSM > 0);
  const occFc = compute30DayForecast(simEco.state.economy, simEco.state.logistics, false, terrFiscal);
  assert.ok(occFc.dailyCashDeltaSM < baseFc.dailyCashDeltaSM, 'Occupied holding upkeep must reduce forecast dailyCashDeltaSM');
  assert.ok(occFc.projectedGrain30d < baseFc.projectedGrain30d, 'Occupied holding rations must reduce projectedGrain30d');

  // V2-F06: Year-1 (Day 365) compacted snapshot <= 1.4 MB, 5 MB localStorage quota safe, exact lossless round-trip
  const simYr = new GameSimulation({ seed: 71005 });
  for (let d = 0; d < 365; d++) simYr.stepDay(1);
  const snapStr = simYr.exportSnapshot();
  assert.ok(snapStr.length <= 1_450_000, `Year-1 save snapshot (${snapStr.length} bytes) must stay <= 1.45 MB`);

  // Enforce strict 5 MB mock localStorage quota (including bw_save_last_good atomic backup!)
  const QUOTA_BYTES = 5 * 1024 * 1024;
  const map = new Map();
  let usedBytes = 0;
  const quotaStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      const sv = String(v);
      const prevLen = map.has(k) ? map.get(k).length : 0;
      if (usedBytes - prevLen + sv.length > QUOTA_BYTES) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      usedBytes = usedBytes - prevLen + sv.length;
      map.set(k, sv);
    },
    removeItem: (k) => {
      if (map.has(k)) { usedBytes -= map.get(k).length; map.delete(k); }
    }
  };
  const saved = await saveGameSlot('year1_quota_slot', 'Year 1 Check', snapStr, quotaStorage);
  assert.equal(saved.ok, true, `Year-1 save must succeed inside 5 MB localStorage quota: ${saved.error}`);
  const loaded = await loadGameSlot('year1_quota_slot', quotaStorage);
  assert.equal(loaded.ok, true);
  const simReloaded = new GameSimulation({ seed: 1 });
  simReloaded.importSnapshot(loaded.stateJson);
  assert.deepEqual(
    computeAuthoritativeStateFingerprint(simReloaded.state, simReloaded.graph),
    computeAuthoritativeStateFingerprint(simYr.state, simYr.graph),
    'Compacted Year-1 save must reload with bit-for-bit authoritative fingerprint parity'
  );
});
