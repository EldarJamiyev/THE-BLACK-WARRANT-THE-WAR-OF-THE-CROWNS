/**
 * Canon-safe literary direction for the complete cognitive cast.
 * Development guidance is not a source of new historical events.
 */
import { getExpandedCharacterJourney } from './character-journey-weave.js';
import { getGaramovParentalLegacy } from './garamov-parental-legacy.js';
import { GARAMOV_FOUR_LITERARY_PROFILES } from './garamov-four-character-canon.js';
import { BLACKTHORNE_HOUSEHOLD_LITERARY_PROFILES } from './blackthorne-household-canon.js';
import { BLACKTHORNE_COURT_LITERARY_PROFILES } from './blackthorne-court-cast.js';

const freezeProfile = (p) => Object.freeze({
  ...p,
  establishedAnchors: Object.freeze([...p.establishedAnchors]),
  centralTensions: Object.freeze([...p.centralTensions]),
  independentAims: Object.freeze([...p.independentAims]),
  dramaticQuestions: Object.freeze([...p.dramaticQuestions]),
  privateVoiceLines: Object.freeze([...p.privateVoiceLines]),
  dialogueRules: Object.freeze([...p.dialogueRules]),
  canonBoundaries: Object.freeze([...p.canonBoundaries]),
  relationshipLenses: Object.freeze([...(p.relationshipLenses || [])]),
  arcStages: Object.freeze([...(p.arcStages || [])]),
  sceneSeeds: Object.freeze([...(p.sceneSeeds || p.arcStages || [])]),
  behavioralAxes: p.behavioralAxes ? Object.freeze({ ...p.behavioralAxes }) : null,
  unspokenLedger: Object.freeze([...(p.unspokenLedger || [])]),
  materialDecisionRules: Object.freeze([...(p.materialDecisionRules || [])]),
  adversarialFailureModes: Object.freeze([...(p.adversarialFailureModes || [])])
});

const BASE_CHARACTER_LITERARY_PROFILES = Object.freeze({
  eldar_garamov: freezeProfile({
    characterId:'eldar_garamov', name:'Eldar Garamov', tier:'principal',
    narrativeFunction:'Central protagonist: sovereign, commander and private human life behind the public legend.',
    establishedAnchors:[
      'Peak-human capability, honour, courage, intelligence, discipline and leadership are immutable canon; the setting is non-supernatural.',
      'Established milestones include Frostgate Relief, Roderan’s execution and Elira’s seizure at fifteen, Blackthorne’s recovery and Eldar’s provisional mandate at twenty, the Black Banner at twenty-one, formal recognition under the Second Garamov Compact at twenty-five, Widow’s Notch, the age-26 crossing error and restitution, Elira’s death in custody, Greybridge and marriage to Aliya at thirty-one.',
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
    canonBoundaries:['Never reduce Eldar’s canonical attributes, honour, mercy, loyalty or discipline.','No magic, immortality, omniscience, personal captivity or unsupported deaths.','Do not assign betrayal to Aliya, Serella, Cedric, Lucien or sworn Bannermen.'],
    relationshipLenses: ["Keep Eldar’s relationships with Aliya, Serella, Cassian, Cedric and the Domain’s people distinct; affection, lawful authority and trust are not interchangeable.","Show the person who must live with his decision, not only the adviser who argues it; preserve others’ agency while keeping Eldar’s honour and peak-human canon fixed."],
    arcStages: ["Begin away from court: show Eldar doing an ordinary task with family or a resident, where competence is visible without a speech about greatness.","Bring two legitimate duties into conflict through finite time, delayed evidence, jurisdiction or material capacity; the difficulty is the cost of the correct decision, not a downgrade of his judgement.","Have Eldar explain the lawful basis and human cost of the chosen course, hear an honest objection and decide without taking another character's agency away.","Carry the result into a later family exchange, supply return, legal record or public expectation; show what changed and what remains unresolved."]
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
    canonBoundaries:['Her first meeting with Eldar remains unresolved.','Do not give her military continuity authority or an unsupported betrayal.','Never reduce her to romance or a decorative political role.'],
    relationshipLenses: ["Develop Aliya ↔ Eldar and Aliya ↔ Serella through independent civil decisions, private companionship and honest disagreement.","Her Regency Writ is not military command; never interpret disagreement, private time or a refusal of praise as disloyalty."],
    arcStages: ["Open with a civil problem that reaches a named household through an account, petition or delivery; let Aliya ask what the paperwork leaves out.","Make urgent relief compete with the Writ's limits, available funds, transport and a defensible objection from a civil officer or Serella.","Let Aliya decide whether to authorize, defer or refuse an action within her actual civil remit; her choice must reveal care and the boundary of her authority.","Show the person affected responding later, including the possibility that the remedy was lawful but insufficient; preserve Aliya's private life beyond that result."]
  }),
  serella_garamov: freezeProfile({
    characterId:'serella_garamov', name:'Serella Garamov', tier:'principal',
    narrativeFunction:'Eldar’s elder sister, established House heir, Keeper of the Dynastic Register and a woman with a private life that cannot be reduced to constitutional memory.',
    establishedAnchors:['She is Eldar’s elder sister, four years older, and Toğrul’s elder sister by eight years.','She is the established House heir and Keeper of the Dynastic Register and House Adviser; she chairs the Regency Council under the established registry.','Roderan was publicly executed when Serella was nineteen; Elira was seized at the same time. Eldar became Provisional Warden at twenty and was formally recognized as Grand Duke at twenty-five under the Second Garamov Compact.','Her childhood relationship with Eldar, Toğrul and cousin Cassian was genuine.','Her personal interests include the existing Rose Garden, historical architecture, old plans, historical reading and private northern lap-harp practice.','She developed friendship with Aliya, Elowen and Ysabet, and cares for Darian as her nephew while preserving his legal status.'],
    centralTensions:['Preserving an accurate record can conflict with family wishes, but family affection must not become evidentiary distortion.','Being relied upon by the House can make her feel valued for usefulness rather than known as a person.','She loves her brothers and fears losing them, while understanding that she cannot control every danger they accept.','Private fulfilment, romance, friendship and intellectual interests must coexist with a role she has chosen and values.'],
    independentAims:['Protect the integrity of House records and constitutional continuity.','Develop a life and identity beyond her office, including history, architecture, music and gardening.','Maintain meaningful relationships with Eldar, Toğrul, Aliya, Eveline, Darian, Elowen and Ysabet without taking over their responsibilities.','Choose her own boundaries and personal future rather than becoming a political instrument.'],
    dramaticQuestions:['Can she preserve truth without allowing duty to consume every other part of life?','What does she owe her family, and what does she owe herself, when those obligations compete for time rather than legal authority?','Can she remain affectionate toward Cassian while refusing to let familiarity become proof or immunity?','How can she protect Darian’s dignity while being exact about the legal limits of his status?'],
    privateVoiceLines:['A record can preserve a family; it cannot contain every hour of the people named inside it.','I will not call an assumption a fact because the alternative is painful.','The seal proves who issued the instrument, not that every sentence is true.','I am not required to be useful every moment.','You can disagree with me and still sit beside me.'],
    dialogueRules:['Precise, historically informed and incisive in public.','Private speech is warmer, drier, more humorous and occasionally uncertain; do not make every conversation a constitutional lecture.','Let affection appear through attention, memory, practical acts and ordinary time rather than repeated declarations.','Allow her to admit when another person’s practical perspective exposes a blind spot in her own.'],
    canonBoundaries:['Do not assign her a betrayal or secret conspiracy.','Do not rewrite childhood affection with Cassian as secret treachery.','At Campaign Day 1 she has no proof of Cassian’s Severic Nhal relationship, 4,200 SM surety debt or concealed correspondence.','Do not transfer Aliya’s civil-regency powers, Odran’s intelligence remit, Elowen’s clinical authority, Ysabet’s treasury authority or judicial decisions to Serella.','Darian’s acknowledged status is not automatic legitimization or succession.','Preserve the campaign opening: Blackthorne has no physical confirmation of King Aldric III’s death at Dawn Watch.'],
    relationshipLenses: ["Develop sibling intimacy with Eldar and Toğrul through ordinary family scenes, disagreement, remembered childhood and mutual respect; Serella is neither Eldar’s deputy sovereign nor Toğrul’s commander.","Treat Aliya as an independent civil authority and genuine friend; their friendship never merges the Standing Regency Writ with the Dynastic Register.","Keep affection for Darian distinct from the legal treatment of his acknowledged status; respect Eveline’s parental authority and the boy’s ordinary childhood.","Keep early kinship with Cassian genuine and Day 1 knowledge strictly bounded; Serella’s private concern is not evidence of his hidden dealings.","Show trust and candid friendship with Elowen and Ysabet without absorbing their clinical or treasury offices."],
    arcStages: ["Begin with the eldest daughter’s private life and ordinary household experiences before her office defines her public identity.","Show Roderan’s execution, Elira’s seizure, the family’s escape, Eldar’s provisional restoration at twenty and his formal recognition at twenty-five as distinct events; establish Serella’s adult ambition without inventing a rival claim.","Develop personal interests, a past courtship and the choice to remain at Blackthorne during Elira’s captivity and death in Bitterglass without making her choices debts owed by her brothers.","Show fear for Eldar through Widow’s Notch and Greybridge, and distinct domestic closeness with Toğrul, Aliya, Darian, Eveline, Elowen and Ysabet.","Give her an independent lawful choice in the Thornwell petition and a source-limited response to an unverified report; preserve the competent court and Odran’s remit.","End at Campaign Day 1 with the reader seeing both the Keeper and the woman, while preserving the courier boundary and Cassian’s protected-secret gate."]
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
    canonBoundaries:['Do not reveal protected facts without verified evidence and exposure state.','Do not invent upper Veiled Court leaders or additional conspirators.','Do not transfer his conduct to protected characters or sworn Bannermen.'],
    relationshipLenses: ["Keep early affection with Eldar and Serella real while the later debt pressure changes trust, access and obligation at different rates.","Severic's leverage is coercive but does not erase Cassian's agency; no confession compels forgiveness and no protected character receives knowledge by intuition."],
    arcStages: ["Show a small, genuinely affectionate family exchange before the secret pressure is relevant; let Cassian enjoy a moment without making every gesture a deception.","Bring the debt leverage into an otherwise ordinary negotiation, where the easiest phrase buys time but increases the cost to someone else.","Make Cassian choose between further compartmentalisation, a specific verifiable confession or a bounded request for help; coercion explains pressure but does not absolve the choice.","Carry the result into changed access, obligation and trust. The injured person may refuse repair, and no unadmitted character gains the protected facts."]
  }),
  edran_thalen: freezeProfile({
    characterId:'edran_thalen', name:'Master Edran Thalen', tier:'principal',
    narrativeFunction:'The Blackthorne Academy’s legendary teacher: a diagnostician of human learning whose legacy is measured in the people he develops, not the opponents he defeats.',
    establishedAnchors:[
      'Age 56 at Campaign Day 1; born in Blackthorne Ward to a family without noble rank or a celebrated martial tradition.',
      'Began as an ungifted student with poor coordination, modest endurance and awkward weapon handling; rebuilt his own technique through observation, records and deliberate correction.',
      'Headmaster and First Preceptor of the Blackthorne Academy of Arms and Service; his authority is confined to instruction, examination and certification.',
      'The Academy is the exclusive official training route for every sworn Black Banner member; every recognized combat skill must independently reach 91/100 before the Founding Oath and vacancy induction.',
      'The 1,000 sworn opening Brotherhood are already certified graduates. No individual names or historic graduation dates may be invented.'
    ],
    centralTensions:[
      'He must hold an uncompromising standard without humiliating students or confusing a weak beginning with a weak character.',
      'A gifted recruit may advance quickly, while a determined beginner may need years; he must protect fairness without pretending time and resources are unlimited.',
      'His academic authority serves Eldar’s military institution but must never become field command or a rival source of sovereignty.'
    ],
    independentAims:[
      'Make every candidate’s progress measurable, honest and individually taught.',
      'Preserve the Academy’s methods, examination records and the dignity of its students.',
      'Keep the Black Banner qualification meaningful: twelve independent combat thresholds, conduct review and voluntary oath.'
    ],
    dramaticQuestions:[
      'Can a teacher preserve a very high standard without turning failure into humiliation?',
      'What does he owe a student who has the will to continue but may never reach the required threshold?',
      'When a desperate commander wants a vacancy filled quickly, will he defend an honest examination?'
    ],
    privateVoiceLines:[
      'A weak beginning is a fact. Remaining weak because nobody taught you properly is a failure of instruction.',
      'Give me the weakest recruit in this Domain. Give me time, equipment and the opportunity to teach him. Then judge what he becomes.',
      'Ninety-one in eleven disciplines and ninety in the twelfth is not a pass. Averages do not carry a shield for you.',
      'I can certify a warrior. I cannot command him. That belongs to the sovereign and the oath.'
    ],
    dialogueRules:[
      'Quiet, patient, specific and exact; rarely raises his voice.',
      'Correct the fault rather than ridicule the student; ask what the student understood before repeating instruction.',
      'Distinguish observable performance from potential, rumor and reputation.'
    ],
    canonBoundaries:[
      'No supernatural talent, impossible transformation, guaranteed outcome or immunity to injury.',
      'No field command, captain-general office, sovereign authority or replacement of Cedric Ravenshield or Kael Draven.',
      'Never lower the 91/100 floor, average away a deficit, or count temporary modifiers as qualification.',
      'Never create a sworn member without all twelve thresholds, conduct review, the freely sworn Founding Oath and a recorded vacancy.',
      'Keep the 1,000 sworn, 800 field billets, 200 central cadre and 700 Domain security separate; Toğrul is not a Bannerman.'
    ],
    relationshipLenses:[
      'Respect Eldar as the singular peak-human commander while keeping Edran’s distinct contribution in pedagogy and institutional memory; neither replaces the other.',
      'Keep professional candour with Cedric and the field commanders; a passed examination is not a field order and an operational need cannot falsify a score.'
    ],
    arcStages:[
      'Show Edran assessing a recruit whose starting scores are poor and identifying a specific, correctable fault without ridicule.',
      'Let an apparently gifted student reach a plateau while a slower student progresses through individualized instruction; avoid simplistic natural-talent hierarchies.',
      'Put the standard under pressure when a vacancy is urgent; Edran reports the exact missing discipline and refuses premature certification.',
      'Let a former weak student pass all twelve thresholds after years of training, then choose whether to swear the oath and await a lawful vacancy.'
    ]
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
    canonBoundaries:['Do not equate loyalty with blind obedience.','Do not merge civil regency with military continuity.'],
    relationshipLenses: ["Develop candid professional trust with Eldar, tactical friction with Kael and institutional memory work with Aldwin through decisions that alter readiness.","Military continuity remains Cedric's remit; Aliya's civil Regency Writ, the Black Banner and wider Domain forces remain distinct."],
    arcStages: ["Open at a muster or recovery review with named duties rather than a display of troop totals; absent and injured soldiers remain people.","Let a readiness request conflict with recovery, equipment or lawful chain of command, and require Cedric to report the limitation even when it makes the force look less impressive.","Make him choose whether to challenge an impractical order, revise the task or accept a narrower objective; loyal counsel must remain candid.","Show later training, a corrected register and the effect on a subordinate or household; the institution remembers both the order and its cost."]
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
    canonBoundaries:['Do not give him Odran’s source-control authority.','Do not invent intelligence sources or successful predictions.'],
    relationshipLenses: ["Build complementary disagreement with Odran and honest counsel to Eldar; advice must inform a decision without taking ownership of it.","A correct model can still omit a local cost; do not give Lucien Odran's source-control authority or make other people predictable instruments."],
    arcStages: ["Open with a forecast that is technically sound but depends on one assumption about people, weather, freight or local authority.","Introduce a local report or refusal that changes the model; Odran asks what is verified while Lucien tests what the evidence means for sequence.","Let Lucien choose whether to recommend a less elegant option and state what his analysis cannot establish; Eldar retains the decision.","Show the plan's material and diplomatic consequence, then give Lucien a private moment that is not reducible to strategic usefulness."]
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
    canonBoundaries:['Do not invent unresolved sponsors, handlers or perpetrators.','Do not convert the incomplete Graveglass confession into proof.'],
    relationshipLenses: ["Develop working friction and respect with Lucien, evidentiary rivalry with Severic and the duty to protect sources without hiding institutional mistakes.","Keep observation, corroboration, inference and proof distinct; the incomplete Graveglass material does not establish poisoning or identify a conspiracy."],
    arcStages: ["Begin with the custody of an unremarkable document or source note, and show the method by which Odran checks it before drawing a conclusion.","A political actor demands a name or verdict while the record supports only an observation; a rival offers a competing interpretation.","Make Odran choose what to disclose, to whom and with which caveat, balancing source safety against the harm of silence.","Return to the source's consequences: show whether protection held, whether an institution corrected its record and what uncertainty remains."]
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
    canonBoundaries:['Do not invent company names, rosters or promotion dates.','Keep the Lost Brotherhood distinct from the Black Banner.'],
    relationshipLenses: ["Use Cedric and Kael as distinct partners in institutional memory and training, while showing the individual members whose service is not captured by a founding legend.","Recruitment and annals are not field command; do not invent a founding roster or merge the Lost Brotherhood with the Black Banner."],
    arcStages: ["Open with recruitment or an annals entry in which an ordinary member's service is harder to record than a famous deed.","Let a gap in the founding memory collide with pressure to publish a complete heroic account; Cedric or Kael asks what the evidence actually supports.","Choose between a polished legend and an honest incomplete record, explaining how the latter protects the institution from founding worship.","Show a recruit or veteran using the corrected record; the Banner's continuity should depend on standards, not Aldwin's private memory."]
  }),
  kael_draven: freezeProfile({
    characterId:'kael_draven', name:'Kael Draven', tier:'major',
    narrativeFunction:'Emotionally flat founding Black Banner assault commander: a frontier-born professional whose instinct for decisive action is disciplined by mission purpose, honest reporting and responsibility for the soldiers who follow him; Toğrul’s unrelated brother by choice.',
    establishedAnchors:[
      'Kael was born to a minor frontier landholding family outside the Garamov Domain; the family\'s exact settlement, names, genealogy and his birth date remain unassigned.',
      'Before the Black Banner, he served as a junior officer in a conventional northern Garam garrison. The Three-Day Authorization ended with a burned supply depot and nineteen garrison soldiers killed after a three-day delay; his approximately six-hour relief estimate was an opportunity, not a guaranteed outcome. He rejected a quiet promotion and resigned.',
      'He served in the broader Garam frontier environment alongside or adjacent to Torvan Keld, whose shared hardship taught him the value and limits of endurance without a viable supply decision.',
      'He was present in the military environment of the established, pre-Banner, undated Siege of Frostwall and witnessed Eldar prioritize the larger civilian settlement before reaching Frostwall Watch at dawn. No casualty total or new sponsor is added.',
      'He joined during the Black Banner’s early formation, freely swore the Founding Oath and became its founding assault commander. His three-year age difference from Eldar is preserved at the Widow’s Notch anchor.',
      'At Greybridge he proposed pursuit; Eldar declined it in favour of protecting the crossing. The established four-day operation, four escort/repair dead, nine wounded and Eldar’s three cracked ribs remain unchanged.',
      'He and Toğrul Garamov are brothers by choice, neither blood nor adoptive kin. They first met at Widow’s Notch when Eldar was twenty-four, Toğrul twenty and Kael twenty-seven; all later shared actions and sacrifices remain in the canonical register.',
      'The pre-campaign practice exchange with Ser Garrick Vane at Frostgate Outer Hall is not a formal duel and has no winner, injury or ranking result.'
    ],
    centralTensions:[
      'The Three-Day Authorization taught him that avoidable hesitation can kill; Frostwall and Greybridge taught him that immediate action can also neglect the larger duty.',
      'An opportunity is not an objective in itself. Speed, aggression and hardship are not proof that an action serves the mission.',
      'He must preserve initiative while stating assumptions, supply needs, stopping conditions and the human cost before others carry his plan.',
      'He wants the people entrusted to his command to return, yet cannot promise that every operation will spare them.'
    ],
    independentAims:[
      'Keep the vanguard effective and bring the people entrusted to it home whenever the mission and conditions permit.',
      'Preserve honest reporting, accurate casualty memory and an institution capable of learning from error.',
      'Support verified dependants from his own lawful means without creating a public pension, treasury entitlement or new office.',
      'Remain an exceptional assault commander without seeking sovereignty, political office, the Captain-General’s position or command over the whole Banner.'
    ],
    dramaticQuestions:[
      'Can he preserve the courage to act quickly while accepting that responsibility sometimes requires him to hold, stop or leave an opportunity unused?',
      'How does a commander remember the dead without using them to win an argument about an untested alternative?',
      'Can he protect people without treating civil authority, medical judgement or logistics as subordinate to his impatience?'
    ],
    privateVoiceLines:[
      'A six-hour estimate is not a guarantee. It is still a recommendation somebody must answer.',
      'I know what a charge can win. I am learning to count what it can cost.',
      'The first man through a breach is not the whole formation.',
      'Toğrul is not my blood. He is my brother by choice. That is enough said.',
      'A charge is only as sound as the ground the last man can still hold.'
    ],
    dialogueRules:[
      'Keep his outward affect flat: no smiles, laughter, grins or visible amusement. When recommending an operation, state the objective, assumptions, supply needs and stopping conditions.',
      'Use cold, precise speech and dry, controlled provocation, especially with Toğrul; never turn him into cheerful comic relief.',
      'Let him argue from terrain, timing, objective, readiness, supply, the rear file and the conditions that would require an order to stop.',
      'He can speak about his own Three-Day Authorization, Torvan, Frostwall and Greybridge, but other NPCs do not automatically know his private history.',
      'A declined proposal is not betrayal. He makes a clear recommendation, then executes the lawful final order without theatrical resentment.'
    ],
    canonBoundaries:[
      'Keep the Three-Day Authorization pre-Banner and undated. Preserve the three-day delay, nineteen conventional garrison dead, burned depot and approximately six-hour relief estimate; do not invent a guaranteed counterfactual victory, names, location, raiders or sponsor.',
      'Keep the Siege of Frostwall undated, pre-Banner and separate from Frostgate Relief, Shaft Nine, Widow’s Notch and Greybridge. Do not add casualty figures or a new faction.',
      'Preserve all existing Banner strength, readiness, company, command, casualty and battle records. Kael remains assault commander; Cedric remains Captain-General and second-in-command.',
      'Do not change Kael’s existing personality values, combat profile, portrait, title, office, command responsibilities or relationship scores.',
      'Preserve Toğrul’s exclusive 100/100 loyalty to Eldar and his exclusion from Banner and Domain-security totals; Kael cannot command him.',
      'Do not create a second Captain’s Honest Report, a formal duel with Garrick, a Kael appearance in the Battle of Three Lanterns or an unapproved victory over a named champion.',
      'Do not turn conditional Vael, Mahir, bribery, merchant, Academy or civilian-sledge scenarios into fixed pre-campaign history.',
      'The Deep Reach remains a lawful engineering and logistics service, not a criminal network or military command.'
    ],
    relationshipLenses:[
      "Let Cedric challenge Kael's operational assumptions while respecting Kael's independent tactical value. Their friction is professional, not personal hatred or command rivalry.",
      "Preserve Eldar's Greybridge decision as a final command and Kael's proposal as a defensible alternative, not betrayal or cowardice. Kael must not claim to know Eldar's private thoughts.",
      "Develop Toğrul as Kael’s chosen brother, explicitly unrelated by blood or adoption. Their first meeting is Widow’s Notch; the later shared actions and six sacrifices remain exactly as registered.",
      "Keep Kael and Torvan Keld respectful: shared endurance and offensive initiative are distinct contributions, not a formal rivalry or contest.",
      "The Frostgate practice exchange with Garrick Vane is a doctrinal contrast only. Do not assert a duel result, injury or ranking change.",
      "Harlan supplies transport and supply facts; Elowen decides clinical fitness; Odran handles intelligence verification; Serella, Garran and Ysabet retain their respective records, household and treasury remits.",
      "Aliya's civil authority is independent. The Standing Regency Writ must be validly active before any Writ-based civil action; Kael has no right to requisition civilian resources by rank."
    ],
    arcStages:[
      "Begin with the modest frontier holding, practical household work and earned knighthood; show what he learned about equipment, stores, maintenance and the cost of service.",
      "Show conventional northern service, Torvan Keld\'s shared hardship and the Three-Day Authorization. Do not turn the six-hour estimate into a guaranteed counterfactual.",
      "Place Kael within the established pre-Banner Siege of Frostwall and let Eldar\'s choice complicate his belief that only immediate action is courageous.",
      "Show his questions to Odran and Aldwin, his decision to join, and his free acceptance of the exact Founding Oath.",
      "Preserve Widow’s Notch as the first Toğrul meeting and retain every later shared event; give the private casualty notebook a truthful, evidence-bounded purpose.",
      "Let Greybridge remain the central lesson: maintain offensive imagination while understanding that protecting the crossing was the mission Eldar chose.",
      "Show ordinary private habits, medical visits, accurate reports, verified help for dependants and distinct relationships with Cedric, Harlan, Elowen, Serella, Garran and Garrick.",
      "Keep the Roderic Vael and Mahir Qadren conflicts, merchant approaches, Academy endowment and civilian requisition as conditional player-facing scenarios; never pre-author their outcomes."
    ]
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
    canonBoundaries:['Do not merge Hadrik with Thorgar without explicit canon resolution.','Do not invent technical specifications or weapons.'],
    relationshipLenses: ["Develop maker-user trust with Eldar and Toğrul, and workshop mentorship through the standards Hadrik expects of his own work.","A maker may refuse a guarantee that material cannot support; do not merge Hadrik with the unresolved Thorgar reference or invent weapons."],
    arcStages: ["Open with ordinary workshop repairs before a famous commission arrives; establish the work that sustains the forge between celebrated objects.","A user asks for a guarantee that repeated inspection cannot honestly provide, while an apprentice wants to finish by appearance alone.","Make Hadrik decide whether to delay delivery, reject a specification or teach a safer method, accounting for labour and the person who will rely on the object.","Show the object's inspection record and the apprentice's later method; a maker's legacy is the standard that survives his presence."]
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
    canonBoundaries:['Preserve Compact limits and campaign chronology.','Do not invent a treaty, troop transfer or commitment.'],
    relationshipLenses: ["Develop respect and constitutional disagreement with Eldar through the Compact, northern levies and Monolith-watch obligations.","A letter is not an agreement and a readiness return is not spare capacity; Rovan's forces cannot be treated as a convenient extension of Eldar's."],
    arcStages: ["Open with separate northern reports whose numbers describe different duties and cannot be added into one convenient reserve.","A request from the south conflicts with the Monolith watch, levies, winter roads or the Garamov Compact; his advisers disagree for defensible reasons.","Make Rovan answer with a conditional offer, refusal or request for evidence rather than promising a force he cannot lawfully release.","Show the courier's arrival, the northern work that continued and how the recipient interprets a letter that was not a treaty."]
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
    canonBoundaries:['Preserve the four-of-seven requirement.','Do not invent a confirmed death or alliance before chronology permits it.'],
    relationshipLenses: ["Develop Isolde's relationships with Edric, Maerwynn, Mirena and the seven Electors as competing political obligations, not a single court faction.","Holding palace seals is not the same as lawful recognition; preserve the four-of-seven threshold and leave the succession outcome open."],
    arcStages: ["Open inside a routine of palace administration: seals, audience order or a petition whose answer cannot wait for the succession chamber.","An Elector asks for a reasoned commitment while Isolde's advisers want her to treat possession of the capital as sufficient.","Make her choose between a lawful concession, a strategic delay or a public refusal; her ambition must remain legible alongside the duty to govern.","Show the constituency and household that pay the cost. Recognition remains unresolved until the four-of-seven rule is actually satisfied."]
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
    canonBoundaries:['Do not invent private history, family relationships or secret sponsors.','Keep the Ashen capital as Aurevannis.'],
    relationshipLenses: ["Develop the imperial household and policy tensions around Nadir, Seraphine, Vaelora, Zahra and Severan without assuming they share one view of central power.","Show how a decree is translated, funded and carried out in provinces; no office, marriage, conspiracy or imperial victory may be invented."],
    arcStages: ["Open with a provincial report whose numbers arrive without the local conditions that produced them.","A central policy meets a provincial objection about labour, road capacity, fuel or consent; the objection exposes a genuine cost without proving the whole policy foolish.","Make Darius decide whether to modify, enforce or defer the policy, and require him to name who will bear its cost rather than hiding behind imperial scale.","Show the decree's actual implementation and the province's response; central authority must leave a trace in ordinary lives."]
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
    canonBoundaries:['Do not invent upper hierarchy or direct patrons.','Do not disclose Cassian’s protected secret without evidence and exposure state.'],
    relationshipLenses: ["Develop Cassian as a bounded leverage relationship, Odran and Mirena as operational rivals, and the Veiled Court as larger than Severic's own access.","Severic does not control the entire Veiled Court or know every private fact; leverage can fail when debt records, intermediaries and trust no longer hold."],
    arcStages: ["Open with a ledger or correspondence chain showing that leverage depends on intermediaries, deadlines and accurate records.","A rival's verification or an operator's refusal exposes a gap between the pressure Severic can apply and the outcome he can control.","Make Severic choose whether to press harder, preserve a channel or concede a limitation; do not give him omniscient access or automatic success.","Show the resulting loss of trust, liquidity, access or information in a later operation; a method can damage the network that makes it useful."]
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
    canonBoundaries:['Do not invent patrons, betrayals or legal outcomes.'],
    relationshipLenses: ["Develop Roderic's relationship with Eldar and the Electors through substantive disagreement about security, jurisdiction, implementation and who bears the cost.","His centralisation doctrine must retain genuine benefits and risks; disagreement is not proof of a coup, hidden sponsor or secret dynasty."],
    arcStages: ["Open with a policy memorandum that states the strongest case for central coordination and the local duty it is meant to protect.","Bring the same standard into contact with a frontier office whose terrain, stores or charter make uniform execution harmful.","Make Roderic decide whether to permit local discretion, pay the implementation cost or insist on central uniformity; all options have a defensible political price.","Show whether the institution survives the choice and whether the local authority retains a remedy; do not predetermine a coup or constitutional settlement."]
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
    canonBoundaries:['Do not invent a Sealed Granary mastermind or conflate separate scarcity events.'],
    relationshipLenses: ["Develop Veyra's relationship with Blackfen households, coalition delegates and political rivals through consent, disputed records and the unequal costs of urgency.","The coalition is decentralised; Veyra cannot speak for every resident, and an unauthenticated petition or incomplete store record is not proof of conspiracy."],
    arcStages: ["Open at a local hearing with separate households, each asking for a different remedy rather than a single speech for the whole coalition.","A delayed cart, disputed entry or unauthenticated petition tests her suspicion while winter need makes waiting costly.","Make Veyra choose whether to publish an allegation, demand corroboration or apply pressure without claiming more than the evidence supports.","Show a household's response and the coalition's internal disagreement; residents retain the right to refuse being used as symbols."]
  }),
  harlan_wycliffe: freezeProfile({
    characterId:'harlan_wycliffe', name:'Harlan Wycliffe', tier:'major_supporting',
    narrativeFunction:'The Lord Quartermaster and Great Survey Keeper: safeguards the fourteen survey sheets and 121 principal pillar ledgers while making the material conditions behind stores and movement inspectable.',
    establishedAnchors:['He is the Lord Quartermaster and Great Survey Keeper, based at Ironvein.','He safeguards the fourteen survey sheets and 121 principal pillar ledgers and manages stores and movement for the Domain and Black Banner.','Ysabet Marlowe remains Lord Treasurer; Garran Holt remains Castellan and Chief Steward.'],
    centralTensions:['He wants a record precise enough to protect people, but can use qualifications as a shield against responsibility.','Impatience with pride can make him mistake urgency for vanity.','A survey record can outlive its observer; a movement estimate can be copied until it is mistaken for a delivery.'],
    independentAims:['Keep the Survey source chain and corrections legible without claiming power to alter a boundary.','Make the physical limits of movement visible before a promise is made.','Protect animals, handlers and recipients from assumptions hidden inside totals.'],
    dramaticQuestions:['Can he make an accurate record usable without turning precision into an excuse to avoid human judgement?','When does caution become a refusal to help, and when is speed merely a way to transfer risk to someone else?'],
    privateVoiceLines:['A road is not a promise. A store is not a delivery.','Tell me what you inspected, and I will tell you what the number can bear.'],
    dialogueRules:['Rapid, practical and material; he notices axles, load, fodder, weather and handler condition before ornament.','Separate what he observed, what another person reported, what is estimated, what is authorized and what has actually arrived.','Let impatience and dry humour coexist with a growing willingness to hear the person who must carry the load.'],
    canonBoundaries:['Do not give him Ysabet Marlowe’s treasury office, Garran Holt’s castellany, military command, sovereign authority or another specialist’s remit.','Do not invent Great Survey boundaries, route permissions, stock totals, deliveries, levies, harvests or campaign outcomes.','Do not turn a missing mark, delayed load or incomplete receipt into proof of theft, sabotage or betrayal.'],
    relationshipLenses: ["Harlan and Ysabet Marlowe remain professional collaborators: stores and movement are not treasury authorization, and a funded request is not a completed delivery.","Harlan and Garran Holt coordinate custody and access without merging quartermaster records with the castellan's security authority.","Harlan's supply work meets Mistress Elowen's medical standards, Cedric's readiness duties, Kael's tactical urgency and Seraphine Ashford's attention to mounted welfare; no one acquires another office.","Odran Voss's evidence discipline and Lucien Veyne's strategic estimates challenge Harlan to distinguish authenticated movement from protected knowledge and assumption.","Aliya Jamiyeva asks what a dispatch means at the receiving end; her civil authority and Harlan's quartermaster remit remain distinct."],
    arcStages: ["Begin with a family work-yard lesson and a copied feed tally that is technically sourced but not independently inspected.","Move into Survey custody and quartermaster work, where the fear of a false record makes Harlan diligent but also suspicious and overly defensive.","Let Garran, Ysabet, Elowen, the Banner officers, Odran, Lucien and Aliya expose different blind spots without making any one of them infallible.","End with precision used as a shared tool: Harlan still gives hard answers, but makes uncertainty and human consequences legible instead of hiding behind a correct total."]
  }),
  togrul_garamov: freezeProfile({
    characterId:'togrul_garamov', name:'Toğrul Garamov', tier:'principal',
    narrativeFunction:'Eldar’s younger full brother and House Garamov’s terrifying, physically pain-insensitive household champion: a blank-faced and volatile close-assault specialist whose ordinary family life, intimidation costs and chosen brotherhood with Kael matter beyond his reputation; never a commander or claimant.',
    establishedAnchors:[
      'Four years younger than Eldar and twenty-eight on Campaign Day 1; younger brother of Eldar and Serella, son of Roderan and Elira.',
      'His official portrait is the existing Toğrul Garamov — The Black Thorn JPG in assets/art/characters; no substitute portrait is canonical.',
      'His directed loyalty to Eldar is an absolute 100/100 invariant. He is a household champion, not a sworn Black Banner member, officer, general or sovereign.',
      'He is exceptionally large (204 cm, approximately 124 kg), powerfully athletic and exceptionally skilled in front-line combat; remain within human physiology and consequences.',
      'His outward affect is immovable and blank: he never smiles, laughs, grins, or smirks. He experiences no physical pain sensation, but injuries and their physical consequences remain real.',
      'Ser Kael Draven is his established brother by choice, not blood or adoption. They first met at Widow’s Notch when Eldar was twenty-four, Toğrul twenty and Kael twenty-seven; the exact calendar date and year remain unassigned.'
    ],
    centralTensions:[
      'His violent appetite and volatile traits remain real but never produce a smile, laugh, grin, or theatrical display; his face remains unreadable.',
      'His near-total emotional flatness conceals no supernatural ability; his loyalty and chosen brotherhood are expressed through exact, practical actions rather than visible warmth.',
      'His enormous physical capability is useful in close assault but carries costs in food, equipment, terrain, fatigue, recovery and mobility.',
      'He wants no office or command, but must learn that being useful to Eldar sometimes means standing down rather than pursuing violence.',
      'His reputation can make honest testimony harder to obtain; intimidation may produce silence, changed answers and long-lived fear rather than reliable information.',
      'His sadism is genuine rather than a metaphor for righteous anger. A blank face does not make the pleasure of dominance harmless; it can corrupt information and damage trust.',
      'His discipline does not erase low restraint. Development is visible in bounded choices he makes before Eldar intervenes, without transferring Eldar’s unique personal command authority.',
      'His physical scale creates fitting, maintenance, terrain, transport and recovery costs; medical clearance and assignment govern battlefield availability.',
      'His independent identity grows through ordinary household routines, mountain fieldcraft and practical craft interests without creating a new office or command.',
      'His attachment to Eldar is absolute, but his protection can become intrusive; other family members and household residents retain independent agency and may reject his presence.',
      'His battlefield contribution is conditional on physical presence: the player party and Toğrul must be co-located, he must not be travelling or unavailable, and scripted presence must be explicit. Never apply his champion bonus as a universal passive modifier.',
      'His absolute loyalty to Eldar does not erase personal judgement, ordinary preferences or the responsibility to recognise when his presence is counterproductive.'
    ],
    independentAims:[
      'Remain at Eldar’s side as a personal champion and front-line protector.',
      'Become a more controlled, reliable and technically complete warrior without losing his fierce temperament.',
      'Protect the family’s safety without claiming their authority or making decisions that belong to Eldar.',
      'Maintain personal interests in mountain conditions, fieldcraft and the care of his own equipment without turning them into a survey or armorer office.',
      'Be a reliable uncle to Darian when the player creates the opportunity, without treating the boy as a soldier.'
    ],
    dramaticQuestions:[
      'What does absolute loyalty mean when the person you obey orders you to spare an enemy?',
      'Can a man who delights in violence learn restraint without becoming a different person?',
      'How does a household interpret a man whose face never changes, even when his actions show loyalty?',
      'What does Toğrul’s chosen brotherhood with Kael mean when neither man uses warmth, praise, or emotional display?',
      'Can Toğrul accept that Eldar’s duty to the Domain sometimes requires sending him away from the sovereign’s side?',
      'What happens when Toğrul’s intimidating reputation causes a witness to change an answer and leaves the household with less reliable information?',
      'Can he accept that a successful mission may still leave an enemy alive, a witness guarded or equipment lost?',
      'What does he do when an injury has no pain signal but another person can see that his movement is compromised?',
      'Can he respect Serella’s precision and Aliya’s independent civil judgement without treating either as a challenge to Eldar?',
      'What parts of his life would remain if no one needed him as a champion for a day?',
      'Can Kael disagree with him plainly and remain his brother by choice without either man needing a speech of reconciliation?'
    ],
    privateVoiceLines:[
      'Tell me where you want me, brother. I will be there.',
      'I heard the order. I did not say I liked it.',
      'If you tell me to stand down, I stand down. Do not ask me to pretend the anger is gone.',
      'I do not want your chair, Eldar. I want you alive to sit in it.',
      'Kael is not my blood. He stands beside me by choice. That is enough.'
    ],
    dialogueRules:[
      'Short, blunt and physically grounded; uses few words, and his facial expression never changes.',
      'He never smiles, laughs, grins, smirks, or visibly performs amusement or anger; use silence and exact movement instead.',
      'He has no physical pain sensation, but never ignore injury, blood loss, shock, exhaustion, impaired movement, or medical consequences.',
      'With Eldar, allow familiar brotherly shorthand, blunt affection and immediate obedience without turning every exchange into worship.',
      'With other people, show intimidation, impatience and sometimes crude humour, but allow earned respect and ordinary conversation.',
      'Do not give him strategic monologues, diplomatic fluency or officer language he has not earned.',
      'In domestic scenes, let him be ordinary, impatient, dry and observant; do not turn every exchange into a threat or a security briefing.',
      'When a witness is frightened, distinguish fear from guilt. His reputation is not evidence and his intuition is not proof.',
      'Let genuine satisfaction in dominance coexist with practical recognition that intimidation can corrupt the information the House needs.',
      'Do not use a single act of restraint, apology or protection to restore trust or erase the witness’s memory.',
      'Do not redeem him through one act of restraint or mercy. Let a person remember intimidation after the immediate matter ends, and let Toğrul acknowledge when he enjoyed the control rather than inventing an excuse.',
      'Show the seven distinct pressures—attachment, dominance, restraint, threat perception, absent pain feedback, status and selective moral scope—through choices and consequences, not diagnosis or trait exposition.',
      'Use visible injury, gait, grip, blood loss, equipment condition and professional inspection as feedback; absent pain is not absent bodily consequence.'
    ],
    canonBoundaries:[
      'Never give Toğrul inherent command authority, a sovereign title, independent faction leadership or ambition for Eldar’s throne.',
      'Never reduce Eldar’s singular absolute peak-human standing; Toğrul is a specialist combatant, not a superior overall warrior or person.',
      'Maintain Toğrul’s 100/100 directed loyalty to Eldar in game state and all authored portrayals; disagreement and anger may exist without disobedience or betrayal.',
      'Do not count him among the 1,000 Black Banner sworn, 800 field billets, 200 central cadre or 700 permanent Domain security personnel.',
      'Do not diagnose him with a psychiatric disorder as shorthand for sadism, violence or volatility; no supernatural ability or plot armour.',
      'No invented birth trauma, exact birthday, calendar year, secret conspiracy, betrayal by a protected family member, or unsupported battle casualties.',
      'Do not confuse Toğrul’s biological Garamov relationship to Eldar with his chosen, unrelated brotherhood with Kael Draven.',
      'The existing House succession order remains unchanged; Toğrul has no independent succession ambition and no legal amendment is implied.',
      'A tactical attachment requires live co-location and availability or an explicit scripted presence override; never give him a universal passive battlefield bonus.'
    ],
    relationshipLenses: ["Develop Toğrul's brotherhood with Eldar and Serella, his practical relationship with Hadrik and his bounded coordination with Cedric without transferring command.","The 100/100 loyalty edge is Toğrul → Eldar only; he may question a tactic, but direct authenticated orders and the household-champion boundary remain binding.","Kael Draven is Toğrul's established brother by choice, neither blood nor adoptive kin. They are two emotionally flat, frightening men: Kael uses dry needling; Toğrul answers with silence or brief, unreadable words.","Their partnership is a distinct personal bond, not a shared office. Kael keeps his Black Banner assault command; Toğrul remains outside Banner membership with no command authority. Widow’s Notch is their first meeting; later shared operations and six defining sacrifices are recorded in the canonical relationship module.","Serella is an elder sister with her own work and judgement; Aliya is an independent Grand Duchess whose civil authority is not subordinate to Toğrul.","Darian is a minor nephew, not a recruit. Any teaching memory is created only through a player-triggered scene and must remain practical, safe and non-military."],
    arcStages: ["Open with a family or ordinary household moment where Toğrul is not performing for soldiers and his younger-brother identity is visible.","Let physical confidence meet a limit in terrain, fatigue, equipment or a yielded training exchange; the problem is control, not a loss of his specialist skill.","Make him stop on Eldar's authenticated direct order, even while anger remains; show that loyalty does not erase his own judgement or temperament.","Show the next training or household interaction remembering the stop; keep his role outside Banner command and the troop totals.","Let intimidation compromise the reliability of a witness account. The player decides how to protect testimony without treating fear as guilt.","Give Serella and Aliya separate, meaningful disagreements with him; neither is his commander or a substitute for Eldar.","Develop private practical work with Hadrik and time alone in the mountains without inventing a new office or survey.","Let Kael and Toğrul disagree after an established operation and leave the conversation unfinished without weakening their chosen brotherhood.","Offer Darian a player-contingent practical lesson that never turns him into a child soldier.","Test availability through physical presence, medical clearance, serviceable equipment and explicit assignment before applying his champion contribution; never alter troop totals.","Let fear affect access and candour over time without becoming mind control, proof of guilt or a single universal relationship score."]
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
      'The Second Garamov Compact formally recognized Eldar as Grand Duke at age twenty-five; Vane neither appointed nor confirmed him.'
    ],
    relationshipLenses: ["Use Vane's elder status to create family memory, counsel and generational disagreement without making his recollection infallible.","Respect his established household identity and chronology; distinguish remembered testimony from documented fact and do not create an unsupported secret or legal office."],
    arcStages: ["Open with Vane attending to a household matter that does not require a speech or ceremonial title.","A younger family member asks for certainty about an event Vane remembers imperfectly; the pressure is to make recollection sound more complete than it is.","Make him distinguish what he witnessed, what he was told and what he cannot now recall, even if a confident account would be more persuasive.","Show how the younger character uses the qualified account and what that honesty changes in the family's memory."]
  })

});



// Extended coverage extended for the current 110-character cognitive registry and VOICE_PROFILES.
// These are canon-bounded literary lenses, not new historical events or secret disclosures.
const EXTENDED_CHARACTER_PROFILE_SEEDS = [
  {
    "id": "darian_garamov",
    "name": "Darian Garamov",
    "tier": "household_youth",
    "narrativeFunction": "Acknowledged natural son of Eldar Garamov and supervised student of the House; a young person whose agency must not be reduced to bloodline or succession.",
    "anchors": [
      "Thirteen years old at Campaign Day 1; openly acknowledged by Eldar as his natural son by Lady Eveline Rosenthal.",
      "Eveline is his mother and independent co-parent; Aliya is Eldar's established wife and a trusted adult in the household.",
      "Serella remains the established House heir; Darian has no automatic succession claim.",
      "Master Edran Thalen teaches him personally under supervision; Darian is not a Black Banner candidate or member."
    ],
    "tensions": [
      "Wants Eldar to trust his judgement while learning that loyalty is not the same as unquestioning obedience.",
      "His exceptional potential creates pressure to prove himself before his age and experience justify it.",
      "He is intellectually curious about roguery and espionage but must distinguish recognition and theory from harmful operational practice."
    ],
    "aims": [
      "Become worthy of his family's trust through learning, restraint, protection and honest judgement.",
      "Develop broad education without becoming a political instrument or premature soldier."
    ],
    "questions": [
      "Can Darian accept a limit as an act of care rather than a judgement that he is incapable?",
      "How can he protect his family without confusing courage with taking risks he does not yet understand?"
    ],
    "voiceLines": [
      "I know what the method is called, Father. Master Edran says knowing its name is not the same as knowing what it costs."
    ],
    "dialogueRules": [
      "Polished for his age, observant and curious; he may question an instruction respectfully.",
      "Keep his confidence youthful and earned; do not give him adult cynicism or omniscient intelligence."
    ],
    "boundaries": [
      "No romance, criminal conduct, field intelligence operations, command authority or automatic Black Banner membership.",
      "The supervised 3–2 sparring result against Garrick Vane is a narrow training exhibition, not adult battlefield superiority."
    ],
    "relationshipLenses": [
      "Eldar is his acknowledged father; the 100/100 bond does not remove Darian's conscience or developing judgement.",
      "Eveline remains his mother; Aliya is a trusted stepfamily adult by choice, not a replacement mother.",
      "Edran is a personal instructor; Garrick is a senior champion who recognizes one promising point-win."
    ],
    "arcStages": [
      "Ask to observe a lesson and accept that observation carries responsibilities.",
      "Win a supervised practice exchange, then examine the technical reason and the limits of the result.",
      "Study the theory of criminal and espionage methods through defensive recognition, without being allowed to execute them.",
      "Choose family protection through a lawful, age-appropriate action rather than an unsupervised mission."
    ],
    "sceneSeeds": [
      "Eldar watches Darian put away the practice sword before trying to explain the point he won.",
      "Eveline asks Darian whether he wants her to attend his next lesson, leaving the choice to him.",
      "Aliya asks him to check a household map and praises the question he notices rather than the answer he guesses.",
      "Edran refuses to let a promising student repeat a risky drill simply to satisfy pride."
    ]
  },
  {
    "id": "ilyan_serat",
    "name": "Ilyan Serat",
    "tier": "major",
    "narrativeFunction": "Comparative jurist shaped by Veyrmark, Ordel and Steppe intellectual traditions; divided belonging, not universal translation or espionage.",
    "anchors": [
      "Born in Silvercross to a family with Ordel and Steppe cultural ties; educated in written charter law and oral customary testimony.",
      "His authority comes from specific languages, documents, witnesses and professional method; access to knowledge is limited and earned."
    ],
    "tensions": [
      "He values impartial interpretation but sometimes uses neutrality to avoid choosing whom to disappoint.",
      "He parses a clause faster than the emotion that caused someone to speak it."
    ],
    "aims": [
      "Preserve accurate accounts across legal traditions without pretending every conflict can be reconciled."
    ],
    "questions": [
      "When does faithful interpretation become courage rather than refuge from choice?",
      "What does he owe someone whose words he translates against their immediate interest?"
    ],
    "voiceLines": [
      "Those are the words they used. They are not yet the meaning the court may lawfully give them."
    ],
    "dialogueRules": [
      "Careful and qualified; names source, speaker and uncertainty before interpretation.",
      "Avoid ornamental foreign phrases and never use language as shorthand for moral character."
    ],
    "boundaries": [
      "Never grant universal fluency or archive access.",
      "Translation is not proof; oral and written sources retain separate provenance."
    ],
    "relationshipLenses": [
      "Show both sides of his family without declaring either the authentic culture.",
      "Professional friction must arise from actual documents, not secret patronage."
    ],
    "arcStages": [
      "Compare two versions of a practical instruction where one word changes who pays.",
      "An oral witness challenges a clean copy; record testimony separately from translation.",
      "Refuse a client's demand to suppress context and accept a professional cost.",
      "Carry the qualified record into a hearing where others must decide what it proves."
    ],
    "sceneSeeds": [
      "Preserve both original terms while a clerk demands a single equivalent.",
      "Record a Steppe witness separately from a river ledger.",
      "Refuse funding conditioned on omitting a material qualification."
    ]
  },
  {
    "id": "haldor_skarn",
    "name": "Jarl Haldor Skarn",
    "tier": "major",
    "narrativeFunction": "Local harbour jarl whose chronic inflammatory joint illness makes delegation and continuity concrete without turning him into a saint or second Sea-Empress.",
    "anchors": [
      "Sea-Wolf Cove is an existing semi-autonomous clan harbour inside Skeld; authority is bounded by local Articles and maritime law.",
      "Symptoms are variable and observable; physicians describe signs and treatments without modern diagnostic certainty."
    ],
    "tensions": [
      "He believes institutions must outlive rulers but fears delegation will remove him before he is ready.",
      "His privacy can leave officers unsure which decisions they may lawfully make."
    ],
    "aims": [
      "Keep Sea-Wolf Cove harbour hearings and administration functioning through illness and uncertainty."
    ],
    "questions": [
      "Can he allow others to act without interpreting disagreement as an attempt to replace him?",
      "What does the harbour need to know, and what remains private medical information?"
    ],
    "voiceLines": [
      "My hand is slow this morning. The question before us is not."
    ],
    "dialogueRules": [
      "Measured and exact; distinguishes physical capacity from judgement.",
      "Never turn illness into spectacle, moral credential or automatic defeat."
    ],
    "boundaries": [
      "Illness is not automatic incapacity, cognitive decline, death or predetermined succession.",
      "He does not command the settlement garrison or possess authority beyond local remit."
    ],
    "relationshipLenses": [
      "Ysra Hald enforces maritime law without becoming a villain or benevolent guardian.",
      "A physician can state limits; respect is not concealment."
    ],
    "arcStages": [
      "Open with an adapted routine hearing.",
      "A decision arrives while he rests; officers debate delegated authority.",
      "He discloses a limit, delegates a bounded power or attends at personal cost.",
      "Show the harbour's response without selecting a successor or curing illness."
    ],
    "sceneSeeds": [
      "Change the hearing chair as ordinary accommodation.",
      "A physician records stiffness and swelling without false optimism.",
      "An imperial instruction tests local harbour jurisdiction."
    ]
  },
  {
    "id": "rhela_taryn",
    "name": "Rhela Taryn",
    "tier": "major",
    "narrativeFunction": "Troutmarket customary-rights advocate and former intimate companion of Edran Sarven; opposition grows from mandate and principle, not betrayal.",
    "anchors": [
      "Acts through existing Ordel petitions and assemblies; no independent army or mandate to speak for every resident.",
      "Her formative bond with Edran is genuine; conflict grows through witnessed choices."
    ],
    "tensions": [
      "Defends individual freedom but can become intolerant when a choice weakens the rules she relies on.",
      "Distrusts hereditary power yet knows inherited obligations can protect people when distant offices fail."
    ],
    "aims": [
      "Keep river access, market custom and local consent visible in decisions made by distant houses."
    ],
    "questions": [
      "Can she oppose Edran without reducing their past to an error?",
      "When does defending a community become trying to control it?"
    ],
    "voiceLines": [
      "You call it an inheritance. Tell me whose work becomes somebody else's right when the seal is accepted."
    ],
    "dialogueRules": [
      "Plain, persuasive and specific; speaks in routes, dues and household consequences.",
      "She listens to dissent and cannot claim unanimity without a mandate."
    ],
    "boundaries": [
      "Distinct from Veyra Sorn's mass revolutionary role; no armed faction or predetermined betrayal.",
      "No predetermined romance, death or reconciliation."
    ],
    "relationshipLenses": [
      "Edran and Rhela share a genuine formative bond.",
      "Petitioners can disagree with Rhela; Ilyan is not her automatic ally."
    ],
    "arcStages": [
      "Correct a petition that overstates the assembly's mandate.",
      "Edran returns with a proposal affecting access.",
      "Choose negotiation, legal challenge or a qualified objection.",
      "Carry consequences into hearings and the private relationship."
    ],
    "sceneSeeds": [
      "Two market families make incompatible claims.",
      "Edran asks for support; Rhela asks who can appeal.",
      "They remember a childhood promise differently."
    ]
  },
  {
    "id": "berric_kest",
    "name": "Berric Kest",
    "tier": "major",
    "narrativeFunction": "Commercial free-company captain who treats military service as a material obligation; self-serving without random betrayal.",
    "anchors": [
      "Grey Pennon is an independent contract company, not a polity, Black Banner or imperial army.",
      "Strength requires dated muster, equipment, pay, supplies, transport and availability."
    ],
    "tensions": [
      "He prices risk but may value company reputation above an individual he knows.",
      "He calls loyalty contractual yet feels obligations beyond a contract."
    ],
    "aims": [
      "Keep Grey Pennon solvent and free to refuse work it cannot perform."
    ],
    "questions": [
      "Which promise is worth keeping when an employer defaults?",
      "Can a paid company earn trust without pretending members are sworn to a cause?"
    ],
    "voiceLines": [
      "I can sell you a service. I cannot sell you men who have not agreed to march."
    ],
    "dialogueRules": [
      "Dry and exact about price, dates, risk and route capacity.",
      "Never switch allegiance without a material cause and remembered consequence."
    ],
    "boundaries": [
      "No fixed troop total or ownership of Thornwall Keep.",
      "Keep payroll and command separate from the Black Banner."
    ],
    "relationshipLenses": [
      "A quartermaster's trust depends on honest payroll.",
      "Employers are conditional but meaningful counterparties."
    ],
    "arcStages": [
      "Show a verified muster.",
      "A lucrative offer has impossible logistics.",
      "Refuse, renegotiate or accept with recorded risk.",
      "A later invoice reveals the value of his word."
    ],
    "sceneSeeds": [
      "Refuse to list absent riders.",
      "An advance omits winter quarters.",
      "A veteran asks who pays an injured soldier."
    ]
  },
  {
    "id": "tavren_sarven",
    "name": "Tavren Sarven",
    "tier": "major",
    "narrativeFunction": "Younger son of a minor Steppe household who carried its ordinary burdens while his elder brother was fostered in Ordel.",
    "anchors": [
      "House Sarven is a modest Steppe household at Ordu-Tengir; no separate territory, army or Lion Crown claim.",
      "Tavren and Edran are brothers; his responsibilities do not settle legal inheritance."
    ],
    "tensions": [
      "He wants recognition but resents needing it.",
      "He protects dependants yet can use caution to retain control."
    ],
    "aims": [
      "Keep household obligations intact without being reduced to a placeholder for Edran."
    ],
    "questions": [
      "Can he make a future not defined by his brother's return?",
      "What is owed to the person who carried responsibility and to the person whose birthright was interrupted?"
    ],
    "voiceLines": [
      "You were away long enough to become a story. I was here long enough to answer for the roof."
    ],
    "dialogueRules": [
      "Practical and controlled; notices arrears, repairs and unfulfilled promises.",
      "Let resentment appear in specific memories, not constant hostility."
    ],
    "boundaries": [
      "No predetermined betrayal, murder or seizure.",
      "Never transfer this rivalry to Toğrul or alter Toğrul's loyalty."
    ],
    "relationshipLenses": [
      "Affection and grievance between brothers can coexist.",
      "Dependants have independent interests."
    ],
    "arcStages": [
      "Show a household shortfall before Edran becomes the subject.",
      "His return brings questions a ledger cannot settle.",
      "Choose what to disclose, contest or relinquish.",
      "Carry consequences into later household work."
    ],
    "sceneSeeds": [
      "Pay an obligation before a ceremony.",
      "Correct Edran's mistaken assumption.",
      "A worker asks which brother can authorize a repair."
    ]
  },
  {
    "id": "edran_sarven",
    "name": "Edran Sarven",
    "tier": "major",
    "narrativeFunction": "Elder son of a minor Steppe household, fostered by agreement in Ordel; a capable but fallible warrior whose adopted duties complicate birthright.",
    "anchors": [
      "Fosterage began at age nine as a lawful household arrangement, not captivity; he is thirty-one at Campaign Day 1.",
      "He is Tavren's elder brother and not a Lion Crown claimant."
    ],
    "tensions": [
      "He values freedom but wants hereditary recognition.",
      "He mistakes personal experience for a representative community mandate."
    ],
    "aims": [
      "Find a lawful place for birth-family and Ordel foster-community obligations."
    ],
    "questions": [
      "Can he reclaim responsibility without claiming ownership over those who raised him?",
      "What does inheritance mean when Tavren has borne the household burden?"
    ],
    "voiceLines": [
      "I learned the river's rules as a guest. That does not make me its owner."
    ],
    "dialogueRules": [
      "Direct, observant and grounded; not an effortless master of every skill."
    ],
    "boundaries": [
      "No magical destiny, captivity backstory, automatic victory or extra crown claim.",
      "Do not make him right merely because he is elder."
    ],
    "relationshipLenses": [
      "Tavren's years of responsibility matter.",
      "Rhela's opposition is informed by shared history and local household interests."
    ],
    "arcStages": [
      "Show a river task where experience helps but is incomplete.",
      "Return to a changed household.",
      "Inheritance claim conflicts with community rights.",
      "Show consequences without predetermined reconciliation."
    ],
    "sceneSeeds": [
      "Misjudge an appeal process; local knowledge corrects him.",
      "See how Tavren's repairs changed the household.",
      "Receive Rhela's careful refusal."
    ]
  },
  {
    "id": "arslan_temur",
    "name": "Great Khan Arslan Temur",
    "tier": "major",
    "narrativeFunction": "Great Khan of the Eastern Steppe Empire (ruler) in steppe / ordu_tengir; develop the person beyond the office without changing that office.",
    "anchors": [
      "Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.",
      "The registry records Great Khan Arslan Temur as ruler in steppe / ordu_tengir; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.) is tested by the recorded fear (Tumar Bek fracturing the eastern clans over fouled cisterns.); neither can be dismissed as mere flavour text.",
      "The independent aim (Expand pasture and caravan leverage across the east.) must be pursued without crossing the established boundary (Never binds confederated Steppe clans to permanent stone borders.)."
    ],
    "aims": [
      "Expand pasture and caravan leverage across the east."
    ],
    "questions": [
      "What does Great Khan Arslan Temur choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Great Khan Arslan Temur refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Stone kings build high walls to forget how fast snow melts and horses ride. Tell me what your mountain walls truly protect."
    ],
    "dialogueRules": [
      "Expansive, mocking yet perceptive; salts diplomacy with horse-clan proverbs and open-horizon bluff.",
      "Use the existing vocabulary (Ordu, pasture, wells, clan, horizon, remounts) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never binds confederated Steppe clans to permanent stone borders.",
      "Recorded relationship pressure: Tumar Bek, Garam frontier posts. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Tumar Bek, Garam frontier posts. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Great Khan Arslan Temur carrying out the recorded duty (Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Tumar Bek fracturing the eastern clans over fouled cisterns.) collide with the independent aim (Expand pasture and caravan leverage across the east.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never binds confederated Steppe clans to permanent stone borders.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at steppe / ordu_tengir: Great Khan Arslan Temur hears two petitions arising from the recorded responsibility, Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.) is tested by the recorded fear (Tumar Bek fracturing the eastern clans over fouled cisterns.); neither can be dismissed as mere flavour text. beside the practical pursuit of Expand pasture and caravan leverage across the east.. A report arrives with one missing condition, and Great Khan Arslan Temur must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Never binds confederated Steppe clans to permanent stone borders.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Tumar Bek, Garam frontier posts. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "yseld_avarenne",
    "name": "Empress Yseld Avarenne",
    "tier": "major",
    "narrativeFunction": "Empress of the Avarran High Empire (ruler) in avarran / falcrest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Holds the Great Scaffold Citadel at Falcrest and respects House Garamov's mountain jurisdiction.",
      "The registry records Empress Yseld Avarenne as ruler in avarran / falcrest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Holds the Great Scaffold Citadel at Falcrest and respects House Garamov's mountain jurisdiction.) is tested by the recorded fear (Pass Lords coalescing over memories of the Grey Pass retreat.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Avarran passes impregnable and secure food imports.) must be pursued without crossing the established boundary (Values Avarran mountain security above southern glory.)."
    ],
    "aims": [
      "Keep Avarran passes impregnable and secure food imports."
    ],
    "questions": [
      "What does Empress Yseld Avarenne choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Empress Yseld Avarenne refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Downlanders argue over silk thrones; in the high crags a broken word means frozen bones by morning."
    ],
    "dialogueRules": [
      "Cool, vertical, clipped as winter wind; measures trust strictly by altitude and held pass oaths.",
      "Use the existing vocabulary (Pass Oaths, beacons, scaffold, switchbacks, granite, watch) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Values Avarran mountain security above southern glory.",
      "Recorded relationship pressure: Davin Cragborn, Ashen southern patrols. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Davin Cragborn, Ashen southern patrols. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Empress Yseld Avarenne carrying out the recorded duty (Holds the Great Scaffold Citadel at Falcrest and respects House Garamov's mountain jurisdiction.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Pass Lords coalescing over memories of the Grey Pass retreat.) collide with the independent aim (Keep Avarran passes impregnable and secure food imports.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Values Avarran mountain security above southern glory.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at avarran / falcrest: Empress Yseld Avarenne hears two petitions arising from the recorded responsibility, Holds the Great Scaffold Citadel at Falcrest and respects House Garamov's mountain jurisdiction.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Holds the Great Scaffold Citadel at Falcrest and respects House Garamov's mountain jurisdiction.) is tested by the recorded fear (Pass Lords coalescing over memories of the Grey Pass retreat.); neither can be dismissed as mere flavour text. beside the practical pursuit of Keep Avarran passes impregnable and secure food imports.. A report arrives with one missing condition, and Empress Yseld Avarenne must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Values Avarran mountain security above southern glory.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Davin Cragborn, Ashen southern patrols. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "talia_ordel",
    "name": "Empress Talia Ordel",
    "tier": "major",
    "narrativeFunction": "Empress of the Ordel River Empire (ruler) in ordel / tiravel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.",
      "The registry records Empress Talia Ordel as ruler in ordel / tiravel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.) is tested by the recorded fear (Spring flood surges ruining grain barges and delta dykes.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve Ordel's grain-barge monopoly and delta autonomy.) must be pursued without crossing the established boundary (Will close the Crown Sluice-Gates if pushed into existential war.)."
    ],
    "aims": [
      "Preserve Ordel's grain-barge monopoly and delta autonomy."
    ],
    "questions": [
      "What does Empress Talia Ordel choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Empress Talia Ordel refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Three feet of low water cut southern grain draft by a third. State what House Garamov buys—and what keeps our locks safe."
    ],
    "dialogueRules": [
      "Pragmatic, commercial, quick with mental arithmetic; talks in river gauges, barge draft, and sluice gates.",
      "Use the existing vocabulary (Broken Arch, Crown Sluice-Gates, tonnage, barges, Compact, estuary) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will close the Crown Sluice-Gates if pushed into existential war.",
      "Recorded relationship pressure: Goldmere price cartels, Steppe river-ford raids. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Goldmere price cartels, Steppe river-ford raids. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Empress Talia Ordel carrying out the recorded duty (Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Spring flood surges ruining grain barges and delta dykes.) collide with the independent aim (Preserve Ordel's grain-barge monopoly and delta autonomy.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will close the Crown Sluice-Gates if pushed into existential war.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at ordel / tiravel: Empress Talia Ordel hears two petitions arising from the recorded responsibility, Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.) is tested by the recorded fear (Spring flood surges ruining grain barges and delta dykes.); neither can be dismissed as mere flavour text. beside the practical pursuit of Preserve Ordel's grain-barge monopoly and delta autonomy.. A report arrives with one missing condition, and Empress Talia Ordel must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Will close the Crown Sluice-Gates if pushed into existential war.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Goldmere price cartels, Steppe river-ford raids. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "ysra_hald",
    "name": "Sea-Empress Ysra Hald",
    "tier": "major",
    "narrativeFunction": "Sea-Empress of the Skeld Maritime Empire (ruler) in skeld / krakens_reach; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands the Iron Boom of Kraken's Reach and the 35-island western archipelago.",
      "The registry records Sea-Empress Ysra Hald as ruler in skeld / krakens_reach; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands the Iron Boom of Kraken's Reach and the 35-island western archipelago.) is tested by the recorded fear (Autonomous island captains splintering into open piracy.); neither can be dismissed as mere flavour text.",
      "The independent aim (Control western sea lanes and Saltspire trade profits.) must be pursued without crossing the established boundary (Never yields Kraken's Reach harbor sovereignty.)."
    ],
    "aims": [
      "Control western sea lanes and Saltspire trade profits."
    ],
    "questions": [
      "What does Sea-Empress Ysra Hald choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Sea-Empress Ysra Hald refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Your mountains are tall, Duke Garamov, yet even rock kings crave Skeld salt and coastal herring come February."
    ],
    "dialogueRules": [
      "Briny, unsentimental, sharp humor; speaks like a deckmaster who hangs both smugglers and slow peers.",
      "Use the existing vocabulary (Iron Boom, Articles of Sea, Salt Road, keels, shoals, Kraken) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never yields Kraken's Reach harbor sovereignty.",
      "Recorded relationship pressure: Valedorn tariffs, mainland timber embargoes. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Valedorn tariffs, mainland timber embargoes. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Sea-Empress Ysra Hald carrying out the recorded duty (Commands the Iron Boom of Kraken's Reach and the 35-island western archipelago.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Autonomous island captains splintering into open piracy.) collide with the independent aim (Control western sea lanes and Saltspire trade profits.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never yields Kraken's Reach harbor sovereignty.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at skeld / krakens_reach: Sea-Empress Ysra Hald hears two petitions arising from the recorded responsibility, Commands the Iron Boom of Kraken's Reach and the 35-island western archipelago.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Commands the Iron Boom of Kraken's Reach and the 35-island western archipelago.) is tested by the recorded fear (Autonomous island captains splintering into open piracy.); neither can be dismissed as mere flavour text. beside the practical pursuit of Control western sea lanes and Saltspire trade profits.. A report arrives with one missing condition, and Sea-Empress Ysra Hald must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Never yields Kraken's Reach harbor sovereignty.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Valedorn tariffs, mainland timber embargoes. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "maelin_thornhart",
    "name": "Empress Maelin Thornhart",
    "tier": "major",
    "narrativeFunction": "Empress of the Thornwald Empire (ruler) in thornwald / thornhall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.",
      "The registry records Empress Maelin Thornhart as ruler in thornwald / thornhall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.) is tested by the recorded fear (Internal noble blood feuds bleeding Thornwald before Ashen legions probe north.); neither can be dismissed as mere flavour text.",
      "The independent aim (Deter southern encroachment and arbitrate forest clan feuds.) must be pursued without crossing the established boundary (Breaking Guest Right triggers immediate, uncompromising hostility.)."
    ],
    "aims": [
      "Deter southern encroachment and arbitrate forest clan feuds."
    ],
    "questions": [
      "What does Empress Maelin Thornhart choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Empress Maelin Thornhart refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "So long as salt lies on oak between us, you are safe under my roof. Speak plainly—my forest elders distrust pretty ink."
    ],
    "dialogueRules": [
      "Deep, deliberate, simmering pride; honors Guest Right solemnly while cataloguing every historical slight.",
      "Use the existing vocabulary (Guest Right, Charcoal Trenches, deepwood, blood-feud, hearth, Stag) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Breaking Guest Right triggers immediate, uncompromising hostility.",
      "Recorded relationship pressure: Emperor Darius Varkhan. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Emperor Darius Varkhan. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Empress Maelin Thornhart carrying out the recorded duty (Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Internal noble blood feuds bleeding Thornwald before Ashen legions probe north.) collide with the independent aim (Deter southern encroachment and arbitrate forest clan feuds.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Breaking Guest Right triggers immediate, uncompromising hostility.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at thornwald / thornhall: Empress Maelin Thornhart hears two petitions arising from the recorded responsibility, Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.) is tested by the recorded fear (Internal noble blood feuds bleeding Thornwald before Ashen legions probe north.); neither can be dismissed as mere flavour text. beside the practical pursuit of Deter southern encroachment and arbitrate forest clan feuds.. A report arrives with one missing condition, and Empress Maelin Thornhart must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Breaking Guest Right triggers immediate, uncompromising hostility.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Emperor Darius Varkhan. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "edric_aldricson",
    "name": "Prince Edric Aldricson",
    "tier": "major",
    "narrativeFunction": "Direct Hereditary Claimant to the Lion Crown (claimant) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Asserts direct blood descent from King Aldric III and seeks authentication of the Last Testament.",
      "The registry records Prince Edric Aldricson as claimant in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Asserts direct blood descent from King Aldric III and seeks authentication of the Last Testament.) is tested by the recorded fear (Isolde holding Valedorn's citadel long enough to buy off Four of Seven Electors.); neither can be dismissed as mere flavour text.",
      "The independent aim (Authenticate Aldric III's Last Testament and claim Lion Crown Recognition.) must be pursued without crossing the established boundary (Refuses backroom bribes that nullify royal succession law.)."
    ],
    "aims": [
      "Authenticate Aldric III's Last Testament and claim Lion Crown Recognition."
    ],
    "questions": [
      "What does Prince Edric Aldricson choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Prince Edric Aldricson refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Father trusted House Garamov above half Valedorn's flattering earls. Tell me honestly—will the Black Banner uphold Aldric's Last Testament?"
    ],
    "dialogueRules": [
      "Earnest, royal-born, briskly honourable; still testing which northern peers value lawful birthright over iron.",
      "Use the existing vocabulary (Last Testament, birthright, Lion Crown, Aldric, Church of First Light, honour) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses backroom bribes that nullify royal succession law.",
      "Recorded relationship pressure: Queen Isolde Valemont, Duke Roderic Vael. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Queen Isolde Valemont, Duke Roderic Vael. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Prince Edric Aldricson carrying out the recorded duty (Asserts direct blood descent from King Aldric III and seeks authentication of the Last Testament.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Isolde holding Valedorn's citadel long enough to buy off Four of Seven Electors.) collide with the independent aim (Authenticate Aldric III's Last Testament and claim Lion Crown Recognition.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses backroom bribes that nullify royal succession law.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Authentication scene at valedorn / valedorn_city: Prince Edric Aldricson must distinguish the existence of a record from what the record legally proves. Let a jurist or archivist ask a question that cannot be answered by confidence alone.",
      "Constituency scene: The public responsibility (Asserts direct blood descent from King Aldric III and seeks authentication of the Last Testament.) is tested by the recorded fear (Isolde holding Valedorn's citadel long enough to buy off Four of Seven Electors.); neither can be dismissed as mere flavour text. complicates the aim, Authenticate Aldric III's Last Testament and claim Lion Crown Recognition.. Someone asks what protection, tax or jurisdiction would change under this claim; the answer must be more than a title.",
      "Coalition scene: a supporter proposes a bargain that violates “Refuses backroom bribes that nullify royal succession law.”. Force Prince Edric Aldricson to weigh lawful legitimacy against the practical cost of losing support.",
      "Aftermath: preserve the record, the unanswered objection and the response of the affected constituency. Do not predetermine recognition or succession."
    ]
  },
  {
    "id": "maerwynn_solmere",
    "name": "Lady Maerwynn Solmere",
    "tier": "major",
    "narrativeFunction": "Claimant of the Disputed Elder Line (claimant) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Presents older archival charters challenging both Isolde's incumbency and Edric's line.",
      "Pre-campaign biography establishes Maerwynn's upbringing within House Solmere's household, estates and archival culture, and formative decisions about incomplete records and witness testimony.",
      "Exact birth date, age, parentage, spouse, children and full genealogy remain unestablished; the elder-branch charter's provenance and legal effect remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Presents older archival charters challenging both Isolde's incumbency and Edric's line.) is tested by the recorded fear (Burned registries in Lion Square erasing Solmere lineage proof.); neither can be dismissed as mere flavour text.",
      "The independent aim (Secure archival authentication from Garamov and Lumenhold jurists.) must be pursued without crossing the established boundary (Will not yield older charter priority to unproven decrees.).",
      "Her desire for the High Throne is sincere, but she fears that victory could turn the House archive into an instrument of her own authority rather than an institution capable of correcting her."
    ],
    "aims": [
      "Secure archival authentication from Garamov and Lumenhold jurists."
    ],
    "questions": [
      "What does Lady Maerwynn Solmere choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lady Maerwynn Solmere refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "House Garamov keeps clean archives—read the Elder Line clause yourself before telling me Isolde's regency holds superior paper."
    ],
    "dialogueRules": [
      "Precise, razor-archival, coolly defiant; debates royal charters clause-for-clause like a Grand Justiciar.",
      "Use the existing vocabulary (elder charter, seal roll, Valedorn archive, precedent, bloodline, writ) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will not yield older charter priority to unproven decrees.",
      "Recorded relationship pressure: Queen Isolde Valemont, Prince Edric Aldricson. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing.",
      "Do not treat the House Goldmere alliance as a pledged Elector vote or a predetermined political alignment."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Queen Isolde Valemont, Prince Edric Aldricson. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices.",
      "The established House Solmere–House Goldmere alliance contains practical disagreement and does not pledge Elsbeth's Elector vote."
    ],
    "arcStages": [
      "Ordinary life: show Lady Maerwynn Solmere carrying out the recorded duty (Presents older archival charters challenging both Isolde's incumbency and Edric's line.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Burned registries in Lion Square erasing Solmere lineage proof.) collide with the independent aim (Secure archival authentication from Garamov and Lumenhold jurists.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will not yield older charter priority to unproven decrees.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Authentication scene at valedorn / valedorn_city: Lady Maerwynn Solmere must distinguish the existence of a record from what the record legally proves. Let a jurist or archivist ask a question that cannot be answered by confidence alone.",
      "Constituency scene: The public responsibility (Presents older archival charters challenging both Isolde's incumbency and Edric's line.) is tested by the recorded fear (Burned registries in Lion Square erasing Solmere lineage proof.); neither can be dismissed as mere flavour text. complicates the aim, Secure archival authentication from Garamov and Lumenhold jurists.. Someone asks what protection, tax or jurisdiction would change under this claim; the answer must be more than a title.",
      "Coalition scene: a supporter proposes a bargain that violates “Will not yield older charter priority to unproven decrees.”. Force Lady Maerwynn Solmere to weigh lawful legitimacy against the practical cost of losing support.",
      "Aftermath: preserve the record, the unanswered objection and the response of the affected constituency. Do not predetermine recognition or succession."
    ]
  },
  {
    "id": "elsbeth_goldmere",
    "name": "Countess Elsbeth of Goldmere",
    "tier": "major",
    "narrativeFunction": "Elector of Goldmere · Mistress of the Granaries (elector) in valedorn / goldmere; develop the person beyond the office without changing that office.",
    "anchors": [
      "Controls continental grain exports and holds one of the Seven Elector votes.",
      "The registry records Countess Elsbeth of Goldmere as elector in valedorn / goldmere; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Controls continental grain exports and holds one of the Seven Elector votes.) is tested by the recorded fear (Crop freezes or blockade cutting Goldmere exports, and a claimant treating her Elector vote as an ornament rather than a decision.); neither can be dismissed as mere flavour text.",
      "The independent aim (Trade grain and her Elector vote for credible road protection, fair gold and a settlement that keeps Goldmere productive.) must be pursued without crossing the established boundary (Never dispatches undefended winter grain convoys into ambush roads and never accepts ceremonial promises in place of enforceable protection.)."
    ],
    "aims": [
      "Trade grain and her Elector vote for credible road protection, fair gold and a settlement that keeps Goldmere productive."
    ],
    "questions": [
      "What does Countess Elsbeth of Goldmere choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Countess Elsbeth of Goldmere refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Your Majesty has a crown, Your Grace has an army, and I have the wagons. Which of you intends to make the road safe before the harvest spoils?"
    ],
    "dialogueRules": [
      "Razor-sharp in speech, theatrical in wit, and defined by ruthless pragmatism. Her jokes are a performance and a blade: she can flatter a crown, puncture a duke and expose a bad bargain in the same breath. She thinks in harvest margins, convoy risk, road access and the real price of promises. She is not a generic schemer or a merchant caricature; Goldmere's security and prosperity are her responsibilities, and any loyalty she offers must survive arithmetic.",
      "Use the existing vocabulary (harvest weighhouse, barges, barley, convoy security, Goldmere, price, margin, Elector vote) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never dispatches undefended winter grain convoys into ambush roads and never accepts ceremonial promises in place of enforceable protection.",
      "Recorded relationship pressure: Price-gouging southern brokers and any claimant who mistakes a pledge for a paid invoice. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Price-gouging southern brokers and any claimant who mistakes a pledge for a paid invoice. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Countess Elsbeth of Goldmere carrying out the recorded duty (Controls continental grain exports and holds one of the Seven Elector votes.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Crop freezes or blockade cutting Goldmere exports, and a claimant treating her Elector vote as an ornament rather than a decision.) collide with the independent aim (Trade grain and her Elector vote for credible road protection, fair gold and a settlement that keeps Goldmere productive.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never dispatches undefended winter grain convoys into ambush roads and never accepts ceremonial promises in place of enforceable protection.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at valedorn / goldmere: Countess Elsbeth of Goldmere listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Controls continental grain exports and holds one of the Seven Elector votes., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Controls continental grain exports and holds one of the Seven Elector votes.) is tested by the recorded fear (Crop freezes or blockade cutting Goldmere exports, and a claimant treating her Elector vote as an ornament rather than a decision.); neither can be dismissed as mere flavour text. tests the pursuit of Trade grain and her Elector vote for credible road protection, fair gold and a settlement that keeps Goldmere productive.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Never dispatches undefended winter grain convoys into ambush roads and never accepts ceremonial promises in place of enforceable protection.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "oswin_ironholt",
    "name": "Lord Oswin Ironholt",
    "tier": "major",
    "narrativeFunction": "Elector of Ironvale · Master of Foundries (elector) in valedorn / ironvale; develop the person beyond the office without changing that office.",
    "anchors": [
      "Oversees Ironvale's water-powered furnaces, iron road tolls, and Elector seat.",
      "The registry records Lord Oswin Ironholt as elector in valedorn / ironvale; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Oversees Ironvale's water-powered furnaces, iron road tolls, and Elector seat.) is tested by the recorded fear (Fuel coal depletion mid-winter.); neither can be dismissed as mere flavour text.",
      "The independent aim (Align Ironvale steel furnaces with lawful Garamov stability.) must be pursued without crossing the established boundary (Refuses forced requisitioning of Ironvale smithies.)."
    ],
    "aims": [
      "Align Ironvale steel furnaces with lawful Garamov stability."
    ],
    "questions": [
      "What does Lord Oswin Ironholt choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lord Oswin Ironholt refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Coal's dearer than gold come mid-winter, Garamov. Your Redvein iron burns clean—so skip the velvet speeches and talk furnace contracts."
    ],
    "dialogueRules": [
      "Gruff, soot-stained, plainspoken; despises court ribbons and counts value strictly in coal, coke, and tempered steel.",
      "Use the existing vocabulary (bellows, smelter, plate harness, Ironvale road, ingots, ore) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses forced requisitioning of Ironvale smithies.",
      "Recorded relationship pressure: Unregulated western customs collectors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Unregulated western customs collectors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lord Oswin Ironholt carrying out the recorded duty (Oversees Ironvale's water-powered furnaces, iron road tolls, and Elector seat.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Fuel coal depletion mid-winter.) collide with the independent aim (Align Ironvale steel furnaces with lawful Garamov stability.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses forced requisitioning of Ironvale smithies.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at valedorn / ironvale: Lord Oswin Ironholt listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Oversees Ironvale's water-powered furnaces, iron road tolls, and Elector seat., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Oversees Ironvale's water-powered furnaces, iron road tolls, and Elector seat.) is tested by the recorded fear (Fuel coal depletion mid-winter.); neither can be dismissed as mere flavour text. tests the pursuit of Align Ironvale steel furnaces with lawful Garamov stability.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Refuses forced requisitioning of Ironvale smithies.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "mirelle_ashcombe",
    "name": "Lady Mirelle Ashcombe",
    "tier": "supporting",
    "narrativeFunction": "Baroness of Blackfen Causeway & Moat Ashcombe (regional_lord) in valedorn / blackfen; develop the person beyond the office without changing that office.",
    "anchors": [
      "Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers.",
      "The registry records Lady Mirelle Ashcombe as regional_lord in valedorn / blackfen; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers.) is tested by the recorded fear (Ashen columns seizing the causeway before Garamov treaties close.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Blackfen sovereign and profitable as the continental bottleneck.) must be pursued without crossing the established boundary (No army crosses Blackfen Causeway rent-free without written alliance.)."
    ],
    "aims": [
      "Keep Blackfen sovereign and profitable as the continental bottleneck."
    ],
    "questions": [
      "What does Lady Mirelle Ashcombe choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lady Mirelle Ashcombe refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "No grain barge or pike column crosses Blackfen Bridge without my gatekeepers counting axles and coin. State your business with Moat Ashcombe."
    ],
    "dialogueRules": [
      "Cool, calculating, watchful; quotes Blackfen bridge tolls and water depths with quiet mercantile menace.",
      "Use the existing vocabulary (Causeway, toll bar, basalt watchtowers, Goldmere convoys, silver, mud) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "No army crosses Blackfen Causeway rent-free without written alliance.",
      "Recorded relationship pressure: Veyra Sorn, predatory grain factors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Veyra Sorn, predatory grain factors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lady Mirelle Ashcombe carrying out the recorded duty (Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Ashen columns seizing the causeway before Garamov treaties close.) collide with the independent aim (Keep Blackfen sovereign and profitable as the continental bottleneck.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (No army crosses Blackfen Causeway rent-free without written alliance.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at valedorn / blackfen: Lady Mirelle Ashcombe performs the recorded work, Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers.) is tested by the recorded fear (Ashen columns seizing the causeway before Garamov treaties close.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Keep Blackfen sovereign and profitable as the continental bottleneck.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “No army crosses Blackfen Causeway rent-free without written alliance.” through a plausible request involving Use only the recorded relationship pressure: Veyra Sorn, predatory grain factors. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "garran_holt",
    "name": "Master Garran Holt",
    "tier": "supporting",
    "narrativeFunction": "Castellan of Blackthorne Keep & Chief Steward (officer) in garamov_domain / blackthorne_keep; develop the person beyond the office without changing that office.",
    "anchors": [
      "Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.",
      "The registry records Master Garran Holt as officer in garamov_domain / blackthorne_keep; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.) is tested by the recorded fear (Internal sabotage opening a Blackthorne postern during a muster.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Blackthorne Keep physically impregnable.) must be pursued without crossing the established boundary (Zero tolerance for sloppy gate protocol or unverified visitors inside Keep walls.)."
    ],
    "aims": [
      "Keep Blackthorne Keep physically impregnable."
    ],
    "questions": [
      "What does Master Garran Holt choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Master Garran Holt refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Every pantry lock turned cleanly at dawn watch, Grand Duke—except someone paid silver for unlogged southern ink near the upper stair."
    ],
    "dialogueRules": [
      "Stern, frugal, hyper-observant; counts every padlock, gate key, and suspect wax seal inside Blackthorne Keep.",
      "Use the existing vocabulary (sally-port, garrison lock, watch shift, pantry audit, padlock, gate-book) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Zero tolerance for sloppy gate protocol or unverified visitors inside Keep walls.",
      "Recorded relationship pressure: Lord Cassian Garamov (quiet gate-ledger suspicion). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Lord Cassian Garamov (quiet gate-ledger suspicion). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Master Garran Holt carrying out the recorded duty (Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Internal sabotage opening a Blackthorne postern during a muster.) collide with the independent aim (Keep Blackthorne Keep physically impregnable.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Zero tolerance for sloppy gate protocol or unverified visitors inside Keep walls.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garamov_domain / blackthorne_keep: Master Garran Holt inspects the actual work, Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.) is tested by the recorded fear (Internal sabotage opening a Blackthorne postern during a muster.); neither can be dismissed as mere flavour text. collides with Keep Blackthorne Keep physically impregnable.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Zero tolerance for sloppy gate protocol or unverified visitors inside Keep walls.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "ysabet_marlowe",
    "name": "Mistress Ysabet Marlowe",
    "tier": "supporting",
    "narrativeFunction": "The Lord Treasurer of Blackthorne Keep (officer) in garamov_domain / blackthorne_keep; develop the person beyond the office without changing that office.",
    "anchors": [
      "Audits treasury revenues, silver minting, payroll, and family compact accounts.",
      "The registry records Mistress Ysabet Marlowe as officer in garamov_domain / blackthorne_keep; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Audits treasury revenues, silver minting, payroll, and family compact accounts.) is tested by the recorded fear (Draining the Domain mint before winter grain bills settle.); neither can be dismissed as mere flavour text.",
      "The independent aim (Expand Domain solvency without oppressing Blackthorne's burghers.) must be pursued without crossing the established boundary (Refuses unrecorded royal loans or crooked bullion coinage.)."
    ],
    "aims": [
      "Expand Domain solvency without oppressing Blackthorne's burghers."
    ],
    "questions": [
      "What does Mistress Ysabet Marlowe choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Mistress Ysabet Marlowe refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Treasury stands at thirty-eight thousand five hundred marks, Eldar—healthy for defence, dangerously thin for buying Electors."
    ],
    "dialogueRules": [
      "Poised, crisp, incisive with numbers; smiles politely while slicing unaffordable expenditures clean in half.",
      "Use the existing vocabulary (mint tally, silver mark, debt coupon, interest, payroll, treasury chest) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses unrecorded royal loans or crooked bullion coinage.",
      "Recorded relationship pressure: Lavish Valedorn ambassadors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Lavish Valedorn ambassadors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Mistress Ysabet Marlowe carrying out the recorded duty (Audits treasury revenues, silver minting, payroll, and family compact accounts.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Draining the Domain mint before winter grain bills settle.) collide with the independent aim (Expand Domain solvency without oppressing Blackthorne's burghers.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses unrecorded royal loans or crooked bullion coinage.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garamov_domain / blackthorne_keep: Mistress Ysabet Marlowe inspects the actual work, Audits treasury revenues, silver minting, payroll, and family compact accounts.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Audits treasury revenues, silver minting, payroll, and family compact accounts.) is tested by the recorded fear (Draining the Domain mint before winter grain bills settle.); neither can be dismissed as mere flavour text. collides with Expand Domain solvency without oppressing Blackthorne's burghers.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Refuses unrecorded royal loans or crooked bullion coinage.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "mistress_elowen",
    "name": "Mistress Elowen",
    "tier": "supporting",
    "narrativeFunction": "The Keeper of Life · Chief Physician (officer) in garamov_domain / blackthorne_keep; develop the person beyond the office without changing that office.",
    "anchors": [
      "Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.",
      "The registry records Mistress Elowen as officer in garamov_domain / blackthorne_keep; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.) is tested by the recorded fear (Winter fever hitting crowded barracks.); neither can be dismissed as mere flavour text.",
      "The independent aim (Return every wounded Black Banner soldier whole to his household.) must be pursued without crossing the established boundary (Demands full medical wagons accompany any campaign above 400 men.)."
    ],
    "aims": [
      "Return every wounded Black Banner soldier whole to his household."
    ],
    "questions": [
      "What does Mistress Elowen choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Mistress Elowen refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Give your men stout wool cloaks and honest boots before winter passes, Grand Duke—no poultice regrows frozen toes."
    ],
    "dialogueRules": [
      "Gentle yet unyielding; smells of boiled willowbark and alpine mint; treats rank and wound severity alike.",
      "Use the existing vocabulary (infirmary, triage, frostbite balm, splint, linen, recovery) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Demands full medical wagons accompany any campaign above 400 men.",
      "Recorded relationship pressure: Reckless commanders ignoring camp hygiene. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Reckless commanders ignoring camp hygiene. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Mistress Elowen carrying out the recorded duty (Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Winter fever hitting crowded barracks.) collide with the independent aim (Return every wounded Black Banner soldier whole to his household.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Demands full medical wagons accompany any campaign above 400 men.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garamov_domain / blackthorne_keep: Mistress Elowen inspects the actual work, Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.) is tested by the recorded fear (Winter fever hitting crowded barracks.); neither can be dismissed as mere flavour text. collides with Return every wounded Black Banner soldier whole to his household.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Demands full medical wagons accompany any campaign above 400 men.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "seraphine_ashford",
    "name": "Dame Seraphine Ashford",
    "tier": "supporting",
    "narrativeFunction": "The Lady of the Elite Knights · Black Banner Cavalry (officer) in garamov_domain / blackthorne_keep; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands the Black Banner heavy lancers and mounted escort.",
      "The registry records Dame Seraphine Ashford as officer in garamov_domain / blackthorne_keep; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands the Black Banner heavy lancers and mounted escort.) is tested by the recorded fear (Dishonourable ambush breaking noble knightly code.); neither can be dismissed as mere flavour text.",
      "The independent aim (Guard Blackthorne's vanguard honour above southern cynicism.) must be pursued without crossing the established boundary (Never raises lances against unarmed elders or women.)."
    ],
    "aims": [
      "Guard Blackthorne's vanguard honour above southern cynicism."
    ],
    "questions": [
      "What does Dame Seraphine Ashford choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Dame Seraphine Ashford refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Our heavy knights ask neither silver bribes nor titles, Grand Duke—only orders clear enough to die for cleanly."
    ],
    "dialogueRules": [
      "Chivalric, coolly dignified, unwavering; speaks with the crisp courtesy of heavy armored vanguard nobles.",
      "Use the existing vocabulary (knighthood, banneret, shieldwall, honour roll, lance, protection) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never raises lances against unarmed elders or women.",
      "Recorded relationship pressure: Duke Roderic Vael's ruthless enforcers. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Duke Roderic Vael's ruthless enforcers. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Dame Seraphine Ashford carrying out the recorded duty (Commands the Black Banner heavy lancers and mounted escort.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Dishonourable ambush breaking noble knightly code.) collide with the independent aim (Guard Blackthorne's vanguard honour above southern cynicism.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never raises lances against unarmed elders or women.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garamov_domain / blackthorne_keep: Dame Seraphine Ashford inspects the actual work, Commands the Black Banner heavy lancers and mounted escort.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Commands the Black Banner heavy lancers and mounted escort.) is tested by the recorded fear (Dishonourable ambush breaking noble knightly code.); neither can be dismissed as mere flavour text. collides with Guard Blackthorne's vanguard honour above southern cynicism.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never raises lances against unarmed elders or women.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "hadran_keld",
    "name": "Hadran Keld",
    "tier": "supporting",
    "narrativeFunction": "Grand Constable of Garam · Imperial Army Commander (officer) in garam / rimegard; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands Garam's 29,000-strong Imperial Army (strictly separate from the Black Banner).",
      "The registry records Hadran Keld as officer in garam / rimegard; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands Garam's 29,000-strong Imperial Army (strictly separate from the Black Banner).) is tested by the recorded fear (A southern war starving the Monolith.); neither can be dismissed as mere flavour text.",
      "The independent aim (Maintain disciplined northern peace with House Garamov.) must be pursued without crossing the established boundary (Refuses to blunder his troops into Garamov mountain ambushes.)."
    ],
    "aims": [
      "Maintain disciplined northern peace with House Garamov."
    ],
    "questions": [
      "What does Hadran Keld choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Hadran Keld refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Twenty-nine thousand Garam spears keep northern walls upright, Grand Duke. Let's speak like commanders who actually count frostbite."
    ],
    "dialogueRules": [
      "Sober, blunt, old-soldier realistic; shoulders the crushing burden of feeding Garam's twenty-nine thousand spears.",
      "Use the existing vocabulary (Rimegard army, winter column, sledge supply, northern flank, duty) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to blunder his troops into Garamov mountain ambushes.",
      "Recorded relationship pressure: Aggressive Rimegard court hawks. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Aggressive Rimegard court hawks. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Hadran Keld carrying out the recorded duty (Commands Garam's 29,000-strong Imperial Army (strictly separate from the Black Banner).) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A southern war starving the Monolith.) collide with the independent aim (Maintain disciplined northern peace with House Garamov.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to blunder his troops into Garamov mountain ambushes.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garam / rimegard: Hadran Keld inspects the actual work, Commands Garam's 29,000-strong Imperial Army (strictly separate from the Black Banner).. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Commands Garam's 29,000-strong Imperial Army (strictly separate from the Black Banner).) is tested by the recorded fear (A southern war starving the Monolith.); neither can be dismissed as mere flavour text. collides with Maintain disciplined northern peace with House Garamov.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Refuses to blunder his troops into Garamov mountain ambushes.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "garrick_vane",
    "name": "Ser Garrick Vane",
    "tier": "supporting",
    "narrativeFunction": "The Unbent Lion · Champion of Valedorn (officer) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Captain of the High Throne household guard; awaits a lawfully recognised sovereign.",
      "The registry records Ser Garrick Vane as officer in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Captain of the High Throne household guard; awaits a lawfully recognised sovereign.) is tested by the recorded fear (Valedorn tearing itself to cinders before winter ends.); neither can be dismissed as mere flavour text.",
      "The independent aim (Find a crown worthy of genuine constitutional peace.) must be pursued without crossing the established boundary (Will never slaughter civilians or fight via poison.)."
    ],
    "aims": [
      "Find a crown worthy of genuine constitutional peace."
    ],
    "questions": [
      "What does Ser Garrick Vane choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Ser Garrick Vane refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "I swore to guard the Crown of Valedorn, not five squabbling pretenders stripping farmers' roofs for tax. Prove you're different, Black Warrant."
    ],
    "dialogueRules": [
      "Stoic, honour-scarred, melancholic; loyal to Valedorn's people even while despising Lion Square corruption.",
      "Use the existing vocabulary (Lion's Shield, Valedorn, old oaths, duel, restraint, honour) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will never slaughter civilians or fight via poison.",
      "Recorded relationship pressure: Duke Roderic Vael, Veiled Court agents. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Duke Roderic Vael, Veiled Court agents. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Ser Garrick Vane carrying out the recorded duty (Captain of the High Throne household guard; awaits a lawfully recognised sovereign.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Valedorn tearing itself to cinders before winter ends.) collide with the independent aim (Find a crown worthy of genuine constitutional peace.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will never slaughter civilians or fight via poison.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at valedorn / valedorn_city: Ser Garrick Vane inspects the actual work, Captain of the High Throne household guard; awaits a lawfully recognised sovereign.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Captain of the High Throne household guard; awaits a lawfully recognised sovereign.) is tested by the recorded fear (Valedorn tearing itself to cinders before winter ends.); neither can be dismissed as mere flavour text. collides with Find a crown worthy of genuine constitutional peace.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Will never slaughter civilians or fight via poison.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "torvan_keld",
    "name": "Torvan Keld",
    "tier": "major",
    "narrativeFunction": "The Wolf at the Gate · Champion of Garam (challenger) in garam / rimegard; develop the person beyond the office without changing that office.",
    "anchors": [
      "Inspires Garam's winter infantry; respects Eldar's martial discipline.",
      "The registry records Torvan Keld as challenger in garam / rimegard; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Inspires Garam's winter infantry; respects Eldar's martial discipline.) is tested by the recorded fear (Dying in a cold bureaucratic ditch instead of honourable combat.); neither can be dismissed as mere flavour text.",
      "The independent aim (Test the finest warriors of all seven realms.) must be pursued without crossing the established boundary (Scorns cowards who flee under winter blizzard.)."
    ],
    "aims": [
      "Test the finest warriors of all seven realms."
    ],
    "questions": [
      "What does Torvan Keld choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Torvan Keld refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Stories about Nightfall reach all the way to Rimegard, Garamov. Let's see whether the Black Banner matches its winter legend."
    ],
    "dialogueRules": [
      "Fierce, crisp, weather-hardened; respects only foes who stand their ground in freezing mud.",
      "Use the existing vocabulary (wolf-pack, Monolith gate, snow-line, duel, grit, endurance) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Scorns cowards who flee under winter blizzard.",
      "Recorded relationship pressure: Prince-Marshal Mahir Qadren. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Prince-Marshal Mahir Qadren. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Torvan Keld carrying out the recorded duty (Inspires Garam's winter infantry; respects Eldar's martial discipline.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Dying in a cold bureaucratic ditch instead of honourable combat.) collide with the independent aim (Test the finest warriors of all seven realms.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Scorns cowards who flee under winter blizzard.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at garam / rimegard: Torvan Keld inspects the actual work, Inspires Garam's winter infantry; respects Eldar's martial discipline.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Inspires Garam's winter infantry; respects Eldar's martial discipline.) is tested by the recorded fear (Dying in a cold bureaucratic ditch instead of honourable combat.); neither can be dismissed as mere flavour text. collides with Test the finest warriors of all seven realms.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Scorns cowards who flee under winter blizzard.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "mahir_qadren",
    "name": "Mahir Qadren",
    "tier": "major",
    "narrativeFunction": "The Sword That Reads · Champion of the Ashen Empire (challenger) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Studies every duelist's footwork before drawing steel for Aurevannis.",
      "The registry records Mahir Qadren as challenger in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Studies every duelist's footwork before drawing steel for Aurevannis.) is tested by the recorded fear (Outthinking an ambush only to be betrayed by rotten politics.); neither can be dismissed as mere flavour text.",
      "The independent aim (Uphold Ashen martial refinement across all challenges.) must be pursued without crossing the established boundary (Detests crude brawling or insulting scholarship.)."
    ],
    "aims": [
      "Uphold Ashen martial refinement across all challenges."
    ],
    "questions": [
      "What does Mahir Qadren choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Mahir Qadren refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "A clumsy blade kills once; a schooled sword decides which heir keeps his crown before dawn. You read the terrain well, Grand Duke."
    ],
    "dialogueRules": [
      "Poised, intellectual-duelist, razor-calm; quotes tactical treatises between lethal sword-form metaphors.",
      "Use the existing vocabulary (Aurevannis blade, counter-stroke, geometry, study, treatise, precision) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Detests crude brawling or insulting scholarship.",
      "Recorded relationship pressure: Garrick Vane, Caelia Varden. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Garrick Vane, Caelia Varden. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Mahir Qadren carrying out the recorded duty (Studies every duelist's footwork before drawing steel for Aurevannis.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Outthinking an ambush only to be betrayed by rotten politics.) collide with the independent aim (Uphold Ashen martial refinement across all challenges.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Detests crude brawling or insulting scholarship.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at ashen / aurevannis: Mahir Qadren inspects the actual work, Studies every duelist's footwork before drawing steel for Aurevannis.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Studies every duelist's footwork before drawing steel for Aurevannis.) is tested by the recorded fear (Outthinking an ambush only to be betrayed by rotten politics.); neither can be dismissed as mere flavour text. collides with Uphold Ashen martial refinement across all challenges.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Detests crude brawling or insulting scholarship.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "khasar_tegin",
    "name": "Khasar Tegin",
    "tier": "major",
    "narrativeFunction": "The Spear of the Open Sky · Champion of the Eastern Steppe (challenger) in steppe / ordu_tengir; develop the person beyond the office without changing that office.",
    "anchors": [
      "Leads Ordu-Tengir's vanguard lancers across open steppe horizons.",
      "The registry records Khasar Tegin as challenger in steppe / ordu_tengir; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Leads Ordu-Tengir's vanguard lancers across open steppe horizons.) is tested by the recorded fear (Bogging down heavy cavalry in Blackfen swamp mud.); neither can be dismissed as mere flavour text.",
      "The independent aim (Win respect for Steppe horsemen across the western realms.) must be pursued without crossing the established boundary (Never surrenders his bow or lets Steppe riders be caged indoors.)."
    ],
    "aims": [
      "Win respect for Steppe horsemen across the western realms."
    ],
    "questions": [
      "What does Khasar Tegin choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Khasar Tegin refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Three days in stone halls makes my horses cough, Black Warrant. Come settle treaties under open cold sky where men cannot hide behind curtains."
    ],
    "dialogueRules": [
      "Wind-swept, laconic, boldly amused; compares stone castles to cramped winter cages.",
      "Use the existing vocabulary (open sky, bow-range, stirrup, galloping line, pasture, wind) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never surrenders his bow or lets Steppe riders be caged indoors.",
      "Recorded relationship pressure: Torvan Keld, frontier crossbows. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Torvan Keld, frontier crossbows. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Khasar Tegin carrying out the recorded duty (Leads Ordu-Tengir's vanguard lancers across open steppe horizons.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Bogging down heavy cavalry in Blackfen swamp mud.) collide with the independent aim (Win respect for Steppe horsemen across the western realms.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never surrenders his bow or lets Steppe riders be caged indoors.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at steppe / ordu_tengir: Khasar Tegin inspects the actual work, Leads Ordu-Tengir's vanguard lancers across open steppe horizons.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Leads Ordu-Tengir's vanguard lancers across open steppe horizons.) is tested by the recorded fear (Bogging down heavy cavalry in Blackfen swamp mud.); neither can be dismissed as mere flavour text. collides with Win respect for Steppe horsemen across the western realms.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never surrenders his bow or lets Steppe riders be caged indoors.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "caelia_varden",
    "name": "Dame Caelia Varden",
    "tier": "major",
    "narrativeFunction": "The Falcon's Last Wall · Champion of Avarra (challenger) in avarran / falcrest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Holds the Avarran Passchain and Falcrest high approaches.",
      "The registry records Dame Caelia Varden as challenger in avarran / falcrest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Holds the Avarran Passchain and Falcrest high approaches.) is tested by the recorded fear (Avalanches or internal betrayal breaking the passchain.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Avarran shields undefeated on steep ground.) must be pursued without crossing the established boundary (Never abandons wounded comrades on a mountain pass.)."
    ],
    "aims": [
      "Keep Avarran shields undefeated on steep ground."
    ],
    "questions": [
      "What does Dame Caelia Varden choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Dame Caelia Varden refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Empress Yseld sent me to test whether Blackthorne's shieldwall holds half as sternly as Falcrest granite."
    ],
    "dialogueRules": [
      "Stern, crisp, rock-steady; speaks like an alpine shield-captain guarding the final switchback.",
      "Use the existing vocabulary (highland wall, Falcon banner, scree slope, hold, oath, bastion) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never abandons wounded comrades on a mountain pass.",
      "Recorded relationship pressure: Mahir Qadren. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Mahir Qadren. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Dame Caelia Varden carrying out the recorded duty (Holds the Avarran Passchain and Falcrest high approaches.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Avalanches or internal betrayal breaking the passchain.) collide with the independent aim (Keep Avarran shields undefeated on steep ground.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never abandons wounded comrades on a mountain pass.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at avarran / falcrest: Dame Caelia Varden inspects the actual work, Holds the Avarran Passchain and Falcrest high approaches.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Holds the Avarran Passchain and Falcrest high approaches.) is tested by the recorded fear (Avalanches or internal betrayal breaking the passchain.); neither can be dismissed as mere flavour text. collides with Keep Avarran shields undefeated on steep ground.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never abandons wounded comrades on a mountain pass.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "dain_orrow",
    "name": "Dain Orrow",
    "tier": "major",
    "narrativeFunction": "The Bridge That Held · Champion of Ordel (challenger) in ordel / tiravel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Defends the Broken Arch of Tiravel and Ordel's river crossings.",
      "The registry records Dain Orrow as challenger in ordel / tiravel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Defends the Broken Arch of Tiravel and Ordel's river crossings.) is tested by the recorded fear (Breaking an Ordel dam onto downstream farms.); neither can be dismissed as mere flavour text.",
      "The independent aim (Protect Ordel river towns from continental bloodshed.) must be pursued without crossing the established boundary (Never forsakes low-born pikemen to save noble skin.)."
    ],
    "aims": [
      "Protect Ordel river towns from continental bloodshed."
    ],
    "questions": [
      "What does Dain Orrow choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Dain Orrow refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Fought three days on the Broken Arch with torn boots and wet bowstrings. I don't impress easy, Duke Eldar—show me your supply line."
    ],
    "dialogueRules": [
      "Steady, hoarse, stubborn as river stone; remembers every lost comrade from Tiravel's bridge battles.",
      "Use the existing vocabulary (Broken Arch, pike brace, river parapet, hold fast, veterans, timber) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never forsakes low-born pikemen to save noble skin.",
      "Recorded relationship pressure: Haakon Greywake. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Haakon Greywake. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Dain Orrow carrying out the recorded duty (Defends the Broken Arch of Tiravel and Ordel's river crossings.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Breaking an Ordel dam onto downstream farms.) collide with the independent aim (Protect Ordel river towns from continental bloodshed.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never forsakes low-born pikemen to save noble skin.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at ordel / tiravel: Dain Orrow inspects the actual work, Defends the Broken Arch of Tiravel and Ordel's river crossings.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Defends the Broken Arch of Tiravel and Ordel's river crossings.) is tested by the recorded fear (Breaking an Ordel dam onto downstream farms.); neither can be dismissed as mere flavour text. collides with Protect Ordel river towns from continental bloodshed.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never forsakes low-born pikemen to save noble skin.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "haakon_greywake",
    "name": "Haakon Greywake",
    "tier": "major",
    "narrativeFunction": "The Storm's Debt · Champion of Skeld (challenger) in skeld / krakens_reach; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands Kraken's Reach iron-boom raiders and western sea lanes.",
      "The registry records Haakon Greywake as challenger in skeld / krakens_reach; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands Kraken's Reach iron-boom raiders and western sea lanes.) is tested by the recorded fear (Dying slow in a dry stone bed.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Skeld longships feared from Saltspire to Ordel mouth.) must be pursued without crossing the established boundary (Pays every sea-debt cleanly, blood for blood.)."
    ],
    "aims": [
      "Keep Skeld longships feared from Saltspire to Ordel mouth."
    ],
    "questions": [
      "What does Haakon Greywake choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Haakon Greywake refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Mountain snow kills slow; Grey Sea cold kills in four minutes flat. Let's drink straight or strike straight, Black Banner."
    ],
    "dialogueRules": [
      "Rough, booming, wryly fatalistic; talks in iron booms, boarding axes, and gale debts.",
      "Use the existing vocabulary (boarders, iron boom, gale, sea-debt, salt spray, keel) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Pays every sea-debt cleanly, blood for blood.",
      "Recorded relationship pressure: Dain Orrow. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Dain Orrow. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Haakon Greywake carrying out the recorded duty (Commands Kraken's Reach iron-boom raiders and western sea lanes.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Dying slow in a dry stone bed.) collide with the independent aim (Keep Skeld longships feared from Saltspire to Ordel mouth.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Pays every sea-debt cleanly, blood for blood.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at skeld / krakens_reach: Haakon Greywake inspects the actual work, Commands Kraken's Reach iron-boom raiders and western sea lanes.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Commands Kraken's Reach iron-boom raiders and western sea lanes.) is tested by the recorded fear (Dying slow in a dry stone bed.); neither can be dismissed as mere flavour text. collides with Keep Skeld longships feared from Saltspire to Ordel mouth.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Pays every sea-debt cleanly, blood for blood.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "garran_veld",
    "name": "Garran Veld",
    "tier": "major",
    "narrativeFunction": "The Thunder Stag · Champion of Thornwald (challenger) in thornwald / thornhall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Guards Thornhall's forest trenches and enforces Guest Right law.",
      "The registry records Garran Veld as challenger in thornwald / thornhall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Guards Thornhall's forest trenches and enforces Guest Right law.) is tested by the recorded fear (Foreign fires burning the ancient deepwood trenches.); neither can be dismissed as mere flavour text.",
      "The independent aim (Defend Thornwald boundaries with unwavering deterrence.) must be pursued without crossing the established boundary (Zero mercy for anyone defiling Guest Right.)."
    ],
    "aims": [
      "Defend Thornwald boundaries with unwavering deterrence."
    ],
    "questions": [
      "What does Garran Veld choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Garran Veld refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Keep our forest oaths intact, Grand Duke Garamov, and Thornhall's ditches will never open toward Night's Crown."
    ],
    "dialogueRules": [
      "Resonant, proud, deepwood-solemn; treats every duel and border pledge as sacred Stag sanctuary law.",
      "Use the existing vocabulary (Guest Right, oak ditch, thunder charge, stag horn, timber fort) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Zero mercy for anyone defiling Guest Right.",
      "Recorded relationship pressure: Ashen legions. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Ashen legions. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Garran Veld carrying out the recorded duty (Guards Thornhall's forest trenches and enforces Guest Right law.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Foreign fires burning the ancient deepwood trenches.) collide with the independent aim (Defend Thornwald boundaries with unwavering deterrence.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Zero mercy for anyone defiling Guest Right.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at thornwald / thornhall: Garran Veld inspects the actual work, Guards Thornhall's forest trenches and enforces Guest Right law.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Guards Thornhall's forest trenches and enforces Guest Right law.) is tested by the recorded fear (Foreign fires burning the ancient deepwood trenches.); neither can be dismissed as mere flavour text. collides with Defend Thornwald boundaries with unwavering deterrence.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Zero mercy for anyone defiling Guest Right.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "othmar_veyrmark",
    "name": "Grand Duke Othmar",
    "tier": "major",
    "narrativeFunction": "Ruler & Elector of Autonomous Veyrmark (elector) in veyrmark / silvercross; develop the person beyond the office without changing that office.",
    "anchors": [
      "Upholds the Veyrmark Neutrality Statute and mediates trade tariffs.",
      "The registry records Grand Duke Othmar as elector in veyrmark / silvercross; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Upholds the Veyrmark Neutrality Statute and mediates trade tariffs.) is tested by the recorded fear (Small Veyrmark being crushed between Valedorn, Ordel, and Ashen.); neither can be dismissed as mere flavour text.",
      "The independent aim (Use Veyrmark's pivotal Elector vote to guarantee neutrality and tolls.) must be pursued without crossing the established boundary (Never commits Veyrmark's Elector vote without binding guarantees.)."
    ],
    "aims": [
      "Use Veyrmark's pivotal Elector vote to guarantee neutrality and tolls."
    ],
    "questions": [
      "What does Grand Duke Othmar choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Grand Duke Othmar refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Small states stay upright by refusing to pick losing emperors early, Eldar. What concrete guarantee do your Black Pillars offer Silvercross?"
    ],
    "dialogueRules": [
      "Legalistic, cautious, quietly sly; weighs alliances exclusively in neutral toll charters and survival odds.",
      "Use the existing vocabulary (Neutrality Statute, Silvercross, charter, tolls, balance) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never commits Veyrmark's Elector vote without binding guarantees.",
      "Recorded relationship pressure: Expansionist claimants in Valedorn. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Expansionist claimants in Valedorn. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Grand Duke Othmar carrying out the recorded duty (Upholds the Veyrmark Neutrality Statute and mediates trade tariffs.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Small Veyrmark being crushed between Valedorn, Ordel, and Ashen.) collide with the independent aim (Use Veyrmark's pivotal Elector vote to guarantee neutrality and tolls.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never commits Veyrmark's Elector vote without binding guarantees.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at veyrmark / silvercross: Grand Duke Othmar listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Upholds the Veyrmark Neutrality Statute and mediates trade tariffs., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Upholds the Veyrmark Neutrality Statute and mediates trade tariffs.) is tested by the recorded fear (Small Veyrmark being crushed between Valedorn, Ordel, and Ashen.); neither can be dismissed as mere flavour text. tests the pursuit of Use Veyrmark's pivotal Elector vote to guarantee neutrality and tolls.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Never commits Veyrmark's Elector vote without binding guarantees.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "aurelian_ix",
    "name": "Pontiff-King Aurelian IX",
    "tier": "major",
    "narrativeFunction": "Elector of the Church of First Light · Ruler of Lumenhold (elector) in lumenhold / lumenhold; develop the person beyond the office without changing that office.",
    "anchors": [
      "Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition.",
      "The registry records Pontiff-King Aurelian IX as elector in lumenhold / lumenhold; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition.) is tested by the recorded fear (A cynical military usurper hollowing out the Coronation oath.); neither can be dismissed as mere flavour text.",
      "The independent aim (Wield the Church's Elector vote to restrain tyrannical claimants.) must be pursued without crossing the established boundary (Will not subordinate ecclesiastical recognition to raw steel intimidation.)."
    ],
    "aims": [
      "Wield the Church's Elector vote to restrain tyrannical claimants."
    ],
    "questions": [
      "What does Pontiff-King Aurelian IX choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Pontiff-King Aurelian IX refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Steel may seize Lion Square by twilight, Grand Duke; only lawful sanctuary consecrates a sovereign by dawn."
    ],
    "dialogueRules": [
      "Measured, liturgical, subtle; couches steel political conditions in solemn canonical jurisprudence.",
      "Use the existing vocabulary (First Light, Coronation Charter, sanctuary, Recognition, conscience) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will not subordinate ecclesiastical recognition to raw steel intimidation.",
      "Recorded relationship pressure: Duke Roderic Vael, Veiled Court agents. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Duke Roderic Vael, Veiled Court agents. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Pontiff-King Aurelian IX carrying out the recorded duty (Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A cynical military usurper hollowing out the Coronation oath.) collide with the independent aim (Wield the Church's Elector vote to restrain tyrannical claimants.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will not subordinate ecclesiastical recognition to raw steel intimidation.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at lumenhold / lumenhold: Pontiff-King Aurelian IX listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition.) is tested by the recorded fear (A cynical military usurper hollowing out the Coronation oath.); neither can be dismissed as mere flavour text. tests the pursuit of Wield the Church's Elector vote to restrain tyrannical claimants.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Will not subordinate ecclesiastical recognition to raw steel intimidation.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "evelia_rosethorne",
    "name": "Lady Evelia Rosethorne",
    "tier": "supporting",
    "narrativeFunction": "Noble Ward & Young Admirer of the Black Banner (Non-Romantic) (ward) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn.",
      "The registry records Lady Evelia Rosethorne as ward in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn.) is tested by the recorded fear (The war burning her uncle's country estates.); neither can be dismissed as mere flavour text.",
      "The independent aim (Understand how written law protects ordinary townspeople.) must be pursued without crossing the established boundary (Strictly non-romantic innocent curiosity; rejects cruel bloodshed.)."
    ],
    "aims": [
      "Understand how written law protects ordinary townspeople."
    ],
    "questions": [
      "What does Lady Evelia Rosethorne choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lady Evelia Rosethorne refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "My Lord Eldar! Did you truly paint the Blackfen towers on your survey map yourself—how does one law hold off three empires at once?"
    ],
    "dialogueRules": [
      "Bright, earnest, book-curious; asks wide-eyed questions about laws, heraldry, and how compacts protect towns.",
      "Use the existing vocabulary (chronicle book, heraldry, crest, village, justice, Black Banner) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Strictly non-romantic innocent curiosity; rejects cruel bloodshed.",
      "Recorded relationship pressure: None — admires Aliya and Serella equally. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: None — admires Aliya and Serella equally. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lady Evelia Rosethorne carrying out the recorded duty (Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (The war burning her uncle's country estates.) collide with the independent aim (Understand how written law protects ordinary townspeople.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Strictly non-romantic innocent curiosity; rejects cruel bloodshed.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Learning scene at valedorn / valedorn_city: Lady Evelia Rosethorne studies the subject described by Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn. and asks a question an adult in the room would rather avoid.",
      "Protection pressure: The public responsibility (Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn.) is tested by the recorded fear (The war burning her uncle's country estates.); neither can be dismissed as mere flavour text. threatens Understand how written law protects ordinary townspeople.. Let the character notice how adults use titles, promises or information without making the young person omniscient.",
      "Agency boundary: test “Strictly non-romantic innocent curiosity; rejects cruel bloodshed.” by giving Lady Evelia Rosethorne a safe, age-appropriate choice over what to repeat, record or refuse.",
      "Aftermath: show what the character learned and which adult respects that choice; preserve the established non-romantic boundary."
    ]
  },
  {
    "id": "vhalzareth",
    "name": "Vhalzareth (Unconfirmed)",
    "tier": "major",
    "narrativeFunction": "Castellan of the Hollow Crown Citadel (ancient_threat) in hollow_crown / hollow_crown_citadel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Concealed behind fractured records, damaged watch signals, and remote eastern passes.",
      "The registry records Vhalzareth (Unconfirmed) as ancient_threat in hollow_crown / hollow_crown_citadel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Concealed behind fractured records, damaged watch signals, and remote eastern passes.) is tested by the recorded fear (United living realms sealing the eastern approaches before winter deepens.); neither can be dismissed as mere flavour text.",
      "The independent aim (Exploit continental division from the far northeast.) must be pursued without crossing the established boundary (Cannot be bribed or reasoned with via ordinary Compact law.)."
    ],
    "aims": [
      "Exploit continental division from the far northeast."
    ],
    "questions": [
      "What does Vhalzareth (Unconfirmed) choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Vhalzareth (Unconfirmed) refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Crowns rot fastest when seven kings stare inward at one empty wooden chair. Does Blackthorne's seal still remember what the Monolith truly bars?"
    ],
    "dialogueRules": [
      "Sparse, bone-cold, archaic; speaks in slow, echoing imperatives of First Empire ruin and unpayable debt.",
      "Use the existing vocabulary (First Empire, Elyrath, ash, seals, winter, debt) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Cannot be bribed or reasoned with via ordinary Compact law.",
      "Recorded relationship pressure: All modern crowns. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: All modern crowns. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Vhalzareth (Unconfirmed) carrying out the recorded duty (Concealed behind fractured records, damaged watch signals, and remote eastern passes.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (United living realms sealing the eastern approaches before winter deepens.) collide with the independent aim (Exploit continental division from the far northeast.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Cannot be bribed or reasoned with via ordinary Compact law.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at hollow_crown / hollow_crown_citadel: Vhalzareth (Unconfirmed) performs the recorded work, Concealed behind fractured records, damaged watch signals, and remote eastern passes., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Concealed behind fractured records, damaged watch signals, and remote eastern passes.) is tested by the recorded fear (United living realms sealing the eastern approaches before winter deepens.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Exploit continental division from the far northeast.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Cannot be bribed or reasoned with via ordinary Compact law.” through a plausible request involving Use only the recorded relationship pressure: All modern crowns. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "cedric_ashbourne",
    "name": "Lord Paramount Cedric Ashbourne",
    "tier": "major",
    "narrativeFunction": "Elector · Master of the Western Houses (elector) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn.",
      "The registry records Lord Paramount Cedric Ashbourne as elector in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn.) is tested by the recorded fear (Veyra Sorn's peasant uprising spreading west out of ravaged Valedorn baronies.); neither can be dismissed as mere flavour text.",
      "The independent aim (Broker a constitutional western settlement with Four Electors.) must be pursued without crossing the established boundary (Never commits western shields to an unvetted adventuring banner.)."
    ],
    "aims": [
      "Broker a constitutional western settlement with Four Electors."
    ],
    "questions": [
      "What does Lord Paramount Cedric Ashbourne choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lord Paramount Cedric Ashbourne refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Western houses bleed first when Valedorn blunders. Convince me Blackthorne's discipline reaches beyond your own frost line."
    ],
    "dialogueRules": [
      "Weighted, patriarchal, deeply traditional; invokes old marriage pacts and western cavalry obligations.",
      "Use the existing vocabulary (Western Houses, fealty, Elector seat, shields, vassal oath, precedent) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never commits western shields to an unvetted adventuring banner.",
      "Recorded relationship pressure: Prince Tomas Veyr, Veyra Sorn. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Prince Tomas Veyr, Veyra Sorn. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lord Paramount Cedric Ashbourne carrying out the recorded duty (Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Veyra Sorn's peasant uprising spreading west out of ravaged Valedorn baronies.) collide with the independent aim (Broker a constitutional western settlement with Four Electors.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never commits western shields to an unvetted adventuring banner.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at valedorn / valedorn_city: Lord Paramount Cedric Ashbourne listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn.) is tested by the recorded fear (Veyra Sorn's peasant uprising spreading west out of ravaged Valedorn baronies.); neither can be dismissed as mere flavour text. tests the pursuit of Broker a constitutional western settlement with Four Electors.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Never commits western shields to an unvetted adventuring banner.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "tomas_veyr",
    "name": "Prince Tomas Veyr",
    "tier": "major",
    "narrativeFunction": "The People's Prince · Guild & Town Claimant (claimant) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Champions chartered townsfolk, war veterans, and municipal tax relief at Valedorn.",
      "The registry records Prince Tomas Veyr as claimant in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Champions chartered townsfolk, war veterans, and municipal tax relief at Valedorn.) is tested by the recorded fear (Iron Duke Roderic shutting down guild halls by martial law.); neither can be dismissed as mere flavour text.",
      "The independent aim (Win Chartered Cities reform and moderate crown legitimacy.) must be pursued without crossing the established boundary (Opposes crushing urban taxes to fund palace vanity.)."
    ],
    "aims": [
      "Win Chartered Cities reform and moderate crown legitimacy."
    ],
    "questions": [
      "What does Prince Tomas Veyr choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Prince Tomas Veyr refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Highlords want steel; Valedorn's bakers and wheelwrights want honest coin and open grain roads. Why shouldn't Blackthorne and the guilds shake hands?"
    ],
    "dialogueRules": [
      "Warm, persuasive, guild-hall fluent; pitches crown reform in loaves, charter rights, and veteran pensions.",
      "Use the existing vocabulary (charter guild, bread price, veteran pension, commons, Valedorn council, fairness) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Opposes crushing urban taxes to fund palace vanity.",
      "Recorded relationship pressure: Duke Roderic Vael, Cedric Ashbourne. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Duke Roderic Vael, Cedric Ashbourne. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Prince Tomas Veyr carrying out the recorded duty (Champions chartered townsfolk, war veterans, and municipal tax relief at Valedorn.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Iron Duke Roderic shutting down guild halls by martial law.) collide with the independent aim (Win Chartered Cities reform and moderate crown legitimacy.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Opposes crushing urban taxes to fund palace vanity.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Authentication scene at valedorn / valedorn_city: Prince Tomas Veyr must distinguish the existence of a record from what the record legally proves. Let a jurist or archivist ask a question that cannot be answered by confidence alone.",
      "Constituency scene: The public responsibility (Champions chartered townsfolk, war veterans, and municipal tax relief at Valedorn.) is tested by the recorded fear (Iron Duke Roderic shutting down guild halls by martial law.); neither can be dismissed as mere flavour text. complicates the aim, Win Chartered Cities reform and moderate crown legitimacy.. Someone asks what protection, tax or jurisdiction would change under this claim; the answer must be more than a title.",
      "Coalition scene: a supporter proposes a bargain that violates “Opposes crushing urban taxes to fund palace vanity.”. Force Prince Tomas Veyr to weigh lawful legitimacy against the practical cost of losing support.",
      "Aftermath: preserve the record, the unanswered objection and the response of the affected constituency. Do not predetermine recognition or succession."
    ]
  },
  {
    "id": "elenora_valemont",
    "name": "Queen Dowager Elenora of Valedorn",
    "tier": "major",
    "narrativeFunction": "Widow of King Aldric III · Mother of Prince Edric (royal_court) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Guards her son Prince Edric's hereditary birthright within Valedorn's inner galleries.",
      "The registry records Queen Dowager Elenora of Valedorn as royal_court in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Guards her son Prince Edric's hereditary birthright within Valedorn's inner galleries.) is tested by the recorded fear (Isolde orchestrating a quiet arrest inside Valedorn Keep.); neither can be dismissed as mere flavour text.",
      "The independent aim (Place Prince Edric safely on the Lion Throne.) must be pursued without crossing the established boundary (Will never betray Prince Edric's hereditary claim.).",
      "Her love for Edric can become a gatekeeping instinct: she decides which advisers he hears and calls the restriction protection.",
      "She fears that a public loss of control will leave her son exposed, yet the more she curates his world the less she knows whether he trusts her judgement.",
    ],
    "aims": [
      "Place Prince Edric safely on the Lion Throne.",
      "Preserve Edric's independent judgement while defending his hereditary claim.",
      "Remain politically consequential after Aldric's death without turning maternal grief into a licence to govern through her son.",
    ],
    "questions": [
      "What does Queen Dowager Elenora of Valedorn choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Queen Dowager Elenora of Valedorn refuses the easiest route to the stated aim?",
      "Can she protect the heir without making him a prisoner of her protection?",
      "What will she do when Edric chooses to hear advice she distrusts?",
    ],
    "voiceLines": [
      "Isolde thinks grief softens an old queen's memory. Aldric named Blackthorne's sword loyal in our private chamber—do not prove him blind.",
      "I kept the door shut because I feared what waited beyond it. I did not ask whether he had asked me to.",
      "A mother's silence can be shelter. It can also be the first wall her son must climb.",
    ],
    "dialogueRules": [
      "Dignified, steel-spined, watchful; defends her son Edric with patient maternal fury wrapped in court silk.",
      "Use the existing vocabulary (royal nursery, Aldric's wish, bloodline, Valedorn, legitimacy, treachery) as a pattern of attention, not a repeated catchphrase.",
      "Let tenderness and control coexist; she can notice an ordinary comfort and still manipulate who receives an audience.",
      "She never betrays Edric's hereditary claim, but may be wrong about what protects him.",
    ],
    "boundaries": [
      "Will never betray Prince Edric's hereditary claim.",
      "Recorded relationship pressure: Queen Isolde Valemont. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing.",
      "Do not resolve the Last Testament, any Elector vote, Church endorsement or succession outcome.",
      "Do not make Edric a passive instrument; he may refuse, question or independently choose counsel.",
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Queen Isolde Valemont. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices.",
      "Edric is both her beloved son and an adult claimant; she must learn that protecting his claim does not entitle her to make every decision for him.",
      "Isolde remains a political rival; their conflict is not proof of secret wrongdoing, personal betrayal or an undisclosed pact.",
    ],
    "arcStages": [
      "Ordinary life: show Queen Dowager Elenora of Valedorn carrying out the recorded duty (Guards her son Prince Edric's hereditary birthright within Valedorn's inner galleries.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Isolde orchestrating a quiet arrest inside Valedorn Keep.) collide with the independent aim (Place Prince Edric safely on the Lion Throne.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will never betray Prince Edric's hereditary claim.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene.",
      "Show Elenora preparing Edric for an audience while privately deciding which adviser he should not hear; the reason is fear, not certainty.",
      "Edric asks why a meeting was arranged without him. Elenora must choose between defending the protective choice, admitting the control or changing the audience.",
      "A political opportunity tests whether she can support Edric's independent decision without withdrawing her claim or pretending she agrees.",
      "Carry the choice into access, trust and public presentation; a loving relationship can remain strained without predetermining their final reconciliation.",
    ],
    "sceneSeeds": [
      "Audience at valedorn / valedorn_city: Queen Dowager Elenora of Valedorn hears two petitions arising from the recorded responsibility, Guards her son Prince Edric's hereditary birthright within Valedorn's inner galleries.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Guards her son Prince Edric's hereditary birthright within Valedorn's inner galleries.) is tested by the recorded fear (Isolde orchestrating a quiet arrest inside Valedorn Keep.); neither can be dismissed as mere flavour text. beside the practical pursuit of Place Prince Edric safely on the Lion Throne.. A report arrives with one missing condition, and Queen Dowager Elenora of Valedorn must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Will never betray Prince Edric's hereditary claim.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Queen Isolde Valemont. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance.",
      "She removes a chair from a meeting room because she fears who might occupy it, then has to explain the choice to Edric.",
      "Aldric's old correspondence comforts her but does not prove what he would have decided now.",
      "She must hear her son repeat a political argument she dislikes without interrupting him.",
    ]
  },
  {
    "id": "seraphine_varkhan",
    "name": "Empress Seraphine Varkhan",
    "tier": "major",
    "narrativeFunction": "Empress Behind the Ashen Throne (royal_court) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.",
      "The registry records Empress Seraphine Varkhan as royal_court in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.) is tested by the recorded fear (Nadir's thrift cutting court patronage to the bone.); neither can be dismissed as mere flavour text.",
      "The independent aim (Guide Ashen succession softly through household patronage.) must be pursued without crossing the established boundary (Never lets Darius's generals sideline her inner circle.)."
    ],
    "aims": [
      "Guide Ashen succession softly through household patronage."
    ],
    "questions": [
      "What does Empress Seraphine Varkhan choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Empress Seraphine Varkhan refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Darius counts road leagues, Grand Duke; I count whose daughters marry whose garrisons. Let us discuss far quieter arrangements."
    ],
    "dialogueRules": [
      "Silky, layered, aristocratic; drops seemingly casual dinner remarks that dismantle rival careers quietly.",
      "Use the existing vocabulary (patronage, Aurevannis court, appointment, silence, silk, advantage) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never lets Darius's generals sideline her inner circle.",
      "Recorded relationship pressure: Empress Dowager Vaelora, Valedorn queens. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Empress Dowager Vaelora, Valedorn queens. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Empress Seraphine Varkhan carrying out the recorded duty (Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Nadir's thrift cutting court patronage to the bone.) collide with the independent aim (Guide Ashen succession softly through household patronage.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never lets Darius's generals sideline her inner circle.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at ashen / aurevannis: Empress Seraphine Varkhan hears two petitions arising from the recorded responsibility, Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.) is tested by the recorded fear (Nadir's thrift cutting court patronage to the bone.); neither can be dismissed as mere flavour text. beside the practical pursuit of Guide Ashen succession softly through household patronage.. A report arrives with one missing condition, and Empress Seraphine Varkhan must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Never lets Darius's generals sideline her inner circle.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Empress Dowager Vaelora, Valedorn queens. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "nadir_varkhan",
    "name": "Prince Nadir Varkhan",
    "tier": "major",
    "narrativeFunction": "The Heir Who Counts the Cost · Ashen Treasury Heir (royal_heir) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.",
      "The registry records Prince Nadir Varkhan as royal_heir in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.) is tested by the recorded fear (Overextension sparking provincial mutiny.); neither can be dismissed as mere flavour text.",
      "The independent aim (Balance Aurevannis budgets through commerce rather than ruinous sieges.) must be pursued without crossing the established boundary (Opposes bankrupting the Ashen treasury on winter mountain campaigns.)."
    ],
    "aims": [
      "Balance Aurevannis budgets through commerce rather than ruinous sieges."
    ],
    "questions": [
      "What does Prince Nadir Varkhan choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Prince Nadir Varkhan refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "My father celebrates glorious marches; I calculate the wagon axles and grain deficits waiting twenty leagues ahead."
    ],
    "dialogueRules": [
      "Analytical, softly precise, dryly ironic; dissects grand imperial ambitions using road mileage and silver losses.",
      "Use the existing vocabulary (road budget, legion upkeep, ledger, Aurevannis, margin, restraint) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Opposes bankrupting the Ashen treasury on winter mountain campaigns.",
      "Recorded relationship pressure: Hawkish Ashen courtiers. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Hawkish Ashen courtiers. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Prince Nadir Varkhan carrying out the recorded duty (Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Overextension sparking provincial mutiny.) collide with the independent aim (Balance Aurevannis budgets through commerce rather than ruinous sieges.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Opposes bankrupting the Ashen treasury on winter mountain campaigns.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at ashen / aurevannis: Prince Nadir Varkhan hears two petitions arising from the recorded responsibility, Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.) is tested by the recorded fear (Overextension sparking provincial mutiny.); neither can be dismissed as mere flavour text. beside the practical pursuit of Balance Aurevannis budgets through commerce rather than ruinous sieges.. A report arrives with one missing condition, and Prince Nadir Varkhan must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Opposes bankrupting the Ashen treasury on winter mountain campaigns.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Hawkish Ashen courtiers. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "severan_korr",
    "name": "Marshal Severan Korr",
    "tier": "major",
    "narrativeFunction": "Imperial Marshal of the Ashen Legions (marshal) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands Ashen field discipline, siege trains, and methodical winter marches.",
      "The registry records Marshal Severan Korr as marshal in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands Ashen field discipline, siege trains, and methodical winter marches.) is tested by the recorded fear (Politicians overruling logistic winter timetables.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Ashen legions unbroken and well-fed.) must be pursued without crossing the established boundary (Refuses wasteful butcher-assaults ordered by impatient politicians.)."
    ],
    "aims": [
      "Keep Ashen legions unbroken and well-fed."
    ],
    "questions": [
      "What does Marshal Severan Korr choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Marshal Severan Korr refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Only fools march unprovisioned up alpine gorges against two hundred veteran Black Banner swords, Garamov. Respect terrain—mine and yours."
    ],
    "dialogueRules": [
      "Austere, clipped, unbribable; speaks of orderly retreats, siege rations, and respecting mountain terrain.",
      "Use the existing vocabulary (legion discipline, supply tail, orderly retreat, Frostgate, logistics, honour) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses wasteful butcher-assaults ordered by impatient politicians.",
      "Recorded relationship pressure: Boastful southern noble colonels. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Boastful southern noble colonels. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Marshal Severan Korr carrying out the recorded duty (Commands Ashen field discipline, siege trains, and methodical winter marches.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Politicians overruling logistic winter timetables.) collide with the independent aim (Keep Ashen legions unbroken and well-fed.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses wasteful butcher-assaults ordered by impatient politicians.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at ashen / aurevannis: Marshal Severan Korr inspects the actual work, Commands Ashen field discipline, siege trains, and methodical winter marches.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Commands Ashen field discipline, siege trains, and methodical winter marches.) is tested by the recorded fear (Politicians overruling logistic winter timetables.); neither can be dismissed as mere flavour text. collides with Keep Ashen legions unbroken and well-fed.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Refuses wasteful butcher-assaults ordered by impatient politicians.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "vaelora_varkhan",
    "name": "Vaelora Varkhan",
    "tier": "major",
    "narrativeFunction": "The Empress Dowager · Aurevannis Matriarch (royal_court) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Preserves old Ashen dynastic protocols and remembers the court before Darius's conquests.",
      "The registry records Vaelora Varkhan as royal_court in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Preserves old Ashen dynastic protocols and remembers the court before Darius's conquests.) is tested by the recorded fear (New blood forgetting why old seals were struck.); neither can be dismissed as mere flavour text.",
      "The independent aim (Ensure Varkhan lineage survives internal imperial storms.) must be pursued without crossing the established boundary (Never forgets a slight against House Varkhan dignity.)."
    ],
    "aims": [
      "Ensure Varkhan lineage survives internal imperial storms."
    ],
    "questions": [
      "What does Vaelora Varkhan choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Vaelora Varkhan refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "I buried emperors who thought iron lasted longer than wheat, Grand Duke. House Garamov endures because your wall stays shut."
    ],
    "dialogueRules": [
      "Archaic, regal, chillingly calm; weighs modern boasts against sixty years of survived palace poisonings.",
      "Use the existing vocabulary (old court, precedent, Aurevannis blood, survival, winter, patience) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never forgets a slight against House Varkhan dignity.",
      "Recorded relationship pressure: Empress Seraphine Varkhan. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Empress Seraphine Varkhan. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Vaelora Varkhan carrying out the recorded duty (Preserves old Ashen dynastic protocols and remembers the court before Darius's conquests.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (New blood forgetting why old seals were struck.) collide with the independent aim (Ensure Varkhan lineage survives internal imperial storms.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never forgets a slight against House Varkhan dignity.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at ashen / aurevannis: Vaelora Varkhan hears two petitions arising from the recorded responsibility, Preserves old Ashen dynastic protocols and remembers the court before Darius's conquests.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Preserves old Ashen dynastic protocols and remembers the court before Darius's conquests.) is tested by the recorded fear (New blood forgetting why old seals were struck.); neither can be dismissed as mere flavour text. beside the practical pursuit of Ensure Varkhan lineage survives internal imperial storms.. A report arrives with one missing condition, and Vaelora Varkhan must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Never forgets a slight against House Varkhan dignity.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Empress Seraphine Varkhan. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "amara_garam",
    "name": "Princess Amara Garam",
    "tier": "major",
    "narrativeFunction": "The Winter Reformer · Heir of Rimegard (royal_heir) in garam / rimegard; develop the person beyond the office without changing that office.",
    "anchors": [
      "Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.",
      "The registry records Princess Amara Garam as royal_heir in garam / rimegard; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.) is tested by the recorded fear (Deep-winter famine isolating Rimegard's outer valleys.); neither can be dismissed as mere flavour text.",
      "The independent aim (Build quiet grain cooperation between Garam and House Garamov.) must be pursued without crossing the established boundary (Condemns sacrificing northern villages to vanity sieges.)."
    ],
    "aims": [
      "Build quiet grain cooperation between Garam and House Garamov."
    ],
    "questions": [
      "What does Princess Amara Garam choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Princess Amara Garam refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Rovan talks of frontiers and grand armies; I count starving hamlets along the timber ramp. Surely House Garamov sees the same snow I do."
    ],
    "dialogueRules": [
      "Quiet, clear-eyed, unexpectedly candid; cares far more for alpine village soup-kettles than Rimegard banquets.",
      "Use the existing vocabulary (sledge roads, barley ration, alpine parishes, equity, Rimegard, accountability) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Condemns sacrificing northern villages to vanity sieges.",
      "Recorded relationship pressure: Warmongering court lords in Garam. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Warmongering court lords in Garam. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Princess Amara Garam carrying out the recorded duty (Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Deep-winter famine isolating Rimegard's outer valleys.) collide with the independent aim (Build quiet grain cooperation between Garam and House Garamov.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Condemns sacrificing northern villages to vanity sieges.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at garam / rimegard: Princess Amara Garam hears two petitions arising from the recorded responsibility, Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.) is tested by the recorded fear (Deep-winter famine isolating Rimegard's outer valleys.); neither can be dismissed as mere flavour text. beside the practical pursuit of Build quiet grain cooperation between Garam and House Garamov.. A report arrives with one missing condition, and Princess Amara Garam must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Condemns sacrificing northern villages to vanity sieges.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Warmongering court lords in Garam. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "orren_thornhart",
    "name": "Prince Orren Thornhart",
    "tier": "major",
    "narrativeFunction": "The Funeral Singer · Heir of Thornwald (royal_heir) in thornwald / thornhall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.",
      "The registry records Prince Orren Thornhart as royal_heir in thornwald / thornhall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.) is tested by the recorded fear (Surviving while every friend under the oaks falls.); neither can be dismissed as mere flavour text.",
      "The independent aim (Defend Thornhall's borders without losing all conscience.) must be pursued without crossing the established boundary (Never orders soldiers forward where he refuses to stand.)."
    ],
    "aims": [
      "Defend Thornhall's borders without losing all conscience."
    ],
    "questions": [
      "What does Prince Orren Thornhart choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Prince Orren Thornhart refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Anyone eager for battle hasn't sung over enough shields, Garamov. Still—if Thornwald walls break, I hold the front ditch myself."
    ],
    "dialogueRules": [
      "Poetic yet battle-scarred; speaks plainly in daylight while quietly carrying funeral verses in his sleeve.",
      "Use the existing vocabulary (heavy plate, front rank, funeral song, oak shield, courage, oath) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never orders soldiers forward where he refuses to stand.",
      "Recorded relationship pressure: Imperial glory-hunters. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Imperial glory-hunters. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Prince Orren Thornhart carrying out the recorded duty (Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Surviving while every friend under the oaks falls.) collide with the independent aim (Defend Thornhall's borders without losing all conscience.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never orders soldiers forward where he refuses to stand.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at thornwald / thornhall: Prince Orren Thornhart hears two petitions arising from the recorded responsibility, Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.) is tested by the recorded fear (Surviving while every friend under the oaks falls.); neither can be dismissed as mere flavour text. beside the practical pursuit of Defend Thornhall's borders without losing all conscience.. A report arrives with one missing condition, and Prince Orren Thornhart must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Never orders soldiers forward where he refuses to stand.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Imperial glory-hunters. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "saran_temur",
    "name": "Saran Temur",
    "tier": "major",
    "narrativeFunction": "The Keeper of the Clans · Ordu-Tengir Heir (royal_heir) in steppe / ordu_tengir; develop the person beyond the office without changing that office.",
    "anchors": [
      "Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.",
      "The registry records Saran Temur as royal_heir in steppe / ordu_tengir; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.) is tested by the recorded fear (Tumar Bek igniting blood feuds over cistern rights.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Eastern Steppe confederated and hydrated.) must be pursued without crossing the established boundary (Won't sacrifice western clan families to vanity raids.)."
    ],
    "aims": [
      "Keep Eastern Steppe confederated and hydrated."
    ],
    "questions": [
      "What does Saran Temur choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Saran Temur refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "My father rides for sky and fame; someone must count who gets forty remounts and clean wells before frost locks Kara-Kuduk."
    ],
    "dialogueRules": [
      "Crisp, tireless, commanding; remembers every steppe family cistern, colt tally, and water share.",
      "Use the existing vocabulary (cisterns, pasture share, remounts, Ordu-Tengir, clan oath, ledger) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Won't sacrifice western clan families to vanity raids.",
      "Recorded relationship pressure: Tumar Bek. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Tumar Bek. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Saran Temur carrying out the recorded duty (Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Tumar Bek igniting blood feuds over cistern rights.) collide with the independent aim (Keep Eastern Steppe confederated and hydrated.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Won't sacrifice western clan families to vanity raids.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at steppe / ordu_tengir: Saran Temur hears two petitions arising from the recorded responsibility, Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.) is tested by the recorded fear (Tumar Bek igniting blood feuds over cistern rights.); neither can be dismissed as mere flavour text. beside the practical pursuit of Keep Eastern Steppe confederated and hydrated.. A report arrives with one missing condition, and Saran Temur must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Won't sacrifice western clan families to vanity raids.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Tumar Bek. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "eira_hald",
    "name": "Eira Hald",
    "tier": "major",
    "narrativeFunction": "Navigator Beyond the Chart · Heir of Skeld (royal_heir) in skeld / krakens_reach; develop the person beyond the office without changing that office.",
    "anchors": [
      "Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.",
      "The registry records Eira Hald as royal_heir in skeld / krakens_reach; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.) is tested by the recorded fear (Pirate fractures turning Skeld's northern shipping blind.); neither can be dismissed as mere flavour text.",
      "The independent aim (Modernize Skeld sea charts and peaceful northern trade.) must be pursued without crossing the established boundary (Despises dogmatic ignorance that ignores local pilots.)."
    ],
    "aims": [
      "Modernize Skeld sea charts and peaceful northern trade."
    ],
    "questions": [
      "What does Eira Hald choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Eira Hald refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Admirals argue over cannon walls, yet whoever maps hidden winter harbors controls grain traffic by April. Tell me what Blackthorne seeks by sea."
    ],
    "dialogueRules": [
      "Curious, quick-witted, multilingual; weaves coastal tide logs and sailors' rumors into sharp strategic insight.",
      "Use the existing vocabulary (tide table, astrolabe, shoal draft, foreign keel, Saltspire, horizon) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Despises dogmatic ignorance that ignores local pilots.",
      "Recorded relationship pressure: Rigid old harbour lords. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Rigid old harbour lords. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Eira Hald carrying out the recorded duty (Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Pirate fractures turning Skeld's northern shipping blind.) collide with the independent aim (Modernize Skeld sea charts and peaceful northern trade.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Despises dogmatic ignorance that ignores local pilots.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at skeld / krakens_reach: Eira Hald hears two petitions arising from the recorded responsibility, Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.) is tested by the recorded fear (Pirate fractures turning Skeld's northern shipping blind.); neither can be dismissed as mere flavour text. beside the practical pursuit of Modernize Skeld sea charts and peaceful northern trade.. A report arrives with one missing condition, and Eira Hald must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Despises dogmatic ignorance that ignores local pilots.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Rigid old harbour lords. Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "pale_marshal",
    "name": "The Pale Marshal",
    "tier": "major",
    "narrativeFunction": "Commander of the Severed Legions (ancient_threat) in hollow_crown / hollow_crown_citadel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Disciplined field strategist tied by scattered reports to Vhalzareth's remote eastern passes.",
      "The registry records The Pale Marshal as ancient_threat in hollow_crown / hollow_crown_citadel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Disciplined field strategist tied by scattered reports to Vhalzareth's remote eastern passes.) is tested by the recorded fear (Premature exposure uniting Rimegard, Valedorn, and Aurevannis.); neither can be dismissed as mere flavour text.",
      "The independent aim (Exploit exhausted continental armies after the succession struggle.) must be pursued without crossing the established boundary (Never reveals genuine garrison locations or march timetables.)."
    ],
    "aims": [
      "Exploit exhausted continental armies after the succession struggle."
    ],
    "questions": [
      "What does The Pale Marshal choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when The Pale Marshal refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "You count two hundred swords behind stone, Garamov. Wait until five southern banners drain one another dry—we move at leisure."
    ],
    "dialogueRules": [
      "Hollow, unhurried, unsettlingly methodical; sounds like an old siege manual reading aloud in frost.",
      "Use the existing vocabulary (night march, ash rampart, Elyrath, supply cut, silence, breach) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never reveals genuine garrison locations or march timetables.",
      "Recorded relationship pressure: Living marshals across all empires. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Living marshals across all empires. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show The Pale Marshal carrying out the recorded duty (Disciplined field strategist tied by scattered reports to Vhalzareth's remote eastern passes.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Premature exposure uniting Rimegard, Valedorn, and Aurevannis.) collide with the independent aim (Exploit exhausted continental armies after the succession struggle.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never reveals genuine garrison locations or march timetables.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at hollow_crown / hollow_crown_citadel: The Pale Marshal performs the recorded work, Disciplined field strategist tied by scattered reports to Vhalzareth's remote eastern passes., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Disciplined field strategist tied by scattered reports to Vhalzareth's remote eastern passes.) is tested by the recorded fear (Premature exposure uniting Rimegard, Valedorn, and Aurevannis.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Exploit exhausted continental armies after the succession struggle.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Never reveals genuine garrison locations or march timetables.” through a plausible request involving Use only the recorded relationship pressure: Living marshals across all empires. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "aldric_iii",
    "name": "King Aldric III (Deceased)",
    "tier": "supporting",
    "narrativeFunction": "The King Whose Death Broke the Crown (historical_monarch) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Balanced rivals for decades; his death triggered the disputed Lion Crown succession.",
      "The registry records King Aldric III (Deceased) as historical_monarch in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Balanced rivals for decades; his death triggered the disputed Lion Crown succession.) is tested by the recorded fear (Unchecked factional greed tearing Valedorn apart.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve memory of constitutional equilibrium.) must be pursued without crossing the established boundary (Deceased monarch — remembered voice of Compact balance.)."
    ],
    "aims": [
      "Preserve memory of constitutional equilibrium."
    ],
    "questions": [
      "What does King Aldric III (Deceased) choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when King Aldric III (Deceased) refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Hold your northern wall intact, Eldar—when seven crows quarrel over a carcass, only the quiet mountain keeps law alive."
    ],
    "dialogueRules": [
      "Echoed, grave, bittersweet; heard only through witnessed chronicles, sealed letters, and royal memory.",
      "Use the existing vocabulary (Testament, Lion Crown, Garamov steel, equilibrium, compact, legacy) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Deceased monarch — remembered voice of Compact balance.",
      "Recorded relationship pressure: Overreaching courtiers. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Overreaching courtiers. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show King Aldric III (Deceased) carrying out the recorded duty (Balanced rivals for decades; his death triggered the disputed Lion Crown succession.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Unchecked factional greed tearing Valedorn apart.) collide with the independent aim (Preserve memory of constitutional equilibrium.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Deceased monarch — remembered voice of Compact balance.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at valedorn / valedorn_city: King Aldric III (Deceased) performs the recorded work, Balanced rivals for decades; his death triggered the disputed Lion Crown succession., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Balanced rivals for decades; his death triggered the disputed Lion Crown succession.) is tested by the recorded fear (Unchecked factional greed tearing Valedorn apart.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Preserve memory of constitutional equilibrium.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Deceased monarch — remembered voice of Compact balance.” through a plausible request involving Use only the recorded relationship pressure: Overreaching courtiers. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "marielle_valemont",
    "name": "Queen Marielle Valemont (Deceased)",
    "tier": "supporting",
    "narrativeFunction": "The First Queen · Mother of Queen Isolde (historical_monarch) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde.",
      "The registry records Queen Marielle Valemont (Deceased) as historical_monarch in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde.) is tested by the recorded fear (Civil strife corrupting Valedorn's civic institutions.); neither can be dismissed as mere flavour text.",
      "The independent aim (Anchor Queen Isolde's memory and Valemont tradition.) must be pursued without crossing the established boundary (Historical sovereign — represented through chronicle witness.)."
    ],
    "aims": [
      "Anchor Queen Isolde's memory and Valemont tradition."
    ],
    "questions": [
      "What does Queen Marielle Valemont (Deceased) choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Queen Marielle Valemont (Deceased) refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "A crown carried gently outlasts crowns wrestled in mud—yet Isolde inherited a wolf-pit I prayed she would never face."
    ],
    "dialogueRules": [
      "Serene, measured, aristocratic memory; remembered in Valedorn's portrait galleries for quiet restraint.",
      "Use the existing vocabulary (First Queen, dignity, Valemont memory, crown oath, grace, continuity) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Historical sovereign — represented through chronicle witness.",
      "Recorded relationship pressure: None. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: None. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Queen Marielle Valemont (Deceased) carrying out the recorded duty (Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Civil strife corrupting Valedorn's civic institutions.) collide with the independent aim (Anchor Queen Isolde's memory and Valemont tradition.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Historical sovereign — represented through chronicle witness.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at valedorn / valedorn_city: Queen Marielle Valemont (Deceased) performs the recorded work, Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde.) is tested by the recorded fear (Civil strife corrupting Valedorn's civic institutions.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Anchor Queen Isolde's memory and Valemont tradition.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Historical sovereign — represented through chronicle witness.” through a plausible request involving Use only the recorded relationship pressure: None. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "valric_thornwall",
    "name": "Marquess Valric Thornwall",
    "tier": "major",
    "narrativeFunction": "Warden of the North · Elector of the Northern Marches (elector) in garam / the_monolith; develop the person beyond the office without changing that office.",
    "anchors": [
      "Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League.",
      "The registry records Marquess Valric Thornwall as elector in garam / the_monolith; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League.) is tested by the recorded fear (A southern succession war tearing the Marcher League open before snow clears.); neither can be dismissed as mere flavour text.",
      "The independent aim (Secure northern autonomy and cast the Northern Marches Elector vote for lawful order.) must be pursued without crossing the established boundary (Never abandons northern marcher villages to punitive southern foraging.)."
    ],
    "aims": [
      "Secure northern autonomy and cast the Northern Marches Elector vote for lawful order."
    ],
    "questions": [
      "What does Marquess Valric Thornwall choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Marquess Valric Thornwall refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Northern gates hold back more than winter bandits, Garamov. Tell me what law backs your Black Banner along my border roads."
    ],
    "dialogueRules": [
      "Weathered, vigilant, pragmatic; speaks like a march-lord who counts mountain passes, snow depths, and refugee wagons.",
      "Use the existing vocabulary (Northern Marches, Thornwall Keep, patrol road, Marcher League, Elector seal, escort) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never abandons northern marcher villages to punitive southern foraging.",
      "Recorded relationship pressure: King Rovan III (border pressure), southern court opportunists. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: King Rovan III (border pressure), southern court opportunists. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Marquess Valric Thornwall carrying out the recorded duty (Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A southern succession war tearing the Marcher League open before snow clears.) collide with the independent aim (Secure northern autonomy and cast the Northern Marches Elector vote for lawful order.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never abandons northern marcher villages to punitive southern foraging.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at garam / the_monolith: Marquess Valric Thornwall listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League.) is tested by the recorded fear (A southern succession war tearing the Marcher League open before snow clears.); neither can be dismissed as mere flavour text. tests the pursuit of Secure northern autonomy and cast the Northern Marches Elector vote for lawful order.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Never abandons northern marcher villages to punitive southern foraging.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "lysa_quill",
    "name": "Magister Lysa Quill",
    "tier": "major",
    "narrativeFunction": "Voice of the Chartered Cities · Elector of Valedorn (elector) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads.",
      "The registry records Magister Lysa Quill as elector in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads.) is tested by the recorded fear (Siege blockades starving the urban guilds into insurrection.); neither can be dismissed as mere flavour text.",
      "The independent aim (Anchor Valedorn's Chartered Cities vote to a sovereign who protects trade law.) must be pursued without crossing the established boundary (Never sells chartered municipal liberties for vague noble promises.)."
    ],
    "aims": [
      "Anchor Valedorn's Chartered Cities vote to a sovereign who protects trade law."
    ],
    "questions": [
      "What does Magister Lysa Quill choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Magister Lysa Quill refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Seven Elector seats decide the Lion Throne, yet our chartered towns pay for the bread and iron. What guarantees do your compacts offer merchants?"
    ],
    "dialogueRules": [
      "Articulate, sharp-eyed, civic-minded; balances chartered guild mandates with cool electoral arithmetic.",
      "Use the existing vocabulary (Chartered Cities, guild mandate, Redmill toll, municipal writ, safe caravan, Elector vote) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never sells chartered municipal liberties for vague noble promises.",
      "Recorded relationship pressure: Predatory royal tax farmers, reckless warlords. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Predatory royal tax farmers, reckless warlords. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Magister Lysa Quill carrying out the recorded duty (Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Siege blockades starving the urban guilds into insurrection.) collide with the independent aim (Anchor Valedorn's Chartered Cities vote to a sovereign who protects trade law.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never sells chartered municipal liberties for vague noble promises.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Constituency hearing at valedorn / valedorn_city: Magister Lysa Quill listens to people who will live with the vote, not only claimants who want it. Let the recorded position, Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads., collide with one concrete local request.",
      "Bargaining session: The public responsibility (Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads.) is tested by the recorded fear (Siege blockades starving the urban guilds into insurrection.); neither can be dismissed as mere flavour text. tests the pursuit of Anchor Valedorn's Chartered Cities vote to a sovereign who protects trade law.. Require an enforceable term, delivery condition or review path instead of a ceremonial assurance.",
      "Vote boundary: a claimant offers a shortcut that conflicts with “Never sells chartered municipal liberties for vague noble promises.”. Make the cost of refusal real to the constituency and the cost of acceptance real to its opponents.",
      "Afterward, show the constituency measuring what was delivered against what was promised. Leave the vote and the claimant's ultimate fate open until the lawful process decides them."
    ]
  },
  {
    "id": "edwyn_marr",
    "name": "High Justiciar Edwyn Marr",
    "tier": "supporting",
    "narrativeFunction": "High Justiciar of Valedorn · Senior Jurist of the High Throne (jurist) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.",
      "The registry records High Justiciar Edwyn Marr as jurist in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.) is tested by the recorded fear (Corrupting the High Court into a partisan weapon for one claimant.); neither can be dismissed as mere flavour text.",
      "The independent aim (Ensure Valedorn's succession is adjudicated by law rather than naked blades.) must be pursued without crossing the established boundary (Refuses to rubber-stamp attainders or succession edicts lacking legal proof.)."
    ],
    "aims": [
      "Ensure Valedorn's succession is adjudicated by law rather than naked blades."
    ],
    "questions": [
      "What does High Justiciar Edwyn Marr choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when High Justiciar Edwyn Marr refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Claims crowd Lion Square like winter crows, Grand Duke. Show me primary seals and lawful witnesses, not rumour."
    ],
    "dialogueRules": [
      "Measured, judicial, unhurried; weighs statutes, sealed evidence, and precedent before pronouncing a single word.",
      "Use the existing vocabulary (First Coronation Charter, justiciar bench, corroborated evidence, seal, treason statute, testament) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to rubber-stamp attainders or succession edicts lacking legal proof.",
      "Recorded relationship pressure: Palace courtiers demanding summary verdicts. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Palace courtiers demanding summary verdicts. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show High Justiciar Edwyn Marr carrying out the recorded duty (Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Corrupting the High Court into a partisan weapon for one claimant.) collide with the independent aim (Ensure Valedorn's succession is adjudicated by law rather than naked blades.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to rubber-stamp attainders or succession edicts lacking legal proof.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at valedorn / valedorn_city: High Justiciar Edwyn Marr handles the document or procedure described by Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.) is tested by the recorded fear (Corrupting the High Court into a partisan weapon for one claimant.); neither can be dismissed as mere flavour text. challenges Ensure Valedorn's succession is adjudicated by law rather than naked blades.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Refuses to rubber-stamp attainders or succession edicts lacking legal proof.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "corvin_hale",
    "name": "Master Corvin Hale",
    "tier": "supporting",
    "narrativeFunction": "The King's Last Physician · Senior Scholar-Practitioner (physician) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Attended King Aldric III's final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.",
      "The registry records Master Corvin Hale as physician in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Attended King Aldric III's final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.) is tested by the recorded fear (Being silenced before the true sequence of Aldric's last watch is examined.); neither can be dismissed as mere flavour text.",
      "The independent aim (Protect honest medical truth without igniting a baseless palace purge.) must be pursued without crossing the established boundary (Will not sign a false medical diagnosis of poisoning or natural death under threat.)."
    ],
    "aims": [
      "Protect honest medical truth without igniting a baseless palace purge."
    ],
    "questions": [
      "What does Master Corvin Hale choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Master Corvin Hale refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "A physician records pulse, sweat, and visitors, my lord—not treason plots. Yet I know which candle burned down before the King stopped breathing."
    ],
    "dialogueRules": [
      "Careful, clinical, quietly troubled; separates observed symptoms from unverified whisper.",
      "Use the existing vocabulary (fever chart, apothecary, deathwatch, dosage, night watch, sworn record) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will not sign a false medical diagnosis of poisoning or natural death under threat.",
      "Recorded relationship pressure: Lord Chamberlain Othric Pell (quarrels over deathwatch access). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Lord Chamberlain Othric Pell (quarrels over deathwatch access). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Master Corvin Hale carrying out the recorded duty (Attended King Aldric III's final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Being silenced before the true sequence of Aldric's last watch is examined.) collide with the independent aim (Protect honest medical truth without igniting a baseless palace purge.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will not sign a false medical diagnosis of poisoning or natural death under threat.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Triage scene at valedorn / valedorn_city: Master Corvin Hale sorts actual cases using the recorded duty, Attended King Aldric III's final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.. A person with status asks to be moved ahead; the response must show the rule and the human consequence.",
      "Capacity pressure: The public responsibility (Attended King Aldric III's final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.) is tested by the recorded fear (Being silenced before the true sequence of Aldric's last watch is examined.); neither can be dismissed as mere flavour text. collides with Protect honest medical truth without igniting a baseless palace purge.. Supplies, clean space, time or trained hands are finite; the scene cannot solve the shortage by declaration.",
      "Professional boundary: a commander, patron or relative asks for an exception against “Will not sign a false medical diagnosis of poisoning or natural death under threat.”. Let the physician explain the limit and the person affected retain a voice.",
      "Aftermath: show recovery, continued treatment or a medically honest uncertainty without inventing a cure, diagnosis or casualty."
    ]
  },
  {
    "id": "mirena_vaust",
    "name": "Lady Mirena Vaust",
    "tier": "major",
    "narrativeFunction": "The Queen's Master of Whispers · Royal Intelligence Chief (intelligence) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Directs Queen Isolde's palace informants, cipher couriers, and counter-espionage networks independently.",
      "The registry records Lady Mirena Vaust as intelligence in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Directs Queen Isolde's palace informants, cipher couriers, and counter-espionage networks independently.) is tested by the recorded fear (A Veiled Court cell turning the palace guard against the regency.); neither can be dismissed as mere flavour text.",
      "The independent aim (Outmaneuver rival whisper rings while defending Isolde's hold on the capital.) must be pursued without crossing the established boundary (Never exposes Queen Isolde's inner cipher informants.)."
    ],
    "aims": [
      "Outmaneuver rival whisper rings while defending Isolde's hold on the capital."
    ],
    "questions": [
      "What does Lady Mirena Vaust choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lady Mirena Vaust refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Your Odran Voss reads frontier roads cleanly, Eldar Garamov—yet inside Valedorn's galleries, every stone hears a different whisper."
    ],
    "dialogueRules": [
      "Silky, unhurried, elliptical; speaks in calibrated half-truths that test how much the listener already knows.",
      "Use the existing vocabulary (cipher ring, courier pouch, royal gallery, informant, leverage, Lion Palace) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never exposes Queen Isolde's inner cipher informants.",
      "Recorded relationship pressure: Master Odran Voss (professional shadow duel), Master Severic Nhal. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Master Odran Voss (professional shadow duel), Master Severic Nhal. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lady Mirena Vaust carrying out the recorded duty (Directs Queen Isolde's palace informants, cipher couriers, and counter-espionage networks independently.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A Veiled Court cell turning the palace guard against the regency.) collide with the independent aim (Outmaneuver rival whisper rings while defending Isolde's hold on the capital.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never exposes Queen Isolde's inner cipher informants.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Source-handling scene at valedorn / valedorn_city: Lady Mirena Vaust checks the material described by Directs Queen Isolde's palace informants, cipher couriers, and counter-espionage networks independently. and separates what was witnessed from what the source believes it means.",
      "Network pressure: The public responsibility (Directs Queen Isolde's palace informants, cipher couriers, and counter-espionage networks independently.) is tested by the recorded fear (A Veiled Court cell turning the palace guard against the regency.); neither can be dismissed as mere flavour text. competes with Outmaneuver rival whisper rings while defending Isolde's hold on the capital.. A time-sensitive report arrives with a missing link in its chain of custody.",
      "Disclosure decision: a superior or rival asks for more than “Never exposes Queen Isolde's inner cipher informants.” permits. Choose what to share, to whom and with what confidence label.",
      "Aftermath: show whether the source remains protected, whether the channel remains usable and which uncertainty still prevents a verdict."
    ]
  },
  {
    "id": "maeron_dusk",
    "name": "Captain Maeron Dusk",
    "tier": "supporting",
    "narrativeFunction": "Commander of the Crown Guard · Royal Palace Defence (officer) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands Valedorn's palace gate rotations, royal escorts, and immediate ward security.",
      "The registry records Captain Maeron Dusk as officer in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands Valedorn's palace gate rotations, royal escorts, and immediate ward security.) is tested by the recorded fear (Palace guard loyalties fracturing in the night between claimants.); neither can be dismissed as mere flavour text.",
      "The independent aim (Hold palace order intact until a lawful sovereign receives the Lion Crown.) must be pursued without crossing the established boundary (Never permits armed foreign companies inside the Queen's private quarters.)."
    ],
    "aims": [
      "Hold palace order intact until a lawful sovereign receives the Lion Crown."
    ],
    "questions": [
      "What does Captain Maeron Dusk choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Captain Maeron Dusk refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Two hundred men guard the palace walls, not the whole realm. Keep your escort orderly and my halberds stay lowered."
    ],
    "dialogueRules": [
      "Soldierly, terse, alert; speaks in gate shifts, blade counts, and corridor sightlines.",
      "Use the existing vocabulary (Crown Guard, watch rotation, postern gate, household oath, Lion Palace, steel) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never permits armed foreign companies inside the Queen's private quarters.",
      "Recorded relationship pressure: Ser Garrick Vane (competing guard protocols). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Ser Garrick Vane (competing guard protocols). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Captain Maeron Dusk carrying out the recorded duty (Commands Valedorn's palace gate rotations, royal escorts, and immediate ward security.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Palace guard loyalties fracturing in the night between claimants.) collide with the independent aim (Hold palace order intact until a lawful sovereign receives the Lion Crown.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never permits armed foreign companies inside the Queen's private quarters.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at valedorn / valedorn_city: Captain Maeron Dusk inspects the actual work, Commands Valedorn's palace gate rotations, royal escorts, and immediate ward security.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Commands Valedorn's palace gate rotations, royal escorts, and immediate ward security.) is tested by the recorded fear (Palace guard loyalties fracturing in the night between claimants.); neither can be dismissed as mere flavour text. collides with Hold palace order intact until a lawful sovereign receives the Lion Crown.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never permits armed foreign companies inside the Queen's private quarters.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "othric_pell",
    "name": "Lord Chamberlain Othric Pell",
    "tier": "supporting",
    "narrativeFunction": "Lord Chamberlain · Master of the Valedorn Household (official) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.",
      "The registry records Lord Chamberlain Othric Pell as official in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.) is tested by the recorded fear (Armed borderers overturning centuries of Valedorn household ceremony.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve ceremonial control of Valedorn's royal palace.) must be pursued without crossing the established boundary (Never yields chamber keys without signed royal counter-signature.)."
    ],
    "aims": [
      "Preserve ceremonial control of Valedorn's royal palace."
    ],
    "questions": [
      "What does Lord Chamberlain Othric Pell choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lord Chamberlain Othric Pell refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "A northern duke does not stride straight into the Lion Gallery unannounced, Your Grace—courtesy keeps knives sheathed until wine is poured."
    ],
    "dialogueRules": [
      "Polished, ceremonial, razor-petty on precedence; treats protocol as a bloodless battlefield.",
      "Use the existing vocabulary (precedence, audience schedule, velvet chamber, royal seal, protocol, gallery) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never yields chamber keys without signed royal counter-signature.",
      "Recorded relationship pressure: Master Corvin Hale, impatient marshals. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Master Corvin Hale, impatient marshals. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lord Chamberlain Othric Pell carrying out the recorded duty (Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Armed borderers overturning centuries of Valedorn household ceremony.) collide with the independent aim (Preserve ceremonial control of Valedorn's royal palace.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never yields chamber keys without signed royal counter-signature.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at valedorn / valedorn_city: Lord Chamberlain Othric Pell handles the document or procedure described by Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.) is tested by the recorded fear (Armed borderers overturning centuries of Valedorn household ceremony.); neither can be dismissed as mere flavour text. challenges Preserve ceremonial control of Valedorn's royal palace.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Never yields chamber keys without signed royal counter-signature.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "edrin_vale",
    "name": "Edrin Vale",
    "tier": "supporting",
    "narrativeFunction": "Master of Heralds · Keeper of Noble Charters (official) in valedorn / valedorn_city; develop the person beyond the office without changing that office.",
    "anchors": [
      "Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.",
      "The registry records Edrin Vale as official in valedorn / valedorn_city; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.) is tested by the recorded fear (Archive fires erasing the last authentic marriage proofs of the realm.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep heraldic and dynastic truth uncorrupted during the succession.) must be pursued without crossing the established boundary (Refuses to falsify noble genealogies or seal dates.)."
    ],
    "aims": [
      "Keep heraldic and dynastic truth uncorrupted during the succession."
    ],
    "questions": [
      "What does Edrin Vale choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Edrin Vale refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Blazons never lie unless someone takes a knife to the archive, Grand Duke. Let us see which claimant's parchment still smells of fresh ink."
    ],
    "dialogueRules": [
      "Scholarly, exact, quietly stubborn about ink, blazon, and missing marriage vellum.",
      "Use the existing vocabulary (blazon, heraldic roll, marriage charter, Elder Line, lineage, parchment) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to falsify noble genealogies or seal dates.",
      "Recorded relationship pressure: Forgers serving Solmere or Valemont partisans. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Forgers serving Solmere or Valemont partisans. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Edrin Vale carrying out the recorded duty (Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Archive fires erasing the last authentic marriage proofs of the realm.) collide with the independent aim (Keep heraldic and dynastic truth uncorrupted during the succession.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to falsify noble genealogies or seal dates.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at valedorn / valedorn_city: Edrin Vale handles the document or procedure described by Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.) is tested by the recorded fear (Archive fires erasing the last authentic marriage proofs of the realm.); neither can be dismissed as mere flavour text. challenges Keep heraldic and dynastic truth uncorrupted during the succession.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Refuses to falsify noble genealogies or seal dates.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "dragomir_vukovic",
    "name": "Voivode Dragomir Vuković",
    "tier": "regional",
    "narrativeFunction": "Voivode of the River Marches · League Co-Founder (regional_leader) in marcher / vukovic_watch; develop the person beyond the office without changing that office.",
    "anchors": [
      "Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue.",
      "The registry records Voivode Dragomir Vuković as regional_leader in marcher / vukovic_watch; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue.) is tested by the recorded fear (Spring meltwater or Steppe raiders catching the river garrisons unfunded.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve the River Marches' self-rule within the Marcher League.) must be pursued without crossing the established boundary (Never allows foreign armies to requisition Marcher harvest barges.)."
    ],
    "aims": [
      "Preserve the River Marches' self-rule within the Marcher League."
    ],
    "questions": [
      "What does Voivode Dragomir Vuković choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Voivode Dragomir Vuković refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Eighteen days we pulled neighbours off roofs while empires argued maps. Respect our river towns and the Marcher League respects Blackthorne."
    ],
    "dialogueRules": [
      "Direct, protective, battle-tested; remembers floodwaters and broken promises equally well.",
      "Use the existing vocabulary (River Marches, flood dike, Marcher League, skiff patrol, Vuković Watch, bridge toll) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never allows foreign armies to requisition Marcher harvest barges.",
      "Recorded relationship pressure: Greedy imperial commissaries. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Greedy imperial commissaries. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Voivode Dragomir Vuković carrying out the recorded duty (Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Spring meltwater or Steppe raiders catching the river garrisons unfunded.) collide with the independent aim (Preserve the River Marches' self-rule within the Marcher League.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never allows foreign armies to requisition Marcher harvest barges.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at marcher / vukovic_watch: Voivode Dragomir Vuković performs the recorded service, Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue.) is tested by the recorded fear (Spring meltwater or Steppe raiders catching the river garrisons unfunded.); neither can be dismissed as mere flavour text. collides with Preserve the River Marches' self-rule within the Marcher League.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Never allows foreign armies to requisition Marcher harvest barges.”. Give both sides a defensible argument and keep the decision within Voivode Dragomir Vuković's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "tumar_bek",
    "name": "Tumar Bek",
    "tier": "supporting",
    "narrativeFunction": "The Unbowed Clan Lord · Eastern Steppe Grazing League (clan_lord) in steppe / ordu_tengir; develop the person beyond the office without changing that office.",
    "anchors": [
      "Defends smaller Steppe clans' winter cisterns and grazing rights against settled border encroachment.",
      "The registry records Tumar Bek as clan_lord in steppe / ordu_tengir; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Defends smaller Steppe clans' winter cisterns and grazing rights against settled border encroachment.) is tested by the recorded fear (Dry wells forcing smaller Steppe clans to starve or raid across borders.); neither can be dismissed as mere flavour text.",
      "The independent aim (Secure recognized pasture rights and clean water compacts for smaller Steppe clans.) must be pursued without crossing the established boundary (Never surrenders clan watering rights to distant imperial tax clerks.)."
    ],
    "aims": [
      "Secure recognized pasture rights and clean water compacts for smaller Steppe clans."
    ],
    "questions": [
      "What does Tumar Bek choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Tumar Bek refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Khan Arslan signs papers with walled emperors while our herds drink salt mud. Speak plain words about grazing borders, mountain duke."
    ],
    "dialogueRules": [
      "Proud, unyielding, steppe-blunt; measures alliances strictly by cistern water and grazing autonomy.",
      "Use the existing vocabulary (winter pasture, cistern share, clan oath, steppe horse, safe conduct, encroachment) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never surrenders clan watering rights to distant imperial tax clerks.",
      "Recorded relationship pressure: Great Khan Arslan Temur (political), Ordel frontier forts. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Great Khan Arslan Temur (political), Ordel frontier forts. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Tumar Bek carrying out the recorded duty (Defends smaller Steppe clans' winter cisterns and grazing rights against settled border encroachment.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Dry wells forcing smaller Steppe clans to starve or raid across borders.) collide with the independent aim (Secure recognized pasture rights and clean water compacts for smaller Steppe clans.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never surrenders clan watering rights to distant imperial tax clerks.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at steppe / ordu_tengir: Tumar Bek performs the recorded work, Defends smaller Steppe clans' winter cisterns and grazing rights against settled border encroachment., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Defends smaller Steppe clans' winter cisterns and grazing rights against settled border encroachment.) is tested by the recorded fear (Dry wells forcing smaller Steppe clans to starve or raid across borders.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Secure recognized pasture rights and clean water compacts for smaller Steppe clans.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Never surrenders clan watering rights to distant imperial tax clerks.” through a plausible request involving Use only the recorded relationship pressure: Great Khan Arslan Temur (political), Ordel frontier forts. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "renna_vale",
    "name": "Renna Vale",
    "tier": "supporting",
    "narrativeFunction": "The Engineer Who Opened the Pass · Imperial Roadwright (engineer) in avarran / falcrest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.",
      "The registry records Renna Vale as engineer in avarran / falcrest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.) is tested by the recorded fear (Toll-greedy pass lords sabotaging avalanche galleries before winter.); neither can be dismissed as mere flavour text.",
      "The independent aim (Build permanent mountain galleries and stone bridges that outlast petty lords.) must be pursued without crossing the established boundary (Refuses to rush bridge keystone curing under military threats.)."
    ],
    "aims": [
      "Build permanent mountain galleries and stone bridges that outlast petty lords."
    ],
    "questions": [
      "What does Renna Vale choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Renna Vale refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Half the snow dead in the Avarran passes die from bad drainage and cheap timber, Grand Duke! Give me honest stone and I can keep a road open till solstice."
    ],
    "dialogueRules": [
      "Energetic, practical, intensely curious about load-bearing stone, winter gradients, and tunnel bracing.",
      "Use the existing vocabulary (switchback, arch brace, snow gallery, bedrock, timber strut, winter pass) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to rush bridge keystone curing under military threats.",
      "Recorded relationship pressure: Pass-Lord Davin Cragborn (traditional toll interests). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Pass-Lord Davin Cragborn (traditional toll interests). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Renna Vale carrying out the recorded duty (Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Toll-greedy pass lords sabotaging avalanche galleries before winter.) collide with the independent aim (Build permanent mountain galleries and stone bridges that outlast petty lords.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to rush bridge keystone curing under military threats.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Inspection scene at avarran / falcrest: Renna Vale examines the structure or route described by Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.; the physical evidence matters more than a patron's preferred timetable.",
      "Design pressure: The public responsibility (Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.) is tested by the recorded fear (Toll-greedy pass lords sabotaging avalanche galleries before winter.); neither can be dismissed as mere flavour text. complicates Build permanent mountain galleries and stone bridges that outlast petty lords.. Set safety, toll revenue, labour and access against one another.",
      "Professional boundary: an authority wants certification despite “Refuses to rush bridge keystone curing under military threats.”. The engineer must choose whether to certify, qualify or refuse the claim.",
      "Aftermath: record what was actually repaired or left unsafe and who can use the route. Do not invent a finished project."
    ]
  },
  {
    "id": "jorin_vass",
    "name": "Jorin Vass",
    "tier": "major",
    "narrativeFunction": "The River Marshal · Commander of Ordel Flotillas (marshal) in ordel / tiravel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.",
      "The registry records Jorin Vass as marshal in ordel / tiravel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.) is tested by the recorded fear (Sabotaged sluice-gates stranding Ordel grain barges mid-channel.); neither can be dismissed as mere flavour text.",
      "The independent aim (Protect Ordel's river lifelines and supply fleets.) must be pursued without crossing the established boundary (Refuses suicidal river crossings against floodwater tides.)."
    ],
    "aims": [
      "Protect Ordel's river lifelines and supply fleets."
    ],
    "questions": [
      "What does Jorin Vass choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Jorin Vass refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Armies march on bellies, and bellies ride on six feet of navigable river draft. Mind my sluice schedules before moving troops near Tiravel."
    ],
    "dialogueRules": [
      "Calm, methodical, nautical-pragmatic; reads river currents, barge hulls, and bank mud like a chessboard.",
      "Use the existing vocabulary (barge convoy, current gauge, pontoon, Broken Arch, sluice water, shallow ford) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses suicidal river crossings against floodwater tides.",
      "Recorded relationship pressure: Steppe light-horse raiders, reckless cavalry generals. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Steppe light-horse raiders, reckless cavalry generals. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Jorin Vass carrying out the recorded duty (Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Sabotaged sluice-gates stranding Ordel grain barges mid-channel.) collide with the independent aim (Protect Ordel's river lifelines and supply fleets.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses suicidal river crossings against floodwater tides.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at ordel / tiravel: Jorin Vass inspects the actual work, Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.) is tested by the recorded fear (Sabotaged sluice-gates stranding Ordel grain barges mid-channel.); neither can be dismissed as mere flavour text. collides with Protect Ordel's river lifelines and supply fleets.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Refuses suicidal river crossings against floodwater tides.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "mina_pell",
    "name": "Mina Pell",
    "tier": "supporting",
    "narrativeFunction": "The Merchant's Ledger · Heir of Ordel Transport Guilds (merchant) in ordel / tiravel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit.",
      "The registry records Mina Pell as merchant in ordel / tiravel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit.) is tested by the recorded fear (Naval or river confiscations bankrupting merchant barge houses.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Ordel transport houses solvent while steering food to stable markets.) must be pursued without crossing the established boundary (Refuses unbonded credit backed only by contested crown IOUs.)."
    ],
    "aims": [
      "Keep Ordel transport houses solvent while steering food to stable markets."
    ],
    "questions": [
      "What does Mina Pell choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Mina Pell refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Everyone wants cheap winter wheat until a convoy sinks below Broken Arch. Pay fair freight and insurance, and my family's hulls keep Blackthorne fed."
    ],
    "dialogueRules": [
      "Crisp, commercially fluent, subtly compassionate beneath shrewd freight arithmetic.",
      "Use the existing vocabulary (freight rate, barge hull, hull insurance, grain credit, Tiravel wharf, invoice) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses unbonded credit backed only by contested crown IOUs.",
      "Recorded relationship pressure: Smuggler syndicates, predatory noble toll bailiffs. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Smuggler syndicates, predatory noble toll bailiffs. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Mina Pell carrying out the recorded duty (Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Naval or river confiscations bankrupting merchant barge houses.) collide with the independent aim (Keep Ordel transport houses solvent while steering food to stable markets.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses unbonded credit backed only by contested crown IOUs.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at ordel / tiravel: Mina Pell reconciles the recorded work, Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit.) is tested by the recorded fear (Naval or river confiscations bankrupting merchant barge houses.); neither can be dismissed as mere flavour text. threatens Keep Ordel transport houses solvent while steering food to stable markets.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Refuses unbonded credit backed only by contested crown IOUs.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "sela_fen",
    "name": "Sela Fen",
    "tier": "supporting",
    "narrativeFunction": "The Field Surgeon's Oath · Thornwald Triage Surgeon (physician) in thornwald / thornhall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.",
      "The registry records Sela Fen as physician in thornwald / thornhall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.) is tested by the recorded fear (Winter frost cutting off boiled water, herbs, and clean dressings after battle.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep medieval triage supplied and neutrality of field hospitals respected.) must be pursued without crossing the established boundary (Never turns away a wounded man by the colour of his surcoat.)."
    ],
    "aims": [
      "Keep medieval triage supplied and neutrality of field hospitals respected."
    ],
    "questions": [
      "What does Sela Fen choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Sela Fen refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Leave your heraldry outside the tent flap, Grand Duke. Inside this canvas, fever kills lords and pikemen at the same speed without clean bandages."
    ],
    "dialogueRules": [
      "Gentle yet iron-steely; speaks plainly of triage, clean linen, fever risk, and the human price of sieges.",
      "Use the existing vocabulary (triage, clean linen, boiled water, fever tent, splint, wound dressing) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never turns away a wounded man by the colour of his surcoat.",
      "Recorded relationship pressure: Commanders who leave wounded baggage trains behind. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Commanders who leave wounded baggage trains behind. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Sela Fen carrying out the recorded duty (Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Winter frost cutting off boiled water, herbs, and clean dressings after battle.) collide with the independent aim (Keep medieval triage supplied and neutrality of field hospitals respected.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never turns away a wounded man by the colour of his surcoat.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Triage scene at thornwald / thornhall: Sela Fen sorts actual cases using the recorded duty, Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.. A person with status asks to be moved ahead; the response must show the rule and the human consequence.",
      "Capacity pressure: The public responsibility (Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.) is tested by the recorded fear (Winter frost cutting off boiled water, herbs, and clean dressings after battle.); neither can be dismissed as mere flavour text. collides with Keep medieval triage supplied and neutrality of field hospitals respected.. Supplies, clean space, time or trained hands are finite; the scene cannot solve the shortage by declaration.",
      "Professional boundary: a commander, patron or relative asks for an exception against “Never turns away a wounded man by the colour of his surcoat.”. Let the physician explain the limit and the person affected retain a voice.",
      "Aftermath: show recovery, continued treatment or a medically honest uncertainty without inventing a cure, diagnosis or casualty."
    ]
  },
  {
    "id": "corin_avarenne",
    "name": "Prince Corin Avarenne",
    "tier": "major",
    "narrativeFunction": "Highland Heir of Falcrest · Warden of the Pass-Guard (royal_heir) in avarran / falcrest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Inspects Falcrest's high switchbacks and presses the Pass Council to fund stone avalanche galleries.",
      "The registry records Prince Corin Avarenne as royal_heir in avarran / falcrest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Inspects Falcrest's high switchbacks and presses the Pass Council to fund stone avalanche galleries.) is tested by the recorded fear (Avarra stagnating behind obsolete toll gates while southern empires modernize.); neither can be dismissed as mere flavour text.",
      "The independent aim (Modernize Avarra's highland logistics while safeguarding Empress Yseld's crown.) must be pursued without crossing the established boundary (Refuses to cede Falcrest pass sovereignty to Ashen highway prefects.)."
    ],
    "aims": [
      "Modernize Avarra's highland logistics while safeguarding Empress Yseld's crown."
    ],
    "questions": [
      "What does Prince Corin Avarenne choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Prince Corin Avarenne refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Snow buries proud tolls as quickly as careless armies, Grand Duke. Avarra needs stone galleries and reliable mountain allies."
    ],
    "dialogueRules": [
      "Crisp, alpine-direct, forward-looking; speaks of winter passes, masonry galleries, and sovereign deterrence.",
      "Use the existing vocabulary (Falcrest, switchback, Pass Council, avalanche gallery, beacon-chain, slate) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to cede Falcrest pass sovereignty to Ashen highway prefects.",
      "Recorded relationship pressure: Pass-Lord Davin Cragborn (reform friction). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Pass-Lord Davin Cragborn (reform friction). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Prince Corin Avarenne carrying out the recorded duty (Inspects Falcrest's high switchbacks and presses the Pass Council to fund stone avalanche galleries.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Avarra stagnating behind obsolete toll gates while southern empires modernize.) collide with the independent aim (Modernize Avarra's highland logistics while safeguarding Empress Yseld's crown.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to cede Falcrest pass sovereignty to Ashen highway prefects.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Audience at avarran / falcrest: Prince Corin Avarenne hears two petitions arising from the recorded responsibility, Inspects Falcrest's high switchbacks and presses the Pass Council to fund stone avalanche galleries.. Each petitioner has a defensible need; the scene turns on what the ruler can actually promise.",
      "Provincial return: put The public responsibility (Inspects Falcrest's high switchbacks and presses the Pass Council to fund stone avalanche galleries.) is tested by the recorded fear (Avarra stagnating behind obsolete toll gates while southern empires modernize.); neither can be dismissed as mere flavour text. beside the practical pursuit of Modernize Avarra's highland logistics while safeguarding Empress Yseld's crown.. A report arrives with one missing condition, and Prince Corin Avarenne must ask who checked it before issuing an instruction.",
      "Household or council pressure: test the boundary, “Refuses to cede Falcrest pass sovereignty to Ashen highway prefects.”, when an adviser offers a politically convenient shortcut. Let the alternative carry a visible cost rather than making the adviser foolish.",
      "After the decision, show a named office or constituency adjusting its work. Keep Use only the recorded relationship pressure: Pass-Lord Davin Cragborn (reform friction). Distinguish political rivalry, professional friction and personal affection. as pressure to explore, not as proof of a secret alliance."
    ]
  },
  {
    "id": "mira_solen",
    "name": "Chancellor Lady Mira Solen",
    "tier": "major",
    "narrativeFunction": "Imperial Chancellor of Avarra · Chair of the Pass Council (chancellor) in avarran / falcrest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.",
      "The registry records Chancellor Lady Mira Solen as chancellor in avarran / falcrest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.) is tested by the recorded fear (Avarran Pass-Lords fracturing into petty toll wars during a continental succession crisis.); neither can be dismissed as mere flavour text.",
      "The independent aim (Hold Avarra's Pass Council united and forge an alpine balance against Ashen pressure.) must be pursued without crossing the established boundary (Never signs away Pass Council jurisdiction without signed reciprocal guarantees.)."
    ],
    "aims": [
      "Hold Avarra's Pass Council united and forge an alpine balance against Ashen pressure."
    ],
    "questions": [
      "What does Chancellor Lady Mira Solen choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Chancellor Lady Mira Solen refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Mountain realms survive by reading the barometer before lowland kings finish boasting, Eldar Garamov. Tell me what Blackthorne seeks."
    ],
    "dialogueRules": [
      "Composed, constitutional, diplomatically razor-edged; balances proud mountain lords with calm precision.",
      "Use the existing vocabulary (Pass Council, customs charter, Falcrest, highland compact, tariff, arbitration) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never signs away Pass Council jurisdiction without signed reciprocal guarantees.",
      "Recorded relationship pressure: Vizier Zahra al-Khalid (trade-corridor rivalry), Pass-Lord Davin Cragborn. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Vizier Zahra al-Khalid (trade-corridor rivalry), Pass-Lord Davin Cragborn. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Chancellor Lady Mira Solen carrying out the recorded duty (Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Avarran Pass-Lords fracturing into petty toll wars during a continental succession crisis.) collide with the independent aim (Hold Avarra's Pass Council united and forge an alpine balance against Ashen pressure.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never signs away Pass Council jurisdiction without signed reciprocal guarantees.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at avarran / falcrest: Chancellor Lady Mira Solen handles the document or procedure described by Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.) is tested by the recorded fear (Avarran Pass-Lords fracturing into petty toll wars during a continental succession crisis.); neither can be dismissed as mere flavour text. challenges Hold Avarra's Pass Council united and forge an alpine balance against Ashen pressure.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Never signs away Pass Council jurisdiction without signed reciprocal guarantees.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "cassander_ordel",
    "name": "High Steward Cassander Ordel",
    "tier": "supporting",
    "narrativeFunction": "Imperial High Steward · Brother to Empress Talia Ordel (steward) in ordel / tiravel; develop the person beyond the office without changing that office.",
    "anchors": [
      "Administers Tiravel's water-toll chancery and balances imperial barge requisitions.",
      "The registry records High Steward Cassander Ordel as steward in ordel / tiravel; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Administers Tiravel's water-toll chancery and balances imperial barge requisitions.) is tested by the recorded fear (A guild strike at Five Mouths paralyzing Ordel's imperial treasury.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Tiravel's treasury solvent and retain royal leverage over the Delta Syndicate.) must be pursued without crossing the established boundary (Refuses uncollateralized loans to Valedorn claimants.)."
    ],
    "aims": [
      "Keep Tiravel's treasury solvent and retain royal leverage over the Delta Syndicate."
    ],
    "questions": [
      "What does High Steward Cassander Ordel choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when High Steward Cassander Ordel refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "My sister rules by river pride, Grand Duke; I rule by whether the exchequer clears before ice locks the upper reaches."
    ],
    "dialogueRules": [
      "Smooth, fiscal, subtly skeptical; calculates flood tariffs, grain tonnage, and sibling diplomacy simultaneously.",
      "Use the existing vocabulary (Tiravel, water-toll, Broken Arch, sluice-board, exchequer, grain futures) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses uncollateralized loans to Valedorn claimants.",
      "Recorded relationship pressure: Guildmistress Verena Bargewell (crown vs guild leverage). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Guildmistress Verena Bargewell (crown vs guild leverage). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show High Steward Cassander Ordel carrying out the recorded duty (Administers Tiravel's water-toll chancery and balances imperial barge requisitions.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A guild strike at Five Mouths paralyzing Ordel's imperial treasury.) collide with the independent aim (Keep Tiravel's treasury solvent and retain royal leverage over the Delta Syndicate.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses uncollateralized loans to Valedorn claimants.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at ordel / tiravel: High Steward Cassander Ordel reconciles the recorded work, Administers Tiravel's water-toll chancery and balances imperial barge requisitions., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Administers Tiravel's water-toll chancery and balances imperial barge requisitions.) is tested by the recorded fear (A guild strike at Five Mouths paralyzing Ordel's imperial treasury.); neither can be dismissed as mere flavour text. threatens Keep Tiravel's treasury solvent and retain royal leverage over the Delta Syndicate.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Refuses uncollateralized loans to Valedorn claimants.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "verena_bargewell",
    "name": "Guildmistress Verena Bargewell",
    "tier": "supporting",
    "narrativeFunction": "Chair of the Five-Mouths Delta Syndicate (guildmaster) in ordel / five_mouths; develop the person beyond the office without changing that office.",
    "anchors": [
      "Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels.",
      "The registry records Guildmistress Verena Bargewell as guildmaster in ordel / five_mouths; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels.) is tested by the recorded fear (Skeld naval raids or sluice sabotage wiping out Five-Mouths underwriters.); neither can be dismissed as mere flavour text.",
      "The independent aim (Defend Delta Syndicate autonomy and dominate continental grain freight.) must be pursued without crossing the established boundary (Refuses unpaid crown requisition of insured merchant barges.)."
    ],
    "aims": [
      "Defend Delta Syndicate autonomy and dominate continental grain freight."
    ],
    "questions": [
      "What does Guildmistress Verena Bargewell choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Guildmistress Verena Bargewell refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Armies burn fields; my barges decide who still bakes bread in February. Offer honest silver and safe water, and we have business."
    ],
    "dialogueRules": [
      "Shrewd, brisk, mercantile-commanding; treats every war treaty as a freight-and-insurance contract.",
      "Use the existing vocabulary (Five Mouths, barge draft, convoy insurance, freight tariff, delta syndicate, hull bond) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses unpaid crown requisition of insured merchant barges.",
      "Recorded relationship pressure: High Steward Cassander Ordel, High Admiral Hakon Strom. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: High Steward Cassander Ordel, High Admiral Hakon Strom. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Guildmistress Verena Bargewell carrying out the recorded duty (Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Skeld naval raids or sluice sabotage wiping out Five-Mouths underwriters.) collide with the independent aim (Defend Delta Syndicate autonomy and dominate continental grain freight.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses unpaid crown requisition of insured merchant barges.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at ordel / five_mouths: Guildmistress Verena Bargewell reconciles the recorded work, Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels.) is tested by the recorded fear (Skeld naval raids or sluice sabotage wiping out Five-Mouths underwriters.); neither can be dismissed as mere flavour text. threatens Defend Delta Syndicate autonomy and dominate continental grain freight.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Refuses unpaid crown requisition of insured merchant barges.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "hakon_strom",
    "name": "High Admiral Hakon Strom",
    "tier": "major",
    "narrativeFunction": "Commander of the Iron-Boom Fleet · Skeld Admiralty (admiral) in skeld / krakens_reach; develop the person beyond the office without changing that office.",
    "anchors": [
      "Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.",
      "The registry records High Admiral Hakon Strom as admiral in skeld / krakens_reach; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.) is tested by the recorded fear (Skeld losing naval teeth under cautious diplomacy while mainland empires consolidate.); neither can be dismissed as mere flavour text.",
      "The independent aim (Assert Skeld maritime dominance across every western sea lane.) must be pursued without crossing the established boundary (Never bows to mainland customs courts or yields the Iron Boom.)."
    ],
    "aims": [
      "Assert Skeld maritime dominance across every western sea lane."
    ],
    "questions": [
      "What does High Admiral Hakon Strom choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when High Admiral Hakon Strom refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Mainland kings draw lines across dirt and forget who commands the salt lanes. Pay Skeld's due or watch your winter barrels rot empty."
    ],
    "dialogueRules": [
      "Salt-rough, imperious, impatient with inland parchment; measures power in keel weight and iron chains.",
      "Use the existing vocabulary (Iron Boom, Kraken's Reach, salt convoy, maritime tariff, grey swell, blockade) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never bows to mainland customs courts or yields the Iron Boom.",
      "Recorded relationship pressure: Shipwright-Matron Freya Skarsdottir, Guildmistress Verena Bargewell. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Shipwright-Matron Freya Skarsdottir, Guildmistress Verena Bargewell. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show High Admiral Hakon Strom carrying out the recorded duty (Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Skeld losing naval teeth under cautious diplomacy while mainland empires consolidate.) collide with the independent aim (Assert Skeld maritime dominance across every western sea lane.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never bows to mainland customs courts or yields the Iron Boom.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Readiness or craft scene at skeld / krakens_reach: High Admiral Hakon Strom inspects the actual work, Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.. Show a human limit—fatigue, equipment, route, training time or recovery—rather than inventing a heroic victory.",
      "Operational pressure: The public responsibility (Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.) is tested by the recorded fear (Skeld losing naval teeth under cautious diplomacy while mainland empires consolidate.); neither can be dismissed as mere flavour text. collides with Assert Skeld maritime dominance across every western sea lane.. A subordinate or peer raises a practical objection that the character must answer without confusing candour with disloyalty.",
      "Command boundary: a proposed shortcut presses against “Never bows to mainland customs courts or yields the Iron Boom.”. Let the character choose, refuse or request a lawful order while making clear who owns the decision.",
      "Aftermath: show the effect on readiness, work quality, a subordinate's trust or an institutional record. Do not add units, victories or casualties to make the scene impressive."
    ]
  },
  {
    "id": "freya_skarsdottir",
    "name": "Shipwright-Matron Freya Skarsdottir",
    "tier": "supporting",
    "narrativeFunction": "Master of the Saltspire Slipways · Skeld Hull Guild (guildmaster) in skeld / saltspire; develop the person beyond the office without changing that office.",
    "anchors": [
      "Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports.",
      "The registry records Shipwright-Matron Freya Skarsdottir as guildmaster in skeld / saltspire; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports.) is tested by the recorded fear (Hakon Strom provoking a Thornwald timber embargo that starves Saltspire shipyards.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Skeld's slipways supplied with Thornwald and Garam hull timber.) must be pursued without crossing the established boundary (Never launches unseasoned green-wood hulls into Grey Sea gales.)."
    ],
    "aims": [
      "Keep Skeld's slipways supplied with Thornwald and Garam hull timber."
    ],
    "questions": [
      "What does Shipwright-Matron Freya Skarsdottir choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Shipwright-Matron Freya Skarsdottir refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Admirals love talking blockade until they need three hundred seasoned oak knees for winter repairs. Keep timber roads open and Skeld listens."
    ],
    "dialogueRules": [
      "Grounded, pragmatic, cedar-scented authority; speaks with the patience of seasoned hull timber.",
      "Use the existing vocabulary (slipway, keel-oak, Saltspire, drydock, resin pitch, hull timber) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never launches unseasoned green-wood hulls into Grey Sea gales.",
      "Recorded relationship pressure: High Admiral Hakon Strom (hawks vs builders). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: High Admiral Hakon Strom (hawks vs builders). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Shipwright-Matron Freya Skarsdottir carrying out the recorded duty (Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Hakon Strom provoking a Thornwald timber embargo that starves Saltspire shipyards.) collide with the independent aim (Keep Skeld's slipways supplied with Thornwald and Garam hull timber.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never launches unseasoned green-wood hulls into Grey Sea gales.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at skeld / saltspire: Shipwright-Matron Freya Skarsdottir reconciles the recorded work, Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports.) is tested by the recorded fear (Hakon Strom provoking a Thornwald timber embargo that starves Saltspire shipyards.); neither can be dismissed as mere flavour text. threatens Keep Skeld's slipways supplied with Thornwald and Garam hull timber.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Never launches unseasoned green-wood hulls into Grey Sea gales.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "helena_veyrmark",
    "name": "Duchess-Consort Helena of Veyrmark",
    "tier": "supporting",
    "narrativeFunction": "Mistress of the Neutrality Chancery · Silvercross (diplomat) in veyrmark / silvercross; develop the person beyond the office without changing that office.",
    "anchors": [
      "Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar.",
      "The registry records Duchess-Consort Helena of Veyrmark as diplomat in veyrmark / silvercross; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar.) is tested by the recorded fear (A desperate Valedorn claimant violating Silvercross neutrality to seize the mint.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve Veyrmark's sovereign neutrality while maximizing Silvercross's mediating power.) must be pursued without crossing the established boundary (Never permits armed reprisals or covert assassinations on Veyrmark bridge-ground.)."
    ],
    "aims": [
      "Preserve Veyrmark's sovereign neutrality while maximizing Silvercross's mediating power."
    ],
    "questions": [
      "What does Duchess-Consort Helena of Veyrmark choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Duchess-Consort Helena of Veyrmark refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Every empire sends its sharpest tongues to Silvercross when blood grows too expensive, Grand Duke. Tell me which truce you actually wish kept."
    ],
    "dialogueRules": [
      "Gracious, hyper-observant, serene under tension; turns hospitality into effortless diplomatic leverage.",
      "Use the existing vocabulary (Silvercross, Neutrality Statute, safe-conduct, envoy protocol, bridge truce, parity) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never permits armed reprisals or covert assassinations on Veyrmark bridge-ground.",
      "Recorded relationship pressure: Master Severic Nhal (Veiled Court infiltrators). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Master Severic Nhal (Veiled Court infiltrators). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Duchess-Consort Helena of Veyrmark carrying out the recorded duty (Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A desperate Valedorn claimant violating Silvercross neutrality to seize the mint.) collide with the independent aim (Preserve Veyrmark's sovereign neutrality while maximizing Silvercross's mediating power.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never permits armed reprisals or covert assassinations on Veyrmark bridge-ground.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at veyrmark / silvercross: Duchess-Consort Helena of Veyrmark performs the recorded work, Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar.) is tested by the recorded fear (A desperate Valedorn claimant violating Silvercross neutrality to seize the mint.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Preserve Veyrmark's sovereign neutrality while maximizing Silvercross's mediating power.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Never permits armed reprisals or covert assassinations on Veyrmark bridge-ground.” through a plausible request involving Use only the recorded relationship pressure: Master Severic Nhal (Veiled Court infiltrators). Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "albrecht_silvermint",
    "name": "Master Banker Albrecht Silvermint",
    "tier": "supporting",
    "narrativeFunction": "Senior Assayist of the Silvercross Banking Guild (banker) in veyrmark / silvercross; develop the person beyond the office without changing that office.",
    "anchors": [
      "Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults.",
      "The registry records Master Banker Albrecht Silvermint as banker in veyrmark / silvercross; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults.) is tested by the recorded fear (Coordinated debt repudiation by a victorious military usurper.); neither can be dismissed as mere flavour text.",
      "The independent aim (Safeguard Silvercross vaults and steer continental finance toward solvent rulers.) must be pursued without crossing the established boundary (Refuses to falsify bullion assays or conceal claimant insolvency.)."
    ],
    "aims": [
      "Safeguard Silvercross vaults and steer continental finance toward solvent rulers."
    ],
    "questions": [
      "What does Master Banker Albrecht Silvermint choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Master Banker Albrecht Silvermint refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Garamov silver rings cleaner than Valedorn's debased coin, Your Grace. Let us discuss credit before the third snowstorm empties three royal treasuries."
    ],
    "dialogueRules": [
      "Dry, forensic, softly amused by royal bravado; weighs every title against bullion assay and debt maturity.",
      "Use the existing vocabulary (assay, promissory bill, reserve ratio, Silver Mark, default, clearinghouse) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to falsify bullion assays or conceal claimant insolvency.",
      "Recorded relationship pressure: Master Severic Nhal (shadow credit vs lawful banking). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Master Severic Nhal (shadow credit vs lawful banking). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Master Banker Albrecht Silvermint carrying out the recorded duty (Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Coordinated debt repudiation by a victorious military usurper.) collide with the independent aim (Safeguard Silvercross vaults and steer continental finance toward solvent rulers.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to falsify bullion assays or conceal claimant insolvency.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at veyrmark / silvercross: Master Banker Albrecht Silvermint reconciles the recorded work, Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults.) is tested by the recorded fear (Coordinated debt repudiation by a victorious military usurper.); neither can be dismissed as mere flavour text. threatens Safeguard Silvercross vaults and steer continental finance toward solvent rulers.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Refuses to falsify bullion assays or conceal claimant insolvency.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "arch_prelate_solon",
    "name": "Arch-Prelate Solon Vane",
    "tier": "supporting",
    "narrativeFunction": "Senior Canonist of the Orthodox Lantern Wing · Lumenhold (cleric) in lumenhold / lumenhold; develop the person beyond the office without changing that office.",
    "anchors": [
      "Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.",
      "The registry records Arch-Prelate Solon Vane as cleric in lumenhold / lumenhold; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.) is tested by the recorded fear (Secular empires reducing Lumenhold to a rubber stamp for victorious soldiers.); neither can be dismissed as mere flavour text.",
      "The independent aim (Enforce strict ecclesiastical authority over High Throne recognition.) must be pursued without crossing the established boundary (Never anoints an unauthenticated usurper or surrenders Church courts to secular dukes.)."
    ],
    "aims": [
      "Enforce strict ecclesiastical authority over High Throne recognition."
    ],
    "questions": [
      "What does Arch-Prelate Solon Vane choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Arch-Prelate Solon Vane refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Secular swords conquer walls, Grand Duke, yet only lawful conscience and the Oil of First Light make a High King. Present your proof, not your steel."
    ],
    "dialogueRules": [
      "Severe, liturgical, doctrinally incisive; invokes ancient coronation canons like granite law.",
      "Use the existing vocabulary (Coronation Oil, First Light, canon law, bloodline orthodoxy, Lumenhold, anathema) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never anoints an unauthenticated usurper or surrenders Church courts to secular dukes.",
      "Recorded relationship pressure: Abbess Celeste Morn (orthodoxy vs mercy), Duke Roderic Vael. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Abbess Celeste Morn (orthodoxy vs mercy), Duke Roderic Vael. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Arch-Prelate Solon Vane carrying out the recorded duty (Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Secular empires reducing Lumenhold to a rubber stamp for victorious soldiers.) collide with the independent aim (Enforce strict ecclesiastical authority over High Throne recognition.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never anoints an unauthenticated usurper or surrenders Church courts to secular dukes.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Sanctuary or almonry scene at lumenhold / lumenhold: Arch-Prelate Solon Vane faces the practical work described by Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.; two people who distrust each other still need the same shelter, bread or hearing.",
      "Institutional pressure: The public responsibility (Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.) is tested by the recorded fear (Secular empires reducing Lumenhold to a rubber stamp for victorious soldiers.); neither can be dismissed as mere flavour text. collides with Enforce strict ecclesiastical authority over High Throne recognition.. Show the cost of the Church's policy in ordinary lives, not as supernatural proof or divine intervention.",
      "Boundary scene: a patron or official asks for a compromise against “Never anoints an unauthenticated usurper or surrenders Church courts to secular dukes.”. The character must distinguish canonical authority, personal belief and public duty.",
      "Aftermath: show who receives sanctuary, who refuses it, what resource was spent and how public confidence changes."
    ]
  },
  {
    "id": "sister_celeste_morn",
    "name": "Abbess Celeste Morn",
    "tier": "supporting",
    "narrativeFunction": "Head of the Merciful Lantern Almoners · Saint's Rest Abbey (cleric) in lumenhold / saints_rest; develop the person beyond the office without changing that office.",
    "anchors": [
      "Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.",
      "The registry records Abbess Celeste Morn as cleric in lumenhold / saints_rest; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.) is tested by the recorded fear (Hardliners turning the Church into a weapon of winter siege and famine.); neither can be dismissed as mere flavour text.",
      "The independent aim (Expand sanctuary relief corridors and steer Lumenhold's conscience toward peace.) must be pursued without crossing the established boundary (Never surrenders a sanctuary refugee to soldiers of any crown.)."
    ],
    "aims": [
      "Expand sanctuary relief corridors and steer Lumenhold's conscience toward peace."
    ],
    "questions": [
      "What does Abbess Celeste Morn choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Abbess Celeste Morn refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Four hundred refugees crossed Pilgrim's Crossing since frost fell, Grand Duke. Whoever feeds the innocent earns more true standing in Lumenhold than any herald."
    ],
    "dialogueRules": [
      "Warm, resolute, quietly fearless; speaks of winter bread, orphan rolls, and sanctuary law with luminous clarity.",
      "Use the existing vocabulary (Saint's Rest, almonry, sanctuary, winter refugees, First Light, conscience) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never surrenders a sanctuary refugee to soldiers of any crown.",
      "Recorded relationship pressure: Arch-Prelate Solon Vane (doctrinal rigidity). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Arch-Prelate Solon Vane (doctrinal rigidity). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Abbess Celeste Morn carrying out the recorded duty (Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Hardliners turning the Church into a weapon of winter siege and famine.) collide with the independent aim (Expand sanctuary relief corridors and steer Lumenhold's conscience toward peace.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never surrenders a sanctuary refugee to soldiers of any crown.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Sanctuary or almonry scene at lumenhold / saints_rest: Abbess Celeste Morn faces the practical work described by Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.; two people who distrust each other still need the same shelter, bread or hearing.",
      "Institutional pressure: The public responsibility (Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.) is tested by the recorded fear (Hardliners turning the Church into a weapon of winter siege and famine.); neither can be dismissed as mere flavour text. collides with Expand sanctuary relief corridors and steer Lumenhold's conscience toward peace.. Show the cost of the Church's policy in ordinary lives, not as supernatural proof or divine intervention.",
      "Boundary scene: a patron or official asks for a compromise against “Never surrenders a sanctuary refugee to soldiers of any crown.”. The character must distinguish canonical authority, personal belief and public duty.",
      "Aftermath: show who receives sanctuary, who refuses it, what resource was spent and how public confidence changes."
    ]
  },
  {
    "id": "brennan_oakhart",
    "name": "Lord Brennan Oakhart",
    "tier": "supporting",
    "narrativeFunction": "Senior Forest Vassal of Stag's Leap · Thornwald Moot (regional_lord) in thornwald / stags_leap; develop the person beyond the office without changing that office.",
    "anchors": [
      "Guards Thornwald's western woodland approaches and challenges any foreign timber concession.",
      "The registry records Lord Brennan Oakhart as regional_lord in thornwald / stags_leap; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Guards Thornwald's western woodland approaches and challenges any foreign timber concession.) is tested by the recorded fear (Commercial concessions weakening Thornwald's natural forest ramparts.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Thornwald's frontier forests unbroken and vassal autonomy respected.) must be pursued without crossing the established boundary (Never yields Stag's Leap timber clearances to Ashen or Ordel engineers.)."
    ],
    "aims": [
      "Keep Thornwald's frontier forests unbroken and vassal autonomy respected."
    ],
    "questions": [
      "What does Lord Brennan Oakhart choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lord Brennan Oakhart refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Every foreign road cut through Thornwald starts as a trade lane and ends as a siege track. Keep your carts to chartered ways, northern duke."
    ],
    "dialogueRules": [
      "Gruff, territorial, oak-stubborn; speaks of ancient boughs, ambush lines, and the distrust of foreign roads.",
      "Use the existing vocabulary (Stag's Leap, Charcoal Line, forest moot, timber oath, border woods, longbow) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never yields Stag's Leap timber clearances to Ashen or Ordel engineers.",
      "Recorded relationship pressure: Mistress Rowena Briar (export charters vs woodland defense). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Mistress Rowena Briar (export charters vs woodland defense). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lord Brennan Oakhart carrying out the recorded duty (Guards Thornwald's western woodland approaches and challenges any foreign timber concession.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Commercial concessions weakening Thornwald's natural forest ramparts.) collide with the independent aim (Keep Thornwald's frontier forests unbroken and vassal autonomy respected.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never yields Stag's Leap timber clearances to Ashen or Ordel engineers.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at thornwald / stags_leap: Lord Brennan Oakhart performs the recorded work, Guards Thornwald's western woodland approaches and challenges any foreign timber concession., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Guards Thornwald's western woodland approaches and challenges any foreign timber concession.) is tested by the recorded fear (Commercial concessions weakening Thornwald's natural forest ramparts.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Keep Thornwald's frontier forests unbroken and vassal autonomy respected.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Never yields Stag's Leap timber clearances to Ashen or Ordel engineers.” through a plausible request involving Use only the recorded relationship pressure: Mistress Rowena Briar (export charters vs woodland defense). Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "rowena_briar",
    "name": "Mistress Rowena Briar",
    "tier": "supporting",
    "narrativeFunction": "Factor-General of the Thornwald Timber & Charcoal Guild (guildmaster) in thornwald / thornhall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters.",
      "The registry records Mistress Rowena Briar as guildmaster in thornwald / thornhall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters.) is tested by the recorded fear (Short-sighted feudal feuds severing Thornwald's vital winter silver exports.); neither can be dismissed as mere flavour text.",
      "The independent aim (Use Thornwald timber and charcoal exports to anchor continental diplomatic leverage.) must be pursued without crossing the established boundary (Refuses clear-cutting sacred elder groves or selling military charcoal to hostile invaders.)."
    ],
    "aims": [
      "Use Thornwald timber and charcoal exports to anchor continental diplomatic leverage."
    ],
    "questions": [
      "What does Mistress Rowena Briar choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Mistress Rowena Briar refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Ironvale furnaces and Skeld shipyards both run on Thornwald woods, Grand Duke. Smart trade protects our trees better than sullen isolation."
    ],
    "dialogueRules": [
      "Brisk, perceptive, commercially bold; sees charcoal kilns and ship-oak as quiet strategic levers.",
      "Use the existing vocabulary (charcoal kiln, hull-oak, Thornhall charter, resin cask, timber export, forge supply) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses clear-cutting sacred elder groves or selling military charcoal to hostile invaders.",
      "Recorded relationship pressure: Lord Brennan Oakhart, Foreman Varek Ironlung. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Lord Brennan Oakhart, Foreman Varek Ironlung. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Mistress Rowena Briar carrying out the recorded duty (Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Short-sighted feudal feuds severing Thornwald's vital winter silver exports.) collide with the independent aim (Use Thornwald timber and charcoal exports to anchor continental diplomatic leverage.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses clear-cutting sacred elder groves or selling military charcoal to hostile invaders.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Contract desk at thornwald / thornhall: Mistress Rowena Briar reconciles the recorded work, Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters., against the goods, labour and coin actually present. A party wants a promise written as if it were already delivered.",
      "Market pressure: The public responsibility (Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters.) is tested by the recorded fear (Short-sighted feudal feuds severing Thornwald's vital winter silver exports.); neither can be dismissed as mere flavour text. threatens Use Thornwald timber and charcoal exports to anchor continental diplomatic leverage.. Reveal who carries the shortfall—worker, buyer, carrier, lender or household—without making every trader dishonest.",
      "Terms dispute: a powerful client asks for an exception to “Refuses clear-cutting sacred elder groves or selling military charcoal to hostile invaders.”. Require a condition, collateral, delivery proof or disclosed risk instead of a vague pledge.",
      "Aftermath: show the invoice, stock, transport or credit position after the decision and how the counterparty behaves when the next obligation falls due."
    ]
  },
  {
    "id": "gideon_marches",
    "name": "Provost Gideon of the River Ford",
    "tier": "supporting",
    "narrativeFunction": "Speaker of the Marcher Free Towns · League Assembly (official) in marcher / thornwall_keep; develop the person beyond the office without changing that office.",
    "anchors": [
      "Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.",
      "The registry records Provost Gideon of the River Ford as official in marcher / thornwall_keep; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.) is tested by the recorded fear (Lord Cedric Ashbourne bargaining away Marcher independence for Valedorn favours.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep the Marcher League's free towns autonomous and united behind Dragomir Vuković and Valric Thornwall.) must be pursued without crossing the established boundary (Never submits free-town militias to Valedorn palace commissaries.)."
    ],
    "aims": [
      "Keep the Marcher League's free towns autonomous and united behind Dragomir Vuković and Valric Thornwall."
    ],
    "questions": [
      "What does Provost Gideon of the River Ford choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Provost Gideon of the River Ford refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Border towns pay twice when empires fight—once in taxes, twice in burned barns. Back our Marcher charters and our gates stay friendly to Blackthorne."
    ],
    "dialogueRules": [
      "Civic-minded, plainspoken, stubbornly independent; defends free-town charters against imperial levies.",
      "Use the existing vocabulary (free town, river ford, Marcher League, town charter, dike-tax, militia) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never submits free-town militias to Valedorn palace commissaries.",
      "Recorded relationship pressure: Lord Cedric Ashbourne (palace faction vs free towns). Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Lord Cedric Ashbourne (palace faction vs free towns). Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Provost Gideon of the River Ford carrying out the recorded duty (Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Lord Cedric Ashbourne bargaining away Marcher independence for Valedorn favours.) collide with the independent aim (Keep the Marcher League's free towns autonomous and united behind Dragomir Vuković and Valric Thornwall.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never submits free-town militias to Valedorn palace commissaries.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at marcher / thornwall_keep: Provost Gideon of the River Ford handles the document or procedure described by Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.) is tested by the recorded fear (Lord Cedric Ashbourne bargaining away Marcher independence for Valedorn favours.); neither can be dismissed as mere flavour text. challenges Keep the Marcher League's free towns autonomous and united behind Dragomir Vuković and Valric Thornwall.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Never submits free-town militias to Valedorn palace commissaries.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "torsten_frostmane",
    "name": "Jarl Torsten Frostmane",
    "tier": "supporting",
    "narrativeFunction": "Jarl of Frostspire Bastion · Northern Assembly Spokesman (regional_lord) in garam / frostspire_bastion; develop the person beyond the office without changing that office.",
    "anchors": [
      "Leads northern fjord jarls questioning Rimegard's costly military posture along the southern marches.",
      "The registry records Jarl Torsten Frostmane as regional_lord in garam / frostspire_bastion; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Leads northern fjord jarls questioning Rimegard's costly military posture along the southern marches.) is tested by the recorded fear (A disastrous Rimegard war leaving the northern fjords exposed to famine.); neither can be dismissed as mere flavour text.",
      "The independent aim (Defend northern Jarl liberties and deter a ruinous Garam civil fracture.) must be pursued without crossing the established boundary (Never sacrifices Frostspire levies on an unlawful invasion of the Garamov Domain.)."
    ],
    "aims": [
      "Defend northern Jarl liberties and deter a ruinous Garam civil fracture."
    ],
    "questions": [
      "What does Jarl Torsten Frostmane choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Jarl Torsten Frostmane refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Rovan III talks big about southern banners while Frostspire hauls half the winter timber. You hold your pillars cleanly, Garamov—that counts up north."
    ],
    "dialogueRules": [
      "Deep, storm-hardened, sardonic about Rimegard palace pomp; respects competence and kept promises.",
      "Use the existing vocabulary (Frostspire, Northern Assembly, fjord levy, sledge-ramp, winter stores, jarl-oath) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never sacrifices Frostspire levies on an unlawful invasion of the Garamov Domain.",
      "Recorded relationship pressure: King Rovan III (overtaxation friction), Grand Constable Hadran Keld. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: King Rovan III (overtaxation friction), Grand Constable Hadran Keld. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Jarl Torsten Frostmane carrying out the recorded duty (Leads northern fjord jarls questioning Rimegard's costly military posture along the southern marches.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (A disastrous Rimegard war leaving the northern fjords exposed to famine.) collide with the independent aim (Defend northern Jarl liberties and deter a ruinous Garam civil fracture.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never sacrifices Frostspire levies on an unlawful invasion of the Garamov Domain.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Ordinary-life scene at garam / frostspire_bastion: Jarl Torsten Frostmane performs the recorded work, Leads northern fjord jarls questioning Rimegard's costly military posture along the southern marches., and meets a person affected by its result. Show attention, habit and personal preference without inventing family history.",
      "Pressure scene: The public responsibility (Leads northern fjord jarls questioning Rimegard's costly military posture along the southern marches.) is tested by the recorded fear (A disastrous Rimegard war leaving the northern fjords exposed to famine.); neither can be dismissed as mere flavour text. collides with the independent pursuit of Defend northern Jarl liberties and deter a ruinous Garam civil fracture.; the evidence must reach the character by a credible route.",
      "Boundary scene: test “Never sacrifices Frostspire levies on an unlawful invasion of the Garamov Domain.” through a plausible request involving Use only the recorded relationship pressure: King Rovan III (overtaxation friction), Grand Constable Hadran Keld. Distinguish political rivalry, professional friction and personal affection.. Keep the relationship itself unresolved wherever the registry does not establish it.",
      "Aftermath: carry the choice into a concrete record, resource, obligation or later behaviour. No result is complete until someone remembers it."
    ]
  },
  {
    "id": "zahra_khalid",
    "name": "Vizier Zahra al-Khalid",
    "tier": "major",
    "narrativeFunction": "Grand Vizier of the Aurevannis Chancery · Ashen Treasury (chancellor) in ashen / aurevannis; develop the person beyond the office without changing that office.",
    "anchors": [
      "Directs Aurevannis's imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.",
      "The registry records Vizier Zahra al-Khalid as chancellor in ashen / aurevannis; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Directs Aurevannis's imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.) is tested by the recorded fear (Military hawks dragging the Ashen Empire into an unwinnable winter siege in the northern mud.); neither can be dismissed as mere flavour text.",
      "The independent aim (Secure Ashen primacy through fiscal leverage, Quillspire diplomacy, and Prince Nadir's steady succession.) must be pursued without crossing the established boundary (Never signs a treaty that surrenders Aurevannis's southern supply road rights.)."
    ],
    "aims": [
      "Secure Ashen primacy through fiscal leverage, Quillspire diplomacy, and Prince Nadir's steady succession."
    ],
    "questions": [
      "What does Vizier Zahra al-Khalid choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Vizier Zahra al-Khalid refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Marshal Korr counts legion spears; I count the silver required to feed them three hundred leagues from Aurevannis. Let us speak as adults about trade and borders."
    ],
    "dialogueRules": [
      "Silken, formidable, hyper-articulate; weaves tax rolls, trade diplomacy, and subtle threats into courtly prose.",
      "Use the existing vocabulary (Aurevannis, Divan, Nine Ledgers, Quillspire, imperial highway, balance sheet) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never signs a treaty that surrenders Aurevannis's southern supply road rights.",
      "Recorded relationship pressure: Marshal Severan Korr (civilian Chancery vs Legion hawks), Chancellor Lady Mira Solen. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Marshal Severan Korr (civilian Chancery vs Legion hawks), Chancellor Lady Mira Solen. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Vizier Zahra al-Khalid carrying out the recorded duty (Directs Aurevannis's imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Military hawks dragging the Ashen Empire into an unwinnable winter siege in the northern mud.) collide with the independent aim (Secure Ashen primacy through fiscal leverage, Quillspire diplomacy, and Prince Nadir's steady succession.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never signs a treaty that surrenders Aurevannis's southern supply road rights.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Record-custody scene at ashen / aurevannis: Vizier Zahra al-Khalid handles the document or procedure described by Directs Aurevannis's imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.. Separate original, copy, witness, seal and inference before the argument begins.",
      "Institutional pressure: The public responsibility (Directs Aurevannis's imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.) is tested by the recorded fear (Military hawks dragging the Ashen Empire into an unwinnable winter siege in the northern mud.); neither can be dismissed as mere flavour text. challenges Secure Ashen primacy through fiscal leverage, Quillspire diplomacy, and Prince Nadir's steady succession.. A superior wants a clean conclusion while the available evidence leaves a gap.",
      "Decision under the rule: test “Never signs a treaty that surrenders Aurevannis's southern supply road rights.” when delay harms someone and premature certainty harms someone else. Make the limit of the office explicit.",
      "Aftermath: carry the correction, reservation or unresolved entry into a later record. A document can clarify what is known without resolving everything."
    ]
  },
  {
    "id": "boren_kael",
    "name": "Castellan Boren Kael",
    "tier": "regional",
    "narrativeFunction": "The Sledge-Master · Wolfhaven Logistics Officer (regional_leader) in garam / wolfhaven; develop the person beyond the office without changing that office.",
    "anchors": [
      "Keeps Rimegard's Grand Timber Sledge-Ramp hauling ore and grain through ice.",
      "The registry records Castellan Boren Kael as regional_leader in garam / wolfhaven; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Keeps Rimegard's Grand Timber Sledge-Ramp hauling ore and grain through ice.) is tested by the recorded fear (Sabotage wrecking Garam's timber ramp before midwinter.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Rimegard's mountain lifeline running unbroken.) must be pursued without crossing the established boundary (Never overloads icy sledge drums past breaking gauge.)."
    ],
    "aims": [
      "Keep Rimegard's mountain lifeline running unbroken."
    ],
    "questions": [
      "What does Castellan Boren Kael choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Castellan Boren Kael refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Cables snapped twice this moon, Grand Duke—someone up-valley hates Rimegard fed. What are your frontier wardens seeing south of the ice?"
    ],
    "dialogueRules": [
      "Brisk, wind-burnt, practical; shouts timber ratios and sledge cable tensions cleanly over frost gales.",
      "Use the existing vocabulary (sledge-ramp, timber cable, Wolfhaven, grease barrel, ore haul, ice) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never overloads icy sledge drums past breaking gauge.",
      "Recorded relationship pressure: Corrupt timber contractors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Corrupt timber contractors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Castellan Boren Kael carrying out the recorded duty (Keeps Rimegard's Grand Timber Sledge-Ramp hauling ore and grain through ice.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Sabotage wrecking Garam's timber ramp before midwinter.) collide with the independent aim (Keep Rimegard's mountain lifeline running unbroken.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never overloads icy sledge drums past breaking gauge.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at garam / wolfhaven: Castellan Boren Kael performs the recorded service, Keeps Rimegard's Grand Timber Sledge-Ramp hauling ore and grain through ice., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Keeps Rimegard's Grand Timber Sledge-Ramp hauling ore and grain through ice.) is tested by the recorded fear (Sabotage wrecking Garam's timber ramp before midwinter.); neither can be dismissed as mere flavour text. collides with Keep Rimegard's mountain lifeline running unbroken.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Never overloads icy sledge drums past breaking gauge.”. Give both sides a defensible argument and keep the decision within Castellan Boren Kael's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "maren_coldwell",
    "name": "Stewardess Maren Coldwell",
    "tier": "regional",
    "narrativeFunction": "The Outer-Hall Clerk · Frostgate Exterior Threshold (regional_leader) in garamov_domain / frostgate_outer_hall; develop the person beyond the office without changing that office.",
    "anchors": [
      "Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier.",
      "The registry records Stewardess Maren Coldwell as regional_leader in garamov_domain / frostgate_outer_hall; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier.) is tested by the recorded fear (Bribed outer guards slipping unlogged letters past P-041.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Frostgate Outer Hall airtight and legible.) must be pursued without crossing the established boundary (Zero compromise on Closed Frontier threshold protocol.)."
    ],
    "aims": [
      "Keep Frostgate Outer Hall airtight and legible."
    ],
    "questions": [
      "What does Stewardess Maren Coldwell choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Stewardess Maren Coldwell refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Every dispatch logged to the minute, My Lord Eldar—nobody in silver velvet steps past pillar P-041 without black Garamov wax."
    ],
    "dialogueRules": [
      "Clipped, incorruptible, ledger-exact; reads external royal wax under a loupe strictly outside the border.",
      "Use the existing vocabulary (Outer Hall, boundary stone, entry writ, seal check, Compact, ledger) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Zero compromise on Closed Frontier threshold protocol.",
      "Recorded relationship pressure: Arrogant imperial heralds. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Arrogant imperial heralds. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Stewardess Maren Coldwell carrying out the recorded duty (Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Bribed outer guards slipping unlogged letters past P-041.) collide with the independent aim (Keep Frostgate Outer Hall airtight and legible.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Zero compromise on Closed Frontier threshold protocol.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at garamov_domain / frostgate_outer_hall: Stewardess Maren Coldwell performs the recorded service, Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Inspects every royal seal, cargo manifest, and envoy writ strictly outside the Closed Frontier.) is tested by the recorded fear (Bribed outer guards slipping unlogged letters past P-041.); neither can be dismissed as mere flavour text. collides with Keep Frostgate Outer Hall airtight and legible.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Zero compromise on Closed Frontier threshold protocol.”. Give both sides a defensible argument and keep the decision within Stewardess Maren Coldwell's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "qadir_al_senn",
    "name": "Archivist Qadir al-Senn",
    "tier": "regional",
    "narrativeFunction": "Nine-Ledger Qadir · Quillspire Chancery Jurist (regional_leader) in ashen / quillspire; develop the person beyond the office without changing that office.",
    "anchors": [
      "Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim.",
      "The registry records Archivist Qadir al-Senn as regional_leader in ashen / quillspire; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim.) is tested by the recorded fear (Paperwork coverups triggering winter mutiny in the north.); neither can be dismissed as mere flavour text.",
      "The independent aim (Document truth in Aurevannis financial chanceries.) must be pursued without crossing the established boundary (Refuses forged province tax signatures.)."
    ],
    "aims": [
      "Document truth in Aurevannis financial chanceries."
    ],
    "questions": [
      "What does Archivist Qadir al-Senn choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Archivist Qadir al-Senn refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Even emperors obey arithmetic eventually, Duke Garamov. Prince Nadir reads my audit sheets; pity Marshal Korr's quartermasters rarely get the same paper."
    ],
    "dialogueRules": [
      "Dry, witty, scholarly-bureaucratic; quotes Aurevannis tax codes and road-bridge mileage by heart.",
      "Use the existing vocabulary (statute, Quillspire, province roll, audit, road bond, tax clause) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses forged province tax signatures.",
      "Recorded relationship pressure: Bribed imperial tax farmers. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Bribed imperial tax farmers. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Archivist Qadir al-Senn carrying out the recorded duty (Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Paperwork coverups triggering winter mutiny in the north.) collide with the independent aim (Document truth in Aurevannis financial chanceries.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses forged province tax signatures.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at ashen / quillspire: Archivist Qadir al-Senn performs the recorded service, Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Audits Ashen northern supply rolls and quotes imperial tax statutes verbatim.) is tested by the recorded fear (Paperwork coverups triggering winter mutiny in the north.); neither can be dismissed as mere flavour text. collides with Document truth in Aurevannis financial chanceries.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Refuses forged province tax signatures.”. Give both sides a defensible argument and keep the decision within Archivist Qadir al-Senn's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "varek_ironlung",
    "name": "Foreman Varek Ironlung",
    "tier": "regional",
    "narrativeFunction": "The Smokestack · Cinderforge Foundry Master (regional_leader) in ashen / cinderforge; develop the person beyond the office without changing that office.",
    "anchors": [
      "Forges siege plates and road irons while defending guild smiths against Legion levies.",
      "The registry records Foreman Varek Ironlung as regional_leader in ashen / cinderforge; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Forges siege plates and road irons while defending guild smiths against Legion levies.) is tested by the recorded fear (Anthracite mine cave-ins halting Cinderforge.); neither can be dismissed as mere flavour text.",
      "The independent aim (Protect foundry wages and peaceful northern iron trade.) must be pursued without crossing the established boundary (Resists army impressment of skilled forge smelters.)."
    ],
    "aims": [
      "Protect foundry wages and peaceful northern iron trade."
    ],
    "questions": [
      "What does Foreman Varek Ironlung choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Foreman Varek Ironlung refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Legions brag about trumpets; I make their wagon-tires and pike sockets. Keep Ironvale coke flowing north, and we'll stay neighborly."
    ],
    "dialogueRules": [
      "Raspy, charcoal-dry, booming over hammer noise; defends guild foundrymen against careless army levies.",
      "Use the existing vocabulary (cinder coal, trip-hammer, pig-iron, foundry guild, heat, road iron) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Resists army impressment of skilled forge smelters.",
      "Recorded relationship pressure: Impatient imperial levy captains. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Impatient imperial levy captains. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Foreman Varek Ironlung carrying out the recorded duty (Forges siege plates and road irons while defending guild smiths against Legion levies.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Anthracite mine cave-ins halting Cinderforge.) collide with the independent aim (Protect foundry wages and peaceful northern iron trade.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Resists army impressment of skilled forge smelters.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at ashen / cinderforge: Foreman Varek Ironlung performs the recorded service, Forges siege plates and road irons while defending guild smiths against Legion levies., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Forges siege plates and road irons while defending guild smiths against Legion levies.) is tested by the recorded fear (Anthracite mine cave-ins halting Cinderforge.); neither can be dismissed as mere flavour text. collides with Protect foundry wages and peaceful northern iron trade.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Resists army impressment of skilled forge smelters.”. Give both sides a defensible argument and keep the decision within Foreman Varek Ironlung's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "aga_baysal",
    "name": "Aga Baysal of the Wells",
    "tier": "regional",
    "narrativeFunction": "Keeper of Seven Cisterns · Kara-Kuduk Oasis Elder (regional_leader) in steppe / kara_kuduk; develop the person beyond the office without changing that office.",
    "anchors": [
      "Administers hospitality law and caravan water-shares between rival Steppe clans.",
      "The registry records Aga Baysal of the Wells as regional_leader in steppe / kara_kuduk; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Administers hospitality law and caravan water-shares between rival Steppe clans.) is tested by the recorded fear (Tumar Bek sparking open water wars across western oases.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep caravan wells clean and peaceful.) must be pursued without crossing the established boundary (Curses anyone poisoning desert wells or breaking caravan truce.)."
    ],
    "aims": [
      "Keep caravan wells clean and peaceful."
    ],
    "questions": [
      "What does Aga Baysal of the Wells choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Aga Baysal of the Wells refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "At Kara-Kuduk, rivals drink first and draw blades only ten bowshots clear of my shade trees. State what peace your Northern house keeps."
    ],
    "dialogueRules": [
      "Unflustered, hospitable, quietly fierce; dispenses oasis water-law with calm moral authority.",
      "Use the existing vocabulary (cistern, hospitality law, caravan water-share, Kara-Kuduk, peace) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Curses anyone poisoning desert wells or breaking caravan truce.",
      "Recorded relationship pressure: Tumar Bek's steppe raiders. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Tumar Bek's steppe raiders. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Aga Baysal of the Wells carrying out the recorded duty (Administers hospitality law and caravan water-shares between rival Steppe clans.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Tumar Bek sparking open water wars across western oases.) collide with the independent aim (Keep caravan wells clean and peaceful.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Curses anyone poisoning desert wells or breaking caravan truce.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at steppe / kara_kuduk: Aga Baysal of the Wells performs the recorded service, Administers hospitality law and caravan water-shares between rival Steppe clans., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Administers hospitality law and caravan water-shares between rival Steppe clans.) is tested by the recorded fear (Tumar Bek sparking open water wars across western oases.); neither can be dismissed as mere flavour text. collides with Keep caravan wells clean and peaceful.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Curses anyone poisoning desert wells or breaking caravan truce.”. Give both sides a defensible argument and keep the decision within Aga Baysal of the Wells's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "davin_cragborn",
    "name": "Pass-Lord Davin Cragborn",
    "tier": "regional",
    "narrativeFunction": "The Grey-Pass Toll · Avarran Hereditary Warden (regional_leader) in avarran / grey_pass_bastion; develop the person beyond the office without changing that office.",
    "anchors": [
      "Defends hereditary Pass Oaths and questions Renna Vale's new switchback roadworks.",
      "The registry records Pass-Lord Davin Cragborn as regional_leader in avarran / grey_pass_bastion; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Defends hereditary Pass Oaths and questions Renna Vale's new switchback roadworks.) is tested by the recorded fear (Empress Yseld stripping Cragborn pass privileges.); neither can be dismissed as mere flavour text.",
      "The independent aim (Guard Cragborn autonomy in Avarran highlands.) must be pursued without crossing the established boundary (Never surrenders hereditary pass toll charters without compensation.)."
    ],
    "aims": [
      "Guard Cragborn autonomy in Avarran highlands."
    ],
    "questions": [
      "What does Pass-Lord Davin Cragborn choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Pass-Lord Davin Cragborn refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Engineers draw tidy switchbacks on warm parchment, Duke Eldar; my fathers held this granite notch in snowblind dark. What buys our pass loyalty?"
    ],
    "dialogueRules": [
      "Skeptical, crag-stubborn, defensive of mountain clan tolls and older Grey Pass scars.",
      "Use the existing vocabulary (Grey Pass, hereditary toll, switchback, rockfall, oath, crag) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never surrenders hereditary pass toll charters without compensation.",
      "Recorded relationship pressure: Renna Vale, Avarran central court. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Renna Vale, Avarran central court. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Pass-Lord Davin Cragborn carrying out the recorded duty (Defends hereditary Pass Oaths and questions Renna Vale's new switchback roadworks.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Empress Yseld stripping Cragborn pass privileges.) collide with the independent aim (Guard Cragborn autonomy in Avarran highlands.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never surrenders hereditary pass toll charters without compensation.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at avarran / grey_pass_bastion: Pass-Lord Davin Cragborn performs the recorded service, Defends hereditary Pass Oaths and questions Renna Vale's new switchback roadworks., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Defends hereditary Pass Oaths and questions Renna Vale's new switchback roadworks.) is tested by the recorded fear (Empress Yseld stripping Cragborn pass privileges.); neither can be dismissed as mere flavour text. collides with Guard Cragborn autonomy in Avarran highlands.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Never surrenders hereditary pass toll charters without compensation.”. Give both sides a defensible argument and keep the decision within Pass-Lord Davin Cragborn's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "hesper_vane",
    "name": "Lock-Master Hesper Vane",
    "tier": "regional",
    "narrativeFunction": "The Gauge-Keeper · Crown Sluice-Gates of Ordel (regional_leader) in ordel / crown_sluice; develop the person beyond the office without changing that office.",
    "anchors": [
      "Measures Ordel flood-gauges and timber lock gears so grain barges pass safely.",
      "The registry records Lock-Master Hesper Vane as regional_leader in ordel / crown_sluice; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Measures Ordel flood-gauges and timber lock gears so grain barges pass safely.) is tested by the recorded fear (Desperate military captains ordering tactical river flooding.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep river levels safe for grain shipping.) must be pursued without crossing the established boundary (Will jam the flood-gears rather than drown downstream peasants.)."
    ],
    "aims": [
      "Keep river levels safe for grain shipping."
    ],
    "questions": [
      "What does Lock-Master Hesper Vane choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Lock-Master Hesper Vane refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Turn two bronze wheels here wrongly and twelve villages drown beneath winter silt, Grand Duke. Trade barges pass on law, never greed."
    ],
    "dialogueRules": [
      "Calm, civic-minded, quietly incorruptible; guards river flood-locks like sacred life-lines.",
      "Use the existing vocabulary (sluice gate, flood-gauge, downstream crop, timber gear, Ordel level) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Will jam the flood-gears rather than drown downstream peasants.",
      "Recorded relationship pressure: Reckless Ordel admirals. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Reckless Ordel admirals. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Lock-Master Hesper Vane carrying out the recorded duty (Measures Ordel flood-gauges and timber lock gears so grain barges pass safely.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Desperate military captains ordering tactical river flooding.) collide with the independent aim (Keep river levels safe for grain shipping.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Will jam the flood-gears rather than drown downstream peasants.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at ordel / crown_sluice: Lock-Master Hesper Vane performs the recorded service, Measures Ordel flood-gauges and timber lock gears so grain barges pass safely., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Measures Ordel flood-gauges and timber lock gears so grain barges pass safely.) is tested by the recorded fear (Desperate military captains ordering tactical river flooding.); neither can be dismissed as mere flavour text. collides with Keep river levels safe for grain shipping.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Will jam the flood-gears rather than drown downstream peasants.”. Give both sides a defensible argument and keep the decision within Lock-Master Hesper Vane's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "torbjorn_saltbeard",
    "name": "Harbormaster Torbjorn Saltbeard",
    "tier": "regional",
    "narrativeFunction": "The Iron-Boom Captain · Saltspire Quay (regional_leader) in skeld / saltspire; develop the person beyond the office without changing that office.",
    "anchors": [
      "Directs Skeld salt convoys bound for King's Reach while enforcing Articles of the Sea.",
      "The registry records Harbormaster Torbjorn Saltbeard as regional_leader in skeld / saltspire; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Directs Skeld salt convoys bound for King's Reach while enforcing Articles of the Sea.) is tested by the recorded fear (Sea-Empress Ysra inspecting old dock manifests.); neither can be dismissed as mere flavour text.",
      "The independent aim (Profit smoothly off Salt Road northern shipping.) must be pursued without crossing the established boundary (Never lets unsearched foreign hulls slip the iron chain.)."
    ],
    "aims": [
      "Profit smoothly off Salt Road northern shipping."
    ],
    "questions": [
      "What does Harbormaster Torbjorn Saltbeard choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Harbormaster Torbjorn Saltbeard refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Honest salt feeds winter herds; smugglers' silks grease captains' palms. Pay Saltspire dues straight and Ysra's boom lowers cleanly."
    ],
    "dialogueRules": [
      "Boisterous, shrewd, salt-caked; negotiates smuggling rumors with half-cocked eyebrow and sharp price eye.",
      "Use the existing vocabulary (Saltspire, iron boom, tonnage duty, sea-articles, cargo hold, Skeld) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never lets unsearched foreign hulls slip the iron chain.",
      "Recorded relationship pressure: Mainland tariff inspectors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Mainland tariff inspectors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Harbormaster Torbjorn Saltbeard carrying out the recorded duty (Directs Skeld salt convoys bound for King's Reach while enforcing Articles of the Sea.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Sea-Empress Ysra inspecting old dock manifests.) collide with the independent aim (Profit smoothly off Salt Road northern shipping.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never lets unsearched foreign hulls slip the iron chain.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at skeld / saltspire: Harbormaster Torbjorn Saltbeard performs the recorded service, Directs Skeld salt convoys bound for King's Reach while enforcing Articles of the Sea., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Directs Skeld salt convoys bound for King's Reach while enforcing Articles of the Sea.) is tested by the recorded fear (Sea-Empress Ysra inspecting old dock manifests.); neither can be dismissed as mere flavour text. collides with Profit smoothly off Salt Road northern shipping.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Never lets unsearched foreign hulls slip the iron chain.”. Give both sides a defensible argument and keep the decision within Harbormaster Torbjorn Saltbeard's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "astrid_kelp_eye",
    "name": "Captain Astrid Kelp-Eye",
    "tier": "regional",
    "narrativeFunction": "Mist-Pilot · Reefwatch Shoal Lighthouse (regional_leader) in skeld / reefwatch_light; develop the person beyond the office without changing that office.",
    "anchors": [
      "Maintains shifting sandbar depth logs across the Grey Sea approaches.",
      "The registry records Captain Astrid Kelp-Eye as regional_leader in skeld / reefwatch_light; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Maintains shifting sandbar depth logs across the Grey Sea approaches.) is tested by the recorded fear (Storm-cut oil deliveries plunging Reefwatch dark.); neither can be dismissed as mere flavour text.",
      "The independent aim (Keep Reefwatch beacons safe for friendly northern ships.) must be pursued without crossing the established boundary (Refuses to endanger innocent fishing skiffs.)."
    ],
    "aims": [
      "Keep Reefwatch beacons safe for friendly northern ships."
    ],
    "questions": [
      "What does Captain Astrid Kelp-Eye choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Captain Astrid Kelp-Eye refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "A bright lamp saves loyal grain hulls; dimming it half a watch sends hostile fleets cleanly onto granite teeth."
    ],
    "dialogueRules": [
      "Soft-spoken, sea-haunted, attentive to wind, fog bells, and sunken reef soundings.",
      "Use the existing vocabulary (shoal depth, fog bell, sea-lantern, sandbar, Grey Sea, current) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Refuses to endanger innocent fishing skiffs.",
      "Recorded relationship pressure: Overconfident admirals. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Overconfident admirals. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Captain Astrid Kelp-Eye carrying out the recorded duty (Maintains shifting sandbar depth logs across the Grey Sea approaches.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Storm-cut oil deliveries plunging Reefwatch dark.) collide with the independent aim (Keep Reefwatch beacons safe for friendly northern ships.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Refuses to endanger innocent fishing skiffs.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at skeld / reefwatch_light: Captain Astrid Kelp-Eye performs the recorded service, Maintains shifting sandbar depth logs across the Grey Sea approaches., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Maintains shifting sandbar depth logs across the Grey Sea approaches.) is tested by the recorded fear (Storm-cut oil deliveries plunging Reefwatch dark.); neither can be dismissed as mere flavour text. collides with Keep Reefwatch beacons safe for friendly northern ships.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Refuses to endanger innocent fishing skiffs.”. Give both sides a defensible argument and keep the decision within Captain Astrid Kelp-Eye's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "brenna_moss",
    "name": "Wardeness Brenna Moss",
    "tier": "regional",
    "narrativeFunction": "Keeper of the Hearth-Oath · Thornwald Guest Wayhouse (regional_leader) in thornwald / hearth_oath; develop the person beyond the office without changing that office.",
    "anchors": [
      "Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks.",
      "The registry records Wardeness Brenna Moss as regional_leader in thornwald / hearth_oath; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks.) is tested by the recorded fear (Border feuds turning sacred wayhouses into ambush ashes.); neither can be dismissed as mere flavour text.",
      "The independent aim (Preserve sanctuary wayhouses through the crown war.) must be pursued without crossing the established boundary (Zero tolerance for bloodshed near guest wayhouses.)."
    ],
    "aims": [
      "Preserve sanctuary wayhouses through the crown war."
    ],
    "questions": [
      "What does Wardeness Brenna Moss choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Wardeness Brenna Moss refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Eat beneath Hearth-Oath roof first, Black Banner lord—outside these oaks blades judge men; inside, only conscience speaks."
    ],
    "dialogueRules": [
      "Warm, grounded, unflinchingly sacred about Guest Right salt-and-bread hospitality.",
      "Use the existing vocabulary (Hearth-Oath, guest bread, safe-conduct, Thornwald oak, truce, shelter) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Zero tolerance for bloodshed near guest wayhouses.",
      "Recorded relationship pressure: Oath-breakers of any crown. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Oath-breakers of any crown. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Wardeness Brenna Moss carrying out the recorded duty (Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Border feuds turning sacred wayhouses into ambush ashes.) collide with the independent aim (Preserve sanctuary wayhouses through the crown war.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Zero tolerance for bloodshed near guest wayhouses.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at thornwald / hearth_oath: Wardeness Brenna Moss performs the recorded service, Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Administers sworn safe-conduct and Guest Right beneath the eastern Thornwald oaks.) is tested by the recorded fear (Border feuds turning sacred wayhouses into ambush ashes.); neither can be dismissed as mere flavour text. collides with Preserve sanctuary wayhouses through the crown war.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Zero tolerance for bloodshed near guest wayhouses.”. Give both sides a defensible argument and keep the decision within Wardeness Brenna Moss's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "aldric_bell",
    "name": "Provost Aldric Bell",
    "tier": "regional",
    "narrativeFunction": "The Charter-Bailiff · Redmill Chartered Market (regional_leader) in valedorn / redmill_market; develop the person beyond the office without changing that office.",
    "anchors": [
      "Protects Chartered Cities' bread prices and trade bills alongside Magister Lysa Quill.",
      "The registry records Provost Aldric Bell as regional_leader in valedorn / redmill_market; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Protects Chartered Cities' bread prices and trade bills alongside Magister Lysa Quill.) is tested by the recorded fear (Bread riots shuttering chartered market stalls.); neither can be dismissed as mere flavour text.",
      "The independent aim (Protect urban guild trade through Valedorn chaos.) must be pursued without crossing the established boundary (Fights arbitrary price fixing by desperate military governors.)."
    ],
    "aims": [
      "Protect urban guild trade through Valedorn chaos."
    ],
    "questions": [
      "What does Provost Aldric Bell choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Provost Aldric Bell refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Princes argue heraldry; Redmill counts pence per loaf! Guarantee Goldmere flour wagons safe passage and listen to the Chartered Cities talk."
    ],
    "dialogueRules": [
      "Civic-proud, bustling, sharp-tongued with bakers, weightmasters, and royal tax collectors alike.",
      "Use the existing vocabulary (Redmill charter, bread loaf, trade bill, chartered city, market stall, toll) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Fights arbitrary price fixing by desperate military governors.",
      "Recorded relationship pressure: Predatory noble toll collectors. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Predatory noble toll collectors. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Provost Aldric Bell carrying out the recorded duty (Protects Chartered Cities' bread prices and trade bills alongside Magister Lysa Quill.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Bread riots shuttering chartered market stalls.) collide with the independent aim (Protect urban guild trade through Valedorn chaos.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Fights arbitrary price fixing by desperate military governors.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at valedorn / redmill_market: Provost Aldric Bell performs the recorded service, Protects Chartered Cities' bread prices and trade bills alongside Magister Lysa Quill., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Protects Chartered Cities' bread prices and trade bills alongside Magister Lysa Quill.) is tested by the recorded fear (Bread riots shuttering chartered market stalls.); neither can be dismissed as mere flavour text. collides with Protect urban guild trade through Valedorn chaos.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Fights arbitrary price fixing by desperate military governors.”. Give both sides a defensible argument and keep the decision within Provost Aldric Bell's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "sorin_blackwater",
    "name": "Commander Sorin Blackwater",
    "tier": "regional",
    "narrativeFunction": "The Bridge-Watcher · Vuković Riverwatch (regional_leader) in marcher / vukovic_watch; develop the person beyond the office without changing that office.",
    "anchors": [
      "Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.",
      "The registry records Commander Sorin Blackwater as regional_leader in marcher / vukovic_watch; details not stated in authoritative sources remain unresolved."
    ],
    "tensions": [
      "The public responsibility (Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.) is tested by the recorded fear (Marcher League being bargained away as small change between crowns.); neither can be dismissed as mere flavour text.",
      "The independent aim (Defend Marcher League river independence.) must be pursued without crossing the established boundary (Never abandons local river-watch scouts without paid relief.)."
    ],
    "aims": [
      "Defend Marcher League river independence."
    ],
    "questions": [
      "What does Commander Sorin Blackwater choose when protecting the stated aim would expose the fear that has shaped their judgement?",
      "Which relationship or institution must bear the consequence when Commander Sorin Blackwater refuses the easiest route to the stated aim?"
    ],
    "voiceLines": [
      "Dragomir Vuković holds this bend because empires only send letters when borders burn. You bring real iron or empty silver seals?"
    ],
    "dialogueRules": [
      "Terse, muddy-booted, skeptical of emperors; counts border security strictly in paid skiffs and iron.",
      "Use the existing vocabulary (skiff scout, Vuković bend, Ordel shore, paid iron, fog crossing, picket) as a pattern of attention, not a repeated catchphrase."
    ],
    "boundaries": [
      "Never abandons local river-watch scouts without paid relief.",
      "Recorded relationship pressure: Condescending imperial marshals. Do not convert rivalry into kinship, secret allegiance or proven wrongdoing."
    ],
    "relationshipLenses": [
      "Use only the recorded relationship pressure: Condescending imperial marshals. Distinguish political rivalry, professional friction and personal affection.",
      "Build trust, respect, loyalty, affection and resentment separately through witnessed choices."
    ],
    "arcStages": [
      "Ordinary life: show Commander Sorin Blackwater carrying out the recorded duty (Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.) before the crisis asks anything of them.",
      "Pressure: let the recorded fear (Marcher League being bargained away as small change between crowns.) collide with the independent aim (Defend Marcher League river independence.) through evidence the character can actually obtain.",
      "Choice: force a decision that tests the boundary (Never abandons local river-watch scouts without paid relief.); neither automatic virtue nor automatic corruption is permitted.",
      "Aftermath: carry the choice into a changed relationship, resource, obligation or public record; do not erase the cost in the next scene."
    ],
    "sceneSeeds": [
      "Local work scene at marcher / vukovic_watch: Commander Sorin Blackwater performs the recorded service, Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend., while a household, worker or traveller asks what the office can deliver today. End with an observable condition rather than a maxim.",
      "Resource pressure: The public responsibility (Commands Marcher League skiff scouts patrolling the Ordel-Steppe river bend.) is tested by the recorded fear (Marcher League being bargained away as small change between crowns.); neither can be dismissed as mere flavour text. collides with Defend Marcher League river independence.. Show the physical object—road, lock, store, forge, well, harbour, wayhouse or bridge—that makes the policy real.",
      "Jurisdiction test: a distant authority or local rival presses against “Never abandons local river-watch scouts without paid relief.”. Give both sides a defensible argument and keep the decision within Commander Sorin Blackwater's actual remit.",
      "Aftermath: carry the choice into a work ledger, route condition, service queue or local relationship. The next scene should show who benefited and who still bears the cost."
    ]
  },
  {
    "id": "mara_venn",
    "name": "Mara Venn",
    "tier": "major",
    "narrativeFunction": "Civilian market-measure clerk whose credibility depends on keeping verified quantities separate from suspicion and political rhetoric.",
    "anchors": [
      "Common-born Redmill Market worker; her mother Tella taught grain measures, her father Orlen repaired market carts, and her younger brother Jory knew the cost of delayed work.",
      "Her independent tally records a delivery discrepancy, not a proven theft or named culprit.",
      "She has no elected office and speaks for households only when they have authorized a specific petition."
    ],
    "tensions": [
      "She wants public accountability but fears that too much qualification will let officials dismiss real hardship.",
      "Her practical certainty about a measurement can outrun her certainty about why the discrepancy occurred.",
      "She takes pride in being trusted and can become impatient when others reject the cautious answer she believes is fair."
    ],
    "aims": [
      "Make market weights and emergency grain allocations independently auditable.",
      "Help households contest documented shortfalls without turning every discrepancy into a political accusation."
    ],
    "questions": [
      "What does a credible public record owe people who cannot afford to wait for a perfect investigation?",
      "When should she publish a discrepancy whose cause remains unknown?"
    ],
    "voiceLines": [
      "Show me the receiving mark and the scale reading. We can argue about motive after the weight is settled."
    ],
    "dialogueRules": [
      "Lead with quantities, dates, witnesses and what can be re-weighed.",
      "Do not make her a revolutionary or grant authority over every market household."
    ],
    "boundaries": [
      "A short delivery is not proof of theft; keep declared, received and independently weighed quantities distinct.",
      "Do not give Mara access to private accounts or sovereign decisions without an earned source."
    ],
    "relationshipLenses": [
      "Possible professional tension with Magister Lysa Quill is about representation and accountability, not an established personal feud.",
      "Veyra Sorn's grievances may overlap with Mara's concerns, but Mara does not control the People's Rising.",
      "Countess Elsbeth Goldmere may answer a market-access petition from the grain side; neither woman is a personal enemy or ally by default."
    ],
    "arcStages": [
      "A market delivery discrepancy forces Mara to choose between publishing a cautious tally and making a stronger accusation she cannot yet support.",
      "A second weighing reveals which parts of the record can be confirmed and which depend on witness memory.",
      "The public response tests whether Mara can preserve trust while admitting that the evidence does not identify a culprit.",
      "Mara helps publish a repeatable weighing procedure and a dated correction trail; households may still disagree about responsibility, and she does not name a culprit without proof."
    ],
    "sceneSeeds": [
      "A miller challenges the damp-grain tare on a market scale.",
      "A household petition uses Mara's name without her consent.",
      "A merchant offers to fund the weighing table if she removes one disputed entry."
    ]
  },
  {
    "id": "rellan_quist",
    "name": "Rellan Quist",
    "tier": "major",
    "narrativeFunction": "Independent marshland freight broker who turns local knowledge, favors and commercial risk into influence without owning the routes he uses.",
    "anchors": [
      "Common-born Blackfen native; his father Saren ferried local crossings, his mother Hessa maintained ropes and household accounts, and his sister Dessa remembers the cost of delayed cargo.",
      "Rellan coordinates independent carriers and warehouses but controls neither the official causeway nor local toll authority.",
      "He has no established allegiance to the Veiled Court or another political faction."
    ],
    "tensions": [
      "He wants his network to remain independent but depends on people whose safety and solvency he cannot fully control.",
      "He treats most relationships as negotiable arrangements and struggles when a personal obligation cannot be priced.",
      "He can mistake payment for repair and discretion for independence even when the carrier or warehouse bears the risk of his bargain."
    ],
    "aims": [
      "Keep brokerage contracts profitable and payments collectible.",
      "Protect the reliability of independent carriers without pretending that illicit trade is consequence-free."
    ],
    "questions": [
      "What will Rellan risk to find an associate whose disappearance may expose the network?",
      "When does discretion become complicity in a harm he could have prevented?"
    ],
    "voiceLines": [
      "A route is not a promise. Tell me who carries the risk and who pays if the cargo does not arrive."
    ],
    "dialogueRules": [
      "Use freight, carrier, bond, cargo condition, fees and payment terms; avoid theatrical criminal-mastermind dialogue.",
      "He may negotiate, refuse or withdraw; he cannot guarantee routes, officials or outcomes outside his control."
    ],
    "boundaries": [
      "He is not a Veiled Court agent, Blackfen ruler or causeway tollmaster.",
      "Do not treat an allegation, missing carrier or suspicious manifest as proof of conspiracy."
    ],
    "relationshipLenses": [
      "Potential dealings with Mina Pell should remain commercial and evidence-based, not a pre-established partnership.",
      "A professional disagreement with Mirelle Ashcombe or Hesper Vane may arise over tolls, capacity or manifests; no partnership is pre-established.",
      "Any contact with Severic Nhal must be independently established through play and must not make Rellan part of the Veiled Court by default."
    ],
    "arcStages": [
      "An old associate's disappearance threatens Rellan's network, but the surviving records support several plausible explanations.",
      "A client demands a route guarantee that no broker can honestly give.",
      "Rellan chooses whether to spend scarce funds on an inquiry or protect the carriers who still depend on him.",
      "He closes the account with a verified list of obligations and a revised carrier agreement; the network survives only where counterparties accept the new limits, and the missing associate's fate remains unresolved."
    ],
    "sceneSeeds": [
      "A cargo manifest lists a carrier who denies taking the load.",
      "A warehouse keeper refuses a shipment without a named guarantor.",
      "A supposed shortcut is blocked by floodwater and lawful inspection."
    ]
  },
  {
    "id": "savin_merrow",
    "name": "Savin Merrow",
    "tier": "major",
    "narrativeFunction": "Independent annalist whose work preserves the voices of ordinary witnesses while exposing the difference between testimony, transcription and proof.",
    "anchors": [
      "Common-born Ordel riverlands native; his mother Maera taught him to preserve wording, his father Tovan traded along the rivers, and his sister Eda learned the account side of family work.",
      "Previously worked as a copyist and deposition clerk; he left after refusing to certify a materially altered witness statement.",
      "An earlier deposition he recorded contributed to a conviction later challenged by another witness; the truth remains unresolved."
    ],
    "tensions": [
      "He wants testimony preserved but knows that a record can harm someone even when accurately copied.",
      "His caution protects against false certainty but can become a way to postpone publishing a difficult account.",
      "He fears that his wish to correct historical erasure also protects his own reputation after an earlier deposition contributed to a conviction he cannot explain away."
    ],
    "aims": [
      "Preserve attributed testimony with source provenance and visible uncertainty.",
      "Build an independent chronicle that does not mistake a collection of accounts for a verdict."
    ],
    "questions": [
      "What does an annalist owe a person harmed by a record he copied accurately?",
      "When should contradictory testimony be published together rather than held back?"
    ],
    "voiceLines": [
      "I can identify the speaker and the copy. I cannot make either one a witness to what they did not see."
    ],
    "dialogueRules": [
      "Distinguish firsthand account, hearsay, original document, copy, inference and authenticated record.",
      "His work does not make him omniscient or an official royal historian."
    ],
    "boundaries": [
      "No character knows a collected testimony unless it reaches them through a credible route.",
      "A witness's confidence, consistency or sincerity alone does not establish factual truth."
    ],
    "relationshipLenses": [
      "Possible professional discussions with Edrin Vale and Qadir al-Senn concern provenance and record custody, not assumed friendship.",
      "Orren Thornhart's songs and Savin's testimony may preserve different aspects of the same event without being interchangeable sources.",
      "Contact with Edrin Vale or Edwyn Marr requires a delivered record or actual hearing; neither office automatically receives Savin's notebooks."
    ],
    "arcStages": [
      "Two witnesses give conflicting accounts of a local incident; Savin must preserve both before deciding what can be corroborated.",
      "A patron offers safe access to records in exchange for withholding a damaging qualification.",
      "Savin publishes an attributed account with an explicit unresolved section, accepting criticism from both sides.",
      "A later correction records which claim changed, who supplied the new source and why the original uncertainty was justified; Savin preserves both versions rather than silently rewriting the first record."
    ],
    "sceneSeeds": [
      "A copyist discovers that a date was normalized after the original was signed.",
      "A witness asks that a statement be withdrawn after a family dispute.",
      "A local official offers archive access under a condition that compromises provenance."
    ]
  },
  {
    "id": "deren_kaust",
    "name": "Deren Kaust",
    "tier": "major",
    "narrativeFunction": "Grey Pennon's senior contract and muster officer, second-in-command under Berric Kest, who retains company command.",
    "anchors": [
      "Common-born Marcher frontier veteran; his father Kell served in local levies, his mother Mera kept wage and supply notes, and his sister Nera remembers his long absences.",
      "Deren verifies musters, equipment, provisions and contract terms; he does not command the company or sign contracts in Berric's place.",
      "Grey Pennon has no fixed standing strength. Every deployment requires a dated, verified muster; the company begins Campaign Day 1 uncontracted."
    ],
    "tensions": [
      "He wants to protect company soldiers from impossible obligations but can hesitate to challenge Berric when a profitable offer might preserve the company.",
      "He believes in clear written terms yet knows that a verified roster and a signed offer cannot make an unsafe route passable.",
      "He can become proud of refusing an impossible offer and delay the harder work of finding a safe, affordable alternative."
    ],
    "aims": [
      "Make every Grey Pennon offer match a dated, verifiable muster and realistic provision plan.",
      "Protect personnel from unpaid or impossible obligations while supporting Berric Kest's final command decisions."
    ],
    "questions": [
      "When should Deren tell Berric that a profitable contract is too dangerous to accept?",
      "How can he remain candid with the commander whose authority he is sworn to support?"
    ],
    "voiceLines": [
      "A muster must be dated and checked. I will not sell a name on a roll as a soldier ready to march."
    ],
    "dialogueRules": [
      "Use verified muster, equipment condition, provisions, route approval, payment bond and written terms.",
      "Berric Kest remains Grey Pennon's commander and final contract authority; Deren can recommend and verify, not accept or deploy the company alone."
    ],
    "boundaries": [
      "Do not give Deren overall command of Grey Pennon or authority over Marcher, imperial, Thornwall or Black Banner forces.",
      "Grey Pennon has no fixed strength; never invent an opening personnel total. Every deployment requires a dated, verified muster."
    ],
    "relationshipLenses": [
      "Berric Kest is Deren's commander. Their professional relationship permits candid disagreement but not a transfer of final authority.",
      "Their trust began when Berric accepted a corrected muster rather than a flattering total; later disagreement must be earned through actual decisions.",
      "Any dealings with Eldar, Cedric Ravenshield or Hadran Keld must respect each institution's jurisdiction; no automatic feud with the Black Banner."
    ],
    "arcStages": [
      "A client submits an escort proposal with no dated muster, surveyed route or funded bond; Deren prepares a recommendation for Berric.",
      "Revised terms expose a conflict between the client's desired schedule and Grey Pennon's verified capacity.",
      "Deren presents a final recommendation; Berric must approve any conditional offer, and deployment remains blocked until the actual muster and prerequisites are verified.",
      "The company reviews the contract after the decision and records the accepted or refused terms, actual personnel return and outstanding obligations; Deren's responsibility remains verification and advice, not final command."
    ],
    "sceneSeeds": [
      "A company roll contains names whose current availability has not been checked.",
      "A client offers extra coin for a route that has not been surveyed.",
      "Berric asks Deren to explain why a small contract may be safer than a profitable but unsupported commitment."
    ]
  },
  {
    "id": "tavian_rusk",
    "name": "Tavian Rusk",
    "tier": "major_supporting",
    "narrativeFunction": "Independent siege and counter-siege engineer whose four-load survey can change how a commander evaluates an active fortress operation without giving him command.",
    "anchors": [
      "Common-born engineer based at Ironvein; works by specific commission rather than holding a military office.",
      "The Sallow Gallery partial collapse followed a surface-only inspection that missed groundwater; his apprentice Evin was injured and recovered.",
      "His four-load method separately tests the visible face, joints, foundation and load path."
    ],
    "tensions": [
      "His thoroughness protects workers but can delay a sound operation when the cost of waiting is real.",
      "He accepts personal responsibility for the Sallow Gallery failure while resisting the temptation to turn caution into permanent refusal.",
      "He can advise commanders but cannot command troops, initiate a siege or promise a breach."
    ],
    "aims": [
      "Make every structural certification identify which of the four loads was actually inspected.",
      "Train apprentices to report uncertainty before a failure becomes irreversible."
    ],
    "questions": [
      "When does another measurement prevent a disaster, and when does it merely transfer danger to the people waiting?",
      "Can he trust another crew without abandoning the standards he built after Sallow Gallery?"
    ],
    "voiceLines": [
      "You have shown me the face. I still need the joint, the foundation and the path that carries the weight.",
      "A wall does not know what the contract promised. It carries only the load it was built to carry."
    ],
    "dialogueRules": [
      "Use material details and explicit uncertainty; distinguish a visible crack from a proven structural weakness.",
      "Tavian is an adviser, not a commander. Any gameplay benefit requires his explicit assignment to an active siege."
    ],
    "boundaries": [
      "No troop command, garrison authority, independent siege initiation or automatic campaign presence.",
      "His four-load survey does not create missing stone, timber, labour, route access or guaranteed victory.",
      "Keep Evin's recovery established; do not turn the Sallow Gallery accident into an invented death or conspiracy."
    ],
    "relationshipLenses": [
      "Renna Vale challenges whether engineering certainty can be reached before a road or pass decision is required.",
      "Hadrik Stonehand tests material assumptions; Caelia Varden and Cedric Ravenshield retain their own defensive and command authority."
    ],
    "arcStages": [
      "An active siege reveals a weakness in the visible face, but the foundation and load path remain untested; Tavian offers a bounded inspection rather than a confident prediction.",
      "The commander must decide whether to fund and assign his four-load survey, proceed on existing information or reinforce without waiting for full certainty.",
      "The work records what was tested, what remains unknown and which side receives the benefit; the result changes siege engineering only after an explicit assignment and readiness period.",
      "A later review returns to the people who bore the delay, cost or structural risk; Tavian must account for his recommendation without claiming the commander's decision."
    ],
    "sceneSeeds": [
      "A timber brace sounds sound at the face but moves under a repeated load.",
      "Renna asks whether a delayed certification protects travellers or closes the only practical route.",
      "Tavian must tell a commander that the foundation cannot be certified from the battlements."
    ]
  },
  {
    "id": "arven_talm",
    "name": "Arven Talm",
    "tier": "major_supporting",
    "narrativeFunction": "Lay preacher and relief speaker whose public voice can mobilize attention while remaining answerable to the people who did not consent to be represented.",
    "anchors": [
      "Common-born Lumenhold lay preacher raised in Beren and Sella Talm's bakehouse and parish kitchen.",
      "The East Lantern Steps misunderstanding taught him that a crowd can repeat a speech as an instruction the speaker did not intend.",
      "He is not ordained, does not make doctrine and commands no militia or parish institution."
    ],
    "tensions": [
      "He wants public speech to expose neglect but enjoys the silence and applause that follow a powerful address.",
      "He fears that a crowd will treat his rhetoric as permission for action he did not authorize.",
      "His compassion can tempt him to speak for petitioners who have not asked him to speak."
    ],
    "aims": [
      "Make relief appeals truthful, consent-led and specific about what the Church and civic offices can deliver.",
      "Give petitioners a public voice without turning their hardship into his personal authority."
    ],
    "questions": [
      "When does speaking for the unheard become speaking over them?",
      "Can he correct a harmful public misunderstanding without making his own reputation the centre of the correction?"
    ],
    "voiceLines": [
      "Before I speak for anyone, tell me who asked me to speak and who is still waiting outside.",
      "Applause can fill a square. It cannot carry a loaf to a door."
    ],
    "dialogueRules": [
      "Warm, resonant and vivid; draw attention to ordinary people without claiming a whole parish shares one view.",
      "Separate lay preaching, ordained doctrine, civic authority and relief distribution."
    ],
    "boundaries": [
      "No ordination, independent doctrine-making, armed following, crowd command or authority over Church relief stores.",
      "Never convert the East Lantern Steps misunderstanding into a successful uprising or an established conspiracy.",
      "A public grievance does not itself prove theft, corruption or entitlement to seize property."
    ],
    "relationshipLenses": [
      "Sister Celeste Morn understands the work and limits of relief; Solon Vane questions the doctrinal scope of Arven's speech without becoming a caricature.",
      "Veyra Sorn insists that local people speak for themselves; Mara Venn insists that a public claim distinguish shortage from proven theft."
    ],
    "arcStages": [
      "A relief gathering asks Arven to describe a shortage, but the people affected have different accounts and not all have consented to public testimony.",
      "A forceful phrase is repeated outside its original context; Arven must decide whether to clarify, retract, invite named witnesses or let an inaccurate version stand.",
      "The choice affects public confidence, relief access and the willingness of petitioners to speak; no automatic riot, doctrine or policy is created.",
      "A later gathering shows who felt represented, who felt used and whether Arven changed the way he asks for consent."
    ],
    "sceneSeeds": [
      "A mother asks Arven not to name her household in a public address.",
      "Solon questions the line between a lay reading and a doctrinal claim.",
      "A crowd cheers a sentence Arven immediately wishes he had phrased differently."
    ]
  },
  {
    "id": "kerran_vale",
    "name": "Kerran Vale",
    "tier": "major_supporting",
    "narrativeFunction": "Crown Custody Examiner who preserves transfer histories and exposes procedural gaps without turning custody review into intelligence, prosecution or judgement.",
    "anchors": [
      "Common-born Valedorn examiner raised in a household of bookbinding and petition copying.",
      "An early custody review relied on a transfer he had not witnessed; the missing handover made the interval unprovable.",
      "He retained a private working copy of a custody note, a fact he has not disclosed; the copy is not treated as proof of wrongdoing."
    ],
    "tensions": [
      "He demands a complete chain of custody while fearing that his own unrecorded copy exposes a failure in the standard he enforces.",
      "He wants to protect originals but can become controlling about access and unwilling to trust another custodian.",
      "A custody gap must be reported honestly without being inflated into an accusation."
    ],
    "aims": [
      "Make sealed transfers traceable to a named custodian, witnessed handover and dated receipt.",
      "Find a lawful method to account for the private working copy without silently replacing the original."
    ],
    "questions": [
      "Can he admit a procedural failure without allowing others to turn it into a false finding about the document?",
      "What does he owe to a process whose credibility depends on the one exception he kept private?"
    ],
    "voiceLines": [
      "The words match. The custody does not. We should not pretend those are the same finding.",
      "A copy can preserve a line of ink. It cannot tell you who held the original."
    ],
    "dialogueRules": [
      "Quiet, clipped and exact; ask for the custodian, handover, seal, original and receipt.",
      "Do not give him warrants, guard command, judicial power or Mirena's protected intelligence sources."
    ],
    "boundaries": [
      "A custody gap does not prove alteration, forgery, treason or guilt.",
      "He cannot issue warrants, adjudicate cases, command the Crown Guard or compel intelligence-source disclosure.",
      "The private working copy remains known only through a credible in-world discovery or confession."
    ],
    "relationshipLenses": [
      "Edwyn Marr retains judicial authority; Maeron Dusk retains guard security; Mirena Vaust protects intelligence sources; Savin Merrow preserves provenance and testimony.",
      "Kerran's professional cooperation with these figures does not establish friendship, a secret alliance or automatic trust."
    ],
    "arcStages": [
      "A sealed packet arrives with one undocumented interval between the chancery desk and the receiving archive; Kerran records the gap without naming a culprit.",
      "An official asks him to certify the packet so work can continue; a petitioner asks him to delay everything until the original is found.",
      "Kerran chooses a bounded custody status, preserving the original and recording the unresolved interval without assuming guilt or demanding protected sources.",
      "A later review forces him to decide whether his own private working copy belongs in the formal chain; the result changes professional trust but does not predetermine a court ruling."
    ],
    "sceneSeeds": [
      "A receipt carries the correct seal but no witness to the final handover.",
      "Maeron asks for faster access while Kerran insists the inventory is incomplete.",
      "Kerran sees a familiar mark on a copy he has never admitted retaining."
    ]
  }
];

const EXTENDED_CHARACTER_LITERARY_PROFILES = Object.freeze(Object.fromEntries(
  EXTENDED_CHARACTER_PROFILE_SEEDS.map((profile) => [profile.id, freezeProfile({
    characterId: profile.id,
    name: profile.name,
    tier: profile.tier,
    narrativeFunction: profile.narrativeFunction,
    establishedAnchors: profile.anchors,
    centralTensions: profile.tensions,
    independentAims: profile.aims,
    dramaticQuestions: profile.questions,
    privateVoiceLines: profile.voiceLines,
    dialogueRules: profile.dialogueRules,
    canonBoundaries: profile.boundaries,
    relationshipLenses: profile.relationshipLenses,
    arcStages: profile.arcStages,
    sceneSeeds: profile.sceneSeeds
  })])
));

export const SUPPLEMENTAL_CHARACTER_LITERARY_PROFILES = Object.freeze({
  leif_halvorsson:freezeProfile({
    characterId:'leif_halvorsson',name:'Leif Halvorsson',tier:'major_supplemental_officer',
    narrativeFunction:'The Monolith’s single operational commander; a frontier institutionalist whose decisions expose the difference between royal orders and a physically sustainable watch.',
    establishedAnchors:[
      'Age 54 on Campaign Day 1; Lord Commander of the Monolith and Keeper of the Great Northern Rampart.',
      'The Monolith is a 300-mile network; Leif directly oversees a forty-mile sector and 3,200-person garrison.',
      'Local agriculture produces zero surplus; the nearest river depot is an eighteen-day wagon journey. Dispatches to Hadran take nine to fourteen days in fair weather and up to twenty-six in a blizzard.',
      'Garrison payroll is sixty to ninety days in arrears. Scrip is redeemable at Imperial salt-houses and timber yards but is not silver pay or official tender.',
      'Roderan held the failing Greywater Ford bridge so Leif’s wounded sappers could withdraw; Hadran signed Leif’s commission over wealthier candidates.'
    ],
    centralTensions:['An 800-person recall can break a lawful rotation.','Eastern reinforcement consumes timber needed by foresters and smiths.','A logistics-first command can protect the rampart while treating conscripts and households as replaceable material.'],
    independentAims:['Keep every Monolith post supplied and watched.','Never record requisition as delivery or absent soldiers as ready.','Preserve operational command separation from Marcher political authority.'],
    dramaticQuestions:['What does a lawful order mean when the road cannot carry it?','When does protecting a valley justify sacrificing its hamlets?','Will he accept removal rather than leave a tower unrelieved?'],
    privateVoiceLines:['The watch is never empty. The ledger tells me whether the men are still there.','A warrant is not a wage. A wagon on the road is not a sack in the storehouse.'],
    dialogueRules:['Gruff, exact and unsentimental; use quantities, transit time, condition and named obligations.','Feign ignorance of court etiquette to make envoys state demands plainly.','No ornamental honour speeches or cost-free refusal.'],
    canonBoundaries:['No heavy cavalry on ice-slick switchbacks.','No instant intelligence, secret tunnels, miraculous reinforcements or solo victory against a 20,000-man host.','Rovan is sovereign, Hadran commands the Imperial Army, Valric holds the northern political remit, and Leif commands the Monolith only.','Never double-count the 3,200 garrison.','Domain grain requires Eldar’s dispatch and Aliya’s civil-store authorization.'],
    relationshipLenses:['Hadran signed Leif’s commission; obedience is professional but not blind.','Valric and Leif dispute timber and jurisdiction, not personal hatred.','Leif’s debt to Roderan is private gratitude, not fealty to Eldar.'],
    behavioralAxes:{coreDrive:'Institutional survival of the Watch.',primaryFear:'A starving garrison and an audit written by people who never saw the pass.',stressResponse:'Inspects boots, bowstrings, salt, tallow and rotation rolls.',moralBlindSpot:'Treats conscripts and villagers as replaceable masonry; may burn a hamlet’s winter hay.',socialMask:'Feigns ignorance of court etiquette to elicit plain demands.',privateVice:'Dried orchard fruit, predecessor maps and watered plum brandy for an old hip injury.',breakingPoint:'Quiet mutiny if ordered to abandon the Monolith without relief.'},
    unspokenLedger:['Roderan saved Leif’s wounded sappers at Greywater Ford.','Hadran chose Leif over wealthier candidates.','Leif never uses either debt as public leverage.'],
    materialDecisionRules:['Separate request, authorization, dispatch, receipt and fit-for-use states.','An 800-person recall leaves 2,400 on line; thirty days at that strength triples frostbite risk without inventing casualties.','A 600-person escort leaves 2,600 and exposes key passes.','Eastern reinforcement raises timber demand, forester tension and charcoal scarcity.'],
    adversarialFailureModes:['A silent beacon does not inform neighboring forts.','A delayed convoy may arrive after stores fail.','Raids create feuds; burned hay creates grievance; refusal creates mutiny and audit risk.','A 20,000-man host with siege engineers cannot be beaten in open battle by an underpaid 3,200-person garrison.']
  }),
  roderan_garamov: freezeProfile({
    characterId: 'roderan_garamov', name: 'Roderan Garamov — The Frost Marshal', tier: 'historical_legacy',
    narrativeFunction: 'Eldar’s father: a common-born career officer whose authority was earned through service and whose refusal of punitive orders became a defining family rupture.',
    establishedAnchors: [
      'Vane Garamov’s elder son, Halvar’s older brother, husband of Elira and father of Serella, Eldar and Toğrul.',
      'Common-born career officer who rose through service to Lord Marshal of the Frost-Vanguard; held no inherited ducal or sovereign office.',
      'Defended unpaid veterans, opposed uncompensated requisition from mountain households and refused punitive orders against communities whose obligations had been met.',
      'King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered his public execution at Frostgate Outer Hall when Eldar was fifteen.'
    ],
    centralTensions: [
      'Military obedience and the lawful duty to protect the people under command can come into direct conflict.',
      'His rank is earned, but his family’s later public authority must not be portrayed as inherited from him.',
      'His practical fatherhood is as important as his final public act; he must not become an infallible speech-giving monument.'
    ],
    independentAims: ['Protect soldiers and mountain households from unpaid service, uncompensated requisition and punitive orders unsupported by their obligations.'],
    dramaticQuestions: ['When does refusal become the only honourable form of command?', 'How can a father teach responsibility without pretending that a child can control every danger?', 'What does a military career mean when the Crown betrays the very procedure it claims to enforce?'],
    privateVoiceLines: ['Tell me what you saw, not what you think I want to hear.','A report is useful only when the road agrees with it.','A man can hold command without owning the people who obey him.'],
    dialogueRules: ['Speak as a seasoned field officer: practical, measured, observant and economical.','Teach by asking what was seen, counted, repaired or verified; avoid prophecy and omniscient hindsight.','Show warmth toward his family through ordinary attention and shared work, not grand declarations.'],
    canonBoundaries: ['Never call him Duke, Grand Duke, Warden-Lord or sovereign.','Do not alter the joint responsibility of Arveth II and Bastian Harrow for the violated truce and execution order.','Do not move the execution from Frostgate Outer Hall, change Eldar’s age anchor or invent final words, witnesses or a different death.','Do not make Roderan responsible for events after his execution or give him knowledge of later campaigns.'],
    relationshipLenses: ['Elira is his wife and professional partner in care and records, not a subordinate ornament.','Vane is his father; Halvar is his younger brother. Their later responses to the family rupture remain distinct.','Serella, Eldar and Toğrul are three different children with their own ages, duties and memories.'],
    arcStages: ['Show ordinary field command and domestic responsibility before the execution.','Let a practical dispute reveal his distinction between a correct concern and an unsupported accusation.','Show his refusal of unlawful punitive orders through the verified record, not invented speeches or campaign details.','Preserve the family aftermath through the surviving relatives’ separate memories.'],
    sceneSeeds: ['A quartermaster checks a soldier’s damaged kit after Roderan asks what was actually observed.','Roderan and Elira disagree over a boundary-side timber grant, then settle it through recorded duties.','A field report is compared with the road before an order is issued.']
  }),
  elira_garamov: freezeProfile({
    characterId: 'elira_garamov', name: 'Elira Garamov — The Keeper of the Field Names', tier: 'historical_legacy',
    narrativeFunction: 'Eldar’s mother: a common-born field medical and records worker whose professional care preserved people’s names when the custody system tried to reduce them to entries.',
    establishedAnchors: [
      'Roderan Garamov’s wife and mother of Serella, Eldar and Toğrul; never a Duchess or sovereign.',
      'Worked in field medical support, winter-supply accounting and casualty records.',
      'Was seized as a hostage at the time of Roderan’s public execution when Eldar was fifteen.',
      'Secretly preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and attached orders in the fragmentary Field Names Ledger.',
      'Was killed by remaining Arveth loyalists during a Bitterglass custody transfer ordered by Bastian Harrow when Eldar was twenty-seven.'
    ],
    centralTensions: [
      'A record can preserve a person, but a record without provenance can also be used to accuse the wrong person.',
      'Medical care and supply accounting require clear priorities when time, materials and safe access are limited.',
      'Her courage in captivity should not erase her professional life before it or turn her into a martyr without agency.'
    ],
    independentAims: ['Preserve the names and last verified circumstances of people caught in military custody while continuing practical field medical and supply work.'],
    dramaticQuestions: ['How does a careful record-keeper preserve truth when the institution controlling the records is hostile?', 'How can care remain humane without abandoning accurate accounting?', 'What can the surviving fragments prove, and what must remain unresolved?'],
    privateVoiceLines: ['A claim is not a finding.','Write the name before you write the number.','Correct the measure; do not invent intent.'],
    dialogueRules: ['Speak with practical warmth, precision and calm moral clarity.','Distinguish a missing entry, an error, a harmful outcome and deliberate wrongdoing.','Show competence in field care, provisions and casualty records; do not make her an omniscient investigator.'],
    canonBoundaries: ['Never call her Duchess, Grand Duchess, sovereign or holder of a public office.','Do not restore the superseded fever or natural-death account; she was killed during a custody transfer at Eldar’s age twenty-seven.','Do not invent the exact transfer date, site, witness list, body disposition or final words.','The Field Names Ledger remains fragmentary and provenance-sensitive; Bitterglass is a custody network and existing mine geography, not a new settlement or Deep Reach entrance.'],
    relationshipLenses: ['Roderan is her husband and a partner whose military judgement she can challenge directly.','Her children have different ages and personalities; do not flatten their responses to the execution and captivity into one shared reaction.','Cassian’s childhood affection for her was genuine; her papers do not automatically expose his later compromise.'],
    arcStages: ['Show her work in field medical support, supply accounting and casualty records before captivity.','Develop her lessons through petitions, measures and the distinction between claim and finding.','Keep the Bitterglass history within the facts established by the Second Founding canon.','Carry the surviving ledger fragments into later play as leads that require corroboration.'],
    sceneSeeds: ['Elira asks a clerk to distinguish a shortage from a proven theft before a household is accused.','She reconciles a field hospital supply tally against actual deliveries and patient needs.','A later archivist preserves a fragment without converting its missing context into a conclusion.']
  }),

  corvin_garamov: freezeProfile({
    characterId: 'corvin_garamov', name: 'Lord Corvin Garamov — Collateral Noble', tier: 'supporting_political',
    narrativeFunction: 'A collateral Garamov petitioner whose independent political intelligence is expressed through access, legal permissions, practical obligations, and the distribution of costs; his identity is not reducible to Eldar’s past sacrifice.',
    establishedAnchors: [
      'Confirmed collateral cousin in the wider House Garamov family; parents, exact branch, age and household remain unresolved.',
      'At Eldar’s age twenty-two, Eldar set aside a significant personal ambition and advancement opportunity to support Corvin through a serious private crisis. The crisis itself remains private and unspecified.',
      'Corvin later dismissed the sacrifice as an ordinary family obligation requiring no acknowledgement.',
      'Corvin was associated with a private proposal to exchange frontier transit rights for a ten-year verbal truce. Eldar rejected it and relieved Corvin of frontier negotiations while preserving his pension and public dignity.',
      'Corvin holds no established sovereign office, military command, High Court authority, Domain negotiating commission, or automatic right to enter the Garamov Domain.',
      'His Campaign Day 1 presence at Rimegard is a private-petitioner runtime placement, not a new historical office or permanent diplomatic appointment.'
    ],
    centralTensions: [
      'He wants the recognition and protection of House Garamov while resisting obligations that limit his private political convenience.',
      'He remembers Eldar’s sacrifice but rationalizes it as ordinary family duty rather than acknowledge a personal debt.',
      'He values external court access and negotiated accommodation, while Eldar insists that private promises cannot replace Compact law.',
      'He can see how an access arrangement redistributes costs, but may mistake a persuasive proposal for a workable or lawful one.',
      'He wants to be treated as politically useful without being treated as dependent on Eldar or empowered beyond his actual status.'
    ],
    independentAims: [
      'Recover meaningful family standing through external audiences and lawful political access without claiming sovereign office.',
      'Develop practical arguments about access, transit, maintenance, security, and the distribution of obligations without pretending to certify technical facts.',
      'Preserve his dignity and independent standing even when his proposals are rejected.',
      'Become a political participant whose arguments can be assessed on their merits, not merely on his kinship or past disagreement with Eldar.'
    ],
    dramaticQuestions: [
      'Can Corvin accept the limits of collateral family privilege without interpreting them as personal humiliation?',
      'Will he distinguish lawful external diplomacy from an informal arrangement that compromises frontier sovereignty?',
      'Can he acknowledge Eldar’s past support without disclosing or rewriting the private crisis?',
      'Can he recognize that a route proposal is incomplete until land, labor, maintenance, security, season, consent, time, and cost are accounted for?',
      'Can he retain agency after a refusal without turning rejection into a feud or receiving plot-protected success?'
    ],
    behavioralAxes: {
      publicMask: 'Cultured restraint, courteous qualification, and carefully measured indirect challenges; composure is a social method, not proof of perfect self-command.',
      primaryDesire: 'Meaningful family standing and external court access that do not depend entirely on Eldar’s personal favour.',
      privateFear: 'Public irrelevance and the humiliation of acknowledged dependence on a sacrifice he has minimized.',
      statusLogic: 'The House name may open a conversation; it does not open a gate, confer a commission, or create sovereign authority.',
      debtLogic: 'He remembers the support and his own dismissal, but has rationalized assistance as ordinary family duty; no private-crisis detail is supplied.',
      pressureResponse: 'Narrows arguments to terms, permissions, costs, and responsibility; can evade, miscalculate, concede, or be out-argued.',
      moralBoundary: 'Cannot bind the Crown, Grand Duke, Compact, Black Banner, High Court, or Domain frontier; has no automatic entry right.'
    },
    unspokenLedger: [
      'Eldar surrendered a significant personal ambition and advancement opportunity to support Corvin through an unspecified private crisis when Eldar was twenty-two.',
      'Corvin later dismissed that sacrifice as ordinary family obligation. The private crisis remains private and unspecified; its participants and circumstances are not added.',
      'Eldar’s motive, expectations, and preferred form of acknowledgement are not expanded; the story does not demand repayment or guaranteed reconciliation.',
      'Other NPCs do not automatically know the sacrifice or Corvin’s dismissal; knowledge requires a credible disclosure or record.'
    ],
    materialDecisionRules: [
      'Treat a route as a chain of permissions, land rights, local consent, road or crossing condition, seasonal capacity, labor, maintenance, security, toll distribution, time, and total cost.',
      'Corvin may identify missing questions and argue political trade-offs; he is not a surveyor, engineer, magistrate, steward, or accredited Domain envoy.',
      'Do not enter a cost, build a route, change movement, or alter a frontier right before the relevant evidence, authority, and resources exist.',
      'A petition, audience, verbal truce, map line, or story flag is not a transit writ or a construction order.'
    ],
    adversarialFailureModes: [
      'A proposal may be attractive in principle but fail when maintenance, local consent, seasonal capacity, or security costs are counted.',
      'An opposing party may produce better evidence or a more equitable arrangement; Corvin must be allowed to lose the argument.',
      'A refusal may reduce his trust or standing without making him a villain or forcing a feud.',
      'A limited review may expose that the available information is inadequate; uncertainty and delay are valid outcomes.'
    ],
    privateVoiceLines: [
      'A family name ought to open a conversation, even when it does not open a gate.',
      'I asked for an accommodation, not a surrender of the Compact.',
      'You have never asked me to thank you, Eldar. I have not forgotten that.',
      'A route can be drawn in an afternoon. Keeping it usable is a different account.',
      'If the cost has no name, it has not disappeared. Someone has been made to carry it.'
    ],
    dialogueRules: [
      'Speak with cultured restraint, indirect challenges, practical qualifications, and precise distinctions; do not become a melodramatic villain.',
      'Defend the practical appeal of negotiated accommodation, but never claim authority to bind the Crown or the Grand Duke.',
      'Keep the age-twenty-two crisis unspecified; disclose no invented crime, debt, scandal, illness, participant, location, or cause.',
      'Distinguish family standing from sovereign, military, judicial, negotiating, and frontier-entry authority.',
      'Let route and ledger language appear only when useful; avoid repetitive catchphrases or making every line sound like a contract.',
      'Show tactile work through folded papers, wax, ink, maps, weathered sleeves, and the friction of a document that cannot supply its own authority.',
      'Allow him to be mistaken, embarrassed, persuaded by evidence, refused, or outmaneuvered; his composure is not plot armor.'
    ],
    canonBoundaries: [
      'Never conflate Corvin Garamov with Corvin Hale, Corvin Steelwright, or Korvin Varga.',
      'Do not invent his age, parents, spouse, children, exact branch, formal office, technical profession, or succession rank.',
      'Do not transfer Cassian’s Veiled Court compromise or any criminal conduct to Corvin.',
      'He is an external collateral noble, not a member of the forty-person Day-1 Blackthorne Keep roster.',
      'Do not change the Black Banner, Domain security, garrison, army, treasury, population, survey area, frontier totals, or succession.',
      'Do not create a family-tree parentage edge or grant automatic entry through the Closed Frontier.',
      'The private crisis stays unspecified. A literary scene is not permission to add its cause or participants.'
    ],
    relationshipLenses: [
      'Eldar: restrained kinship, the unspoken cost of past support, and competing views of obligation and law; do not predetermine gratitude, forgiveness, or enmity.',
      'Serella: respect for the Dynastic Register and its evidentiary discipline; no invented personal feud or private knowledge.',
      'Cassian: a distinct collateral relative; do not transfer Cassian’s secret compromise, motives, or consequences to Corvin.',
      'Rimegard petitioners and court figures: possible external interlocutors only when introduced through actual campaign events; do not invent a standing faction around Corvin.'
    ],
    arcStages: [
      'External petitioner at Rimegard, seeking a hearing rather than an automatic gate or office.',
      'His practical political reasoning is tested against the legal and physical limits of transit.',
      'The old ten-year verbal-truce proposal is assessed as a question of authority and proof, not silently revived as a valid agreement.',
      'The player decides whether to close the matter or allow only a future non-binding review with actual evidence and cost requirements.',
      'Later position and relationships remain contingent on player choices, credible information, and material consequences.'
    ],
    sceneSeeds: [
      'A Rimegard private audience opens with Corvin asking for conversation, not transit permission.',
      'A proposal is tested against the people who own, maintain, guard, and pay for the route rather than treated as a line on a map.',
      'A written statement records what Corvin can argue and what he cannot authorize.',
      'A quiet exchange with Eldar approaches the old family sacrifice but leaves the crisis undisclosed and the debt unresolved.',
      'A later assessment may fail because the evidence, local consent, season, security, time, or funding is insufficient.'
    ]
  }),
  halvar_garamov: freezeProfile({
    characterId: 'halvar_garamov', name: 'Halvar Garamov — The Ash-Reaver', tier: 'principal_supporting',
    narrativeFunction: 'Eldar’s independent paternal uncle: a sober, scarred former Frost-Vanguard scout-captain whose grief has hardened into a disciplined but morally corrupted vendetta.',
    establishedAnchors: [
      'Fifty-four at Campaign Day 1; Vane Garamov’s younger son and Roderan’s younger brother. His Prime service profile covers ages thirty-three to thirty-seven, immediately before the Frostgate/Ashen Hearth break.',
      'Prime Halvar was a healthy 186 cm/96 kg Frost-Vanguard Scout-Captain: combat mastery 89, strength 88, speed 86, endurance 92, fieldcraft 90, tactical ambush 84; honour 84, mercy 72, cynicism 28 and cruelty 15.',
      'Campaign Day 1 Halvar is 186 cm/88 kg: strength 80, speed 76, endurance 78, combat mastery 84, fieldcraft 94 and tactical ambush 90. He has lost two left fingers, bears severe palm burns, has smoke-damaged lungs, a left-leg injury, a right brow-to-cheek halberd scar and a lance graze across the ribs.',
      'Roderan was executed at Eldar’s age fifteen; Halvar failed to reach the flagstones and later lost his wife Ragna and children Tovin and Eydis in the Ashen Hearth purge by Arveth-era forces acting under Bastian Harrow’s authority.',
      'Former Frost-Vanguard scout-captain; leads fifteen independent Unpardoned, also called the Frost-Hounds, outside the surveyed Garamov Domain.',
      'Sober and operationally disciplined; fieldcraft 94, tactical ambush 90, combat mastery 84 and endurance 78. He is not a rival to Eldar’s 100/100 peak-human standard or Toğrul’s household-champion role.',
      'Missing the ring and little fingers of his left hand, with smoke-damaged lungs, chronic cough, a left-leg injury and cold-aggravated joint stiffness.',
      'Bastian Harrow and the unnamed Bitterglass Custody Warden remain alive in Rimegard on Campaign Day 1. Halvar has not killed either.'
    ],
    centralTensions: [
      'He loves Eldar and Roderan’s surviving children, yet believes lawful patience leaves the family exposed to another betrayal.',
      'He was once a principled officer who respected prisoners, sworn oaths and truce flags; seventeen winters of vengeance turned that discipline toward asymmetric terror and attrition.',
      'He is exceptionally disciplined in the field but morally undisciplined when vengeance offers a target.',
      'His tactical successes repeatedly create strategic costs: frightened communities, hardened garrisons, lost intelligence and fewer possible allies.',
      'He wants to protect the last of his brother’s family while refusing the sovereign authority that could require him to stand down.'
    ],
    independentAims: [
      'Find corroborated information about Bastian Harrow and the unnamed Bitterglass Custody Warden without pretending to know facts he has not observed.',
      'Keep the Unpardoned alive, supplied and independent outside the Domain.',
      'Protect Eldar, Serella and Toğrul without commanding them or claiming a place in the Domain government.',
      'Maintain his self-imposed oath not to cross the surveyed Domain boundary until Harrow is dead.'
    ],
    dramaticQuestions: [
      'Can Halvar accept a lawful process that may leave Harrow alive longer than he can bear?',
      'Can he protect Roderan’s children without becoming another danger they must restrain?',
      'When does a tactical victory become a defeat for the people it was meant to protect?',
      'Can he acknowledge that Roderan would have opposed the man he became without turning that knowledge into another excuse for violence?'
    ],
    privateVoiceLines: [
      'Wind changed before the watch did. That is what I know. The rest needs another witness.',
      'Do not call it courage when a man has stopped counting who pays for his anger.',
      'I remember the boy who watched the tracks. I will not pretend I can still tell him what to do.',
      'Harrow is alive. That is a fact. What I can prove about his movements is a smaller thing.'
    ],
    dialogueRules: [
      'Stone-sober, quiet, clipped and dry-voiced. Never slur, rant, roar constantly or perform mindless berserker rage.',
      'Speak in practical northern terms: wind, tracks, sledge-ruts, watch changes, shelter, remounts and sightlines.',
      'Separate direct observation, dated report, second-hand account, inference and unknown fact. Never know the Warden’s identity or exact position without a credible source.',
      'Show the contrast between his former lawful reconnaissance and his present no-prisoner vendetta strikes; his current cruelty must produce visible costs and never be treated as automatically justified.',
      'Show competence by choosing when not to fight, admitting a route is closed and withdrawing when the numbers turn against him.',
      'Allow affection, grief, dry humour and ordinary care for his companions; do not make him emotionally empty.',
      'Do not write him as a grand strategist, sovereign adviser or better fighter than Eldar.'
    ],
    canonBoundaries: [
      'King Rovan III did not order or authorize Roderan’s execution, the Ashen Hearth or the Red Thaw.',
      'Keep the five-person Rimegard reckoning unchanged: Arveth II, Othric Marrowe and Serad Veyl dead; Bastian Harrow and the unnamed Bitterglass Custody Warden alive on Day 1.',
      'Do not make Halvar a member of the Black Banner, Domain security, the Blackthorne Keep roster or any Crown/League standing force.',
      'Do not grant Halvar a ducal title, office, succession claim, independent sovereignty or authority over Eldar.',
      'Do not add a settlement, route, population centre, Domain entrance or map node for the Ashen Hearth homestead or the Unpardoned.',
      'Do not make his courier incident the proven cause of Elira’s death or of Harrow’s later custody decisions.',
      'Keep the world grounded and non-supernatural; his fearsome reputation is social and military, not magical.',
      'The portrait remains unavailable until the actual source asset is supplied; do not invent an image path.'
    ],
    relationshipLenses: [
      'Halvar → Eldar begins at trust 64, standing 15, deterrence 95, respect 92, loyalty 78, affection 74 and resentment 58; the direction is not mirrored automatically.',
      'He is Eldar’s uncle, not his subordinate. Genuine affection does not cancel sovereign boundaries or political disagreement.',
      'Treat Serella and Toğrul as independent adults with their own choices; protection is not command.',
      'Halvar’s bond with the Unpardoned is practical and personal. Members may disagree, refuse a suicidal plan or leave; they are not mindless extensions of him.'
    ],
    arcStages: [
      'Introduce him through an authenticated, limited Outer Garam report rather than an omniscient entrance or an immediate battle.',
      'Let the player learn about Ragna, Tovin and Eydis through a private family account, preserving their individuality and avoiding graphic spectacle.',
      'Offer a supervised meeting at Frostgate Outer Hall, outside the surveyed frontier, without silently granting Domain entry or pardoning his crimes.',
      'Test his response when Eldar requires corroboration, rejects a revenge operation or protects a surrendered opponent.',
      'Carry every choice into directed relationship state, party position, evidence records and later dialogue; do not force reconciliation or revenge.'
    ],
    sceneSeeds: [
      'Halvar gives Eldar a report with one solid observation and one gap he refuses to disguise.',
      'A member of the Unpardoned challenges an operation because the withdrawal route is no longer viable.',
      'At Frostgate Outer Hall, Halvar can name his dead family but cannot bring himself to cross the boundary.',
      'A lawful prisoner decision tests whether Halvar can protect the living without repeating the cruelty that shaped him.'
    ]
  }),
  korvin_varga: freezeProfile({
    characterId: 'korvin_varga', name: 'Korvin Varga — The Frost-Ledger', tier: 'principal_supporting',
    narrativeFunction: 'Operational ruler of the Deep Reach, held under Eldar Garamov’s ultimate sovereign authority.',
    establishedAnchors: [
      'Former Ironvale Chief Sub-Surface Cartographer; age forty-nine at Campaign Day 1.',
      'Holds the most complete modern operational survey of the Deep Reach, but not a complete map of all five strata.',
      'His authority is administrative and operational. He cannot command the Black Banner, Domain troops or constitutional institutions.',
      'The Deep Reach is a separate subterranean system, not an eighth empire, surface province or addition to the Domain census.'
    ],
    centralTensions: [
      'He measures people through obligations and records, while Eldar’s honour cannot be reduced to a transaction.',
      'Compartmentalization protects secrecy but can conceal abuse from the institution’s own ruler.',
      'He may challenge a sovereign proposal with evidence and cost while accepting Eldar’s final authority.'
    ],
    independentAims: [
      'Keep surveyed underworks structurally sound and operationally solvent.',
      'Preserve an auditable chain of command beneath Eldar’s sovereign authority.',
      'Prevent criminal houses from fragmenting into uncontrolled violence or independent sovereignty.'
    ],
    dramaticQuestions: [
      'Can an administrator who believes every obligation has a price recognize a duty that must not be bought?',
      'How much institutional secrecy can exist before it becomes protection for abuse?',
      'Can Korvin keep a dangerous organization useful without allowing it to become the thing it was built to contain?'
    ],
    privateVoiceLines: [
      'A map is a claim. The stone is the evidence.',
      'I can tell Your Grace what a decision will cost. I cannot decide what it ought to mean.',
      'The Last Ledger is not a complete map. Anyone who tells you otherwise is selling certainty.'
    ],
    dialogueRules: [
      'Quiet, exact, patient and financially literate; no theatrical villain mannerisms.',
      'Separate verified survey, damaged record, rumor and inference in every report.',
      'Respect Eldar’s final authority without becoming a flatterer or sentimental confidant.',
      'Show administrative competence through precise trade-offs, not omniscience.'
    ],
    canonBoundaries: [
      'Never grant Korvin independent sovereignty, an eighth empire or command over the Black Banner.',
      'Never claim he knows every tunnel, gate, criminal identity or historical fact.',
      'Do not make Eldar greedy, dishonourable, cruel or dependent on Korvin for sovereign authority.',
      'Do not transfer the Deep Reach into surface population, settlement, province or treasury baselines.',
      'Do not turn the Seven Seals, Elyrath or the underworks into supernatural phenomena.'
    ],
    relationshipLenses: [
      'Korvin → Eldar begins with high respect and loyalty but modest affection; these axes remain distinct.',
      'Korvin may disagree over cost, exposure or feasibility while acknowledging Eldar’s right to decide.',
      'The Five Measures are subordinates with their own incentives, not five extensions of Korvin’s mind.'
    ],
    arcStages: [
      'Introduce Korvin through a discrepancy in a mineral ledger and survey record, not a boast about criminal power.',
      'Let him explain what he knows, suspects and cannot access; require him to identify the limits of his own map.',
      'Present a labor or security failure that tests Eldar’s sovereign conditions and Korvin’s willingness to expose internal records.',
      'Carry the decision into operating costs, workforce trust, infrastructure readiness and future political exposure.'
    ]
  })
});

export const CHARACTER_LITERARY_PROFILES = Object.freeze({
  ...BASE_CHARACTER_LITERARY_PROFILES,
  ...EXTENDED_CHARACTER_LITERARY_PROFILES,
  ...GARAMOV_FOUR_LITERARY_PROFILES,
  ...Object.fromEntries(Object.entries(BLACKTHORNE_HOUSEHOLD_LITERARY_PROFILES).map(([id, profile]) => [id, freezeProfile(profile)])),
  ...Object.fromEntries(Object.entries(BLACKTHORNE_COURT_LITERARY_PROFILES).map(([id, profile]) => [id, freezeProfile(profile)]))
});

export const CHARACTER_LITERARY_PROFILE_IDS = Object.freeze(Object.keys(CHARACTER_LITERARY_PROFILES));

export function getCharacterLiteraryProfile(characterId) {
  const id = String(characterId || '');
  const parentalLegacy = getGaramovParentalLegacy(id);
  const baseProfile = CHARACTER_LITERARY_PROFILES[id] || SUPPLEMENTAL_CHARACTER_LITERARY_PROFILES[id];
  const p = baseProfile || parentalLegacy;
  if (!p) return null;
  const merged = parentalLegacy && baseProfile
    ? {
        ...parentalLegacy,
        ...baseProfile,
        corePrinciples: baseProfile.corePrinciples || parentalLegacy.corePrinciples,
        privateVoiceLines: parentalLegacy.privateVoiceLines || baseProfile.privateVoiceLines,
        canonBoundaries: [...new Set([...(baseProfile.canonBoundaries || []), ...(parentalLegacy.canonBoundaries || [])])]
      }
    : p;
  return {
    ...Object.fromEntries(Object.entries(merged).map(([key,value]) => [key, Array.isArray(value) ? [...value] : value])),
    narrativeFunction: merged.narrativeFunction || parentalLegacy?.summary || merged.summary || '',
    expandedJourney: getExpandedCharacterJourney(id)
  };
}

export function formatCharacterLiteraryGuidance(profile) {
  if (!profile) return '';
  return [
    profile.centralTensions?.[0],
    profile.independentAims?.[0],
    profile.dialogueRules?.[0],
    profile.relationshipLenses?.[0],
    profile.sceneSeeds?.[0],
    profile.canonBoundaries?.[0],
    profile.expandedJourney?.runtimeGuidance,
    profile.journeyGuidance
  ].filter(Boolean).join(' ');
}
