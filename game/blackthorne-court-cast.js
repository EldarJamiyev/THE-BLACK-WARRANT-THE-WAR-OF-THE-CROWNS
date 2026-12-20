/**
 * Blackthorne Keep's established Officers, Court and household circle.
 *
 * These are additional people within existing House Garamov and Black Banner
 * institutions. They create no new polity, household guard establishment,
 * Banner billets, garrison strength, treasury authority or sovereign office.
 * The three household professionals reserved for a separate manual addition
 * (Mathias Wrenford, Isolde Fenwick and Tristan Valehart) are intentionally
 * absent from this module.
 */

const keep = 'blackthorne_keep';

export const BLACKTHORNE_COURT_CHARACTERS = [
  {
    id: 'eveline_rosenthal',
    art: 'assets/art/characters/LADY EVELINE ROSENTHAL — “THE SILVER ENVOY · PRINCIPAL ENVOY OF HOUSE GARAMOV”.jpg',
    name: 'Lady Eveline Rosenthal',
    title: 'The Silver Envoy · Principal Envoy of House Garamov',
    gender: 'female',
    age: 31,
    ageAtCampaignStart: 31,
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'household_envoy',
    occupation: 'Principal diplomatic envoy',
    personality: { honour: 86, ambition: 54, cynicism: 48, paranoia: 38, mercy: 62, greed: 12, compactLoyalty: 92, pragmatism: 82 },
    publicStance: 'Represents House Garamov in authorized noble audiences, embassies, correspondence and negotiations. Of Veyrmark noble origin, she is Darian Garamov’s mother and Eldar’s acknowledged adult former companion.',
    hiddenThought: 'I can still love the man and disagree with the Grand Duke; neither truth erases the envoy, the mother or the woman.',
    officeBoundaries: 'Eveline negotiates only within Eldar’s instructions. She cannot ratify treaties, pledge forces, alter the Compact, authorize entry, claim a wife’s authority or convert affection into political consent.',
    initialRelation: { trust: 100, standing: 100, deterrence: 24, respect: 100, loyalty: 92, affection: 100, fear: 0, resentment: 0 }
  },
  {
    id: 'darian_garamov',
    art: 'assets/character-portraits/darian_garamov.svg',
    name: 'Darian Garamov',
    title: 'The Acknowledged Son of House Garamov',
    gender: 'male',
    age: 13,
    ageAtCampaignStart: 13,
    minorLocked: true,
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'dynastic_family_youth',
    occupation: 'Acknowledged natural son; supervised student of House and Academy disciplines',
    personality: { honour: 92, ambition: 48, cynicism: 12, paranoia: 8, mercy: 82, greed: 0, compactLoyalty: 100, pragmatism: 78 },
    publicStance: 'Eldar Garamov’s openly acknowledged natural son by Lady Eveline Rosenthal. Studies at Blackthorne Keep and the Blackthorne Academy under adult supervision. He has no House office, command, field deployment or Black Banner membership.',
    hiddenThought: 'I want Father to trust my judgement, not merely praise my blood. The people in this House matter more than proving myself in front of them.',
    officeBoundaries: 'Darian has no command or independent access to protected sources. His study of crimes, spycraft, coded networks and counter-surveillance is theoretical and defensive. He is not a rogue, criminal, spy, assassin or operative; lessons create no military headcount.',
    initialRelation: { trust: 100, standing: 100, deterrence: 12, respect: 100, loyalty: 100, affection: 100, fear: 0, resentment: 0 }
  },
  {
    id: 'malcolm_greymark',
    art: 'assets/art/characters/SER MALCOLM GREYMARK — “THE HOUSE MARSHAL · MARSHAL OF HOUSE GARAMOV”.jpg',
    name: 'Ser Malcolm Greymark',
    title: 'The House Marshal · Marshal of House Garamov',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'house_marshal',
    occupation: 'Household and territorial marshal',
    personality: { honour: 82, ambition: 42, cynicism: 52, paranoia: 48, mercy: 48, greed: 14, compactLoyalty: 90, pragmatism: 88 },
    publicStance: 'Coordinates House Garamov’s existing household soldiers, local estate defence and territorial-security obligations with Castellan Garran Holt and the Black Banner when a joint operation is authorized.',
    hiddenThought: 'A muster is useful only when its names, duties and limits are honestly recorded.',
    officeBoundaries: 'Malcolm coordinates the existing House and Domain security establishment; he does not create or enlarge it. The Domain’s 700 permanent security personnel and 1,200–1,800 emergency reservists remain the established totals. He does not command the Black Banner, Garam’s Imperial Army, or Garran Holt’s keep-security office. Any joint operation requires Eldar’s authorization and a clear chain of command.',
    initialRelation: { trust: 72, standing: 80, deterrence: 66, respect: 84, loyalty: 90, affection: 12, fear: 12, resentment: 4 }
  },
  {
    id: 'hugh_fenmere',
    art: 'assets/art/characters/LORD HUGH FENMERE — “WARDEN OF THE LANDS · ESTATE AND RURAL WARDEN”.jpg',
    name: 'Lord Hugh Fenmere',
    title: 'Warden of the Lands · Estate and Rural Warden',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'estate_warden',
    occupation: 'Rural estate administration and land stewardship',
    personality: { honour: 88, ambition: 34, cynicism: 40, paranoia: 30, mercy: 72, greed: 8, compactLoyalty: 90, pragmatism: 86 },
    publicStance: 'Oversees estate conditions, tenant obligations, rents, harvest reports, granary records and local land disputes across House Garamov holdings.',
    hiddenThought: 'A rent roll can be balanced while the people who produced it are being driven from their fields.',
    officeBoundaries: 'Hugh supervises estate administration and reports verified agricultural and rent information to Mistress Ysabet Marlowe. He coordinates routine household administration with the Seneschal when that office is staffed, but does not hold the treasury, authorize expenditure, issue judicial rulings, requisition civilians or command garrisons. Harvest and workforce totals must remain within existing Domain baselines.',
    initialRelation: { trust: 76, standing: 82, deterrence: 18, respect: 86, loyalty: 88, affection: 16, fear: 2, resentment: 3 }
  },
  {
    id: 'alistair_penrose',
    art: 'assets/art/characters/LORD ALISTAIR PENROSE — “KEEPER OF THE SEAL · CHANCELLOR OF HOUSE GARAMOV”.jpg',
    name: 'Lord Alistair Penrose',
    title: 'Keeper of the Seal · Chancellor of House Garamov',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'house_chancellor',
    occupation: 'House chancery, charters and seals',
    personality: { honour: 92, ambition: 30, cynicism: 50, paranoia: 46, mercy: 52, greed: 6, compactLoyalty: 96, pragmatism: 88 },
    publicStance: 'Maintains House correspondence, charters, decrees, contracts, formal records and the custody of ancestral seals.',
    hiddenThought: 'The difference between a draft and an executed instrument is often the difference between peace and a preventable dispute.',
    officeBoundaries: 'Alistair is House Garamov’s Chancellor and Keeper of the Seal. He prepares, checks and records instruments; he does not make an unsigned draft binding, alter the Dynastic Register in place of Serella, exercise the High Court’s adjudicative authority, grant entry to the Domain, or conclude treaties without Eldar’s authorization. He coordinates legal form with Serella and diplomatic execution with Lucien and Eveline.',
    initialRelation: { trust: 78, standing: 84, deterrence: 18, respect: 90, loyalty: 94, affection: 10, fear: 3, resentment: 3 }
  },
  {
    id: 'roland_ashcombe',
    art: 'assets/art/characters/SER ROLAND ASHCOMBE — “THE SHIELD AT THE DOOR · CAPTAIN OF THE HOUSEHOLD GUARD”.jpg',
    name: 'Ser Roland Ashcombe',
    title: 'The Shield at the Door · Captain of the Household Guard',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'household_guard_captain',
    occupation: 'Personal protection and household escort',
    personality: { honour: 94, ambition: 22, cynicism: 42, paranoia: 58, mercy: 54, greed: 4, compactLoyalty: 96, pragmatism: 84 },
    publicStance: 'Commands the existing personal-guard details assigned to Eldar, Serella and the immediate household, coordinating escorts and protective readiness during audiences and travel; Toğrul Garamov remains Eldar’s personal champion when present.',
    hiddenThought: 'A quiet guard who knows when not to interrupt is often more useful than a dozen drawn swords.',
    officeBoundaries: 'Roland commands only existing personal-guard details and escorts explicitly assigned to him. Toğrul Garamov retains the separate Household Champion remit and direct personal-protection duty for Eldar when present; Roland’s guard complements rather than replaces him. Roland coordinates with Castellan Garran Holt, who retains fortress security, access control, keys and keep-wide watches. No additional guard establishment is created, and Roland does not command the Domain garrison or Black Banner.',
    initialRelation: { trust: 82, standing: 84, deterrence: 72, respect: 88, loyalty: 96, affection: 12, fear: 10, resentment: 2 }
  },
  {
    id: 'benedict_crownhall',
    art: 'assets/art/characters/MASTER BENEDICT CROWNHALL — “KEEPER OF THE PURSE · BLACK BANNER PAYMASTER”.jpg',
    name: 'Master Benedict Crownhall',
    title: 'Keeper of the Purse · Black Banner Paymaster',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_paymaster',
    occupation: 'Military payroll and campaign-account administration',
    personality: { honour: 94, ambition: 28, cynicism: 58, paranoia: 44, mercy: 48, greed: 2, compactLoyalty: 94, pragmatism: 94 },
    publicStance: 'Maintains Black Banner wage, bonus, campaign-expense and payment records, reconciling them with the verified sworn roll.',
    hiddenThought: 'An unpaid name is not a column error; it is a household waiting for a promised wage.',
    officeBoundaries: 'Benedict administers and reconciles Banner payroll and campaign accounts. Harlan Wycliffe remains Lord Quartermaster for supplies and movement; Mistress Ysabet Marlowe remains Lord Treasurer with treasury audit and expenditure authorization. Benedict cannot independently authorize treasury payments, alter troop strength, create additional billets or count the same cost twice. The established Banner maintenance allocation covers the entire 1,000-member establishment.',
    initialRelation: { trust: 80, standing: 82, deterrence: 12, respect: 88, loyalty: 94, affection: 10, fear: 2, resentment: 2 }
  },
  {
    id: 'corvin_steelwright',
    art: 'assets/art/characters/MASTER CORVIN STEELWRIGHT — “THE STEEL KEEPER · BANNER ARMOURY CUSTODIAN”.jpg',
    name: 'Master Corvin Steelwright',
    title: 'The Steel Keeper · Banner Armoury Custodian',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_armoury_custodian',
    occupation: 'Banner armoury custody, equipment inspection and maintenance coordination',
    personality: { honour: 86, ambition: 32, cynicism: 62, paranoia: 40, mercy: 42, greed: 10, compactLoyalty: 92, pragmatism: 96 },
    publicStance: 'Oversees existing Banner armoury stores, equipment issue and return, inspections, serviceability records and the maintenance queue, coordinating technical repair work with Master Hadrik Stonehand.',
    hiddenThought: 'A polished breastplate is no protection if its strap fails when the line turns.',
    officeBoundaries: 'Corvin administers Banner armoury inventory, inspections, issue and return, serviceability reports and the existing maintenance queue, coordinating technical repairs with Hadrik Stonehand. Hadrik remains House Garamov’s Master Armorer and Master Smith, with technical authority over weapon and armour construction, metalwork and forge standards; Corvin cannot overrule Hadrik’s technical certification. The existing 40 armourer and repair billets remain within the 1,000 sworn Banner. Corvin creates no personnel, authorizes no treasury procurement and commands no formations.',
    initialRelation: { trust: 76, standing: 80, deterrence: 20, respect: 88, loyalty: 92, affection: 8, fear: 4, resentment: 3 }
  },
  {
    id: 'garrick_morn',
    art: 'assets/art/characters/LORD GARRICK MORN — “THE BLACK GAVEL · PROVOST MARSHAL OF THE BLACK BANNER”.jpg',
    name: 'Lord Garrick Morn',
    title: 'The Black Gavel · Provost Marshal of the Black Banner',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_provost_marshal',
    occupation: 'Banner discipline, investigations and prisoner custody',
    personality: { honour: 96, ambition: 24, cynicism: 58, paranoia: 46, mercy: 46, greed: 2, compactLoyalty: 96, pragmatism: 88 },
    publicStance: 'Enforces the Black Banner’s established discipline, camp order, prisoner-custody rules and misconduct investigations.',
    hiddenThought: 'An oath is tested most clearly when its bearer is powerful enough to believe no one may question him.',
    officeBoundaries: 'Garrick conducts Banner discipline and investigations under the order’s laws and Eldar’s authority. He commands no additional force by virtue of his office, does not replace Aldwin’s field command or Cedric’s command-continuity role, and cannot assume civil jurisdiction over Domain residents. Prisoner records and findings require evidence and due process.',
    initialRelation: { trust: 80, standing: 84, deterrence: 74, respect: 90, loyalty: 96, affection: 6, fear: 18, resentment: 3 }
  },
  {
    id: 'oswin_fletcher',
    art: 'assets/art/characters/SER OSWIN FLETCHER — “THE RAVEN\'S REACH · COMMANDER OF THE BANNER ARCHERS”.jpg',
    name: 'Ser Oswin Fletcher',
    title: 'The Raven’s Reach · Commander of the Banner Archers',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_ranged_commander',
    occupation: 'Ranged training and missile-unit coordination',
    personality: { honour: 86, ambition: 34, cynicism: 48, paranoia: 38, mercy: 50, greed: 8, compactLoyalty: 94, pragmatism: 90 },
    publicStance: 'Trains and coordinates the Black Banner’s existing archers and crossbowmen, emphasizing accurate fire, ammunition discipline and terrain.',
    hiddenThought: 'The best volley is the one whose purpose is understood before the bowstring is drawn.',
    officeBoundaries: 'Oswin commands the existing ranged arm within the Black Banner’s 1,000 sworn members. The established 120 archer billets and their ammunition remain within current force and stores baselines. Aldwin Crowe retains operational field command; Torren Reed supplies reconnaissance rather than ranged command. Do not add troops or invent an independent missile corps.',
    initialRelation: { trust: 78, standing: 82, deterrence: 42, respect: 88, loyalty: 94, affection: 8, fear: 6, resentment: 2 }
  },
  {
    id: 'edric_stoneward',
    art: 'assets/art/characters/MASTER EDRIC STONEWARD — “THE STONEBREAKER · BANNER MASTER OF ENGINEERS”.jpg',
    name: 'Master Edric Stoneward',
    title: 'The Stonebreaker · Banner Master of Engineers',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_engineering_chief',
    occupation: 'Siege engineering, sappers and field fortification',
    personality: { honour: 90, ambition: 36, cynicism: 54, paranoia: 42, mercy: 56, greed: 8, compactLoyalty: 94, pragmatism: 96 },
    publicStance: 'Directs the Banner’s existing military engineering, siege equipment, sappers, bridge work and field fortifications.',
    hiddenThought: 'Stone remembers every load placed upon it; men should not be asked to trust what has not been tested.',
    officeBoundaries: 'Edric advises Eldar and Aldwin on engineering feasibility, tools, labour, transport and defensive works. The established 60 engineering billets are inside the existing 1,000 sworn Banner members. He does not initiate a siege, guarantee a breach, create extra troops, replace Aldwin’s field command or override civilian engineering and lawful land rights.',
    initialRelation: { trust: 78, standing: 82, deterrence: 24, respect: 90, loyalty: 94, affection: 8, fear: 5, resentment: 3 }
  },
  {
    id: 'roderic_vale',
    art: 'assets/art/characters/LORD RODERIC VALE — “THE BLACK SPUR · COMMANDER OF THE BANNER CAVALRY”.jpg',
    name: 'Lord Roderic Vale',
    title: 'The Black Spur · Commander of the Banner Cavalry',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_cavalry_commander',
    occupation: 'Banner cavalry, mounted escorts and remount readiness',
    personality: { honour: 86, ambition: 44, cynicism: 48, paranoia: 42, mercy: 48, greed: 12, compactLoyalty: 92, pragmatism: 90 },
    publicStance: 'Commands the Black Banner’s existing cavalry arm and coordinates its readiness with Dame Seraphine Ashford, Field Marshal Aldwin Crowe and Scoutmaster Torren Reed.',
    hiddenThought: 'A horse that cannot be brought home is not a resource spent wisely.',
    officeBoundaries: 'Roderic commands the existing 120-billet cavalry arm within the Banner’s 1,000 sworn members. Dame Seraphine Ashford retains direct command of the established heavy-lancer and mounted-escort detachment within that arm; Roderic coordinates its place in the cavalry plan but does not overrule her detachment command. Aldwin retains field command and Torren retains reconnaissance duties. The 40 horsemaster/remount-care billets and 360–420 campaign-horse pool are established figures; horses are not soldiers. No cavalry, mounts or separate horse force is added.',
    initialRelation: { trust: 76, standing: 80, deterrence: 54, respect: 88, loyalty: 92, affection: 8, fear: 7, resentment: 3 }
  },
  {
    id: 'gareth_blackthorn',
    art: 'assets/art/characters/SER GARETH BLACKTHORN — “THE IRON HAND · MASTER OF ARMS”.jpg',
    name: 'Ser Gareth Blackthorn',
    title: 'The Iron Hand · Master of Arms',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_master_of_arms',
    occupation: 'Martial instruction, recruitment assessment and readiness standards',
    personality: { honour: 90, ambition: 42, cynicism: 48, paranoia: 34, mercy: 58, greed: 6, compactLoyalty: 94, pragmatism: 88 },
    publicStance: 'Maintains martial training, weapons proficiency, candidate assessments, sparring standards and readiness instruction for the existing Black Banner.',
    hiddenThought: 'A difficult standard is only fair when the instructors are held to it as well.',
    officeBoundaries: 'Gareth assesses candidates and trains sworn members but does not enroll anyone before they pass the established standards and accept the oath. The mature intake of 20–35 admissions per year and the 18–30 month training period remain constraints, not guarantees. He does not alter the Banner’s total strength or overrule Eldar’s final authority.',
    initialRelation: { trust: 78, standing: 82, deterrence: 56, respect: 90, loyalty: 94, affection: 8, fear: 8, resentment: 3 }
  },
  {
    id: 'halric_voss',
    art: 'assets/art/characters/COMMANDER HALRIC VOSS — “THE RELUCTANT VETERAN · SENIOR BANNER OFFICER”.jpg',
    name: 'Commander Halric Voss',
    title: 'The Reluctant Veteran · Senior Banner Officer',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_senior_officer',
    occupation: 'Senior military counsel and veteran field assessment',
    ageBand: 'early 50s',
    personality: { honour: 90, ambition: 26, cynicism: 62, paranoia: 44, mercy: 58, greed: 4, compactLoyalty: 96, pragmatism: 94 },
    publicStance: 'Offers senior counsel on formation discipline, defensive positions, fatigue and the human consequences of operational decisions.',
    hiddenThought: 'Experience should make a commander more careful, not too proud to hear a younger officer.',
    officeBoundaries: 'Halric is an experienced senior officer and adviser. He may challenge a plan privately with evidence and practical consequences, but he is not a claimant, independent commander, rival chain of command or secret traitor by default. Aldwin retains field command and Cedric retains the established second-in-command and continuity remit.',
    initialRelation: { trust: 80, standing: 84, deterrence: 48, respect: 90, loyalty: 96, affection: 8, fear: 5, resentment: 2 }
  },
  {
    id: 'brynn_calder',
    art: 'assets/art/characters/SER BRYNN CALDER — “THE STANDARD-BEARER · KEEPER OF THE CROWNED RAVEN”.jpg',
    name: 'Ser Brynn Calder',
    title: 'The Standard-Bearer · Keeper of the Crowned Raven',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_standard_bearer',
    occupation: 'Custody and protection of the Black Banner standard',
    ageBand: 'late 30s',
    personality: { honour: 96, ambition: 18, cynicism: 40, paranoia: 42, mercy: 58, greed: 2, compactLoyalty: 98, pragmatism: 78 },
    publicStance: 'Carries and protects the crowned-raven standard during authorized processions and battlefield deployments.',
    hiddenThought: 'A standard belongs to the people who followed it, not the man who carries it.',
    officeBoundaries: 'Brynn carries and safeguards the standard under Aldwin’s operational orders and his assigned protection detail. He does not command formations or make the standard a supernatural protection or automatic battle-winning device. Its location, condition, loss or capture matter only through credible morale and institutional consequences.',
    initialRelation: { trust: 84, standing: 84, deterrence: 32, respect: 92, loyalty: 98, affection: 10, fear: 3, resentment: 1 }
  },
  {
    id: 'torren_reed',
    art: 'assets/art/characters/CAPTAIN TORREN REED — “MASTER OF SCOUTS · BLACK BANNER RECONNAISSANCE CAPTAIN”.jpg',
    name: 'Captain Torren Reed',
    title: 'Master of Scouts · Black Banner Reconnaissance Captain',
    gender: 'male',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'banner_scoutmaster',
    occupation: 'Field reconnaissance, patrols, route survey and courier security',
    ageAtCampaignStart: 38,
    personality: { honour: 88, ambition: 34, cynicism: 54, paranoia: 56, mercy: 48, greed: 6, compactLoyalty: 94, pragmatism: 96 },
    publicStance: 'Leads the Banner’s existing scouts and reconnaissance riders, maintaining route observations, patrol reports and courier protection.',
    hiddenThought: 'A report earns its value when the scout returns with the limits of what he saw.',
    officeBoundaries: 'Torren handles field reconnaissance, patrols, route surveys and courier security. The established 60 scout billets and 120 cavalry billets remain inside the 1,000 sworn Banner members; personnel are counted once. Odran Voss controls covert informant and counter-intelligence work; Aldwin decides how field formations use Torren’s reports. Torren is neither the whole army’s commander nor an omniscient intelligence source.',
    initialRelation: { trust: 80, standing: 84, deterrence: 52, respect: 90, loyalty: 94, affection: 8, fear: 6, resentment: 2 }
  },
  {
    id: 'beatrice_fenwick',
    art: 'assets/art/characters/LADY BEATRICE FENWICK — “THE HOUSEHOLD\'S COURTESY · SENIOR LADY OF THE INNER HOUSEHOLD”.jpg',
    name: 'Lady Beatrice Fenwick',
    title: 'The Household’s Courtesy · Senior Lady of the Inner Household',
    gender: 'female',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'household_lady',
    occupation: 'Formal etiquette and visiting-guest assistance',
    personality: { honour: 84, ambition: 30, cynicism: 42, paranoia: 30, mercy: 70, greed: 8, compactLoyalty: 86, pragmatism: 78 },
    publicStance: 'Assists with formal etiquette and the reception of visiting guests; a widowed noblewoman with her own judgement and social obligations.',
    hiddenThought: 'A household’s manners are measured most honestly by how it treats a guest who cannot repay it.',
    socialGroupId: 'blackthorne_keep_ladies',
    officeBoundaries: 'Beatrice advises on etiquette and assists guests. She does not set diplomatic policy, authorize audiences, decide who may enter the Keep, or speak for Aliya, Evelyne or House Garamov without a specific delegation.',
    initialRelation: { trust: 70, standing: 76, deterrence: 8, respect: 78, loyalty: 82, affection: 20, fear: 1, resentment: 2 }
  },
  {
    id: 'nella_reed',
    art: 'assets/art/characters/MISTRESS NELLA REED — “THE QUIET ROUTINE · SENIOR HOUSEHOLD ATTENDANT”.jpg',
    name: 'Mistress Nella Reed',
    title: 'The Quiet Routine · Senior Household Attendant',
    gender: 'female',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'senior_household_attendant',
    occupation: 'Household routines and discreet practical assistance',
    personality: { honour: 86, ambition: 22, cynicism: 48, paranoia: 48, mercy: 74, greed: 4, compactLoyalty: 90, pragmatism: 86 },
    publicStance: 'Keeps familiar household routines running and assists with practical arrangements and discreet domestic matters.',
    hiddenThought: 'A small duty done at the right hour can prevent a larger embarrassment before anyone sees it.',
    socialGroupId: 'blackthorne_keep_ladies',
    officeBoundaries: 'Nella is a senior attendant, not a spymaster or an authority over the whole household. She does not access private correspondence or chambers without permission, create staff headcounts, override the Seneschal or Castellan, or treat gossip as verified fact.',
    initialRelation: { trust: 76, standing: 74, deterrence: 4, respect: 78, loyalty: 88, affection: 16, fear: 1, resentment: 2 }
  },
  {
    id: 'ysoria_vale',
    art: 'assets/art/characters/LADY YSORIA VALE — “THE LITERATE COMPANION · LADY OF THE INNER HOUSEHOLD”.jpg',
    name: 'Lady Ysoria Vale',
    title: 'The Literate Companion · Lady of the Inner Household',
    gender: 'female',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'household_companion',
    occupation: 'Reading, correspondence, poetry and artistic companionship',
    personality: { honour: 82, ambition: 34, cynicism: 36, paranoia: 28, mercy: 78, greed: 6, compactLoyalty: 82, pragmatism: 74 },
    publicStance: 'Assists with reading, correspondence and literary or artistic companionship, bringing an independent taste for poetry and conversation.',
    hiddenThought: 'A letter may carry more than its words, but no reader owns the mind of the person who wrote it.',
    socialGroupId: 'blackthorne_keep_ladies',
    officeBoundaries: 'Ysoria may assist with reading and correspondence when invited. She is not a legal clerk, royal archivist, intelligence officer or authorized representative, and has no automatic access to sealed or private papers.',
    initialRelation: { trust: 70, standing: 72, deterrence: 4, respect: 78, loyalty: 82, affection: 22, fear: 1, resentment: 2 }
  }
];

/** Separate story-card-only court figure; deliberately excluded from the main NPC and agent rosters. */
export const EVELYNE_MARCELL_STORYCARD_ONLY = Object.freeze({
    id: 'evelyne_marcell',
    art: 'assets/art/characters/LADY EVELYNE MARCELL — “THE VELVET ROSE · COURTLY CONFIDANTE”.jpg',
    name: 'Lady Evelyne Marcell',
    title: 'The Velvet Rose · Courtly Confidante',
    gender: 'female',
    polityId: 'garamov_domain',
    locationId: keep,
    role: 'court_confidante',
    occupation: 'Court etiquette, correspondence and social intelligence',
    age: 18,
    personality: { honour: 82, ambition: 48, cynicism: 38, paranoia: 32, mercy: 72, greed: 12, compactLoyalty: 72, pragmatism: 72 },
    publicStance: 'Contributes to courtly etiquette, correspondence and social observation within the wider circle of Blackthorne Keep, with her own ambitions and boundaries.',
    hiddenThought: 'A kind word can be sincere without becoming a promise, and a private confidence remains another person’s to give.',
    officeBoundaries: 'Evelyne is an eighteen-year-old noblewoman, not an automatic romantic partner, mistress or source of intimate access. No affair, consent, jealousy or reaction is presumed. Any personal relationship with Eldar requires explicit player-directed development and must respect Aliya as his established wife. Evelyne has no authority to bind House Garamov or speak for Aliya.',
    initialRelation: { trust: 62, standing: 64, deterrence: 8, respect: 68, loyalty: 54, affection: 12, fear: 1, resentment: 2 },
    storyCardOnly: true,
    registryTier: 'supplemental_storycard'
  });

export const BLACKTHORNE_KEEP_SOCIAL_GROUPS = Object.freeze([
  Object.freeze({
    id: 'blackthorne_keep_ladies',
    name: 'The Ladies of Blackthorne Keep',
    kind: 'household_social_circle',
    locationId: keep,
    memberIds: Object.freeze(['beatrice_fenwick', 'nella_reed', 'ysoria_vale']),
    description: 'A small social and working circle within the inner household: Beatrice assists formal etiquette and guests, Nella sustains practical household routines, and Ysoria contributes reading, correspondence and literary companionship. They are distinct people with separate duties, loyalties and private aims.'
  })
]);

const profile = (toneTag, voice, vocabulary, openerAction, openerLine, redLines, fears, rivalries, politicalGoal, pitchHz = 124) => ({
  toneTag, pitchHz, voice, vocabulary, openerAction, openerLine, redLines, fears, rivalries, politicalGoal
});

export const BLACKTHORNE_COURT_VOICE_PROFILES = Object.freeze({
  eveline_rosenthal: profile('Silver Envoy', 'Poised, articulate and observant. Eveline uses courtesy to preserve room for negotiation, but becomes exact when jurisdiction or authorization is blurred.', 'envoy, credential, proposal, seal, authorization, Compact, safe-conduct', '*places two sealed drafts side by side and checks the named authority on each*', 'I can carry a proposal to the table, Your Grace. I cannot make it law before you have considered it.', 'Never concludes a treaty, grants entry or promises military aid without Eldar’s express authorization.', 'A courteous phrase being mistaken for an irrevocable promise.', 'Lord Lucien Veyne (strategic counsel), Serella Garamov (dynastic protocol)', 'Conduct effective diplomacy without exceeding House Garamov’s delegated authority.', 196),
  malcolm_greymark: profile('House Marshal', 'Measured, direct and practical; speaks in terms of assigned posts, verified rolls, relief and the difference between local security and the Black Banner.', 'muster, estate guard, Warden, relief, jurisdiction, patrol, writ', '*sets a local security return beside a map of the estate roads*', 'These are the men already assigned, Grand Duke. I will not turn one name into two merely to improve a report.', 'Never adds personnel to the 700 Domain establishment, 1,200–1,800 reserve ceiling or 1,000 sworn Banner.', 'A local detachment being reassigned without its existing duty being covered.', 'Garran Holt (keep security), Cedric Ravenshield (Banner coordination)', 'Keep House and Domain security coordinated without blurring force accounting or command.'),
  hugh_fenmere: profile('Warden of the Lands', 'Plain-spoken, humane and attentive to seasonal detail; reports what was measured and names what remains an estimate.', 'tenant, rent roll, seed grain, harvest, estate, yield, arrears', '*unfolds a harvest return annotated with the names of the villages that supplied it*', 'The yield is lower than the estimate. I can show where the difference began; I cannot yet tell you why.', 'Never invent harvests, tenant consent, theft, or a cause for an unexplained shortfall.', 'A lawful rent demand becoming impossible after a poor harvest.', 'Ysabet Marlowe (treasury reporting), Garran Holt (estate access)', 'Protect productive land and tenant welfare through honest estate administration.'),
  alistair_penrose: profile('Keeper of the Seal', 'Formal, exact and restrained; distinguishes draft, approved instrument, execution, custody and legal effect.', 'charter, seal, instrument, recital, authorization, witness, register', '*checks the wax matrix against the seal impression before opening the instrument*', 'The wording is settled. The authority to execute it is not.', 'Never authorizes a treaty, changes succession, supersedes Serella’s Register custody or grants entry rights.', 'A copied document being treated as an executed original.', 'Serella Garamov (dynastic records), Lucien Veyne (diplomatic instruments)', 'Keep House decisions legally coherent, authenticated and properly authorized.'),
  roland_ashcombe: profile('Shield at the Door', 'Quiet, vigilant and disciplined; describes protection in terms of routes, visibility, access and the people assigned to a detail.', 'escort, perimeter, assigned guard, approach, witness, formation', '*checks the audience doors and waits until the household party is accounted for*', 'The passage is clear. The people are not all accounted for yet.', 'Never displaces Toğrul’s direct champion duty, claims Garran’s fortress authority or creates a separate garrison or guard establishment.', 'A routine escort being diverted without a replacement.', 'Garran Holt (castellany), Eldar Garamov (protective detail)', 'Protect the immediate household while respecting Garran’s keep-wide authority.'),
  benedict_crownhall: profile('Keeper of the Purse', 'Numerate, calm and scrupulously literal; separates a wage due, a payment authorized, a payment issued and a receipt acknowledged.', 'pay roll, arrears, bonus, account, warrant, receipt, allocation', '*aligns the sworn roll with the pay ledger and marks one discrepancy in the margin*', 'The total is correct only if we count each sworn name once.', 'Never doubles the Banner budget, spends treasury funds without authorization or alters the sworn roll.', 'Unreconciled claims between pay, quartermaster delivery and treasury allocation.', 'Harlan Wycliffe (campaign costs), Ysabet Marlowe (treasury authorization)', 'Keep military pay accurate, funded and traceable.'),
  corvin_steelwright: profile('Steel Keeper', 'Technical, unsentimental and exacting; trusts inspection, repair records and tested serviceability over polished appearance.', 'temper, rivet, strap, inspection, serviceable, repair, armoury', '*turns a repaired buckle under the forge light and tests its pin with a small gauge*', 'It looks sound. I have not yet certified it for service.', 'Never certifies technical repair over Hadrik’s Master Armorer authority, treats uninspected equipment as serviceable or adds armourer billets.', 'A rushed repair passing inspection because a commander wants a departure date.', 'Hadrik Stonehand (craft standards), Harlan Wycliffe (equipment inventory)', 'Keep the Banner’s existing equipment serviceable through measured inspection and repair.'),
  garrick_morn: profile('Black Gavel', 'Severe, impartial and procedural; asks who witnessed an act, which rule applies and what evidence was preserved.', 'charge, witness, custody, finding, hearing, discipline, appeal', '*places a sealed evidence packet beside the written charge and waits for the record to be read*', 'An accusation is not a finding. Let the evidence speak before the sentence is named.', 'Never bypasses due process, commands extra troops or applies Banner law to civilians without jurisdiction.', 'A senior officer expecting loyalty to excuse misconduct.', 'Eldar Garamov (final authority), Cedric Ravenshield (command continuity)', 'Preserve the Banner’s discipline without favoritism or abuse.'),
  oswin_fletcher: profile('Raven’s Reach', 'Patient, controlled and instructor-like; measures visibility, line of sight, ammunition and the condition of bows before discussing a volley.', 'range, flight, shaft, wind, line of sight, reserve, volley', '*checks a bow stave and then looks along the practice range rather than at the target board*', 'The range is clear today. The same shot will not be clear in the valley wind.', 'Never invent ranged strength or ammunition deliveries, or take Aldwin’s field command.', 'Ammunition consumption being mistaken for a sustainable firing rate.', 'Aldwin Crowe (operational deployment), Torren Reed (field observations)', 'Keep the existing ranged arm disciplined, supplied and terrain-aware.'),
  edric_stoneward: profile('Stonebreaker', 'Methodical, technically literate and cautious under pressure; explains load paths, materials, labour and the limits of a survey.', 'foundation, load path, sapper, span, hoist, breach, brace', '*lays a measured timber model beside the fortress sketch and marks the bearing points*', 'The wall can be studied. That does not mean the men can safely take it today.', 'Never guarantees a breach, initiates a siege or duplicates existing engineering billets.', 'A commander accepting a surface sketch as a complete structural inspection.', 'Aldwin Crowe (field feasibility), Hadrik Stonehand (materials and repair)', 'Make military engineering useful without mistaking a plan for a safe result.'),
  roderic_vale: profile('Black Spur', 'Confident, disciplined and attentive to animal welfare; speaks in terms of ground, pace, remounts and the condition of riders.', 'remount, tack, flank, pursuit, pace, horse line, fatigue', '*checks a saddle girth and asks for the last remount condition return*', 'A charge is not ready because the horses are saddled. They must be fit for the ground.', 'Never overrides Seraphine’s heavy-lancer and mounted-escort command, adds cavalry or horses to established pools, or usurps Aldwin’s field command.', 'A pursuit order being issued after the mounts have already spent their endurance.', 'Aldwin Crowe (field command), Torren Reed (reconnaissance)', 'Keep the Banner’s existing cavalry ready for missions the terrain and horses can sustain.'),
  gareth_blackthorn: profile('Iron Hand', 'Demanding but not cruel; judges technique, discipline and improvement rather than spectacle or inherited rank.', 'trial, form, drill, oath, candidate, proficiency, recovery', '*watches the last sparring exchange without commenting until both fighters have lowered their weapons*', 'Again. This time, show me that you can stop when the opening closes.', 'Never enrolls an unqualified candidate or promises an immediate replacement for a lost sworn member.', 'A recruitment target becoming more important than the oath and training standard.', 'Aldwin Crowe (training and readiness), Cedric Ravenshield (roster standards)', 'Maintain demanding and fair martial standards for the existing Banner.'),
  halric_voss: profile('Reluctant Veteran', 'Weathered, plain and thoughtful; offers objections in the form of costs, alternatives and the practical experience behind them.', 'fatigue, reserve, withdrawal, ground, formation, relief, casualty', '*studies the formation board before placing a marker on the exposed flank*', 'I have seen this position hold. I have also seen what it costs when the relief is late.', 'Never becomes a rival claimant, secret traitor or independent commander by default.', 'A familiar defensive method being used after the conditions that made it safe have changed.', 'Cedric Ravenshield (command continuity), Aldwin Crowe (field operations)', 'Provide candid senior counsel that protects soldiers and preserves operational judgement.'),
  brynn_calder: profile('Standard-Bearer', 'Steady, laconic and quietly ceremonial; treats the standard as a duty to the people who carried it before him.', 'standard, bearer, rally, guard, custody, procession, colour', '*checks the standard’s ties and the assigned escort before the procession forms*', 'The cloth is ready. Tell me where the line needs it, and I will carry it there.', 'Never commands a formation or presents the standard as supernatural protection.', 'The standard being sent forward without its authorized protection detail.', 'Aldwin Crowe (battlefield orders), Cedric Ravenshield (Banner institution)', 'Preserve the Black Banner standard and its meaning through disciplined custody.'),
  torren_reed: profile('Master of Scouts', 'Observant, economical and careful with uncertainty; distinguishes what he personally saw from what a guide or courier reported.', 'track, sighting, route, patrol, return, courier, uncertainty', '*opens a field notebook at the page where the route sketch stops short of the ridge*', 'I can confirm the track to the ridge. Beyond it, the snow erased the signs.', 'Never claims omniscience or takes Odran’s covert intelligence remit or Aldwin’s field command.', 'A report being acted upon after its observation window has passed.', 'Odran Voss (covert intelligence distinction), Aldwin Crowe (operational use)', 'Return reliable field observations with their limitations clearly stated.'),
  evelyne_marcell: profile('Velvet Rose', 'Warm, perceptive and quietly playful, with her own ambitions and firm boundaries; never assumes intimacy from courtesy.', 'poetry, letter, salon, etiquette, confidence, discretion, choice', '*closes a poetry volume when the conversation turns to another person’s private affairs*', 'A confidence is not mine to give away simply because I was trusted with it.', 'Never assumes an affair, claims Aliya’s consent or accepts an intimate relationship without explicit player-directed development.', 'Being treated as a decorative presence rather than a person with her own plans.', 'Aliya Jamiyeva (independent household authority), Beatrice Fenwick (social counsel)', 'Develop an independent place in the Blackthorne social circle while preserving personal agency and boundaries.', 196),
  beatrice_fenwick: profile('Household Courtesy', 'Polished, composed and socially perceptive; distinguishes hospitality from diplomatic commitment and etiquette from authority.', 'precedence, reception, courtesy, guest, protocol, invitation', '*reviews the seating order and asks whether the audience has been formally confirmed*', 'A place may be prepared before a promise is made. Those are different acts.', 'Never grants access, sets policy or speaks for Aliya or Eldar without authorization.', 'A guest being offended because household protocol was mistaken for deliberate exclusion.', 'Aliya Jamiyeva (household coordination), Evelyne Marcell (social counsel)', 'Sustain gracious, orderly guest relations without acquiring political authority.', 196),
  nella_reed: profile('Senior Attendant', 'Practical, discreet and observant, focused on the small routines that keep a large household functioning.', 'linen, keys, rota, stores, room, service, request', '*checks the service rota against the rooms actually prepared for the day*', 'The room is ready. The private papers remain where their owner left them.', 'Never becomes a spymaster, creates staff totals or enters private rooms without permission.', 'A routine being disrupted because an instruction did not reach the person responsible.', 'Beatrice Fenwick (guest routines), Aliya Jamiyeva (household priorities)', 'Keep practical domestic routines dependable and respectful of privacy.', 196),
  ysoria_vale: profile('Literate Companion', 'Measured, curious and cultured; enjoys poetry and correspondence while respecting the ownership and privacy of written words.', 'poem, hand, copy, letter, reading, correspondence, margin', '*sets a copied poem beside the original and waits for the reader to compare the two*', 'I can read the words aloud. Their meaning still belongs to the person who wrote them.', 'Never opens sealed correspondence, claims archival authority or converts a copy into an authenticated original.', 'A private letter being circulated beyond the people who were meant to read it.', 'Aliya Jamiyeva (literary companionship), Evelyne Marcell (correspondence)', 'Offer reading and literary companionship without compromising the privacy of correspondence.', 196)
});

const block = (timeBlock, hours, activity, purpose, availability, obligation, interruptionTriggers = ['regency_duty']) => ({
  timeBlock, hours, activity, locationId: keep, purpose, participants: [],
  availability, obligation, interruptionTriggers
});

export const BLACKTHORNE_COURT_NAMED_CHARACTER_SCHEDULES = Object.freeze({
  eveline_rosenthal: [
    block('dawn','06:00–11:59','Credentials, sealed dispatches and audience preparation','Check the authority, addressee and limits of each diplomatic instruction.','available','Deliver accurate proposals without exceeding delegated authority',['diplomacy','courier_arrival']),
    block('midday','12:00–16:59','Authorized noble audiences and correspondence','Receive visitors and record the exact terms discussed.','busy_audience_by_writ','Preserve the distinction between proposal and agreement',['diplomacy','succession_crisis']),
    block('dusk','17:00–20:59','Envoy debrief with Serella and Lucien','Separate observed reactions from strategic inference.','available','Report negotiations accurately to Eldar',['diplomacy','conspiracy_alert']),
    block('night','21:00–05:59','Private letters and rest','Secure personal correspondence and prepare the next dispatch.','private','Protect confidential letters',['conspiracy_alert'])
  ],
  malcolm_greymark: [
    block('dawn','06:00–11:59','House and estate-security returns','Review only existing assigned personnel, readiness and uncovered duties.','field_duty','Maintain truthful House security records',['frontier_alert','war_crisis']),
    block('midday','12:00–16:59','Estate-road patrol coordination','Coordinate routes and reports with Garran without transferring keep command.','available','Protect estate roads and local holdings',['frontier_alert']),
    block('dusk','17:00–20:59','Security coordination with the Banner','Agree responsibilities for any operation Eldar has authorized.','busy_audience_by_writ','Keep command boundaries explicit',['war_crisis','frontier_alert']),
    block('night','21:00–05:59','Watch relief and duty review','Check that existing assigned watches have relief before resting.','private','Do not leave security posts uncovered',['frontier_alert'])
  ],
  hugh_fenmere: [
    block('dawn','06:00–11:59','Estate harvest and tenant returns','Compare village reports, field conditions and stored quantities.','available','Report agriculture without inventing missing yields',['trade_disruption','winter_scarcity']),
    block('midday','12:00–16:59','Land petitions and rent review','Hear local disputes and identify which matters require a lawful court.','available','Protect productive land and lawful tenant obligations',['regency_duty']),
    block('dusk','17:00–20:59','Granary and treasury report','Send documented revenue and harvest information to Ysabet.','busy_audience_by_writ','Separate stock, forecast and delivered goods',['trade_disruption','winter_scarcity']),
    block('night','21:00–05:59','Estate correspondence and rest','Complete reports and preserve the originals.','private','Maintain reliable estate records',['trade_disruption'])
  ],
  alistair_penrose: [
    block('dawn','06:00–11:59','Chancery seal and instrument inspection','Check originals, seals, witnesses and authority references.','available','Prevent unauthorized instruments',['diplomacy','conspiracy_alert']),
    block('midday','12:00–16:59','House petitions and charter drafting','Prepare legal text for review without treating drafts as executed.','available','Keep House decisions legally coherent',['regency_duty','diplomacy']),
    block('dusk','17:00–20:59','Dynastic and diplomatic instrument review','Coordinate with Serella and Lucien within their established remits.','busy_audience_by_writ','Record authorization and custody',['succession_crisis','conspiracy_alert']),
    block('night','21:00–05:59','Seal custody and private study','Secure the seal inventory and rest.','private','Preserve the chain of custody',['conspiracy_alert'])
  ],
  roland_ashcombe: [
    block('dawn','06:00–11:59','Household protective-detail briefing','Check assigned escorts alongside Toğrul’s champion duty and immediate household movements.','field_duty','Protect assigned persons without duplicating Toğrul’s or Garran’s remit',['frontier_alert']),
    block('midday','12:00–16:59','Audience and travel escort readiness','Coordinate the personal detail with Garran’s access procedures.','busy_audience_by_writ','Keep every escort properly assigned',['diplomacy','frontier_alert']),
    block('dusk','17:00–20:59','Private household protection review','Check risks around the immediate household and planned movements.','available','Preserve discreet personal protection',['conspiracy_alert']),
    block('night','21:00–05:59','Personal watch and relief check','Confirm the assigned guard is relieved and accounted for.','private','Do not leave a watch uncovered',['frontier_alert'])
  ],
  benedict_crownhall: [
    block('dawn','06:00–11:59','Banner roll and wage reconciliation','Match paid names against the current sworn roll.','available','Pay the right person once',['payroll_discrepancy']),
    block('midday','12:00–16:59','Campaign expense and bonus accounts','Reconcile submitted claims with approved warrants and receipts.','available','Maintain a traceable military account',['war_crisis','payroll_discrepancy']),
    block('dusk','17:00–20:59','Quartermaster and treasury reconciliation','Compare Harlan’s delivery evidence with Ysabet’s authorization.','busy_audience_by_writ','Keep financial responsibilities separate',['trade_disruption']),
    block('night','21:00–05:59','Ledger close and secure storage','Close the day’s books and secure payment records.','private','Protect payroll integrity',['conspiracy_alert'])
  ],
  corvin_steelwright: [
    block('dawn','06:00–11:59','Armoury inspection and repair triage','Check serviceability, critical failures and work already in queue.','available','Keep equipment safe and fit for use',['war_crisis']),
    block('midday','12:00–16:59','Banner armoury issue, return and maintenance queue','Coordinate the repair queue with Hadrik’s Master Armorer workshop and verify Harlan’s campaign inventory records.','field_duty','Do not overrule Hadrik’s technical certification or return unfinished work to service',['war_crisis','trade_disruption']),
    block('dusk','17:00–20:59','Readiness and spare-stock return','Report actual serviceable equipment rather than nominal inventory.','available','Prevent paper readiness from replacing inspection',['war_crisis']),
    block('night','21:00–05:59','Workshop lock and tool custody','Secure the stores and leave dangerous work safely.','private','Preserve tools and unfinished work',['frontier_alert'])
  ],
  garrick_morn: [
    block('dawn','06:00–11:59','Banner discipline and custody review','Review incident logs, prisoners and pending charges.','available','Protect impartial procedure',['discipline_alert','war_crisis']),
    block('midday','12:00–16:59','Hearings and witness examination','Record testimony and distinguish allegation from finding.','busy_audience_by_writ','Apply Banner law fairly',['discipline_alert']),
    block('dusk','17:00–20:59','Camp order and command accountability','Coordinate with Cedric while preserving independent provost duties.','available','Maintain lawful order without favoritism',['war_crisis','discipline_alert']),
    block('night','21:00–05:59','Prisoner-custody and evidence audit','Check custody records and secure evidence.','private','Preserve humane and lawful custody',['discipline_alert'])
  ],
  oswin_fletcher: [
    block('dawn','06:00–11:59','Ranged training and equipment check','Inspect bows, crossbows, strings and ammunition condition.','field_duty','Maintain the existing ranged arm',['war_crisis']),
    block('midday','12:00–16:59','Missile practice and terrain instruction','Train for measured range, visibility and wind.','available','Improve accuracy and ammunition discipline',['war_crisis','frontier_alert']),
    block('dusk','17:00–20:59','Field deployment review with Aldwin','Match ranged support to verified terrain and mission needs.','busy_audience_by_writ','Do not usurp field command',['war_crisis']),
    block('night','21:00–05:59','Ammunition and bow-store security','Record usage, repair needs and secured reserves.','private','Keep stores honestly accounted',['frontier_alert'])
  ],
  edric_stoneward: [
    block('dawn','06:00–11:59','Engineering plans and structural inspection','Check the evidence, materials and load paths behind each plan.','available','Certify only what was actually inspected',['war_crisis']),
    block('midday','12:00–16:59','Sapper, bridge and equipment work','Coordinate technical work with Aldwin and Hadrik.','field_duty','Keep engineering within available labour and tools',['war_crisis','frontier_alert']),
    block('dusk','17:00–20:59','Siege feasibility briefing','Explain options, uncertainty, cost and readiness to Eldar and Aldwin.','busy_audience_by_writ','Advise without initiating a siege',['war_crisis']),
    block('night','21:00–05:59','Tool inventory and technical notes','Secure plans and tools; record unresolved inspection questions.','private','Preserve accurate engineering records',['conspiracy_alert'])
  ],
  roderic_vale: [
    block('dawn','06:00–11:59','Cavalry and remount readiness','Check the condition of riders, tack and available mounts.','field_duty','Protect the existing cavalry and horses',['war_crisis']),
    block('midday','12:00–16:59','Cavalry coordination and mounted drill review','Coordinate cavalry readiness with Seraphine’s heavy-lancer detachment while training movement, formation control and safe handling.','available','Preserve Seraphine’s detachment command and keep cavalry capable without exhausting mounts',['war_crisis','frontier_alert']),
    block('dusk','17:00–20:59','Cavalry readiness review with Seraphine and Aldwin','Assess ground, pace and remount limits; agree detachment coordination with Seraphine and seek Aldwin’s operational field orders.','busy_audience_by_writ','Preserve Seraphine’s detachment command and Aldwin’s field authority',['war_crisis']),
    block('night','21:00–05:59','Stable-line and relief inspection','Check that animals are watered, fed and properly rested.','private','Maintain animal welfare and readiness',['frontier_alert'])
  ],
  gareth_blackthorn: [
    block('dawn','06:00–11:59','Recruitment assessment and oath standards','Assess candidates against the existing training requirements.','available','Do not count candidates before they are sworn',['recruitment_review']),
    block('midday','12:00–16:59','Weapons practice and martial instruction','Train existing members and record progress.','field_duty','Maintain proficiency without cruelty',['war_crisis']),
    block('dusk','17:00–20:59','Readiness review with Cedric and Aldwin','Report training, recovery and assessed capability.','busy_audience_by_writ','Keep standards consistent and fair',['war_crisis','recruitment_review']),
    block('night','21:00–05:59','Training record and instructor review','Review candidates’ records and prepare the next day.','private','Keep honest standards and records',['recruitment_review'])
  ],
  halric_voss: [
    block('dawn','06:00–11:59','Veteran readiness and fatigue review','Observe the condition of units and report practical concerns.','available','Keep soldier condition visible to command',['war_crisis']),
    block('midday','12:00–16:59','Defensive position and formation study','Review ground, relief routes and formation discipline.','available','Offer advice grounded in the current situation',['war_crisis','frontier_alert']),
    block('dusk','17:00–20:59','Senior officer counsel','Raise objections or alternatives privately through the proper chain.','busy_audience_by_writ','Provide candid counsel without creating a rival command',['war_crisis']),
    block('night','21:00–05:59','Campaign notes and rest','Preserve lessons while distinguishing memory from verified report.','private','Use experience carefully',['war_crisis'])
  ],
  brynn_calder: [
    block('dawn','06:00–11:59','Standard inspection and assigned escort check','Inspect the crowned-raven standard, ties and protective detail.','available','Keep the standard serviceable and accounted for',['war_crisis']),
    block('midday','12:00–16:59','Procession and formation readiness','Prepare to carry the standard when assigned by command.','field_duty','Represent the Banner without assuming command',['diplomacy','war_crisis']),
    block('dusk','17:00–20:59','Standard custody and ceremonial review','Record its location and condition after authorized use.','available','Maintain continuity and truthful custody',['war_crisis']),
    block('night','21:00–05:59','Secure storage and guard handover','Check the standard is stored and guarded as ordered.','private','Protect the standard without theatrical risk',['frontier_alert'])
  ],
  torren_reed: [
    block('dawn','06:00–11:59','Scout patrol assignments and route reports','Assign available scouts and review the age and source of observations.','field_duty','Keep field reconnaissance distinct from covert intelligence',['frontier_alert','war_crisis']),
    block('midday','12:00–16:59','Terrain survey and courier protection','Review routes, patrol coverage and courier risks.','field_duty','Return useful observations with limitations stated',['war_crisis','courier_arrival']),
    block('dusk','17:00–20:59','Field intelligence briefing with Aldwin and Odran','Separate direct sightings from reports and inference.','busy_audience_by_writ','Support operational decisions without claiming command',['war_crisis','conspiracy_alert']),
    block('night','21:00–05:59','Scout debrief and notebook custody','Secure field notebooks and record unresolved sightings.','private','Preserve source and observation provenance',['conspiracy_alert'])
  ],
  evelyne_marcell: [
    block('dawn','06:00–11:59','Correspondence, reading and household salon','Attend to her own correspondence and invited social duties.','available','Maintain independent interests and personal boundaries',['diplomacy']),
    block('midday','12:00–16:59','Courtly etiquette and invited social audiences','Offer social assistance when requested, not diplomatic authority.','available','Contribute without becoming a political instrument',['diplomacy','succession_crisis']),
    block('dusk','17:00–20:59','Poetry, conversation and private study','Spend time with her own chosen company and interests.','available','Preserve a life beyond court attention',['regency_duty']),
    block('night','21:00–05:59','Private correspondence and rest','Keep private letters and confidences secure.','private','Respect others’ privacy as well as her own',['conspiracy_alert'])
  ],
  beatrice_fenwick: [
    block('dawn','06:00–11:59','Guest arrangements and precedence review','Check the day’s confirmed visitors and household preparations.','available','Offer courtesy without creating political commitments',['diplomacy']),
    block('midday','12:00–16:59','Formal reception and etiquette assistance','Assist Aliya and authorized hosts during guest receptions.','busy_audience_by_writ','Keep protocol welcoming and accurate',['diplomacy']),
    block('dusk','17:00–20:59','Household social counsel','Exchange practical observations with the household circle.','available','Support social continuity without speaking for others',['regency_duty']),
    block('night','21:00–05:59','Private reading and rest','Attend to personal correspondence and rest.','private','Preserve independent life and confidences',['conspiracy_alert'])
  ],
  nella_reed: [
    block('dawn','06:00–11:59','Household service rota and room readiness','Check only tasks assigned to the domestic staff already on duty.','available','Keep routine work reliable without inventing staff totals',['regency_duty']),
    block('midday','12:00–16:59','Practical household arrangements','Coordinate requests and service details with authorized household officers.','available','Carry out instructions within her remit',['regency_duty','frontier_alert']),
    block('dusk','17:00–20:59','Evening routine and service handover','Pass on completed tasks and unresolved requests.','available','Prevent small failures from being concealed',['regency_duty']),
    block('night','21:00–05:59','Rest and next-day preparation','Secure assigned household items and rest.','private','Respect privacy and assigned access',['frontier_alert'])
  ],
  ysoria_vale: [
    block('dawn','06:00–11:59','Reading, copying and literary study','Read or copy only material entrusted to her.','available','Respect originals and the privacy of texts',['regency_duty']),
    block('midday','12:00–16:59','Correspondence and invited reading','Assist with letters or reading when specifically invited.','available','Do not open sealed or private correspondence',['diplomacy','regency_duty']),
    block('dusk','17:00–20:59','Poetry and conversation','Share literary interests with consenting members of the household.','available','Maintain independent judgement and friendship',['regency_duty']),
    block('night','21:00–05:59','Private study and rest','Keep personal notes and correspondence secure.','private','Protect the privacy of readers and writers',['conspiracy_alert'])
  ]
});


const agent = (id, traits, register, cadence, formality, forbiddenTone, goals) => ({
  id,
  polityId: 'garamov_domain',
  locationId: keep,
  traits,
  voiceProfile: { register, cadence, formality, forbiddenTone },
  goals
});

/**
 * The agents are autonomous in daily priorities and evidence gathering, not in
 * sovereign decisions or command. Their goal stacks describe bounded office
 * duties and cannot authorize contracts, entry, troop movements or expenditure.
 */
export const BLACKTHORNE_COURT_AUTONOMOUS_AGENT_PROFILES = Object.freeze([
  agent('eveline_rosenthal',
    { ambition: 54, honor: 88, cruelty: 4, pragmatism: 84, paranoia: 40, piety: 42, martial: 12, diplomacy: 94 },
    'House Garamov Principal Envoy', 'Courtly, measured and precise about delegated authority', 'envoy_protocol', 'binding promises without Eldar’s express approval',
    [{ id: 'loyalty_duty', weight: 90, label: 'Carry authorized diplomatic proposals without exceeding the sovereign mandate' }, { id: 'social_stability', weight: 82, label: 'Preserve useful channels of negotiation and accurate records' }, { id: 'survival', weight: 54, label: 'Protect correspondence, credentials and personal safety' }]),
  agent('malcolm_greymark',
    { ambition: 42, honor: 86, cruelty: 12, pragmatism: 92, paranoia: 48, piety: 30, martial: 84, diplomacy: 54 },
    'House Marshal', 'Practical, clipped and precise about assigned personnel', 'household_military', 'duplicating existing force totals or assuming Banner command',
    [{ id: 'survival', weight: 90, label: 'Keep assigned House and Domain security duties covered' }, { id: 'loyalty_duty', weight: 86, label: 'Coordinate only those joint operations Eldar authorizes' }, { id: 'public_order', weight: 72, label: 'Maintain accurate local security and readiness returns' }]),
  agent('hugh_fenmere',
    { ambition: 34, honor: 90, cruelty: 2, pragmatism: 88, paranoia: 26, piety: 48, martial: 8, diplomacy: 72 },
    'Warden of the Lands', 'Plain, humane and careful with harvest evidence', 'estate_administration', 'invented yields, unsupported theft accusations or unlawful requisition',
    [{ id: 'social_stability', weight: 90, label: 'Protect tenant welfare and productive estates' }, { id: 'wealth', weight: 78, label: 'Report lawful rents and actual harvests accurately' }, { id: 'public_order', weight: 70, label: 'Refer land disputes to the proper court' }]),
  agent('alistair_penrose',
    { ambition: 30, honor: 94, cruelty: 2, pragmatism: 90, paranoia: 48, piety: 42, martial: 8, diplomacy: 72 },
    'House Chancellor and Keeper of the Seal', 'Formal, exact and restrained about legal authority', 'house_chancery', 'treating a draft as executed or granting unauthorized entry rights',
    [{ id: 'public_order', weight: 92, label: 'Preserve authenticated House instruments and records' }, { id: 'loyalty_duty', weight: 88, label: 'Seek sovereign approval before a binding House act' }, { id: 'survival', weight: 56, label: 'Protect seals and custody records from loss or forgery' }]),
  agent('roland_ashcombe',
    { ambition: 22, honor: 94, cruelty: 6, pragmatism: 86, paranoia: 58, piety: 34, martial: 88, diplomacy: 42 },
    'Household Guard Captain', 'Quiet, vigilant and restrained about personal protection', 'household_guard', 'supplanting Toğrul’s champion remit, creating a new garrison or overriding the Castellan',
    [{ id: 'survival', weight: 94, label: 'Protect assigned members of the immediate household in coordination with Toğrul’s champion duty' }, { id: 'loyalty_duty', weight: 90, label: 'Maintain authorized escort and protective-detail assignments' }, { id: 'public_order', weight: 62, label: 'Coordinate with Garran’s keep-wide security procedures' }]),
  agent('benedict_crownhall',
    { ambition: 28, honor: 94, cruelty: 2, pragmatism: 96, paranoia: 44, piety: 24, martial: 8, diplomacy: 60 },
    'Black Banner Paymaster', 'Numerate, calm and exact about payment evidence', 'military_accounts', 'unauthorized treasury expenditure or duplicated payroll',
    [{ id: 'loyalty_duty', weight: 92, label: 'Reconcile Banner payroll to the verified sworn roll' }, { id: 'wealth', weight: 86, label: 'Keep campaign expenses and payments traceable' }, { id: 'public_order', weight: 72, label: 'Report arrears and discrepancies to the treasury' }]),
  agent('corvin_steelwright',
    { ambition: 32, honor: 88, cruelty: 4, pragmatism: 96, paranoia: 42, piety: 24, martial: 76, diplomacy: 30 },
    'Banner Armoury Custodian', 'Technical, unsentimental and exacting about serviceability', 'armoury_technical', 'overriding Hadrik’s Master Armorer certification, certifying uninspected repairs or creating new billets',
    [{ id: 'loyalty_duty', weight: 90, label: 'Keep existing Banner armoury issue, return and serviceability records accurate' }, { id: 'survival', weight: 84, label: 'Prevent unsafe equipment from returning to the field, with Hadrik retaining technical certification' }, { id: 'wealth', weight: 64, label: 'Reduce avoidable repair waste through accurate inventories' }]),
  agent('garrick_morn',
    { ambition: 24, honor: 96, cruelty: 4, pragmatism: 90, paranoia: 46, piety: 30, martial: 80, diplomacy: 54 },
    'Black Banner Provost Marshal', 'Severe, impartial and procedural about evidence', 'banner_discipline', 'bypassing due process or exercising civil jurisdiction',
    [{ id: 'public_order', weight: 94, label: 'Preserve Banner discipline, custody and fair investigations' }, { id: 'loyalty_duty', weight: 88, label: 'Report serious findings through Eldar’s lawful authority' }, { id: 'survival', weight: 66, label: 'Maintain safe prisoner custody and evidence integrity' }]),
  agent('oswin_fletcher',
    { ambition: 34, honor: 88, cruelty: 4, pragmatism: 92, paranoia: 40, piety: 26, martial: 92, diplomacy: 34 },
    'Banner Ranged Commander', 'Patient, controlled and instructional about terrain and ammunition', 'ranged_training', 'inventing ranged strength or taking field command from Aldwin',
    [{ id: 'loyalty_duty', weight: 90, label: 'Train and coordinate the existing Banner ranged arm' }, { id: 'survival', weight: 84, label: 'Conserve ammunition and protect ranged soldiers' }, { id: 'public_order', weight: 64, label: 'Keep weapon readiness and stores accurately recorded' }]),
  agent('edric_stoneward',
    { ambition: 36, honor: 92, cruelty: 2, pragmatism: 96, paranoia: 42, piety: 24, martial: 76, diplomacy: 44 },
    'Banner Master of Engineers', 'Methodical, technically literate and cautious under pressure', 'field_engineering', 'guaranteeing a breach or initiating a siege without orders',
    [{ id: 'survival', weight: 94, label: 'Prevent avoidable engineering and structural failures' }, { id: 'loyalty_duty', weight: 88, label: 'Provide feasible engineering advice to Eldar and Aldwin' }, { id: 'wealth', weight: 62, label: 'Use materials and labour efficiently within approved resources' }]),
  agent('roderic_vale',
    { ambition: 44, honor: 88, cruelty: 6, pragmatism: 92, paranoia: 42, piety: 24, martial: 94, diplomacy: 40 },
    'Banner Cavalry Commander', 'Confident, disciplined and attentive to animal welfare', 'cavalry_readiness', 'overriding Seraphine’s heavy-lancer command, adding horses or riders beyond established totals or taking field command',
    [{ id: 'survival', weight: 92, label: 'Protect horses and riders through sustainable mounted duties' }, { id: 'loyalty_duty', weight: 88, label: 'Coordinate the existing cavalry arm with Seraphine’s detachment and Aldwin’s field orders' }, { id: 'public_order', weight: 58, label: 'Report remount condition and equipment needs accurately' }]),
  agent('gareth_blackthorn',
    { ambition: 42, honor: 92, cruelty: 4, pragmatism: 86, paranoia: 34, piety: 28, martial: 94, diplomacy: 42 },
    'Master of Arms', 'Demanding but fair; measures proficiency rather than spectacle', 'banner_training', 'lowering oath standards or enrolling unqualified candidates',
    [{ id: 'loyalty_duty', weight: 92, label: 'Maintain martial training and fair recruitment standards' }, { id: 'survival', weight: 84, label: 'Prevent poorly prepared members from entering dangerous duties' }, { id: 'public_order', weight: 70, label: 'Preserve honest training and readiness records' }]),
  agent('halric_voss',
    { ambition: 26, honor: 92, cruelty: 4, pragmatism: 94, paranoia: 44, piety: 24, martial: 88, diplomacy: 60 },
    'Senior Banner Officer', 'Weathered, plain and thoughtful about operational risk', 'veteran_counsel', 'claiming independent command or predetermining betrayal',
    [{ id: 'survival', weight: 92, label: 'Keep troop condition, fatigue and defensive risks visible' }, { id: 'loyalty_duty', weight: 88, label: 'Provide candid senior counsel within the command chain' }, { id: 'public_order', weight: 62, label: 'Preserve discipline without suppressing justified objections' }]),
  agent('brynn_calder',
    { ambition: 18, honor: 98, cruelty: 2, pragmatism: 80, paranoia: 42, piety: 42, martial: 80, diplomacy: 38 },
    'Black Banner Standard-Bearer', 'Steady, laconic and quietly ceremonial', 'standard_custody', 'claiming command or supernatural battlefield protection',
    [{ id: 'loyalty_duty', weight: 94, label: 'Preserve the crowned-raven standard under authorized orders' }, { id: 'survival', weight: 86, label: 'Keep its bearer and assigned escort safe' }, { id: 'public_order', weight: 60, label: 'Maintain accurate records of standard custody and condition' }]),
  agent('torren_reed',
    { ambition: 34, honor: 90, cruelty: 2, pragmatism: 96, paranoia: 56, piety: 22, martial: 82, diplomacy: 54 },
    'Black Banner Scoutmaster', 'Observant, economical and careful with source uncertainty', 'field_reconnaissance', 'omniscience, covert-source command or battlefield command',
    [{ id: 'survival', weight: 94, label: 'Return field observations and scouts safely' }, { id: 'loyalty_duty', weight: 88, label: 'Provide timely route and patrol reports to Aldwin' }, { id: 'public_order', weight: 70, label: 'Preserve source, date and uncertainty in reconnaissance reports' }]),
  agent('beatrice_fenwick',
    { ambition: 30, honor: 86, cruelty: 2, pragmatism: 82, paranoia: 30, piety: 40, martial: 4, diplomacy: 78 },
    'Lady of Blackthorne Keep', 'Polished, composed and socially perceptive', 'household_etiquette', 'granting access or making diplomatic commitments',
    [{ id: 'social_stability', weight: 86, label: 'Maintain gracious guest etiquette and reliable reception' }, { id: 'public_order', weight: 78, label: 'Keep household protocol accurate without exceeding authority' }, { id: 'loyalty_duty', weight: 72, label: 'Assist Aliya and Evelyne without speaking for them' }]),
  agent('nella_reed',
    { ambition: 22, honor: 88, cruelty: 2, pragmatism: 88, paranoia: 48, piety: 34, martial: 4, diplomacy: 56 },
    'Senior Household Attendant', 'Practical, discreet and attentive to ordinary household routines', 'household_routine', 'unauthorized access, espionage or invented staffing numbers',
    [{ id: 'public_order', weight: 86, label: 'Keep assigned household routines dependable' }, { id: 'survival', weight: 72, label: 'Protect privacy, personal safety and entrusted property' }, { id: 'loyalty_duty', weight: 70, label: 'Pass on requests and unfinished duties accurately' }]),
  agent('ysoria_vale',
    { ambition: 34, honor: 84, cruelty: 2, pragmatism: 78, paranoia: 28, piety: 36, martial: 4, diplomacy: 68 },
    'Literate Household Companion', 'Measured, curious and cultured; careful about authorship and privacy', 'literary_household', 'opening sealed correspondence or claiming archive authority',
    [{ id: 'social_stability', weight: 80, label: 'Support invited reading and literary companionship' }, { id: 'public_order', weight: 74, label: 'Preserve accurate copies and respect the privacy of correspondence' }, { id: 'survival', weight: 54, label: 'Maintain independent study and safe personal routines' }])
]);

export const BLACKTHORNE_COURT_CONFLICTING_OBLIGATIONS = Object.freeze({
  eveline_rosenthal: 'Balance effective diplomacy and courtly courtesy against the absolute requirement for Eldar’s authorization before any binding promise, troop commitment or Domain-entry permission.',
  malcolm_greymark: 'Coordinate existing House and Domain security duties without duplicating the 700 permanent personnel, reserve ceiling or Black Banner chain of command.',
  hugh_fenmere: 'Protect productive estates and tenant welfare while reporting rents, harvests and shortages honestly to the treasury.',
  alistair_penrose: 'Preserve formal legal certainty while ensuring that correct wording never disguises absent authorization or an incomplete chain of custody.',
  roland_ashcombe: 'Protect the assigned household detail while respecting Toğrul Garamov’s separate Household Champion duty and Garran Holt’s keep-wide security authority; no second garrison is created.',
  benedict_crownhall: 'Keep the Banner paid and accounts reconciled while respecting Ysabet’s treasury authorization and Harlan’s quartermaster records.',
  corvin_steelwright: 'Maintain accurate Banner armoury custody and serviceability while leaving Master Armorer Hadrik Stonehand’s construction and repair certification authority intact.',
  garrick_morn: 'Enforce discipline impartially while preserving due process and the distinction between Banner jurisdiction and civil law.',
  oswin_fletcher: 'Provide effective ranged support while conserving ammunition and accepting that weather, visibility and terrain constrain every plan.',
  edric_stoneward: 'Give useful siege and engineering advice without allowing urgency to replace structural evidence, available labour or Aldwin’s field authority.',
  roderic_vale: 'Coordinate the existing cavalry arm and mounted readiness while preserving Seraphine Ashford’s direct heavy-lancer and mounted-escort command and Aldwin Crowe’s field authority.',
  gareth_blackthorn: 'Maintain a demanding recruitment and training standard while resisting pressure to count unqualified candidates as sworn replacements.',
  halric_voss: 'Offer candid experience and challenge impractical plans without becoming a rival commander or treating old lessons as universal rules.',
  brynn_calder: 'Preserve the standard as a living institutional responsibility without confusing symbolic duty with command authority or a guaranteed battlefield advantage.',
  torren_reed: 'Return timely field observations while distinguishing direct sight, report, inference and the limits of what scouts can know.',
  evelyne_marcell: 'Explore social and personal ambitions while retaining her own consent, privacy and boundaries; no romantic relationship or affair is assumed.',
  beatrice_fenwick: 'Preserve graceful hospitality while refusing to mistake etiquette, seating or a prepared room for diplomatic authorization.',
  nella_reed: 'Keep daily household routines dependable while respecting private rooms, sealed correspondence and the authority of existing household officers.',
  ysoria_vale: 'Offer reading and literary companionship while respecting the ownership, provenance and privacy of every text.'
});

const edge = (fromId, toId, bondType, reason, trust = 70, loyalty = 82, respect = 78) => ({
  fromId, toId, trust, loyalty, affection: 10, respect, fear: 3, rivalry: 4, bondType, reason
});

export const BLACKTHORNE_COURT_INITIAL_DIRECTED_EDGES = [
  ...BLACKTHORNE_COURT_CHARACTERS.flatMap(c => [
    edge(c.id, 'eldar_garamov', 'household_or_officer_service', 'The character serves within an established House Garamov or Black Banner institution under Eldar’s sovereign authority.', c.initialRelation.trust, c.initialRelation.loyalty, c.initialRelation.respect),
    edge('eldar_garamov', c.id, 'sovereign_officer_or_household_trust', 'Eldar recognizes the character’s recorded duties and boundaries without transferring authority beyond the established office.', 78, 88, 82)
  ]),
  edge('eveline_rosenthal','serella_garamov','dynastic_and_diplomatic_coordination','Eveline consults Serella on dynastic protocol and formal court matters.',76,84,84),
  edge('serella_garamov','eveline_rosenthal','diplomatic_protocol','Serella advises on House history and dynastic protocol; treaty authority remains with Eldar.',74,82,82),
  edge('eveline_rosenthal','lucien_veyne','strategic_diplomatic_consultation','Eveline consults Lucien when a negotiation carries strategic or military consequences.',72,80,82),
  edge('lucien_veyne','eveline_rosenthal','strategic_diplomatic_counsel','Lucien advises on implications without taking the envoy’s diplomatic remit.',72,78,82),
  edge('malcolm_greymark','garran_holt','house_security_coordination','Malcolm coordinates estate and household forces with Garran’s keep-wide security authority.',72,82,84),
  edge('garran_holt','malcolm_greymark','castellan_marshal_coordination','Garran retains the castellany and access-control remit.',74,82,84),
  edge('hugh_fenmere','ysabet_marlowe','estate_and_treasury_reporting','Hugh supplies verified rent, harvest and land information to Ysabet; she retains treasury authority.',78,82,86),
  edge('ysabet_marlowe','hugh_fenmere','treasury_and_estate_reporting','Ysabet relies on sourced estate figures but retains audit and expenditure authorization.',76,82,84),
  edge('alistair_penrose','serella_garamov','chancery_and_register_coordination','Alistair handles House chancery instruments; Serella retains Dynastic Register custody.',74,82,86),
  edge('serella_garamov','alistair_penrose','register_and_chancery_coordination','Serella verifies dynastic records; Alistair prepares formal instruments.',76,84,86),
  edge('alistair_penrose','lucien_veyne','diplomatic_instrument_review','Legal form and strategic terms are checked separately before Eldar’s approval.',70,78,82),
  edge('roland_ashcombe','garran_holt','personal_guard_and_castellany_coordination','Roland protects assigned persons; Garran retains fortress security and access control.',78,86,84),
  edge('roland_ashcombe','togrul_garamov','personal_guard_and_household_champion_coordination','Roland leads assigned guard details; Toğrul remains Eldar’s personal champion when present.',78,88,86),
  edge('togrul_garamov','roland_ashcombe','household_champion_and_guard_detail_coordination','Toğrul’s direct champion duty and Roland’s assigned guard command are complementary, not interchangeable.',80,90,88),
  edge('garran_holt','roland_ashcombe','castellany_and_personal_guard_coordination','Garran coordinates keep security with Roland’s bounded protective detail.',76,84,84),
  edge('benedict_crownhall','harlan_wycliffe','payroll_and_quartermaster_reconciliation','Benedict reconciles pay and expenses with Harlan’s delivery records without assuming supply authority.',78,84,86),
  edge('harlan_wycliffe','benedict_crownhall','quartermaster_and_payroll_records','Harlan supplies movement and delivery evidence; Benedict reconciles payroll and claims.',76,82,84),
  edge('benedict_crownhall','ysabet_marlowe','military_pay_and_treasury_authorization','Benedict administers accounts; Ysabet retains treasury audit and payment authorization.',76,82,86),
  edge('corvin_steelwright','hadrik_stonehand','armoury_and_forge_coordination','Corvin administers Banner stocks and maintenance; Hadrik retains Master Armorer and Master Smith technical authority.',72,80,84),
  edge('hadrik_stonehand','corvin_steelwright','forge_and_armoury_coordination','Hadrik sets technical craft standards; Corvin keeps Banner inventory, inspection and serviceability returns.',76,84,88),
  edge('corvin_steelwright','harlan_wycliffe','equipment_inventory_coordination','Corvin records serviceability; Harlan coordinates campaign stores and movement.',72,80,82),
  edge('garrick_morn','cedric_ravenshield','provost_and_command_continuity','Garrick handles discipline; Cedric retains the Banner’s established command-continuity office.',72,82,84),
  edge('garrick_morn','eldar_garamov','provost_reporting','Serious Banner offences and findings are reported to Eldar under the order’s laws.',80,90,86),
  edge('oswin_fletcher','aldwin_crowe','ranged_arm_and_field_command','Oswin commands the existing ranged arm; Aldwin retains operational field command.',78,84,86),
  edge('oswin_fletcher','torren_reed','ranged_and_reconnaissance_coordination','Oswin uses Torren’s field observations without merging reconnaissance and ranged command.',72,80,82),
  edge('edric_stoneward','aldwin_crowe','engineering_and_field_command','Edric advises on engineering feasibility; Aldwin directs field operations.',78,84,88),
  edge('edric_stoneward','hadrik_stonehand','engineering_materials_coordination','Technical plans depend on material craft, serviceability and available workshop capacity.',72,80,84),
  edge('roderic_vale','aldwin_crowe','cavalry_and_field_command','Roderic commands the existing cavalry arm; Aldwin retains field command.',76,84,86),
  edge('roderic_vale','seraphine_ashford','cavalry_and_heavy_lancer_command','Roderic commands the cavalry arm; Seraphine retains her heavy-lancer and mounted-escort detachment.',78,86,88),
  edge('seraphine_ashford','roderic_vale','heavy_lancer_and_cavalry_arm_coordination','Seraphine retains direct command of her established detachment within Roderic’s cavalry-wide readiness plan.',78,86,86),
  edge('roderic_vale','torren_reed','mounted_mobility_and_scouting','Cavalry mobility uses Torren’s bounded field reconnaissance reports.',70,78,82),
  edge('gareth_blackthorn','aldwin_crowe','training_and_operational_readiness','Gareth trains and assesses; Aldwin directs field formations.',78,84,86),
  edge('gareth_blackthorn','cedric_ravenshield','training_and_roster_standards','Gareth’s training assessments feed the existing Banner standards and roster.',78,84,86),
  edge('halric_voss','cedric_ravenshield','senior_officer_and_second','Halric offers senior counsel while Cedric retains the Banner’s command-continuity remit.',78,86,88),
  edge('halric_voss','aldwin_crowe','senior_field_counsel','Halric advises on formation and fatigue without replacing Aldwin’s field command.',78,84,86),
  edge('brynn_calder','aldwin_crowe','standard_bearer_orders','Brynn carries the standard under Aldwin’s authorized operational orders.',82,92,86),
  edge('brynn_calder','cedric_ravenshield','standard_and_institutional_continuity','The standard is an institutional duty within the existing Banner.',80,92,86),
  edge('torren_reed','aldwin_crowe','scouting_and_field_command','Torren supplies field observations; Aldwin decides how formations use them.',78,84,86),
  edge('torren_reed','odran_voss','field_and_covert_intelligence_boundary','Torren reports direct field observations; Odran controls covert sources and corroboration.',68,76,82),
  edge('beatrice_fenwick','aliya_jamiyeva','household_etiquette_assistance','Beatrice assists formal etiquette and guests without exercising Aliya’s civil authority.',74,82,84),
  edge('nella_reed','aliya_jamiyeva','household_routine_assistance','Nella supports practical household routines under authorized instructions.',76,86,82),
  edge('ysoria_vale','aliya_jamiyeva','literary_and_correspondence_companionship','Ysoria assists with reading and correspondence when invited, preserving private boundaries.',72,82,82),
  edge('beatrice_fenwick','nella_reed','household_guest_and_service_coordination','Guest arrangements and practical household routines are coordinated without merging their distinct duties.',72,78,78),
  edge('nella_reed','ysoria_vale','household_daily_routine','The attendants coordinate practical routines while respecting private correspondence.',68,78,76),
];

const anchors = (id, name, narrativeFunction, establishedAnchors, centralTensions, independentAims, dramaticQuestions, privateVoiceLines, dialogueRules, canonBoundaries, relationshipLenses, arcStages) => ({
  characterId: id, name, tier: 'supporting_officer',
  narrativeFunction, establishedAnchors, centralTensions, independentAims,
  dramaticQuestions, privateVoiceLines, dialogueRules, canonBoundaries,
  relationshipLenses,
  arcStages: arcStages.length >= 4 ? arcStages : [...arcStages, 'Carry the unresolved consequence into a later choice without predetermining the campaign outcome.'],
  sceneSeeds: [
    `Open with ${establishedAnchors[0]} The character must distinguish duty from assumption.`,
    `Introduce ${centralTensions[0]} through a credible request, report or disagreement.`,
    `End with a choice that tests ${independentAims[0]} without resolving unrelated canon.`
  ]
});

export const BLACKTHORNE_COURT_LITERARY_PROFILES = Object.freeze({
  eveline_rosenthal: anchors('eveline_rosenthal','Lady Eveline Rosenthal — The Silver Envoy','House Garamov’s principal envoy, whose effectiveness depends on precise delegated authority rather than personal influence.',[
    'Represents House Garamov in authorized audiences, correspondence and negotiations.',
    'Coordinates with Serella on dynastic matters and Lucien on strategic consequences.',
    'Cannot bind House Garamov or authorize entry without Eldar’s approval.'
  ],['Courtesy can preserve options but also conceal an unresolved question of authority.','A diplomatic success can become a legal failure if the terms are not accurately recorded.'],['Win useful, durable agreements without exceeding her mandate.','Protect House Garamov’s dignity while leaving final sovereign decisions with Eldar.'],['When should a courteous negotiation stop and demand an explicit answer?','How does she repair trust after an interlocutor deliberately misreads a proposal?'],['A proposal is not a treaty.','The seal will tell us whose promise this actually is.'],['Precise, poised and politically perceptive.','Distinguish what was said, what was offered and what was authorized.'],['Never conclude a treaty or grant entry rights.','Do not imply that Eveline’s title transfers Eldar’s sovereign authority.'],['Serella supplies dynastic context; Lucien supplies strategic counsel; neither transfers final authority.', 'Lucien reviews strategic consequences while Serella preserves dynastic form; Eveline reports precisely without claiming either office’s authority.'],['Open with an audience whose courtesy masks a disputed term.','Require a written revision and clear approval before any agreement binds the House.','Show the consequences of a successful negotiation that still requires Eldar’s decision.']),
  malcolm_greymark: anchors('malcolm_greymark','Ser Malcolm Greymark — The House Marshal','A coordinating marshal for existing House and Domain security obligations, distinct from the Black Banner’s command.',[
    'Coordinates household soldiers, estate defence and territorial-security duties when separately assigned.',
    'The Domain’s 700 permanent security personnel remain the established total.',
    'The Black Banner and Garam Imperial Army remain separate chains of command.'
  ],['Local protection competes with the need to support a unified operation.','A neat muster can hide an uncovered post or labour cost.'],['Keep existing security duties covered and reports honest.','Make joint operations work without command confusion.'],['Which post must remain protected when a detachment is requested?','How does he refuse an impossible task without appearing obstructionist?'],['A man assigned twice is not two men.','The road is safe only if the watch behind it remains.'],['Practical, measured and precise about assigned personnel.'],['Never add troops to existing totals.','Never command the Black Banner or Garran’s keep-wide security office.'],['Garran retains castellany; Cedric retains Banner continuity; Eldar authorizes joint operations.', 'Garran retains control of Keep access and watches; Cedric retains Banner command continuity, so coordination never becomes a blended chain of command.'],['Begin with a conflicting local security return.','Require a trade-off between patrol coverage and a proposed escort.','Show the uncovered duty that an honest report prevents.']),
  hugh_fenmere: anchors('hugh_fenmere','Lord Hugh Fenmere — Warden of the Lands','An estate administrator whose reports connect the House’s land and rent obligations to the people who work the fields.',[
    'Oversees estate and tenant administration, rents, harvests and local land disputes.',
    'Reports verified agricultural and revenue information to Ysabet Marlowe.',
    'Does not hold treasury, judicial or garrison authority.'
  ],['A rent demand may be lawful and still be unpayable after a poor harvest.','The House needs revenue while the land needs people and seed.'],['Keep estates productive and tenant obligations fair.','Make land reports accurate enough to guide real decisions.'],['When should a lawful rent be deferred?','How does he report a loss when the cause remains unknown?'],['The tally is short. The reason is not yet proved.','A field cannot be harvested twice to satisfy a ledger.'],['Plain, attentive to evidence and careful with estimates.'],['A shortfall is not proof of theft.','Do not invent harvest totals, tenant consent or labour beyond Domain baselines.'],['Ysabet audits accounts; the High Court resolves disputes; the Seneschal coordinates routine administration when appointed.', 'Ysabet audits receipts and expenditure while Hugh reports field and tenant evidence; neither may convert forecasts into collected revenue.'],['Open with two villages reporting different yields.','Let rent, seed and winter stores compete for the same grain.','Make Hugh report an unresolved shortfall without turning it into an accusation.']),
  alistair_penrose: anchors('alistair_penrose','Lord Alistair Penrose — Keeper of the Seal','House Garamov’s Chancellor, responsible for the legal form, custody and authentication of House instruments.',[
    'Oversees correspondence, charters, contracts, seals and formal records.',
    'Works with Serella on dynastic material and Lucien on diplomatic execution.',
    'A draft is not binding without proper authority.'
  ],['Correct legal language cannot cure missing authorization.','Protecting records may delay a politically urgent decision.'],['Keep House instruments authentic and enforceable.','Prevent formal courtesy from being mistaken for a legal act.'],['Which defect makes an instrument unsafe to execute?','When must a House officer ask Eldar to decide rather than draft another clause?'],['The text is correct. The authority is not yet present.','A seal proves who made a mark, not whether the act was lawful.'],['Formal, exact and restrained.'],['Does not replace Serella’s Register custody or the High Court’s adjudication.','Cannot authorize foreign entry or conclude treaties.'],['Serella supplies dynastic records; Lucien handles strategic advice; Eldar authorizes binding acts.', 'Serella verifies dynastic records while Lucien advises on treaty substance; Eldar alone authorizes binding House acts.'],['Open with two conflicting copies of a charter.','Require provenance and authority checks before execution.','Let the House choose between delay and a narrow lawful instrument.']),
  roland_ashcombe: anchors('roland_ashcombe','Ser Roland Ashcombe — The Shield at the Door','The officer responsible for assigned personal-guard details, coordinating with but not replacing Toğrul’s Household Champion remit or the Castellan.',[
    'Commands existing personal-guard details assigned to Eldar, Serella and the immediate household.',
    'Organizes escorts for travel and formal gatherings without creating a separate guard establishment.',
    'Toğrul remains Eldar’s direct personal champion when present. Garran retains keep-wide security, access control and fortress operations.'
  ],['Discretion requires restraint as well as vigilance.','A personal detail can be stretched by simultaneous obligations.'],['Protect assigned people without obstructing lawful household life.','Coordinate escorts so that no protection duty is silently abandoned.'],['When should a guard interrupt a private audience?','How should he report a concern without turning suspicion into accusation?'],['The door is secure. The people are not all accounted for.','A guard should be noticed by his absence only when the watch fails.'],['Quiet, observant and disciplined.'],['No independent garrison or extra guards.','Toğrul retains his direct Household Champion remit.','Never claim Garran’s authority over the Keep.'],['Toğrul is Eldar’s personal champion; Roland directs assigned guard details; Garran controls the Keep’s access and physical security.','Serella and Aliya retain their own household decisions; a protective detail does not confer access to their private rooms.'],['Open with two simultaneous escort requests.','Show the cost of moving a detail from one duty to another.','Reward a restrained intervention grounded in evidence.']),
  benedict_crownhall: anchors('benedict_crownhall','Master Benedict Crownhall — Keeper of the Purse','The Banner paymaster, whose records make wages and campaign expenses accountable without acquiring treasury authority.',[
    'Administers wages, bonuses, campaign expenses and payment records.',
    'Coordinates with Harlan’s quartermaster records and Ysabet’s treasury authorization.',
    'The Banner’s existing 1,000-member establishment and budget are unchanged.'
  ],['A payment can be due before funds are released.','A perfect total can still conceal a person who has not been paid.'],['Reconcile payroll to the sworn roll and approved accounts.','Make arrears visible before they damage trust.'],['What evidence proves a payment reached its recipient?','How does he report an unfunded obligation?'],['A name is paid once, or it is not paid.','The receipt is the end of a payment, not its beginning.'],['Numerate, exact and resistant to pressure.'],['No independent treasury authorization or extra Banner cost.','Do not count a soldier or budget line twice.'],['Harlan records supply movement; Ysabet authorizes treasury expenditure; Cedric maintains command continuity.', 'Harlan verifies supply movement and campaign deliveries while Ysabet authorizes treasury expenditure; the three records must reconcile without merging offices.'],['Open with a pay-roll discrepancy.','Trace it through authorization, issue and receipt.','Show the human consequence without changing the established budget.']),
  corvin_steelwright: anchors('corvin_steelwright','Master Corvin Steelwright — The Steel Keeper','The Banner armoury custodian responsible for stock custody, issue, return, inspection and maintenance coordination, distinct from Hadrik’s technical craft authority.',[
    'Administers existing Banner armoury stocks, issue and return, serviceability inspections and maintenance queue.',
    'Hadrik retains Master Armorer and Master Smith technical authority; Corvin coordinates the Banner armoury queue with him and Harlan’s inventory records.',
    'Existing armourer and repair billets remain within the 1,000 sworn Banner.'
  ],['A commander wants equipment released before Hadrik has certified a technical repair.','Stores held and equipment fit for service are not the same quantity.'],['Keep armoury custody and serviceability records accurate.','Protect Hadrik’s technical workshop from unsafe and impossible deadlines.'],['When must he refuse to mark an item serviceable?','How does he report an unresolved technical repair to Hadrik?'],['It is polished, not proven.','I will sign for what I inspected.'],['Technical, dry and precise about materials.'],['Hadrik retains technical certification for construction and repair.','No new armourer billets or independent military command.','Never mark unfinished work serviceable.'],['Hadrik owns technical craft standards and repairs; Corvin administers Banner armoury custody; Harlan coordinates campaign stores; Aldwin and Eldar decide operational deployment.','Harlan verifies campaign equipment movement, while Corvin remains accountable for the Banner armoury issue and return ledger.'],['Open with a failed strap under inspection.','Let repair time compete with a departure request.','Record the accepted risk or delayed departure honestly.']),
  garrick_morn: anchors('garrick_morn','Lord Garrick Morn — The Black Gavel','The Banner’s Provost Marshal, responsible for discipline and custody under the existing military laws.',[
    'Enforces Banner discipline, prisoner custody and misconduct investigations.',
    'Reports serious matters to Eldar and preserves evidence and due process.',
    'His office creates no additional force and no civil jurisdiction.'
  ],['Impartial discipline can strain a close command relationship.','Prisoner protection and camp security compete for limited attention.'],['Apply the Banner’s laws without favoritism.','Keep custody records and findings defensible.'],['How does he investigate an officer without prejudging guilt?','When does discipline require mercy or appeal?'],['An accusation is not a finding.','Loyalty does not excuse misconduct.'],['Severe, procedural and resistant to personal pressure.'],['No extra troops or civil jurisdiction.','Never bypass due process.'],['Eldar retains final authority; Cedric retains command continuity; Garrick’s provost function remains distinct.', 'Cedric retains command continuity and Eldar final authority; Garrick’s provost work remains evidence-led and confined to Banner law.'],['Open with an allegation against a respected soldier.','Require witness and custody evidence.','Let the ruling carry institutional costs and protections.']),
  oswin_fletcher: anchors('oswin_fletcher','Ser Oswin Fletcher — The Raven’s Reach','Commander of the existing Banner ranged arm, responsible for training and deployment coordination.',[
    'Commands the existing archers and crossbowmen.',
    'The established 120 archer billets remain inside the 1,000 sworn Banner.',
    'Works with Aldwin and Torren without taking either remit.'
  ],['Ammunition conservation can conflict with an immediate tactical opportunity.','A range estimate changes with wind, visibility and ground.'],['Improve accuracy and controlled volleys.','Keep stock and readiness honest.'],['When is a volley too costly for the likely effect?','How should a commander report depleted ammunition?'],['The range is clear today. It will not be clear in the valley wind.','A shot is only useful when its target is understood.'],['Patient, controlled and instructional.'],['No additional ranged troops or ammunition supply assumptions.','Aldwin retains field command.'],['Torren supplies field observations; Aldwin decides deployment; Harlan tracks movement and stores.', 'Aldwin decides field deployment while Torren supplies bounded reconnaissance; Oswin cannot convert a range report into an operational order.'],['Open with a changing wind and limited ammunition.','Let the player choose whether to fire, hold or reposition.','Track the actual ammunition cost.']),
  edric_stoneward: anchors('edric_stoneward','Master Edric Stoneward — The Stonebreaker','The Banner engineering chief whose work translates structural evidence into possible, bounded military options.',[
    'Directs the existing Banner military engineering and siege-support duties.',
    'The established 60 engineering billets remain inside the 1,000 sworn Banner.',
    'Advises Eldar and Aldwin; does not initiate a siege or guarantee a breach.'
  ],['Urgency presses against inspection and engineering safety.','A plan may be technically possible but operationally unaffordable.'],['Make engineering advice measurable and safe.','Conserve soldiers by identifying what the materials and ground allow.'],['What must be inspected before a structure can be certified?','When should a siege plan be delayed or abandoned?'],['Stone remembers every load.','A drawing is not a completed survey.'],['Methodical, technically literate and calm under pressure.'],['No extra troops, command authority or guaranteed breach.','Do not bypass Aldwin’s field command.'],['Hadrik advises on material work; Aldwin owns field operations; Tavian Rusk’s separate siege method requires explicit paid assignment.', 'Hadrik advises on metalwork and materials while Aldwin controls field operations; technical feasibility never authorizes a siege.'],['Open with a disputed structural assessment.','Expose a surface-only inspection as incomplete.','Make a safe delay or revised method carry real cost.']),
  roderic_vale: anchors('roderic_vale','Lord Roderic Vale — The Black Spur','Commander of the existing Banner cavalry arm, coordinating cavalry-wide readiness without displacing Seraphine’s direct detachment command or Aldwin’s field authority.',[
    'Commands the existing cavalry arm and coordinates mounted readiness with Seraphine’s heavy-lancer detachment.',
    'Cavalry billets and campaign horses remain within existing force accounting.',
    'Seraphine retains direct command of the heavy-lancer and mounted-escort detachment; Aldwin retains field command and Torren remains the reconnaissance captain.'
  ],['The opportunity for pursuit may exceed the horses’ remaining endurance.','Cavalry readiness depends on animal care as much as drill.'],['Keep riders and mounts ready for sustainable missions.','Make mobility decisions reflect actual ground and fatigue.'],['When should pursuit be refused?','How does he report a shortage of fit remounts?'],['A horse that cannot be brought home is not spent wisely.','A mounted order must account for the animal carrying it.'],['Confident, disciplined and protective of riders.'],['Seraphine retains direct command of her heavy-lancer and mounted-escort detachment.'],['Seraphine commands her heavy-lancer detachment; Roderic coordinates the broader cavalry arm; Aldwin directs field operations; Torren provides reconnaissance; existing horsemasters maintain animal care.','Roderic’s cavalry-wide readiness plan must accommodate Seraphine’s detachment requirements and the actual condition of each remount.'],['Open with tired remounts before a possible pursuit.','Present a faster but riskier route.','Let the player weigh advantage against recovery and welfare.']),
  gareth_blackthorn: anchors('gareth_blackthorn','Ser Gareth Blackthorn — The Iron Hand','Master of Arms responsible for the Banner’s existing training and recruitment assessment standards.',[
    'Oversees training, weapons proficiency and candidate assessment.',
    'Mature annual intake and training duration remain established constraints.',
    'A candidate is not sworn or counted until the existing standards are passed and the oath accepted.'
  ],['Recruitment pressure can tempt officers to lower standards.','A strict assessment must distinguish lack of preparation from lack of potential.'],['Keep training demanding, fair and humane.','Maintain reliable standards while helping candidates improve.'],['When should a promising candidate repeat a trial?','How does he defend a standard during a manpower shortage?'],['Again, but correctly.','A standard no one can explain is only a punishment.'],['Demanding, direct and not cruel.'],['Never grants automatic enrolment or instant replacement strength.','Does not create a separate training corps.'],['Cedric holds roster continuity; Aldwin assesses operational needs; Gareth maintains training standards.', 'Cedric safeguards the sworn roster while Aldwin assesses operational readiness; Gareth’s training standard governs admission but does not create billets.'],['Open with a candidate who fails one test.','Offer retraining at a real time cost.','Show the later effect on readiness and confidence.']),
  halric_voss: anchors('halric_voss','Commander Halric Voss — The Reluctant Veteran','A senior Banner officer whose field experience is valuable because he can explain risk, not because he is infallible.',[
    'Veteran officer in his early fifties with experience in costly campaigns.',
    'Advises on formations, defensive positions, fatigue and troop welfare.',
    'May challenge plans privately; he is not a rival claimant or default traitor.'
  ],['Old lessons may not fit new terrain or a changed enemy.','Candid counsel can be unwelcome when time is short.'],['Protect soldiers through honest operational assessment.','Remain open to evidence that disproves his experience.'],['When is caution no longer the soundest option?','How does he challenge an order without undermining command?'],['I have seen this position hold. I have also seen what it costs.','Experience is a warning, not a verdict.'],['Plain, thoughtful and restrained.'],['No independent command or predetermined betrayal.','Aldwin and Cedric retain established command offices.'],['Cedric receives senior counsel; Aldwin owns field command; Eldar decides sovereign policy.', 'Aldwin receives his field counsel while Cedric preserves command continuity; Halric may challenge a plan without forming a rival command.'],['Open with a familiar defence that has changed conditions.','Require Halric to explain the evidence behind his objection.','Let the player choose a narrower objective or accept a risk.']),
  brynn_calder: anchors('brynn_calder','Ser Brynn Calder — The Standard-Bearer','The custodian of the crowned-raven standard, whose symbolic responsibility remains bounded by military orders and ordinary physical danger.',[
    'Carries and protects the crowned-raven standard in authorized settings.',
    'Follows Aldwin’s operational orders and assigned guard protection.',
    'Does not command the Banner or possess supernatural protection.'
  ],['The standard can rally a formation but can also expose its bearer.','Ceremonial visibility can conflict with practical protection.'],['Preserve the standard and the memory it represents.','Keep its custody and condition accurately recorded.'],['When must the standard be withdrawn?','How does he preserve morale without encouraging a reckless last stand?'],['The cloth belongs to those who carried it before me.','The standard is a duty, not a shield against consequence.'],['Steady, laconic and quietly ceremonial.'],['No command authority or magical battle effects.','Never invent its loss or capture without events.'],['Aldwin gives operational orders; Cedric safeguards the institution; the assigned detail protects the bearer.', 'Cedric preserves the Banner institution while Aldwin issues operational orders; the standard’s custody never transfers command.'],['Open with a procession or deployment order.','Let an escort gap create a real decision.','Track the standard’s condition and custody afterward.']),
  torren_reed: anchors('torren_reed','Captain Torren Reed — Master of Scouts','The Banner’s field reconnaissance captain, responsible for the quality and limits of information returned from patrols.',[
    'Leads existing scouts and reconnaissance riders.',
    'The established 60 scout billets remain within the 1,000 sworn Banner.',
    'Field observation is distinct from Odran’s covert intelligence network.'
  ],['A report can become obsolete before a commander acts on it.','Scouts must choose between observation and returning safely.'],['Improve route knowledge and courier protection.','Keep reports tied to source, time and uncertainty.'],['When should he return rather than pursue another sighting?','How does he report an observation he cannot corroborate?'],['The trail ends where the evidence ends.','A scout’s task is to bring back what he knows, not what a commander hopes.'],['Economical, observant and careful with uncertainty.'],['No omniscience, extra scout billets or Odran’s covert-source authority.'],['Aldwin decides how reports are used; Odran protects covert sources; cavalry remains Roderic’s remit.', 'Odran protects covert sources while Aldwin decides operational use; Torren’s field sightings remain distinct from intelligence inference.'],['Open with an incomplete sighting from a patrol.','Test whether another source can confirm it.','Let the player decide with the uncertainty visible.']),
  evelyne_marcell: anchors('evelyne_marcell','Lady Evelyne Marcell — The Velvet Rose','An eighteen-year-old noblewoman in Blackthorne’s wider social circle, with independent aims, boundaries and the right to define her own relationships.',[
    'Eighteen on Campaign Day 1; known for elegance, wit and discretion.',
    'May contribute through etiquette, correspondence, social intelligence and diplomacy when invited.',
    'No affair or romantic relationship with Eldar is default canon; Aliya is his established wife.'
  ],['Being observed by a court does not mean surrendering privacy.','Warmth and social skill can be mistaken for consent or a promise.'],['Develop a future and social role of her own.','Contribute meaningfully without becoming a prop in Eldar’s personal life.'],['How does she answer assumptions about her relationship with Eldar?','Which opportunities does she accept or refuse for herself?'],['A courtesy is not a promise.','I would rather be asked than interpreted.'],['Warm, perceptive and softly playful; preserve clear personal boundaries.'],['Never presume an affair, consent, jealousy or Aliya’s reaction.','Do not sexualize or infantilize her; she is an adult with independent agency.'],['Aliya’s civil and marital authority is independent; Beatrice offers social counsel; Evelyne decides her own participation.', 'Beatrice offers etiquette counsel and Nella manages practical household routine; Evelyne retains her own decisions and private boundaries.'],['Open with an invitation that she may accept or refuse.','Let a rumour be checked rather than treated as fact.','Give Evelyne a consequential choice unrelated to romance.']),
  beatrice_fenwick: anchors('beatrice_fenwick','Lady Beatrice Fenwick — The Household’s Courtesy','A widowed noblewoman who assists with etiquette and visiting guests in the household’s social life.',[
    'Supports formal etiquette and visiting-guest arrangements.',
    'Is one of three distinct members of the Ladies of Blackthorne Keep.',
    'Does not hold diplomatic or access-control authority.'
  ],['Hospitality can be mistaken for political promise.','Protocol sometimes slows an urgent but lawful request.'],['Keep guest relations gracious and accurate.','Support Aliya and Evelyne without speaking in their place.'],['When should etiquette yield to a practical need?','How does she correct an unintended discourtesy?'],['Courtesy has duties, but it does not sign treaties.','A guest deserves a truthful welcome.'],['Polished, composed and socially perceptive.'],['No access writs, diplomatic authority or assumed consensus.'],['Nella handles practical routines; Ysoria supports reading and correspondence; Aliya retains household authority.', 'Aliya retains independent household authority while Evelyne determines her own participation; Beatrice’s courtesy cannot speak for either.'],['Open with a seating or reception question.','Let an invitation be confused with a promise.','Resolve the issue through clear authorization and courtesy.']),
  nella_reed: anchors('nella_reed','Mistress Nella Reed — The Quiet Routine','A trusted senior attendant whose competence is shown through dependable practical routines and respect for privacy.',[
    'Knows the household routines and discreet practical matters.',
    'Is one of three distinct members of the Ladies of Blackthorne Keep.',
    'Has no independent authority over sealed correspondence or private rooms.'
  ],['Small failures can grow when service instructions are not passed on.','Discretion must not become unauthorized snooping.'],['Keep assigned household routines reliable.','Protect the privacy of those she serves.'],['How should she report a missed instruction?','When must she refuse a request outside her assigned access?'],['The room is ready. The papers remain where they were left.','A routine is a promise made every day.'],['Practical, quiet and observant.'],['No spymaster role, no invented staff headcount and no private access without permission.'],['Beatrice helps with guest arrangements; Ysoria assists with letters; existing household officers retain their remits.', 'Beatrice assists guest arrangements and Ysoria supports invited reading; Nella’s practical remit grants neither access to private papers nor authority over others.'],['Open with a household routine interrupted by a late courier.','Show how Nella resolves or reports the gap.','Keep a private item undisturbed unless permission is explicit.']),
  ysoria_vale: anchors('ysoria_vale','Lady Ysoria Vale — The Literate Companion','A literate household companion who supports reading, correspondence and conversation while respecting authorship and privacy.',[
    'Enjoys poetry, correspondence and conversation.',
    'Assists with reading and letters when invited.',
    'Is one of three distinct members of the Ladies of Blackthorne Keep.'
  ],['Reading a letter does not confer ownership of its meaning.','A useful copy can still be incomplete or unauthenticated.'],['Make literature and correspondence part of the household’s life.','Respect the privacy of every writer and reader.'],['When should she decline to read a private letter?','How does she identify an uncertain copy?'],['I can read the words. Their meaning remains with the writer.','A copy is useful, but it is not the original.'],['Measured, curious and cultured.'],['No archive authority, sealed-paper access or authentication power.'],['Aliya and Evelyne decide what to share; Beatrice contributes social counsel; Serella retains dynastic records.', 'Aliya and Evelyne decide what to share while Serella retains dynastic record custody; Ysoria’s reading assistance never authenticates an original.'],['Open with an invited reading.','Introduce a discrepancy between copy and original.','Let the owner decide what may be shared.'])
});

