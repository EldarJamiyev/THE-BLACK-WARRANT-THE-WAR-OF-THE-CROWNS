import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import {
  GARAMOV_HOUSEHOLD_IDS,
  isGaramovHouseholdSpeaker,
  isMatureDialogueAllowedForSpeaker,
  canSpeakerSeeDomainInternals,
  canSpeakerKnowCassianSecret,
  canSpeakerProposeSovereignOrders,
  buildFirewallSystemGuardrails,
  buildFirewallWorldSnapshot,
  serializeEpistemicContextBlock,
  normalizeAttachedEvidenceList
} from '../game/epistemic-firewall.js';
import { buildCognitivePromptPacket, validateCognitiveResponsePayload, getAIEngineSettings } from '../game/gemini-bridge.js';
import { buildStructuredDialoguePrompts } from '../server.mjs';
import { validateDialogueContinuity, dialogueIntimacyScope } from '../game/dialogue-runtime.js';

test('Wave 3.1: GARAMOV_HOUSEHOLD_IDS fixes Cedric Ravenshield / Mistress Elowen and excludes Valedorn Cedric Ashbourne', () => {
  assert.equal(GARAMOV_HOUSEHOLD_IDS.has('cedric_ravenshield'), true);
  assert.equal(GARAMOV_HOUSEHOLD_IDS.has('mistress_elowen'), true);
  assert.equal(GARAMOV_HOUSEHOLD_IDS.has('cedric_ashbourne'), false, 'Valedorn Elector Cedric Ashbourne must NOT have Garamov household clearance');
});

test('Wave 3.2: Foreign speaker prompt strips live Domain vault/granary/muster, hides Cassian secret, and always injects Eldar 100/100 canon', () => {
  const sim = new GameSimulation({ seed: 3001 });
  sim.state.economy.treasurySM = 77777;
  sim.state.economy.grainStoresT = 2345;
  const foreignSpeaker = {
    id: 'isolde_valemont',
    name: 'Queen Isolde Valemont',
    title: 'Claimant Queen of Valedorn',
    polityId: 'valedorn',
    role: 'sovereign',
    age: 34,
    publicStance: 'Valedorn demands lawful fealty.',
    hiddenThought: 'Secret Valedorn war reserve thought.'
  };
  const packet = buildCognitivePromptPacket({
    character: foreignSpeaker,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'What terms do you offer?',
    attachedEvidence: [{ id: 12, title: 'Frostgate Weighbill', summary: '40 tonnes of salt assessed.' }]
  });

  assert.equal(canSpeakerSeeDomainInternals(packet), false);
  assert.equal(canSpeakerKnowCassianSecret(packet), false);

  const { system, user } = buildStructuredDialoguePrompts(packet);
  assert.match(system, /Eldar Garamov/i, 'Live LLM system prompt must always include Eldar peak-human canon');
  assert.match(system, /zero verified knowledge/i, 'Unauthorized foreign speaker must not receive Cassian collusion spoiler');
  assert.ok(!user.includes('77777'), 'Foreign speaker must not see live Domain treasurySM');
  assert.ok(!user.includes('2345'), 'Foreign speaker must not see live Domain grainStoresT');
  assert.ok(!user.includes('[object Object]'), 'Attached evidence objects must serialize cleanly');
  assert.match(user, /Frostgate Weighbill/);
});

test('Wave 3.3: matureDialogue defaults false, is hard-locked false for minors/kin, and minors cannot propose sovereign decrees', () => {
  assert.equal(getAIEngineSettings().matureDialogue, false, 'matureDialogue must default to false (opt-in)');
  assert.equal(isMatureDialogueAllowedForSpeaker({ id: 'darian_garamov', age: 13, minorLocked: true }, true), false);
  assert.equal(isMatureDialogueAllowedForSpeaker({ id: 'evelia_rosethorne', age: 14, minorLocked: true }, true), false);
  assert.equal(isMatureDialogueAllowedForSpeaker({ id: 'serella_garamov', age: 36 }, true), false);
  assert.equal(isMatureDialogueAllowedForSpeaker({ id: 'aliya_jamiyeva', age: 29 }, false), false);
  assert.equal(isMatureDialogueAllowedForSpeaker({ id: 'aliya_jamiyeva', age: 29 }, true), true);

  assert.equal(canSpeakerProposeSovereignOrders({ id: 'darian_garamov', age: 13, minorLocked: true, role: 'heir' }), false);
  assert.equal(canSpeakerProposeSovereignOrders({ id: 'cedric_ravenshield', age: 42, role: 'commander' }), true);
});

test('Wave 3.4: Direct OpenAI JSON reply parsing, Unicode continuity (Toğrul), and word-boundary intimacy scope', () => {
  const parsed = validateCognitiveResponsePayload({
    choices: [{
      message: {
        content: JSON.stringify({
          reply_text: 'The passes hold, Grand Duke.',
          emotional_state: { primary: 'resolute', intensity: 0.72 },
          hidden_thought: 'Winter approaches.'
        })
      }
    }]
  });
  assert.equal(parsed.valid, true);
  assert.equal(parsed.normalized.reply_text, 'The passes hold, Grand Duke.');
  assert.equal(parsed.normalized.emotional_state.primary, 'resolute');

  assert.equal(validateDialogueContinuity('Toğrul is 15 years old.', [{ name: 'Toğrul', age: 26 }]), 'Contradictory age for Toğrul');
  assert.equal(validateDialogueContinuity('Toğrul is 26 years old.', [{ name: 'Toğrul', age: 26 }]), null);

  assert.equal(dialogueIntimacyScope('kiss me.'), 'kiss');
  assert.equal(dialogueIntimacyScope('Please undress!'), 'undress');
  assert.equal(normalizeAttachedEvidenceList([{ title: 'Seal Roll', summary: 'Verified.' }])[0], 'Seal Roll: Verified.');
});

test('Wave 3.5: exportSnapshot strips transient dialogueEmbeddingCache from npcMemories', () => {
  const sim = new GameSimulation({ seed: 3005 });
  sim.state.npcMemories.aliya_jamiyeva = {
    trust: 95,
    dialogueEmbeddingCache: { vec1: [0.1, 0.2, 0.3] }
  };
  const snap = JSON.parse(sim.exportSnapshot());
  assert.equal(snap.npcMemories?.aliya_jamiyeva?.dialogueEmbeddingCache, undefined);
});

test('P0-3: External Garamov kin (Halvar & Corvin) have zero Domain internal access and hard-locked matureDialogue=false', () => {
  for (const id of ['halvar_garamov', 'corvin_garamov']) {
    const speaker = { id, polityId: 'garam' };
    assert.equal(isGaramovHouseholdSpeaker(speaker), false, `${id} must remain external to Domain household`);
    assert.equal(canSpeakerSeeDomainInternals({ speaker }), false, `${id} must not see private Domain internals`);
    assert.equal(isMatureDialogueAllowedForSpeaker(speaker, true), false, `${id} must be hard-locked in PROTECTED_KIN_OR_MINOR_IDS`);
  }
});
