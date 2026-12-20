import { requestedDialogueRoom } from './dialogue-runtime.js';

// Reject explicit claims of scene changes that have no matching proposal.
export function validateSceneNarration(text, scene, physicalAction, invitation) {
  if (!scene) return null;
  const value = String(text || '').toLowerCase();
  const room = requestedDialogueRoom(value);
  if (room && /\bi (?:walk|go|move|enter|return|head|step)\b/.test(value) &&
      !(physicalAction?.kind === 'move' && physicalAction.room === room) &&
      !(invitation?.decision === 'accepted' && invitation.room === room)) return 'Unrecorded room transition';
  for (const object of scene.objects || []) {
    const label = String(object.label || '').toLowerCase();
    if (!label || !value.includes(label)) continue;
    const putdown = /\bi (?:set down|put down|place|set)\b/.test(value);
    const pickup = /\bi (?:pick up|take up|lift)\b/.test(value);
    if ((putdown || pickup) && !(physicalAction?.kind === (putdown ? 'putdown' : 'pickup') &&
        [object.id, label].includes(String(physicalAction.object || '').toLowerCase()))) return 'Unrecorded object movement';
  }
  return null;
}
