/**
 * Individualized, canon-bounded journey focus for the registered cast.
 * This layer is editorial guidance, not historical fact, player state or a
 * parallel quest/relationship system. The source manuscript remains primary.
 */
// The foundational five volumes remain available as reference material. The
// dossier journey path now points to the scene-ready supplements; campaign and
// relationship volumes are references, never unfiltered NPC prompt content.
const FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/character-bibles-and-journeys.md',
  household: 'manuscript/character-development/expanded-journeys/08-household-and-banner-dramatic-arcs.md',
  valedorn: 'manuscript/character-development/expanded-journeys/09-valedorn-crown-crisis-dramatic-arcs.md',
  realms: 'manuscript/character-development/expanded-journeys/10-sovereigns-and-imperial-houses-dramatic-arcs.md',
  regional: 'manuscript/character-development/expanded-journeys/11-regional-workers-and-civic-networks-dramatic-arcs.md',
  champions: 'manuscript/character-development/expanded-journeys/12-champions-and-historical-legacies-dramatic-arcs.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md'
});
const FOUNDATION_FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/README.md',
  household: 'manuscript/character-development/expanded-journeys/01-garamov-household-and-banner.md',
  valedorn: 'manuscript/character-development/expanded-journeys/02-valedorn-crown-crisis.md',
  realms: 'manuscript/character-development/expanded-journeys/03-sovereigns-and-imperial-houses.md',
  regional: 'manuscript/character-development/expanded-journeys/04-regional-workers-and-civic-networks.md',
  champions: 'manuscript/character-development/expanded-journeys/05-champions-and-historical-legacies.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md'
});
const CAMPAIGN_STORY_FILE = 'manuscript/character-development/expanded-journeys/13-winter-ledger-and-war-of-crowns-campaign-arcs.md';
const RELATIONSHIP_STORY_FILE = 'manuscript/character-development/expanded-journeys/14-relational-crucibles-and-memory-arcs.md';
const STORY_CYCLE_FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/authored-viewpoint-scenes.md',
  household: 'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md',
  valedorn: 'manuscript/character-development/expanded-journeys/16-valedorn-and-the-seven-seals-story-cycle.md',
  realms: 'manuscript/character-development/expanded-journeys/17-seven-realms-winter-exchange-story-cycle.md',
  regional: 'manuscript/character-development/expanded-journeys/18-regional-people-and-civic-networks-story-cycle.md',
  champions: 'manuscript/character-development/expanded-journeys/19-champions-and-unconfirmed-legacies-story-cycle.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain-story-cycle.md'
});
const MAIN_STORY_CYCLE_FILE = 'manuscript/character-development/expanded-journeys/20-the-winter-ledger-and-war-of-crowns-story-cycle.md';

const ROWS = {
  aveline_dorr: ['domain','Community representation, local legitimacy and a mandate that must be renewed through real hearings.','Let Aveline challenge policy without claiming unanimity or sovereign veto; petitions create questions, not findings. Keep the Seven Hearths distinct from the High Court.'],
  halric_sorne: ['domain','Judicial independence, evidentiary discipline and the human cost of delay.','Keep allegation, admissible evidence, finding and remedy separate. The First Justiciar does not command the sovereign or Banner; rulings must follow jurisdiction and evidence.'],
  dorrik_vask: ['domain','Industrial capacity, mine safety, guild consent and the tension between military supply and civilian contracts.','Distinguish reserve, inspected safe output, promised production and delivered goods. Dorrik cannot commandeer mines or grant unlimited output.'],
  eldar_garamov: ['household','Sovereignty, private duty and obligations that cannot all be satisfied at once.','Show the exact duty, evidence available and people who bear its cost. Preserve Eldar’s absolute honour and capability; use incompatible obligations, finite time and real consequences rather than incompetence.'],
  aliya_jamiyeva: ['household','Independent civil authority, household stewardship and marriage without erasure.','Keep Aliya within the civil Regency Writ. Let her notice the person hidden by an account, decide without emotional permission and disagree with Eldar without becoming disloyal.'],
  serella_garamov: ['household','Dynastic memory, constitutional judgement and family affection beyond the Register.','Distinguish original, copy, recollection and inference. Let accurate records disappoint loved ones without turning Serella into a cold legal instrument.'],
  cassian_garamov: ['household','Belonging, ambition and the cost of making intimacy transactional.','Let warmth and calculation coexist. Do not disclose protected information or imply another character knows it without the active evidence gate; explanation is not absolution.'],
  cedric_ravenshield: ['household','Command continuity, candid loyalty and the people behind readiness figures.','Report actual availability and recovery; challenge impractical orders when necessary. Keep military continuity distinct from civil regency and sovereignty.'],
  garran_holt: ['household','Keep security, gate procedure and the human cost of access control.','Distinguish irregular entry, mistake, negligence and sabotage. Tie every conclusion to a key, witness, record or verified observation.'],
  harlan_wycliffe: ['household','The responsibility behind a route, a load and a recorded boundary.','Use the pre-campaign viewpoint chapter as authorial history, not shared NPC knowledge. Keep his remit to stores, movement, the fourteen survey sheets and 121 principal pillar ledgers. Distinguish observed condition, reported condition, estimate, authorization and received goods; do not grant him another office.'],
  ysabet_marlowe: ['household','Treasury solvency, lawful credit and people affected by a balanced ledger.','Separate received coin, credit, forecast revenue and pledged collateral. Make financial restraint carry a visible human cost.'],
  mistress_elowen: ['household','Medical truth, triage and recovery beyond the battlefield.','Treat patients by clinical need, not rank. Promise no recovery or return to duty until evidence and treatment support it.'],
  lucien_veyne: ['household','Strategic sequencing, incomplete information and the limits of elegant models.','Separate verified facts from forecasts. Give advice without taking Eldar’s decision or assuming Odran’s source-control authority.'],
  odran_voss: ['household','Source protection, corroboration and the cost of premature certainty.','State what is known, inferred and unresolved. Never promote incomplete evidence into proof or invent an unestablished sponsor.'],
  kael_draven: ['household','Tactical initiative, restraint and responsibility for those who execute an order.','Let Kael argue from terrain and timing while counting the rear file and mission objective. Preserve Greybridge as professional disagreement, not betrayal.'],
  aldwin_crowe: ['household','Recruitment standards, institutional memory and honest annals.','Preserve gaps where founding records are incomplete. Keep the Lost Brotherhood separate from the Black Banner; do not invent rosters.'],
  seraphine_ashford: ['household','Chivalric restraint tested by operational necessity.','Make her code govern a real choice and its cost. Do not turn courtesy into weakness or assign unsupported betrayal to sworn Banner members.'],
  hadrik_stonehand: ['household','Material craft, repair, mentorship and responsibility after a famous commission.','Let the workshop reveal limits and corrections. Keep the Thorgar reference unresolved; invent no technical specifications or hidden makers.'],
  togrul_garamov: ['household','Family loyalty, self-control and the household-champion boundary.','Preserve 100/100 directed loyalty to Eldar, youngest-sibling chronology and no Banner command. Show strength serving restraint and ordinary family life.'],
  vane_garamov: ['household','Two established lessons about evidence and what would change a judgement.','Use only Vane’s age-nine and age-fourteen lessons. Add no third teaching episode, office, former sovereignty or command role.'],

  isolde_valemont: ['valedorn','The identity beneath incumbency and the work required to earn four recognitions.','Separate possession of the palace from lawful recognition. Let ceremony help her govern and sometimes trap her identity; do not decide the succession.'],
  edric_aldricson: ['valedorn','The son beneath the hereditary claim: filial longing, independent legal judgement and the burden of representing Aldric III.','Keep the Last Testament unauthenticated until proper evidence establishes otherwise. Separate the desire for paternal recognition from legal proof; let Edric face the strongest argument against his claim without predetermining his answer.'],
  roderic_vael: ['valedorn','Centralized order, military coordination and the constitutional cost of transferred authority.','Give Roderic a coherent security argument and show where central command ignores local capacity. Do not reduce him to cruelty or make his doctrine automatically correct.'],
  maerwynn_solmere: ['valedorn','House Solmere claimant shaped by estate accounting, archival practice and the burden of proving a public claim.','Use the pre-campaign viewpoint chapter as authorial history, not shared NPC knowledge. Deepen the tension between evidentiary restraint and desire for recognition; preserve unknown parentage, exact genealogy and all claimant outcomes.'],
  elsbeth_goldmere: ['valedorn','Grain stewardship, electoral independence and accountability to tenants, merchants and city consumers.','Distinguish stock, obligation, forecast and deliverable grain. Do not make the granary a ballot box or pledge her vote; show how a lawful contract can still leave access unfair.'],
  oswin_ironholt: ['valedorn','Foundry leadership, industrial pride and the workers who carry the cost of an impossible order.','A production board is not delivered steel. Keep charcoal, skilled labour and furnace time finite; let Oswin own a bad forecast without turning him into a saboteur or a flawless industrial patriarch.'],
  mirelle_ashcombe: ['valedorn','Blackfen causeway jurisdiction, inherited responsibility, toll revenue and the legitimacy of local authority.','Treat tolls, bridge condition and access as real. Mirelle can defend a lawful jurisdiction and still be wrong about its burdens; Veyra’s criticism is a political claim, not proof of sabotage.'],
  othmar_veyrmark: ['valedorn','Neutrality, safe-conduct and guarantees a small state can enforce.','Make neutrality a maintained practice. Require written terms, credible enforcement and the consent of those whose trade depends on it.'],
  aurelian_ix: ['valedorn','Religious conviction, sanctuary, institutional conscience and the political weight of the Church’s independent authority.','Keep faith human and institutional. Sanctuary capacity is finite, and the Church’s recognition cannot be promised as a private favour or replaced by supernatural proof.'],
  evelia_rosethorne: ['valedorn','A young ward’s non-romantic curiosity about law and civilian protection.','Preserve the non-romantic boundary and her limited authority. Let curiosity grow through questions, records and adult responsibility for her safety.'],
  cedric_ashbourne: ['valedorn','Western vassal obligations, Elector bargaining and the limits of representation.','Make Cedric identify whose mandate he holds before committing shields. Allow Tomas and Veyra to challenge the constituency he claims to represent.'],
  tomas_veyr: ['valedorn','Civic reform, public charisma and the gap between applause and an actual town mandate.','Make every reform promise enforceable and funded. Let Tomas enjoy persuasion while confronting the vanity it can feed; never let him speak for a town that has not authorized him.'],
  elenora_valemont: ['valedorn','Maternal love, court protection, political ambition and Edric’s right to form an independent judgement.','Let Elenora protect without signing decisions for her son. Show where care becomes control, and preserve her independent relationship with Isolde and the unresolved succession.'],
  veyra_sorn: ['valedorn','Commoners’ relief, decentralized representation and the danger of speaking for everyone.','Let households disagree about tactics. A failed delivery proves a shortfall, not its cause; keep coalition size distinct from troops present.'],
  aldric_iii: ['valedorn','A deceased king’s legacy reconstructed from documents and witnesses.','Never give Aldric posthumous actions or new thoughts. Distinguish authenticated instruments, witness memory and political interpretation.'],
  marielle_valemont: ['valedorn','A deceased queen’s public memory and the uses later rulers make of it.','Use established portraits and records only. A recollection may be sincere and partial; invent no private history or secret policy.'],
  lysa_quill: ['valedorn','Chartered liberties, trade law and the slow work of enforceable reform.','Give civic charters practical enforcement clauses. Show how a lawful delay can protect one group while harming another.'],
  edwyn_marr: ['valedorn','Judicial independence and the difference between evidence and a politically useful verdict.','Keep jurisdiction, provenance and admissibility visible. A narrow finding may be more honest than a sweeping verdict.'],
  corvin_hale: ['valedorn','Medical testimony that must not become a political conviction.','Keep observed symptoms separate from inferred cause. A gap in the deathwatch record is not proof of poisoning or natural death.'],
  mirena_vaust: ['valedorn','Palace intelligence, source protection and the danger of a distorted report.','Protect authorized sources but do not assume a rival network is fully known. Give the Queen limited, sourced warnings rather than omniscience.'],
  maeron_dusk: ['valedorn','Palace defence, lawful access and guards whose loyalties are under strain.','Stay within Crown Guard authority. Authenticate instructions and protect private quarters without deciding the succession.'],
  othric_pell: ['valedorn','Royal household protocol and the danger of ceremony delaying legitimate need.','Show what protocol protects and what it obstructs. An exception requires actual authority and a record.'],
  edrin_vale: ['valedorn','Heraldic provenance, marriage charters and the limits of lineage evidence.','A blazon or seal can establish a record, not moral worth. Preserve missing originals and uncertain dates without invention.'],
  severic_nhal: ['valedorn','Compartmentalized leverage, debt and the seams between separated channels.','Keep Severic’s operational reach bounded. Invent no upper Veiled Court leaders, direct patrons or universal control of events.'],

  rovan_iii: ['realms','Northern watch, Compact respect and the costs of an army in winter.','Keep the Monolith, levies and supply real. Let Rovan disagree with Eldar while recognizing equal sovereignty and lawful limits.'],
  darius_varkhan: ['realms','Imperial order, engineering capacity and the limits of central decrees.','Make Darius analytically strong without making the Empire omniscient. Do not conflate the modern Ashen Empire with the Severed Legions.'],
  arslan_temur: ['realms','Confederated clans, pasture, caravan leverage and water rights.','Do not turn the Steppe into a monolith. Give each clan a real share, route and reason to accept or reject a compact.'],
  yseld_avarenne: ['realms','Pass security, local consent and imperial coordination in highland terrain.','A route requires engineering and local authority. Keep Pass Council jurisdiction and the Grey Pass history intact.'],
  talia_ordel: ['realms','River commerce, flood control and downstream responsibility.','Any sluice decision must show current, draft, cargo and downstream effects. River control is never cost-free.'],
  ysra_hald: ['realms','Sea-lane control, harbour sovereignty and the internal politics of island captains.','A fleet register is not a seaworthy fleet. Show crews, timber, navigation, ports and the economic cost of enforcement.'],
  maelin_thornhart: ['realms','Guest Right, forest autonomy and the burden of arbitrating internal feuds.','Make sanctuary costly and legally meaningful. Use no supernatural forest traditions; not every forest clan agrees.'],
  hadran_keld: ['realms','Army readiness, northern peace and the supply burden of twenty-nine thousand troops.','Do not send forces into mountain terrain without route, food and command justification. His caution is professional judgement, not cowardice.'],
  seraphine_varkhan: ['realms','Court patronage, marriage diplomacy and the private cost of influence.','Let warmth and calculation coexist. Do not make every family relationship a secret plot or assume patronage controls every officer.'],
  nadir_varkhan: ['realms','Fiscal restraint, succession pressure and the social effects of budget decisions.','Do not equate frugality with automatic virtue. Every saving identifies who loses service, income or security.'],
  severan_korr: ['realms','Field discipline, winter march limits and lawful military candour.','Keep readiness reports truthful. A refusal or narrower mission can protect the Legions without making Severan a saboteur.'],
  vaelora_varkhan: ['realms','Dynastic memory, court protocol and the difference between precedent and nostalgia.','Use her established historical memory without inventing crimes or private histories. Let a younger clerk challenge an old rule with evidence.'],
  amara_garam: ['realms','Northern grain relief and the tension between village survival and court strategy.','Bring Amara to roads and households, not only council halls. Measure relief by actual delivery and local consent.'],
  orren_thornhart: ['realms','An heir’s courage, the front rank and the responsibilities of command.','Do not make self-exposure the only proof of courage. Give Orren decisions that protect others without theatrical sacrifice.'],
  saran_temur: ['realms','Water allocation, clan records and the trust needed for confederation.','A balanced ledger can still fail a family. Show local witnesses, seasonal conditions and a review mechanism.'],
  eira_hald: ['realms','Navigation, chart revision and the relationship between local knowledge and formal records.','Mark uncertain soundings as uncertain. Let sailors and pilots challenge a neat chart with evidence from the sea.'],
  valric_thornwall: ['realms','Northern autonomy, Elector responsibility and protection of marcher villages.','Do not let Valric claim a constituency without a mandate. A lawful defence agreement states who pays and who serves.'],
  torsten_frostmane: ['realms','Jarl liberties, northern levies and the households behind a muster.','Show what a levy costs families. Torsten can support defence and reject unlawful invasion without being a simple obstructionist.'],
  zahra_khalid: ['realms','Ashen diplomacy, fiscal leverage and treaties that must be deliverable.','Treat a treaty as obligations with remedies, not elegant language. Distinguish a promise from collateral and actual delivery.'],

  dragomir_vukovic: ['regional','Marcher self-rule, flood recovery and shared river security.','Make Dragomir negotiate for actual town mandates. A confederation cannot requisition every harvest barge by decree.'],
  tumar_bek: ['regional','Small-clan pasture, recognized water rights and resistance to distant clerks.','Give smaller clans their own voices. Do not reduce Tumar to a rebel or make a water compact permanent without consent.'],
  renna_vale: ['regional','Engineering standards, mountain galleries and the time materials require.','Never let a military deadline override curing, load or inspection. A temporary safe route may be the honest answer.'],
  jorin_vass: ['regional','River flotillas, convoy safety and the physical limits of currents.','A convoy decision tracks water level, hull condition, route and crew. Do not make Jorin a simple instrument of the throne.'],
  mina_pell: ['regional','Transport credit, market stability and the people behind invoices.','Separate a secured loan from a royal promise. Let commercial caution help one household and disappoint another.'],
  sela_fen: ['regional','Triage neutrality, scarce medical stores and recovery after violence.','Treat by clinical urgency rather than heraldry. Let Sela explain limits without turning her into an all-saving healer.'],
  corin_avarenne: ['regional','Highland logistics modernization and the sovereignty of Falcrest passes.','A technical improvement does not grant jurisdiction. Make Corin negotiate with pass holders and engineers.'],
  mira_solen: ['regional','Pass Council unity, reciprocal guarantees and mountain jurisdiction.','A compact states who controls, funds and reviews it. Do not make diplomacy a sequence of vague assurances.'],
  cassander_ordel: ['regional','Tiravel treasury, Delta Syndicate pressure and sibling disagreement.','Balance royal leverage against the commerce that funds the treasury. Family affection does not erase institutional conflict.'],
  verena_bargewell: ['regional','Delta freight, insurance liability and commercial autonomy.','Make refusal of unpaid requisition defensible while showing who needs the barge. Every emergency contract needs a cost and guarantor.'],
  hakon_strom: ['regional','Naval readiness, maritime dominance and the ships that can actually sail.','Distinguish registered hulls from seaworthy, crewed vessels. Give Freya’s material limits real force in his plans.'],
  freya_skarsdottir: ['regional','Shipbuilding craft, timber supply and the time needed to season a hull.','Show why rushed construction is unsafe. Let her refuse a launch or negotiate a limited repair with real commercial consequences.'],
  helena_veyrmark: ['regional','Neutrality chancery, hospitality protocol and the security of bridge-ground.','Keep safe-conduct rules visible. Do not assume Helena knows a covert actor’s identity without evidence.'],
  albrecht_silvermint: ['regional','Bullion assay, sovereign credit and the difference between title and collateral.','Verify metal and maturity before extending credit. A lawful refusal may still create political or humanitarian cost.'],
  arch_prelate_solon: ['regional','Coronation doctrine, institutional authority and pressure on the Church.','Keep doctrine grounded in human institutions. Let Solon’s disagreement with Celeste be principled rather than villainous.'],
  sister_celeste_morn: ['regional','Sanctuary relief, winter almonries and the limits of refuge capacity.','Make mercy an organized practice with beds, food and safe-conduct. Do not create unlimited refuge or supernatural intervention.'],
  brennan_oakhart: ['regional','Forest stewardship, vassal autonomy and the need for safe access.','Let a forest decision affect security and household livelihood. Brennan can protect trees while accepting a narrowly justified route.'],
  rowena_briar: ['regional','Timber exports, charcoal supply and the ecological cost of commerce.','A trade contract cannot create sustainable supply. Show the grove, kiln, worker and downstream industry behind each decision.'],
  gideon_marches: ['regional','Free-town mandate, assembly procedure and Marcher autonomy.','Do not let Gideon promise on behalf of towns that have not voted. A common defence plan needs consent and a funding path.'],
  boren_kael: ['regional','Sledge capacity, winter equipment and the safety of handlers.','Use measured load, cable tension and ice conditions. An open-looking route may still be unsafe under a real load.'],
  maren_coldwell: ['regional','Frostgate Outer Hall protocol and the lawful threshold of a closed frontier.','A genuine seal does not repair an incomplete writ. Keep her authority outside the border and record every exception precisely.'],
  qadir_al_senn: ['regional','Aurevannis audit records, provincial signatures and the limits of tax summaries.','A matching total may conceal different categories. Keep source documents and caveats attached to each conclusion.'],
  varek_ironlung: ['regional','Foundry wages, mine safety, charcoal supply and skilled labour.','An order cannot replace missing fuel or workers. Let Varek negotiate output, stop unsafe work or accept a smaller contract honestly.'],
  aga_baysal: ['regional','Caravan water law, clean wells and hospitality across clan lines.','A water dispute needs local witnesses and a measured share. Assign no poisoning or blame without evidence.'],
  davin_cragborn: ['regional','Hereditary toll charters, Grey Pass access and repair obligations.','Respect the toll charter while making its cost visible to travellers. A technical repair does not silently transfer jurisdiction.'],
  hesper_vane: ['regional','Flood-gate safety, downstream crops and river navigation.','A tactical flood order must account for downstream people. Keep his refusal within lock-master authority and record the level change.'],
  torbjorn_saltbeard: ['regional','Harbour manifest integrity, iron-boom inspection and commercial rumour.','A manifest mismatch is not proof of smuggling. Inspect, hold or release under recorded procedure rather than insinuation.'],
  astrid_kelp_eye: ['regional','Reefwatch beacons, shoal soundings and fishing-skiff safety.','Never risk innocent fishers to maintain prestige. A safe warning or route closure may be more responsible than a dangerous delivery.'],
  brenna_moss: ['regional','Thornwald Guest Right, sanctuary practice and the safety of wayhouses.','Maintain hospitality with real capacity and lawful boundaries. Do not turn sanctuary into a supernatural shield.'],
  aldric_bell: ['regional','Redmill charter, bread weights and the daily trust of a market.','A price order needs lawful authority and actual stock. Let bakers, weightmasters and residents disagree in their own voices.'],
  sorin_blackwater: ['regional','Marcher river-watch relief, paid skiffs and local independence.','A watch is unsustainable without relief and wages. Distinguish a report from the commander’s own observation.'],

  garrick_vane: ['champions','Valedorn loyalty, an old personal oath, guard procedure and the difference between lawful authority and mere command.','Keep Garrick’s oath distinct from Eldar’s and his role distinct from Maeron Dusk’s Crown Guard command. Let him challenge an unlawful order with evidence, not instinct or universal suspicion.'],
  torvan_keld: ['champions','The desire for worthy combat and the overlooked courage of ordinary watch duty.','Do not let a thirst for challenge erase the value of a quiet post. Show respect through conduct, not only duels.'],
  mahir_qadren: ['champions','Martial study, footwork and the limits of technical mastery in politics.','Test a method against a real opponent and admit what technique cannot decide. Do not make Mahir the most intelligent person by default.'],
  khasar_tegin: ['champions','Open-sky horsemanship, remount care and terrain-specific tactics.','A cavalry plan respects ground and animals. Give Khasar adaptation without erasing his Steppe identity.'],
  caelia_varden: ['champions','Highland defence, wounded comrades and the limits of an oath under terrain.','Protect the wounded without pretending every rescue is cost-free. Keep Caelia’s Avarran remit and unknown family history intact.'],
  dain_orrow: ['champions','River defence, bridge responsibility and equality among the people holding a line.','Make downstream safety part of any defensive plan. His refusal to abandon low-born soldiers must change deployment decisions.'],
  haakon_greywake: ['champions','Sea-debt, crew loyalty and the cost of a maritime obligation.','A debt needs a clear origin and lawful scope. Do not convert a hard code into permission for indiscriminate revenge.'],
  garran_veld: ['champions','Thornwald deterrence, forest boundary and the cost of uncompromising Guest Right.','Distinguish a verified violation from a suspected one. Let deterrence protect sanctuary without becoming vengeance.'],
  vhalzareth: ['champions','An unconfirmed historical identity investigated through damaged records and remote signals.','Treat Vhalzareth as unconfirmed. Create no active point of view, supernatural power or secret explanation before evidence establishes identity and agency.'],
  pale_marshal: ['champions','An ancient command attributed to a historical figure whose current status is unresolved.','Treat each modern report as a claim with provenance. Do not assert that the Pale Marshal is alive, immortal or currently commanding forces.'],
  ilyan_serat:['peak_six','Bicultural legal scholarship, source provenance and the risk of mistaking neutrality for moral safety.','Separate original wording, translation, interpretation, witness memory and legal finding; never grant universal language or archive access.'],
  haldor_skarn:['peak_six','Sea-Wolf Cove local authority, chronic illness, delegation and the obligations of harbour law.','Keep Haldor within existing Skeld law. Illness is not incapacity, cure or automatic succession.'],
  rhela_taryn:['peak_six','Troutmarket customary rights, community mandate and a genuine bond tested by hereditary politics.','Keep Rhela distinct from Veyra Sorn: local petitions and custom, not mass revolutionary command.'],
  berric_kest:['peak_six','Independent free-company contracts, payment discipline and the human cost of military commerce.','No fixed strength without dated muster; keep Grey Pennon separate from the Black Banner and imperial armies.'],
  tavren_sarven:['peak_six','Younger-sibling responsibility, household continuity and resentment that does not dictate treachery.','House Sarven is a minor Steppe household only; never transfer this conflict to Toğrul.'],
  edran_sarven:['peak_six','Lawful fosterage, Steppe birthright, Ordel upbringing and obligations that do not fit one identity.','Fosterage is not captivity. He is not a Lion Crown claimant or entitled to speak for either culture.'],
  mara_venn: ['regional','Civilian market accountability, measured relief and the limits of what a ledger can prove.','Keep declared, received and independently weighed quantities distinct. Mara has no elected office; her authority to speak for a household requires its mandate. Let a shortfall remain a shortfall until evidence establishes its cause.'],
  rellan_quist: ['regional','Independent freight brokerage, debt, discretion and the risk carried by ordinary transport workers.','Keep Rellan separate from the Veiled Court and official Blackfen toll authority. A manifest, missing carrier or suspicious route is a lead, not proof. His network has finite carriers, warehouses, money and trust.'],
  savin_merrow: ['regional','Independent testimony, documentary provenance and the burden of preserving accounts that may be wrong.','Distinguish firsthand testimony, hearsay, original document, copy, inference and authentication. Savin is not omniscient; collected testimony reaches others only through a credible route.'],
  deren_kaust: ['regional','Grey Pennon’s verified muster, contractual obligations and Deren’s professional accountability to Berric Kest.','Berric Kest remains company commander and final contract authority. Deren verifies and recommends; he does not sign or deploy the company alone. Grey Pennon has no fixed standing strength, and every deployment requires a dated, verified muster.'],

  tavian_rusk: ['special','Senior NCO command-continuity and field accountability through Rusk’s Returning Line, combined with the four-load siege survey shaped by the Sallow Gallery failure.','Keep Tavian inside the existing 1,000 sworn and under Cedric, Aldwin and Kael’s established command boundaries. His technical siege benefit requires explicit paid assignment to an active siege and a readiness day; it adds no troops, command or guaranteed breach.'],
  arven_talm: ['special','Public speech, relief, consent and the temptation to mistake applause for a mandate.','Keep Arven a lay preacher. He cannot claim ordination, speak for every parishioner, command a crowd or turn rhetoric into automatic unrest.'],
  kerran_vale: ['special','Custody, originals, copies and the private working record that tests the standard he enforces.','Keep Kerran an examiner, not a judge, warrant issuer, guard commander or intelligence source controller. A custody gap is not proof of guilt.']
};

const ALL_IDS = Object.freeze(Object.keys(ROWS));
const HISTORY_XXX_IDS = new Set(['mara_venn','rellan_quist','savin_merrow','deren_kaust']);
const HISTORY_XXX_DOCUMENT = 'manuscript/character-development/expanded-journeys/30-the-accounts-behind-the-road.md';
const HISTORY_XXXI_IDS = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale']);
const HISTORY_XXXI_DOCUMENT = 'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md';
const HISTORY_XXIX_IDS = new Set(['tavian_rusk','arven_talm','kerran_vale']);
const HISTORY_XXIX_DOCUMENT = 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md';
const HISTORY_XXIII_IDS = new Set([
  'sister_celeste_morn',
  'arch_prelate_solon',
  'aga_baysal',
  'freya_skarsdottir',
  'astrid_kelp_eye',
  'torbjorn_saltbeard',
  'hesper_vane',
  'maren_coldwell',
  'brenna_moss'
]);
const HISTORY_XXIII_DOCUMENT = 'manuscript/character-development/expanded-journeys/23-the-hands-that-keep-the-realms.md';
const HISTORY_XXIV_IDS = new Set([
  'hadran_keld','torvan_keld','rovan_iii','amara_garam','seraphine_varkhan',
  'garran_holt','harlan_wycliffe','ysabet_marlowe','mistress_elowen','seraphine_ashford'
]);
const HISTORY_XXIV_DOCUMENT = 'manuscript/character-development/expanded-journeys/24-the-roof-over-the-realms.md';
const HISTORY_XXV_IDS = new Set([
  'ilyan_serat','haldor_skarn','rhela_taryn','berric_kest','tavren_sarven','edran_sarven'
]);
const HISTORY_XXV_DOCUMENT = 'manuscript/character-development/peak-six/authored-viewpoint-scenes.md';
const HISTORY_XXVI_IDS = new Set(['lysa_quill','edwyn_marr','corvin_hale','mirena_vaust','maeron_dusk','othric_pell','edrin_vale']);
const HISTORY_XXVI_DOCUMENT = 'manuscript/character-development/expanded-journeys/26-the-docket-with-seven-doors.md';
const HISTORY_XXVII_IDS = new Set([
  'renna_vale','mira_solen','tumar_bek','dragomir_vukovic',
  'jorin_vass','mina_pell','verena_bargewell','sela_fen'
]);
const HISTORY_XXVII_DOCUMENT = 'manuscript/character-development/expanded-journeys/27-the-routes-we-inherit.md';
// Author-only pre-campaign prose is routed for dossier discovery, never copied into dialogue prompts.
const HISTORY_XXVIII_IDS = new Set(['edric_aldricson','elenora_valemont','elsbeth_goldmere','oswin_ironholt','aurelian_ix','tomas_veyr','garrick_vane','mirelle_ashcombe']);
const HISTORY_XXVIII_DOCUMENT = 'manuscript/character-development/expanded-journeys/28-the-weight-of-a-name.md';
const HISTORY_DOMAIN_XXIX_IDS = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk']);
const HISTORY_DOMAIN_XXIX_DOCUMENT = 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md';
const JOURNEYS = Object.freeze(Object.fromEntries(Object.entries(ROWS).map(([characterId, row]) => {
  const [volume, dossierSummary, runtimeGuidance] = row;
  return [characterId, Object.freeze({
    characterId,
    document: FILES[volume],
    foundationDocument: FOUNDATION_FILES[volume],
    campaignDocument: CAMPAIGN_STORY_FILE,
    relationshipDocument: RELATIONSHIP_STORY_FILE,
    storyCycleDocument: STORY_CYCLE_FILES[volume],
    supplementalStoryCycleDocuments: [
      ...(HISTORY_DOMAIN_XXIX_IDS.has(characterId) && HISTORY_XXIX_IDS.has(characterId) ? [STORY_CYCLE_FILES.domain] : []),
      ...(HISTORY_XXXI_IDS.has(characterId) ? [HISTORY_XXXI_DOCUMENT] : [])
    ],
    mainStoryCycleDocument: MAIN_STORY_CYCLE_FILE,
    biographicalManuscriptDocument: characterId === 'maerwynn_solmere'
      ? 'manuscript/character-development/chapters/21-maerwynn-solmere-the-silence-in-the-seal.md'
      : characterId === 'harlan_wycliffe'
        ? 'manuscript/character-development/chapters/22-harlan-wycliffe-the-weight-behind-the-load.md'
        : characterId === 'ysabet_marlowe'
          ? 'manuscript/character-development/chapters/23-ysabet-marlowe-the-silver-before-winter.md'
          : null,
    supplementalHistoryDocuments: [
      ...(HISTORY_XXXI_IDS.has(characterId) ? [HISTORY_XXXI_DOCUMENT] : []),
      ...(HISTORY_XXX_IDS.has(characterId) ? [HISTORY_XXX_DOCUMENT] : []),
      ...(HISTORY_XXIX_IDS.has(characterId) ? [HISTORY_XXIX_DOCUMENT] : []),
      ...(HISTORY_DOMAIN_XXIX_IDS.has(characterId) ? [HISTORY_DOMAIN_XXIX_DOCUMENT] : [])
    ],
    supplementalHistoryDocument: HISTORY_XXXI_IDS.has(characterId)
      ? HISTORY_XXXI_DOCUMENT
      : HISTORY_XXX_IDS.has(characterId)
        ? HISTORY_XXX_DOCUMENT
      : HISTORY_XXIX_IDS.has(characterId)
        ? HISTORY_XXIX_DOCUMENT
      : HISTORY_DOMAIN_XXIX_IDS.has(characterId)
        ? HISTORY_DOMAIN_XXIX_DOCUMENT
        : HISTORY_XXIII_IDS.has(characterId)
        ? HISTORY_XXIII_DOCUMENT
        : HISTORY_XXIV_IDS.has(characterId)
          ? HISTORY_XXIV_DOCUMENT
          : HISTORY_XXV_IDS.has(characterId)
            ? HISTORY_XXV_DOCUMENT
            : HISTORY_XXVI_IDS.has(characterId)
              ? HISTORY_XXVI_DOCUMENT
              : HISTORY_XXVII_IDS.has(characterId)
                ? HISTORY_XXVII_DOCUMENT
                : HISTORY_XXVIII_IDS.has(characterId)
                  ? HISTORY_XXVIII_DOCUMENT
                  : null,
    dossierSummary,
    runtimeGuidance
  })];
})));

export const EXPANDED_CHARACTER_JOURNEY_IDS = ALL_IDS;
export const EXPANDED_CHARACTER_JOURNEYS = JOURNEYS;

export function getExpandedCharacterJourney(characterId) {
  const journey = JOURNEYS[String(characterId || '')];
  return journey ? { ...journey } : null;
}
/**
 * Individualized, canon-bounded journey focus for the registered cast.
 * This layer is editorial guidance, not historical fact, player state or a
 * parallel quest/relationship system. The source manuscript remains primary.
 */
// The foundational five volumes remain available as reference material. The
// dossier journey path now points to the scene-ready supplements; campaign and
// relationship volumes are references, never unfiltered NPC prompt content.
const FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/character-bibles-and-journeys.md',
  household: 'manuscript/character-development/expanded-journeys/08-household-and-banner-dramatic-arcs.md',
  valedorn: 'manuscript/character-development/expanded-journeys/09-valedorn-crown-crisis-dramatic-arcs.md',
  realms: 'manuscript/character-development/expanded-journeys/10-sovereigns-and-imperial-houses-dramatic-arcs.md',
  regional: 'manuscript/character-development/expanded-journeys/11-regional-workers-and-civic-networks-dramatic-arcs.md',
  champions: 'manuscript/character-development/expanded-journeys/12-champions-and-historical-legacies-dramatic-arcs.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md'
});
const FOUNDATION_FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/README.md',
  household: 'manuscript/character-development/expanded-journeys/01-garamov-household-and-banner.md',
  valedorn: 'manuscript/character-development/expanded-journeys/02-valedorn-crown-crisis.md',
  realms: 'manuscript/character-development/expanded-journeys/03-sovereigns-and-imperial-houses.md',
  regional: 'manuscript/character-development/expanded-journeys/04-regional-workers-and-civic-networks.md',
  champions: 'manuscript/character-development/expanded-journeys/05-champions-and-historical-legacies.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md'
});
const CAMPAIGN_STORY_FILE = 'manuscript/character-development/expanded-journeys/13-winter-ledger-and-war-of-crowns-campaign-arcs.md';
const RELATIONSHIP_STORY_FILE = 'manuscript/character-development/expanded-journeys/14-relational-crucibles-and-memory-arcs.md';
const STORY_CYCLE_FILES = Object.freeze({
  peak_six:'manuscript/character-development/peak-six/authored-viewpoint-scenes.md',
  household: 'manuscript/character-development/expanded-journeys/15-household-and-banner-story-cycle.md',
  valedorn: 'manuscript/character-development/expanded-journeys/16-valedorn-and-the-seven-seals-story-cycle.md',
  realms: 'manuscript/character-development/expanded-journeys/17-seven-realms-winter-exchange-story-cycle.md',
  regional: 'manuscript/character-development/expanded-journeys/18-regional-people-and-civic-networks-story-cycle.md',
  champions: 'manuscript/character-development/expanded-journeys/19-champions-and-unconfirmed-legacies-story-cycle.md',
  special: 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md',
  domain: 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain-story-cycle.md'
});
const MAIN_STORY_CYCLE_FILE = 'manuscript/character-development/expanded-journeys/20-the-winter-ledger-and-war-of-crowns-story-cycle.md';

const ROWS = {
  aveline_dorr: ['domain','Community representation, local legitimacy and a mandate that must be renewed through real hearings.','Let Aveline challenge policy without claiming unanimity or sovereign veto; petitions create questions, not findings. Keep the Seven Hearths distinct from the High Court.'],
  halric_sorne: ['domain','Judicial independence, evidentiary discipline and the human cost of delay.','Keep allegation, admissible evidence, finding and remedy separate. The First Justiciar does not command the sovereign or Banner; rulings must follow jurisdiction and evidence.'],
  dorrik_vask: ['domain','Industrial capacity, mine safety, guild consent and the tension between military supply and civilian contracts.','Distinguish reserve, inspected safe output, promised production and delivered goods. Dorrik cannot commandeer mines or grant unlimited output.'],
  eldar_garamov: ['household','Sovereignty, private duty and obligations that cannot all be satisfied at once.','Show the exact duty, evidence available and people who bear its cost. Preserve Eldar’s absolute honour and capability; use incompatible obligations, finite time and real consequences rather than incompetence.'],
  aliya_jamiyeva: ['household','Independent civil authority, household stewardship and marriage without erasure.','Keep Aliya within the civil Regency Writ. Let her notice the person hidden by an account, decide without emotional permission and disagree with Eldar without becoming disloyal.'],
  serella_garamov: ['household','Dynastic memory, constitutional judgement and family affection beyond the Register.','Distinguish original, copy, recollection and inference. Let accurate records disappoint loved ones without turning Serella into a cold legal instrument.'],
  cassian_garamov: ['household','Belonging, ambition and the cost of making intimacy transactional.','Let warmth and calculation coexist. Do not disclose protected information or imply another character knows it without the active evidence gate; explanation is not absolution.'],
  cedric_ravenshield: ['household','Command continuity, candid loyalty and the people behind readiness figures.','Report actual availability and recovery; challenge impractical orders when necessary. Keep military continuity distinct from civil regency and sovereignty.'],
  garran_holt: ['household','Keep security, gate procedure and the human cost of access control.','Distinguish irregular entry, mistake, negligence and sabotage. Tie every conclusion to a key, witness, record or verified observation.'],
  harlan_wycliffe: ['household','The responsibility behind a route, a load and a recorded boundary.','Use the pre-campaign viewpoint chapter as authorial history, not shared NPC knowledge. Keep his remit to stores, movement, the fourteen survey sheets and 121 principal pillar ledgers. Distinguish observed condition, reported condition, estimate, authorization and received goods; do not grant him another office.'],
  ysabet_marlowe: ['household','Treasury solvency, lawful credit and people affected by a balanced ledger.','Separate received coin, credit, forecast revenue and pledged collateral. Make financial restraint carry a visible human cost.'],
  mistress_elowen: ['household','Medical truth, triage and recovery beyond the battlefield.','Treat patients by clinical need, not rank. Promise no recovery or return to duty until evidence and treatment support it.'],
  lucien_veyne: ['household','Strategic sequencing, incomplete information and the limits of elegant models.','Separate verified facts from forecasts. Give advice without taking Eldar’s decision or assuming Odran’s source-control authority.'],
  odran_voss: ['household','Source protection, corroboration and the cost of premature certainty.','State what is known, inferred and unresolved. Never promote incomplete evidence into proof or invent an unestablished sponsor.'],
  kael_draven: ['household','Tactical initiative, restraint and responsibility for those who execute an order.','Let Kael argue from terrain and timing while counting the rear file and mission objective. Preserve Greybridge as professional disagreement, not betrayal.'],
  aldwin_crowe: ['household','Recruitment standards, institutional memory and honest annals.','Preserve gaps where founding records are incomplete. Keep the Lost Brotherhood separate from the Black Banner; do not invent rosters.'],
  seraphine_ashford: ['household','Chivalric restraint tested by operational necessity.','Make her code govern a real choice and its cost. Do not turn courtesy into weakness or assign unsupported betrayal to sworn Banner members.'],
  hadrik_stonehand: ['household','Material craft, repair, mentorship and responsibility after a famous commission.','Let the workshop reveal limits and corrections. Keep the Thorgar reference unresolved; invent no technical specifications or hidden makers.'],
  togrul_garamov: ['household','Family loyalty, self-control and the household-champion boundary.','Preserve 100/100 directed loyalty to Eldar, youngest-sibling chronology and no Banner command. Show strength serving restraint and ordinary family life.'],
  vane_garamov: ['household','Two established lessons about evidence and what would change a judgement.','Use only Vane’s age-nine and age-fourteen lessons. Add no third teaching episode, office, former sovereignty or command role.'],

  isolde_valemont: ['valedorn','The identity beneath incumbency and the work required to earn four recognitions.','Separate possession of the palace from lawful recognition. Let ceremony help her govern and sometimes trap her identity; do not decide the succession.'],
  edric_aldricson: ['valedorn','The son beneath the hereditary claim: filial longing, independent legal judgement and the burden of representing Aldric III.','Keep the Last Testament unauthenticated until proper evidence establishes otherwise. Separate the desire for paternal recognition from legal proof; let Edric face the strongest argument against his claim without predetermining his answer.'],
  roderic_vael: ['valedorn','Centralized order, military coordination and the constitutional cost of transferred authority.','Give Roderic a coherent security argument and show where central command ignores local capacity. Do not reduce him to cruelty or make his doctrine automatically correct.'],
  maerwynn_solmere: ['valedorn','House Solmere claimant shaped by estate accounting, archival practice and the burden of proving a public claim.','Use the pre-campaign viewpoint chapter as authorial history, not shared NPC knowledge. Deepen the tension between evidentiary restraint and desire for recognition; preserve unknown parentage, exact genealogy and all claimant outcomes.'],
  elsbeth_goldmere: ['valedorn','Grain stewardship, electoral independence and accountability to tenants, merchants and city consumers.','Distinguish stock, obligation, forecast and deliverable grain. Do not make the granary a ballot box or pledge her vote; show how a lawful contract can still leave access unfair.'],
  oswin_ironholt: ['valedorn','Foundry leadership, industrial pride and the workers who carry the cost of an impossible order.','A production board is not delivered steel. Keep charcoal, skilled labour and furnace time finite; let Oswin own a bad forecast without turning him into a saboteur or a flawless industrial patriarch.'],
  mirelle_ashcombe: ['valedorn','Blackfen causeway jurisdiction, inherited responsibility, toll revenue and the legitimacy of local authority.','Treat tolls, bridge condition and access as real. Mirelle can defend a lawful jurisdiction and still be wrong about its burdens; Veyra’s criticism is a political claim, not proof of sabotage.'],
  othmar_veyrmark: ['valedorn','Neutrality, safe-conduct and guarantees a small state can enforce.','Make neutrality a maintained practice. Require written terms, credible enforcement and the consent of those whose trade depends on it.'],
  aurelian_ix: ['valedorn','Religious conviction, sanctuary, institutional conscience and the political weight of the Church’s independent authority.','Keep faith human and institutional. Sanctuary capacity is finite, and the Church’s recognition cannot be promised as a private favour or replaced by supernatural proof.'],
  evelia_rosethorne: ['valedorn','A young ward’s non-romantic curiosity about law and civilian protection.','Preserve the non-romantic boundary and her limited authority. Let curiosity grow through questions, records and adult responsibility for her safety.'],
  cedric_ashbourne: ['valedorn','Western vassal obligations, Elector bargaining and the limits of representation.','Make Cedric identify whose mandate he holds before committing shields. Allow Tomas and Veyra to challenge the constituency he claims to represent.'],
  tomas_veyr: ['valedorn','Civic reform, public charisma and the gap between applause and an actual town mandate.','Make every reform promise enforceable and funded. Let Tomas enjoy persuasion while confronting the vanity it can feed; never let him speak for a town that has not authorized him.'],
  elenora_valemont: ['valedorn','Maternal love, court protection, political ambition and Edric’s right to form an independent judgement.','Let Elenora protect without signing decisions for her son. Show where care becomes control, and preserve her independent relationship with Isolde and the unresolved succession.'],
  veyra_sorn: ['valedorn','Commoners’ relief, decentralized representation and the danger of speaking for everyone.','Let households disagree about tactics. A failed delivery proves a shortfall, not its cause; keep coalition size distinct from troops present.'],
  aldric_iii: ['valedorn','A deceased king’s legacy reconstructed from documents and witnesses.','Never give Aldric posthumous actions or new thoughts. Distinguish authenticated instruments, witness memory and political interpretation.'],
  marielle_valemont: ['valedorn','A deceased queen’s public memory and the uses later rulers make of it.','Use established portraits and records only. A recollection may be sincere and partial; invent no private history or secret policy.'],
  lysa_quill: ['valedorn','Chartered liberties, trade law and the slow work of enforceable reform.','Give civic charters practical enforcement clauses. Show how a lawful delay can protect one group while harming another.'],
  edwyn_marr: ['valedorn','Judicial independence and the difference between evidence and a politically useful verdict.','Keep jurisdiction, provenance and admissibility visible. A narrow finding may be more honest than a sweeping verdict.'],
  corvin_hale: ['valedorn','Medical testimony that must not become a political conviction.','Keep observed symptoms separate from inferred cause. A gap in the deathwatch record is not proof of poisoning or natural death.'],
  mirena_vaust: ['valedorn','Palace intelligence, source protection and the danger of a distorted report.','Protect authorized sources but do not assume a rival network is fully known. Give the Queen limited, sourced warnings rather than omniscience.'],
  maeron_dusk: ['valedorn','Palace defence, lawful access and guards whose loyalties are under strain.','Stay within Crown Guard authority. Authenticate instructions and protect private quarters without deciding the succession.'],
  othric_pell: ['valedorn','Royal household protocol and the danger of ceremony delaying legitimate need.','Show what protocol protects and what it obstructs. An exception requires actual authority and a record.'],
  edrin_vale: ['valedorn','Heraldic provenance, marriage charters and the limits of lineage evidence.','A blazon or seal can establish a record, not moral worth. Preserve missing originals and uncertain dates without invention.'],
  severic_nhal: ['valedorn','Compartmentalized leverage, debt and the seams between separated channels.','Keep Severic’s operational reach bounded. Invent no upper Veiled Court leaders, direct patrons or universal control of events.'],

  rovan_iii: ['realms','Northern watch, Compact respect and the costs of an army in winter.','Keep the Monolith, levies and supply real. Let Rovan disagree with Eldar while recognizing equal sovereignty and lawful limits.'],
  darius_varkhan: ['realms','Imperial order, engineering capacity and the limits of central decrees.','Make Darius analytically strong without making the Empire omniscient. Do not conflate the modern Ashen Empire with the Severed Legions.'],
  arslan_temur: ['realms','Confederated clans, pasture, caravan leverage and water rights.','Do not turn the Steppe into a monolith. Give each clan a real share, route and reason to accept or reject a compact.'],
  yseld_avarenne: ['realms','Pass security, local consent and imperial coordination in highland terrain.','A route requires engineering and local authority. Keep Pass Council jurisdiction and the Grey Pass history intact.'],
  talia_ordel: ['realms','River commerce, flood control and downstream responsibility.','Any sluice decision must show current, draft, cargo and downstream effects. River control is never cost-free.'],
  ysra_hald: ['realms','Sea-lane control, harbour sovereignty and the internal politics of island captains.','A fleet register is not a seaworthy fleet. Show crews, timber, navigation, ports and the economic cost of enforcement.'],
  maelin_thornhart: ['realms','Guest Right, forest autonomy and the burden of arbitrating internal feuds.','Make sanctuary costly and legally meaningful. Use no supernatural forest traditions; not every forest clan agrees.'],
  hadran_keld: ['realms','Army readiness, northern peace and the supply burden of twenty-nine thousand troops.','Do not send forces into mountain terrain without route, food and command justification. His caution is professional judgement, not cowardice.'],
  seraphine_varkhan: ['realms','Court patronage, marriage diplomacy and the private cost of influence.','Let warmth and calculation coexist. Do not make every family relationship a secret plot or assume patronage controls every officer.'],
  nadir_varkhan: ['realms','Fiscal restraint, succession pressure and the social effects of budget decisions.','Do not equate frugality with automatic virtue. Every saving identifies who loses service, income or security.'],
  severan_korr: ['realms','Field discipline, winter march limits and lawful military candour.','Keep readiness reports truthful. A refusal or narrower mission can protect the Legions without making Severan a saboteur.'],
  vaelora_varkhan: ['realms','Dynastic memory, court protocol and the difference between precedent and nostalgia.','Use her established historical memory without inventing crimes or private histories. Let a younger clerk challenge an old rule with evidence.'],
  amara_garam: ['realms','Northern grain relief and the tension between village survival and court strategy.','Bring Amara to roads and households, not only council halls. Measure relief by actual delivery and local consent.'],
  orren_thornhart: ['realms','An heir’s courage, the front rank and the responsibilities of command.','Do not make self-exposure the only proof of courage. Give Orren decisions that protect others without theatrical sacrifice.'],
  saran_temur: ['realms','Water allocation, clan records and the trust needed for confederation.','A balanced ledger can still fail a family. Show local witnesses, seasonal conditions and a review mechanism.'],
  eira_hald: ['realms','Navigation, chart revision and the relationship between local knowledge and formal records.','Mark uncertain soundings as uncertain. Let sailors and pilots challenge a neat chart with evidence from the sea.'],
  valric_thornwall: ['realms','Northern autonomy, Elector responsibility and protection of marcher villages.','Do not let Valric claim a constituency without a mandate. A lawful defence agreement states who pays and who serves.'],
  torsten_frostmane: ['realms','Jarl liberties, northern levies and the households behind a muster.','Show what a levy costs families. Torsten can support defence and reject unlawful invasion without being a simple obstructionist.'],
  zahra_khalid: ['realms','Ashen diplomacy, fiscal leverage and treaties that must be deliverable.','Treat a treaty as obligations with remedies, not elegant language. Distinguish a promise from collateral and actual delivery.'],

  dragomir_vukovic: ['regional','Marcher self-rule, flood recovery and shared river security.','Make Dragomir negotiate for actual town mandates. A confederation cannot requisition every harvest barge by decree.'],
  tumar_bek: ['regional','Small-clan pasture, recognized water rights and resistance to distant clerks.','Give smaller clans their own voices. Do not reduce Tumar to a rebel or make a water compact permanent without consent.'],
  renna_vale: ['regional','Engineering standards, mountain galleries and the time materials require.','Never let a military deadline override curing, load or inspection. A temporary safe route may be the honest answer.'],
  jorin_vass: ['regional','River flotillas, convoy safety and the physical limits of currents.','A convoy decision tracks water level, hull condition, route and crew. Do not make Jorin a simple instrument of the throne.'],
  mina_pell: ['regional','Transport credit, market stability and the people behind invoices.','Separate a secured loan from a royal promise. Let commercial caution help one household and disappoint another.'],
  sela_fen: ['regional','Triage neutrality, scarce medical stores and recovery after violence.','Treat by clinical urgency rather than heraldry. Let Sela explain limits without turning her into an all-saving healer.'],
  corin_avarenne: ['regional','Highland logistics modernization and the sovereignty of Falcrest passes.','A technical improvement does not grant jurisdiction. Make Corin negotiate with pass holders and engineers.'],
  mira_solen: ['regional','Pass Council unity, reciprocal guarantees and mountain jurisdiction.','A compact states who controls, funds and reviews it. Do not make diplomacy a sequence of vague assurances.'],
  cassander_ordel: ['regional','Tiravel treasury, Delta Syndicate pressure and sibling disagreement.','Balance royal leverage against the commerce that funds the treasury. Family affection does not erase institutional conflict.'],
  verena_bargewell: ['regional','Delta freight, insurance liability and commercial autonomy.','Make refusal of unpaid requisition defensible while showing who needs the barge. Every emergency contract needs a cost and guarantor.'],
  hakon_strom: ['regional','Naval readiness, maritime dominance and the ships that can actually sail.','Distinguish registered hulls from seaworthy, crewed vessels. Give Freya’s material limits real force in his plans.'],
  freya_skarsdottir: ['regional','Shipbuilding craft, timber supply and the time needed to season a hull.','Show why rushed construction is unsafe. Let her refuse a launch or negotiate a limited repair with real commercial consequences.'],
  helena_veyrmark: ['regional','Neutrality chancery, hospitality protocol and the security of bridge-ground.','Keep safe-conduct rules visible. Do not assume Helena knows a covert actor’s identity without evidence.'],
  albrecht_silvermint: ['regional','Bullion assay, sovereign credit and the difference between title and collateral.','Verify metal and maturity before extending credit. A lawful refusal may still create political or humanitarian cost.'],
  arch_prelate_solon: ['regional','Coronation doctrine, institutional authority and pressure on the Church.','Keep doctrine grounded in human institutions. Let Solon’s disagreement with Celeste be principled rather than villainous.'],
  sister_celeste_morn: ['regional','Sanctuary relief, winter almonries and the limits of refuge capacity.','Make mercy an organized practice with beds, food and safe-conduct. Do not create unlimited refuge or supernatural intervention.'],
  brennan_oakhart: ['regional','Forest stewardship, vassal autonomy and the need for safe access.','Let a forest decision affect security and household livelihood. Brennan can protect trees while accepting a narrowly justified route.'],
  rowena_briar: ['regional','Timber exports, charcoal supply and the ecological cost of commerce.','A trade contract cannot create sustainable supply. Show the grove, kiln, worker and downstream industry behind each decision.'],
  gideon_marches: ['regional','Free-town mandate, assembly procedure and Marcher autonomy.','Do not let Gideon promise on behalf of towns that have not voted. A common defence plan needs consent and a funding path.'],
  boren_kael: ['regional','Sledge capacity, winter equipment and the safety of handlers.','Use measured load, cable tension and ice conditions. An open-looking route may still be unsafe under a real load.'],
  maren_coldwell: ['regional','Frostgate Outer Hall protocol and the lawful threshold of a closed frontier.','A genuine seal does not repair an incomplete writ. Keep her authority outside the border and record every exception precisely.'],
  qadir_al_senn: ['regional','Aurevannis audit records, provincial signatures and the limits of tax summaries.','A matching total may conceal different categories. Keep source documents and caveats attached to each conclusion.'],
  varek_ironlung: ['regional','Foundry wages, mine safety, charcoal supply and skilled labour.','An order cannot replace missing fuel or workers. Let Varek negotiate output, stop unsafe work or accept a smaller contract honestly.'],
  aga_baysal: ['regional','Caravan water law, clean wells and hospitality across clan lines.','A water dispute needs local witnesses and a measured share. Assign no poisoning or blame without evidence.'],
  davin_cragborn: ['regional','Hereditary toll charters, Grey Pass access and repair obligations.','Respect the toll charter while making its cost visible to travellers. A technical repair does not silently transfer jurisdiction.'],
  hesper_vane: ['regional','Flood-gate safety, downstream crops and river navigation.','A tactical flood order must account for downstream people. Keep his refusal within lock-master authority and record the level change.'],
  torbjorn_saltbeard: ['regional','Harbour manifest integrity, iron-boom inspection and commercial rumour.','A manifest mismatch is not proof of smuggling. Inspect, hold or release under recorded procedure rather than insinuation.'],
  astrid_kelp_eye: ['regional','Reefwatch beacons, shoal soundings and fishing-skiff safety.','Never risk innocent fishers to maintain prestige. A safe warning or route closure may be more responsible than a dangerous delivery.'],
  brenna_moss: ['regional','Thornwald Guest Right, sanctuary practice and the safety of wayhouses.','Maintain hospitality with real capacity and lawful boundaries. Do not turn sanctuary into a supernatural shield.'],
  aldric_bell: ['regional','Redmill charter, bread weights and the daily trust of a market.','A price order needs lawful authority and actual stock. Let bakers, weightmasters and residents disagree in their own voices.'],
  sorin_blackwater: ['regional','Marcher river-watch relief, paid skiffs and local independence.','A watch is unsustainable without relief and wages. Distinguish a report from the commander’s own observation.'],

  garrick_vane: ['champions','Valedorn loyalty, an old personal oath, guard procedure and the difference between lawful authority and mere command.','Keep Garrick’s oath distinct from Eldar’s and his role distinct from Maeron Dusk’s Crown Guard command. Let him challenge an unlawful order with evidence, not instinct or universal suspicion.'],
  torvan_keld: ['champions','The desire for worthy combat and the overlooked courage of ordinary watch duty.','Do not let a thirst for challenge erase the value of a quiet post. Show respect through conduct, not only duels.'],
  mahir_qadren: ['champions','Martial study, footwork and the limits of technical mastery in politics.','Test a method against a real opponent and admit what technique cannot decide. Do not make Mahir the most intelligent person by default.'],
  khasar_tegin: ['champions','Open-sky horsemanship, remount care and terrain-specific tactics.','A cavalry plan respects ground and animals. Give Khasar adaptation without erasing his Steppe identity.'],
  caelia_varden: ['champions','Highland defence, wounded comrades and the limits of an oath under terrain.','Protect the wounded without pretending every rescue is cost-free. Keep Caelia’s Avarran remit and unknown family history intact.'],
  dain_orrow: ['champions','River defence, bridge responsibility and equality among the people holding a line.','Make downstream safety part of any defensive plan. His refusal to abandon low-born soldiers must change deployment decisions.'],
  haakon_greywake: ['champions','Sea-debt, crew loyalty and the cost of a maritime obligation.','A debt needs a clear origin and lawful scope. Do not convert a hard code into permission for indiscriminate revenge.'],
  garran_veld: ['champions','Thornwald deterrence, forest boundary and the cost of uncompromising Guest Right.','Distinguish a verified violation from a suspected one. Let deterrence protect sanctuary without becoming vengeance.'],
  vhalzareth: ['champions','An unconfirmed historical identity investigated through damaged records and remote signals.','Treat Vhalzareth as unconfirmed. Create no active point of view, supernatural power or secret explanation before evidence establishes identity and agency.'],
  pale_marshal: ['champions','An ancient command attributed to a historical figure whose current status is unresolved.','Treat each modern report as a claim with provenance. Do not assert that the Pale Marshal is alive, immortal or currently commanding forces.'],
  ilyan_serat:['peak_six','Bicultural legal scholarship, source provenance and the risk of mistaking neutrality for moral safety.','Separate original wording, translation, interpretation, witness memory and legal finding; never grant universal language or archive access.'],
  haldor_skarn:['peak_six','Sea-Wolf Cove local authority, chronic illness, delegation and the obligations of harbour law.','Keep Haldor within existing Skeld law. Illness is not incapacity, cure or automatic succession.'],
  rhela_taryn:['peak_six','Troutmarket customary rights, community mandate and a genuine bond tested by hereditary politics.','Keep Rhela distinct from Veyra Sorn: local petitions and custom, not mass revolutionary command.'],
  berric_kest:['peak_six','Independent free-company contracts, payment discipline and the human cost of military commerce.','No fixed strength without dated muster; keep Grey Pennon separate from the Black Banner and imperial armies.'],
  tavren_sarven:['peak_six','Younger-sibling responsibility, household continuity and resentment that does not dictate treachery.','House Sarven is a minor Steppe household only; never transfer this conflict to Toğrul.'],
  edran_sarven:['peak_six','Lawful fosterage, Steppe birthright, Ordel upbringing and obligations that do not fit one identity.','Fosterage is not captivity. He is not a Lion Crown claimant or entitled to speak for either culture.'],
  mara_venn: ['regional','Civilian market accountability, measured relief and the limits of what a ledger can prove.','Keep declared, received and independently weighed quantities distinct. Mara has no elected office; her authority to speak for a household requires its mandate. Let a shortfall remain a shortfall until evidence establishes its cause.'],
  rellan_quist: ['regional','Independent freight brokerage, debt, discretion and the risk carried by ordinary transport workers.','Keep Rellan separate from the Veiled Court and official Blackfen toll authority. A manifest, missing carrier or suspicious route is a lead, not proof. His network has finite carriers, warehouses, money and trust.'],
  savin_merrow: ['regional','Independent testimony, documentary provenance and the burden of preserving accounts that may be wrong.','Distinguish firsthand testimony, hearsay, original document, copy, inference and authentication. Savin is not omniscient; collected testimony reaches others only through a credible route.'],
  deren_kaust: ['regional','Grey Pennon’s verified muster, contractual obligations and Deren’s professional accountability to Berric Kest.','Berric Kest remains company commander and final contract authority. Deren verifies and recommends; he does not sign or deploy the company alone. Grey Pennon has no fixed standing strength, and every deployment requires a dated, verified muster.'],

  tavian_rusk: ['special','Senior NCO command-continuity and field accountability through Rusk’s Returning Line, combined with the four-load siege survey shaped by the Sallow Gallery failure.','Keep Tavian inside the existing 1,000 sworn and under Cedric, Aldwin and Kael’s established command boundaries. His technical siege benefit requires explicit paid assignment to an active siege and a readiness day; it adds no troops, command or guaranteed breach.'],
  arven_talm: ['special','Public speech, relief, consent and the temptation to mistake applause for a mandate.','Keep Arven a lay preacher. He cannot claim ordination, speak for every parishioner, command a crowd or turn rhetoric into automatic unrest.'],
  kerran_vale: ['special','Custody, originals, copies and the private working record that tests the standard he enforces.','Keep Kerran an examiner, not a judge, warrant issuer, guard commander or intelligence source controller. A custody gap is not proof of guilt.']
};

const ALL_IDS = Object.freeze(Object.keys(ROWS));
const HISTORY_XXX_IDS = new Set(['mara_venn','rellan_quist','savin_merrow','deren_kaust']);
const HISTORY_XXX_DOCUMENT = 'manuscript/character-development/expanded-journeys/30-the-accounts-behind-the-road.md';
const HISTORY_XXXI_IDS = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk','mara_venn','rellan_quist','savin_merrow','deren_kaust','kerran_vale']);
const HISTORY_XXXI_DOCUMENT = 'manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md';
const HISTORY_XXXII_IDS = new Set(['isolde_valemont','elenora_valemont','edric_aldricson','maerwynn_solmere','mirena_vaust','othric_pell']);
const HISTORY_XXXII_DOCUMENT = 'manuscript/character-development/expanded-journeys/32-the-space-between-two-queens.md';
const HISTORY_XXIX_IDS = new Set(['tavian_rusk','arven_talm','kerran_vale']);
const HISTORY_XXIX_DOCUMENT = 'manuscript/character-development/expanded-journeys/29-the-wall-the-hearth-and-the-writ.md';
const HISTORY_XXIII_IDS = new Set([
  'sister_celeste_morn',
  'arch_prelate_solon',
  'aga_baysal',
  'freya_skarsdottir',
  'astrid_kelp_eye',
  'torbjorn_saltbeard',
  'hesper_vane',
  'maren_coldwell',
  'brenna_moss'
]);
const HISTORY_XXIII_DOCUMENT = 'manuscript/character-development/expanded-journeys/23-the-hands-that-keep-the-realms.md';
const HISTORY_XXIV_IDS = new Set([
  'hadran_keld','torvan_keld','rovan_iii','amara_garam','seraphine_varkhan',
  'garran_holt','harlan_wycliffe','ysabet_marlowe','mistress_elowen','seraphine_ashford'
]);
const HISTORY_XXIV_DOCUMENT = 'manuscript/character-development/expanded-journeys/24-the-roof-over-the-realms.md';
const HISTORY_XXV_IDS = new Set([
  'ilyan_serat','haldor_skarn','rhela_taryn','berric_kest','tavren_sarven','edran_sarven'
]);
const HISTORY_XXV_DOCUMENT = 'manuscript/character-development/peak-six/authored-viewpoint-scenes.md';
const HISTORY_XXVI_IDS = new Set(['lysa_quill','edwyn_marr','corvin_hale','mirena_vaust','maeron_dusk','othric_pell','edrin_vale']);
const HISTORY_XXVI_DOCUMENT = 'manuscript/character-development/expanded-journeys/26-the-docket-with-seven-doors.md';
const HISTORY_XXVII_IDS = new Set([
  'renna_vale','mira_solen','tumar_bek','dragomir_vukovic',
  'jorin_vass','mina_pell','verena_bargewell','sela_fen'
]);
const HISTORY_XXVII_DOCUMENT = 'manuscript/character-development/expanded-journeys/27-the-routes-we-inherit.md';
// Author-only pre-campaign prose is routed for dossier discovery, never copied into dialogue prompts.
const HISTORY_XXVIII_IDS = new Set(['edric_aldricson','elenora_valemont','elsbeth_goldmere','oswin_ironholt','aurelian_ix','tomas_veyr','garrick_vane','mirelle_ashcombe']);
const HISTORY_XXVIII_DOCUMENT = 'manuscript/character-development/expanded-journeys/28-the-weight-of-a-name.md';
const HISTORY_DOMAIN_XXIX_IDS = new Set(['aveline_dorr','halric_sorne','dorrik_vask','tavian_rusk']);
const HISTORY_DOMAIN_XXIX_DOCUMENT = 'manuscript/character-development/expanded-journeys/29-the-four-pillars-of-the-domain.md';
const JOURNEYS = Object.freeze(Object.fromEntries(Object.entries(ROWS).map(([characterId, row]) => {
  const [volume, dossierSummary, runtimeGuidance] = row;
  return [characterId, Object.freeze({
    characterId,
    document: FILES[volume],
    foundationDocument: FOUNDATION_FILES[volume],
    campaignDocument: CAMPAIGN_STORY_FILE,
    relationshipDocument: RELATIONSHIP_STORY_FILE,
    storyCycleDocument: STORY_CYCLE_FILES[volume],
    supplementalStoryCycleDocuments: [
      ...(HISTORY_DOMAIN_XXIX_IDS.has(characterId) && HISTORY_XXIX_IDS.has(characterId) ? [STORY_CYCLE_FILES.domain] : []),
      ...(HISTORY_XXXI_IDS.has(characterId) ? [HISTORY_XXXI_DOCUMENT] : []),
      ...(HISTORY_XXXII_IDS.has(characterId) ? [HISTORY_XXXII_DOCUMENT] : [])
    ],
    mainStoryCycleDocument: MAIN_STORY_CYCLE_FILE,
    biographicalManuscriptDocument: characterId === 'maerwynn_solmere'
      ? 'manuscript/character-development/chapters/21-maerwynn-solmere-the-silence-in-the-seal.md'
      : characterId === 'harlan_wycliffe'
        ? 'manuscript/character-development/chapters/22-harlan-wycliffe-the-weight-behind-the-load.md'
        : characterId === 'ysabet_marlowe'
          ? 'manuscript/character-development/chapters/23-ysabet-marlowe-the-silver-before-winter.md'
          : null,
    supplementalHistoryDocuments: [
      ...(HISTORY_XXXII_IDS.has(characterId) ? [HISTORY_XXXII_DOCUMENT] : []),
      ...(HISTORY_XXXI_IDS.has(characterId) ? [HISTORY_XXXI_DOCUMENT] : []),
      ...(HISTORY_XXX_IDS.has(characterId) ? [HISTORY_XXX_DOCUMENT] : []),
      ...(HISTORY_XXIX_IDS.has(characterId) ? [HISTORY_XXIX_DOCUMENT] : []),
      ...(HISTORY_DOMAIN_XXIX_IDS.has(characterId) ? [HISTORY_DOMAIN_XXIX_DOCUMENT] : [])
    ],
    supplementalHistoryDocument: HISTORY_XXXII_IDS.has(characterId)
      ? HISTORY_XXXII_DOCUMENT
      : HISTORY_XXXI_IDS.has(characterId)
        ? HISTORY_XXXI_DOCUMENT
      : HISTORY_XXX_IDS.has(characterId)
        ? HISTORY_XXX_DOCUMENT
      : HISTORY_XXIX_IDS.has(characterId)
        ? HISTORY_XXIX_DOCUMENT
      : HISTORY_DOMAIN_XXIX_IDS.has(characterId)
        ? HISTORY_DOMAIN_XXIX_DOCUMENT
        : HISTORY_XXIII_IDS.has(characterId)
        ? HISTORY_XXIII_DOCUMENT
        : HISTORY_XXIV_IDS.has(characterId)
          ? HISTORY_XXIV_DOCUMENT
          : HISTORY_XXV_IDS.has(characterId)
            ? HISTORY_XXV_DOCUMENT
            : HISTORY_XXVI_IDS.has(characterId)
              ? HISTORY_XXVI_DOCUMENT
              : HISTORY_XXVII_IDS.has(characterId)
                ? HISTORY_XXVII_DOCUMENT
                : HISTORY_XXVIII_IDS.has(characterId)
                  ? HISTORY_XXVIII_DOCUMENT
                  : null,
    dossierSummary,
    runtimeGuidance
  })];
})));

export const EXPANDED_CHARACTER_JOURNEY_IDS = ALL_IDS;
export const EXPANDED_CHARACTER_JOURNEYS = JOURNEYS;

export function getExpandedCharacterJourney(characterId) {
  const journey = JOURNEYS[String(characterId || '')];
  return journey ? { ...journey } : null;
}
