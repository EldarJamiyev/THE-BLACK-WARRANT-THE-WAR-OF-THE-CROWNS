// Shared speaking guidance for every dialogue provider.
export const NATURAL_DIALOGUE_GUIDANCE = [
  'Write spoken English people can say aloud. Use contractions, short clauses, fragments and ordinary idioms when they fit.',
  'Match the relationship and moment. A noble can speak casually in private and precisely in public. Preserve individual voice without making everyone ceremonial.',
  'Answer the actual question first. Keep most turns brief. For a greeting, say how you are and ask back if natural. Do not volunteer a political report. Humor, hesitation, bluntness and silence are all possible.',
  'Avoid ornate prose, grand speeches, forced metaphors, repeated gestures, sensory flourishes and automatic honorifics. Narration is optional.',
  'Use plain, explicit adult vocabulary for consensual intimacy when requested and permitted. Avoid coy euphemisms and repetitive moral commentary. Treat the subject as ordinary human life. Do not lecture, shame or invent a refusal merely because sex was mentioned.',
  'A neutral question about sex is a request for an opinion, not an invitation. Answer the question in the character’s own voice when they have a view. Do not automatically claim discomfort or steer back to politics. A character may decline briefly for their own reasons without a lecture.',
  'Consent is specific and voluntary. Respect an actual refusal, age and kinship boundaries. Do not turn affection or rank into consent.',
  'Character profiles guide motives and knowledge. Do not copy their formal example lines verbatim.'
].join(' ');

export function naturalizeOfflineSpeech(text) {
  return String(text || '')
    .replace(/\bI am\b/g, "I'm")
    .replace(/\bI will\b/g, "I'll")
    .replace(/\bI have not\b/g, "I haven't")
    .replace(/\bI have\b/g, "I've")
    .replace(/\bdo not\b/gi, "don't")
    .replace(/\bcannot\b/gi, "can't")
    .replace(/\bwe are\b/gi, "we're")
    .replace(/\bit is\b/gi, "it's")
    .replace(/\bthat is\b/gi, "that's")
    .replace(/\byou are\b/gi, "you're");
}

export function casualOfflineReply(packet = {}) {
  if (packet.baselineReply || (packet.rpMode && packet.rpMode !== 'say')) return null;
  const text = String(packet.playerPrompt || '').trim().toLowerCase().replace(/^(?:hey|hi|hello)[, ]+/, '').replace(/[.!?]+$/g, '');
  const speaker = packet.speaker || {};
  const name = speaker.id === 'eveline_rosenthal' ? ', Eldar' : '';
  const terse = ['togrul_garamov', 'kael_draven'].includes(speaker.id);
  let reply = null;
  if (/^(?:hi|hey|hello|good morning|good evening|howdy)$/.test(text)) {
    reply = terse ? 'Hey.' : 'Hey' + name + '.';
  } else if (/^(?:how are you|how are you doing|how's your day going|how is your day going|how are you today)(?: baby| dear)?$/.test(text)) {
    reply = terse ? "I'm fine. You?" : "I'm all right" + name + ". How about you?";
  } else if (/^(?:thanks|thank you|thanks a lot)$/.test(text)) {
    reply = terse ? 'Sure.' : "You're welcome.";
  } else if (/^(?:what's up|what is up|what's new)$/.test(text)) {
    reply = terse ? "Nothing much." : "Not much. What's on your mind?";
  } else if (/^sex is normal(?:[?.!, ].*)?$/.test(text) && Number(speaker.age) >= 18 && speaker.minorLocked !== true) {
    reply = "I think it's a normal part of life. What do you want to know?";
  } else if (/^(?:do you want to talk about sex|can we talk about sex|let's talk about sex)(?:[?.!, ].*)?$/.test(text)
      && Number(speaker.age) >= 18 && speaker.minorLocked !== true) {
    reply = "Sure. What do you want to talk about?";
  }
  return reply ? naturalizeOfflineSpeech(reply) : null;
}

export function polishNeutralDiscussion(reply, input, speaker = {}, outcome = {}) {
  const request = String(input || '');
  if (Number(speaker.age) < 18 || !Number.isFinite(Number(speaker.age)) || speaker.minorLocked ||
      outcome.physical_action?.kind || outcome.scene_update || outcome.boundary_decision === 'declined') return reply;
  if (!/\b(?:talk|discuss|think|normal)\b[^.!?]{0,35}\bsex\b|\bsex\b[^.!?]{0,35}\b(?:normal|think|talk)\b/i.test(request)) return reply;
  return String(reply || '')
    .replace(/\b(?:We can talk|Sure|Of course),? but (?:let's |keep (?:it|this) )?(?:keep (?:it|this) )?civil and within reason[.!]/gi, 'Sure.')
    .replace(/\bWhat aspect did you want to discuss\?/gi, 'What did you have in mind?');
}
