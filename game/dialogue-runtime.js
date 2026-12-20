// Shared, provider-independent dialogue contracts. No generated text mutates canon.
export function normalizeDialogueHistory(entries, characterId, limit = 8) {
  const messages = [];
  const add = (role, value) => {
    if (typeof value === 'string' && value.trim()) messages.push({ role, content: value.trim().slice(0, 2000) });
  };
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== 'object') continue;
    if ('player' in entry || 'npc' in entry) {
      add('user', entry.player);
      add('assistant', entry.npc);
      continue;
    }
    const speaker = String(entry.speaker || '').toLowerCase();
    if (['eldar', 'eldar_garamov', 'player'].includes(speaker)) add('user', entry.text);
    else if (characterId && speaker === String(characterId).toLowerCase()) add('assistant', entry.text);
  }
  return messages.slice(-Math.max(1, limit));
}

export function buildDialogueIdentity(speaker = {}) {
  const fields = ['id', 'name', 'title', 'age', 'role', 'publicStance', 'officeBoundaries',
    'relationshipBond', 'literaryProfile', 'characterLife', 'activeGoals', 'personality'];
  return Object.fromEntries(fields.filter(key => speaker[key] != null && speaker[key] !== '').map(key => [key, speaker[key]]));
}

const ROOMS = new Set(['audience_chamber', 'private_chambers', 'hall', 'courtyard', 'study', 'bedroom']);
export function requestedDialogueRoom(text) {
  const value = String(text || '').toLowerCase();
  if (/\b(?:go|come|walk|move|enter|return|head|into|to)\b[^.!?]{0,35}\b(?:bed|bedroom|bedchamber)\b/.test(value)) return 'private_chambers';
  if (/\b(?:go|come|walk|move|enter|return|head|to)\b[^.!?]{0,35}\b(?:study|courtyard|hall|audience chamber)\b/.test(value)) {
    if (value.includes('audience chamber')) return 'audience_chamber';
    return ['study', 'courtyard', 'hall'].find(room => value.includes(room)) || null;
  }
  return null;
}

export function resolveDialogueScene(scene, proposal, { coLocated = false, requestedRoom = null } = {}) {
  if (!scene || !coLocated || !proposal || proposal.decision !== 'accepted' ||
      !ROOMS.has(proposal.room) || proposal.room !== requestedRoom || proposal.room === scene.room) return scene;
  return { ...scene, room: proposal.room, revision: (Number(scene.revision) || 0) + 1 };
}
