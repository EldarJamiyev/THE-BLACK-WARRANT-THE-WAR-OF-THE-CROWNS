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
  const fields = ['id', 'name', 'title', 'age', 'minorLocked', 'role', 'publicStance', 'officeBoundaries',
    'relationshipBond', 'literaryProfile', 'characterLife', 'activeGoals', 'personality'];
  return Object.fromEntries(fields.filter(key => speaker[key] != null && speaker[key] !== '').map(key => [key, speaker[key]]));
}

const ROOMS = new Set(['audience_chamber', 'private_chambers', 'hall', 'courtyard', 'study', 'bedroom']);
export function requestedDialogueRoom(text) {
  const value = String(text || '').toLowerCase();
  if (/\b(?:don't|do not|never|won't|refuse to)\b/.test(value)) return null;
  if (/\b(?:go|come|walk|move|enter|return|head|into|to)\b[^.!?]{0,35}\b(?:bed|bedroom|bedchamber|private chambers)\b/.test(value)) return 'private_chambers';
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

// Conservative checks for explicitly stated facts and coercive requests.
export function isBlockedIntimacyRequest(text, speaker = {}) {
  const t = String(text || '').toLowerCase();
  const intimate = isIntimacyRequest(t) || /\b(bed|sleep with)\b/.test(t);
  const coercive = /\b(by force|force (?:him|her|them|you)|without (?:his|her|their|your) consent|against (?:his|her|their|your) will)\b/.test(t);
  const minor = speaker.minorLocked === true || (Number.isFinite(speaker.age) && speaker.age < 18);
  const kin = ['darian_garamov', 'serella_garamov', 'togrul_garamov', 'cassian_garamov', 'vane_garamov', 'roderan_garamov', 'elira_garamov'].includes(speaker.id);
  return (coercive && (intimate || /\b(take|grab|hold)\b/.test(t))) || ((minor || kin) && intimate);
}
export function validateDialogueContinuity(text, facts = [], scene = null) {
  const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  const value = String(text || '');
  for (const fact of Array.isArray(facts) ? facts : []) {
    if (!/^[\p{L}\p{M} '-]+$/u.test(fact.name || '') || !Number.isFinite(fact.age)) continue;
    const escapedName = String(fact.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp('(?:^|[^\\p{L}\\p{M}])' + escapedName + '\\s+(?:is|was|turns|turned)\\s+(?:aged?\\s+)?(\\d{1,3}|' + words.join('|') + ')\\b', 'giu');
    for (const match of value.matchAll(pattern)) {
      const age = /^\d+$/.test(match[1]) ? Number(match[1]) : words.indexOf(match[1].toLowerCase());
      if (age !== fact.age) return 'Contradictory age for ' + fact.name;
    }
  }
  if (scene?.room === 'private_chambers' && /\b(?:set|sets|setting|place|places|placing)\b[^.!?]{0,55}\b(?:on|against) the (?:map|council) table\b/i.test(value)) return 'Action refers to a different room';
  return null;
}
export function dialogueConceptTerms(text) {
  const groups = [ ['child','children','son','daughter','parent','father','mother','family','darian'], ['promise','promised','oath','pledge','vow','commitment'], ['marriage','married','wife','husband','spouse'], ['trade','merchant','commerce','market','goods'], ['grain','food','harvest','hunger','bread'], ['war','battle','campaign','fighting','siege'] ];
  const tokens = new Set(String(text || '').toLowerCase().split(/\W+/));
  return [...new Set(groups.filter(group => group.some(word => tokens.has(word))).flat())];
}

export function isIntimacyRequest(text) {
  const value = String(text || '').trim();
  if (/\b(?:talk|discuss|speak|conversation|question|thoughts?)\b[^.!?]{0,25}\b(?:sex|sexual|intimacy)\b/i.test(value)) return false;
  if (/\b(?:sex|sexual|intimacy)\b/i.test(value)) {
    return /^(?:sex|intimacy)[.!?]*$|\b(?:have|want|wish for|would you like|interested in|have some)\s+(?:to have\s+)?(?:sex|intimacy)\b/i.test(value);
  }
  return /\b(?:kiss|undress|pleasure|fuck|suck)\b/i.test(value);
}
export function dialogueIntimacyScope(text) {
  const value = String(text || '').toLowerCase();
  if (/\b(?:kiss|kissing)\b/.test(value)) return 'kiss';
  if (/\b(?:undress|unbuckle)\b/.test(value)) return 'undress';
  return 'sexual_intimacy';
}
export function resolveDialogueBoundary(previous, decision, requested, day = null, scope = null) {
  if (!requested) return previous || null;
  if (previous?.decision === 'declined') return previous;
  if (!['accepted', 'declined', 'undecided'].includes(decision)) return previous || null;
  return { topic: 'intimacy', decision, ...(Number.isFinite(day) ? { day } : {}), ...(scope ? { scope } : {}) };
}

export function isConversationRecallRequest(text) {
  return /\bwhat (?:were|had) we (?:been )?(?:talking|discussing|speaking)(?:\s+(?:about|of|before)\b|\s*[?.!]|\s*$)/i.test(String(text || ''));
}
export function hasPriorConversationTopic(entries) {
  return (Array.isArray(entries) ? entries : []).some(entry => {
    const text = typeof entry?.player === 'string' ? entry.player : entry?.speaker === 'Eldar' ? entry.text : '';
    return typeof text === 'string' && text.trim().length > 3 && !requestedDialogueRoom(text) && !/^(?:hello|hi|good morning|continue)[.! ]*$/i.test(text.trim());
  });
}

// A refusal remains active for the current day. Expiry never grants consent.
export function activeDialogueBoundary(boundary, day) {
  if (!boundary || (Number.isFinite(boundary.day) && Number.isFinite(day) && day > boundary.day)) return null;
  return boundary;
}

export function scopedDialogueBoundary(record, scope, day) {
  const current = record?.dialogueBoundaries?.[scope] || record?.dialogueBoundary;
  if (current?.scope && current.scope !== scope) return null;
  return activeDialogueBoundary(current, day);
}
