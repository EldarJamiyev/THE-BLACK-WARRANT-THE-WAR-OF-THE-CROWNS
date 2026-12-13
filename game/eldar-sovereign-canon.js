/** Binding shared human-only world-presence canon for narrative and gameplay. */
const profileRows = [["house_garamov","HOUSE GARAMOV",["Ancient","Sovereign","Honourable","Unconquered","Prestigious"],"An old ruling dynasty sustained by documented continuity, lawful compact rights, public honour, institutional memory and earned standing. Unconquered describes its historical reputation and continuing sovereignty, not immunity from defeat."],["eldar_garamov","ELDAR GARAMOV",["Godlike","Brilliant","Unrivalled","Fearless","Unbreakable"],"Godlike is strictly metaphorical: Eldar is the setting's greatest conceivable peak-human in character, intellect, physical conditioning, courage, skill and command. Unbreakable means unyielding resolve, never an indestructible body, supernatural force, omniscience or freedom from injury."],["the_black_banner","THE BLACK BANNER",["Elite","Peerless","Disciplined","Loyal","Legendary"],"The world's foremost human combat brotherhood, unrivalled in trained martial mastery, cohesion, doctrine, discipline and execution. Its 1,000 sworn members are finite, mortal and bound by readiness, command, casualty, terrain, transport, supply and mission limits."],["garamov_domain","GARAMOV DOMAIN",["Majestic","Mountainous","Sovereign","Impregnable","Prosperous"],"A severe mountain jurisdiction protected by the Garamov Compact, with functioning courts, settlements, roads, mines, trade and audited stores. Impregnable describes layered defences and deterrent reputation, not a physically impossible breach."],["blackthorne_keep","BLACKTHORNE KEEP",["Magnificent","Ancient","Imposing","Impenetrable","Majestic"],"The ancestral stone stronghold and sovereign seat: layered gates, defensible approaches, disciplined watches, maintained stores and commanding architecture. Impenetrable is a reputation for exceptional security, never immunity to fire, betrayal, siege, sabotage or deprivation."],["blackthorne_ward","BLACKTHORNE WARD",["Prosperous","Orderly","Fortified","Bustling","Picturesque"],"The prosperous seat-town below the Keep, with courts, mint, workshops, infirmary, granaries, guarded approaches, busy markets and a lived-in civic order."],["frostgate_citadel","FROSTGATE CITADEL",["Imposing","Impregnable","Formidable","Strategic","Monumental"],"The principal controlled mountain gate: engineered approaches, layered gateworks, inspection ground, garrison routines, signals and stores. Its position raises the cost of attack; weather, manpower and logistics still matter."],["frostgate_outer_hall","FROSTGATE OUTER HALL",["Distinguished","Secure","Grand","Ceremonial","Authoritative"],"A supervised diplomatic hall outside the surveyed Domain boundary. Ceremony, guards, records and strict protocol project House authority without unlawfully admitting envoys."],["frostgate_exchange_yard","FROSTGATE EXCHANGE YARD",["Bustling","Regulated","Prosperous","Strategic","Secure"],"A controlled external cargo-transfer yard with measured bays, inspections, receipts, guards and defined transfer procedures. It is a trade interface, not an internal settlement or travel permit."],["widows_notch_sealfort","WIDOW'S NOTCH SEALFORT",["Foreboding","Rugged","Fortified","Treacherous","Unyielding"],"A harsh, isolated sealfort controlling a condemned and sealed route. Scarred masonry, exposed approaches, closure records and disciplined inspection create its menace; the terrain is dangerous, not enchanted."],["greybridge","GREYBRIDGE",["Vital","Sturdy","Strategic","Resilient","Indispensable"],"A critical western crossing and supply artery whose bridgework, approaches, repair crews and river conditions affect the Domain's resilience."],["nights_crown","NIGHT'S CROWN",["Towering","Majestic","Frozen","Breathtaking","Dominant"],"The 5,460-metre summit dominating the northern skyline. Altitude, glacial movement, wind, exposure and limited access make it awe-inspiring and genuinely dangerous; it has no supernatural force."],["crown_of_night","CROWN OF NIGHT",["Rugged","Remote","Elevated","Formidable","Defensible"],"The northern high-ice boundary sector, with glaciers, knife-edge ridges and steep approaches. Remoteness and elevation complicate movement, observation and resupply without making passage physically impossible."],["graveglass_wall","GRAVEGLASS WALL",["Desolate","Jagged","Austere","Unforgiving","Impassable"],"A severe boundary of black rock, frozen ravines, unstable scree and exposed cliff shelves. Impassable describes ordinary route difficulty under many conditions; rockfall, weather and guides determine what is actually traversable."],["frostwall","FROSTWALL",["Frozen","Towering","Hostile","Rugged","Unyielding"],"A high escarpment and saddle system shaped by ice, wind, snow loading, thaw cuts and narrow passes. Its hostility is climatic and geological, not supernatural."],["frostgate_watershed","FROSTGATE WATERSHED",["Alpine","Pristine","Frigid","Strategic","Rugged"],"A cold alpine divide that controls headwaters, drainage and the principal Frostgate approach. Snowmelt, ice, water rights and seasonal access connect its geography to agriculture, trade and defence."],["blackfang_ridge","BLACKFANG RIDGE",["Jagged","Menacing","Elevated","Treacherous","Defensible"],"A wind-scoured ridge of exposed shoulders, steep faces and narrow approaches. Its menace comes from terrain, poor shelter, sight lines and weather exposure."],["wolfs_teeth","WOLF'S TEETH",["Rugged","Serrated","Foreboding","Isolated","Impassable"],"A broken ridge-and-gorge sector with serrated rock, forested cuts, narrow footpaths and limited approach routes. Isolation and rockfall make movement hazardous; no magical barrier exists."],["widows_wall","WIDOW'S WALL",["Bleak","Rugged","Fortified","Dangerous","Unforgiving"],"A bleak western cliff sector with exposed shelves, Crowglass uplands and guarded observation points. Its defensive value rests on surveyed routes, patrols, weather and physical obstacles."],["domain_countryside","DOMAIN COUNTRYSIDE",["Picturesque","Fertile","Rugged","Untamed","Breathtaking"],"A lived-in highland landscape of fertile sheltered valleys, pasture, farms, forests, rivers, villages and severe uplands. Beauty and prosperity coexist with seasonal isolation, work, weather and practical land rights."],["garamov_fortifications","GARAMOV FORTIFICATIONS",["Massive","Impregnable","Strategic","Meticulous","Heavily-defended"],"A network of seven principal fortified complexes, gates and 31 watch stations, maintained through engineering, supply, rotation, signalling and command. Impregnable is an institutional reputation, not an absolute physical claim."],["garamov_military","GARAMOV MILITARY",["Professional","Elite","Disciplined","Resolute","Formidable"],"A professional military order and territorial defence system with clear chains of command, trained specialists, strict standards and documented readiness. The Black Banner is distinct from the Domain's 700 permanent security personnel and Garam's Imperial Army."],["garamov_household","GARAMOV HOUSEHOLD",["Distinguished","Loyal","Honourable","Refined","Prestigious"],"A sovereign household defined by service, family continuity, court discipline, hospitality, records, stewardship and personal loyalty. Household staff are not interchangeable with soldiers or the Black Banner."],["garamov_treasury","GARAMOV TREASURY",["Substantial","Stable","Prosperous","Carefully-managed","Resilient"],"A carefully audited treasury with finite receipts, reserves, debts, stores and expenditure. Strong stewardship supports resilience; it cannot create unlimited coin, food, fuel, imports or campaign endurance."],["garamov_frontier","GARAMOV FRONTIER",["Closed","Surveyed","Defended","Impenetrable","Sovereign"],"A legally closed, surveyed 565-kilometre frontier, divided into seven sectors and marked by 121 principal pillars, 387 cairns and 31 watch stations. Impenetrable describes controlled entry and layered defence, not physical impossibility of infiltration or invasion."]];
export const PEAK_WORLD_PRESENCE_PROFILES = Object.freeze(Object.fromEntries(profileRows.map(([id, name, words, groundedExpression]) => [id, Object.freeze({ id, name, descriptors: Object.freeze(words.map(word => 'Peak ' + word)), groundedExpression })])));
const PROFILE_ALIASES = Object.freeze({ black_banner: 'the_black_banner', frostgate: 'frostgate_citadel', widows_notch: 'widows_notch_sealfort', greybridge_bastion: 'greybridge', graveglass: 'graveglass_wall' });
function normalizeProfileId(value) { return String(value || '').trim().toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
export function getPeakWorldPresence(entityId) { const normalized = normalizeProfileId(entityId); const id = PROFILE_ALIASES[normalized] || normalized; return PEAK_WORLD_PRESENCE_PROFILES[id] || null; }
export function applyPeakWorldPresence(entity, profileId, relatedProfileIds = []) {
  if (!entity || typeof entity !== 'object') return entity;
  const primary = getPeakWorldPresence(profileId || entity.presenceProfileId || entity.id || entity.name);
  if (!primary) return entity;
  const related = relatedProfileIds.map(getPeakWorldPresence).filter(Boolean).filter(profile => profile.id !== primary.id);
  return { ...entity, presenceProfileId: primary.id, presenceDescriptors: [...primary.descriptors], presenceSummary: primary.groundedExpression, relatedPresenceProfiles: related.map(profile => ({ id: profile.id, name: profile.name, descriptors: [...profile.descriptors], groundedExpression: profile.groundedExpression })) };
}
export const ELDAR_GARAMOV_ID = 'eldar_garamov';
export const ELDAR_PEAK_HUMAN_ATTRIBUTES = Object.freeze({ honour:100, intelligence:100, strategicIntelligence:100, courage:100, strength:100, speed:100, endurance:100, combatMastery:100, tacticalJudgement:100, memory:100, composure:100, willpower:100, discipline:100, leadership:100, charisma:100, authority:100, resolve:100, reputation:100 });
export const ELDAR_CANON_PERSONALITY = Object.freeze({ honour:100, ambition:55, cynicism:0, paranoia:0, mercy:100, greed:0, compactLoyalty:100 });


/**
 * Verified pre-campaign biography. Ages are the only chronology anchors in
 * canon; no calendar birth date or invented year is inferred.
 */
export const ELDAR_GARAMOV_BIOGRAPHY = Object.freeze({
  ageAtCampaignStart: 32,
  birthDate: '17th day of First Thaw (relative Domain calendar)',
  birthPlace: 'East Family Chamber, Blackthorne Keep',
  firstRememberedMemory: 'Age three: rain at the eastern window, Roderan at the map table, Elira by the hearth and Serella beside him.',
  paternalLineage: Object.freeze(['Maelor Garamov','Arven Garamov','Torren Garamov','Halric Garamov','Edren Garamov','Maelor II Garamov','Othric Garamov','Vane Garamov','Roderan Garamov','Eldar Garamov']),
  identity: 'Eldar Garamov, sovereign Grand Duke of House Garamov and the Garamov Domain; The Black Warrant / Crown of Steel.',
  physicalProfile: 'Approximately 7 feet 5 inches and 250 pounds; powerful, conditioned build, long pale-blond hair, steel-blue eyes and visible battle scars.',
  seat: 'Blackthorne Keep, ancestral seat of House Garamov and sovereign residence within the self-governing Garamov Domain.',
  summary: 'Eldar Garamov, born on the seventeenth day of First Thaw at Blackthorne Keep, is the sovereign Grand Duke of House Garamov and the setting’s singular peak-human commander. His complete paternal line runs from Maelor through Arven, Torren, Halric, Edren, Maelor II, Othric, Vane and Roderan to Eldar. Raised by Roderan and Elira and counselled by Vane and Serella, he learned that sovereignty means protecting people, law, stores, roads and livelihoods. His life includes Frostwall at sixteen, Frostgate Relief at eighteen, succession at twenty, the Black Banner’s founding at twenty-two, Culling at twenty-three, Widow’s Notch at twenty-four, Sealed Granary at twenty-five, Shaft Nine and the acknowledged winter-crossing error at twenty-six, Elira’s death and Frostgate Parley at twenty-seven, Greybridge at twenty-eight, his first meeting with Aliya at twenty-nine and their marriage at thirty-one. On Campaign Day 1, aged thirty-two, he is at Blackthorne Keep and has not yet received physical confirmation of King Aldric III’s death; the courier and Great Gathering have not arrived.',
  upbringing: Object.freeze([
    'Grand Duke Roderan Garamov taught frontier inspections, fortification readiness, winter logistics, stores, route discipline and the practical burdens of sovereignty.',
    'Duchess Elira Garamov taught petitions, household law, accounts, relief obligations and the duty to hear ordinary residents.',
    'At twelve, Eldar accompanied Roderan to the Frostgate Watershed to inspect timber gateworks, salt-barrels and winter boots; civic observation was joined to hands-on military and logistical education.',
    'His training included swordsmanship, mounted combat, formation command, reconnaissance, siegecraft, route planning and the limits of supply. Ser Tristan Valehart is recorded as a mounted-training instructor; Master Hadrik Stonehand made lengthened practice swords and later forged Nightfall and the armour.',
    'Serella is Eldar’s elder sister, four years older. Cassian is his cousin. Their family roles must not be reassigned or conflated.',
    'Eldar was born after a difficult sixteen-hour labour attended by midwife Dema Holl and physician Alwen Rusk; Elira and the child survived without lasting injury.',
    'At age three, Eldar retained his first reliable memory of rain at the eastern window, Roderan at a map table, Elira by the hearth and Serella beside him.',
    'At ages six through eleven he learned exact message delivery, stable care, certified market weights, register discipline and the practical review of a winter toll petition.'
  ]),
  chronology: Object.freeze([
    Object.freeze({ age:'12', title:'The Watershed Lessons', record:'Roderan takes Eldar to inspect the Frostgate Watershed’s timber gateworks, salt stores and winter equipment. Elira’s instruction in petitions, law, accounts and relief obligations gives the young heir a practical understanding of the people behind the ledgers.' }),
    Object.freeze({ age:'15–17', title:'The First Betrayals', record:'The Trusted Friend, the Mentor’s Betrayal and the Stolen Achievement test Eldar’s judgement and restraint. He answers falsehood with corroboration and evidence, not retaliatory lies.' }),
    Object.freeze({ age:'18', title:'Frostgate Relief', record:'Eldar receives his first independent operational command. He leads thirty mounted escorts and rescues all forty-two trapped miners and travellers in a fourteen-hour operation. Two escorts are killed and seven wounded. This is distinct from the later Collapse of Shaft Nine, which also involves forty-two miners.' }),
    Object.freeze({ age:'19', title:'The Loyalty Test', record:'A friend exposes a vulnerability after Eldar protected that person’s private secret. Eldar does not retaliate by disclosing the secret.' }),
    Object.freeze({ age:'20', title:'Inheritance and the False Accusation', record:'Grand Duke Roderan dies from winter illness after a northern outpost inspection. The High Court confirms Eldar’s succession under the Garamov Compact. An unauthorised requisition is falsely attributed to Eldar; the records clear him, though the responsible administrator is protected.' }),
    Object.freeze({ age:'21–22', title:'The Lost Circle and Family Sacrifice', record:'At twenty-one the eleven-person Lost Brotherhood fractures. At twenty-two Eldar abandons the Crown Northern Liaison opportunity and guarantees 7,800 silver crowns to protect Lord Corvin Garamov’s household after a failed quarry contract; Corvin later dismisses the sacrifice as ordinary family duty.' }),
    Object.freeze({ age:'22', title:'The Black Banner Founded', record:'After the Lost Brotherhood fractures, Eldar establishes the Black Banner with approximately six hundred experienced volunteers. It grows to one thousand sworn by age thirty-one: eight hundred field billets and a two-hundred-person central cadre. The Lost Brotherhood is separate.' }),
    Object.freeze({ age:'24', title:'Widow’s Notch', record:'Eldar commands two Black Banner field companies in the defence of Widow’s Notch Sealfort and the rescue of fourteen Domain Wardens. He is wounded through the right shoulder-lames, changes to his arming sword in his left hand and holds the stair. Eleven Bannermen are killed and twenty-two wounded.' }),
    Object.freeze({ age:'26', title:'The Unforgiven Mistake', record:'During a winter movement emergency, Eldar misjudges a thaw-weakened lower crossing using the best survey then available. A household party suffers serious exposure and loss. He stops the movement, leads the recovery, publishes the review, pays restitution and accepts responsibility. One affected person refuses reconciliation.' }),
    Object.freeze({ age:'27', title:'Elira’s Final Illness and Frostgate Parley', record:'Duchess Elira dies after five weeks of prolonged fever/lung sickness. Eldar’s call to Ser Caldus Verne fails because the East Ridge relay is snowbound; the recovered sealed note later confirms no deliberate refusal. Later in the year Eldar obtains the withdrawal of a ten-thousand-person coalition through a lawful parley at Frostgate Outer Hall with twelve Banner guards.' }),
    Object.freeze({ age:'28', title:'Greybridge Supply Operation', record:'Eldar chooses to secure and rebuild the critical bridge rather than pursue glory against raiders. During the four-day operation he suffers three cracked ribs while freeing a pinned sapper. Four personnel are killed and nine wounded.' }),
    Object.freeze({ age:'31', title:'Marriage and Continuity', record:'After first meeting Aliya at age twenty-nine in a merchant-caravan cargo/toll dispute at Frostgate Outer Hall, Eldar marries her at thirty-one following two years of correspondence and counsel. The Black Banner reaches one thousand sworn: eight hundred field billets and a two-hundred-person central cadre. The Standing Regency Writ and Command Continuity Charter remain distinct.' }),
    Object.freeze({ age:'32 · Campaign Day 1', title:'The Morning Before the Succession News', record:'The campaign opens at Blackthorne Keep at Late Autumn, 06:00. Eldar is not at Valedorn, has not yet learned of King Aldric III’s death, and the Electors have not been summoned. A physical courier and verified evidence must precede any response.' })
  ]),
  chronologyLimits: Object.freeze([
    'Eldar’s birth day, birth chamber, birth circumstances and first remembered memory are authorially fixed; no absolute continental year is used.',
    'The direct paternal line is Maelor, Arven, Torren, Halric, Edren, Maelor II, Othric, Vane, Roderan and Eldar.',
    'All ten formative betrayals, ten registered traumas and ten feats have age placements in the Complete Life Chronology.',
    'The Unanswered Call recipient is Ser Caldus Verne; the relay failed in a blizzard and the silence was not deliberate betrayal.',
    'The age-twenty-two family crisis concerned Lord Corvin Garamov and a 7,800-crown guarantee. The age-twenty-six affected party was led by Mara Venn; its seven members suffered no fatalities, three serious exposure cases, one lost pack mule and spoiled provisions. Mara declined reconciliation after full restitution.',
    'Eldar has no direct child or descendant at the opening of the campaign.',
    'Frostgate Relief, Siege of Frostwall and Shaft Nine are distinct events with separate dates, causes and outcomes.',
    'The Black Warrant remains both Eldar’s epithet and the name of a doctrine/extraordinary authority; keep the two uses distinct.',
    'The age-twenty treasury snapshot is not the age-thirty-two campaign baseline.'
  ])
});

export const ELDAR_GARAMOV_COMPLETE_CHRONOLOGY_SUMMARY = 'Authorial canon resolution dated 14 December 2026: born 17 First Thaw at Blackthorne Keep; paternal line Maelor–Arven–Torren–Halric–Edren–Maelor II–Othric–Vane–Roderan–Eldar; prior biographical unknowns through Campaign Day 1 are resolved in docs/ELDAR_GARAMOV_COMPLETE_LIFE_CHRONOLOGY.md. The age-thirty-two opening remains at Blackthorne Keep before physical confirmation of Aldric III’s death.';

export const ELDAR_GARAMOV_BIOGRAPHY_CONTEXT = [
  'VERIFIED ELDAR GARAMOV BIOGRAPHY AND PRE-CAMPAIGN CHRONOLOGY:',
  ELDAR_GARAMOV_BIOGRAPHY.summary,
  ELDAR_GARAMOV_COMPLETE_CHRONOLOGY_SUMMARY,
  ...ELDAR_GARAMOV_BIOGRAPHY.upbringing,
  ...ELDAR_GARAMOV_BIOGRAPHY.chronology.map(item => `${item.age} — ${item.title}: ${item.record}`),
  'CHRONOLOGY LIMITS: ' + ELDAR_GARAMOV_BIOGRAPHY.chronologyLimits.join(' '),
  'The ten canonical feats and ten trauma/scar records are age-placed in ELDAR_BIOGRAPHICAL_CHRONOLOGY and the Complete Life Chronology; do not repeat former unresolved wording.',
  'Knowledge boundary: biography is authorial canon, not universal NPC knowledge. NPCs may cite only facts they witnessed, were told, obtained through a credible record or can reasonably infer. The private betrayal set, unanswered call, family crisis and undisclosed scars are not automatically known to every character.',
  'Eldar’s peak-human attributes describe his inherent capability; mastery-tree ranks describe campaign specialisation, doctrine unlocks and operational investment. Do not downgrade his personal capability to make progression work, and do not set every mastery node to unlocked or erase the RPG progression system.'
].join(' ');
export const ELDAR_FORMATIVE_BETRAYALS = Object.freeze([
  Object.freeze({ id:'trusted_friend', title:'The Trusted Friend', age:'15–16', record:'Eldar publicly defended a close friend who later spread deliberate private lies about his motives. He established the truth through corroborated statements and correspondence, without retaliatory falsehoods.' }),
  Object.freeze({ id:'mentors_betrayal', title:"The Mentor's Betrayal", age:'16', record:'A respected instructor, threatened by Eldar’s exceptional potential, privately undermined his standing through altered recommendations and quiet interference with an opportunity.' }),
  Object.freeze({ id:'stolen_achievement', title:'The Stolen Achievement', age:'17', record:'An older officer took credit for Eldar’s logistical and route-planning work, altered the plan, then left Eldar to answer for the consequences of the altered version. Eldar corrected the record with evidence.' }),
  Object.freeze({ id:'abandoned_promise', title:'The Abandoned Promise', age:'18', record:'After the Frostgate Relief operation came under scrutiny, a companion who promised to stand beside Eldar disappeared. Eldar answered for the recorded losses himself.' }),
  Object.freeze({ id:'loyalty_test', title:'The Loyalty Test', age:'19', record:'Eldar protected a friend’s private secret; that friend later exposed Eldar’s vulnerabilities to others. Eldar never retaliated by revealing the protected secret.' }),
  Object.freeze({ id:'false_accusation', title:'The False Accusation', age:'20', record:'Eldar was blamed for an unauthorised requisition he had not ordered. Records cleared him; the actual administrator was shielded by a powerful patron.' }),
  Object.freeze({ id:'lost_brotherhood', title:'The Lost Brotherhood', age:'21', record:'An early frontier volunteer circle, distinct from the Black Banner, gradually turned against Eldar after he refused to compromise a principle for convenience and patronage.' }),
  Object.freeze({ id:'family_disappointment', title:'The Family Disappointment', age:'22', record:'Eldar surrendered the opportunity to become Crown Northern Liaison and guaranteed 7,800 silver crowns to protect Lord Corvin Garamov’s household after a failed quarry contract; Corvin later dismissed the act as ordinary family duty.' }),
  Object.freeze({ id:'unforgiven_mistake', title:'The Unforgiven Mistake', age:'26', record:'During a winter movement emergency, Eldar misjudged a thaw-weakened lower crossing on the best survey then available. A household party suffered serious exposure and loss. He led the recovery, disclosed the full error, paid restitution and accepted responsibility; one affected person refused reconciliation.' }),
  Object.freeze({ id:'unanswered_call', title:'The Unanswered Call', age:'27', record:'During Duchess Elira’s final fever, Eldar sent a private appeal to Ser Caldus Verne. The East Ridge relay was snowbound and the courier was lost; the sealed note was recovered and returned after Elira’s funeral. Caldus had not deliberately ignored him.' })
]);

export const ELDAR_TRAUMAS_AND_SCARS = Object.freeze([
  Object.freeze({ id: 'siege_of_frostwall', title: '1. Siege of Frostwall (Impossible Arithmetic)', record: 'Age 16, pre-Banner: an early-winter blizzard and raider attack isolate Frostwall Watch and the Blackfang Ridge mining settlement. Eldar chooses to reach the larger civilian settlement first and arrives at Frostwall at dawn to find the garrison dead at their posts. The event creates the burden of choosing between simultaneous duties; no unsupported casualty total is added.' }),
  Object.freeze({ id: 'widows_notch_aftermath', title: "2. Widow's Notch Aftermath (Cost of the Eleven)", record: 'Age 24: 11 sworn Black Banner killed, 22 wounded rescuing 14 Domain Wardens. With a shattered, bleeding shoulder, Eldar personally carried bodies down icy stairs, vowing never to waste the sacrifice of sworn men. Scar: chronic bone ache in the right shoulder in sub-zero damp.' }),
  Object.freeze({ id: 'culling_of_first_cadre', title: '3. Culling of the First Cadre (The Price of Obedience)', record: 'Age 23 at Low Ash: five elite vanguard members loot a neutral hamlet against direct orders. Ser Jorik Vale and Ser Bastian Rell are convicted as principal ringleaders and executed after court-martial; Halen Dorr, Perrin Voss and Oric Vale are stripped of the oath and referred to civil justice. Rank does not exempt a Banner member from law.' }),
  Object.freeze({ id: 'winter_sealed_granary', title: '4. Winter of the Sealed Granary (The Bread of Judgment)', record: 'Age 25: broker Edrin Vask forges emergency issue chits and spreads a false closure order during famine. Three people die of exposure before relief arrives. Every household retains a minimum survival issue; calorie-work output governs only supplemental rations. Eldar records the limits and human cost of the distribution system.' }),
  Object.freeze({ id: 'execution_boy_scout', title: '5. Execution of the Boy-Scout (The Law’s Cold Edge)', record: 'Age 24 for Eldar: fifteen-year-old courier Neris Tal is caught knowingly carrying encrypted Ashen dispatches. Recruiter Sivren Dask paid him. A cipher strip, two relay logs and a coded receipt support a closed martial hearing with an advocate and no coerced confession. The sentence is execution under the law then in force; Eldar later records regret at the law’s inability to distinguish a manipulated child from an adult recruiter.' }),
  Object.freeze({ id: 'collapse_shaft_nine', title: '6. Collapse of Shaft Nine (The Stone That Remembers)', record: 'Age 26: structural timber fatigue at Blackfang Ridge traps 42 miners. Eldar directs a 72-hour shoring and rescue effort. Thirty-nine miners survive and three die before safe extraction. The cause is an inspection interval extended during a supply shortage, not sabotage; exposure leaves Eldar with lasting lung sensitivity.' }),
  Object.freeze({ id: 'boy_wore_cloak', title: '7. The Boy Who Wore His Cloak (The Orphan of Rill-Ford)', record: 'Age 29: the orphaned twelve-year-old Orin Tallow attempts to attack Eldar with a rusted dagger after a border skirmish. Eldar disarms him without striking, arranges food and supervised monastery placement, and provides a signed stipend. Orin is a war-affected child, not an antagonist.' }),
  Object.freeze({ id: 'confessor_graveglass', title: '8. Confessor of Graveglass (The Silent Witness)', record: 'Age 30: the captured inquisitor is independently identified as Vaust Renn. Recovered Ashen records and two witnesses identify Dervan Voss and Hesta Rill as agents preparing an attempt to contaminate Blackthorne Well. They are intercepted before any contaminant enters the water. Vaust dies from wounds sustained in capture; his incomplete statement is corroborated by independent evidence.' }),
  Object.freeze({ id: 'fever_timberline', title: '9. Fever at the Timberline (The Shared Cup)', record: 'Age 29: nineteen soldiers fall ill after spring melt contaminates an outpost cistern through animal waste entering an unprotected catchment. Eldar remains with the sick, closes the water source, supplies boiled water and improves the catchment cover. All nineteen survive. This outbreak is separate from Elira’s age-27 illness and is not sabotage.' }),
  Object.freeze({ id: 'whisper_in_fog', title: '10. Whisper in the Fog (The Night Before the Warrant)', record: 'Age 31: on the night before formally issuing the Black Warrant order against the designated existential threat, Eldar walks the perimeter alone in freezing fog and experiences remembered voices of the fallen under exhaustion, grief and solitude. The voices are subjective memory, never ghosts or supernatural contact.' })
]);

export const ELDAR_FEATS_AND_MILESTONES = Object.freeze([
  Object.freeze({ id: 'forty_league_march', title: '1. Forty-League Winter March', record: 'Age 23: moved 1,200 infantry and baggage trains across the Crest of Night in seven days during a blizzard, with no recorded frozen casualties. “Impassable” describes the route reputation, not impossible physics.' }),
  Object.freeze({ id: 'audit_hundred_pillars', title: '2. Audit of the Hundred Pillars', record: 'Age 23: personally rode the surveyed 565 km frontier in fourteen days, inspecting all 121 principal pillars, 387 cairns and 31 watch stations.' }),
  Object.freeze({ id: 'duel_seven_captains', title: '3. Duel of the Seven Captains', record: 'Age 24: defeated or compelled the surrender of seven Northern Raider captains in successive single combat at Frostgate: Rauk Tor, Hessel Varn, Brann Oric, Dain Harth, Korr Vey, Tovan Kest and Meren Ul. None is recorded as killed in the challenge.' }),
  Object.freeze({ id: 'ice_break_greybridge', title: '4. Ice-Break of Greybridge', record: 'Age 28, within the four-day Greybridge operation: personally led the engineering effort in freezing torrents to clear ice-jams threatening the principal stone arches while protecting the crossing and winter supply.' }),
  Object.freeze({ id: 'truce_three_clans', title: '5. Truce of the Three Clans', record: 'Age 25: negotiated a permanent end to blood-feud reprisals between Harth, Velm and Orrun, with seasonal grazing calendars, neutral arbitration over water and pasture, and restitution for proven theft or injury.' }),
  Object.freeze({ id: 'night_watch_widows_wall', title: '6. Night Watch of Widow’s Wall', record: 'Age 26: maintained a forty-eight-hour watch without relief on the freezing precipice during a documented Ashen border infiltration, preserving observation and signal continuity.' }),
  Object.freeze({ id: 'granary_reform', title: '7. Granary Reform', record: 'Age 26, following the Sealed Granary crisis: established a multi-year reserve system, protected household minimum issues, set supplemental work-ration rules and required recorded store balances and public inspection.' }),
  Object.freeze({ id: 'parley_frostgate', title: '8. Parley at Frostgate Outer Hall', record: 'Age 27: secured the withdrawal of a ten-thousand-person coalition with twelve Black Banner guards through legal authority, disciplined presentation and supply analysis. The force comprised 3,600 infantry, 1,600 archers, 1,200 cavalry, 1,000 engineers, 1,400 levies and 1,200 support personnel; delegates were Orven Khar, Maelis Tern and Savaq Dhel. No battle occurred.' }),
  Object.freeze({ id: 'rescue_sunken_barge', title: '9. Rescue of the Sunken Barge', record: 'Age 30: rescued King Rovan III’s treasury barge from the Rill’s glacial rapids. All eighteen crew members, payroll coin and six sealed northern-post archive boxes were recovered.' }),
  Object.freeze({ id: 'standard_thousand', title: '10. Standard of the Thousand', record: 'Age 31: brought the Black Banner to one thousand sworn members, organised as eight hundred field billets and a two-hundred-person central cadre while retaining finite readiness, supply and casualty limits.' })
]);


export const ELDAR_BIOGRAPHICAL_CHRONOLOGY = Object.freeze([
  Object.freeze({ id:'birth_and_ancestry', age:0, chronologyStatus:'authorially_fixed', title:'Birth into House Garamov', summary:'Born on the seventeenth day of First Thaw in the East Family Chamber at Blackthorne Keep after a difficult sixteen-hour labour attended by Dema Holl and Alwen Rusk; Elira and child survived without lasting injury. Paternal line: Maelor, Arven, Torren, Halric, Edren, Maelor II, Othric, Vane, Roderan and Eldar.' }),
  Object.freeze({ id:'early_childhood', age:'0–11', chronologyStatus:'authorially_fixed', title:'Childhood at Blackthorne Keep', summary:'First reliable memory at age three; internal messages at six, stable care at seven, certified market weights at eight, Vane evidence lesson at nine, Serella register lesson at ten and Elira petition session at eleven.' }),
  Object.freeze({ id:'frostgate_watershed_lesson', age:12, chronologyStatus:'age_fixed', title:'Roderan’s Frostgate Watershed Lesson', summary:'Roderan takes Eldar through the winter gateworks to inspect provisions, equipment and the condition of the watch.' }),
  Object.freeze({ id:'education_and_second_vane_lesson', age:14, chronologyStatus:'age_fixed', title:'Education and Vane’s Second Lesson', summary:'Formal arms, riding, formation, reconnaissance and logistics instruction deepen; Vane teaches Eldar to identify evidence that would change a conclusion.' }),
  Object.freeze({ id:'trusted_friend', age:'15–16', ageRange:Object.freeze([15,16]), chronologyStatus:'age_range', title:'The Trusted Friend', summary:'Eldar publicly defended Soren Halvek, who later spread deliberate private lies about his motives; corroborated records exposed the contradiction.' }),
  Object.freeze({ id:'siege_of_frostwall', age:16, chronologyStatus:'age_fixed', title:'Siege of Frostwall', summary:'Before the Banner, Eldar chose to reach the larger civilian settlement first and arrived at Frostwall at dawn to find its garrison dead at their posts.' }),
  Object.freeze({ id:'mentors_betrayal', age:16, chronologyStatus:'age_fixed', title:'The Mentor’s Betrayal', summary:'Master Othren Malrec altered recommendations and quietly obstructed an opportunity out of envy.' }),
  Object.freeze({ id:'stolen_achievement', age:17, chronologyStatus:'age_fixed', title:'The Stolen Achievement', summary:'Captain-Major Dacien Rhyve claimed Eldar’s route and supply plan, altered it and left Eldar answering for the altered version; original records established the truth.' }),
  Object.freeze({ id:'frostgate_relief', age:18, chronologyStatus:'age_fixed', title:'Frostgate Relief', summary:'Thirty mounted escorts rescued all 42 miners and winter travellers in fourteen hours; two escorts died and seven were wounded.' }),
  Object.freeze({ id:'abandoned_promise', age:18, chronologyStatus:'age_fixed', title:'The Abandoned Promise', summary:'Tavian Merrow failed to honour his promise of support during the Frostgate Relief inquiry; Eldar answered for the operation himself.' }),
  Object.freeze({ id:'loyalty_test', age:19, chronologyStatus:'age_fixed', title:'The Loyalty Test', summary:'Ilyan Sorell exposed a private vulnerability after Eldar had protected Sorell’s secret; Eldar did not retaliate by revealing it.' }),
  Object.freeze({ id:'roderan_death_inheritance', age:20, chronologyStatus:'age_fixed', title:'Roderan’s Death and the Inheritance', summary:'Roderan died of winter illness after a northern outpost inspection; the High Court confirmed Eldar’s succession under the Garamov Compact.' }),
  Object.freeze({ id:'false_accusation', age:20, chronologyStatus:'age_fixed', title:'The False Accusation', summary:'An unauthorised requisition was blamed on Eldar; records cleared him while a patron shielded administrator Pellor Dain.' }),
  Object.freeze({ id:'lost_brotherhood', age:21, chronologyStatus:'age_fixed', title:'The Lost Brotherhood', summary:'The eleven-person frontier volunteer circle fractured after Eldar refused patronage and a compromise to accountability; it was not the Black Banner.' }),
  Object.freeze({ id:'family_disappointment', age:22, chronologyStatus:'age_fixed', title:'The Family Disappointment', summary:'Eldar surrendered the Crown Northern Liaison opportunity and guaranteed 7,800 crowns to protect Lord Corvin Garamov’s household after a failed quarry contract.' }),
  Object.freeze({ id:'black_banner_foundation', age:22, chronologyStatus:'age_fixed', title:'Founding of the Black Banner', summary:'After the Lost Brotherhood fractured, Eldar bound approximately six hundred experienced volunteers into the independent Black Banner.' }),
  Object.freeze({ id:'culling_first_cadre', age:23, chronologyStatus:'age_fixed', title:'Culling of the First Cadre', summary:'At Low Ash, Jorik Vale and Bastian Rell were executed after court-martial; Halen Dorr, Perrin Voss and Oric Vale were stripped of the oath and referred to civil justice.' }),
  Object.freeze({ id:'forty_league_march', age:23, chronologyStatus:'age_fixed', title:'Forty-League Winter March', summary:'Moved 1,200 infantry and baggage trains across the Crest of Night in seven days during a blizzard.' }),
  Object.freeze({ id:'audit_hundred_pillars', age:23, chronologyStatus:'age_fixed', title:'Audit of the Hundred Pillars', summary:'Inspected the 565 km surveyed frontier, 121 pillars, 387 cairns and 31 watch stations in fourteen days.' }),
  Object.freeze({ id:'duel_seven_captains', age:24, chronologyStatus:'age_fixed', title:'Duel of the Seven Captains', summary:'Defeated or compelled the surrender of Rauk Tor, Hessel Varn, Brann Oric, Dain Harth, Korr Vey, Tovan Kest and Meren Ul.' }),
  Object.freeze({ id:'execution_boy_scout', age:24, chronologyStatus:'age_fixed', title:'Execution of the Boy-Scout', summary:'Neris Tal, fifteen, was recruited by Sivren Dask and knowingly carried encrypted dispatches; documentary evidence supported a martial hearing, without a coerced confession.' }),
  Object.freeze({ id:'widows_notch', age:24, chronologyStatus:'age_fixed', title:'Defence of Widow’s Notch', summary:'Nine-hour defence rescued fourteen Wardens; eleven Bannermen were killed and twenty-two wounded; Eldar suffered a right-shoulder wound. Veyr, Salk and the sponsor are identified in the authorial chronology.' }),
  Object.freeze({ id:'sealed_granary', age:25, chronologyStatus:'age_fixed', title:'Winter of the Sealed Granary', summary:'Edrin Vask forged emergency issue chits and spread a false closure order; three exposure deaths remain fixed and minimum survival rations were protected.' }),
  Object.freeze({ id:'truce_three_clans', age:25, chronologyStatus:'age_fixed', title:'Truce of the Three Clans', summary:'Harth, Velm and Orrun ended blood-feud reprisals under seasonal grazing, neutral arbitration and restitution terms.' }),
  Object.freeze({ id:'collapse_shaft_nine', age:26, chronologyStatus:'age_fixed', title:'Collapse of Shaft Nine', summary:'Structural timber fatigue trapped 42 miners; Eldar led a 72-hour shoring rescue, with 39 survivors and three deaths.' }),
  Object.freeze({ id:'unforgiven_mistake', age:26, chronologyStatus:'age_fixed', title:'The Unforgiven Mistake', summary:'Eldar misjudged thaw after a survey explicitly limited to ordinary foot passage while frost bound the bank. The seven-person party led by Mara Venn suffered no fatalities; three serious exposure cases, one lost pack mule and spoiled provisions. Eldar led recovery, published the review and paid restitution; Mara declined reconciliation and he respected it.' }),
  Object.freeze({ id:'night_watch_widows_wall', age:26, chronologyStatus:'age_fixed', title:'Night Watch of Widow’s Wall', summary:'A forty-eight-hour watch preserved observation and signal continuity during a documented Ashen border infiltration.' }),
  Object.freeze({ id:'elira_death', age:27, chronologyStatus:'age_fixed', title:'Elira’s Death and the Unanswered Call', summary:'Elira died after five weeks of prolonged fever/lung sickness. Eldar’s call to Ser Caldus Verne was lost in a blizzard-closed East Ridge relay; the returned note confirms no deliberate refusal.' }),
  Object.freeze({ id:'parley_frostgate', age:27, chronologyStatus:'age_fixed', title:'Parley at Frostgate Outer Hall', summary:'With twelve Banner guards, Eldar secured the withdrawal of a ten-thousand-person coalition through legal authority and supply analysis; no battle occurred.' }),
  Object.freeze({ id:'greybridge', age:28, chronologyStatus:'age_fixed', title:'Greybridge Supply Operation', summary:'Four-day operation; Eldar suffered three cracked ribs, four personnel died and nine were wounded.' }),
  Object.freeze({ id:'fever_timberline', age:29, chronologyStatus:'age_fixed', title:'Fever at the Timberline', summary:'Spring melt contaminated an outpost cistern; nineteen soldiers fell ill and all survived after the source was closed and corrected.' }),
  Object.freeze({ id:'boy_wore_cloak', age:29, chronologyStatus:'age_fixed', title:'The Boy Who Wore His Cloak', summary:'Twelve-year-old Orin Tallow was disarmed without injury, fed and placed at a supervised monastery with a signed stipend.' }),
  Object.freeze({ id:'aliya_first_meeting', age:29, chronologyStatus:'age_fixed', title:'First Meeting with Aliya Jamiyeva', summary:'Aliya represented a merchant-caravan consortium at Frostgate Outer Hall and corrected a duplicated cargo/toll receipt; their relationship developed over two years.' }),
  Object.freeze({ id:'sunken_barge', age:30, chronologyStatus:'age_fixed', title:'Rescue of the Sunken Barge', summary:'King Rovan III’s treasury barge, eighteen crew, payroll coin and six sealed northern-post archive boxes were recovered.' }),
  Object.freeze({ id:'confessor_graveglass', age:30, chronologyStatus:'age_fixed', title:'Confessor of Graveglass', summary:'Vaust Renn was independently identified; Dervan Voss and Hesta Rill were intercepted before any contaminant entered Blackthorne Well.' }),
  Object.freeze({ id:'marriage_aliya', age:31, chronologyStatus:'age_fixed', title:'Marriage to Aliya Jamiyeva', summary:'Eldar married Aliya after two years of contact; she retained her name, independent judgement and civil authority under the Standing Regency Writ.' }),
  Object.freeze({ id:'standard_thousand', age:31, chronologyStatus:'age_fixed', title:'Standard of the Thousand', summary:'The Black Banner reached 1,000 sworn members: 800 field billets and a 200-person central cadre.' }),
  Object.freeze({ id:'whisper_in_fog', age:31, chronologyStatus:'age_fixed', title:'Whisper in the Fog', summary:'Exhaustion and grief brought remembered voices of the fallen before a formal Black Warrant order; the experience was subjective, not supernatural.' }),
  Object.freeze({ id:'campaign_opening', age:'32 · Campaign Day 1', chronologyStatus:'campaign_opening', title:'The Final Morning at Blackthorne Keep', summary:'At Campaign Day 1, 06:00, Eldar is at Blackthorne Keep and has not yet received physical confirmation of Aldric III’s death; the courier has not arrived and the Great Gathering has not convened.' })
]);


export const ELDAR_CHARACTER_MATRIX = Object.freeze({
  oaths: 'The Garamov Compact, The Sovereign Oath to the Realm, The Oath of the Black Banner.',
  fears: 'Failing the domain’s people when they need him most; compromising honour for expediency.',
  rituals: 'Dawn sword-sharpening at 05:00; evening ledger audit; inspecting barracks sentinel posts at midnight.',
  debts: 'The unreturned lives of the 11 Black Bannermen at Widow’s Notch; the debt of survival to Aliya and Cedric.',
  doctrine: 'Discipline over passion; logistics over rhetoric; unyielding defense of civilian life.',
  myths: 'That he cannot bleed; that he never sleeps; that he holds an Ashen demon bound in the keep cellar. (All false—mortal flesh, mortal fatigue).',
  regrets: 'Not reaching Frostwall Watch before the garrison froze; the rigid application of martial law to the boy courier.',
  virtues: 'Honour (100), Courage (100), Justice (100), Mercy (100), Loyalty (100), Discipline (100).',
  relics: 'The ancestral Garamov Signet Ring; Nightfall Greatsword; The First Compact Scroll.',
  rivals: 'Vhalzareth, Marshal Severan Korr, Duke Roderic Vael.',
  scars: 'Right shoulder bone ache after Widow’s Notch; scarred forearms from fever purges; lung sensitivity from Shaft Nine.',
  mentors: 'Grandfather Vane Garamov (age 74 at Campaign Day 1; son of Othric, husband of Merelle Tollen, father of Roderan; living House elder and mentor in family memory, Compact history, evidence and judgement); Master Hadrik Stonehand (smith who forged Nightfall and the armour); Master Thorgar (separate Master Armorer responsible for fitting, inspection and maintenance).',
  allies: 'Aliya Jamiyeva, Cedric Ravenshield, Serella, Aldwin Crowe.',
  enemies: 'Emperor Darius Varkhan, Master Severic Nhal, Veyra Sorn.',
  secrets: 'The hidden vault beneath the Map-Vault containing the true lineage records of the Ashen Crown.',
  vows: '"While a single hearth burns in Garamov, no enemy shall tread unpunished."',
  principles: 'Power exists only to protect the defenseless; authority without justice is tyranny.',
  shadows: 'The weight of command that requires righteous men to send others to die.',
  legacy: 'The unbreakable sovereignty of the Garamov Domain and the survival of its people.',
  weaknesses: 'Absolute refusal to delegate moral responsibility; carrying personal burdens alone.',
  dilemmas: 'Balancing the immediate survival of the domain against continental war obligations.',
  habits: 'Rising before dawn; drinking bitter pine-needle tea; touching the hilt of Nightfall when deep in thought.'
});

export const ELDAR_FAVOURITE_LOCATIONS = Object.freeze([
  Object.freeze({ id: 'map_vault', name: 'Upper Library & Map-Vault', seat: 'Blackthorne Keep', description: 'Ancient parchment charts, topographical relief models, and candle-lit oak desks where operational campaigns are planned.' }),
  Object.freeze({ id: 'nights_crown_battlements', name: "High Battlements Beneath Night's Crown", seat: 'Blackthorne Keep', description: 'Towering stone parapets overlooking the snow-swept mountain approaches and the valley below.' }),
  Object.freeze({ id: 'greybridge_span', name: 'Rebuilt Span of Greybridge', seat: 'Greybridge', description: 'Sturdy stone arches spanning the rushing western river, symbolizing domain resilience and trade.' }),
  Object.freeze({ id: 'training_yard', name: 'Training Yard & Armoury', seat: 'Blackthorne Keep', description: 'Ringed by forge smoke and weapon racks where the Black Banner hones its peerless discipline.' }),
  Object.freeze({ id: 'frostgate_hall', name: 'Frostgate Outer Hall', seat: 'Frostgate Citadel', description: 'Imposing ceremonial hall where foreign envoys are received under strict protocol and sovereign authority.' })
]);

export const ELDAR_VALUED_PEOPLE = Object.freeze([
  Object.freeze({ id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', title: 'Sovereign Consort & Trusted Advisor', note: 'Unwavering intellectual partner and emotional anchor in the Keep.' }),
  Object.freeze({ id: 'cedric_ravenshield', name: 'Cedric Ravenshield', title: 'Castellan of Blackthorne', note: 'Steadfast military commander and brother-in-arms.' }),
  Object.freeze({ id: 'elira', name: 'Duchess Elira', title: 'Trusted Confidante & Diplomat', note: 'Wise counsel on continental courts and aristocratic alliances.' }),
  Object.freeze({ id: 'serella', name: 'Serella', title: 'Master Archivist & Healer', note: 'Keeper of domain records and herbal medicine.' }),
  Object.freeze({ id: 'aldwin_crowe', name: 'Aldwin Crowe', title: 'Commander of Black Banner Cadre', note: 'Exemplary vanguard captain of unmatched tactical loyalty.' }),
  Object.freeze({ id: 'lucien_veyne', name: 'Lucien Veyne', title: 'Master of Intelligence & Logistics', note: 'Sharp-eyed cipher chief managing couriers and frontier reports.' }),
  Object.freeze({ id: 'kael_draven', name: 'Kael Draven', title: 'Captain of Frostgate Watch', note: 'Reliable gate warden enforcing compact law.' }),
  Object.freeze({ id: 'harlan_wycliffe', name: 'Harlan Wycliffe', title: 'Chief Master of Coin & Granaries', note: 'Prudent auditor of domain stores and grain reserves.' }),
  Object.freeze({ id: 'garrick_vane', name: 'Garrick Vane', title: 'Master Armourer & Smith', note: 'Master craftsman forging steel for the Black Banner.' }),
  Object.freeze({ id: 'rovan_iii', name: 'Crown Heir Rovan III', title: 'Royal Ally & Envoy', note: 'Honourable imperial prince maintaining alliance ties.' })
]);

export const ELDAR_ENEMIES_AND_RIVALS = Object.freeze([
  Object.freeze({ id: 'vhalzareth', name: 'Vhalzareth & Ancient Ashen Host', title: 'Ashen Warlord', note: 'Existential threat to human civilization.' }),
  Object.freeze({ id: 'severic_nhal', name: 'Master Severic Nhal', title: 'Ashen High Inquisitor', note: 'Fanatical interrogator employing psychological warfare.' }),
  Object.freeze({ id: 'severan_korr', name: 'Marshal Severan Korr', title: 'Imperial Vanguard Commander', note: 'Formidable tactical adversary in imperial service.' }),
  Object.freeze({ id: 'roderic_vael', name: 'Duke Roderic Vael', title: 'Southern Coalition Leader', note: 'Ambitious lord seeking to subvert domain autonomy.' }),
  Object.freeze({ id: 'darius_varkhan', name: 'Emperor Darius Varkhan', title: 'The Ashen Crown', note: 'Despotic ruler commanding vast hostile armies.' }),
  Object.freeze({ id: 'isolde_valemont', name: 'Queen Isolde Valemont', title: 'Northern Crown Claimant', note: 'Calculating rival claimant in the Valedorn succession.' }),
  Object.freeze({ id: 'mirena_vaust', name: 'Lady Mirena Vaust', title: 'Aristocratic Conspiratrix', note: 'Master of court intrigue and secret subversion.' }),
  Object.freeze({ id: 'elsbeth', name: 'Countess Elsbeth', title: 'Borderland Intriguer', note: 'Opportunistic noble exploiting frontier friction.' }),
  Object.freeze({ id: 'veyra_sorn', name: 'Veyra Sorn', title: "People's Rising Radical Leader", note: 'Demagogic agitator inciting peasant unrest.' }),
  Object.freeze({ id: 'maerwynn_solmere', name: 'Lady Maerwynn Solmere & Prince Edric', title: 'Factional Opponents', note: 'Rival dynastic coalition opposing Garamov supremacy.' })
]);

export const ELDAR_MEALS_AND_DRINKS = Object.freeze({
  meals: Object.freeze([
    Object.freeze({ name: 'Blackthorne Hearth-Stew', description: 'Thick venison, root vegetables, and wild barley simmered slowly in dark broth.' }),
    Object.freeze({ name: 'Hot Mountain Herb-Yogurt Soup', description: 'Warming garlic, dried mountain mint, and fermented ewe milk.' }),
    Object.freeze({ name: 'Charred Alpine Trout', description: 'Freshly caught river trout smoked over pine embers with sea salt.' }),
    Object.freeze({ name: 'Hardtack & Mutton', description: 'Durable campaign ration soaked in seasoned broth.' }),
    Object.freeze({ name: 'Honey-Roasted Oats', description: 'Steeped mountain oats with autumn forest honey and dried currants.' })
  ]),
  drinks: Object.freeze([
    Object.freeze({ name: 'Snowmelt Water', description: 'Pristine glacial spring water from the high ridges.' }),
    Object.freeze({ name: 'Pine-Needle Tea', description: 'Steeped green pine tips rich in vitamin C against mountain scurvy.' }),
    Object.freeze({ name: 'Dark Barley Brew', description: 'Strong, nourishing malt beverage brewed in the castle cellars.' }),
    Object.freeze({ name: 'Bone & Juniper Broth', description: 'Clear marrow broth steeped with crushed juniper berries and peppercorns.' }),
    Object.freeze({ name: 'Mountain Berry Cider', description: 'Tart fermented lingonberry and crabapple cider.' })
  ])
});

export const ELDAR_ANIMALS = Object.freeze([
  Object.freeze({ id: 'vargan', name: 'Vargan', species: 'Northern Wolf', summary: 'Battle-scarred black highland wolf bound to Eldar Garamov; accompanies him on Blackthorne patrols and is trained through familiarity, handling and trust.' }),
  Object.freeze({ id: 'mortuus', name: 'Mortuus', species: 'Battle-Stallion', summary: 'Massive, sure-footed black northern destrier accustomed to the demands of mounted warfare, mountain blizzards and steep terrain.' }),
  Object.freeze({ id: 'direwolf', name: 'Northern Direwolf', species: 'Wild Pack Leader', summary: 'Respected apex predator of the northern forest observed during winter patrols.' }),
  Object.freeze({ id: 'crageagle', name: 'Crag-Eagle', species: 'Alpine Scout Bird', summary: 'Trained raptor used for high-altitude reconnaissance across mountain passes.' }),
  Object.freeze({ id: 'packmule', name: 'Pack-Mule', species: 'Logistical Beast of Burden', summary: 'Indispensable, stubborn mountain mule carrying ammunition and rations on rugged trails.' })
]);

export const ELDAR_WEAPONS_AND_COMBAT = Object.freeze({
  weapons: Object.freeze([
    Object.freeze({ name: 'Nightfall', description: 'Masterwork hand-and-a-half greatsword of folded high-carbon tempered steel.' }),
    Object.freeze({ name: 'War-Hammer & Pollaxe', description: 'Heavy armored polearm designed to crush plate harness and shield bosses.' }),
    Object.freeze({ name: 'Heavy Alpine Recurve Bow', description: '120-lb laminated yew and horn composite bow for long-range engagement.' }),
    Object.freeze({ name: 'Misericorde', description: 'Concealed triangular backup dagger for close-quarters grappling and joint gaps.' }),
    Object.freeze({ name: 'Boar Spear', description: 'Reinforced polearm with crossguard wings for chokepoint infantry defense.' })
  ]),
  methods: Object.freeze([
    Object.freeze({ name: 'Single-Tempo Counter', description: 'Striking simultaneously with the enemy’s attack vector to bypass parry windows.' }),
    Object.freeze({ name: 'Gap-Targeting in Plate', description: 'Precise armor-piercing thrusts into visor slits, armpit mail, and knee hinges.' }),
    Object.freeze({ name: 'Weapon & Shield Shattering', description: 'Heavy crushing blows designed to splinter enemy wooden shields and break bones.' }),
    Object.freeze({ name: 'Chokepoint Compression', description: 'Utilizing terrain funneling to neutralize enemy numerical superiority in passes.' }),
    Object.freeze({ name: 'Silent Vanguard Neutralization', description: 'Advanced scout-reconnaissance infiltration and elimination without alarms.' })
  ])
});

export const ELDAR_FORMATIVE_BETRAYAL_CONTEXT = [
  'FORMATIVE BETRAYALS — PRIVATE AUTHORIAL BIOGRAPHY, TEN BINDING EXPERIENCES:',
  ...ELDAR_FORMATIVE_BETRAYALS.map(item => item.title + ' (age ' + item.age + '): ' + item.record),
  'These experiences shape emotional memory and boundaries, not ability scores. Eldar remains 100/100 in every canonical positive capability and moral attribute; honour, loyalty, mercy and discipline remain maximal, cynicism and paranoia remain zero. He is not universally distrustful, cruel, cold, cowardly, or unable to love. He can be tender, warm, trusting and devoted in relationships earned through conduct. He may choose not to restore access after betrayal while refusing vindictiveness.',
  'These are private authorial history facts, not public knowledge. An NPC may know an incident only through direct witness, a credible document, a confession or a reliable chain of testimony. Do not give every NPC automatic knowledge of all ten incidents. Never map an unnamed betrayer onto Aliya, Serella, Cedric, Lucien, the sworn Black Banner or another established character unless a separate explicit canon entry establishes that identity.',
  'The early Lost Brotherhood is a pre-Banner frontier volunteer circle, not the Black Banner. The sworn Black Banner remains a distinct oath-bound brotherhood under Eldar’s sole command.',
  'The Unforgiven Mistake is a genuine, acknowledged human error under incomplete and changing field information. Eldar stopped the movement, led recovery, published the review, paid restitution and accepted responsibility. Never erase the error, blame someone else, or convert it into proof of low intelligence or dishonour.'
].join(' ');

/**
 * Full authorial life context for the game AI, dossier and narrative systems.
 * NPC knowledge remains constrained by the separate epistemic/visibility rules.
 */
export const ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT = [
  ELDAR_GARAMOV_BIOGRAPHY_CONTEXT,
  'TEN FORMATIVE EXPERIENCES — PRIVATE AUTHORIAL RECORD:',
  ...ELDAR_FORMATIVE_BETRAYALS.map(item => `${item.title} (age ${item.age}): ${item.record}`),
  'TEN ADDITIONAL TRAUMA AND SCAR RECORDS — NOT THE SAME AS THE TEN BETRAYALS:',
  ...ELDAR_TRAUMAS_AND_SCARS.map(item => `${item.title}: ${item.record}`),
  'COMPLETE AGE-ORDERED BIOGRAPHY — ALL PRE-CAMPAIGN AGES ARE FIXED:',
  ...ELDAR_BIOGRAPHICAL_CHRONOLOGY.map(item => `${item.age}: ${item.title} — ${item.summary}`),
  'TEN REGISTERED FEATS AND MILESTONES — their ages and descriptions are authorially fixed; preserve the recorded limits:',
  ...ELDAR_FEATS_AND_MILESTONES.map(item => `${item.title}: ${item.record}`),
  'CHARACTER MATRIX AND PERSONAL CONDUCT:',
  ...Object.entries(ELDAR_CHARACTER_MATRIX).map(([key, value]) => `${key}: ${value}`),
  'VALUED PEOPLE:',
  ...ELDAR_VALUED_PEOPLE.map(item => `${item.name} — ${item.title}: ${item.note}`),
  'ENEMIES AND RIVALS:',
  ...ELDAR_ENEMIES_AND_RIVALS.map(item => `${item.name} — ${item.title}: ${item.note}`),
  'FAVOURITE LOCATIONS:',
  ...ELDAR_FAVOURITE_LOCATIONS.map(item => `${item.name} at ${item.seat}: ${item.description}`),
  'COMPANIONS:',
  ...ELDAR_ANIMALS.map(item => `${item.name} (${item.species}): ${item.summary}`),
  'WEAPONS AND METHODS:',
  ...ELDAR_WEAPONS_AND_COMBAT.weapons.map(item => `${item.name}: ${item.description}`),
  ...ELDAR_WEAPONS_AND_COMBAT.methods.map(item => `${item.name}: ${item.description}`),
  'FOOD AND DRINK PREFERENCES:',
  ...ELDAR_MEALS_AND_DRINKS.meals.map(item => `${item.name}: ${item.description}`),
  ...ELDAR_MEALS_AND_DRINKS.drinks.map(item => `${item.name}: ${item.description}`),
  'STRICT KNOWLEDGE AND CONTINUITY BOUNDARY: These are authorial canon facts, not universal NPC knowledge. Each NPC may use only facts available through direct witness, credible testimony, documented records or the NPC’s own memories and verified epistemic state. Private betrayals, family matters, the Unanswered Call and subjective scars are not automatically public. All pre-campaign feats, traumas, identities and age placements are resolved in the Complete Life Chronology. Do not add perpetrators, sponsors, legal identities, casualties or motives beyond those fixed records; do not predetermine player choices after Campaign Day 1.',
  'The recorded personal capability ceiling does not grant automatic mastery-tree unlocks, unlimited troops, immunity to injury, freedom from fatigue, guaranteed victory, or exemption from supply, transport, time, weather, law or political legitimacy.'
].join(' ');

const worldPresenceContext = Object.values(PEAK_WORLD_PRESENCE_PROFILES).map(profile => profile.name + ': ' + profile.descriptors.join(' • ') + '. Grounded expression: ' + profile.groundedExpression).join(' ');

export const ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT = [
  'PUBLIC BIOGRAPHY — FACTS SUITABLE FOR GENERAL IN-WORLD REFERENCE:',
  ELDAR_GARAMOV_BIOGRAPHY.identity,
  ELDAR_GARAMOV_BIOGRAPHY.physicalProfile,
  ELDAR_GARAMOV_BIOGRAPHY.seat,
  'Eldar was born on the seventeenth day of First Thaw at Blackthorne Keep. His paternal line is Maelor, Arven, Torren, Halric, Edren, Maelor II, Othric, Vane, Roderan and Eldar. He was raised at Blackthorne Keep by Grand Duke Roderan and Duchess Elira. His education included frontier stewardship, law, petitions, accounts, military command, arms, riding and logistics.',
  'Publicly recorded milestones: age 16 Siege of Frostwall before the Banner; age 18 Frostgate Relief, which saved forty-two miners and travellers at the cost of two escort deaths and seven wounded; age 20 succession after Roderan’s death under the Garamov Compact; founding of the Black Banner at 22 and growth to one thousand sworn by 31; age 24 Widow’s Notch, where Eldar was wounded in the right shoulder and eleven Bannermen were killed with twenty-two wounded; age 27 Frostgate Parley; age 28 Greybridge, where he chose to preserve the supply crossing, suffered three cracked ribs and four personnel were killed with nine wounded; age 30 rescue of King Rovan III’s treasury barge; age 31 marriage to Aliya Jamiyeva.',
  'At age 32 on Campaign Day 1, Eldar is at Blackthorne Keep and has not yet received physical confirmation of King Aldric III’s death. The courier has not arrived, the Electors have not been summoned and the Great Gathering has not convened.',
  'Birth is fixed to the seventeenth day of First Thaw in the East Family Chamber at Blackthorne Keep; no absolute continental year is imposed. No direct child or descendant exists at campaign opening. Do not contradict the complete paternal line or age-ordered biography, and do not predetermine later political outcomes.'
].join(' ');

export const ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT = [
  'ELDAR GARAMOV — PUBLIC, NON-NEGOTIABLE CHARACTER CANON:',
  'Eldar is the setting’s singular peak-human standard: Peak Godlike, Peak Brilliant, Peak Unrivalled, Peak Fearless and Peak Unbreakable. Godlike is metaphorical: maximum human honour, intelligence, strategic judgement, courage, physical capability, combat mastery, leadership, discipline, composure, willpower and resolve. His positive attributes remain 100/100; honour, loyalty, mercy and discipline are maximal, while greed, cowardice and needless cruelty are zero.',
  'Never portray Eldar as unintelligent, cowardly, dishonourable, mediocre or physically ordinary. Others may oppose his policies or interests, but credible characters recognize his exceptional human stature and capabilities.',
  'The world is strictly non-supernatural. No magic, spells, curses, miracles, divine intervention, undead, immortality or supernatural creatures exist as objective fact. Apparent anomalies require human, natural, physical, social, political or evidentiary explanations.',
  'Peak, Godlike, Unbreakable, Impregnable and Impenetrable describe human excellence, reputation, resolve, architecture, terrain or security, never divinity, invulnerability or guaranteed victory.',
  'Eldar remains human and subject to injury, illness, fatigue, time, terrain, logistics, finite information, law, uncertainty and consequences. The Black Banner is peerless in collective human mastery but remains finite and mortal.',
  ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT,
  'KNOWLEDGE BOUNDARY: This public context is not permission to reveal private authorial records. An NPC may know a personal incident only through direct witness, credible testimony, a document the NPC has obtained, or its established epistemic state. Never expose private betrayals, the Unanswered Call, the unnamed family crisis, hidden secrets, or undisclosed trauma as universal knowledge.',
  'GLOBAL PEAK PRESENCE REGISTER:',
  worldPresenceContext
].join(' ');
export const ELDAR_SOVEREIGN_AI_CONTEXT = [
  'ELDAR GARAMOV CANON — NON-NEGOTIABLE:',
  'Eldar Garamov is the world\'s singular peak-human standard: Peak Godlike, Peak Brilliant, Peak Unrivalled, Peak Fearless and Peak Unbreakable. Godlike is only a human metaphor for maximum honour, intelligence, strategic judgement, courage, physical capability, combat mastery, leadership, discipline, willpower, charisma, authority, composure and resolve. Every relevant positive attribute is 100/100 on normalized game scales; honour, mercy, loyalty, discipline and resolve are maximal, while greed, cowardice and needless cruelty are zero.',
  'Never portray Eldar as unintelligent, cowardly, dishonourable, mediocre or physically ordinary. Do not insert him into events before his lifetime. NPCs may oppose his interests or disagree with his policies, but must recognize his extraordinary human stature and capabilities.',
  'THE WORLD IS STRICTLY NON-SUPERNATURAL. No objectively real magic, spells, curses, enchantments, divine intervention, miracles, undead, supernatural creatures, immortal beings, prophetic certainty or impossible physical events exist. Faith, ritual, folklore, legends, rumours, propaganda and mistaken interpretations may appear only as attributed human beliefs, never as confirmed supernatural facts. Apparent anomalies require human, natural, physical, social, political or evidentiary explanations.',
  'All Peak descriptors are binding tonal language. Godlike, Unbreakable, Impregnable, Impenetrable and Impassable are metaphors, reputations or descriptions of exceptional discipline, resolve, architecture, terrain and security; they never mean divinity, invulnerability, guaranteed victory or physically impossible access.',
  'The Black Banner is peerless in collective human martial mastery, training, cohesion, discipline, doctrine and execution. Its 1,000 sworn members remain mortal and finite. Readiness, casualties, distance, transport, weather, supply, intelligence, lawful authority and mission scope remain real constraints.',
  'The Domain\'s sovereignty is legal and political, not magical. Its 565 km surveyed frontier, 121 pillars, 387 cairns, 31 watch stations, seven sectors, fortifications and closed-entry rules create layered control and deterrence, not an unbreachable supernatural wall.',
  'Eldar remains subject to human biology, injury, illness, fatigue, finite information, time, terrain, logistics, political law, uncertainty and consequences. Challenges arise from worthy human opposition, difficult trade-offs, scale, incomplete information and moral cost—not arbitrary incompetence or dishonour.',
  ELDAR_FORMATIVE_BETRAYAL_CONTEXT,
  ELDAR_GARAMOV_BIOGRAPHY_CONTEXT,
  ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT,
  'GLOBAL PEAK PRESENCE REGISTER:',
  worldPresenceContext
].join(' ');
export function applyEldarSovereignCanon(character) {
  if (!character || character.id !== ELDAR_GARAMOV_ID) return character;
  return {
    ...applyPeakWorldPresence(character, 'eldar_garamov', ['house_garamov', 'the_black_banner']),
    attributes: { ...(character.attributes || {}), ...ELDAR_PEAK_HUMAN_ATTRIBUTES },
    personality: { ...(character.personality || {}), ...ELDAR_CANON_PERSONALITY },
    canonTier: 'absolute_peak_human',
    sovereignPresence: 'godlike_human_stature',
    sovereignCanon: ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT,
    biography: ELDAR_GARAMOV_BIOGRAPHY,
    biographyContext: ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT,
    lifeChronology: ELDAR_GARAMOV_BIOGRAPHY.chronology,
    formativeBetrayals: ELDAR_FORMATIVE_BETRAYALS,
    formativeBetrayalContext: ELDAR_FORMATIVE_BETRAYAL_CONTEXT,
    traumasAndScars: ELDAR_TRAUMAS_AND_SCARS,
    featsAndMilestones: ELDAR_FEATS_AND_MILESTONES,
    characterMatrix: ELDAR_CHARACTER_MATRIX,
    favouriteLocations: ELDAR_FAVOURITE_LOCATIONS,
    valuedPeople: ELDAR_VALUED_PEOPLE,
    enemiesAndRivals: ELDAR_ENEMIES_AND_RIVALS,
    mealsAndDrinks: ELDAR_MEALS_AND_DRINKS,
    animals: ELDAR_ANIMALS,
    weaponsAndCombat: ELDAR_WEAPONS_AND_COMBAT
  };
}
