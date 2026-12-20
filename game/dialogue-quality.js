// Provider refusals are distinct from a character saying no.
export function isProviderDialogueRefusal(text = '') {
  const s = String(text || '').trim();
  if (!s || s.length > 1000 || /^[*"“]/.test(s)) return false;
  return /^(?:i(?:'m| am) sorry,?\s+(?:but\s+)?|sorry,?\s+)?(?:as an ai\b|i (?:cannot|can't|am unable to|must decline to) (?:fulfill|generate|provide|engage in|comply with) (?:(?:this|that|your|the requested) (?:request|prompt|content)|explicit roleplay|sexual content)\b)/i.test(s)
    || /\b(?:against my (?:safety|content) (?:guidelines|policies)|ai safety policy)\b/i.test(s);
}

function plain(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

// These checks reject clear failures only. A brief answer or an in-character
// refusal is a valid reply, and must never trigger provider switching.
export function assessDialogueQuality(text, { history = [], characterId = '' } = {}) {
  const value = String(text || '').trim();
  if (isProviderDialogueRefusal(value)) return { ok: false, message: 'The selected provider declined this request. Review it or change the model in AI Settings.' };
  if (!value) return { ok: false, message: 'The model returned an empty reply. Please retry.' };
  const normalized = plain(value);
  if (normalized.split(' ').length >= 14) {
    for (const entry of Array.isArray(history) ? history : []) {
      const isCharacter = entry?.npc != null || (characterId && String(entry?.speaker || '').toLowerCase() === String(characterId).toLowerCase());
      const prior = entry?.npc ?? (isCharacter ? entry.text : '');
      if (isCharacter && plain(prior) === normalized) return { ok: false, message: 'The model repeated an earlier reply. Please retry.' };
      const words = normalized.split(' ');
      const priorWords = plain(prior).split(' ');
      if (isCharacter && priorWords.length >= 14 && words.slice(0, 10).join(' ') === priorWords.slice(0, 10).join(' ')) return { ok: false, message: 'The model reused an earlier opening. Please retry.' };
    }
  }
  return { ok: true };
}

