class_name FeaturedCharacterStoryCycle
extends RefCounted
## Ten canon-bounded, player-contingent character stories.
## Uses CampaignState's existing dispatch, Chronicle and save paths. No parallel quest or resource system.

const ARC_ORDER: Array[String] = [
	"severan_korr", "garran_veld", "malcolm_greymark", "gareth_blackthorn",
	"roderic_vale", "benedict_crownhall", "oswin_fletcher", "brynn_calder",
	"hadran_keld", "haldor_skarn"
]

const ARC_DATA: Dictionary = {
	"severan_korr": {
		"name": "Marshal Severan Korr", "first_day": 41, "stage_days": [41, 48, 55],
		"locations": ["frostgate", "greybridge", "greybridge"],
		"titles": [
			"THE SEVEN DAYS BETWEEN THE LINES · THE ROAD REPORT",
			"THE SEVEN DAYS BETWEEN THE LINES · THE TIMBER THAT ISN'T THERE",
			"THE SEVEN DAYS BETWEEN THE LINES · THE ACCOUNT THAT REMAINS"
		],
		"bodies": [
			"Campaign Day 41 · Frostgate. An attributed Ashen field account describes Marshal Severan Korr's 18,600-strong Northern Expeditionary Host and the preparation surrounding the Frostgate operation. Three road reports disagree: one predates a crossing inspection, one describes rider passage, and one assumes the siege train can follow. Korr has not confused a route on a map with a road that can bear a loaded train. This is a bounded intelligence reconstruction, not a new battle result or a claim that the player knows every Ashen order.",
			"Campaign Day 48 · Greybridge. The account now turns to the Greybridge theatre. The host remains 18,600 on the established campaign register; that figure is not a count of men immediately available at one point. Bridge capacity, timber, draught teams, food, water and repair time still compete. Korr's judgement can be sound while his information remains late. The Day 41 Frostgate and Day 48 Greybridge milestones remain fixed as campaign chronology; this choice does not decide their outcomes.",
			"After the Greybridge account, a final return separates observed condition, estimated capacity and unknowns. The commander's choice is not a verdict on who won. It records whether the report preserves uncertainty, recommends a bounded operational pause, or transmits the estimate with its limitations. Any later battle, treaty or withdrawal remains governed by the campaign's existing state."
		],
		"choices": [
			[
				{"id":"korr_three_columns","label":"Separate Observed, Estimated and Unknown Conditions","counterparty":"Ashen field engineers","obligation":"Keep road, bridge and siege-train findings attributed to their actual inspection time.","note":"Severan's Frostgate report separates observation, estimate and unknown capacity; the 18,600 host total remains unchanged.","follow_up":"The next Greybridge return must identify which measurements are current and which were copied forward."},
				{"id":"korr_engineer_recheck","label":"Request a Load-Specific Engineer Recheck","counterparty":"Ashen siege engineers","obligation":"Recheck the intended wagon and siege-train loads before treating the crossing as serviceable.","note":"Severan requests a load-specific engineering recheck; no route or bridge capacity is created.","follow_up":"The Greybridge account waits on the actual load class rather than the earlier rider report."},
				{"id":"korr_transmit_caveat","label":"Transmit the Existing Estimate With Its Caveat","counterparty":"Ashen Northern command office","obligation":"Forward the estimate and preserve its stated uncertainty without upgrading it to certification.","note":"Severan transmits the available estimate with its limitation; the uncertainty remains on record.","follow_up":"The next staff must distinguish a transmitted estimate from a confirmed crossing."}
			],
			[
				{"id":"korr_timber_priority","label":"Record Timber as the Unresolved Constraint","counterparty":"Ashen siege train office","obligation":"Do not mark siege works ready until the listed timber is physically accounted for.","note":"Severan records the timber shortfall as unresolved; no siege material is added.","follow_up":"The final return must not turn a request for timber into a delivery receipt."},
				{"id":"korr_preserve_draught","label":"Protect Draught Teams From an Unsupported Pace","counterparty":"Ashen transport officers","obligation":"Keep animal condition and wagon movement distinct from the host's nominal strength.","note":"Severan preserves the condition report for draught teams; no animals or troops are added or removed.","follow_up":"The final return will state what the transport column can sustain, not what the roster lists."},
				{"id":"korr_parallel_estimates","label":"Keep Competing Estimates Side by Side","counterparty":"Ashen field engineers","obligation":"Retain conflicting estimates with their sources until a witnessed comparison exists.","note":"Severan keeps the conflicting engineering estimates attributed; no false consensus is recorded.","follow_up":"The final return must preserve disagreement where the evidence does not resolve it."}
			],
			[
				{"id":"korr_sign_qualified","label":"Sign the Qualified Campaign Return","counterparty":"Emperor Darius Varkhan's campaign archive","obligation":"Sign only the observed facts and retain all operational unknowns in the record.","note":"Severan signs a qualified return; no battle result or campaign outcome is determined.","follow_up":"The campaign archive retains the distinction between a commander's judgement and the result of a later operation."},
				{"id":"korr_recommend_pause","label":"Recommend a Bounded Operational Pause","counterparty":"Ashen Northern command","obligation":"State the exact unresolved requirement and review condition; do not make delay indefinite by implication.","note":"Severan recommends a bounded pause for the specified uncertainty; the recommendation does not execute a withdrawal.","follow_up":"Any later decision must identify whether the named condition has actually changed."},
				{"id":"korr_transmit_estimate","label":"Forward the Estimate Without Calling It a Result","counterparty":"Imperial campaign staff","obligation":"Preserve the original estimate and make no claim about a battle, treaty or withdrawal not yet recorded.","note":"Severan forwards the estimate without converting it into a campaign result.","follow_up":"The record remains an estimate and can be superseded only by later evidence."}
			]
		]
	},
	"garran_veld": {
		"name":"Garran Veld", "first_day":154, "stage_days":[154,160,166],
		"locations":["thornhall","stags_leap","thornhall"],
		"titles":[
			"THE GUEST BENEATH THE GREEN ROOF · THE THRESHOLD",
			"THE GUEST BENEATH THE GREEN ROOF · THE CUT MARK",
			"THE GUEST BENEATH THE GREEN ROOF · THE HEARING"
		],
		"bodies":[
			"At Thornhall, a wounded forester lies beside a charcoal-burner's hearth while the man accused of striking him remains inside under Thornwald Guest Right. Rain has blurred the woodland boundary marks. Armed relatives demand that Garran Veld surrender the guest. Garran's anger is already being tested: the insult is deliberate, but the protection is real. Guest Right prevents immediate violence; it does not establish innocence, erase injury or decide the later hearing.",
			"At Stag's Leap, Garran receives the physical record: a newly cut stump, a damaged boundary mark, a rough charcoal tally and two witnesses who agree about the tree but not about who gave permission. The stump can suggest when the wood was cut; it cannot identify the cutter by itself. The forester's family needs labour and compensation, while the guest's household needs protection from retaliation. No single object resolves the dispute.",
			"Back at Thornhall, the parties seek a route to a lawful hearing. Garran is not the judge and cannot award the forest, decide damages or make a guest's protection permanent immunity. His task is to prevent his soldiers from turning an unresolved boundary dispute into a feud, preserve the witnesses and accept that restraint may cost him local approval."
		],
		"choices":[
			[
				{"id":"garran_protect_guest","label":"Keep the Guest Under Protection and Guard the Threshold","counterparty":"The charcoal-burner's household","obligation":"Preserve Guest Right while preventing armed retainers from entering the hall.","note":"Garran preserves the guest's protection and secures the threshold; no innocence finding is made.","follow_up":"The host expects the protection to continue while witnesses and evidence are gathered."},
				{"id":"garran_separate_parties","label":"Separate Both Households and Record Their Claims","counterparty":"The injured forester's family and guest's host","obligation":"Keep both parties apart and attribute each statement to its speaker.","note":"Garran separates the households and records their competing claims without deciding guilt.","follow_up":"The next account must preserve the difference between what each witness saw and what each heard."},
				{"id":"garran_call_local_hearing","label":"Request the Existing Local Hearing Authority","counterparty":"Thornwald's local household authority","obligation":"Refer the dispute through the existing local process without surrendering immediate protection.","note":"Garran requests the established local hearing; he does not become judge or create a new court.","follow_up":"The hearing authority needs an attributed evidence packet, not Garran's personal conclusion."}
			],
			[
				{"id":"garran_preserve_marks","label":"Preserve the Stump and Boundary Marks as Found","counterparty":"Thornwald woodland witnesses","obligation":"Prevent further cutting or alteration until the existing hearing can inspect the site.","note":"Garran preserves the physical timber and boundary evidence; no ownership is reassigned.","follow_up":"The final hearing record will contain the untouched marks and the witnesses' limits."},
				{"id":"garran_take_separate_statements","label":"Take Separate Witness Statements Before Comparison","counterparty":"The forester's household and the charcoal-burner","obligation":"Record personal observation separately from later discussion or inference.","note":"Garran obtains separate attributed statements; disagreement remains visible.","follow_up":"The final decision must not turn repeated hearsay into independent corroboration."},
				{"id":"garran_compensation_separate","label":"Record Immediate Labour Loss Separately From Guilt","counterparty":"The injured forester's household","obligation":"Document the household's immediate loss without treating compensation as a confession.","note":"Garran records the forester household's practical loss without declaring liability.","follow_up":"The final hearing can consider loss without assuming that payment establishes guilt."}
			],
			[
				{"id":"garran_hold_guest_right","label":"Maintain Protection Until the Lawful Hearing","counterparty":"The guest's host and Thornwald hearing authority","obligation":"Keep the protection narrow, witnessed and temporary pending the proper hearing.","note":"Garran maintains Guest Right pending a lawful hearing; guilt and damages remain undecided.","follow_up":"The record closes with protection preserved and the underlying dispute still open."},
				{"id":"garran_submit_evidence","label":"Submit the Evidence Without a Personal Verdict","counterparty":"Thornwald hearing authority","obligation":"Transmit the physical record and separate testimony without recommending a predetermined finding.","note":"Garran submits the evidence without issuing a verdict or creating precedent.","follow_up":"The hearing authority retains the actual decision; Garran's role remains security and preservation."},
				{"id":"garran_accept_public_cost","label":"Publish the Bounded Record and Accept the Resentment","counterparty":"Thornhall's affected households","obligation":"Explain what was protected and what remains undecided without claiming the community is reconciled.","note":"Garran accepts the public cost of restraint; no reconciliation is presumed.","follow_up":"The Chronicle records the cost of restraint as well as the protection preserved."}
			]
		]
	},
	"malcolm_greymark":{
		"name":"Ser Malcolm Greymark","first_day":161,"stage_days":[161,167,173],
		"locations":["blackthorne_keep","wolfcross","blackthorne_keep"],
		"titles":[
			"THE ROAD BETWEEN TWO OATHS · THE LOCKED GATE",
			"THE ROAD BETWEEN TWO OATHS · THE WATCH ROTA",
			"THE ROAD BETWEEN TWO OATHS · THE WRITTEN BOUNDARY"
		],
		"bodies":[
			"At Blackthorne Keep, a Domain Warden has locked a road gate after a civilian theft report. A Black Banner courier waits beyond it with a sealed dispatch and a request for immediate passage. The road engineer warns that the lower crossing has not been checked for the proposed load. Malcolm commands the 700-person permanent Domain territorial-security establishment; he does not command the independent Black Banner, Keep access process or Roland Ashcombe's close-protection detail. The courier's urgency does not erase those boundaries.",
			"At Wolfcross, Malcolm examines the roster and the road handover. The permanent 700 are already assigned across patrols, garrison, engineering/signal/road logistics and household/estate guards. A further reserve call-up would draw civilian labour away from winter work. The watch sheet has one period where the same Warden appears to cover two posts. The discrepancy is a rota problem, not proof of disloyalty. The Banner's route request remains a separate command matter.",
			"Back at the Keep, Malcolm must record a workable coordination arrangement. A temporary escorted passage, a delayed crossing or a documented referral can each be defensible under different facts. He cannot issue a permanent order to the Banner or turn Domain Wardens into another Banner company. The outcome is a case-specific record, not a new constitutional command."
		],
		"choices":[
			[
				{"id":"malcolm_hold_gate","label":"Hold the Gate Until the Load Is Inspected","counterparty":"Domain road Warden and engineer","obligation":"Keep the local investigation intact and require an inspection for the actual crossing load.","note":"Malcolm holds the road gate pending load-specific inspection; no Banner command is assumed.","follow_up":"The next review must address both the crossing and the uncovered watch period."},
				{"id":"malcolm_witness_passage","label":"Arrange a Witnessed, Case-Specific Passage","counterparty":"Black Banner courier and Domain Warden","obligation":"Record who authorized the passage, what was carried and which local restrictions remain in force.","note":"Malcolm arranges a witnessed case-specific passage without acquiring Banner command.","follow_up":"The route record must not be cited as a permanent exemption or standing military right."},
				{"id":"malcolm_refer_command","label":"Refer the Operational Request to the Banner Chain","counterparty":"Black Banner field command","obligation":"Transmit the Warden's evidence and request an order from the proper Banner commander.","note":"Malcolm refers the military request to the independent Banner command; the Warden investigation remains local.","follow_up":"The next decision will address the local watch without pretending Malcolm can command the Banner."}
			],
			[
				{"id":"malcolm_repair_rota","label":"Correct the Double-Booked Watch Before Reassigning Anyone","counterparty":"Domain Warden watch officers","obligation":"Name the post that remains uncovered and obtain lawful relief before moving personnel.","note":"Malcolm corrects the rota discrepancy; no additional Warden or reserve is created.","follow_up":"The final arrangement must identify the real coverage gap rather than conceal it."},
				{"id":"malcolm_keep_local_posts","label":"Keep Local Posts and Accept a Bounded Delay","counterparty":"Wolfcross households and Domain Wardens","obligation":"Preserve existing posts and record the practical delay to the military request.","note":"Malcolm preserves local posts despite the delay; no unit is reassigned by assumption.","follow_up":"The final report must name who bears the delay and why the posts were retained."},
				{"id":"malcolm_request_joint_order","label":"Request a Joint, Limited Written Order","counterparty":"Eldar's household office and Black Banner field command","obligation":"Seek explicit task, duration and command boundaries for this one movement only.","note":"Malcolm requests a limited written coordination order; no permanent joint command is created.","follow_up":"The final decision must not turn this single order into standing jurisdiction."}
			],
			[
				{"id":"malcolm_publish_boundary","label":"Record the Jurisdiction and Coverage Limits","counterparty":"Household and Banner records offices","obligation":"Keep Domain headcount, Banner strength, Keep access and close protection in their separate registers.","note":"Malcolm records the jurisdiction and roster boundaries; the 700 and 1,000 establishments remain distinct.","follow_up":"The Chronicle preserves the division of responsibility for later officers."},
				{"id":"malcolm_accept_delay","label":"Accept the Operational Cost of the Delay","counterparty":"Black Banner field command","obligation":"Transmit the final local security assessment and leave military deployment to its commander.","note":"Malcolm accepts the cost of a documented delay without usurping field command.","follow_up":"The delay remains a recorded consequence, not a new political grievance or battle result."},
				{"id":"malcolm_close_local_case","label":"Close Only the Warden-Side Investigation","counterparty":"Domain Warden watch officers","obligation":"Close the local access issue only when its evidence and watch coverage are accounted for.","note":"Malcolm closes the Warden-side record only; the Banner's independent operational decision remains separate.","follow_up":"No other command is treated as having consented or surrendered authority."}
			]
		]
	},
	"gareth_blackthorn":{
		"name":"Ser Gareth Blackthorn","first_day":168,"stage_days":[168,174,180],
		"locations":["blackthorne_keep","blackthorne_keep","blackthorne_keep"],
		"titles":[
			"THE HAND THAT TEACHES · THE DROPPED PRACTICE SWORD",
			"THE HAND THAT TEACHES · THE SECOND METHOD",
			"THE HAND THAT TEACHES · THE STANDARD THAT HOLDS"
		],
		"bodies":[
			"At Blackthorne Keep's training yard, a veteran recruit drops a wooden sword when a wet glove shifts under fatigue. Gareth Blackthorn sees the failure because he knows what a changing grip feels like. His own left hand still lacks the three fingers lost defending Blackthorne Ward; the iron-braced gauntlet is an adaptation, not a restored hand. This is a training assessment, not a judgement of the recruit's worth. Gareth owns practical Banner martial instruction; Edran Thalen retains Academy curriculum, formal examination and qualification, while Aldwin Crowe retains formation drills.",
			"The second session tests the same movement after rest, with a different grip wrap and weapon balance. The recruit performs better but not consistently. A senior instructor argues that adaptation weakens standards. Gareth knows that a standard which ignores wet leather, fatigue and recovery is not a combat standard at all. He must distinguish a safe adapted technique from a shortcut that merely looks successful in one demonstration.",
			"The final report goes to the existing training authorities. Gareth can recommend continued practice, a modified practical method or a repeat assessment under controlled conditions. He cannot admit a recruit to the sworn Banner, waive Edran's examination or certify unit formation readiness. The candidate's eventual qualification remains undecided until the proper process."
		],
		"choices":[
			[
				{"id":"gareth_repeat_rest","label":"Repeat the Assessment After Proper Rest","counterparty":"The recruit and Banner training staff","obligation":"Record the fatigue condition and repeat the same practical task after recovery.","note":"Gareth orders a rested repeat assessment; no qualification or recruitment decision is created.","follow_up":"The second session will compare like conditions rather than a fatigued attempt against a fresh demonstration."},
				{"id":"gareth_test_grip","label":"Test a Modified Grip Under Controlled Conditions","counterparty":"Banner arms workshop and training staff","obligation":"Record the grip alteration and test control, recovery and safety rather than appearance alone.","note":"Gareth tests a practical grip adaptation; no weapon stock or new equipment establishment is created.","follow_up":"The next assessment must test whether the adaptation remains safe under movement and fatigue."},
				{"id":"gareth_hold_standard","label":"Hold the Existing Technique and Record the Failure","counterparty":"Banner training staff","obligation":"Preserve the current standard and describe exactly where control was lost.","note":"Gareth retains the existing technique for now and records the failed movement without a personal insult.","follow_up":"The second session must establish whether the failure was temporary or method-related."}
			],
			[
				{"id":"gareth_compare_methods","label":"Compare Both Methods Across Repeated Drills","counterparty":"Banner practical instructors","obligation":"Compare control, recovery and safe repetition over multiple attempts.","note":"Gareth records comparative practical drills; no pass threshold is changed.","follow_up":"The final report will contain repeatable observations rather than a single impressive attempt."},
				{"id":"gareth_restrict_weapon","label":"Use the Safer Weapon Variant for Practice Only","counterparty":"Banner arms workshop","obligation":"Keep the variant within supervised practice and do not call it issued service equipment.","note":"Gareth restricts the adjusted weapon to supervised practice pending formal review.","follow_up":"The final report will distinguish a training aid from a service weapon approval."},
				{"id":"gareth_delay_assessment","label":"Delay Assessment Until the Grip Is Reliable","counterparty":"The recruit and Banner training staff","obligation":"State the remaining defect and next assessment condition without inventing a failure date.","note":"Gareth delays the practical assessment for a defined reliability check; no recruitment place is guaranteed.","follow_up":"The final report must say what remains unproven and what the next test requires."}
			],
			[
				{"id":"gareth_report_method","label":"Submit the Adapted Method as Practical Evidence","counterparty":"Edran Thalen's Academy examination office","obligation":"Submit observations for independent examination; do not certify qualification or oath.","note":"Gareth submits practical evidence to Edran; formal examination and qualification remain separate.","follow_up":"The Academy retains the decision and may require further tests."},
				{"id":"gareth_retain_drill","label":"Keep the Candidate in Practical Training","counterparty":"Black Banner training staff","obligation":"Continue supervised instruction without counting the candidate among sworn members.","note":"Gareth retains the candidate in training; the sworn Banner count is unchanged.","follow_up":"The candidate's progress remains a training record, not an admission."},
				{"id":"gareth_preserve_standard","label":"Record the Unmet Standard and a Fair Retest Condition","counterparty":"Edran Thalen and Banner training staff","obligation":"Document the exact unproven task and permit reassessment under the same safety standard.","note":"Gareth records the unmet practical standard and fair retest condition; no exception is granted.","follow_up":"Any later qualification must come from the existing examination and oath process."}
			]
		]
	},
	"roderic_vale":{
		"name":"Lord Roderic Vale","first_day":175,"stage_days":[175,181,187],
		"locations":["blackthorne_keep","frostgate","blackthorne_keep"],
		"titles":[
			"THE HORSE THAT CANNOT BE ORDERED · THE FEED RACK",
			"THE HORSE THAT CANNOT BE ORDERED · THE ROAD TEST",
			"THE HORSE THAT CANNOT BE ORDERED · THE READINESS RETURN"
		],
		"bodies":[
			"At Blackthorne Keep's stable yard, Roderic Vale receives a cavalry readiness roll marked complete. The animals are present, but one refuses feed, another favours a leg and several saddles still need inspection. The roster counts 120 cavalry billets and 40 horsemaster/remount-care billets within the same 1,000 sworn Banner. The 360–420 campaign-mount range includes mounts, remounts and baggage animals, not additional soldiers. The estimated 3–4 tonnes of daily fodder is a planning requirement, not an unspent stockpile.",
			"At Frostgate, the road and weather report changes what the cavalry can reasonably do. A mounted screen, messenger escort and pursuit are not interchangeable tasks. Horse condition, water, hoof care, saddle fit and rest determine which task is plausible. Roderic coordinates with Aldwin Crowe's field deployment and Torren Reed's reconnaissance; Seraphine commands her assigned heavy-cavalry company internally. No one may turn a horse count into a rider count.",
			"Back at Blackthorne Keep, Roderic must sign a truthful readiness return. It may be less impressive than the paper muster. A refusal to commit every mount can cost an opportunity; committing exhausted animals can compromise the cavalry for later operations. The story records the player's chosen limit, not a guaranteed tactical result."
		],
		"choices":[
			[
				{"id":"roderic_individual_inspection","label":"Inspect the Named Animals Individually","counterparty":"Banner horsemasters","obligation":"Keep individual condition separate from the nominal cavalry and horse pool figures.","note":"Roderic orders individual animal inspection; no horse or cavalry billet is added.","follow_up":"The Frostgate plan must use only the condition actually observed."},
				{"id":"roderic_feed_record","label":"Reconcile Feed, Water and Stable Returns","counterparty":"Banner horsemasters and quartermaster","obligation":"Record the fodder estimate as a requirement and distinguish it from physically held feed.","note":"Roderic requests a feed and water reconciliation; no fodder or grain is created or debited.","follow_up":"The road decision must not treat a planning estimate as delivered stock."},
				{"id":"roderic_hold_muster","label":"Hold the Muster as Provisional","counterparty":"Banner cavalry clerks","obligation":"Mark unverified mounts as unverified and make no readiness claim beyond the inspection.","note":"Roderic retains the cavalry muster as provisional; no immediate deployment is authorized.","follow_up":"The Frostgate return must preserve every unresolved animal condition."}
			],
			[
				{"id":"roderic_short_screen","label":"Recommend a Smaller, Serviceable Mounted Screen","counterparty":"Aldwin Crowe's field command","obligation":"Name the actual task and the inspected readiness basis; leave wider deployment to field command.","note":"Roderic recommends a bounded mounted screen; no troop or mount totals change.","follow_up":"The final return will state which cavalry task was supportable and which was not."},
				{"id":"roderic_shadow_only","label":"Shadow the Movement Without Pursuit Commitment","counterparty":"Aldwin Crowe and Torren Reed","obligation":"Separate observation and escort from any promise of a charge or pursuit.","note":"Roderic records a shadowing recommendation; no tactical outcome is set.","follow_up":"The final return must not describe observation as a completed engagement."},
				{"id":"roderic_recover_mounts","label":"Prioritize Rest and Hoof Recovery","counterparty":"Banner horsemasters","obligation":"Keep animals out of a task for which their observed condition is unsuitable.","note":"Roderic prioritizes recovery for the affected mounts; no new remount pool is created.","follow_up":"The final return will identify readiness limitations rather than hide them."}
			],
			[
				{"id":"roderic_sign_limited","label":"Sign the Load- and Task-Limited Readiness Return","counterparty":"Aldwin Crowe's field command","obligation":"State only the cavalry tasks supported by the inspection and retain the remaining caveats.","note":"Roderic signs a limited readiness report; cavalry command and field deployment remain separate.","follow_up":"The report cannot be used as proof that every mount was fit for every task."},
				{"id":"roderic_record_delay","label":"Record the Cost of Holding the Cavalry Back","counterparty":"Black Banner command","obligation":"Name the opportunity cost without overstating the tactical consequence.","note":"Roderic records the operational cost of conserving readiness; no battle result is assigned.","follow_up":"Future officers can see why the cavalry was withheld and what remained unverified."},
				{"id":"roderic_request_recheck","label":"Request a Later Veterinary and Tack Recheck","counterparty":"Banner horsemasters","obligation":"Set a reinspection condition without assuming that every animal will recover on schedule.","note":"Roderic requests a later condition recheck; no recovery or remount is guaranteed.","follow_up":"Readiness remains provisional until the next actual inspection."}
			]
		]
	},
	"benedict_crownhall":{
		"name":"Master Benedict Crownhall","first_day":182,"stage_days":[182,188,194],
		"locations":["blackthorne_keep","blackthorne_keep","blackthorne_keep"],
		"titles":[
			"THE NAME PAID TWICE · THE FIRST WEIGHING",
			"THE NAME PAID TWICE · THE MISSING RECEIPT",
			"THE NAME PAID TWICE · THE HONEST BALANCE"
		],
		"bodies":[
			"At Blackthorne Keep, Benedict Crownhall finds one soldier's name in two account columns: a Banner wage entry and a family-compact support entry appear to overlap. The discrepancy is real; fraud is not established. An authorization, a disbursement, a receipt and money actually received are different facts. Benedict verifies individual Banner payments; Ysabet Marlowe controls treasury allocation. The annual 36,000–46,000 SM estimate covers the whole 1,000-member Banner establishment and is not a second fund Benedict may spend.",
			"The first receipt is incomplete. A clerk remembers the transfer; the receiving household remembers less than the clerk expects. Benedict must keep the payroll, family compact, casualty compensation and supply accounts distinct. Harlan Wycliffe can explain supply expenditure, but his wagon and fodder records cannot certify a wage payment. A correct ledger may still be an incomplete account of a family's immediate need.",
			"Ysabet requests a final reconciliation. Benedict can report a verified payment, an unresolved receipt or a documented arrear for the proper authority to consider. He cannot create a treasury reserve, silently borrow from another account or decide the family's entitlement by himself. The outcome remains an accounting position, not a criminal finding."
		],
		"choices":[
			[
				{"id":"benedict_compare_ledgers","label":"Compare the Payroll and Family-Compact Entries","counterparty":"Ysabet Marlowe's treasury office","obligation":"Keep wage, family support and compensation categories separate while matching dates and amounts.","note":"Benedict opens a cross-ledger comparison; no amount or payment is invented.","follow_up":"The next review must trace the actual receipt rather than infer delivery from authorization."},
				{"id":"benedict_hold_entry","label":"Hold the Duplicate Entry as Unverified","counterparty":"Banner payroll clerks","obligation":"Preserve the disputed entry and do not accuse the soldier or clerk without evidence.","note":"Benedict holds the entry as unverified; no fraud finding is made.","follow_up":"The receipt and handover chain must be checked independently."},
				{"id":"benedict_request_receipt","label":"Request the Original Receiving Receipt","counterparty":"The receiving household and payment clerk","obligation":"Obtain the original or record that it cannot be located; do not substitute recollection for proof.","note":"Benedict requests the original receipt and records its absence if not produced.","follow_up":"The final account will distinguish a missing receipt from proof that payment never occurred."}
			],
			[
				{"id":"benedict_witness_statements","label":"Take Separate Statements From Clerk and Recipient","counterparty":"Banner payroll clerk and receiving household","obligation":"Record what each person personally observed before comparing recollections.","note":"Benedict records separate statements; neither recollection is treated as a receipt.","follow_up":"The final reconciliation must preserve any remaining difference between the accounts."},
				{"id":"benedict_search_counterfoil","label":"Search the Retained Counterfoil and Seal Register","counterparty":"Keep accounts archive","obligation":"Compare surviving counterfoils and custody marks without recreating a missing original.","note":"Benedict checks the retained counterfoil and seal register; provenance remains explicit.","follow_up":"The final account will state whether the copy supports receipt or only authorization."},
				{"id":"benedict_mark_arrear","label":"Record an Arrear Pending Proper Authorization","counterparty":"Ysabet Marlowe's treasury office","obligation":"Record the possible unpaid obligation without disbursing money outside the Treasurer's authority.","note":"Benedict records the possible arrear for Ysabet's decision; no funds are released.","follow_up":"The final report must separate a pending obligation from an authorized payment."}
			],
			[
				{"id":"benedict_submit_verified","label":"Submit the Verified Portion and Keep the Remainder Open","counterparty":"Ysabet Marlowe","obligation":"Report only the verified entry and leave unresolved receipt or arrear questions visible.","note":"Benedict submits a bounded reconciliation to Ysabet; he does not authorize treasury expenditure.","follow_up":"The Chronicle retains what is verified and what remains outstanding."},
				{"id":"benedict_submit_unresolved","label":"Submit the Unresolved Account Without a Fraud Allegation","counterparty":"Ysabet Marlowe and Banner command","obligation":"Preserve the discrepancy and avoid assigning guilt unsupported by the records.","note":"Benedict submits the unresolved account without alleging fraud or assigning guilt.","follow_up":"Any later payment decision must pass through the existing treasury authority."},
				{"id":"benedict_protect_household","label":"Record the Household's Immediate Need Separately","counterparty":"The family-compact clerk","obligation":"Keep the human need visible without converting it into a self-authorized payment.","note":"Benedict records the household's immediate need separately from the verified payroll position.","follow_up":"The record remembers the cost of delay without manufacturing an entitlement or disbursement."}
			]
		]
	},
	"oswin_fletcher":{
		"name":"Ser Oswin Fletcher","first_day":189,"stage_days":[189,195,201],
		"locations":["blackthorne_keep","wolfcross","blackthorne_keep"],
		"titles":[
			"THE STRAIGHT WOOD IS NOT READY · THE SHAFT",
			"THE STRAIGHT WOOD IS NOT READY · THE FOREST",
			"THE STRAIGHT WOOD IS NOT READY · THE ISSUE RETURN"
		],
		"bodies":[
			"At Blackthorne Keep, Oswin Fletcher samples a newly returned arrow rack. Several shafts look straight until rolled against a known edge; fletching and head fit vary between batches. The Banner's replenishment targets remain 120 service bows, 24 reserve bows, 18,000 prepared arrows and 6,000 spare shafts, with 120 archer billets inside the 1,000 sworn members. Targets are not a claim that every item is currently serviceable. Oswin cannot turn an untested rack into ready ammunition by signing its count.",
			"At Wolfcross, foresters and fletchers describe the limits of suitable timber. Straight shafts require selection, drying, shaping and inspection; a tree cut today is not a finished arrow tomorrow. Oswin must balance immediate issue, repair and future supply without claiming the forest is an unlimited store. The makers are not required to agree with his first rejection, and their disagreement does not prove negligence.",
			"Back at the Keep, Oswin prepares the issue return. It distinguishes serviceable bows, reserve bows, prepared arrows, spare shafts, repaired material and stock still awaiting inspection. He may preserve the reserve, issue only tested batches or ask for a slower replacement cycle. The player does not gain ammunition through the report; no siege volley or battle outcome is decided."
		],
		"choices":[
			[
				{"id":"oswin_sample_batch","label":"Sample the Batch Before Any Serviceability Mark","counterparty":"Banner fletchers and armoury clerk","obligation":"Keep tested, rejected and uninspected arrows in separate counts.","note":"Oswin samples the arrow batch; no ammunition is added or issued by the story choice.","follow_up":"The forest review must identify the material and work needed for rejected shafts."},
				{"id":"oswin_preserve_reserve","label":"Keep the Reserve Bows Out of Routine Issue","counterparty":"Banner archery stores","obligation":"Preserve the distinction between service bows and reserve bows in the register.","note":"Oswin keeps reserve bows distinct from routine issue; inventory is unchanged.","follow_up":"The final return will state whether reserve equipment was protected or committed."},
				{"id":"oswin_issue_tested","label":"Issue Only the Arrows That Pass Inspection","counterparty":"Banner archers","obligation":"Do not treat an unchecked batch as serviceable merely to meet the paper target.","note":"Oswin restricts issue to inspected stock; no stock total changes.","follow_up":"The remaining target gap must remain visible in the final return."}
			],
			[
				{"id":"oswin_select_sustainable","label":"Use the Sustainable Timber Selection","counterparty":"Crowglass Forest fletchers","obligation":"Record what suitable wood can be selected without assuming instant replacement stock.","note":"Oswin records the sustainable timber selection; no forest yield or arrow stock is created.","follow_up":"The final return must keep timber selection separate from completed shafts."},
				{"id":"oswin_extend_drying","label":"Allow the Proper Drying and Straightening Time","counterparty":"Crowglass Forest fletchers","obligation":"Keep unfinished shafts outside the prepared-arrow count.","note":"Oswin preserves the preparation time; no finished ammunition is added.","follow_up":"The final return will record the delay rather than hide it in the target total."},
				{"id":"oswin_record_rejection","label":"Record the Rejected Batch and Its Defect","counterparty":"Banner armoury clerk","obligation":"Describe the actual defect and retain the rejected material for review or repair.","note":"Oswin records the rejected batch and its stated defect without accusing its maker.","follow_up":"The final report will distinguish rejection from loss or proven sabotage."}
			],
			[
				{"id":"oswin_sign_tested","label":"Sign the Tested-Stock Return Only","counterparty":"Black Banner quartermaster","obligation":"Certify only the equipment that passed inspection and identify the remainder as pending.","note":"Oswin signs a tested-stock return; the 18,000-arrow target is not falsely certified.","follow_up":"The Chronicle preserves the gap between target and inspected readiness."},
				{"id":"oswin_recommend_repair","label":"Recommend Repair Before Replacement Where Sound","counterparty":"Banner armoury and fletchers","obligation":"Repair only shafts and components that pass the relevant inspection; do not count them early.","note":"Oswin recommends bounded repair; no additional stock is booked before completion.","follow_up":"A repaired item enters the serviceable count only after actual inspection."},
				{"id":"oswin_preserve_reserve_report","label":"Protect the Reserve and Report the Readiness Limit","counterparty":"Aldwin Crowe's field command","obligation":"Transmit the actual serviceable count without guaranteeing a volley or siege outcome.","note":"Oswin reports the readiness limitation to field command; no deployment or battle result is set.","follow_up":"Field deployment remains with Aldwin and depends on the real campaign situation."}
			]
		]
	},
	"brynn_calder":{
		"name":"Ser Brynn Calder","first_day":196,"stage_days":[196,202,208],
		"locations":["blackthorne_keep","frostgate","greybridge"],
		"titles":[
			"WHEN THE RAVEN IS NOT SEEN · THE REPAIRED SEAM",
			"WHEN THE RAVEN IS NOT SEEN · THE SIGNAL",
			"WHEN THE RAVEN IS NOT SEEN · THE BEARER"
		],
		"bodies":[
			"At Blackthorne Keep, Brynn Calder inspects the Crowned Raven standard before a field-signalling review. The cloth carries old stitches beneath new repairs. He raised it at twenty-one and held it wounded through the Red Thaw; the memory belongs to him, not to a public claim that the standard guarantees survival. The banner is a rally point and a practical signal. It does not make its bearer a field commander and it cannot protect soldiers by symbolism alone.",
			"At Frostgate, the standard is tested against the actual sightlines of the approach. A pole visible from one rise disappears behind stone from another; wet cloth pulls differently in crosswind. Officers must distinguish a signal they can see from one they merely expect to be there. Brynn can recommend how the standard is carried and protected, but movement orders remain with the responsible field commander.",
			"At Greybridge, Brynn's report is reviewed against the bridge approach and the signal positions. He can display, shelter or relocate the standard under the relevant command instruction. None of those choices guarantees that troops will rally or that a formation will hold. The point is to preserve reliable signals without turning a veteran into a theatrical target."
		],
		"choices":[
			[
				{"id":"brynn_repair_record","label":"Record the Repairs and Preserve the Older Stitching","counterparty":"Black Banner standard keeper","obligation":"Document repairs without changing the standard's custody or making it a new relic or office.","note":"Brynn records the standard's repair condition; no new standard or office is created.","follow_up":"The Frostgate review must test visibility with the repaired cloth as it actually hangs."},
				{"id":"brynn_keep_visible","label":"Keep the Standard Visible During the Review","counterparty":"Black Banner field-signallers","obligation":"Record the sightline and exposure costs of visibility without ordering a combat movement.","note":"Brynn keeps the standard visible for the controlled review; no field deployment is ordered.","follow_up":"The next test must identify where the standard is visible and where terrain hides it."},
				{"id":"brynn_check_custody","label":"Verify Pole, Cloth and Custody Before Movement","counterparty":"Black Banner standard guard","obligation":"Keep the standard's handling and repair record intact before any movement instruction.","note":"Brynn verifies the standard's custody and physical condition; no unit is reassigned.","follow_up":"The next review must separate custody from the field commander's signal plan."}
			],
			[
				{"id":"brynn_map_sightlines","label":"Map the Actual Sightlines From Both Approaches","counterparty":"Frostgate signal officers","obligation":"Record observed visibility and obstruction without inventing a route or signal network.","note":"Brynn records the observed sightlines; no new route or signal station is created.","follow_up":"The Greybridge report must distinguish the standard's visibility from a guarantee of reception."},
				{"id":"brynn_lower_when_exposed","label":"Recommend Shelter When Visibility Becomes Needless Exposure","counterparty":"Responsible field commander","obligation":"Submit a recommendation; leave tactical movement authority with the commander.","note":"Brynn recommends sheltering the standard when exposure serves no signalling purpose; no casualty or battle is created.","follow_up":"The final report must state the reason for sheltering rather than call it retreat."},
				{"id":"brynn_use_alternate_signal","label":"Record the Existing Alternate Signal Procedure","counterparty":"Frostgate signal officers","obligation":"Use only signals already authorized and understood by the formation.","note":"Brynn records the existing alternate procedure; he creates no new signal code or command.","follow_up":"The final review must not confuse a known alternate with an improvised guarantee."}
			],
			[
				{"id":"brynn_standard_as_signal","label":"Retain the Standard as a Practical Rally Signal","counterparty":"Black Banner field command","obligation":"Keep its signal role explicit and leave tactical orders to the commander.","note":"Brynn records the standard's practical signalling role; no morale or unit-strength score changes.","follow_up":"The standard remains a tool of coordination, not a promise of victory."},
				{"id":"brynn_shelter_standard","label":"Shelter the Cloth When It Serves No Signal","counterparty":"Black Banner standard guard","obligation":"Preserve the standard without exposing its bearer for spectacle.","note":"Brynn records a bounded sheltering practice; no battle result is assigned.","follow_up":"The Chronicle preserves the choice to protect the bearer and the standard."},
				{"id":"brynn_report_limits","label":"Report the Signal Limits to Field Command","counterparty":"Aldwin Crowe's field command","obligation":"Transmit the measured visibility limits without issuing formation orders.","note":"Brynn sends the signal limitations to Aldwin; field command remains with Aldwin.","follow_up":"A later deployment must account for terrain and visibility rather than rely on legend."}
			]
		]
	},
	"hadran_keld":{
		"name":"Hadran Keld","first_day":203,"stage_days":[203,209,215],
		"locations":["rimegard","rimegard","rimegard"],
		"titles":[
			"THE ORDER THAT CANNOT CROSS · THE SEALED COMMAND",
			"THE ORDER THAT CANNOT CROSS · THE READINESS RETURN",
			"THE ORDER THAT CANNOT CROSS · THE FRONTIER LINE"
		],
		"bodies":[
			"At Rimegard, Hadran Keld receives a royal order requiring northern readiness. It authorizes preparation but does not name a right to enter the protected Garamov Domain. Hadran commands King Rovan III's conventional Garam Imperial Army, approximately 26,000–32,000 standing personnel; the larger crisis muster takes six to ten weeks and is not immediately deployable. The 1,000-member Black Banner and 700 Domain security personnel are separate establishments. Rovan's order is not Eldar's express permission.",
			"The readiness return reveals that different formations are committed to different duties. A roster does not mean every man can move at once; transport, winter stores, relief and the six-to-ten-week muster timetable remain binding. Hadran's brother Torvan is a champion with his own office, not a substitute for imperial command or a messenger who can grant Domain access. The army must plan without assuming that a legal boundary has disappeared.",
			"Hadran must answer the Crown with an exact statement of mission, route, duration, troops requested, supply burden and withdrawal condition. He may recommend a longer route that stays outside the Domain, request Eldar's express authorization for a bounded entry, or preserve readiness without movement. No choice changes the First Garamov Compact, moves troops, grants access or determines Rovan's political response."
		],
		"choices":[
			[
				{"id":"hadran_request_scope","label":"Request a Mission-Specific Authorization Through the Proper Channel","counterparty":"King Rovan III and Eldar Garamov's respective offices","obligation":"Name purpose, force, route, duration and withdrawal conditions; do not treat the royal order as consent.","note":"Hadran requests mission-specific authorization; no Domain entry is granted or executed.","follow_up":"The readiness plan must remain conditional until express permission and scope are actually received."},
				{"id":"hadran_prepare_outside","label":"Prepare Only Outside the Protected Frontier","counterparty":"Garam Imperial Army staff","obligation":"Keep preparations within existing imperial authority and avoid treating readiness as entry.","note":"Hadran limits preparation to the lawful side of the frontier; no units or supply are added.","follow_up":"The final return must distinguish readiness from deployment and must not imply entry."},
				{"id":"hadran_seek_legal_read","label":"Request a Written Compact and Jurisdiction Reading","counterparty":"Garam Crown legal office","obligation":"Clarify the existing permission requirement before issuing a movement instruction.","note":"Hadran requests a written legal reading; the Compact is not amended or reinterpreted by this choice.","follow_up":"Any later movement remains subject to the existing Compact and express authorization."}
			],
			[
				{"id":"hadran_audit_units","label":"Audit Which Formations Are Actually Deployable","counterparty":"Garam Imperial Army quartermasters","obligation":"Separate standing totals, committed units, relief rotations and the longer crisis muster.","note":"Hadran audits deployability; no muster is called and no unit total changes.","follow_up":"The final report must state what can move and what remains committed or unavailable."},
				{"id":"hadran_preserve_watch","label":"Preserve the Existing Northern Watch","counterparty":"Rimegard frontier command","obligation":"Keep local readiness intact and state the opportunity cost of retaining the watch.","note":"Hadran preserves the existing watch; no new garrison or troop formation is created.","follow_up":"The final order cannot describe the watch as an expeditionary reserve."},
				{"id":"hadran_stage_long_route","label":"Plan the Longer Route Outside the Domain","counterparty":"Garam Imperial Army engineers","obligation":"Assess time, stores and road conditions without creating or assuming a new route.","note":"Hadran requests assessment of the longer lawful route; no route is added or marched.","follow_up":"The final decision must compare actual distance and supply burden, not claim the journey is free."}
			],
			[
				{"id":"hadran_sign_readiness","label":"Sign the Qualified Readiness Return","counterparty":"King Rovan III","obligation":"Report deployability, legal boundary and unresolved permission separately.","note":"Hadran signs a qualified readiness return; no order to enter the Domain is issued.","follow_up":"Readiness remains a military fact, not a legal right of entry."},
				{"id":"hadran_request_permission","label":"Transmit the Exact Entry Request and Await Consent","counterparty":"Eldar Garamov's office","obligation":"Seek express permission with defined mission scope; no silence or royal order counts as consent.","note":"Hadran transmits a bounded request; entry remains unauthorized unless expressly granted.","follow_up":"The final record leaves Eldar's response open and preserves the Compact."},
				{"id":"hadran_keep_boundary","label":"Maintain the Frontier Boundary and Record the Cost","counterparty":"Garam Crown and Domain records offices","obligation":"Record the delay and keep the Imperial Army outside the Domain absent permission.","note":"Hadran maintains the existing boundary; no treaty, force or sovereignty changes.","follow_up":"The record credits lawful restraint without pretending the military problem is solved."}
			]
		]
	},
	"haldor_skarn":{
		"name":"Jarl Haldor Skarn","first_day":210,"stage_days":[210,216,222],
		"locations":["seawolf_cove","seawolf_cove","seawolf_cove"],
		"titles":[
			"THE HARBOUR THAT REMAINS OPEN · THE TIDE WINDOW",
			"THE HARBOUR THAT REMAINS OPEN · THE DELEGATED INSPECTION",
			"THE HARBOUR THAT REMAINS OPEN · THE AUTHORITY THAT REMAINS"
		],
		"bodies":[
			"At Sea-Wolf Cove, a damaged working vessel requests shelter as the tide begins to turn. One berth remains available, but quay repairs narrow the safe working space and local traffic still needs access. Haldor Skarn's joint pain and stiffness are worse after a cold rest; today the harbour steps require more time. His authority remains that of the local Jarl under the Articles of the Sea. He does not command the village garrison or an independent fleet. The existing pre-campaign scene about the chair moved three inches is not repeated: this decision concerns a live berth and the boundary between inspection, acceptance and allocation.",
			"The harbour officer has inspected the vessel from the water and reports a frayed mooring line, an uncertain load and a repair plank that has not been replaced. Haldor can delegate a physical inspection if the Articles allow it; that does not automatically delegate acceptance, hearing or berth-order authority. His symptoms vary, the physician can describe what is observed, and neither pain nor accommodation decides the legal question. A delay can cost the vessel a safe tide window; accepting it can burden the working berth and repair crew.",
			"The final decision requires Haldor to name exactly which task is delegated, which authority remains with the Jarl and what the officer must report back. He can accept only a verified inspection, delay the berth decision within the tide limit, or refer a disputed question through the existing Articles. No successor is appointed, no jurisdiction expands, no harbour capacity is invented and no medical cure or decline is implied."
		],
		"choices":[
			[
				{"id":"haldor_hold_berth","label":"Hold the Berth Pending a Load and Mooring Inspection","counterparty":"Sea-Wolf Cove harbour officer","obligation":"Keep the berth decision provisional until the vessel's observed condition and intended load are recorded.","note":"Haldor holds the berth decision pending inspection; no berth capacity or fleet is created.","follow_up":"The next stage must distinguish what the officer inspected from what the Jarl may accept."},
				{"id":"haldor_inspect_hull","label":"Order a Bounded Inspection From the Water","counterparty":"Sea-Wolf Cove harbour officer","obligation":"Record observed hull, mooring and load details without transferring berth-order authority.","note":"Haldor orders a bounded physical inspection; the Jarl retains the decision reserved by the Articles.","follow_up":"The report will be evidence for the berth decision, not an automatic acceptance."},
				{"id":"haldor_hearing_first","label":"Refer the Disputed Berth Claim Under the Existing Articles","counterparty":"Sea-Wolf Cove Articles clerk","obligation":"Use the existing local procedure and do not create a new harbour jurisdiction.","note":"Haldor refers the disputed claim through the existing Articles; no new rule is created.","follow_up":"The next stage must keep local custom and imperial maritime law distinct."}
			],
			[
				{"id":"haldor_delegate_inspection","label":"Delegate Inspection Only, With a Named Return","counterparty":"Named harbour officer","obligation":"Permit observation and reporting only; acceptance and berth order remain with the authority named by the Articles.","note":"Haldor delegates the physical inspection only; no hearing or berth-order authority is transferred.","follow_up":"The final stage must state who may accept the vessel and which clause governs the berth."},
				{"id":"haldor_retain_inspection","label":"Inspect the Available Record Personally and Delay the Walk","counterparty":"Sea-Wolf Cove harbour clerk","obligation":"Use the existing report and adapt the hearing route without claiming a physical inspection occurred.","note":"Haldor reviews the available record personally and adjusts the schedule; no medical or legal status changes.","follow_up":"The final decision must state that a report is not the same as personal inspection."},
				{"id":"haldor_request_articles_copy","label":"Read the Relevant Articles Before Delegating Further","counterparty":"Sea-Wolf Cove Articles clerk","obligation":"Identify the authority for each separate task before any wider delegation is considered.","note":"Haldor requests the relevant Articles text; no new authority is inferred.","follow_up":"The final stage will separate inspection, acceptance, hearing and berth allocation."}
			],
			[
				{"id":"haldor_accept_inspected","label":"Accept Only What the Inspection Actually Establishes","counterparty":"Sea-Wolf Cove harbour officer","obligation":"Keep the Jarl's acceptance and berth authority within the Articles and the verified report.","note":"Haldor makes a bounded decision from the inspected facts; no harbour capacity is added.","follow_up":"The Cove's record shows a defined task delegated without transferring the office."},
				{"id":"haldor_preserve_hearing","label":"Refer the Remaining Dispute Through the Articles","counterparty":"Sea-Wolf Cove Articles clerk","obligation":"Leave disputed claims to the existing hearing process and preserve the vessel's factual inspection record.","note":"Haldor refers the unresolved dispute through existing law; no verdict or succession is created.","follow_up":"The legal and physical questions remain separately documented."},
				{"id":"haldor_publish_boundary","label":"Publish the Bounded Delegation and Its Limits","counterparty":"Sea-Wolf Cove harbour office","obligation":"State exactly which inspection task was delegated and which decisions stayed with the Jarl or Articles.","note":"Haldor publishes a case-specific delegation record; no standing authority or successor is created.","follow_up":"The harbour can repeat the procedure without pretending the Jarl is always physically present."}
			]
		]
	}
}

static func default_state() -> Dictionary:
	var arcs: Dictionary = {}
	for arc_id: String in ARC_ORDER:
		arcs[arc_id] = {
			"stage": 0, "next_offer_day": int(ARC_DATA[arc_id]["first_day"]),
			"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
			"status": "not_started", "choice_history": [], "obligation_ledger": []
		}
	return {"arcs": arcs}

static func has_pending(state: Dictionary) -> bool:
	var arcs: Dictionary = state.get("arcs", {}) as Dictionary
	for arc_id: String in ARC_ORDER:
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		if int(arc_state.get("pending_stage", -1)) >= 0:
			return true
	return false

static func sanitize_state(raw: Variant, campaign_day: int) -> Dictionary:
	var state: Dictionary = default_state()
	var source_arcs: Dictionary = {}
	if typeof(raw) == TYPE_DICTIONARY:
		var raw_arcs: Variant = (raw as Dictionary).get("arcs", {})
		if typeof(raw_arcs) == TYPE_DICTIONARY:
			source_arcs = raw_arcs as Dictionary
	var arcs: Dictionary = state["arcs"] as Dictionary
	for arc_id: String in ARC_ORDER:
		var data: Dictionary = ARC_DATA[arc_id] as Dictionary
		var arc_state: Dictionary = (arcs[arc_id] as Dictionary).duplicate(true)
		if not source_arcs.has(arc_id):
			if campaign_day >= int(data["first_day"]):
				arc_state["stage"] = 3
				arc_state["next_offer_day"] = campaign_day + 1
				arc_state["status"] = "legacy_migrated_not_retroactive"
			arcs[arc_id] = arc_state
			continue
		var source: Dictionary = source_arcs[arc_id] as Dictionary
		var stage: int = clampi(int(source.get("stage", 0)), 0, 3)
		arc_state["stage"] = stage
		arc_state["next_offer_day"] = maxi(int(data["first_day"]), int(source.get("next_offer_day", int(data["first_day"]))))
		var pending: int = int(source.get("pending_stage", -1))
		arc_state["pending_stage"] = pending if pending == stage and stage < 3 else -1
		arc_state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
		arc_state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
		var saved_status: String = str(source.get("status", "not_started"))
		arc_state["status"] = saved_status if saved_status in ["not_started", "in_progress", "complete", "legacy_migrated_not_retroactive"] else "not_started"
		var history: Array = []
		var seen: Dictionary = {}
		var raw_history: Variant = source.get("choice_history", [])
		if typeof(raw_history) == TYPE_ARRAY:
			for entry_v: Variant in raw_history:
				if typeof(entry_v) != TYPE_DICTIONARY:
					continue
				var entry: Dictionary = entry_v as Dictionary
				var event_stage: int = int(entry.get("stage", -1))
				var event_day: int = int(entry.get("day", 0))
				var choice_id: String = str(entry.get("choice_id", ""))
				if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
					continue
				if seen.has(event_stage):
					continue
				var valid: bool = false
				for option: Dictionary in data["choices"][event_stage] as Array:
					if str(option["id"]) == choice_id:
						valid = true
						break
				if not valid:
					continue
				seen[event_stage] = true
				history.append({
					"stage": event_stage, "day": event_day, "choice_id": choice_id,
					"follow_up": str(entry.get("follow_up", "" )).substr(0, 360)
				})
		history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a["stage"]) < int(b["stage"]))
		arc_state["choice_history"] = history.slice(maxi(0, history.size() - 3), history.size())
		var obligations: Array = []
		var raw_obligations: Variant = source.get("obligation_ledger", [])
		if typeof(raw_obligations) == TYPE_ARRAY:
			for obligation_v: Variant in raw_obligations:
				if typeof(obligation_v) != TYPE_DICTIONARY:
					continue
				var item: Dictionary = obligation_v as Dictionary
				var day: int = int(item.get("day", 0))
				var counterparty: String = str(item.get("counterparty", "")).strip_edges()
				var obligation: String = str(item.get("obligation", "")).strip_edges()
				if day < 1 or day > campaign_day or counterparty.is_empty() or obligation.is_empty():
					continue
				obligations.append({"day": day, "counterparty": counterparty.substr(0, 120), "obligation": obligation.substr(0, 360)})
		arc_state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - 3), obligations.size())
		arcs[arc_id] = arc_state
	state["arcs"] = arcs
	return state

static func active_arc_id(state: Dictionary) -> String:
	var arcs: Dictionary = state.get("arcs", {}) as Dictionary
	for arc_id: String in ARC_ORDER:
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		if int(arc_state.get("stage", 0)) < 3:
			return arc_id
	return ""

static func build_dispatch(state: Dictionary, campaign_day: int, location_id: String) -> Dictionary:
	if has_pending(state):
		return {}
	var arc_id: String = active_arc_id(state)
	if arc_id.is_empty():
		return {}
	var data: Dictionary = ARC_DATA[arc_id] as Dictionary
	var arcs: Dictionary = state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
	var stage: int = int(arc_state.get("stage", 0))
	if campaign_day < int(data["stage_days"][stage]):
		return {}
	if campaign_day < int(arc_state.get("next_offer_day", data["first_day"])):
		return {}
	if location_id != str(data["locations"][stage]):
		return {}
	var body: String = str(data["bodies"][stage])
	var history: Array = arc_state.get("choice_history", []) as Array
	if stage > 0 and not history.is_empty():
		var previous: Dictionary = history.back() as Dictionary
		var branch_note: String = str(previous.get("follow_up", "")).strip_edges()
		if not branch_note.is_empty():
			body += "\n\nYour previous instruction remains on the record: " + branch_note
	var choices: Array = []
	for option_v: Variant in data["choices"][stage] as Array:
		var option: Dictionary = option_v as Dictionary
		choices.append({
			"label": str(option["label"]),
			"featured_story_arc_id": arc_id,
			"featured_story_stage": stage,
			"featured_story_choice_id": str(option["id"]),
			"featured_story_counterparty": str(option["counterparty"]),
			"featured_story_obligation": str(option["obligation"]),
			"featured_story_follow_up": str(option["follow_up"]),
			"note": str(option["note"])
		})
	return {
		"id": "featured_story_%s_%02d" % [arc_id, stage],
		"title": str(data["titles"][stage]),
		"subtitle": "Campaign Day %d · %s · %s" % [campaign_day, str(data["name"]), str(data["locations"][stage])],
		"body": body,
		"choices": choices,
		"featured_story_arc_id": arc_id,
		"featured_story_stage": stage
	}

static func mark_offered(state: Dictionary, dispatch: Dictionary, campaign_day: int) -> void:
	var arc_id: String = str(dispatch.get("featured_story_arc_id", ""))
	var arcs: Dictionary = state.get("arcs", {}) as Dictionary
	if not arcs.has(arc_id):
		return
	var arc_state: Dictionary = arcs[arc_id] as Dictionary
	var stage: int = int(dispatch.get("featured_story_stage", -1))
	if stage != int(arc_state.get("stage", -2)):
		return
	arc_state["pending_stage"] = stage
	arc_state["last_offer_day"] = campaign_day
	arc_state["status"] = "in_progress"
	arcs[arc_id] = arc_state
	state["arcs"] = arcs

static func can_resolve(choice: Dictionary, state: Dictionary, campaign_day: int, location_id: String) -> bool:
	var arc_id: String = str(choice.get("featured_story_arc_id", ""))
	if not ARC_DATA.has(arc_id):
		return false
	var arc_state: Dictionary = (state.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary
	var stage: int = int(choice.get("featured_story_stage", -1))
	if stage < 0 or stage >= 3:
		return false
	if arc_id != active_arc_id(state) or stage != int(arc_state.get("stage", -2)) or stage != int(arc_state.get("pending_stage", -1)):
		return false
	var data: Dictionary = ARC_DATA[arc_id] as Dictionary
	if campaign_day < int(data["stage_days"][stage]) or location_id != str(data["locations"][stage]):
		return false
	var choice_id: String = str(choice.get("featured_story_choice_id", ""))
	var expected: Dictionary = {}
	for option_v: Variant in data["choices"][stage] as Array:
		var option: Dictionary = option_v as Dictionary
		if str(option["id"]) == choice_id:
			expected = option
			break
	if expected.is_empty():
		return false
	var permitted: Array[String] = [
		"label", "featured_story_arc_id", "featured_story_stage", "featured_story_choice_id",
		"featured_story_counterparty", "featured_story_obligation", "featured_story_follow_up", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted.has(str(key_v)):
			return false
	return (
		str(choice.get("label", "")) == str(expected["label"])
		and str(choice.get("featured_story_counterparty", "")) == str(expected["counterparty"])
		and str(choice.get("featured_story_obligation", "")) == str(expected["obligation"])
		and str(choice.get("featured_story_follow_up", "")) == str(expected["follow_up"])
		and str(choice.get("note", "")) == str(expected["note"])
	)

static func resolve(state: Dictionary, choice: Dictionary, campaign_day: int, location_id: String) -> bool:
	if not can_resolve(choice, state, campaign_day, location_id):
		return false
	var arc_id: String = str(choice["featured_story_arc_id"])
	var stage: int = int(choice["featured_story_stage"])
	var arcs: Dictionary = state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs[arc_id] as Dictionary
	var history: Array = arc_state.get("choice_history", []) as Array
	history.append({
		"stage": stage, "day": campaign_day,
		"choice_id": str(choice["featured_story_choice_id"]),
		"follow_up": str(choice["featured_story_follow_up"])
	})
	arc_state["choice_history"] = history.slice(maxi(0, history.size() - 3), history.size())
	var obligations: Array = arc_state.get("obligation_ledger", []) as Array
	obligations.append({
		"day": campaign_day,
		"counterparty": str(choice["featured_story_counterparty"]),
		"obligation": str(choice["featured_story_obligation"])
	})
	arc_state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - 3), obligations.size())
	arc_state["last_resolved_day"] = campaign_day
	arc_state["stage"] = stage + 1
	arc_state["pending_stage"] = -1
	if stage + 1 >= 3:
		arc_state["status"] = "complete"
		arc_state["next_offer_day"] = campaign_day + 1
	else:
		arc_state["next_offer_day"] = maxi(int((ARC_DATA[arc_id] as Dictionary)["stage_days"][stage + 1]), campaign_day + (7 if arc_id == "severan_korr" else 6))
	arcs[arc_id] = arc_state
	state["arcs"] = arcs
	return true

static func get_arc_state(state: Dictionary, arc_id: String) -> Dictionary:
	return ((state.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary).duplicate(true)
