import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import {
  applyEldarSovereignCanon,
  ELDAR_PEAK_HUMAN_ATTRIBUTES,
  ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT,
  ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT
} from '../game/eldar-sovereign-canon.js';
import {
  createInitialEldarDecisionLedger,
  ensureEldarDecisionLedger,
  recordEldarDecision,
  getEldarDecisionLedger
} from '../game/eldar-decision-ledger.js';
import { AUTHORED_EVENT_EXPANSION } from '../game/authored-event-expansion.js';

test('Eldar development architecture preserves peak-human and grounded-world invariants', () => {
  const character = applyEldarSovereignCanon({
    id: 'eldar_garamov',
    attributes: { strength: 12, honour: 12 },
    personality: { greed: 99, paranoia: 99 }
  });
  assert.deepEqual(character.attributes, { strength: 100, honour: 100, ...ELDAR_PEAK_HUMAN_ATTRIBUTES });
  assert.equal(character.personality.honour, 100);
  assert.equal(character.personality.greed, 0);
  assert.equal(character.personality.paranoia, 0);
  for (const phrase of [
    'seven-axis',
    'finite information',
    'material scarcity',
    'chain of custody',
    'unspoken',
    'plot armor',
    'forgiveness'
  ]) {
    assert.match(ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT.toLowerCase(), new RegExp(phrase));
    assert.match(ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT.toLowerCase(), new RegExp(phrase));
  }
  assert.match(character.sovereignCanon, /singular peak-human standard/i);
  assert.equal(character.developmentArchitecture.version, 1);
  assert.equal(character.developmentArchitecture.sevenAxisPsychology.length, 7);
});

test('decision ledger is idempotent, bounded and records only supplied witness status', () => {
  const state = { politics: {} };
  assert.deepEqual(createInitialEldarDecisionLedger(), { version: 1, sequence: 0, entries: [] });
  const event = { id: 'evt_test', title: 'Evidence review', authoredDomain: 'political', location: 'Blackthorne Keep', chainId: 'test_arc', stage: 1 };
  const choice = {
    id: 'evt_test_charter',
    label: 'Preserve both accounts and request corroboration',
    effects: {
      treasurySM: -25,
      pendingGrainImportsT: 10,
      npcDelta: { id: 'serella_garamov', trust: 2, standing: 1 },
      personalConsequence: {
        participants: [
          { npcId: 'serella_garamov', witnessedDirectly: true, epistemicStatus: 'direct_witness', provenance: 'Council chamber', confidence: 1 },
          { npcId: 'aliya_jamiyeva', witnessedDirectly: false, epistemicStatus: 'not_present', provenance: 'none', confidence: 0 }
        ]
      }
    }
  };
  const first = recordEldarDecision(state, { event, choice, day: 4 });
  assert.equal(first.recorded, true);
  assert.equal(first.entry.appliedEffects.treasurySM, -25);
  assert.equal(first.entry.appliedEffects.pendingGrainImportsT, 10);
  assert.equal(first.entry.relationshipDelta.characterId, 'serella_garamov');
  assert.equal(first.entry.knowledge[0].witnessedDirectly, true);
  assert.equal(first.entry.knowledge[1].witnessedDirectly, false);
  assert.equal(first.entry.day, 4);

  const duplicate = recordEldarDecision(state, { event, choice, day: 4 });
  assert.equal(duplicate.duplicate, true);
  assert.equal(ensureEldarDecisionLedger(state).entries.length, 1);
  assert.equal(getEldarDecisionLedger(state).entries[0].id, first.entry.id);
});

test('a resolved campaign dilemma writes an auditable decision that survives save/load', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const event = AUTHORED_EVENT_EXPANSION.find(item =>
    item.authoredDomain && !item.chainId && !item.requiresFlag && item.choices?.some(choice => choice.effects?.personalConsequence)
  );
  assert.ok(event, 'a real authored dilemma must be available');
  const choice = event.choices[0];
  sim.state.politics.activeDilemma = event;
  sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== event.id);

  const result = sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: event.id, choiceId: choice.id });
  assert.equal(result.ok, true, result.message || result.reason);
  const ledger = sim.state.politics.eldarDecisionLedger;
  assert.ok(ledger && ledger.entries.length === 1);
  const entry = ledger.entries[0];
  assert.equal(entry.eventId, event.id);
  assert.equal(entry.choiceId, choice.id);
  assert.equal(entry.actorId, 'eldar_garamov');
  assert.equal(entry.recordedAfterResolution, true);
  assert.ok(entry.chronicle.length > 0);

  const restored = new GameSimulation({ seed: 20261224 });
  restored.importSnapshot(sim.exportSnapshot());
  assert.deepEqual(
    restored.state.politics.eldarDecisionLedger,
    sim.state.politics.eldarDecisionLedger
  );
});
