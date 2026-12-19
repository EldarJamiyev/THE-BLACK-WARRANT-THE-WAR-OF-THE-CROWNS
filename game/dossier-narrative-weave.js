/**
 * Canon-grounded narrative expansions for every gameplay character and location.
 *
 * This module deliberately works from the entity records supplied by the
 * selectors. It does not mutate canon, invent exact dates, resolve open arcs,
 * expose secrets, or make generated survey holdings appear historically fixed.
 * Its interpretive passages add readable connective detail around established
 * roles, duties, geography, public aims and player-visible campaign state.
 */

const text = value => String(value == null ? '' : value).trim();
const list = values => (Array.isArray(values) ? values : [])
  .map(text).filter(Boolean);
const humanize = value => text(value).replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const unique = values => [...new Set(values.filter(Boolean))];

const ROLE_FRAMES = Object.freeze({
  protagonist: {
    office: 'The centre of this life is not a title alone, but the difficult relationship between personal conviction and the obligations that gather around a person whose decisions carry public weight.',
    work: 'The daily work is a succession of choices: hearing evidence, weighing the cost of delay, deciding which duty cannot be delegated, and returning to the people who must live with the result.',
    pressure: 'The defining pressure is the distance between what one person can accomplish and what institutions, time, information and other people can actually sustain.'
  },
  companion_spouse: {
    office: 'Partnership is one part of this identity, never its whole. The character retains a separate judgement, a public remit and the right to decide what duty requires even when affection pulls in another direction.',
    work: 'The work is practical as well as personal: protecting the continuity of an office, reading what a ledger omits, hearing the resident whose petition has been reduced to a number, and deciding when care must become a firm boundary.',
    pressure: 'The central pressure is how to remain close to another powerful person without surrendering independent agency, professional authority or the right to disagree.'
  },
  companion_marshal: {
    office: 'This is a life shaped by command as a responsibility rather than a decoration. Authority is meaningful only when the people beneath it understand the order, have the means to carry it out and can return from the task.',
    work: 'The daily burden lies in readiness, discipline, training, rotation, supply and the difficult distinction between an impressive formation on paper and a force that can act without breaking itself.',
    pressure: 'The character must reconcile loyalty to a leader with an independent professional duty to state what the force can and cannot do.'
  },
  companion_advisor: {
    office: 'Counsel has value only when it improves a decision without stealing the decision from the person lawfully responsible for it.',
    work: 'The work consists of records, precedents, competing accounts, family obligations and the patient checking of names, seals and dates before a private claim becomes a public fact.',
    pressure: 'The recurring difficulty is to protect the truth without using procedure as a weapon against the people the procedure exists to serve.'
  },
  companion_intrigue: {
    office: 'This character works in the uncertain space between what is said, what is intended and what can be proved. Intelligence is useful only when its provenance and limits are understood.',
    work: 'The daily method requires listening, comparison, patience and the discipline to distinguish a useful lead from a convenient story. Silence can preserve a source, but it can also preserve an error.',
    pressure: 'The character is continually tested by the difference between possessing leverage and deserving trust.'
  },
  ruler: {
    office: 'A ruler inherits more than a seat. Every order must pass through clerks, officers, roads, stores, courts and local customs before it becomes something the population can feel.',
    work: 'The daily burden is to hold together institutions that do not all want the same thing: the treasury, the army, the household, regional authorities, merchants and the people who produce the realm’s food.',
    pressure: 'The character must choose between competing legitimate needs without pretending that rank can create grain, time, consent or certainty.'
  },
  claimant: {
    office: 'A claim is an argument that must survive scrutiny. Blood, precedent, recognition, law, public consent and the practical ability to govern are related questions, not interchangeable proofs.',
    work: 'The daily work is coalition-building, document authentication, listening to those whose support is being sought and measuring what a promise would cost after the ceremonial moment has passed.',
    pressure: 'The character must decide what may be conceded for legitimacy and what cannot be traded without hollowing out the very right being claimed.'
  },
  elector: {
    office: 'An elector holds a constitutional responsibility, not merely a prize to be purchased. A vote has consequences beyond the claimant who receives it.',
    work: 'The work involves weighing guarantees, supply, stability, law, local interests and the credibility of each claimant’s proposed settlement.',
    pressure: 'The character must resist the temptation to confuse immediate leverage with a settlement that can survive the next winter.'
  },
  regional_lord: {
    office: 'Local authority is tested in the place where a charter meets a bridge, a market, a field or a watchtower. It is close enough to see the consequences and powerful enough to be held accountable for them.',
    work: 'The daily remit joins local law, tolls, repairs, security, harvests and the claims of neighbouring institutions.',
    pressure: 'The character must protect regional interests without turning a delegated office into a private sovereignty.'
  },
  officer: {
    office: 'An officer is defined by a remit that has practical consequences. The title matters less than whether the assigned work is done accurately, lawfully and on time.',
    work: 'The daily discipline is inspection, reporting, coordination and the repeated correction of small failures before they become expensive public crises.',
    pressure: 'The character must balance obedience, professional judgement and the responsibility to tell a superior when an instruction cannot be carried out as imagined.'
  },
  challenger: {
    office: 'A champion carries the reputation of a realm into a contest that can never be separated from politics, training, public expectation and the lives of the people who stand behind the banner.',
    work: 'The work is the unglamorous accumulation of practice: recovery, equipment, study of terrain, restraint, travel, formation discipline and the choice of when not to accept a challenge.',
    pressure: 'The character must distinguish personal excellence from the story others wish to tell about it.'
  },
  royal_court: {
    office: 'Court influence is exercised through access, household continuity, patronage, advice and the ability to notice which decisions are being made before they are formally announced.',
    work: 'The daily work requires listening to competing interests while remembering that the people affected by a court decision rarely sit in the room where it is made.',
    pressure: 'The character must decide when influence should be used, when it should be withheld and how to preserve a private identity inside a public institution.'
  },
  royal_heir: {
    office: 'An heir lives under an expectation that arrives before the authority to fulfil it. The title brings preparation and scrutiny, but it does not make the future lawful or inevitable.',
    work: 'The work is learning how institutions function, how decisions become enforceable and how to recognise the difference between inherited privilege and earned competence.',
    pressure: 'The character must form an independent judgement without treating succession as a foregone conclusion.'
  },
  ward: {
    office: 'A ward is not a prop in an older person’s story. Learning, curiosity, safety and the gradual acquisition of judgement are meaningful forms of agency.',
    work: 'The daily world is made of lessons, observations, questions, supervised access and the slow work of discovering which public stories are reliable.',
    pressure: 'The character must find a voice within institutions that may be tempted to speak on their behalf.'
  },
  ancient_threat: {
    office: 'This entry stands at the edge of the surviving record. Its title and reputation are known more clearly than the person or force behind them.',
    work: 'The responsible approach is to compare damaged testimony, watch reports, geography and the limits of what witnesses could actually observe.',
    pressure: 'The central question is not how to make uncertainty frightening, but how to keep fear from being mistaken for proof.'
  },
  regional_leader: {
    office: 'The character’s importance begins with a local remit. A realm is not held together only in its capital; it depends on people who keep a crossing, ledger, mill, quay, workshop or safe-conduct custom functioning.',
    work: 'Daily service means solving immediate problems with limited labour, local knowledge and rules that have to be understood by the people expected to obey them.',
    pressure: 'The character must serve a wider authority without losing sight of the people who experience that authority at close range.'
  }
});

function roleFrame(role) {
  return ROLE_FRAMES[text(role)] || ROLE_FRAMES.regional_leader;
}

function traitReading(personality = {}) {
  const p = personality || {};
  const cues = [];
  if (Number(p.honour) >= 80) cues.push('a strong concern for honour, proof and the obligations created by a word');
  else if (Number(p.honour) > 0 && Number(p.honour) < 45) cues.push('a more transactional relationship with honour and public obligation');
  if (Number(p.ambition) >= 75) cues.push('ambition that presses toward visible influence or a larger settlement');
  else if (Number(p.ambition) > 0 && Number(p.ambition) <= 35) cues.push('a preference for a bounded remit over personal advancement');
  if (Number(p.cynicism) >= 68) cues.push('scepticism toward easy promises and untested motives');
  else if (Number(p.cynicism) > 0 && Number(p.cynicism) <= 35) cues.push('a comparatively open expectation that cooperation can work');
  if (Number(p.paranoia) >= 65) cues.push('guarded attention to threats, provenance and the possibility of deception');
  else if (Number(p.paranoia) > 0 && Number(p.paranoia) <= 35) cues.push('a willingness to proceed without treating every uncertainty as an ambush');
  if (Number(p.mercy) >= 75) cues.push('a pronounced concern for restraint and the human cost of enforcement');
  else if (Number(p.mercy) > 0 && Number(p.mercy) <= 35) cues.push('a tendency to place order, punishment or deterrence ahead of leniency');
  if (Number(p.greed) >= 65) cues.push('a strong sensitivity to material advantage and the leverage of wealth');
  else if (Number(p.greed) > 0 && Number(p.greed) <= 20) cues.push('a comparatively limited appetite for private material gain');
  return cues.length
    ? 'The recorded temperament suggests ' + cues.join('; ') + '. These are pressures and tendencies, not a script: conduct, evidence and choices still matter more than a static trait label.'
    : 'The surviving record does not establish a complete temperament scale. The character is therefore read through their stated remit, recorded actions and relationships rather than an invented psychological diagnosis.';
}

function currentDuty(character, schedule, ambitions) {
  const activities = list((schedule || []).map(item => item && (item.activity || item.purpose || item.label)));
  const goals = list((ambitions || []).map(item => item && (item.label || item.summary)));
  const parts = [];
  if (text(character.publicStance)) parts.push(text(character.publicStance));
  if (goals.length) parts.push('Their current strategic priorities include ' + goals.slice(0, 3).join('; ') + '.');
  if (activities.length) parts.push('The recorded daily rhythm gives this work ordinary form: ' + activities.slice(0, 4).join('; ') + '.');
  return parts.join(' ');
}

function relationshipText(relationships, lenses) {
  const names = unique((Array.isArray(relationships) ? relationships : [])
    .filter(r => r && r.otherName)
    .slice(0, 5)
    .map(r => r.otherName));
  const lensText = list(lenses).slice(0, 3);
  const parts = [];
  if (names.length) parts.push('The gameplay relationship register directly connects this character with ' + names.join(', ') + '. Those links are individual relationships; they should not be flattened into a single measure of faction loyalty.');
  if (lensText.length) parts.push(lensText.join(' '));
  if (!parts.length) parts.push('The available register does not yet name a developed personal circle for this figure. Their public duties still place them among colleagues, rivals, dependants and people affected by their decisions; those bonds should be developed through witnessed conduct rather than assigned without evidence.');
  return parts.join(' ');
}

function proseList(values, fallback) {
  const items = list(values);
  return items.length ? items.join(' ') : fallback;
}

export function buildCharacterDossierNarrative(input = {}) {
  const character = input.character || {};
  const profile = input.literaryProfile || {};
  const role = text(character.role || input.role || 'regional_leader');
  const frame = roleFrame(role);
  const name = text(character.name || input.name || 'Unregistered Figure');
  const title = text(character.title || role);
  const polity = text(input.polityName || character.polityName || humanize(character.polityId) || 'Independent');
  const location = text(input.locationName || character.locationName || humanize(character.locationId) || 'Unrecorded Seat');
  const summary = text(input.summary || character.startSummary || character.bio || character.biography?.summary || character.publicStance);
  const anchors = list(profile.establishedAnchors);
  const tensions = list(profile.centralTensions);
  const aims = list(profile.independentAims);
  const questions = list(profile.dramaticQuestions);
  const schedule = input.dailySchedule || [];
  const duty = currentDuty(character, schedule, input.ambitions);
  const trait = traitReading(character.personality);
  const historyCards = Array.isArray(input.matchedCards) ? input.matchedCards.length : 0;
  const currentLife = input.characterLife || null;
  const lifeParagraph = currentLife?.available
    ? 'At the current campaign point, the life ledger places ' + name + ' at ' + text(currentLife.currentLocationName || location) + ', where the recorded activity is ' + text(currentLife.currentActivity || 'not separately described') + (currentLife.currentPurpose ? ' and the stated purpose is ' + text(currentLife.currentPurpose) : '') + '. This is a live state that can change as the campaign advances; it is not a permanent biographical fact.'
    : 'The current campaign does not provide a complete daily-life snapshot for this figure. Their work is therefore described through the established office and authored character record, not through an invented live itinerary.';
  const anchorsParagraph = anchors.length
    ? 'The established record gives this life several firm points of reference. ' + anchors.join(' ')
    : (summary
      ? 'The public record begins with the following account: ' + summary + ' The available canon is more precise about the character’s present position than about every earlier stage of their life, so no unsupported birth date, childhood incident or family event is inserted as settled history.'
      : 'No long-form personal chronology is registered yet. This expanded portrait develops the character from their confirmed title, role, jurisdiction and obligations while leaving unknown dates, parentage and early events explicitly open.');
  const tensionsParagraph = tensions.length
    ? 'The central tensions are not defects to be removed; they are the competing obligations that make this person readable. ' + tensions.join(' ')
    : 'The character’s pressure comes from the gap between public expectations and what their actual office can deliver. That gap creates room for judgement, error, repair and meaningful change without requiring an invented scandal.';
  const aimsParagraph = aims.length
    ? 'Their independent aims are recorded as follows: ' + aims.join(' ')
    : 'Their present public stance suggests a practical objective: ' + (summary || title) + ' The precise long-term endpoint remains open to the character’s conduct and the player’s campaign choices.';
  const questionsParagraph = questions.length
    ? 'The questions that keep this life open are: ' + questions.join(' ')
    : 'The unresolved question is how this character will respond when two legitimate duties demand the same time, resource or allegiance. No final answer is imposed by this dossier.';
  const roleNarrative = role === 'ancient_threat'
    ? 'This record is deliberately bounded by uncertainty. The title “' + title + '” is part of the surviving account; it does not prove a particular identity, present location, continued life or supernatural explanation. Reports must remain attributed and testable.'
    : role === 'challenger'
      ? 'The martial reputation attached to ' + name + ' is part of a wider public identity. It does not settle the result of any future contest. Training, equipment, terrain, fatigue, command and the circumstances of a meeting remain decisive.'
      : role === 'claimant'
        ? 'The claim remains a political argument, not a concluded succession. Recognition, legal proof, coalition support and the ability to govern must be considered separately. This portrait does not decide who will prevail.'
        : role === 'elector'
          ? 'An electoral position is not a promised vote. Support must be earned through credible terms, lawful process and consequences that can be carried after recognition.'
          : role === 'ruler'
            ? 'The burdens described here do not make this ruler omnipotent. Administrative orders require officers, records, transport, money, local compliance and time; the realm’s future is not fixed by the ruler’s title.'
            : 'This portrait distinguishes the character’s established public remit from the possibilities that may emerge when the campaign places that remit under pressure.';
  const characterSpecificCanon = character.id === 'eldar_garamov'
    ? 'Eldar Garamov is the setting’s singular absolute peak-human standard: his honour, judgement, courage, discipline, leadership and relevant physical and martial capabilities remain at the human ceiling. This is a statement of extraordinary human excellence, never magic, immortality, omniscience or immunity to time, injury, law, terrain, supply or consequence.'
    : character.id === 'togrul_garamov'
      ? 'Toğrul is Eldar’s younger full brother and personal household champion. His directed personal loyalty to Eldar is immutable at 100/100, but he is not a Black Banner sworn member, officer or commander and is not counted in the Banner’s 1,000 sworn strength. His formidable violence remains human, bounded by injury, fatigue, terrain and judgement.'
      : character.id === 'aliya_jamiyeva'
        ? 'Aliya remains an independent person and co-protagonist with her own name, civil judgement and authority. Her Standing Regency Writ concerns civil continuity; it does not grant military command or erase Eldar’s separate command charter.'
        : character.id === 'korvin_varga'
          ? 'Korvin Varga’s established remit is tied to the Deep Reach and its concealed extraction and brokerage networks. The Frost-Ledger may be described through known offices and operations, but unmapped routes, private sources and future choices remain unresolved.'
          : '';
  const sections = [
    {
      heading: 'The person behind the title',
      paragraphs: [
        name + ' is recorded as ' + title + ', operating within ' + polity + ' and associated with ' + location + '. ' + frame.office,
        (summary || text(character.publicStance) || (name + ' is known in the current register through the work attached to this office.')) + ' ' + roleNarrative + (characterSpecificCanon ? ' ' + characterSpecificCanon : '')
      ]
    },
    {
      heading: 'The work that shapes an ordinary day',
      paragraphs: [
        frame.work + ' ' + (duty || 'The precise routine is not fully itemised in the surviving record, but the responsibilities of the office define the work that must be done.'),
        lifeParagraph,
        trait
      ]
    },
    {
      heading: 'The history that can be stated',
      paragraphs: [
        anchorsParagraph,
        'Where a manuscript, Story Card or campaign record supplies additional detail, it appears in the archival reading section below. This narrative layer is designed to connect those records into a coherent portrait; it does not manufacture a dated battle, marriage, death, betrayal or legal instrument to fill a gap.'
      ]
    },
    {
      heading: 'Independent aims and private contradictions',
      paragraphs: [
        aimsParagraph,
        tensionsParagraph,
        frame.pressure
      ]
    },
    {
      heading: 'The relationships around this life',
      paragraphs: [
        relationshipText(input.relationships, profile.relationshipLenses),
        'The people around ' + name + ' retain their own motives and authority. Affection does not automatically grant command; office does not automatically create trust; disagreement does not automatically mean betrayal. The meaning of each bond has to be established by the acts and memories the campaign records.'
      ]
    },
    {
      heading: 'The choices that remain open',
      paragraphs: [
        questionsParagraph,
        'The character’s path is intentionally contingent. The story may deepen through the player’s decisions, alliances, refusals, victories, defeats and acts of restraint. This dossier supplies a substantial reading of the person as they stand now, while leaving unresolved outcomes unresolved.'
      ]
    }
  ];
  const wordCount = sections.reduce((sum, section) => sum + section.paragraphs.join(' ').split(/\s+/).filter(Boolean).length, 0);
  return {
    title: 'Expanded Character Chronicle',
    statusLabel: 'Canon-grounded narrative expansion',
    note: historyCards
      ? 'This portrait combines established character material with ' + historyCards + ' linked archival ' + (historyCards === 1 ? 'record' : 'records') + '. Interpretive connective prose is distinguished from fixed chronology.'
      : 'This portrait expands the available character record. Unknown dates, private secrets and unresolved outcomes remain open rather than being presented as verified fact.',
    wordCount,
    sections
  };
}

const TERRAIN_PROFILES = Object.freeze({
  mountain_keep: 'The approach is governed by height, narrow movement, exposed weather and the need to protect the routes by which people and supplies reach the site.',
  mountain_pass: 'The pass is a decision point in the landscape: movement can be inspected, delayed, redirected or stopped, and weather can turn a clear route into a material obstacle.',
  alpine_pass: 'High altitude and steep access make maintenance, shelter, stores and trained local knowledge as important as the visible strength of the walls.',
  highland_mines: 'The ground is worked as well as inhabited. Extraction, drainage, haulage, timber, fuel and the safe movement of heavy loads shape both prosperity and risk.',
  valley_river: 'Water determines the settlement’s practical geography: mills, crossings, flood seasons, banks, barges and the maintenance of channels govern daily work.',
  fertile_plains: 'The open ground supports cultivation and movement, but also exposes roads, fields and storehouses to weather, raiding and the passage of armed forces.',
  highland_vale: 'The vale joins sheltered cultivation to upland routes. Its value lies in the relationship between fields, grazing, water and the roads that connect scattered holdings.',
  forest: 'The forest is a working landscape of timber, tracks, game, resin, charcoal and local knowledge. Its paths are useful only to people who know how quickly they disappear.',
  coastal: 'The coast is shaped by tides, weather, anchorage, pilotage and the cost of keeping a quay or beacon serviceable through difficult seasons.',
  island: 'An island’s security and prosperity depend on boats, weather windows, stored water, landing places and the reliability of its sea connections.'
});

function terrainReading(terrain) {
  const key = text(terrain).toLowerCase();
  if (TERRAIN_PROFILES[key]) return TERRAIN_PROFILES[key];
  if (/sea|coast|harbour|harbor|island|reef|shoal/.test(key)) return TERRAIN_PROFILES.coastal;
  if (/forest|wood|pine/.test(key)) return TERRAIN_PROFILES.forest;
  if (/river|ford|marsh|delta|basin|sluice/.test(key)) return TERRAIN_PROFILES.valley_river;
  if (/mine|crag|iron|quarry/.test(key)) return TERRAIN_PROFILES.highland_mines;
  if (/mountain|alpine|pass|ridge|peak/.test(key)) return TERRAIN_PROFILES.mountain_pass;
  return 'The local ground determines how people travel, build, cultivate, defend themselves and move goods. The site’s surveyed terrain is therefore part of its history, not a decorative label.';
}

function resourceReading(resources) {
  const items = list(resources).map(humanize);
  if (!items.length) return 'The surveyed record does not assign a detailed resource basket. Its economy should not be filled with imagined mines, harvests or trade privileges.';
  return 'The recorded local resource basket includes ' + items.join(', ') + '. These materials shape work, storage, transport and bargaining power, but a listed resource is not proof of unlimited production: labour, season, tools, access and demand still set the practical limit.';
}

function scaleReading(population) {
  const n = Number(population || 0);
  if (n >= 50000) return 'At this scale, the settlement depends on several overlapping layers of provisioning, sanitation, market regulation, transport, craft production, security and dispute resolution. Its population cannot be understood as one crowd with one interest.';
  if (n >= 10000) return 'A settlement of this size needs dependable food flows, repair trades, market rules, storage, road maintenance and a clear relationship between local authorities and the wider realm.';
  if (n >= 2000) return 'A community of this size is large enough to contain different occupations and competing household needs, yet small enough for a broken bridge, failed mill or delayed grain delivery to be felt widely.';
  if (n > 0) return 'A smaller community relies on relationships that are close and visible: shared tools, local obligations, seasonal labour, market access and the people who can repair or replace what the settlement cannot make for itself.';
  return 'The survey does not provide a verified population figure. No headcount or demographic structure is invented for this entry.';
}

export function buildLocationDossierNarrative(input = {}) {
  const location = input.location || input.settlement || {};
  const name = text(location.name || input.name || 'Uncatalogued Location');
  const subtitle = text(location.subtitle || input.subtitle);
  const kind = text(location.kind || location.tier || 'surveyed place');
  const region = text(input.regionName || location.region || input.countyName || 'the surrounding region');
  const polity = text(input.polityName || humanize(location.polityId) || 'the local authority');
  const terrain = text(location.terrain || 'unrecorded terrain');
  const infrastructure = text(location.infrastructure || '');
  const description = text(location.description || input.description);
  const resources = resourceReading(location.resources);
  const population = Number(location.population || 0);
  const garrison = Number(location.garrison || 0);
  const fortLevel = Number(location.fortLevel || 1);
  const role = input.roleEmphasis || {};
  const present = unique((input.presentCharacters || []).map(c => text(c && (c.name || c))).filter(Boolean));
  const houses = unique((input.seatedHouses || []).map(h => text(h && h.name)).filter(Boolean));
  const institutions = unique((input.localInstitutions || []).map(inst => text(inst && inst.name)).filter(Boolean));
  const roads = unique((input.connections || []).slice(0, 5).map(c => text(c && c.name)).filter(Boolean));
  const corridors = unique((input.tradeCorridors || []).slice(0, 4).map(c => text(c && c.name)).filter(Boolean));
  const events = Array.isArray(input.linkedEvents) ? input.linkedEvents.filter(Boolean) : [];
  const isCanonical = location.isCanonical !== false && location.canonStatus !== 'GENERATED';
  const scale = scaleReading(population);
  const origin = description
    ? description + ' The details above are the concise surveyed account; the expanded narrative below reads them as a connected place rather than treating the survey line as the whole story.'
    : name + ' is recorded as a ' + kind.toLowerCase() + ' in ' + region + ' under ' + polity + '. No long founding chronicle is attached to the record, so its origins are developed through its physical setting, practical purpose and institutions without assigning an invented founder or year.';
  const infrastructureParagraph = infrastructure
    ? 'The built record names ' + infrastructure + '. Each work implies a chain of labour: materials must be gathered, skilled workers must be paid, repairs must be scheduled and the people who depend on the structure must be able to reach it.'
    : 'The record does not list a complete infrastructure inventory. The absence of a named work is not proof that no building or service exists; it means the dossier will not invent a named keep, guildhall, bridge or ancient monument.';
  const roleParagraph = text(role.summary)
    ? text(role.summary) + ' Its role as ' + text(role.label || kind) + ' is practical, not merely ceremonial: it affects who travels here, what is stored, which authority is consulted and how a disruption would be felt.'
    : name + ' serves as a ' + kind.toLowerCase() + ' whose importance follows from its position in ' + region + ', the resources and routes attached to it, and the people who depend on its continued operation.';
  const authorityParagraph = [
    houses.length ? 'The seated-house register names ' + houses.join(', ') + '.' : '',
    institutions.length ? 'The institutional record names ' + institutions.join(', ') + '.' : '',
    present.length ? 'Characters currently associated with the place include ' + present.slice(0, 6).join(', ') + '.' : ''
  ].filter(Boolean).join(' ');
  const routeParagraph = [
    roads.length ? 'Its recorded connections lead toward ' + roads.join(', ') + '.' : 'No neighbouring route is listed in the current dossier view.',
    corridors.length ? 'Trade-corridor records also connect the site to ' + corridors.join(', ') + '.' : 'No named trade corridor is attached in the current view.',
    'A road is not a guarantee of safe travel: traffic depends on weather, maintenance, political permission, bridge capacity, escorts, toll rules and the current condition of the route.'
  ].join(' ');
  const condition = input.conditions || null;
  const liveCondition = condition?.available === true
    ? 'The live campaign view records market access at ' + Number(input.marketAccessPct ?? 0) + '% and regional stability at ' + Number(input.regionalStabilityPct ?? 0) + '%. Current unrest is ' + Number(condition.unrest ?? 0) + '%, scarcity is ' + Number(condition.scarcityLevel ?? 0) + '% and garrison readiness is ' + Number(condition.garrisonReadiness ?? 0) + '%. These values describe the current simulation state, not an eternal feature of the place.'
    : 'The campaign does not currently expose a full condition ledger for this place. No present-day crisis or prosperity level is invented.';
  const eventParagraph = events.length
    ? 'The live chronicle currently links ' + events.length + ' recorded event' + (events.length === 1 ? '' : 's') + ' to this location. Those events are shown with their own dates and causes below; their appearance here does not make them timeless parts of the site’s history.'
    : 'No live campaign chronicle event is currently linked directly to this site. Its narrative therefore concentrates on established geography, infrastructure and civic function rather than manufacturing a crisis to make the place appear important.';
  const originStatus = isCanonical
    ? 'This is a canonical location entry. Where the archive gives a fixed event, institution or physical fact, that record takes precedence. Where a founding date or founder is absent, the dossier does not invent one.'
    : 'This is a generated or campaign-survey holding rather than a fully authored canonical historic site. The expanded prose gives it useful geographic, economic and strategic context, but does not silently promote it into an ancient seat or invent a dynasty.';
  const historyParagraph = 'A place acquires its character through repeated use. A crossing becomes valuable because people need to pass; a market because goods and trust meet there; a fortress because movement must sometimes be protected or denied; a mill because food must be processed before it can sustain a community. ' + name + ' should be read through that relationship between the ground, the work and the rules that organise both.';
  const sections = [
    {
      heading: 'The place in its region',
      paragraphs: [
        name + (subtitle ? ' — ' + subtitle : '') + ' is recorded as a ' + kind.toLowerCase() + ' in ' + region + ', under ' + polity + '. ' + roleParagraph,
        originStatus + ' ' + origin
      ]
    },
    {
      heading: 'Landscape, access and the built environment',
      paragraphs: [
        'The surveyed terrain is ' + humanize(terrain) + '. ' + terrainReading(terrain),
        infrastructureParagraph,
        'The current record gives this site a population of ' + (population > 0 ? population.toLocaleString() : 'unrecorded') + ', a garrison of ' + (garrison > 0 ? garrison.toLocaleString() : 'unrecorded') + ' and fortification tier ' + fortLevel + ' of 5. ' + scale
      ]
    },
    {
      heading: 'Work, stores and local survival',
      paragraphs: [
        resources,
        'The prosperity of a place is not measured only by what it produces. Grain must be stored without spoilage; ore must be hauled and smelted; timber must be cut without exhausting the resource; fish and salt must reach buyers before quality is lost. Market access can make a modest site valuable, while a broken route can make a well-supplied site feel isolated.'
      ]
    },
    {
      heading: 'People, law and institutions',
      paragraphs: [
        authorityParagraph || 'The current selector does not name a seated house, institution or present character for this site. Local life still exists beyond the named register, but the dossier does not fabricate personal names or a noble dynasty to fill that space.',
        'The authority over a place is experienced through ordinary acts: permits, tolls, weights, repairs, patrols, market days, court orders and decisions about who may use a road or store. These systems create continuity when they are understood and enforced consistently; they create resentment when burdens are imposed without explanation or appeal.'
      ]
    },
    {
      heading: 'Roads, exchange and strategic meaning',
      paragraphs: [
        routeParagraph,
        'Its strategic value is therefore relational. A fort can protect a supply chain but also consume stores; a market can feed a garrison but become a target; a crossing can connect two regions while giving its keeper leverage over both. The consequences of controlling this site depend on the wider campaign, not on the map symbol alone.'
      ]
    },
    {
      heading: 'The place as the campaign changes',
      paragraphs: [
        liveCondition,
        eventParagraph,
        historyParagraph
      ]
    }
  ];
  const wordCount = sections.reduce((sum, section) => sum + section.paragraphs.join(' ').split(/\s+/).filter(Boolean).length, 0);
  return {
    title: 'Expanded Location Chronicle',
    statusLabel: isCanonical ? 'Canon-grounded site history' : 'Expanded survey narrative',
    note: isCanonical
      ? 'The narrative deepens the recorded geography, infrastructure and civic role. It does not invent a founder, founding date, dynasty or unrecorded historical event.'
      : 'This generated holding receives detailed operational and geographic context while remaining distinct from canonical historical sites.',
    wordCount,
    sections
  };
}
