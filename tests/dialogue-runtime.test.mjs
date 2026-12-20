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
