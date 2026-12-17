/**
 * Canonical non-numeric relationship layer for Toğrul Garamov and Ser Kael Draven.
 * Their brotherhood is chosen, not biological or adoptive. Only source-backed shared
 * encounters are saved here; this module never assigns combat or relationship scores.
 */
export const TOGRUL_KAEL_BROTHERHOOD_ID = 'togrul_kael_chosen_brotherhood';
export const TOGRUL_KAEL_MEMBER_IDS = Object.freeze(['togrul_garamov', 'kael_draven']);
const isPairMember = (id) => TOGRUL_KAEL_MEMBER_IDS.includes(String(id || ''));

export function ensureTogrulKaelBrotherhoodState(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.meta || typeof state.meta !== 'object') state.meta = {};
  const existing = state.meta.togrulKaelBrotherhood;
  const savedEvents = Array.isArray(existing?.sharedEvents) ? existing.sharedEvents : [];
  state.meta.togrulKaelBrotherhood = {
    ...(existing && typeof existing === 'object' ? existing : {}),
    schemaVersion: 1,
    id: TOGRUL_KAEL_BROTHERHOOD_ID,
    pairName: 'The Black Thorn & the Vanguard Blade',
    epithet: 'Two Walking Deaths',
    status: 'established',
    kinship: 'chosen_brothers',
    members: [...TOGRUL_KAEL_MEMBER_IDS],
    bloodRelation: false,
    adoptiveRelation: false,
    firstMeeting: existing?.firstMeeting || {
      status: 'undocumented',
      note: 'No source-verified date, place, or circumstances for their first meeting are recorded.'
    },
    sharedEvents: savedEvents.slice(-32)
  };
  return state.meta.togrulKaelBrotherhood;
}

export function recordTogrulKaelSharedExperience(state, {
  eventId, day = null, kind = 'shared_encounter', summary, source,
  provenance = 'direct_experience', participantIds = []
} = {}) {
  const participants = new Set(Array.isArray(participantIds) ? participantIds : []);
  if (!TOGRUL_KAEL_MEMBER_IDS.every(id => participants.has(id))) return { recorded: false, reason: 'Both men must be confirmed participants.' };
  const id = String(eventId || '').trim();
  const cleanSummary = String(summary || '').trim().slice(0, 220);
  const cleanSource = String(source || '').trim().slice(0, 100);
  if (!id || !cleanSummary || !cleanSource) return { recorded: false, reason: 'A source event ID, summary, and source are required.' };
  const bond = ensureTogrulKaelBrotherhoodState(state);
  if (!bond) return { recorded: false, reason: 'Campaign state is unavailable.' };
  const duplicate = bond.sharedEvents.find(event => event.eventId === id);
  if (duplicate) return { recorded: false, duplicate: true, event: duplicate };
  const parsedDay = Number(day);
  const event = {
    eventId: id,
    day: Number.isFinite(parsedDay) && parsedDay >= 1 ? Math.floor(parsedDay) : Number(state.meta?.totalDaysElapsed || 0) + 1,
    kind: String(kind || 'shared_encounter').slice(0, 60),
    summary: cleanSummary,
    source: cleanSource,
    provenance: String(provenance || 'direct_experience').slice(0, 40),
    participantIds: [...TOGRUL_KAEL_MEMBER_IDS]
  };
  bond.sharedEvents.push(event);
  if (bond.sharedEvents.length > 32) bond.sharedEvents.splice(0, bond.sharedEvents.length - 32);
  return { recorded: true, event };
}

export function getTogrulKaelBondGuidance(characterId, state = null) {
  if (!isPairMember(characterId)) return null;
  const bond = state ? ensureTogrulKaelBrotherhoodState(state) : null;
  const isTogrul = characterId === 'togrul_garamov';
  return {
    id: TOGRUL_KAEL_BROTHERHOOD_ID,
    pairName: 'The Black Thorn & the Vanguard Blade',
    epithet: 'Two Walking Deaths',
    status: 'established',
    kinship: 'Brothers by choice; neither blood-related nor adoptive kin.',
    bloodRelation: false,
    adoptiveRelation: false,
    partnerId: isTogrul ? 'kael_draven' : 'togrul_garamov',
    roleSeparation: {
      togrul_garamov: 'House Garamov household champion and Eldar’s younger biological brother; not a Black Banner member, officer, or commander.',
      kael_draven: 'Black Banner assault commander; retains his existing military office and authority.'
    },
    firstMeeting: bond?.firstMeeting || { status: 'undocumented', note: 'Do not invent a first-meeting date, location, or circumstances.' },
    presentationRules: isTogrul ? [
      'Nearly absolute flat affect: blank, immovable face; never smiles, laughs, grins, smirks, or visibly performs amusement.',
      'No physical pain sensation; injury, bleeding, shock, fatigue, impaired movement, infection, and medical danger remain real.',
      'Kael may needle or provoke him; Toğrul usually answers with silence or a few flat words.'
    ] : [
      'Also emotionally flat; never smiles, laughs, grins, or performs visible amusement.',
      'Distinct expression: dry, deliberate verbal needling and controlled provocation, never cheerful banter or comic relief.',
      'He teases Toğrul because his silence never unsettles him; he does not mistake silence for rejection.',
      'Keep Kael’s independent judgement and Black Banner assault command intact.'
    ],
    bondRules: [
      'Chosen brotherhood only: neither blood nor adoptive relatives.',
      'Loyalty is shown through reliable action, memory, familiarity and mutual protection, not sentimental speeches.',
      'Equals in friendship, not in military office; neither commands or owns the other.',
      'They may operate separately when duty, distance, injury or orders require it; do not force proximity.',
      '“Two Walking Deaths” is a reputation metaphor, never supernatural power, immortality, or guaranteed victory.',
      'Do not invent their first meeting or unrecorded history; save shared experiences only from actual simulation events.'
    ],
    recentSharedExperiences: (bond?.sharedEvents || []).slice(-4).reverse().map(event => ({ ...event }))
  };
}

export function getTogrulKaelPartnerReferenceReply(speakerId, prompt = '') {
  const low = String(prompt || '').toLowerCase();
  if (!isPairMember(speakerId)) return null;
  const partnerMentioned = speakerId === 'togrul_garamov'
    ? /\b(kael|draven)\b/.test(low)
    : /\b(toğrul|togrul|black thorn|garamov)\b/.test(low);
  if (!partnerMentioned) return null;
  const asksAboutBond = /\b(brother|brothers|brotherhood|blood|family|friend|friendship|bond|relationship|closest|partner|ride or die)\b/.test(low);
  const asksAboutProvocation = /\b(teas\w*|provok\w*|silence|silent|reaction|joke|laugh|smile)\b/.test(low);
  if (speakerId === 'togrul_garamov') {
    if (asksAboutProvocation) return 'He talks. I do not need to answer. When it matters, he is where he should be.';
    if (asksAboutBond) return 'Kael is not my blood. He stands beside me by choice. That is enough.';
    return 'Kael knows where I stand. I know where he stands. No further words are needed.';
  }
  if (asksAboutProvocation) return 'He never gives me the reaction I am owed. I have never mistaken his silence for distance.';
  if (asksAboutBond) return 'Toğrul is not my blood. He is my brother by choice. I do not need to make a ceremony of it.';
  return 'I know what he will do when it matters. He knows the same of me.';
}
