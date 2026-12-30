extends RefCounted
## nine_lives_catalog_a — Extracted stage catalog slice for _nine_lives_stage_data.

static func stage_data(cs: Node, arc_id: String, stage: int) -> Dictionary:
	var title: String = ""
	var body: String = ""
	var ids: Array[String] = []
	var labels: Array[String] = []
	var holders: Array[String] = []
	var obligations: Array[String] = []
	var notes: Array[String] = []
	match arc_id:
		"torsten_frostmane":
			match stage:
				0:
					title = "THE GROUND BENEATH THE MARKER · THE LEANING STONE"
					body = "At Frostspire Bastion, thaw has exposed the base of an existing pasture marker. A fence post stands several paces away; the streambank has shifted, and two households disagree over seasonal access. Neither account is established as false. A marker's present position, a survey description and remembered use are different kinds of evidence. Torsten may represent northern concerns; he cannot create a court finding or invent a permanent boundary."
					ids = ["torsten_provisional_access","torsten_hold_strip","torsten_old_survey"]
					labels = ["Record a Non-Prejudicial Seasonal Access Arrangement","Hold Exclusive Use of the Disputed Strip Pending Measurement","Use the Oldest Authenticated Survey as a Limited Reference"]
					obligations = ["Keep temporary terms and both reservations; no ownership or permanent boundary is conceded.","Keep the disputed ground outside either household's exclusive claim until evidence is compared.","Identify the survey date and limits; it does not prove today's bank or unrecorded custom."]
					holders = ["The two affected households","Frostspire land stewards","Northern Assembly record-keeper"]
					notes = ["Torsten recorded a temporary arrangement without treating it as title.","Torsten held the strip provisionally; the seasonal inconvenience remained.","Torsten used the old survey as a limited reference, not a final adjudication."]
				1:
					title = "THE GROUND BENEATH THE MARKER · TWO HISTORIES"
					body = "The households bring an old survey reference, recollections of seasonal use and physical marks left by previous water levels. The old map may be accurate for its own time. The stream may have migrated gradually. Neither proposition settles the legal significance of the change. Torsten must choose how to test the claims without treating local custom as irrelevant or automatically conclusive."
					ids = ["torsten_compare_watercourse","torsten_preserve_alignment","torsten_record_testimony"]
					labels = ["Compare the Watercourse Against Earlier Physical References","Preserve the Recorded Alignment Until a Survey Can Be Made","Record Each Household's Account Separately"]
					holders = ["Frostspire survey witnesses","Northern Assembly clerk","The affected households"]
					obligations = ["Keep present erosion evidence separate from the historical property description.","Retain the old description as attributed history, not current measurement.","Attribute each recollection to its speaker and keep disagreement visible."]
					notes = ["Torsten requested a physical comparison; bank and legal boundary remain distinct.","Torsten preserved the historical alignment without certifying its current position.","Torsten kept both accounts separate; neither became a finding."]
				2:
					title = "THE GROUND BENEATH THE MARKER · THE GRASS THAT CANNOT WAIT"
					body = "The season advances while the ground remains disputed. A fair record cannot restore lost soil or make the pasture larger. Torsten must sign something useful without claiming knowledge he does not possess. A referral, temporary arrangement or unresolved record each carries a different cost; none guarantees acceptance."
					ids = ["torsten_nonprejudice_record","torsten_refer_claim","torsten_record_unresolved"]
					labels = ["Sign a Conditional Record With Both Claims Preserved","Refer the Disputed Claim to the Proper Existing Authority","Record the Failure to Reach Agreement"]
					holders = ["Frostspire Bastion archive","The competent land and court offices","Northern Assembly register"]
					obligations = ["Keep the boundary unresolved and preserve the limits of any temporary access.","Send attributed evidence onward; do not claim authority to decide title.","Preserve competing claims, the missing measurement and seasonal consequences."]
					notes = ["Torsten signed a conditional record; the marker did not settle the boundary.","Torsten referred the evidence; referral is not judgment or guaranteed remedy.","Torsten recorded the unresolved dispute without declaring either household dishonest."]
		"hakon_strom":
			match stage:
				0:
					title = "THE DEPTH WRITTEN IN MUD · THE SIXTH MARK"
					body = "At Kraken's Reach, the sounding lead returns with mud at a mark the chart treats as clear. A second sounding differs. Hakon must distinguish observed depth, tide, sounding position, vessel draft and chart datum. The discrepancy is not proof of a careless pilot, a moved channel or sabotage. No vessel has been ordered through the uncertain passage."
					ids = ["hakon_repeat_sounding","hakon_wait_tide","hakon_restrict_vessel"]
					labels = ["Request a Second Sounding at a Recorded Position","Wait for a Suitable Tide Before Reassessment","Restrict the Report to the Vessel Actually Measured"]
					holders = ["Kraken's Reach pilot service","Iron-Boom Fleet movement office","The vessel's master and pilot"]
					obligations = ["Record position, tide and method so measurements can be compared.","Keep passage undecided until water level and clearance can be reassessed.","State the loaded draft and observed conditions; do not generalize one vessel's result."]
					notes = ["Hakon requested a repeat sounding with conditions recorded; the chart remains unchanged.","Hakon chose to wait for a better measurement window; no sailing was guaranteed.","Hakon limited the assessment to the measured vessel and its loading condition."]
				1:
					title = "THE DEPTH WRITTEN IN MUD · KEEL AND TIDE"
					body = "The vessel's master provides the loading return. Freya Skarsdottir can explain hull form and draft, but ship design and a pilot's sounding do not supply the missing tide datum by themselves. Ballast, cargo and water level affect clearance. Hakon must choose the next assessment without treating a lighter manifest as proof that the channel is permanently safe."
					ids = ["hakon_lighten_manifest","hakon_tide_window","hakon_recheck_datum"]
					labels = ["Assess a Separately Declared Lighter Load","Set a Conditional Tide Window for Further Measurement","Reconcile the Chart's Reference Datum Before General Use"]
					holders = ["The vessel's master","Kraken's Reach pilot service","Skeld Admiralty chart office"]
					obligations = ["Keep the new declared load distinct from the original manifest.","Record observed water level and limits; the note is not passage authorization.","Keep chart datum and sounding conditions explicit."]
					notes = ["Hakon requested a load-specific reassessment; the original manifest was not rewritten.","Hakon recorded a conditional assessment window, not unrestricted clearance.","Hakon requested a datum reconciliation; the chart was not silently corrected."]
				2:
					title = "THE DEPTH WRITTEN IN MUD · THE PASSAGE REFUSED"
					body = "The Admiralty asks for a final note. Waiting costs a sailing window; loading less leaves goods behind; mistaken clearance can ground a vessel. The report must not turn the pilot into a scapegoat or Hakon's reputation into a measurement."
					ids = ["hakon_restricted_passage","hakon_hold_channel","hakon_return_to_harbour"]
					labels = ["Recommend Passage Only Under the Named Measured Conditions","Hold the Uncertain Passage Until Further Sounding","Return the Vessel to Its Existing Safe Berth"]
					holders = ["Skeld Admiralty movement register","Iron-Boom Fleet command staff","The vessel's master"]
					obligations = ["Keep any recommendation vessel-, load-, position- and tide-specific.","Preserve the unresolved report and the delay it creates.","Record return only to the existing berth; create no alternative destination."]
					notes = ["Hakon recommended only the conditions measured; no general channel guarantee was issued.","Hakon held the passage; the missed sailing window remained a real cost.","Hakon recorded return to the existing berth; no new route or destination was created."]
		"verena_bargewell":
			match stage:
				0:
					title = "THE ROPE THAT HELD · THE BROKEN STRAND"
					body = "At Five-Mouths Port, an older mooring line parts during a controlled repositioning. A secondary line catches the strain, preventing the vessel from striking the quay. Their surface appearance does not establish internal fibre condition, splice strength or batch service history. Verena must preserve evidence without declaring the entire guild's stock defective."
					ids = ["verena_quarantine_rope","verena_controlled_test","verena_lot_trace"]
					labels = ["Quarantine the Failed Line and Its Identifiable Batch","Arrange a Witnessed Test of a Retained Sample","Reconstruct the Line's Repair and Service Record"]
					holders = ["Five-Mouths Delta Syndicate storekeeper","The syndicate's rope-makers","The dock maintenance clerk"]
					obligations = ["Preserve the failed rope and traceable batch marks; do not condemn unexamined stock.","Record sample, method and limits before comparing it with the failed line.","Separate rope age, repair date, use and custody."]
					notes = ["Verena quarantined the failed line; the rest of the batch remained untested.","Verena requested a witnessed sample test; one result cannot certify every rope.","Verena ordered a maintenance trace; no worker was blamed from the failure alone."]
				1:
					title = "THE ROPE THAT HELD · THE UNRECORDED SPLICE"
					body = "The secondary line was repaired by a worker whose work is not yet entered in the guild's approved craft record. Its splice held in this operation, but one load does not establish general serviceability. The senior rope-maker argues that proof requires a controlled method; the worker argues that the existing record never described repairs actually being done."
					ids = ["verena_witness_splice","verena_supervised_splice","verena_suspend_use"]
					labels = ["Witness a Controlled Test of the Existing Splice","Request a Second Repair Under Supervision","Suspend Use of the Unrecorded Repair Pending Review"]
					holders = ["The rope-maker and repair worker","The guild's senior rope-maker","Five-Mouths Port maintenance office"]
					obligations = ["Record load, duration, condition and test limits.","Distinguish supervised work from independent certification.","Keep the repair out of service until its method and limits are documented."]
					notes = ["Verena commissioned a witnessed test; its result remained limited to that test.","Verena requested a supervised comparison without erasing the worker's contribution.","Verena withheld the unrecorded splice pending review."]
				2:
					title = "THE ROPE THAT HELD · THE NAME ON THE WORK"
					body = "The syndicate must record what happened without turning a successful catch into proof that every rope was sound. The worker's contribution can be acknowledged without inventing a qualification; the senior craftsperson's caution can be respected without erasing the hands that did the repair. Recognition, payment and certification are separate."
					ids = ["verena_credit_worker","verena_revise_standard","verena_keep_record_open"]
					labels = ["Attribute the Repair and Its Limits to the Worker","Refer the Craft Record for a Clearer Test Standard","Keep the Maintenance Finding Open Until Evidence Is Complete"]
					holders = ["Five-Mouths Delta Syndicate roll","The Five-Mouths guild council","Port maintenance register"]
					obligations = ["Recognize the work performed while leaving skill certification to the existing process.","Separate future criteria from any claim that this splice is certified.","Keep the failure, catch and unverified splice as separate entries."]
					notes = ["Verena recorded the worker's contribution without awarding an unearned qualification.","Verena referred the standard for review; no blanket qualification was created.","Verena left the finding open; uncertainty was not turned into blame."]
		"brennan_oakhart":
			match stage:
				0:
					title = "THE RIVER TOOK THE LINE · THE EXPOSED ROOTS"
					body = "At Stag's Leap, erosion has exposed a willow's roots and changed practical access to an existing meadow. An old marker now stands close to the water. Two households make competing claims. The visible bank is evidence of the present channel, not automatic proof of historical title."
					ids = ["brennan_mark_current_bank","brennan_preserve_claims","brennan_temporary_access"]
					labels = ["Record the Present Bank Separately From the Old Boundary","Preserve Both Households' Existing Claims Without Endorsement","Record Temporary Access Without Prejudice"]
					holders = ["Stag's Leap estate survey record","The affected households","Stag's Leap local stewards"]
					obligations = ["Map only observed erosion and current bank; do not convert it into title.","Keep both statements attributed and ownership unresolved.","Describe temporary access terms only; create no permanent easement."]
					notes = ["Brennan separated present bank observation from historical description.","Brennan preserved both claims; neither household was called dishonest.","Brennan documented temporary access without transferring land or water rights."]
				1:
					title = "THE RIVER TOOK THE LINE · THE TWO BANKS"
					body = "The households produce an old survey reference, accounts of continuous use and marks left by previous water levels. The old map may be accurate for its own time; the stream may have migrated gradually. Neither proposition settles legal significance. Brennan must test the claims without treating custom as irrelevant or automatically conclusive."
					ids = ["brennan_compare_surveys","brennan_collect_recollections","brennan_request_independent_survey"]
					labels = ["Compare the Existing Survey With Physical Evidence","Record the Households' Recollections Separately","Request an Independent Measurement of the Affected Ground"]
					holders = ["Stag's Leap survey witnesses","The affected households","The existing land-survey authority"]
					obligations = ["Keep dates and measurement methods visible.","Preserve who remembers what and when; recollection is not a survey.","Define the limited area and question; no new settlement or route is implied."]
					notes = ["Brennan requested a dated comparison; the records remain distinct.","Brennan preserved attributed recollections rather than inventing consensus.","Brennan requested a bounded survey; result and legal effect remain open."]
				2:
					title = "THE RIVER TOOK THE LINE · THE GROUND NO ONE OWNS TWICE"
					body = "The river has not returned the soil and the season will not wait for a perfect ruling. Brennan must decide whether to preserve an interim arrangement, refer the property question to the proper authority or record that no agreement has been reached. Stewardship cannot make the parties whole."
					ids = ["brennan_nonprejudice_access","brennan_refer_high_court","brennan_record_unresolved"]
					labels = ["Retain Temporary Access With Both Claims Preserved","Refer the Legal Boundary Question to the Competent Authority","Record the Disagreement and Loss of Practical Access"]
					holders = ["Stag's Leap local stewards","The proper land and court offices","Stag's Leap estate register"]
					obligations = ["Keep arrangements provisional, reviewable and separate from title.","Send attributed evidence onward without assuming judicial authority.","Preserve uncertainty and seasonal burden without assigning fault."]
					notes = ["Brennan retained limited access without settling ownership.","Brennan referred the question; no finding or remedy was guaranteed.","Brennan recorded unresolved access; no land was transferred."]
		"rowena_briar":
			match stage:
				0:
					title = "THE KILN THAT WENT QUIET · THE SHIFT INTERRUPTED"
					body = "At Thornhall, two workers report dizziness and another cannot clearly describe the task just completed near a working charcoal kiln. The kiln is hot; air condition is unknown. Heat, dehydration, smoke and combustion gases are different possible exposures. Symptoms do not establish one diagnosis."
					ids = ["rowena_stop_kiln","rowena_call_physician","rowena_quarantine_batch"]
					labels = ["Stop the Kiln and Keep the Work Area Clear","Call the Existing Physician and Preserve Exposure Observations","Isolate the Current Batch and Its Operating Record"]
					holders = ["Thornwald Timber and Charcoal Guild workers","The existing medical service","Thornwald guild storekeeper"]
					obligations = ["Record stoppage and affected area; restart is not presumed.","Record observed symptoms and times without assigning a diagnosis.","Keep the batch from being counted as accepted output until reviewed."]
					notes = ["Rowena stopped the operation; batch and schedule remained unresolved.","Rowena sought medical assessment without claiming a diagnosis.","Rowena isolated the batch; no output was credited or destroyed by the record."]
				1:
					title = "THE KILN THAT WENT QUIET · THE AIR THAT CANNOT BE SEEN"
					body = "The physician examines workers; the kiln and vents are inspected separately. Available evidence may establish exposure conditions without one cause. The foreman says the method is familiar; workers describe recurring discomfort; the foundry fears delay. No position is a diagnosis or safety clearance."
					ids = ["rowena_keep_kiln_closed","rowena_record_symptoms","rowena_inspect_ventilation"]
					labels = ["Keep the Kiln Closed Pending Independent Safety Review","Record Workers' Accounts Separately From Technical Inspection","Request a Technical Review of Airflow and Kiln Construction"]
					holders = ["Thornwald guild safety record","Existing medical service and guild clerk","Existing works and maintenance authority"]
					obligations = ["Do not treat familiarity or incomplete inspection as restart clearance.","Keep symptom reports, observations and technical findings separate.","Inspect airflow and operating conditions without asserting unmeasured gas levels."]
					notes = ["Rowena kept the kiln closed pending review; delay remained explicit.","Rowena kept medical reports separate from the kiln inspection.","Rowena requested technical inspection; cause remained unconfirmed."]
				2:
					title = "THE KILN THAT WENT QUIET · THE BATCH WE CANNOT SAVE"
					body = "The guild must decide what can honestly be recorded and what may be done next. A suspect batch may be lost; a restricted restart requires actual clearance; a revised process costs time and labour. Rowena cannot promise immediate recovery or restore the foundry's schedule."
					ids = ["rowena_discard_batch","rowena_request_independent_clearance","rowena_restrict_restart"]
					labels = ["Write Off the Suspect Batch and Preserve the Safety Record","Require Independent Clearance Before Any Restart","Record Conditions for a Restricted Restart Only After Checks Pass"]
					holders = ["Thornwald guild accounts","Thornwald works inspection record","The guild operating register"]
					obligations = ["Record batch as not accepted; do not invent its weight, value or disposal.","Keep the kiln closed until the competent existing authority certifies conditions.","State required checks; this choice itself is not clearance."]
					notes = ["Rowena refused to count suspect output; no quantity or payment was invented.","Rowena required independent clearance; no automatic recovery or restart was declared.","Rowena recorded conditional requirements; the kiln remained closed until met."]
		"edwyn_marr":
			match stage:
				0:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE EMPTY LANDING"
					body = "At Valedorn, a hearing has reached its final witness as the ordinary ferry service prepares to close. The witness can stay only at a cost to work and household obligations; the opposing party fears another adjournment. The open courthouse is not the same as practical access."
					ids = ["edwyn_adjourn","edwyn_record_witness_staying","edwyn_seek_agreed_narrowing"]
					labels = ["Adjourn and Record the Witness's Actual Return Constraint","Continue Only if the Witness Freely Chooses to Remain","Ask Whether the Parties Will Narrow the Immediate Question"]
					holders = ["High Court hearing clerk","The witness and both parties","Both parties to the hearing"]
					obligations = ["Preserve unfinished evidence and actual reason for adjournment.","Record witness choice and disclosed costs; consent does not remove cost.","Record any actual agreement; do not invent a procedural shortcut."]
					notes = ["Edwyn adjourned rather than treating a missed ferry as consent.","Edwyn continued only on the witness's voluntary decision; burden remained visible.","Edwyn sought a narrower hearing; no consent or finding was presumed."]
				1:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE PRICE OF STAYING"
					body = "The clerk compares actual hearing time, the witness's return options and the parties' submissions. The opposing side has a defensible interest in avoiding delay; the witness has a defensible interest in returning home. A correct procedure can still distribute inconvenience unfairly."
					ids = ["edwyn_record_actual_costs","edwyn_request_supplemental_record","edwyn_reassess_schedule"]
					labels = ["Record Time and Travel Burden Beside the Hearing Note","Request the Missing Statement Through Existing Procedure","Reassess the Hearing Schedule Before Further Evidence"]
					holders = ["High Court public registry","The hearing clerk and witness","High Court scheduling office"]
					obligations = ["Attribute practical costs without treating them as proof for either party.","Use existing procedure; create no new deposition mechanism.","Keep notice and actual availability visible."]
					notes = ["Edwyn recorded access burden as context, not as a merits finding.","Edwyn requested the statement through the existing process; evidence remained pending.","Edwyn asked the court to reassess timing; no rule was changed."]
				2:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE CHAIR LEFT EMPTY"
					body = "Edwyn must preserve the case and acknowledge that court hours, travel time and household obligations shape participation. He cannot erase missed work or guarantee a ferry. The merits remain for the proper hearing."
					ids = ["edwyn_publish_access_limits","edwyn_refer_procedure_review","edwyn_keep_case_open"]
					labels = ["Publish the Practical Access Limits of the Hearing","Refer the Scheduling Problem for Review","Keep the Case Open Until Evidence Can Be Heard Fairly"]
					holders = ["High Court public registry","Competent High Court administration","High Court case register"]
					obligations = ["Describe hours and crossing limits without changing governing law.","Request review without unilaterally altering court rules.","Preserve unanswered evidence and the cost of delay."]
					notes = ["Edwyn made the access problem visible; the case remained undecided.","Edwyn referred the matter; no new procedure was enacted.","Edwyn left the case open; no party was declared guilty or vindicated."]
		"helena_veyrmark":
			match stage:
				0:
					title = "THE APOLOGY WITHOUT TRANSLATION · THE TWO SENTENCES"
					body = "At Silvercross, a diplomatic statement arrives in two languages. The translation is grammatically sound, but the social force differs. One delegation calls it an apology; the other hears regret without acceptance. Helena consults Ilyan Serat; neither interpreter nor chancery may know the absent author's private intention."
					ids = ["helena_publish_parallel_texts","helena_request_author_clarification","helena_certify_literal_only"]
					labels = ["Preserve Both Texts Side by Side in the Chancery Record","Request Clarification From the Statement's Author","Certify the Literal Translation With an Interpreter's Reservation"]
					holders = ["Veyrmark Neutrality Chancery","The issuing delegation","The receiving chancery clerk"]
					obligations = ["Keep original and translation together with attribution; make no equivalence claim.","Record that clarification is sought; infer no confession.","State the words and where social force remains uncertain."]
					notes = ["Helena preserved both texts; acceptance was not decided.","Helena requested clarification; silence is not an admission.","Helena certified the literal translation and attached its limits."]
				1:
					title = "THE APOLOGY WITHOUT TRANSLATION · MEANING BETWEEN WORDS"
					body = "The issuing delegation says it intended courtesy, not confession. The recipient says courtesy cannot repair the injury. Helena reviews attributed wording and any clarification actually received. Ilyan can explain possibilities, not read an absent author's mind."
					ids = ["helena_keep_intent_unattributed","helena_record_receipt_order","helena_seek_mutual_wording"]
					labels = ["Leave Private Intention Unattributed","Record the Exact Receipt and Translation Sequence","Invite Both Parties to Agree a Separate Public Formulation"]
					holders = ["Veyrmark Neutrality Chancery","The chancery custody clerk","Both diplomatic delegations"]
					obligations = ["Keep the author responsible for any explanation not yet supplied.","Keep each received version, timestamp and translator role distinct.","A proposed formulation is not acceptance unless both parties agree."]
					notes = ["Helena declined to attribute an intent the record could not establish.","Helena recorded sequence; custody and meaning remained separate.","Helena proposed mutual review; no agreement was presumed."]
				2:
					title = "THE APOLOGY WITHOUT TRANSLATION · THE RECORD THAT REFUSES TO CHOOSE"
					body = "The chancery must close its procedural note without deciding the political dispute. Helena can certify translation but not intent; append a recipient's reservation; or decline to record an accepted apology. None turns neutrality into indifference."
					ids = ["helena_certify_translation_not_intent","helena_append_dissent","helena_withhold_acceptance"]
					labels = ["Certify the Words and Exclude an Intent Finding","Append the Recipient's Unaccepted Interpretation","Withhold Any Chancery Note of Accepted Apology"]
					holders = ["Veyrmark Neutrality Chancery","The receiving delegation","Veyrmark public record"]
					obligations = ["Keep translation, authorial intent and recipient acceptance separate.","Attribute the reservation without making it Veyrmark's conclusion.","Record that acceptance was not established; infer no hostility."]
					notes = ["Helena certified wording only; no apology or confession was declared.","Helena preserved the recipient's dissent as attributed statement.","Helena withheld an acceptance note; disagreement remained open."]
		"mira_solen":
			match stage:
				0:
					title = "THE DATE THAT HAD TWO MORNINGS · THE EXPIRED DATE"
					body = "At Falcrest, a work crew is refused because one sealed instruction appears to say the deadline has passed. A second copy supports the view that a further day remains. Both carry the genuine seal. The ambiguity concerns how the day of receipt is counted; neither copy is presumed forged."
					ids = ["mira_suspend_enforcement","mira_preserve_versions","mira_hear_reliance"]
					labels = ["Suspend Adverse Enforcement of the Ambiguous Deadline","Preserve Both Sealed Versions and Receipt Records","Hear How Each Office and Applicant Relied on the Wording"]
					holders = ["Avarran Pass Council clerks","Avarran Chancery archive","The affected offices and applicant"]
					obligations = ["Preserve the copies and defer adverse findings until wording is clarified.","Retain exact versions and receipt dates before correction.","Attribute each interpretation; a clerk's reading is not proof of bad faith."]
					notes = ["Mira suspended adverse enforcement; no claim was automatically granted.","Mira preserved both versions; authenticity did not resolve ambiguity.","Mira recorded reliance without declaring either interpretation dishonest."]
				1:
					title = "THE DATE THAT HAD TWO MORNINGS · THE TWO CALCULATIONS"
					body = "Receipt marks show when notice arrived; the copies do not state whether that day is included. One office used the calendar date, another counted the following morning. Mira must separate prospective wording from the past dispute."
					ids = ["mira_compare_receipt_dates","mira_issue_prospective_rule","mira_refer_past_case"]
					labels = ["Compare Original Receipt Marks Before Drafting a Correction","Draft a Clear Prospective Date-Counting Instruction","Refer the Past Dispute Under the Existing Rule"]
					holders = ["Avarran Chancery registry","Avarran Pass Council","The competent Avarran authority"]
					obligations = ["Keep delivery date, clerk's mark and calculation method together.","State future rule and effective date; do not apply retroactively by implication.","Do not let future correction substitute for a lawful past decision."]
					notes = ["Mira requested a receipt-led comparison; deadline remained disputed.","Mira drafted a prospective clarification; earlier cases remained open.","Mira referred the past dispute; the new wording did not decide it."]
				2:
					title = "THE DATE THAT HAD TWO MORNINGS · THE CHANCELLOR'S CORRECTION"
					body = "The correction is ready for public issue. It can prevent repetition but cannot refund wages or restore lost days. Mira must decide how plainly to acknowledge the chancellery's part while preserving the distinction between a prospective instruction and a past remedy."
					ids = ["mira_publish_correction","mira_keep_past_case_open","mira_record_chancellery_responsibility"]
					labels = ["Publish the Prospective Correction With Both Prior Readings Disclosed","Keep the Earlier Applicant's Case Open for Its Own Review","Sign the Correction With the Drafting Failure Recorded"]
					holders = ["Avarran public notice register","The affected applicant and competent office","Avarran Chancery archive"]
					obligations = ["Disclose competing readings; preserve them as historical records.","Do not turn a general correction into automatic remedy or denial.","Acknowledge ambiguity without inventing compensation or deciding a claim."]
					notes = ["Mira published the correction and disclosed the earlier readings.","Mira kept the past case open; no retroactive entitlement was created.","Mira attached responsibility for unclear wording to the chancellery record."]
		"gideon_marches":
			match stage:
				0:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE WET STORE"
					body = "At Thornwall Keep, a storekeeper moved some sacks after a warning. Upstream observation, messenger departure and town receipt do not share one clear time label. Water has reached the lower storage area, but no quantity or loss has been counted. Gideon must distinguish what was observed, sent, received and understood."
					ids = ["gideon_reconstruct_relay","gideon_inspect_stores","gideon_publish_uncertain_warning"]
					labels = ["Reconstruct the Existing Message and Relay Sequence","Inspect the Affected Store Before Recording Any Loss","Issue an Attributed Warning With Its Uncertainty Stated"]
					holders = ["Marcher League messenger and watch records","The local storekeeper","The affected free town"]
					obligations = ["Keep observation, departure, relay and receipt times separate.","Count only physically inspected stock and distinguish damp from total loss.","State observation and timing limits; do not present forecast as fact."]
					notes = ["Gideon reconstructed the relay; no hostile interference was inferred.","Gideon requested a physical count; no quantity or loss was assumed.","Gideon issued a qualified warning; the town's interpretation remained its own."]
				1:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE BELL AND THE GAUGE"
					body = "Gideon compares gauge notes, local bell conventions and courier marks. One town may have understood a warning as observation time; another as expected arrival. Dragomir Vuković can offer a frontier account, but cannot certify what every settlement heard. No new watch station or relay route is created."
					ids = ["gideon_trial_time_labels","gideon_preserve_local_bells","gideon_request_town_consent"]
					labels = ["Trial Explicit Observation and Receipt Labels in the Existing Record","Preserve Local Bell Conventions With a Written Explanation","Ask for Express Town Consent Before Any Shared Standard"]
					holders = ["Voluntary Marcher town clerks","The participating free towns","The Marcher League assembly"]
					obligations = ["Keep the trial local and identified; impose no League-wide rule without consent.","Record what each signal means locally and where it may differ.","Each town must provide its own mandate; attendance is not a vote."]
					notes = ["Gideon proposed a limited recording trial; no common system was compulsory.","Gideon preserved local conventions while making their limits explicit.","Gideon sought valid mandates; no town was counted as consenting by attendance."]
				2:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE COMMON WARNING"
					body = "The League must decide whether it can use shared descriptions without dictating every local signal. A voluntary standard may improve comparison but takes time; local practice preserves autonomy but remains difficult to compare. The warning did not become useless because it was late."
					ids = ["gideon_propose_voluntary_standard","gideon_return_to_assembly","gideon_preserve_local_protocols"]
					labels = ["Propose a Voluntary Time-Label Standard for Consenting Towns","Return the Proposal to the Assembly With Relay Evidence","Preserve Existing Local Protocols and Record Their Limits"]
					holders = ["Marcher League assembly","Marcher League assembly","The Marcher Free Towns"]
					obligations = ["Require valid consent and preserve non-participating local practice.","Show delay and record limits before seeking a mandate.","Create no common obligation where consent has not been given."]
					notes = ["Gideon proposed a voluntary standard; no town's autonomy or vote was presumed.","Gideon returned evidence to the assembly; unity was not declared by rhetoric.","Gideon retained local protocols and documented communication limits."]
	if ids.size() != 3 or labels.size() != 3 or holders.size() != 3 or obligations.size() != 3 or notes.size() != 3:
		return {}
	var choices: Array = []
	for index: int in range(3):
		choices.append(cs._ten_character_story_choice(ids[index], labels[index], 0, holders[index], obligations[index], notes[index]))
	return {"title": title, "body": body, "choices": choices}
