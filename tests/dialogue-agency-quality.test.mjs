import test from 'node:test';
import assert from 'node:assert/strict';
import { assessDialogueQuality, isProviderDialogueRefusal } from '../game/dialogue-quality.js';
import { activeDialogueBoundary, resolveDialogueBoundary, scopedDialogueBoundary } from '../game/dialogue-runtime.js';
import { getAdultDialogueEligibility } from '../game/dynasty-romance.js';

test('adult eligibility does not imply consent or marriage', () => {
  assert.equal(getAdultDialogueEligibility({ id: 'eveline_rosenthal', age: 31 }).eligible, true);
  assert.equal(getAdultDialogueEligibility({ id: 'aliya_jamiyeva', age: 27 }).eligible, true);
  assert.equal(getAdultDialogueEligibility({ id: 'serella_garamov', age: 31 }).eligible, false);
  assert.equal(getAdultDialogueEligibility({ id: 'darian_garamov', age: 21 }).eligible, false);
  assert.equal(getAdultDialogueEligibility({ id: 'unknown' }).eligible, false);
  assert.equal(getAdultDialogueEligibility({ id: 'ward', age: 17 }).eligible, false);
});

test('a refusal persists for the day and expiration grants no consent', () => {
  const boundary = resolveDialogueBoundary(null, 'declined', true, 12);
  assert.equal(activeDialogueBoundary(boundary, 12).decision, 'declined');
  assert.equal(resolveDialogueBoundary(boundary, 'accepted', true, 12).decision, 'declined');
  assert.equal(activeDialogueBoundary(boundary, 13), null);
  assert.equal(resolveDialogueBoundary(null, 'undecided', true, 13).decision, 'undecided');
});

test('quality checks distinguish character boundaries from provider refusals', () => {
  assert.equal(isProviderDialogueRefusal("I'm sorry, but I cannot engage in explicit roleplay."), true);
  assert.equal(isProviderDialogueRefusal("I'm sorry, but I don't want to tonight."), false);
  assert.equal(assessDialogueQuality('No. Not tonight.').ok, true);
  assert.equal(assessDialogueQuality('   ').ok, false);
  const reply = 'I read the letter twice before dawn and I still think we should wait for the envoy to return.';
  assert.equal(assessDialogueQuality(reply, { history: [{ speaker: 'eveline_rosenthal', text: reply }], characterId: 'eveline_rosenthal' }).ok, false);
  assert.equal(assessDialogueQuality(reply, { history: [{ speaker: 'someone_else', text: reply }], characterId: 'eveline_rosenthal' }).ok, true);
});


test('boundaries apply to the requested activity and survive other requests', () => {
  const sex = resolveDialogueBoundary(null, 'declined', true, 12, 'sexual_intimacy');
  const kiss = resolveDialogueBoundary(null, 'undecided', true, 12, 'kiss');
  const record = { dialogueBoundary: kiss, dialogueBoundaries: { sexual_intimacy: sex, kiss } };
  assert.equal(scopedDialogueBoundary(record, 'sexual_intimacy', 12).decision, 'declined');
  assert.equal(scopedDialogueBoundary(record, 'kiss', 12).decision, 'undecided');
  assert.equal(scopedDialogueBoundary(record, 'sexual_intimacy', 13), null);
});
