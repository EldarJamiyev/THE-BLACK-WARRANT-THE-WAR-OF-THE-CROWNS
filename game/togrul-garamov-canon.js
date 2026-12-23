/**
 * Binding, non-supernatural canon for Toğrul Garamov — The Black Thorn.
 * This module is the single structured source for his identity, portrait, traits and limits.
 */
export const TOGRUL_GARAMOV_ID = 'togrul_garamov';
export const TOGRUL_GARAMOV_PORTRAIT = "assets/art/characters/Toğrul Garamov — The Black Thorn ; HOUSE GARAMOV · THE YOUNGER BROTHER OF ELDAR · THE SOVEREIGN'S PERSONAL CHAMPION.jpg";

export const TOGRUL_GARAMOV_CANON = Object.freeze({
  id: TOGRUL_GARAMOV_ID,
  name: 'Toğrul Garamov',
  title: 'The Black Thorn · House Garamov Household Champion · Eldar’s Younger Brother',
  epithet: 'The Black Thorn',
  gender: 'male',
  ageAtCampaignStart: 28,
  ageDifferenceFromEldar: -4,
  birthOrder: 'Youngest of the three Garamov siblings: Serella, Eldar, Toğrul.',
  parentage: Object.freeze(['Roderan Garamov', 'Elira Garamov']),
  siblingIds: Object.freeze(['serella_garamov', 'eldar_garamov']),
  polityId: 'garamov_domain',
  locationId: 'blackthorne_keep',
  role: 'personal_champion',
  alive: true,
  art: TOGRUL_GARAMOV_PORTRAIT,
  physicalProfile: Object.freeze({
    heightCm: 204,
    massKg: 124,
    build: 'Exceptionally large, broad-framed, heavily muscled and athletic; conditioned for movement, balance, endurance and armoured fighting rather than show-muscle alone.',
    appearance: 'Dark, thick hair; deep-set eyes; a weathered, severe expression; large scarred hands; old, earned training and battlefield marks. Use the supplied official portrait as the visual source of truth.',
    groundedLimits: 'An unusually large but human body. Custom-fitted armour, weapons, tack and furniture are practical necessities. His mass increases food, recovery and equipment demands and can disadvantage him in confined, steep or unstable terrain.'
  }),
  affectProfile: Object.freeze({
    presentation: 'Nearly absolute flat affect. His face is an immovable, unreadable wall; he never smiles, laughs, grins, smirks, or visibly performs amusement.',
    emotionalExpression: 'He gives almost no outward evidence of emotion. Loyalty and attachment are expressed through position, action, memory, and obedience to Eldar rather than warmth or facial expression. Do not turn him into a cheerful or theatrically angry character.',
    painPerception: 'Toğrul experiences no physical pain sensation. This does not prevent injury or remove its consequences: bleeding, tissue damage, shock, fatigue, impaired movement, infection, and medical danger remain fully real.',
    boundary: 'Do not diagnose or invent a supernatural explanation for his flat affect or lack of physical pain. He remains mortal, cognitively capable, and subject to physical consequences.'
  }),
  attributes: Object.freeze({
    strength: 99, courage: 99, fearlessness: 100, combatMastery: 98,
    weaponMastery: 98, armouredCombat: 99, grappling: 98, endurance: 94,
    resilience: 94, speed: 87, agility: 82, tacticalJudgement: 84,
    battlefieldAwareness: 86, fieldcraft: 85, horsemanship: 82, survival: 85,
    discipline: 72, restraint: 24, intelligence: 70, strategicIntelligence: 64,
    leadership: 18, command: 0, diplomacy: 18
  }),
  personality: Object.freeze({
    honour: 55, ambition: 0, cynicism: 82, paranoia: 48, mercy: 8,
    greed: 0, compactLoyalty: 58, courage: 100, cruelty: 96, sadism: 96,
    pragmatism: 58
  }),
  initialRelation: Object.freeze({
    trust: 50, standing: 50, deterrence: 50, respect: 50,
    loyalty: 42, affection: 42, fear: 0, resentment: 10
  }),
  reputation: Object.freeze({
    fearedByOthers: true,
    firstContactFear: 82,
    deterrence: 92,
    cause: 'A widely witnessed and credibly reported reputation for sadistic violence, volatile aggression and extreme commitment in close combat.',
    boundary: 'Fear is a starting reputation for other characters, not mind control. It can change through direct evidence, familiarity, restraint, friendship or witnessed conduct. Eldar is the sole exception and is not afraid of Toğrul.'
  }),
  loyalty: Object.freeze({
    targetId: 'eldar_garamov',
    value: 100,
    invariant: true,
    authorityId: 'eldar_garamov',
    statement: 'Toğrul’s personal allegiance and inherent obedience are exclusively to Eldar. This is a directed relationship invariant, not a claim that he cannot respect, love or protect other family members.',
    commandBoundary: 'No other person has inherent personal command authority over Toğrul. He may follow a narrow operational instruction only when Eldar has explicitly delegated that specific task to an established officer. A delegated task does not transfer Toğrul’s allegiance or create independent command authority.'
  }),
  militaryRole: Object.freeze({
    title: 'Household Champion and front-line assault specialist',
    affiliation: 'House Garamov household; not a sworn Black Banner member.',
    rosterAccounting: 'Not included in the 1,000 sworn Black Banner, 800 field billets, 200 central cadre or 700 permanent Domain security personnel. Do not add, remove or duplicate troop strength to represent him.',
    commandAuthority: 'none',
    independentCommand: false,
    sovereigntyClaim: false,
    combatFunction: 'A named individual champion attached to Eldar’s immediate field presence and, when available, the existing heavy-infantry assault formation. He is not a division commander or general.',
    formationContribution: Object.freeze({ attackBonusPct: 8, defenseBonusPct: 4, moraleBonus: 4 }),
    weapons: Object.freeze(['two-handed polehammer', 'poleaxe', 'warhammer', 'arming sword', 'sword and shield', 'dagger']),
    combatDisciplines: Object.freeze(['armoured combat', 'wrestling and grappling', 'close formation fighting', 'weapon retention and disarming', 'mounted fighting', 'breach and assault work']),
    supportingSkills: Object.freeze(['mountain warfare', 'tracking and terrain reading', 'ambush recognition', 'field survival', 'horsemanship', 'weapon care', 'wounded-person extraction', 'basic battlefield first aid'])
  }),
  behavioralModel: Object.freeze({
    attachment: 'Directed attachment to Eldar is absolute and immutable. It does not automatically extend to every family member, institution or person Eldar protects.',
    dominance: 'Toğrul can take genuine satisfaction in dominance, fear and close violence. Flat affect does not make that appetite metaphorical or harmless; it creates social and evidentiary costs when people alter what they say around him.',
    restraint: 'High task discipline and low spontaneous restraint coexist. He can maintain equipment, hold assigned ground and follow a clear order while still wanting to continue after an opponent yields. Repeated practice must show decisions made before Eldar intervenes, without transferring Eldar’s personal authority.',
    threatAssessment: 'He must separate observed conduct, inference, rumour and corroborated evidence. Proximity to Eldar is not proof of hostile intent; fear and urgency do not authenticate a source.',
    bodilyFeedback: 'Absent pain is a missing warning signal, not general numbness. Function, visible injury, blood loss, fatigue, movement, balance, grip and professional inspection remain usable evidence.',
    selectiveAttachment: 'His care is narrow and particular. Protection, duty or respect for expertise can motivate useful conduct without converting him into a universally merciful or secretly gentle man.',
    identity: 'He values usefulness, competence, equipment readiness, family proximity and chosen brotherhood. He has no ambition for office, independent command or sovereignty; an idle interval is not a character failure.'
  }),
  materialConstraints: Object.freeze([
    'His 204 cm, 124 kg frame requires properly fitted armour, tack, furniture and equipment; mass increases food, recovery and maintenance demands.',
    'Narrow stairs, low doors, cramped rooms, unstable slopes, mud, deep snow and exposed crossings can reduce reach, speed, balance or access.',
    'A polehammer or poleaxe depends on balance, haft integrity, fittings, grip, leverage and space; strength does not prevent equipment failure.',
    'A wound can impair movement or cause blood loss and shock before Toğrul recognises its severity. Medical restrictions and recovery time override his self-assessment.'
  ]),
  socialConsequences: Object.freeze([
    'Fear can produce silence, guarded answers, false agreement, omitted details or avoidance. None of these reactions proves guilt or disloyalty.',
    'A witness may accept a correction without restoring trust. Apology, successful protection or later restraint does not erase the first encounter.',
    'Respect, trust, fear, affection and resentment remain separate directed relationship dimensions; do not compress them into one reputation score.',
    'Toğrul cannot interview, investigate, adjudicate or control access merely because his presence deters a threat. Existing household, civil and intelligence authorities retain their roles.'
  ]),
  battleReadiness: Object.freeze({
    requiredChecks: Object.freeze(['present', 'medicallyFit', 'equipped', 'assigned']),
    failureRule: 'If any required check fails, omit the named champion attachment and its formation modifiers. Keep the formation and its soldier count; do not remove or add manpower to represent Toğrul.',
    legacyRule: 'When no readiness snapshot is supplied, only the specifically established Frostgate Pass attachment is assumed present. Other battles require an explicit readiness snapshot.'
  }),
  narrative: Object.freeze({
    core: 'A physically exceptional, nearly expressionless and frightening front-line warrior whose absolute personal allegiance is to his older brother Eldar. His established sadistic and violent traits remain intact, but never produce a smile, laugh, grin, or theatrical display. He is neither a ruler nor a commander and has no ambition for the throne.',
    dramaticContradiction: 'The man who is hardest for the household to restrain is the brother who stops when Eldar tells him to stop. Eldar’s authority over him rests on lifelong trust, candour and family bond, never supernatural control or physical domination.',
    humanLimits: 'Toğrul feels no physical pain, but injury, blood loss, shock, fatigue, impaired movement, infection, and death remain real. He can be outmanoeuvred, misled, isolated and defeated. His blank affect is not invulnerability, omniscience, tirelessness or supernatural power.',
    psychologicalBoundary: 'Sadism, volatility and extreme conduct are authored traits, not a psychiatric diagnosis. Do not use a diagnosis as shorthand for evil or unpredictability.'
  }),
  chronology: Object.freeze([
    Object.freeze({ anchor: 'Eldar age 12', togrulAge: 8, fact: 'Toğrul is the eight-year-old younger brother in the Blackthorne household; he is a child, not yet a trained adult fighter.' }),
    Object.freeze({ anchor: 'Eldar age 15', togrulAge: 11, fact: 'King Arveth II and Lord Marshal Bastian Harrow jointly betray safe conduct under a truce flag and order Roderan’s public execution at Frostgate Outer Hall; Elira is seized as a hostage. Toğrul is eleven when imperial pikemen hold him down at Frostgate square; as he tries to break free, a sergeant strikes his jaw and ribs with a halberd butt, leaving him coughing blood in the snow until Cedric Ravenshield carries him clear. The exact words and individual guard identity remain unrecorded.' }),
    Object.freeze({ anchor: 'Eldar age 18', togrulAge: 14, fact: 'While Eldar is away scouting, bounty hunters paid by Bastian Harrow attack Toğrul and wounded Frost-Vanguard veterans in winter. Toğrul shields an injured elder with a heavy iron mining maul, takes multiple slash wounds across his forearms and ribs, kills two armed hunters in close quarters and collapses from blood loss. He feels no physical pain, but bleeding, shock and impaired movement remain real.' }),
    Object.freeze({ anchor: 'Eldar age 20', togrulAge: 16, fact: 'Eldar and the mountain communities retake Blackthorne Keep; Toğrul is sixteen and fights only within a restricted close-quarters household detail during the night infiltration. He holds no command rank and is not a Black Banner member. Eldar becomes Provisional Warden by public mandate, not hereditary succession.' }),
    Object.freeze({ anchor: 'Eldar age 24', togrulAge: 20, fact: 'At Widow’s Notch Sealfort, Toğrul first meets Kael Draven, aged twenty-seven. Their established brotherhood is by choice, not blood or adoption.' }),
    Object.freeze({ anchor: 'Eldar age 25', togrulAge: 21, fact: 'The Red Thaw and Second Garamov Compact take place. Toğrul remains Eldar’s household champion and is excluded from the Black Banner and Domain-security force totals.' }),
    Object.freeze({ anchor: 'Eldar age 27', togrulAge: 23, fact: 'Elira is killed by remaining Arveth loyalists during a Bitterglass custody transfer; Toğrul is twenty-three. Her death is a documented loyalist killing, not illness.' }),
    Object.freeze({ anchor: 'Campaign Day 1', togrulAge: 28, fact: 'Toğrul is an established adult household champion at Blackthorne Keep. Eldar is thirty-two.' })
  ]),
  canonBoundaries: Object.freeze([
    'Eldar is four years older; Serella is four years older than Eldar. The sibling order is Serella, Eldar, Toğrul.',
    'Roderan and Elira are Toğrul’s parents. Roderan was a common-born Lord Marshal publicly executed at Frostgate Outer Hall under a violated truce flag by joint order of King Arveth II and Lord Marshal Bastian Harrow when Eldar was fifteen; Elira was seized and later killed in captivity. Do not invent birth complications, exact birthdays or calendar years.',
    'Toğrul is not a commander, sovereign, political operator, independent military leader or claimant by ambition.',
    'Do not alter the House succession order or infer a legal renunciation. The Second Compact, not an inherited throne, established the restored sovereign office; Toğrul has no independent ambition for sovereignty.',
    'Toğrul is not enrolled in the Black Banner and must not alter any military, household-security or readiness totals.',
    'His loyalty to Eldar is 100/100 and must remain so in the directed NPC relationship and memory state, including after negative opinion deltas.',
    'The official portrait is the exact existing JPG named by TOGRUL_GARAMOV_PORTRAIT. Do not substitute generated, SVG-fallback or unrelated family artwork where his individual portrait is required.',
    'Toğrul’s affect is nearly absolute and outwardly blank: he never smiles, laughs, grins or smirks. He has no physical pain sensation, but injuries and their consequences remain real; do not make him immune to damage.',
    'Eldar remains the setting’s singular absolute peak-human standard. Toğrul’s exceptional specialist attributes do not equal or exceed Eldar’s overall canon.',
    'No supernatural powers, magic, immortality, impossible strength or guaranteed victories.'
  ])
});
