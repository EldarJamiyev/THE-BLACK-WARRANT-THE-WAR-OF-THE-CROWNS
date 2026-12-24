/** Volume XLIV: additive player-contingent story seeds. No direct world-state authority. */
export const VOLUME_XLIV_SOVEREIGN_ELECTOR_ARC_OWNERS = Object.freeze({
  "arslan_winter_salt_and_herd_reserve": {
    "characterId": "arslan_temur",
    "stream": "sovereigns",
    "counterOffset": 3
  },
  "yseld_boundary_stones_and_survey": {
    "characterId": "yseld_avarenne",
    "stream": "sovereigns",
    "counterOffset": 3
  },
  "talia_gate_mechanics_and_river_service": {
    "characterId": "talia_ordel",
    "stream": "sovereigns",
    "counterOffset": 3
  },
  "ysra_headland_beacon_and_oil": {
    "characterId": "ysra_hald",
    "stream": "sovereigns",
    "counterOffset": 3
  },
  "maelin_fallen_oak_and_woodland_rights": {
    "characterId": "maelin_thornhart",
    "stream": "sovereigns",
    "counterOffset": 3
  },
  "aurelian_bell_foundry_and_sanctuary": {
    "characterId": "aurelian_ix",
    "stream": "electors",
    "counterOffset": 3
  },
  "cedric_wardship_and_estate_keys": {
    "characterId": "cedric_ashbourne",
    "stream": "electors",
    "counterOffset": 3
  },
  "valric_pannage_and_woodland_mast": {
    "characterId": "valric_thornwall",
    "stream": "electors",
    "counterOffset": 3
  },
  "elsbeth_coin_weight_and_local_acceptance": {
    "characterId": "elsbeth_goldmere",
    "stream": "electors",
    "counterOffset": 3
  },
  "othmar_wool_measure_and_contract": {
    "characterId": "othmar_veyrmark",
    "stream": "electors",
    "counterOffset": 3
  },
  "oswin_apprentice_pattern_and_casting": {
    "characterId": "oswin_ironholt",
    "stream": "electors",
    "counterOffset": 3
  },
  "lysa_court_calendar_and_deadline": {
    "characterId": "lysa_quill",
    "stream": "electors",
    "counterOffset": 3
  }
});
const sovereignGroups = [
  {
    "chain": "arslan_winter_salt_and_herd_reserve",
    "arc": "The Salt of Winter",
    "npc": "arslan_temur",
    "loc": "Ordu-Tengir",
    "stages": [
      {
        "title": "The Salt at the Winter Store",
        "summary": "The winter store's sacks match their gross receiving weights, but damp cloth, caked contents and an old tare leave usable salt uncertain. Tumar Bek warns that remount condition cannot wait for a complete audit; households say preservation stores cannot be promised by gross weight.",
        "choices": [
          "Sample separate store locations, establish a net usable range and preserve the original receiving record",
          "Issue only the independently confirmed portion under a dated seasonal review",
          "Publish gross weight as usable supply and leave later shortages to the clans"
        ]
      },
      {
        "title": "The Herd and the Household Share",
        "summary": "The verified salt is insufficient for every planned use. Remount keepers need a measured reserve; households need preservation stores before the weather closes. No store record proves which use can be postponed without cost.",
        "choices": [
          "Hear the remount keepers and households separately, then publish the basis of a bounded split",
          "Keep a provisional reserve and schedule a second measure before changing the customary order",
          "Give the remount line automatic priority and leave household losses unrecorded"
        ]
      },
      {
        "title": "The Share Must Survive the Season",
        "summary": "The next caravan asks whether the Khan will treat this year's disputed salt measure as a permanent standard. Arslan must distinguish a seasonal response from a binding clan allocation.",
        "choices": [
          "Record a seasonal measure with expiry, witnesses and a new inspection before renewal",
          "Publish the measured range and preserve each clan's unresolved objection",
          "Declare the current division permanent by command without clan assent"
        ]
      }
    ]
  },
  {
    "chain": "yseld_boundary_stones_and_survey",
    "arc": "The Stones That Moved",
    "npc": "yseld_avarenne",
    "loc": "Falcrest",
    "stages": [
      {
        "title": "The Stone Below the Frost",
        "summary": "Two surveyors report different bearings at a boundary stone lifted by frost. The old map, field chain and local witnesses do not yet establish the original position; changing the line could affect maintenance and rent claims.",
        "choices": [
          "Preserve both measurements, inspect the settled ground and keep the jurisdiction record open",
          "Use the older bearing provisionally while recording the physical displacement for review",
          "Adopt the cleanest map as final and transfer the disputed obligations immediately"
        ]
      },
      {
        "title": "The Rent Beside the Marker",
        "summary": "The disputed stone also determines who has been asked to maintain a ditch and answer for a strip of land. The local steward wants the customary arrangement retained; the surveyor warns that custom cannot authenticate a physical measurement.",
        "choices": [
          "Separate present maintenance from the unresolved land line and refer both records to the Pass Council",
          "Keep current duties temporarily without treating them as proof of ownership",
          "Assign the strip to the household named on the newer copy and close objections"
        ]
      },
      {
        "title": "The Record Must Carry Its Uncertainty",
        "summary": "The Pass Council asks for one usable map. Yseld can publish a measured uncertainty range with witnesses or let a provisional marker harden into legal fact before the ground has settled.",
        "choices": [
          "Publish the surveyed range, marker condition and dissenting testimony together",
          "Keep a restricted provisional record and set a second inspection after seasonal ground movement",
          "Certify one line as final because a single map is easier to administer"
        ]
      }
    ]
  },
  {
    "chain": "talia_gate_mechanics_and_river_service",
    "arc": "The Weight of the Gate",
    "npc": "talia_ordel",
    "loc": "Tiravel",
    "stages": [
      {
        "title": "The Counterweight Below Its Mark",
        "summary": "A river gate's counterweight hangs below its recorded mark and the lock-master refuses normal operation pending inspection. The millers have lost a working interval; the barge captain argues that delay will miss the current.",
        "choices": [
          "Inspect the pin and housing independently, recording the present operating limit before reopening",
          "Permit a restricted test under the lock-master's stated limit and order a second inspection",
          "Command normal operation under the published schedule before the mechanism is opened"
        ]
      },
      {
        "title": "The Lock and the Mill Wheel",
        "summary": "A partial closure protects the gate but interrupts mill work and delays passage. The repair stores contain metal committed to another job; moving it would transfer the shortage rather than remove it.",
        "choices": [
          "Compare repair priority, mill losses and passage needs while preserving existing river allocation rules",
          "Keep a restricted operating window until the replacement fitting is received and inspected",
          "Give commercial passage priority and defer the millers' loss to local settlement"
        ]
      },
      {
        "title": "The Maintenance Hour Must Be Named",
        "summary": "The gate's immediate fault is bounded, but the maintenance schedule does not identify who can stop operation when wear exceeds the safe limit. Talia must record a workable review without creating new river authority.",
        "choices": [
          "Record inspection intervals, stop conditions and the responsible existing lock office",
          "Retain current rules with a provisional maintenance note and dated review",
          "Publish a normal-service declaration and leave future stoppages to local discretion"
        ]
      }
    ]
  },
  {
    "chain": "ysra_headland_beacon_and_oil",
    "arc": "The Last Lamp on the Headland",
    "npc": "ysra_hald",
    "loc": "Kraken's Reach",
    "stages": [
      {
        "title": "The Last Measure of Clean Oil",
        "summary": "The headland beacon's issue record lists jars supplied, but one container leaked and the remaining oil is not enough for the published burn schedule. The keeper and Astrid Kelp-Eye disagree over whether the flame can be safely reduced.",
        "choices": [
          "Inspect the remaining oil and wick, then record the actual burn interval",
          "Maintain the established signal with a reduced, documented burn window under existing code",
          "Keep the full schedule and let the keeper absorb any failure of supply"
        ]
      },
      {
        "title": "The Signal Must Mean One Thing",
        "summary": "The Admiralty wants a consistent public schedule, while the keeper warns that a dim or guttering flame may be read incorrectly. The existing maritime signal code does not permit an improvised status to be treated as official.",
        "choices": [
          "Send a bounded condition report through the existing channel and preserve the signal code",
          "Notify known traffic of the station's limited reserve without changing the formal signal",
          "Publish the normal signal status because a deviation would damage confidence"
        ]
      },
      {
        "title": "The Keeper's Reserve Is Not a Fleet",
        "summary": "A fresh oil dispatch may be possible, but its arrival is not confirmed. Ysra must decide what the Admiralty can certify today without turning a supply request into a delivered reserve.",
        "choices": [
          "Publish confirmed stock separately from requested dispatch and set a receipt inspection",
          "Keep the station on a provisional schedule until the supply is received",
          "Announce replenishment as complete when the dispatch is authorized"
        ]
      }
    ]
  },
  {
    "chain": "maelin_fallen_oak_and_woodland_rights",
    "arc": "The Tree Nobody Owned",
    "npc": "maelin_thornhart",
    "loc": "Thornwald",
    "stages": [
      {
        "title": "The Oak Across the Path",
        "summary": "A storm-felled oak blocks a woodland path. The village woodcutter claims a customary right to fallen timber, the estate steward claims its value, and the forester says the root plate must be inspected before removal.",
        "choices": [
          "Separate emergency path clearance from the final timber claim and inspect the surrounding trees",
          "Allow witnessed collection of only the already fallen branches while the trunk remains under review",
          "Give the estate full control because its seal is already on the stump"
        ]
      },
      {
        "title": "The Timber and the Winter Hearth",
        "summary": "The forester warns that removing the trunk may damage a neighbouring tree; the village says delaying clearance leaves households without usable fuel. The estate offers to sell the timber but has not priced the clearing work.",
        "choices": [
          "Assess woodland damage, clearance labour and household fuel need as separate claims",
          "Permit a limited removal after a witnessed inspection with the remaining timber reserved for review",
          "Approve the estate sale and leave the village to secure fuel elsewhere"
        ]
      },
      {
        "title": "A Custom Is Not a Blank Cheque",
        "summary": "The clearing is complete, but the parties ask whether the decision creates a lasting right over future fallen timber. Maelin must preserve existing law without turning one storm's decision into a permanent grant.",
        "choices": [
          "Record the case as specific to this fallen tree and refer broader custom for existing local review",
          "Publish a temporary collection rule with a seasonal woodland inspection",
          "Declare the new division permanent without the forest houses' consent"
        ]
      }
    ]
  },
  {
    "chain": "aurelian_bell_foundry_and_sanctuary",
    "arc": "The Bell That Could Not Be Recast",
    "npc": "aurelian_ix",
    "loc": "Lumenhold",
    "stages": [
      {
        "title": "The Bronze That Split",
        "summary": "The sanctuary bell cracks on its first test note. The founder says the alloy and mould need examination; the steward wants a usable signal and the community wants the old bell preserved. The fracture alone proves neither poor workmanship nor deliberate substitution.",
        "choices": [
          "Preserve the fragments and commission an independent alloy and mould review",
          "Permit a replacement casting only after the available bronze and fuel are weighed",
          "Declare the founder at fault and order a new bell before examining the casting record"
        ]
      },
      {
        "title": "Memory Against Daily Use",
        "summary": "The founder says only a portion of the old bronze is suitable for recasting. The sanctuary must choose between preserving the damaged bell and funding a new casting whose success is not guaranteed.",
        "choices": [
          "Hear the sanctuary community and publish the material limits before deciding",
          "Authorize a limited recast with the old fragments and loss recorded",
          "Preserve the bell intact and leave the daily signal unavailable"
        ]
      },
      {
        "title": "The Bell Is Not an Endorsement",
        "summary": "The repaired or preserved bell becomes a political symbol in public discussion. Aurelian must keep the sanctuary's practical decision separate from any request for Electoral endorsement or religious recognition.",
        "choices": [
          "Publish the technical and custodial record while separating all recognition questions",
          "Issue a narrow sanctuary statement and leave political interpretation unresolved",
          "Allow the ceremony to be presented as an endorsement without a lawful vote"
        ]
      }
    ]
  },
  {
    "chain": "cedric_wardship_and_estate_keys",
    "arc": "The Child Who Inherited the Fields",
    "npc": "cedric_ashbourne",
    "loc": "Valedorn",
    "stages": [
      {
        "title": "Two Keys and One Estate",
        "summary": "Two stewards present different authority for collecting rents from an estate under wardship. The tenants have withheld payment; neither set of keys establishes ownership or a complete guardianship mandate.",
        "choices": [
          "Refer the competing instruments through the existing court and place disputed rents under neutral custody",
          "Recognize only the presently verified maintenance authority while reserving the wardship question",
          "Accept the first complete-looking seal and direct tenants to pay that steward"
        ]
      },
      {
        "title": "Repairs Before the Heir's Majority",
        "summary": "The estate needs field drainage and roof repairs before the next season. The more capable steward asks to control the work; the rival argues that costs could become a claim to permanent influence over the heir.",
        "choices": [
          "Authorize itemized necessary repairs with independent receipts and a review of guardianship authority",
          "Preserve the current caretaker's limited work while holding disputed rent",
          "Give one steward broad control to prevent delay"
        ]
      },
      {
        "title": "The Ward Must Remain a Person",
        "summary": "The Houses ask Cedric to publish a final account of the dispute. The minor heir's interest is not exhausted by the estate's solvency, and the record must not turn guardianship into ownership.",
        "choices": [
          "Publish the estate account and the unresolved limits of guardianship separately",
          "Keep the legal record private until the existing court completes review",
          "Declare the steward's service sufficient to create a lasting claim over the estate"
        ]
      }
    ]
  },
  {
    "chain": "valric_pannage_and_woodland_mast",
    "arc": "The Last Acorn",
    "npc": "valric_thornwall",
    "loc": "Northern Marches",
    "stages": [
      {
        "title": "The Mast Is Poor This Year",
        "summary": "The swineherd's sample shows a poor acorn crop. The village claims customary pannage; the forester warns that unrestricted access may damage woodland regeneration, and the estate still expects the customary fee.",
        "choices": [
          "Measure the available mast and record the village's intended livestock numbers before setting access",
          "Keep current access provisionally while the forester surveys the depleted ground",
          "Suspend village access immediately and leave households to find feed elsewhere"
        ]
      },
      {
        "title": "A Right With No Feed",
        "summary": "The village can pay the customary fee but cannot show that the woodland can support the planned number of pigs. The forester's restriction is defensible; the households warn that an immediate reduction may force early sale.",
        "choices": [
          "Set a measured entry with a review date and record which households bear the reduction",
          "Retain current access while requiring an independent woodland condition report",
          "Collect the fee and leave animal losses to household choice"
        ]
      },
      {
        "title": "The Forest After the Pigs Leave",
        "summary": "The season's decision must be recorded without turning a poor mast year into a permanent change to customary rights. Valric can preserve the review mechanism or let the temporary restriction become a settled rule.",
        "choices": [
          "Record this year's condition and require a new mast survey before next season's access",
          "Publish the temporary limit with the village's dissent attached",
          "Make the restriction permanent without a renewed hearing"
        ]
      }
    ]
  },
  {
    "chain": "elsbeth_coin_weight_and_local_acceptance",
    "arc": "The Coin That Passed at the Gate",
    "npc": "elsbeth_goldmere",
    "loc": "Goldmere",
    "stages": [
      {
        "title": "The Coin That Passed at the Gate",
        "summary": "Several silver coins pass at face value but weigh light at the receiving table. The mint clerk says ordinary wear may explain the difference; buyers ask for a standard they can rely on. No assay has yet established clipping.",
        "choices": [
          "Compare a measured sample against the existing standard and preserve the source of each coin",
          "Continue ordinary small payments while requiring weighing for disputed larger settlements",
          "Reject all light coins immediately before distinguishing wear from clipping"
        ]
      },
      {
        "title": "The Market Cannot Weigh Every Purse",
        "summary": "A full assay would slow ordinary trade and require skilled time. The mint wants a clear rule; small merchants fear that refusing the coins will leave them unable to settle daily obligations.",
        "choices": [
          "Publish a bounded acceptance procedure and a route for disputed coins to be tested",
          "Keep current practice while recording a sample of rejected transactions",
          "Declare the face value conclusive and leave private buyers to absorb losses"
        ]
      },
      {
        "title": "The Standard Must Be Demonstrable",
        "summary": "The assay record is ready, but a public statement could be read as a new currency rule. Elsbeth must communicate what was tested without creating monetary policy beyond her existing authority.",
        "choices": [
          "Publish measured findings, scope and limits without changing the established monetary standard",
          "Issue a provisional notice and preserve unresolved coin batches for review",
          "Announce a universal exchange rule from the limited sample"
        ]
      }
    ]
  },
  {
    "chain": "othmar_wool_measure_and_contract",
    "arc": "The Wool Weighed Twice",
    "npc": "othmar_veyrmark",
    "loc": "Silvercross",
    "stages": [
      {
        "title": "The Bale Is Heavy With Water",
        "summary": "A wool bale weighs more than expected, but its fleece is damp and greasy. The estate relies on the written measure; the buyer says the scale counts moisture and grease rather than saleable fibre.",
        "choices": [
          "Check the scale and grade a witnessed sample while preserving the original contract",
          "Accept the gross measure provisionally and keep quality as a separate claim",
          "Deduct the buyer's proposed quality loss before the estate has agreed"
        ]
      },
      {
        "title": "The Contract and the Fleece",
        "summary": "The scale repeats its weight, but neither party can show that the contract defined dry fleece, greasy fleece or an allowance for moisture. The buyer wants a deduction; the steward wants the signed amount paid.",
        "choices": [
          "Refer the quality interpretation to the existing commercial process with both records attached",
          "Pay the stated amount while reserving the buyer's quality claim",
          "Rewrite the contract after delivery to match the buyer's valuation"
        ]
      },
      {
        "title": "The Measure for Next Season",
        "summary": "The immediate bale is settled provisionally, but the parties want a rule for future deliveries. Othmar must not convert one disputed contract into a universal Veyrmark tariff.",
        "choices": [
          "Record the unresolved measurement clause and invite a future written standard by consent",
          "Keep the existing wording with a separate sample record on later deliveries",
          "Impose a single new measure on estates and buyers without their agreement"
        ]
      }
    ]
  },
  {
    "chain": "oswin_apprentice_pattern_and_casting",
    "arc": "The Pattern That Belonged to the Apprentice",
    "npc": "oswin_ironholt",
    "loc": "Ironvale",
    "stages": [
      {
        "title": "The Apprentice's Pattern",
        "summary": "An apprentice's wooden casting pattern matches the drawing but the master refuses certification because the grain runs across a narrow section. A full cast would consume scarce bronze and charcoal; the pattern has not yet been tested.",
        "choices": [
          "Order a limited pattern inspection and test before authorizing the production pour",
          "Require a second pattern while preserving the apprentice's measured work for review",
          "Accept the pattern as complete and put the casting risk on the foundry crew"
        ]
      },
      {
        "title": "The Trial That Costs a Shift",
        "summary": "A limited test will consume a shift and some mould material, while a second pattern delays the contract. The master says the risk is real; the apprentice says the standard is being used to block advancement.",
        "choices": [
          "Record a supervised test with a clear failure limit and independent inspection",
          "Retain the current master sign-off while requiring reasons for rejection",
          "Remove the certification step so the foundry can meet its schedule"
        ]
      },
      {
        "title": "The Work After the First Pour",
        "summary": "The test result can support a training decision but does not establish future mastery or guaranteed output. Oswin must decide what the foundry records about the apprentice without granting an office or changing industrial capacity.",
        "choices": [
          "Record the test, correction and next supervised standard without declaring mastery",
          "Preserve the existing assignment until a second independent pattern is reviewed",
          "Certify full competence from the single trial and book future output as guaranteed"
        ]
      }
    ]
  },
  {
    "chain": "lysa_court_calendar_and_deadline",
    "arc": "The Day the Court Closed",
    "npc": "lysa_quill",
    "loc": "Valedorn",
    "stages": [
      {
        "title": "The Summons and the Market Calendar",
        "summary": "A filing arrives before the market calendar's closure but after the court's formal deadline. The clerk followed the written calculation; the merchant relied on the public schedule. Neither account proves deliberate obstruction.",
        "choices": [
          "Preserve the summons and both calendars, then refer the computation through the existing court",
          "Record the filing as late but retain the objection for a narrow procedural review",
          "Accept the market calendar as controlling without examining the court's written rule"
        ]
      },
      {
        "title": "The Rule Known Only to the Clerk",
        "summary": "Other petitioners may rely on the same market schedule. A broad exception could invite opportunistic claims; a strict refusal may deny access to people who could not reasonably know the technical calendar.",
        "choices": [
          "Publish the rule and the practical closure schedule while keeping individual cases separate",
          "Retain the deadline and offer a prospective notice before future filing periods",
          "Grant an exception to this petitioner without recording its basis"
        ]
      },
      {
        "title": "The Date Must Carry Its Method",
        "summary": "The court requests one public date for the docket. Lysa must preserve the received date, the calculated deadline and the disputed convention without turning an interpretation into a city-wide reform.",
        "choices": [
          "Publish the original date, calculation and unresolved objection as separate record fields",
          "Issue a provisional summary and invite affected wards to review the schedule",
          "Replace the original date and describe the revised docket as unanimous"
        ]
      }
    ]
  }
];
const powerGroups = [
  {
    "domain": "dynastic",
    "chain": "edric_stable_gift_and_patronage",
    "arc": "The Horse He Could Not Accept",
    "npc": "edric_aldricson",
    "loc": "Valedorn royal stables",
    "stages": [
      {
        "title": "The Horse at the Stable Door",
        "summary": "A provincial household offers Edric a valuable horse as a private gift, but the stable has no spare stall and the donor seeks a court audience. Acceptance could be read as patronage; refusal could insult a sincere offer. The gift grants no office or appointment.",
        "choices": [
          "Accept only with a written boundary separating courtesy from appointment or favour",
          "Decline respectfully and record the stable's actual capacity",
          "Accept quietly and let the court interpret the gift"
        ]
      },
      {
        "title": "The Cost Behind the Gift",
        "summary": "The horse requires a groom, feed, shoeing and daily care. The stablemaster can accommodate it only by displacing an animal already assigned to existing duty.",
        "choices": [
          "Price the continuing care and obtain the existing household's consent before acceptance",
          "Keep the horse temporarily under a dated review of stable capacity",
          "Order the stable to make room without naming which duty is displaced"
        ]
      },
      {
        "title": "Courtesy Is Not a Promise",
        "summary": "The donor asks whether the gift has improved his access to court. Edric must answer without promising an audience, office or support he cannot grant.",
        "choices": [
          "Send a clear acknowledgement that names no appointment or guaranteed access",
          "Defer the answer until the stable and gift record are complete",
          "Allow the donor to announce that the gift has secured favour"
        ]
      }
    ]
  },
  {
    "domain": "military",
    "chain": "hadran_signal_standard_and_field_command",
    "arc": "The Signal from the Wrong Ridge",
    "npc": "hadran_keld",
    "loc": "Rimegard training ridge",
    "stages": [
      {
        "title": "The Flag Seen Across the Ridge",
        "summary": "A training signal is interpreted as halt by one officer and advance by another. The manuals contain inconsistent descriptions; the exercise stops before a formation moves into danger.",
        "choices": [
          "Preserve both instructions and test a common signal at multiple distances and angles",
          "Continue the current drill while recording the ambiguity for review",
          "Classify the incident as disobedience and certify the signal system unchanged"
        ]
      },
      {
        "title": "The Instructor's Two Lessons",
        "summary": "Two instructors teach different readings of the same flag position and each can cite a current training sheet. Standardization requires new copies, demonstration time and a review of the existing exercise schedule.",
        "choices": [
          "Issue one verified signal sheet and schedule supervised retraining without changing unit strength",
          "Use the current system with a written local clarification pending full review",
          "Allow each instructor to retain his interpretation to preserve the schedule"
        ]
      },
      {
        "title": "A Clear Order Must Have a Witness",
        "summary": "The revised signal is ready for a controlled exercise. Hadran must distinguish successful training from combat readiness and record which units actually completed the test.",
        "choices": [
          "Record observed completion and failures separately; keep operational readiness unchanged",
          "Publish a provisional drill report with the untested formations named",
          "Declare the full command prepared because the new sheet has been issued"
        ]
      }
    ]
  },
  {
    "domain": "political",
    "chain": "seraphine_ceremonial_textile_and_court_status",
    "arc": "The Colour That Ran in the Rain",
    "npc": "seraphine_varkhan",
    "loc": "Aurevannis imperial court",
    "stages": [
      {
        "title": "The Colour Runs Before the Procession",
        "summary": "Ceremonial cloth bleeds dye in rain and stains the white cuff beneath it. The dyer's batch note does not establish whether the mordant failed, the cloth was washed too early or the wrong material was delivered.",
        "choices": [
          "Preserve a sample and inspect the batch before attributing fault",
          "Use the garments only under shelter and record the limitation",
          "Wear the cloth in the public procession and let the stain become visible"
        ]
      },
      {
        "title": "The Chamberlain's Public Hour",
        "summary": "The court has announced the ceremony and postponement may be interpreted as division. Attendants object to wearing cloth that may stain them; the chamberlain says changing the schedule will impose further expense.",
        "choices": [
          "Postpone with a neutral explanation and preserve the procurement review",
          "Proceed indoors under the existing ceremony without representing the cloth as sound",
          "Proceed outdoors and place the reputational burden on the attendants"
        ]
      },
      {
        "title": "The Stain Is Not a Verdict",
        "summary": "The cloth supplier asks for payment while the inspection remains incomplete. Seraphine must distinguish a quality dispute from deliberate fraud and avoid turning a ceremonial choice into a permanent patronage finding.",
        "choices": [
          "Pay verified portions and retain the disputed batch for an independent finding",
          "Hold the disputed portion under the existing contract process",
          "Declare the supplier dishonest before the dye record is complete"
        ]
      }
    ]
  },
  {
    "domain": "economic",
    "chain": "nadir_labour_dues_and_household_cost",
    "arc": "The Tax Paid in Hands",
    "npc": "nadir_varkhan",
    "loc": "Aurevannis treasury office",
    "stages": [
      {
        "title": "The Tax Settled in Labour",
        "summary": "A district return records a household's obligation as paid through labour days. Nadir finds that the conversion omits the household's lost field time and private work; the district has little coin to offer instead.",
        "choices": [
          "Publish the official value beside actual labour days and the household work displaced",
          "Approve a limited alternative only where seasonal work is independently verified",
          "Count the labour as costless and publish the reduced treasury figure alone"
        ]
      },
      {
        "title": "The Road Crew Has a Harvest Too",
        "summary": "The district cannot replace every labour due with coin, but scheduled work overlaps with harvest and domestic repair. Nadir must choose what service can be reduced without transferring the work invisibly to neighbours.",
        "choices": [
          "Price a narrow seasonal adjustment and preserve the minimum road-maintenance duty",
          "Keep current obligations while recording the households exposed to overlapping work",
          "Require the same labour days and let households absorb the lost harvest time"
        ]
      },
      {
        "title": "The Saving Must Name Its Cost",
        "summary": "The final treasury note can report fewer coin outlays, but it must also explain whether work was removed, delayed or transferred. Nadir has no authority to rewrite the province's lawful obligations by himself.",
        "choices": [
          "Publish the saving with displaced labour, service limits and unresolved household burden",
          "Issue a provisional fiscal note until the district confirms the actual work completed",
          "Report the coin reduction as a completed saving without the labour account"
        ]
      }
    ]
  },
  {
    "domain": "diplomatic",
    "chain": "zahra_caravan_risk_and_public_exposure",
    "arc": "The Price of an Unseen Journey",
    "npc": "zahra_khalid",
    "loc": "Aurevannis chancery",
    "stages": [
      {
        "title": "The Route on the Merchant's Map",
        "summary": "A merchant consortium asks the Crown to underwrite a caravan journey. Its route map is current in one section and old in another; a bridge inspection and ferry condition are missing, while the requested premium assumes safe passage.",
        "choices": [
          "Return the proposal for verified route evidence and a named enforcement office",
          "Set a provisional exposure ceiling using only confirmed sections of the route",
          "Accept the merchant's premium and treat the map as sufficient assurance"
        ]
      },
      {
        "title": "The Premium and the Missing Bridge",
        "summary": "The consortium says the bridge can carry the planned load, but its report is copied from an earlier season. A rival questions the valuation; neither party has produced a current inspection.",
        "choices": [
          "Separate verified bridge capacity from the merchant's forecast and require current inspection",
          "Preserve current passage terms while limiting public exposure to the confirmed route",
          "Price the missing bridge as safe because the premium assumes it"
        ]
      },
      {
        "title": "A Guarantee Needs a Remedy",
        "summary": "The draft names collateral but no office responsible for acting if the convoy is stopped. Zahra must keep assay, custody, enforcement and treaty authority separate.",
        "choices": [
          "Require a named lawful enforcer, verified collateral custody and an evidence-triggered remedy",
          "Issue a provisional risk note without promising safe-conduct or an alliance",
          "Accept the guarantee based on the sender's rank and collateral estimate"
        ]
      }
    ]
  }
];
const makeSeeds = groups => groups.flatMap(group => group.stages.map((stage,index) => [stage.title,stage.summary,group.npc,group.loc,3,stage.choices,group.chain,group.arc,index+1,[77,93,109][index],null,null,null,[{},{},{}],'record_only']));
export const VOLUME_XLIV_SOVEREIGN_ELECTOR_EVENT_SEEDS = Object.freeze(makeSeeds(sovereignGroups));
export const VOLUME_XLIV_POWER_FIGURE_EVENT_SEEDS = Object.freeze(Object.fromEntries(['dynastic','military','political','economic','diplomatic'].map(domain => [domain,Object.freeze(makeSeeds(powerGroups.filter(group => group.domain === domain)))])));
