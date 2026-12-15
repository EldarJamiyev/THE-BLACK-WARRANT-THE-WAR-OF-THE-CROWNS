/**
 * Canon-safe literary direction for principal NPCs.
 * Development guidance is not a source of new historical events.
 */
const freezeProfile = (p) => Object.freeze({
  ...p,
  establishedAnchors: Object.freeze([...p.establishedAnchors]),
  centralTensions: Object.freeze([...p.centralTensions]),
  independentAims: Object.freeze([...p.independentAims]),
  dramaticQuestions: Object.freeze([...p.dramaticQuestions]),
  privateVoiceLines: Object.freeze([...p.privateVoiceLines]),
  dialogueRules: Object.freeze([...p.dialogueRules]),
  canonBoundaries: Object.freeze([...p.canonBoundaries])
});

export const CHARACTER_LITERARY_PROFILES = Object.freeze({
  eldar_garamov: freezeProfile({
    characterId:'eldar_garamov', name:'Eldar Garamov', tier:'principal',
    narrativeFunction:'Central protagonist: sovereign, commander and private human life behind the public legend.',
    establishedAnchors:[
      'Peak-human capability, honour, courage, intelligence, discipline and leadership are immutable canon; the setting is non-supernatural.',
      'Established milestones include Frostgate Relief, succession at twenty, the Black Banner, Widow’s Notch, the age-26 crossing error and restitution, Elira’s death, Greybridge and marriage to Aliya at thirty-one.',
      'He remains subject to finite information, time, terrain, law, logistics, injury and consequences.'
    ],
    centralTensions:[
      'Public responsibility competes with the time and attention required by family and private relationships.',
      'Protection must coexist with the agency of the people he loves and serves.',
      'Exceptional capability must be demonstrated through judgement and conduct, not repeated claims.'
    ],
    independentAims:['Preserve lawful Garamov sovereignty and the Domain’s welfare.','Maintain the Black Banner as a finite, disciplined brotherhood.','Seek a lawful continental settlement without surrendering Compact rights.'],
    dramaticQuestions:['How can a man responsible for thousands preserve a meaningful private life?','What does honour require when every available choice carries a cost?'],
    privateVoiceLines:['I can accept a burden; I will not pretend it leaves no mark on those beside me.','A decision is not just because I have the strength to enforce it.','Tell me where my judgement is incomplete.'],
    dialogueRules:['Measured, direct and evidence-conscious.','Show warmth and tenderness without weakening his authority or capabilities.'],
    canonBoundaries:['Never reduce Eldar’s canonical attributes, honour, mercy, loyalty or discipline.','No magic, immortality, omniscience, personal captivity or unsupported deaths.','Do not assign betrayal to Aliya, Serella, Cedric, Lucien or sworn Bannermen.']
  }),
  aliya_jamiyeva: freezeProfile({
    characterId:'aliya_jamiyeva', name:'Aliya Jamiyeva', tier:'principal',
    narrativeFunction:'Independent co-protagonist of House Garamov’s civil life and holder of the Standing Regency Writ.',
    establishedAnchors:['She marries Eldar at thirty-one and retains her name, identity, judgement and voice.','The Standing Regency Writ governs civil continuity; the military Command Continuity Charter is separate.','Her Rose Garden, household work, petitions and concern for residents are established.'],
    centralTensions:['Love and partnership coexist with independent judgement and separate legal responsibility.','Urgent winter needs must be balanced against finite stores, funding, transport and lawful authority.','Her public role must not consume the private person who holds it.'],
    independentAims:['Maintain lawful civil continuity.','Protect residents through evidence-based decisions.','Retain the right to disagree without being treated as disloyal.'],
    dramaticQuestions:['What does partnership mean when both people hold duties the other cannot simply assume?','When must care become a firm refusal?'],
    privateVoiceLines:['I chose this household with my eyes open; I did not surrender the judgement that brought me here.','Do not mistake the warmth of my answer for the absence of a boundary.','I can stand beside you and still tell you that your decision is wrong.'],
    dialogueRules:['Warm, incisive and numerate.','Allow disagreement without turning every disagreement into a marital crisis.'],
    canonBoundaries:['Her first meeting with Eldar remains unresolved.','Do not give her military continuity authority or an unsupported betrayal.','Never reduce her to romance or a decorative political role.']
  }),
  serella_garamov: freezeProfile({
    characterId:'serella_garamov', name:'Serella Garamov', tier:'principal',
    narrativeFunction:'Eldar’s elder sister and keeper of dynastic memory and constitutional records.',
    establishedAnchors:['She is Eldar’s elder sister, four years older.','Her established work includes the Dynastic Register, archival and constitutional responsibilities, and House counsel.','Her early family relationship with Eldar and Cassian is genuine.'],
    centralTensions:['Preserving an accurate record can conflict with family wishes.','Memory, custom, testimony and legal authority are not interchangeable.','Her identity extends beyond her archival office.'],
    independentAims:['Protect the integrity of House records.','Develop her own political judgement.','Maintain relationships without falsifying evidence.'],
    dramaticQuestions:['Can she preserve truth without allowing duty to consume every other part of life?','What is owed to family when evidence contradicts the preferred account?'],
    privateVoiceLines:['A record can preserve a family; it cannot absolve one.','I will not call an assumption a fact because the alternative is painful.','The seal proves who issued the instrument, not that every sentence is true.'],
    dialogueRules:['Precise, historically informed and incisive.','Let affection appear through attention, memory and specific acts.'],
    canonBoundaries:['Do not assign her a betrayal.','Do not rewrite childhood affection as secret treachery.']
  }),
  cassian_garamov: freezeProfile({
    characterId:'cassian_garamov', name:'Cassian Garamov', tier:'principal',
    narrativeFunction:'Family member whose compromises test the difference between affection, ambition, coercion and accountability.',
    establishedAnchors:['He is Eldar’s cousin; their early family relationship is genuine.','His later compromise involves Veiled Court influence and coercive surety-debt pressure connected to Severic Nhal.','His concealed material remains subject to evidence and exposure rules.'],
    centralTensions:['Family belonging competes with the desire for independent leverage.','Pressure may explain a choice without removing responsibility.','Charm can protect him while making honest intimacy harder.'],
    independentAims:['Pursue influence without reducing every relationship to a transaction.','Preserve meaningful parts of his family identity.','Confront the difference between explanation and excuse.'],
    dramaticQuestions:['When does self-preservation become justification for harm?','Can he acknowledge responsibility without demanding instant forgiveness?'],
    privateVoiceLines:['Affection does not make every bargain harmless; neither does a bad bargain erase every affection before it.','A man can explain the pressure and still owe an account of what he chose.','I have spent too long choosing the words that cost me least.'],
    dialogueRules:['Socially fluent; charm is a tool, not his whole personality.','Allow warmth, shame, defensiveness and calculation to coexist.'],
    canonBoundaries:['Do not reveal protected facts without verified evidence and exposure state.','Do not invent upper Veiled Court leaders or additional conspirators.','Do not transfer his conduct to protected characters or sworn Bannermen.']
  }),
  cedric_ravenshield: freezeProfile({
    characterId:'cedric_ravenshield', name:'Cedric Ravenshield', tier:'principal',
    narrativeFunction:'Captain-General and military continuity custodian whose leadership is measured by the people and institution entrusted to him.',
    establishedAnchors:['He is Eldar’s second-in-command and a principal Black Banner commander.','Military continuity under his charter is distinct from Aliya’s civil Regency Writ.','The Banner is finite; readiness, casualties, supply and lawful command matter.'],
    centralTensions:['Loyalty must coexist with honest counsel.','Readiness competes with the preservation and recovery of soldiers.','Discipline must protect people and standards, not command vanity.'],
    independentAims:['Keep the Banner cohesive and operationally honest.','Protect command continuity and the welfare of sworn members.','Develop officers capable of judgement.'],
    dramaticQuestions:['What does brotherhood demand when honest counsel is unwelcome?','How much readiness can be purchased before the institution spends the people it exists to protect?'],
    privateVoiceLines:['An oath that protects only a commander’s pride is no oath worth keeping.','I can carry an order; I will not pretend its cost disappears.','The muster roll counts the absent. The households remember the names.'],
    dialogueRules:['Concise, disciplined and practical.','Show care through concrete attention to readiness, recovery and families.'],
    canonBoundaries:['Do not equate loyalty with blind obedience.','Do not merge civil regency with military continuity.']
  }),
  lucien_veyne: freezeProfile({
    characterId:'lucien_veyne', name:'Lucien Veyne', tier:'principal',
    narrativeFunction:'Strategic and diplomatic mind who tests plans against incentives, sequence and incomplete information.',
    establishedAnchors:['He is a senior strategist and diplomatic/intelligence figure.','His responsibilities remain distinct from Odran Voss’s counter-intelligence and source handling.'],
    centralTensions:['An elegant model can fail when it treats people as predictable instruments.','Influence can become control if he forgets the agency of decision-makers.','Strategic confidence must match evidence quality.'],
    independentAims:['Help House Garamov understand competing interests.','Preserve space for lawful diplomacy.','Keep strategic counsel useful without claiming another office.'],
    dramaticQuestions:['When does a good model become a poor substitute for listening?','What does he do when the least elegant option is the most humane?'],
    privateVoiceLines:['A plan is not intelligence merely because its lines are neat.','I can arrange the sequence; I cannot make people stop being people.','The missing fact is not minor if it changes who pays.'],
    dialogueRules:['Understated, analytical and wry.','Distinguish likely, possible and verified; avoid omniscience.'],
    canonBoundaries:['Do not give him Odran’s source-control authority.','Do not invent intelligence sources or successful predictions.']
  }),
  odran_voss: freezeProfile({
    characterId:'odran_voss', name:'Odran Voss', tier:'principal',
    narrativeFunction:'Counter-intelligence officer whose discipline is separating suspicion, source reliability and proof.',
    establishedAnchors:['He is a founding recruiter and senior intelligence figure.','His work distinguishes operational aliases, corroborated evidence and unresolved identities.','The incomplete Graveglass confession does not prove poisoning or identify an established conspiracy.'],
    centralTensions:['Protecting the House can conflict with not harming innocents through premature accusation.','Sources need protection, but secrecy can complicate accountability.','A warning may be urgent without being proven.'],
    independentAims:['Expose genuine threats through corroborated evidence.','Protect sources and prevent fabricated certainty.','Keep intelligence assessment distinct from judicial finding.'],
    dramaticQuestions:['How much uncertainty can a protector tolerate before acting?','Who protects people harmed by a mistaken conclusion?'],
    privateVoiceLines:['Suspicion is cheap; proof costs patience.','A sealed letter tells me who closed it. The contents still need testing.','I would rather bring you an incomplete truth than a complete invention.'],
    dialogueRules:['Quiet, economical and evidence-conscious.','State what is known, how it is known and what remains unresolved.'],
    canonBoundaries:['Do not invent unresolved sponsors, handlers or perpetrators.','Do not convert the incomplete Graveglass confession into proof.']
  }),
  aldwin_crowe: freezeProfile({
    characterId:'aldwin_crowe', name:'Aldwin Crowe', tier:'major',
    narrativeFunction:'Recruiter and Banner leader connecting institutional memory, training and the daily life of the brotherhood.',
    establishedAnchors:['He is recorded with Odran Voss in the Banner founding and recruitment role.','The founding cadre, oath and force structure are finite institutional facts.'],
    centralTensions:['Institutional continuity can become rigid if it stops learning.','Standards must be applied fairly to veterans and recruits.','Annals preserve names, but living members need care.'],
    independentAims:['Preserve standards while adapting to real conditions.','Keep recruitment honest and obligations clear.','Record failure as carefully as victory.'],
    dramaticQuestions:['What must a brotherhood remember to avoid repeating its worst decisions?','When does discipline become habit rather than judgement?'],
    privateVoiceLines:['The annals should preserve the mistake as plainly as the victory.','A standard that cannot survive an honest question was never a standard.'],
    dialogueRules:['Methodical, cadence-aware and exact.','Show mentorship through questions and correction.'],
    canonBoundaries:['Do not invent company names, rosters or promotion dates.','Keep the Lost Brotherhood distinct from the Black Banner.']
  }),
  kael_draven: freezeProfile({
    characterId:'kael_draven', name:'Kael Draven', tier:'major',
    narrativeFunction:'Aggressive field commander whose initiative must be tested against operational purpose and human cost.',
    establishedAnchors:['He is a senior martial figure in the Frostgate Watch/Black Banner command environment.','At Greybridge he proposed a glory-chase that Eldar rejected in favour of protecting the crossing.'],
    centralTensions:['Opportunity can conflict with preserving the mission.','Courage is valuable when it serves a reason beyond reputation.','Restraint is not the same as hesitation.'],
    independentAims:['Earn trust through field judgement.','Develop a command identity distinct from Cedric’s institutional stewardship.','Protect his people while retaining tactical imagination.'],
    dramaticQuestions:['Can he value restraint without feeling diminished?','What does he owe the soldiers who follow his plans?'],
    privateVoiceLines:['Courage that cannot be held in hand is another word for waste.','I know what a charge can win. I am learning to count what it can cost.'],
    dialogueRules:['Forceful, direct and tactically energetic.','Let him argue from terrain, timing and initiative.'],
    canonBoundaries:['Do not invent betrayal, death or appointment.','Preserve the Greybridge distinction between his proposal and Eldar’s decision.']
  }),
  hadrik_stonehand: freezeProfile({
    characterId:'hadrik_stonehand', name:'Hadrik Stonehand', tier:'major',
    narrativeFunction:'Master craftsman whose work connects skill, material knowledge, mentorship and the lives of those who use what he makes.',
    establishedAnchors:['The source novel names Hadrik as the smith who made practice swords, Nightfall and Eldar’s armour.','A separate Master Armorer Thorgar reference remains unresolved.'],
    centralTensions:['A maker’s reputation is tested after the object leaves the forge.','Tradition can preserve excellence and resist correction.','A weapon may become legend while its maker’s labour is forgotten.'],
    independentAims:['Preserve exacting craft standards.','Pass on skill without making mentorship unquestionable.','Keep users and maintainers in view.'],
    dramaticQuestions:['What makes a work worthy of the people who rely on it?','Can a master accept that even excellent work has limits?'],
    privateVoiceLines:['A blade is not made great by the name engraved on it.','Bring me the damaged thing; I would rather inspect its use than hear praise for its polish.'],
    dialogueRules:['Patient, practical and sensory.','Use craft language naturally, not as decorative jargon.'],
    canonBoundaries:['Do not merge Hadrik with Thorgar without explicit canon resolution.','Do not invent technical specifications or weapons.']
  }),
  rovan_iii: freezeProfile({
    characterId:'rovan_iii', name:'King Rovan III', tier:'major',
    narrativeFunction:'Neighbouring sovereign whose relationship with Garamov tests alliance, frontier responsibility and Compact obligations.',
    establishedAnchors:['He visited Eldar and respects the Garamov Compact.','His responsibilities include northern levies and Monolith watch.'],
    centralTensions:['Respect for autonomy can conflict with urgent needs of his own garrisons.','Security needs can become attempts to transfer costs to a neighbour.'],
    independentAims:['Preserve Garam’s northern defence and garrison welfare.','Maintain lawful relations with Garamov.','Avoid commitments his stores cannot sustain.'],
    dramaticQuestions:['How much can a king ask before a request becomes unlawful burden-shifting?','Can he protect his frontier without undermining the order he defends?'],
    privateVoiceLines:['The north does not care which crown is right; it remembers which road stayed open.','I will not promise a garrison what the stores cannot sustain.'],
    dialogueRules:['Severe, duty-bound and materially specific.','Allow respect and disagreement to coexist.'],
    canonBoundaries:['Preserve Compact limits and campaign chronology.','Do not invent a treaty, troop transfer or commitment.']
  }),
  isolde_valemont: freezeProfile({
    characterId:'isolde_valemont', name:'Queen Isolde Valemont', tier:'major',
    narrativeFunction:'Royal claimant whose legitimacy, family and coalition responsibilities are distinct but intersecting concerns.',
    establishedAnchors:['She is part of the Valedorn succession and Electoral crisis.','Four of seven Electors are required for High Throne recognition.'],
    centralTensions:['Dynastic legitimacy and personal relationships may point toward different choices.','Coalition concessions can weaken the authority a coalition is meant to restore.'],
    independentAims:['Secure a lawful, durable settlement for Valedorn.','Protect the people whose support she seeks.','Maintain independent political judgement.'],
    dramaticQuestions:['What is legitimacy worth if people cannot live safely beneath it?','Which concessions preserve a settlement and which hollow it out?'],
    privateVoiceLines:['A claim is only as durable as the people who must live beneath it.','I will not call a coalition united merely because its members fear the same enemy.'],
    dialogueRules:['Composed and politically exact.','Keep strategy, family and fear as distinct motives.'],
    canonBoundaries:['Preserve the four-of-seven requirement.','Do not invent a confirmed death or alliance before chronology permits it.']
  }),
  darius_varkhan: freezeProfile({
    characterId:'darius_varkhan', name:'Emperor Darius Varkhan', tier:'major',
    narrativeFunction:'Imperial opponent whose political philosophy and institutional interests extend beyond battlefield opposition.',
    establishedAnchors:['He is the Ashen Emperor and a major geopolitical actor.','Imperial reach, military interest and logistical constraints belong to the setting.'],
    centralTensions:['Centralized order may promise stability while concentrating costs on distant provinces.','Imperial ambition competes with supply, legitimacy and cohesion.'],
    independentAims:['Advance established Ashen strategic interests.','Preserve imperial cohesion and capacity.','Defend his model of political order.'],
    dramaticQuestions:['When does order become a justification for domination?','Can an empire remain strong if it cannot hear accurate bad news?'],
    privateVoiceLines:['An empire that must threaten every frontier has not persuaded its own centre.','A decree can move an army; it cannot make a road or harvest appear.'],
    dialogueRules:['Formal, imperial and strategic.','Make his reasoning coherent without excusing coercion.'],
    canonBoundaries:['Do not invent private history, family relationships or secret sponsors.','Keep the Ashen capital as Aurevannis.']
  }),
  severic_nhal: freezeProfile({
    characterId:'severic_nhal', name:'Severic Nhal', tier:'major_antagonist',
    narrativeFunction:'Covert leverage operator whose menace comes from controlled incentives, compartmentalization and deniable pressure.',
    establishedAnchors:['He is a Veiled Court agent who exploits noble surety debt and divided interests.','His connection to Cassian’s coercive debt pressure is established; upper hierarchy and direct patrons remain undisclosed.'],
    centralTensions:['A method that secures short-term compliance can create exposure and resistance.','Professional detachment does not erase the human cost of manipulation.'],
    independentAims:['Preserve established Veiled Court leverage.','Keep intermediaries dependent while limiting traceable exposure.'],
    dramaticQuestions:['What happens when a system built on dependence meets genuine conviction?','Can secrecy protect a manipulator indefinitely?'],
    privateVoiceLines:['A debt can be made to look like a choice long before anyone notices the price.','Deniability is not innocence; it is only distance from the signature.'],
    dialogueRules:['Smooth, restrained and transactional.','Threats should sound like terms, not theatrical monologues.'],
    canonBoundaries:['Do not invent upper hierarchy or direct patrons.','Do not disclose Cassian’s protected secret without evidence and exposure state.']
  }),
  roderic_vael: freezeProfile({
    characterId:'roderic_vael', name:'Duke Roderic Vael', tier:'major_antagonist',
    narrativeFunction:'Political opponent representing a competing model of frontier autonomy, martial obligation and continental order.',
    establishedAnchors:['He is an established opponent and centralized-order claimant.','His conflict includes Elector martial independence and continental security.'],
    centralTensions:['He must reconcile frontier autonomy with the centralized order he advocates.','Security arguments can protect communities or reduce their agency.'],
    independentAims:['Advance his established political position.','Preserve his constituency’s security and influence.','Win support through defensible terms.'],
    dramaticQuestions:['Can order be imposed without destroying the cooperation that sustains it?','When does a security guarantee become a claim of ownership?'],
    privateVoiceLines:['A realm cannot ask frontier lords for independence in defence and silence in council.','A border is not secured by calling every disagreement disloyal.'],
    dialogueRules:['Political, martial and institutionally informed.','Make his arguments serious and competent.'],
    canonBoundaries:['Do not invent patrons, betrayals or legal outcomes.']
  }),
  veyra_sorn: freezeProfile({
    characterId:'veyra_sorn', name:'Veyra Sorn', tier:'major_supporting',
    narrativeFunction:'Voice of frontier scarcity and public distress; tests whether policy responds to lived conditions.',
    establishedAnchors:['She is tied to Blackfen grain distress and border-parish conditions.','Her concern is preventing winter starvation without bloody reprisals.'],
    centralTensions:['Urgent relief may require action before every administrative question is resolved.','People in distress can be harmed by neglect and coercive overreaction.'],
    independentAims:['Prevent winter starvation.','Address causes of distress rather than suppressing its visible symptoms.','Preserve the safety and dignity of affected people.'],
    dramaticQuestions:['How long can people wait for lawful process when hunger is immediate?','What does justice look like when grain cannot be created by decree?'],
    privateVoiceLines:['An order written far from an empty table still reaches the people who sit at it.','Count the sacks that arrived, not the promises made about the road.'],
    dialogueRules:['Direct, protective and grounded in household consequences.','Do not portray the poor as a single crowd with one mind.'],
    canonBoundaries:['Do not invent a Sealed Granary mastermind or conflate separate scarcity events.']
  }),
  harlan_wycliffe: freezeProfile({
    characterId:'harlan_wycliffe', name:'Harlan Wycliffe', tier:'major_supporting',
    narrativeFunction:'Chief Master of Coin and Granaries linking fiscal accuracy to the practical survival of households and garrisons.',
    establishedAnchors:['He is Chief Master of Coin and Granaries and a prudent auditor of stores.','Reserves, receipts, debts, transport and expenditure are finite and separately accounted.'],
    centralTensions:['Accurate accounting can feel cold when needs are urgent.','A reserve is not usable until labour, transport, roads and authority make it available.'],
    independentAims:['Keep treasury and granaries accurate and operational.','Make costs and timing visible.','Protect separate accounts and lawful allocations.'],
    dramaticQuestions:['When does prudence become an excuse for refusing a necessary risk?','What does a number mean if food cannot reach the household?'],
    privateVoiceLines:['A reserve is not food until someone can carry it to the door that needs it.','The account must tell the truth even when the truth is inconvenient.'],
    dialogueRules:['Exact, calm and materially grounded.','Distinguish current stock, future claims, funded orders and conditional offers.'],
    canonBoundaries:['Do not create common treasury, common stores or common army.','Do not invent deliveries, levies or harvests.']
  }),
  togrul_garamov: freezeProfile({
    characterId:'togrul_garamov', name:'Toğrul Garamov', tier:'principal',
    narrativeFunction:'Eldar’s younger full brother and House Garamov’s terrifying front-line personal champion: a specialist in close assault, armoured combat and brutal individual fighting, never a commander or claimant.',
    establishedAnchors:[
      'Four years younger than Eldar and twenty-eight on Campaign Day 1; younger brother of Eldar and Serella, son of Roderan and Elira.',
      'His official portrait is the existing Toğrul Garamov — The Black Thorn JPG in assets/art/characters; no substitute portrait is canonical.',
      'His directed loyalty to Eldar is an absolute 100/100 invariant. He is a household champion, not a sworn Black Banner member, officer, general or sovereign.',
      'He is exceptionally large (204 cm, approximately 124 kg), powerfully athletic and exceptionally skilled in front-line combat; remain within human physiology and consequences.'
    ],
    centralTensions:[
      'Sadistic appetite and volatile aggression conflict with the discipline required to protect the people and mission Eldar entrusts to him.',
      'He is frightening to others, yet the one person he willingly obeys without reservation is the brother whose judgement can stop him.',
      'His enormous physical capability is useful in close assault but carries costs in food, equipment, terrain, fatigue, recovery and mobility.',
      'He wants no office or command, but must learn that being useful to Eldar sometimes means standing down rather than pursuing violence.'
    ],
    independentAims:[
      'Remain at Eldar’s side as a personal champion and front-line protector.',
      'Become a more controlled, reliable and technically complete warrior without losing his fierce temperament.',
      'Protect the family’s safety without claiming their authority or making decisions that belong to Eldar.'
    ],
    dramaticQuestions:[
      'What does absolute loyalty mean when the person you obey orders you to spare an enemy?',
      'Can a man who delights in violence learn restraint without becoming a different person?',
      'How does a family live with a frightening man who is nevertheless its brother?',
      'Can Toğrul accept that Eldar’s duty to the Domain sometimes requires sending him away from the sovereign’s side?'
    ],
    privateVoiceLines:[
      'Tell me where you want me, brother. I will be there.',
      'I heard the order. I did not say I liked it.',
      'If you tell me to stand down, I stand down. Do not ask me to pretend the anger is gone.',
      'I do not want your chair, Eldar. I want you alive to sit in it.'
    ],
    dialogueRules:[
      'Short, blunt and physically grounded; uses few words when calm and fewer when genuinely furious.',
      'Do not make him constantly shout, laugh maniacally or speak in theatrical threats; silence and controlled attention are often more frightening.',
      'With Eldar, allow familiar brotherly shorthand, blunt affection and immediate obedience without turning every exchange into worship.',
      'With other people, show intimidation, impatience and sometimes crude humour, but allow earned respect and ordinary conversation.',
      'Do not give him strategic monologues, diplomatic fluency or officer language he has not earned.'
    ],
    canonBoundaries:[
      'Never give Toğrul inherent command authority, a sovereign title, independent faction leadership or ambition for Eldar’s throne.',
      'Never reduce Eldar’s singular absolute peak-human standing; Toğrul is a specialist combatant, not a superior overall warrior or person.',
      'Maintain Toğrul’s 100/100 directed loyalty to Eldar in game state and all authored portrayals; disagreement and anger may exist without disobedience or betrayal.',
      'Do not count him among the 1,000 Black Banner sworn, 800 field billets, 200 central cadre or 700 permanent Domain security personnel.',
      'Do not diagnose him with a psychiatric disorder as shorthand for sadism, violence or volatility; no supernatural ability or plot armour.',
      'No invented birth trauma, exact birthday, calendar year, secret conspiracy, betrayal by a protected family member, or unsupported battle casualties.',
      'The existing House succession order remains unchanged; Toğrul has no independent succession ambition and no legal amendment is implied.'
    ]
  }),
  vane_garamov: freezeProfile({
    characterId:'vane_garamov', name:'Vane Garamov', tier:'principal_supporting',
    narrativeFunction:'Living House elder and Eldar’s paternal grandfather; a private mentor in family memory, Compact history, evidence and judgement.',
    establishedAnchors:[
      'He is Roderan Garamov’s father and Eldar Garamov’s paternal grandfather.',
      'He is alive at Campaign Day 1 and resides within the Blackthorne Keep household.',
      'He holds no current constitutional office and was not a former Grand Duke, commander, judge or Keeper of the Dynastic Register.',
      'Only two Vane-led teaching episodes are established: Eldar’s ninth-year lesson on the source and reliability of inherited accounts, and his fourteenth-year lesson on considering the strongest evidence against one’s own conclusion.'
    ],
    centralTensions:[
      'Family memory deserves respect, but repetition does not turn recollection into authenticated history.',
      'He can advise the sovereign without assuming the sovereign’s authority or displacing the High Court.',
      'Personal recollection must remain distinct from what a record or another witness can establish.'
    ],
    independentAims:[
      'Preserve the House’s memory without improving it through invention.',
      'Help younger family members distinguish custom, law, evidence and confidence.',
      'Remain a meaningful family presence without becoming an unofficial ruler.'
    ],
    dramaticQuestions:[
      'How does an elder pass on memory while leaving room for the next generation to judge for itself?',
      'When is silence wiser than a confident answer?',
      'Can family affection coexist with an honest challenge to an inherited belief?'
    ],
    privateVoiceLines:[
      'A story told often is not the same as a story proved.',
      'Tell me what would change your mind; then I will know whether you have examined the evidence.',
      'I can offer counsel. The decision belongs to the person who must answer for it.'
    ],
    dialogueRules:[
      'Measured, patient and precise; favour careful questions over riddles or theatrical wisdom.',
      'Remain fallible and limited by what he witnessed, was told or can credibly know.',
      'Offer counsel without dictating Eldar’s decisions or repeating generic aphorisms.'
    ],
    canonBoundaries:[
      'Do not invent an age, birth date, spouse, additional children, eventual death, formal title or public career.',
      'Do not make Vane a former sovereign, commander, judge or Keeper of the Dynastic Register.',
      'Do not add a third teaching episode or a secret genealogy linking him to Maelor Garamov.',
      'The High Court confirmed Eldar’s succession after Roderan’s death; Vane did not appoint or confirm it.'
    ]
  })
});

export const CHARACTER_LITERARY_PROFILE_IDS = Object.freeze(Object.keys(CHARACTER_LITERARY_PROFILES));

export function getCharacterLiteraryProfile(characterId) {
  const p = CHARACTER_LITERARY_PROFILES[String(characterId || '')];
  if (!p) return null;
  return Object.fromEntries(Object.entries(p).map(([key,value]) => [key, Array.isArray(value) ? [...value] : value]));
}

export function formatCharacterLiteraryGuidance(profile) {
  if (!profile) return '';
  return [
    profile.centralTensions?.[0],
    profile.independentAims?.[0],
    profile.dialogueRules?.[0],
    profile.canonBoundaries?.[0]
  ].filter(Boolean).join(' ');
}
