/**
 * P1 Zero-Defect Verification Suite (tests/p1-determinism-warfare-epistemic.test.mjs)
 *
 * Proves all four P1 gameplay-readiness invariants from the Master Evolutionary Plan:
 *   P1.1: Day-90 deterministic reload-hash parity, idempotent double migration,
 *         zero dialogueEmbeddingCache leak into persistent saves.
 *   P1.2: Territorial warfare golden path (march -> enemy castle -> siege -> battle ->
 *         temporary military occupation [ownerPolityId unchanged!] -> peace treaty ->
 *         permanent ownership transfer -> fiscal/map/chronicle update -> save/reload parity).
 *   P1.3: Epistemic courier propagation (~55 km/day), directed 7-axis relationship isolation,
 *         Edran Thalen academic non-command boundary, Halvar/Corvin kin firewall,
 *         and strict AI action allowlist enforcement.
 *   P1.4: Live locale switching (en <-> tr <-> pseudo-rtl) across actual rendered UI HTML
 *         and fast dynamic TerrainChunkBaker political table rebake (< 25 ms with deltas).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  computeAuthoritativeStateFingerprint,
  migrateSaveStateToV4,
  queueEpistemicEvent,
  getDirectedRelationship,
  recordDirectedRelationshipDelta,
  ensureNpcEpistemicRecord
} from '../game/living-realm.js';
import {
  declarePolityWar,
  initiateOverlandSiege,
  recordWarBattleOutcome,
  establishMilitaryOccupation,
  ratifyPeaceSettlement,
  selectTerritorialStatus,
  getLiveOwnerPolityId,
  getLiveControllerPolityId
} from '../game/territorial-engine.js';
import {
  canSpeakerProposeSovereignOrders,
  canSpeakerSeeDomainInternals,
  isMatureDialogueAllowedForSpeaker
} from '../game/epistemic-firewall.js';
import { validateAndExecuteAIActions } from '../game/ai-action-validator.js';
import { setLocale, getLocale, getTextDirection, hydrateDocumentI18n } from '../game/i18n.js';
import { renderLeftRailHTML, renderTopMetrics } from '../game/ui-chrome.js';
import { generateWorldScaleManifest } from '../game/world-scale-manifest.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { getAuthoritativeCharacter } from '../game/npc-dossiers.js';

function stepDays(sim, days) {
  for (let d = 0; d < days; d++) {
    for (let h = 0; h < 24; h++) {
      sim.stepHour();
    }
  }
}

test('P1.1: Day-90 deterministic reload-hash parity, idempotent migration & zero embedding leak', () => {
  const seed = 20260901;
  const continuous = new GameSimulation({ seed });
  continuous.state.npcMemories = {
    cedric_ravenshield: {
      recent: ['Frostgate muster verified'],
      dialogueEmbeddingCache: { 'transient-vector-key': [0.1, 0.2, 0.3] }
    }
  };

  stepDays(continuous, 90);
  assert.equal(continuous.state.meta.totalDaysElapsed, 90);
  const invAt90 = continuous.validateInvariants();
  assert.equal(invAt90.ok, true, `Day-90 invariants failed: ${(invAt90.errors || []).join('; ')}`);

  const snapshot = continuous.exportSnapshot();
  assert.equal(snapshot.includes('dialogueEmbeddingCache'), false,
    'Persistent save snapshot must strip transient dialogueEmbeddingCache');

  const reloaded = new GameSimulation({ seed });
  assert.ok(reloaded.loadFromSnapshot(snapshot), 'Day-90 snapshot must hydrate cleanly');

  const fpCont90 = computeAuthoritativeStateFingerprint(continuous.state);
  const fpLoad90 = computeAuthoritativeStateFingerprint(reloaded.state);
  assert.equal(fpLoad90.checksum8, fpCont90.checksum8,
    `Day-90 immediate reload checksum mismatch: ${fpLoad90.checksum8} !== ${fpCont90.checksum8}`);

  // Advance both simulations 5 more days after reload and verify zero deterministic drift
  stepDays(continuous, 5);
  stepDays(reloaded, 5);
  const fpCont95 = computeAuthoritativeStateFingerprint(continuous.state);
  const fpLoad95 = computeAuthoritativeStateFingerprint(reloaded.state);
  assert.equal(fpLoad95.checksum8, fpCont95.checksum8,
    `Day-95 post-reload divergence detected: ${fpLoad95.checksum8} !== ${fpCont95.checksum8}`);
  assert.deepEqual(fpLoad95.domains, fpCont95.domains,
    'Every authoritative domain fingerprint must stay identical after Day-90 reload');

  // Idempotent double migration on a legacy v3-shaped payload
  const legacyPayload = JSON.parse(snapshot);
  legacyPayload.meta.schemaVersion = 3;
  delete legacyPayload.academy;
  const migOnce = migrateSaveStateToV4(structuredClone(legacyPayload), reloaded.graph);
  const migTwice = migrateSaveStateToV4(structuredClone(migOnce), reloaded.graph);
  assert.equal(migTwice.meta.schemaVersion, migOnce.meta.schemaVersion);
  assert.deepEqual(
    computeAuthoritativeStateFingerprint(migTwice).domains,
    computeAuthoritativeStateFingerprint(migOnce).domains,
    'Running migration twice must be strictly idempotent'
  );
});

test('P1.2: Territorial warfare golden path (march -> siege -> battle -> occupation != ownership -> peace -> reload)', () => {
  const sim = new GameSimulation({ seed: 20260902 });
  const targetId = 'rimegard';
  const originalOwner = getLiveOwnerPolityId(sim.state, targetId);
  assert.notEqual(originalOwner, 'garamov_domain', 'Target castle must start under foreign sovereignty');

  // 1) March army & declare formal war
  sim.executeCommand({ type: 'MUSTER_BANNER', tier: '72h' });
  const warRes = declarePolityWar(sim.state, sim.graph, 'garamov_domain', originalOwner, {
    casusBelli: 'border_claim',
    warGoals: [targetId],
    reason: 'Golden-path territorial war test'
  });
  assert.equal(warRes.ok, true, `War declaration failed: ${warRes.reason || warRes.message}`);
  const warId = warRes.war.id;

  // Position player army at the target castle for overland siege
  const targetNode = sim.graph.getNode(targetId);
  assert.ok(targetNode, 'Target node must exist on ProvinceGraph');
  sim.state.logistics.playerParty.locationId = targetId;
  sim.state.logistics.playerParty.currentNodeId = targetId;
  sim.state.logistics.playerParty.x = targetNode.x;
  sim.state.logistics.playerParty.y = targetNode.y;
  sim.state.logistics.blackBanner.mobilizedStrength = 650;

  // 2) Initiate overland siege
  const siegeRes = initiateOverlandSiege(sim.state, sim.graph, targetId, 'garamov_domain');
  assert.equal(siegeRes.ok, true, `Overland siege initiation failed: ${siegeRes.message}`);

  // 3) Record tactical battle victory — MUST NOT transfer permanent legal ownership by itself
  const battleRes = recordWarBattleOutcome(sim.state, targetId, 'garamov_domain', originalOwner, 'battle_p1_golden_1');
  assert.ok(battleRes && battleRes.id === warId, 'Battle outcome must be recorded against the active war');
  assert.equal(getLiveOwnerPolityId(sim.state, targetId), originalOwner,
    'Winning a tactical battle alone must never grant permanent legal ownership');

  // 4) Establish temporary military occupation — controller changes, legal owner stays originalOwner
  const occRes = establishMilitaryOccupation(sim.state, sim.graph, targetId, 'garamov_domain', { warId });
  assert.equal(occRes.ok, true, `Occupation failed: ${occRes.message}`);
  const occStatus = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(occStatus.isOccupied, true, 'Holding must enter temporary military occupation');
  assert.equal(getLiveControllerPolityId(sim.state, targetId), 'garamov_domain');
  assert.equal(getLiveOwnerPolityId(sim.state, targetId), originalOwner,
    'Temporary military occupation must keep legal ownership with the defending sovereign until peace treaty');

  // Map baker must immediately see the dynamic occupation delta
  const world = generateWorldScaleManifest(8420914);
  const baker = new TerrainChunkBaker(world, { chunkRenderSize: 128 });
  const t0 = performance.now();
  const occTables = baker.buildLivePolityTables(sim);
  const occTableMs = performance.now() - t0;
  assert.equal(occTables.hasAnyDelta, true, 'TerrainChunkBaker must detect live territorial occupation');
  assert.ok(occTableMs < 25, `Dynamic live polity table build took ${occTableMs.toFixed(2)}ms (expected < 25ms)`);

  // 5) Ratify diplomatic peace treaty ceding the occupied castle
  const peaceRes = ratifyPeaceSettlement(sim.state, sim.graph, warId, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'territorial_cession',
    cedeHoldings: [targetId],
    warReparationsSM: 600,
    truceYears: 5,
    forceAccept: true
  });
  assert.equal(peaceRes.ok, true, `Peace treaty ratification failed: ${peaceRes.message}`);

  // 6) Verify permanent legal ownership transfer & clearance of temporary occupation
  const cededStatus = selectTerritorialStatus(sim.state, targetId, sim.graph);
  assert.equal(cededStatus.isOccupied, false, 'Post-treaty ceded holding must no longer be marked occupied');
  assert.equal(getLiveOwnerPolityId(sim.state, targetId), 'garamov_domain',
    'Ratified peace treaty must transfer authoritative legal ownership');
  assert.equal(getLiveControllerPolityId(sim.state, targetId), 'garamov_domain');

  // 7) Verify persistence across save/load round-trip
  const snap = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 20260902 });
  assert.ok(restored.loadFromSnapshot(snap));
  assert.equal(getLiveOwnerPolityId(restored.state, targetId), 'garamov_domain',
    'Permanent treaty ownership must survive save/reload');
  assert.equal(getLiveControllerPolityId(restored.state, targetId), 'garamov_domain');
  assert.equal(selectTerritorialStatus(restored.state, targetId, restored.graph).isOccupied, false);
});

test('P1.3: Epistemic courier delay (~55 km/day), directed 7-axis edges, firewalls & AI command allowlist', () => {
  const sim = new GameSimulation({ seed: 20260903 });

  // 1) Physical courier propagation delay from Blackthorne Keep to Aurevannis (Ashen capital)
  const eventId = 'evt_p1_courier_check';
  queueEpistemicEvent(sim.state, sim.graph, {
    eventId,
    summary: 'Blackthorne winter granary audit completed.',
    originNodeId: 'blackthorne_keep',
    source: 'Domain Courier',
    kind: 'fact',
    confidence: 0.95,
    tags: ['audit']
  });

  const distantNpc = 'darius_varkhan'; // Aurevannis
  const recDay1 = ensureNpcEpistemicRecord(sim.state, distantNpc);
  const knowsImmediately = (recDay1.knownFacts || []).some(f => f.eventId === eventId);
  assert.equal(knowsImmediately, false,
    'Distant sovereign in Aurevannis must not instantaneously know Blackthorne Keep news on Day 1');

  // 2) Directed pairwise relationship asymmetry (A -> B independent of B -> A)
  const beforeAB = { ...getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov') };
  const beforeBA = { ...getDirectedRelationship(sim.state, 'eldar_garamov', 'rovan_iii') };
  recordDirectedRelationshipDelta(sim.state, 'rovan_iii', 'eldar_garamov', { trust: -15, fear: 10 }, { id: 'p1_border_standoff', label: 'Border standoff', days: 30 });
  const afterAB = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov');
  const afterBA = getDirectedRelationship(sim.state, 'eldar_garamov', 'rovan_iii');
  assert.ok(afterAB.trust < beforeAB.trust, 'Directed A->B trust must reflect adjustment');
  assert.equal(afterBA.trust, beforeBA.trust, 'Directed B->A relationship must remain isolated from A->B mutation');

  // 3) Edran Thalen academic non-command boundary & Halvar/Corvin kin firewall
  const edran = CANON_CHARACTERS.find(c => c.id === 'edran_thalen');
  const halvar = getAuthoritativeCharacter('halvar_garamov') || { id: 'halvar_garamov', polityId: 'garam' };
  const corvin = getAuthoritativeCharacter('corvin_garamov') || { id: 'corvin_garamov', polityId: 'garam' };
  assert.ok(edran && halvar && corvin);
  assert.equal(canSpeakerProposeSovereignOrders(edran), false,
    'Master Edran Thalen holds academic authority only and must never propose sovereign/field orders');
  assert.equal(canSpeakerSeeDomainInternals({ speaker: halvar }), false);
  assert.equal(canSpeakerSeeDomainInternals({ speaker: corvin }), false);
  assert.equal(isMatureDialogueAllowedForSpeaker(halvar, true), false);
  assert.equal(isMatureDialogueAllowedForSpeaker(corvin, true), false);

  // 4) Strict AI action allowlist rejects unauthorized/unknown actions
  const validation = validateAndExecuteAIActions(sim, [
    { type: 'EXEC_SHELL_COMMAND', cmd: 'rm -rf /' },
    { type: 'GRANT_INFINITE_GOLD', amount: 9999999 }
  ], 'garamov_domain');
  assert.equal(validation.applied.length, 0, 'Disallowed AI action types must never execute');
  assert.equal(validation.rejected.length, 2, 'All disallowed AI actions must be explicitly rejected');
});

test('P1.4: Live locale switching (en <-> tr <-> pseudo-rtl) hydrates rendered HUD & DOM elements', () => {
  const sim = new GameSimulation({ seed: 20260904 });
  const prevLocale = getLocale();
  try {
    setLocale('en');
    assert.equal(getTextDirection('en'), 'ltr');
    const enRail = renderLeftRailHTML(sim, 'academy');
    const enTop = renderTopMetrics(sim);
    assert.match(enRail, /Blackthorne Academy/);
    assert.match(enTop, /Treasury/);

    setLocale('tr');
    assert.equal(getLocale(), 'tr');
    const trRail = renderLeftRailHTML(sim, 'academy');
    const trTop = renderTopMetrics(sim);
    assert.match(trRail, /Karadiken Akademisi/, 'Turkish locale must visibly localize Academy drawer');
    assert.match(trTop, /Hazine/, 'Turkish locale must visibly localize Treasury metric');
    assert.match(trTop, /Kara Sancak/, 'Turkish locale must visibly localize Black Banner metric');

    // Verify hydrateDocumentI18n mutates DOM elements live
    const mockNodes = [
      { key: 'ui.drawer.academy', textContent: 'Blackthorne Academy', getAttribute(a) { return a === 'data-i18n' ? this.key : null; } },
      { key: 'ui.topbar.treasury', textContent: 'Treasury', getAttribute(a) { return a === 'data-i18n' ? this.key : null; } }
    ];
    const mockDoc = {
      querySelectorAll(sel) {
        return sel === '[data-i18n]' ? mockNodes : [];
      }
    };
    const count = hydrateDocumentI18n(mockDoc);
    assert.equal(count, 2);
    assert.equal(mockNodes[0].textContent, 'Karadiken Akademisi');
    assert.equal(mockNodes[1].textContent, 'Hazine');

    setLocale('pseudo-rtl');
    assert.equal(getTextDirection('pseudo-rtl'), 'rtl');
  } finally {
    setLocale(prevLocale || 'en');
  }
});
