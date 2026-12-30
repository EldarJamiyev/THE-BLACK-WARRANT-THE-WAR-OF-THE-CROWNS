extends RefCounted
## ten_char_catalog_a — Extracted stage catalog slice for _ten_character_story_stage_data.

static func stage_data(cs: Node, arc_id: String, stage: int) -> Dictionary:
	match arc_id:
		"torvan_keld":
			match stage:
				0:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE AXLE IN THE DRIFT",
						"body": "At Rimegard, Torvan Keld receives a genuine royal movement order whose route is marked open. The last inspection was made by individual riders. A loaded wagon now stands with its front wheel buried in a wind-packed drift. Torvan must distinguish rider, pack-animal and wagon passage. His authority is to report frontier conditions, not rewrite King Rovan III's order or command the Garam Imperial Army. No enemy action or sabotage is established.",
						"choices": [
							cs._ten_character_story_choice("torvan_rider_only", "Certify Rider Passage Only; Hold the Wagon Column", 0, "Rimegard frontier watch", "Record the inspected load class; wagon capacity remains unverified.", "Torvan recorded rider passage only; wagon movement remains unverified."),
							cs._ten_character_story_choice("torvan_second_inspection", "Request a Second Inspection by the Intended Wagon Load", 0, "Frontier road inspectors", "Inspect the intended load, axle width, drift and descent before issuing a movement assessment.", "Torvan requested a load-specific inspection; the royal order remains genuine."),
							cs._ten_character_story_choice("torvan_accept_order", "Accept the Existing Order Without Qualification", 0, "Rimegard movement office", "Proceed under the existing order and preserve the earlier rider inspection as the supplied basis.", "Torvan accepted the order on the evidence provided; the load-capacity risk remains recorded.")
						]
					}
				1:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE SECOND MEASURE",
						"body": "A wind shift has changed the drift profile. If Torvan restricted the wagon movement, a new inspection now matters; if he accepted the order, the report still cannot be hidden. One safe passage does not guarantee the next convoy. The report must name what was actually checked.",
						"choices": [
							cs._ten_character_story_choice("torvan_stage_pack_load", "Release Only the Inspected Pack Loads", 0, "Frontier transport officer", "Keep wagon traffic held and record the separate capacity of the inspected pack movement.", "Torvan limited movement to inspected pack loads; wagon capacity remains distinct."),
							cs._ten_character_story_choice("torvan_wait_weather", "Wait for the Drift and Descent to Be Rechecked", 0, "Frontier road inspectors", "Recheck after the weather change; yesterday's observation is not current certification.", "Torvan ordered a fresh inspection; the delay is explicit and no route is presumed open."),
							cs._ten_character_story_choice("torvan_forward_order", "Forward the Royal Order With the Frontier Caveat", 0, "King Rovan III's movement office", "Transmit the order and the capacity note without changing command authority.", "Torvan forwarded the order with its caveat; the Crown retains the decision.")
						]
					}
				2:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE REPORT THAT REMAINS",
						"body": "Rovan's office requests a final frontier account. The road has not become a political symbol merely because the report is inconvenient. Torvan must state what was inspected, what was accepted and what remains unknown. His Winter of Empty Hearths reputation cannot substitute for present measurement.",
						"choices": [
							cs._ten_character_story_choice("torvan_sign_limited", "Sign the Limited, Load-Specific Report", 0, "King Rovan III's frontier record", "Keep rider, pack and wagon findings distinct; leave uninspected capacity unknown.", "Torvan signed a limited report; reputation was not substituted for inspection."),
							cs._ten_character_story_choice("torvan_recommend_delay", "Recommend a Temporary Wagon Delay", 0, "Rimegard transport office", "Recommend delay for heavy wagons while retaining any separately verified passage.", "Torvan recommended a bounded wagon delay; the recommendation does not rewrite the royal order."),
							cs._ten_character_story_choice("torvan_keep_open", "Preserve the Original Open Mark With Its Caveat", 0, "Rimegard frontier archive", "Keep the original classification and attach the named inspection basis.", "Torvan preserved the original mark and qualification; no certainty was manufactured.")
						]
					}
		"alistair_penrose":
			match stage:
				0:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · THE LAST LINE",
						"body": "A sealed instrument reaches Blackthorne Keep. Alistair Penrose recognizes the seal and issuing hand. The text authorizes a named envoy, a stated purpose and a bounded passage. The bearer claims that the instrument covers an unlisted entourage and a longer stay. The seal authenticates the instrument; it does not enlarge its written terms. Serella retains dynastic interpretation, Lucien political negotiation and Alistair formal authentication.",
						"choices": [
							cs._ten_character_story_choice("alistair_named_scope", "Register Only the Named Envoy and Purpose", 0, "Keep Chancery", "Record the named beneficiary, purpose, crossing and duration exactly as written.", "Alistair registered only the named envoy; the entourage was not admitted by inference."),
							cs._ten_character_story_choice("alistair_copy_check", "Fund a Witnessed Copy and Seal Comparison (−12 SM)", -12, "Keep Chancery and issuing registry", "Compare original, retained copy and seal custody; no new permission is granted.", "Alistair funded a witnessed comparison (−12 SM); scope remains bounded by the instrument."),
							cs._ten_character_story_choice("alistair_return", "Return the Instrument for Express Written Authority", 0, "Issuing chancery", "Request a corrected instrument naming each intended entrant and duration.", "Alistair returned the instrument for express authority; no forgery finding was made.")
						]
					}
				1:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · THE SECOND COPY",
						"body": "The comparison is returned. A genuine seal and faithful copy answer questions about provenance, not whether the issuer intended a wider party. One witness recalls the audience; another remembers only the signed wording. Alistair cannot ask Serella to turn ambiguity into genealogy or Lucien to turn negotiation into authorization.",
						"choices": [
							cs._ten_character_story_choice("alistair_originals", "Keep the Original and Copy Side by Side", 0, "House archive", "Preserve both instruments and witness list without replacing the original.", "Alistair preserved original and copy together; neither witness was silently preferred."),
							cs._ten_character_story_choice("alistair_request_witness", "Request Separate Statements From Each Witness", 0, "Chancery witness clerk", "Record what each witness personally observed before comparing accounts.", "Alistair requested separate witness statements; neither speaks for the other."),
							cs._ten_character_story_choice("alistair_send_back", "Seek a Corrected Instrument Before Wider Admission", 0, "Issuing chancery", "Keep current permission within its written scope while requesting correction.", "Alistair maintained written scope pending correction; intent remains unproven.")
						]
					}
				2:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · WHAT THE HOUSE MAY CERTIFY",
						"body": "Alistair can certify form, copy custody and written scope. He cannot certify what the issuer did not write, decide succession or negotiate a concession. His final note must distinguish authentication from permission.",
						"choices": [
							cs._ten_character_story_choice("alistair_certify_scope", "Certify Authenticity and Written Scope Separately", 0, "House Chancery", "Issue a precise note distinguishing seal authenticity from the number of entrants authorized.", "Alistair certified authenticity and limits separately; the seal was not a door key."),
							cs._ten_character_story_choice("alistair_reserve", "Reserve the Unwritten Question for the Issuer", 0, "Issuing chancery", "Leave the entourage outside the permission until the issuing authority answers.", "Alistair reserved the unwritten scope; no blanket admission or accusation followed."),
							cs._ten_character_story_choice("alistair_corrected", "Accept Only a Corrected, Properly Authorized Instrument", 0, "House Chancery", "Append a later instrument only if it is received and authenticated.", "Alistair required correction before widening permission; no authority was invented.")
						]
					}
		"hugh_fenmere":
			match stage:
				0:
					return {
						"title": "THE WEIGHT OF WET GRAIN · A FULL BIN",
						"body": "Hugh Fenmere inspects an estate return that calls a storehouse full. A sack feels cold and damp near its seam. Its gross weight is real, but moisture does not make it safe dry food. Hugh must distinguish inspected samples from the wider bin, seed from food grain and tenant crops from stock physically held by the Domain. Ysabet audits revenue; Hugh remains responsible for estates and harvests.",
						"choices": [
							cs._ten_character_story_choice("hugh_sample", "Fund a Small, Witnessed Sample and Drying Check (−20 SM)", -20, "Estate storekeeper and grain measurer", "Sample only the opened lot; keep untouched stores unclassified.", "Hugh funded a limited sample and drying check (−20 SM); no wider stock was reclassified."),
							cs._ten_character_story_choice("hugh_hold", "Keep the Lot Provisional and Protect Seed Stocks", 0, "Estate grain keepers", "Separate seed reservations and hold the suspect lot pending inspection.", "Hugh kept the grain provisional and protected seed; no inventory changed."),
							cs._ten_character_story_choice("hugh_issue", "Release Only Separately Inspected Dry Stock", 0, "Estate storekeeper", "Issue no part of the damp lot; use only previously inspected stock with its own receipt.", "Hugh limited issue to inspected dry stock; the damp sample remains unresolved.")
						]
					}
				1:
					return {
						"title": "THE WEIGHT OF WET GRAIN · THE SMALL SAMPLE",
						"body": "The sample result concerns the sacks actually opened. It does not establish the condition of every bin or the cause of dampness. A tenant's rent, the estate's expected yield and the Domain's received reserve remain separate records.",
						"choices": [
							cs._ten_character_story_choice("hugh_lot_disputed", "Mark Only the Sampled Lot for Further Drying", 0, "Estate drying keeper", "Keep the sampled lot out of long-term reserve until rechecked; do not extrapolate.", "Hugh marked only the sampled lot; the wider reserve was not revalued."),
							cs._ten_character_story_choice("hugh_reinspect", "Request a Second Sample From Another Position", 0, "Independent grain measurer", "Compare a second location and preserve both sample records with dates and positions.", "Hugh requested a second sample; no shipment-wide spoilage finding was entered."),
							cs._ten_character_story_choice("hugh_keep_open", "Keep the Reserve Classification Open", 0, "Mistress Ysabet Marlowe", "Report the sample honestly and state that the wider reserve remains unclassified.", "Hugh kept the reserve classification open; no comforting estimate replaced the sample.")
						]
					}
				2:
					return {
						"title": "THE WEIGHT OF WET GRAIN · THE HONEST RESERVE",
						"body": "The account must close its immediate report without pretending that drying has happened or grain has reached Blackthorne. Seed, food and tenant obligations remain separate claims. Hugh can make the report useful even if it is less comforting than the old total.",
						"choices": [
							cs._ten_character_story_choice("hugh_report_sample", "Report the Sample, Its Limits and Outstanding Work", 0, "Ysabet Marlowe and estate roll", "Keep gross weight, sample condition, drying work and accepted receipt separate.", "Hugh reported the sample and its limits; no dry reserve was created by arithmetic."),
							cs._ten_character_story_choice("hugh_seed_first", "Protect Seed and Defer the Unverified Food Claim", 0, "Estate grain keepers", "Keep seed distinct and leave the unverified food claim open.", "Hugh protected seed and deferred the wider food claim; next season remains a separate obligation."),
							cs._ten_character_story_choice("hugh_caveat", "Publish the Provisional Account With an Explicit Caveat", 0, "House Treasury", "Preserve the original return and append the sample note without overwriting figures.", "Hugh published a provisional account with a caveat; the original return remains intact.")
						]
					}
		"edric_stoneward":
			match stage:
				0:
					return {
						"title": "THE WALL THAT MUST BREATHE · POWDER UNDER THE JOINT",
						"body": "Edric Stoneward examines a damp joint in an existing Blackthorne wall. Frost has widened a small crack; a fresh hard surface would look finished without proving that moisture can escape. He must establish the masonry, drainage and previous repair material before choosing a treatment. His 60 engineering and support billets remain inside the 1,000 sworn Banner. He does not take Korvin Varga's Deep Reach work or the Keep's ordinary maintenance office.",
						"choices": [
							cs._ten_character_story_choice("edric_diagnostic", "Fund a Masonry and Drainage Diagnostic (−24 SM)", -24, "Black Banner engineering section", "Pay for a limited inspection of the suspect wall; no repair is claimed.", "Edric funded a masonry and drainage diagnostic (−24 SM); the wall remains under inspection."),
							cs._ten_character_story_choice("edric_brace", "Install a Reversible Temporary Brace", 0, "Existing engineering detachment", "Use existing available support while the diagnosis is pending; no crew is created.", "Edric ordered a temporary brace; the suspect wall remains under inspection."),
							cs._ten_character_story_choice("edric_hold", "Restrict Use of the Suspect Section", 0, "Keep access officer", "Mark the affected section for restricted use until inspection is complete.", "Edric restricted the suspect section; no cosmetic repair was certified.")
						]
					}
				1:
					return {
						"title": "THE WALL THAT MUST BREATHE · THE MATERIAL QUESTION",
						"body": "The follow-up identifies a likely moisture path but does not prove every stone is failing. Edric must distinguish compatible lime work, drainage maintenance and cosmetic patching. Existing engineers can work only with their current tools, material and schedule; an order is not completed construction.",
						"choices": [
							cs._ten_character_story_choice("edric_lime", "Specify Compatible, Breathable Repair Material", 0, "Existing masonry crew", "Specify compatible repair only after the old material is verified; execution remains pending.", "Edric specified a compatible repair after inspection; work is not complete until performed."),
							cs._ten_character_story_choice("edric_drain", "Prioritize the Existing Water Path Before the Surface", 0, "Existing drainage maintenance crew", "Inspect and clear the existing drainage route before closing the joint.", "Edric prioritized drainage inspection; no new route or water allocation was created."),
							cs._ten_character_story_choice("edric_cosmetic", "Accept a Temporary Patch With a Written Limitation", 0, "Keep repair record", "Label the patch temporary and schedule inspection; do not call it permanent.", "Edric accepted only a temporary patch; the structural question remains open.")
						]
					}
				2:
					return {
						"title": "THE WALL THAT MUST BREATHE · THE REPAIR THAT CAN BE SIGNED",
						"body": "The final inspection is limited to the repaired section and work actually observed. Edric cannot turn one repaired joint into a claim that every fortification is sound. Reliability depends on work completed and inspected.",
						"choices": [
							cs._ten_character_story_choice("edric_accept_section", "Accept Only the Inspected Repair Section", 0, "Engineering record", "Close the inspected section and retain remaining wall work as a separate task.", "Edric accepted only the inspected repair; no wider fortification was certified."),
							cs._ten_character_story_choice("edric_restrict", "Keep the Section Restricted Until Final Inspection", 0, "Keep access officer", "Maintain the restriction until the responsible inspection is complete.", "Edric kept the section restricted; no readiness bonus was created."),
							cs._ten_character_story_choice("edric_open_followup", "Submit a Bounded Work Estimate for Treasury Review", 0, "Ysabet Marlowe and engineering record", "Submit an estimate; no treasury debit or completed repair occurs until separately authorized.", "Edric left a bounded work request for review; estimate is not payment or construction.")
						]
					}
		"garrick_morn":
			match stage:
				0:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE WET CUSTODY SHEET",
						"body": "A surrendered prisoner reports an injury after transfer between Banner custody posts. The custody sheet has a time gap; the infirmary note confirms an injury but not its cause or timing. Garrick investigates Banner offences and preserves military evidence. He is not the High Court. Halric Sorne independently decides jurisdiction, admissibility, findings and remedies for matters before his Court.",
						"choices": [
							cs._ten_character_story_choice("garrick_preserve", "Preserve the Original Record and Separate Copies", 0, "Banner evidence custodian", "Secure original custody sheet, copies and medical note with sources and dates; make no finding.", "Garrick preserved the original and separate copies; cause remains unestablished."),
							cs._ten_character_story_choice("garrick_pause", "Temporarily Reassign the Disputed Custody Duty", 0, "Banner custody officer", "Use existing duty assignments to separate the disputed post from the inquiry.", "Garrick separated the disputed custody duty without declaring guilt."),
							cs._ten_character_story_choice("garrick_witness", "Take Separate Witness Statements Before Comparison", 0, "Banner inquiry clerk", "Record each witness's own observation before showing them another account.", "Garrick requested separate statements; disagreement is not proof of collusion.")
						]
					}
				1:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE MEDICAL TIMELINE",
						"body": "The statements differ in sequence. The clinical note describes the injury observed by the physician; it cannot name an assailant without independent evidence. The custody record establishes a transfer only to the extent its entries are reliable. Garrick must protect the prisoner and preserve the Banner's right to a fair inquiry.",
						"choices": [
							cs._ten_character_story_choice("garrick_compare", "Compare the Medical Note Against Each Recorded Transfer", 0, "Banner inquiry and infirmary record", "Match times only where both records contain independently dated observations.", "Garrick compared the records; chronology alone did not establish cause."),
							cs._ten_character_story_choice("garrick_halric", "Refer the Civil-Rights Question to Halric Sorne", 0, "Garamov High Court", "Transmit preserved evidence for Halric's independent jurisdictional decision.", "Garrick referred the civil-jurisdiction question; the referral is not a verdict."),
							cs._ten_character_story_choice("garrick_more", "Request One Further Independent Witness Account", 0, "Banner inquiry clerk", "Seek a witness with direct access to transfer or treatment; do not widen by rumour.", "Garrick requested an independent account; the allegation remains unresolved.")
						]
					}
				2:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE OPEN FINDING",
						"body": "The inquiry can report what the records support and what they do not. A missing hour is not a confession. A medical entry is not a conviction. The Founding Oath requires process that protects captives, sworn members and the independent Court.",
						"choices": [
							cs._ten_character_story_choice("garrick_bounded_report", "Issue a Bounded Evidentiary Report Without a Verdict", 0, "Eldar Garamov and evidence archive", "State facts, contradictions and unknowns; leave guilt and remedy to proper authority.", "Garrick issued a bounded report; no verdict or punishment was invented."),
							cs._ten_character_story_choice("garrick_keep_open", "Keep the Inquiry Open for a Specific Missing Record", 0, "Banner evidence custodian", "Name the missing record and preserve current evidence without treating delay as guilt.", "Garrick kept the inquiry open for a named record; the accused was not prejudged."),
							cs._ten_character_story_choice("garrick_refer", "Submit the Complete File for Independent Court Review", 0, "Halric Sorne and High Court", "Submit the intact file for Halric's jurisdictional decision; no outcome is prewritten.", "Garrick submitted the file for independent review; the Court's finding remains undecided.")
						]
					}
		"caelia_varden":
			match stage:
				0:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE EMPTY CART",
						"body": "At Falcrest, a genuine Avarran emergency order seeks cart fittings for military transport. A village's carts use matched axle pins and iron bands; removing one fitting can disable a whole cart and interrupt winter fuel and flour deliveries. Caelia is charged with pass defence and operational assessment, not with rewriting Empress Yseld's law or owning village property.",
						"choices": [
							cs._ten_character_story_choice("caelia_count_vehicles", "Count Which Carts Would Actually Be Disabled", 0, "Avarran requisition clerk", "Record each fitting against its serviceable cart and household work; do not assume parts are interchangeable.", "Caelia requested a cart-by-cart dependency count; no fitting was seized by assumption."),
							cs._ten_character_story_choice("caelia_narrow", "Recommend Collection Only Against Verified Military Need", 0, "Empress Yseld's requisition office", "Recommend taking verified surplus and identifying remaining civilian transport.", "Caelia recommended a narrower collection; sovereign authority retains the decision."),
							cs._ten_character_story_choice("caelia_receipts", "Require Individual Receipts and Return Conditions", 0, "Avarran collection officers", "List each fitting, custodian, purpose and any authorized return or compensation term.", "Caelia required itemized receipts; requisition was not treated as completed return.")
						]
					}
				1:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE PRICE OF A PART",
						"body": "The collection list distinguishes spare fittings from parts already installed on working carts. A storehouse count proves stock on hand, not that parts are surplus to the local transport system. The military requirement is real, but a collection that disables the route may make supply fail for lack of civilian movement.",
						"choices": [
							cs._ten_character_story_choice("caelia_spares", "Release Only Verified Spare Fittings", 0, "Avarran collection officers", "Leave installed and safety-critical fittings with their carts; release only proven spares.", "Caelia limited collection to verified spares; no household cart was declared disposable."),
							cs._ten_character_story_choice("caelia_borrow", "Request a Time-Limited Loan With Named Custody", 0, "Issuing requisition authority", "Use loan terms only if the competent authority accepts them; retain owner, part and due condition.", "Caelia requested a bounded loan instrument; informal return promises were not enforced as law."),
							cs._ten_character_story_choice("caelia_record", "Record the Civilian Transport Cost Before Collection", 0, "Avarran transport office", "Preserve affected carts and delivery tasks before an authorized collection proceeds.", "Caelia recorded the civilian cost; military need and household loss remain visible.")
						]
					}
				2:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE ORDER WITH AN ENDING",
						"body": "The final return identifies what was collected, what remained in use and which households lost transport capacity. Caelia cannot promise that a borrowed fitting will return, nor declare the order unlawful merely because it is costly. Her report must identify the custodian and authority for compensation.",
						"choices": [
							cs._ten_character_story_choice("caelia_close_receipts", "Close the Record Only for Parts Physically Received", 0, "Avarran requisition register", "Keep requested, collected and accepted parts separate; leave missing receipts open.", "Caelia closed only physically received entries; missing parts remained outstanding."),
							cs._ten_character_story_choice("caelia_compensation", "Request an Authorized Compensation Review", 0, "Avarran civil and requisition authorities", "Refer documented household cost without promising payment.", "Caelia requested a compensation review; no payment or legal result was presumed."),
							cs._ten_character_story_choice("caelia_return_due", "Publish the Named Custody and Return Schedule", 0, "Avarran requisition office", "Record custodian, purpose, due condition and outstanding return.", "Caelia published the custody schedule; the requisition remains accountable to its terms.")
						]
					}
		"khasar_tegin":
			match stage:
				0:
					return {
						"title": "THE SECOND SADDLE · A HORSE ON THE ROLL",
						"body": "After the Weir and Ford record is complete, Khasar Tegin returns to the remount yard at Ordu-Tengir. Ashkar accepts a saddle but shortens one hind step. One glance does not prove lameness; Khasar asks the keeper to inspect gait, rub marks, tack fit, water and recent workload. The remount roll is not enlarged, no extra horse appears and no rider is added to the 8,400-rider expedition.",
						"choices": [
							cs._ten_character_story_choice("khasar_rest_mount", "Rest the Named Mount and Recheck Its Gait", 0, "Existing Steppe remount keepers", "Record observed condition and reassess before assigning the mount to another stage.", "Khasar ordered a rest-and-recheck; recovery or fitness was not assumed."),
							cs._ten_character_story_choice("khasar_separate_ready", "Separate Serviceable, Recovering and Uninspected Mounts", 0, "Steppe remount roll", "Mark readiness by observed condition and date; uninspected animals remain unknown.", "Khasar separated remount categories; herd and expedition strength did not change."),
							cs._ten_character_story_choice("khasar_keep_tempo", "Keep the Schedule and Record the Unresolved Risk", 0, "Khasar Tegin's forward command", "Retain the order while recording that this mount's fitness is not established.", "Khasar kept the schedule with an explicit risk; no horse was declared fit by order.")
						]
					}
				1:
					return {
						"title": "THE SECOND SADDLE · THE RIDER WHO MUST WAIT",
						"body": "The keepers return observations from the horse actually examined. The report is specific to that animal and that day's work. Khasar must decide whether the movement plan can adapt without presenting a delay as disloyalty or treating riders as replaceable numbers.",
						"choices": [
							cs._ten_character_story_choice("khasar_rotate_existing", "Rotate Only Within the Existing Inspected Pool", 0, "Steppe remount keepers", "Use no animal outside the existing roll and its observed readiness; preserve force accounting.", "Khasar limited rotation to the inspected pool; no reserve strength was invented."),
							cs._ten_character_story_choice("khasar_reduce_load", "Reduce the Load on the Existing Mount", 0, "Forward transport keepers", "Adjust assigned load to observed condition and record the movement limitation.", "Khasar reduced the load; capacity was not assumed unchanged."),
							cs._ten_character_story_choice("khasar_delay", "Delay Mounted Movement Pending Fresh Inspection", 0, "Forward command", "Record the delay and cause; do not change the Day 114 or Day 121 battle schedule.", "Khasar delayed the movement for inspection; formal war chronology remains fixed.")
						]
					}
				2:
					return {
						"title": "THE SECOND SADDLE · THE COMMANDER'S REPORT",
						"body": "Khasar's final report distinguishes a horse listed, a horse inspected, a horse fit for a specific load and a horse actually dispatched. Mobility depends on agreements and care as well as speed. This report does not settle water rights or determine a battle.",
						"choices": [
							cs._ten_character_story_choice("khasar_report_fit", "Report Readiness by Individual Inspection", 0, "Great Khan Arslan Temur's forward office", "Transmit dated, observed readiness categories; uninspected mounts remain unknown.", "Khasar reported readiness by inspection; no new animal or deployment was created."),
							cs._ten_character_story_choice("khasar_share_limit", "Share the Limitation With the Responsible Keepers", 0, "Steppe clan remount keepers", "Disclose the movement limitation and evidence without inferring absent clan consent.", "Khasar shared the bounded limitation; no absent clan consent was inferred."),
							cs._ten_character_story_choice("khasar_record_unresolved", "Keep the Original Return With an Unresolved-Fitness Note", 0, "Steppe seasonal assembly", "Preserve the original return and append the condition note without rewriting the reported count.", "Khasar preserved the original return; no count was silently adjusted.")
						]
					}
		"dain_orrow":
			match stage:
				0:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE LOW LANDING",
						"body": "After the Four Ledgers chain, Dain Orrow is asked to witness an ordinary Tiravel landing record. A merchant's written depth comes from another bend and an earlier hour. Dain can observe a landing, a sounding line and a water mark; he cannot certify a cargo receipt, direct Jorin Vass's river office or claim that this is the settled 640-tonne convoy.",
						"choices": [
							cs._ten_character_story_choice("dain_sound_again", "Take a New, Witnessed Sounding at the Landing", 0, "Tiravel landing keeper", "Record bend, bank, hour, method and witness; preserve the earlier copy.", "Dain ordered a new witnessed sounding; the earlier depth remains a separate observation."),
							cs._ten_character_story_choice("dain_compare_marks", "Compare the Water Mark With the Landing Record", 0, "Tiravel river clerk", "Compare observations from the same location and time window; do not infer the whole river.", "Dain compared the local mark with its matching record; wider channel conditions remain unknown."),
							cs._ten_character_story_choice("dain_withhold", "Withhold His Signature Until the Observation Matches", 0, "Tiravel landing office", "Refuse to attest to a depth he did not observe and identify the missing measurement.", "Dain withheld his signature; no cargo was declared grounded or lost.")
						]
					}
				1:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE LINE IN THE WATER",
						"body": "The new observation is dated and witnessed, but describes one landing at one hour. A river can change between bends and movements. Dain must not make a local measurement speak for every downstream field or ferry.",
						"choices": [
							cs._ten_character_story_choice("dain_bound_claim", "Limit the Entry to This Landing and Time", 0, "Tiravel river record", "Keep the sounding local, dated and attributed; make no channel-wide guarantee.", "Dain limited the entry to its observed place and hour; no broader claim was signed."),
							cs._ten_character_story_choice("dain_second_witness", "Request a Second Witness Before Attesting", 0, "Tiravel landing office", "Add a second witness to the same measurement without replacing the original observer.", "Dain requested a second witness; the first sounding remains attributed."),
							cs._ten_character_story_choice("dain_keep_dispute", "Keep the Depth Disputed and Permit No Assumed Clearance", 0, "Tiravel landing keeper", "Record the difference and leave movement authority to the competent office.", "Dain kept the disputed depth open; no passage permission was created.")
						]
					}
				2:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE NAME ON THE RECORD",
						"body": "The final entry has an original observation, a time and a named witness. It still does not decide a toll, allocate water, certify a barge or transfer river authority. Dain leaves the record useful and limited.",
						"choices": [
							cs._ten_character_story_choice("dain_sign_limited", "Sign the Limited Observation, Not a Route Guarantee", 0, "Tiravel landing archive", "Preserve the sounding and limits; add no general navigation clearance.", "Dain signed only the limited observation; route and cargo remain under their own authorities."),
							cs._ten_character_story_choice("dain_refuse_sign", "Refuse the Entry Until Its Missing Witness Is Supplied", 0, "Tiravel landing keeper", "Keep the record pending and preserve both copies until the gap is closed.", "Dain refused the incomplete entry; no adverse finding was entered against the clerk."),
							cs._ten_character_story_choice("dain_archive_both", "Archive Both Readings and Their Different Origins", 0, "Ordel river archive", "Keep both soundings side by side with their distinct bend and hour.", "Dain archived both readings with provenance; neither was misrepresented.")
						]
					}
		"haakon_greywake":
			match stage:
				0:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE EMPTY CRATE",
						"body": "After the Four Ledgers chain, Haakon Greywake reviews a crew account from the Kraken's Reach engagement. A recorded cargo sacrifice may have protected a shared voyage, but the entry alone does not prove who ordered it, whether it was reasonable or whether general-average conditions are met. Haakon is the Skeld champion, not High Admiral Hakon Strom, shipmaster, claims adjuster or commander of every Greywake marine.",
						"choices": [
							cs._ten_character_story_choice("haakon_preserve_crew", "Preserve the Crew's Separate Account of the Sacrifice", 0, "Greywake Boarding Company record clerk", "Record who witnessed the order and work performed; assign no monetary claim or casualty.", "Haakon preserved the crew account separately from merchant valuation; liability remains open."),
							cs._ten_character_story_choice("haakon_request_order", "Request the Original Shipmaster's Order and Cargo List", 0, "Licensed captain and harbour record", "Compare order, cargo list and observed condition before calling the loss common sacrifice.", "Haakon requested the original order and cargo list; no concealment was alleged."),
							cs._ten_character_story_choice("haakon_hold_claim", "Record the Loss but Leave the Claim Undecided", 0, "Convoy insurer", "Retain the loss entry without accepting or rejecting general average before evidence is complete.", "Haakon kept the claim undecided; a recorded loss was not a paid debt.")
						]
					}
				1:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE PRICE OF THE ROPE",
						"body": "The captain's account and the crew's account agree that cargo was sacrificed, but differ on who gave the order and how it was communicated. The surviving papers support neither immediate blame nor automatic shared liability. Haakon's anger at an erased crew risk can protect the weaker party; it can also turn evidence into punishment.",
						"choices": [
							cs._ten_character_story_choice("haakon_compare_accounts", "Compare the Captain's Order With Crew Witnesses", 0, "Convoy evidence clerk", "Preserve contradictions and attribute each statement; do not infer fraud from disagreement.", "Haakon compared the accounts without treating disagreement as proof of fraud."),
							cs._ten_character_story_choice("haakon_restitution", "Request a Restitution Proposal Without Waiving the Claim", 0, "Merchant and insurer representatives", "Allow a proposal while retaining the original claim and the crew's right to be heard.", "Haakon requested a proposal without waiving the claim; no payment was recorded."),
							cs._ten_character_story_choice("haakon_reject_retaliation", "Reject Retaliation Until Responsibility Is Established", 0, "Greywake Boarding Company witnesses", "Keep inquiry open and protect the crew account from becoming a private feud.", "Haakon refused retaliation as a substitute for proof; accountability remains open.")
						]
					}
				2:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE ACCOUNT THAT REMAINS",
						"body": "The final statement distinguishes physical loss, authority for the sacrifice, people who bore the work and the legal basis for sharing the expense. Haakon can insist that no crew be erased from the record. He cannot decide insurer liability or command a merchant settlement.",
						"choices": [
							cs._ten_character_story_choice("haakon_publish_limits", "Publish the Crew's Verified Account With Limits", 0, "Skeld maritime record", "Record witnessed work and unresolved command questions; leave liability to the claims process.", "Haakon published the crew account with its limits; no redemption or settlement was declared complete."),
							cs._ten_character_story_choice("haakon_send_claim", "Send the Complete File to the Existing Claims Process", 0, "Convoy insurer and competent maritime authority", "Transmit original records without deciding general average or imposing payment.", "Haakon sent the file to the existing claims process; authority retains the decision."),
							cs._ten_character_story_choice("haakon_keep_open", "Keep the Loss Open Pending the Missing Original", 0, "Licensed captain and insurer", "Preserve the loss entry and identify the missing original order.", "Haakon kept the account open; no debt was erased or invented.")
						]
					}
		"ilyan_serat":
			match stage:
				0:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · TWO LEGAL TEXTS",
						"body": "At Silvercross, Ilyan Serat receives two instruments using similar words for a witness's mark. In one legal culture the mark may attest presence; in the other it may be read as accepting an obligation. The copies are legible, but governing usage and witness circumstances remain incomplete. Ilyan interprets languages and documents; he does not decide the case or speak for either court.",
						"choices": [
							cs._ten_character_story_choice("ilyan_parallel_terms", "Prepare a Parallel Translation With Both Terms Preserved", 0, "Silvercross neutrality chancery", "Retain both source terms and annotate distinct legal readings without choosing judgment.", "Ilyan preserved both terms in a parallel translation; legal effect remains undecided."),
							cs._ten_character_story_choice("ilyan_request_usage", "Request the Original Instrument and Usage Evidence", 0, "Issuing legal registry", "Obtain original and source-backed account of the term's use before settling its rendering.", "Ilyan requested the original and usage evidence; no copy was treated as self-authenticating."),
							cs._ten_character_story_choice("ilyan_qualify", "Issue a Qualified Translation With the Ambiguity Flagged", 0, "Silvercross court clerk", "Translate the text while identifying uncertainty and questions reserved for the competent authority.", "Ilyan issued a qualified translation; ambiguity was disclosed rather than concealed.")
						]
					}
				1:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · THE PERSON BEHIND THE MARK",
						"body": "A witness explains what they believed they were signing. Their account is evidence of intent, not automatically proof of legal effect. Ilyan must distinguish what he heard, what the original says, what usage supports and what remains inference. Fluent language cannot replace a missing witness or competent finding.",
						"choices": [
							cs._ten_character_story_choice("ilyan_separate_testimony", "Record the Witness's Statement Apart From Translation", 0, "Silvercross witness clerk", "Keep source statement, translation and interpreter's observation separate.", "Ilyan separated testimony from translation; belief was not converted into law."),
							cs._ten_character_story_choice("ilyan_cross_usage", "Request a Second Jurist's Reading of the Source Term", 0, "Veyrmark legal scholar", "Obtain an independent reading that cites the same source term and jurisdictional usage.", "Ilyan requested a second reading; disagreement is preserved."),
							cs._ten_character_story_choice("ilyan_note_limits", "Keep the Translation Qualified and Decline Final Equivalence", 0, "Silvercross neutrality chancery", "State that equivalence is not proven and reserve legal effect for the court.", "Ilyan declined to invent equivalence; the court retains the decision.")
						]
					}
				2:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · THE SIGNATURE",
						"body": "The final text is ready. Ilyan can certify what the language supports, preserve the witness's statement and identify the legal issue reserved to the court. One party wants a clean sentence; another wants a version that shifts responsibility. Neither preference changes the source evidence. The translation is not a verdict, treaty or new legal rule.",
						"choices": [
							cs._ten_character_story_choice("ilyan_sign_qualified", "Sign the Qualified Translation and Reservations", 0, "Silvercross legal archive", "Authenticate translation method and limitations; leave legal consequence to the court.", "Ilyan signed the qualified translation; legal consequence remains with the competent court."),
							cs._ten_character_story_choice("ilyan_withhold", "Withhold Certification Until the Original Can Be Examined", 0, "Issuing legal registry", "Preserve provisional text and request the original before certifying legal equivalence.", "Ilyan withheld certification; no party was declared dishonest."),
							cs._ten_character_story_choice("ilyan_append", "Append Both Readings Without Collapsing Them", 0, "Silvercross court archive", "Archive both readings with distinct source language and evidentiary basis.", "Ilyan appended both readings; neither was represented as binding judgment.")
						]
					}
	return {}
