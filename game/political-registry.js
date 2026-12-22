/**
 * Module: Continental Dynasties, Noble Houses, Clans, Guilds, Religious Orders & Polity Institutions
 *
 * Pure zero-dependency data & lookup registry.
 * Strictly separates verified canon kinship (`confirmed_canon`) from shared-surname / unresolved ties
 * (`inferred_surname` / `unresolved`) and never invents an 8th empire or modifies the 10+1,015 Story Cards.
 */

export const DYNASTIES_AND_HOUSES = Object.freeze([
  // 1. GARAMOV DOMAIN
  {
    id: 'house_garamov',
    name: 'House Garamov',
    polityId: 'garamov_domain',
    category: 'Sovereign Compact House',
    heraldry: 'Black Warrant & Iron Crown over Basalt Field',
    seatId: 'blackthorne_keep',
    headId: 'eldar_garamov',
    heirId: 'serella_garamov',
    canonStatus: 'confirmed',
    members: ['eldar_garamov', 'aliya_jamiyeva', 'serella_garamov', 'togrul_garamov', 'cassian_garamov', 'darian_garamov'],
    successionRule: 'Second Garamov Compact and Standing Regency Writ (Aliya civil regent); succession via eligible descendants, Serella\'s line, Cassian\'s line, then High Court-confirmed adult dynast.',
    landsSummary: '18,240 km² surveyed Compact Domain; 565.0 km closed frontier (121 pillars, 387 cairns, 31 watch stations); 31,600 residents.',
    wealthTier: 'Sovereign Silver Reserve (38,500 SM reserve; 137,000 SM annual receipts)',
    militaryStrength: '1,000 sworn Black Banner (independent oath to Eldar) + 700 Domain permanent security + 1,200–1,800 reservists',
    allies: ['house_thornwall', 'house_ironholt'],
    rivals: ['house_garam', 'house_valemont', 'veiled_court_circle'],
    marriageAlliances: [{ partnerHouse: 'House Jamiyeva', spouses: ['eldar_garamov', 'aliya_jamiyeva'], status: 'confirmed' }],
    charterNote: 'Restored sovereign jurisdiction inside Garam, formally recognized by the Second Garamov Compact after Crown occupation; not a feudal vassal of Rimegard.'
  },
  {
    id: 'black_banner_brotherhood',
    name: 'The Black Banner',
    polityId: 'garamov_domain',
    category: 'Independent Military Brotherhood',
    heraldry: 'Unadorned Black Standard & Twin Iron Staves',
    seatId: 'blackthorne_keep',
    headId: 'eldar_garamov',
    heirId: 'cedric_ravenshield',
    canonStatus: 'confirmed',
    members: ['eldar_garamov', 'cedric_ravenshield', 'kael_draven', 'aldwin_crowe', 'seraphine_ashford', 'hadrik_stonehand', 'tavian_rusk'],
    successionRule: 'Sworn exclusively to Eldar Garamov; Cedric Ravenshield holds operational second command.',
    landsSummary: 'Five 160-strong field company billets plus 200-strong Blackthorne central cadre.',
    wealthTier: 'Funded directly from Domain receipts; forbidden from foreign mercenary hire.',
    militaryStrength: '1,000 sworn veterans (420 in 24h, 650 in 72h, 800 in 7d)',
    allies: ['house_garamov'],
    rivals: ['house_vael', 'house_garam'],
    marriageAlliances: [],
    charterNote: 'Strictly separate from Garam\'s 26,000–32,000 standing Imperial Army.'
  },

  // 2. GARAM EMPIRE
  {
    id: 'house_garam',
    name: 'Royal House of Garam',
    polityId: 'garam',
    category: 'Imperial Dynasty',
    heraldry: 'Silver Direwolf Rampant on Frost-Blue',
    seatId: 'rimegard',
    headId: 'rovan_iii',
    heirId: 'amara_garam',
    canonStatus: 'confirmed',
    members: ['rovan_iii', 'amara_garam'],
    successionRule: 'Cognatic northern royal descent subject to great-jarl acclamation at Rimegard.',
    landsSummary: '420,000 km² sub-arctic fjords, timber corridors, and Rimegard sledge-ramps; ~3.5M population.',
    wealthTier: 'Imperial Northern Treasury (420,000 SM)',
    militaryStrength: '26,000–32,000 Garam Imperial Army (25,000 theatre cap; distinct from Black Banner)',
    allies: ['house_keld'],
    rivals: ['house_garamov', 'house_varkhan', 'house_frostmane'],
    marriageAlliances: [],
    charterNote: 'Claims northern primacy but legally barred from entering the Garamov Domain without Eldar\'s written writ.'
  },
  {
    id: 'house_keld',
    name: 'House Keld of Rimegard',
    polityId: 'garam',
    category: 'Martial Great House',
    heraldry: 'Crossed Halberds beneath Frost-Star',
    seatId: 'rimegard',
    headId: 'hadran_keld',
    heirId: 'torvan_keld',
    canonStatus: 'confirmed',
    members: ['hadran_keld', 'torvan_keld'],
    successionRule: 'Senior martial office paired with Rimegard constable tenure.',
    landsSummary: 'Rimegard garrison estates and southern watch fiefs.',
    wealthTier: 'High Martial Patronage',
    militaryStrength: 'Direct command of the Garam Imperial Army under Grand Constable Hadran Keld',
    allies: ['house_garam'],
    rivals: ['house_frostmane'],
    marriageAlliances: [],
    charterNote: 'Hadran Keld commands the Imperial Army while his younger brother Torvan Keld serves as Garam\'s Imperial Champion.'
  },
  {
    id: 'house_frostmane',
    name: 'House Frostmane of Frostspire',
    polityId: 'garam',
    category: 'Northern Jarl House',
    heraldry: 'White Boar-Tusk & Ice Axe',
    seatId: 'frostspire_bastion',
    headId: 'torsten_frostmane',
    heirId: null,
    canonStatus: 'expanded_canon',
    members: ['torsten_frostmane', 'boren_kael'],
    successionRule: 'Hereditary Jarldom confirmed by the Northern Assembly.',
    landsSummary: 'Frostspire Bastion, western timber-sledge corridors, and coastal fjord levies.',
    wealthTier: 'Timber & Quarry Revenues',
    militaryStrength: '4,200 northern levy spear-men & ski-scouts',
    allies: ['house_thornwall'],
    rivals: ['house_garam'],
    marriageAlliances: [],
    charterNote: 'Skeptical of Rimegard\'s costly southern ambitions when winter sledges already fray.'
  },

  // 3. VALEDORN CROWNLANDS & ELECTOR HOUSES
  {
    id: 'house_valemont',
    name: 'House Valemont',
    polityId: 'valedorn',
    category: 'High Capital Royal Line (Contested)',
    heraldry: 'Crowned Crimson Lion & Golden Scales',
    seatId: 'valedorn_city',
    headId: 'isolde_valemont',
    heirId: 'elenora_valemont',
    canonStatus: 'confirmed',
    members: ['isolde_valemont', 'elenora_valemont', 'marielle_valemont'],
    successionRule: 'Incumbent regency/succession claim resting on the Lion Palace seals and 4-of-7 Elector recognition.',
    landsSummary: 'Valedorn City and central Crownland wards (52,000 km² contested jurisdiction).',
    wealthTier: 'High Capital Treasury (510,000 SM, heavily encumbered by succession payouts)',
    militaryStrength: '12,000 Crownland household & ward levies (split loyalties)',
    allies: ['house_ashbourne', 'chartered_cities_guild'],
    rivals: ['house_aldric_line', 'house_vael', 'house_solmere', 'peoples_rising_movement'],
    marriageAlliances: [{ partnerHouse: 'House Aldric', spouses: ['aldric_iii', 'marielle_valemont'], status: 'confirmed' }],
    charterNote: 'Holds the capital gates, palace seals, and Chamberlain apparatus, but lacks the 4 Elector votes required for formal Recognition.'
  },
  {
    id: 'house_aldric_line',
    name: 'Royal Bloodline of Aldric III',
    polityId: 'valedorn',
    category: 'Direct Hereditary Claimant Line',
    heraldry: 'Golden Lion Passant on Azure',
    seatId: 'valedorn_city',
    headId: 'edric_aldricson',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['aldric_iii', 'edric_aldricson'],
    successionRule: 'Direct patrilineal claim invoking the unauthenticated Last Testament of Aldric III.',
    landsSummary: 'Loyalist Crownland manors and Church-sheltered chapels.',
    wealthTier: 'Moderate (supported by Church & sympathetic barons)',
    militaryStrength: '2,800 loyalist knights and household retainers',
    allies: ['church_first_light_order'],
    rivals: ['house_valemont', 'house_vael', 'house_solmere'],
    marriageAlliances: [],
    charterNote: 'Edric Aldricson seeks High Justiciar Edwyn Marr and Pontiff-King Aurelian IX to authenticate the Last Testament.'
  },
  {
    id: 'house_vael',
    name: 'Ducal House Vael',
    polityId: 'valedorn',
    category: 'Martial Claimant House',
    heraldry: 'Iron Gauntlet Gripping Broken Chain',
    seatId: 'valedorn_city',
    headId: 'roderic_vael',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['roderic_vael'],
    successionRule: 'Military primacy claim backed by pike regiments and hardline order barons.',
    landsSummary: 'Fortified southern Crownland estates and garrison cantons.',
    wealthTier: 'War-Chest Funded',
    militaryStrength: '5,500 disciplined pike-and-crossbow veterans',
    allies: [],
    rivals: ['house_valemont', 'house_aldric_line', 'black_banner_brotherhood', 'peoples_rising_movement'],
    marriageAlliances: [],
    charterNote: 'Roderic Vael treats Elector debate as theatre and believes only iron command can halt continental fracture.'
  },
  {
    id: 'house_solmere',
    name: 'House Solmere (Elder Line)',
    polityId: 'valedorn',
    category: 'Archival Claimant House',
    heraldry: 'Sun-Dial & Silver Laurel',
    seatId: 'valedorn_city',
    headId: 'maerwynn_solmere',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['maerwynn_solmere'],
    successionRule: 'Elder-branch charter claim predating Aldric III\'s branch.',
    landsSummary: 'Ancient Crownland manors and legal archives.',
    wealthTier: 'Old-Money Estate Endowments',
    militaryStrength: '1,600 sworn household men-at-arms',
    allies: ['house_goldmere'],
    rivals: ['house_valemont', 'house_aldric_line'],
    marriageAlliances: [],
    charterNote: 'Depends on archival authentication from Master of Heralds Edrin Vale and High Justiciar Edwyn Marr.'
  },
  {
    id: 'house_goldmere',
    name: 'Comital House of Goldmere',
    polityId: 'valedorn',
    category: 'Elector Granary House',
    heraldry: 'Three Golden Sheaves & River-Bridge',
    seatId: 'goldmere',
    headId: 'elsbeth_goldmere',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['elsbeth_goldmere', 'mirelle_ashcombe'],
    successionRule: 'Hereditary Comital Electorate tied to the Goldmere Granary Charters.',
    landsSummary: 'Goldmere breadbasket plains and allied Blackfen Causeway toll approaches.',
    wealthTier: 'Continental Grain Leverage',
    militaryStrength: '3,400 convoy guards and causeway wardens',
    allies: ['house_ironholt', 'chartered_cities_guild'],
    rivals: ['house_vael', 'house_varkhan'],
    marriageAlliances: [],
    charterNote: 'Controls Valedorn\'s bread supply and holds one of the Seven Elector votes.'
  },
  {
    id: 'house_ironholt',
    name: 'House Ironholt of Ironvale',
    polityId: 'valedorn',
    category: 'Elector Foundry House',
    heraldry: 'Black Anvil & Water-Wheel on Crimson',
    seatId: 'ironvale',
    headId: 'oswin_ironholt',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['oswin_ironholt'],
    successionRule: 'Hereditary Elector-Lordship over Ironvale\'s water-powered furnaces.',
    landsSummary: 'Ironvale mines, bellows sluices, and southern iron road.',
    wealthTier: 'Industrial Steel & Toll Monopoly',
    militaryStrength: '2,900 armored foundry guards and crossbowmen',
    allies: ['house_garamov', 'house_goldmere'],
    rivals: ['house_varkhan'],
    marriageAlliances: [],
    charterNote: 'Key swing Elector weighing Garamov silver-iron synergy against Ashen southern road pressure.'
  },
  {
    id: 'chartered_cities_guild',
    name: 'Syndicate of Valedorn\'s Chartered Cities',
    polityId: 'valedorn',
    category: 'Municipal Elector Confederation',
    heraldry: 'Open Ledger & Silver Key',
    seatId: 'valedorn_city',
    headId: 'lysa_quill',
    heirId: 'aldric_bell',
    canonStatus: 'confirmed',
    members: ['lysa_quill', 'aldric_bell'],
    successionRule: 'Elected Magisterial Mandate renewed by municipal guild wardens.',
    landsSummary: 'Redmill Chartered Market and self-governing trade wards of the Crownlands.',
    wealthTier: 'Municipal Excises & Commercial Bills',
    militaryStrength: '2,200 city watchmen & guild halberdiers',
    allies: ['house_goldmere', 'silvercross_banking_guild'],
    rivals: ['house_vael', 'veiled_court_circle'],
    marriageAlliances: [],
    charterNote: 'Holds the seventh Elector vote; leans on bread stability and safe merchant roads.'
  },
  {
    id: 'peoples_rising_movement',
    name: 'The People\'s Rising',
    polityId: 'valedorn',
    category: 'Insurgent Commoners Coalition',
    heraldry: 'Broken Millstone & Ash Torch',
    seatId: 'blackfen',
    headId: 'veyra_sorn',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['veyra_sorn'],
    successionRule: 'Decentralized council of displaced villagers, tax-resisters, and causeway irregulars.',
    landsSummary: 'Peat-marsh redoubts and rural parishes across Blackfen and outer Valedorn.',
    wealthTier: 'Subsistence & Seized Tax Wagons',
    militaryStrength: '2,500–4,000 irregular insurgents & marsh scouts',
    allies: [],
    rivals: ['house_valemont', 'house_vael', 'house_goldmere'],
    marriageAlliances: [],
    charterNote: 'Canonical Valedorn insurgency opposing war levies, grain requisitioning, and noble abuses.'
  },
  {
    id: 'veiled_court_circle',
    name: 'The Veiled Court',
    polityId: 'valedorn',
    category: 'Clandestine Intelligence & Debt Syndicate',
    heraldry: 'Unmarked Wax Blank (No Public Crest)',
    seatId: 'valedorn_city',
    headId: 'severic_nhal',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['severic_nhal', 'cassian_garamov'],
    successionRule: 'Compartmentalized cell hierarchy; public membership denied.',
    landsSummary: 'Hidden safehouses across Valedorn, Silvercross, and Blackfen.',
    wealthTier: 'Shadow Credit & Blackmail Ledgers',
    militaryStrength: 'Clandestine operatives, bought clerks, and hired blades',
    allies: [],
    rivals: ['house_garamov', 'house_valemont', 'chartered_cities_guild'],
    marriageAlliances: [],
    charterNote: 'Exerts quiet leverage through Cassian Garamov\'s compromised debts and Valedorn court informants.'
  },

  // 4. ASHEN EMPIRE
  {
    id: 'house_varkhan',
    name: 'Imperial House Varkhan',
    polityId: 'ashen',
    category: 'Imperial Dynasty',
    heraldry: 'Burnished Phoenix & Iron Quill on Terracotta',
    seatId: 'aurevannis',
    headId: 'darius_varkhan',
    heirId: 'nadir_varkhan',
    canonStatus: 'confirmed',
    members: ['darius_varkhan', 'vaelora_varkhan', 'nadir_varkhan', 'seraphine_varkhan'],
    successionRule: 'Imperial designation within House Varkhan ratified by the Aurevannis Chancery.',
    landsSummary: '500,000 km² volcanic plateaus, paved supply highways, Quillspire, and Cinderforge; ~5.6M population.',
    wealthTier: 'Richest Continental Imperial Treasury (680,000 SM)',
    militaryStrength: '42,000–50,000 standing Imperial Legions',
    allies: [],
    rivals: ['house_garam', 'house_ordel', 'house_ironholt', 'house_thornhart'],
    marriageAlliances: [],
    charterNote: 'Modern Ashen Empire under Darius Varkhan — strictly separate from ancient Elyrath and the Forgotten First Empire.'
  },
  {
    id: 'aurevannis_chancery_vizierate',
    name: 'Chancery & Foundry Directorate of Aurevannis',
    polityId: 'ashen',
    category: 'Imperial Administrative Organ',
    heraldry: 'Nine-Column Ledger & Brass Seal',
    seatId: 'aurevannis',
    headId: 'zahra_khalid',
    heirId: 'qadir_al_senn',
    canonStatus: 'expanded_canon',
    members: ['zahra_khalid', 'qadir_al_senn', 'varek_ironlung', 'severan_korr', 'mahir_qadren'],
    successionRule: 'Meritocratic Imperial appointment balancing civilian Chancery against Legion Marshals.',
    landsSummary: 'Quillspire archival courts, Cinderforge foundries, and imperial tollways.',
    wealthTier: 'Controls Imperial Tax & Logistics Rolls',
    militaryStrength: 'Commanded separately by Marshal Severan Korr and Champion Mahir Qadren',
    allies: ['house_varkhan'],
    rivals: ['house_ironholt', 'house_ordel'],
    marriageAlliances: [],
    charterNote: 'Vizier Zahra al-Khalid and Archivist Qadir al-Senn clash quietly with Marshal Severan Korr over overextension.'
  },

  // 5. EASTERN STEPPE EMPIRE
  {
    id: 'clan_temur',
    name: 'Khaganate Clan Temur',
    polityId: 'steppe',
    category: 'Imperial Steppe Clan',
    heraldry: 'Blazing Sun-Disc & Horsehair Tuq',
    seatId: 'ordu_tengir',
    headId: 'arslan_temur',
    heirId: 'saran_temur',
    canonStatus: 'confirmed',
    members: ['arslan_temur', 'saran_temur', 'khasar_tegin'],
    successionRule: 'Kurultai acclamation among Temur blood and proven cavalry commanders.',
    landsSummary: '650,000 km² open steppe, Sun-Dial Citadel of Ordu-Tengir, and eastern caravan corridors; ~2.95M population.',
    wealthTier: 'Horse-Herds, Caravan Tribute & Silver (310,000 SM)',
    militaryStrength: '15,000–22,000 mounted horse-archers and heavy lancers',
    allies: [],
    rivals: ['clan_bek_grazing_league', 'house_garam', 'house_ordel'],
    marriageAlliances: [],
    charterNote: 'Largest landmass of the Seven Empires; relies on spring forage and oasis cistern diplomacy.'
  },
  {
    id: 'clan_bek_grazing_league',
    name: 'Western Steppe Grazing League (Clan Bek)',
    polityId: 'steppe',
    category: 'Confederated Pastoral Clans',
    heraldry: 'Twin Horned Bow & Cistern-Ring',
    seatId: 'kara_kuduk',
    headId: 'tumar_bek',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['tumar_bek', 'aga_baysal'],
    successionRule: 'Elder council of oasis keepers and pasture-clan chieftains.',
    landsSummary: 'Kara-Kuduk Seven Cisterns and western winter grazing corridors.',
    wealthTier: 'Pastoral & Caravan Water Rights',
    militaryStrength: '4,500 clan outriders',
    allies: [],
    rivals: ['clan_temur', 'house_vukovic'],
    marriageAlliances: [],
    charterNote: 'Guards winter grazing rights and challenges Ordu-Tengir whenever court treaties ignore border wells.'
  },

  // 6. AVARRAN HIGH EMPIRE
  {
    id: 'house_avarenne',
    name: 'Imperial House Avarenne',
    polityId: 'avarran',
    category: 'Imperial Mountain Dynasty',
    heraldry: 'Silver Falcon Stooping over Slate Peaks',
    seatId: 'falcrest',
    headId: 'yseld_avarenne',
    heirId: 'corin_avarenne',
    canonStatus: 'confirmed',
    members: ['yseld_avarenne', 'corin_avarenne', 'caelia_varden'],
    successionRule: 'Imperial highland primogeniture checked by the Avarran Pass Council.',
    landsSummary: '240,000 km² alpine passes, Falcrest Scaffold Citadel, and western cliffs; ~2.2M population.',
    wealthTier: 'High-Pass Tolls & Slate/Ore Mines (340,000 SM)',
    militaryStrength: '18,000–24,000 mountain infantry & pass-wardens',
    allies: ['avarran_pass_council'],
    rivals: ['house_varkhan', 'sea_clan_hald'],
    marriageAlliances: [],
    charterNote: 'Empress Yseld Avarenne holds the high passes while Prince Corin tests whether modernization or toll orthodoxy secures Falcrest.'
  },
  {
    id: 'avarran_pass_council',
    name: 'Avarran Pass Council & House Solen',
    polityId: 'avarran',
    category: 'Constitutional Mountain Council',
    heraldry: 'Keystone Arch & Lantern-Chain',
    seatId: 'falcrest',
    headId: 'mira_solen',
    heirId: null,
    canonStatus: 'expanded_canon',
    members: ['mira_solen', 'davin_cragborn', 'renna_vale'],
    successionRule: 'Council of hereditary Pass-Lords chaired by the Imperial Chancellor at Falcrest.',
    landsSummary: 'Grey Pass Bastion, Cloudbridge switchbacks, and Slatepeak mines.',
    wealthTier: 'Pass Tolls & Engineering Charters',
    militaryStrength: '6,000 pass-garrison crossbowmen & sappers',
    allies: ['house_avarenne'],
    rivals: ['house_varkhan'],
    marriageAlliances: [],
    charterNote: 'Divided between Chancellor Mira Solen & Roadwright Renna Vale\'s wider trade galleries versus Pass-Lord Davin Cragborn\'s toll privileges.'
  },

  // 7. ORDEL RIVER EMPIRE
  {
    id: 'house_ordel',
    name: 'Imperial House Ordel',
    polityId: 'ordel',
    category: 'Imperial River Dynasty',
    heraldry: 'Silver Trout Leaping Through Broken Arch',
    seatId: 'tiravel',
    headId: 'talia_ordel',
    heirId: 'cassander_ordel',
    canonStatus: 'confirmed',
    members: ['talia_ordel', 'cassander_ordel', 'dain_orrow', 'jorin_vass'],
    successionRule: 'Imperial river-throne succession validated by the Tiravel Sluice-Board.',
    landsSummary: '310,000 km² Great Ordel Valley & five-channel estuary delta; ~4.8M population.',
    wealthTier: 'Second-Richest Continental Treasury (560,000 SM)',
    militaryStrength: '20,000–28,000 river-marines, flotillas & pikemen',
    allies: ['five_mouths_syndicate'],
    rivals: ['house_varkhan', 'clan_temur', 'house_thornhart'],
    marriageAlliances: [],
    charterNote: 'Controls river barge tonnage and the Crown Sluice-Gates that dictate continental grain freight.'
  },
  {
    id: 'five_mouths_syndicate',
    name: 'Five-Mouths Delta Guild & Barge Syndicate',
    polityId: 'ordel',
    category: 'River-Trade Merchant Guild',
    heraldry: 'Five Braided Currents & Copper Scale',
    seatId: 'five_mouths',
    headId: 'verena_bargewell',
    heirId: 'mina_pell',
    canonStatus: 'expanded_canon',
    members: ['verena_bargewell', 'mina_pell', 'hesper_vane'],
    successionRule: 'Chartered guildmaster assembly elected by licensed barge houses.',
    landsSummary: 'Five Mouths docks, Bargehaven warehouses, and Crown Sluice lock-ways.',
    wealthTier: 'Continental Barge Insurance & River Freight Credit',
    militaryStrength: 'Armed convoy cutters and harbor wardens',
    allies: ['house_ordel', 'silvercross_banking_guild'],
    rivals: ['sea_clan_hald', 'house_varkhan'],
    marriageAlliances: [],
    charterNote: 'Guildmistress Verena Bargewell and Mina Pell balance imperial war-charters against merchant solvency.'
  },

  // 8. SKELD MARITIME EMPIRE
  {
    id: 'sea_clan_hald',
    name: 'Sea-Clan Hald of Kraken\'s Reach',
    polityId: 'skeld',
    category: 'Imperial Maritime Sea-Clan',
    heraldry: 'Iron Kraken Rising from Grey Waves',
    seatId: 'krakens_reach',
    headId: 'ysra_hald',
    heirId: 'eira_hald',
    canonStatus: 'confirmed',
    members: ['ysra_hald', 'eira_hald', 'haakon_greywake'],
    successionRule: 'Sea-Empress command upheld by the Captains\' Thing and Iron Boom wardens.',
    landsSummary: '180,000 km² 38-island maritime archipelago & Grey Sea lanes; ~2.4M population; zero mainland borders.',
    wealthTier: 'Salt Monopolies, Maritime Tariffs & Salvage (390,000 SM)',
    militaryStrength: '16,000–22,000 marine raiders, iron-ram galleys & storm-ships',
    allies: ['skeld_admiralty_shipwrights'],
    rivals: ['house_avarenne', 'five_mouths_syndicate'],
    marriageAlliances: [],
    charterNote: 'Ysra Hald prepares her daughter/heir Eira Hald while balancing rival fleet admirals and shipwright matrons.'
  },
  {
    id: 'skeld_admiralty_shipwrights',
    name: 'Skeld Admiralty & Saltspire Shipwrights (Clans Strom & Skarsdottir)',
    polityId: 'skeld',
    category: 'Maritime Guild & Naval Council',
    heraldry: 'Crossed Oars & Salt-Anchor',
    seatId: 'saltspire',
    headId: 'hakon_strom',
    heirId: 'freya_skarsdottir',
    canonStatus: 'expanded_canon',
    members: ['hakon_strom', 'freya_skarsdottir', 'torbjorn_saltbeard', 'astrid_kelp_eye'],
    successionRule: 'Captains\' Thing naval commission paired with hereditary Saltspire slipway charters.',
    landsSummary: 'Saltspire docks, Blackhull shipyards, and Reefwatch shoal beacons.',
    wealthTier: 'Timber-Hull & Salt-Convoy Guild',
    militaryStrength: 'Commands the Iron-Boom squadrons and northern escort flotillas',
    allies: ['sea_clan_hald'],
    rivals: ['house_garam', 'house_avarenne'],
    marriageAlliances: [],
    charterNote: 'High Admiral Hakon Strom presses for aggressive coastal tariffs while Shipwright-Matron Freya Skarsdottir guards Thornwald/Garam timber lifelines.'
  },

  // 9. THORNWALD EMPIRE
  {
    id: 'house_thornhart',
    name: 'Imperial House Thornhart',
    polityId: 'thornwald',
    category: 'Imperial Forest Dynasty',
    heraldry: 'Antlered White Stag in Briar Wreath',
    seatId: 'thornhall',
    headId: 'maelin_thornhart',
    heirId: 'orren_thornhart',
    canonStatus: 'confirmed',
    members: ['maelin_thornhart', 'orren_thornhart', 'garran_veld'],
    successionRule: 'Hereditary forest crown sworn to uphold Guest Right and the Charcoal Line.',
    landsSummary: '270,000 km² ancient timberlands, Charcoal Trenches, and woodland keeps; ~3.5M population.',
    wealthTier: 'Timber, Charcoal & Resin Exports (370,000 SM)',
    militaryStrength: '24,000–30,000 forest longbowmen, rangers & heavy axe-men',
    allies: ['house_oakhart_timber_guild'],
    rivals: ['house_varkhan', 'house_ordel'],
    marriageAlliances: [],
    charterNote: 'Empress Maelin Thornhart enforces ancient Guest Right while managing proud forest vassals.'
  },
  {
    id: 'house_oakhart_timber_guild',
    name: 'House Oakhart & Thornwald Timber Guilds',
    polityId: 'thornwald',
    category: 'Forest Vassal House & Timber Guild',
    heraldry: 'Split Oak-Leaf & Charcoal Brand',
    seatId: 'stags_leap',
    headId: 'brennan_oakhart',
    heirId: 'rowena_briar',
    canonStatus: 'expanded_canon',
    members: ['brennan_oakhart', 'rowena_briar', 'brenna_moss', 'sela_fen'],
    successionRule: 'Forest Moot charter combining Lord Brennan Oakhart\'s marches with Mistress Rowena Briar\'s timber syndicate.',
    landsSummary: 'Stag\'s Leap watch-woods, Hearth-Oath wayhouse, and charcoal kilns.',
    wealthTier: 'Ship-Timber & Smelting Charcoal Supply',
    militaryStrength: '5,200 border foresters & wayhouse wardens',
    allies: ['house_thornhart'],
    rivals: ['house_varkhan'],
    marriageAlliances: [],
    charterNote: 'Brennan Oakhart opposes foreign road concessions; Rowena Briar brokers naval timber to Skeld and charcoal to Ironvale.'
  },

  // 10. PRINCIPALITY OF VEYRMARK
  {
    id: 'house_veyrmark',
    name: 'Grand Ducal House of Veyrmark',
    polityId: 'veyrmark',
    category: 'Neutral Elector Crown-State',
    heraldry: 'Silver Cross on Royal Violet',
    seatId: 'silvercross',
    headId: 'othmar_veyrmark',
    heirId: null,
    canonStatus: 'confirmed',
    members: ['othmar_veyrmark', 'helena_veyrmark'],
    successionRule: 'Sovereign Grand Ducal line bound by the Veyrmark Neutrality Statute; holds one of the Seven Elector votes.',
    landsSummary: '45,000 km² Silvercross river-bridge state and customs crossings; ~650k population.',
    wealthTier: 'Neutral Clearinghouse & Banking Reserve (180,000 SM)',
    militaryStrength: '6,500 neutral bridge-guards and pike mercenaries',
    allies: ['silvercross_banking_guild'],
    rivals: ['veiled_court_circle'],
    marriageAlliances: [{ partnerHouse: 'Veyrmark-River Patriciate', spouses: ['othmar_veyrmark', 'helena_veyrmark'], status: 'expanded_canon' }],
    charterNote: 'Grand Duke Othmar and Duchess-Consort Helena guard neutrality while leveraging Silvercross credit and an Elector vote.'
  },
  {
    id: 'silvercross_banking_guild',
    name: 'Silvercross Mint & Neutrality Banking Guild',
    polityId: 'veyrmark',
    category: 'Continental Financial Clearinghouse',
    heraldry: 'Balanced Scales & Silver Ingot',
    seatId: 'silvercross',
    headId: 'albrecht_silvermint',
    heirId: null,
    canonStatus: 'expanded_canon',
    members: ['albrecht_silvermint'],
    successionRule: 'Chartered board of master assayists and promissory-note holders.',
    landsSummary: 'Silvercross Vaults, Othmar\'s Ford clearing desks, and Markstone toll-houses.',
    wealthTier: 'Underwrites sovereign war loans across six realms',
    militaryStrength: 'Vault-guard halberdiers and legal seizure writs',
    allies: ['house_veyrmark', 'five_mouths_syndicate', 'chartered_cities_guild'],
    rivals: ['veiled_court_circle'],
    marriageAlliances: [],
    charterNote: 'Master Banker Albrecht Silvermint knows which claimants are secretly insolvent before winter ends.'
  },

  // 11. THEOCRACY OF LUMENHOLD & CHURCH OF FIRST LIGHT
  {
    id: 'church_first_light_order',
    name: 'Church of First Light (Lumenhold See)',
    polityId: 'lumenhold',
    category: 'Theocratic Hierarchy & Elector See',
    heraldry: 'Golden Lantern Radiant on Ivory',
    seatId: 'lumenhold',
    headId: 'aurelian_ix',
    heirId: 'arch_prelate_solon',
    canonStatus: 'confirmed',
    members: ['aurelian_ix', 'arch_prelate_solon', 'sister_celeste_morn'],
    successionRule: 'Conclave of Arch-Prelates & Abbesses electing the Pontiff-King; holds the ecclesiastical Elector vote and Coronation Oil.',
    landsSummary: '16,000 km² sanctuary valleys, Pilgrim\'s Crossing, Saint\'s Rest Abbey, and Belltower Vale; ~360k residents.',
    wealthTier: 'Tithes, Sanctuary Endowments & Pilgrimage Coin (260,000 SM)',
    militaryStrength: '3,000 Lantern Wardens & sanctuary templars',
    allies: ['house_aldric_line'],
    rivals: ['house_vael', 'veiled_court_circle'],
    marriageAlliances: [],
    charterNote: 'Split internally between Pontiff-King Aurelian IX\'s cautious constitutionalism, Arch-Prelate Solon Vane\'s strict Orthodox wing, and Abbess Celeste Morn\'s Merciful Almoners.'
  },

  // 12. THE MARCHER LEAGUE
  {
    id: 'marcher_league_houses',
    name: 'Marcher League Confederation (Thornwall · Vuković · Ashbourne)',
    polityId: 'marcher',
    category: 'Frontier Noble Confederation',
    heraldry: 'Green Watchtower & Three Border Shields',
    seatId: 'thornwall_keep',
    headId: 'valric_thornwall',
    heirId: 'dragomir_vukovic',
    canonStatus: 'confirmed',
    members: ['valric_thornwall', 'dragomir_vukovic', 'cedric_ashbourne', 'gideon_marches', 'sorin_blackwater'],
    successionRule: 'Tripartite frontier compact linking Northern Marches (Thornwall), River Marches (Vuković), and Western Houses (Ashbourne).',
    landsSummary: '64,000 km² border passes, dike-towns, and toll castles; ~520k residents.',
    wealthTier: 'Frontier Pass Tolls & River Customs (145,000 SM)',
    militaryStrength: '6,500 veteran border horse, river skiffs & keep garrisons',
    allies: ['house_garamov', 'house_frostmane'],
    rivals: ['clan_bek_grazing_league', 'house_vael'],
    marriageAlliances: [],
    charterNote: 'Valric Thornwall and Cedric Ashbourne each hold an Elector vote, yet split sharply on Isolde vs Eldar while Dragomir Vuković & Provost Gideon guard free-town autonomy.'
  },

  // 13. HOLLOW CROWN (ANCIENT REMNANT)
  {
    id: 'hollow_crown_remnant',
    name: 'Hollow Crown & Ancient Elyrath Remnant',
    polityId: 'hollow_crown',
    category: 'Unresolved Ancient Remnant',
    heraldry: 'Fractured Obsidian Circlet',
    seatId: 'hollow_crown_citadel',
    headId: 'vhalzareth',
    heirId: 'pale_marshal',
    canonStatus: 'unresolved',
    members: ['vhalzareth', 'pale_marshal'],
    successionRule: 'Unresolved historical accounts; strictly distinct from Darius Varkhan\'s modern Ashen Empire.',
    landsSummary: '14,000 km² southeastern volcanic island and ruined Elyrath headland.',
    wealthTier: 'Unassessed ruins and sealed relics',
    militaryStrength: 'Unconfirmed garrison reports',
    allies: [],
    rivals: [],
    marriageAlliances: [],
    charterNote: 'Governed strictly by corroborated expedition records and the Seven Seals evidence protocol.'
  }
  ,
  {
    id:'house_sarven', name:'House Sarven', polityId:'steppe',
    category:'Minor Steppe Household',
    heraldry:'Two Crossed Reed-Spears beneath a Small Sun',
    seatId:'ordu_tengir', headId:'tavren_sarven', heirId:null,
    canonStatus:'new_character',
    members:['edran_sarven','tavren_sarven'],
    successionRule:'A modest household inheritance subject to existing Steppe customary law; current household administration does not settle the brothers’ legal claims.',
    landsSummary:'Household yard and customary grazing/caravan shares within the existing Ordu-Tengir jurisdiction; no separately surveyed territory.',
    wealthTier:'Small household holdings and variable caravan interests; no independent treasury.',
    militaryStrength:'No standing army or independent garrison; household service is counted only when individually mustered.',
    allies:[], rivals:[], marriageAlliances:[],
    charterNote:'A minor family within the Eastern Steppe Empire, not a new polity. Neither brother is a Lion Crown claimant.'
  },
  {
    id:'clan_skarn_harbour', name:'Skarn Harbour Clan of Sea-Wolf Cove',
    polityId:'skeld', category:'Semi-Autonomous Clan Harbour',
    heraldry:'Grey Seal over a Black Tidal Bar',
    seatId:'seawolf_cove', headId:'haldor_skarn', heirId:null,
    canonStatus:'new_character', members:['haldor_skarn'],
    successionRule:'Local Articles-of-the-Sea custom and harbour-clan recognition, subject to Skeld maritime law and Sea-Empress Ysra Hald.',
    landsSummary:'The existing Sea-Wolf Cove village and harbour jurisdiction only; no new territory or separate polity.',
    wealthTier:'Fishing dues, harbour services and variable coastal trade; no independent imperial treasury.',
    militaryStrength:'No separately counted army or fleet; the existing settlement garrison is not Haldor’s personal command.',
    allies:[], rivals:[], marriageAlliances:[],
    charterNote:'Haldor’s authority is local and bounded. Sea-Wolf Cove remains within the Skeld Maritime Empire.'
  },
  {
    id:'grey_pennon_company', name:'The Grey Pennon Free Company',
    polityId:'marcher', category:'Independent Contract Military Company',
    heraldry:'Weathered Grey Pennon over a Split Iron Ring',
    seatId:'thornwall_keep', headId:'berric_kest', heirId:null,
    canonStatus:'new_character', members:['berric_kest'],
    successionRule:'Company leadership follows its internal contract and muster custom; no hereditary sovereignty is implied.',
    landsSummary:'No sovereign territory. Thornwall Keep is an operating place for contracts, not company property.',
    wealthTier:'Variable contract advances and unpaid receivables; no fixed treasury.',
    militaryStrength:'No fixed standing strength. Each deployment requires a dated, verified muster, payment, equipment, transport and availability check.',
    allies:[], rivals:[], marriageAlliances:[],
    charterNote:'The company is not the Black Banner, not a polity army and not automatically available to any ruler.'
  }
]);

export const POLITY_INSTITUTIONS = Object.freeze({
  garamov_domain: {
    polityId: 'garamov_domain',
    governanceModel: 'Sovereign Compact Grand Duchy with Standing Regency Writ',
    council: 'Blackthorne Inner Council (Grand Duke Eldar, Grand Duchess Aliya, Lady Serella, Lord Lucien Veyne)',
    chanceryTreasury: 'Blackthorne Treasury & Great Survey Office (Mistress Ysabet Marlowe, Master Garran Holt, Harlan Wycliffe)',
    militaryCommand: 'The Black Banner (1,000 sworn — Eldar & Cedric Ravenshield) + Domain Permanent Security (700) + Reservist Muster',
    intelligenceWatch: 'Odran Voss Cipher & Border Watch (31 frontier watch stations, 11 signal towers, 121 pillars)',
    religiousHierarchy: 'Compact Conscience Toleration; formal respect for Lumenhold legates without clerical jurisdiction inside the pillars',
    civilianGuilds: 'Frostgate Exchange Yard Merchants, Ironvein Mining Guilds, Blackthorne Infirmary (Mistress Elowen)',
    provincialAuthority: 'Seven Survey Sectors, 14 District Sheets, Frostgate Outer Hall (Stewardess Maren Coldwell)',
    keyOfficerIds: ['eldar_garamov', 'aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'garran_holt', 'ysabet_marlowe', 'lucien_veyne', 'odran_voss', 'hadrik_stonehand', 'maren_coldwell']
  },
  garam: {
    polityId: 'garam',
    governanceModel: 'Northern Royal Empire of Jarls & Crown Constables',
    council: 'Rimegard Winter Court (King Rovan III, Princess Amara, Great Jarls)',
    chanceryTreasury: 'Rimegard Crown Exchequer & Timber-Sledge Logistics Board',
    militaryCommand: 'Garam Imperial Army (26,000–32,000; Grand Constable Hadran Keld & Champion Torvan Keld — strictly separate from Black Banner)',
    intelligenceWatch: 'Northern Fjord Watch & Frontier Couriers',
    religiousHierarchy: 'Northern Hearth-Oath Chaplains under loose Lumenhold communion',
    civilianGuilds: 'Wolfhaven Sledgewrights (Castellan Boren Kael), Fjord Timber & Fur Factors',
    provincialAuthority: 'Great Jarls of Frostspire (Jarl Torsten Frostmane), Direwatch, and Greysea Rampart',
    keyOfficerIds: ['rovan_iii', 'amara_garam', 'hadran_keld', 'torvan_keld', 'torsten_frostmane', 'boren_kael']
  },
  valedorn: {
    polityId: 'valedorn',
    governanceModel: 'Contested High Throne Capital & Elector-Constrained Crownlands',
    council: 'Great Gathering & Interregnum Council (5 rival claims; 4 of 7 Elector votes required for Recognition)',
    chanceryTreasury: 'High Throne Chancery, Lord Chamberlain Othric Pell, Master of Heralds Edrin Vale, High Justiciar Edwyn Marr, and the Independent Commission of Martial Records (Chief Registrar Kerran Vale)',
    militaryCommand: 'Crown Guard (Captain Maeron Dusk), Unbent Lion (Ser Garrick Vane), and fractured claimant retinues',
    intelligenceWatch: 'Queen\'s Whispers (Lady Mirena Vaust) vs clandestine Veiled Court (Master Severic Nhal)',
    religiousHierarchy: 'Lion Square Cathedral Chapter answering to Lumenhold\'s Pontiff-King',
    civilianGuilds: 'Chartered Cities Syndicate (Magister Lysa Quill, Provost Aldric Bell), Goldmere Granaries, Ironvale Foundries',
    provincialAuthority: 'Electorates of Goldmere (Countess Elsbeth), Ironvale (Lord Oswin Ironholt), Blackfen Causeway (Lady Mirelle Ashcombe), vs People\'s Rising (Veyra Sorn)',
    keyOfficerIds: ['isolde_valemont', 'edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'elsbeth_goldmere', 'oswin_ironholt', 'lysa_quill', 'edwyn_marr', 'mirena_vaust', 'veyra_sorn', 'kerran_vale']
  },
  ashen: {
    polityId: 'ashen',
    governanceModel: 'Centralized Bureaucratic-Military Empire',
    council: 'Aurevannis Imperial Divan (Emperor Darius Varkhan, Heir Prince Nadir, Lady Seraphine, Vizier Zahra al-Khalid)',
    chanceryTreasury: 'Quillspire Nine-Ledger Chancery (Vizier Zahra al-Khalid & Archivist Qadir al-Senn)',
    militaryCommand: 'Ashen Imperial Legions (42,000–50,000; Marshal Severan Korr & Champion Mahir Qadren)',
    intelligenceWatch: 'Chancery Cipher-Clerks & Southern Road Inspectors',
    religiousHierarchy: 'State-Licensed Scholars & Civic Phoenix Liturgies',
    civilianGuilds: 'Cinderforge Foundry Guild (Foreman Varek Ironlung), Imperial Road Engineers',
    provincialAuthority: 'Prefects of Quillspire, Cinderforge, and Solis Vane',
    keyOfficerIds: ['darius_varkhan', 'nadir_varkhan', 'seraphine_varkhan', 'zahra_khalid', 'severan_korr', 'mahir_qadren', 'qadir_al_senn', 'varek_ironlung']
  },
  steppe: {
    polityId: 'steppe',
    governanceModel: 'Imperial Khaganate & Confederated Clan Kurultai',
    council: 'Ordu-Tengir Sun-Dial Kurultai (Great Khan Arslan Temur, Princess Saran, Noyans & Clan Elders)',
    chanceryTreasury: 'Tribute-Scribe Tent & Caravan Safe-Conduct Seals',
    militaryCommand: 'Steppe Tumens (15,000–22,000 mounted; Champion Khasar Tegin)',
    intelligenceWatch: 'Outrider Signal-Fires & Caravan Water-Keepers',
    religiousHierarchy: 'Sky-Tengir Oath-Keepers & Oasis Sanctuary Law',
    civilianGuilds: 'Kara-Kuduk Oasis Keepers (Aga Baysal), Horse-Breeder & Felt-Merchant Caravans',
    provincialAuthority: 'Western Grazing League (Tumar Bek) balancing autonomy against Ordu-Tengir',
    keyOfficerIds: ['arslan_temur', 'saran_temur', 'khasar_tegin', 'tumar_bek', 'aga_baysal']
  },
  avarran: {
    polityId: 'avarran',
    governanceModel: 'Highland Imperial Crown Balanced by Hereditary Pass Council',
    council: 'Falcrest High Council & Avarran Pass Council (Empress Yseld, Prince Corin, Chancellor Lady Mira Solen)',
    chanceryTreasury: 'Falcrest Toll-Chancery & Slatepeak Mint',
    militaryCommand: 'Avarran Pass-Legions & Cliff-Wardens (18,000–24,000; Champion Dame Caelia Varden)',
    intelligenceWatch: 'Beacon-Chain Watchtowers across the Passchain',
    religiousHierarchy: 'Highland Vigil Chapels & Oath-Stones',
    civilianGuilds: 'Imperial Roadwrights (Renna Vale), Slatepeak Quarrymen, High-Pass Muleteers',
    provincialAuthority: 'Hereditary Pass-Lords led by Pass-Lord Davin Cragborn at Grey Pass Bastion',
    keyOfficerIds: ['yseld_avarenne', 'corin_avarenne', 'mira_solen', 'caelia_varden', 'davin_cragborn', 'renna_vale']
  },
  ordel: {
    polityId: 'ordel',
    governanceModel: 'Hydraulic River Empire & Chartered Delta Commonwealth',
    council: 'Tiravel Arch-Court (Empress Talia Ordel, High Steward Cassander Ordel, River Marshal Jorin Vass)',
    chanceryTreasury: 'Tiravel Water-Toll Board & Crown Sluice-Gates Ledger (Lock-Master Hesper Vane)',
    militaryCommand: 'Ordel River Flotillas & Pike Divisions (20,000–28,000; River Marshal Jorin Vass & Champion Dain Orrow)',
    intelligenceWatch: 'Pilot-Guild River Couriers & Wharf Inspectors',
    religiousHierarchy: 'River-Blessing Parish Priests in loose communion with Lumenhold',
    civilianGuilds: 'Five-Mouths Delta Syndicate (Guildmistress Verena Bargewell & Mina Pell)',
    provincialAuthority: 'Sluice-Wardens of Crown Sluice, Five Mouths, Silverford, and Bargehaven',
    keyOfficerIds: ['talia_ordel', 'cassander_ordel', 'verena_bargewell', 'jorin_vass', 'dain_orrow', 'mina_pell', 'hesper_vane']
  },
  skeld: {
    polityId: 'skeld',
    governanceModel: 'Maritime Sea-Empire Governed by Crown Admiralty & Captains\' Thing',
    council: 'Kraken\'s Reach Captains\' Thing (Sea-Empress Ysra Hald, Heir Eira Hald, High Admiral Hakon Strom)',
    chanceryTreasury: 'Saltspire Customs Quay & Prize-Law Court (Harbormaster Torbjorn Saltbeard)',
    militaryCommand: 'Skeld Iron-Boom Fleet & Marines (16,000–22,000; High Admiral Hakon Strom & Champion Haakon Greywake)',
    intelligenceWatch: 'Shoal Mist-Pilots & Lighthouse Network (Captain Astrid Kelp-Eye)',
    religiousHierarchy: 'Tide-Oath Articles of the Sea & Salt-Blessing Wardens',
    civilianGuilds: 'Saltspire & Blackhull Shipwrights (Shipwright-Matron Freya Skarsdottir)',
    provincialAuthority: 'Island Jarls & Harbor Wardens across 38 archipelago islands (zero mainland borders)',
    keyOfficerIds: ['ysra_hald', 'eira_hald', 'hakon_strom', 'freya_skarsdottir', 'haakon_greywake', 'torbjorn_saltbeard', 'astrid_kelp_eye']
  },
  thornwald: {
    polityId: 'thornwald',
    governanceModel: 'Imperial Forest Crown Bound by Ancient Guest Right & Woodland Moot',
    council: 'Thornhall Antler Court (Empress Maelin Thornhart, Prince Orren, Forest Lords)',
    chanceryTreasury: 'Thornhall Timber & Charcoal Dues Chamber',
    militaryCommand: 'Thornwald Woodland Host & Charcoal-Trench Wardens (24,000–30,000; Champion Garran Veld)',
    intelligenceWatch: 'Canopy Trackers & Hearth-Oath Wayhouse Keepers (Wardeness Brenna Moss)',
    religiousHierarchy: 'Sacred Guest Right & Elder-Grove Oath-Keepers',
    civilianGuilds: 'Thornwald Timber Guild (Mistress Rowena Briar) & Field-Surgeon Corps (Sela Fen)',
    provincialAuthority: 'Forest Vassals led by Lord Brennan Oakhart at Stag\'s Leap',
    keyOfficerIds: ['maelin_thornhart', 'orren_thornhart', 'brennan_oakhart', 'rowena_briar', 'garran_veld', 'brenna_moss', 'sela_fen']
  },
  veyrmark: {
    polityId: 'veyrmark',
    governanceModel: 'Sovereign Neutral Grand Duchy & Continental Elector Clearinghouse',
    council: 'Silvercross Neutrality Chancery (Grand Duke Othmar, Duchess-Consort Helena)',
    chanceryTreasury: 'Silvercross Mint & Neutrality Banking Guild (Master Banker Albrecht Silvermint)',
    militaryCommand: 'Veyrmark Bridge-Guards & Neutrality Escorts (6,500; sworn to defend treaty neutrality)',
    intelligenceWatch: 'Diplomatic Courier Exchange & Banking Credit Audits',
    religiousHierarchy: 'Neutral Toleration under Veyrmark Statute',
    civilianGuilds: 'Silvercross Bankers, Assayists, and River-Bridge Toll Keepers',
    provincialAuthority: 'Chartered Crossings of Silvercross, Othmar\'s Ford, Whitebridge, and Markstone',
    keyOfficerIds: ['othmar_veyrmark', 'helena_veyrmark', 'albrecht_silvermint']
  },
  lumenhold: {
    polityId: 'lumenhold',
    governanceModel: 'Theocratic Crown-State & Ecclesiastical Elector See (16,000 km², ~360k residents)',
    council: 'Lantern Conclave (Pontiff-King Aurelian IX, Arch-Prelate Solon Vane, Abbess Celeste Morn)',
    chanceryTreasury: 'Tithe-Chamber, Coronation Oil Vaults & Sanctuary Relief Almonry',
    militaryCommand: 'Order of the Golden Lantern Wardens (3,000 sanctuary guards; bound by Non-Aggression Canons)',
    intelligenceWatch: 'Travelling Confessors, Pilgrim Way-Registers & Archival Notary Seals',
    religiousHierarchy: 'Church of First Light — Three Wings: Constitutional Center (Aurelian IX), Strict Orthodox Doctrine (Arch-Prelate Solon Vane), Merciful Almoners & Hospitallers (Abbess Celeste Morn)',
    civilianGuilds: 'Pilgrim\'s Crossing Bell-Founders, Scriptorium Scribes, Saint\'s Rest Infirmaries',
    provincialAuthority: 'Abbey Precincts of Lumenhold, Saint\'s Rest, Pilgrim\'s Crossing, and Belltower Vale',
    keyOfficerIds: ['aurelian_ix', 'arch_prelate_solon', 'sister_celeste_morn']
  },
  marcher: {
    polityId: 'marcher',
    governanceModel: 'Tripartite Frontier Confederation of Border Lords & Free Towns',
    council: 'Marcher League Assembly (Marquess Valric Thornwall, Voivode Dragomir Vuković, Lord Cedric Ashbourne, Provost Gideon)',
    chanceryTreasury: 'Pass-Toll & River-Dike Mutual Defense Chest',
    militaryCommand: 'Marcher Border Levies & Vuković River Skiffs (6,500; Commander Sorin Blackwater)',
    intelligenceWatch: 'Frontier Signal-Posts & River-Crossing Scouts',
    religiousHierarchy: 'Border Parish Chaplains & Flood-Vigil Fellowships',
    civilianGuilds: 'Free-Town River Provosts (Provost Gideon of the River Ford), Dike-Masons & Toll-Keepers',
    provincialAuthority: 'Thornwall Keep, Vuković Watch, and Ashbourne Hold',
    keyOfficerIds: ['valric_thornwall', 'dragomir_vukovic', 'cedric_ashbourne', 'gideon_marches', 'sorin_blackwater']
  },
  hollow_crown: {
    polityId: 'hollow_crown',
    governanceModel: 'Unresolved Ancient Remnant (Pre-Compact Elyrath)',
    council: 'Unverified historical chronicles of Vhalzareth and the Pale Marshal',
    chanceryTreasury: 'None confirmed; subject to Seven Seals archaeological verification',
    militaryCommand: 'Severed Legions (historical, strictly separate from Darius Varkhan\'s modern Ashen Empire)',
    intelligenceWatch: 'Corroborated expedition reports and coastal beacon warnings only',
    religiousHierarchy: 'Pre-First-Light stone inscriptions (unresolved)',
    civilianGuilds: 'Uninhabited ruins and salvage prohibition zone',
    provincialAuthority: 'Hollow Crown Citadel & Elyrath Headland',
    keyOfficerIds: ['vhalzareth', 'pale_marshal']
  }
});

/**
 * Explicit character lineage, house, and institution links.
 * `lineageStatus`:
 *   - 'confirmed_canon'  : explicitly attested in Story Cards / World Atlas
 *   - 'expanded_canon'   : part of the structured realm-expansion cast or institutional tie
 *   - 'inferred_surname' : shared surname without verified bloodline (never fabricated as siblings)
 *   - 'unresolved'       : origin/kinship intentionally unconfirmed in canon archives
 */
export const CHARACTER_LINEAGE_MAP = Object.freeze({
  // Garamov Domain
  eldar_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: [], spouses: ['aliya_jamiyeva'], siblings: ['serella_garamov', 'togrul_garamov'], children: ['darian_garamov'], cousins: ['cassian_garamov'], auntsUncles: ['halvar_garamov'], allegianceHouseIds: ['house_garamov', 'black_banner_brotherhood'], patronageId: null, lineageStatus: 'confirmed_canon' },
  halvar_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: null, parents: ['vane_garamov'], spouses: [], siblings: ['roderan_garamov'], children: ['tovin_halvar', 'eydis_halvar'], niecesNephews: ['serella_garamov', 'eldar_garamov', 'togrul_garamov'], allegianceHouseIds: [], patronageId: null, lineageStatus: 'confirmed_canon', politicalStatus: 'independent_external_outlaw_no_succession_claim' },
  corvin_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: null, parents: [], spouses: [], siblings: [], children: [], cousins: ['eldar_garamov'], allegianceHouseIds: ['house_garamov'], patronageId: null, lineageStatus: 'confirmed_canon', politicalStatus: 'collateral_noble_no_office_or_command_parentage_unresolved' },
  eveline_rosenthal: { houseId: null, familyId: 'fam_rosenthal', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: ['darian_garamov'], allegianceHouseIds: ['house_garamov', 'veyrmark'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon', acknowledgedRelationship: 'mother_of_acknowledged_natural_child' },
  darian_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: ['eldar_garamov', 'eveline_rosenthal'], spouses: [], siblings: [], children: [], cousins: [], auntsUncles: ['serella_garamov', 'togrul_garamov'], greatUncles: ['halvar_garamov'], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon', dynasticStatus: 'acknowledged_natural_child_no_automatic_succession' },
  aliya_jamiyeva: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: [], spouses: ['eldar_garamov'], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: null, lineageStatus: 'confirmed_canon' },
  serella_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: ['eldar_garamov', 'togrul_garamov'], children: [], cousins: ['cassian_garamov'], auntsUncles: ['halvar_garamov'], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  cassian_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], cousins: ['eldar_garamov', 'serella_garamov'], allegianceHouseIds: ['house_garamov', 'veiled_court_circle'], patronageId: 'severic_nhal', lineageStatus: 'confirmed_canon' },
  togrul_garamov: { houseId: 'house_garamov', familyId: 'fam_garamov', institutionId: 'garamov_domain', parents: ['roderan_garamov', 'elira_garamov'], spouses: [], siblings: ['eldar_garamov', 'serella_garamov'], children: [], cousins: ['cassian_garamov'], auntsUncles: ['halvar_garamov'], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  cedric_ravenshield: { houseId: 'black_banner_brotherhood', familyId: 'fam_ravenshield', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood', 'house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  hadrik_stonehand: { houseId: 'black_banner_brotherhood', familyId: 'fam_stonehand', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood', 'house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  garran_holt: { houseId: 'house_garamov', familyId: 'fam_holt', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  harlan_wycliffe: { houseId: 'house_garamov', familyId: 'fam_wycliffe', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  ysabet_marlowe: { houseId: 'house_garamov', familyId: 'fam_marlowe', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'aliya_jamiyeva', lineageStatus: 'confirmed_canon' },
  mistress_elowen: { houseId: 'house_garamov', familyId: 'fam_elowen', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'aliya_jamiyeva', lineageStatus: 'confirmed_canon' },
  lucien_veyne: { houseId: 'house_garamov', familyId: 'fam_veyne', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  odran_voss: { houseId: 'house_garamov', familyId: 'fam_voss', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  kael_draven: { houseId: 'black_banner_brotherhood', familyId: 'fam_draven', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood'], patronageId: 'cedric_ravenshield', lineageStatus: 'confirmed_canon' },
  aldwin_crowe: { houseId: 'black_banner_brotherhood', familyId: 'fam_crowe', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood'], patronageId: 'cedric_ravenshield', lineageStatus: 'confirmed_canon' },
  seraphine_ashford: { houseId: 'black_banner_brotherhood', familyId: 'fam_ashford', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood'], patronageId: 'eldar_garamov', lineageStatus: 'confirmed_canon' },
  maren_coldwell: { houseId: 'house_garamov', familyId: 'fam_coldwell', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garamov'], patronageId: 'hadrik_stonehand', lineageStatus: 'confirmed_canon' },
  aveline_dorr: { houseId: null, familyId: 'fam_dorr', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: [], patronageId: null, lineageStatus: 'expanded_canon' },
  halric_sorne: { houseId: null, familyId: 'fam_sorne', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: [], patronageId: null, lineageStatus: 'expanded_canon' },
  dorrik_vask: { houseId: null, familyId: 'fam_vask', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: [], patronageId: null, lineageStatus: 'expanded_canon' },
  tavian_rusk: { houseId: 'black_banner_brotherhood', familyId: 'fam_rusk', institutionId: 'garamov_domain', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['black_banner_brotherhood', 'house_garamov'], patronageId: 'cedric_ravenshield', lineageStatus: 'expanded_canon' },

  // Garam Empire
  rovan_iii: { houseId: 'house_garam', familyId: 'fam_garam', institutionId: 'garam', parents: [], spouses: [], siblings: [], children: ['amara_garam'], allegianceHouseIds: ['house_garam'], patronageId: null, lineageStatus: 'confirmed_canon' },
  amara_garam: { houseId: 'house_garam', familyId: 'fam_garam', institutionId: 'garam', parents: ['rovan_iii'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_garam'], patronageId: 'rovan_iii', lineageStatus: 'confirmed_canon' },
  hadran_keld: { houseId: 'house_keld', familyId: 'fam_keld', institutionId: 'garam', parents: [], spouses: [], siblings: ['torvan_keld'], children: [], allegianceHouseIds: ['house_keld', 'house_garam'], patronageId: 'rovan_iii', lineageStatus: 'confirmed_canon' },
  torvan_keld: { houseId: 'house_keld', familyId: 'fam_keld', institutionId: 'garam', parents: [], spouses: [], siblings: ['hadran_keld'], children: [], allegianceHouseIds: ['house_keld', 'house_garam'], patronageId: 'rovan_iii', lineageStatus: 'confirmed_canon' },
  torsten_frostmane: { houseId: 'house_frostmane', familyId: 'fam_frostmane', institutionId: 'garam', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_frostmane', 'house_garam'], patronageId: null, lineageStatus: 'expanded_canon' },
  boren_kael: { houseId: 'house_frostmane', familyId: 'fam_kael', institutionId: 'garam', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_frostmane', 'house_garam'], patronageId: 'torsten_frostmane', lineageStatus: 'confirmed_canon' },

  // Valedorn Crownlands
  aldric_iii: { houseId: 'house_aldric_line', familyId: 'fam_aldric', institutionId: 'valedorn', parents: [], spouses: ['marielle_valemont'], siblings: [], children: ['edric_aldricson'], allegianceHouseIds: ['house_aldric_line'], patronageId: null, lineageStatus: 'confirmed_canon' },
  marielle_valemont: { houseId: 'house_valemont', familyId: 'fam_valemont', institutionId: 'valedorn', parents: [], spouses: ['aldric_iii'], siblings: [], children: ['isolde_valemont'], allegianceHouseIds: ['house_valemont'], patronageId: null, lineageStatus: 'confirmed_canon' },
  isolde_valemont: { houseId: 'house_valemont', familyId: 'fam_valemont', institutionId: 'valedorn', parents: ['marielle_valemont'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: null, lineageStatus: 'confirmed_canon' },
  elenora_valemont: { houseId: 'house_valemont', familyId: 'fam_valemont', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: 'isolde_valemont', lineageStatus: 'confirmed_canon' },
  edric_aldricson: { houseId: 'house_aldric_line', familyId: 'fam_aldric', institutionId: 'valedorn', parents: ['aldric_iii'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_aldric_line'], patronageId: 'aurelian_ix', lineageStatus: 'confirmed_canon' },
  roderic_vael: { houseId: 'house_vael', familyId: 'fam_vael', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_vael'], patronageId: null, lineageStatus: 'confirmed_canon' },
  maerwynn_solmere: { houseId: 'house_solmere', familyId: 'fam_solmere', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_solmere'], patronageId: null, lineageStatus: 'confirmed_canon' },
  elsbeth_goldmere: { houseId: 'house_goldmere', familyId: 'fam_goldmere', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_goldmere'], patronageId: null, lineageStatus: 'confirmed_canon' },
  oswin_ironholt: { houseId: 'house_ironholt', familyId: 'fam_ironholt', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_ironholt'], patronageId: null, lineageStatus: 'confirmed_canon' },
  mirelle_ashcombe: { houseId: 'house_goldmere', familyId: 'fam_ashcombe', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_goldmere'], patronageId: 'elsbeth_goldmere', lineageStatus: 'confirmed_canon' },
  lysa_quill: { houseId: 'chartered_cities_guild', familyId: 'fam_quill', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['chartered_cities_guild'], patronageId: null, lineageStatus: 'confirmed_canon' },
  aldric_bell: { houseId: 'chartered_cities_guild', familyId: 'fam_bell', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['chartered_cities_guild'], patronageId: 'lysa_quill', lineageStatus: 'confirmed_canon' },
  edwyn_marr: { houseId: 'house_valemont', familyId: 'fam_marr', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['chartered_cities_guild'], patronageId: null, lineageStatus: 'confirmed_canon' },
  corvin_hale: { houseId: 'house_aldric_line', familyId: 'fam_hale', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_aldric_line'], patronageId: null, lineageStatus: 'confirmed_canon' },
  mirena_vaust: { houseId: 'house_valemont', familyId: 'fam_vaust', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: 'isolde_valemont', lineageStatus: 'confirmed_canon' },
  maeron_dusk: { houseId: 'house_valemont', familyId: 'fam_dusk', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: 'isolde_valemont', lineageStatus: 'confirmed_canon' },
  othric_pell: { houseId: 'house_valemont', familyId: 'fam_pell_valedorn', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: 'isolde_valemont', lineageStatus: 'inferred_surname' },
  edrin_vale: { houseId: 'house_valemont', familyId: 'fam_vale_valedorn', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: null, lineageStatus: 'unresolved' },
  severic_nhal: { houseId: 'veiled_court_circle', familyId: 'fam_nhal', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['veiled_court_circle'], patronageId: null, lineageStatus: 'unresolved' },
  veyra_sorn: { houseId: 'peoples_rising_movement', familyId: 'fam_sorn', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['peoples_rising_movement'], patronageId: null, lineageStatus: 'confirmed_canon' },
  garrick_vane: { houseId: 'house_valemont', familyId: 'fam_vane_valedorn', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: null, lineageStatus: 'unresolved' },
  tomas_veyr: { houseId: 'house_valemont', familyId: 'fam_veyr', institutionId: 'valedorn', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_valemont'], patronageId: 'isolde_valemont', lineageStatus: 'confirmed_canon' },

  // Ashen Empire
  darius_varkhan: { houseId: 'house_varkhan', familyId: 'fam_varkhan', institutionId: 'ashen', parents: [], spouses: ['vaelora_varkhan'], siblings: [], children: ['nadir_varkhan', 'seraphine_varkhan'], allegianceHouseIds: ['house_varkhan'], patronageId: null, lineageStatus: 'confirmed_canon' },
  vaelora_varkhan: { houseId: 'house_varkhan', familyId: 'fam_varkhan', institutionId: 'ashen', parents: [], spouses: ['darius_varkhan'], siblings: [], children: ['nadir_varkhan', 'seraphine_varkhan'], allegianceHouseIds: ['house_varkhan'], patronageId: null, lineageStatus: 'confirmed_canon' },
  nadir_varkhan: { houseId: 'house_varkhan', familyId: 'fam_varkhan', institutionId: 'ashen', parents: ['darius_varkhan', 'vaelora_varkhan'], spouses: [], siblings: ['seraphine_varkhan'], children: [], allegianceHouseIds: ['house_varkhan'], patronageId: 'darius_varkhan', lineageStatus: 'confirmed_canon' },
  seraphine_varkhan: { houseId: 'house_varkhan', familyId: 'fam_varkhan', institutionId: 'ashen', parents: ['darius_varkhan', 'vaelora_varkhan'], spouses: [], siblings: ['nadir_varkhan'], children: [], allegianceHouseIds: ['house_varkhan'], patronageId: 'darius_varkhan', lineageStatus: 'confirmed_canon' },
  severan_korr: { houseId: 'aurevannis_chancery_vizierate', familyId: 'fam_korr', institutionId: 'ashen', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_varkhan', 'aurevannis_chancery_vizierate'], patronageId: 'darius_varkhan', lineageStatus: 'confirmed_canon' },
  mahir_qadren: { houseId: 'aurevannis_chancery_vizierate', familyId: 'fam_qadren', institutionId: 'ashen', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_varkhan'], patronageId: 'darius_varkhan', lineageStatus: 'confirmed_canon' },
  zahra_khalid: { houseId: 'aurevannis_chancery_vizierate', familyId: 'fam_khalid', institutionId: 'ashen', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['aurevannis_chancery_vizierate', 'house_varkhan'], patronageId: 'darius_varkhan', lineageStatus: 'expanded_canon' },
  qadir_al_senn: { houseId: 'aurevannis_chancery_vizierate', familyId: 'fam_al_senn', institutionId: 'ashen', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['aurevannis_chancery_vizierate'], patronageId: 'zahra_khalid', lineageStatus: 'confirmed_canon' },
  varek_ironlung: { houseId: 'aurevannis_chancery_vizierate', familyId: 'fam_ironlung', institutionId: 'ashen', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['aurevannis_chancery_vizierate'], patronageId: 'zahra_khalid', lineageStatus: 'confirmed_canon' },

  // Eastern Steppe Empire
  arslan_temur: { houseId: 'clan_temur', familyId: 'fam_temur', institutionId: 'steppe', parents: [], spouses: [], siblings: [], children: ['saran_temur'], allegianceHouseIds: ['clan_temur'], patronageId: null, lineageStatus: 'confirmed_canon' },
  saran_temur: { houseId: 'clan_temur', familyId: 'fam_temur', institutionId: 'steppe', parents: ['arslan_temur'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['clan_temur'], patronageId: 'arslan_temur', lineageStatus: 'confirmed_canon' },
  khasar_tegin: { houseId: 'clan_temur', familyId: 'fam_tegin', institutionId: 'steppe', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['clan_temur'], patronageId: 'arslan_temur', lineageStatus: 'confirmed_canon' },
  tumar_bek: { houseId: 'clan_bek_grazing_league', familyId: 'fam_bek', institutionId: 'steppe', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['clan_bek_grazing_league'], patronageId: null, lineageStatus: 'confirmed_canon' },
  aga_baysal: { houseId: 'clan_bek_grazing_league', familyId: 'fam_baysal', institutionId: 'steppe', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['clan_bek_grazing_league'], patronageId: null, lineageStatus: 'confirmed_canon' },

  // Avarran High Empire
  yseld_avarenne: { houseId: 'house_avarenne', familyId: 'fam_avarenne', institutionId: 'avarran', parents: [], spouses: [], siblings: [], children: ['corin_avarenne'], allegianceHouseIds: ['house_avarenne'], patronageId: null, lineageStatus: 'confirmed_canon' },
  corin_avarenne: { houseId: 'house_avarenne', familyId: 'fam_avarenne', institutionId: 'avarran', parents: ['yseld_avarenne'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_avarenne', 'avarran_pass_council'], patronageId: 'yseld_avarenne', lineageStatus: 'expanded_canon' },
  mira_solen: { houseId: 'avarran_pass_council', familyId: 'fam_solen', institutionId: 'avarran', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['avarran_pass_council', 'house_avarenne'], patronageId: 'yseld_avarenne', lineageStatus: 'expanded_canon' },
  caelia_varden: { houseId: 'house_avarenne', familyId: 'fam_varden', institutionId: 'avarran', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_avarenne'], patronageId: 'yseld_avarenne', lineageStatus: 'confirmed_canon' },
  renna_vale: { houseId: 'avarran_pass_council', familyId: 'fam_vale_avarran', institutionId: 'avarran', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['avarran_pass_council'], patronageId: 'mira_solen', lineageStatus: 'unresolved' },
  davin_cragborn: { houseId: 'avarran_pass_council', familyId: 'fam_cragborn', institutionId: 'avarran', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['avarran_pass_council'], patronageId: null, lineageStatus: 'confirmed_canon' },

  // Ordel River Empire
  talia_ordel: { houseId: 'house_ordel', familyId: 'fam_ordel', institutionId: 'ordel', parents: [], spouses: [], siblings: ['cassander_ordel'], children: [], allegianceHouseIds: ['house_ordel'], patronageId: null, lineageStatus: 'confirmed_canon' },
  cassander_ordel: { houseId: 'house_ordel', familyId: 'fam_ordel', institutionId: 'ordel', parents: [], spouses: [], siblings: ['talia_ordel'], children: [], allegianceHouseIds: ['house_ordel'], patronageId: 'talia_ordel', lineageStatus: 'expanded_canon' },
  verena_bargewell: { houseId: 'five_mouths_syndicate', familyId: 'fam_bargewell', institutionId: 'ordel', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['five_mouths_syndicate', 'house_ordel'], patronageId: null, lineageStatus: 'expanded_canon' },
  dain_orrow: { houseId: 'house_ordel', familyId: 'fam_orrow', institutionId: 'ordel', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_ordel'], patronageId: 'talia_ordel', lineageStatus: 'confirmed_canon' },
  jorin_vass: { houseId: 'house_ordel', familyId: 'fam_vass', institutionId: 'ordel', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_ordel'], patronageId: 'talia_ordel', lineageStatus: 'confirmed_canon' },
  mina_pell: { houseId: 'five_mouths_syndicate', familyId: 'fam_pell_ordel', institutionId: 'ordel', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['five_mouths_syndicate'], patronageId: 'verena_bargewell', lineageStatus: 'inferred_surname' },
  hesper_vane: { houseId: 'five_mouths_syndicate', familyId: 'fam_vane_ordel', institutionId: 'ordel', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['five_mouths_syndicate', 'house_ordel'], patronageId: 'jorin_vass', lineageStatus: 'unresolved' },

  // Skeld Maritime Empire
  ysra_hald: { houseId: 'sea_clan_hald', familyId: 'fam_hald', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: ['eira_hald'], allegianceHouseIds: ['sea_clan_hald'], patronageId: null, lineageStatus: 'confirmed_canon' },
  eira_hald: { houseId: 'sea_clan_hald', familyId: 'fam_hald', institutionId: 'skeld', parents: ['ysra_hald'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['sea_clan_hald'], patronageId: 'ysra_hald', lineageStatus: 'confirmed_canon' },
  haakon_greywake: { houseId: 'sea_clan_hald', familyId: 'fam_greywake', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['sea_clan_hald'], patronageId: 'ysra_hald', lineageStatus: 'confirmed_canon' },
  hakon_strom: { houseId: 'skeld_admiralty_shipwrights', familyId: 'fam_strom', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['skeld_admiralty_shipwrights', 'sea_clan_hald'], patronageId: 'ysra_hald', lineageStatus: 'expanded_canon' },
  freya_skarsdottir: { houseId: 'skeld_admiralty_shipwrights', familyId: 'fam_skarsdottir', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['skeld_admiralty_shipwrights'], patronageId: null, lineageStatus: 'expanded_canon' },
  torbjorn_saltbeard: { houseId: 'skeld_admiralty_shipwrights', familyId: 'fam_saltbeard', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['skeld_admiralty_shipwrights'], patronageId: 'hakon_strom', lineageStatus: 'confirmed_canon' },
  astrid_kelp_eye: { houseId: 'skeld_admiralty_shipwrights', familyId: 'fam_kelp_eye', institutionId: 'skeld', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['skeld_admiralty_shipwrights'], patronageId: 'freya_skarsdottir', lineageStatus: 'confirmed_canon' },

  // Thornwald Empire
  maelin_thornhart: { houseId: 'house_thornhart', familyId: 'fam_thornhart', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: ['orren_thornhart'], allegianceHouseIds: ['house_thornhart'], patronageId: null, lineageStatus: 'confirmed_canon' },
  orren_thornhart: { houseId: 'house_thornhart', familyId: 'fam_thornhart', institutionId: 'thornwald', parents: ['maelin_thornhart'], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_thornhart'], patronageId: 'maelin_thornhart', lineageStatus: 'confirmed_canon' },
  garran_veld: { houseId: 'house_thornhart', familyId: 'fam_veld', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_thornhart'], patronageId: 'maelin_thornhart', lineageStatus: 'confirmed_canon' },
  brennan_oakhart: { houseId: 'house_oakhart_timber_guild', familyId: 'fam_oakhart', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_oakhart_timber_guild', 'house_thornhart'], patronageId: null, lineageStatus: 'expanded_canon' },
  rowena_briar: { houseId: 'house_oakhart_timber_guild', familyId: 'fam_briar', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_oakhart_timber_guild'], patronageId: 'maelin_thornhart', lineageStatus: 'expanded_canon' },
  brenna_moss: { houseId: 'house_oakhart_timber_guild', familyId: 'fam_moss', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_oakhart_timber_guild', 'house_thornhart'], patronageId: null, lineageStatus: 'confirmed_canon' },
  sela_fen: { houseId: 'house_oakhart_timber_guild', familyId: 'fam_fen', institutionId: 'thornwald', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['house_thornhart'], patronageId: 'maelin_thornhart', lineageStatus: 'confirmed_canon' },

  // Principality of Veyrmark
  othmar_veyrmark: { houseId: 'house_veyrmark', familyId: 'fam_veyrmark', institutionId: 'veyrmark', parents: [], spouses: ['helena_veyrmark'], siblings: [], children: [], allegianceHouseIds: ['house_veyrmark'], patronageId: null, lineageStatus: 'confirmed_canon' },
  helena_veyrmark: { houseId: 'house_veyrmark', familyId: 'fam_veyrmark', institutionId: 'veyrmark', parents: [], spouses: ['othmar_veyrmark'], siblings: [], children: [], allegianceHouseIds: ['house_veyrmark', 'silvercross_banking_guild'], patronageId: null, lineageStatus: 'expanded_canon' },
  albrecht_silvermint: { houseId: 'silvercross_banking_guild', familyId: 'fam_silvermint', institutionId: 'veyrmark', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['silvercross_banking_guild', 'house_veyrmark'], patronageId: 'othmar_veyrmark', lineageStatus: 'expanded_canon' },

  // Theocracy of Lumenhold
  aurelian_ix: { houseId: 'church_first_light_order', familyId: 'fam_aurelian_see', institutionId: 'lumenhold', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['church_first_light_order'], patronageId: null, lineageStatus: 'confirmed_canon' },
  arch_prelate_solon: { houseId: 'church_first_light_order', familyId: 'fam_solon_vane', institutionId: 'lumenhold', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['church_first_light_order'], patronageId: 'aurelian_ix', lineageStatus: 'expanded_canon' },
  sister_celeste_morn: { houseId: 'church_first_light_order', familyId: 'fam_morn', institutionId: 'lumenhold', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['church_first_light_order'], patronageId: null, lineageStatus: 'expanded_canon' },

  // Marcher League
  valric_thornwall: { houseId: 'marcher_league_houses', familyId: 'fam_thornwall', institutionId: 'marcher', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['marcher_league_houses'], patronageId: null, lineageStatus: 'confirmed_canon' },
  dragomir_vukovic: { houseId: 'marcher_league_houses', familyId: 'fam_vukovic', institutionId: 'marcher', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['marcher_league_houses'], patronageId: null, lineageStatus: 'confirmed_canon' },
  cedric_ashbourne: { houseId: 'marcher_league_houses', familyId: 'fam_ashbourne', institutionId: 'marcher', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['marcher_league_houses', 'house_valemont'], patronageId: null, lineageStatus: 'confirmed_canon' },
  gideon_marches: { houseId: 'marcher_league_houses', familyId: 'fam_gideon_ford', institutionId: 'marcher', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['marcher_league_houses'], patronageId: 'dragomir_vukovic', lineageStatus: 'expanded_canon' },
  sorin_blackwater: { houseId: 'marcher_league_houses', familyId: 'fam_blackwater', institutionId: 'marcher', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['marcher_league_houses'], patronageId: 'dragomir_vukovic', lineageStatus: 'confirmed_canon' },

  // Hollow Crown
  vhalzareth: { houseId: 'hollow_crown_remnant', familyId: 'fam_elyrath_ancient', institutionId: 'hollow_crown', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['hollow_crown_remnant'], patronageId: null, lineageStatus: 'unresolved' },
  pale_marshal: { houseId: 'hollow_crown_remnant', familyId: 'fam_elyrath_ancient', institutionId: 'hollow_crown', parents: [], spouses: [], siblings: [], children: [], allegianceHouseIds: ['hollow_crown_remnant'], patronageId: 'vhalzareth', lineageStatus: 'unresolved' },
  ilyan_serat:{houseId:null,familyId:'fam_serat',institutionId:'veyrmark',parents:[],spouses:[],siblings:[],children:[],allegianceHouseIds:[],patronageId:null,lineageStatus:'new_character'},
  haldor_skarn:{houseId:'clan_skarn_harbour',familyId:'fam_skarn',institutionId:'skeld',parents:[],spouses:[],siblings:[],children:[],allegianceHouseIds:['clan_skarn_harbour'],patronageId:null,lineageStatus:'new_character'},
  rhela_taryn:{houseId:null,familyId:'fam_taryn',institutionId:'ordel',parents:[],spouses:[],siblings:[],children:[],allegianceHouseIds:[],patronageId:null,lineageStatus:'new_character'},
  berric_kest:{houseId:'grey_pennon_company',familyId:'fam_kest',institutionId:'marcher',parents:[],spouses:[],siblings:[],children:[],allegianceHouseIds:['grey_pennon_company'],patronageId:null,lineageStatus:'new_character'},
  tavren_sarven:{houseId:'house_sarven',familyId:'fam_sarven',institutionId:'steppe',parents:[],spouses:[],siblings:['edran_sarven'],children:[],allegianceHouseIds:['house_sarven'],patronageId:null,lineageStatus:'new_character'},
  edran_sarven:{houseId:'house_sarven',familyId:'fam_sarven',institutionId:'steppe',parents:[],spouses:[],siblings:['tavren_sarven'],children:[],allegianceHouseIds:['house_sarven'],patronageId:null,lineageStatus:'new_character'}
});

/**
 * Supplemental Political Archive Register:
 * Dedicated archival dossiers for all 12 Regional Leaders, 15 Expanded Cast officers,
 * and key Houses/Orders/Guilds so every active political actor has real lore depth
 * without mutating the 10 Core Story Cards or 1,015 Extended Story Cards.
 */
export const POLITICAL_ARCHIVE_CARDS = Object.freeze([
  { id: 'pol_halvar_garamov', title: 'Halvar Garamov — The Ash-Reaver', type: 'External Character Register', keys: 'halvar_garamov, ash-reaver, the unpardoned, frost-hounds, outer garam, wolfhaven, rimegard, roderan, harrow', entry: 'Halvar Garamov is Roderan’s younger brother and Vane’s younger son. A former Frost-Vanguard scout-captain, he leads fifteen independent Unpardoned outside the Garamov Domain. He has no office, succession claim, Domain command or Crown commission. Campaign intelligence about Harrow remains source-bounded.', summary: 'Independent paternal uncle of Eldar; sober winter-raider and leader of the Unpardoned, based outside the closed frontier.' },
  // 12 Regional Leaders Archival Dossiers
  { id: 'pol_boren_kael', title: 'Castellan Boren Kael — Wolfhaven Sledge-Ramp', type: 'Regional Leader Register', keys: 'boren_kael, wolfhaven, garam, sledge-ramp, logistics', entry: 'Castellan Boren Kael oversees Rimegard\'s timber sledge-ramps out of Wolfhaven. Bound to Jarl Torsten Frostmane\'s northern quarry lines, he suspects deliberate sabotage of hauling cables ahead of winter.', summary: 'Wolfhaven logistics officer guarding Rimegard\'s winter sledge-ramp.' },
  { id: 'pol_maren_coldwell', title: 'Stewardess Maren Coldwell — Frostgate Outer Hall', type: 'Regional Leader Register', keys: 'maren_coldwell, frostgate_outer_hall, garamov_domain, compact', entry: 'Stewardess Maren Coldwell administers Frostgate Outer Hall outside the Closed Frontier pillars. Even royal messengers from King Rovan III must present Eldar Garamov\'s black-waxed writ before crossing.', summary: 'Senior Outer-Hall clerk enforcing Garamov Closed-Frontier entry law.' },
  { id: 'pol_qadir_al_senn', title: 'Archivist Qadir al-Senn — Quillspire Chancery', type: 'Regional Leader Register', keys: 'qadir_al_senn, quillspire, ashen, chancery, ledger', entry: 'Nine-Ledger Qadir audits northern Ashen supply columns from Quillspire under Vizier Zahra al-Khalid. Privately he backs Prince Nadir\'s warning that three simultaneous border roads will bankrupt Aurevannis.', summary: 'Quillspire jurist auditing Ashen military overextension.' },
  { id: 'pol_varek_ironlung', title: 'Foreman Varek Ironlung — Cinderforge Foundry Master', type: 'Regional Leader Register', keys: 'varek_ironlung, cinderforge, ashen, foundry, steel', entry: 'Foreman Varek Ironlung commands the smelting guilds of Cinderforge. He resists Marshal Severan Korr\'s conscription of skilled smiths into Legion drafts, insisting Ironvale pig-iron and charcoal win wars.', summary: 'Cinderforge master smith defending guild autonomy against Legion drafts.' },
  { id: 'pol_aga_baysal', title: 'Aga Baysal of the Wells — Kara-Kuduk Oasis Elder', type: 'Regional Leader Register', keys: 'aga_baysal, kara_kuduk, steppe, cisterns, hospitality', entry: 'Keeper of the Seven Cisterns at Kara-Kuduk, Aga Baysal enforces steppe sanctuary law and water-shares between Arslan Temur\'s envoys and Tumar Bek\'s western grazing clans.', summary: 'Oasis elder arbitrating water-shares between Steppe clans.' },
  { id: 'pol_davin_cragborn', title: 'Pass-Lord Davin Cragborn — Grey Pass Bastion', type: 'Regional Leader Register', keys: 'davin_cragborn, grey_pass_bastion, avarran, pass council', entry: 'Hereditary Pass-Lord Davin Cragborn guards the Grey Pass toll gates and opposes Roadwright Renna Vale\'s wider switchbacks, fearing Chancellor Mira Solen\'s reforms will strip pass-lord tolls.', summary: 'Conservative Avarran Pass-Lord resisting road-toll modernization.' },
  { id: 'pol_hesper_vane', title: 'Lock-Master Hesper Vane — Crown Sluice-Gates', type: 'Regional Leader Register', keys: 'hesper_vane, crown_sluice, ordel, river, flood-gates', entry: 'Lock-Master Hesper Vane measures Ordel river gauges under River Marshal Jorin Vass. Despite sharing a surname with Valedorn\'s Garrick Vane (no confirmed bloodline), his sole loyalty is to downstream flood safety.', summary: 'Ordel sluice-keeper controlling flood-gates and grain-barge draft.' },
  { id: 'pol_torbjorn_saltbeard', title: 'Harbormaster Torbjorn Saltbeard — Saltspire Quay', type: 'Regional Leader Register', keys: 'torbjorn_saltbeard, saltspire, skeld, salt, iron-boom', entry: 'Harbormaster Torbjorn Saltbeard inspects salt-fleet manifests at Saltspire under High Admiral Hakon Strom\'s tariffs, walking a tightrope between smuggler syndicates and Sea-Empress Ysra Hald\'s gallows.', summary: 'Saltspire customs captain balancing tonnage law against smugglers.' },
  { id: 'pol_astrid_kelp_eye', title: 'Captain Astrid Kelp-Eye — Reefwatch Shoal Beacon', type: 'Regional Leader Register', keys: 'astrid_kelp_eye, reefwatch_light, skeld, shoals, pilot', entry: 'Mist-Pilot Astrid Kelp-Eye maintains secret shoal-depth charts for Skeld\'s western sea approaches, working closely with Shipwright-Matron Freya Skarsdottir to guide timber hulls through Grey Sea fog.', summary: 'Skeld mist-pilot guarding shifting shoal navigation charts.' },
  { id: 'pol_brenna_moss', title: 'Wardeness Brenna Moss — Hearth-Oath Wayhouse', type: 'Regional Leader Register', keys: 'brenna_moss, hearth_oath, thornwald, guest right', entry: 'Keeper of the Hearth-Oath Wayhouse beneath Thornwald\'s eastern oaks, Brenna Moss upholds sacred Guest Right even when rival envoys from Ordel and Ashen shelter under the same roof.', summary: 'Thornwald hearth-keeper enforcing inviolable Guest Right.' },
  { id: 'pol_aldric_bell', title: 'Provost Aldric Bell — Redmill Chartered Market', type: 'Regional Leader Register', keys: 'aldric_bell, redmill_market, valedorn, chartered cities, bread', entry: 'Provost Aldric Bell regulates flour prices and merchant bills at Redmill Market alongside Elector Magister Lysa Quill, tracking Goldmere grain wagons as the true gauge of Valedorn stability.', summary: 'Redmill market bailiff anchoring the Chartered Cities Elector vote.' },
  { id: 'pol_sorin_blackwater', title: 'Commander Sorin Blackwater — Vuković Riverwatch', type: 'Regional Leader Register', keys: 'sorin_blackwater, vukovic_watch, marcher, river marches', entry: 'Commander Sorin Blackwater directs Marcher League skiff patrols along the Ordel-Steppe river bend under Voivode Dragomir Vuković, guarding free-town dikes against foreign tax collectors.', summary: 'Marcher League river-scout commander at Vuković Watch.' },

  // Key Institutional & Dynasty Charters
  { id: 'pol_church_first_light', title: 'Church of First Light — Ecclesiastical Hierarchy & Factions', type: 'Institutional Charter', keys: 'lumenhold, church_first_light, aurelian_ix, arch_prelate_solon, sister_celeste_morn', entry: 'Seated in Lumenhold (16,000 km², ~360,000 residents), the Church of First Light holds an Elector vote and Coronation Oil. Pontiff-King Aurelian IX mediates between Arch-Prelate Solon Vane\'s strict Orthodox wing (demanding formal bloodline orthodoxy) and Abbess Celeste Morn\'s Merciful Almoners (prioritizing famine relief and civilian sanctuary).', summary: 'Three-wing ecclesiastical structure governing Lumenhold and Coronation legitimacy.' },
  { id: 'pol_veyrmark_banking', title: 'Silvercross Neutrality Statute & Banking Guild', type: 'Institutional Charter', keys: 'veyrmark, silvercross, othmar_veyrmark, helena_veyrmark, albrecht_silvermint', entry: 'Under Grand Duke Othmar, Duchess-Consort Helena, and Master Banker Albrecht Silvermint, Silvercross serves as the continent\'s neutral diplomatic clearinghouse and sovereign debt vault. Defaulting claimants lose credit across six realms.', summary: 'Neutral banking clearinghouse underwriting continental diplomacy and war credit.' },
  { id: 'pol_avarran_pass_council', title: 'Avarran Pass Council & Mountain Succession', type: 'Institutional Charter', keys: 'avarran, falcrest, yseld_avarenne, corin_avarenne, mira_solen', entry: 'Empress Yseld Avarenne rules Avarra\'s 240,000 km² highland barrier alongside Heir Prince Corin Avarenne and Chancellor Lady Mira Solen, who balance modernizing roadwrights against hereditary Pass-Lords.', summary: 'Falcrest crown-and-council equilibrium over western mountain passes.' },
  { id: 'pol_ordel_delta_guilds', title: 'Ordel Sluice-Board & Five-Mouths Delta Syndicate', type: 'Institutional Charter', keys: 'ordel, tiravel, five_mouths, talia_ordel, cassander_ordel, verena_bargewell', entry: 'Empress Talia Ordel and High Steward Cassander Ordel govern Ordel\'s 310,000 km² hydraulic empire in uneasy partnership with Guildmistress Verena Bargewell\'s Five-Mouths Delta Syndicate, which finances continental grain barges.', summary: 'River crown and merchant syndicate controlling Ordel freight tonnage.' },
  { id: 'pol_skeld_captains_thing', title: 'Skeld Captains\' Thing & Saltspire Shipwrights', type: 'Institutional Charter', keys: 'skeld, krakens_reach, saltspire, ysra_hald, hakon_strom, freya_skarsdottir', entry: 'Sea-Empress Ysra Hald\'s island empire (180,000 km², zero mainland borders) balances High Admiral Hakon Strom\'s hawkish tariff fleet against Shipwright-Matron Freya Skarsdottir\'s timber-supply shipyards.', summary: 'Maritime naval council and shipyard guild governing Skeld sea lanes.' },
  { id: 'pol_thornwald_forest_moot', title: 'Thornwald Woodland Moot & Timber Guilds', type: 'Institutional Charter', keys: 'thornwald, thornhall, stags_leap, maelin_thornhart, brennan_oakhart, rowena_briar', entry: 'Empress Maelin Thornhart upholds the Charcoal Line and Guest Right while balancing Lord Brennan Oakhart\'s conservative forest vassals against Mistress Rowena Briar\'s cross-border timber & charcoal guild.', summary: 'Woodland crown balancing conservative forest lords with timber exports.' }
,
  {id:'peak_ilyan_serat',title:'Ilyan Serat — The Two-Ledger Witness',type:'New Character Register',keys:'ilyan serat, silvercross, translation, customary law',entry:'Ilyan Serat is a comparative jurist shaped by Ordel written law and Steppe customary testimony. He distinguishes translation, interpretation and proof; he has no universal access to either culture’s records.',summary:'A bicultural legal scholar whose neutrality is tested by the people he understands.'},
  {id:'peak_haldor_skarn',title:'Jarl Haldor Skarn — Sea-Wolf Cove',type:'New Character Register',keys:'haldor skarn, seawolf cove, skeld, articles of the sea',entry:'Haldor Skarn presides over local harbour custom within Skeld. His chronic inflammatory joint condition requires practical adaptations; it does not establish incapacity, cure, successor or command of the settlement garrison.',summary:'A locally bounded harbour jarl whose illness tests delegation and continuity.'},
  {id:'peak_rhela_taryn',title:'Rhela Taryn — The River Oath',type:'New Character Register',keys:'rhela taryn, troutmarket, ordel, customary rights',entry:'Rhela Taryn advocates for Troutmarket households through local petitions and customary-rights hearings. Her conflict with Edran Sarven grows from a genuine formative bond and opposing views of hereditary authority, not predetermined betrayal.',summary:'A community advocate whose principles make a once-intimate bond difficult.'},
  {id:'peak_berric_kest',title:'Berric Kest — The Contract Captain',type:'New Character Register',keys:'berric kest, grey pennon, free company, marcher',entry:'Berric Kest leads the Grey Pennon as an independent contractor. Its strength is never fixed without a dated muster; payment, provisions, transport and terms determine service.',summary:'A commercial military captain whose allegiance follows enforceable obligations and survival.'},
  {id:'peak_tavren_sarven',title:'Tavren Sarven — The Younger Son',type:'New Character Register',keys:'tavren sarven, house sarven, steppe, inheritance',entry:'Tavren Sarven maintains the modest House Sarven household while his elder brother Edran lives across cultural boundaries. Resentment comes from unequal recognition and responsibility, not predetermined treachery.',summary:'A household steward whose self-worth is strained by sibling comparison.'},
  {id:'peak_edran_sarven',title:'Edran Sarven — The Heir of Two Fires',type:'New Character Register',keys:'edran sarven, house sarven, steppe, ordel, fosterage',entry:'Edran Sarven is the elder son of a minor Steppe household, fostered by agreement in an Ordel river community. He returns as a fallible warrior-heir with obligations to both communities; he is not a Lion Crown claimant.',summary:'A cross-culturally raised warrior-heir whose birthright and adopted obligations collide.'}  ,{ id: 'independent_deren_kaust', title: 'Deren Kaust — The Muster Steward', type: 'Independent Character Register', keys: 'deren_kaust, grey_pennon_company, marcher, muster steward, Berric Kest, contract review', entry: 'Deren Kaust is Grey Pennon\'s senior contract and muster officer and second-in-command under Berric Kest. Berric remains the company commander and final contract authority. Deren verifies dated personnel returns, equipment, provisions and client terms, then prepares recommendations. Grey Pennon has no fixed standing strength; each deployment requires a dated, verified muster. A recommendation is not an accepted contract, and no personnel may depart before Berric\'s approval and verification of lawful route access, provisions and payment bond. Deren may command a detachment only when Berric expressly delegates it.', summary: 'Grey Pennon contract-and-muster officer under commander Berric Kest; no fixed company strength.' },

  { id: 'independent_tavian_rusk', title: 'Tavian Rusk — The Iron Thread and the Breach-Reader', type: 'Black Banner Character Register', keys: 'tavian_rusk, Black Banner, Sergeant-Major, Field Roll, Returning Line, siege engineering, four-load survey', entry: 'Tavian Rusk is the Black Banner’s Sergeant-Major and Keeper of the Field Roll, included within the existing 1,000 sworn. His Returning Line (Anchor, Count, Return) trains disciplined rally, soldier accountability and wounded recovery under Cedric’s operational command and Aldwin’s deployment/readiness remit. His earlier engineering work includes the Sallow Gallery failure, after which he developed a four-load survey of face, joints, foundation and load path. He may provide technical advice only on an explicit paid assignment to a named active siege after one full readiness day. He cannot initiate a siege, command troops, override Cedric or guarantee a breach.', summary: 'Senior NCO of the existing Black Banner with a bounded four-load siege-engineering specialism; no independent command.' },
  { id: 'independent_arven_talm', title: 'Arven Talm — The Hearth Voice', type: 'Independent Character Register', keys: 'arven_talm, lumenhold, lay preacher, relief speaker, east lantern steps', entry: 'Arven Talm is a common-born First Light lay preacher and relief speaker from Lumenhold. A past speech at the East Lantern Steps was misrepeated as a call to seize a relief store; Arven publicly corrected it. He is not ordained, makes no doctrine and commands no crowd or militia. His work depends on invitation, truthful public speech and consent.', summary: 'Lay relief speaker whose public influence is bounded by consent and office.' },
  { id: 'independent_kerran_vale', title: 'Kerran Vale — The Iron Writ', type: 'Independent Character Register', keys: 'kerran_vale, valedorn, custody examiner, sealed records, chain of custody', entry: 'Kerran Vale is a common-born Crown Custody Examiner in Valedorn. He records custodians, handovers, seals and copies; he does not issue warrants, adjudicate guilt or command guards. An early custody review exposed an unobserved transfer, teaching him to distinguish a custody gap from proof that a document was altered. His current remit is limited to custody review under written scope.', summary: 'Custody examiner who distinguishes procedural gaps from findings of guilt.' },
  { id: 'pol_deep_reach_master', title: 'The Deep Reach — Subsurface Works Register', type: 'Subsurface Institutional Register', keys: 'deep reach, subsurface, survey, engineering, waterworks, logistics, korvin varga, garamov domain, frost-ledger', entry: 'The Deep Reach is a compartmentalized subsurface engineering, survey, industrial, waterworks and logistics service beneath and beyond the northern mountain system. Its 91,200 km² figure is a cumulative five-stratum network-equivalent, not new surface territory. It has about 3,400 km of mapped arterial galleries, no registered entrance inside the surveyed Garamov Domain, no added surface settlements or census population, and no connection to the ordinary province graph. Eldar Garamov holds ultimate sovereign authority; Korvin Varga administers operations.', summary: 'Five-stratum subsurface service under Eldar’s sovereign authority and Korvin’s operational administration.' },
  { id: 'pol_korvin_varga', title: 'Korvin Varga — The Frost-Ledger', type: 'Subsurface Character Register', keys: 'korvin varga, frost-ledger, deep reach, ironvale, cartographer, subsurface steward', entry: 'Korvin Varga, forty-nine at Campaign Day 1, formerly served as Chief Sub-Surface Cartographer in Ironvale. Over seventeen years he reclaimed viable fragments of abandoned First Empire underworks and brought independent surveyors, miners, repair crews, waterway operators and specialist contractors into a documented service. He holds the most complete modern operational survey, not a complete map. His authority is operational and subordinate to Eldar Garamov; he cannot command the Black Banner, Domain troops or constitutional institutions.', summary: 'Former Ironvale cartographer and operational steward of the Deep Reach; subordinate to Eldar.' },
  { id: 'pol_deep_reach_five_measures', title: 'The Five Measures — Deep Reach Command', type: 'Subsurface Institutional Register', keys: 'five measures, deep reach command, administration, mining, waterways, intelligence, safety', entry: 'Korvin’s internal portfolios cover administration and personnel; extraction and industrial output; waterways and transport; intelligence validation and source protection; and site safety, lawful access and emergency response. The Five Measures administer delegated work only. They are not sovereign offices and cannot override Eldar or Korvin.', summary: 'Five bounded operational portfolios for a governable subsurface service.' },
  { id: 'pol_deep_reach_history', title: 'Elyrathi Office of Deep Works — The Underworks', type: 'Subsurface Historical Register', keys: 'elyrath, first empire, deep works, aqueduct, subterranean, seven seals', entry: 'The oldest Deep Reach infrastructure is attributed to the Forgotten First Empire’s Elyrathi Office of Deep Works. Its original functions included drainage, protected mineral transfer, water management, selected emergency stores and limited military logistics. After Elyrath fell, successor powers sealed, flooded or divided access. The Seven Seals are historical and legal safeguards, never supernatural mechanisms. Exact dates and every belligerent remain unestablished.', summary: 'Grounded First Empire engineering origins and post-collapse containment.' },
  { id: 'pol_deep_reach_broken_crown', title: 'The Broken Crown — Upper Imperial Works', type: 'Subsurface Location Register', keys: 'broken crown, deep reach, first empire, upper galleries, archive', entry: 'The Broken Crown contains surviving upper service galleries, drainage works, inspection chambers and partial archive rooms. Some passages are surveyed, some collapsed and others remain closed. Recovered slate fragments are evidence of engineering and historic use, not a complete underground chart.', summary: 'Upper stratum of recovered imperial service galleries and records.' },
  { id: 'pol_deep_reach_black_flumes', title: 'The Black Flumes — Subterranean Waterways', type: 'Subsurface Infrastructure Register', keys: 'black flumes, waterways, reservoirs, freight, drainage, deep reach', entry: 'The Black Flumes are monitored waterways, transfer chambers, reservoirs and drainage corridors. Only inspected channels are navigable. Water-level changes, contamination, blockage and structural failure can interrupt movement. They do not create a surface route into the Garamov Domain or bypass the closed-frontier law by default.', summary: 'Subterranean water and limited freight network with serious physical vulnerabilities.' },
  { id: 'pol_deep_reach_sunken_veins', title: 'The Sunken Veins — Gemstone Extraction', type: 'Subsurface Economic Register', keys: 'sunken veins, ruby, sapphire, emerald, amethyst, corundum, beryl, mine seven', entry: 'The Sunken Veins contain finite surveyed deposits of corundum (rubies and sapphires), beryl (including emeralds), amethyst-bearing quartz and industrial minerals. Output depends on safe access, labor, tools, drainage and buyers. Skeld pearls are imported merchandise, not locally mined resources. Korvin regulates sales volume to prevent market exposure and price collapse.', summary: 'Finite gemstone economy whose output and market exposure must be managed.' },
  { id: 'pol_deep_reach_iron_veins', title: 'The Iron Veins — Industrial Undercroft', type: 'Subsurface Industrial Register', keys: 'iron veins, foundry, workshops, tools, repair, document conservation, equipment', entry: 'The Iron Veins house repair shops, managed metalworking, equipment stores, document conservation, official stamping and tool-marking facilities. Production is constrained by imported fuel, timber, selected metals, medicines, skilled labour and safe exhaust management. The workshops are not an unlimited arms industry and do not generate free military supplies.', summary: 'Repair, processing and equipment district with finite inputs.' },
  { id: 'pol_deep_reach_crownless', title: 'The Crownless Deep — Restricted Lower Works', type: 'Subsurface Location Register', keys: 'crownless deep, flooded tiers, sealed bulkheads, first empire, lost archives', entry: 'The Crownless Deep is the least understood lower stratum. It includes flooded chambers, collapsed galleries, sealed First Empire installations and unverified survey fragments. Korvin has not completed its exploration and no character possesses a complete map. Access and discoveries require physical evidence and remain open campaign questions.', summary: 'Unmapped lower infrastructure; its condition and contents remain uncertain.' },
  { id: 'pol_deep_reach_ledgerhouse', title: 'The Ledgerhouse — Accounts and Obligations', type: 'Subsurface Work Organization Register', keys: 'ledgerhouse, records, compensation, accounts, cargo, korvin', entry: 'The Ledgerhouse preserves internal accounts, written work terms, compensation records, cargo manifests and operational archives. It distinguishes verified obligations from disputed entries and hears requests for correction. A sovereign audit can identify missing records, disputed payments or unsafe contracting practices; an entry alone is not a finding of wrongdoing.', summary: 'Financial and documentary core of the Frost-Ledger’s administration.' },
  { id: 'pol_deep_reach_hooded_pilots', title: 'The Hooded Pilots — Compartmentalized Navigators', type: 'Subsurface Work Organization Register', keys: 'hooded pilots, navigation, survey, routes, deep reach', entry: 'The Hooded Pilots navigate assigned underground sectors and retain only the route knowledge needed for their duties. Their training covers route markers, water conditions, record custody and recognition of uncertain passages. No pilot is assumed to know the complete network.', summary: 'Sector navigators whose divided route knowledge limits exposure.' },
  { id: 'pol_deep_reach_canaries', title: 'The Canary Companies — Environmental Watch', type: 'Subsurface Work Organization Register', keys: 'canary companies, air, mine safety, water, structural warning', entry: 'The Canary Companies monitor airflow, water conditions and signs of structural instability. Their name recalls historical mine-safety practices. They do not possess supernatural senses; their observations are technical reports requiring inspection and corroboration.', summary: 'Environmental monitoring teams for air, water and structural safety.' },
  { id: 'pol_deep_reach_survey_wardens', title: 'The Survey Wardens — Route Safety and Access', type: 'Subsurface Work Organization Register', keys: 'survey wardens, route inspection, safety closure, access, deep reach', entry: 'The Survey Wardens inspect assigned galleries, compare physical conditions with authenticated route records, maintain access logs and issue technical safety warnings under delegated authority. They cannot open a sealed route, grant surface entry or command Domain forces. A warning requires inspection and a documented handover before a route is declared safe.', summary: 'Route inspectors and access custodians responsible for verified conditions and closure records.' },
  { id: 'pol_deep_reach_contract_crews', title: 'The Contract Crews — Recorded Work and Compensation', type: 'Subsurface Work Organization Register', keys: 'contract crews, wages, work terms, labour safety, audit, deep reach', entry: 'The Contract Crews are skilled and general work teams engaged under recorded terms, transparent compensation, age-appropriate protections and worksite safety requirements. Their contracts can be reviewed and challenged through the Five Measures; no worker is treated as property or compelled to serve an unrecorded debt. Workforce totals remain separate from the Domain census.', summary: 'Accountable work teams with recorded compensation, safety and grievance procedures.' },
  { id: 'pol_deep_reach_last_ledger', title: 'The Last Ledger — Restricted Archive', type: 'Subsurface Restricted Archive', keys: 'last ledger, korvin, master survey, archive, secrets, underground map', entry: 'The Last Ledger is Korvin’s most sensitive collection of modern route surveys, financial records and recovered First Empire fragments. Its records are not a complete map: some are damaged, contradictory, outdated or unverified. Its loss would be a major institutional setback, but it does not contain omniscient knowledge of every tunnel or person.', summary: 'Korvin’s most sensitive archive, valuable but incomplete.' },
  { id: 'pol_deep_reach_war_support', title: 'The Fivefold Defence — Deep Reach in War', type: 'Subsurface Strategic Register', keys: 'deep reach, war, siege, logistics, engineering, evacuation, defence', entry: 'The Deep Reach can provide limited reserve storage, selected emergency provisions, verified information handling, engineering assessments and specialist movement through confirmed underground corridors. It can support an unsupplied field party only through a finite ration transfer. It does not automatically rescue occupied provinces, change surface ownership, create troops, bypass the closed frontier or win a siege. Structural, water, air and transport conditions remain decisive.', summary: 'Bounded subsurface engineering and logistics support; no automatic surface victories.' },
  { id: 'pol_deep_reach_campaign_arcs', title: 'The Deep Reach — Ten Campaign Threads', type: 'Subsurface Story Arc Register', keys: 'deep reach, mine seven, frost-ledger, seven locks, lower works, waterworks, siege beneath siege', entry: 'The subsurface campaign threads are: A Ledger Without an Owner; The Dead Gallery; Mine Seven; The Frost-Ledger; The Black Flume Manifest; The Uncounted; The Seven Locks Below; The Underground War; The Siege Beneath the Siege; and The Fate of the Deep Reach. They are opportunities for investigation, engineering choices and consequential maintenance decisions, not predetermined outcomes.', summary: 'Ten connected investigations, maintenance crises and long-term choices.' },

  { id: 'pol_evelyne_marcell', title: 'Lady Evelyne Marcell — The Velvet Rose', type: 'Supplemental Blackthorne Story Card', keys: 'evelyne_marcell, lady evelyne marcell, the velvet rose, blackthorne keep, court confidante, household correspondence, court etiquette', entry: 'Lady Evelyne Marcell is an eighteen-year-old noblewoman within the wider social and working circle of Blackthorne Keep. She contributes to courtly etiquette, correspondence and social observation while retaining her own aims, privacy and boundaries. Courtesy is not consent or a promise of intimacy; no affair, romantic relationship, jealousy or reaction is assumed. Aliya Jamiyeva remains Eldar’s established wife, and any personal development involving Evelyne requires explicit player direction. Evelyne is a story-card-only court figure: she is not a canonical main-roster character, autonomous NPC, diplomatic authority or source of private access. She cannot bind House Garamov, speak for Aliya or authorize entry to restricted rooms.', summary: 'A separate, independently minded Blackthorne court figure preserved in the supplemental archive without joining the main NPC roster.' },

  {
    id: "pol_red_thaw_frostgate",
    title: "The Red Thaw of Frostgate — The War of the Broken Compact",
    type: "Historical Campaign Register",
    keys: "red thaw frostgate, war of the broken compact, whitebarrow, gatewatch, arveth ii, king arveth ii, rovan iii, second garamov compact, black warrant, cedric ravenshield, kael draven, togrul garamov, torren reed, harlan wycliffe, korvin varga, frost-ledger closure, deep reach, frostgate citadel, rimegard, age twenty-five",
    entry: "THE RED THAW OF FROSTGATE — THE WAR OF THE BROKEN COMPACT. STATUS: completed pre-campaign historical record. CHRONOLOGY: Eldar age 25, late winter, seven years before Campaign Day 1; after Widow’s Notch at age 24 and before the age-26 winter-crossing error.\n\nAGGRESSOR AND CAUSE: King Arveth II, the deposed former King of Garam, led a 14,000-person coalition of allied Lesser Crown contingents and contracted formations against the restored Garamov Domain under a disputed mineral-survey claim. King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan Garamov’s public execution at Frostgate Outer Hall when Eldar was fifteen. He was later deposed before Eldar’s age-20 meeting with King Rovan III; the exact date and mechanism remain unspecified. Rovan III was already reigning by that meeting and remains King on Campaign Day 1. He did not order Roderan’s execution and did not lead or authorize the Red Thaw invasion. The coalition was not Garam’s Imperial Army and does not create a new mapped polity or surveyed border. Its vanguard committed atrocities at Whitebarrow and Gatewatch and deliberately destroyed Whitebarrow’s communal winter granary. No exact civilian death total is established.\n\nTHE BLACK WARRANT: Eldar invoked the Black Warrant against the designated armed invading formations that continued to fight inside the Domain. Its no-quarter maxim did not make civilians or unrelated noncombatants targets. The invaders were given a clear opportunity to lay down their weapons; those who surrendered were disarmed, registered and protected in custody rather than attacked after surrender. The Warrant did not make every soldier personally guilty of the Whitebarrow atrocity.\n\nFOREIGN FORCE: 14,000 total — 4,500 vanguard, 5,500 supporting host and 4,000 rear/logistics formation. The three components sum to the original coalition and must not be counted twice.\n\nDOMAIN DEPLOYMENT: 650 sworn Bannermen mobilized within the established 72-hour readiness ceiling, drawn from the existing 1,000-sworn establishment, not added to it. The 400 Domain defenders were drawn from the existing 700-person Domain-security establishment: 270 Wardens/boundary personnel and 130 existing fort-garrison personnel. Toğrul Garamov was twenty-one and served only as Eldar’s household champion; he was not a Banner member, officer or member of either deployment.\n\nCOMMAND AND SPECIALISTS: Eldar retained supreme command; Cedric Ravenshield remained second-in-command and held the defensive line; Ser Kael Draven retained assault command; Captain Torren Reed supplied reconnaissance; Harlan Wycliffe protected civilian provisions while managing stores and movement. Korvin Varga directed the external Deep Reach Frost-Ledger Closure: verified intelligence and route denial against confirmed external supply passages only. The Deep Reach had no registered entrance inside the surveyed Domain, no complete underworks map, supplied no troops and did not command the Banner.\n\nBATTLE AND ARVETH’S DEATH: The mountain approaches, restricted road capacity, separated enemy formations and a three-day northern storm prevented the coalition concentrating its full strength in one place. Eldar offered Arveth an opportunity to surrender and answer for Whitebarrow and Gatewatch. Arveth refused, remained armed and actively resisted; Eldar killed him in single combat. This was not the execution of a surrendered prisoner.\n\nPROVISIONAL CAMPAIGN ACCOUNTING: The theatre return estimates 5,200 invading-coalition dead and 8,800 surrendered, reconciling to the original 14,000-person force. Of 650 mobilized Bannermen, 34 are provisionally recorded killed and 71 wounded, with 545 not entered as killed or wounded in this estimate. Of 400 Domain defenders, 48 are provisionally recorded killed and 352 are not recorded killed; their wounded total remains unverified. These are provisional returns pending named-roll and custody-roll reconciliation, not final audited totals. Do not treat arithmetic remainders as proof of no wounds. No exact civilian death count or separate enemy-wounded total is established.\n\nGARAM AND THE SECOND COMPACT: Rovan III was already King throughout and on Campaign Day 1. He did not order Roderan’s execution or the invasion. Garam’s Imperial Army contained the foreign threat on the Garam side of the frontier; no Garam imperial formation entered the Domain without Eldar’s express permission. After Arveth’s defeat, Rovan, Eldar and the Seven Hearths sealed the Second Garamov Compact, renewing the First Compact’s reciprocal principles and restoring formal recognition of the Domain and Eldar’s Grand Dukedom. Restitution for Whitebarrow and Gatewatch was assessed against the surviving administrations of the participating allied Lesser Crown contingents under the Whitebarrow Proceedings. It was separately accounted for from Domain taxation and mineral revenue and was not charged to Rovan’s Garam treasury.\n\nCONTINUITY: Separate from Frostgate Relief at age 18, recovery of Blackthorne Keep at age 20, Widow’s Notch at age 24, the age-26 winter-crossing error, Elira’s death in custody at age 27 and Greybridge at age 28. Eldar is 32 at Campaign Day 1; Rovan III remains King at Rimegard. The restored Domain’s current survey, population, treasury and force baselines do not change.",
    summary: "Completed age-25 pre-campaign conflict led by deposed King Arveth II; Rovan III was already reigning and later recognized the restored Domain through the Second Garamov Compact. Records the 14,000-person coalition, Whitebarrow and Gatewatch atrocities, the Black Warrant, Korvin Varga’s external Frost-Ledger Closure and the provisional returns reconciled against existing forces."
  },

  { id: 'pol_pre_aldric_two_queens', title: 'Two Queens Under One Roof — Isolde and Elenora', type: 'Pre-Aldric Historical Rivalry', keys: 'isolde valemont, elenora, edric, aldric final illness, royal household, guard rotations, seal custody', entry: 'Before King Aldric III’s final breath, Queen Isolde Valemont and Queen Dowager Elenora defended different responsibilities within one royal household. Isolde protected the continuity of the active palace offices; Elenora protected her son Edric’s access to the family and its records. Their disputes concerned audience access, guard rotations, medical-report custody and preservation of corrected copies. Corvin Hale’s medical observations remain medical evidence, not proof of poisoning. No poisoning, culprit or attempted murder is established.', summary: 'A pre-death palace rivalry over access, duty, household records and Edric’s place; no poison plot is confirmed.' },
  { id: 'pol_pre_aldric_unbent_lion', title: 'The Unbent Lion — The Account after Three Lanterns', type: 'Pre-Aldric Historical Rivalry', keys: 'garrick vane, edwyn marr, othric pell, three lanterns, official account, custody, testimony', entry: 'After the Battle of Three Lanterns, Ser Garrick Vane refused to endorse an official account he believed materially incomplete. High Justiciar Edwyn Marr distinguished evidence, custody and legal findings from public reputation; Lord Chamberlain Othric Pell feared that a public admission of command failure would weaken the royal administration. Their duties and motives remain distinct. Preserve the original signal evidence, the separate returns and Garrick’s recorded objection. No joint conspiracy or additional casualty total is established.', summary: 'Garrick’s refusal becomes a dispute about truth, legal record and royal continuity, not proof of a shared conspiracy.' },
  { id: 'pol_pre_aldric_armed_peace', title: 'The Armed Peace at Frostgate — Two Northern Authorities', type: 'Pre-Aldric Constitutional Rivalry', keys: 'eldar garamov, rovan iii, frostgate outer hall, garamov compact, closed frontier, armed peace', entry: 'The established pre-campaign Frostgate Outer Hall meeting places King Rovan III and Grand Duke Eldar Garamov before one another as rulers with distinct lawful jurisdictions. Rovan’s conventional authority does not create an entry warrant. Eldar can provide authenticated survey information and lawful external discussion without admitting an unauthorised party. The visit creates no new treaty, troop transfer or right of entry. The 18,240 km² Domain, 565 km frontier and closed-frontier rules remain unchanged.', summary: 'A guarded, lawful meeting that tests sovereign respect without crossing the Compact boundary.' },
  { id: 'pol_pre_aldric_road_mandate', title: 'The Road without Consent — Darius, Roderic and Eldar', type: 'Pre-Aldric Constitutional Rivalry', keys: 'darius varkhan, roderic vael, eldar garamov, road mandate, engineering, temporary command, compact', entry: 'Before Aldric III’s final breath, road repair and emergency coordination expose a constitutional disagreement. Darius Varkhan favours common engineering standards and coordinated reporting; Roderic Vael argues that fragmented authority can leave civilians and convoys without protection; Eldar insists that entry, funding, oversight, appeal and expiry must be defined by lawful mandate. Technical cooperation remains possible, but no permanent Ashen inspection garrison, military road charter or new treaty is created. The War of the Black Stair remains at Campaign Day 35; the War of the Crown and the Compact remains at Campaign Day 58.', summary: 'An unresolved pre-death mandate dispute that does not become either later playable war.' },
  { id: 'pol_pre_aldric_grain_ledger', title: 'The Ledger and the Hunger — Goldmere and the People’s Rising', type: 'Pre-Aldric Regional Conflict', keys: 'elsbeth goldmere, veyra sorn, great flood, winter broken granaries, received contracted expected grain, people rising', entry: 'The Great Flood of the River Marches compounds an already difficult food and transport crisis. Elsbeth distinguishes grain physically received, grain contracted and grain expected; Veyra’s decentralised People’s Rising grows where households face debt, requisition, shortage and unequal treatment. Local groups retain different methods and leaders. A damaged toll-bar, seized consignment or accusation does not automatically prove Veyra ordered it. Relief and transport choices carry real costs, but no single rebel army, total blockade or continent-wide famine is established.', summary: 'A regional food and civic crisis in which ledgers, logistics and local agency matter more than a simple good-versus-evil account.' },

]);

const HOUSE_BY_ID = Object.freeze(Object.fromEntries(DYNASTIES_AND_HOUSES.map(h => [h.id, h])));

export function getHouseById(houseId) {
  return houseId ? (HOUSE_BY_ID[houseId] || null) : null;
}

export function getPolityHouses(polityId) {
  return DYNASTIES_AND_HOUSES.filter(h => h.polityId === polityId);
}

export function getPolityInstitutions(polityId) {
  return polityId ? (POLITY_INSTITUTIONS[polityId] || null) : null;
}

export function getCharacterPoliticalProfile(characterId) {
  const lineage = CHARACTER_LINEAGE_MAP[characterId] || null;
  if (!lineage) return null;
  return {
    ...lineage,
    house: getHouseById(lineage.houseId),
    allegianceHouses: (lineage.allegianceHouseIds || []).map(id => getHouseById(id)).filter(Boolean),
    institution: getPolityInstitutions(lineage.institutionId)
  };
}

export function getCharacterKinLinks(characterId) {
  const rec = CHARACTER_LINEAGE_MAP[characterId];
  if (!rec) return [];
  const links = [];
  for (const id of (rec.parents || [])) links.push({ relation: 'Parent', targetId: id, status: rec.lineageStatus });
  for (const id of (rec.spouses || [])) links.push({ relation: 'Spouse', targetId: id, status: rec.lineageStatus });
  for (const id of (rec.siblings || [])) links.push({ relation: 'Sibling', targetId: id, status: rec.lineageStatus });
  for (const id of (rec.children || [])) links.push({ relation: 'Child', targetId: id, status: rec.lineageStatus });
  for (const id of (rec.cousins || [])) links.push({ relation: 'Cousin', targetId: id, status: rec.lineageStatus });
  if (rec.patronageId) links.push({ relation: 'Patron / Superior', targetId: rec.patronageId, status: rec.lineageStatus });
  return links;
}

/**
 * Institutional priority profiles for each of the Seven Electors of Valedorn.
 * Drives transparent "Why This Elector Votes This Way" breakdowns & 4-of-7 quorum math.
 */
export const ELECTOR_INSTITUTIONAL_PRIORITIES = Object.freeze({
  goldmere_elector: {
    priorityDomain: 'Grain Contracts & River Barge Security',
    keyLever: 'grain_charter',
    summary: 'Countess Elsbeth weighs Goldmere granary contracts, Blackfen barge transit, and solvency.'
  },
  veyrmark_elector: {
    priorityDomain: 'Banking Neutrality & Sovereign Solvency',
    keyLever: 'embassy',
    summary: 'Grand Duke Othmar demands Silvercross debt discipline, treaty neutrality, and low war debt.'
  },
  northern_marches: {
    priorityDomain: 'Frontier Garrison Readiness & Watch Integrity',
    keyLever: 'pact',
    summary: 'Marquess Valric Thornwall backs disciplined mountain defence and credible northern deterrence.'
  },
  ironvale_elector: {
    priorityDomain: 'Foundry Fuel, Iron & Skilled Labour Retention',
    keyLever: 'grain_charter',
    summary: 'Lord Oswin Ironholt prioritizes steel/charcoal synergy and uninterrupted foundry workforce.'
  },
  chartered_cities: {
    priorityDomain: 'Guild Charters, Safe Roads & Customs Law',
    keyLever: 'embassy',
    summary: 'Magister Lysa Quill requires open trade corridors, predictable tolls, and lawful municipal writs.'
  },
  western_houses: {
    priorityDomain: 'Feudal Constitutional Balance & Compact Compliance',
    keyLever: 'pact',
    summary: 'Lord Cedric Ashbourne demands constitutional legality and balanced western noble rights.'
  },
  church_first_light: {
    priorityDomain: 'Canonical Legitimacy, Oath-Keeping & Coronation Law',
    keyLever: 'embassy',
    summary: 'Pontiff-King Aurelian IX authenticates only lawful, honourable succession backed by verified records.'
  }
});

/**
 * Pure, deterministic institutional evaluation breakdown for a single Elector.
 */
export function computeElectorBreakdown(state, electorId) {
  const electors = state?.politics?.electors || [];
  const elector = electors.find(e => e.id === electorId || e.characterId === electorId);
  if (!elector) return null;

  const meta = ELECTOR_INSTITUTIONAL_PRIORITIES[elector.id] || {
    priorityDomain: 'Constitutional & Strategic Alignment',
    keyLever: 'embassy',
    summary: 'Weighs Compact legality, solvency, and proven conduct.'
  };
  const support = Math.round(Number(elector.eldarSupport ?? 0));
  const supportThreshold = 70;
  const domainLegitimacy = Math.round(Number(state?.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? state?.politics?.legitimacy ?? 75));
  const legitimacyGate = 70;
  const isPledged = elector.leaning === 'eldar_garamov' || elector.backing === 'eldar';

  const topBlockers = [];
  if (support < supportThreshold) {
    topBlockers.push(`Support ${support}/100 (requires ${supportThreshold}+ to pledge seal)`);
  }
  if (domainLegitimacy < legitimacyGate) {
    topBlockers.push(`Domain Legitimacy ${domainLegitimacy}/100 (requires ${legitimacyGate}+ for formal authentication)`);
  }
  if (elector.id === 'veyrmark_elector' && Number(state?.economy?.debtSM || 0) > 2000) {
    topBlockers.push(`Elevated sovereign debt (${Math.round(state.economy.debtSM)} SM) alarms Silvercross bankers`);
  }
  if (elector.id === 'goldmere_elector' && Number(state?.economy?.tradeFlowMultiplier ?? 1) < 0.75) {
    topBlockers.push('Disrupted river/road grain flow slows Goldmere barge charters');
  }
  if (elector.id === 'ironvale_elector' && Number(state?.economy?.activeLaborPenaltyPct || 0) >= 10) {
    topBlockers.push(`Heavy reservist call-up (-${Number(state.economy.activeLaborPenaltyPct).toFixed(1)}% mine/foundry output)`);
  }
  if (elector.id === 'church_first_light' && Number(state?.morality?.legality ?? 70) < 60) {
    topBlockers.push('Lumenhold canonists require stronger documented legality (>= 60)');
  }
  if (elector.id === 'chartered_cities' && Number(state?.economy?.cargoTollPct ?? 3) > 4) {
    topBlockers.push('Punitive external cargo tolls alienate Chartered Cities guilds');
  }

  const recommendedLevers = [];
  if (!isPledged) {
    recommendedLevers.push(meta.keyLever === 'grain_charter'
      ? 'Dispatch Grain / Trade Charter'
      : (meta.keyLever === 'pact' ? 'Offer Frontier Security Guarantee' : 'Send Formal Electoral Embassy'));
    recommendedLevers.push('Present verified Story Card evidence in Parley');
  }

  return {
    id: elector.id,
    name: elector.name,
    holder: elector.holder,
    characterId: elector.characterId,
    seatId: elector.seatId,
    leaning: elector.leaning,
    isPledged,
    support,
    supportThreshold,
    supportGap: Math.max(0, supportThreshold - support),
    domainLegitimacy,
    legitimacyGate,
    priorityDomain: meta.priorityDomain,
    summary: meta.summary,
    topBlockers,
    recommendedLevers
  };
}

/**
 * Evaluate all Seven Electors and return strict 4-of-7 High Throne quorum status.
 */
export function computeAllElectorBreakdowns(state) {
  const electors = state?.politics?.electors || [];
  const list = electors.map(e => computeElectorBreakdown(state, e.id)).filter(Boolean);
  const pledgedCount = list.filter(e => e.isPledged).length;
  return {
    totalSeats: 7,
    quorumRequired: 4,
    pledgedCount,
    votesNeeded: Math.max(0, 4 - pledgedCount),
    quorumMet: pledgedCount >= 4,
    electors: list
  };
}
