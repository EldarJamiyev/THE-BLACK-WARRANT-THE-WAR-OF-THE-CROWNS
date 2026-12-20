import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { OPENING_PROSE } from '../game/roleplay-engine.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { buildCognitivePromptPacket, synthesizeOfflineDialogue } from '../game/gemini-bridge.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { evaluateCassianEvidence, confrontCassian, judgeCassian } from '../game/living-realm.js';

test('1. Campaign Day 1 opening restricts Cassian confidential secret strictly to Cassian and Severic', () => {
  const sim = new GameSimulation({ seed: 40401 });
  const inq = sim.state.politics.cassianInquiry;

  assert.deepEqual(
    [...inq.authorizedSecretHolders].sort(),
    ['cassian_garamov', 'severic_nhal'],
    'Eldar, Aliya, Serella, and Odran must not be pre-authorized at Campaign Day 1'
  );
  assert.equal(inq.secretProtected, true);
  assert.equal(inq.stage, 'latent');

  const aliya = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva');
  const serella = CANON_CHARACTERS.find(c => c.id === 'serella_garamov');
  const odran = CANON_CHARACTERS.find(c => c.id === 'odran_voss');
  const cassian = CANON_CHARACTERS.find(c => c.id === 'cassian_garamov');
  const severic = CANON_CHARACTERS.find(c => c.id === 'severic_nhal');

  // Even attaching a Story Card whose title contains "Cassian" must NEVER unlock the secret inquiry!
  const fakeCassianCard = [{ id: 'card_cassian_bio', title: 'Cassian Garamov — Cousin at Blackthorne Keep', keys: 'cassian, blackthorne' }];

  const pAliya = buildCognitivePromptPacket({ character: aliya, simState: sim.state, attachedEvidence: fakeCassianCard, playerPrompt: 'Speak of Cassian.' });
  const pSerella = buildCognitivePromptPacket({ character: serella, simState: sim.state, attachedEvidence: fakeCassianCard, playerPrompt: 'Speak of Cassian.' });
  const pOdran = buildCognitivePromptPacket({ character: odran, simState: sim.state, attachedEvidence: fakeCassianCard, playerPrompt: 'Speak of Cassian.' });
  const pCassian = buildCognitivePromptPacket({ character: cassian, simState: sim.state, playerPrompt: 'Speak of your correspondence.' });
  const pSeveric = buildCognitivePromptPacket({ character: severic, simState: sim.state, playerPrompt: 'Speak of Blackthorne notes.' });

  assert.equal(pAliya.worldContext.cassianInquirySummary, null, 'Aliya must not receive Cassian inquiry context at Campaign Day 1');
  assert.equal(pSerella.worldContext.cassianInquirySummary, null, 'Serella must not receive Cassian inquiry context at Campaign Day 1');
  assert.equal(pOdran.worldContext.cassianInquirySummary, null, 'Odran must not receive Cassian inquiry context before evidence is acquired');
  assert.ok(pCassian.worldContext.cassianInquirySummary, 'Cassian knows his own actions');
  assert.equal(pSeveric.worldContext.cassianInquirySummary?.stage, 'leverage_active', 'Severic knows his own dealings');
  assert.equal(pSeveric.worldContext.cassianInquirySummary?.eldarKnowsSecret, false);

  // Offline Severic must not blurt out Cassian's 4,200 SM surety debt before Eldar has proof
  const sevReply = synthesizeOfflineDialogue(pSeveric);
  assert.doesNotMatch(sevReply.reply_text, /4,200/, 'Severic must not disclose Cassian debt unprompted on Day 1');
});

test('2. Single unverified rumor never authorizes secret access or proves guilt; verified Odran evidence grants bounded inquiry access without leaking unverified debt', () => {
  const sim = new GameSimulation({ seed: 40402 });

  // Unverified rumor must NOT authorize anyone
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_rumor_1', kind: 'rumor', title: 'Whispers near the south gate', verified: false, confidence: 0.35 }
  });
  sim.flushCommandQueue();

  assert.equal(evaluateCassianEvidence(sim.state).hasSufficientEvidence, false);
  const odran = CANON_CHARACTERS.find(c => c.id === 'odran_voss');
  const aliya = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva');
  assert.equal(buildCognitivePromptPacket({ character: odran, simState: sim.state, playerPrompt: 'Report.' }).worldContext.cassianInquirySummary, null);
  assert.equal(buildCognitivePromptPacket({ character: aliya, simState: sim.state, playerPrompt: 'Report.' }).worldContext.cassianInquirySummary, null);

  // Verified Odran cipher stub grants Odran bounded inquiry access without leaking 4,200 SM debt or authorizing Aliya/Serella
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_cipher_1', kind: 'cipher_stub', title: 'Intercepted Cipher Cylinder', verified: true, confidence: 0.88, provenance: 'Odran Voss Counter-Watch' }
  });
  sim.flushCommandQueue();

  const pOdran = buildCognitivePromptPacket({ character: odran, simState: sim.state, playerPrompt: 'What did the trace show?' });
  const pAliya = buildCognitivePromptPacket({ character: aliya, simState: sim.state, playerPrompt: 'What of Cassian?' });
  assert.ok(pOdran.worldContext.cassianInquirySummary, 'Odran gains authorized access after acquiring verified counter-watch evidence');
  assert.equal(pOdran.worldContext.cassianInquirySummary.hasSufficientEvidence, false);
  assert.equal(pOdran.worldContext.cassianInquirySummary.compelledByDebtSM, null, 'Unverified debt figure must remain hidden until debt ledger or admission');
  assert.equal(pAliya.worldContext.cassianInquirySummary, null, 'Aliya remains unauthorized until formally witnessed or briefed');
});

test('3. Private judicial containment keeps secret protected from outsiders even when stage === judged', () => {
  const sim = new GameSimulation({ seed: 40403 });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e1', kind: 'matching_seal', title: 'Matching Seal', verified: true, confidence: 0.9 } });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e2', kind: 'debt_ledger', title: 'Valedorn Debt Bond', verified: true, confidence: 0.92 } });
  sim.flushCommandQueue();

  const conf = confrontCassian(sim.state, { approach: 'quiet_kinship', witnesses: ['aliya_jamiyeva'] });
  assert.equal(conf.confessed, true);

  const judg = judgeCassian(sim.state, 'household_confinement');
  assert.equal(judg.ok, true);
  assert.equal(sim.state.politics.cassianInquiry.stage, 'judged');
  assert.equal(sim.state.politics.cassianInquiry.secretProtected, true);

  const aliya = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva');
  const roderic = CANON_CHARACTERS.find(c => c.id === 'roderic_vael');
  const serella = CANON_CHARACTERS.find(c => c.id === 'serella_garamov');

  assert.ok(buildCognitivePromptPacket({ character: aliya, simState: sim.state, playerPrompt: 'Speak of the inquiry.' }).worldContext.cassianInquirySummary, 'Explicit confrontation witness Aliya has authorized access');
  assert.equal(buildCognitivePromptPacket({ character: roderic, simState: sim.state, playerPrompt: 'Speak of traitors.' }).worldContext.cassianInquirySummary, null, 'Outsider Roderic must NOT see privately judged Cassian secret');
  assert.equal(buildCognitivePromptPacket({ character: serella, simState: sim.state, playerPrompt: 'Speak of Cassian.' }).worldContext.cassianInquirySummary, null, 'Unbriefed Serella must not automatically gain secret inquiry context without witness/briefing');
});

test('Serella opening dialogue respects the unconfirmed Day 1 courier boundary', () => {
  const opening = OPENING_PROSE.serella_garamov;
  assert.ok(opening);
  assert.match(opening.speech, /reports from Valedorn describe King Aldric III's failing health/i);
  assert.match(opening.speech, /no physical confirmation of his death/i);
  assert.doesNotMatch(opening.speech, /King Aldric III is dead/i);
});

test('4. Campaign Day 1 06:00 initial memories respect physical courier geography for King Aldric III death', () => {
  const sim = new GameSimulation({ seed: 40404 });
  const brain = new CognitiveNPCBrain(sim.state);

  const isoldeMem = brain.getRecord('isolde_valemont')?.memories?.[0] || '';
  const rovanMem = brain.getRecord('rovan_iii')?.memories?.[0] || '';
  const dariusMem = brain.getRecord('darius_varkhan')?.memories?.[0] || '';
  const aliyaMem = brain.getRecord('aliya_jamiyeva')?.memories?.[0] || '';

  assert.match(isoldeMem, /Valedorn.*Aldric III/i, 'Valedorn resident Isolde witnesses Dawn Watch palace bells');
  assert.doesNotMatch(rovanMem, /Received initial reports of King Aldric III/i, 'Rimegard king must await courier confirmation at Day 1 06:00');
  assert.doesNotMatch(dariusMem, /Received initial reports of King Aldric III/i, 'Aurevannis emperor must await courier confirmation at Day 1 06:00');
  assert.doesNotMatch(aliyaMem, /Aldric III/i, 'Blackthorne Keep household has not received Valedorn courier at Day 1 06:00');
});
