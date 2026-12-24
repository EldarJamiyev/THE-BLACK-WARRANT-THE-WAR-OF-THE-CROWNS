/**
 * Continental ruler and Elector campaign arcs.
 * All choices are player-owned reviews and records; none automatically changes
 * succession, Elector votes, treaties, jurisdiction, force totals or delivery state.
 */
export const SOVEREIGN_ELECTOR_EVENT_SEEDS = [
  [
    "The Monolith Report Has Three Columns",
    "A northern report combines levy obligations, watch rotation and stores in one total, while a ferry keeper restricts loaded crossings after finding wear beneath the tarred outer hemp. The cable has not broken and sabotage is not established; its reported capacity must be reconciled with a physical inspection, actual load history and the cordage already committed elsewhere.",
    "rovan_iii",
    "Rimegard",
    3,
    [
      "Separate the watch, levy and store returns; commission an independent cable and splice inspection",
      "Keep existing duties while restricting the ferry to the keeper's stated load until it is tested",
      "Publish the reported crossing capacity as ready and demand a larger response before the cable is examined"
    ],
    "rovan_northern_watch_and_levy",
    "Three Stores for One Northern Winter",
    1,
    29
  ],
  [
    "The Levy List Reaches a Household",
    "Hadran Keld's review finds two households claiming use of one matched ox team and fitted yoke; the register counts two teams, but only one handler can work the pair. A levy summons would remove that handler during the planting window. The entries may reflect a shared arrangement or a mistaken classification, not proven fraud. Amara asks whether the burden can be measured without making an unapproved promise to Garamov.",
    "rovan_iii",
    "Rimegard",
    3,
    [
      "Hear both households, inspect the yoke and handler's work calendar, and price limited relief",
      "Retain the levy while asking the Northern Assembly to review the burden and the doubled team entry",
      "Require additional service immediately and leave the lost planting labour to the local lords"
    ],
    "rovan_northern_watch_and_levy",
    "Three Stores for One Northern Winter",
    2,
    45
  ],
  [
    "The Crown Must Publish What It Can Sustain",
    "The winter store's salt tally matches gross sack weights, but damp cloth, an old tare and caked contents leave the net usable quantity uncertain. A merchant also presents a bronze test-weight bearing a worn device he claims is an Ashen assay mark; three local readings differ, and neither the mark nor the readings establish fraud. Rovan must publish what the Crown can sustain without turning a copied tally into stock or a foreign-looking impression into proof.",
    "rovan_iii",
    "Rimegard",
    3,
    [
      "Publish only independently reweighed net salt and verified stores, attaching the unresolved weight complaint to its source record",
      "Issue a provisional reserve range, keep duties bounded and order a second independent weighing",
      "Announce the gross tally as usable stock and call the foreign-looking mark counterfeit before calibration"
    ],
    "rovan_northern_watch_and_levy",
    "Three Stores for One Northern Winter",
    3,
    61
  ],
  [
    "The Provincial Return Does Not Match the Road",
    "A provincial warning station reports that its newly delivered bronze bell cracked on the first test stroke. The casting used scarce copper, tin, charcoal and skilled labour; the surviving mould and cooling notes do not establish whether the flaw came from alloy, thickness, cooling or an incomplete inspection. The station is not accepted as ready. Darius must decide whether to treat the returned report as obstruction or useful evidence.",
    "darius_varkhan",
    "Aurevannis",
    3,
    [
      "Send an independent founder or assayer and preserve the objection with the casting and material records",
      "Allow a locally timed replacement under the common signal standard, recording metal and labour limits",
      "Enforce the original timetable and classify the failed bell report as disobedience"
    ],
    "darius_provincial_capacity_and_decree",
    "The Province That Returned the Form",
    1,
    29
  ],
  [
    "Nadir's Saving Has a Human Column",
    "Nadir and Zahra find that a proposed road-maintenance saving relies on a census of registered hearths, not people currently resident or able to work. Seasonal shepherds and labourers are recorded as absent alongside households that may have left permanently; the copied return does not distinguish them. Severan Korr warns that the reduced schedule could transfer work to crews and district households still present. The treasury can count coin more easily than lost labour.",
    "darius_varkhan",
    "Aurevannis",
    3,
    [
      "Require a field return separating seasonal absence, permanent departure, unresolved identity and available labour",
      "Use a provisional range with a dated census review and protect the minimum maintenance schedule",
      "Freeze the quota, classify empty hearths as evasion and transfer the missed service to households still present"
    ],
    "darius_provincial_capacity_and_decree",
    "The Province That Returned the Form",
    2,
    45
  ],
  [
    "The Centre Audits Its Own Promise",
    "The provincial bridge appears as complete in the imperial dispatch, but the master mason refuses acceptance because the lime mortar is still curing in cold, wet weather; premature loading could damage the joints. A separate frontier assay docket describes a bronze measure that has already passed out of Ashen custody; its copied reading and familiar-looking mark do not establish its present calibration or authority. Darius receives no northern complaint or local decision. He must audit what the centre can actually certify.",
    "darius_varkhan",
    "Aurevannis",
    3,
    [
      "Inspect the bridge's curing record and compare the sealed assay copy with the authenticated register before certifying either result",
      "Accept a provisional road return, leave the lime and weight mark unresolved, and set a dated independent reinspection",
      "Declare the bridge and measure complete from the dispatch, then discipline the province for returning a discrepancy"
    ],
    "darius_provincial_capacity_and_decree",
    "The Province That Returned the Form",
    3,
    61
  ],
  [
    "The Cistern Queue Has Two Distances",
    "A smaller clan reports that its assigned water turn is technically equal but practically unreachable at the appointed hour. Tumar Bek contests the allocation; Saran's ledger records the sequence but not the distance each household must travel.",
    "arslan_temur",
    "Ordu-Tengir",
    3,
    [
      "Hear the distant households and the keeper separately before changing the sequence",
      "Keep the current quantity but inspect access times and animal queues",
      "Give the remount line automatic priority and close the smaller clan's complaint"
    ],
    "arslan_cistern_access_and_clan_share",
    "The Cistern Share After the Dry Week",
    1,
    29
  ],
  [
    "A Seasonal Share Needs an Expiry",
    "The assembly considers a temporary adjustment. The nearer households would lose time they had arranged around the old order, and the water keeper cannot guarantee a volume that the cistern has not yet yielded.",
    "arslan_temur",
    "Ordu-Tengir",
    3,
    [
      "Record a limited seasonal share with review, maintenance duty and witness",
      "Move the sequence without changing quantities and revisit after the next measure",
      "Declare a permanent allocation by the Khan's order without clan assent"
    ],
    "arslan_cistern_access_and_clan_share",
    "The Cistern Share After the Dry Week",
    2,
    45
  ],
  [
    "The Ledger Must Travel With Its Limits",
    "Arslan must decide how the result is reported to the clans. A fair-looking number can conceal the distance, maintenance and consent that made it usable—or unusable.",
    "arslan_temur",
    "Ordu-Tengir",
    3,
    [
      "Publish the measured share, access conditions and dissenting household's note",
      "Keep a provisional record until a second seasonal reading is available",
      "Publish one total and describe the disagreement as settled"
    ],
    "arslan_cistern_access_and_clan_share",
    "The Cistern Share After the Dry Week",
    3,
    61
  ],
  [
    "The Gallery Is Not Yet a Road",
    "Corin's proposal shows a possible pass gallery, but Renna Vale's survey still requires rock inspection, drainage and material tests. Davin Cragborn asks whether the plan also transfers a hereditary toll right.",
    "yseld_avarenne",
    "Falcrest",
    3,
    [
      "Separate engineering inspection from every question of toll jurisdiction",
      "Return the design for local review while keeping current access rules in force",
      "Announce the route as available and let the Pass Council resolve the details later"
    ],
    "yseld_pass_council_and_maintenance",
    "The Gallery and the Toll Seal",
    1,
    29
  ],
  [
    "The Repair Has Two Owners",
    "Mira Solen identifies the difference between funding a repair and taking authority over its tolls. The Pass Lords will not accept an unfunded maintenance duty, and the palace cannot make curing time shorter by decree.",
    "yseld_avarenne",
    "Falcrest",
    3,
    [
      "Negotiate a costed maintenance schedule with the existing charter holders",
      "Fund a limited inspection and defer construction until duties are agreed",
      "Transfer toll authority to the centre before a full maintenance account exists"
    ],
    "yseld_pass_council_and_maintenance",
    "The Gallery and the Toll Seal",
    2,
    45
  ],
  [
    "The Council Must Record What Was Not Approved",
    "The inspection record returns with conditions and unresolved objections. Yseld can protect modernization and local consent only if the public notice distinguishes review, authorization and completed work.",
    "yseld_avarenne",
    "Falcrest",
    3,
    [
      "Publish the inspected limits and keep unapproved work outside the route register",
      "Accept a provisional plan with a named review date and local objections attached",
      "Call the pass secured and treat the remaining objections as ceremonial"
    ],
    "yseld_pass_council_and_maintenance",
    "The Gallery and the Toll Seal",
    3,
    61
  ],
  [
    "The Manifest Is Ready; the River Is Not",
    "The barge manifest names an arrival window, but Hesper's gauge shows a changed level and the downstream release request has not been reconciled. Cassander warns that a scheduled delivery is not a received cargo.",
    "talia_ordel",
    "Tiravel",
    3,
    [
      "Compare gauge, draft, manifest and downstream request before issuing a window",
      "Stage the cargo at the existing quay pending the next measured level",
      "Mark the delivery received on its expected date to preserve the contract"
    ],
    "talia_river_allocation_and_cargo_receipt",
    "The Gauge at Two Doors",
    1,
    29
  ],
  [
    "The Lock Schedule Has More Than One Claimant",
    "Verena's freight terms and Jorin's convoy requirements conflict with the downstream water schedule. Talia can prioritize one use, but cannot promise the same water twice.",
    "talia_ordel",
    "Tiravel",
    3,
    [
      "Publish a staged release and delay schedule with a named next reading",
      "Protect downstream allocation and record the commercial delay separately",
      "Give the convoy priority and leave downstream households to contest the release afterward"
    ],
    "talia_river_allocation_and_cargo_receipt",
    "The Gauge at Two Doors",
    2,
    45
  ],
  [
    "The Receipt Must Match the Custody",
    "The receiving record is still blank until the cargo physically changes hands. Talia must preserve both the carrier's claim and the fields' water requirement without manufacturing a delivery or a loss.",
    "talia_ordel",
    "Tiravel",
    3,
    [
      "Keep the receipt open until measured transfer and receiving inspection",
      "Record partial custody only for cargo actually accepted and counted",
      "Close the account from the manifest and treat later shortage as the carrier's risk"
    ],
    "talia_river_allocation_and_cargo_receipt",
    "The Gauge at Two Doors",
    3,
    61
  ],
  [
    "The Pilot's Mark Is Not a Safe Channel",
    "Eira brings a warning supported by limited soundings; Astrid's local report describes uncertain water, not a fully surveyed route. Hakon wants a clear naval instruction before the next convoy.",
    "ysra_hald",
    "Kraken's Reach",
    3,
    [
      "Mark the hazard and its uncertainty; require a fresh local assessment before routing",
      "Hold the affected departure window while existing crews and stores are checked",
      "Declare the route safe from a single bearing and order the convoy through"
    ],
    "ysra_maritime_articles_and_pilot_evidence",
    "The Warning at the Edge of the Chart",
    1,
    29
  ],
  [
    "A Hull on the Register Has No Crew Yet",
    "Freya reports a repair delay and timber constraint while Hakon's readiness return counts hulls that are not all crewed or seaworthy. Ysra must distinguish a fleet list from a usable force.",
    "ysra_hald",
    "Kraken's Reach",
    3,
    [
      "Audit hull condition, crew pay, repair time and stores before assigning a sailing window",
      "Release only the inspected ships and record the capacity withheld",
      "Order every registered hull to sail and leave repair shortfalls to the captains"
    ],
    "ysra_maritime_articles_and_pilot_evidence",
    "The Warning at the Edge of the Chart",
    2,
    45
  ],
  [
    "The Captain's Breach Has a Cause to Hear",
    "A captain may have broken the Articles of Sea after rejecting a route reported unsafe by local pilots. The violation must be examined without treating the warning as proof of innocence or guilt.",
    "ysra_hald",
    "Kraken's Reach",
    3,
    [
      "Hear the captain and pilot separately, preserving the original chart and log",
      "Issue a narrow interim restriction while an independent sounding is requested",
      "Make a public example before the route evidence and crew account are examined"
    ],
    "ysra_maritime_articles_and_pilot_evidence",
    "The Warning at the Edge of the Chart",
    3,
    61
  ],
  [
    "The Guest Arrives Before the Moot",
    "A politically inconvenient guest requests shelter under Guest Right while a forest-clan dispute is active. Orren asks how the wayhouse can protect the visitor without allowing the room to become a platform for violence.",
    "maelin_thornhart",
    "Thornhall",
    3,
    [
      "Grant shelter under the existing rule and record the limits of protection",
      "Separate the parties and request the proper hearing before any claim is heard",
      "Refuse shelter because the visitor's message may inconvenience the court"
    ],
    "maelin_guest_right_and_wayhouse_duty",
    "The Wayhouse With Two Doors",
    1,
    29
  ],
  [
    "The Hearth Has a Finite Capacity",
    "Brenna Moss and Sela Fen identify the beds, food and supervision actually available. Brennan Oakhart and Rowena Briar warn that delay will affect timber work and household obligations.",
    "maelin_thornhart",
    "Thornhall",
    3,
    [
      "Protect the guest while arranging a funded, timed review of capacity and duties",
      "Use the existing wayhouse only and ask the moot to provide any additional lawful support",
      "Promise unrestricted sanctuary without checking beds, stores or staff"
    ],
    "maelin_guest_right_and_wayhouse_duty",
    "The Wayhouse With Two Doors",
    2,
    45
  ],
  [
    "Protection Is Not a Verdict",
    "The guest's account can now be heard, but shelter does not prove the accusation in the sealed message. Maelin must keep the host's duty separate from the tribunal's finding.",
    "maelin_thornhart",
    "Thornhall",
    3,
    [
      "Record the hearing separately from the protection order and preserve both accounts",
      "Continue limited shelter while the relevant witnesses are independently heard",
      "Treat the guest's allegation as established and punish the absent party"
    ],
    "maelin_guest_right_and_wayhouse_duty",
    "The Wayhouse With Two Doors",
    3,
    61
  ],
  [
    "Three Requests Reach the Incumbent Queen",
    "A merchant asks about existing contracts, a guard officer asks which office may issue directions, and an Elector's messenger asks for protection from pressure. Isolde cannot answer all three with a single declaration of confidence.",
    "isolde_valemont",
    "Valedorn",
    3,
    [
      "Separate the contract, guard authority and elector-protection questions into three records",
      "Issue a narrow interim notice while each responsible office verifies its own evidence",
      "Announce that the palace has secured recognition before any Elector has confirmed a vote"
    ],
    "isolde_incumbent_government_and_public_record",
    "The Audience Without a Seal",
    1,
    29
  ],
  [
    "The Guard Schedule Has a Civil and a Military Side",
    "Othric Pell presents the palace rota; Maeron Dusk distinguishes the Crown Guard's lawful duty from civil household access. Edric and Elenora disagree over how much of the arrangement should be public.",
    "isolde_valemont",
    "Valedorn",
    3,
    [
      "Publish the command chain and preserve civil access as a separate schedule",
      "Keep the existing guard routine and record only the disputed instructions",
      "Give the chamberlain broad authority over every guard and household office"
    ],
    "isolde_incumbent_government_and_public_record",
    "The Audience Without a Seal",
    2,
    45
  ],
  [
    "The Notice Must Not Claim Recognition",
    "The capital needs an update, but the four-of-seven rule remains unchanged. Isolde can describe what she governs without implying that incumbency has completed the constitutional process.",
    "isolde_valemont",
    "Valedorn",
    3,
    [
      "Publish verified government actions and state plainly that recognition remains unresolved",
      "Issue a short notice and reserve disputed facts for the next authenticated record",
      "Describe the public ceremony as proof that the four Electors have recognized her"
    ],
    "isolde_incumbent_government_and_public_record",
    "The Audience Without a Seal",
    3,
    61
  ],
  [
    "Two Petitions Arrive Together",
    "A household requests shelter while a political intermediary asks for Church endorsement of a claimant. Aurelian must separate the immediate human need from the independent constitutional responsibility of recognition.",
    "aurelian_ix",
    "Lumenhold",
    3,
    [
      "Refer the household to existing sanctuary capacity and examine the endorsement request separately",
      "Receive both petitions but make no public statement until their distinct authorities are verified",
      "Offer Church endorsement in exchange for a promise to fund the refuge"
    ],
    "aurelian_sanctuary_and_recognition_separation",
    "The Sanctuary Is Not a Crown",
    1,
    29
  ],
  [
    "The Coronation Charter Is Read Clause by Clause",
    "Solon Vane requests a strict interpretation while Celeste Morn warns that sanctuary capacity and care remain finite. The Church must identify what the Charter proves and what the petitions do not establish.",
    "aurelian_ix",
    "Lumenhold",
    3,
    [
      "Record the canon requirements and reserve any point not supported by the text",
      "Request independent copies and a reasoned legal comparison before proceeding",
      "Treat the strongest claimant's seal as sufficient proof of every requirement"
    ],
    "aurelian_sanctuary_and_recognition_separation",
    "The Sanctuary Is Not a Crown",
    2,
    45
  ],
  [
    "Recognition Cannot Be Lent in Private",
    "The Church must explain the grounds and limits of its independent position without claiming that a private meeting, charitable act or military escort has decided the Elector's office.",
    "aurelian_ix",
    "Lumenhold",
    3,
    [
      "Publish the verified reasoning while leaving the formal recognition process open",
      "Issue a provisional procedural statement with an explicit review condition",
      "Promise the vote privately and let the public record imply a wider endorsement"
    ],
    "aurelian_sanctuary_and_recognition_separation",
    "The Sanctuary Is Not a Crown",
    3,
    61
  ],
  [
    "The Western Petition Has More Than One Voice",
    "Several houses submit a common petition, but their attached schedules disagree about dues, riders and local obligations. Cedric must identify who has authorized him to speak before presenting one position as a western mandate.",
    "cedric_ashbourne",
    "Valedorn",
    3,
    [
      "Hear the signatory houses separately and publish the scope of the common petition",
      "Accept the uncontested clauses while seeking missing house confirmations",
      "Declare the western houses united because their seals appear on one cover sheet"
    ],
    "cedric_ashbourne_western_mandate_and_shields",
    "The Houses He Can Actually Speak For",
    1,
    29
  ],
  [
    "The Shield Request Names No Paymaster",
    "A frontier request asks for mounted shields, but does not identify which house funds fodder, replacement tack or the families of those called away.",
    "cedric_ashbourne",
    "Valedorn",
    3,
    [
      "Require named authorizations, a cost schedule and a review of each house's obligation",
      "Authorize only the forces already covered by verified obligations",
      "Commit the western levy on the strength of the request's urgency alone"
    ],
    "cedric_ashbourne_western_mandate_and_shields",
    "The Houses He Can Actually Speak For",
    2,
    45
  ],
  [
    "The Paramount Must Return a Mandate, Not a Promise",
    "Cedric must explain what his constituency has authorized. His Elector office does not let him pledge every western house, and a political courtesy is not a military contract.",
    "cedric_ashbourne",
    "Valedorn",
    3,
    [
      "Publish the mandate and unresolved dissent without pledging a vote or shield transfer",
      "Seek a fresh assembly instruction before making a public commitment",
      "Announce a common western position and require dissenters to comply"
    ],
    "cedric_ashbourne_western_mandate_and_shields",
    "The Houses He Can Actually Speak For",
    3,
    61
  ],
  [
    "The Villages Name Three Roads",
    "A petition from northern settlements describes patrol gaps, refugee traffic and a damaged crossing, but the villages disagree about which problem is most urgent. Valric must not mistake a shared seal for identical need.",
    "valric_thornwall",
    "The Monolith",
    3,
    [
      "Hear each village and map the separate patrol and refuge obligations",
      "Keep the existing patrol schedule while inspecting the reported crossing",
      "Dismiss the petition as a southern attempt to pull northern troops away"
    ],
    "valric_thornwall_northern_village_and_patrol_mandate",
    "The Petition from the Three Northern Roads",
    1,
    29
  ],
  [
    "The Patrol Return Is Not Spare Strength",
    "A readiness note lists patrols, escort duty and local watches together. Valric must identify which units can move without leaving a village exposed or transferring the burden without consent.",
    "valric_thornwall",
    "The Monolith",
    3,
    [
      "Inspect the rota and publish the uncovered duty before proposing any adjustment",
      "Shift only the verified patrol window and require a local review",
      "Count every listed patrol as available and announce a larger northern force"
    ],
    "valric_thornwall_northern_village_and_patrol_mandate",
    "The Petition from the Three Northern Roads",
    2,
    45
  ],
  [
    "The Marcher Vote Needs a Constituency Record",
    "Valric can explain the Northern Marches' concerns, but the vote remains his responsibility under the Electoral office and cannot be pledged by a village petition alone.",
    "valric_thornwall",
    "The Monolith",
    3,
    [
      "Record the petition, dissent and enforceable conditions without pre-committing the vote",
      "Request a new consultation with the affected settlements before stating a position",
      "Treat the most urgent petition as authority to pledge the Elector vote"
    ],
    "valric_thornwall_northern_village_and_patrol_mandate",
    "The Petition from the Three Northern Roads",
    3,
    61
  ],
  [
    "The Grain Exists in Three Different Ledgers",
    "The store return, the merchant contract and the expected convoy describe different quantities. Elsbeth must distinguish stock already present from a claim against it and a delivery that has not arrived.",
    "elsbeth_goldmere",
    "Goldmere",
    3,
    [
      "Separate inspected stock, committed grain and forecast delivery before promising relief",
      "Release only the uncommitted quantity after a route check",
      "Publish the combined total to reassure claimants and correct it later"
    ],
    "elsbeth_goldmere_grain_access_and_convoy_account",
    "Grain Is Not a Vote",
    1,
    29
  ],
  [
    "The Escort Is Not a Delivery Receipt",
    "A convoy can be authorized, escorted, delayed or received; each is a different status. Veyra and Mara challenge the access assumptions while the carrier asks who bears a road delay.",
    "elsbeth_goldmere",
    "Goldmere",
    3,
    [
      "Verify route condition, cargo custody and household access separately",
      "Stage a limited release with receipts at each transfer point",
      "Mark the expected arrival as received so the contract appears fulfilled"
    ],
    "elsbeth_goldmere_grain_access_and_convoy_account",
    "Grain Is Not a Vote",
    2,
    45
  ],
  [
    "The Relief Account Must Show Who Waited",
    "Elsbeth must report what was issued, what remains committed and which households were not reached. Her Electoral office cannot be exchanged for a grain guarantee or a quiet closure.",
    "elsbeth_goldmere",
    "Goldmere",
    3,
    [
      "Publish a reconciled relief account with remaining obligations and access gaps",
      "Keep the reserve intact and commission a household access review",
      "Trade the unresolved distribution claim for a claimant's public support"
    ],
    "elsbeth_goldmere_grain_access_and_convoy_account",
    "Grain Is Not a Vote",
    3,
    61
  ],
  [
    "The Safe-Conduct Has No Remedy",
    "An envoy offers a guarantee of neutrality but names no enforcement office, inspection procedure or remedy if a convoy is stopped. Othmar knows that a small state can be crushed by a promise it cannot enforce.",
    "othmar_veyrmark",
    "Silvercross",
    3,
    [
      "Return the guarantee for named duties, review and an enforceable remedy",
      "Protect current safe-conducts while seeking a second guarantor",
      "Accept the wording because the sender's rank is sufficient"
    ],
    "othmar_veyrmark_enforceable_neutrality",
    "A Guarantee Must Have an Enforcer",
    1,
    29
  ],
  [
    "The Bank's Assay Does Not Create Neutrality",
    "Helena and Albrecht identify different risks: safe-conduct enforcement, collateral quality and the exposure of Silvercross bills. Othmar must not confuse the solvency of a bank with the obedience of an army.",
    "othmar_veyrmark",
    "Silvercross",
    3,
    [
      "Audit collateral, passage terms and enforcement authority as separate conditions",
      "Accept a limited commercial guarantee while reserving military questions",
      "Use the financial guarantee as proof that every party will respect neutrality"
    ],
    "othmar_veyrmark_enforceable_neutrality",
    "A Guarantee Must Have an Enforcer",
    2,
    45
  ],
  [
    "The Elector Must Record the Mandate",
    "Othmar's vote belongs to an office with a constituency and a neutrality statute. A private assurance cannot replace the mandate or commit the principality without its lawful process.",
    "othmar_veyrmark",
    "Silvercross",
    3,
    [
      "Publish the conditions and current mandate without pledging the vote",
      "Request a fresh council instruction before giving a public position",
      "Promise the vote to secure a verbal guarantee"
    ],
    "othmar_veyrmark_enforceable_neutrality",
    "A Guarantee Must Have an Enforcer",
    3,
    61
  ],
  [
    "The Charcoal Is Due, Not Delivered",
    "The furnace board counts expected charcoal, but Varek Ironlung reports that the shipment has not arrived and the present stock cannot sustain every scheduled run.",
    "oswin_ironholt",
    "Ironvale",
    3,
    [
      "Keep forecast fuel separate from received stock and revise the schedule",
      "Protect existing contracts and delay new orders until receipt",
      "Count the promised delivery as stock and keep the output target unchanged"
    ],
    "oswin_ironholt_fuel_labour_and_foundry_delivery",
    "The Furnace Cannot Temper a Promise",
    1,
    29
  ],
  [
    "The Foundry Has Workers, Not Unlimited Hours",
    "A requested order would require skilled crews to extend shifts while repairs and existing obligations remain. Oswin must choose whether to preserve quality, pay and safe working limits or chase a political deadline.",
    "oswin_ironholt",
    "Ironvale",
    3,
    [
      "Audit labour, fuel and serviceability before accepting the full order",
      "Accept a smaller batch with a clear delivery review",
      "Requisition the workforce and leave overtime and safety to the foremen"
    ],
    "oswin_ironholt_fuel_labour_and_foundry_delivery",
    "The Furnace Cannot Temper a Promise",
    2,
    45
  ],
  [
    "The Buyer Must Receive What Was Inspected",
    "The final account must distinguish requested output, smelted metal, inspected batches and accepted deliveries. Oswin's Electoral influence cannot turn a production forecast into a delivered military contract.",
    "oswin_ironholt",
    "Ironvale",
    3,
    [
      "Publish inspected quantities and keep unaccepted material outside the delivery total",
      "Release a partial accepted batch and record the remaining work",
      "Certify the full order from the furnace schedule without a receiving inspection"
    ],
    "oswin_ironholt_fuel_labour_and_foundry_delivery",
    "The Furnace Cannot Temper a Promise",
    3,
    61
  ],
  [
    "The City Petition Has No Single Author",
    "Guilds, carriers and ward representatives submit a shared request, but the attached notes disagree about tolls, road labour and who may speak for the affected streets.",
    "lysa_quill",
    "Valedorn",
    3,
    [
      "Hold a defined hearing for each constituency and publish the scope of its mandate",
      "Accept the common wording while marking unresolved ward objections",
      "Announce one municipal position because the petition bears the city seal"
    ],
    "lysa_quill_city_mandate_and_charter_enforcement",
    "The Mark Beside the Number",
    1,
    29
  ],
  [
    "The Charter Must Name Who Pays",
    "A proposed road concession would help merchants but transfer maintenance costs to households and workers who did not sign the petition. Lysa must ask who chose the columns in the account.",
    "lysa_quill",
    "Valedorn",
    3,
    [
      "Require a funding source, liable parties and an appeal route before changing the charter",
      "Approve a narrow repair access rule under the existing charter",
      "Grant the concession and leave the city to negotiate the cost afterward"
    ],
    "lysa_quill_city_mandate_and_charter_enforcement",
    "The Mark Beside the Number",
    2,
    45
  ],
  [
    "The Public Record Must Preserve the First Figure",
    "The next municipal return must show the original demand, the correction and the reasons. Lysa can record a constituency mandate, but cannot manufacture unanimity or pre-commit a vote she has not lawfully cast.",
    "lysa_quill",
    "Valedorn",
    3,
    [
      "Publish the corrected record with dissent and vote status clearly separated",
      "Issue a provisional summary and invite missing wards to confirm it",
      "Erase the first figure and describe the revised account as unanimous"
    ],
    "lysa_quill_city_mandate_and_charter_enforcement",
    "The Mark Beside the Number",
    3,
    61
  ]
];
