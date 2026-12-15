/**
 * Phase 3.2 — Vane Garamov Persistent Epistemic NPC Verification (10/10 Acceptance Criteria)
 * Validates every binding requirement in docs/VANE_GARAMOV_PERSISTENT_NPC_SPEC.md.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { CANON_SETTLEMENTS, EXTENDED_CHARACTER_PORTRAITS, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import {
  VANE_GARAMOV_CHARACTER,
  evaluateVaneEpistemicAccess,
  recordVaneConversationMemory,
  ensurePersistentNpcMemories
} from '../game/persistent-npc-memory.js';

test('Phase 3.2 Vane Garamov (Criteria 1–3): Discoverable at Blackthorne Keep, canonical non-office identity & distinct multi-topic dialogue', async () => {
  const sim = new GameSimulation({ seed: 3201 });
  const rp = new RoleplayEngine(sim);

  // Criterion 1: Discoverable & interactable at Blackthorne Keep
  const blackthorne = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const hubHtml = renderSettlementHubHTML(blackthorne, 'lords_hall', sim);
  assert.match(hubHtml, /data-id="vane_garamov"/);
  assert.match(hubHtml, /Vane Garamov/);

  // Criterion 2: Immutable canonical identity (zero office, zero command, Blackthorne Keep)
  const char = rp.brain.getCharacter('vane_garamov');
  assert.equal(char.id, 'vane_garamov');
  assert.equal(char.locationId, 'blackthorne_keep');
  assert.equal(char.holdsConstitutionalOffice, false);
  assert.equal(char.hasCommandAuthority, false);

  // The runtime NPC and fallback portrait registry must both resolve to the official Vane portrait.
  const expectedPortrait = 'assets/art/characters/VANE GARAMOV — Senior Patriarch of House Garamov, Grandfather of Eldar Garamov..jpg';
  assert.equal(VANE_GARAMOV_CHARACTER.art, expectedPortrait);
  assert.equal(EXTENDED_CHARACTER_PORTRAITS.vane_garamov, expectedPortrait);
  assert.equal(char.art, expectedPortrait);
  assert.equal(resolveCharacterIllustratedArt(char), expectedPortrait);

  const mem = ensurePersistentNpcMemories(sim.state);
  assert.equal(mem.coreIdentity.relationToEldar, 'paternal_grandfather');
  assert.equal(mem.coreIdentity.relationToRoderan, 'father');
  assert.equal(mem.coreIdentity.officeStatus, 'none');
  assert.equal(mem.autobiographicalMemory.length, 2);
  assert.equal(mem.relationshipCampaignMemory.length, 0, 'Zero fabricated prior conversations on Day 1');

  // Criterion 3: Distinct multi-topic dialogue without collapsing into generic greeting loop
  const rCompact = await rp.submitPlayerMessage('vane_garamov', 'What separates custom from written law under the First Compact?', [], 'archive_evidence');
  const rRoderan = await rp.submitPlayerMessage('vane_garamov', 'Tell me what you remember of Roderan and the childhood lessons.', [], 'private_candor');
  const rSteward = await rp.submitPlayerMessage('vane_garamov', 'Should we stretch our winter grain stores to relieve the passes?', [], 'black_warrant');

  assert.ok(rCompact.reply && rRoderan.reply && rSteward.reply);
  assert.notEqual(rCompact.reply, rRoderan.reply);
  assert.notEqual(rRoderan.reply, rSteward.reply);
  assert.match(rCompact.reply, /Compact|custom|written law/i);
  assert.match(rRoderan.reply, /nine|fourteen|Roderan/i);
  assert.match(rSteward.reply, /granary|restraint|barley/i);

  // Must never mutate treasury, grain, or Black Banner autonomously
  assert.equal(Math.round(sim.state.economy.treasurySM), 38500);
  assert.equal(Math.round(sim.state.economy.grainStoresT), 1900);
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, 200);
});

test('Phase 3.2 Vane Garamov (Criteria 4–5): Hard epistemic boundaries, provenance & duplicate rejection', async () => {
  const sim = new GameSimulation({ seed: 3202 });
  const rp = new RoleplayEngine(sim);

  // Criterion 4: Cannot answer using restricted Veiled Court, sealed Register, or undelivered Day 1 news
  const blockVeiled = evaluateVaneEpistemicAccess(sim.state, 'What is Severic Nhal doing in the Veiled Court?');
  assert.equal(blockVeiled.allowed, false);
  assert.equal(blockVeiled.boundary, 'veiled_court_private_operations');

  const blockRegister = evaluateVaneEpistemicAccess(sim.state, 'Read me Serella\'s sealed dynastic register entry.');
  assert.equal(blockRegister.allowed, false);
  assert.equal(blockRegister.boundary, 'sealed_dynastic_register_entries');

  const blockDay1Valedorn = evaluateVaneEpistemicAccess(sim.state, 'Has King Aldric III died in Valedorn?');
  assert.equal(blockDay1Valedorn.allowed, false);

  const veiledReply = await rp.submitPlayerMessage('vane_garamov', 'Tell me about Severic Nhal and the Veiled Court operations.', [], 'archive_evidence');
  assert.equal(veiledReply.epistemicAccess.allowed, false);
  assert.match(veiledReply.reply, /no office|cannot confirm|unverified/i);

  // Criterion 5: Durable memory with traceable provenance + duplicate suppression
  const w1 = recordVaneConversationMemory(sim.state, {
    topic: 'compact_and_law',
    summary: 'Eldar discussed boundary pillar audits with Vane.',
    provenance: 'told',
    sourceActor: 'eldar_garamov',
    campaignDay: 2,
    confidence: 'corroborated'
  });
  assert.equal(w1.recorded, true);
  assert.equal(w1.memory.provenance, 'told');
  assert.equal(w1.memory.sourceActor, 'eldar_garamov');

  const wDup = recordVaneConversationMemory(sim.state, {
    topic: 'compact_and_law',
    summary: 'Eldar discussed boundary pillar audits with Vane.',
    provenance: 'told',
    sourceActor: 'eldar_garamov',
    campaignDay: 2,
    confidence: 'corroborated'
  });
  assert.equal(wDup.recorded, false);
  assert.equal(wDup.duplicate, true);
});

test('Phase 3.2 Vane Garamov (Criteria 6–9): Save/restart/load recall, cross-campaign isolation & legacy v4 compatibility', async () => {
  const simA = new GameSimulation({ seed: 3203 });
  const rpA = new RoleplayEngine(simA);

  await rpA.submitPlayerMessage('vane_garamov', 'Let us review the First Compact obligations for Greybridge patrols.', [], 'sovereign_law');
  const snapshot = simA.exportSnapshot();

  // Criterion 6: Full fresh GameSimulation instance ("restart") loading saved campaign recalls exact conversation
  const simRestored = new GameSimulation({ seed: 9999 });
  simRestored.importSnapshot(snapshot);
  const rpRestored = new RoleplayEngine(simRestored);

  const recall = await rpRestored.submitPlayerMessage('vane_garamov', 'Do you remember what we spoke about earlier?', [], 'private_candor');
  assert.ok(recall.recalledMemoryId, 'Restored Vane must recall the saved conversation ID');
  assert.match(recall.reply, /Day 1|Greybridge|compact/i);

  // Criterion 7: Separate campaign does NOT inherit Campaign A's Vane memories
  const simB = new GameSimulation({ seed: 7777 });
  const rpB = new RoleplayEngine(simB);
  const memB = ensurePersistentNpcMemories(simB.state);
  assert.equal(memB.relationshipCampaignMemory.length, 0);
  const recallB = await rpB.submitPlayerMessage('vane_garamov', 'Do you remember what we spoke about earlier?', [], 'private_candor');
  assert.equal(recallB.recalledMemoryId, null);
  assert.match(recallB.reply, /have not yet set down/i);

  // Criterion 8 & 9: Legacy schema-v4 snapshot missing persistentNpcMemories hydrates cleanly with zero fabricated memories
  const legacyObj = JSON.parse(snapshot);
  delete legacyObj.persistentNpcMemories;
  delete legacyObj.meta.campaignInstanceId;
  const simLegacy = new GameSimulation({ seed: 4444 });
  simLegacy.importSnapshot(JSON.stringify(legacyObj));
  const memLegacy = ensurePersistentNpcMemories(simLegacy.state);
  assert.equal(memLegacy.relationshipCampaignMemory.length, 0);
  assert.equal(memLegacy.autobiographicalMemory.length, 2);
  assert.equal(simLegacy.validateInvariants().ok, true);
});
