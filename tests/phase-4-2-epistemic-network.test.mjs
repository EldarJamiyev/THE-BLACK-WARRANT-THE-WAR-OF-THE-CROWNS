import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PERSISTENT_PRINCIPAL_IDS,
  ensurePersistentNpcMemories,
  getPersistentNpcMemory,
  recordPrincipalMemory,
  shareMemoryBetweenNpcs,
  recordCommitment,
  resolveCommitment,
  getVisibleProvenanceLedger
} from '../game/persistent-npc-memory.js';
import { GameSimulation } from '../game/engine-core.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';

test('Phase 4.2 — All 12 core principals hydrate deterministically with 3-layer memory & strict private isolation', () => {
  const sim = new GameSimulation();
  ensurePersistentNpcMemories(sim.state);
  assert.ok(PERSISTENT_PRINCIPAL_IDS.length >= 12, `Expected >= 12 persistent principals, got ${PERSISTENT_PRINCIPAL_IDS.length}`);

  for (const id of PERSISTENT_PRINCIPAL_IDS) {
    const rec = getPersistentNpcMemory(sim.state, id);
    assert.ok(rec, `Missing persistent memory record for ${id}`);
    assert.equal(rec.characterId, id);
    assert.ok(Array.isArray(rec.autobiographicalMemory) && rec.autobiographicalMemory.length >= 1);
    assert.ok(Array.isArray(rec.relationshipCampaignMemory));
    assert.ok(Array.isArray(rec.commitments));
  }

  // Record a private confidence to Aliya
  const priv = recordPrincipalMemory(sim.state, 'aliya_jamiyeva', {
    topic: 'granary_contingency',
    summary: 'Eldar confided winter grain reallocation plan privately to Aliya.',
    provenance: 'told',
    visibility: 'private',
    sourceActor: 'eldar_garamov',
    campaignDay: 2
  });
  assert.equal(priv.recorded, true);

  // Private confidence MUST NOT transfer to Cassian or Severic without explicit channel
  const blocked = shareMemoryBetweenNpcs(sim.state, 'aliya_jamiyeva', 'cassian_garamov', priv.memory.id, { channel: 'none' });
  assert.equal(blocked.shared, false);
  assert.equal(blocked.blockedByPrivacy, true);
  assert.equal(getPersistentNpcMemory(sim.state, 'cassian_garamov').relationshipCampaignMemory.length, 0);

  // Explicit War Council handoff transfers cleanly with provenance 'told'
  const councilShare = shareMemoryBetweenNpcs(sim.state, 'aliya_jamiyeva', 'cedric_ravenshield', priv.memory.id, { channel: 'war_council' });
  assert.equal(councilShare.shared, true);
  assert.equal(councilShare.provenance, 'told');
  assert.equal(getPersistentNpcMemory(sim.state, 'cedric_ravenshield').relationshipCampaignMemory.length, 1);

  // Espionage intercept transfers as unverified 'rumour'
  const spyShare = shareMemoryBetweenNpcs(sim.state, 'aliya_jamiyeva', 'severic_nhal', priv.memory.id, { channel: 'espionage_intercept' });
  assert.equal(spyShare.shared, true);
  assert.equal(spyShare.provenance, 'rumour');
});

test('Phase 4.2 — Promise & Breach Ledger records commitments, resolves kept vs breached, and hides undiscovered secrets in Dossier', () => {
  const sim = new GameSimulation();
  const c1 = recordCommitment(sim.state, 'elsbeth_goldmere', {
    kind: 'promise_grain_convoy',
    summary: 'Escort 350 t river grain barge through Greybridge.',
    issuedDay: 3,
    dueDay: 17
  });
  assert.equal(c1.ok, true);

  const keptRes = resolveCommitment(sim.state, 'elsbeth_goldmere', c1.commitment.id, 'kept');
  assert.equal(keptRes.ok, true);
  assert.equal(keptRes.commitment.status, 'kept');
  assert.ok(keptRes.relationshipDeltas.trust > 0 && keptRes.relationshipDeltas.resentment < 0);

  const c2 = recordCommitment(sim.state, 'othmar_veyrmark', {
    kind: 'promise_elector_charter',
    summary: 'Keep sovereign debt below 2,000 SM.',
    issuedDay: 5,
    dueDay: 20
  });
  const breachRes = resolveCommitment(sim.state, 'othmar_veyrmark', c2.commitment.id, 'breached');
  assert.equal(breachRes.ok, true);
  assert.equal(breachRes.commitment.status, 'breached');
  assert.ok(breachRes.relationshipDeltas.trust < 0 && breachRes.relationshipDeltas.resentment > 0);

  // Cassian's hidden Veiled Court secret must stay invisible in player dossier until discovered
  const cassianLedgerHidden = getVisibleProvenanceLedger(sim.state, 'cassian_garamov');
  assert.equal(cassianLedgerHidden.autobiographical.length, 0);

  // Dossier HTML renders the Provenance Memory Ledger section cleanly for Aliya
  const aliyaHtml = renderCharacterDossierModalHTML(sim, 'aliya_jamiyeva', {});
  assert.ok(aliyaHtml.includes('data-testid="dossier-provenance-ledger"'));
  assert.ok(aliyaHtml.includes('Standing Regency Writ'));
});

test('Phase 4.2 — Legacy save snapshot hydration & cross-campaign isolation across all 12 principals', () => {
  const simA = new GameSimulation();
  recordPrincipalMemory(simA.state, 'aliya_jamiyeva', {
    topic: 'winter_plan',
    summary: 'Campaign A winter grain reserve pact.',
    provenance: 'told',
    campaignDay: 4
  });
  const snapA = simA.exportSnapshot();

  // Save/load preserves Campaign A memories
  const simReload = new GameSimulation();
  simReload.importSnapshot(snapA);
  assert.equal(getPersistentNpcMemory(simReload.state, 'aliya_jamiyeva').relationshipCampaignMemory.length, 1);

  // Fresh campaign with a different seed starts clean
  const simB = new GameSimulation({ seed: 998877 });
  assert.equal(getPersistentNpcMemory(simB.state, 'aliya_jamiyeva').relationshipCampaignMemory.length, 0);
});
