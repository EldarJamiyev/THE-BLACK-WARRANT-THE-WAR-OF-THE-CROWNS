extends RefCounted
## ten_char_catalog_b — Extracted stage catalog slice for _ten_character_story_stage_data.

static func stage_data(cs: Node, arc_id: String, stage: int) -> Dictionary:
	match arc_id:
		"severan_korr":
			match stage:
				0:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE ROAD REPORT",
						"body": "The Ashen campaign archive brings two already-established records back before Marshal Severan Korr: Frostgate on Day 41 and Greybridge on Day 48. The host is recorded at 18,600; that is the expeditionary establishment, not a claim that every soldier and wagon could occupy one road at once. Three surviving reports disagree about the same crossing. One predates inspection, one records rider passage, and one assumes the siege train can follow. Korr must distinguish what was observed, estimated and unknown. This is a retrospective command review, not a new battle or a rewritten outcome.",
						"choices": [
							cs._ten_character_story_choice("korr_observed_estimated", "Separate Observed, Estimated and Unknown Conditions", 0, "Ashen field engineers", "Keep every road and bridge statement tied to its actual inspection time.", "Korr's return separates observation, estimate and unknown capacity; the 18,600 host figure is unchanged."),
							cs._ten_character_story_choice("korr_load_recheck", "Request a Load-Specific Engineer Recheck", 0, "Ashen siege engineers", "Recheck the intended wagon and siege-train loads before calling the crossing serviceable.", "Korr requests a load-specific recheck; no bridge capacity or route is created."),
							cs._ten_character_story_choice("korr_transmit_caveat", "Transmit the Estimate With Its Original Caveat", 0, "Ashen Northern command office", "Forward the existing estimate without upgrading it to certification.", "Korr forwards the estimate with its stated uncertainty; no operation result is inferred.")
						]
					}
				1:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE TIMBER THAT ISN'T THERE",
						"body": "At Greybridge the older report is compared with the actual siege requirements. A request for timber is not a delivery. A wagon on a list is not a moving train. Draft teams, bridge capacity, food, water, repair time and engineering labour compete for the same road. Korr must give the imperial staff an account that is useful without being falsely complete. Mahir Qadren's tactical advice remains an input to the command, not a replacement for Korr's field authority.",
						"choices": [
							cs._ten_character_story_choice("korr_record_timber_gap", "Record Timber as an Unresolved Requirement", 0, "Ashen siege-train office", "Do not mark siege works ready until the listed timber is physically received and inspected.", "Korr records the timber requirement as outstanding; no siege material is added."),
							cs._ten_character_story_choice("korr_preserve_draught", "Preserve the Draught-Team Condition Report", 0, "Ashen transport officers", "Keep observed animal condition separate from the host's nominal strength and movement estimate.", "Korr preserves the draught-team report; no animals or troops are added or removed."),
							cs._ten_character_story_choice("korr_keep_estimates", "Keep Conflicting Engineering Estimates Side by Side", 0, "Ashen field engineers", "Retain source and inspection time for each estimate until a witnessed comparison resolves the difference.", "Korr preserves the disagreement; no false consensus is entered.")
						]
					}
				2:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE ACCOUNT THAT REMAINS",
						"body": "The final return must not turn an estimate into a battle result. Korr can sign only what the records support, recommend a bounded review, or transmit a qualified estimate to imperial command. A later treaty, withdrawal, defeat or victory remains governed by the campaign's existing state. The commander's professional reputation is at stake because the report will outlive the immediate argument.",
						"choices": [
							cs._ten_character_story_choice("korr_sign_qualified", "Sign the Qualified Campaign Return", 0, "Ashen campaign archive", "Sign observed facts and retain every operational unknown in the record.", "Korr signs a qualified return; no battle or campaign outcome is determined."),
							cs._ten_character_story_choice("korr_bounded_pause", "Recommend a Bounded Operational Review", 0, "Ashen Northern command", "Name the unresolved condition and review trigger; do not imply an indefinite halt or executed withdrawal.", "Korr recommends a bounded review; the recommendation does not move the host."),
							cs._ten_character_story_choice("korr_forward_estimate", "Forward the Estimate Without Calling It a Result", 0, "Imperial campaign staff", "Preserve the original estimate and its caveat; do not invent a later battle result.", "Korr forwards the estimate as an estimate; subsequent events remain open.")
						]
					}
		"garran_veld":
			match stage:
				0:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE THRESHOLD",
						"body": "At Thornhall, a wounded forester lies beside a charcoal-burner's hearth while the man accused of striking him remains inside under Thornwald Guest Right. Rain has blurred the woodland boundary marks. Armed relatives demand that Garran Veld surrender the guest. Garran's anger is already being tested. Guest Right protects against immediate violence; it does not establish innocence, erase the injury or decide the later hearing.",
						"choices": [
							cs._ten_character_story_choice("garran_protect_guest", "Keep the Guest Under Protection and Guard the Threshold", 0, "The charcoal-burner's household", "Preserve Guest Right while preventing armed retainers from entering the hall.", "Garran preserves the guest's protection; no innocence finding is made."),
							cs._ten_character_story_choice("garran_separate_households", "Separate Both Households and Record Their Claims", 0, "The forester's family and the guest's host", "Keep the parties apart and attribute each statement to its speaker.", "Garran separates the households and records competing claims without deciding guilt."),
							cs._ten_character_story_choice("garran_request_hearing", "Request the Existing Local Hearing Authority", 0, "Thornwald's local household authority", "Refer the dispute through the existing local process without surrendering immediate protection.", "Garran requests the established hearing; he does not become judge or create a new court.")
						]
					}
				1:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE CUT MARK",
						"body": "At Stag's Leap, a fresh stump, a damaged boundary mark and conflicting testimony form the physical record. The stump can suggest when the tree was cut; it cannot identify who cut it or who gave permission. The forester's household needs an account of lost labour. The guest's household needs protection from retaliation. The evidence is incomplete, and Garran must resist the temptation to let his temper choose the missing facts.",
						"choices": [
							cs._ten_character_story_choice("garran_preserve_marks", "Preserve the Stump and Boundary Marks as Found", 0, "Thornwald woodland witnesses", "Prevent further alteration until the existing hearing can inspect the site.", "Garran preserves the physical evidence; no ownership is reassigned."),
							cs._ten_character_story_choice("garran_separate_statements", "Take Separate Witness Statements Before Comparison", 0, "The forester's household and charcoal-burner", "Record personal observation separately from later discussion and inference.", "Garran takes separate statements; hearsay is not counted as independent corroboration."),
							cs._ten_character_story_choice("garran_record_loss", "Record Immediate Labour Loss Separately From Guilt", 0, "The injured forester's household", "Document the household's practical loss without treating compensation as a confession.", "Garran records immediate loss without declaring liability.")
						]
					}
				2:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE HEARING",
						"body": "Back at Thornhall, the evidence is ready for the authority that already hears the dispute. Garran is not the judge. He cannot award the woodland, set damages or make Guest Right permanent immunity. He can maintain protection, submit the physical record, and accept the resentment that follows a restrained decision.",
						"choices": [
							cs._ten_character_story_choice("garran_maintain_protection", "Maintain Protection Until the Lawful Hearing", 0, "The guest's host and local hearing authority", "Keep protection narrow, witnessed and temporary pending the proper hearing.", "Garran maintains Guest Right pending hearing; guilt and damages remain undecided."),
							cs._ten_character_story_choice("garran_submit_record", "Submit Evidence Without a Personal Verdict", 0, "Thornwald hearing authority", "Transmit the physical record and separate testimony without recommending a predetermined finding.", "Garran submits evidence without issuing a verdict or creating precedent."),
							cs._ten_character_story_choice("garran_accept_cost", "Publish the Bounded Record and Accept the Resentment", 0, "Thornhall's affected households", "Explain what was protected and what remains undecided without claiming reconciliation.", "Garran accepts the public cost of restraint; no reconciliation is presumed.")
						]
					}
		"malcolm_greymark":
			match stage:
				0:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE LOCKED GATE",
						"body": "At Blackthorne Keep, a Domain Warden has held a road gate during a civilian theft inquiry. A Black Banner courier waits beyond it with a sealed dispatch. The lower crossing has not been inspected for the proposed load. Malcolm commands the 700 permanent Domain territorial-security personnel; he does not command the independent 1,000-member Black Banner, Keep access, Garran Holt's access staff or Roland Ashcombe's close-protection detail. Urgency does not erase jurisdiction.",
						"choices": [
							cs._ten_character_story_choice("malcolm_hold_gate", "Hold the Gate Until the Load Is Inspected", 0, "Domain road Warden and engineer", "Keep the local investigation intact and inspect the actual crossing load.", "Malcolm holds the gate pending inspection; no Banner command is assumed."),
							cs._ten_character_story_choice("malcolm_witness_passage", "Arrange a Witnessed, Case-Specific Passage", 0, "Black Banner courier and Domain Warden", "Record who authorized passage, what was carried and which local restrictions remain.", "Malcolm arranges a limited passage without acquiring Banner command."),
							cs._ten_character_story_choice("malcolm_refer_banner", "Refer the Operational Request to the Banner Chain", 0, "Black Banner field command", "Transmit the Warden's evidence and request an order from the proper Banner commander.", "Malcolm refers the military request to its independent command; the local inquiry remains open.")
						]
					}
				1:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE WATCH ROTA",
						"body": "At Wolfcross, Malcolm checks the roster against the road handover. The same Warden appears to cover two posts during one watch. The 700-person establishment is already assigned across patrol, garrison, engineering/signal/road and household duties. A call-up would draw seasonal labour away from civilian work. The gap is real; it is not proof of disloyalty. Malcolm must correct the schedule without inventing more people.",
						"choices": [
							cs._ten_character_story_choice("malcolm_repair_rota", "Correct the Double-Booked Watch Before Reassigning Anyone", 0, "Domain Warden watch officers", "Name the uncovered post and obtain lawful relief before moving personnel.", "Malcolm corrects the rota discrepancy; no extra Warden is created."),
							cs._ten_character_story_choice("malcolm_keep_posts", "Keep Local Posts and Accept a Bounded Delay", 0, "Wolfcross households and Domain Wardens", "Preserve existing posts and record the practical delay to the military request.", "Malcolm preserves local posts; the delay is recorded rather than concealed."),
							cs._ten_character_story_choice("malcolm_limited_order", "Request a Limited Written Coordination Order", 0, "Household office and Banner field command", "Seek explicit task, duration and command boundaries for this movement only.", "Malcolm requests case-specific coordination; no permanent joint command is created.")
						]
					}
				2:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE WRITTEN BOUNDARY",
						"body": "At the Keep, Malcolm has to record the division of responsibility. He cannot issue a standing order to the Banner or turn Domain Wardens into an auxiliary company. The 700 and 1,000 remain separate establishments. The final account can preserve jurisdiction, accept the operational cost of delay, or close only the Warden-side investigation.",
						"choices": [
							cs._ten_character_story_choice("malcolm_publish_boundary", "Record Jurisdiction and Coverage Limits", 0, "Household and Banner records offices", "Keep Domain security, Banner strength, Keep access and close protection in separate registers.", "Malcolm records the boundaries; all force totals remain unchanged."),
							cs._ten_character_story_choice("malcolm_accept_delay", "Accept the Operational Cost of the Delay", 0, "Black Banner field command", "Transmit the final local security assessment and leave deployment to its commander.", "Malcolm accepts the cost of a documented delay without usurping command."),
							cs._ten_character_story_choice("malcolm_close_local", "Close Only the Warden-Side Investigation", 0, "Domain Warden watch officers", "Close the local access issue only when its evidence and watch coverage are accounted for.", "Malcolm closes only the local record; the Banner's decision remains independent.")
						]
					}
		"gareth_blackthorn":
			match stage:
				0:
					return {
						"title": "THE HAND THAT TEACHES · THE DROPPED PRACTICE SWORD",
						"body": "A veteran trainee drops a wooden sword when a wet glove shifts under fatigue. Gareth Blackthorn recognizes a practical failure rather than a moral defect. His left hand still lacks the three fingers lost defending Blackthorne Ward; the iron brace is an adaptation, not a restored hand. Gareth's work is practical martial instruction. Edran Thalen retains Academy curriculum, formal examination and qualification; Aldwin Crowe retains formation drills.",
						"choices": [
							cs._ten_character_story_choice("gareth_repeat_rest", "Repeat the Assessment After Proper Rest", 0, "The recruit and Banner training staff", "Record the fatigue condition and repeat the same practical task after recovery.", "Gareth orders a rested repeat; no qualification or recruitment decision is created."),
							cs._ten_character_story_choice("gareth_test_grip", "Test a Modified Grip Under Controlled Conditions", 0, "Banner arms workshop and training staff", "Record the grip alteration and test control, recovery and safety rather than appearance.", "Gareth tests a practical adaptation; no equipment establishment is created."),
							cs._ten_character_story_choice("gareth_hold_standard", "Hold the Existing Technique and Record the Failure", 0, "Banner training staff", "Preserve the current standard and describe exactly where control was lost.", "Gareth preserves the standard and records the failed movement without personal insult.")
						]
					}
				1:
					return {
						"title": "THE HAND THAT TEACHES · THE SECOND METHOD",
						"body": "The second session tests the same movement after rest, with another grip wrap and different weapon balance. The recruit performs better but not consistently. A senior instructor argues that adaptation weakens standards. Gareth knows a standard that ignores wet leather, fatigue and recovery is not a combat standard. He must distinguish a safe method from a shortcut that succeeds only in one demonstration.",
						"choices": [
							cs._ten_character_story_choice("gareth_compare_methods", "Compare Both Methods Across Repeated Drills", 0, "Banner practical instructors", "Compare control, recovery and safe repetition over multiple attempts.", "Gareth records comparative drills; no pass threshold is changed."),
							cs._ten_character_story_choice("gareth_practice_variant", "Use the Safer Weapon Variant for Supervised Practice Only", 0, "Banner arms workshop", "Keep the variant within supervised practice and do not call it issued service equipment.", "Gareth restricts the variant to practice; no service weapon approval is implied."),
							cs._ten_character_story_choice("gareth_delay_assessment", "Delay Assessment Until the Grip Is Reliable", 0, "The recruit and Banner training staff", "State the remaining defect and next assessment condition without inventing a failure date.", "Gareth delays assessment for a defined reliability check; no place is guaranteed.")
						]
					}
				2:
					return {
						"title": "THE HAND THAT TEACHES · THE STANDARD THAT HOLDS",
						"body": "The final report goes to the existing training authorities. Gareth can submit practical evidence to Edran, retain the candidate in training or record the unmet standard and a fair retest. He cannot admit a recruit to the sworn Banner, waive an examination or certify formation readiness.",
						"choices": [
							cs._ten_character_story_choice("gareth_submit_method", "Submit the Adapted Method as Practical Evidence", 0, "Edran Thalen's Academy examination office", "Submit observations for independent examination; do not certify qualification or oath.", "Gareth submits evidence to Edran; formal qualification remains separate."),
							cs._ten_character_story_choice("gareth_retain_training", "Keep the Candidate in Practical Training", 0, "Black Banner training staff", "Continue supervised instruction without counting the candidate among sworn members.", "Gareth retains the candidate in training; sworn Banner count is unchanged."),
							cs._ten_character_story_choice("gareth_fair_retest", "Record the Unmet Standard and a Fair Retest Condition", 0, "Edran Thalen and Banner training staff", "Document the unproven task and permit reassessment under the same safety standard.", "Gareth records the unmet standard and fair retest; no exception is granted.")
						]
					}
		"roderic_vale":
			match stage:
				0:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE FEED RACK",
						"body": "A completed-looking cavalry return contains animals with visible condition questions. The 120 cavalry billets and 40 horsemaster/remount-care billets are duties inside the same 1,000 sworn Banner. The 360–420 campaign-mount range includes mounts, remounts and baggage animals, not additional soldiers. The estimated 3–4 tonnes of daily fodder is a planning requirement, not an existing stockpile. Roderic must distinguish a roster from actual readiness.",
						"choices": [
							cs._ten_character_story_choice("roderic_inspect_animals", "Inspect the Named Animals Individually", 0, "Banner horsemasters", "Keep animal condition separate from the nominal cavalry and horse-pool figures.", "Roderic orders individual inspections; no horse or cavalry billet is added."),
							cs._ten_character_story_choice("roderic_reconcile_feed", "Reconcile Feed, Water and Stable Returns", 0, "Banner horsemasters and quartermaster", "Record fodder as a requirement and distinguish it from physically held feed.", "Roderic requests reconciliation; no grain or fodder is created or debited."),
							cs._ten_character_story_choice("roderic_provisional_muster", "Hold the Muster as Provisional", 0, "Banner cavalry clerks", "Mark unverified mounts as unverified and make no readiness claim beyond inspection.", "Roderic retains a provisional muster; no immediate deployment is authorized.")
						]
					}
				1:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE ROAD TEST",
						"body": "At Frostgate, weather and road condition change what the cavalry can do. A mounted screen, escort and pursuit are not interchangeable tasks. Seraphine commands her assigned heavy-cavalry company internally; Aldwin retains field deployment; Torren retains reconnaissance. Roderic must recommend only what the observed animals can sustain.",
						"choices": [
							cs._ten_character_story_choice("roderic_small_screen", "Recommend a Smaller, Serviceable Mounted Screen", 0, "Aldwin Crowe's field command", "Name the actual task and inspected readiness basis; leave deployment to field command.", "Roderic recommends a bounded screen; no troop or mount totals change."),
							cs._ten_character_story_choice("roderic_shadow", "Shadow the Movement Without a Pursuit Commitment", 0, "Aldwin Crowe and Torren Reed", "Separate observation and escort from any promise of a charge or pursuit.", "Roderic records a shadowing recommendation; no tactical outcome is set."),
							cs._ten_character_story_choice("roderic_recover", "Prioritize Rest and Hoof Recovery", 0, "Banner horsemasters", "Keep animals out of tasks for which observed condition is unsuitable.", "Roderic prioritizes recovery; no remount pool is created and no recovery is guaranteed.")
						]
					}
				2:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE READINESS RETURN",
						"body": "Back at Blackthorne Keep, Roderic signs a truthful return. It may be less impressive than the muster. He can certify only the tasks supported by inspection, record the opportunity cost of conserving mounts, or request a later veterinary and tack recheck. No horse becomes fit automatically and no battle result is decided.",
						"choices": [
							cs._ten_character_story_choice("roderic_sign_limited", "Sign the Task-Limited Readiness Return", 0, "Aldwin Crowe's field command", "State only the cavalry tasks supported by inspection and retain the remaining caveats.", "Roderic signs a limited readiness report; deployment authority remains with Aldwin."),
							cs._ten_character_story_choice("roderic_record_cost", "Record the Cost of Holding Cavalry Back", 0, "Black Banner command", "Name the opportunity cost without overstating a tactical consequence.", "Roderic records the operational cost; no battle result is assigned."),
							cs._ten_character_story_choice("roderic_request_recheck", "Request a Later Veterinary and Tack Recheck", 0, "Banner horsemasters", "Set a reinspection condition without assuming every animal will recover on schedule.", "Roderic requests a later recheck; readiness remains provisional.")
						]
					}
		"benedict_crownhall":
			match stage:
				0:
					return {
						"title": "THE NAME PAID TWICE · THE FIRST WEIGHING",
						"body": "Benedict Crownhall finds one soldier's name in overlapping wage and Family Compact entries. A disbursement is not a receipt; an authorization is not proof the household received money. Benedict verifies individual Banner payments. Ysabet Marlowe alone controls treasury allocation. The annual 36,000–46,000 SM estimate covers the whole 1,000-member Banner establishment; it is not a second fund Benedict may spend.",
						"choices": [
							cs._ten_character_story_choice("benedict_compare_ledgers", "Compare the Payroll and Family-Compact Entries", 0, "Ysabet Marlowe's treasury office", "Keep wage, family support and compensation categories separate while matching dates and amounts.", "Benedict opens a cross-ledger comparison; no payment is invented."),
							cs._ten_character_story_choice("benedict_hold_duplicate", "Hold the Duplicate Entry as Unverified", 0, "Banner payroll clerks", "Preserve the disputed entry and make no accusation without evidence.", "Benedict holds the entry as unverified; no fraud finding is made."),
							cs._ten_character_story_choice("benedict_request_receipt", "Request the Original Receiving Receipt", 0, "The receiving household and payment clerk", "Obtain the original or record its absence; do not substitute recollection for proof.", "Benedict requests the receipt; a missing receipt is not proof payment never occurred.")
						]
					}
				1:
					return {
						"title": "THE NAME PAID TWICE · THE MISSING RECEIPT",
						"body": "The first receipt is incomplete. A clerk remembers the transfer; the household remembers less than the clerk expects. Payroll, Family Compact, casualty compensation and supply accounts remain separate. Harlan Wycliffe's supply records cannot certify an individual wage payment. A correct ledger can still be an incomplete account of a family's immediate need.",
						"choices": [
							cs._ten_character_story_choice("benedict_separate_statements", "Take Separate Statements From Clerk and Recipient", 0, "Banner payroll clerk and receiving household", "Record what each person personally observed before comparing recollections.", "Benedict records separate statements; neither recollection becomes a receipt."),
							cs._ten_character_story_choice("benedict_counterfoil", "Search the Retained Counterfoil and Seal Register", 0, "Keep accounts archive", "Compare surviving counterfoils and custody marks without recreating a missing original.", "Benedict checks the counterfoil and seal register; provenance remains explicit."),
							cs._ten_character_story_choice("benedict_arrear", "Record a Possible Arrear Pending Authorization", 0, "Ysabet Marlowe's treasury office", "Record a possible unpaid obligation without disbursing outside the Treasurer's authority.", "Benedict records a possible arrear for Ysabet's decision; no funds are released.")
						]
					}
				2:
					return {
						"title": "THE NAME PAID TWICE · THE HONEST BALANCE",
						"body": "Ysabet requests the reconciliation. Benedict can report a verified payment, an unresolved receipt or a documented arrear for the proper authority. He cannot create a treasury reserve, borrow silently from another account or decide the family's entitlement by himself.",
						"choices": [
							cs._ten_character_story_choice("benedict_verified_portion", "Submit the Verified Portion and Keep the Remainder Open", 0, "Ysabet Marlowe", "Report only the verified entry and leave unresolved receipt or arrear questions visible.", "Benedict submits a bounded reconciliation; treasury authorization remains with Ysabet."),
							cs._ten_character_story_choice("benedict_unresolved", "Submit the Unresolved Account Without a Fraud Allegation", 0, "Ysabet Marlowe and Banner command", "Preserve the discrepancy and avoid assigning guilt unsupported by the records.", "Benedict submits the unresolved account; no fraud finding is made."),
							cs._ten_character_story_choice("benedict_household_need", "Record the Household's Immediate Need Separately", 0, "Family Compact clerk", "Keep the human need visible without converting it into a self-authorized payment.", "Benedict records the need without manufacturing an entitlement or disbursement.")
						]
					}
		"oswin_fletcher":
			match stage:
				0:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE SHAFT",
						"body": "Oswin Fletcher samples a returned arrow rack. Several shafts look straight until rolled against a known edge; fletching and head fit vary. Targets remain 120 service bows, 24 reserve bows, 18,000 prepared arrows and 6,000 spare shafts, with 120 archer billets inside the same 1,000 sworn Banner. Targets are not a claim that all stock is serviceable. Oswin cannot certify an untested rack by signing its count.",
						"choices": [
							cs._ten_character_story_choice("oswin_sample_batch", "Sample the Batch Before Any Serviceability Mark", 0, "Banner fletchers and armoury clerk", "Keep tested, rejected and uninspected arrows in separate counts.", "Oswin samples the batch; no ammunition is added or issued by the choice."),
							cs._ten_character_story_choice("oswin_preserve_reserve", "Keep Reserve Bows Out of Routine Issue", 0, "Banner archery stores", "Preserve the distinction between service bows and reserve bows in the register.", "Oswin keeps reserve bows separate; inventory is unchanged."),
							cs._ten_character_story_choice("oswin_issue_tested", "Issue Only Arrows That Pass Inspection", 0, "Banner archers", "Do not treat an unchecked batch as serviceable merely to meet the paper target.", "Oswin restricts issue to inspected stock; the target gap remains visible.")
						]
					}
				1:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE FOREST",
						"body": "At Wolfcross, foresters and fletchers explain that suitable shafts require selection, drying, shaping and inspection. A tree felled today is not a finished arrow tomorrow. The player may choose sustainable selection, preserve the drying period, or record a rejected batch and its defect without accusing its maker.",
						"choices": [
							cs._ten_character_story_choice("oswin_sustainable_timber", "Use Sustainable Timber Selection", 0, "Crowglass Forest fletchers", "Record what suitable wood can be selected without assuming instant replacement stock.", "Oswin records sustainable selection; no forest yield or arrows are created."),
							cs._ten_character_story_choice("oswin_drying_time", "Allow Proper Drying and Straightening Time", 0, "Crowglass Forest fletchers", "Keep unfinished shafts outside the prepared-arrow count.", "Oswin preserves preparation time; no finished ammunition is added."),
							cs._ten_character_story_choice("oswin_rejected_batch", "Record the Rejected Batch and Its Defect", 0, "Banner armoury clerk", "Describe the defect and retain rejected material for review or repair.", "Oswin records the rejected batch without accusing its maker.")
						]
					}
				2:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE ISSUE RETURN",
						"body": "Back at the Keep, Oswin distinguishes serviceable bows, reserve bows, prepared arrows, spare shafts, repaired material and stock awaiting inspection. The player may sign tested stock only, recommend repair where sound, or report the readiness limit to Aldwin. No ammunition, volley or siege result is created.",
						"choices": [
							cs._ten_character_story_choice("oswin_tested_return", "Sign the Tested-Stock Return Only", 0, "Black Banner quartermaster", "Certify only equipment that passed inspection and identify the remainder as pending.", "Oswin signs the tested-stock return; the 18,000-arrow target is not falsely certified."),
							cs._ten_character_story_choice("oswin_repair", "Recommend Repair Before Replacement Where Sound", 0, "Banner armoury and fletchers", "Repair only material that passes inspection; do not count it early.", "Oswin recommends bounded repair; no stock is booked before completion."),
							cs._ten_character_story_choice("oswin_report_limit", "Report the Readiness Limit to Field Command", 0, "Aldwin Crowe's field command", "Transmit the actual serviceable count without guaranteeing a volley or siege outcome.", "Oswin reports actual readiness; deployment remains with Aldwin.")
						]
					}
		"brynn_calder":
			match stage:
				0:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE REPAIRED SEAM",
						"body": "Brynn Calder inspects the Crowned Raven standard before a field-signalling review. The cloth carries old stitches beneath new repairs. He raised it at twenty-one and held it wounded through the Red Thaw; the standard is a rally point, not a promise of survival. Brynn is its bearer, not a field commander.",
						"choices": [
							cs._ten_character_story_choice("brynn_repair_record", "Record the Repairs and Preserve the Older Stitching", 0, "Black Banner standard keeper", "Document repairs without changing the standard's custody or creating a new office.", "Brynn records the standard's condition; no new standard or office is created."),
							cs._ten_character_story_choice("brynn_visibility_review", "Keep the Standard Visible During the Controlled Review", 0, "Black Banner field-signallers", "Record sightline and exposure costs without ordering combat movement.", "Brynn keeps the standard visible for review; no field deployment is ordered."),
							cs._ten_character_story_choice("brynn_verify_custody", "Verify Pole, Cloth and Custody Before Movement", 0, "Black Banner standard guard", "Keep handling and repair records intact before movement instructions.", "Brynn verifies custody; no unit is reassigned.")
						]
					}
				1:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE SIGNAL",
						"body": "At Frostgate, the standard's visibility changes with stone, wind and wet cloth. A signal visible from one rise disappears behind another. The player may map observed sightlines, recommend shelter when visibility becomes needless exposure, or use only an existing alternate signal procedure.",
						"choices": [
							cs._ten_character_story_choice("brynn_map_sightlines", "Map Actual Sightlines From Both Approaches", 0, "Frostgate signal officers", "Record observed visibility and obstruction without inventing routes or signal stations.", "Brynn records sightlines; no new route or signal station is created."),
							cs._ten_character_story_choice("brynn_shelter_exposure", "Recommend Shelter When Visibility Becomes Needless Exposure", 0, "Responsible field commander", "Submit a recommendation and leave tactical movement authority with the commander.", "Brynn recommends bounded shelter; no battle or casualty is created."),
							cs._ten_character_story_choice("brynn_existing_signal", "Record the Existing Alternate Signal Procedure", 0, "Frostgate signal officers", "Use only signals already authorized and understood by the formation.", "Brynn records the existing procedure; no new signal code is created.")
						]
					}
				2:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE BEARER",
						"body": "At Greybridge, Brynn must reconcile the standard's practical role with its symbolic weight. The player may keep it as a rally signal, shelter it when it serves no signal, or report visibility limits to Aldwin. None of these decisions guarantees that troops rally or a formation holds.",
						"choices": [
							cs._ten_character_story_choice("brynn_rally_signal", "Retain the Standard as a Practical Rally Signal", 0, "Black Banner field command", "Keep its signal role explicit and leave tactical orders to the commander.", "Brynn records its practical role; no morale or unit-strength score changes."),
							cs._ten_character_story_choice("brynn_shelter_standard", "Shelter the Cloth When It Serves No Signal", 0, "Black Banner standard guard", "Preserve the standard without exposing its bearer for spectacle.", "Brynn records a bounded shelter practice; no battle outcome is assigned."),
							cs._ten_character_story_choice("brynn_report_limits", "Report Signal Limits to Field Command", 0, "Aldwin Crowe's field command", "Transmit measured visibility limits without issuing formation orders.", "Brynn sends signal limits to Aldwin; field command remains with Aldwin.")
						]
					}
		"hadran_keld":
			match stage:
				0:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE SEALED COMMAND",
						"body": "At Rimegard, Hadran Keld receives a royal order requiring northern readiness. It authorizes preparation but does not grant entry into the protected Garamov Domain. He commands King Rovan III's conventional Garam Imperial Army, approximately 26,000–32,000 standing personnel; a major crisis muster takes six to ten weeks and is not immediately deployable. The 1,000 sworn Banner and 700 Domain security personnel remain separate. A royal order is not Eldar's express permission.",
						"choices": [
							cs._ten_character_story_choice("hadran_request_scope", "Request Mission-Specific Authorization Through the Proper Channel", 0, "King Rovan III and Eldar Garamov's respective offices", "Name purpose, force, route, duration and withdrawal conditions; do not treat royal readiness as consent.", "Hadran requests bounded authorization; no Domain entry is granted."),
							cs._ten_character_story_choice("hadran_prepare_outside", "Prepare Only Outside the Protected Frontier", 0, "Garam Imperial Army staff", "Keep preparation within existing imperial authority and distinguish readiness from entry.", "Hadran limits preparation to the lawful side of the frontier; no units are moved."),
							cs._ten_character_story_choice("hadran_legal_reading", "Request a Written Compact and Jurisdiction Reading", 0, "Garam Crown legal office", "Clarify the existing permission requirement before issuing a movement instruction.", "Hadran requests a legal reading; the Compact is not amended.")
						]
					}
				1:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE READINESS RETURN",
						"body": "Different imperial formations remain committed to different duties. A roster does not mean every man can move at once; transport, relief, winter stores and the six-to-ten-week muster timetable remain binding. Torvan is Hadran's brother and a champion, not a substitute commander or a person who can grant Domain access.",
						"choices": [
							cs._ten_character_story_choice("hadran_audit_units", "Audit Which Formations Are Actually Deployable", 0, "Garam Imperial Army quartermasters", "Separate standing totals, committed units, relief rotations and the longer crisis muster.", "Hadran audits deployability; no muster or unit total changes."),
							cs._ten_character_story_choice("hadran_preserve_watch", "Preserve the Existing Northern Watch", 0, "Rimegard frontier command", "Keep local readiness intact and state the opportunity cost of retaining the watch.", "Hadran preserves the existing watch; no new garrison is created."),
							cs._ten_character_story_choice("hadran_long_route", "Assess the Longer Route Outside the Domain", 0, "Garam Imperial Army engineers", "Assess time, stores and road conditions without creating or assuming a new route.", "Hadran requests an assessment; no route is added or marched.")
						]
					}
				2:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE FRONTIER LINE",
						"body": "Hadran must answer the Crown with exact mission, route, duration, troop and withdrawal terms. He may sign a qualified readiness return, send a bounded entry request and await express consent, or maintain the existing boundary and record the cost. No choice changes the Compact, moves troops or determines Rovan's response.",
						"choices": [
							cs._ten_character_story_choice("hadran_sign_readiness", "Sign the Qualified Readiness Return", 0, "King Rovan III", "Report deployability, legal boundary and unresolved permission separately.", "Hadran signs a qualified report; no Domain entry is ordered."),
							cs._ten_character_story_choice("hadran_request_permission", "Transmit the Exact Entry Request and Await Consent", 0, "Eldar Garamov's office", "Seek express permission with defined scope; neither silence nor a royal order counts as consent.", "Hadran transmits a bounded request; entry remains unauthorized unless expressly granted."),
							cs._ten_character_story_choice("hadran_keep_boundary", "Maintain the Frontier Boundary and Record the Cost", 0, "Garam Crown and Domain records offices", "Record delay and keep the Imperial Army outside the Domain absent permission.", "Hadran maintains the boundary; no treaty or sovereignty changes.")
						]
					}
		"haldor_skarn":
			match stage:
				0:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE TIDE WINDOW",
						"body": "At Sea-Wolf Cove, a damaged working vessel asks for shelter as the tide begins to turn. One inner berth is already promised to a local boat while the quay is under repair. Haldor's joint pain and stiffness vary; today the harbour steps require more time. He remains Harbour Jarl under the Articles of the Sea, not Sea-Empress, fleet commander or garrison commander. His earlier 'Chair Moved Three Inches' vignette remains a separate memory; this is a live berth decision.",
						"choices": [
							cs._ten_character_story_choice("haldor_hold_berth", "Hold the Berth Pending Load and Mooring Inspection", 0, "Sea-Wolf Cove harbour officer", "Keep the berth decision provisional until observed vessel condition and intended load are recorded.", "Haldor holds the berth pending inspection; no capacity or fleet is created."),
							cs._ten_character_story_choice("haldor_inspect_water", "Order a Bounded Inspection From the Water", 0, "Sea-Wolf Cove harbour officer", "Record hull, mooring and load observations without transferring berth-order authority.", "Haldor orders a bounded inspection; the Jarl retains authority under the Articles."),
							cs._ten_character_story_choice("haldor_refer_articles", "Refer the Disputed Berth Claim Under the Existing Articles", 0, "Sea-Wolf Cove Articles clerk", "Use the existing local procedure and create no new harbour jurisdiction.", "Haldor refers the claim through existing law; no new rule is created.")
						]
					}
				1:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE DELEGATED INSPECTION",
						"body": "The harbour officer has seen only what the vessel's master consented to show. Inspection does not automatically include acceptance, hearing or berth allocation. Haldor can delegate a physical task while retaining decisions reserved by the Articles. The tide, repair, local berth order and uncertain cargo remain material constraints.",
						"choices": [
							cs._ten_character_story_choice("haldor_delegate_inspection", "Delegate Inspection Only, With a Named Return", 0, "Named harbour officer", "Permit observation and reporting only; acceptance and berth order remain with the authority named by the Articles.", "Haldor delegates inspection only; no hearing or berth authority is transferred."),
							cs._ten_character_story_choice("haldor_review_personally", "Review the Available Record Personally and Delay the Walk", 0, "Sea-Wolf Cove harbour clerk", "Use the existing report and adapt the schedule without claiming that a personal inspection occurred.", "Haldor reviews the record and changes the schedule; no medical or legal status changes."),
							cs._ten_character_story_choice("haldor_read_articles", "Read the Relevant Articles Before Wider Delegation", 0, "Sea-Wolf Cove Articles clerk", "Identify authority for each separate task before any wider delegation is considered.", "Haldor requests the relevant Articles; no new authority is inferred.")
						]
					}
				2:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE AUTHORITY THAT REMAINS",
						"body": "The final decision must name what was delegated, what the officer observed, and which decision remains with Haldor or the existing hearing process. He can accept only what the inspection establishes, refer the remaining dispute or publish the limits of this case-specific delegation. No successor, cure, incapacity or wider jurisdiction is implied.",
						"choices": [
							cs._ten_character_story_choice("haldor_accept_inspected", "Accept Only What the Inspection Actually Establishes", 0, "Sea-Wolf Cove harbour officer", "Keep acceptance and berth authority within the Articles and the verified report.", "Haldor makes a bounded decision; no harbour capacity is added."),
							cs._ten_character_story_choice("haldor_preserve_hearing", "Refer the Remaining Dispute Through the Articles", 0, "Sea-Wolf Cove Articles clerk", "Leave disputed claims to the existing hearing process and preserve factual inspection records.", "Haldor refers the unresolved dispute; no verdict or succession is created."),
							cs._ten_character_story_choice("haldor_publish_limits", "Publish the Bounded Delegation and Its Limits", 0, "Sea-Wolf Cove harbour office", "State exactly which inspection task was delegated and which decisions stayed with the Jarl or Articles.", "Haldor publishes a case-specific record; no standing authority or successor is created.")
						]
					}

		"causeway_price":
			match stage:
				0:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · THE FROST UNDER THE TRACK",
						"body": "At Grimwater Basin, the existing Grimwater Causeway is marked open in a movement register. The mark predates a freeze–thaw change. A dark wet line remains in a wheel rut beside an existing culvert; the crust looks firm, but no one has tested the intended loaded axle. Nothing has failed, and there is no evidence of sabotage. The civil road keepers retain maintenance and public-road authority. Edric may assess only a specifically assigned Banner load or temporary military work, not certify the Domain's roads. Harlan Wycliffe retains Banner transport and stores coordination. Roderic reports cavalry-arm readiness; Seraphine judges only her assigned heavy company; Aldwin retains field deployment. Corvin can mark armoury equipment serviceable or hold it for Hadrik's specialist forge inspection, while Benedict reconciles only Banner pay records under Ysabet's treasury authority. Brynn asks whether the Crowned Raven can actually be seen from the lower approach. The register cannot make the ground stronger.",
						"choices": [
							cs._ten_character_story_choice("causeway_hold_heavy", "Hold the Unverified Heavy-Wagon Load", 0, "Grimwater civil road keepers and Harlan Wycliffe", "Keep only the proposed heavy-wagon movement provisional until the intended load, axle and current road condition are separately inspected; this does not halt unrelated lawful traffic.", "The player held the unverified heavy-wagon load. The existing causeway was not declared closed or repaired."),
							cs._ten_character_story_choice("causeway_classify_passage", "Separate Rider, Pack and Wagon Passage", 0, "Black Banner movement register", "Record each observed load class separately; rider or pack passage cannot certify a loaded wagon.", "The player required load-class distinctions. The earlier open mark remains qualified by what was actually inspected."),
							cs._ten_character_story_choice("causeway_transmit_caveat", "Transmit the Existing Mark With Its Inspection Caveat", 0, "Black Banner quartermaster's record", "Forward the existing register with its date, scope and unknowns visible; do not turn an old mark into a new clearance.", "The player transmitted the existing mark with its limits. No new passage right or capacity finding was created.")
						]
					}
				1:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · THE LOAD THAT WAS NOT COUNTED",
						"body": "At Greybridge, a separate return concerns the existing western stone crossing. It records a wagon axle with fresh scoring and repeats an older bridge mark, but does not establish whether the scoring came from the road, the wheel or prior damage. This is not assumed to be the same convoy or a continuous route from Grimwater. Edric distinguishes measured bridge conditions from a load estimate; Corvin records the damaged item and routes specialist metal work to Hadrik rather than claiming the forge. Tavian's Returning Line report names confirmed present, wounded, separated and unknown personnel instead of hiding uncertainty in a clean total. Gareth can assess an individual's safe handling and close-approach technique, not replace Aldwin's collective drills or Edran's examinations. Oswin reports actual bow, string and arrow condition and the limits of visibility; he cannot promise a shot through snow or stone. Brynn must decide whether the standard is useful from this sightline or merely exposes its bearer. Roderic commands the cavalry arm, Seraphine her assigned company, and Aldwin alone coordinates field deployment. The Greybridge report cannot validate Grimwater by analogy.",
						"choices": [
							cs._ten_character_story_choice("causeway_keep_heavy_held", "Keep the Unverified Heavy Crossing on Hold", 0, "Greybridge crossing record", "Preserve the existing crossing's load uncertainty until its current condition and intended axle are measured together.", "The player kept the unverified heavy crossing on hold; neither bridge failure nor route closure was inferred."),
							cs._ten_character_story_choice("causeway_record_load_classes", "Record Only the Passage Classes Actually Inspected", 0, "Greybridge crossing keeper and Banner roll", "Separate foot, rider, pack and wagon findings; do not extrapolate from one class to another.", "The player recorded only inspected passage classes. No larger load was certified by assumption."),
							cs._ten_character_story_choice("causeway_return_for_reinspection", "Return the Incomplete Load Record for Reinspection", 0, "Banner engineering and armoury registers", "Keep the axle defect, bridge observation and inspection date as separate entries until the missing comparison is completed.", "The player returned the incomplete record. The axle's cause and the crossing's capacity remain unresolved.")
						]
					}
				2:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · WHAT THE RECORD CAN BEAR",
						"body": "At Blackthorne Keep, the ten officers assemble the reports without pretending that one signature settles every claim. Benedict can reconcile the Banner detachment's approved pay and receipts; he cannot authorize treasury spending or prove that a civil repair was paid. Ysabet retains disbursement authority. Garrick preserves any complaint about Banner conduct, identifies the unit and witnesses, and refers civil claims or High Court questions to Halric Sorne; he does not decide guilt or the civil right. Tavian refuses to call an unaccounted soldier present merely to close the roll. Corvin's serviceability tag does not replace Hadrik's forge work. Edric's load-specific report does not become a standing road certificate. Oswin's stores remain the existing stock targets, not a replenished reserve. Seraphine and Roderic retain their separate company and cavalry-arm remits. Brynn's standard remains a signal and memorial, not an order. The player must decide what the institution is prepared to certify—and what remains an open obligation.",
						"choices": [
							cs._ten_character_story_choice("causeway_publish_bounded_record", "Publish the Bounded Crossing Record", 0, "Keep Archive and Banner command", "Publish inspection dates, load classes, unresolved defects and responsible offices without upgrading an estimate into certification.", "The player published a bounded record. The unverified physical questions and named obligations remain open."),
							cs._ten_character_story_choice("causeway_refer_civil_claim", "Preserve Banner Evidence and Refer the Civil Claim", 0, "Garrick Morn and Halric Sorne", "Keep military evidence and custody within Banner procedure; submit civil property or jurisdiction questions to the independent High Court.", "The player preserved Banner evidence and referred the civil claim. No verdict, punishment or innocence finding was created."),
							cs._ten_character_story_choice("causeway_keep_record_open", "Keep the Record Open Until the Next Inspection", 0, "Harlan Wycliffe and the relevant existing road keepers", "Retain the outstanding inspection, serviceability and receipt obligations; a signed dispatch is not a repair, payment or delivery.", "The player left the record open. The campaign carries forward the named work rather than inventing a completed crossing.")
						]
					}
		"torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar", "edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches", "mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall", "oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan":
			return cs._nine_lives_stage_data(arc_id, stage)
	return {}
