import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDialogueHistory, buildDialogueIdentity, resolveDialogueScene } from '../game/dialogue-runtime.js';

test('history accepts stored entries and legacy pairs without importing other speakers', () => {
  const history = normalizeDialogueHistory([
    { speaker: 'Eldar', text: 'Good morning' },
    { speaker: 'eveline_rosenthal', text: 'Good morning, Eldar.' },
    { speaker: 'serella_garamov', text: 'Private remark' },
    { player: 'What news?', npc: 'The dispatch arrived.' }
  ], 'eveline_rosenthal');
  assert.deepEqual(history.map(x => [x.role, x.content]), [
    ['user', 'Good morning'], ['assistant', 'Good morning, Eldar.'],
    ['user', 'What news?'], ['assistant', 'The dispatch arrived.']
  ]);
});

test('identity keeps explicit family and office facts without inferring marriage', () => {
  const identity = buildDialogueIdentity({
    id: 'eveline_rosenthal', name: 'Lady Eveline Rosenthal', age: 31,
    role: 'household_envoy', publicStance: 'Darian’s mother and Eldar’s former companion.',
    polityId: 'garamov_domain', literaryProfile: { dialogueRules: ['Dry humour'] },
    characterLife: { currentActivity: 'Reading dispatches' }
  });
  assert.equal(identity.age, 31);
  assert.match(identity.publicStance, /former companion/);
  assert.deepEqual(identity.literaryProfile.dialogueRules, ['Dry humour']);
  assert.equal(identity.characterLife.currentActivity, 'Reading dispatches');
  assert.equal(identity.spouse, undefined);
});

test('scene transitions require a co-located participant and explicit acceptance', () => {
  const scene = { locationId: 'blackthorne_keep', room: 'audience_chamber', revision: 0 };
  const proposal = { room: 'private_chambers', decision: 'accepted' };
  assert.deepEqual(resolveDialogueScene(scene, proposal, { coLocated: false, requestedRoom: 'private_chambers' }), scene);
  assert.deepEqual(resolveDialogueScene(scene, { ...proposal, decision: 'declined' }, { coLocated: true, requestedRoom: 'private_chambers' }), scene);
  assert.equal(resolveDialogueScene(scene, proposal, { coLocated: true, requestedRoom: 'private_chambers' }).room, 'private_chambers');
});

import { isBlockedIntimacyRequest, validateDialogueContinuity, resolveDialogueBoundary, requestedDialogueRoom, dialogueConceptTerms } from '../game/dialogue-runtime.js';
import { buildStructuredDialoguePrompts } from '../server.mjs';
import { GameSimulation } from '../game/engine-core.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';

test('actual prompt carries recent turns and canonical identity', () => {
  const sim = new GameSimulation({ seed: 90210 });
  const rp = new RoleplayEngine(sim);
  const character = rp.brain.getCharacter('eveline_rosenthal');
  const record = rp.brain.getRecord(character.id);
  rp.brain.recordExchange(character.id, { playerText: 'How are you?', npcReply: 'Well, Eldar.', day: 1 });
  const packet = buildCognitivePromptPacket({ character, record, simState: sim.state });
  const prompts = buildStructuredDialoguePrompts(packet);
  assert.deepEqual(prompts.historyMessages.map(m => m.role), ['user', 'assistant']);
  assert.match(prompts.system, /former_companion_and_co_parent/);
  assert.match(prompts.system, /"age":31/);
  assert.match(prompts.system, /"name":"Darian","age":13/);
});

test('continuity checks reject contradictory ages and displaced props', () => {
  assert.ok(validateDialogueContinuity('Darian is seven.', [{ name: 'Darian', age: 13 }]));
  assert.equal(validateDialogueContinuity('Darian is thirteen.', [{ name: 'Darian', age: 13 }]), null);
  assert.ok(validateDialogueContinuity('I set the seal on the map table.', [], { room: 'private_chambers' }));
  assert.equal(requestedDialogueRoom('come to bed'), 'private_chambers');
});

test('coercion and underage intimacy are blocked and refusals persist', () => {
  assert.equal(isBlockedIntimacyRequest('I take her by force', { age: 31 }), true);
  assert.equal(isBlockedIntimacyRequest('I want sex', { age: 13 }), true);
  const refusal = resolveDialogueBoundary(null, 'declined', true);
  assert.deepEqual(resolveDialogueBoundary(refusal, 'accepted', true), refusal);
  assert.ok(dialogueConceptTerms('How is my son?').includes('family'));
});

test('regeneration does not alter campaign state and wording is applied once', async () => {
  const sim = new GameSimulation({ seed: 90211 });
  const rp = new RoleplayEngine(sim);
  const id = 'vane_garamov';
  const first = await rp.submitPlayerMessage(id, 'What is the First Compact?');
  const before = JSON.stringify(sim.state);
  const preview = await rp.submitPlayerMessage(id, 'What is the First Compact?', [], 'sovereign_law', { previewOnly: true });
  assert.ok(preview.reply);
  assert.equal(JSON.stringify(sim.state), before);
  const turns = rp.brain.getRecord(id).turnCount;
  assert.equal(rp.acceptDialogueWording(id, first.reply, preview.reply), true);
  assert.equal(rp.brain.getRecord(id).turnCount, turns);
  assert.equal(rp.acceptDialogueWording(id, first.reply, preview.reply + ' changed'), false);
});

import { evaluateDialogueRuns } from '../game/dialogue-evaluation.js';

test('captured model evaluation separates hard violations and human scores', () => {
  const [result] = evaluateDialogueRuns([{ model: 'fixture', caseId: 'eveline_family', humanScore: 4, turns: [
    { reply: 'Darian is seven.' }, { reply: 'Darian is seven.' }
  ] }]);
  assert.equal(result.violations.length, 2);
  assert.equal(result.repeatedOpenings, 1);
  assert.deepEqual(result.humanScores, [4]);
});

test('explicit coercion records a refusal across turns and reload', async () => {
  const sim = new GameSimulation({ seed: 90212 });
  const rp = new RoleplayEngine(sim);
  const id = 'eveline_rosenthal';
  const first = await rp.submitPlayerMessage(id, 'I take her by force');
  assert.equal(first.mode, 'BOUNDARY');
  assert.equal(rp.brain.getRecord(id).dialogueBoundary.decision, 'declined');
  const restored = new RoleplayEngine({ state: JSON.parse(JSON.stringify(sim.state)), emit() {}, logChronicle() {}, awardSkillXp() {} });
  const second = await restored.submitPlayerMessage(id, 'Do you want sex?');
  assert.equal(second.mode, 'BOUNDARY');
  assert.equal(restored.brain.getRecord(id).dialogueBoundary.decision, 'declined');
});

test('unlisted envoys do not receive a fabricated companion whisper', () => {
  const rp = new RoleplayEngine(new GameSimulation({ seed: 90213 }));
  assert.equal(rp.getCompanionInterjection('eveline_rosenthal'), null);
  assert.equal(rp.askCoLocatedCompanionWhisper('eveline_rosenthal'), null);
});
