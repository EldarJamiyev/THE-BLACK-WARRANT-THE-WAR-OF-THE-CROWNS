extends RefCounted
## ThreeSealCrisis — Archived pre-opening three-seal crisis story module.

const THREE_SEAL_CRISIS_FIRST_DAY: int = 161
const THREE_SEAL_CRISIS_STAGE_COUNT: int = 3
const THREE_SEAL_CRISIS_INTERVAL_DAYS: int = 14
const THREE_SEAL_CRISIS_STAGE_CHOICE_IDS: Array = [
	["preserve_separate_instruments", "request_silvercross_collation", "request_three_scopes"],
	["accept_separate_scope", "request_witnessed_cross_check", "keep_cover_sheet_sealed"],
	["publish_separate_limits", "keep_identity_restricted", "refer_cover_sheet_for_review"]
]
const THREE_SEAL_CRISIS_STATUS_VALUES: Array = [
	"not_started", "separate_custody_requested", "silvercross_collation_requested",
	"three_scopes_requested", "separate_scopes_accepted", "witnessed_comparison_ordered",
	"cover_sheet_restricted", "public_scope_recorded", "private_notice_recorded",
	"origin_review_pending", "legacy_migrated_not_retroactive"
]

static func _default_three_seal_crisis_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": THREE_SEAL_CRISIS_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "scope_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_three_seal_crisis_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_three_seal_crisis_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A save created before this arc must not receive a retroactive crisis.
		if cs.campaign_day >= THREE_SEAL_CRISIS_FIRST_DAY:
			state["stage"] = THREE_SEAL_CRISIS_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, THREE_SEAL_CRISIS_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(THREE_SEAL_CRISIS_FIRST_DAY, int(source.get("next_offer_day", THREE_SEAL_CRISIS_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < THREE_SEAL_CRISIS_STAGE_COUNT else -1

	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[0] as Array).has(opening) else ""
	var scope_choice: String = str(source.get("scope_choice", ""))
	state["scope_choice"] = scope_choice if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[1] as Array).has(scope_choice) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[2] as Array).has(final_choice) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if THREE_SEAL_CRISIS_STATUS_VALUES.has(status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > cs.campaign_day:
				continue
			var allowed: Array = THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - THREE_SEAL_CRISIS_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > cs.campaign_day:
				continue
			obligations.append({
				"day": day,
				"counterparty": counterparty.substr(0, 96),
				"obligation": obligation.substr(0, 280)
			})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - THREE_SEAL_CRISIS_STAGE_COUNT), obligations.size())
	return state

static func offer_three_seal_crisis_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.three_seal_crisis.get("stage", 0))
	if cs.campaign_day < THREE_SEAL_CRISIS_FIRST_DAY or cs.campaign_day < int(cs.three_seal_crisis.get("next_offer_day", THREE_SEAL_CRISIS_FIRST_DAY)):
		return
	if stage >= THREE_SEAL_CRISIS_STAGE_COUNT:
		return
	# The preceding Aurelian–Halric chain retains the shared dispatch channel until resolved.
	if int(cs.sanctuary_cold_war.get("stage", 0)) < cs.SANCTUARY_COLD_WAR_STAGE_COUNT or int(cs.sanctuary_cold_war.get("pending_stage", -1)) >= 0:
		return
	var other_pending: Array = [
		int(cs.halvar_reckoning.get("pending_stage", -1)),
		int(cs.eighth_measure.get("pending_stage", -1)),
		int(cs.valedorn_rivalry.get("pending_stage", -1)),
		int(cs.four_ledgers_state.get("pending_stage", -1)),
		int(cs.black_stair_rivalry.get("pending_stage", -1)),
		int(cs.weir_ford_state.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(cs.three_seal_crisis.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.three_seal_crisis.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_three_seal_crisis_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.three_seal_crisis["pending_stage"] = stage
	cs.three_seal_crisis["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _three_seal_crisis_choice_at(cs: Node, stage: int) -> String:
	for record_v: Variant in cs.three_seal_crisis.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

static func _build_three_seal_crisis_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE THREE-SEAL CRISIS · THE COVER SHEET"
		subtitle = "Campaign Day %d · Thornhall · Guest Right, safe-conduct and sanctuary" % cs.campaign_day
		body = "A tied packet has reached Thornhall's existing Guest-Right wayhouse with an unnamed, unarmed courier and an armed escort. Its three papers are a Thornwald Guest Right admission, a Veyrmark safe-conduct pass and a Lumenhold sanctuary attestation. A cover sheet calls them one 'Three-Seal Guarantee', but the three offices have not been shown to have signed or sealed that common text. The seal impressions have not been authenticated against the instruments now presented; they may be valid marks on separate papers, but neither forgery nor joint endorsement is established. The courier has been admitted only within Maelin's existing Guest-Right terms. The wayhouse has no spare bed, food or staff to shelter the courier's armed escort; the escort remains outside the guest boundary and under its own command. The Veyrmark pass can cover only the bearer, property and route named in its own terms, not blanket immunity or armed passage through another sovereign's land. The Lumenhold attestation can protect only the person, place and duration allowed by its own Church charter; it does not automatically protect papers, an escort or a political claim. A cover sheet cannot enlarge any of those powers. The order of the papers, their custody, the dates and the person who bound them together remain open. This modern packet is not the First Garamov Compact and does not alter its three historical seals—House Garamov, the Seven Hearths and the Crown of Garam. Choose a procedural response; no one is accused or declared innocent."
		choices = [
			{
				"label": "Preserve Each Original Under Its Own Witnessed Custody",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "preserve_separate_instruments",
				"three_seal_crisis_counterparty": "Thornwald, Veyrmark and Lumenhold custodians",
				"three_seal_crisis_obligation": "Keep each original with its issuing custodian, record every transfer and compare only witnessed copies; no common jurisdiction or safe-passage right is created.",
				"note": "The Three-Seal Crisis: the sovereign requested separate witnessed custody for the three instruments. The composite cover sheet remains unauthenticated; no accusation, passage right or joint guarantee was recorded."
			},
			{
				"label": "Request Neutral Collation of Certified Copies at Silvercross",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "request_silvercross_collation",
				"three_seal_crisis_counterparty": "Grand Duke Othmar and the Silvercross Neutrality Chancery",
				"three_seal_crisis_obligation": "Request a neutral comparison of certified copies at Silvercross while each original remains with its current custodian; the request itself grants no safe-conduct or access.",
				"note": "The Three-Seal Crisis: neutral collation at Silvercross was requested. No original was transferred, no route was opened and Othmar did not endorse the composite cover sheet."
			},
			{
				"label": "Request Three Separate Written Statements of Scope",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "request_three_scopes",
				"three_seal_crisis_counterparty": "Empress Maelin, Grand Duke Othmar and Pontiff-King Aurelian IX",
				"three_seal_crisis_obligation": "Ask each authority to state only the reach of its own instrument, including named beneficiary, place, duration and exclusions; no authority speaks for another.",
				"note": "The Three-Seal Crisis: three separate statements of scope were requested. Each ruler remains within the authority of their own polity and institution."
			}
		]
	elif stage == 1:
		var opening: String = str(cs.three_seal_crisis.get("opening_choice", ""))
		var opening_line: String = "The three originals remain with their respective custodians."
		if opening == "request_silvercross_collation":
			opening_line = "Silvercross has agreed to receive certified copies for a neutral collation; the originals remain with their custodians and the Chancery has issued no passage guarantee."
		elif opening == "request_three_scopes":
			opening_line = "The three authorities have been asked to state their own terms separately; no common legal instrument has been accepted."
		title = "THE THREE-SEAL CRISIS · THREE AUTHORITIES, THREE LIMITS"
		subtitle = "Campaign Day %d · Sealed replies · Thornhall, Silvercross and Lumenhold" % cs.campaign_day
		body = "%s The replies arrive by ordinary courier, not through a joint council. Maelin confirms that Guest Right covers the admitted courier under Thornwald's existing host terms; it does not place the armed escort inside the wayhouse or put the escort under her command. Othmar confirms that the Veyrmark pass is confined to the named bearer, property, route and period stated on that paper; it cannot compel a foreign gate to open. Aurelian confirms that the sanctuary attestation is governed by the Church charter for the person and place named; it does not authenticate the packet or turn the papers and escort into sanctuary guests. Each office can explain its own record and cannot amend another's. The examined registers show three separate instruments, not a shared counter-instrument. A missing receipt in one custody interval remains a gap, not proof of forgery, collusion or bad faith. The cover sheet has no separate entry in the three issuing registers. Choose how the offices should handle the unverified summary while their separate records remain intact." % opening_line
		choices = [
			{
				"label": "Accept the Three Separate Scopes; Keep Each Record Independent",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "accept_separate_scope",
				"three_seal_crisis_counterparty": "the three issuing authorities",
				"three_seal_crisis_obligation": "Record each authority's own beneficiary, territory, duration and exclusions separately; do not combine the instruments into a treaty or universal immunity.",
				"note": "The Three-Seal Crisis: the separate scopes were accepted for the record. Guest Right, neutral safe-conduct and ecclesiastical sanctuary remain distinct and no common guarantee was found."
			},
			{
				"label": "Order a Witnessed Cross-Check of Seals, Dates and Custody",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "request_witnessed_cross_check",
				"three_seal_crisis_counterparty": "the three issuing custodians and Silvercross Chancery",
				"three_seal_crisis_obligation": "Compare seal impressions, paper, dates, attachment marks and witnessed handovers on certified copies; do not declare authorship, intent or guilt from a single discrepancy.",
				"note": "The Three-Seal Crisis: a witnessed cross-check was requested. The originals remain with their custodians and the missing custody interval remains unresolved."
			},
			{
				"label": "Keep the Combined Cover Sheet Sealed Pending Further Review",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "keep_cover_sheet_sealed",
				"three_seal_crisis_counterparty": "the three issuing custodians",
				"three_seal_crisis_obligation": "Restrict circulation of the composite summary while preserving the bearer's separate papers and the original opportunity to explain their assembly.",
				"note": "The Three-Seal Crisis: the composite cover sheet was kept from public circulation pending review. No paper was destroyed, no person was accused and the three separate protections remain governed by their own terms."
			}
		]
	else:
		var scope_choice: String = str(cs.three_seal_crisis.get("scope_choice", ""))
		var scope_line: String = "The separate protections remain in force only to the extent their original terms provide."
		if scope_choice == "request_witnessed_cross_check":
			scope_line = "The witnessed comparison found the three seal references in separate custody records. It did not establish who prepared the common cover sheet or when the papers were bound together."
		elif scope_choice == "keep_cover_sheet_sealed":
			scope_line = "The cover sheet has remained restricted while the three separate papers were preserved; the restriction has not supplied the missing custody record."
		elif scope_choice == "accept_separate_scope":
			scope_line = "The three separate scopes have been recorded. Their limits are clear, but the origin and purpose of the composite cover sheet remain unproved."
		title = "THE THREE-SEAL CRISIS · NO FOURTH AUTHORITY"
		subtitle = "Campaign Day %d · Final protocol · Three separate jurisdictions" % cs.campaign_day
		body = "%s No common instrument bearing all three authorities has been located in the records examined. No one has established who drafted the cover sheet, whether its author misunderstood the separate permissions or intended to enlarge them, or who attached the packet. The bearer has not been proved to have forged a seal or knowingly misstated a right; the bearer's intent remains unresolved. Maelin remains responsible for Thornwald's Guest Right and the wayhouse's finite capacity; Othmar remains responsible for Veyrmark's Neutrality Statute and the terms of its own pass; Aurelian remains responsible for the Church's sanctuary charter and its ecclesiastical independence. None has authority to give a binding order for the other two. The player can now make the limits clear, protect the bearer from public identification while the provenance remains open, or return the cover sheet to its issuing custodians for separate review. The decision cannot create a route, change a border, bind an escort or decide guilt." % scope_line
		choices = [
			{
				"label": "Publish the Three Separate Limits Without Naming the Bearer",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "publish_separate_limits",
				"three_seal_crisis_counterparty": "the three sovereign chanceries and their public registers",
				"three_seal_crisis_obligation": "Publish only the distinct scope of each existing instrument; omit the bearer's identity and leave authorship and intent unresolved.",
				"note": "The Three-Seal Crisis: a public notice recorded the separate limits of Guest Right, safe-conduct and sanctuary without naming the bearer. No common treaty, guilt finding or passage right was created."
			},
			{
				"label": "Keep the Bearer's Identity Restricted; Send Separate Private Notices",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "keep_identity_restricted",
				"three_seal_crisis_counterparty": "the bearer and the three issuing custodians",
				"three_seal_crisis_obligation": "Keep personal details within existing custody rules and send each custodian only the notice relevant to its own instrument; no immunity or safe passage is promised.",
				"note": "The Three-Seal Crisis: identity remained restricted and separate private notices were requested. The provenance question and all three jurisdictions remain open."
			},
			{
				"label": "Return the Cover Sheet for Separate Origin Reviews",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "refer_cover_sheet_for_review",
				"three_seal_crisis_counterparty": "the three original issuing offices",
				"three_seal_crisis_obligation": "Refer the cover sheet to each issuer for its own provenance review; no shared tribunal, joint verdict or automatic enforcement is presumed.",
				"note": "The Three-Seal Crisis: the cover sheet was referred for separate origin reviews. The three authorities have not merged their jurisdictions or declared the bearer guilty."
			}
		]
	return {
		"id": "three_seal_crisis_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

static func _can_resolve_three_seal_crisis_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("three_seal_crisis_stage", -1))
	var choice_id: String = str(choice.get("three_seal_crisis_choice", ""))
	if stage < 0 or stage >= THREE_SEAL_CRISIS_STAGE_COUNT:
		return false
	if stage != int(cs.three_seal_crisis.get("stage", 0)) or stage != int(cs.three_seal_crisis.get("pending_stage", -1)):
		return false
	if not (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	var permitted_keys: Array[String] = [
		"label", "three_seal_crisis_stage", "three_seal_crisis_choice",
		"three_seal_crisis_counterparty", "three_seal_crisis_obligation", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	var counterparty: String = str(choice.get("three_seal_crisis_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("three_seal_crisis_obligation", "")).strip_edges()
	return not counterparty.is_empty() and not obligation.is_empty()

static func _resolve_three_seal_crisis_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("three_seal_crisis_stage", -1))
	var choice_id: String = str(choice.get("three_seal_crisis_choice", ""))
	var history: Array = cs.three_seal_crisis.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.three_seal_crisis["choice_history"] = history.slice(maxi(0, history.size() - THREE_SEAL_CRISIS_STAGE_COUNT), history.size())
	var ledger: Array = cs.three_seal_crisis.get("obligation_ledger", []) as Array
	ledger.append({
		"day": cs.campaign_day,
		"counterparty": str(choice.get("three_seal_crisis_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("three_seal_crisis_obligation", "")).strip_edges()
	})
	cs.three_seal_crisis["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - THREE_SEAL_CRISIS_STAGE_COUNT), ledger.size())

	if stage == 0:
		cs.three_seal_crisis["opening_choice"] = choice_id
		match choice_id:
			"preserve_separate_instruments":
				cs.three_seal_crisis["status"] = "separate_custody_requested"
			"request_silvercross_collation":
				cs.three_seal_crisis["status"] = "silvercross_collation_requested"
			"request_three_scopes":
				cs.three_seal_crisis["status"] = "three_scopes_requested"
		cs.three_seal_crisis["stage"] = 1
		cs.three_seal_crisis["pending_stage"] = -1
		cs.three_seal_crisis["next_offer_day"] = cs.campaign_day + THREE_SEAL_CRISIS_INTERVAL_DAYS
		cs.add_chronicle("The Three-Seal Crisis: stage one was recorded as %s. The three instruments remain under separate authorities; no joint guarantee, route, immunity or guilt finding was created." % choice_id)
	elif stage == 1:
		cs.three_seal_crisis["scope_choice"] = choice_id
		match choice_id:
			"accept_separate_scope":
				cs.three_seal_crisis["status"] = "separate_scopes_accepted"
			"request_witnessed_cross_check":
				cs.three_seal_crisis["status"] = "witnessed_comparison_ordered"
			"keep_cover_sheet_sealed":
				cs.three_seal_crisis["status"] = "cover_sheet_restricted"
		cs.three_seal_crisis["stage"] = 2
		cs.three_seal_crisis["pending_stage"] = -1
		cs.three_seal_crisis["next_offer_day"] = cs.campaign_day + THREE_SEAL_CRISIS_INTERVAL_DAYS
		cs.add_chronicle("The Three-Seal Crisis: the second response was %s. No seal was authenticated beyond its own instrument, and no cross-border authority was inferred." % choice_id)
	else:
		cs.three_seal_crisis["final_choice"] = choice_id
		match choice_id:
			"publish_separate_limits":
				cs.three_seal_crisis["status"] = "public_scope_recorded"
			"keep_identity_restricted":
				cs.three_seal_crisis["status"] = "private_notice_recorded"
			"refer_cover_sheet_for_review":
				cs.three_seal_crisis["status"] = "origin_review_pending"
		cs.three_seal_crisis["stage"] = THREE_SEAL_CRISIS_STAGE_COUNT
		cs.three_seal_crisis["pending_stage"] = -1
		cs.add_chronicle("The Three-Seal Crisis closed as %s. Guest Right, Veyrmark safe-conduct and Lumenhold sanctuary remain separate; the cover sheet's authorship and the bearer's intent remain unresolved." % str(cs.three_seal_crisis.get("status", "")))
	cs.three_seal_crisis["last_resolved_day"] = cs.campaign_day

static func _three_seal_crisis_parley_reply(cs: Node, char_id: String) -> String:
	var opening: String = str(cs.three_seal_crisis.get("opening_choice", ""))
	var scope_choice: String = str(cs.three_seal_crisis.get("scope_choice", ""))
	var status: String = str(cs.three_seal_crisis.get("status", "not_started"))
	if char_id == "maelin_thornhart":
		if opening == "preserve_separate_instruments":
			return "Maelin keeps the guest register beside the wayhouse tally: \"I will protect the courier within the Guest Right already granted. The seal does not put its armed escort beneath my roof, and the missing bed will not appear because a cover sheet asks for it.\""
		if status == "public_scope_recorded":
			return "Maelin approves the narrow notice: \"Guest Right is a duty of the host to the guest admitted under its terms. It is not an order to house an army or a judgment on a paper I did not issue.\""
		return "Maelin speaks without surrendering Thornwald's jurisdiction: \"I will not abandon a courier admitted under Guest Right. I will not pretend that hospitality gives me command over another ruler's escort or over a distant sanctuary.\""
	if char_id == "othmar_veyrmark":
		if opening == "request_silvercross_collation" or scope_choice == "request_witnessed_cross_check":
			return "Othmar studies the two copies beside the Chancery seal: \"Silvercross can compare the records entrusted to it. Neutrality does not let me certify another sovereign's charter, open a foreign road or turn three separate permissions into one treaty.\""
		if status == "private_notice_recorded":
			return "Othmar keeps the public docket closed: \"The bearer's name need not be made a market rumour. My pass remains valid only within its stated route, term and beneficiary. I will not enlarge it by courtesy.\""
		return "Othmar answers from the Neutrality Chancery: \"A safe-conduct is a duty written to a beneficiary on a specified route. It is not a promise that every bridge, border or guard in another polity must obey me.\""
	if char_id == "aurelian_ix":
		if opening == "request_three_scopes":
			return "Aurelian replies through his own chancery: \"The Church will state the sanctuary charter in its own words. Shelter is neither endorsement of the other papers nor an authority to command Thornwald or Veyrmark.\""
		if status == "origin_review_pending":
			return "Aurelian permits the separate review: \"Our record may answer what the Church issued and whom it protected. It cannot say who joined the papers or what that person intended.\""
		return "Aurelian's answer is restrained: \"The Church's sanctuary applies where its charter says it applies, to the person it names and for the term it grants. It does not make a packet true or a political claim holy.\""
	return "The three instruments must be read under their own authorities. A missing custody entry is not proof of forgery, and a seal on one paper does not bind the other two."
