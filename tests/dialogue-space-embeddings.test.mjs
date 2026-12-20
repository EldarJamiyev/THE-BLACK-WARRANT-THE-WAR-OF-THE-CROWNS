import test from 'node:test';
import assert from 'node:assert/strict';
import { embedDialogueText, embeddingSimilarity, cachedMemoryEmbedding } from '../game/dialogue-embeddings.js';
import { prepareDialogueSpace, projectDialogueSpace, parseSceneAction, applySceneAction, applyAcceptedInvitation, sceneRoute } from '../game/dialogue-space.js';
import { GameSimulation } from '../game/engine-core.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';

test('local embeddings rank domain paraphrases and cache deterministically', () => {
  const query = embedDialogueText('mother child lessons');
  assert.ok(embeddingSimilarity(query, embedDialogueText('father son education')) >
    embeddingSimilarity(query, embedDialogueText('merchant grain market')));
  const cache = {};
  assert.deepEqual(cachedMemoryEmbedding(cache, 'family'), cachedMemoryEmbedding(cache, 'family'));
  assert.equal(Object.keys(cache).length, 1);
});

test('spatial actions require routes, presence and possession', () => {
  const space = prepareDialogueSpace(null, 'blackthorne_keep', 'eveline_rosenthal');
  assert.deepEqual(sceneRoute('audience_chamber', 'private_chambers'), ['audience_chamber', 'hall', 'private_chambers']);
  assert.equal(applySceneAction(space, 'eldar_garamov', parseSceneAction('I pick up the envoy seal')).ok, false);
  assert.equal(applySceneAction(space, 'eveline_rosenthal', { kind: 'putdown', object: 'envoy seal' }).ok, true);
  assert.equal(applySceneAction(space, 'eldar_garamov', parseSceneAction('I pick up the envoy seal')).ok, true);
  assert.equal(applySceneAction(space, 'eldar_garamov', parseSceneAction('I walk to the hall')).ok, true);
  assert.equal(projectDialogueSpace(space, 'eveline_rosenthal').together, false);
  assert.equal(applyAcceptedInvitation(space, 'eveline_rosenthal', 'study'), false);
  assert.equal(applySceneAction(space, 'eldar_garamov', parseSceneAction('I return to the audience chamber')).ok, true);
  assert.equal(applyAcceptedInvitation(space, 'eveline_rosenthal', 'private_chambers'), true);
  assert.equal(projectDialogueSpace(space, 'eveline_rosenthal').room, 'private_chambers');
  assert.equal(parseSceneAction('I do not walk to the hall'), null);
});

test('player movement, separation and posture survive save/load', async () => {
  const sim = new GameSimulation({ seed: 90301 });
  const rp = new RoleplayEngine(sim);
  const id = 'eveline_rosenthal';
  const move = await rp.submitPlayerMessage(id, 'I walk to the hall', [], 'sovereign_law', { rpMode: 'do' });
  assert.equal(move.mode, 'SCENE_ACTION');
  const separated = await rp.submitPlayerMessage(id, 'Good morning');
  assert.equal(separated.error, true);
  const restored = new GameSimulation({ seed: 90302 });
  restored.loadFromSnapshot(sim.toJSON());
  const next = new RoleplayEngine(restored);
  const back = await next.submitPlayerMessage(id, 'I return to the audience chamber', [], 'sovereign_law', { rpMode: 'do' });
  assert.equal(back.mode, 'SCENE_ACTION');
  await next.submitPlayerMessage(id, 'I sit down', [], 'sovereign_law', { rpMode: 'do' });
  assert.equal(restored.state.livingRealm.dialogueSpaces.blackthorne_keep.actors.eldar_garamov.posture, 'seated');
});

import { saveDialogueSpace } from '../game/dialogue-space.js';
import { isConversationRecallRequest, hasPriorConversationTopic } from '../game/dialogue-runtime.js';

test('stale spatial writes are rejected and reclining requires private chambers', () => {
  const state = { livingRealm: {} };
  const first = prepareDialogueSpace(null, 'blackthorne_keep', 'eveline_rosenthal');
  const stale = prepareDialogueSpace(null, 'blackthorne_keep', 'eveline_rosenthal');
  assert.equal(saveDialogueSpace(state, first), true);
  assert.equal(saveDialogueSpace(state, stale), false);
  assert.equal(applySceneAction(first, 'eldar_garamov', parseSceneAction('I get into bed')).ok, false);
  assert.equal(applyAcceptedInvitation(first, 'eveline_rosenthal', 'private_chambers'), true);
  assert.equal(applySceneAction(first, 'eldar_garamov', parseSceneAction('I get into bed')).ok, true);
});

test('recall does not invent a topic from movement alone', async () => {
  assert.equal(isConversationRecallRequest('What were we discussing?'), true);
  assert.equal(isConversationRecallRequest('What were we discussing before we moved?'), true);
  assert.equal(isConversationRecallRequest('What were we discussing about the court?'), true);
  assert.equal(hasPriorConversationTopic([{ speaker: 'Eldar', text: 'Come to the private chambers.' }]), false);
});

import { validateSceneNarration } from '../game/dialogue-scene-validation.js';

test('narration cannot repeatedly move an unrecorded prop or actor', () => {
  const scene = projectDialogueSpace(prepareDialogueSpace(null, 'blackthorne_keep', 'eveline_rosenthal'), 'eveline_rosenthal');
  assert.ok(validateSceneNarration('I set down my envoy seal.', scene, null, null));
  assert.equal(validateSceneNarration('I set down my envoy seal.', scene, { kind: 'putdown', object: 'eveline_envoy_seal' }, null), null);
  assert.ok(validateSceneNarration('I walk to the hall.', scene, null, null));
});

import { casualOfflineReply, NATURAL_DIALOGUE_GUIDANCE } from '../game/dialogue-style.js';
import { isIntimacyRequest } from '../game/dialogue-runtime.js';

test('casual speech and discussion of sex are not treated as coercion', () => {
  assert.equal(isIntimacyRequest('Sex is normal, bro.'), false);
  assert.equal(isIntimacyRequest('Can we talk about sex?'), false);
  assert.equal(isIntimacyRequest('Do you want sex?'), true);
  assert.equal(casualOfflineReply({ speaker: { id: 'eveline_rosenthal', age: 31 }, playerPrompt: 'How are you baby?' }), "I'm all right, Eldar. How about you?");
  assert.equal(casualOfflineReply({ speaker: { age: 13 }, playerPrompt: 'Can we talk about sex?' }), null);
  assert.match(NATURAL_DIALOGUE_GUIDANCE, /contractions/);
});

import { polishNeutralDiscussion } from '../game/dialogue-style.js';
import { synthesizeOfflineDialogue } from '../game/gemini-bridge.js';

test('neutral adult discussion avoids lectures while preserving refusals', () => {
  const speaker = { age: 31, id: 'eveline_rosenthal' };
  const input = 'Can we talk about sex?';
  assert.equal(polishNeutralDiscussion('We can talk, but keep it civil and within reason. What aspect did you want to discuss?', input, speaker), 'Sure. What did you have in mind?');
  assert.equal(polishNeutralDiscussion("I'd rather not talk about it.", input, speaker), "I'd rather not talk about it.");
  assert.equal(polishNeutralDiscussion('We can talk, but keep it civil and within reason.', input, { age: 13 }), 'We can talk, but keep it civil and within reason.');
});

test('offline personal dialogue does not expose hidden thoughts', () => {
  const packet = { speaker: { id: 'eveline_rosenthal', age: 31, hiddenThought: 'PRIVATE_CANON_SENTINEL' },
    playerPrompt: 'A personal question about your feelings', stanceId: 'private_candor',
    relation: {}, canonSnippets: [], worldContext: { season: 'Winter', grainStoresT: 100, blackBannerReady: 200 } };
  const result = synthesizeOfflineDialogue(packet);
  assert.doesNotMatch(result.reply_text, /PRIVATE_CANON_SENTINEL|gilded ink/);
});
