/**
 * Further Garamov Domain priority-audit stories. Data-only authored event seeds;
 * consequences are attached by the existing domain operation ledger.
 */

export const MARA_MARKET_MEASURE_SEEDS = [
  [
    "The Weight That Does Not Match",
    "At Redmill Market, Mara Venn compares a declared load, the receiving mark and an independently checked scale. The figures differ, but the discrepancy alone proves neither theft nor deliberate under-measurement; the household that supplied the load has not authorised anyone to speak in its name.",
    "mara_venn",
    "Redmill Market",
    2,
    [
      "Pause the disputed quantity for an independent re-weigh with both parties present",
      "Accept only the portion supported by matching measures and preserve the disputed balance",
      "Publish the declared figure as received before a second scale check is completed"
    ],
    "mara_market_measure_and_relief",
    "The Market Measure and the Relief Receipt",
    1,
    103
  ],
  [
    "A Relief Receipt Is Not a Promise of Grain",
    "Mara receives a relief schedule that lists expected grain alongside quantities physically weighed at the market. She will not let an estimate become a delivery or a household allocation. A signed schedule can identify an obligation, but only an accepted receipt can establish stock in the store.",
    "mara_venn",
    "Blackthorne Ward",
    2,
    [
      "Separate expected cargo from weighed and accepted stock before issuing household notices",
      "Issue the verified portion and publish a dated correction for the balance still in transit",
      "Carry the forecast into the public total and correct it only after a shortage is reported"
    ],
    "mara_market_measure_and_relief",
    "The Market Measure and the Relief Receipt",
    2,
    105
  ],
  [
    "The Household Must Be Heard Before Its Share Is Set",
    "A household asks for review of an allocation that appears to rely on a copied tally. Mara can preserve the evidence and request a direct mandate, but she has no elected office and cannot claim to speak for a household that has not authorised her. Aveline Dorr retains the Seven Hearths' community mandate.",
    "mara_venn",
    "Hall of Petitions, Blackthorne Ward",
    2,
    [
      "Refer the petition with the household's consent and attach the original measure record",
      "Publish the corrected receipt while leaving the disputed household share open to review",
      "Close the schedule on the copied tally without a further household hearing"
    ],
    "mara_market_measure_and_relief",
    "The Market Measure and the Relief Receipt",
    3,
    107
  ]
];

export const RELLAN_FREIGHT_BOND_SEEDS = [
  [
    "The Carrier's Bond Has a Limit",
    "At Blackfen, Rellan Quist checks a freight bond against the carrier, load, declared destination and stated road restrictions. His brokerage can arrange an introduction and record a bond; it cannot command a road, certify a toll, compel a carrier or guarantee safe passage.",
    "rellan_quist",
    "Blackfen",
    2,
    [
      "Record a limited bond with the named carrier and a clear failure condition",
      "Accept a smaller consignment whose route and payment terms can be verified",
      "Offer a broad guarantee that exceeds the broker's control of carrier and road"
    ],
    "rellan_freight_bond_and_delivery",
    "The Bond, the Road and the Receiving Mark",
    1,
    109
  ],
  [
    "A Dispatch Is Not an Accepted Delivery",
    "A freight manifest reaches Greybridge with carts recorded as dispatched but no signed receiving quantity. Rellan can preserve the carrier's statement and seek a receiving witness; neither a missing mark nor a late cart proves theft or deliberate diversion.",
    "rellan_quist",
    "Greybridge Crossing",
    2,
    [
      "Keep dispatched, crossed and accepted quantities in separate ledger entries",
      "Release only the load confirmed by the receiving store and retain the disputed balance",
      "Declare the entire manifest delivered on the carrier's dispatch statement"
    ],
    "rellan_freight_bond_and_delivery",
    "The Bond, the Road and the Receiving Mark",
    2,
    111
  ],
  [
    "Payment Follows the Verified Terms",
    "The final freight account contains a brokerage fee, an unsettled carrier claim and a receiving receipt for only the confirmed portion. Ysabet Marlowe retains treasury authorisation; Harlan Wycliffe records transport and delivery. Rellan may recommend a settlement but cannot certify payment or create additional cargo.",
    "rellan_quist",
    "Frostgate Exchange Yard",
    2,
    [
      "Submit the verified portion for treasury review and preserve the carrier's unresolved claim",
      "Negotiate a limited amendment with the carrier and require a new receiving record",
      "Mark the whole contract settled before treasury and receiving records agree"
    ],
    "rellan_freight_bond_and_delivery",
    "The Bond, the Road and the Receiving Mark",
    3,
    113
  ]
];

export const SAVIN_TESTIMONY_PROVENANCE_SEEDS = [
  [
    "The Witness's Words Are Not the Annalist's Finding",
    "Savin Merrow is offered an account of a disputed road event. He records who spoke, where the account was given and whether the speaker witnessed the event directly. His notebook is evidence of a statement's provenance, not proof that every detail is true.",
    "savin_merrow",
    "Whitebarrow",
    2,
    [
      "Record the speaker's exact status and preserve the account as untested testimony",
      "Seek a second independent witness before publishing a factual summary",
      "Publish the account as established fact because its detail is persuasive"
    ],
    "savin_testimony_provenance_and_public_record",
    "The Roadside Annalist and the Public Record",
    1,
    115
  ],
  [
    "A Copy Cannot Supply the Missing Original",
    "A later copy differs from the first notebook entry. Savin can identify the copying sequence and preserve both versions, but cannot authenticate a seal or replace the High Court's evidentiary judgement. A mismatch may result from omission, translation or error; it is not proof of forgery.",
    "savin_merrow",
    "Gatewatch",
    2,
    [
      "Keep original and copy side by side and refer any formal dispute to the proper custodian",
      "Correct the transcription with a dated note while retaining the earlier wording",
      "Discard the first entry and treat the later copy as definitive without a provenance record"
    ],
    "savin_testimony_provenance_and_public_record",
    "The Roadside Annalist and the Public Record",
    2,
    117
  ],
  [
    "Consent Governs the Public Name",
    "A witness asks Savin to preserve a statement but not publish their name. The annalist must distinguish consent to record, consent to quote and consent to identify. Aveline may bring community concerns; Halric Sorne retains judicial admissibility and remedy.",
    "savin_merrow",
    "Hall of Petitions, Blackthorne Ward",
    2,
    [
      "Preserve the account under a restricted witness reference and record the limits of consent",
      "Publish a redacted extract after confirming the witness's agreed wording",
      "Print the witness's name with the account to make the report appear more authoritative"
    ],
    "savin_testimony_provenance_and_public_record",
    "The Roadside Annalist and the Public Record",
    3,
    119
  ]
];

export const DEREN_MUSTER_AUTHORITY_SEEDS = [
  [
    "The Muster Sheet Has No Commander's Seal",
    "Deren Kaust compares a Grey Pennon muster sheet with dated names, availability and the terms proposed by a prospective employer. The company has no fixed standing strength; Berric Kest remains Grey Pennon's commander and final contract authority. Deren verifies and recommends, but cannot accept the offer or deploy the company alone.",
    "deren_kaust",
    "Thornwall Keep",
    2,
    [
      "Return the sheet for a dated verification and leave acceptance to Berric Kest",
      "Publish only the names whose availability and terms have been checked",
      "Present the undated total as a ready force to secure the proposed fee"
    ],
    "deren_grey_pennon_muster_and_contract",
    "The Muster Steward's Measure",
    1,
    121
  ],
  [
    "Availability Changes Before the Contract Is Sealed",
    "A carrier delay and a separate household obligation change two names on the draft muster. Deren updates the availability record; no person is treated as absent, captured or committed merely because an earlier copy lists them. Grey Pennon's command remains with Berric.",
    "deren_kaust",
    "Frostgate Exchange Yard",
    2,
    [
      "Replace the outdated copy with a dated return and obtain Berric's review",
      "Keep the unconfirmed names visible as pending and negotiate a smaller scope",
      "Retain the first total so the prospective employer does not withdraw"
    ],
    "deren_grey_pennon_muster_and_contract",
    "The Muster Steward's Measure",
    2,
    123
  ],
  [
    "The Contract Must Name Its Actual Authority",
    "The proposed contract now states a task, duration, payment schedule and route limitation. Deren can identify omissions and recommend an amendment; only Berric Kest may accept on the company's behalf. No Grey Pennon strength or deployment is implied until a dated muster and valid acceptance exist.",
    "deren_kaust",
    "Thornwall Keep",
    2,
    [
      "Refer the revised contract to Berric with the verified muster attached",
      "Negotiate a narrower task and return it for the commander's express approval",
      "Allow the broker to treat Deren's verification as authority to bind Grey Pennon"
    ],
    "deren_grey_pennon_muster_and_contract",
    "The Muster Steward's Measure",
    3,
    125
  ]
];

export const GARRAN_KEEP_ACCESS_SEEDS = [
  [
    "The Key Ledger Records Custody, Not Motive",
    "Garran Holt compares a Keep access schedule with the original key register and a completed handover. An irregular annotation requires review, but it does not by itself establish sabotage, conspiracy or an exposed secret. Odran Voss protects intelligence sources; Garran controls routine Keep access and domestic coordination.",
    "garran_holt",
    "Blackthorne Keep",
    2,
    [
      "Reconcile the key, original schedule and named handover before changing access",
      "Restrict circulation to offices with a recorded operational need and preserve the earlier copy",
      "Treat the irregular annotation as proof of hostile intent and begin a punitive search"
    ],
    "garran_keep_access_and_household_routine",
    "The Key, the Guest and the Household Routine",
    1,
    127
  ],
  [
    "A Guest Arrangement Is Not a Frontier Permit",
    "An authorised guest's accommodation changes when repairs interrupt a room assignment. Garran can alter domestic arrangements within the Keep and coordinate the Inner Household Watch duty rota. He cannot grant Domain entry, command the Black Banner or turn the rota into a new military unit.",
    "garran_holt",
    "Blackthorne Keep",
    2,
    [
      "Move the guest within approved household space and record the revised escort handover",
      "Keep the original arrangement and publish a clear repair and access schedule",
      "Use the Inner Household Watch as an independent field detachment without command authority"
    ],
    "garran_keep_access_and_household_routine",
    "The Key, the Guest and the Household Routine",
    2,
    129
  ],
  [
    "The Closing Register Must Preserve the Unresolved Entry",
    "The final access review identifies one unresolved signature and a completed repair handover. Garran can close the routine schedule while retaining the exception for review; Odran's intelligence custody and the High Court's jurisdiction remain separate. No conclusion about Cassian's protected compromise may be inferred from the schedule.",
    "garran_holt",
    "Blackthorne Keep",
    2,
    [
      "Close only the verified routine entries and retain the unresolved signature as an exception",
      "Require a second authorised witness before closing the disputed handover",
      "Declare the exception resolved without obtaining its original custody record"
    ],
    "garran_keep_access_and_household_routine",
    "The Key, the Guest and the Household Routine",
    3,
    131
  ]
];

export const ELOWEN_CLINICAL_RECOVERY_SEEDS = [
  [
    "The Infirmary Must Triage by Need",
    "Mistress Elowen reviews treatment requests after a difficult watch. She assigns priority by clinical need, available staff and the actual medical stores; rank, household proximity and a promise of future supply do not guarantee treatment or recovery. The infirmary remains in Blackthorne Ward, below the Keep.",
    "mistress_elowen",
    "Blackthorn Infirmary and Herb House",
    2,
    [
      "Record a clinical triage order with a review time for every waiting patient",
      "Protect the medical minimum and defer non-urgent treatment that can safely wait",
      "Promise the same treatment to every petitioner without checking staff or stock"
    ],
    "elowen_clinical_recovery_and_supply",
    "The Infirmary's Measure of Recovery",
    1,
    133
  ],
  [
    "A Receipt Does Not Refill the Medicine Chest",
    "The medicine ledger contains an authorised purchase, a dispatched packet and only a partial receiving mark. Elowen protects the treatment minimum and isolates the unreceived portion. Ysabet Marlowe audits payment; Harlan Wycliffe verifies transport; a booked sum is not physical stock.",
    "mistress_elowen",
    "Blackthorn Infirmary and Herb House",
    2,
    [
      "Use only the medicine physically received and reconcile the shortfall separately",
      "Prioritise the patients whose care depends on the confirmed stock and publish a review",
      "Record the full order as received because the treasury approved its cost"
    ],
    "elowen_clinical_recovery_and_supply",
    "The Infirmary's Measure of Recovery",
    2,
    135
  ],
  [
    "Return to Duty Requires a Clinical Review",
    "A patient asks to resume ordinary work before follow-up is complete. Elowen records observed symptoms, treatment and the next review; she does not guarantee recovery or make a military readiness decision. The Banner's command and the household's service rota retain their own authority.",
    "mistress_elowen",
    "Blackthorn Infirmary and Herb House",
    2,
    [
      "Keep the patient on a documented recovery plan until clinical review supports release",
      "Permit restricted duties only where the recorded condition makes them safe",
      "Clear the patient for full duty to restore the household's published schedule"
    ],
    "elowen_clinical_recovery_and_supply",
    "The Infirmary's Measure of Recovery",
    3,
    137
  ]
];

export const ESTATE_ROAD_CROSSING_SEEDS = [
  [
    "Seven Estates Require Seven Different Accounts",
    "Harlan Wycliffe compares the estate ledgers for Blackthorn Demesne, High Barrow, Frostmeadow, Alderbreak, Redwake Hall, Stonevein Grange and Houndsgate Lodge, alongside the twelve registered hamlets whose petitions and maintenance returns must remain attached to their own records. Grazing, fodder, timber, workshops, stone and forestry are not interchangeable stores. A measured yield, an estimate, a rent due and a collected payment remain separate records.",
    "harlan_wycliffe",
    "Houndsgate Lodge",
    2,
    [
      "Reconcile each estate's own measured return and keep estimates visibly separate",
      "Publish only the confirmed receipts while returning disputed entries for inspection",
      "Combine all seven estate forecasts into one available Domain stock total"
    ],
    "garamov_estate_road_and_crossing_maintenance",
    "The Estate, the Road and the Five Crossings",
    1,
    139
  ],
  [
    "A Road Segment Is Not a Continuous Journey",
    "A road report identifies maintenance work on the 112-kilometre Rimegate Road and a separate 61-kilometre Greybridge Road. The register also lists the Iron Road, Grimwater Causeway, Crowglass Track, High Shepherd's Way, Black Stair Military Road and Chain of Lanterns Road. Their segment lengths must not be added into an invented continuous journey; weather and actual road condition govern movement.",
    "harlan_wycliffe",
    "Greybridge Road",
    2,
    [
      "Inspect the affected segment and update only its verified condition record",
      "Prioritise the repair that restores an existing lawful connection without inventing a new route",
      "Publish a combined route length before survey sheets and junctions have been reconciled"
    ],
    "garamov_estate_road_and_crossing_maintenance",
    "The Estate, the Road and the Five Crossings",
    2,
    141
  ],
  [
    "The Five Crossings Keep Their Separate Permissions",
    "The register confirms Frostgate Pass as the principal authorised gate, Greybridge Crossing as controlled, Ashen Stair as restricted and seasonal, Wolf's Saddle as pack-only, and Widow's Notch as sealed and condemned. No repair order can silently change a crossing's lawful status or open a new road.",
    "harlan_wycliffe",
    "Frostgate Pass",
    2,
    [
      "Publish each crossing's actual permission and current condition in a separate notice",
      "Schedule inspection of the seasonal and controlled approaches without changing access rights",
      "Treat maintenance approval as authority to reopen the sealed Widow's Notch Track"
    ],
    "garamov_estate_road_and_crossing_maintenance",
    "The Estate, the Road and the Five Crossings",
    3,
    143
  ]
];

export const DEEP_REACH_SAFE_WORK_SEEDS = [
  [
    "The Five Measures Must Sign Their Own Work",
    "Korvin Varga's delegated Deep Reach administration receives an inspection report spanning the Broken Crown, Black Flumes, Sunken Veins, Iron Veins and Crownless Deep. Each Measure retains its portfolio; a complete account requires administration, production, navigation, intelligence and safety records to remain distinct. No report completes the underground map.",
    "harlan_wycliffe",
    "The Deep Reach",
    2,
    [
      "Reconcile the five portfolios while preserving their separate approvals and incomplete survey status",
      "Publish the confirmed safe-work sectors and leave unverified galleries outside the work plan",
      "Treat a single portfolio's clearance as authority to open every connected passage"
    ],
    "deep_reach_five_measure_safe_work",
    "The Five Measures and the Unmapped Work",
    1,
    145
  ],
  [
    "Air, Water and Structure Are Independent Safety Checks",
    "A Canary Companies report flags an unresolved change in air quality while a water-level entry and structural inspection remain current only for separate sectors. A route can be usable for one operation and unsafe for another. The map retains zero registered internal Domain entrances and two unlocated external approaches.",
    "harlan_wycliffe",
    "The Deep Reach",
    2,
    [
      "Suspend only the affected work sector until its air, water and structure checks are current",
      "Keep unrelated verified works operating under their existing permits and monitor the flagged sector",
      "Treat a current water report as proof that air and structural conditions are also safe"
    ],
    "deep_reach_five_measure_safe_work",
    "The Five Measures and the Unmapped Work",
    2,
    147
  ],
  [
    "Reserve Output Cannot Exceed Safe, Verified Capacity",
    "A workshop at Ironvein Forge Row requests material attributed to the Iron Veins against a proposed production schedule. Korvin's office must separate reserve estimates, safely extracted output, accepted stock, contracted delivery and inspected finished work. No new tunnel, surface entrance, workforce total or unlimited commodity production is created by the review.",
    "harlan_wycliffe",
    "Ironvein Forge Row",
    2,
    [
      "Limit the schedule to safe output and stock already accepted into the recorded store",
      "Publish a smaller production schedule with unresolved supply entries excluded",
      "Authorise the forecast reserve as immediately available finished material"
    ],
    "deep_reach_five_measure_safe_work",
    "The Five Measures and the Unmapped Work",
    3,
    149
  ]
];

export const WIDOWS_WALL_MAINTENANCE_SEEDS = [
  [
    "The Watch Return Begins with the Relief Witness",
    "Torren Reed checks a routine return from Widow's Shelf Post against the original watch log and the named relief witness. A passed message is not a direct sighting, and neither a discrepancy nor a late return proves hostile movement. The old Sealfort battle remains a separate historical register.",
    "torren_reed",
    "Widow's Shelf Post",
    2,
    [
      "Hold the report as unverified until the original log and relief witness agree",
      "Publish the direct observation and mark the relay copy as unconfirmed",
      "Raise a general alarm while preserving the uncertainty in the watch record"
    ],
    "widows_wall_memorial_and_sealed_route_inspection",
    "The Wall, the Watch and the Sealed Track",
    1,
    151
  ],
  [
    "Maintenance Must Be Inspected from Permitted Ground",
    "Hadrik Stonehand's Warden report requests a lawful inspection of exposed masonry and signal fittings at Widow's Wall Tower. The team can work from permitted ground; the condemned nineteen-kilometre Widow's Notch Track remains sealed and is not an access route.",
    "torren_reed",
    "Widow's Wall Tower",
    2,
    [
      "Commission the observation and repair check from the permitted approach and retain the closure",
      "Record the visible defect and schedule a separate Warden maintenance visit",
      "Use the condemned track as a shortcut because the repair is urgent"
    ],
    "widows_wall_memorial_and_sealed_route_inspection",
    "The Wall, the Watch and the Sealed Track",
    2,
    153
  ],
  [
    "The Memorial Record Does Not Rewrite the Casualty Roll",
    "Aveline Dorr requests a public maintenance notice for the memorial and the surviving Warden register. Torren can confirm the watch record; the Domain Wardens Registry retains its separate duty and casualty entries. The notice must not add new losses, change historical figures or identify the unconfirmed hostile leaders.",
    "torren_reed",
    "Widow's Notch Sealfort",
    2,
    [
      "Publish a maintenance notice linked to the existing authenticated register and preserve unresolved identities",
      "Hold the public notice until the Warden custodian confirms the wording and source",
      "Add an unverified account to the memorial roll to make the record appear complete"
    ],
    "widows_wall_memorial_and_sealed_route_inspection",
    "The Wall, the Watch and the Sealed Track",
    3,
    155
  ]
];
