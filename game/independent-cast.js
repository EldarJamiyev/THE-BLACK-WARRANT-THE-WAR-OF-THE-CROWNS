/**
 * Four approved independent characters.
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
  }
]);
