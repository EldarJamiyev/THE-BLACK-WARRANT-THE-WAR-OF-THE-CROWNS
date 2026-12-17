/**
 * Canonical non-numeric relationship and shared-history layer for Toğrul Garamov
 * and Ser Kael Draven. Their brotherhood is chosen, not biological or adoptive.
 * Static pre-campaign history is distinct from runtime memories recorded in saves.
 * This module never assigns combat, attribute, or relationship scores.
 */
export const TOGRUL_KAEL_BROTHERHOOD_ID = 'togrul_kael_chosen_brotherhood';
export const TOGRUL_KAEL_MEMBER_IDS = Object.freeze(['togrul_garamov', 'kael_draven']);
const isPairMember = (id) => TOGRUL_KAEL_MEMBER_IDS.includes(String(id || ''));

export const TOGRUL_KAEL_FIRST_MEETING = Object.freeze({
  status: 'established',
  eventId: 'widows_notch_stair_of_fourteen',
  location: "Widow's Notch Sealfort, stair below the frontier register room",
  chronology: 'Eldar age 24; Toğrul age 20; Kael age 27. No exact calendar date or year is established.',
  circumstances: 'Toğrul was Eldar’s separately assigned House Garamov household champion. Kael was serving in his existing Black Banner assault role. They first worked side by side protecting the evacuation route for fourteen trapped Domain Wardens.',
  opponentRecord: 'The attacking field commanders are known only by the operational aliases Veyr and Salk. Their legal identities, faction, sponsor and wider affiliation remain unconfirmed.',
  note: 'This is the first documented meeting, not a date for a formal declaration of brotherhood.'
});

export const TOGRUL_KAEL_SHARED_HISTORY = Object.freeze([
  Object.freeze({eventId:'widows_notch_stair_of_fourteen',title:'The Stair of Fourteen — First Meeting',kind:'battle',chronology:'Eldar 24; Toğrul 20; Kael 27',location:"Widow's Notch Sealfort",opposition:'Unheralded attack force; field commanders known only as Veyr and Salk; faction and sponsor unconfirmed.',scale:'Two-man action against six attackers at one stair junction within the larger nine-hour assault.',summary:'Eldar assigned Toğrul to protect the inner evacuation arch while Kael held the parapet flank. Kael crossed to cover Toğrul’s exposed side; Toğrul held the lower step and did not pursue beyond his assigned ground.',outcome:'Fourteen Wardens rescued; eleven sworn Banner dead; twenty-two wounded; Eldar wounded in the right shoulder and continued with his left-hand arming sword.'}),
  Object.freeze({eventId:'widow_wall_broken_signal',title:'The Broken Signal — Widow’s Wall',kind:'frontier_action',chronology:'Undated; separate from Widow’s Notch',location:"Widow's Wall lower relay",opposition:'Five-person Ashen Empire border-reconnaissance detachment attributed by recovered operational cipher to Marshal Severan Korr’s northern command; Korr was not present.',scale:'Two defenders against five infiltrators at one lower relay position.',summary:'Kael kept the signal mechanism serviceable while Toğrul denied the narrow access stair. They held until the proper watch relief restored the relay line.',outcome:'Eldar’s separate forty-eight-hour Night Watch remains his own feat; no additional casualty total.'}),
  Object.freeze({eventId:'greybridge_burned_apron',title:'The Burned Apron — Greybridge',kind:'battle_and_repair',chronology:'Eldar 28; Toğrul 24; Kael 31',location:'Greybridge Stone Bridge',opposition:'Thirty paid saboteurs for southern commercial speculators, led in the field by Teren Vask and Miraq Dorr; later escrow evidence links the payment route to the Veiled Court and Master Severic Nhal without placing him among attackers or proving formal membership.',scale:'The pair defended the repair approach against five of the existing thirty saboteurs.',summary:'Eldar tasked Toğrul to keep the repair approach clear. Teren Vask and Miraq Dorr led the five-person party toward the engineers. Kael took the opposite side; together he and Toğrul drove the party away and did not pursue. Kael adapted to Eldar’s bridge-first decision.',outcome:'Four-day operation, four escort/repair personnel dead, nine wounded, Eldar’s three cracked ribs and successful grain crossing remain unchanged.'}),
  Object.freeze({eventId:'forty_league_winter_march',title:'The Forty-League Winter March',kind:'logistical_operation',chronology:'Undated',location:'Crest of Night',opposition:'Blizzard, terrain and logistical exposure; no new enemy faction.',scale:'The established 1,200 infantry and baggage trains; Toğrul with Eldar’s household detail, Kael in his vanguard role.',summary:'Toğrul braced a sliding baggage sledge while Kael directed the nearest team to secure its drag-line before the column moved.',outcome:'Seven-day crossing and no frozen casualties remain unchanged.'}),
  Object.freeze({eventId:'frostgate_outer_hall_standoff',title:'The Frostgate Outer Hall Standoff',kind:'diplomatic_standoff',chronology:'Undated',location:'Frostgate Outer Hall',opposition:'Hostile coalition of 10,000 publicly led by Duke Roderic Vael; Ducal House Vael’s 5,500 veterans are the identified organised core, remaining composition unresolved.',scale:'Kael is one of the twelve Banner guards; Toğrul stands separately and is not counted among the twelve.',summary:'A Vael herald tried to provoke a breach of the Compact. Kael held his guard position; Toğrul kept the separate household position Eldar assigned. Neither gave the coalition its desired provocation.',outcome:'Eldar secures the established diplomatic withdrawal; no treaty or roster is invented.'}),
  Object.freeze({eventId:'high_beacon_twelve_through_gate',title:'The Night the High Beacon Went Dark',kind:'battle_and_evacuation',chronology:'Eldar 29; Toğrul 25; Kael 32',location:'Frostgate Citadel High Beacon',opposition:'Seven hired blades operating for the Veiled Court under Master Severic Nhal’s direction.',scale:'Two defenders against seven attackers while twelve wounded Domain personnel were evacuated.',summary:'Toğrul took a bleeding thigh wound while holding the lower gate. Kael, cut across the forearm, reached safety first but returned for him. They held until twelve wounded beacon-workers, wardens and couriers crossed.',outcome:'Beacon restored before next watch; the twelve wounded are Domain personnel, not Banner casualties.'}),
  Object.freeze({eventId:'blackfang_three_wagon_ambush',title:'The Three-Wagon Ambush',kind:'battle_and_convoy_defence',chronology:'Eldar 29; Toğrul 25; Kael 32',location:'Blackfang Ridge timber service span',opposition:'Eight route specialists under a sealed warrant bearing Duke Roderic Vael’s signet and identifying Ducal House Vael’s command office; not Vael’s full army.',scale:'Two defenders against eight attackers protecting three wagons.',summary:'Toğrul kept horses from bolting when the lead axle failed. Kael held the span, then returned from the safe side to cover Toğrul as he freed trapped traces.',outcome:'Two serviceable wagons and their drivers reach safety; damaged axle and one load require recovery; no new death tally.'}),
  Object.freeze({eventId:'frostgate_switchback_retreat',title:'The Frostgate Switchback Retreat',kind:'ambush_and_withdrawal',chronology:'Eldar 30; Toğrul 26; Kael 33',location:'Frostgate Reach upper switchback',opposition:'Nine Veiled Court hired blades acting on Master Severic Nhal’s order to seize a sealed courier packet.',scale:'The pair held the upper turn against nine attackers long enough for the patrol and medical litter to withdraw.',summary:'Kael missed a narrow cutback path and was wounded in the lower leg. Toğrul dropped his polehammer and supported him behind the next stone turn. They withdrew rather than chase.',outcome:'Patrol and courier packet escaped; Kael’s report accepted responsibility for the route decision; polehammer later recovered.'}),
  Object.freeze({eventId:'rill_ford_extraction',title:'The Rill Ford Extraction',kind:'rescue_and_capture',chronology:'Eldar 30; Toğrul 26; Kael 33',location:'Rill Ford',opposition:'Kharven Sorn, already named from the Siege of Frostwall, with six followers; force remains unaffiliated.',scale:'Two defenders against a six-person holding party to recover one medical attendant and two wounded Wardens.',summary:'Toğrul disarmed Sorn but kept him alive because only Sorn knew where the attendant had been moved. Kael secured the wounded and attendant; Sorn was delivered to Eldar.',outcome:'Three captives recovered; Sorn’s later fate and faction remain open.'}),
  Object.freeze({eventId:'surgeons_table',title:'The Surgeon’s Table',kind:'recovery',chronology:'After the age-29 High Beacon action',location:'Blackthorne Infirmary',opposition:'None; medical aftermath.',scale:'Both wounded; Toğrul needs longer observation because absent pain masks injury.',summary:'Kael was discharged first but waited outside and reported Toğrul’s soaked dressing and impaired gait. Toğrul insisted Kael’s arm be checked again. Both received ordinary treatment.',outcome:'Both recover; no lasting scar or stat change.'}),
  Object.freeze({eventId:'unfinished_training_bout',title:'The Unfinished Training Bout',kind:'training',chronology:'Before Campaign Day 1; undated',location:'Blackthorne Keep training yard',opposition:'None; supervised practice under Hadrik Stonehand.',scale:'One controlled exchange, not a duel or stat change.',summary:'Kael stopped when Toğrul shifted weight away from the healing thigh. Hadrik ended the round and ordered inspection. Kael did not claim command authority.',outcome:'The dusk schedule lists both when present; Hadrik remains supervisor.'})
]);

export const TOGRUL_KAEL_DEFINING_SACRIFICES = Object.freeze([
  Object.freeze({sacrificeId:'the_twelve_through_the_gate',title:'The Twelve Through the Gate',eventId:'high_beacon_twelve_through_gate',madeBy:'Both men',summary:'Kael returned for wounded Toğrul; Toğrul kept the passage clear and helped Kael across after twelve wounded personnel escaped.',cost:'Both re-entered the exposed stair while injured and required treatment.'}),
  Object.freeze({sacrificeId:'the_polehammer_left_in_the_snow',title:'The Polehammer Left in the Snow',eventId:'frostgate_switchback_retreat',madeBy:'Toğrul for Kael',summary:'Toğrul abandoned his primary weapon and used both hands to support Kael’s injured leg behind cover.',cost:'Temporary weapon loss and exposure during withdrawal; weapon later recovered.'}),
  Object.freeze({sacrificeId:'the_captains_honest_report',title:'The Captain’s Honest Report',eventId:'frostgate_switchback_retreat',madeBy:'Kael',summary:'Kael recorded his own route choice, missed cutback and resulting danger rather than allowing Toğrul or the rear party to be blamed.',cost:'Professional scrutiny and acceptance of responsibility.'}),
  Object.freeze({sacrificeId:'the_last_man_across_the_span',title:'The Last Man Across the Span',eventId:'blackfang_three_wagon_ambush',madeBy:'Kael for Toğrul',summary:'Kael left the safe side of the span and returned when Toğrul was trapped securing the wagon traces.',cost:'Abandoned a safe exit and risked being cut off.'}),
  Object.freeze({sacrificeId:'the_enemy_he_did_not_kill',title:'The Enemy He Did Not Kill',eventId:'rill_ford_extraction',madeBy:'Toğrul',summary:'Toğrul kept Kharven Sorn alive because only he knew where the captured medical attendant was held.',cost:'Accepted the risk of holding a dangerous prisoner and surrendered custody to Eldar.'}),
  Object.freeze({sacrificeId:'the_watch_that_was_not_his',title:'The Watch That Was Not His',eventId:'widow_wall_broken_signal',madeBy:'Kael for Toğrul',summary:'Kael waited beside Toğrul until the actual relief watch arrived and the signal chain was checked.',cost:'Lost rest and accepted exposure; no watch authority or roster changed.'})
]);

export function ensureTogrulKaelBrotherhoodState(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.meta || typeof state.meta !== 'object') state.meta = {};
  const existing = state.meta.togrulKaelBrotherhood;
  const savedEvents = Array.isArray(existing?.sharedEvents) ? existing.sharedEvents : [];
  const firstMeeting = existing?.firstMeeting?.status === 'established' ? existing.firstMeeting : TOGRUL_KAEL_FIRST_MEETING;
  state.meta.togrulKaelBrotherhood = {
    ...(existing && typeof existing === 'object' ? existing : {}),
    schemaVersion: 2,
    id: TOGRUL_KAEL_BROTHERHOOD_ID,
    pairName: 'The Black Thorn & the Vanguard Blade',
    epithet: 'Two Walking Deaths',
    status: 'established',
    kinship: 'chosen_brothers',
    members: [...TOGRUL_KAEL_MEMBER_IDS],
    bloodRelation: false,
    adoptiveRelation: false,
    firstMeeting,
    canonicalSharedHistory: TOGRUL_KAEL_SHARED_HISTORY.map(event => ({...event})),
    definingSacrifices: TOGRUL_KAEL_DEFINING_SACRIFICES.map(event => ({...event})),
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
    firstMeeting: bond?.firstMeeting || TOGRUL_KAEL_FIRST_MEETING,
    canonicalSharedHistory: (bond?.canonicalSharedHistory || TOGRUL_KAEL_SHARED_HISTORY).map(event => ({...event})),
    definingSacrifices: (bond?.definingSacrifices || TOGRUL_KAEL_DEFINING_SACRIFICES).map(event => ({...event})),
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
      'Widow’s Notch is their documented first meeting. Use canonical history; add further shared memories only when both are confirmed participants.'
    ],
    recentSharedExperiences: (bond?.sharedEvents || []).slice(-4).reverse().map(event => ({...event}))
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
