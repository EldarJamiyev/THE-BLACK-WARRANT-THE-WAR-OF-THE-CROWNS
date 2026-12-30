extends RefCounted
## nine_lives_catalog_b — Extracted stage catalog slice for _nine_lives_stage_data.

static func stage_data(cs: Node, arc_id: String, stage: int) -> Dictionary:
	var title: String = ""
	var body: String = ""
	var ids: Array[String] = []
	var labels: Array[String] = []
	var holders: Array[String] = []
	var obligations: Array[String] = []
	var notes: Array[String] = []
	match arc_id:
		"mirena_vaust":
			match stage:
				0:
					title = "THE PRICE OF SILENCE · THE PURSE ON THE TABLE"
					body = "At Valedorn, six copper pieces, a pawn ticket and a strip of blue wool are laid before Mirena Vaust. A woman says her brother served as a source and that the household never received the support recorded as paid. The account proves a release to an intermediary, not delivery to the family. The source's present whereabouts and identity remain protected and unknown. Mirena has no authority to spend the Crown treasury or expose a source."
					ids = ["mirena_separate_account","mirena_seal_source","mirena_seek_isolde_review"]
					labels = ["Separate the Intermediary's Receipt From Household Receipt","Keep the Source File Sealed While Reviewing the Payment Trail","Request Isolde's Authorization for a Bounded Household Review"]
					holders = ["Valedorn intelligence accounts","Mirena Vaust and the protected source custodian","Queen Isolde and the existing Crown account authority"]
					obligations = ["Do not equate payment to an intermediary with receipt by a household.","Protect source identity while examining only the records lawfully available.","Refer any Crown expenditure to the authority that already controls it."]
					notes = ["Mirena separated the payment stages; no source identity or delivery was established.","Mirena kept the source file sealed; confidentiality did not decide the family claim.","Mirena requested a bounded review; no treasury payment was authorized by the request."]
				1:
					title = "THE PRICE OF SILENCE · THE HOUSEHOLD THAT CANNOT BE NAMED"
					body = "The surviving account contains a release mark and an intermediary's signature. The woman's pawn ticket supports a household need but does not prove the promised sum. A copied ledger is not an independent witness. Mirena must distinguish what can be checked from what must remain sealed."
					ids = ["mirena_bounded_summary","mirena_keep_source_sealed","mirena_refer_relief_separately"]
					labels = ["Prepare a Bounded Account Summary Without Naming the Source","Retain the Sealed File and Request a Second Independent Payment Record","Refer the Family's Relief Claim Separately From Intelligence Service"]
					holders = ["The affected household","The protected source custodian","Existing Crown relief authority"]
					obligations = ["State only what the reviewed account supports; do not reveal an identity by implication.","Seek independent provenance rather than a repeated copy of the same entry.","Do not condition humanitarian consideration on further intelligence service."]
					notes = ["Mirena issued a bounded summary; the source remained unidentified.","Mirena retained the sealed file; no inference about the source's fate was made.","Mirena separated relief from recruitment; no relief or payment was presumed."]
				2:
					title = "THE PRICE OF SILENCE · RELIEF WITHOUT RECRUITMENT"
					body = "The procedural note must close without pretending that every amount reached its destination. Isolde may authorize a review; Mirena cannot authorize her funds. The household may keep its claim open. A source's family owes no further service because one person once served."
					ids = ["mirena_publish_bounded_finding","mirena_keep_claim_open","mirena_separate_future_relief"]
					labels = ["Publish the Bounded Finding With Its Unresolved Receipt Gap","Keep the Household Claim Open for New Independent Evidence","Recommend a Separate Relief Procedure Unrelated to Recruitment"]
					holders = ["Valedorn intelligence archive","The affected household and competent reviewer","Queen Isolde and the existing Crown relief authority"]
					obligations = ["Do not turn a missing receipt into a finding of theft or innocent intent.","Name the missing evidence and preserve the original account without rewriting it.","Any future relief needs separate authority, funding and consent."]
					notes = ["Mirena published only the supported finding; the source's identity and fate remained sealed.","Mirena kept the household claim open; no guilt or payment was invented.","Mirena recommended separation of relief from service; no appropriation was created."]
		"edric_aldricson":
			match stage:
				0:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE COAT WITH TWO COLOURS"
					body = "At Valedorn, two household clerks refuse to sign the same wage roll. A seamstress holds a coat repaired in two colours of thread. The work crossed the royal and Queen Dowager's households; the records do not establish which office accepted the final work or owes the disputed month. Edric recognizes the worker from childhood but cannot command either household."
					ids = ["edric_audit_service_roll","edric_pause_household_transfer","edric_request_joint_account"]
					labels = ["Reconcile Actual Shifts, Orders and Accepted Work","Pause the Disputed Transfer Pending a Household Review","Request a Joint Statement From the Two Existing Household Offices"]
					holders = ["Valedorn household wage clerks","Royal household and Queen Dowager's household","Queen Isolde's and Queen Dowager Elenora's existing household offices"]
					obligations = ["Count work actually performed; a roll is not proof that two offices accepted the same task.","Preserve the disputed liability without withholding undisputed wages by assumption.","Request a comparison; Edric cannot compel either household to agree."]
					notes = ["Edric requested an hours-and-orders reconciliation; allegiance was not inferred.","Edric asked that the transfer be paused only for the disputed entry; no household was taken over.","Edric sought a joint account; no joint authority was created."]
				1:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE UNPAID MONTH"
					body = "The first comparison shows where the seamstress worked, but not which household accepted every repair. Another servant prefers the royal household; a third wants to remain with Elenora's staff. Their choices are not a vote for a claimant. The offices must separate work, payment and allegiance."
					ids = ["edric_record_actual_hours","edric_invite_servant_preferences","edric_separate_liabilities"]
					labels = ["Record Each Servant's Actual Hours and Accepted Work","Invite Each Worker to State a Preference Freely and Privately","Keep Each Household's Wage Liability Separate Pending Review"]
					holders = ["The two household wage rolls","The affected servants","Royal and Queen Dowager's household treasuries"]
					obligations = ["Record the actual task and receiving office; do not double-charge a wage.","Do not require a worker to declare political loyalty in order to be heard.","Preserve separate liabilities and authorized payment responsibility."]
					notes = ["Edric recorded actual service; disputed acceptance remained open.","Edric invited preferences without making them a political declaration.","Edric kept each liability separate; no new household budget was created."]
				2:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE LIVERY WITHOUT AN OATH"
					body = "The palace can issue a more legible service schedule, but it cannot decide the private loyalties of its workers. A schedule needs duties, term, paying office and a review date. If the two households refuse it, the record must show that refusal rather than pretend to have solved the dispute."
					ids = ["edric_issue_term_schedule","edric_refer_disputed_liability","edric_record_no_allegiance"]
					labels = ["Recommend a Time-Limited Service Schedule With Named Duties","Refer the Disputed Month to the Competent Household Authority","Record Expressly That Employment Requires No Political Allegiance"]
					holders = ["The two existing household offices","The office legally responsible for the disputed wage","Valedorn household service register"]
					obligations = ["A schedule requires agreement and cannot create a new household authority.","Refer only the disputed liability; undisputed work remains separately recorded.","No servant's work, residence or wage proves support for a claimant."]
					notes = ["Edric recommended a bounded schedule; neither household was compelled to accept it.","Edric referred the wage question; no payment was presumed.","Edric recorded that service is not allegiance; no claimant gained support."]
		"zahra_khalid":
			match stage:
				0:
					title = "THE RECEIPT THAT SURVIVED · THE SECOND CLAIM"
					body = "At Aurevannis, a provincial merchant presents a receipt bearing a collector's mark. The central register still lists the debt as unpaid, while a second claimant holds a transferred instrument. The receipt may record payment before discharge was entered; the transferred claim may also be legitimate. Zahra must prevent a duplicate demand without deciding title from one paper."
					ids = ["zahra_hold_duplicate_collection","zahra_compare_receipts","zahra_hear_claimant_separately"]
					labels = ["Hold Duplicate Collection While the Existing Records Are Compared","Compare the Original Collector's Return With the Merchant's Receipt","Hear the Claimant Separately Without Deciding Ownership"]
					holders = ["Ashen Treasury collection office","Aurevannis Treasury and provincial collector","The registered holder of the transferred instrument"]
					obligations = ["Do not demand the same obligation twice while the discharge record is unresolved.","Preserve original provenance, amount, date and collector authority.","Give the holder a fair hearing; a demand is not proof of title."]
					notes = ["Zahra held duplicate collection pending review; the debt was not cancelled by default.","Zahra requested a provenance comparison; neither receipt was treated as conclusive alone.","Zahra heard the holder separately; no fraud or entitlement was presumed."]
				1:
					title = "THE RECEIPT THAT SURVIVED · THE MISSING DISCHARGE"
					body = "The collector's return contains a received amount but no clear discharge mark. A second copy repeats the debt; it may be derived from the same original. Zahra must distinguish payment, transfer, entry and legal extinguishment. Repeating a ledger is not a second independent witness."
					ids = ["zahra_match_collector_book","zahra_preserve_both_claims","zahra_refer_title_question"]
					labels = ["Match the Collector's Book Against the Treasury Receipt","Preserve Both Claims Until Transfer and Payment Provenance Are Checked","Refer the Title and Discharge Question to the Competent Legal Authority"]
					holders = ["Provincial collector and Treasury reconciliation clerk","Treasury claim register and claimant","Existing Ashen legal authority"]
					obligations = ["Keep amount received, amount transferred and cancellation status distinct.","Do not erase a holder's asserted right merely because another paper survives.","Only the competent authority may determine disputed title or enforceability."]
					notes = ["Zahra reconciled the entries without assuming that a discharge had occurred.","Zahra preserved the competing claims; no second payment was demanded by inference.","Zahra referred title; the Treasury made no judicial finding."]
				2:
					title = "THE RECEIPT THAT SURVIVED · THE DEBT THAT CANNOT BE COLLECTED TWICE"
					body = "The reconciliation can state what the Treasury received and what remains disputed. It cannot settle a missing term by rhetoric. Zahra must distinguish any proved discharge from the balance still subject to review, and make the procedure clearer for future claims."
					ids = ["zahra_cancel_proved_debt","zahra_continue_claim_review","zahra_publish_reconciliation_rule"]
					labels = ["Cancel Only the Portion Proved Discharged","Keep the Disputed Claim Open for Its Own Review","Publish a Prospective Rule Separating Payment, Transfer and Discharge"]
					holders = ["Ashen Treasury register","The holder and competent legal authority","Aurevannis Chancery and Treasury clerks"]
					obligations = ["Cancel no more than the amount and scope established by evidence and lawful authority.","Preserve the claimant's opportunity to prove the transferred right.","A prospective rule cannot decide the earlier dispute or create new revenue."]
					notes = ["Zahra limited cancellation to the proven discharge; no interest or sum was invented.","Zahra kept the disputed claim open; no automatic denial was entered.","Zahra proposed a clearer procedure; no past finding was altered."]
		"albrecht_silvermint":
			match stage:
				0:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE FIRST WITHDRAWAL"
					body = "At Silvercross, the first depositor asks for his coins and the second asks whether the first has received them. The guild holds loans, claims and collateral, but its immediately available coined silver is limited. Albrecht must distinguish cash on hand from receivables, collateral and book balances. No insolvency or solvency finding is assumed."
					ids = ["albrecht_count_ready_coin","albrecht_open_withdrawal_register","albrecht_request_independent_assay"]
					labels = ["Count Coin Physically Available for Immediate Payment","Open a Register of Requests and Their Existing Contractual Terms","Request an Independent Assay and Custody Review of Claimed Liquid Assets"]
					holders = ["Silvercross Banking Guild vault","The depositors and guild cashier","Silvercross Banking Guild and its existing custodians"]
					obligations = ["Separate coin in the chest from assets that cannot be realized today.","Record each request's terms and order without inventing a priority rule.","A valuation is not proof that an asset can be paid out immediately."]
					notes = ["Albrecht ordered a physical coin count; no reserve was replenished.","Albrecht opened the request register; contractual priority remained to be examined.","Albrecht requested an assay; no insolvency verdict was declared."]
				1:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE ORDER OF PAYMENT"
					body = "The coin count is smaller than total book balances. A large client requests priority; smaller depositors want to know whether their money remains available. A book transfer may be useful to a merchant and useless to someone who needs coin. Albrecht cannot offer a transfer without consent or invent a legal withdrawal order."
					ids = ["albrecht_publish_contractual_queue","albrecht_limit_withdrawals_under_rule","albrecht_offer_transfer_by_consent"]
					labels = ["Publish the Queue Under Existing Contractual Terms","Maintain a Temporary Limit Only Under an Applicable Reviewed Rule","Offer a Book Transfer Only Where the Depositor Freely Accepts"]
					holders = ["Silvercross Banking Guild and depositors","Competent existing financial and legal authority","The individual depositor"]
					obligations = ["Show the terms used; do not rank depositors by political influence.","A limit requires an existing lawful basis and review; it is not created by the story.","A book transfer cannot be forced on someone who requires coin."]
					notes = ["Albrecht published only the supported contractual queue; no payment was made by the record.","Albrecht requested review of a possible limit; no new rule was invented.","Albrecht offered transfer only by consent; no depositor's balance changed."]
				2:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE PUBLIC ACCOUNT"
					body = "The Guild must say what can be paid now, what is tied up in claims and what remains uncertain. A public statement may preserve confidence or expose weakness. Albrecht can state measured liquidity, refer the institution's position to competent authority, or maintain limited operations under existing terms. An honest report cannot guarantee survival."
					ids = ["albrecht_bounded_liquidity_statement","albrecht_refer_solvency_review","albrecht_keep_guild_limited"]
					labels = ["Issue a Bounded Liquidity Statement With Its Date and Limits","Refer the Guild's Position for Existing Legal and Financial Review","Keep Operations Limited Under Existing Terms and Record Outstanding Obligations"]
					holders = ["Silvercross Banking Guild public account","Competent Veyrmark legal and financial authority","Silvercross Banking Guild and its depositors"]
					obligations = ["State cash, assets and liabilities separately; do not guarantee future payment.","Refer the evidence without declaring insolvency or creating a bailout.","No new deposit, loan, reserve or state rescue is presumed."]
					notes = ["Albrecht issued a bounded account; solvency and recovery remained undecided.","Albrecht referred the position; no rescue or closure was authorized by the request.","Albrecht kept operations limited; no contract, balance or asset was changed."]
		"valric_thornwall":
			match stage:
				0:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE EARLY COUPE"
					body = "At the Monolith, a forester places a fresh stump beside the old cutting schedule. The stand was cut before the planned rotation. Villages need fuel; charcoal burners need a reliable supply; ironworkers need charcoal; the forester warns that another cut may damage the next cycle. The schedule is not a measurement of the wood remaining."
					ids = ["valric_inspect_coupe","valric_map_household_fuel","valric_retain_rotation_schedule"]
					labels = ["Inspect the Existing Cutting Section and Its Remaining Stock","Map Household Fuel Needs Against the Woodland Schedule","Retain the Current Rotation While Separate Evidence Is Collected"]
					holders = ["Northern Marches foresters","Affected villages and household representatives","Marquess Valric Thornwall's existing land office"]
					obligations = ["Inspect the actual stand; no timber volume is assumed from the schedule alone.","Distinguish domestic fuel need from industrial charcoal demand.","Do not convert a planned rotation into proof of current regeneration."]
					notes = ["Valric requested an inspection; no harvest or land change occurred.","Valric asked for a household fuel return; no reserve was created.","Valric retained the schedule pending evidence; future yield remained unknown."]
				1:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE EMPTY HEARTH"
					body = "The forester's report supports a depleted compartment but does not establish that every customary cutting claim is invalid. One village asks for fuel access; a charcoal burner argues that a restriction will close his work. Valric must weigh immediate household need against the future stand without pretending one group bears no cost."
					ids = ["valric_restrict_depleted_stand","valric_set_measured_access","valric_leave_cutting_open"]
					labels = ["Restrict the Demonstrably Depleted Stand Pending Review","Set a Measured Access Window With a Review Date","Leave the Disputed Cutting Open Pending Separate Witness Accounts"]
					holders = ["Northern Marches land office and foresters","Affected villages and woodland custodians","Customary users and estate representatives"]
					obligations = ["Limit only the inspected compartment and state the review basis.","Record the quantity and duration actually authorized; no unlimited fuel right is created.","Keep allegations, custom and physical damage distinct until reviewed."]
					notes = ["Valric restricted only the inspected stand; no wider woodland ban was declared.","Valric proposed bounded access; no timber was delivered.","Valric kept the dispute open; no household or forester was declared dishonest."]
				2:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE GENERATIONAL ACCOUNT"
					body = "The current cutting schedule cannot restore a stand already taken too early. Valric must decide what guidance to place in the next rotation without pretending that woodland growth is immediate or that household fuel need ends at the boundary of an estate."
					ids = ["valric_publish_coppice_cycle","valric_review_fuel_exception","valric_refer_customary_claim"]
					labels = ["Publish a Prospective Coppice and Standards Rotation","Refer Household Fuel Exceptions for Review Under Existing Local Authority","Preserve the Customary Claim for Independent Review"]
					holders = ["Northern Marches foresters and land office","Existing local household and land authority","Competent customary and legal authority"]
					obligations = ["A rotation describes future management; it cannot promise immediate regrowth.","Any exception must name who authorizes it and what resource is available.","Do not convert a management schedule into a legal ruling on custom."]
					notes = ["Valric published a prospective cycle; no woodland stock was created.","Valric referred household need; no fuel allocation was presumed.","Valric preserved the claim for review; no title or right was transferred."]
		"oswin_ironholt":
			match stage:
				0:
					title = "THE FURNACE MUST GO COLD · THE INSPECTION SLATE"
					body = "At Ironvale, the furnace master presents an inspection slate. Charcoal deliveries are incomplete, the lining needs examination and the production schedule assumes labour that has not been confirmed. A reduced run may be possible; the full order cannot be accepted merely because the expected output is written down."
					ids = ["oswin_inspect_furnace_fuel","oswin_controlled_shutdown","oswin_reduce_to_verified_capacity"]
					labels = ["Inspect the Existing Furnace, Fuel Return and Confirmed Labour","Authorize a Controlled Shutdown Pending Maintenance Review","Reduce the Production Run to Capacity the Existing Crew Can Support"]
					holders = ["Ironvale furnace master","Ironvale works and maintenance authority","The existing works contract office"]
					obligations = ["Separate fuel on hand, fuel promised and fuel accepted.","A shutdown is not a repair or permission to restart.","Record any reduced schedule only against inspected capacity."]
					notes = ["Oswin requested a physical inspection; no output was certified.","Oswin authorized a controlled pause; no repair or restart was assumed.","Oswin requested a bounded run; no production quantity was invented."]
				1:
					title = "THE FURNACE MUST GO COLD · THE LAST HEAT"
					body = "The inspection distinguishes the working furnace from the section requiring maintenance. Workers need wages; the contract requires an output date; the charcoal supply cannot support the original schedule. Oswin must state which obligation can be met and which must be renegotiated."
					ids = ["oswin_defer_run_for_maintenance","oswin_request_specification_change","oswin_record_delivery_default"]
					labels = ["Defer the Next Run Until the Existing Maintenance Check Is Complete","Request a Revised Specification From the Contracting Authority","Record the Likely Delivery Default Without Hiding Its Cause"]
					holders = ["Ironvale works maintenance authority","The existing contracting office","The contract parties and wage clerk"]
					obligations = ["No restart occurs merely because a date arrives.","A revised specification requires agreement by the existing contract authority.","Distinguish forecast delay from an actual missed delivery."]
					notes = ["Oswin deferred the run pending maintenance; no output or restart was presumed.","Oswin requested a revision; no client agreement was invented.","Oswin recorded the risk; no default finding was entered before the date."]
				2:
					title = "THE FURNACE MUST GO COLD · THE MEN AFTER THE FIRE"
					body = "A safe restart requires the competent maintenance review. The contracting authority may accept a revised schedule or pursue its existing remedy. Workers still need wages, and the guild cannot turn a safety decision into a promise of prosperity."
					ids = ["oswin_restart_after_clearance","oswin_reschedule_contract","oswin_refer_wage_liabilities"]
					labels = ["Require Existing Technical Clearance Before Restart","Seek a Revised Delivery Schedule Under the Existing Contract","Refer Worker Wage and Contract Liabilities to Their Competent Offices"]
					holders = ["Ironvale works maintenance authority","The existing contract parties","Ironvale wage clerk and competent legal authority"]
					obligations = ["This choice is not itself a safety clearance or repair.","Any new schedule requires agreement; a promise is not production.","Keep wage liabilities distinct from the client's delivery claim."]
					notes = ["Oswin required clearance; the furnace remained subject to inspection.","Oswin requested a revision; no contract was amended by the dispatch.","Oswin referred the liabilities; no wage or compensation was paid automatically."]
		"cedric_ashbourne":
			match stage:
				0:
					title = "THE LAST SHEAF · THE FIELD BEFORE SUNDOWN"
					body = "At Valedorn, families arrive to gather what remains after the harvest. The estate steward says the field has not been released; the households say the practice is customary. The landowner fears damage, while the families depend on the residual crop. The season's custom, the harvest schedule and the current boundary have not yet been reconciled."
					ids = ["cedric_record_customary_basis","cedric_hold_field_entry","cedric_hear_estate_schedule"]
					labels = ["Record the Customary Basis Separately From the Estate Schedule","Hold Entry Until the Boundary and Existing Terms Are Checked","Hear the Steward's Harvest Account Before Determining What Remains"]
					holders = ["Affected western households","The estate and its existing steward","The estate harvest register"]
					obligations = ["Attribute custom to its witnesses; do not declare a universal right.","A temporary hold is not a permanent denial or title finding.","An estate schedule does not by itself settle customary access."]
					notes = ["Cedric recorded the claimed custom; no legal entitlement was presumed.","Cedric held entry pending review; no theft finding was made.","Cedric requested the actual harvest account; no grain was allocated."]
				1:
					title = "THE LAST SHEAF · THE RIGHT OF THE EMPTY FIELD"
					body = "Witnesses disagree about when the field becomes available and which households have used it. The landowner has a defensible interest in preventing damage; the families have a defensible interest in the custom they describe. A measured window may protect both or burden the poorest household most."
					ids = ["cedric_request_witness_statements","cedric_define_provisional_window","cedric_refer_custom_to_court"]
					labels = ["Request Separate Witness Statements About Prior Practice","Propose a Measured Provisional Access Window if Existing Authority Permits","Refer the Custom Question to the Competent Court"]
					holders = ["Western household witnesses","The estate and customary users","The competent western court"]
					obligations = ["Record what each witness personally saw and when.","A provisional window requires existing authority and actual agreement; no universal rule is created.","The referral does not decide the custom or compel a result."]
					notes = ["Cedric requested separate accounts; no witness was treated as speaking for all.","Cedric proposed a bounded arrangement; neither party was forced to accept it.","Cedric referred the question; the court's finding remained open."]
				2:
					title = "THE LAST SHEAF · THE AUTHORITY OF THE HARVEST"
					body = "The hearing must distinguish estate ownership, customary use, harvest completion and the quantity actually left in the field. Cedric can issue a prospective protocol within existing authority, preserve competing accounts or request review where political allies hold an interest in the land."
					ids = ["cedric_publish_seasonal_protocol","cedric_preserve_claim_disagreement","cedric_review_beneficiary_conflict"]
					labels = ["Publish a Prospective Seasonal Protocol Under Existing Authority","Preserve the Competing Claims Without Declaring Theft or Entitlement","Request Review Where a Political Ally Benefits From the Restriction"]
					holders = ["Western estate and village records","Affected households and landowner","Existing western review authority"]
					obligations = ["State the season, location, parties and review date; do not apply it as universal law.","Keep disputed rights open and attributed.","Disclose the conflict and refer it; do not decide the case by personal interest."]
					notes = ["Cedric proposed a prospective protocol; no past harvest right was rewritten.","Cedric preserved the disagreement; no grain or title changed hands.","Cedric referred the conflict; no finding against an ally was presumed."]
		"lysa_quill":
			match stage:
				0:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE SILENT MARKET"
					body = "At Valedorn, a municipal order changes market access during repairs. The notice was entered and posted at the guildhall, but traders arrive with perishable goods and hired carts and say they never received the information. The clerk says the ordinance was published. Lysa must distinguish formal posting from practical notice."
					ids = ["lysa_verify_posting_places","lysa_preserve_trader_statements","lysa_hold_new_penalties"]
					labels = ["Verify the Actual Places and Dates of Posting","Preserve Traders' Statements as Attributed Claims","Ask the Competent City Authority to Hold New Penalties While Notice Is Reviewed"]
					holders = ["Valedorn municipal clerk and guildhall register","Affected market traders","Existing city enforcement authority"]
					obligations = ["Record where and when the notice was posted; do not infer who read it.","Attribute each trader's account without treating it as proof for every market user.","A request to hold penalties is not itself a legal suspension."]
					notes = ["Lysa verified the posting record; practical access remained open.","Lysa preserved the traders' claims; no blanket loss or compensation was set.","Lysa requested review; the competent authority retained its decision."]
				1:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE COST OF HEARING"
					body = "The posting record is genuine. The market's customary opening, the announcement schedule and the traders' route into the city are not all documented. A public announcement requires existing staff and time; a written notice remains necessary for exact wording. Lysa must avoid promising coverage the city cannot provide."
					ids = ["lysa_arrange_market_announcement","lysa_keep_written_notice","lysa_request_notice_costing"]
					labels = ["Arrange a Public Market Announcement Through Existing Civic Staff","Retain the Written Notice With an Explicit Local Explanation","Request a Costed Assessment of Wider Notification Before Promising It"]
					holders = ["Existing market crier and civic staff","Valedorn municipal notice register","City treasury and chartered market office"]
					obligations = ["Record where and when the announcement is made; no simultaneous city-wide notice is assumed.","Keep exact legal wording available beside any spoken explanation.","Do not promise new staff or expenditure before the competent authority approves it."]
					notes = ["Lysa arranged a bounded announcement; no new office or crier was created.","Lysa retained the written notice; accessibility remained under review.","Lysa requested a cost estimate; no city funds were committed."]
				2:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE PUBLIC WORD"
					body = "The city can improve future notification without pretending that the earlier traders were already compensated or that every citizen has the same access to notices. Lysa must decide what to publish prospectively and what remains an individual claim."
					ids = ["lysa_publish_prospective_rule","lysa_keep_past_claims_open","lysa_record_publication_failure"]
					labels = ["Recommend a Prospective Notice Rule Under the Existing Charter","Keep Earlier Traders' Claims Open for Individual Review","Record the Publication Failure Without Claiming Automatic Compensation"]
					holders = ["Valedorn city charter and notice register","Affected traders and competent city authority","Valedorn municipal archive"]
					obligations = ["A prospective rule does not retroactively decide the earlier case.","Assess each claim on its actual loss and evidence; no blanket award is created.","Record the failure plainly without inventing a statutory amendment."]
					notes = ["Lysa recommended a prospective rule; no charter amendment was enacted.","Lysa kept individual claims open; no compensation was presumed.","Lysa recorded the communication gap; no penalty or refund was automatically issued."]
		"hakon_beacon":
			match stage:
				0:
					title = "THE BEACON'S LAST DRY STACK · THE BRAZIER THAT SMOKES"
					body = "At Kraken's Reach, the beacon keeper lays out the remaining dry fuel. Damp kindling smokes before it catches, and the present stock cannot support every night of the coming storm. Hakon must inspect fuel, brazier and recorded maintenance. This is separate from his earlier lead-line sounding; no channel clearance or vessel movement is implied."
					ids = ["hakon_inspect_beacon_fuel","hakon_record_beacon_visibility","hakon_preserve_existing_warning"]
					labels = ["Inspect the Existing Fuel, Brazier and Maintenance Return","Request a Separate Observation of Beacon Visibility and Condition","Preserve the Current Warning Without Extending It to Safe Passage"]
					holders = ["Kraken's Reach beacon keeper","Existing harbour watch and pilot service","Iron-Boom Fleet and local harbour record"]
					obligations = ["Separate dry fuel, damp fuel and fuel already committed to maintenance.","Visibility is an observation under stated weather, not a permanent range guarantee.","A warning does not certify a route or vessel."]
					notes = ["Hakon requested a physical fuel inspection; no wood was delivered.","Hakon requested a bounded visibility observation; no navigational clearance was issued.","Hakon preserved the current warning; no additional safe-passage right was implied."]
				1:
					title = "THE BEACON'S LAST DRY STACK · THE DANGEROUS DARKNESS"
					body = "The keeper's return confirms only a limited quantity of dry fuel. The harbour wants a schedule; the admiralty wants reliable warning; the local authority must meet its existing maintenance obligations. Hakon cannot make damp wood burn longer or claim command over every coastal store."
					ids = ["hakon_publish_limited_schedule","hakon_request_local_contribution","hakon_suspend_navigation_assurance"]
					labels = ["Publish a Limited Lighting Schedule Based on Inspected Fuel","Request a Contribution Through the Existing Local Authority","Suspend Any Claim That the Beacon Guarantees Safe Passage"]
					holders = ["Kraken's Reach harbour watch","Existing coastal maintenance authority and shipping interests","Vessel masters and pilot service"]
					obligations = ["State the actual period and uncertainty; do not promise a full night if fuel is insufficient.","A contribution requires existing authority and consent; no new tax or stock is created.","No light guarantees safe passage through fog, weather or unmeasured water."]
					notes = ["Hakon published a limited schedule; fuel stock was unchanged.","Hakon requested a contribution; no payment was assumed.","Hakon withdrew unsupported assurance; no route or vessel was declared safe."]
				2:
					title = "THE BEACON'S LAST DRY STACK · THE COST OF NAVIGATION"
					body = "The harbour must record who maintains the existing light, what fuel can be supplied and what warning remains valid. A maintenance proposal is not an installed improvement. Hakon can leave the limits public, propose a named duty for review or refer the matter to the existing harbour authority."
					ids = ["hakon_record_no_clearance","hakon_propose_maintenance_duty","hakon_refer_beacon_authority"]
					labels = ["Record That No Safe Navigational Clearance Is Certified","Propose a Named Maintenance Responsibility for Existing Authority Review","Refer Fuel and Warning Duties to the Existing Harbour Authority"]
					holders = ["Kraken's Reach pilot and harbour records","Existing coastal maintenance authority","Kraken's Reach harbour authority"]
					obligations = ["Keep the beacon observation separate from hydrographic depth and channel clearance.","A proposal does not create a new office, budget or facility.","Existing authorities decide funding and scope; Hakon does not acquire local jurisdiction."]
					notes = ["Hakon recorded no clearance; the existing sounding arc remained separate.","Hakon proposed a duty for review; no maintenance work was completed by the record.","Hakon referred the matter; no new beacon or route was created."]
		"seraphine_varkhan":
			match stage:
				0:
					title = "THE GUEST WING AT CAPACITY · THE LIST AT THE GATE"
					body = "At Aurevannis, displaced households ask for temporary shelter. The guest wing appears to contain empty rooms, but some need repair, some are reserved, and usable beds require linen, food, water, attendants and security. Seraphine asks for actual capacity. Nadir's urgency is sincere, but does not make accommodation unlimited."
					ids = ["seraphine_inspect_real_capacity","seraphine_preserve_committed_rooms","seraphine_request_household_return"]
					labels = ["Inspect the Usable Beds, Linen, Food, Water and Staff","Preserve Guest Rooms Already Committed to Existing Visitors","Request a Household-by-Household Capacity Return Before Promising Shelter"]
					holders = ["Aurevannis imperial household steward","Existing guest household register","Imperial guest-wing attendants"]
					obligations = ["Count usable capacity rather than nominal room count.","Do not displace an existing guest by assumption or duplicate a reservation.","Record family size and needs without promising a bed that is not ready."]
					notes = ["Seraphine requested a physical capacity inspection; no beds or supplies were created.","Seraphine preserved current commitments; no visitor was evicted by the record.","Seraphine requested a capacity return; no admission was promised."]
				1:
					title = "THE GUEST WING AT CAPACITY · THE GUEST WING"
					body = "The capacity return identifies some usable rooms and others needing repair. One family refuses separation from an elderly member; an attendant warns that the current linen cycle cannot support unlimited turnover. Seraphine must choose within verified capacity and avoid making shelter conditional on political allegiance."
					ids = ["seraphine_offer_limited_shelter","seraphine_refer_existing_services","seraphine_keep_households_together"]
					labels = ["Offer Temporary Shelter Only Within Verified Capacity","Refer Overflow to Existing Charitable or Civic Services Without Presuming Acceptance","Keep Each Household Together While a Feasible Arrangement Is Assessed"]
					holders = ["Aurevannis imperial household","Existing charitable and civic services","Displaced households and household steward"]
					obligations = ["A temporary offer is limited by beds, duration, staff and supplies actually available.","A referral is not an accepted placement or a new sanctuary jurisdiction.","Do not split a household merely to make the room count appear sufficient."]
					notes = ["Seraphine offered only verified capacity; no ongoing supply was invented.","Seraphine referred overflow; no other institution was assumed to accept it.","Seraphine preserved household unity pending review; no permanent residence was granted."]
				2:
					title = "THE GUEST WING AT CAPACITY · THE DEPARTURE WITHOUT HUMILIATION"
					body = "The temporary arrangement approaches its review point. The palace cannot retain every household indefinitely, but the end of an offer is not proof that safe onward accommodation exists. Seraphine must record what is known, ask the competent civil authority to review the next step, and refuse to turn hospitality into a political bargain."
					ids = ["seraphine_plan_departure_review","seraphine_refer_resettlement_review","seraphine_record_guest_term_end"]
					labels = ["Request a Named Departure and Review Plan With Each Household","Refer Longer-Term Accommodation to the Competent Existing Civil Authority","Record the End of the Guest Term Without Claiming Resettlement"]
					holders = ["Imperial guest-wing steward and each household","Existing Aurevannis civil authority","Aurevannis guest register"]
					obligations = ["A review date is not proof that a destination is available.","Referral does not create an asylum law, new office or compulsory settlement.","Record who departed, remained or refused only from actual confirmation."]
					notes = ["Seraphine requested a named review plan; no departure was presumed.","Seraphine referred longer-term needs; no resettlement was guaranteed.","Seraphine closed only the guest-term record; the households' future remained their own."]
	if ids.size() != 3 or labels.size() != 3 or holders.size() != 3 or obligations.size() != 3 or notes.size() != 3:
		return {}
	var choices: Array = []
	for index: int in range(3):
		choices.append(cs._ten_character_story_choice(ids[index], labels[index], 0, holders[index], obligations[index], notes[index]))
	return {"title": title, "body": body, "choices": choices}
