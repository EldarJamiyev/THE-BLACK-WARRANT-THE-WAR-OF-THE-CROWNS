/**
 * Seven approved independent characters (INDEPENDENT_CAST_4 remains the legacy export name).
 *
 * These people are common-born professionals, not new nobles or faction rulers.
 * Their biographies are established canon; future campaign choices remain open.
 * No character is granted knowledge, relationships, military command or office
 * beyond the facts recorded here.
 */
export const INDEPENDENT_CAST_4 = Object.freeze([
  {
    id: 'mara_venn',
    art: 'assets/art/extended/mara-venn-grain-measure.svg',
    name: 'Mara Venn',
    title: 'The Grain Measure · Market Weights Clerk',
    age: 34,
    gender: 'female',
    polityId: 'valedorn',
    locationId: 'redmill_market',
    role: 'civilian_organizer',
    occupation: 'Market weights clerk and independent community representative',
    socialOrigin: 'Common-born working household',
    personality: { honour: 78, ambition: 54, cynicism: 42, paranoia: 38, mercy: 76, greed: 8, compactLoyalty: 48 },
    publicStance: 'Keeps independent records of market weights, declared grain deliveries and verified shortages; speaks for neighbours only when they have given her a mandate.',
    hiddenThought: 'A number can be wrong without a thief behind it. I will not call a short measure theft until I can show who weighed it, when and with which scale.',
    biography: {
      birthplace: 'Redmill Market, East Crownlands',
      familyBackground: 'Raised in a working household connected to the grain market. Her mother handled grain tallies and taught Mara to distinguish a fair measure from a convenient one.',
      formativeExperiences: [
        'As a child, watched ordinary households adjust meals when flour prices rose or a delivery failed.',
        'Learned market arithmetic, weighing practice and cargo notation through practical work rather than formal court schooling.',
        'Became a market weights clerk and kept a separate copy of disputed delivery measurements.',
        'Earned local trust by preserving the difference between a declared quantity and a quantity independently weighed.'
      ],
      formativeDispute: 'A grain delivery was entered in the market record at a quantity greater than the amount recorded at the receiving scales. Responsibility was disputed among carrier, merchant and local officials. Mara preserved her own tally; the discrepancy remains evidence of a shortfall, not proof of theft.',
      currentSituation: 'Works around Redmill Market and organizes witnessed re-weighing or petitions when neighbours authorize her to represent a specific complaint.',
      ambitions: ['Make emergency grain measures independently verifiable.', 'Create a transparent public record of relief allocations.', 'Ensure that ordinary households can challenge an administrative error without being presumed dishonest.'],
      privateConflict: 'She knows that public credibility depends on admitting what her records cannot prove, yet fears that officials will use every qualification to dismiss the underlying grievance.',
      limitations: ['No elected office or authority over Redmill Market.', 'No command over the People’s Rising or any armed group.', 'No automatic access to noble treasury or private storehouse records.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Learned practical grain measures and household budgeting from her mother.' },
      { age: 'Adolescence', event: 'Began market work and learned to record weights, carrier marks and delivery discrepancies.' },
      { age: 'Early adulthood', event: 'Entered market weights work and began preserving independent tallies of disputed deliveries.' },
      { age: 'Before Campaign Day 1', event: 'Became a trusted local representative for specific market and relief petitions; no formal political office was granted.' }
    ],
    initialRelation: { trust: 48, standing: 42, deterrence: 18 },
    values: ['Verifiable measures', 'Fair relief', 'Public accountability', 'Accurate records'],
    redLines: ['Will not knowingly falsify weights or testimony.', 'Will not claim to speak for households that have not authorized her.', 'Will not endorse attacks on civilians or indiscriminate seizure of food.']
  },
  {
    id: 'rellan_quist',
    art: 'assets/art/extended/rellan-quist-lantern-broker.svg',
    name: 'Rellan Quist',
    title: 'The Lantern Broker · Independent Freight Intermediary',
    age: 41,
    gender: 'male',
    polityId: 'valedorn',
    locationId: 'blackfen',
    role: 'independent_broker',
    occupation: 'Clandestine freight broker and transport intermediary',
    socialOrigin: 'Common-born ferryman’s family',
    personality: { honour: 44, ambition: 78, cynicism: 72, paranoia: 68, mercy: 38, greed: 72, compactLoyalty: 24 },
    publicStance: 'Arranges freight and introductions among independent boatmen, warehouse keepers and cart operators; holds no official toll, port or territorial office.',
    hiddenThought: 'A route is worth nothing until a carrier will take it, a warehouse will receive it and someone can settle the account.',
    biography: {
      birthplace: 'Blackfen, the Marsh Throat',
      familyBackground: 'His father worked as a local ferryman. Rellan grew up around marsh crossings, cargo handling and the uncertain schedules of small carriers.',
      formativeExperiences: [
        'Learned boat handling, cargo notation and the practical limits of marsh transport in his father’s work.',
        'Served as a cargo clerk and intermediary between carriers and merchants.',
        'Built contacts among boatmen, warehouse keepers, cart drivers and toll-yard workers.',
        'Shifted from clerical brokerage to arranging discreet freight movements for clients who preferred not to publicize their cargo or route.'
      ],
      professionalHistory: 'Built a small, independent network of transport contacts. He profits from arranging movement and information rather than owning most of the goods he brokers.',
      currentSituation: 'Operates from Blackfen through personal contracts and favors. He does not control the fortified causeway, official toll collection or the territory itself.',
      ambitions: ['Keep his transport contacts solvent and dependable.', 'Build a brokerage that survives changes of ruler and tariff.', 'Accumulate enough capital to refuse clients whose terms threaten the network.'],
      privateConflict: 'An old associate disappeared after a profitable delivery. Rellan has incomplete records and cannot determine whether the cause was debt, arrest, betrayal or an unrelated misfortune.',
      moralBoundaries: ['Refuses trafficking in people and paid murder.', 'Will handle illicit cargo, evaded tariffs and false commercial descriptions; these activities remain subject to investigation and consequence.'],
      limitations: ['Not a Veiled Court agent or leader.', 'No official authority over Blackfen or its tolls.', 'No guaranteed control of any route, warehouse or carrier.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Learned the practical routines and hazards of marsh transport beside his ferryman father.' },
      { age: 'Adolescence', event: 'Worked around cargo tallies and local freight arrangements.' },
      { age: 'Early adulthood', event: 'Became a transport intermediary and developed a network of independent carriers.' },
      { age: 'Before Campaign Day 1', event: 'Established an independent clandestine freight brokerage; the disappearance of an associate remains unresolved.' }
    ],
    initialRelation: { trust: 36, standing: 38, deterrence: 28 },
    values: ['Commercial independence', 'Reliable counterparties', 'Discretion', 'Debt settlement'],
    redLines: ['No trafficking in people.', 'No paid murder.', 'Will not promise a route or cargo capacity he cannot verify.']
  },
  {
    id: 'savin_merrow',
    art: 'assets/art/extended/savin-merrow-roadside-annalist.svg',
    name: 'Savin Merrow',
    title: 'The Roadside Annalist · Independent Witness Collector',
    age: 46,
    gender: 'male',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'independent_annalist',
    occupation: 'Travelling annalist, copyist and collector of witness testimony',
    socialOrigin: 'Common-born river-trading household',
    personality: { honour: 86, ambition: 38, cynicism: 36, paranoia: 46, mercy: 62, greed: 8, compactLoyalty: 28 },
    publicStance: 'Collects attributed testimony and preserves the distinction between firsthand accounts, copies, inference and authenticated records.',
    hiddenThought: 'A testimony can be sincere and still be mistaken. My duty is to preserve what was said, who said it and what can actually be checked.',
    biography: {
      birthplace: 'Ordel Riverlands',
      familyBackground: 'Born into a modest river-trading family. His mother taught him to read and write; his father’s trade exposed him to carriers, clerks and travellers.',
      formativeExperiences: [
        'Learned literacy and copying from his mother and practical recordkeeping from river merchants.',
        'Worked as a municipal copyist and deposition clerk, recording witness statements and administrative documents.',
        'Refused to certify a rewritten witness statement that differed materially from the account he had recorded; his employment ended soon afterward.',
        'Began travelling to preserve testimony from soldiers, workers, traders, refugees and households rarely represented in official chronicles.'
      ],
      professionalHistory: 'Uses notebooks, attributed statements, dated copies and source descriptions. He keeps contradictions visible rather than silently selecting the most convenient version.',
      currentSituation: 'Uses Tiravel as a home anchor while travelling when routes and resources permit. His work is independent, not commissioned by the Ordel throne.',
      ambitions: ['Preserve testimony from people outside court and military archives.', 'Record source provenance and uncertainty.', 'Build an independent chronicle without claiming that collection alone establishes truth.'],
      privateConflict: 'An earlier deposition he recorded contributed to a local conviction. A later witness contradicted it, and Savin never established which account was correct. He continues to carry responsibility for the limits of his own record.',
      methods: ['Record the speaker and whether the account is firsthand.', 'Keep original wording separate from a copy or summary.', 'Compare accounts without treating agreement as automatic proof.', 'Mark unresolved contradictions and missing custody history.'],
      limitations: ['Not an omniscient narrator or official royal historian.', 'Cannot authenticate a document without a credible chain of custody.', 'Cannot know an event merely because he later records competing accounts.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Learned to read and write within a modest Ordel trading household.' },
      { age: 'Adolescence', event: 'Assisted with copying and practical records for river traders.' },
      { age: 'Early adulthood', event: 'Worked as a municipal copyist and deposition clerk.' },
      { age: 'Mid-career', event: 'Refused to certify a rewritten witness statement and lost his clerical position.' },
      { age: 'Before Campaign Day 1', event: 'Began independent travel and testimony collection; the earlier conviction remains morally unresolved.' }
    ],
    initialRelation: { trust: 54, standing: 40, deterrence: 12 },
    values: ['Provenance', 'Accurate attribution', 'Preservation of testimony', 'Visible uncertainty'],
    redLines: ['Will not knowingly present hearsay as firsthand testimony.', 'Will not erase a contradiction to improve a narrative.', 'Will not claim that a record proves more than its source supports.']
  },
  {
    id: 'deren_kaust',
    art: 'assets/art/extended/deren-kaust-contract-captain.svg',
    name: 'Deren Kaust',
    title: 'The Muster Steward · Grey Pennon Second-in-Command',
    age: 40,
    gender: 'male',
    polityId: 'marcher',
    locationId: 'thornwall_keep',
    role: 'company_contract_steward',
    occupation: 'Senior contract and muster officer; second-in-command of the Grey Pennon Company under Berric Kest',
    organizationId: 'grey_pennon_company',
    socialOrigin: 'Common-born Marcher frontier household',
    personality: { honour: 78, ambition: 52, cynicism: 58, paranoia: 46, mercy: 58, greed: 18, compactLoyalty: 34 },
    publicStance: 'Verifies Grey Pennon musters, equipment, provisions, payment terms and contract risks under company commander Berric Kest. Deren may command an assigned detachment only when Berric delegates it.',
    hiddenThought: 'A roster is not a promise, and a signed offer is not a force ready to march. I would rather disappoint a client before the muster than betray the people who depend on it.',
    biography: {
      birthplace: 'A frontier settlement associated with the Marcher League',
      familyBackground: 'Raised in a common-born household shaped by local militia duties, defensive levies and dependence on distant authorities for pay and supplies.',
      formativeExperiences: [
        'Entered conventional levy service as a young adult and learned infantry work, camp routines and frontier watch obligations.',
        'Rose to sergeant through practical reliability rather than noble patronage.',
        'Witnessed unpaid wages, delayed provisions and garrisons left to absorb obligations that distant offices had promised to fund.',
        'After leaving conventional service, joined the existing Grey Pennon Company under Berric Kest and became responsible for checking the company’s muster and written obligations.'
      ],
      professionalHistory: 'Deren is Grey Pennon’s senior contract and muster officer, second-in-command to Berric Kest. He reviews client terms, verifies dated personnel returns, checks equipment and provisions, and prepares recommendations. Berric Kest remains the company commander and retains final authority to accept contracts and authorize deployments.',
      currentSituation: 'Works from the company’s assembly area near Thornwall Keep. Grey Pennon has no fixed standing strength; every deployment requires a dated, verified muster. The company begins Campaign Day 1 without an active contract.',
      ambitions: ['Make every Grey Pennon offer match a dated, verifiable muster.', 'Protect company personnel from unpaid or impossible obligations.', 'Build a reliable contract record while respecting Berric Kest’s final command authority.'],
      privateConflict: 'Deren is willing to challenge a client’s assumptions, but finds it harder to disagree with Berric when a profitable offer could keep the company solvent. He must learn to distinguish professional candour from disloyalty.',
      commandBoundaries: ['Berric Kest remains Grey Pennon’s company commander and final contract authority.', 'Deren commands only a detachment or duty expressly delegated by Berric.', 'He has no authority over Marcher League forces, Thornwall Keep garrison, imperial armies or the Black Banner.', 'Grey Pennon has no fixed standing strength; any personnel figure must come from a dated, verified muster.'],
      moralBoundaries: ['Will not knowingly recommend a contract that cannot be supplied or paid.', 'Will not order a deliberate massacre of civilians or execute surrendered wounded prisoners.', 'Will not present an unverified roster as available strength.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Grew up in a frontier household familiar with local militia and supply obligations.' },
      { age: 'Adolescence', event: 'Entered levy service and developed into a dependable infantry soldier.' },
      { age: 'Early adulthood', event: 'Rose to sergeant and experienced the consequences of delayed pay and unreliable supply.' },
      { age: 'Later service', event: 'Left conventional service and was recruited into Grey Pennon under Berric Kest.' },
      { age: 'Before Campaign Day 1', event: 'Became the company’s senior contract and muster officer, subordinate to Berric Kest’s final command.' }
    ],
    initialRelation: { trust: 58, standing: 54, deterrence: 36 },
    values: ['Verified musters', 'Written obligations', 'Soldier welfare', 'Operational realism', 'Professional candour'],
    redLines: ['Will not falsify a muster.', 'Will not misrepresent available personnel or supplies.', 'Will not exceed authority delegated by Berric Kest.', 'Will not order deliberate massacre or execution of surrendered wounded prisoners.']
  },

  {
    id: 'tavian_rusk', art: 'assets/art/extended/tavian-rusk-breach-reader.svg',
    name: 'Tavian Rusk', title: 'The Breach-Reader · Independent Siege Engineer',
    age: 53, gender: 'male', polityId: 'garamov_domain', locationId: 'ironvein',
    role: 'siege_engineer', occupation: 'Independent siege and counter-siege engineer',
    socialOrigin: 'Common-born quarry and roadwright household',
    personality: { honour: 82, ambition: 42, cynicism: 58, paranoia: 46, mercy: 62, greed: 16, compactLoyalty: 60 },
    publicStance: 'Inspects the face, joints, foundation and load path separately. Advises on engineering risk but has no military command.',
    hiddenThought: 'The wall did not fail where I had marked it. It failed where I had not looked. I will not ask another crew to trust a surface I have not tested.',
    biography: {
      birthplace: 'A quarry settlement on the Ironvein road',
      familyBackground: 'His mother kept the quarry tool account; his father repaired ramps and taught him that every visible support rests on another that may not be visible.',
      formativeExperiences: [
        'Learned stone grading, timber bracing, drainage and load measurement in quarry work.',
        'At the Sallow Gallery, a surface-only inspection missed groundwater beneath a temporary support. A partial collapse injured apprentice Evin, who recovered.',
        'Tavian accepted responsibility, corrected the inspection record and developed a four-load method: face, joints, foundation and load path.',
        'His method distinguishes a measured weakness from an unsupported prediction; it cannot guarantee a breach.'
      ],
      professionalHistory: 'Independent technical specialist, not a commander. He inspects walls, saps and siege works, reports material requirements and marks uncertainty.',
      currentSituation: 'Based at Ironvein; appears at a siege only under a written, funded assignment.',
      ambitions: ['Make certification independent of a patron’s preferred answer.', 'Train apprentices to report uncertainty before a failure.', 'Preserve a record of what was actually tested.'],
      privateConflict: 'His caution protects crews but can delay a sound decision. He fears one more failure and can seek another measurement when delay itself becomes dangerous.',
      commandBoundaries: ['No troop, garrison or siege command; cannot initiate a siege.', 'An authorized commander assigns and funds his inspection.', 'His method does not create materials, manpower or guaranteed victory.'],
      moralBoundaries: ['Will not certify an untested foundation.', 'Will not conceal a structural defect.', 'Will not convert technical advice into an order to sacrifice workers or civilians.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Learned quarry measures and ramp repair in a working household.' },
      { age: 'Early adulthood', event: 'Joined road and fortification crews.' },
      { age: 'Professional setback', event: 'The Sallow Gallery partial collapse injured Evin; he recovered.' },
      { age: 'Later service', event: 'Accepted responsibility and created the four-load survey.' },
      { age: 'Before Campaign Day 1', event: 'Works independently from Ironvein under explicit commissions.' }
    ],
    initialRelation: { trust: 58, standing: 60, deterrence: 24 },
    values: ['Measured foundations', 'Honest uncertainty', 'Worker safety', 'Material provenance'],
    redLines: ['No untested certification.', 'No concealed defects.', 'No troop command.']
  },
  {
    id: 'arven_talm', art: 'assets/art/extended/arven-talm-hearth-voice.svg',
    name: 'Arven Talm', title: 'The Hearth Voice · First Light Lay Preacher',
    age: 38, gender: 'male', polityId: 'lumenhold', locationId: 'lumenhold',
    role: 'lay_preacher', occupation: 'Common-born lay preacher and relief speaker',
    socialOrigin: 'Bakehouse and parish-kitchen household',
    personality: { honour: 70, ambition: 68, cynicism: 34, paranoia: 28, mercy: 88, greed: 6, compactLoyalty: 52 },
    publicStance: 'Speaks at parish kitchens and relief gatherings about hunger and dignity. He holds no ordained office and commands no crowd.',
    hiddenThought: 'I know how a room changes when people answer together. I am less certain I know what they will do when they leave it.',
    biography: {
      birthplace: 'The bakehouse quarter below Lumenhold',
      familyBackground: 'His parents, Beren and Sella Talm, worked a parish bakehouse and relief kitchen. Beren taught him to measure a loaf before promising it; Sella taught him not to demand that the hungry explain themselves in public.',
      formativeExperiences: [
        'As a child he carried bread between the family bakehouse and parish kitchen.',
        'A lay teacher taught him to read public prayers without claiming doctrinal authority.',
        'At the East Lantern Steps, a speech demanding a hearing about a locked relief store was repeated as a call to seize it. Arven returned publicly, corrected the meaning and accepted responsibility for imprecise words.',
        'He learned that a crowd is not one person and applause is not consent, though he still enjoys the attention of public speaking.'
      ],
      professionalHistory: 'Lay preacher and relief speaker, not ordained priest, magistrate, doctrinal authority, insurgent commander or militia leader.',
      currentSituation: 'Moves between Lumenhold parish kitchens and public steps; speaks by invitation and does not represent every poor household.',
      ambitions: ['Make relief petitions audible without turning hardship into spectacle.', 'Make institutions publish what they can actually deliver.', 'Learn when another person should speak.'],
      privateConflict: 'He wants to protect the vulnerable but enjoys the moment a crowd falls silent. He fears that being needed may become more important to him than listening.',
      commandBoundaries: ['No ordination, doctrine-making, armed followers or authority over parish institutions.', 'Public rhetoric does not change stores, law or Church rulings.'],
      moralBoundaries: ['Will not call for seizure or violence.', 'Will not expose a petitioner without consent.', 'Will publicly correct a harmful misunderstanding.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Grew up in the Talm bakehouse and parish kitchen.' },
      { age: 'Adolescence', event: 'Learned public reading under a lay teacher.' },
      { age: 'Early adulthood', event: 'Became a relief speaker; the East Lantern Steps misunderstanding changed his use of public language.' },
      { age: 'Before Campaign Day 1', event: 'Works as an independent speaker whose authority is persuasion and consent only.' }
    ],
    initialRelation: { trust: 54, standing: 52, deterrence: 12 },
    values: ['Public dignity', 'Plain speech', 'Consent', 'Practical relief'],
    redLines: ['No incitement.', 'No false claim of ordination.', 'No exposure without consent.']
  },
  {
    id: 'kerran_vale', art: 'assets/art/extended/kerran-vale-iron-writ.svg',
    name: 'Kerran Vale', title: 'The Iron Writ · Crown Custody Examiner',
    age: 45, gender: 'male', polityId: 'valedorn', locationId: 'valedorn_city',
    role: 'crown_custody_examiner', occupation: 'Examiner of document custody and sealed evidence transfers',
    socialOrigin: 'Common-born copyist and bookbinder household',
    personality: { honour: 86, ambition: 40, cynicism: 54, paranoia: 62, mercy: 58, greed: 8, compactLoyalty: 46 },
    publicStance: 'Records who received, copied, sealed, moved and returned a document. He records custody gaps but does not decide guilt or command guards.',
    hiddenThought: 'The second copy may be the only one that survives. That does not make it the original, and it does not make me its owner.',
    biography: {
      birthplace: 'A copyists’ lane outside Valedorn’s lower chancery',
      familyBackground: 'His father, Vale Ordan, repaired bindings and presses; his mother, Mira Vale, copied petitions for people who could not afford a court clerk.',
      formativeExperiences: [
        'Learned to mark missing pages rather than replace them with a guess.',
        'An early betrothal to bookbinder Leora Fen ended by mutual choice because Kerran could not keep chancery work from taking every private hour.',
        'An early custody review relied on an unobserved handover. The missing entry left the court unable to establish who held the packet during the disputed interval.',
        'Kerran privately retained a working copy of the transfer note but did not enter it in the chain. The copy is not proof of wrongdoing and remains unknown without a credible disclosure path.'
      ],
      professionalHistory: 'Crown Custody Examiner. Examines seals, inventories, handovers and copies; recommends review but is not judge, prosecutor, warrant issuer, prison commander, guard captain or intelligence chief.',
      currentSituation: 'Works in Valedorn’s chancery custody rooms under a written scope. His private copy remains unreconciled.',
      ambitions: ['Make every sealed transfer traceable.', 'Keep procedural gaps from being inflated into accusations.', 'Find a lawful way to account for his private copy.'],
      privateConflict: 'He enforces a standard he once failed and can become controlling about access when questioned.',
      commandBoundaries: ['No warrants, adjudication, sentencing, guard command or protected-source access.', 'A custody gap does not prove alteration, forgery or guilt.'],
      moralBoundaries: ['Will not silently replace an original with a copy.', 'Will not conceal a custody gap.', 'Will not expose a protected source to complete a form.']
    },
    lifeChronology: [
      { age: 'Childhood', event: 'Learned binding repair and petition copying.' },
      { age: 'Early adulthood', event: 'Entered chancery service and learned seals and witnessed transfers.' },
      { age: 'Formative failure', event: 'An unobserved transfer left a custody gap; he kept a private copy without treating it as proof.' },
      { age: 'Before Campaign Day 1', event: 'Serves as a Crown Custody Examiner under written scope.' }
    ],
    initialRelation: { trust: 56, standing: 58, deterrence: 18 },
    values: ['Traceable custody', 'Authenticated originals', 'Fair process', 'Source protection'],
    redLines: ['No copy substituted for an original.', 'No guilt inferred from a gap.', 'No warrant or guard command.']
  }

]);
