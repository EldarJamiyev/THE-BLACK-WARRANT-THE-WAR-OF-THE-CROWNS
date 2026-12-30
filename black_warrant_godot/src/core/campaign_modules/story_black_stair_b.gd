extends RefCounted
## BlackStairB — Archived pre-opening Black Stair dispatch builder.

const BLACK_STAIR_RIVALRY_STAGE_COUNT: int = 12
const BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS: Array[String] = [
	"blackthorne_keep", "troutmarket", "falcrest", "thornhall", "aurevannis", "frostgate_outer_hall"
]
const BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS: Array = [
	["bridge_independent_audit", "bridge_low_load_trial", "bridge_hold"],
	["access_separate_manifests", "access_civilian_relief", "access_no_change"],
	["grain_issue_audit", "grain_relief", "grain_preserve"],
	["mentor_private_question", "mentor_respect_privacy", "mentor_provenance_review"],
	["human_plan_redesign", "human_relief", "human_cost_record"],
	["gate_civilian_writ", "gate_independent_review", "gate_remain_closed"],
	["stable_private_roster", "household_service_return", "clinical_referral", "corvin_account_separate", "beatrice_recorded_hours", "ysoria_compare_copies", "nella_personal_care_note"],
	["rhela_attributed_record", "rhela_local_hearing", "rhela_preserve_unresolved"],
	["corin_draining_plan", "corin_maintenance_terms", "corin_hold_profile"],
	["orren_cross_household_audit", "orren_separate_carts", "orren_preserve_muster"],
	["ashen_cost_appendix", "ashen_revise_mandate", "ashen_retain_wording"],
	["blackstair_qualified_load_record", "blackstair_independent_review", "blackstair_maintain_closure"]
]
const BLACK_STAIR_RIVALRY_CHOICE_COSTS: Dictionary = {
	"bridge_independent_audit": {"sm": -45, "grain": 0},
	"bridge_low_load_trial": {"sm": -20, "grain": 0},
	"bridge_hold": {"sm": 0, "grain": 0},
	"access_separate_manifests": {"sm": -30, "grain": 0},
	"access_civilian_relief": {"sm": -20, "grain": 0},
	"access_no_change": {"sm": 0, "grain": 0},
	"grain_issue_audit": {"sm": -45, "grain": 0},
	"grain_relief": {"sm": -18, "grain": -8},
	"grain_preserve": {"sm": 0, "grain": 0},
	"mentor_private_question": {"sm": 0, "grain": 0},
	"mentor_respect_privacy": {"sm": 0, "grain": 0},
	"mentor_provenance_review": {"sm": -12, "grain": 0},
	"human_plan_redesign": {"sm": -30, "grain": 0},
	"human_relief": {"sm": -20, "grain": -5},
	"human_cost_record": {"sm": 0, "grain": 0},
	"gate_civilian_writ": {"sm": -35, "grain": 0},
	"gate_independent_review": {"sm": -25, "grain": 0},
	"gate_remain_closed": {"sm": 0, "grain": 0},
	"stable_private_roster": {"sm": 0, "grain": 0},
	"household_service_return": {"sm": 0, "grain": 0},
	"clinical_referral": {"sm": 0, "grain": 0},
	"corvin_account_separate": {"sm": 0, "grain": 0},
	"beatrice_recorded_hours": {"sm": 0, "grain": 0},
	"ysoria_compare_copies": {"sm": 0, "grain": 0},
	"nella_personal_care_note": {"sm": 0, "grain": 0},
	"rhela_attributed_record": {"sm": 0, "grain": 0},
	"rhela_local_hearing": {"sm": 0, "grain": 0},
	"rhela_preserve_unresolved": {"sm": 0, "grain": 0},
	"corin_draining_plan": {"sm": 0, "grain": 0},
	"corin_maintenance_terms": {"sm": 0, "grain": 0},
	"corin_hold_profile": {"sm": 0, "grain": 0},
	"orren_cross_household_audit": {"sm": 0, "grain": 0},
	"orren_separate_carts": {"sm": 0, "grain": 0},
	"orren_preserve_muster": {"sm": 0, "grain": 0},
	"ashen_cost_appendix": {"sm": 0, "grain": 0},
	"ashen_revise_mandate": {"sm": 0, "grain": 0},
	"ashen_retain_wording": {"sm": 0, "grain": 0},
	"blackstair_qualified_load_record": {"sm": 0, "grain": 0},
	"blackstair_independent_review": {"sm": 0, "grain": 0},
	"blackstair_maintain_closure": {"sm": 0, "grain": 0}
}

static func _build_black_stair_rivalry_dispatch(cs: Node, stage: int) -> Dictionary:
	var bridge_choice: String = cs._black_stair_rivalry_choice_at(0)
	var access_choice: String = cs._black_stair_rivalry_choice_at(1)
	var grain_choice: String = cs._black_stair_rivalry_choice_at(2)
	var mentor_choice: String = cs._black_stair_rivalry_choice_at(3)
	var human_cost_choice: String = cs._black_stair_rivalry_choice_at(4)
	var title: String = ""
	var subtitle: String = "Campaign Day %d · War of the Black Stair" % cs.campaign_day
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WAR OF THE BLACK STAIR · THE BRIDGE THAT REFUSED THE NUMBERS"
			subtitle = "Campaign Day %d · Greybridge Bastion · Structural capacity and authority" % cs.campaign_day
			body = "Mahir Qadren's first siege approach is built around Greybridge's engineering record. A recent axle failure has halted a civilian convoy on the near bank; no cargo loss or breach is confirmed. The bridge report describes its condition, but it does not establish a safe sustained load, a lawful military crossing or the availability of repair crews. Lucien Veyne separates three questions: what the bridge can bear, what the crossing permits and who has authority to approve movement. A structural estimate cannot issue a writ; a writ cannot repair stone. Choose whether to fund an independent audit, support a bounded low-load test under Domain authority or keep the existing restriction."
			choices = [
				{"label": "Fund an Independent Structural-and-Traffic Audit (−45 SM)", "sm": -45, "required_sm": 45, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_independent_audit", "black_stair_rivalry_counterparty": "Greybridge keepers and road engineers", "black_stair_rivalry_ledger": "Return a measured structural and traffic assessment to the Domain; the audit grants no passage, military access or standing load guarantee.", "note": "The Bridge That Refused the Numbers: Blackthorne funded an independent Greybridge structural-and-traffic audit (−45 SM). Engineering findings do not grant a right of passage or settle the military question."},
				{"label": "Authorize a Bounded Low-Load Test (−20 SM)", "sm": -20, "required_sm": 20, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_low_load_trial", "black_stair_rivalry_counterparty": "Greybridge bridge crew", "black_stair_rivalry_ledger": "Any test remains under Domain control, within the inspected load and weather conditions, and creates no general or imperial crossing right.", "note": "The Bridge That Refused the Numbers: Eldar authorized only a bounded low-load Greybridge test (−20 SM). The result applies to the tested condition, not every convoy or season."},
				{"label": "Keep the Crossing Restricted; Make No New Commitment", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_hold", "black_stair_rivalry_counterparty": "Greybridge civilian carriers", "black_stair_rivalry_ledger": "The existing crossing restriction remains; no repair, audit, military access or new permission is promised.", "note": "The Bridge That Refused the Numbers: the existing Greybridge restriction remained in force. No new access, repair or engineering promise was made."}
			]
		1:
			title = "THE WAR OF THE BLACK STAIR · THE CHARTER THAT COULD NOT FEED ANYONE"
			subtitle = "Campaign Day %d · External exchange ground · Civil and military manifests" % cs.campaign_day
			var bridge_line: String = "No new bridge assessment was commissioned; Greybridge's sustained capacity remains unverified."
			if bridge_choice == "bridge_independent_audit":
				bridge_line = "The independent Greybridge audit was funded; its findings apply only to the measured structure and conditions."
			elif bridge_choice == "bridge_low_load_trial":
				bridge_line = "A bounded low-load test was authorized; it does not certify a full convoy or a military column."
			elif bridge_choice == "bridge_hold":
				bridge_line = "The existing Greybridge restriction remains; no new capacity or repair promise is recorded."
			body = "%s An imperial charter can authorize a merchant's work, but it cannot supply grain that has not been harvested, animals that have not been fed or carts that cannot pass a road. Mahir has identified civilian carriers whose route might support a limited exchange; Lucien insists that civilian passage, cargo receipt and military movement remain separate categories. A permitted route is not proof of available freight, and a merchant's offer is not delivered stock. Select a bounded manifest inspection, one-time civilian relief at the external yard or no change to the present restriction. None of these choices invites armed units into the Domain." % bridge_line
			choices = [
				{"label": "Fund Separate Civilian and Military Manifests (−30 SM)", "sm": -30, "required_sm": 30, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_separate_manifests", "black_stair_rivalry_counterparty": "external carriers and Domain gate clerks", "black_stair_rivalry_ledger": "Passenger, cargo and military categories must remain separate; inspection identifies what is presented but does not promise delivery or entry.", "note": "The Charter That Could Not Feed Anyone: Blackthorne funded separate civilian and military manifests (−30 SM). The inspection did not create a passage right or prove that contracted goods arrived."},
				{"label": "Provide One-Time Civilian Yard Relief (−20 SM)", "sm": -20, "required_sm": 20, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_civilian_relief", "black_stair_rivalry_counterparty": "verified civilian carriers at the external yard", "black_stair_rivalry_ledger": "The relief is one-time and limited to verified civilian carriers; it is not an imperial supply contract, military subsidy or future budget commitment.", "note": "The Charter That Could Not Feed Anyone: one-time relief reached verified civilian carriers at the external yard (−20 SM). It did not authorize entry or establish a recurring supply route."},
				{"label": "Leave the Existing Access Terms Unchanged", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_no_change", "black_stair_rivalry_counterparty": "civilian carriers awaiting the existing terms", "black_stair_rivalry_ledger": "No new inspection, relief, passage or supply promise is made; existing lawful restrictions remain.", "note": "The Charter That Could Not Feed Anyone: Eldar made no new civilian access or relief commitment. Existing terms and their practical limits remain."}
			]
		2:
			title = "THE WAR OF THE BLACK STAIR · THE SIXTEEN-WEEK CALCULATION"
			subtitle = "Campaign Day %d · Blackthorne stores · Physical stock and forecast" % cs.campaign_day
			var access_line: String = "No new carrier manifest or civilian relief was funded; promised cargo remains distinct from received goods."
			if access_choice == "access_separate_manifests":
				access_line = "Separate manifests were funded; the paperwork identifies categories but does not prove that cargo was delivered."
			elif access_choice == "access_civilian_relief":
				access_line = "One-time civilian yard relief was paid; it is not a recurring supply agreement or a military movement."
			elif access_choice == "access_no_change":
				access_line = "Existing access terms were left unchanged; no new supply or passage promise exists."
			body = "%s The campaign's opening planning sheet listed 1,900 tonnes and a sixteen-week estimate at its stated issue rate. That is not the present store. Blackthorne's live recorded balance is %d tonnes; daily consumption, reserved obligations, quality, transport capacity and unreceived orders remain separate facts. Mahir's model treats the reserve as a finite operational variable. Lucien asks which households and public works have already been promised a share. Choose an independent physical-stock and issue audit, a measured eight-tonne civilian relief allocation if stock permits, or preservation of existing allocations." % [access_line, cs.winter_grain_t]
			choices = [
				{"label": "Fund a Physical Stock, Issue and Reserve Audit (−45 SM)", "sm": -45, "required_sm": 45, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_issue_audit", "black_stair_rivalry_counterparty": "Blackthorne granary keepers and household stewards", "black_stair_rivalry_ledger": "Compare physical stock, quality, recorded issue, earmarked reserves and unreceived orders; a forecast or purchase order is not received grain.", "note": "The Sixteen-Week Calculation: Blackthorne funded an independent stock-and-issue audit (−45 SM). The opening 1,900-tonne forecast remains historical planning context, not a guarantee of current supply."},
				{"label": "Issue Eight Tonnes for Verified Civilian Relief (−18 SM and 8 t)", "sm": -18, "grain": -8, "required_sm": 18, "required_grain": 8, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_relief", "black_stair_rivalry_counterparty": "verified civilian households on the affected approach", "black_stair_rivalry_ledger": "Eight tonnes are issued from the currently recorded physical store to verified civilian households; no replacement cargo is assumed or added.", "note": "The Sixteen-Week Calculation: eight tonnes were issued from existing physical stores for verified civilian relief (−18 SM; −8 t). The allocation reduced the reserve and created no replacement stock."},
				{"label": "Preserve Existing Allocations; Make No New Issue", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_preserve", "black_stair_rivalry_counterparty": "existing grain and household obligations", "black_stair_rivalry_ledger": "Existing allocations remain unchanged; no new relief, purchase, delivery or stock claim is entered.", "note": "The Sixteen-Week Calculation: existing grain allocations were preserved. No unreceived cargo was counted and no new civilian issue was made."}
			]
		3:
			title = "THE WAR OF THE BLACK STAIR · THE STUDENT'S UNWRITTEN LESSON"
			subtitle = "Campaign Day %d · Blackthorne Map-Vault · Private counsel" % cs.campaign_day
			var grain_line: String = "No independent store audit or new civilian issue is recorded."
			if grain_choice == "grain_issue_audit":
				grain_line = "The independent stock-and-issue audit was commissioned; its result remains an obligation until returned."
			elif grain_choice == "grain_relief":
				grain_line = "Eight tonnes were issued from recorded stock; no replenishment or replacement delivery is implied."
			elif grain_choice == "grain_preserve":
				grain_line = "Existing grain allocations were preserved without a new issue."
			body = "%s Mahir notices that Lucien has corrected an old legal note by separating the authority named in its heading from the power actually granted in its clauses. The correction is precise, but its author and private history are not part of the public dispatch. Lucien does not volunteer them. Eldar may ask privately, respect the boundary or commission a narrow custody-and-date review. The question is not whether the argument is sound; it is whether a private lesson should become public leverage." % grain_line
			choices = [
				{"label": "Ask Lucien Privately About the Lesson's Source", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_private_question", "black_stair_rivalry_counterparty": "Lord Lucien Veyne", "black_stair_rivalry_ledger": "Lucien may disclose his private education to Eldar; the information remains confidential and is not a public credential or command authority.", "note": "The Student's Unwritten Lesson: Lucien privately confirmed that Vane Garamov taught him Compact jurisprudence, evidence standards and High Court procedure during the restoration. The disclosure remains private; Vane gains no office or authority."},
				{"label": "Respect Lucien's Privacy; Do Not Ask", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_respect_privacy", "black_stair_rivalry_counterparty": "Lord Lucien Veyne", "black_stair_rivalry_ledger": "No private history is requested, disclosed or used as public leverage; Lucien's counsel remains accountable on its merits.", "note": "The Student's Unwritten Lesson: Eldar did not ask for Lucien's private history. The quality of his counsel remains judged by its reasoning, not a mentor's name."},
				{"label": "Fund a Narrow Date-and-Custody Review (−12 SM)", "sm": -12, "required_sm": 12, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_provenance_review", "black_stair_rivalry_counterparty": "Map-Vault record custodian", "black_stair_rivalry_ledger": "The review is limited to the record's date and custody; it cannot establish authorship, expose a private conversation or convert a lesson into legal authority.", "note": "The Student's Unwritten Lesson: Blackthorne funded a narrow date-and-custody review (−12 SM). It did not establish authorship or disclose private instruction."}
			]
		4:
			title = "THE WAR OF THE BLACK STAIR · THE CALCULATION THAT SAVES AN ARMY"
			subtitle = "Campaign Day %d · Civilian district · Distribution of costs" % cs.campaign_day
			var mentor_line: String = "Lucien's private history remains undisclosed; his advice must be assessed on its evidence."
			if mentor_choice == "mentor_private_question":
				mentor_line = "Lucien privately disclosed Vane Garamov's limited teaching in Compact law, evidence and procedure; the disclosure remains confidential."
			elif mentor_choice == "mentor_respect_privacy":
				mentor_line = "Eldar respected Lucien's privacy; no personal history is added to the public case."
			elif mentor_choice == "mentor_provenance_review":
				mentor_line = "The narrow record review established no authorship or private conversation."
			body = "%s Mahir presents an operational plan whose model preserves the main imperial force by shifting severe pressure onto a civilian district. It is a forecast, not an executed result: the district's food, mill access, animal fodder and winter work would bear the cost while the army gains time. Lucien does not claim the arithmetic is false. He asks Mahir to name who pays, what can be mitigated and what military risk follows from redesign. Rejecting the plan also has a price; no casualty count or outcome is predetermined. Choose a redesign, a bounded five-tonne relief issue if stock permits or a formal cost account before any sovereign approval." % mentor_line
			choices = [
				{"label": "Fund a Redesign That Reduces Civilian Disruption (−30 SM)", "sm": -30, "required_sm": 30, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_plan_redesign", "black_stair_rivalry_counterparty": "district road crews and affected households", "black_stair_rivalry_ledger": "Pay for a revised sequence and engineering review; delay and operational uncertainty remain, and no safe result is guaranteed.", "note": "The Calculation That Saves an Army: Blackthorne funded a revised approach intended to reduce civilian disruption (−30 SM). It costs time and engineering work; it does not guarantee military success or erase the risk."},
				{"label": "Issue Five Tonnes for Verified District Relief (−20 SM and 5 t)", "sm": -20, "grain": -5, "required_sm": 20, "required_grain": 5, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_relief", "black_stair_rivalry_counterparty": "verified households in the affected civilian district", "black_stair_rivalry_ledger": "Five tonnes are issued from the current physical store to verified households; the issue reduces stock and is not replenished by an order.", "note": "The Calculation That Saves an Army: five tonnes were issued from existing stores for verified district relief (−20 SM; −5 t). The allocation reduces the reserve and does not decide the military operation."},
				{"label": "Require a Named Cost Account Before Sovereign Approval", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_cost_record", "black_stair_rivalry_counterparty": "Mahir Qadren and the affected district's competent stewards", "black_stair_rivalry_ledger": "A cost account must identify affected households, services, mitigation and military alternatives before the sovereign decides; recording is not compensation or approval.", "note": "The Calculation That Saves an Army: Eldar required a named civilian-cost account before any sovereign approval. No military movement, compensation or outcome was authorized by the record alone."}
			]
		5:
			title = "THE WAR OF THE BLACK STAIR · THE UNOPENED GATE"
			subtitle = "Campaign Day %d · Frostgate and Greybridge · Sovereign decision" % cs.campaign_day
			var human_cost_line: String = "No redesign, relief allocation or named civilian-cost account is recorded."
			if human_cost_choice == "human_plan_redesign":
				human_cost_line = "A redesigned approach was funded; delay and uncertainty remain, and success is not guaranteed."
			elif human_cost_choice == "human_relief":
				human_cost_line = "Five tonnes were issued for verified district relief; that issue reduced the physical reserve."
			elif human_cost_choice == "human_cost_record":
				human_cost_line = "A named civilian-cost account was required before sovereign approval; the record itself is not compensation."
			body = "%s Mahir's calculations and Lucien's constitutional review now meet at the gate. Greybridge's measured condition, Frostgate's lawful entry status, the current store balance and the district's costs remain separate questions. Darius may seek an imperial advantage; Eldar retains the decision over Domain entry. A narrow civilian writ can identify named carriers, cargo, crossing and expiry, but cannot admit armed units, override unsafe weather or create a general right of passage. Further review or continued closure are also defensible. No option declares peace, wins the war or transfers command." % human_cost_line
			choices = [
				{"label": "Issue a Three-Day Writ for Named Civilian Carriers (−35 SM)", "sm": -35, "required_sm": 35, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_civilian_writ", "black_stair_rivalry_counterparty": "named civilian carriers and the Domain gate office", "black_stair_rivalry_ledger": "Permission is limited to named civilian carriers, inspected cargo, one authorised crossing and a three-day expiry; it excludes armed personnel and does not override physical closure.", "note": "The Unopened Gate: Eldar issued a three-day, named-carrier civilian writ under the Domain's existing authority (−35 SM). It grants no armed passage, permanent access, treaty or general imperial right."},
				{"label": "Fund a Final Independent Route-and-Law Review (−25 SM)", "sm": -25, "required_sm": 25, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_independent_review", "black_stair_rivalry_counterparty": "independent route engineers and Domain legal clerks", "black_stair_rivalry_ledger": "Return separate findings on physical capacity and legal authority; the review grants no passage and cannot decide the sovereign's final policy.", "note": "The Unopened Gate: Blackthorne funded a final independent route-and-law review (−25 SM). No passage, treaty or military outcome was authorized."},
				{"label": "Maintain the Existing Closure; Accept Its Cost", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_remain_closed", "black_stair_rivalry_counterparty": "Domain residents and civilian carriers awaiting access", "black_stair_rivalry_ledger": "The existing closure remains under Domain authority; no new passage, relief or review is promised, and its costs remain visible in the Chronicle.", "note": "The Unopened Gate: Eldar maintained the existing sovereign closure. The campaign has no automatic victory, peace settlement or military transfer."}
			]
		6:
			var gate_line: String = "The sovereign gate decision remains the controlling record; no later note can enlarge it."
			match cs._black_stair_rivalry_choice_at(5):
				"gate_civilian_writ":
					gate_line = "The three-day named-carrier writ has expired by its own term. No renewal or further crossing permission is inferred."
				"gate_independent_review":
					gate_line = "The independent route-and-law review was requested; until returned, no passage or military access is established."
				"gate_remain_closed":
					gate_line = "The existing closure was maintained by sovereign choice; the costs of delay remain real."
			title = "THE WAR OF THE BLACK STAIR · THE HORSE THAT WOULD NOT GO"
			subtitle = "Campaign Day %d · Blackthorne Keep · Household readiness and separate offices" % cs.campaign_day
			body = "%s The dispatch table carries four objects: a worn horseshoe Tristan has declined to certify, a household service roll Mathias has marked for reconciliation, two small-credit notices Corvin insists remain separate, and Isolde's referral note. Tristan's register concerns House Garamov's private riding mounts; the horsemanship and weapon-discipline lessons he gave young Eldar do not make those mounts Banner property, and Harlan Wycliffe retains campaign transport and remounts. Isolde's successful treatment during the Red Thaw camp fever is established history, not proof that every later fever has the same cause; she remains the household physician, while complex Banner and battlefield cases remain with Mistress Elowen's established infirmary. Mathias preserved honest service rolls when Arveth II's governor fled; he now records overlaps and prepares rota options, while Garran Holt approves assignments and Ysabet Marlowe controls expenditure. Beatrice can identify work that would otherwise become an unpriced overnight expectation but cannot authorize wages. Ysoria notices a phrase changed between copies; she is not the chancery. Nella notices a split glove seam while attending a servant; she is not appointed keeper of linen. Corvin's Nhal and Pell papers remain separate and authenticate only their own terms; his age-twenty-two family crisis is neither stated nor added to this public record. Choose which existing household boundary the Keep must put into a signed return." % gate_line
			choices = [
				{"label": "Keep Private Mounts Off the Banner Transport Return", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "stable_private_roster", "black_stair_rivalry_counterparty": "Tristan Valehart and Harlan Wycliffe", "black_stair_rivalry_ledger": "Tristan's private household mount record remains separate from Harlan's Banner transport and field-remount records; no horse is transferred or certified by this entry.", "note": "The Horse That Would Not Go: House Garamov's private mount register remained separate from Harlan Wycliffe's Banner transport return. No horse was transferred, declared fit or added to the campaign pool."},
				{"label": "Request a Verified Household Service Return", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "household_service_return", "black_stair_rivalry_counterparty": "Mathias Wrenford, Garran Holt and Ysabet Marlowe", "black_stair_rivalry_ledger": "Mathias may compare hours, overlapping duties and unresolved entries; Garran retains staffing authority and Ysabet retains financial approval. Beatrice's concern is referred rather than converted into unpaid work.", "note": "The Horse That Would Not Go: a household service return was requested from Mathias for Garran's review and Ysabet's financial decision. No rota, payment or staffing order was approved by the clerk."},
				{"label": "Keep Isolde's Household Cases Distinct and Refer Complex Cases", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "clinical_referral", "black_stair_rivalry_counterparty": "Mistress Isolde Fenwick and Mistress Elowen", "black_stair_rivalry_ledger": "Isolde maintains household care and refers cases needing the Banner's established infirmary capacity to Elowen; no extra medical billet, supply stock or patient outcome is created.", "note": "The Horse That Would Not Go: Isolde's household medical remit remained distinct, with complex Banner cases referred to Elowen. No treatment result or additional medical capacity is presumed."},
				{"label": "Keep Corvin's Two Credit Files Outside the Campaign Account", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "corvin_account_separate", "black_stair_rivalry_counterparty": "Lord Corvin Garamov; Factor Osvan Pell and Master Severic Nhal", "black_stair_rivalry_ledger": "Pell's and Nhal's claims remain separate, subject to independent authentication of principal, maturity, collateral and assignment; no age-twenty-two family history or private crisis is disclosed.", "note": "The Horse That Would Not Go: Corvin's two small-credit files remained outside the Black Stair campaign account. Their terms require separate authentication; no private family crisis was made public."},
				{"label": "Ask Beatrice to Record Emergency Hours for the Proper Officers", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "beatrice_recorded_hours", "black_stair_rivalry_counterparty": "Beatrice Fenwick, Garran Holt and Ysabet Marlowe", "black_stair_rivalry_ledger": "Beatrice may record the hours a request would consume and refer assignment to Garran and expenditure to Ysabet; no wage, rota or staffing order is approved by this record.", "note": "The Horse That Would Not Go: Beatrice's emergency-hours concern was recorded for Garran's staffing decision and Ysabet's financial review. Her household-precedence office was not expanded into wage authority."},
				{"label": "Ask Ysoria to Compare the Two Visitor-Letter Copies", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "ysoria_compare_copies", "black_stair_rivalry_counterparty": "Ysoria Vale and the household letter's issuing office", "black_stair_rivalry_ledger": "Ysoria may identify the exact wording difference between copies; the comparison does not authenticate the issuer, create a visitor writ or make her a chancery officer.", "note": "The Horse That Would Not Go: Ysoria was asked to compare the two visitor-letter copies and mark the wording difference. Her reading did not issue or authenticate a writ."},
				{"label": "Refer Nella's Specific Glove Repair Through Existing Household Care", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "nella_personal_care_note", "black_stair_rivalry_counterparty": "Nella Reed and the existing household attendant rota", "black_stair_rivalry_ledger": "Record the observed split seam and route the glove through existing personal-care arrangements; no new linen office, store total or medical inference is created.", "note": "The Horse That Would Not Go: Nella's observed glove seam was referred through ordinary household care. No new linen office, stock total or medical role was created."}
			]
		7:
			title = "THE WAR OF THE BLACK STAIR · THE BOUNDARY UNDER SNOW"
			subtitle = "Campaign Day %d · Troutmarket · Customary use and the right to appeal" % cs.campaign_day
			body = "Rhela Taryn's current petition concerns Troutmarket's river landing, not Avarran land and not the Black Stair road. Two households describe the same narrow landing in different terms: one relies on a remembered seasonal access custom; another holds a household instrument whose new schedule clause may narrow that access. The old record says Edran Sarven once promised that the people who fostered him would not be displaced by a distant seal. That memory is real, but it is not a legal instrument and does not prove his present intent. Rhela refuses to turn their former bond into evidence for either side. The draft protects existing use in one clause and gives an unnamed authority power to alter the schedule in another; the appeal clause names neither the hearing office nor whether access remains open while review is pending. No single petitioner speaks for all Troutmarket. Choose whether to request Rhela's attributed account, refer the narrow clause for a local hearing under existing Ordel authority or preserve the present uncertainty without claiming a verdict."
			choices = [
				{"label": "Request Rhela's Attributed Rights-and-Use Record", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_attributed_record", "black_stair_rivalry_counterparty": "Rhela Taryn and the Troutmarket petitioners", "black_stair_rivalry_ledger": "Record only the households Rhela has permission to represent, the custom each witness personally observed and the limits of her mandate; no Avarran or Domain jurisdiction is implied.", "note": "The Boundary Under Snow: an attributed Troutmarket rights-and-use record was requested. Rhela's Ordel mandate was not extended to Avarra or the Garamov Domain."},
				{"label": "Refer the Unnamed Schedule Clause to the Existing Local Hearing", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_local_hearing", "black_stair_rivalry_counterparty": "Troutmarket's competent local hearing authority", "black_stair_rivalry_ledger": "Ask the existing Ordel hearing authority to identify who may alter the landing schedule and who hears an appeal; no ruling, closure or household victory is prewritten.", "note": "The Boundary Under Snow: the disputed schedule clause was referred to the existing local hearing authority. No decision or enforcement result is assumed."},
				{"label": "Preserve the Present Record; Claim No Result", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_preserve_unresolved", "black_stair_rivalry_counterparty": "the two Troutmarket households and absent users", "black_stair_rivalry_ledger": "Keep each party's version separately attributed; do not convert silence, old affection or an incomplete schedule into consent or refusal.", "note": "The Boundary Under Snow: both accounts remained separately attributed. No appeal, settlement, rejection or public judgment was fabricated."}
			]
		8:
			var rhela_line: String = "No Troutmarket attribution or local hearing is yet recorded; its local rights remain separate from Avarran jurisdiction."
			if cs._black_stair_rivalry_choice_at(7) == "rhela_attributed_record":
				rhela_line = "Rhela's attributed Troutmarket record was requested, with each witness and the limits of her mandate kept visible."
			elif cs._black_stair_rivalry_choice_at(7) == "rhela_local_hearing":
				rhela_line = "The Troutmarket schedule clause was referred to its existing local hearing authority; no outcome is assumed."
			title = "THE WAR OF THE BLACK STAIR · THE ROAD THAT CHANGES WHO OWNS THE MOUNTAIN"
			subtitle = "Campaign Day %d · Falcrest · Drainage, retaining work and maintenance" % cs.campaign_day
			body = "%s Corin Avarenne's earlier engineering proposal to Empress Yseld now meets the practical questions of the Avarran pass-lords. The work remains deliberately modest: clear and protect drainage, inspect one retaining section, reinforce only the measured weak point and test whether a single turning area can be widened without taking unconsented land. The pass-lords ask who maintains the work after the first winter and whose access is changed by the repair. Corin has no authority to compel a pass-lord or declare a new road. A road survey describes a physical line; it does not create a right of way, timber entitlement or military capacity. No tunnel, new corridor, land transfer or engineering completion is presumed. The Troutmarket record is comparative evidence about how customary use should be attributed, not a rule binding Avarra. Choose a staged maintenance statement, a bounded load-and-drainage comparison or the existing profile without a new construction promise." % rhela_line
			choices = [
				{"label": "Require a Staged Drainage and Retaining-Maintenance Statement", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_draining_plan", "black_stair_rivalry_counterparty": "Corin Avarenne and the Avarran pass-lords", "black_stair_rivalry_ledger": "Corin must separate immediate inspection, drainage, retaining repair, land access and future maintenance; the statement is not construction or an appropriation.", "note": "The Road That Changes Who Owns the Mountain: Corin was asked for a staged maintenance statement. No land, corridor, tunnel, treasury appropriation or military right was created."},
				{"label": "Request an Independent Load-and-Drainage Comparison", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_maintenance_terms", "black_stair_rivalry_counterparty": "independent Avarran road engineers and maintenance stewards", "black_stair_rivalry_ledger": "Compare only measured sections, stated weather and identified loads; a single inspection cannot certify every season, cart or military column.", "note": "The Road That Changes Who Owns the Mountain: a bounded load-and-drainage comparison was requested. It grants no general pass rating or construction authority."},
				{"label": "Keep the Existing Pass Profile; Make No New Construction Promise", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_hold_profile", "black_stair_rivalry_counterparty": "Avarran pass-lords and existing road users", "black_stair_rivalry_ledger": "The current pass profile remains the reference; no widening, timber use, land taking, maintenance obligation or new military capacity is promised.", "note": "The Road That Changes Who Owns the Mountain: the existing pass profile was retained. No land right or engineering result was assumed."}
			]
		9:
			var corin_line: String = "Corin's plan remains an uncosted proposal; no construction or capacity is credited."
			if cs._black_stair_rivalry_choice_at(8) == "corin_draining_plan":
				corin_line = "Corin owes a staged maintenance statement; inspection and later upkeep remain distinct."
			elif cs._black_stair_rivalry_choice_at(8) == "corin_maintenance_terms":
				corin_line = "A bounded load-and-drainage comparison was requested; its conditions will not certify every season."
			title = "THE WAR OF THE BLACK STAIR · THE MUSTER THAT DID NOT EXIST"
			subtitle = "Campaign Day %d · Thornhall · Household obligations and military availability" % cs.campaign_day
			body = "%s Orren Thornhart, whose earlier Guest Right encounter with Maelin Thornhart did not confer command over every house, receives three noble returns that appear to describe separate contributions. One counts the same men as a muster, cart crews and bridge wardens. Another lists carts but omits drivers and animals. A third counts households as available before their seasonal work has ended. None of the figures is necessarily fraudulent; they refer to different obligations. Orren can request a cross-household audit, separate the carts and labour from combat availability, or preserve the old return and accept its uncertainty. He cannot command every Thornwald levy by virtue of being heir, and this review does not create troops, requisition transport or move the Black Banner. The road plan from Falcrest remains subject to measurement and future maintenance."
			choices = [
				{"label": "Ask the Houses to Audit One Another's Actual Muster", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_cross_household_audit", "black_stair_rivalry_counterparty": "the participating Thornwald houses", "black_stair_rivalry_ledger": "Each house checks the others' dated people-and-duty returns; disagreements remain attributed, and the review creates no common command or additional levy.", "note": "The Muster That Did Not Exist: Thornwald houses were asked to cross-audit their own returns. No troops or joint command were created."},
				{"label": "Separate Cart Crews, Animals and Work Duties from Combat Names", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_separate_carts", "black_stair_rivalry_counterparty": "Thornwald household muster clerks and transport stewards", "black_stair_rivalry_ledger": "A person, cart, draught animal and duty are recorded separately; no one is counted as simultaneously present in incompatible roles.", "note": "The Muster That Did Not Exist: Thornwald's people, carts, animals and duties were separated in the return. Availability remains a dated fact, not an army."},
				{"label": "Preserve the Existing Muster; Mark Its Uncertainty", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_preserve_muster", "black_stair_rivalry_counterparty": "the Thornwald muster office", "black_stair_rivalry_ledger": "Preserve the existing returns with an uncertainty note; do not silently convert the declared total into a deployable force.", "note": "The Muster That Did Not Exist: the old Thornwald returns were preserved with their limits visible. No number was treated as a deployment order."}
			]
		10:
			var orren_line: String = "No cross-household audit or separation of carts and duties is recorded; the Thornwald total remains provisional."
			if cs._black_stair_rivalry_choice_at(9) == "orren_cross_household_audit":
				orren_line = "A cross-household audit was requested; it does not create a shared command or a larger force."
			elif cs._black_stair_rivalry_choice_at(9) == "orren_separate_carts":
				orren_line = "The muster now distinguishes people, carts, animals and duties; availability still depends on date and place."
			title = "THE WAR OF THE BLACK STAIR · THE COST OF A CROWN"
			subtitle = "Campaign Day %d · Aurevannis · Ashen imperial court" % cs.campaign_day
			body = "%s Seraphine Varkhan turns the northern map face down and places the garrison obligations beside it. The map can show the reach of an army; it cannot show whether the garrisons already promised provisions, whether the treasury can pay another season, or which households have been assigned transport. Nadir carries the Day 35 Black Stair ultimatum, but its wording never defined what load or force the word OPEN described. Seraphine does not deny Darius's strategic argument; she asks that the court name which existing obligation will be delayed and who signs for it. Nadir must decide whether to attach engineering and muster qualifications to the imperial record, request a revised mandate, or preserve the original wording and its unresolved assumptions. A qualification is not a rebellion; a seal is not a supply train."
			choices = [
				{"label": "Attach the Cost and Capacity Appendix to the Imperial Mandate", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_cost_appendix", "black_stair_rivalry_counterparty": "Empress Seraphine Varkhan and Prince Nadir Varkhan", "black_stair_rivalry_ledger": "The court records current obligations and uncertainty in road, load, transport and muster reports; the appendix creates no appropriation or military order.", "note": "The Cost of a Crown: the Ashen court attached a cost-and-capacity appendix. No new levy, appropriation, command or war outcome was authorized."},
				{"label": "Request a Revised Mandate with a Defined Operational Meaning", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_revise_mandate", "black_stair_rivalry_counterparty": "Prince Nadir Varkhan and the Ashen chancery", "black_stair_rivalry_ledger": "Ask the chancery to distinguish messenger, civilian carrier, pack train, infantry, wagons and siege transport; no revised order is presumed before issuance.", "note": "The Cost of a Crown: a defined operational mandate was requested from the Ashen chancery. The request itself does not amend the ultimatum."},
				{"label": "Retain the Original Wording; Record the Unresolved Assumptions", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_retain_wording", "black_stair_rivalry_counterparty": "the Ashen imperial chancery", "black_stair_rivalry_ledger": "Retain the original mandate while recording that its load, transport and supply assumptions remain undefined; no deployment is inferred.", "note": "The Cost of a Crown: the original Ashen wording was retained with its operational assumptions documented. No order or campaign result is inferred."}
			]
		11:
			var gate_choice: String = cs._black_stair_rivalry_choice_at(5)
			var ashen_choice: String = cs._black_stair_rivalry_choice_at(10)
			var ashen_line: String = "The Ashen mandate remains unchanged; its operational meaning has not been clarified."
			if ashen_choice == "ashen_cost_appendix":
				ashen_line = "The Ashen court attached a cost-and-capacity appendix; it is not a new appropriation or deployment order."
			elif ashen_choice == "ashen_revise_mandate":
				ashen_line = "A revised operational mandate was requested, not yet granted; the request itself has no force."
			elif ashen_choice == "ashen_retain_wording":
				ashen_line = "The original wording was retained with its undefined load and supply assumptions recorded."
			var gate_final_line: String = "The sovereign gate decision remains controlling; no later report enlarges its scope."
			if gate_choice == "gate_civilian_writ":
				gate_final_line = "The earlier three-day named-carrier writ has expired; no new permission or extension is inferred."
			elif gate_choice == "gate_independent_review":
				gate_final_line = "The independent route-and-law review was selected; this record does not convert pending findings into passage."
			elif gate_choice == "gate_remain_closed":
				gate_final_line = "The sovereign closure remains the last binding access decision."
			title = "THE WAR OF THE BLACK STAIR · THE WEIGHT OF ONE MORE CART"
			subtitle = "Campaign Day %d · Frostgate Outer Hall · The operational record" % cs.campaign_day
			body = "%s %s At Frostgate, the next cart waits while a clerk compares its declared cargo with what the axle and bridge report actually describe. A load record cannot certify a different road or season. The bridge audit, manifest, grain calculation, district cost, Tristan's mount list, Rhela's Troutmarket testimony, Corin's pass proposal and Orren's muster return are separate evidence, not a universal readiness score. Seraphine's concern remains financial obligation; Nadir's mandate remains a political instrument. The Domain's stage-five gate choice is not reopened by this follow-through. Choose whether to publish a qualified load record, request a separate route-and-law examination or maintain closure. No option moves a unit, extends an expired writ, opens a new route, settles a treaty or declares a battle result." % [ashen_line, gate_final_line]
			choices = [
				{"label": "Publish a Qualified Load Record for Independent Review", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_qualified_load_record", "black_stair_rivalry_counterparty": "Frostgate gate clerks and independent road inspectors", "black_stair_rivalry_ledger": "Record only inspected cargo, observed axle condition, named route segment, weather and date; this is not permission or military capacity certification.", "note": "The Weight of One More Cart: a qualified load record was published for review. It certifies only recorded cargo, segment, weather and date; no passage or military capacity is granted."},
				{"label": "Request a Separate Route-and-Law Examination", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_independent_review", "black_stair_rivalry_counterparty": "Frostgate route engineers and Domain legal clerks", "black_stair_rivalry_ledger": "Engineers report physical capacity; competent legal officers report authority. Neither supplies the other's conclusion or guarantees a military result.", "note": "The Weight of One More Cart: a separate route-and-law examination was requested. Physical capacity and legal permission remain distinct findings."},
				{"label": "Maintain the Existing Closure and Record Its Cost", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_maintain_closure", "black_stair_rivalry_counterparty": "Domain residents, civilian carriers and the sovereign gate office", "black_stair_rivalry_ledger": "Keep the existing closure and record who bears the delay; no new passage, compensation, military movement or future budget is promised.", "note": "The Weight of One More Cart: the existing closure remained. Its costs were recorded without inventing a new passage right or military outcome."}
			]
		_:
			return {}
	return {"id": "black_stair_rivalry_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}
