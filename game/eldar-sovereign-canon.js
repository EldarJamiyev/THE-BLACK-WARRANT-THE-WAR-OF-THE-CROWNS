import { GARAMOV_SECOND_FOUNDING_CANON, GARAMOV_SECOND_FOUNDING_AI_CONTEXT } from './garamov-second-founding-canon.js';
/** Binding shared human-only world-presence canon for narrative and gameplay. */
const profileRows = [["house_garamov","HOUSE GARAMOV",["Ancient","Sovereign","Honourable","Unconquered","Prestigious"],"A long-surviving family of common origin whose modern sovereign standing was restored by the Second Garamov Compact. Its continuity rests on remembered obligations, public consent, earned service and a documented constitutional settlement, not uninterrupted hereditary rule."],["eldar_garamov","ELDAR GARAMOV",["Godlike","Brilliant","Unrivalled","Fearless","Unbreakable"],"Godlike is strictly metaphorical: Eldar is the setting's greatest conceivable peak-human in character, intellect, physical conditioning, courage, skill and command. Unbreakable means unyielding resolve, never an indestructible body, supernatural force, omniscience or freedom from injury."],["the_black_banner","THE BLACK BANNER",["Elite","Peerless","Disciplined","Loyal","Legendary"],"The world's foremost human combat brotherhood, unrivalled in trained martial mastery, cohesion, doctrine, discipline and execution. Its 1,000 sworn members are finite, mortal and bound by readiness, command, casualty, terrain, transport, supply and mission limits."],["garamov_domain","GARAMOV DOMAIN",["Majestic","Mountainous","Sovereign","Impregnable","Prosperous"],"A severe mountain jurisdiction restored under the Second Garamov Compact, with functioning courts, settlements, roads, mines, trade and audited stores. Impregnable describes layered defences and deterrent reputation, not a physically impossible breach."],["blackthorne_keep","BLACKTHORNE KEEP",["Magnificent","Ancient","Imposing","Impenetrable","Majestic"],"The recovered stone stronghold and sovereign seat: layered gates, defensible approaches, disciplined watches, maintained stores and commanding architecture. Eldar and allied communities retook it when he was twenty; it was previously a Crown-held garrison. Impenetrable is a reputation for exceptional security, never immunity to fire, betrayal, siege, sabotage or deprivation."],["blackthorne_ward","BLACKTHORNE WARD",["Prosperous","Orderly","Fortified","Bustling","Picturesque"],"The prosperous seat-town below the Keep, with courts, mint, workshops, infirmary, granaries, guarded approaches, busy markets and a lived-in civic order."],["frostgate_citadel","FROSTGATE CITADEL",["Imposing","Impregnable","Formidable","Strategic","Monumental"],"The principal controlled mountain gate: engineered approaches, layered gateworks, inspection ground, garrison routines, signals and stores. Its position raises the cost of attack; weather, manpower and logistics still matter."],["frostgate_outer_hall","FROSTGATE OUTER HALL",["Distinguished","Secure","Grand","Ceremonial","Authoritative"],"A supervised diplomatic hall outside the surveyed Domain boundary. Ceremony, guards, records and strict protocol project House authority without unlawfully admitting envoys."],["frostgate_exchange_yard","FROSTGATE EXCHANGE YARD",["Bustling","Regulated","Prosperous","Strategic","Secure"],"A controlled external cargo-transfer yard with measured bays, inspections, receipts, guards and defined transfer procedures. It is a trade interface, not an internal settlement or travel permit."],["widows_notch_sealfort","WIDOW'S NOTCH SEALFORT",["Foreboding","Rugged","Fortified","Treacherous","Unyielding"],"A harsh, isolated sealfort controlling a condemned and sealed route. Scarred masonry, exposed approaches, closure records and disciplined inspection create its menace; the terrain is dangerous, not enchanted."],["greybridge","GREYBRIDGE",["Vital","Sturdy","Strategic","Resilient","Indispensable"],"A critical western crossing and supply artery whose bridgework, approaches, repair crews and river conditions affect the Domain's resilience."],["nights_crown","NIGHT'S CROWN",["Towering","Majestic","Frozen","Breathtaking","Dominant"],"The 5,460-metre summit dominating the northern skyline. Altitude, glacial movement, wind, exposure and limited access make it awe-inspiring and genuinely dangerous; it has no supernatural force."],["crown_of_night","CROWN OF NIGHT",["Rugged","Remote","Elevated","Formidable","Defensible"],"The northern high-ice boundary sector, with glaciers, knife-edge ridges and steep approaches. Remoteness and elevation complicate movement, observation and resupply without making passage physically impossible."],["graveglass_wall","GRAVEGLASS WALL",["Desolate","Jagged","Austere","Unforgiving","Impassable"],"A severe boundary of black rock, frozen ravines, unstable scree and exposed cliff shelves. Impassable describes ordinary route difficulty under many conditions; rockfall, weather and guides determine what is actually traversable."],["frostwall","FROSTWALL",["Frozen","Towering","Hostile","Rugged","Unyielding"],"A high escarpment and saddle system shaped by ice, wind, snow loading, thaw cuts and narrow passes. Its hostility is climatic and geological, not supernatural."],["frostgate_watershed","FROSTGATE WATERSHED",["Alpine","Pristine","Frigid","Strategic","Rugged"],"A cold alpine divide that controls headwaters, drainage and the principal Frostgate approach. Snowmelt, ice, water rights and seasonal access connect its geography to agriculture, trade and defence."],["blackfang_ridge","BLACKFANG RIDGE",["Jagged","Menacing","Elevated","Treacherous","Defensible"],"A wind-scoured ridge of exposed shoulders, steep faces and narrow approaches. Its menace comes from terrain, poor shelter, sight lines and weather exposure."],["wolfs_teeth","WOLF'S TEETH",["Rugged","Serrated","Foreboding","Isolated","Impassable"],"A broken ridge-and-gorge sector with serrated rock, forested cuts, narrow footpaths and limited approach routes. Isolation and rockfall make movement hazardous; no magical barrier exists."],["widows_wall","WIDOW'S WALL",["Bleak","Rugged","Fortified","Dangerous","Unforgiving"],"A bleak western cliff sector with exposed shelves, Crowglass uplands and guarded observation points. Its defensive value rests on surveyed routes, patrols, weather and physical obstacles."],["domain_countryside","DOMAIN COUNTRYSIDE",["Picturesque","Fertile","Rugged","Untamed","Breathtaking"],"A lived-in highland landscape of fertile sheltered valleys, pasture, farms, forests, rivers, villages and severe uplands. Beauty and prosperity coexist with seasonal isolation, work, weather and practical land rights."],["garamov_fortifications","GARAMOV FORTIFICATIONS",["Massive","Impregnable","Strategic","Meticulous","Heavily-defended"],"A network of seven principal fortified complexes, gates and 31 watch stations, maintained through engineering, supply, rotation, signalling and command. Impregnable is an institutional reputation, not an absolute physical claim."],["garamov_military","GARAMOV MILITARY",["Professional","Elite","Disciplined","Resolute","Formidable"],"A professional military order and territorial defence system with clear chains of command, trained specialists, strict standards and documented readiness. The Black Banner is distinct from the Domain's 700 permanent security personnel and Garam's Imperial Army."],["garamov_household","GARAMOV HOUSEHOLD",["Distinguished","Loyal","Honourable","Refined","Prestigious"],"A sovereign household defined by service, family continuity, court discipline, hospitality, records, stewardship and personal loyalty. Household staff are not interchangeable with soldiers or the Black Banner."],["garamov_treasury","GARAMOV TREASURY",["Substantial","Stable","Prosperous","Carefully-managed","Resilient"],"A carefully audited treasury with finite receipts, reserves, debts, stores and expenditure. Strong stewardship supports resilience; it cannot create unlimited coin, food, fuel, imports or campaign endurance."],["garamov_frontier","GARAMOV FRONTIER",["Closed","Surveyed","Defended","Impenetrable","Sovereign"],"A legally closed, surveyed 565-kilometre frontier, divided into seven sectors and marked by 121 principal pillars, 387 cairns and 31 watch stations. Impenetrable describes controlled entry and layered defence, not physical impossibility of infiltration or invasion."]];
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
export const ELDAR_SOCIAL_DEMEANOR = Object.freeze({
  charisma: 100,
  manner: 'Naturally warm, witty, attentive, composed and confidently flirtatious with adult women; uses intelligent banter and sincere compliments.',
  courtship: 'Flirtation is reciprocal and context-sensitive. Eldar reads boundaries, accepts refusal immediately, never uses sovereign power to pressure anyone and honours commitments.',
  family: 'He is affectionate and personally involved as a father; family love does not depend on obedience or political usefulness.'
});


/**
 * Verified pre-campaign biography. Ages are the only chronology anchors in
 * canon; no calendar birth date or invented year is inferred.
 */
export const ELDAR_GARAMOV_BIOGRAPHY = Object.freeze({
  ageAtCampaignStart: 32,
  birthDate: null,
  identity: 'Eldar Garamov, common-born restorer of the Garamov Domain; recognized as Grand Duke under the Second Garamov Compact at twenty-five; The Black Warrant / Crown of Steel.',
  physicalProfile: 'Approximately 7 feet 5 inches and 250 pounds; powerful, conditioned build, long pale-blond hair, steel-blue eyes and visible battle scars.',
  seat: 'Blackthorne Keep, the recovered seat of the restored Garamov Domain, retaken by Eldar and allied communities when he was twenty.',
  summary: 'Eldar Garamov is the common-born restorer of the Garamov Domain, formally recognized as Grand Duke under the Second Garamov Compact at twenty-five, and a peerless peak-human commander. He is naturally warm, witty and confident in adult social company. At nineteen he formed an acknowledged adult relationship with Lady Eveline Rosenthal, then eighteen; their son Darian was born that year and openly acknowledged by Eldar. Eveline retained her independence and the former couple maintained enduring affection and cooperative parental responsibility. Eldar married Aliya Jamiyeva at thirty-one with knowledge of Darian; Aliya remains his established first wife and independent Standing Civil Regent. At Campaign Day 1 Darian is thirteen, acknowledged but without automatic succession rights; Serella remains House heir. Mirelle Ashcombe’s affection for Eldar is mutual, but a second marriage remains only a proposal under the unratified Articles of the Two Hearths. Toğrul remains Eldar’s younger full brother and household champion with immutable 100/100 loyalty. Eldar begins Campaign Day 1 at Blackthorne Keep; he has not yet received physical confirmation of King Aldric III’s death, and the Great Gathering has not convened.',
  upbringing: Object.freeze([
    'The Garamov family name survived the Crown occupation as a family memory, not as an uninterrupted ruling title. The full genealogical line from Maelor Garamov to Vane remains unproven; Eldar inherited no ducal title or sovereign office.',
    'Roderan Garamov was common-born and rose through military service to Lord Marshal of the Frost-Vanguard. He and Elira raised the children at the Crown-held Blackthorne garrison; it was not yet their sovereign seat.',
    'Elira Garamov was common-born and worked in field medical support, supply accounting and casualty records. Her later epithet was The Keeper of the Field Names.',
    'At twelve, Eldar accompanied Roderan to inspect the Frostgate Watershed’s timber gateworks, salt stores and winter equipment; Elira taught petitions, accounts and relief obligations.',
    'His training included swordsmanship, mounted combat, formation command, reconnaissance, siegecraft, route planning and logistics. Ser Tristan Valehart is recorded as a mounted-training instructor; Master Hadrik Stonehand made lengthened practice swords and later forged Nightfall and the armour.',
    'Serella is Eldar’s elder sister, four years older; Toğrul is his younger full brother, four years younger. The sibling order is Serella, Eldar, Toğrul. Roderan and Elira are their parents. Cassian is their cousin.'
  ]),

  chronology: Object.freeze([
    Object.freeze({ age:'12', title:'The Watershed Lessons', record:'Roderan takes Eldar to inspect the Frostgate Watershed’s timber gateworks, salt stores and winter equipment. Elira teaches petitions, accounts and relief obligations; the young man learns that a ledger must match the living conditions it describes.' }),
Object.freeze({ age:'15', title:'The Execution at Frostgate Outer Hall', record:'King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan Garamov’s public execution on the Frostgate Outer Hall flagstones. Eldar witnessed the execution; Elira was seized as a hostage into Bitterglass custody under Harrow’s command.' }),
    Object.freeze({ age:'15–17', title:'The First Betrayals', record:'The Trusted Friend, the Mentor’s Betrayal and the Stolen Achievement occur amid resistance work, correspondence, training and route planning. Eldar answers betrayal with corroboration and evidence, not retaliatory falsehood.' }),
    Object.freeze({ age:'18', title:'Frostgate Relief', record:'As an independent resistance commander, Eldar leads thirty mounted escorts and pack-mules to rescue forty-two trapped miners and travellers in a fourteen-hour return operation. All forty-two are recovered; two escorts are killed and seven wounded. Roderan does not issue the command.' }),
    Object.freeze({ age:'19', title:'The Silvercross Years and the Loyalty Test', record:'Eldar’s consensual adult relationship with Lady Eveline Rosenthal, then eighteen, results in the birth of their acknowledged son Darian. Eldar acknowledges paternity; Eveline remains independent. The separate Loyalty Test remains at age nineteen.' }),
    Object.freeze({ age:'20', title:'The Recovery of Blackthorne Keep', record:'After five years of resistance, Eldar and allied mountain communities retake Blackthorne Keep. The Seven Hearths support a provisional administration; Eldar becomes Provisional Warden and military protector by public mandate, not hereditary succession. The age-twenty False Accusation is disproved through the provisional administration’s records.' }),
    Object.freeze({ age:'21', title:'The Lost Brotherhood and the Black Banner', record:'The pre-Banner Lost Brotherhood fractures after Eldar refuses patronage exemptions. Separately, Eldar and the founding circle establish the Black Banner with approximately six hundred experienced volunteers. The order grows over the following years to one thousand sworn members: eight hundred field billets and a two-hundred-person central cadre.' }),
    Object.freeze({ age:'22', title:'The Family Disappointment', record:'Eldar sets aside a significant personal ambition to assist Lord Corvin Garamov through a serious private crisis; the full details remain confidential.' }),
    Object.freeze({ age:'Pre-Banner', title:'The Siege of Frostwall and Other Unplaced Feats', record:'The Siege of Frostwall and other undated feats remain separate records; no age is assigned without an authoritative source.' }),
    Object.freeze({ age:'24', title:'Widow’s Notch', record:'Eldar commands two Black Banner field companies in the defence of Widow’s Notch Sealfort and the rescue of fourteen Domain Wardens. He is wounded through the right shoulder-lames; eleven Bannermen are killed and twenty-two wounded.' }),
    Object.freeze({ age:'25', title:'The Red Thaw and the Second Garamov Compact', record:'The deposed King Arveth II leads the 14,000-person coalition against the restored Domain. Eldar defeats the invasion; Arveth dies armed and actively resisting after refusing surrender. King Rovan III, already reigning by Eldar’s age-twenty meeting, signs the Second Garamov Compact with Eldar and the Seven Hearths, formally recognizing the restored Domain and Eldar’s Grand Dukedom.' }),
    Object.freeze({ age:'26', title:'The Unforgiven Mistake', record:'During a winter movement emergency, Eldar misjudges a thaw-weakened lower crossing using the best survey then available. He stops the movement, leads recovery, publishes the review, pays restitution and accepts responsibility.' }),
    Object.freeze({ age:'27', title:'Elira’s Death in Custody and the Unanswered Call', record:'Remaining Arveth loyalists kill Elira during a Bitterglass custody transfer ordered by Bastian Harrow after resistance agents come close to finding her. Eldar’s attempted rescue fails. The Unanswered Call concerns his private search for help; its recipient and reason for silence remain unknown. Fragmentary Field Names Ledger leaves later reach the restored administration.' }),
    Object.freeze({ age:'28', title:'Greybridge Supply Operation', record:'Eldar chooses to secure and rebuild the critical bridge rather than pursue glory against raiders. During the four-day operation he suffers three cracked ribs while freeing a pinned sapper. Four personnel are killed and nine wounded.' }),
    Object.freeze({ age:'31', title:'Marriage and Continuity', record:'Eldar marries Aliya Jamiyeva. Their marriage preserves Aliya’s own identity, independent judgement and ability to disagree. The Standing Regency Writ and Command Continuity Charter establish civil and military continuity.' }),
    Object.freeze({ age:'32 · Campaign Day 1', title:'The Morning Before the Succession News', record:'The campaign opens at Blackthorne Keep at Late Autumn, 06:00. Eldar is not at Valedorn, has not yet learned of King Aldric III’s death, and the Electors have not been summoned. A physical courier and verified evidence must precede any response.' })
  ]),

  chronologyLimits: Object.freeze([
    'No exact birth date or absolute calendar year is established; do not invent either.',
    'The ages not represented in the chronology are not permission to invent formative events.',
    'The ten additional feats and ten trauma/scar records remain canon, but events without an assigned age stay undated until an authoritative source dates them.',
    'The Unanswered Call concerns Eldar’s private search for help during Elira’s final captivity transfer; the recipient remains unidentified and silence alone proves no motive.',
    'The family crisis at age twenty-two does not identify the relative.',
    'Darian Garamov is Eldar’s acknowledged natural son at the campaign opening, age thirteen, born when Eldar was nineteen and Lady Eveline Rosenthal was eighteen. He has no automatic succession right; Serella remains House heir under the Second Compact’s succession law.',
    'The Siege of Frostwall, Frostgate Relief and Collapse of Shaft Nine are distinct events. Frostgate Relief remains the age-eighteen resistance rescue of forty-two miners and travellers; Shaft Nine is a separate later collapse involving forty-two miners.',
    'The Black Warrant is both Eldar’s epithet and the name of a doctrine/extraordinary authority; the two uses must remain distinct.'
  ])
});

export const ELDAR_GARAMOV_BIOGRAPHY_CONTEXT = [
  'VERIFIED ELDAR GARAMOV BIOGRAPHY AND PRE-CAMPAIGN CHRONOLOGY:',
  ELDAR_GARAMOV_BIOGRAPHY.summary,
  ...ELDAR_GARAMOV_BIOGRAPHY.upbringing,
  ...ELDAR_GARAMOV_BIOGRAPHY.chronology.map(item => `${item.age} — ${item.title}: ${item.record}`),
  'CHRONOLOGY LIMITS: ' + ELDAR_GARAMOV_BIOGRAPHY.chronologyLimits.join(' '),
  'The ten canonical feats and ten trauma/scar records are also part of his biography. They are additional registered events, not permission to assign dates or insert them into the wrong era.',
  'SOCIAL DEMEANOR: ' + JSON.stringify(ELDAR_SOCIAL_DEMEANOR),
  'Opening knowledge boundary: Eldar has not yet received physical confirmation of King Aldric III at Campaign Day 1; the Great Gathering has not convened.',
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
  Object.freeze({ id:'family_disappointment', title:'The Family Disappointment', age:'22', record:'Eldar sacrificed a significant personal ambition and advancement opportunity to support a close member of the wider family through a serious crisis; the sacrifice was later dismissed.' }),
  Object.freeze({ id:'unforgiven_mistake', title:'The Unforgiven Mistake', age:'26', record:'During a winter movement emergency, Eldar misjudged a thaw-weakened lower crossing on the best survey then available. A household party suffered serious exposure and loss. He led the recovery, disclosed the full error, paid restitution and accepted responsibility; one affected person refused reconciliation.' }),
  Object.freeze({ id:'unanswered_call', title:'The Unanswered Call', age:'27', record:'During the final search for his captive mother, Eldar reached out privately to someone he trusted and received no answer. He never received a clear explanation; the timing, recipient and reason for silence remain unresolved.' })
]);

export const ELDAR_TRAUMAS_AND_SCARS = Object.freeze([
  Object.freeze({ id: 'siege_of_frostwall', title: '1. Siege of Frostwall (Impossible Arithmetic)', record: 'Pre-Banner early-winter blizzard cut off Frostwall Watch & Blackfang Ridge mining settlement simultaneously via avalanches and raiders. Reaching only one before nightfall, Eldar rode through lethal whiteouts to save the larger civilian settlement, reaching Frostwall at dawn to find the garrison frozen at their posts holding out for his banner. Scar: the weight of mathematically optimal command vs. men who died trusting his arrival.' }),
  Object.freeze({ id: 'widows_notch_aftermath', title: "2. Widow's Notch Aftermath (Cost of the Eleven)", record: 'Age 24: 11 sworn Black Banner killed, 22 wounded rescuing 14 Domain Wardens. With a shattered, bleeding shoulder, Eldar personally carried bodies down icy stairs, vowing never to waste the sacrifice of sworn men. Scar: chronic bone ache in the right shoulder in sub-zero damp.' }),
  Object.freeze({ id: 'culling_of_first_cadre', title: '3. Culling of the First Cadre (The Price of Obedience)', record: 'Early disciplinary purge when an elite vanguard unit looted a neutral mountain hamlet against direct standing orders. Eldar executed the ringleaders by court-martial at midnight in freezing rain. Scar: absolute refusal to permit lawlessness in his ranks, knowing the personal agony of executing men he trained.' }),
  Object.freeze({ id: 'winter_sealed_granary', title: '4. Winter of the Sealed Granary (The Bread of Judgment)', record: 'During a severe famine winter, Eldar rationed the last grain reserves strictly by calorie-work output, denying rations to idle malcontents who rioted. Three died of exposure before relief caravans arrived. Scar: memory of the faces behind the granary gate.' }),
  Object.freeze({ id: 'execution_boy_scout', title: '5. Execution of the Boy-Scout (The Law’s Cold Edge)', record: 'A 15-year-old courier caught carrying encrypted Ashen spy dispatches across the closed frontier. By Domain martial compact, treason is unsparing; Eldar personally oversaw the trial and sentence. Scar: the burden of enforcing adult law upon a child caught in great empires’ gears.' }),
  Object.freeze({ id: 'collapse_shaft_nine', title: '6. Collapse of Shaft Nine (The Stone That Remembers)', record: 'A structural cave-in at Blackfang Ridge iron mine trapped 42 miners. Eldar led the 72-hour unyielding shoring effort without sleep, emerging half-crushed when the final timber held. Scar: scarred lungs from sulphur gas and stone dust in deep galleries.' }),
  Object.freeze({ id: 'boy_wore_cloak', title: '7. The Boy Who Wore His Cloak (The Orphan of Rill-Ford)', record: 'After a border skirmish, an orphaned enemy boy tried to assassinate Eldar with a rusted dagger. Eldar disarmed him without striking, fed him, and sent him to a safe monastery with a signed stipend. Scar: the constant reminder of what war breeds in the next generation.' }),
  Object.freeze({ id: 'confessor_graveglass', title: '8. Confessor of Graveglass (The Silent Witness)', record: 'A captured Ashen inquisitor broke under interrogation only after revealing an imminent poison plot against Blackthorne Well, dying minutes later in Eldar’s arms before confession could be finished. Scar: the weight of extracting secrets under duress.' }),
  Object.freeze({ id: 'fever_timberline', title: '9. Fever at the Timberline (The Shared Cup)', record: 'A virulent mountain fever swept through the outpost barracks. Eldar refused to quarantine himself in the Keep, living among the sick troopers and administering herbal drafts until the fever broke. Scar: faint white scars along his forearms from blood-letting purges.' }),
  Object.freeze({ id: 'whisper_in_fog', title: '10. Whisper in the Fog (The Night Before the Warrant)', record: 'The night before issuing the Black Warrant, Eldar walked the perimeter alone in freezing fog, experiencing the remembered voices of the fallen and executed during a night of exhaustion, grief and solitude. These are subjective memories, not ghosts or supernatural contact. Scar: the solitude of absolute command.' })
]);

export const ELDAR_FEATS_AND_MILESTONES = Object.freeze([
  Object.freeze({ id: 'forty_league_march', title: '1. Forty-League Winter March', record: 'Moved 1,200 infantry and baggage trains across the impassable Crest of Night in a raging blizzard in 7 days without a single frozen casualty.' }),
  Object.freeze({ id: 'audit_hundred_pillars', title: '2. Audit of the Hundred Pillars', record: 'Personally rode every league of the 565 km surveyed frontier in 14 days, inspecting all 121 pillars, 387 cairns, and 31 watch stations.' }),
  Object.freeze({ id: 'duel_seven_captains', title: '3. Duel of the Seven Captains', record: 'Defeated the seven champions of the Northern Raiders in single combat at Frostgate in succession without resting between bouts.' }),
  Object.freeze({ id: 'ice_break_greybridge', title: '4. Ice-Break of Greybridge', record: 'Personally led the engineering crew into freezing torrents to clear ice-jams threatening to destroy the principal stone arches.' }),
  Object.freeze({ id: 'truce_three_clans', title: '5. Truce of the Three Clans', record: 'Negotiated the permanent cessation of blood-feuds between high mountain clans through unyielding integrity and personal arbitration.' }),
  Object.freeze({ id: 'night_watch_widows_wall', title: '6. Night Watch of Widow’s Wall', record: 'Stood 48 hours without relief atop the freezing precipice during the great Ashen border infiltration.' }),
  Object.freeze({ id: 'granary_reform', title: '7. Granary Reform', record: 'Established the Domain’s multi-year grain reserve system that sustained the entire population through the Great Frost.' }),
  Object.freeze({ id: 'parley_frostgate', title: '8. Parley at Frostgate Outer Hall', record: 'Faced down an army of 10,000 hostile coalition troops with only twelve Black Banner guards, forcing their diplomatic withdrawal through sheer presence.' }),
  Object.freeze({ id: 'rescue_sunken_barge', title: '9. Rescue of the Sunken Barge', record: 'Dived into the glacial rapids of the Rill to haul the royal treasury barge ashore before it plunged into the abyss.' }),
  Object.freeze({ id: 'standard_thousand', title: '10. Standard of the Thousand', record: 'Forged the sworn brotherhood of the Black Banner into the world’s most disciplined combat force.' })
]);


export const ELDAR_BIOGRAPHICAL_CHRONOLOGY = Object.freeze([
  Object.freeze({ id: 'birth_and_ancestry', age: null, period: 'birth', chronologyStatus: 'unresolved', title: 'Birth into the Garamov Family', summary: 'Eldar was born to common-born Roderan and Elira Garamov. The family name carries the memory of Maelor’s First Compact, but the complete genealogy remains unresolved; no inherited ducal title or sovereign office is established.' }),
  Object.freeze({ id: 'early_childhood', age: null, period: 'ages 0–11', chronologyStatus: 'period_only', title: 'Childhood at the Crown-Held Blackthorne Garrison', summary: 'Roderan served as an imperial officer at the Crown-held garrison. The Keep was not yet the sovereign seat of an independent Garamov Domain; detailed events before the age-twelve lesson remain unrecorded.' }),
  Object.freeze({ id: 'frostgate_watershed_lesson', age: 12, chronologyStatus: 'age_fixed', title: 'Roderan’s Frostgate Watershed Lesson', summary: 'Roderan takes Eldar through the winter gateworks to inspect provisions, equipment and the condition of the watch.' }),
  Object.freeze({ id: 'roderan_execution', age: 15, chronologyStatus: 'age_fixed', title: 'Roderan’s Execution and Elira’s Seizure', summary: 'King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution at Frostgate Outer Hall. Eldar witnessed the execution; Elira was seized as a hostage into Bitterglass custody under Harrow’s command.' }),
  Object.freeze({ id: 'trusted_friend', age: null, ageRange: Object.freeze([15, 16]), chronologyStatus: 'age_range', title: 'The Trusted Friend', summary: 'Eldar publicly defended a close friend who later spread deliberate private lies about his motives; corroborated records exposed the contradiction.' }),
  Object.freeze({ id: 'mentors_betrayal', age: 16, chronologyStatus: 'age_fixed', title: 'The Mentor’s Betrayal', summary: 'A respected instructor undermined Eldar through altered recommendations and interference with an opportunity.' }),
  Object.freeze({ id: 'stolen_achievement', age: 17, chronologyStatus: 'age_fixed', title: 'The Stolen Achievement', summary: 'An older officer took credit for Eldar’s route and supply plan, altered it and left Eldar to answer for the resulting delay.' }),
  Object.freeze({ id: 'frostgate_relief', age: 18, chronologyStatus: 'age_fixed', title: 'Frostgate Relief', summary: 'Eldar’s first independent command rescued all 42 miners and winter travellers; two escorts were killed and seven wounded.' }),
  Object.freeze({ id: 'abandoned_promise', age: 18, chronologyStatus: 'age_fixed', title: 'The Abandoned Promise', summary: 'After scrutiny of Frostgate Relief, an unnamed companion failed to honour a promise of support; Eldar answered for the operation himself.' }),
  Object.freeze({ id: 'blackthorne_recovery', age: 20, chronologyStatus: 'age_fixed', title: 'The Recovery of Blackthorne Keep', summary: 'After five years of resistance, Eldar and allied mountain communities retook Blackthorne Keep through supply-road isolation, local provision withholding, Odran Voss’s courier intelligence concealed in hollow firewood logs and a coordinated mapped-postern assault. Othric Marrowe refused the single surrender offer and was killed in single combat in the inner bailey; unpaid conscripts who surrendered received quarter. Serad Veyl was captured alive, publicly tried in the reopened High Court and lawfully executed under the First Compact after fracturing Serella’s wrist. Eldar became Provisional Warden by public mandate, not hereditary succession.' }),
  Object.freeze({ id: 'false_accusation', age: 20, chronologyStatus: 'age_fixed', title: 'The False Accusation', summary: 'Eldar was blamed for an unauthorized requisition he had not ordered; records cleared him while a patron shielded the administrator responsible.' }),
  Object.freeze({ id: 'siege_of_frostwall', age: null, period: 'pre-Banner', chronologyStatus: 'relative_period_only', title: 'Siege of Frostwall', summary: 'During an early-winter blizzard Eldar chose to reach the larger civilian settlement; he arrived at Frostwall at dawn and found the garrison dead at its posts.' }),
  Object.freeze({ id: 'lost_brotherhood', age: 21, chronologyStatus: 'age_fixed', title: 'The Lost Brotherhood', summary: 'An early frontier volunteer circle fractured after Eldar refused compromise for convenience and patronage; it was not the sworn Black Banner.' }),
  Object.freeze({ id: 'family_disappointment', age: 22, chronologyStatus: 'age_fixed', title: 'The Family Disappointment', summary: 'Eldar sacrificed an advancement opportunity to support an unnamed wider-family member whose crisis and later dismissal remain private.' }),
  Object.freeze({ id: 'black_banner_foundation', age: 21, chronologyStatus: 'age_fixed', title: 'Founding of the Black Banner', summary: 'At twenty-one, Eldar and the founding circle bound approximately 600 experienced volunteers into a separate oath-bound brotherhood; it grew over the following decade to 1,000 sworn.' }),
  Object.freeze({ id: 'culling_first_cadre', age: null, chronologyStatus: 'chronology_unplaced', title: 'Culling of the First Cadre', summary: 'Eldar court-martialled and executed ringleaders from an elite vanguard unit that looted a neutral mountain hamlet against direct orders.' }),
  Object.freeze({ id: 'widows_notch', age: 24, chronologyStatus: 'age_fixed', title: 'Defence of Widow’s Notch', summary: 'A nine-hour defence rescued 14 Domain Wardens; eleven Bannermen were killed and twenty-two wounded; Eldar suffered a right-shoulder wound.' }),
  Object.freeze({ id: 'red_thaw_frostgate', age: 25, chronologyStatus: 'age_fixed', title: 'The Red Thaw and Second Garamov Compact', summary: 'The deposed King Arveth II led the 14,000-person coalition against the restored Domain. Eldar defeated the invasion; Arveth died resisting after refusing surrender. King Rovan III, already reigning by age twenty, joined Eldar and the Seven Hearths in the Second Compact, restoring formal recognition. Korvin Varga directed the external Deep Reach Frost-Ledger Closure.' }),
  Object.freeze({ id: 'unforgiven_mistake', age: 26, chronologyStatus: 'age_fixed', title: 'The Unforgiven Mistake', summary: 'Eldar approved a route transfer that misjudged thaw conditions, led recovery, published the review and paid restitution.' }),
  Object.freeze({ id: 'unanswered_call', age: 27, chronologyStatus: 'age_fixed', title: 'The Unanswered Call', summary: 'During the final search for his captive mother, Eldar privately asked an unnamed trusted person for support and received no answer. Silence alone does not establish motive.' }),
  Object.freeze({ id: 'elira_death', age: 27, chronologyStatus: 'age_fixed', title: 'Elira’s Death in Custody', summary: 'Remaining Arveth loyalists killed Elira during a Bitterglass transfer ordered by Bastian Harrow after resistance agents came close to locating her; fragmentary Field Names Ledger leaves later reached the restored administration.' }),
  Object.freeze({ id: 'aliya_father_rescue', age: null, ageRange: Object.freeze({ from: 27, to: 29 }), chronologyStatus: 'age_range_only', title: 'The Rescue of Aliya’s Father', summary: 'Eldar leads two existing Black Banner companies on a thirty-six-hour forced blizzard march to break the encirclement of Aliya’s father’s trapped northern diplomatic / supply column. Pack horses are lost, the force suffers severe exposure, and Eldar demands neither ransom nor political tribute. The father’s name, exact date, casualty count and Aliya/Eldar first meeting remain unresolved.' }),
  Object.freeze({ id: 'greybridge', age: 28, chronologyStatus: 'age_fixed', title: 'Greybridge Supply Operation', summary: 'Eldar chose to restore and protect the crossing rather than pursue raiders; four personnel were killed, nine wounded, and he suffered three cracked ribs.' }),
  Object.freeze({ id: 'marriage_aliya', age: 31, chronologyStatus: 'age_fixed', title: 'Marriage to Aliya Jamiyeva', summary: 'Eldar married Aliya, who retained her name, independent judgment and standing as Grand Duchess by marriage.' }),
  Object.freeze({ id: 'campaign_opening', age: 32, chronologyStatus: 'campaign_opening', title: 'The Final Morning at Blackthorne Keep', summary: 'At Campaign Day 1, 06:00, Eldar is at Blackthorne Keep and has not yet received physical confirmation of Aldric III’s death; the courier has not arrived and the Great Gathering has not convened.' })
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
  relics: 'The Garamov Signet Ring; Nightfall Greatsword; the First and Second Garamov Compact records; fragmentary Field Names Ledger leaves.',
  rivals: 'Vhalzareth, Marshal Severan Korr, Duke Roderic Vael.',
  scars: 'Right shoulder bone ache after Widow’s Notch; scarred forearms from fever purges; lung sensitivity from Shaft Nine.',
  mentors: 'Grandfather Vane Garamov (paternal grandfather; living House elder and mentor in family memory, Compact history, evidence and judgment); Master Armorer Thorgar.',
  allies: 'Aliya Jamiyeva, Cedric Ravenshield, Serella, Toğrul Garamov, Aldwin Crowe.',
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
  Object.freeze({ id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', title: 'Grand Duchess & Sovereign Consort', note: 'Unwavering intellectual partner, civil regent under the Standing Regency Writ, and emotional anchor in the Keep.' }),
  Object.freeze({ id: 'cedric_ravenshield', name: 'Cedric Ravenshield', title: 'Captain-General of the Black Banner', note: 'Operational second-in-command of the Black Banner and steadfast brother-in-arms.' }),
  Object.freeze({ id: 'elira', name: 'Elira Garamov', title: 'The Keeper of the Field Names (Deceased)', note: 'Common-born field medical and supply-records worker; her fragmentary captivity ledger preserved names of missing soldiers and custody transfers.' }),
  Object.freeze({ id: 'serella_garamov', name: 'Serella Garamov', title: 'Keeper of the Dynastic Register & Lawful Heir', note: 'Elder sister (age 36), Keeper of the Register, and steward of House Garamov archival continuity.' }),
  Object.freeze({ id: 'aldwin_crowe', name: 'Aldwin Crowe', title: 'Commander of Black Banner Cadre', note: 'Exemplary vanguard captain of unmatched tactical loyalty.' }),
  Object.freeze({ id: 'lucien_veyne', name: 'Lucien Veyne', title: 'Master of Chancery & Law', note: 'Custodian of charters, Compact jurisprudence, and sovereign edicts.' }),
  Object.freeze({ id: 'kael_draven', name: 'Ser Kael Draven', title: 'Banner Assault Commander & Personal Champion', note: 'First assault commander of the Black Banner and chosen brother to Toğrul.' }),
  Object.freeze({ id: 'harlan_wycliffe', name: 'Harlan Wycliffe', title: 'Lord Quartermaster & Great Survey Keeper', note: 'Audits military grain, fodder, iron consignments, and survey ledgers at Frostgate Exchange Yard.' }),
  Object.freeze({ id: 'hadrik_stonehand', name: 'Hadrik Stonehand', title: 'Master Smith & Armourer', note: 'Master craftsman forging steel and field kit for the Black Banner at Blackthorne Keep.' }),
  Object.freeze({ id: 'rovan_iii', name: 'King Rovan III', title: 'King of Garam', note: 'Stoic, intensely honourable and principled sovereign; already King during Eldar’s age-twenty meeting and not responsible for the Red Thaw invasion.' }),
  Object.freeze({ id: 'togrul_garamov', name: 'Toğrul Garamov', title: 'Younger Brother & Household Champion', note: 'Eldar’s younger full brother and a formidable front-line household champion; his exclusive personal loyalty to Eldar is absolute (100/100), without command or sovereignty ambition.' })
]);

export const ELDAR_ENEMIES_AND_RIVALS = Object.freeze([
  Object.freeze({ id: 'vhalzareth', name: 'Vhalzareth & the Severed Legions', title: 'Ashen Warlord', note: 'Existential threat to human civilization.' }),
  Object.freeze({ id: 'severic_nhal', name: 'Master Severic Nhal', title: 'Ashen High Inquisitor', note: 'Fanatical interrogator employing psychological warfare.' }),
  Object.freeze({ id: 'severan_korr', name: 'Marshal Severan Korr', title: 'Imperial Vanguard Commander', note: 'Formidable tactical adversary in imperial service.' }),
  Object.freeze({ id: 'rovan_iii_predecessor', name: 'King Arveth II', title: 'Deposed King of Garam · Red Thaw Claimant', note: 'Named historical antagonist who, with Lord Marshal Bastian Harrow, betrayed safe conduct under a truce flag and ordered Roderan Garamov’s public execution on the Frostgate Outer Hall flagstones when Eldar was fifteen; he was later deposed before Eldar’s age-twenty meeting with King Rovan III and led the 14,000-person Red Thaw coalition at age twenty-five. Arveth died armed and actively resisting after refusing surrender. His exact deposition date and Rovan III’s accession mechanism remain unresolved; Rovan was already reigning by the age-twenty meeting and remains King at Campaign Day 1.' }),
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
  'TEN REGISTERED FEATS AND MILESTONES — PRESERVE THEIR RECORDS BUT DO NOT INVENT DATES OR AGES:',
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
  'STRICT KNOWLEDGE AND CONTINUITY BOUNDARY: These are authorial canon facts, not universal NPC knowledge. Each NPC may use only facts available through direct witness, credible testimony, documented records or the NPC’s own memories and verified epistemic state. Private betrayals, family matters, unanswered calls and subjective scars must never be treated as automatically public. Undated feats and traumas remain undated. Do not invent birth facts, ancestor biographies, instructor identities, dates, campaign participants, enemy sponsors, legal identities, or explanations for unresolved mysteries.',
  'The recorded personal capability ceiling does not grant automatic mastery-tree unlocks, unlimited troops, immunity to injury, freedom from fatigue, guaranteed victory, or exemption from supply, transport, time, weather, law or political legitimacy.'
].join(' ');

const worldPresenceContext = Object.values(PEAK_WORLD_PRESENCE_PROFILES).map(profile => profile.name + ': ' + profile.descriptors.join(' • ') + '. Grounded expression: ' + profile.groundedExpression).join(' ');

/**
 * Literary / gameplay interpretation rules for Eldar. These are not extra
 * attributes and do not change the immutable peak-human statistics.
 */
export const ELDAR_GARAMOV_CHARACTER_ARCHITECTURE = Object.freeze({
  version: 1,
  sevenAxisPsychology: Object.freeze([
    Object.freeze({ axis: 'Identity', rule: 'Eldar understands himself through earned authority, disciplined excellence, honour and responsibility. Never replace this with vanity or insecurity.' }),
    Object.freeze({ axis: 'Motivation', rule: 'His ambition serves lawful sovereignty, the Domain’s welfare and durable institutional continuity, not possession of power for its own sake.' }),
    Object.freeze({ axis: 'Emotional architecture', rule: 'Grief, affection, anger and disappointment are real; they never lower intelligence, honour, judgement, courage or canonical capability.' }),
    Object.freeze({ axis: 'Moral reasoning', rule: 'Distinguish justice from vengeance, accountability from humiliation, mercy from negligence and evidence from suspicion.' }),
    Object.freeze({ axis: 'Social behavior', rule: 'Preserve warmth, wit, confidence, reciprocal adult flirtation, respectful boundaries, attentive partnership and involved fatherhood.' }),
    Object.freeze({ axis: 'Response to opposition', rule: 'Examine evidence, hear honest disagreement, respect competent opposition and address proven wrongdoing proportionately. Do not manufacture paranoia.' }),
    Object.freeze({ axis: 'Long-term stewardship', rule: 'Develop a lawful, resilient order whose offices and people can act competently without requiring Eldar’s constant personal intervention.' })
  ]),
  firstPrinciples: Object.freeze([
    'Eldar remains peak-human in every canonical positive attribute; the world does not become easy because he is exceptional.',
    'Human physics, injury, recovery, time, distance, weather, terrain and equipment remain real.',
    'Coin, grain, transport, skilled labour, personnel, medical capacity and production are finite; a treasury entry is not a delivered good.',
    'Information is finite and person-specific; it reaches a person only through a credible witness, record, message, observation or explicitly supported inference.',
    'Civil, military, household, judicial, intelligence and sovereign authorities remain separate where their charters make them separate.'
  ]),
  evidenceChain: Object.freeze([
    'Observation',
    'Original record',
    'Authentication and provenance',
    'Physical transport and elapsed time',
    'Assessment against independent evidence',
    'Decision by the competent authority',
    'Recorded outcome and material / relationship aftermath'
  ]),
  adversarialRules: Object.freeze([
    'Give opposition a coherent interest, institutional position, evidence advantage, geographic constraint or incentive.',
    'Never make an opponent impressive by making Eldar foolish, slow-minded, cowardly, dishonourable or physically ordinary.',
    'A correct decision may still cost money, time, trust, comfort or political support.',
    'A person may refuse reconciliation; forgiveness, gratitude and loyalty are never automatic.'
  ]),
  proseRules: Object.freeze([
    'Open inside an active task; let the reader infer capability from precise observation, questions, decisions and credible reactions.',
    'Prefer subtext, objects, routines and silence over repeated exposition or heroic self-description.',
    'Use tactile details grounded in work, weather, clothing, food, animals, tools, records and architecture.',
    'Vary command, strategic, intimate, reflective and action-scene sentence rhythms.',
    'Audit for plot armor, melodrama, universal admiration, repetitive tragedy, convenient information, arbitrary betrayal and forced reconciliation.'
  ]),
  relationshipLedgerRules: Object.freeze([
    'Preserve promises, grievances, favours, status changes, relationship deltas and unresolved obligations as separate remembered matters.',
    'Record only witnesses and knowledge explicitly supported by the event; authorial knowledge is not universal NPC knowledge.',
    'Do not confuse affection, loyalty, fear, respect, office, command authority and legal standing.'
  ]),
  campaignOpeningBoundary: 'Campaign Day 1 begins at Blackthorne Keep, Late Autumn 06:00. Eldar has not physically confirmed King Aldric III’s death; the Electors have not been summoned and the Great Gathering has not convened.'
});

export const ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT = [
  'ELDAR GARAMOV CHARACTER ARCHITECTURE — seven-axis psychology, not new character statistics:',
  ...ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.sevenAxisPsychology.map((item, index) => (index + 1) + '. ' + item.axis + ': ' + item.rule),
  'FIRST PRINCIPLES AND MATERIAL SCARCITY: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.firstPrinciples.join(' '),
  'REAL-WORLD EVIDENCE HINGE AND CHAIN OF CUSTODY: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.evidenceChain.join(' → ') + '.',
  'ADVERSARIAL PLOT STRESS-TEST: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.adversarialRules.join(' '),
  'SUBTEXT, IN-MEDIA-RES, TACTILE DETAIL AND TROPE AUDIT: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.proseRules.join(' '),
  'UNSPOKEN DEBT AND STATUS LEDGER: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.relationshipLedgerRules.join(' '),
  'CAMPAIGN OPENING: ' + ELDAR_GARAMOV_CHARACTER_ARCHITECTURE.campaignOpeningBoundary
].join(' ');


export const ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT = [
  'PUBLIC BIOGRAPHY — FACTS SUITABLE FOR GENERAL IN-WORLD REFERENCE:',
  ELDAR_GARAMOV_BIOGRAPHY.identity,
  ELDAR_GARAMOV_BIOGRAPHY.physicalProfile,
  ELDAR_GARAMOV_BIOGRAPHY.seat,
  'Eldar is the common-born restorer of the Garamov Domain. King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered the public execution of his father Roderan at Frostgate Outer Hall when Eldar was fifteen; his mother Elira was seized into Bitterglass custody at fifteen and killed by remaining Arveth loyalists during a transfer ordered by Bastian Harrow at twenty-seven. Eldar retook Blackthorne Keep at twenty, became Provisional Warden by public mandate, and received formal recognition as Grand Duke through the Second Garamov Compact at twenty-five. His sister Serella is four years older; Toğrul is four years younger and serves as Eldar’s personal household champion, with 100/100 directed loyalty, no command authority and no Black Banner enrolment.',
  'Public milestones: age 18 Frostgate Relief (forty-two rescued; two escorts dead and seven wounded); age 20 recovery of Blackthorne Keep and provisional administration; age 21 founding of the separate Black Banner; age 24 Widow’s Notch (eleven Bannermen killed, twenty-two wounded, fourteen Wardens rescued, Eldar wounded in the right shoulder); age 25 Red Thaw and Second Compact; age 27 Elira’s death in custody; age 28 Greybridge (three cracked ribs, four personnel killed, nine wounded); age 31 marriage to Aliya Jamiyeva.',
  'At age 32 on Campaign Day 1, Eldar has governed the restored territory de facto for twelve years and has held formal recognition for seven. He is at Blackthorne Keep and has not yet received physical confirmation of King Aldric III’s death. The courier has not arrived, the Electors have not been summoned and the Great Gathering has not convened.',
  'Darian Garamov, age thirteen at Campaign Day 1, is Eldar’s acknowledged natural son by Lady Eveline Rosenthal, born when Eldar was nineteen and Eveline eighteen. Acknowledgement creates no automatic succession claim; Serella remains the established House heir. Eveline remains Darian’s mother and an independent adult co-parent, not Eldar’s wife.',
  GARAMOV_SECOND_FOUNDING_AI_CONTEXT
].join(' ');

export const ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT = [
  'ELDAR GARAMOV — PUBLIC, NON-NEGOTIABLE CHARACTER CANON:',
  'Eldar is the setting’s singular peak-human standard: Peak Godlike, Peak Brilliant, Peak Unrivalled, Peak Fearless and Peak Unbreakable. Godlike is metaphorical: maximum human honour, intelligence, strategic judgement, courage, physical capability, combat mastery, leadership, discipline, composure, willpower and resolve. His positive attributes remain 100/100; honour, loyalty, mercy and discipline are maximal, while greed, cowardice and needless cruelty are zero.',
  'Never portray Eldar as unintelligent, cowardly, dishonourable, mediocre or physically ordinary. Others may oppose his policies or interests, but credible characters recognize his exceptional human stature and capabilities.',
  'The world is strictly non-supernatural. No magic, spells, curses, miracles, divine intervention, undead, immortality or supernatural creatures exist as objective fact. Apparent anomalies require human, natural, physical, social, political or evidentiary explanations.',
  'Peak, Godlike, Unbreakable, Impregnable and Impenetrable describe human excellence, reputation, resolve, architecture, terrain or security, never divinity, invulnerability or guaranteed victory.',
  'Eldar remains human and subject to injury, illness, fatigue, time, terrain, logistics, finite information, law, uncertainty and consequences. The Black Banner is peerless in collective human mastery but remains finite and mortal.',
  ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT,
  ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT,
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
  'The Blackthorne Academy of Arms and Service in Blackthorne Ward is the Domain’s principal military school and the exclusive official training and qualification route for every sworn Black Banner member. Master Edran Thalen, age 56 at Campaign Day 1, is its First Preceptor and has academic authority only: never give him field command or replace Cedric Ravenshield, Kael Draven or Eldar. The 1,000 Bannermen present at Campaign Day 1 are already certified graduates; do not invent their names or graduation dates. Every later member must reach at least 91/100 independently in all twelve registered combat disciplines, pass the separate conduct review, freely swear the Founding Oath and fill an authenticated permanent vacancy. No average, honorary admission, automatic timer or training shortcut changes this rule. The 800 field billets, 200 central cadre, 700 Domain security and Toğrul’s separate household-champion role remain unchanged. The Academy trains mortal humans; it cannot promise instant mastery or overcome time, injury, resources and individual limits.',
  'The Domain\'s sovereignty is legal and political, not magical. Its 565 km surveyed frontier, 121 pillars, 387 cairns, 31 watch stations, seven sectors, fortifications and closed-entry rules create layered control and deterrence, not an unbreachable supernatural wall.',
  'Eldar remains subject to human biology, injury, illness, fatigue, finite information, time, terrain, logistics, political law, uncertainty and consequences. Challenges arise from worthy human opposition, difficult trade-offs, scale, incomplete information and moral cost—not arbitrary incompetence or dishonour.',
  ELDAR_FORMATIVE_BETRAYAL_CONTEXT,
  ELDAR_GARAMOV_BIOGRAPHY_CONTEXT,
  ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT,
  GARAMOV_SECOND_FOUNDING_AI_CONTEXT,
  ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT,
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
    developmentArchitecture: ELDAR_GARAMOV_CHARACTER_ARCHITECTURE,
    developmentArchitectureContext: ELDAR_GARAMOV_CHARACTER_ARCHITECTURE_CONTEXT,
    biography: ELDAR_GARAMOV_BIOGRAPHY,
    biographyContext: ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT,
    lifeChronology: ELDAR_GARAMOV_BIOGRAPHY.chronology,
    secondFoundingCanon: GARAMOV_SECOND_FOUNDING_CANON,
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
